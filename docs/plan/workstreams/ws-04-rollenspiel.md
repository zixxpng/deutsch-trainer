# WS-04 Rollenspiel 2.0 (dynamic, natural conversations)

**Wave** 2 · **Size** XL · **Lanes** 4 (4a scenarios v2 and scripted dialogues, 4b prompts and conversation engine, 4c chat UI, 4d evals and learner simulator)
**Owns** `apps/web/src/features/sprechen`, `content/scenarios`, `packages/ai/prompts/roleplay`, `evals/roleplay`
**Depends on** WS-09 `AIClient` implementations (mock until ready), WS-03 `GradeError` format and feedback components, WS-01 components, WS-07 `addCard` (stub) · **Unblocks** WS-10 (speaking parts of mock exams)

## Goal

Role-plays that feel like talking to a real person, running on the learner's own free or local AI: replies stream in
immediately, the partner has a personality and an agenda, remembers what was said, reacts to content, and speaks at the
learner's level. Without AI, a good guided and scripted mode remains. A1 through C1.

## Design

```
learner message ──► roleplayTurn (stream) ── partner reply in character ──► chat
        │              persona + stage + goals done + level rules + history
        └─► roleplayCoach (json) ── corrections, natural alternative, goals done, stage, 3 hints
               mode "turn": after every message (if the provider's limits allow)
               mode "session": once at the end (default on low-limit providers)
```

- Runs entirely on the device through `AIClient`; prompts in `packages/ai/prompts/roleplay` (versioned).
- **Request budget**: 1 request per turn (partner) + coaching per turn **or** 1 request at the end. The app picks the default from the
  provider's limits (e.g. OpenRouter free: "session" mode; local model or Groq: "turn" mode) and lets the learner switch.
- **Actor prompt**: persona card, scenario, current stage and its complication, goals done, level constraints, naturalness guide,
  history (last ~16 turns plus a running summary). Temperature ~0.8.
- **Coach prompt**: strict JSON (`CoachResult`), temperature 0, validated and repaired; spans must quote the learner's text.
- Open models vary: prompts are tested per recommended model (4d) and kept short and explicit.

### Naturalness guide (in the actor prompt; examples per level)

- Spoken German: contractions (*gibt's, hab ich, 'ne*), particles (*ja, doch, mal, halt, eben*) from B1, sparing fillers (*na ja, also, hm*),
  a reaction before content (*Oh, das tut mir leid. …*).
- 1–3 sentences per turn, at most one question, varied openings, refers back to details the learner gave.
- Emotions and realism from persona traits; complications appear at the right stage; never lectures, never switches to English,
  never mentions being an AI or an exercise.
- Level control: A1 present tense and Perfekt, ≤ 10 words per sentence, frequent words; A2 simple subordinate clauses; B1 everyday speed;
  B2 idioms and opinions; C1 nuance and register shifts.
- If the learner is lost (very short or off-topic twice), the partner simplifies and rephrases naturally.

## Tasks

**4.1 Scenario schema v2 and migration** (4a)
- Upgrade the 112 scenarios to `Scenario` v2: persona (name, role, register, traits, speaking style, hidden agenda, opening), goals with ids,
  2–4 stages with complications, level constraints, target vocabulary. AI-assisted conversion by a Claude Code subagent during development
  (no API key), then review; keep ids. Add ~40 A1–B1 scenarios with WS-08 (Bäckerei, Arzttermin, Wohnungssuche, Bürgeramt, Jobcenter, Elternabend …).
- Acceptance: all scenarios validate; each dialog has ≥ 3 goals and ≥ 2 stages.

**4.2 Scripted dialogues for the no-AI mode** (4a)
- For the 30 most important everyday scenarios (all levels, focus A1–B1): branching dialogue trees with several partner lines per node,
  expected learner intents (keywords, patterns, example answers), and feedback per branch. Learner types freely; WS-03 deterministic layers and
  intent matching choose the branch; "Ich weiß nicht" shows two example answers.
