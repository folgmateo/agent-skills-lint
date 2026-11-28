import { parse } from "yaml";

/**
 * Separa el frontmatter YAML (entre líneas `---`) del cuerpo Markdown.
 * @returns {{ hasFrontmatter: boolean, data: any, error: string|null, body: string, bodyStartLine: number }}
 */
export function splitFrontmatter(text) {
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  // El bloque puede estar vacío ("---\n---"), por eso el contenido es opcional.
  const m = src.match(/^---\n(?:([\s\S]*?)\n)?---[ \t]*(?:\n|$)/);
  if (!m) {
    return { hasFrontmatter: false, data: null, error: null, body: src, bodyStartLine: 1 };
  }
  const raw = m[1] ?? "";
  const body = src.slice(m[0].length);
  const bodyStartLine = m[0].split("\n").length;
  try {
    const data = parse(raw) ?? {};
    if (typeof data !== "object" || Array.isArray(data)) {
      return { hasFrontmatter: true, data: null, error: "frontmatter is not a mapping", body, bodyStartLine };
    }
    return { hasFrontmatter: true, data, error: null, body, bodyStartLine };
  } catch (e) {
    return { hasFrontmatter: true, data: null, error: String(e.message).split("\n")[0], body, bodyStartLine };
  }
}
