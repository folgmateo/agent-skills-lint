import { existsSync } from "node:fs";
import path from "node:path";
import { splitFrontmatter } from "./frontmatter.js";

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SPEC_FIELDS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
// Campos comunes fuera de la especificación que algunos clientes sí entienden (no generan aviso).
const KNOWN_EXTRA_FIELDS = new Set(["version", "disable-model-invocation", "user-invocable", "argument-hint", "model"]);
const WHEN_RE = /\b(use (it |this )?(when|for|if|to)|when|whenever|cuando|us(a|á|ar)(la|lo)?\b|para cuando|si el usuario|si la persona)/i;

const issue = (level, code, params = {}, line) => ({ level, code, params, ...(line ? { line } : {}) });
const lineCount = (s) => (s.length === 0 ? 0 : s.replace(/\n$/, "").split("\n").length);

/** Reglas para un archivo SKILL.md (especificación Agent Skills: https://agentskills.io/specification). */
export function lintSkill(filePath, text, { checkLinks = true } = {}) {
  const issues = [];
  const fm = splitFrontmatter(text);
  if (!fm.hasFrontmatter) return [issue("error", "skill/missing-frontmatter", {}, 1)];
  if (fm.error) return [issue("error", "skill/invalid-yaml", { error: fm.error }, 1)];

  const data = fm.data;
  const dir = path.basename(path.dirname(path.resolve(filePath)));

  // name
  if (data.name === undefined || data.name === null || data.name === "") {
    issues.push(issue("error", "skill/name-missing"));
  } else {
    const name = String(data.name);
    if (name.length > 64) issues.push(issue("error", "skill/name-too-long", { length: name.length }));
    if (!NAME_RE.test(name)) issues.push(issue("error", "skill/name-format", { name }));
    else if (name !== dir) issues.push(issue("error", "skill/name-dir-mismatch", { name, dir }));
  }

  // description
  const desc = typeof data.description === "string" ? data.description.trim() : "";
  if (!desc) {
    issues.push(issue("error", "skill/description-missing"));
  } else {
    if (desc.length > 1024) issues.push(issue("error", "skill/description-too-long", { length: desc.length }));
    if (desc.length < 40) issues.push(issue("warning", "skill/description-short", { length: desc.length }));
    if (!WHEN_RE.test(desc)) issues.push(issue("warning", "skill/description-no-when"));
  }

  // campos opcionales
  if (data.compatibility !== undefined && String(data.compatibility).length > 500) {
    issues.push(issue("error", "skill/compatibility-too-long", { length: String(data.compatibility).length }));
  }
  if (data.metadata !== undefined) {
    const m = data.metadata;
    const ok = m && typeof m === "object" && !Array.isArray(m);
    if (!ok) issues.push(issue("error", "skill/metadata-not-map"));
  }
  if (data["allowed-tools"] !== undefined && typeof data["allowed-tools"] !== "string") {
    issues.push(issue("error", "skill/allowed-tools-type"));
  }
  for (const field of Object.keys(data)) {
    if (!SPEC_FIELDS.has(field) && !KNOWN_EXTRA_FIELDS.has(field)) {
      issues.push(issue("info", "skill/unknown-field", { field }));
    }
  }

  // cuerpo
  const body = fm.body;
  if (!body.trim()) {
    issues.push(issue("error", "skill/empty-body"));
  } else {
    const lines = lineCount(text);
    if (lines > 500) issues.push(issue("warning", "skill/body-too-long", { lines }));
    const tokens = Math.round(body.length / 4);
    if (tokens > 5000) issues.push(issue("warning", "skill/body-tokens", { tokens }));
  }

  if (checkLinks) issues.push(...brokenLinks(filePath, body, fm.bodyStartLine));
  return issues;
}

/** Busca enlaces Markdown relativos `[texto](ruta)` que apunten a archivos inexistentes. */
function brokenLinks(filePath, body, startLine) {
  const issues = [];
  const base = path.dirname(path.resolve(filePath));
  let inFence = false;
  body.split("\n").forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) return;
    const clean = line.replace(/`[^`]*`/g, "");
    for (const m of clean.matchAll(/!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      const target = m[1];
      if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) continue; // URLs, anclas, rutas absolutas
      const rel = safeDecode(target.split("#")[0].split("?")[0]);
      if (!rel) continue;
      if (!existsSync(path.join(base, rel))) {
        issues.push(issue("error", "skill/broken-link", { target }, startLine + i));
      }
    }
  });
  return issues;
}

// Un "%" suelto (p. ej. "100%.md") no es codificación válida: se usa tal cual.
const safeDecode = (s) => { try { return decodeURI(s); } catch { return s; } };

/** Reglas para un archivo de reglas de Cursor (.cursor/rules/*.mdc). */
export function lintMdc(filePath, text) {
  const issues = [];
  const fm = splitFrontmatter(text);
  if (!fm.hasFrontmatter) {
    issues.push(issue("warning", "mdc/missing-frontmatter", {}, 1));
  } else if (fm.error) {
    return [issue("error", "mdc/invalid-yaml", { error: fm.error }, 1)];
  } else {
    const d = fm.data;
    if (d.alwaysApply !== undefined && d.alwaysApply !== null && typeof d.alwaysApply !== "boolean") {
      issues.push(issue("error", "mdc/always-apply-type"));
    }
    const globsOk =
      d.globs === undefined || d.globs === null || typeof d.globs === "string" ||
      (Array.isArray(d.globs) && d.globs.every((g) => typeof g === "string"));
    if (!globsOk) issues.push(issue("error", "mdc/globs-type"));
    const hasGlobs = Array.isArray(d.globs) ? d.globs.length > 0 : typeof d.globs === "string" && d.globs.trim() !== "";
    const hasDesc = typeof d.description === "string" && d.description.trim() !== "";
    if (d.alwaysApply !== true && !hasGlobs && !hasDesc) issues.push(issue("warning", "mdc/never-applied"));
  }
  if (!fm.body.trim()) issues.push(issue("error", "mdc/empty-body"));
  const lines = lineCount(text);
  if (lines > 500) issues.push(issue("warning", "mdc/too-long", { lines }));
  return issues;
}
