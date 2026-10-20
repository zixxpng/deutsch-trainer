import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import type { ChunkId, ContentBundle } from "../src/chunks.js";
import {
  buildChunks,
  checkContent,
  packChunks,
  sha256,
  writeBundleModule,
  writeChunkDir,
} from "../src/compiler/index.js";
import { createFetchContentSource, createInlineContentSource } from "../src/source.js";
import { fixture, toFiles } from "./fixtures.js";

const packed = packChunks(buildChunks(checkContent(toFiles(fixture())).model), sha256);
const files = new Map(packed.files.map((f) => [`/app/content/${f.path}`, f.text]));
const ids = Object.keys(packed.manifest.chunks) as ChunkId[];

function server() {
  const requests: string[] = [];
  const readText = async (url: string): Promise<string> => {
    requests.push(url);
    const text = files.get(url);
    if (text === undefined) throw new Error(`404 ${url}`);
    return text;
  };
  return { requests, readText };
}

const tmp = mkdtempSync(join(tmpdir(), "dt-content-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe("fetch and inline content sources", () => {
  it("return the same data for every chunk", async () => {
    const fetched = createFetchContentSource("/app/content", server().readText, { validate: true });
    const inline = createInlineContentSource(packed.bundle, { validate: true });
    for (const id of ids) expect(await fetched.load(id)).toEqual(await inline.load(id));
    expect(await fetched.manifest()).toEqual(await inline.manifest());
  });

  it("loads the manifest once and each chunk once", async () => {
    const { requests, readText } = server();
    const source = createFetchContentSource("/app/content/", readText);
    await Promise.all([source.load("topics"), source.load("topics"), source.load("chapter/B2-1")]);
    expect(requests).toEqual([
      "/app/content/manifest.json",
      `/app/content/${packed.manifest.chunks.topics?.file}`,
      `/app/content/${packed.manifest.chunks["chapter/B2-1"]?.file}`,
    ]);
  });

  it("retries after a failed request instead of caching the failure", async () => {
    let fail = true;
    const { readText } = server();
    const source = createFetchContentSource("/app/content", async (url) => {
      if (fail) throw new Error("offline");
      return readText(url);
    });
    await expect(source.load("topics")).rejects.toThrow("offline");
    fail = false;
    await expect(source.load("topics")).resolves.toHaveProperty("topics");
  });

  it("rejects unknown chunks and unsupported manifests", async () => {
    const source = createFetchContentSource("/app/content", server().readText);
    await expect(source.load("chapter/C1-9")).rejects.toThrow('content chunk "chapter/C1-9" does not exist');
    const old = createInlineContentSource({ ...packed.bundle, manifest: { ...packed.manifest, format: 0 as 1 } });
    await expect(old.manifest()).rejects.toThrow(/unsupported format/);
    await expect(createInlineContentSource(packed.bundle).load("vocab/C1")).rejects.toThrow(/does not exist/);
  });

  it("validates chunks on request", async () => {
    const broken: ContentBundle = { ...packed.bundle, chunks: { ...packed.bundle.chunks, topics: { topics: 1 } } };
    await expect(createInlineContentSource(broken, { validate: true }).load("topics")).rejects.toThrow();
    await expect(createInlineContentSource(broken).load("topics")).resolves.toEqual({ topics: 1 });
  });
});

describe("files on disk", () => {
  it("writes the chunk folder that the fetch source reads", async () => {
    const out = join(tmp, "public", "content");
    writeChunkDir(out, packed);
    const { readFile } = await import("node:fs/promises");
    const source = createFetchContentSource(pathToFileURL(out).href, (url) => readFile(new URL(url), "utf8"), {
      validate: true,
    });
    for (const id of ids) expect(await source.load(id)).toEqual(packed.bundle.chunks[id]);
  });

  it("writes the bundle module that the single-file build imports", async () => {
    const file = join(tmp, "dist", "bundle.js");
    writeBundleModule(file, packed.bundle);
    // A separate Node process imports the module natively (no Vitest transform), as a bundler would.
    const script = `const m = await import(${JSON.stringify(pathToFileURL(file).href)}); process.stdout.write(JSON.stringify(m.default));`;
    const imported = JSON.parse(
      execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" }),
    );
    expect(imported).toEqual(packed.bundle);
    const source = createInlineContentSource(async () => ({ default: imported as ContentBundle }), { validate: true });
    expect(await source.manifest()).toEqual(packed.manifest);
    for (const id of ids) expect(await source.load(id)).toEqual(packed.bundle.chunks[id]);
  });
});
