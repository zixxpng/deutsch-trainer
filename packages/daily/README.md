# @dt/daily

Daily reading articles, YouTube shuffle, and feed ingestion.

**Owning workstreams:** [WS-05 (Daily articles)](../../docs/plan/workstreams/ws-05-articles.md) and [WS-06 (Listening)](../../docs/plan/workstreams/ws-06-listening.md)

## Articles (WS-05)

| Module | What it does |
| --- | --- |
| `articles/text.ts` | sentences, words, MediaWiki HTML to reading paragraphs, cutting to a word budget |
| `articles/readability.ts` | WSTF 1 and friends, CEFR estimate kept inside a source's level band, reading time |
| `articles/nouns.ts` | nouns and their gender from the determiners in the text (never guessed), lexicon override |
| `articles/exercises.ts` | glossary, article choice, word choice, word order; seeded with the article id |
| `articles/build.ts` | one raw page to a validated `Article` |
| `articles/sources/` | MiniKlexikon, Klexikon, Wikipedia (`SourceAdapter` + `fetchArticle`) |
| `articles/daily.ts` | a day's articles, "Heute für dich", merging kept days, filters |

`pnpm --filter @dt/daily test` runs the tests with coverage (threshold 80 % lines).
