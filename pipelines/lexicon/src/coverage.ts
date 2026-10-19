// Token coverage (12.2 acceptance): share of word tokens in running text that resolve to at least one lemma.

import type { FormRef } from "@dt/lexicon/format";

/** Word tokens: letters with inner hyphens or apostrophes; numbers and punctuation are not words. */
export function wordTokens(text: string): string[] {
  return text.match(/\p{L}+(?:[-'’]\p{L}+)*/gu) ?? [];
}

export interface Resolver {
  refs(form: string): FormRef[];
}

export type Resolution = "direct" | "hyphen-part" | "unresolved";

/** Direct lookup through the inflection index (exact or folded), then the last part of a hyphenated word. */
export function resolveToken(token: string, lex: Resolver): Resolution {
  if (lex.refs(token).length > 0) return "direct";
  if (token.includes("-")) {
    const last = token.split("-").pop();
    if (last && lex.refs(last).length > 0) return "hyphen-part";
  }
  return "unresolved";
}

export interface CoverageResult {
  texts: number;
  tokens: number;
  resolved: number;
  byResolution: Record<Resolution, number>;
  coverage: number;
  perText: { id: string; tokens: number; coverage: number }[];
  topUnresolved: [string, number][];
}

export function coverage(texts: readonly { id: string; text: string }[], lex: Resolver, top = 50): CoverageResult {
  const byResolution: Record<Resolution, number> = { direct: 0, "hyphen-part": 0, unresolved: 0 };
  const unresolved = new Map<string, number>();
  const perText: CoverageResult["perText"] = [];
  const memo = new Map<string, Resolution>();
  let tokens = 0;
  for (const t of texts) {
    const words = wordTokens(t.text);
    let ok = 0;
    for (const w of words) {
      let r = memo.get(w);
      if (!r) {
        r = resolveToken(w, lex);
        memo.set(w, r);
      }
      byResolution[r]++;
      if (r === "unresolved") unresolved.set(w, (unresolved.get(w) ?? 0) + 1);
      else ok++;
    }
    tokens += words.length;
    perText.push({ id: t.id, tokens: words.length, coverage: words.length === 0 ? 0 : ok / words.length });
  }
  const resolved = tokens - byResolution.unresolved;
  return {
    texts: texts.length,
    tokens,
    resolved,
    byResolution,
    coverage: tokens === 0 ? 0 : resolved / tokens,
    perText,
    topUnresolved: [...unresolved.entries()].sort((a, b) => b[1] - a[1]).slice(0, top),
  };
}

/**
 * Article prose only: drops the back matter (literature lists, web links, references, "see also"), which is
 * bibliographic data rather than text a learner reads. Works on TextExtracts plain text ("== Weblinks ==").
 */
export function stripBackMatter(text: string): string {
  const m = /^=+\s*(Literatur|Weblinks|Einzelnachweise|Siehe auch|Anmerkungen|Quellen|Belege)\s*=+\s*$/m.exec(text);
  return m ? text.slice(0, m.index).trimEnd() : text;
}

/** Plain text from MediaWiki `action=parse` HTML: drops tables, references, styles and tags. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script|table|sup|figure)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<span class="mw-editsection[\s\S]*?<\/span>\s*<\/span>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h[1-6]|div)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n[\s]*/g, "\n")
    .trim();
}
