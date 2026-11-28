import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { lint, lintSkill, lintMdc, splitFrontmatter, findFiles, MESSAGES } from "../src/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const fx = (...p) => path.join(here, "fixtures", ...p);
const codes = (issues) => issues.map((i) => i.code).sort();
const cli = path.join(here, "..", "bin", "agent-skills-lint.js");

test("splitFrontmatter", () => {
  const r = splitFrontmatter("---\nname: a\n---\nbody\n");
  assert.deepEqual(r.data, { name: "a" });
  assert.equal(r.body, "body\n");
  assert.equal(splitFrontmatter("sin nada").hasFrontmatter, false);
  assert.ok(splitFrontmatter("---\na: [\n---\n").error);
  assert.equal(splitFrontmatter("\uFEFF---\r\nname: b\r\n---\r\nx").data.name, "b");
});

test("la carpeta buena no tiene problemas", () => {
  const { summary, results } = lint([fx("good")]);
  assert.equal(summary.files, 3);
  assert.equal(summary.errors, 0, JSON.stringify(results, null, 2));
  assert.equal(summary.warnings, 0);
});

test("ignora node_modules", () => {
  const files = findFiles([fx("bad")]);
  assert.ok(files.every((f) => !f.includes("node_modules")));
  assert.equal(files.length, 7);
});

test("detecta problemas de nombre y descripción", () => {
  const { results } = lint([fx("bad", "skills", "Mala-Skill")]);
  assert.deepEqual(codes(results[0].issues), [
    "skill/description-no-when", "skill/description-short", "skill/name-format", "skill/unknown-field",
  ]);
});

test("name distinto a la carpeta, metadata y allowed-tools inválidos", () => {
  const { results } = lint([fx("bad", "skills", "otra-carpeta", "SKILL.md")]);
  assert.deepEqual(codes(results[0].issues), [
    "skill/allowed-tools-type", "skill/description-missing", "skill/metadata-not-map", "skill/name-dir-mismatch",
  ]);
});

test("sin frontmatter, YAML roto y enlace roto", () => {
  assert.deepEqual(codes(lint([fx("bad", "skills", "sin-frontmatter")]).results[0].issues), ["skill/missing-frontmatter"]);
  assert.deepEqual(codes(lint([fx("bad", "skills", "yaml-roto")]).results[0].issues), ["skill/invalid-yaml"]);
  const roto = lint([fx("bad", "skills", "enlace-roto")]).results[0].issues;
  assert.deepEqual(codes(roto), ["skill/broken-link"]);
  assert.equal(roto[0].line, 6);
});

test("límites de longitud", () => {
  const largo = "a".repeat(65);
  const issues = lintSkill("/tmp/x/SKILL.md", `---\nname: ${largo}\ndescription: ${"d".repeat(1100)} use when\ncompatibility: ${"c".repeat(501)}\n---\n${"línea\n".repeat(600)}`);
  assert.deepEqual(codes(issues), [
    "skill/body-too-long", "skill/compatibility-too-long", "skill/description-too-long", "skill/name-dir-mismatch", "skill/name-too-long",
  ]);
  const tokens = lintSkill("/tmp/x/SKILL.md", `---\nname: x\ndescription: Una descripción suficientemente larga, usar cuando haga falta.\n---\n${"z".repeat(30000)}`, { checkLinks: false });
  assert.deepEqual(codes(tokens), ["skill/body-tokens"]);
  assert.deepEqual(codes(lintSkill("/tmp/x/SKILL.md", "---\nname: x\ndescription: Una descripción suficientemente larga, usar cuando haga falta.\n---\n")), ["skill/empty-body"]);
});

test("reglas .mdc", () => {
  assert.deepEqual(codes(lintMdc("a.mdc", "---\nalwaysApply: \"yes\"\nglobs: 42\n---\nX")), ["mdc/always-apply-type", "mdc/globs-type", "mdc/never-applied"]);
  assert.deepEqual(codes(lintMdc("a.mdc", "---\nalwaysApply: false\n---\nX")), ["mdc/never-applied"]);
  assert.deepEqual(codes(lintMdc("a.mdc", "sin frontmatter")), ["mdc/missing-frontmatter"]);
  assert.deepEqual(codes(lintMdc("a.mdc", "---\nglobs: [\"a/**\", \"b/**\"]\n---\n")), ["mdc/empty-body"]);
  assert.deepEqual(codes(lintMdc("a.mdc", "---\nglobs: [\n---\nX")), ["mdc/invalid-yaml"]);
});

