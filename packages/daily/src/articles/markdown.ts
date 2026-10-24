// A small Markdown reader for the learner's study notes (Obsidian flavour): headings, paragraphs, nested lists and
// task lists, tables, quotes and callouts ("> [!example]"), rules, code, and inline bold, italics, code, links,
// wikilinks and highlights. It builds a tree that the reader renders as React elements: no HTML strings, so nothing in
// an imported file can run.

import { type MarkCategory, colourCategory } from "./obsidian.js";

export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "em"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "mark"; category: MarkCategory; c: Inline[] };

export interface ListItem {
  depth: number;
  ordered: boolean;
  checked?: boolean;
  c: Inline[];
}

export type MdBlock =
  | { t: "heading"; level: number; c: Inline[] }
  | { t: "p"; c: Inline[] }
  | { t: "list"; items: ListItem[] }
  | { t: "table"; head: Inline[][]; rows: Inline[][][] }
  | { t: "quote"; callout?: string; title?: Inline[]; c: MdBlock[] }
  | { t: "hr" }
  | { t: "code"; v: string };

const INLINE_MD =
  /`([^`]+)`|\*\*(.+?)\*\*|==(.+?)==|<mark\b([^>]*)>(.*?)<\/mark\s*>|!\[\[[^\]]*\]\]|\[\[([^\]|]*)(?:\|([^\]]*))?\]\]|\[([^\]]+)\]\(([^)\s]+)[^)]*\)|(?<![\p{L}\d*])\*(?![\s*])(.+?)(?<![\s*])\*(?![\p{L}\d*])|(?<![\p{L}\d])_(?![\s_])(.+?)(?<![\s_])_(?![\p{L}\d])|<br\s*\/?>|\[cite:[^\]]*\]|<[^>]+>|\\([*_`[\]#|=])/gu;

const CLASS_MARK: Record<string, MarkCategory> = {
  orange: "nomen",
  red: "nomen",
  green: "verb",
  cyan: "adjektiv",
  blue: "adjektiv",
  pink: "wendung",
  purple: "wendung",
};

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  const text = (v: string) => {
    if (!v) return;
    const last = out.at(-1);
    if (last?.t === "text") last.v += v;
    else out.push({ t: "text", v });
  };
  let at = 0;
  for (const m of src.matchAll(INLINE_MD)) {
    text(src.slice(at, m.index));
    at = m.index + m[0].length;
    const [all, code, strong, hl, markAttrs, markBody, wiki, alias, label, href, star, under, escaped] = m;
    if (code !== undefined) out.push({ t: "code", v: code });
    else if (strong !== undefined) out.push({ t: "strong", c: parseInline(strong) });
    else if (hl !== undefined) out.push({ t: "mark", category: "wichtig", c: parseInline(hl) });
    else if (markBody !== undefined) {
      const cls = /hltr-([a-z]+)/i.exec(markAttrs ?? "")?.[1]?.toLowerCase();
      const style = /background(?:-color)?\s*:\s*([^;"']+)/i.exec(markAttrs ?? "")?.[1];
      const category = cls ? (CLASS_MARK[cls] ?? "wichtig") : style ? colourCategory(style) : "wichtig";
      out.push({ t: "mark", category, c: parseInline(markBody) });
    } else if (wiki !== undefined) text((alias ?? wiki).replace(/^#/, "").replace(/#/g, " › "));
    else if (label !== undefined && href !== undefined) {
      if (/^https?:\/\//.test(href)) out.push({ t: "link", href, c: parseInline(label) });
      else
        for (const n of parseInline(label)) {
          if (n.t === "text") text(n.v);
          else out.push(n);
        }
    } else if (star !== undefined) out.push({ t: "em", c: parseInline(star) });
    else if (under !== undefined) out.push({ t: "em", c: parseInline(under) });
    else if (escaped !== undefined) text(escaped);
    else if (/^<br/i.test(all)) text(" ");
  }
  text(src.slice(at));
  return out;
}

/** The plain text of inline content. */
export function inlineText(c: readonly Inline[]): string {
  return c.map((n) => (n.t === "text" || n.t === "code" ? n.v : inlineText(n.c))).join("");
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

const LIST = /^(\s*)([-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/;
const HR = /^(?:-{3,}|\*{3,}|_{3,})$/;

export function parseMarkdown(src: string): MdBlock[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const out: MdBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push({ t: "p", c: parseInline(para.join(" ")) });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const t = line.trim();
    if (!t) {
      flush();
      continue;
    }
    if (t.startsWith("```")) {
      flush();
      const body: string[] = [];
      while (++i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) body.push(lines[i] ?? "");
      out.push({ t: "code", v: body.join("\n") });
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(t);
    if (h) {
      flush();
      out.push({ t: "heading", level: h[1]?.length ?? 1, c: parseInline(h[2] ?? "") });
      continue;
    }
    if (HR.test(t)) {
      flush();
      out.push({ t: "hr" });
      continue;
    }
    if (t.startsWith(">")) {
      flush();
      const inner: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
        inner.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
        i++;
      }
      i--;
      const callout = /^\[!([\w-]+)\][+-]?\s*(.*)$/.exec(inner[0] ?? "");
      if (callout) {
        out.push({
          t: "quote",
          callout: (callout[1] ?? "note").toLowerCase(),
          ...(callout[2] ? { title: parseInline(callout[2]) } : {}),
          c: parseMarkdown(inner.slice(1).join("\n")),
        });
      } else out.push({ t: "quote", c: parseMarkdown(inner.join("\n")) });
      continue;
    }
    if (t.startsWith("|")) {
      flush();
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) rows.push(cells(lines[i++] ?? ""));
      i--;
      const sep = rows[1]?.every((c) => /^:?-+:?$/.test(c)) ?? false;
      const head = (rows[0] ?? []).map(parseInline);
      const body = rows.slice(sep ? 2 : 1).map((r) => r.map(parseInline));
      out.push({ t: "table", head, rows: body });
      continue;
    }
    const li = LIST.exec(line);
    if (li) {
      flush();
      const items: ListItem[] = [];
      const indents: number[] = [];
      while (i < lines.length) {
        const l = lines[i] ?? "";
        const m = LIST.exec(l);
        if (m) {
          const indent = (m[1] ?? "").replace(/\t/g, "    ").length;
          while (indents.length && (indents.at(-1) ?? 0) > indent) indents.pop();
          if (!indents.length || (indents.at(-1) ?? 0) < indent) indents.push(indent);
          items.push({
            depth: indents.length - 1,
            ordered: /\d/.test(m[2] ?? ""),
            ...(m[3] !== undefined ? { checked: m[3].toLowerCase() === "x" } : {}),
            c: parseInline(m[4] ?? ""),
          });
        } else if (l.trim() && /^\s+/.test(l) && items.length) {
          // A continuation line of the last item.
          const last = items.at(-1) as ListItem;
          last.c = [...last.c, { t: "text", v: " " }, ...parseInline(l.trim())];
        } else break;
        i++;
      }
      i--;
      out.push({ t: "list", items });
      continue;
    }
    para.push(t);
  }
  flush();
  return out;
}
