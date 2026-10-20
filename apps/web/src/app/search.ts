// Global search (⌘K): runs every FeatureManifest.search in parallel and groups the hits per feature. The shell adds
// one built-in group, "Bereiche", that finds the app's own pages by name, so the search is useful before any
// feature provides one. Pure and framework-free; the Shell debounces and renders it.

import type { FeatureId, FeatureManifest, SearchHit } from "@dt/core";
import type { ShellNav } from "./ia.js";

export interface SearchSource {
  id: FeatureId;
  /** Group heading, the feature's nav label. */
  label: string;
  search: (q: string) => Promise<SearchHit[]>;
}

/** Every feature that offers search, in registry order. */
export function searchSources(features: readonly FeatureManifest[]): SearchSource[] {
  const sources: SearchSource[] = [];
  for (const f of features) {
    if (f.search) sources.push({ id: f.id, label: f.nav?.label ?? f.id, search: f.search });
  }
  return sources;
}

export interface SearchGroupResult {
  id: string;
  label: string;
  hits: SearchHit[];
}

export interface SearchOutcome {
  query: string;
  groups: SearchGroupResult[];
  /** Sources that threw or took longer than `timeoutMs`. */
  failed: FeatureId[];
}

export interface RunSearchOptions {
  /** Hits kept per group (default 6). */
  limit?: number;
  /** A source slower than this counts as failed (default 2 s), so one slow feature never blocks the others. */
  timeoutMs?: number;
  /** The app's pages for the built-in "Bereiche" group; omit to leave it out. */
  pages?: ShellNav;
}

/**
 * A matching key: lower case, no diacritics, ß as ss, and ae/oe/ue folded like ä/ö/ü, so "Hören", "horen" and
 * "hoeren" all match, as do "Straße" and "strasse". Both sides of a comparison go through it.
 */
export function normalize(text: string): string {
  return text
    .toLocaleLowerCase("de-DE")
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/([aou])e/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** The minimum query length before sources are asked. */
export const MIN_QUERY_LENGTH = 2;

/** The app's own pages whose name (or section name) contains every word of the query. */
export function matchPages(query: string, pages: ShellNav): SearchHit[] {
  const words = normalize(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const hits: SearchHit[] = [];
  const seen = new Set<string>();
  const add = (title: string, subtitle: string, href: string, haystack: string) => {
    if (seen.has(href)) return;
    const text = normalize(haystack);
    if (words.every((w) => text.includes(w))) {
      seen.add(href);
      hits.push({ title, subtitle, href, kind: "page" });
    }
  };
  for (const section of pages.sections) {
    for (const entry of section.entries) {
      const subtitle = section.entries.length > 1 ? `Bereich ${section.label}` : "Bereich";
      add(entry.label, subtitle, entry.href, `${entry.label} ${section.label}`);
    }
  }
  for (const entry of pages.menu) add(entry.label, "Profil", entry.href, `${entry.label} Profil`);
  return hits;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

function isHit(h: unknown): h is SearchHit {
  if (typeof h !== "object" || h === null) return false;
  const o = h as Record<string, unknown>;
  return typeof o.title === "string" && typeof o.href === "string" && typeof o.kind === "string";
}

/**
 * Asks every source at once. Malformed hits are dropped, duplicate links within a group are merged, groups without
 * hits are left out, and a source that fails is reported in `failed` instead of failing the search.
 */
export async function runSearch(
  query: string,
  sources: readonly SearchSource[],
  { limit = 6, timeoutMs = 2000, pages }: RunSearchOptions = {},
): Promise<SearchOutcome> {
  const q = query.trim();
  if (normalize(q).length < MIN_QUERY_LENGTH) return { query: q, groups: [], failed: [] };

  const settled = await Promise.allSettled(
    sources.map((s) =>
      withTimeout(
        Promise.resolve().then(() => s.search(q)),
        timeoutMs,
      ),
    ),
  );

  const groups: SearchGroupResult[] = [];
  const failed: FeatureId[] = [];
  if (pages) {
    const pageHits = matchPages(q, pages).slice(0, limit);
    if (pageHits.length > 0) groups.push({ id: "pages", label: "Bereiche", hits: pageHits });
  }
  settled.forEach((result, i) => {
    const source = sources[i];
    if (!source) return;
    if (result.status === "rejected" || !Array.isArray(result.value)) {
      failed.push(source.id);
      return;
    }
    const seen = new Set<string>();
    const hits = result.value.filter((h): h is SearchHit => {
      if (!isHit(h) || seen.has(h.href)) return false;
      seen.add(h.href);
      return true;
    });
    if (hits.length > 0) groups.push({ id: source.id, label: source.label, hits: hits.slice(0, limit) });
  });
  return { query: q, groups, failed };
}
