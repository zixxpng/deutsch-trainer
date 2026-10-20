// Zod schemas of the legacy localStorage values (legacy/src/js/20-state.js, 42-adapt.js, 52-heute-view.js,
// 57-sprechen-view.js, 70-exam.js, decks-pronomen.js). Unknown fields are allowed (later legacy versions added some),
// the fields the import reads are checked.

import { z } from "zod";

const count = z.number().finite();
const pair = z.tuple([count, count]);

export const LegacyStatsSchema = z
  .object({
    n: count.default(0),
    ok: count.default(0),
    streak: count.default(0),
    best: count.default(0),
    err: z.record(count).default({}),
    cs: z.record(pair).default({}),
    modes: z.record(pair).default({}),
    days: z.record(count).default({}),
    topics: z.record(pair).default({}),
  })
  .passthrough();

const flags = z.record(z.boolean());

export const LegacySettingsSchema = z
  .object({
    cases: flags.optional(),
    dets: flags.optional(),
    ctx: flags.optional(),
    showCase: z.boolean().optional(),
    showGender: z.boolean().optional(),
    traps: z.boolean().optional(),
    kmode: z.string().optional(),
    mode: z.string().optional(),
    goal: count.optional(),
    kursLv: z.string().optional(),
    hubLv: z.string().optional(),
    gramLv: z.string().optional(),
    theme: z.string().optional(),
    speak: z.boolean().optional(),
    lastCh: z.string().optional(),
    chSide: z.string().optional(),
    chCats: z.array(z.string()).optional(),
    chStar: z.boolean().optional(),
    chMode: z.string().optional(),
    chView: z.string().optional(),
  })
  .passthrough();

export const LegacySeenSchema = z.record(z.array(z.string()));
export const LegacyStarsSchema = z.record(z.boolean());
export const LegacyDecksSchema = z.record(
  z.object({
    n: z.number().int().nonnegative(),
    q: z.array(z.number().int().nonnegative()),
    last: z.number().optional(),
  }),
);
export const LegacyRatingsSchema = z.record(z.object({ r: count, n: z.number().int().nonnegative() }).passthrough());

/** A legacy item snapshot (`snapItem`): the item fields needed to show it again. */
export const LegacySnapshotSchema = z
  .object({
    t: z.enum(["mc", "tl"]),
    q: z.string().default(""),
    s: z.string().optional(),
    o: z.array(z.string()).optional(),
    a: z.string().optional(),
    ex: z.string().default(""),
    full: z.string().optional(),
    pre: z.string().optional(),
    post: z.string().optional(),
    tiles: z.array(z.string()).optional(),
    decoy: z.array(z.string()).optional(),
    alts: z.array(z.array(z.string())).optional(),
  })
  .passthrough();

export const LegacyItemSchema = z
  .object({
    tp: z.string(),
    b: z.number().int().min(0).max(6),
    n: count.default(0),
    w: count.default(0),
    adj: count.default(0),
    last: count.optional(),
    due: count,
    s: LegacySnapshotSchema.optional(),
    bk: z.string().optional(),
    bi: z.number().int().nonnegative().optional(),
  })
  .passthrough();
export const LegacyItemsSchema = z.record(LegacyItemSchema);

export const LegacyPlacementSchema = z
  .object({ G: count.optional(), B2: count.optional(), C1: count.optional() })
  .passthrough()
  .nullable();

export const LegacyPlacementResultSchema = z
  .object({
    level: z.string(),
    rec: z.object({ lv: z.string(), n: count, t: z.string() }).partial().optional(),
    d: z.string().optional(),
    res: z.record(pair).optional(),
  })
  .passthrough()
  .nullable();

export const LegacyScenariosSchema = z
  .object({
    done: z
      .record(z.object({ n: count.default(1), last: z.string().optional(), lvl: z.string().optional() }).passthrough())
      .default({}),
    drafts: z.record(z.string()).default({}),
    tf: z.record(z.object({ q: z.string(), text: z.string() }).passthrough()).default({}),
    /** Level estimates from feedback: [day, level, scenario type]. */
    lv: z.array(z.array(z.string())).default([]),
  })
  .passthrough();

export const LegacyReadingSchema = z.record(z.object({ ok: count, n: count, d: z.string().optional() }).passthrough());

export const LegacyExamHistorySchema = z.array(
  z.object({ d: z.string(), s: count, lv: z.string().nullable().optional() }).passthrough(),
);

export type LegacyStats = z.infer<typeof LegacyStatsSchema>;
export type LegacySettings = z.infer<typeof LegacySettingsSchema>;
export type LegacyItem = z.infer<typeof LegacyItemSchema>;

/** The legacy keys the import reads, with their schemas. */
export const LEGACY_KEY_SCHEMAS = {
  "kt3-stats": LegacyStatsSchema,
  "kt3-settings": LegacySettingsSchema,
  "kt4-seen": LegacySeenSchema,
  "kt4-stars": LegacyStarsSchema,
  "kt4-decks": LegacyDecksSchema,
  "kt6-rating": LegacyRatingsSchema,
  "kt6-items": LegacyItemsSchema,
  "kt6-place": LegacyPlacementSchema,
  "kt6-place-res": LegacyPlacementResultSchema,
  "kt6-sz": LegacyScenariosSchema,
  "kt6-read": LegacyReadingSchema,
  "kt4-b2-hist": LegacyExamHistorySchema,
  "kt5-c1-hist": LegacyExamHistorySchema,
  "kt-exam-hist": LegacyExamHistorySchema,
} as const;

export type LegacyKey = keyof typeof LEGACY_KEY_SCHEMAS;
export type LegacyValues = { [K in LegacyKey]?: z.infer<(typeof LEGACY_KEY_SCHEMAS)[K]> };

/** The legacy backup text (`backupOut`): `{ app, v: 1, d, keys: { "<kt key>": "<raw localStorage string>" } }`. */
export const LegacyBackupSchema = z.object({
  app: z.literal("deutsch-trainer"),
  v: z.number().optional(),
  d: z.string().optional(),
  keys: z.record(z.unknown()),
});

/** The claude.ai artifact's sync document (`syncPayload`): every part is a JSON string. */
export const LegacySyncPayloadSchema = z
  .object({
    stats: z.string(),
    settings: z.string().optional(),
    stars: z.string().optional(),
    hist: z.string().optional(),
    adapt: z.string().optional(),
    extra: z.string().optional(),
    at: z.number().optional(),
  })
  .passthrough();
