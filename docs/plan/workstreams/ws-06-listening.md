# WS-06 Listening (Hören): daily YouTube shuffle

**Wave** 2 (6a catalog can start in Wave 1) · **Size** L · **Lanes** 4 (6a channel catalog and video snapshot, 6b daily shuffle engine, 6c player and practice UI, 6d own audio exercises, optional)
**Owns** `content/listening`, `packages/daily/src/youtube`, `pipelines/daily-feed` (videos step), `pipelines/audio` (optional), `apps/web/src/features/hoeren`
**Depends on** WS-09 `NativeBridge` (CORS-free RSS fetch, `openExternal`), WS-12 lexicon (key words), WS-03 (summary feedback), WS-01 components · **Unblocks** WS-10 (listening in the daily plan)

## Goal

Every day the Hören tab offers a fresh, level-appropriate mix of real German YouTube videos from curated channels, with
light practice around each video, and learns from the learner's feedback which channels fit. No transcripts are
downloaded or copied; videos play through YouTube's official player or the YouTube app.

## How the daily shuffle works

```
channel catalog (bundled) ─┐
video snapshot (bundled) ──┼─► pool ─► filter (level ±1, not seen in 90 days, embeddable/unknown) ─► pick by slots ─► "Heute hören"
new uploads ───────────────┘          seeded by date + device seed + level; channel diversity; prefer uploads ≤ 14 days
  apps: channel RSS on device
  web: optional daily feed
```

Slots per day (configurable): **Hauptvideo** (at the learner's listening level, ideally 4–12 minutes), **Leichter** (one level below,
relaxed), **Herausforderung** (one level above) and, if interests are set, **Dein Thema**. "Neu mischen" swaps one slot (up to 3 times a day)
so the day stays varied but learners can skip what doesn't appeal.

**Adaptive levels**: after each video the learner says "zu leicht / passt / zu schwer". This shifts the channel's level for this learner
(stored locally) and the learner's listening rating in the learner model. No transcript is needed to adapt.

## Tasks

**6.1 Channel catalog** (6a) — `content/listening/channels.yaml` (`YouTubeChannel`)
- ≥ 40 German-language channels across A1–C1, DE/AT/CH, mixed kinds and topics. Candidates to evaluate (verify each channel ID, activity,
  embedding, suitability): learner channels (DW Deutsch lernen incl. "Nicos Weg", Easy German, Super Easy German, Learn German with Anja,
  Deutsch für Euch, lingoni GERMAN), news (tagesschau, ZDFheute, logo! for A2–B1, DW Nachrichten, SRF, ORF), explainers (Terra X, MrWissen2go,
  simpleclub, Quarks), reportage and interviews (Y-Kollektiv, STRG_F, reporter), podcasts with video, culture and everyday vlogs.
- Per channel: level range from sampling 3 videos (speech speed, clarity, vocabulary), kinds, topics, variety, notes ("mit deutschen Untertiteln").
- `content/listening/SOURCES.md`: why each channel is included, embedding status checked, date.
- Acceptance: ≥ 8 channels per level band; every channel ID resolves.

**6.2 Video snapshot** (6a)
- `content/listening/videos.json`: ≥ 600 videos (≈ 15 per channel) from the channels' feeds/playlists with title, date, channel, level
  (from channel), embeddable flag where checked (YouTube oEmbed returns an error for non-embeddable videos; the Data API gives duration if a free key is used).
- Refreshed by the daily feed Action and shipped with app releases.
- Acceptance: snapshot validates; ≥ 80 % of entries have embeddability checked.

**6.3 New uploads** (6a, 6b)
- `packages/daily/src/youtube`: fetch each channel's RSS (`https://www.youtube.com/feeds/videos.xml?channel_id=…`, last 15 uploads) —
  in the apps via `NativeBridge.fetch` (no CORS issue), in the Action for the web build. Handle temporary errors (the endpoint had intermittent
  404s since December 2025): skip, retry next day, fall back to the snapshot. Optional `YOUTUBE_API_KEY` (free, no billing) in the Action for durations.
- Acceptance: one run collects uploads from ≥ 90 % of channels; failures never block the daily selection.

**6.4 Shuffle engine** (6b)
- Deterministic selection `selectDaily(date, seed, learnerLevel, history, interests, pool) → DailyListening` with the rules above;
  history of shown/watched videos and per-channel level adjustments in IndexedDB.
- Acceptance: unit tests (no repeats within 90 days, diversity, level bounds, reproducible for a given seed); works offline from the snapshot.

**6.5 Player** (6c)
- Web build: YouTube IFrame Player API in privacy-enhanced mode (`youtube-nocookie.com`), loaded after a click with a short note (two-click consent).
- Apps: try the embedded player from a localhost origin (Tauri localhost serving so YouTube receives a referrer; avoids "error 153");
  if embedding fails or the video isn't embeddable, "In YouTube öffnen" (`openExternal`) and a "Zurück zu den Aufgaben" state that keeps the practice open.
- Single-file build: always "In YouTube öffnen" (file pages have no origin for the player).
- Media Session controls; speed via the player API where available.
- Acceptance: embedded playback works in Chrome, Firefox, Safari (desktop), iOS Safari and Android Chrome for the web build; fallback path works in the apps.

**6.6 Practice around each video** (6c)
- Before: title, channel, level, 5 key words from title/description via the lexicon (WordPopover), a prediction question ("Worum geht es wohl?").
- While: note pad with "Zeitstempel merken".
- After: comprehension self-rating (1–5), "zu leicht / passt / zu schwer", "3 neue Wörter" (typed, checked with the lexicon, saved as flashcards),
  short summary → `summaryFeedback` if AI is configured (language feedback; content judged only against title/description), otherwise a checklist
  (Wer? Was? Wo? Warum?) and saving the summary to the learner's notes.
- Minutes and completion as `hoeren` events; Heute plan provider "Heute hören".
- Acceptance: Playwright flow with a mocked player passes; feedback changes the next day's level for that channel.

**6.7 Own audio exercises (optional, secondary)** (6d)
- For exam training and dictation, where YouTube can't help: short scripts (`ListeningItem`) per level written by a Claude Code subagent during development,
  spoken by the browser's German voice at runtime (no files needed) or by optional pre-generated audio packs (Piper, Thorsten voice, CC0) published with releases.
- Task types: richtig/falsch, choice, matching, gap-fill from the transcript, sentence-by-sentence dictation (WS-03 `dictation`), replay, transcript reveal.
- Acceptance: 8 items per level with tasks; works offline with browser TTS.

## Tests

Shuffle unit tests, RSS parser tests with recorded feeds, oEmbed checker tests, Playwright with a mocked player, snapshot validation.

## Definition of done (Gate 2)

Daily shuffle works offline from the snapshot and refreshes with new uploads (apps directly, web via feed); player and fallback work on all builds;
adaptive channel levels in place.

## Kickoff prompt

```
You are implementing WS-06 (Listening: daily YouTube shuffle), lane <6a|6b|6c|6d>, of the Deutsch-Trainer 2.0 plan.
Read docs/plan/README.md, conventions.md (YouTube rules), contracts.md (YouTubeChannel, VideoItem, DailyListening,
ListeningFeedback, NativeBridge) and workstreams/ws-06-listening.md. Never download, re-host or transcribe videos; play
them with the official player or open them in YouTube. The shuffle must work offline from the bundled snapshot.
Lane 6a: 6.1–6.3. Lane 6b: 6.4 (+ 6.3 engine side). Lane 6c: 6.5–6.6. Lane 6d: 6.7 (optional).
```
