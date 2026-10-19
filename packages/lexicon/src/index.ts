// @dt/lexicon — Lemmatisation, frequency rankings, inflections, and dictionary data
// Owned by WS-12 (Lexicon and dictionary data)

export const LEXICON_PACKAGE = "@dt/lexicon";

export {
  FormRefSchema,
  HELPER_LANGS,
  INDEX_FORMAT,
  LEXICON_FORMAT_VERSION,
  LEX_POS,
  LexEntryDataSchema,
  LexiconIndexSchema,
  LexiconShardSchema,
  MAX_SHARD_GZIP_BYTES,
  MIN_KEY_DEPTH,
  SHARD_FORMAT,
  findShardKey,
  foldForm,
  lemmaId,
  lowerForm,
  parseLemmaId,
  refId,
  refParticle,
  shardKey,
  shardPath,
  toLexEntry,
} from "./format.js";
export type { DataSource, FormRef, LexEntryData, LexPos, LexiconIndex, LexiconShard, ShardInfo } from "./format.js";
