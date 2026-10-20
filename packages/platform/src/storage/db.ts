import type { CardState, LearningEvent, ListeningFeedback, Note } from "@dt/core";
import Dexie, { type DexieOptions, type Table, type Transaction } from "dexie";

/** Name of the learner's database in IndexedDB. One database per browser profile and origin. */
export const DB_NAME = "deutsch-trainer";

export interface MetaRow {
  key: string;
  value: unknown;
}

/** FSRS state of one card, flattened so `due` can be indexed. */
export type CardStateRow = CardState & { id: string };

export interface SettingRow {
  key: string;
  value: unknown;
}

export interface CacheRow {
  key: string;
  kind: string;
  value: unknown;
  storedAt: number;
  /** ms epoch; 0 = never expires (IndexedDB cannot index null). */
  expiresAt: number;
}

export interface ArticleReadRow {
  id: string;
}

export interface ScenarioRow {
  id: string;
  value: unknown;
}

export interface MediaRow {
  id: string;
  type: string;
  bytes: number;
  storedAt: number;
}

export interface MediaDataRow {
  id: string;
  data: ArrayBuffer;
}

export interface SecretRow {
  key: string;
  value: string;
}

/**
 * One step of the schema. Never edit a released step: add a new one with a higher version, the changed `stores`
 * (null deletes a table) and an `upgrade` that migrates existing rows. Dexie runs the missing steps in order when an
 * older database is opened.
 */
export interface SchemaStep {
  version: number;
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => Promise<void> | void;
}

/**
 * Index notes:
 * - events: `[ts+id]` gives the log order and exact paging; `[feature+ts]` and `[itemKey+ts]` serve the filtered
 *   queries (ties sort by primary key, which matches the log order).
 * - cardStates: `due` for "how many cards are due" without loading every card.
 */
export const SCHEMA: readonly SchemaStep[] = [
  {
    version: 1,
    stores: {
      events: "&id, [ts+id], [feature+ts], [itemKey+ts]",
      meta: "&key",
      notes: "&id, deckId",
      cardStates: "&id, due",
      settings: "&key",
      cache: "&key, kind, expiresAt",
      listening: "&[videoId+date], date",
      articlesRead: "&id",
      scenarios: "&id",
      media: "&id",
      mediaData: "&id",
      secrets: "&key",
    },
  },
];

export interface TrainerDBOptions {
  /** Defaults to the browser's indexedDB; tests pass fake-indexeddb. */
  indexedDB?: DexieOptions["indexedDB"];
  IDBKeyRange?: DexieOptions["IDBKeyRange"];
  /** Only for migration tests: replaces SCHEMA. */
  schema?: readonly SchemaStep[];
}

export class TrainerDB extends Dexie {
  events!: Table<LearningEvent, string>;
  meta!: Table<MetaRow, string>;
  notes!: Table<Note, string>;
  cardStates!: Table<CardStateRow, string>;
  settings!: Table<SettingRow, string>;
  cache!: Table<CacheRow, string>;
  listening!: Table<ListeningFeedback, [string, string]>;
  articlesRead!: Table<ArticleReadRow, string>;
  scenarios!: Table<ScenarioRow, string>;
  media!: Table<MediaRow, string>;
  mediaData!: Table<MediaDataRow, string>;
  secrets!: Table<SecretRow, string>;

  constructor(name: string = DB_NAME, opts: TrainerDBOptions = {}) {
    const dexieOpts: DexieOptions = {};
    if (opts.indexedDB) dexieOpts.indexedDB = opts.indexedDB;
    if (opts.IDBKeyRange) dexieOpts.IDBKeyRange = opts.IDBKeyRange;
    super(name, dexieOpts);
    for (const step of opts.schema ?? SCHEMA) {
      const v = this.version(step.version).stores(step.stores);
      if (step.upgrade) v.upgrade(step.upgrade);
    }
  }
}

/** Tables that hold the learner's data (what a backup carries and "Alle Daten löschen" clears). */
export const LEARNER_TABLES = [
  "events",
  "notes",
  "cardStates",
  "settings",
  "listening",
  "articlesRead",
  "scenarios",
] as const;
