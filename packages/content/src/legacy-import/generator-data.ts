// One-off import of the legacy generator data (task 2.3): reads the final values of the legacy constants (after every
// file has run, so the additions in extra.js and buch-c1.js are included) and writes them as typed TypeScript modules
// to src/generators/b2c1/data/. After the import those modules are the source of truth; the parity tests compare them
// with the legacy values, so a re-import is only needed if legacy/ itself changed (it must not).

import type { LegacyRuntime } from "../parity/legacy-runtime.js";

interface DataGroup {
  file: string;
  header: string;
  types: string[];
  /** [export name, TypeScript type, legacy value]. */
  items: (rt: LegacyRuntime) => [string, string, unknown][];
}

const plain = (rt: LegacyRuntime, name: string, type: string): [string, string, unknown] => [name, type, rt.data(name)];

const BANK = "readonly BankRow[]";

const BOOK_NOTE = [
  "Legacy header of this file: “Grammatikpunkte aus dem Lehrbuch, Beispielsätze neu geschrieben.” Whether",
  "textbook-derived exercises may stay is an open owner question (docs/plan/STATUS.md, Blocked); see the parity report.",
];

export const GENERATOR_DATA_GROUPS: DataGroup[] = [
  {
    file: "kasus.ts",
    header: "legacy/src/data/kasus.js: nouns, adjective stems, contexts, sentence templates and “Meine Fehler”.",
    types: ["KasusContext", "KasusNoun", "KasusTemplate", "MineRow"],
    items: (rt) => [
      plain(rt, "N", "Readonly<Record<string, KasusNoun>>"),
      plain(rt, "STEM", "Readonly<Record<string, string>>"),
      plain(rt, "CTX", "Readonly<Record<KasusContext, string>>"),
      plain(rt, "T", "readonly KasusTemplate[]"),
      plain(rt, "MINE", "readonly MineRow[]"),
    ],
  },
  {
    file: "verben.ts",
    header: "legacy/src/data/verben.js (TRENN with the rows extra.js adds; buch-c1.js rows are in buch-c1.ts).",
    types: [
      "AuxName",
      "BankRow",
      "K1Forms",
      "K2Case",
      "K2Verb",
      "PassiveTense",
      "PassiveVerb",
      "Person3",
      "PersonForms",
      "ReflRow",
      "Subject",
      "Verb",
    ],
    items: (rt) => [
      plain(rt, "SUBJ", "readonly Subject[]"),
      plain(rt, "AUXF", "Readonly<Record<AuxName, PersonForms>>"),
      plain(rt, "V", "readonly Verb[]"),
      plain(rt, "FOLLOW", "readonly (readonly [string])[]"),
      plain(rt, "PREDS", "readonly string[]"),
      plain(rt, "PERS", "readonly Person3[]"),
      plain(rt, "K2C", "readonly K2Case[]"),
      plain(rt, "K2F", "Readonly<Record<K2Verb, readonly string[]>>"),
      plain(rt, "K2S", "readonly Subject[]"),
      plain(rt, "K2IND", "Readonly<Record<K2Verb, Readonly<Record<1 | 3 | 4, string>>>>"),
      plain(rt, "K2PAST", "readonly string[]"),
      plain(rt, "K2BANK", BANK),
      plain(rt, "K1V", "Readonly<Record<string, K1Forms>>"),
      plain(rt, "K1ST", "readonly (readonly [string, string])[]"),
      plain(rt, "SPK", "readonly (readonly [string, string])[]"),
      plain(rt, "SPKPL", "readonly (readonly [string, string])[]"),
      plain(rt, "PV", "readonly PassiveVerb[]"),
      plain(rt, "PT", "Readonly<Record<PassiveTense, { t: readonly string[]; q: string }>>"),
      plain(rt, "MODS", "readonly string[]"),
      plain(rt, "MODPRT", "Readonly<Record<string, string>>"),
      plain(rt, "MSUB", "readonly (readonly [string, string])[]"),
      plain(rt, "LASSEN", BANK),
      plain(rt, "REFL", "readonly ReflRow[]"),
      ["TRENN_BASE", BANK, (rt.data("TRENN") as unknown[]).slice(0, rt.trennBaseLength())],
    ],
  },
  {
    file: "satzbau.ts",
    header: "legacy/src/data/satzbau.js, with the rows legacy/src/data/extra.js appends (and its KAD.F change).",
    types: [
      "BankRow",
      "CaseLetter",
      "ClauseRow",
      "ConnectorRow",
      "IndirectRow",
      "MiddleFieldPerson",
      "MiddleFieldVerb",
      "NegRow",
      "NominalRow",
      "PairRow",
      "ParticipleRow",
      "PositionVerb",
      "RelNoun",
      "RelTemplate",
      "VerbPrep",
      "WordOrderRow",
    ],
    items: (rt) => [
      plain(rt, "CONTR", "Readonly<Record<string, string>>"),
      plain(rt, "VP", "readonly VerbPrep[]"),
      plain(rt, "PCONF", "Readonly<Record<string, readonly string[]>>"),
      plain(rt, "PCASE", 'Readonly<Record<string, "W" | "A" | "D">>'),
      plain(rt, "WS", "readonly WordOrderRow[]"),
      plain(rt, "MFP", "readonly MiddleFieldPerson[]"),
      plain(rt, "MFV", "readonly MiddleFieldVerb[]"),
      plain(rt, "NS", "readonly ClauseRow[]"),
      plain(rt, "NSC", "Readonly<Record<string, readonly string[]>>"),
      plain(rt, "NSD", "Readonly<Record<string, readonly string[]>>"),
      plain(rt, "NSX", "Readonly<Record<string, string>>"),
      plain(rt, "KA", "readonly ConnectorRow[]"),
      plain(rt, "KAC", "Readonly<Record<string, readonly string[]>>"),
      plain(rt, "KAD", "Readonly<Record<string, readonly string[]>>"),
      plain(rt, "KAX", "Readonly<Record<string, string>>"),
      plain(rt, "ZW", "readonly PairRow[]"),
      plain(rt, "ZWX", "Readonly<Record<string, string>>"),
      plain(rt, "REL", "Readonly<Record<CaseLetter, readonly string[]>>"),
      plain(rt, "RN", "readonly RelNoun[]"),
      plain(rt, "RT", "readonly RelTemplate[]"),
      plain(rt, "CN2", "Readonly<Record<CaseLetter, string>>"),
      plain(rt, "ZUF", "readonly string[]"),
      plain(rt, "ZUP", "readonly string[]"),
      plain(rt, "UMZU", BANK),
      plain(rt, "IQ", "readonly IndirectRow[]"),
      plain(rt, "IQF", "readonly (readonly [string, string])[]"),
      plain(rt, "NEG", "readonly NegRow[]"),
      plain(rt, "NOM", "readonly NominalRow[]"),
      plain(rt, "PA", "readonly ParticipleRow[]"),
      plain(rt, "ES", BANK),
      plain(rt, "MP", BANK),
      plain(rt, "KOMP", BANK),
      plain(rt, "WV", "readonly PositionVerb[]"),
    ],
  },
  {
    file: "pronomen.ts",
    header: "legacy/src/data/decks-pronomen.js: the pronoun deck.",
    types: ["PronounRow"],
    items: (rt) => [plain(rt, "PR", "readonly PronounRow[]")],
  },
  {
    file: "buch-b2.ts",
    header: ["legacy/src/data/buch-b2.js: banks for the B2 topics added from the textbook plan.", ...BOOK_NOTE].join(
      "\n// ",
    ),
    types: ["BankRow"],
    items: (rt) =>
      [
        "NEGWB",
        "NEGW",
        "VERGL",
        "ALSOB",
        "WER",
        "INDEF",
        "NVV",
        "TEXTZ",
        "MODSATZ",
        "ADJP",
        "NOMV",
        "NOMS",
        "GENP",
        "GENF",
      ].map((name) => plain(rt, name, BANK)),
  },
  {
    file: "buch-c1.ts",
    header: [
      "legacy/src/data/buch-c1.js: banks for the C1 topics added from the textbook plan, and the TRENN rows it appends.",
      ...BOOK_NOTE,
    ].join("\n// "),
    types: ["BankRow"],
    items: (rt) => [
      ...[
        "KON1",
        "KON2",
        "REDE",
        "SUBJOBJ",
        "WEITERF",
        "NVTK",
        "NVKF",
        "NVPE",
        "ZUALS",
        "INFZ",
        "PASSC1",
        "MODPART",
        "MODC1",
        "KONDC1",
        "MODALIT",
      ].map((name) => plain(rt, name, BANK)),
      ["TRENN_C1", BANK, (rt.data("TRENN") as unknown[]).slice(rt.trennBaseLength())],
    ],
  },
];

/** The TypeScript source of one data module. Formatting is left to Biome. */
export function renderDataModule(group: DataGroup, rt: LegacyRuntime): string {
  const lines = [
    `// ${group.header}`,
    "// Imported once from the legacy constants (pnpm --filter @dt/content import:generators); since then this file is the",
    "// source of truth. Positions are part of progress keys (bank items are keyed <bank id>#<index>): only append.",
    "",
    `import type { ${group.types.join(", ")} } from "../types.js";`,
    "",
  ];
  for (const [name, type, value] of group.items(rt)) {
    if (value === undefined || value === null) throw new Error(`legacy constant ${name} is missing`);
    lines.push(`export const ${name}: ${type} = ${JSON.stringify(value)};`, "");
  }
  return lines.join("\n");
}
