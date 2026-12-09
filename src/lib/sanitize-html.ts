const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "a",
  "h1",
  "h2",
  "h3",
  "h4",
]);

const STRIP_WITH_CONTENT = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
]);

function extractSafeHref(rawAttrs: string): string | null {
  const match = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
  const candidate = (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim();
  if (!candidate) return null;
  if (/^(https?:\/\/|mailto:)/i.test(candidate)) {
    return candidate.replace(/"/g, "&quot;");
  }
  return null;
}

/**
 * Sanitize rich-text HTML from the WYSIWYG editor to a safe allowlist of tags.
 * Returns "" when the resulting markup has no visible text content.
 */
export function sanitizeRichHtml(raw?: string | null): string {
  if (!raw) return "";

  // Drop dangerous tags along with their inner content.
  let cleaned = raw;
  for (const tag of STRIP_WITH_CONTENT) {
    const pairRe = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi");
    const selfRe = new RegExp(`<${tag}\\b[^>]*\\/?>`, "gi");
    cleaned = cleaned.replace(pairRe, "").replace(selfRe, "");
  }

  // Filter remaining tags against the allowlist and strip unsafe attributes.
  cleaned = cleaned.replace(/<\/?([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g, (full, rawName: string, attrs: string) => {
    const tag = rawName.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";

    const isClosing = full.startsWith("</");
    if (isClosing) return `</${tag}>`;
    if (tag === "br") return "<br>";
    if (tag === "a") {
      const href = extractSafeHref(attrs);
      if (!href) return "<a>";
      return `<a href="${href}" target="_blank" rel="noopener noreferrer">`;
    }
    return `<${tag}>`;
  });

  const textOnly = cleaned
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .trim();

  return textOnly ? cleaned.trim() : "";
}
