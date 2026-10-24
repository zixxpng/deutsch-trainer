// Full-text sources (WS-05 task 5.1). Each implements the contract's SourceAdapter and, for the device pipeline,
// `fetchArticle`, which returns the paragraphs and topics the builder needs. Teaser sources (DW, tagesschau …) come
// with the daily feed and the apps' native fetch; they are not part of this module yet. Wikinews and Wikisource are
// left out: Wikinews' licence differs between language editions, and Wikisource's texts are mostly too old in
// spelling for learners.

import type { Level, SourceAdapter } from "@dt/core";
import { createRng } from "@dt/core";
import type { RawArticle } from "../build.js";
import { deutschLesen } from "./deutsch-lesen.js";
import { type Fetcher, categoryTitles, pageUrl, parsePage, randomTitles, titleFromUrl } from "./mediawiki.js";
import { featuredTitle } from "./wikipedia.js";

export interface Candidate {
  title: string;
  url: string;
}

export interface FullTextSource extends SourceAdapter {
  tier: "full";
  /** Where the requests go; asked against `NativeBridge.canFetchCrossOrigin` when the source has no CORS headers. */
  origin: string;
  license: RawArticle["license"];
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
    origin: spec.origin,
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

const START_LETTERS = [..."ABCDEFGHIKLMNOPRSTUVWZ"];

/**
 * `n` titles of a category for the day: the slice to read and the picks from it are seeded with the date. Several
 * names are tried in order (a wiki may rename a maintenance category); the first that has pages is used.
 */
export async function dailyFromCategory(
  bridge: Fetcher,
  api: string,
  categories: string | readonly string[],
  date: string,
  n: number,
): Promise<string[]> {
  for (const category of typeof categories === "string" ? [categories] : categories) {
    const rng = createRng(`${category}:${date}`);
    let titles = await categoryTitles(bridge, api, category, 50, rng.pick(START_LETTERS));
    if (titles.length < n) titles = [...titles, ...(await categoryTitles(bridge, api, category, 50))];
    if (titles.length > 0) return rng.shuffle([...new Set(titles)]).slice(0, n);
  }
  return [];
}

const ccBySa = (wiki: string) => (title: string, _url: string) =>
  `„${title}“ aus ${wiki}, Autorinnen und Autoren: siehe Versionsgeschichte der Seite`;

export const miniKlexikon = wikiSource({
  id: "miniklexikon",
  name: "MiniKlexikon",
  origin: "https://miniklexikon.zum.de",
  api: "https://miniklexikon.zum.de/api.php",
  levels: ["A1", "A2"],
  perDay: 4,
  attribution: ccBySa("dem MiniKlexikon"),
});

export const klexikon = wikiSource({
  id: "klexikon",
  name: "Klexikon",
  origin: "https://klexikon.zum.de",
  api: "https://klexikon.zum.de/api.php",
  levels: ["A2", "B1"],
  perDay: 4,
  attribution: ccBySa("dem Klexikon"),
});

const WIKIPEDIA_API = "https://de.wikipedia.org/w/api.php";
const LESENSWERT = ["Kategorie:Wikipedia:Lesenswert", "Kategorie:Lesenswert"];

export const wikipedia = wikiSource({
  id: "wikipedia",
  name: "Wikipedia",
  origin: "https://de.wikipedia.org",
  api: WIKIPEDIA_API,
  levels: ["B2", "C1"],
  perDay: 3,
  sections: 2,
  attribution: ccBySa("der deutschsprachigen Wikipedia"),
  // The article of the day, and two "lesenswerte" articles (reviewed by the community as well written).
  candidates: async (date, bridge) => {
    const featured = await featuredTitle(date, bridge);
    const readable = await dailyFromCategory(bridge, WIKIPEDIA_API, LESENSWERT, date, 2).catch(() => []);
    return [...new Set([...(featured ? [featured] : []), ...readable])];
  },
});

const WIKIVOYAGE_API = "https://de.wikivoyage.org/w/api.php";

/** Travel guides: places, their history and everyday life there, in plain present-tense German. */
export const wikivoyage = wikiSource({
  id: "wikivoyage",
  name: "Wikivoyage",
  origin: "https://de.wikivoyage.org",
  api: WIKIVOYAGE_API,
  levels: ["B1", "B2"],
  perDay: 2,
  sections: 2,
  attribution: ccBySa("Wikivoyage"),
  candidates: (date, bridge) => dailyFromCategory(bridge, WIKIVOYAGE_API, "Kategorie:Ausgewählte Artikel", date, 2),
});

export const FULL_TEXT_SOURCES: readonly FullTextSource[] = [
  miniKlexikon,
  klexikon,
  wikivoyage,
  wikipedia,
  deutschLesen,
];
