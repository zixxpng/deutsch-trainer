// Reading MediaWiki wikis (Klexikon, MiniKlexikon, Wikipedia) through their action API. Every response is validated;
// `origin=*` makes anonymous requests CORS-friendly, so the web build can fetch these sources itself.

import type { NativeBridge } from "@dt/core";
import { z } from "zod";
import { htmlToParagraphs } from "../text.js";

export type Fetcher = Pick<NativeBridge, "fetch">;

const RandomSchema = z.object({
  query: z.object({ random: z.array(z.object({ title: z.string(), ns: z.number() })) }),
});

const MembersSchema = z.object({
  query: z.object({ categorymembers: z.array(z.object({ title: z.string(), ns: z.number() })) }),
});

const ParseSchema = z.object({
  parse: z.object({
    title: z.string(),
    text: z.string(),
    categories: z
      .array(z.object({ category: z.string(), hidden: z.boolean().optional() }))
      .optional()
      .default([]),
  }),
});

export class SourceError extends Error {}

async function getJson<T>(bridge: Fetcher, url: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<T> {
  const res = await bridge.fetch(url, { headers: { Accept: "application/json" }, timeoutMs: 15_000 });
  if (res.status !== 200) throw new SourceError(`HTTP ${res.status} for ${url}`);
  const parsed = schema.safeParse(await res.json<unknown>());
  if (!parsed.success) throw new SourceError(`Unexpected response from ${url}`);
  return parsed.data;
}

const query = (params: Record<string, string>) =>
  new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params }).toString();

/** Titles of random articles (main namespace). */
export async function randomTitles(bridge: Fetcher, api: string, limit: number): Promise<string[]> {
  const data = await getJson(
    bridge,
    `${api}?${query({ action: "query", list: "random", rnnamespace: "0", rnlimit: String(limit) })}`,
    RandomSchema,
  );
  return data.query.random.filter((r) => r.ns === 0).map((r) => r.title);
}

/**
 * Article titles in a category, from a sort-key prefix on: a large category ("Lesenswert" has thousands of pages) is
 * read a slice at a time, starting at a different letter each day.
 */
export async function categoryTitles(
  bridge: Fetcher,
  api: string,
  category: string,
  limit: number,
  startPrefix?: string,
): Promise<string[]> {
  const params: Record<string, string> = {
    action: "query",
    list: "categorymembers",
    cmtitle: category,
    cmnamespace: "0",
    cmtype: "page",
    cmlimit: String(limit),
  };
  if (startPrefix) params.cmstartsortkeyprefix = startPrefix;
  const data = await getJson(bridge, `${api}?${query(params)}`, MembersSchema);
  return data.query.categorymembers.filter((m) => m.ns === 0).map((m) => m.title);
}

export interface ParsedPage {
  title: string;
  paragraphs: string[];
  categories: string[];
}

/** The reading paragraphs and visible categories of a page (the lead and the first sections, or `section`). */
export async function parsePage(bridge: Fetcher, api: string, title: string, section?: number): Promise<ParsedPage> {
  const params: Record<string, string> = {
    action: "parse",
    page: title,
    prop: "text|categories",
    redirects: "1",
    disableeditsection: "1",
    disabletoc: "1",
  };
  if (section !== undefined) params.section = String(section);
  const data = await getJson(bridge, `${api}?${query(params)}`, ParseSchema);
  return {
    title: data.parse.title,
    paragraphs: htmlToParagraphs(data.parse.text),
    categories: data.parse.categories.filter((c) => !c.hidden).map((c) => c.category.replace(/_/g, " ")),
  };
}

/** The page URL of a title on a wiki whose articles live under /wiki/. */
export const pageUrl = (origin: string, title: string): string =>
  `${origin}/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;

/** The title in a /wiki/ page URL. */
export function titleFromUrl(url: string): string {
  const path = new URL(url).pathname;
  return decodeURIComponent(path.slice(path.indexOf("/wiki/") + 6)).replace(/_/g, " ");
}
