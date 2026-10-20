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
`--content <dir>` to check another folder. The QA rules over generated items (task 2.8: duplicates, missing
explanations, ambiguous answers, level fit) come with the ported generators.

Runs with Node's built-in type stripping (Node 22.18+ or 24) through `@dt/content/ts-hooks`, so keep to erasable
TypeScript syntax.

**Owning workstreams:** [WS-02 (Content and engine port)](../../docs/plan/workstreams/ws-02-content-port.md), [WS-11 (Quality, legal and release)](../../docs/plan/workstreams/ws-11-launch.md)
