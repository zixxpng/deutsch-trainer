// Assemble normalised entries into a lexicon: stable ids, the inflection index (form → lemma refs),
// frequency ranks and level bands.

import type { Level } from "@dt/core";
import { type FormRef, type LexEntryData, type LexPos, lemmaId, lowerForm, refId } from "@dt/lexicon/format";
import { rankGroups } from "./frequency.ts";
import { estimateLevel } from "./level.ts";
import type { FormOfCandidate, LemmaCandidate } from "./normalise.ts";
import { getOrInit } from "./util.ts";

export interface LexiconData {
  /** id → entry, in id order. */
  entries: Map<string, LexEntryData>;
  /** lowercase form → refs (plain ids first, then split-position refs). */
  forms: Map<string, FormRef[]>;
  stats: AssembleStats;
}

export interface AssembleStats {
  lemmas: number;
  lemmasByPos: Record<string, number>;
  names: { kept: number; dropped: number };
  formOfPages: { resolved: number; unresolved: number };
  forms: number;
  splitRefs: number;
  ranked: number;
  levels: Record<string, number>;
  overridesApplied: number;
  withGender: number;
  withPlural: number;
  withVerbForms: number;
}

export interface AssembleOptions {
  /** Lowercase form → count. Without it, there are no ranks, no levels from rank, and no proper nouns. */
  frequency?: ReadonlyMap<string, number>;
  overrides?: ReadonlyMap<string, Level>;
}

const groupKey = (lemma: string, pos: LexPos) => `${lemma}|${pos}`;

/**
 * Proper nouns are kept only when the frequency list attests them (otherwise the lexicon fills up with surnames
 * and villages); they get no rank or level.
 */
export function assemble(
  lemmas: readonly LemmaCandidate[],
  formOf: readonly FormOfCandidate[],
  options: AssembleOptions = {},
): LexiconData {
  const { frequency, overrides = new Map() } = options;
  const names = { kept: 0, dropped: 0 };
  const kept = lemmas.filter((c) => {
    if (!c.isName) return true;
    const attested = (frequency?.get(lowerForm(c.data.lemma)) ?? 0) > 0;
    if (attested) names.kept++;
    else names.dropped++;
    return attested;
  });

  // Ids: homographs (same lemma and part of speech) numbered in source order, common nouns before proper nouns.
  const byGroup = new Map<string, LemmaCandidate[]>();
  for (const c of kept) {
    const g = groupKey(c.data.lemma, c.data.pos);
    const list = byGroup.get(g);
    if (list) list.push(c);
    else byGroup.set(g, [c]);
  }
  const entries = new Map<string, LexEntryData>();
  const nameGroups = new Set<string>();
  const idsByWord = new Map<string, { id: string; pos: LexPos }[]>();
  const formsById = new Map<string, LemmaCandidate["forms"]>();
  for (const [g, list] of byGroup) {
    const ordered = [...list.filter((c) => !c.isName), ...list.filter((c) => c.isName)];
    if (ordered.every((c) => c.isName)) nameGroups.add(g);
    ordered.forEach((c, i) => {
      const id = lemmaId(c.data.lemma, c.data.pos, i);
      entries.set(id, c.data);
      formsById.set(id, c.forms);
      const ids = idsByWord.get(c.data.lemma) ?? [];
      ids.push({ id, pos: c.data.pos });
      idsByWord.set(c.data.lemma, ids);
    });
  }

  // Inflection index.
  const plain = new Map<string, Set<string>>();
  const split = new Map<string, Map<string, string>>(); // form → id → particle
  const addPlain = (form: string, id: string) => {
    getOrInit(plain, lowerForm(form), () => new Set()).add(id);
  };
  for (const [id, forms] of formsById) {
    for (const f of forms) {
      if (f.particle) {
        getOrInit(split, lowerForm(f.form), () => new Map()).set(id, f.particle);
      } else {
        addPlain(f.form, id);
      }
    }
  }
  const formOfStats = { resolved: 0, unresolved: 0 };
  for (const f of formOf) {
    const targets = f.targets.flatMap((t) => {
      const ids = idsByWord.get(t) ?? [];
      const samePos = ids.filter((x) => x.pos === f.pos);
      return (samePos.length > 0 ? samePos : ids).map((x) => x.id);
    });
    if (targets.length === 0) {
      formOfStats.unresolved++;
      continue;
    }
    formOfStats.resolved++;
    for (const id of targets) addPlain(f.form, id);
  }
  const forms = new Map<string, FormRef[]>();
  let splitRefs = 0;
  for (const key of new Set([...plain.keys(), ...split.keys()])) {
    const refs: FormRef[] = [...(plain.get(key) ?? [])].sort();
    for (const [id, particle] of [...(split.get(key) ?? [])].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      if (!refs.includes(id)) {
        refs.push([id, particle]);
        splitRefs++;
      }
    }
    forms.set(key, refs);
  }

  // Frequency ranks per lemma group; split-position refs count only when a form has no plain reading.
  const groupOfId = (id: string) => {
    const e = entries.get(id);
    return e ? groupKey(e.lemma, e.pos) : undefined;
  };
  const ranks = frequency
    ? rankGroups(
        frequency,
        (form) => {
          const refs = forms.get(form) ?? [];
          const plainRefs = refs.filter((r) => typeof r === "string");
          const use = plainRefs.length > 0 ? plainRefs : refs;
          return [...new Set(use.map((r) => groupOfId(refId(r))).filter((g): g is string => g !== undefined))];
        },
        (g) => !nameGroups.has(g),
      )
    : new Map<string, number>();

  const levels: Record<string, number> = {};
  const lemmasByPos: Record<string, number> = {};
  let overridesApplied = 0;
  let ranked = 0;
  let withGender = 0;
  let withPlural = 0;
  let withVerbForms = 0;
  for (const [, e] of entries) {
    const g = groupKey(e.lemma, e.pos);
    const isName = nameGroups.has(g);
    const rank = isName ? undefined : ranks.get(g);
    if (rank !== undefined) {
      e.frequencyRank = rank;
      ranked++;
    }
    const level = isName ? undefined : estimateLevel(e.lemma, e.pos, rank, overrides);
    if (level) {
      e.level = level;
      levels[level] = (levels[level] ?? 0) + 1;
    }
    if (!isName && overrides.has(g)) overridesApplied++;
    lemmasByPos[e.pos] = (lemmasByPos[e.pos] ?? 0) + 1;
    if (e.gender) withGender++;
    if (e.plural !== undefined) withPlural++;
    if (e.verb) withVerbForms++;
  }

  return {
    entries,
    forms,
    stats: {
      lemmas: entries.size,
      lemmasByPos,
      names,
      formOfPages: formOfStats,
      forms: forms.size,
      splitRefs,
      ranked,
      levels,
      overridesApplied,
      withGender,
      withPlural,
      withVerbForms,
    },
  };
}
