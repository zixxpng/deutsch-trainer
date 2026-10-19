# Workstream briefs

Every brief has the same structure: wave, size, lanes, owned paths, dependencies, goal, numbered tasks with
acceptance criteria, tests, definition of done, and a kickoff prompt to paste into a subagent.

| WS | Brief | Wave | Lanes | Covers request |
| --- | --- | --- | --- | --- |
| WS-00 | [Foundation and contracts](ws-00-foundation.md) | 0 | 1 | — |
| WS-01 | [Design system, shell and navigation](ws-01-design-system.md) | 1 | 2 | 7 |
| WS-02 | [Content and engine port](ws-02-content-port.md) | 1 | 4 | — (keeps everything that exists) |
| WS-03 | [Grading and correction engine](ws-03-grader.md) | 1–2 | 4 | 3 |
| WS-04 | [Rollenspiel 2.0](ws-04-rollenspiel.md) | 2 | 4 | 2 |
| WS-05 | [Daily articles](ws-05-articles.md) | 2 | 4 | 1 |
| WS-06 | [Listening: daily YouTube shuffle](ws-06-listening.md) | 2 | 4 | 4 |
| WS-07 | [Flashcards, Anki import and spaced repetition](ws-07-flashcards.md) | 2 | 4 | 5 |
| WS-08 | [Beginner levels A1–B1](ws-08-beginner-levels.md) | own clock (books) | 5 | 6 |
| WS-09 | [Device platform: storage, backup, AI setup, apps](ws-09-platform.md) | 1 and 3 | 2 | constraints (no login, free AI, on device) |
| WS-10 | [Learner model, Heute, onboarding, exams](ws-10-learner-model.md) | 3 | 3 | 8 |
| WS-11 | [Quality, legal and release](ws-11-launch.md) | 3 | 2 | — |
| WS-12 | [Lexicon and dictionary data](ws-12-lexicon.md) | 1 | 2 | 1, 5 (supporting) |

Guides used by several workstreams: [book extraction](../guides/book-extraction.md) (WS-08), [free AI](../guides/free-ai.md) (WS-03, WS-04, WS-05, WS-09).

Maximum parallelism: Wave 1 runs about 10 lanes, Wave 2 about 14. In practice 4–6 concurrent agents keep review load
manageable for one coordinator.
