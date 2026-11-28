# Cómo contribuir

¡Gracias por querer mejorar agent-skills-lint! Este proyecto es pequeño a propósito: cada regla nueva debe evitar falsos positivos y tener mensaje en español **e** inglés.

## Preparar el entorno

Requisito: Node.js 18.3 o superior (la CI prueba con 20, 22 y 24).

```bash
git clone https://github.com/folgmateo/agent-skills-lint.git
cd agent-skills-lint
npm install
npm test       # node:test
npm run lint   # revisa examples/ con el propio linter
```

El código está en ES modules, sin build. Hay una única dependencia en tiempo de ejecución (`yaml`); evita añadir dependencias nuevas, y si hace falta, abre primero un issue para discutirlo.

## Estructura

| Ruta | Contenido |
|---|---|
| `bin/agent-skills-lint.js` | CLI: opciones, salida, códigos de salida, anotaciones de GitHub |
| `src/index.js` | `lint()`, búsqueda de archivos (`findFiles`) |
| `src/rules.js` | Reglas para `SKILL.md` (`lintSkill`) y `.mdc` (`lintMdc`) |
| `src/frontmatter.js` | Separación del frontmatter YAML |
| `src/messages.js` | Mensajes por código, en `es` y `en` |
| `test/lint.test.js` | Tests; los casos de ejemplo están en `test/fixtures/` |

## Añadir o cambiar una regla

1. Añade la comprobación en `src/rules.js` con un código con formato `skill/...` o `mdc/...`.
2. Añade el mensaje en **ambos** idiomas en `src/messages.js` (`npm test` falla si falta uno).
3. Añade un test en `test/lint.test.js`. Si hace falta un archivo de ejemplo, ponlo en `test/fixtures/good` o `test/fixtures/bad`.
4. Documenta el código en la tabla "Qué revisa" del README.

Si la regla puede dar falsos positivos en skills reales, prefiérela como `warning` o `info` y explícalo en el PR.

## Estilo

- Mensajes para el usuario en español (con traducción al inglés).
- Errores de uso (ruta inexistente, opción inválida) salen con código `2`; los problemas encontrados con `1`.
- Comentarios solo cuando expliquen el *porqué*.
- Commits en [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).

## Antes de abrir un PR

- [ ] `npm test` pasa.
- [ ] `npm run lint` pasa.
- [ ] Hay tests para el cambio (o explicas por qué no hacen falta).
- [ ] El README/ROADMAP están al día si cambiaste opciones o reglas.
- [ ] Usa la plantilla de PR que aparece al abrirlo.

---

## How to contribute (English)

Thanks for helping! The project is intentionally small. Every new rule must avoid false positives and ship with messages in **both** Spanish and English.

**Setup:** Node.js 18.3+, then `npm install`, `npm test`, `npm run lint`. The only runtime dependency is `yaml`; please open an issue before adding another one.

**Adding a rule:** (1) add the check in `src/rules.js` with a `skill/...` or `mdc/...` code; (2) add the message in both `es` and `en` in `src/messages.js` (a test fails if one is missing); (3) add a test in `test/lint.test.js` and, if needed, fixtures under `test/fixtures/`; (4) document it in the README table.

**Style:** Errors in usage exit with `2`, problems found exit with `1`. Commits follow Conventional Commits. Before opening a PR, make sure `npm test` and `npm run lint` pass.
