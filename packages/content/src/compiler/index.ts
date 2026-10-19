// @dt/content/compiler — Node-only: check and compile content/ (used by the build and by pnpm content:check).

export { classify, COMPILED_ROOTS, type FileKind } from "./classify.js";
export {
  checkContent,
  checkGaps,
  type CheckOptions,
  type CheckResult,
  type ContentFile,
  type ContentModel,
  type Loaded,
} from "./check.js";
export { buildChunks, packChunks, type CompiledContent, type CompiledFile, type Hash } from "./build.js";
export { formatProblem, jsonPath, type Problem } from "./problems.js";
export {
  compileContentDir,
  readContentDir,
  sha256,
  writeBundleModule,
  writeChunkDir,
  type CompileResult,
} from "./node.js";
