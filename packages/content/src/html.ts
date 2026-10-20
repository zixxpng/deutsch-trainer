// Allowlist HTML sanitiser for the grammar reference (bodies, short rules, examples). Pure string code, no DOM:
// the content compiler runs in Node and the app may render the result with innerHTML.
// Keeps a small set of formatting and table tags with a `class` attribute; everything else is removed.
// The output is idempotent: sanitizeHtml(sanitizeHtml(x)) === sanitizeHtml(x).

const ALLOWED_TAGS = new Set([
  "b",
  "strong",
  "i",
  "em",
  "small",
  "mark",
  "sub",
  "sup",
  "br",
  "p",
  "span",
  "div",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
]);
const VOID_TAGS = new Set(["br"]);
/** Elements removed together with their content. */
const DROP_WITH_CONTENT =
  /<(script|style|iframe|object|embed|template|noscript|textarea|title|svg|math)\b[\s\S]*?<\/\1\s*>/gi;
const TOKEN =
  /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^<>]*?)?)\s*(\/?)>|[<>]|&(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#\d{1,7}|#x[0-9a-fA-F]{1,6});|&/g;
const ATTRIBUTE = /([^\s"'=<>`/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const CLASS_TOKEN = /^[a-z][a-z0-9_-]*$/i;

function cleanClass(attributes: string): string {
  for (const match of attributes.matchAll(ATTRIBUTE)) {
    if (match[1]?.toLowerCase() !== "class") continue;
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    const tokens = value.split(/\s+/).filter((t) => CLASS_TOKEN.test(t));
    return tokens.length > 0 ? ` class="${tokens.join(" ")}"` : "";
  }
  return "";
}

export function sanitizeHtml(html: string): string {
  return html
    .replace(DROP_WITH_CONTENT, "")
    .replace(TOKEN, (token, slash: string, name: string, attributes: string) => {
      if (token === "<") return "&lt;";
      if (token === ">") return "&gt;";
      if (token === "&") return "&amp;";
      if (token.startsWith("&")) return token;
      if (token.startsWith("<!--")) return "";
      const tag = name.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return "";
      if (VOID_TAGS.has(tag)) return slash ? "" : "<br>";
      return slash ? `</${tag}>` : `<${tag}${cleanClass(attributes ?? "")}>`;
    });
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: String.fromCharCode(0xa0),
};

/** Visible text of sanitised HTML (tags removed, common entities decoded); used by checks and search. */
export function htmlToText(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
    if (body.startsWith("#x") || body.startsWith("#X")) return String.fromCodePoint(Number.parseInt(body.slice(2), 16));
    if (body.startsWith("#")) return String.fromCodePoint(Number.parseInt(body.slice(1), 10));
    return ENTITIES[body.toLowerCase()] ?? entity;
  });
}
