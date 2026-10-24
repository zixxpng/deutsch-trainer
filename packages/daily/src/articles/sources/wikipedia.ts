// German Wikipedia "Artikel des Tages" through the Wikimedia featured-content feed (field `tfa`), falling back to
// the previous days when a day has none yet.

import { z } from "zod";
import type { Fetcher } from "./mediawiki.js";

const FeaturedSchema = z.object({
  tfa: z.object({ title: z.string(), titles: z.object({ canonical: z.string() }).optional() }).optional(),
});

export const featuredUrl = (date: string): string =>
  `https://api.wikimedia.org/feed/v1/wikipedia/de/featured/${date.replace(/-/g, "/")}`;

function previousDay(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** The title of the featured article of `date` (YYYY-MM-DD) or of up to `lookBack` days before; null when none. */
export async function featuredTitle(date: string, bridge: Fetcher, lookBack = 3): Promise<string | null> {
  let day = date;
  for (let i = 0; i <= lookBack; i++, day = previousDay(day)) {
    let res: Awaited<ReturnType<Fetcher["fetch"]>>;
    try {
      res = await bridge.fetch(featuredUrl(day), { headers: { Accept: "application/json" }, timeoutMs: 15_000 });
    } catch {
      return null;
    }
    if (res.status !== 200) continue;
    const parsed = FeaturedSchema.safeParse(await res.json<unknown>());
    const tfa = parsed.success ? parsed.data.tfa : undefined;
    if (tfa) return (tfa.titles?.canonical ?? tfa.title).replace(/_/g, " ");
  }
  return null;
}
