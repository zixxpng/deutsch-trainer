# pipelines/content-qa

`pnpm content:check` (runs in CI). Validates every JSON file under `content/` with the schemas from `@dt/content`
(built on the `@dt/core` contracts), then checks rules across files: unique ids, references (scenarios, Redemittel
categories, grammar pages, topics and generator indices), file names and folders, sanitised grammar HTML and
Redemittel gap syntax. If everything passes, it also compiles the content in memory, so the build cannot fail on content
that passed the check. Any problem exits with code 1 and one line per problem:

```
content:check found 1 problem(s) in 1 file(s):
  content/levels/b2/chapters/b2-03.json: $.modules[1].skills[0]: Invalid enum value. Expected 'L' | 'H' | 'S' | 'W', received 'X'
```

Files outside the compiled folders (`listening/`, `decks/` …) are only checked for JSON syntax. Use
`--content <dir>` to check another folder.

## Content QA over generated exercises (task 2.8)

After the schema check passes, `content:check` generates 300 seeded draws for every topic plus every row of every bank,
the pronoun deck and "Meine Fehler" (about 23,600 exercises; about 1.5 s) and runs the rules in `src/qa/rules.ts`:
schema, empty prompt or explanation, unfilled placeholders, empty answers, answer not among the options, duplicate or
too few options, options that typed answers cannot tell apart, gap counts, tiles, Kasus slots, unbalanced German quotes,
sentences too long for the level, key conflicts, duplicate exercises and ambiguous typed answers (the same gap with
different answers). It writes [`report/qa-report.md`](report/qa-report.md) and `report/qa-report.json` (deterministic,
only for the repository's own content; a test fails if they are out of date).

Severe findings fail the check unless [`allowlist.json`](allowlist.json) lists them; every entry needs a `reason` and
an `action` (`accept`, `fix-in-content`, `ask-owner`) and matches by `rule`, optional `topic`, exact `keys` or a
`keyPattern`. Warnings never fail; reviewed ones are listed too, so "open" in the report means "not reviewed yet".
Entries that match nothing are reported as stale. Options: `--items <n>` (draws per topic), `--no-write`.

Runs with Node's built-in type stripping (Node 22.18+ or 24) through `@dt/content/ts-hooks`, so keep to erasable
TypeScript syntax.

**Owning workstreams:** [WS-02 (Content and engine port)](../../docs/plan/workstreams/ws-02-content-port.md), [WS-11 (Quality, legal and release)](../../docs/plan/workstreams/ws-11-launch.md)
