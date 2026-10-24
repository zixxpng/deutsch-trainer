import { describe, expect, it } from "vitest";
import { keyStem, markVocabulary } from "./highlight.js";

describe("keyStem", () => {
  it("takes the longest real word, keeps nouns and trims verb endings", () => {
    expect(keyStem("die Arbeitserlaubnis")).toBe("Arbeitserlaubnis");
    expect(keyStem("etwas bereuen")).toBe("bereu");
    expect(keyStem("Zeugnisse übersetzen lassen")).toBe("übersetz");
    expect(keyStem("an")).toBeNull();
  });
});

describe("markVocabulary", () => {
  const text = "Er musste sein Zeugnis übersetzen lassen und bereut es nicht. Die Arbeitserlaubnis kam spät.";
  it("marks each entry once, in text order, and keeps every letter of the text", () => {
    const words = [{ lemma: "die Arbeitserlaubnis" }, { lemma: "etwas bereuen" }, { lemma: "das Visum" }];
    const segs = markVocabulary(text, words);
    expect(segs.map((s) => s.text).join("")).toBe(text);
    const marked = segs.filter((s) => "word" in s);
    expect(marked.map((s) => s.text)).toEqual(["bereut", "Arbeitserlaubnis"]);
    expect(marked.map((s) => ("word" in s ? s.word : -1))).toEqual([1, 0]);
  });
  it("falls back to a shorter word of the lemma when the longest is not in the text", () => {
    const segs = markVocabulary("Er wartete auf das Visum.", [{ lemma: "ein Visum beantragen" }]);
    expect(segs.filter((s) => "word" in s).map((s) => s.text)).toEqual(["Visum"]);
  });
  it("never marks inside another word", () => {
    expect(markVocabulary("Die Ausreise war lang.", [{ lemma: "reisen" }]).some((s) => "word" in s)).toBe(false);
  });
});
