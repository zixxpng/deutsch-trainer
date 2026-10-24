import type { Fetcher } from "../src/articles/sources/mediawiki.js";

/**
 * A fake NativeBridge.fetch: the first route whose pattern matches the URL answers (a string as the page text, anything
 * else as JSON); anything else is a 404.
 */
export function fakeBridge(routes: [RegExp, unknown | (() => never)][]): Fetcher & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async fetch(url) {
      calls.push(url);
      const route = routes.find(([re]) => re.test(url));
      if (!route) return { status: 404, text: async () => "", json: async () => ({}) as never };
      const body = typeof route[1] === "function" ? (route[1] as () => never)() : route[1];
      return {
        status: 200,
        text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
        json: async <T>() => body as T,
      };
    },
  };
}
