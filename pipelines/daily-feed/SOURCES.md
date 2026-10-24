# Daily reading sources (WS-05 task 5.1)

Full-text sources the device fetches itself (`packages/daily/src/articles/sources`). Each item carries its licence,
an attribution and the page URL; the reader shows them under the text and links the original.

| Source | Endpoint | Licence | CORS (web build) | Level band | Per day |
| --- | --- | --- | --- | --- | --- |
| MiniKlexikon | `https://miniklexikon.zum.de/api.php` (`list=random`, `action=parse`) | CC BY-SA 4.0 | `origin=*` | A1–A2 | 3 random pages |
| Klexikon | `https://klexikon.zum.de/api.php` (`list=random`, `action=parse`) | CC BY-SA 4.0 | `origin=*` | A2–B1 | 3 random pages |
| Wikipedia (de) | `https://api.wikimedia.org/feed/v1/wikipedia/de/featured/YYYY/MM/DD` (`tfa`), then `https://de.wikipedia.org/w/api.php` (`action=parse`, sections 0–2) | CC BY-SA 4.0 | yes | B2–C1 | the Artikel des Tages (falls back up to 3 days) |

Not verified yet: these hosts were blocked from the environment the code was written in, so the endpoints, the
`api.php` paths of the ZUM wikis and the licence version (4.0) still need one live check each. The e2e tests use
mocked responses in the same shape (`apps/web/e2e/fixtures/daily-sources.ts`).

Teaser sources (nachrichtenleicht, DW, tagesschau …) and the daily-feed Action (task 5.7) are not built yet.
