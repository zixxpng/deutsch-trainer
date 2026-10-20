// Executes the legacy data files in a Node `vm` sandbox and returns their objects as plain JSON values.
// The legacy app concatenates all files into one scope (legacy/build.mjs); we run the same files in the same order,
// but only the ones that hold data (plus the two tiny helpers they need and the exam definitions).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import type { LegacyData } from "./legacy-types.js";

/** Files in legacy/build.mjs order, up to the data; 70-exam.js holds the exam definitions. */
export const LEGACY_FILES = [
  "src/js/00-core.js",
  "src/js/10-tables.js",
  "src/data/kasus.js",
  "src/data/verben.js",
  "src/data/satzbau.js",
  "src/data/extra.js",
  "src/data/redemittel.js",
  "src/data/redemittel-buch.js",
  "src/data/decks-pronomen.js",
  "src/data/buch-b2.js",
  "src/data/buch-c1.js",
  "src/data/sprechen.js",
  ...["b2", "c1"].flatMap((lv) =>
    Array.from({ length: 10 }, (_, i) => `src/data/kd/${lv}-${String(i + 1).padStart(2, "0")}.js`),
  ),
  "src/data/wortschatz.js",
  "src/data/topics.js",
  "src/data/kurs.js",
  "src/data/grammatik.js",
  "src/js/70-exam.js",
] as const;

/**
 * Runs before topics.js: tags the generators that gVocab returns with their scope, so topic generator ids can be
 * read back (bank generators already carry `bankId`, all others are named functions).
 */
const TAG_VOCAB = "{const g0=gVocab;gVocab=function(scope){const f=g0(scope);f.vocabScope=scope;return f}}";

/**
 * wortschatz.js appends the chapter-module words to VOC_RAW in place; this snapshot, inserted right before that
 * merge, keeps the word lists as the file defines them.
 */
const VOC_MERGE_MARKER = "/* Wortschatz aus den Kapitelmodulen";
const SNAPSHOT_VOC_RAW = "const __VOC_RAW0=JSON.parse(JSON.stringify(VOC_RAW));\n";

/** redemittel-buch.js extends CHC and CH; remember where redemittel.js ended so each file keeps its own items. */
const SNAPSHOT_REDEMITTEL = "const __CHC0=JSON.stringify(CHC),__CH0=CH.length;";

/** Runs at the end of the shared scope: serialises everything the converter needs. */
const EXPORT = `
globalThis.__legacy = JSON.stringify((function () {
  const genId = (f) => f.bankId ? "bank:" + f.bankId : f.vocabScope ? "vocab:" + f.vocabScope : f.name || null;
  const bands = [[100, 100], [95, 85], [94, 100], [85, 70], [84, 100], [70, 0], [69, 100], [50, 0], [49, 100], [0, 0]]
    .map(([score, min]) => ({ score, min, band: levelOf(score, min) }));
  return {
    KURS, KD, VOC_RAW: __VOC_RAW0, VOC, SZ, SZGROUPS, TAGESFRAGEN, CHC, CH, REF, RGRP, CATS, TMETA,
    TOPICS: TOPICS.map((t) => Object.assign({}, t, { g: t.g ? t.g.map(genId) : undefined })),
    EXAMS, B2W, QUOTA, SK, EXR, EX, LEVELOF: bands,
    REDEMITTEL_CORE: { categories: JSON.parse(__CHC0), items: __CH0 },
  };
})());`;

function stubElement(): Record<string, unknown> {
  return { addEventListener() {}, setAttribute() {}, removeAttribute() {}, style: {}, classList: { add() {} } };
}

/** Loads the legacy data from `legacyDir` (the repository's `legacy/` folder). Deterministic, no network. */
export function loadLegacy(legacyDir: string): LegacyData {
  const sources = LEGACY_FILES.map((file) => {
    let code = readFileSync(join(legacyDir, file), "utf8");
    if (file === "src/data/topics.js") code = `${TAG_VOCAB}\n${code}`;
    if (file === "src/data/redemittel-buch.js") code = `${SNAPSHOT_REDEMITTEL}\n${code}`;
    if (file === "src/data/wortschatz.js") {
      if (!code.includes(VOC_MERGE_MARKER)) throw new Error("wortschatz.js changed: merge marker not found");
      code = code.replace(VOC_MERGE_MARKER, `${SNAPSHOT_VOC_RAW}${VOC_MERGE_MARKER}`);
    }
    return `/* ==== ${file} ==== */\n${code}`;
  });
  const code = `(function(){\n"use strict";\n${sources.join("\n")}\n${EXPORT}\n})();`;
  const sandbox: Record<string, unknown> = {
    document: { getElementById: () => stubElement(), addEventListener() {}, documentElement: stubElement() },
    window: {},
    localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 },
    matchMedia: () => ({ matches: false }),
    location: { search: "" },
  };
  runInNewContext(code, sandbox, { filename: "legacy-data.js" });
  const json = sandbox.__legacy;
  if (typeof json !== "string") throw new Error("legacy data did not export");
  return JSON.parse(json) as LegacyData;
}
