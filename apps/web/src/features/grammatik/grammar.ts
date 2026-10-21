// Grammar reference data helpers (WS-02 task 2.6): search, level filter and the course links of a page.
// Pure functions over the `grammar` chunk of @dt/content.

import type { GrammarChunk } from "@dt/content";
import { htmlToText } from "@dt/content/html";
import type { SearchHit } from "@dt/core";
import { normalize } from "../../app/search.js";

export type GrammarPage = GrammarChunk["groups"][number]["pages"][number];
export type GrammarFilter = "all" | "G" | "B2" | "C1";

/** Legacy tiers: Basis pages are B1 + basis (CCR-004). */
export const tierOfPage = (p: Pick<GrammarPage, "level" | "basis">): Exclude<GrammarFilter, "all"> | null =>
  p.basis ? "G" : p.level === "B2" ? "B2" : p.level === "C1" ? "C1" : null;

const haystack = (p: GrammarPage) => normalize(`${p.title} ${p.keywords} ${htmlToText(p.short)}`);

/** Legacy `renderGram` filter: level, and every word of the query in title, keywords or short rule. */
export function filterPages(chunk: GrammarChunk, query: string, filter: GrammarFilter) {
  const words = normalize(query).split(" ").filter(Boolean);
  return chunk.groups
    .map((g) => ({
      group: g,
      pages: g.pages.filter(
        (p) => (filter === "all" || tierOfPage(p) === filter) && words.every((w) => haystack(p).includes(w)),
      ),
    }))
    .filter((g) => g.pages.length > 0);
}

export function findPage(chunk: GrammarChunk, id: string): { page: GrammarPage; groupTitle: string } | null {
  for (const g of chunk.groups) {
    const page = g.pages.find((p) => p.id === id);
    if (page) return { page, groupTitle: g.title };
  }
  return null;
}

/** Hits for the global search (⌘K): title matches first. */
export function searchHits(chunk: GrammarChunk, query: string, limit = 8): SearchHit[] {
  const q = normalize(query);
  if (!q) return [];
  const all = filterPages(chunk, query, "all").flatMap((g) => g.pages);
  const ranked = [...all].sort(
    (a, b) => Number(!normalize(a.title).includes(q)) - Number(!normalize(b.title).includes(q)),
  );
  return ranked.slice(0, limit).map((p) => ({
    title: p.title,
    subtitle: htmlToText(p.short),
    href: `/grammatik/${p.id}`,
    kind: "grammar",
  }));
}

/** "B2 · Kapitel 5" or "C1 · Kapitel 2, 4, 5" → chapter ids and labels for links into the course. */
export function courseChapters(bookChapter: string | undefined): { id: string; label: string }[] {
  const m = /^(A1|A2|B1|B2|C1) · Kapitel ([\d, ]+)$/.exec(bookChapter?.trim() ?? "");
  if (!m) return [];
  const level = m[1] as string;
  return (m[2] as string)
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean)
    .map((n) => ({ id: `${level}-${n}`, label: `${level} · Kapitel ${n}` }));
}
