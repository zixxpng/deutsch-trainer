// Shapes of the JSON reports the CLIs write (build, gold, shards, coverage), read back by the summary.

import type { DataSource } from "@dt/lexicon/format";
import type { BuildReport } from "./build.ts";
import type { ShardCheckReport } from "./check.ts";
import type { CoverageResult } from "./coverage.ts";
import type { GoldReport, THRESHOLDS } from "./gold.ts";

export type { BuildReport, ShardCheckReport };

export interface GoldFileReport extends GoldReport {
  dataVersion: string;
  lemmas: number;
  thresholds: typeof THRESHOLDS;
  checks: { gender: boolean; plural: boolean; verbForms: boolean; lemmas: boolean };
}

export interface CoverageFileReport extends CoverageResult {
  dataVersion: string;
  target: number;
  met: boolean;
  missing: string[];
  bySource: Record<string, { texts: number; tokens: number; resolved: number; coverage: number }>;
}

export type SourcesFile = DataSource[];
