/// <reference types="vite/client" />
// "Daten aus der alten Version übernehmen": the legacy backup text → events in the store, plus the pieces the new
// app keeps outside the event log, stored as one setting for the lanes that use them (WS-07 SRS seeds and decks,
// WS-02 favourites, WS-04 scenarios, WS-10 exams). The engine and the course topics load only when this runs.

import { hashText } from "@dt/ai";
import { z } from "zod";
import type { WebPlatform } from "../../platform/platform.js";
import { DEFAULT_PROFILE, LearnerProfileSchema, PROFILE_KEY } from "../../platform/profile.js";
import { notifySettingsChanged } from "../../platform/settings.js";

/** Setting with what the legacy importer returned besides events (and which texts were imported already). */
export const LEGACY_IMPORT_KEY = "legacy.import";

const LegacyRecordSchema = z
  .object({
    version: z.literal(1),
    imports: z.array(z.object({ fingerprint: z.string(), importedAt: z.number(), events: z.number() })),
  })
  .passthrough();

export type LegacyOutcome =
  | { status: "done"; events: number; topics: number }
  | { status: "again" }
  | { status: "error"; message: string };

/** Course topics from the compiled content next to the app (public/content, offline through the service worker). */
async function loadTopics() {
  const { createFetchContentSource } = await import("@dt/content");
  const base = `${import.meta.env.BASE_URL}content/`;
  const source = createFetchContentSource(base, async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  });
  return (await source.load("topics")).topics;
}

export async function importLegacyText(
  platform: WebPlatform,
  text: string,
  messages: { content: string; failed: string },
  now: number = Date.now(),
): Promise<LegacyOutcome> {
  const trimmed = text.trim();
  const fingerprint = hashText(trimmed);
  const record = await platform.store.settings.get(LEGACY_IMPORT_KEY, LegacyRecordSchema);
  if (record?.imports.some((i) => i.fingerprint === fingerprint)) return { status: "again" };

  const engine = await import("@dt/engine");
  let topics: Awaited<ReturnType<typeof loadTopics>>;
  try {
    // Parse first: a wrong text is reported without loading the course.
    engine.parseLegacyProgress(trimmed);
    topics = await loadTopics();
  } catch (e) {
    if (e instanceof engine.LegacyImportError) return { status: "error", message: e.message };
    return { status: "error", message: messages.content };
  }

  let result: ReturnType<typeof engine.importLegacyProgress>;
  try {
    result = engine.importLegacyProgress(trimmed, { topics, clock: engine.clockAt(now) });
  } catch (e) {
    return { status: "error", message: e instanceof engine.LegacyImportError ? e.message : messages.failed };
  }

  await platform.store.append(result.events);
  const { events: _events, engine: _engine, ...pieces } = result;
  await platform.store.settings.set(LEGACY_IMPORT_KEY, {
    ...pieces,
    version: 1,
    imports: [...(record?.imports ?? []), { fingerprint, importedAt: now, events: result.events.length }],
  });

  // The old placement level becomes the profile's level if the learner has not chosen one yet.
  const placement = result.learner.placement?.level;
  if (placement) {
    const profile = (await platform.store.settings.get(PROFILE_KEY, LearnerProfileSchema)) ?? DEFAULT_PROFILE;
    if (profile.level === null) await platform.store.settings.set(PROFILE_KEY, { ...profile, level: placement });
  }
  notifySettingsChanged(null);
  return { status: "done", events: result.events.length, topics: Object.keys(result.learner.ratings).length };
}
