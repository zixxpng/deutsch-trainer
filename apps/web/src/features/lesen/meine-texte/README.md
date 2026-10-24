# Meine Texte (bundled study texts)

These 19 Markdown files are the owner's own study notes: a reading text with coloured highlights (orange Nomen,
green Verben, blue Adjektive, pink Redemittel) and, in some files, their word notes under it. The owner asked on
2026-10-24 to ship all of them in the app ("Ship all 19 in the app"). The repository is private.

`catalog.ts` lists each file with its title, topic and origin. Lesen reads them with `parseStudyNote` from
`@dt/daily` and shows them under "Meine Texte".

## Before any public release

Some texts are not the owner's own writing. They are marked `thirdParty: true` in `catalog.ts` and **must be removed
before the app or the repository is made public** (CLAUDE.md §7: copyrighted web content only as headline, teaser and
link):

| File | Why |
| --- | --- |
| `fitness-fuer-den-kopf.md` | reads like a DW "Deutsch lernen" article |
| `angst-vor-der-natur.md` | reads like a DW "Top-Thema" article |
| `frankreich-balanceakt.md` | a summary of news reporting |
| `ki-assistenten.md` | a summary of news reporting |
| `manuel-neuer.md` | a summary of news reporting |

To remove a text, delete its file in `texte/` and its entry in `catalog.ts`. To remove all of them, delete this folder
and the `bundledTexts()` import in `../data/own.ts`; Lesen then shows only the texts the learner imports or pastes.
