import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { lintMdc, lintSkill } from "./rules.js";
import { message } from "./messages.js";

export { lintSkill, lintMdc } from "./rules.js";
export { splitFrontmatter } from "./frontmatter.js";
export { MESSAGES, message } from "./messages.js";

const IGNORED_DIRS = new Set(["node_modules", ".git", "dist", "build", "out", "coverage", ".next", "vendor"]);

/** Tipo de archivo que sabemos revisar, o null. */
export function kindOf(file) {
  const base = path.basename(file);
  if (base === "SKILL.md" || base === "skill.md") return "skill";
  if (base.endsWith(".mdc")) return "mdc";
  return null;
}

/** Recorre carpetas y devuelve los archivos SKILL.md y .mdc encontrados (ordenados). */
export function findFiles(targets) {
  const found = new Set();
  const seenDirs = new Set(); // evita bucles con enlaces simbólicos
  const walk = (p) => {
    let st;
    try { st = statSync(p); } catch { return; }
    if (st.isDirectory()) {
      if (IGNORED_DIRS.has(path.basename(p))) return;
      const real = realpathSync(p);
      if (seenDirs.has(real)) return;
      seenDirs.add(real);
      let entries;
      try { entries = readdirSync(p); } catch { return; } // carpeta sin permiso de lectura
      for (const entry of entries) walk(path.join(p, entry));
    } else if (kindOf(p)) {
      found.add(path.normalize(p));
    }
  };
  for (const t of targets) {
    const st = statSync(t, { throwIfNoEntry: false });
    if (!st) throw new Error(`No existe: ${t}`);
    // Un archivo indicado explícitamente se revisa aunque esté dentro de una carpeta ignorada.
    if (st.isFile()) { if (kindOf(t)) found.add(path.normalize(t)); }
    else walk(t);
  }
  return [...found].sort();
}

/**
 * Revisa archivos y carpetas.
 * @param {string[]} targets rutas a revisar
 * @param {{ lang?: "es"|"en" }} [options]
 */
export function lint(targets, { lang = "es" } = {}) {
  const results = findFiles(targets).map((file) => {
    const text = readFileSync(file, "utf8");
    const kind = kindOf(file);
    const issues = (kind === "skill" ? lintSkill(file, text) : lintMdc(file, text)).map((i) => ({
      ...i,
      message: message(lang, i.code, i.params),
    }));
    return { file, kind, issues };
  });
  const count = (level) => results.reduce((n, r) => n + r.issues.filter((i) => i.level === level).length, 0);
  return {
    results,
    summary: { files: results.length, errors: count("error"), warnings: count("warning"), infos: count("info") },
  };
}
