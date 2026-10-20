import { ChapterSchema, TopicSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import { chunkSchema } from "../src/chunks.js";
import { buildChunks, checkContent, packChunks, sha256 } from "../src/compiler/index.js";
import { type Json, fixture, toFiles } from "./fixtures.js";

function compileFixture() {
  const { problems, model } = checkContent(toFiles(fixture()));
  expect(problems).toEqual([]);
  return buildChunks(model);
}

describe("buildChunks", () => {
  it("emits global chunks plus one chunk per chapter and per level", () => {
    expect([...compileFixture().keys()]).toEqual([
      "levels",
      "topics",
      "grammar",
      "redemittel",
      "exams",
      "scenarios/meta",
      "chapter/B2-1",
      "vocab/B2",
      "scenarios/B2",
    ]);
  });

  it("builds chapter vocabulary like the legacy app: core list first, then new words in order", () => {
    const chapter = compileFixture().get("chapter/B2-1") as { vocabulary: { lemma: string; definition: string }[] };
    expect(chapter.vocabulary.map((v) => v.lemma)).toEqual([
      "die Heimat",
      "auswandern",
      "das Fernweh",
      "die Lebensmittel",
      "sich durchbeißen",
    ]);
    // A word in both lists keeps the core-list definition (legacy dedupes by lemma, the core list wins).
    expect(chapter.vocabulary[1]?.definition).toBe("das Land verlassen");
  });

  it("gives vocabulary entries the legacy ids and every item its source", () => {
    const vocab = compileFixture().get("vocab/B2") as { entries: { id: string; chapterId: string; source: unknown }[] };
    expect(vocab.entries.map((e) => e.id)).toEqual(["B2-1#0", "B2-1#1", "B2-1#2", "B2-1#3", "B2-1#4"]);
    expect(vocab.entries.every((e) => e.chapterId === "B2-1" && e.source)).toBe(true);
    const grammar = compileFixture().get("grammar") as { groups: { pages: { source: unknown }[] }[] };
    expect(grammar.groups[0]?.pages[0]?.source).toEqual({ kind: "original", license: "proprietary-own" });
  });

  it("summarises chapters per level for the chapter list", () => {
    expect(compileFixture().get("levels")).toEqual({
      levels: [
        {
          level: "B2",
          title: "B2",
          book: "Lehrbuch B2",
          chapters: [
            {
              id: "B2-1",
              number: 1,
              title: "Heimat ist …",
              themes: "Heimat",
              grammar: ["Wortstellung"],
              topicIds: ["t1"],
            },
          ],
          source: { kind: "original", license: "proprietary-own" },
        },
      ],
    });
  });

  it("produces chunks that satisfy the v1 contracts and their own schemas", () => {
    const chunks = compileFixture();
    expect(() => ChapterSchema.parse(chunks.get("chapter/B2-1"))).not.toThrow();
    const topics = chunks.get("topics") as { topics: unknown[] };
    for (const t of topics.topics) expect(() => TopicSchema.parse(t)).not.toThrow();
    for (const [id, data] of chunks) expect(chunkSchema(id).safeParse(data).success).toBe(true);
  });
});

describe("packChunks", () => {
  it("names files by content hash and lists them in the manifest", () => {
    const packed = packChunks(compileFixture(), sha256);
    const files = new Map(packed.files.map((f) => [f.path, f.text]));
    for (const [id, entry] of Object.entries(packed.manifest.chunks)) {
      const text = files.get(entry.file);
      expect(text, id).toBeDefined();
      expect(entry.file).toBe(`${id}.${sha256(text ?? "").slice(0, 10)}.json`);
      expect(entry.sha256).toBe(sha256(text ?? ""));
      expect(entry.bytes).toBe(Buffer.byteLength(text ?? ""));
    }
    expect(JSON.parse(files.get("manifest.json") ?? "")).toEqual(packed.manifest);
    expect(packed.manifest.format).toBe(1);
    expect(packed.manifest.version).toMatch(/^[0-9a-f]{12}$/);
    expect(Object.keys(packed.bundle.chunks)).toEqual(Object.keys(packed.manifest.chunks));
  });

  it("is deterministic and changes the version when content changes", () => {
    const a = packChunks(compileFixture(), sha256);
    const b = packChunks(compileFixture(), sha256);
    expect(b.files).toEqual(a.files);
    const changed = fixture() as Record<string, Json>;
    changed["topics.json"].topics[0].title = "Anderes Thema";
    const { model } = checkContent(toFiles(changed));
    const c = packChunks(buildChunks(model), sha256);
    expect(c.manifest.version).not.toBe(a.manifest.version);
    expect(c.manifest.chunks.topics?.file).not.toBe(a.manifest.chunks.topics?.file);
    expect(c.manifest.chunks["chapter/B2-1"]).toEqual(a.manifest.chunks["chapter/B2-1"]);
  });
});
