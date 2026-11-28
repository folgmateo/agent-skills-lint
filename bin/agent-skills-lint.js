#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { lint } from "../src/index.js";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

const HELP = {
  es: `agent-skills-lint v${pkg.version}
Revisa Agent Skills (SKILL.md) y reglas de Cursor (.mdc) antes de compartirlas.

Uso:
  agent-skills-lint [rutas...]      (por defecto: carpeta actual)

Opciones:
  --strict        los avisos también hacen fallar (exit 1)
  --json          salida JSON (para CI y scripts)
  --lang es|en    idioma de los mensajes (por defecto según LANG, si no español)
  --quiet         solo muestra errores
  -v, --version   versión
  -h, --help      esta ayuda`,
  en: `agent-skills-lint v${pkg.version}
Lint Agent Skills (SKILL.md) and Cursor rules (.mdc) before you share them.

Usage:
  agent-skills-lint [paths...]      (default: current directory)

Options:
  --strict        warnings also fail the run (exit 1)
  --json          JSON output (for CI and scripts)
  --lang es|en    message language (defaults from LANG, otherwise Spanish)
  --quiet         only show errors
  -v, --version   print version
  -h, --help      this help`,
};

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      strict: { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      quiet: { type: "boolean", default: false },
      lang: { type: "string" },
      version: { type: "boolean", short: "v", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
} catch (e) {
  console.error(e.message);
  process.exit(2);
}

const { values, positionals } = args;
const envLang = (process.env.LANG || "").toLowerCase().startsWith("en") ? "en" : "es";
const lang = values.lang === "en" || values.lang === "es" ? values.lang : envLang;

if (values.help) { console.log(HELP[lang]); process.exit(0); }
if (values.version) { console.log(pkg.version); process.exit(0); }

let report;
try {
  report = lint(positionals.length ? positionals : ["."], { lang });
} catch (e) {
  console.error(e.message);
  process.exit(2);
}

const failed = report.summary.errors > 0 || (values.strict && report.summary.warnings > 0);

if (values.json) {
  console.log(JSON.stringify({ ...report, ok: !failed }, null, 2));
  process.exit(failed ? 1 : 0);
}

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const LABEL = {
  error: c(31, lang === "en" ? "error  " : "error  "),
  warning: c(33, lang === "en" ? "warning" : "aviso  "),
  info: c(36, "info   "),
};
const inGithub = process.env.GITHUB_ACTIONS === "true";

for (const r of report.results) {
  const shown = r.issues.filter((i) => !values.quiet || i.level === "error");
  if (!shown.length) continue;
  console.log(c(1, r.file));
  for (const i of shown) {
    const where = i.line ? `:${i.line}` : "";
    console.log(`  ${LABEL[i.level]} ${i.message} ${c(2, `[${i.code}]${where}`)}`);
    if (inGithub && i.level !== "info") {
      const kind = i.level === "error" ? "error" : "warning";
      console.log(`::${kind} file=${r.file},line=${i.line ?? 1},title=${i.code}::${i.message}`);
    }
  }
}

const { files, errors, warnings, infos } = report.summary;
const summary = lang === "en"
  ? `${files} file(s) checked: ${errors} error(s), ${warnings} warning(s), ${infos} info`
  : `${files} archivo(s) revisado(s): ${errors} error(es), ${warnings} aviso(s), ${infos} info`;
console.log((failed ? c(31, "✖ ") : c(32, "✔ ")) + summary);
process.exit(failed ? 1 : 0);
