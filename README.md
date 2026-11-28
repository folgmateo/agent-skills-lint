# agent-skills-lint ✅

[![CI](https://github.com/folgmateo/agent-skills-lint/actions/workflows/ci.yml/badge.svg)](https://github.com/folgmateo/agent-skills-lint/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 18.3](https://img.shields.io/badge/node-%3E%3D18.3-brightgreen.svg)](package.json)

**Linter para Agent Skills (`SKILL.md`) y reglas de Cursor (`.mdc`), con mensajes en español 🇬🇹 e inglés, y GitHub Action incluida.**

Las skills y reglas son el "código" de tus agentes (Cursor, Claude, Grok Bot, OpenClaw…). Un `name` que no coincide con la carpeta, una `description` que no dice *cuándo* usarla o un enlace roto a `references/` hacen que el agente **nunca la active o la use mal**, y nadie te avisa. Este linter sí.

> *English version below.*

## Inicio rápido

Requisito: Node.js 18.3 o superior. El paquete **no está publicado en npm**; se usa directamente desde GitHub:

```bash
# 1) sin instalar nada: revisa la carpeta actual
npx -y github:folgmateo/agent-skills-lint

# 2) rutas concretas (por ejemplo, las carpetas de Cursor)
npx -y github:folgmateo/agent-skills-lint .cursor/skills .cursor/rules

# 3) o clonar el repo y usarlo en local
git clone https://github.com/folgmateo/agent-skills-lint.git
node agent-skills-lint/bin/agent-skills-lint.js ruta/a/tus/skills
```

### Ejemplos

**1. Revisar una carpeta de skills** (salida real sobre las pruebas del repo):

```text
$ agent-skills-lint test/fixtures/bad/skills
test/fixtures/bad/skills/Mala-Skill/SKILL.md
  error   `name` inválido ("Mala--Skill"): solo minúsculas a-z, números y guiones; sin guion al inicio/final ni guiones dobles [skill/name-format]
  aviso   `description` es muy corta (11 caracteres); los agentes la usan para decidir cuándo activar la skill [skill/description-short]
  aviso   `description` no dice *cuándo* usar la skill (p. ej. "Usar cuando…" / "Use when…") [skill/description-no-when]
  info    Campo `color` no definido en la especificación Agent Skills (algunos clientes lo ignoran) [skill/unknown-field]
test/fixtures/bad/skills/enlace-roto/SKILL.md
  error   Enlace roto: `references/no-existe.md` no existe dentro de la skill [skill/broken-link]:6
test/fixtures/bad/skills/otra-carpeta/SKILL.md
  error   `name` ("nombre-distinto") debe coincidir con el nombre de la carpeta ("otra-carpeta") [skill/name-dir-mismatch]
  error   Falta el campo obligatorio `description` (qué hace la skill y cuándo usarla) [skill/description-missing]
  error   `metadata` debe ser un mapa de claves a valores de texto [skill/metadata-not-map]
  error   `allowed-tools` debe ser un texto con herramientas separadas por espacios [skill/allowed-tools-type]
test/fixtures/bad/skills/sin-frontmatter/SKILL.md
  error   Falta el frontmatter YAML (bloque entre `---` al inicio del archivo) [skill/missing-frontmatter]:1
test/fixtures/bad/skills/yaml-roto/SKILL.md
  error   El frontmatter no es YAML válido: Missing closing "quote at line 2, column 25: [skill/invalid-yaml]:1
✖ 5 archivo(s) revisado(s): 8 error(es), 2 aviso(s), 1 info
```

**2. Solo errores, en inglés** (`--lang en --quiet`):

```text
$ agent-skills-lint --lang en --quiet test/fixtures/bad/.cursor
test/fixtures/bad/.cursor/rules/nunca.mdc
  error   `alwaysApply` must be `true` or `false` [mdc/always-apply-type]
  error   `globs` must be a string (e.g. "src/**/*.ts") or a list of strings [mdc/globs-type]
✖ 2 file(s) checked: 2 error(es), 2 warning(s), 0 info
```

**3. Salida JSON para CI o scripts** (`--json`; exit code `1`):

```text
$ agent-skills-lint --json --lang en test/fixtures/bad/skills/enlace-roto
{
  "results": [
    {
      "file": "test/fixtures/bad/skills/enlace-roto/SKILL.md",
      "kind": "skill",
      "issues": [
        {
          "level": "error",
          "code": "skill/broken-link",
          "params": { "target": "references/no-existe.md" },
          "line": 6,
          "message": "Broken link: `references/no-existe.md` does not exist inside the skill"
        }
      ]
    }
  ],
  "summary": { "files": 1, "errors": 1, "warnings": 0, "infos": 0 },
  "ok": false
}
```

### Opciones

| Opción | Qué hace |
|---|---|
| `--strict` | Los avisos también hacen fallar (exit 1) |
| `--json` | Salida JSON para scripts y CI |
| `--lang es\|en` | Idioma de los mensajes (por defecto según `LANG`, si no español) |
| `--quiet` | Solo muestra errores |
| `-v`, `--version` | Muestra la versión |
| `-h`, `--help` | Muestra la ayuda |

Códigos de salida: `0` todo bien · `1` hay errores (o avisos con `--strict`) · `2` error de uso (ruta inexistente, opción o `--lang` inválidos).

Si la carpeta no contiene ningún `SKILL.md` ni `.mdc`, el linter avisa por stderr y termina con `0`.

## GitHub Action

```yaml
# .github/workflows/skills.yml
name: Skills
on: [push, pull_request]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: folgmateo/agent-skills-lint@main
        with:
          path: ".cursor/skills .cursor/rules"   # opcional, por defecto "."
          strict: "true"                         # opcional
          lang: "es"                             # opcional: es | en
```

Los problemas aparecen como anotaciones directamente en el PR.

## Qué revisa

**`SKILL.md`** — según la [especificación Agent Skills](https://agentskills.io/specification):

| Código | Nivel | Regla |
|---|---|---|
| `skill/missing-frontmatter` | error | Falta el bloque YAML `---` |
| `skill/invalid-yaml` | error | YAML inválido |
| `skill/name-missing` / `name-format` / `name-too-long` | error | `name` obligatorio, `a-z0-9-`, máx. 64, sin `--` |
| `skill/name-dir-mismatch` | error | `name` debe ser igual a la carpeta |
| `skill/description-missing` / `description-too-long` | error | `description` obligatoria, máx. 1024 |
| `skill/compatibility-too-long` | error | `compatibility` máx. 500 |
| `skill/metadata-not-map` / `allowed-tools-type` | error | Tipos correctos |
| `skill/broken-link` | error | Enlaces relativos (`references/…`, `scripts/…`) que no existen |
| `skill/empty-body` | error | Sin instrucciones |
| `skill/description-short` | aviso | Descripción de menos de 40 caracteres |
| `skill/description-no-when` | aviso | La descripción no dice cuándo usar la skill |
| `skill/body-too-long` / `body-tokens` | aviso | > 500 líneas o > ~5000 tokens |
| `skill/unknown-field` | info | Campo fuera de la especificación |

**Reglas de Cursor `.mdc`**: YAML válido, `alwaysApply` booleano, `globs` texto o lista, regla vacía, reglas que nunca se aplicarían solas y reglas demasiado largas.

Ignora `node_modules`, `.git`, `dist`, `build` y similares. No sigue enlaces simbólicos repetidos (evita bucles).

## Como librería

```js
import { lint, lintSkill, lintMdc } from "agent-skills-lint";

const { summary, results } = lint([".cursor/skills"], { lang: "es" });
```

Para usarla como dependencia, instala desde GitHub: `npm install github:folgmateo/agent-skills-lint`.

## Plantillas

En [`examples/`](examples) hay una skill y una regla `.mdc` listas para copiar.

## Desarrollo

```bash
npm install
npm test       # tests con node:test
npm run lint   # el linter revisando sus propios ejemplos
```

Antes de abrir un PR lee [CONTRIBUTING.md](CONTRIBUTING.md). Las ideas para próximas versiones están en [ROADMAP.md](ROADMAP.md).

---

## English

**A linter for Agent Skills (`SKILL.md`) and Cursor rules (`.mdc`), with Spanish and English messages and a ready-to-use GitHub Action.**

Skills and rules are your agents' source code. A `name` that doesn't match its folder, a `description` that never says *when* to use the skill, or a broken link to `references/` silently stops agents (Cursor, Claude, Grok Bot, OpenClaw…) from picking it up. This catches those mistakes.

### Quickstart

Requires Node.js 18.3+. It is **not published on npm**; run it straight from GitHub:

```bash
npx -y github:folgmateo/agent-skills-lint --lang en            # lint the current folder
npx -y github:folgmateo/agent-skills-lint --strict --json .cursor
```

```text
$ agent-skills-lint --lang en --quiet test/fixtures/bad/.cursor
test/fixtures/bad/.cursor/rules/nunca.mdc
  error   `alwaysApply` must be `true` or `false` [mdc/always-apply-type]
  error   `globs` must be a string (e.g. "src/**/*.ts") or a list of strings [mdc/globs-type]
✖ 2 file(s) checked: 2 error(es), 2 warning(s), 0 info
```

GitHub Action:

```yaml
- uses: folgmateo/agent-skills-lint@main
  with: { path: ".", strict: "true", lang: "en" }
```

Checks follow the [Agent Skills specification](https://agentskills.io/specification) (name format and length, name matches directory, required description ≤ 1024 chars, compatibility ≤ 500, metadata/allowed-tools types, broken relative links, body size) plus Cursor `.mdc` rule checks (valid YAML, boolean `alwaysApply`, `globs` type, rules that would never auto-apply). Exit codes: `0` ok, `1` problems, `2` usage error. Options are the same as above (`--strict`, `--json`, `--lang`, `--quiet`, `--version`, `--help`).

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and [ROADMAP.md](ROADMAP.md).

## Licencia / License

[MIT](LICENSE) © 2026 Mateo Folgar
