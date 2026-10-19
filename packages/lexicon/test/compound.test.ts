import { describe, expect, it } from "vitest";
import { type PartRole, splitCompound } from "../src/compound.js";

const nouns = new Set([
  "wohnung",
  "suche",
  "haus",
  "tür",
  "kinder",
  "garten",
  "platz",
  "tisch",
  "eis",
  "bär",
  "bundes",
]);
const verbs = new Set(["schreiben", "wohnen"]);
const known = (spelling: string, role: PartRole) =>
  role === "stem" ? verbs.has(spelling) : nouns.has(spelling) && spelling !== "bundes";

describe("splitCompound", () => {
  it("splits at a linking s and looks up the bare modifier", async () => {
    expect(await splitCompound("Wohnungssuche", known)).toEqual([
      { surface: "wohnungs", lookup: "wohnung", role: "modifier" },
      { surface: "suche", lookup: "suche", role: "head" },
    ]);
  });

  it("prefers the longest head", async () => {
    expect((await splitCompound("Haustür", known))?.map((p) => p.lookup)).toEqual(["haus", "tür"]);
  });

  it("splits three parts by recursing into the right side", async () => {
    expect((await splitCompound("Kindergartenplatz", known))?.map((p) => p.lookup)).toEqual([
      "kinder",
      "garten",
      "platz",
    ]);
  });

  it("reads verb stems as modifiers", async () => {
    expect(await splitCompound("Schreibtisch", known)).toEqual([
      { surface: "schreib", lookup: "schreiben", role: "stem" },
      { surface: "tisch", lookup: "tisch", role: "head" },
    ]);
  });

  it("allows three-letter parts but nothing shorter", async () => {
    expect((await splitCompound("Eisbär", known))?.map((p) => p.lookup)).toEqual(["eis", "bär"]);
    expect(await splitCompound("Eisbär", known, { minPart: 4 })).toBeNull();
  });

  it("returns null when no split into known parts exists", async () => {
    expect(await splitCompound("Xylofonzwerg", known)).toBeNull();
    expect(await splitCompound("Haus", known)).toBeNull();
  });

  it("respects the part limit", async () => {
    expect(await splitCompound("Kindergartenplatz", known, { maxParts: 2 })).toBeNull();
  });
});
