# Roadmap

Estado: `v1.0.0`. Sin publicar en npm; se instala con `npx github:folgmateo/agent-skills-lint`.

## Good first issues

### 1. Validar que los valores de `metadata` sean texto

- **Por qué:** la especificación pide que `metadata` sea un mapa de claves a *texto*. Hoy solo comprobamos que sea un mapa, así que `version: 1.0` o `tags: [a, b]` pasan sin aviso.
- **Dónde:** `src/rules.js`, bloque `if (data.metadata !== undefined)` dentro de `lintSkill`. Añade un código `skill/metadata-value-type` con el mensaje en `src/messages.js` (es y en).
- **Pistas:** el test de `metadata` ya existe en `test/lint.test.js` ("name distinto a la carpeta, metadata y allowed-tools inválidos"); añade un caso nuevo con un valor numérico y otro con una lista.

### 2. Mostrar la línea donde falla el YAML

- **Por qué:** hoy `skill/invalid-yaml` siempre apunta a la línea 1 y el mensaje corta el detalle del parser. Con la línea exacta el error es accionable.
- **Dónde:** `src/frontmatter.js`, bloque `catch` de `splitFrontmatter` (devuelve `error` como una sola línea de texto); `src/rules.js`, `issue("error", "skill/invalid-yaml", ..., 1)` y su equivalente en `lintMdc`.
- **Pistas:** comprueba en `node_modules/yaml` qué propiedades tienen sus errores de parseo (p. ej. `linePos`) antes de programarlo. El `linePos` de la excepción es relativo al bloque YAML, así que hay que sumar 1 para obtener la línea del archivo (el YAML empieza en la línea 2, tras el `---`).

### 3. Probar la CLI también en Windows

- **Por qué:** la CI solo corre en `ubuntu-latest`, y la búsqueda de archivos usa separadores de ruta (`path.join`, `path.normalize`) que en Windows pueden cambiar la salida.
- **Dónde:** `.github/workflows/ci.yml`, matriz `strategy.matrix` del job `test`; luego `test/lint.test.js`, donde algunos tests comparan rutas con `/`.
- **Pistas:** añade `os: [ubuntu-latest, windows-latest]` a la matriz y corrige lo que falle. Cuidado con los tests que dependen de `/tmp/x/SKILL.md` como ruta ficticia.

## Próximas ideas

- Archivo de configuración (`.agent-skills-lint.json`) para desactivar reglas o cambiar límites.
- Opción `--ignore <glob>` para excluir carpetas concretas.
- Salida SARIF para GitHub code scanning.
- Revisar también `AGENTS.md` / `CLAUDE.md` y `.cursorrules` (formato antiguo de Cursor).
- Avisar de archivos en `references/` o `scripts/` que ninguna skill enlaza.
- Publicar en npm (decisión pendiente: requiere revisar nombre, versión y el flujo de releases).
- Etiqueta de versión y changelog (`CHANGELOG.md`) en cada release.

## English summary

Current version `1.0.0`, not on npm (install with `npx github:folgmateo/agent-skills-lint`). Good first issues: validate that `metadata` values are strings (`src/rules.js`), show the YAML error line (`src/frontmatter.js`), and run the CI matrix on Windows (`.github/workflows/ci.yml`). Next ideas: a config file, `--ignore` globs, SARIF output, checks for `AGENTS.md`/`.cursorrules`, unlinked `references/` files, and an npm release.
