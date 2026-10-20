// Token coverage (12.2 acceptance): share of word tokens in running text that resolve to at least one lemma.
// The resolver is the real lookup client (inflection index, separable verbs read in their sentence, compounds),
// passed in by the caller so this module stays free of runtime package imports.

/** How a token was resolved; "none" means it was not. */
export type Resolution = string;

/** Resolve every word token of a text, in order. */
export type TextResolver = (text: string) => Promise<{ token: string; via: Resolution; detail?: string }[]>;

export interface CoverageResult {
  texts: number;
  tokens: number;
  resolved: number;
  byResolution: Record<Resolution, number>;
  coverage: number;
  /** Mean of the per-text coverage (each text counts once, however long). */
  meanPerText: number;
  perText: { id: string; tokens: number; coverage: number }[];
  topUnresolved: [string, number][];
  /** Most frequent compound splits ("Wohnungssuche = Wohnung + Suche"), to judge how often splitting is right. */
  topCompounds: [string, number][];
}

export async function coverage(
  texts: readonly { id: string; text: string }[],
  resolveText: TextResolver,
  top = 50,
): Promise<CoverageResult> {
  const byResolution: Record<Resolution, number> = {};
  const unresolved = new Map<string, number>();
  const compounds = new Map<string, number>();
  const perText: CoverageResult["perText"] = [];
  let tokens = 0;
  let resolved = 0;
  for (const t of texts) {
    const results = await resolveText(t.text);
    let ok = 0;
    for (const { token, via, detail } of results) {
      byResolution[via] = (byResolution[via] ?? 0) + 1;
      if (via === "none") unresolved.set(token, (unresolved.get(token) ?? 0) + 1);
      else ok++;
      if (via === "compound") {
        const key = `${token} = ${detail ?? "?"}`;
        compounds.set(key, (compounds.get(key) ?? 0) + 1);
      }
    }
    tokens += results.length;
    resolved += ok;
    perText.push({ id: t.id, tokens: results.length, coverage: results.length === 0 ? 0 : ok / results.length });
  }
  return {
    texts: texts.length,
    tokens,
    resolved,
    byResolution,
    coverage: tokens === 0 ? 0 : resolved / tokens,
    meanPerText: perText.length === 0 ? 0 : perText.reduce((n, p) => n + p.coverage, 0) / perText.length,
    perText,
    topUnresolved: [...unresolved.entries()].sort((a, b) => b[1] - a[1]).slice(0, top),
    topCompounds: [...compounds.entries()].sort((a, b) => b[1] - a[1]).slice(0, top),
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
