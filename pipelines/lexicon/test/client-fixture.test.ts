// The lookup client (packages/lexicon) is tested against shards built by this pipeline from the synthetic
// fixtures. This test rebuilds them and fails when the committed copy is stale.
// Refresh with: UPDATE_LEXICON_FIXTURES=1 pnpm --filter @dt/lexicon-pipeline test, then pnpm lint:fix
// (the committed copy is formatted by Biome, so the comparison is on parsed JSON).

import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { buildLexicon } from "../src/build.ts";
import { KAIKKI_SAMPLE, freqLines } from "./helpers.ts";

const TARGET = join(import.meta.dirname, "../../../packages/lexicon/test/fixtures/lexicon");

function snapshot(dir: string): Record<string, unknown> {
  const read = (path: string): unknown => JSON.parse(readFileSync(join(dir, path), "utf8"));
  const out: Record<string, unknown> = { "index.json": read("index.json") };
  for (const f of readdirSync(join(dir, "shards")).sort()) out[`shards/${f}`] = read(`shards/${f}`);
  return out;
}

it("keeps the lookup client's fixture shards in sync with the pipeline", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lexicon-client-fixture-"));
  const lines = freqLines();
  await buildLexicon({
    kaikki: KAIKKI_SAMPLE,
    frequency: { lines, format: "counts", total: lines.length },
    outDir: dir,
    sources: [
      {
        id: "synthetic-fixture",
        name: "Synthetic test fixture (pipelines/lexicon/test/fixtures), not real data",
        url: "https://github.com/zixxpng/deutsch-trainer/tree/main/pipelines/lexicon/test/fixtures",
        license: "CC-BY-SA-4.0",
        attribution: "Deutsch-Trainer test fixture",
      },
    ],
    prefetch: 4,
    now: new Date("2026-10-19T00:00:00Z"),
  });
  if (process.env.UPDATE_LEXICON_FIXTURES === "1") {
    rmSync(TARGET, { recursive: true, force: true });
    cpSync(join(dir, "index.json"), join(TARGET, "index.json"));
    cpSync(join(dir, "shards"), join(TARGET, "shards"), { recursive: true });
  }
  expect(snapshot(TARGET)).toEqual(snapshot(dir));
});
