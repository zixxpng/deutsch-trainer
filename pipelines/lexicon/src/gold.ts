// Gold list (hand-written grammar facts) and its evaluation against a built lexicon.
//
// Acceptance (WS-12 12.1): gender and plural ≥ 98 % correct, verb forms ≥ 97 % correct. Each item is judged on
// the first entry with the same lemma and part of speech (Wiktionary order), which is what a learner sees first.

import type { FormRef, LexEntryData } from "@dt/lexicon/format";
import { refId } from "@dt/lexicon/format";
import { z } from "zod";

const Accepted = z.array(z.string().min(1)).min(1);

export const GoldNounSchema = z
  .object({
    lemma: z.string().min(1),
    pos: z.literal("noun"),
    /** null: plural-only noun without grammatical gender in the dictionary sense (die Leute). */
    gender: z.enum(["m", "f", "n"]).nullable(),
    /** Accepted plurals; null: the noun has no plural. */
    plural: Accepted.nullable(),
  })
  .strict();

export const GoldVerbSchema = z
  .object({
    lemma: z.string().min(1),
    pos: z.literal("verb"),
    present3: Accepted,
    preterite: Accepted,
    participle: Accepted,
    aux: z.array(z.enum(["haben", "sein", "both"])).min(1),
  })
  .strict();

export const GoldOtherSchema = z
  .object({
    lemma: z.string().min(1),
    pos: z.enum(["adj", "adv", "prep"]),
    /** Every listed government must be present ("+ D"). */
    governs: z.array(z.string()).optional(),
    /** Inflected forms that must resolve to this lemma through the inflection index. */
    forms: z.array(z.string()).optional(),
  })
  .strict();

export const GoldEntrySchema = z.union([GoldNounSchema, GoldVerbSchema, GoldOtherSchema]);
export type GoldEntry = z.infer<typeof GoldEntrySchema>;

export const GoldListSchema = z
  .object({
    description: z.string(),
    entries: z.array(GoldEntrySchema).length(200),
  })
  .strict()
  .superRefine((g, ctx) => {
    const seen = new Set<string>();
    g.entries.forEach((e, i) => {
      const key = `${e.lemma}|${e.pos}`;
      if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["entries", i], message: `duplicate ${key}` });
      seen.add(key);
    });
  });
export type GoldList = z.infer<typeof GoldListSchema>;

export const THRESHOLDS = { gender: 0.98, plural: 0.98, verbForms: 0.97, lemmas: 30000 } as const;

export interface GoldLookup {
  entriesFor(lemma: string, pos: string): LexEntryData[];
  refs(form: string): FormRef[];
}

export interface GoldMiss {
  lemma: string;
  pos: string;
  field: string;
  expected: unknown;
  actual: unknown;
}

export interface GoldReport {
  nouns: { total: number; gender: number; plural: number; both: number; missing: number };
  verbs: {
    total: number;
    allForms: number;
    present3: number;
    preterite: number;
    participle: number;
    aux: number;
    missing: number;
  };
  others: { total: number; correct: number; missing: number };
  rates: { gender: number; plural: number; verbForms: number };
  misses: GoldMiss[];
}

const rate = (n: number, d: number) => (d === 0 ? 0 : n / d);

export function evaluateGold(gold: GoldList, lex: GoldLookup): GoldReport {
  const r: GoldReport = {
    nouns: { total: 0, gender: 0, plural: 0, both: 0, missing: 0 },
    verbs: { total: 0, allForms: 0, present3: 0, preterite: 0, participle: 0, aux: 0, missing: 0 },
    others: { total: 0, correct: 0, missing: 0 },
    rates: { gender: 0, plural: 0, verbForms: 0 },
    misses: [],
  };
  const miss = (g: GoldEntry, field: string, expected: unknown, actual: unknown) =>
    r.misses.push({ lemma: g.lemma, pos: g.pos, field, expected, actual });

  for (const g of gold.entries) {
    const e = lex.entriesFor(g.lemma, g.pos)[0];
    if (g.pos === "noun") {
      r.nouns.total++;
      if (!e) {
        r.nouns.missing++;
        miss(g, "entry", "present", "missing");
        continue;
      }
      const genderOk = (e.gender ?? null) === g.gender;
      const pluralOk =
        g.plural === null ? e.plural === null : typeof e.plural === "string" && g.plural.includes(e.plural);
      if (genderOk) r.nouns.gender++;
      else miss(g, "gender", g.gender, e.gender ?? null);
      if (pluralOk) r.nouns.plural++;
      else miss(g, "plural", g.plural, e.plural);
      if (genderOk && pluralOk) r.nouns.both++;
    } else if (g.pos === "verb") {
      r.verbs.total++;
      const v = e?.verb;
      if (!v) {
        r.verbs.missing++;
        miss(g, "verb", "forms", e ? "no verb forms" : "missing");
        continue;
      }
      const checks = {
        present3: g.present3.includes(v.present3),
        preterite: g.preterite.includes(v.preterite),
        participle: g.participle.includes(v.participle),
        aux: g.aux.includes(v.aux),
      };
      for (const [field, ok] of Object.entries(checks) as [keyof typeof checks, boolean][]) {
        if (ok) r.verbs[field]++;
        else miss(g, field, g[field], v[field]);
      }
      if (Object.values(checks).every(Boolean)) r.verbs.allForms++;
    } else {
      r.others.total++;
      if (!e) {
        r.others.missing++;
        miss(g, "entry", "present", "missing");
        continue;
      }
      let ok = true;
      for (const c of g.governs ?? []) {
        if (!e.governs?.includes(c)) {
          ok = false;
          miss(g, "governs", c, e.governs ?? []);
        }
      }
      for (const f of g.forms ?? []) {
        const hits = lex.refs(f).map(refId);
        if (!hits.some((id) => id === `${g.lemma}:${g.pos}` || id.startsWith(`${g.lemma}:${g.pos}:`))) {
          ok = false;
          miss(g, "form", f, hits);
        }
      }
      if (ok) r.others.correct++;
    }
  }
  r.rates = {
    gender: rate(r.nouns.gender, r.nouns.total),
    plural: rate(r.nouns.plural, r.nouns.total),
    verbForms: rate(r.verbs.allForms, r.verbs.total),
  };
  return r;
}