test("todos los códigos tienen mensaje en español e inglés", () => {
  assert.deepEqual(Object.keys(MESSAGES.es).sort(), Object.keys(MESSAGES.en).sort());
  const r = lint([fx("bad", "skills", "Mala-Skill")], { lang: "en" });
  assert.match(r.results[0].issues.find((i) => i.code === "skill/name-format").message, /Invalid/);
});

test("frontmatter vacío (---) se reporta como campos faltantes, no como frontmatter ausente", () => {
  assert.equal(splitFrontmatter("---\n---\ncuerpo").hasFrontmatter, true);
  assert.deepEqual(codes(lintSkill("/tmp/x/SKILL.md", "---\n---\ncuerpo")), ["skill/description-missing", "skill/name-missing"]);
});

test("enlace con % suelto no tumba la revisión y cuenta como enlace roto", () => {
  const issues = lintSkill("/tmp/x/SKILL.md", "---\nname: x\ndescription: Una descripción suficientemente larga, usar cuando haga falta.\n---\n[a](100%.md)\n");
  assert.deepEqual(codes(issues), ["skill/broken-link"]);
});

test("enlaces simbólicos que vuelven a la carpeta no provocan bucles", () => {
  const root = mkdtempSync(path.join(here, ".tmp-"));
  try {
    const skill = path.join(root, "skills", "a");
    mkdirSync(skill, { recursive: true });
    writeFileSync(path.join(skill, "SKILL.md"), "---\nname: a\n---\n");
    symlinkSync(root, path.join(skill, "loop"), "dir");
    assert.deepEqual(findFiles([root]), [path.join(skill, "SKILL.md")]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("CLI: exit codes, --json, --strict", () => {
  execFileSync("node", [cli, fx("good")]); // no lanza => exit 0
  const bad = spawnSync("node", [cli, "--json", fx("bad")], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  const json = JSON.parse(bad.stdout);
  assert.equal(json.ok, false);
  assert.ok(json.summary.errors > 0);
  const strict = spawnSync("node", [cli, "--strict", fx("bad", ".cursor", "rules", "huerfana.mdc")], { encoding: "utf8" });
  assert.equal(strict.status, 1);
  const noStrict = spawnSync("node", [cli, fx("bad", ".cursor", "rules", "huerfana.mdc")], { encoding: "utf8" });
  assert.equal(noStrict.status, 0);
  const missing = spawnSync("node", [cli, fx("no-existe")], { encoding: "utf8" });
  assert.equal(missing.status, 2);
  const help = spawnSync("node", [cli, "--help", "--lang", "en"], { encoding: "utf8" });
  assert.match(help.stdout, /Usage/);
});

test("CLI: --lang inválido es error de uso; --version funciona", () => {
  const bad = spawnSync("node", [cli, "--lang", "fr", fx("good")], { encoding: "utf8" });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /--lang debe ser es o en/);
  const version = spawnSync("node", [cli, "--version"], { encoding: "utf8" });
  assert.equal(version.status, 0);
  assert.match(version.stdout, /^\d+\.\d+\.\d+\n$/);
});

test("CLI: carpeta sin skills avisa en stderr y sale con 0", () => {
  const dir = mkdtempSync(path.join(here, ".tmp-"));
  try {
    const r = spawnSync("node", [cli, "--lang", "en", dir], { encoding: "utf8" });
    assert.equal(r.status, 0);
    assert.match(r.stderr, /No SKILL\.md or \.mdc files found/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: las anotaciones de GitHub escapan % , : y saltos de línea", () => {
  const dir = mkdtempSync(path.join(here, ".tmp-"));
  try {
    const file = path.join(dir, "a,b.mdc");
    writeFileSync(file, "sin frontmatter\n");
    const r = spawnSync("node", [cli, file], { encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "true" } });
    assert.equal(r.status, 0);
    const line = r.stdout.split("\n").find((l) => l.startsWith("::warning"));
    assert.ok(line, r.stdout);
    assert.match(line, /file=[^,]*a%2Cb\.mdc,line=1,title=mdc\/missing-frontmatter::/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
