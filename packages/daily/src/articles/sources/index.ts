// Full-text sources (WS-05 task 5.1). Each implements the contract's SourceAdapter and, for the device pipeline,
// `fetchArticle`, which returns the paragraphs and topics the builder needs. Teaser sources (DW, tagesschau …) come
// with the daily feed and the apps' native fetch; they are not part of this module yet.

import type { Level, SourceAdapter } from "@dt/core";
import type { RawArticle } from "../build.js";
import { type Fetcher, pageUrl, parsePage, randomTitles, titleFromUrl } from "./mediawiki.js";
import { featuredTitle } from "./wikipedia.js";

export interface Candidate {
  title: string;
  url: string;
}

export interface FullTextSource extends SourceAdapter {
  tier: "full";
  license: "CC-BY-SA";
  fetchCandidates(date: string, bridge: Fetcher): Promise<Candidate[]>;
  fetchFull(url: string, bridge: Fetcher): Promise<{ text: string; attribution: string }>;
  fetchArticle(candidate: Candidate, date: string, bridge: Fetcher): Promise<RawArticle>;
}

interface WikiSpec {
  id: string;
  name: string;
  origin: string;
  /** The wiki's action API. */
  api: string;
  levels: Level[];
  /** Candidates per day. */
  perDay: number;
  attribution: (title: string, url: string) => string;
  candidates?: (date: string, bridge: Fetcher) => Promise<string[]>;
  /** Wikipedia: the lead and up to two sections; the kids' wikis are short enough to read whole. */
  sections?: number;
}

const articleId = (sourceId: string, title: string) =>
  `${sourceId}-${title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;

function wikiSource(spec: WikiSpec): FullTextSource {
  const apiUrl = spec.api;

  async function load(title: string, bridge: Fetcher) {
    if (spec.sections === undefined) return parsePage(bridge, apiUrl, title);
    const parts = [];
    for (let s = 0; s <= spec.sections; s++) {
      try {
        parts.push(await parsePage(bridge, apiUrl, title, s));
      } catch (e) {
        if (s === 0) throw e;
        break;
      }
    }
    const first = parts[0];
    return { title: first?.title ?? title, paragraphs: parts.flatMap((p) => p.paragraphs), categories: [] };
  }

  return {
    id: spec.id,
    name: spec.name,
    tier: "full",
    license: "CC-BY-SA",
    cors: true,
    levels: spec.levels,
    async fetchCandidates(date, bridge) {
      const titles = spec.candidates
        ? await spec.candidates(date, bridge)
        : await randomTitles(bridge, apiUrl, spec.perDay);
      return titles.map((title) => ({ title, url: pageUrl(spec.origin, title) }));
    },
    async fetchFull(url, bridge) {
      const page = await load(titleFromUrl(url), bridge);
      return { text: page.paragraphs.join("\n\n"), attribution: spec.attribution(page.title, url) };
    },
    async fetchArticle(candidate, date, bridge) {
      const page = await load(candidate.title, bridge);
      const url = pageUrl(spec.origin, page.title);
      return {
        id: articleId(spec.id, page.title),
        date,
        title: page.title,
        paragraphs: page.paragraphs,
        source: { id: spec.id, name: spec.name, url },
        license: "CC-BY-SA",
        attribution: spec.attribution(page.title, url),
        levels: spec.levels,
        topics: page.categories.slice(0, 3),
      };
    },
  };
}

const ccBySa = (wiki: string) => (title: string, _url: string) =>
  `„${title}“ aus ${wiki}, Autorinnen und Autoren: siehe Versionsgeschichte der Seite`;

export const miniKlexikon = wikiSource({
  id: "miniklexikon",
  name: "MiniKlexikon",
  origin: "https://miniklexikon.zum.de",
  api: "https://miniklexikon.zum.de/api.php",
  levels: ["A1", "A2"],
  perDay: 3,
  attribution: ccBySa("dem MiniKlexikon"),
});

export const klexikon = wikiSource({
  id: "klexikon",
  name: "Klexikon",
  origin: "https://klexikon.zum.de",
  api: "https://klexikon.zum.de/api.php",
  levels: ["A2", "B1"],
  perDay: 3,
  attribution: ccBySa("dem Klexikon"),
});

export const wikipedia = wikiSource({
  id: "wikipedia",
  name: "Wikipedia",
  origin: "https://de.wikipedia.org",
  api: "https://de.wikipedia.org/w/api.php",
  levels: ["B2", "C1"],
  perDay: 1,
  sections: 2,
  attribution: ccBySa("der deutschsprachigen Wikipedia"),
  candidates: async (date, bridge) => {
    const title = await featuredTitle(date, bridge);
    return title ? [title] : [];
  },
});

export const FULL_TEXT_SOURCES: readonly FullTextSource[] = [miniKlexikon, klexikon, wikipedia];
