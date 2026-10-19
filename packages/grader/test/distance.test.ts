import { describe, expect, it } from "vitest";
import { damerauLevenshtein, describeEdit, similarity } from "../src/distance.js";

describe("Damerau–Levenshtein", () => {
  it("counts substitutions, insertions, deletions and transpositions as one edit", () => {
    expect(damerauLevenshtein("haus", "maus")).toBe(1);
    expect(damerauLevenshtein("kome", "komme")).toBe(1);
    expect(damerauLevenshtein("komme", "kome")).toBe(1);
    expect(damerauLevenshtein("zwei", "zwie")).toBe(1);
    expect(damerauLevenshtein("", "abc")).toBe(3);
    expect(damerauLevenshtein("abc", "")).toBe(3);
    expect(damerauLevenshtein("gehen", "ging")).toBe(4);
  });

  it("works on code points (umlauts are one letter)", () => {
    expect(damerauLevenshtein("tür", "tur")).toBe(1);
  });
});

describe("describeEdit", () => {
  it("names the edit and its position in the expected word", () => {
    expect(describeEdit("komme", "kome")).toMatchObject({ kind: "deletion", pos: 3, doubling: true });
    expect(describeEdit("kollegen", "kolleggen")).toMatchObject({ kind: "insertion", doubling: true });
    expect(describeEdit("zwei", "zwie")).toMatchObject({ kind: "transposition", pos: 2 });
    expect(describeEdit("weil", "wail")).toMatchObject({ kind: "substitution", pos: 1 });
    expect(describeEdit("telefoniert", "telephoniert")).toMatchObject({ kind: "substitution", pos: 4, span: 1 });
    expect(describeEdit("gleich", "gleich")).toBeNull();
  });

  it("gives a similarity in 0..1", () => {
    expect(similarity("a", "a")).toBe(1);
    expect(similarity("", "")).toBe(1);
    expect(similarity("haus", "maus")).toBeCloseTo(0.75);
  });
});