- Guided mode for all other scenarios: goal-by-goal prompts with Redemittel and a model answer at the end (current behaviour, improved).
- Acceptance: each scripted dialogue covers ≥ 3 goals, ≥ 8 nodes, works offline.

**4.3 Conversation engine** (4b)
- `roleplayTurn` and `roleplayCoach` tasks (contracts section 9) with streaming, abort, rate-limit handling (clear German message, switch to
  guided mode), history trimming with running summary, coach state fed into the next turn, JSON repair.
- Provider profiles: default coaching mode, max history, temperature per recommended model.
- Acceptance: first token appears within 2 s on Groq and on a local 12–14B model on Apple Silicon (measured); no crash on malformed JSON.

**4.4 Chat UI** (4c)
- Streaming bubbles; corrections under the learner's bubble (collapsed count, expandable; WS-03 components); goal checklist that ticks itself;
  stage indicator; provider badge ("Lokal", "OpenRouter" …).
- Help: "Tipp" (three suggested replies to tap and edit), "Wie sagt man …?" (ask in the helper language), "Anders sagen" (rephrase my last
  message), "Langsamer/einfacher", listen to a partner message (browser TTS).
- Before starting: difficulty, helper language, du/Sie where allowed, coaching mode.
- End: session report (rubric scores and CEFR estimate from `roleplayCoach` in session mode, top 3 recurring errors with "als Karteikarte speichern",
  transcript saved on the device).
- Without AI: the same screen runs scripted dialogues or guided mode; the start screen explains how to enable AI (link to Profil → KI einrichten).
- Acceptance: one-handed on a phone; Enter sends, Shift+Enter new line; screen reader announces partner messages.

**4.5 Modes** (4b + 4c)
- Szenario (catalogue with filters), Freies Gespräch (topic picker, daily question, interests), Prüfungssimulation (Goethe/telc speaking parts with
  an examiner persona, timing, published criteria), "Überrasch mich" (AI writes a scenario v2 from level and interests; schema-validated; saved locally).

**4.6 Safety** (4b)
- Topic guard in the actor prompt (redirect off-topic requests in character); input length cap (600 characters); generated scenarios checked against
  a short safety rubric; never asks for personal data.

**4.7 Evals and learner simulator** (4d)
- Simulated learners at A1–C1 (typical errors, short answers, English words, off-topic turns) talk to the actor for 8–12 turns on 30 scenarios,
  for each recommended provider/model. The simulator and judge run with the owner's local model or free keys, or with a Claude Code subagent acting
  as judge during development.
- Judge scores: naturalness, level fit, staying in role, persona consistency, goal coverage, correction accuracy (gold subset).
- A provider/model is "empfohlen" for role-play at ≥ 3.8/5 naturalness and level fit and ≤ 1 out-of-role reply in 50 sessions.

## Tests

Engine tests with `MockAIClient` (streams, rate limits, broken JSON), scripted-dialogue tests, Playwright chat flow (mocked), evals above.

## Definition of done (Gate 2)

All modes behind the `rollenspiel2` flag; scripted and guided modes work offline; at least one free cloud provider and one local model "empfohlen".

## Kickoff prompt

```
You are implementing WS-04 (Rollenspiel 2.0), lane <4a|4b|4c|4d>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md, contracts.md (Scenario v2, CoachResult, AI tasks) and
workstreams/ws-04-rollenspiel.md and docs/plan/guides/free-ai.md. AI runs on the learner's own free or local
provider via AIClient; respect provider limits (default coaching mode per provider); every scenario must also work
without AI (scripted or guided). Lane 4a: 4.1–4.2. Lane 4b: 4.3, 4.5 (engine), 4.6. Lane 4c: 4.4, 4.5 (UI).
Lane 4d: 4.7. Number prompt versions and report eval scores per provider/model in PRs.
```
