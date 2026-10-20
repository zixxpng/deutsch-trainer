// Compile-time checks (run by `tsc`, not by vitest): the content types stay compatible with the v1 contracts.

import type {
  Chapter,
  VocabEntry as CoreVocabEntry,
  GrammarRef,
  Redemittel,
  RedemittelCategory,
  Topic,
} from "@dt/core";
import type { z } from "zod";
import type {
  CompiledChapter,
  GrammarPage,
  GrammarRefSchema,
  RedemittelCategorySchema,
  RedemittelSchema,
  TopicEntry,
  VocabChunkEntry,
  VocabEntry,
} from "../src/index.js";

type Assert<T extends true> = T;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

// Mirrors of v1 types that have no schema in @dt/core (CCR-005) must match them exactly.
export type MirrorChecks = [
  Assert<Same<z.infer<typeof GrammarRefSchema>, GrammarRef>>,
  Assert<Same<z.infer<typeof RedemittelCategorySchema>, RedemittelCategory>>,
  Assert<Same<z.infer<typeof RedemittelSchema>, Redemittel>>,
];

// Compiled data is usable wherever the v1 type is expected (extra CCR fields are additive).
export type SupersetChecks = [
  Assert<CompiledChapter extends Chapter ? true : false>,
  Assert<TopicEntry extends Topic ? true : false>,
  Assert<GrammarPage extends GrammarRef ? true : false>,
  Assert<VocabEntry extends CoreVocabEntry ? true : false>,
  Assert<VocabChunkEntry extends CoreVocabEntry ? true : false>,
];
