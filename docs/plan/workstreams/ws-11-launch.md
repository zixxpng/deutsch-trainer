# WS-11 Quality, legal and launch

**Wave** 3 (11.1 and 11.5 run continuously from Wave 2) · **Size** L · **Lanes** 2 (11a quality and security, 11b legal, community and launch)
**Owns** `e2e/` (cross-feature suites), `.github/workflows/nightly-*.yml`, `docs/legal`, `apps/web/src/features/legal` (Datenschutz, Lizenzen, Impressum if needed), `CONTRIBUTING.md`, issue templates
**Depends on** feature-complete builds (Gate 2); owner details for legal pages · **Unblocks** Gate 3 (release)

## Goal

Release a platform that is reliable, accessible, fast, private by design, legally sound, and ready for other people to
use and contribute to.

## Tasks

**11.1 End-to-end suites** (11a)
- Cross-feature journeys, nightly: new learner → onboarding → placement → Heute → exercise round → Anki import → flashcards → article →
  daily YouTube shuffle → role-play (mocked AI in CI; optional local-model smoke on a maintainer machine) → backup → restore in a second browser context.
  Run against the web build and the desktop build.
- Acceptance: green for 7 consecutive nights before launch.

**11.2 Accessibility audit** (11a)
- axe on every route (no serious or critical violations), manual checks with VoiceOver (iOS, macOS) and TalkBack, keyboard-only journeys, zoom to 200 %.

**11.3 Performance** (11a)
- Lighthouse CI budgets from conventions on Heute, Kurs chapter, reader, exercise, flashcards; bundle analysis; image and font audit.

**11.4 Security review** (11a)
- Secret scan of the built bundles and the repository history, key storage review (keys only on the device, never in logs or default backups),
  prompt-injection tests (role-play and grading inputs that try to change instructions), sanitising of fetched HTML and imported Anki HTML,
  Tauri allow-lists (http hosts, file access), dependency audit, Content Security Policy for the web app.

**11.5 Content QA sweep** (11a, continuous)
- Regular check of a sample of generated exercises across levels for wrong answers and ambiguity (builds on WS-02's QA script), run by a
  Claude Code subagent during development or a local model on a maintainer machine (no API costs); report triage in issues; owner spot checks.

**11.6 Legal and privacy pages** (11b) — needs owner decision 9
- Datenschutz: the app stores everything on the device and has no server; what leaves the device and when (daily sources, YouTube after the click,
  the AI provider the learner chose, LanguageTool on request); the learner's relationship with their AI provider (their terms apply; the Mistral free
  tier trains on data); self-hosted fonts; no tracking.
- Impressum for the GitHub Pages website if required (owner checks; placeholders until then).
- Two-click consent for YouTube embeds; licenses page (MIT for code; CC BY-SA and CC BY attributions for Wiktionary, Klexikon, Wikipedia, Wikinews,
  Tatoeba; OFL fonts; voice licenses; source list).
- Recommend a legal check by the owner (the plan is not legal advice).

**11.7 Community** (11b)
- `CONTRIBUTING.md` (how to add content with schemas, run checks, review rules), issue templates (content error, bug, feature idea),
  in-app "Fehler melden" (opens a prefilled GitHub issue form in the browser with the exercise id; nothing is sent automatically), code of conduct.

**11.8 Beta and launch** (11b)
- Private beta with 10–20 learners across levels (web app link, desktop and Android builds); feedback via a GitHub issue form; triage and fixes;
  release checklist (version tag, German release notes, install guides from WS-09, social preview image, first-visit intro on Heute, README for users).
- Make the GitHub repository public only after the owner approves (personal data already removed).

## Definition of done (Gate 3)

All suites green, audits passed, privacy and license pages live (Impressum if required), beta feedback addressed, owner approves the release.

## Kickoff prompt

```
You are implementing WS-11 (Quality, legal and launch), lane <11a|11b>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md, contracts.md and workstreams/ws-11-launch.md.
Lane 11a: 11.1–11.5 (start 11.1 and 11.5 as soon as features are merged behind flags). Lane 11b: 11.6–11.8.
Legal texts are drafts for the owner to check; never invent the owner's personal details — leave clearly marked placeholders.
```
