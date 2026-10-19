// @dt/lexicon — offline German lexicon: lookup of any inflected form, data format, device cache.
// Owned by WS-12 (Lexicon and dictionary data)

export const LEXICON_PACKAGE = "@dt/lexicon";

export { createLexicon, LexiconUnavailableError, tokenize } from "./client.js";
export type { Analysis, CompoundPartResult, LexiconClient, LexiconClientOptions, LookupContext } from "./client.js";
export { indexedDbCache, memoryCache } from "./cache.js";
export type { ShardCache } from "./cache.js";
export { httpSource, staticSource } from "./source.js";
export type { FetchLike, LexiconSource } from "./source.js";
export { splitCompound } from "./compound.js";
export type { CompoundOptions, CompoundPart, PartRole } from "./compound.js";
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
