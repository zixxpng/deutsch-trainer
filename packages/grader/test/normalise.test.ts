import { describe, expect, it } from "vitest";
import { fold, gapIsSentenceInitial, normaliseAnswer, tokenize, words } from "../src/normalise.js";

describe("tokenize", () => {
  it("keeps offsets in the original string", () => {
    const input = "  „Ich  heiße Lina.“ ";
    const toks = tokenize(input);
    expect(toks.map((t) => t.text)).toEqual(["Ich", "heiße", "Lina", "."]);
    for (const t of toks) expect(input.slice(t.start, t.end)).toBe(t.text);
  });

  it("normalises to NFC but reports raw spans", () => {
    const input = "Tür";
    const [t] = tokenize(input);
    expect(t?.norm).toBe("Tür");
    expect(t?.start).toBe(0);
    expect(t?.end).toBe(input.length);
  });

  it("unifies apostrophes and dashes and drops ellipses", () => {
    expect(tokenize("geht’s").map((t) => t.norm)).toEqual(["geht's"]);
    expect(tokenize("E‐Mail").map((t) => t.norm)).toEqual(["E-Mail"]);
    expect(words(tokenize("kommt … an")).map((t) => t.lower)).toEqual(["kommt", "an"]);
    expect(words(tokenize("kommt ... an")).map((t) => t.lower)).toEqual(["kommt", "an"]);
  });

  it("marks sentence starts and number tokens", () => {
    const toks = tokenize("Ich bin 25. Du bist 3,5 Jahre jünger!");
    const starts = toks.filter((t) => t.sentenceStart).map((t) => t.text);
    expect(starts).toEqual(["Ich", "Du"]);
    expect(toks.find((t) => t.text === "3,5")?.kind).toBe("number");
  });
});

describe("normaliseAnswer and fold", () => {
  it("strips quotes, spaces and final punctuation", () => {
    expect(normaliseAnswer(" „Das  ist gut!“ ")).toBe("Das ist gut");
    expect(normaliseAnswer("kommt … an.")).toBe("kommt an");
  });

  it("folds umlauts and ß", () => {
    expect(fold("straße für schön")).toBe("strasse fur schon");
  });
});

describe("gapIsSentenceInitial", () => {
  it("detects gaps at the start of a sentence", () => {
    expect(gapIsSentenceInitial(undefined)).toBe(true);
    expect(gapIsSentenceInitial("___ wohnst du?")).toBe(true);
    expect(gapIsSentenceInitial("Er ist müde. ___ geht nach Hause.")).toBe(true);
    expect(gapIsSentenceInitial("Ich wohne in ___ Wohnung.")).toBe(false);
    expect(gapIsSentenceInitial("ohne Lücke")).toBe(true);
  });
});
