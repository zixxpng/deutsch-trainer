# Test fixtures (synthetic)

`lexicon/` holds shards built by `pipelines/lexicon` from its **synthetic** fixtures
(`pipelines/lexicon/test/fixtures`, hand-written test data, not downloaded). They are not real lexicon data.
`pipelines/lexicon/test/client-fixture.test.ts` rebuilds them and fails when this copy is stale; refresh with
`UPDATE_LEXICON_FIXTURES=1 pnpm --filter @dt/lexicon-pipeline test` and then `pnpm lint:fix`.
