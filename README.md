# agent-skills-lint ✅

[![CI](https://github.com/folgmateo/agent-skills-lint/actions/workflows/ci.yml/badge.svg)](https://github.com/folgmateo/agent-skills-lint/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Linter para Agent Skills (`SKILL.md`) y reglas de Cursor (`.mdc`), con mensajes en español 🇬🇹 e inglés, y GitHub Action incluida.**

Las skills y reglas son el "código" de tus agentes (Cursor, Claude, Grok Bot, OpenClaw…). Un `name` que no coincide con la carpeta, una `description` que no dice *cuándo* usarla o un enlace roto a `references/` hacen que el agente **nunca la active o la use mal**, y nadie te avisa. Este linter sí.

> *English version below.*

## Uso rápido

```bash
# sin instalar nada (revisa la carpeta actual)
npx -y github:folgmateo/agent-skills-lint

# rutas específicas
npx -y github:folgmateo/agent-skills-lint .cursor/skills .cursor/rules
```

Salida de ejemplo:

```text
skills/Mala-Skill/SKILL.md
  error   `name` inválido ("Mala--Skill"): solo minúsculas a-z, números y guiones; sin guion al inicio/final ni guiones dobles [skill/name-format]
  aviso   `description` no dice *cuándo* usar la skill (p. ej. "Usar cuando…" / "Use when…") [skill/description-no-when]
skills/enlace-roto/SKILL.md
  error   Enlace roto: `references/no-existe.md` no existe dentro de la skill [skill/broken-link]:6
.cursor/rules/huerfana.mdc
  aviso   Sin `alwaysApply`, `globs` ni `description`: la regla nunca se aplicará automáticamente [mdc/never-applied]
✖ 3 archivo(s) revisado(s): 2 error(es), 2 aviso(s), 0 info
```

### Opciones

| Opción | Qué hace |
|---|---|
| `--strict` | Los avisos también hacen fallar (exit 1) |
| `--json` | Salida JSON para scripts y CI |
| `--lang es\|en` | Idioma de los mensajes (por defecto según `LANG`, si no español) |
| `--quiet` | Solo muestra errores |

Códigos de salida: `0` todo bien · `1` hay errores (o avisos con `--strict`) · `2` error de uso.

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

Ignora `node_modules`, `.git`, `dist`, `build` y similares.

## Como librería

```js
import { lint, lintSkill, lintMdc } from "agent-skills-lint";

const { summary, results } = lint([".cursor/skills"], { lang: "es" });
```

## Plantillas

En [`examples/`](examples) hay una skill y una regla `.mdc` listas para copiar.

## Desarrollo

```bash
npm install
npm test       # tests con node:test
npm run lint   # el linter revisando sus propios ejemplos
```

---

## English

**A linter for Agent Skills (`SKILL.md`) and Cursor rules (`.mdc`), with Spanish and English messages and a ready-to-use GitHub Action.**

Skills and rules are your agents' source code. A `name` that doesn't match its folder, a `description` that never says *when* to use the skill, or a broken link to `references/` silently stops agents (Cursor, Claude, Grok Bot, OpenClaw…) from picking it up. This catches those mistakes.

```bash
npx -y github:folgmateo/agent-skills-lint --lang en            # lint the current folder
npx -y github:folgmateo/agent-skills-lint --strict --json .cursor
```

```yaml
- uses: folgmateo/agent-skills-lint@main
  with: { path: ".", strict: "true", lang: "en" }
```

Checks follow the [Agent Skills specification](https://agentskills.io/specification) (name format and length, name matches directory, required description ≤ 1024 chars, compatibility ≤ 500, metadata/allowed-tools types, broken relative links, body size) plus Cursor `.mdc` rule checks (valid YAML, boolean `alwaysApply`, `globs` type, rules that would never auto-apply). Exit codes: `0` ok, `1` problems, `2` usage error. Requires Node 18.3+.

## Licencia / License

[MIT](LICENSE) © 2026 Mateo Folgar
