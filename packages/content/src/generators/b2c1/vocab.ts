// Vocabulary drill (legacy `gVocab` in wortschatz.js): meaning → word, word → meaning, article. The word lists come
// from the compiled content (chunks `vocab/B2`, `vocab/C1`), which lane 2a builds exactly like legacy `VOC`.

import type { McItem } from "./types.js";
import { type GenContext, opts } from "./util.js";

/** The fields of a compiled vocabulary entry the drill needs (a `VocabChunkEntry` fits). */
export interface VocabSourceEntry {
  /** "<chapter id>#<index>", e.g. "B2-1#0". */
  id: string;
  chapterId: string;
  lemma: string;
  kind: string;
  article?: string | undefined;
  plural?: string | null | undefined;
  pluralOnly?: true | undefined;
  definition: string;
}

/** A legacy `VOC` entry, rebuilt from a compiled entry. */
export interface VocItem {
  id: string;
  ch: string;
  full: string;
  art: string | null;
  word: string;
  pl: string;
  plOnly: boolean;
  kind: string;
  d: string;
}

/** Legacy parsing: the article is read from the lemma for every line; `pl` is "nur Plural", the plural or "". */
export function toVocItem(e: VocabSourceEntry): VocItem {
  const m = /^(der|die|das) (.+)$/.exec(e.lemma);
  const noun = e.kind === "N";
  return {
    id: e.id,
    ch: e.chapterId,
    full: e.lemma,
    art: m?.[1] ?? null,
    word: m?.[2] ?? e.lemma,
    pl: noun ? (e.pluralOnly ? "nur Plural" : (e.plural ?? "")) : "",
    plOnly: e.pluralOnly === true,
    kind: e.kind,
    d: e.definition,
  };
}

/** Word pools: per chapter (legacy `VOC[k]`) and per level (legacy `vocPool(lv)`), in content order. */
export class VocabPools {
  readonly all: readonly VocItem[];
  private readonly byChapter = new Map<string, VocItem[]>();

  constructor(entries: readonly VocabSourceEntry[]) {
    this.all = entries.map(toVocItem);
    for (const e of this.all) {
      const list = this.byChapter.get(e.ch);
      if (list) list.push(e);
      else this.byChapter.set(e.ch, [e]);
    }
  }

  chapter(id: string): readonly VocItem[] {
    return this.byChapter.get(id) ?? [];
  }

  level(lv: string): readonly VocItem[] {
    return this.all.filter((e) => !lv || e.ch.startsWith(lv));
  }

  /** `vocab:<scope>`: a chapter id ("B2-3") or a level ("B2"). */
  scope(scope: string): readonly VocItem[] {
    return scope.includes("-") ? this.chapter(scope) : this.level(scope);
  }
}

export function gVocab(pools: VocabPools, scope: string, { rng, decks }: GenContext): McItem {
  const pool = pools.scope(scope);
  if (pool.length === 0) throw new Error(`vocabulary scope ${scope} is empty`);
  const i = decks.next(`ws-${scope}`, pool.length, rng);
  const e = pool[i];
  if (!e) throw new Error(`vocabulary ${scope} has no entry ${i}`);
  const same = pool.filter((x) => x !== e);
  const wide = pools.level(e.ch.slice(0, 2)).filter((x) => x !== e && x.kind === e.kind);
  const r = rng.next();
  const src = e.kind === "N" && !e.plOnly && r < 0.3 ? "art" : r < 0.65 ? "def" : "rev";
  const ch = ` (${e.ch.replace("-", " · Kapitel ")})`;
  if (src === "art") {
    return {
      t: "mc",
      q: `Welcher Artikel?${ch}`,
      s: `___ ${e.word}`,
      o: ["der", "die", "das"],
      // legacy: `a: e.art`; every noun in the content has an article (QA checks it)
      a: e.art ?? "",
      voc: 1,
      ex: `${e.full}${e.pl ? ` · Plural: die ${e.pl}` : ""} · ${e.d}`,
      k: `wsa${e.id}`,
    };
  }
  if (src === "def") {
    const sameKind = same.filter((x) => x.kind === e.kind);
    const dis = rng
      .shuffle((sameKind.length >= 3 ? sameKind : wide).slice())
      .slice(0, 3)
      .map((x) => x.full);
    return {
      t: "mc",
      q: `Welches Wort passt zur Erklärung?${ch}`,
      s: `„${e.d}“`,
      o: opts(rng, e.full, dis),
      a: e.full,
      full: e.full,
      voc: 1,
      ex: `${e.full}${e.pl && e.pl !== "nur Plural" ? ` · Plural: die ${e.pl}` : e.plOnly ? " · nur Plural" : ""}`,
      k: `wsd${e.id}`,
    };
  }
  const dis = rng
    .shuffle(same.slice())
    .slice(0, 3)
    .map((x) => x.d);
  return {
    t: "mc",
    q: `Was bedeutet das Wort?${ch}`,
    s: e.full,
    o: opts(rng, e.d, dis),
    a: e.d,
    full: e.d,
    voc: 1,
    ex: `${e.full}${e.pl && e.pl !== "nur Plural" ? ` · Plural: die ${e.pl}` : ""} · ${e.d}`,
    k: `wsr${e.id}`,
  };
}
