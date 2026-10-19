# @dt/lexicon

Offline German lexicon: lemma lookup for any inflected form, with article, plural, verb forms, meaning and example.

- `src/format.ts`: the lexicon data format v1 (shard and index schemas, spelling normalisation, shard keys, lemma ids
  and form references). Shared with the build pipeline in `pipelines/lexicon`, which loads it directly with Node's
  type stripping, so it stays a single self-contained file (erasable TypeScript, only `zod` at runtime).
- The lookup client implementing the `Lexicon` contract follows in WS-12 task 12.4.

The data itself is built by [`pipelines/lexicon`](../../pipelines/lexicon/README.md) and is licensed CC BY-SA 4.0
(see `pipelines/lexicon/LICENSE-DATA.md`); this package's code is not.

**Owning workstream:** [WS-12 (Lexicon and dictionary data)](../../docs/plan/workstreams/ws-12-lexicon.md)
