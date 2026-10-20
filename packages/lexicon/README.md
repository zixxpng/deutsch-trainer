# @dt/lexicon

Offline German lexicon: lemma lookup for any inflected form, with article, plural, verb forms, government, meaning
and an example. Implements the `Lexicon` contract from `@dt/core`.

```ts
import { createLexicon, httpSource, indexedDbCache, tokenize } from "@dt/lexicon";

const lexicon = createLexicon({ source: httpSource("/lexicon/"), cache: indexedDbCache() });
await lexicon.lookup("Tischen"); // [der Tisch]
const tokens = tokenize("Der Film fängt um acht an.");
await lexicon.lookup("fängt", { tokens, index: 2 }); // [anfangen, fangen]
await lexicon.analyse("Wohnungssuche"); // via "compound": Wohnung + Suche, head first in `entries`
void lexicon.prefetch(); // on idle: cache the shards that cover most running text
```

## How a lookup works

1. **Spelling**: NFC, lowercase; if nothing matches, umlauts and ß are folded (`grosser` finds *größer* and *großer*).
2. **Inflection index**: every form points at its lemmas (`Tischen` → *Tisch*). Capitalised words list nouns
   first, lowercase words other parts of speech first; then the base form, then frequency.
3. **Separable verbs**: with the sentence (`tokens` + `index`), a finite verb whose particle closes the clause reads
   as the separable verb (*fängt … an* → *anfangen*), and tapping the particle finds its verb. Without a sentence a
   form that only exists in split position (*fang*) still names its verb.
4. **Compounds**: unknown words of six letters or more are split into known parts, with linking elements
   (*Wohnungs-suche*) and verb stems (*Schreib-tisch*). Fewest parts first, then the longest head; three-letter parts
   only in two-part compounds; no acronyms as parts. The head's entries come first. Splitting can still misread
   place names (*Romanshorn* = Roman + Horn); the coverage report lists the most frequent splits for review.

Results are `LexEntry` objects with `source` (Wiktionary attribution and page link, CC BY-SA 4.0).

## Data, cache and offline use

- `src/format.ts`: the data format v1 (shards and index, shard keys, lemma ids, form references), shared with the
  build pipeline in [`pipelines/lexicon`](../../pipelines/lexicon/README.md). Node loads it directly with type
  stripping, so it stays one self-contained file (erasable TypeScript, only `zod` at runtime).
- Sources: `httpSource(baseUrl, fetch?)` for static files (pass `NativeBridge.fetch` in the apps if needed),
  `staticSource(files)` for bundled data and tests. Everything from a source is validated with Zod once.
- Cache: `indexedDbCache()` stores validated shard JSON per data version; a new data version prunes the old one.
  The index is fetched on start and cached; offline, the cached index and shards are used. A shard that was never
  cached gives an empty result with `unavailable: true` (no exception). `memoryCache()` is the default.
- Parsed shards stay in an in-memory LRU (48 by default).

## Performance (12.4: p95 ≤ 30 ms from the cache)

`test/perf.test.ts`, Node with fake-indexeddb (a JavaScript IndexedDB; browsers' native one is usually faster),
measured on the shared development machine on 2026-10-19:

| Case | p50 | p95 |
| --- | --- | --- |
| Typical shard (≈ 60 KB JSON), read from IndexedDB on every lookup | 1.1 ms | 3.1 ms |
| Largest shard (≈ 1.5 MB JSON, at the 200 KB gzip budget), read from IndexedDB on every lookup | 34 ms | 46 ms |
| Reading session, memory cache on (largest shards) | 0.01 ms | 0.03 ms |

The first lookup in one of the few largest shards can take longer than 30 ms; later lookups in it are served from
memory. If that matters on phones, lower the shard budget in the pipeline (more, smaller shards).

**Owning workstream:** [WS-12 (Lexicon and dictionary data)](../../docs/plan/workstreams/ws-12-lexicon.md)
