# Daily reading sources (WS-05 task 5.1)

Full-text sources the device fetches itself (`packages/daily/src/articles/sources`). Each item carries its licence,
an attribution and the page URL; the reader shows them under the text and links the original.

| Source | Endpoint | Licence | CORS (web build) | Level band | Per day |
| --- | --- | --- | --- | --- | --- |
| MiniKlexikon | `https://miniklexikon.zum.de/api.php` (`list=random`, `action=parse`) | CC BY-SA 4.0 | `origin=*` | A1–A2 | 3 random pages |
| Klexikon | `https://klexikon.zum.de/api.php` (`list=random`, `action=parse`) | CC BY-SA 4.0 | `origin=*` | A2–B1 | 3 random pages |
| Wikivoyage (de) | `https://de.wikivoyage.org/w/api.php` (`list=categorymembers` of „Ausgewählte Artikel“, `action=parse`, sections 0–2) | CC BY-SA 4.0 | `origin=*` | B1–B2 | 2 pages, picked by the date |
| Wikipedia (de) | `https://api.wikimedia.org/feed/v1/wikipedia/de/featured/YYYY/MM/DD` (`tfa`), then `https://de.wikipedia.org/w/api.php` (`action=parse`, sections 0–2); also `list=categorymembers` of „Lesenswert“ | CC BY-SA 4.0 | yes | B2–C1 | the Artikel des Tages (falls back up to 3 days) and 2 lesenswerte articles |
| Deutsch-Lesen.com | `https://deutsch-lesen.com/B2/` (newest articles), then `https://deutsch-lesen.com/article/<slug>/<LEVEL>/` (server-rendered HTML, no API or feed) | CC BY-NC 4.0 (owner decision, CCR-060: only while the app is free and without ads) | no: the local server relays it in `pnpm dev` and `vite preview`; apps and daily feed | B1–C1 | the 4 newest articles, read at B2, B2, C1 and B1, whole and with their section headings |

Not verified yet: these hosts were blocked from the environment the code was written in, so the endpoints, the
`api.php` paths of the ZUM wikis and the licence version (4.0) still need one live check each. The e2e tests use
mocked responses in the same shape (`apps/web/e2e/fixtures/daily-sources.ts`).

Deutsch-Lesen.com was checked live on 2026-10-24. The parser reads its articles (the text ends at the article's
footer). The site sends no CORS headers. When the app runs on the local Vite server (`pnpm dev`, `vite preview`), that
server forwards it under `/_sources/deutsch-lesen` (owner decision, 2026-10-24; `apps/web/vite.config.ts`,
`features/lesen/data/relay.ts`). On a static host the web build leaves it out without reporting it
(`canFetchCrossOrigin`); the apps' native fetch and the daily feed can read it directly. Its quiz is not taken over because the answers are not in the
page; the reader links to it. Attribution follows the site's rules: title, „Deutsch-Lesen.com“, a link to the article
and the licence with its link; the text is not shortened.

Teaser sources (nachrichtenleicht, DW, tagesschau …) and the daily-feed Action (task 5.7) are not built yet.
