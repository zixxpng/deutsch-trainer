// Deutsch-Lesen.com: short news articles for learners, each written at six levels (A1–C2), new ones every day. The
// texts are under CC BY-NC 4.0: shown in full while the app is free and without ads (CLAUDE.md §7, CCR-060). There is
// no API or feed, so the source reads the level's article list and the article pages (server-rendered HTML). Each
// article keeps its section headings as "## " paragraphs, which also makes it a telc Teil 1 text.

import type { Level } from "@dt/core";
import type { RawArticle } from "../build.js";
import { countWords, decodeEntities } from "../text.js";
import type { Candidate, FullTextSource } from "./index.js";
import { type Fetcher, SourceError } from "./mediawiki.js";

export const DEUTSCH_LESEN_ORIGIN = "https://deutsch-lesen.com";
const NAME = "Deutsch-Lesen.com";

/** The newest articles of the day and the level each is read at: mostly B2 (the telc goal), one above, one below. */
const DAILY_LEVELS: readonly Level[] = ["B2", "B2", "C1", "B1"];
const LEVEL_CODES = new Set<string>(["A1", "A2", "B1", "B2", "C1", "C2"]);

async function getHtml(bridge: Fetcher, url: string): Promise<string> {
  const res = await bridge.fetch(url, { headers: { Accept: "text/html" }, timeoutMs: 15_000 });
  if (res.status !== 200) throw new SourceError(`HTTP ${res.status} for ${url}`);
  return res.text();
}

const articleUrl = (slug: string, level: Level) => `${DEUTSCH_LESEN_ORIGIN}/article/${slug}/${level}/`;

/** The slug and level of an article URL (`/article/<slug>/` or `/article/<slug>/<LEVEL>/`). */
export function parseArticleUrl(url: string): { slug: string; level: Level | undefined } {
  const m = /\/article\/([^/?#]+)(?:\/([A-C][12]))?/.exec(new URL(url).pathname);
  if (!m?.[1]) throw new SourceError(`Not a Deutsch-Lesen.com article: ${url}`);
  const level = m[2] && LEVEL_CODES.has(m[2]) ? (m[2] as Level) : undefined;
  return { slug: decodeURIComponent(m[1]), level };
}

/** Article slugs on a list page, in page order (newest first), each once. */
export function articleSlugs(html: string): string[] {
  const seen = new Set<string>();
  for (const m of html.matchAll(/href="(?:https:\/\/deutsch-lesen\.com)?\/article\/([^/"?#]+)\/?/g)) {
    if (m[1]) seen.add(decodeURIComponent(m[1]));
  }
  return [...seen];
}

const clean = (html: string) =>
  decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?)“])/g, "$1")
    .replace(/([„(])\s+/g, "$1")
    .trim();

/** Page parts that never hold the article text. */
const DROP = /<(script|style|noscript|svg|nav|header|footer|form|figure|button|aside)\b[\s\S]*?<\/\1\s*>/gi;
/** Headings that end the article: the quiz, related articles, the newsletter, comments. */
const END_HEADING = /^(quiz|weiterlesen|verpasse|newsletter|kommentare|mehr artikel)/i;
/** Paragraphs that end the article: the source note and the licence line. */
const END_PARAGRAPH = /^(dieser text greift|lizenz|quelle\b|text bewerten|dein feedback)/i;
/** Lines around the text that are not part of it: image credit, level switch, date. */
const META = /^(bild\b|foto\b|sprachniveau|\d{1,2}\.\s*\p{L}+\s+\d{4})/iu;

export interface DeutschLesenPage {
  title: string;
  /** Reading paragraphs, section headings as "## " paragraphs. */
  paragraphs: string[];
  /** The article's category (Politik, Wissenschaft …), when the page names it. */
  topics: string[];
}

/** The title, the text with its section headings and the category of an article page. */
export function parseArticlePage(html: string): DeutschLesenPage {
  // The article ends with its <footer> (source note, licence); rating, comments and sharing come after it.
  const end = html.search(/<\/article\s*>/i);
  const body = (end > 0 ? html.slice(0, end) : html).replace(DROP, " ");
  let title = "";
  let titleAt = -1;
  const out: string[] = [];
  for (const m of body.matchAll(/<(h[1-4]|p)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)) {
    const tag = (m[1] ?? "").toLowerCase();
    const text = clean(m[2] ?? "");
    if (!text) continue;
    if (!title) {
      if (tag === "h1") {
        title = text;
        titleAt = m.index ?? 0;
      }
      continue;
    }
    if (tag !== "p") {
      if (END_HEADING.test(text)) break;
      if (text === title) continue;
      if (out.at(-1)?.startsWith("## ")) out.pop();
      out.push(`## ${text}`);
      continue;
    }
    if (END_PARAGRAPH.test(text)) break;
    if (META.test(text) || countWords(text) < 4) continue;
    out.push(text);
  }
  while (out.at(-1)?.startsWith("## ")) out.pop();
  // The category link sits above the title; the footer lists every category after it.
  const category = /href="(?:https:\/\/deutsch-lesen\.com)?\/category\/([^/"?#]+)\//.exec(body.slice(0, titleAt));
  return { title, paragraphs: out, topics: category?.[1] ? [decodeURIComponent(category[1])] : [] };
}

const attribution = (title: string, level: Level) =>
  `„${title}“ von Deutsch-Lesen.com (Niveau ${level}), in eigenen Worten nach einer Quelle geschrieben`;

async function load(url: string, bridge: Fetcher): Promise<DeutschLesenPage> {
  const page = parseArticlePage(await getHtml(bridge, url));
  if (!page.title || page.paragraphs.length === 0) throw new SourceError(`No article text at ${url}`);
  return page;
}

export const deutschLesen: FullTextSource = {
  id: "deutsch-lesen",
  name: NAME,
  origin: DEUTSCH_LESEN_ORIGIN,
  tier: "full",
  license: "CC-BY-NC",
  // The site sends no CORS headers (checked 2026-10-24), so only a native fetch or the daily feed can read it.
  cors: false,
  levels: ["B1", "B2", "C1"],
  async fetchCandidates(_date, bridge) {
    const slugs = articleSlugs(await getHtml(bridge, `${DEUTSCH_LESEN_ORIGIN}/B2/`));
    return slugs
      .slice(0, DAILY_LEVELS.length)
      .map((slug, i): Candidate => ({ title: slug, url: articleUrl(slug, DAILY_LEVELS[i] ?? "B2") }));
  },
  async fetchFull(url, bridge) {
    const page = await load(url, bridge);
    return {
      text: page.paragraphs.join("\n\n"),
      attribution: attribution(page.title, parseArticleUrl(url).level ?? "B2"),
    };
  },
  async fetchArticle(candidate, date, bridge): Promise<RawArticle> {
    const { slug, level = "B2" } = parseArticleUrl(candidate.url);
    const page = await load(candidate.url, bridge);
    const url = articleUrl(slug, level);
    return {
      id: `deutsch-lesen-${slug}-${level.toLowerCase()}`,
      date,
      title: page.title,
      paragraphs: page.paragraphs,
      source: { id: "deutsch-lesen", name: NAME, url },
      license: "CC-BY-NC",
      attribution: attribution(page.title, level),
      levels: [level],
      topics: page.topics,
      whole: true,
    };
  },
};
