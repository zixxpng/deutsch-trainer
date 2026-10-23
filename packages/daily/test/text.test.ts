import { describe, expect, it } from "vitest";
import {
  countWords,
  decodeEntities,
  htmlToParagraphs,
  paragraphs,
  splitSentences,
  takeParagraphs,
  words,
} from "../src/articles/text.js";
import { PAGE_HTML } from "./fixtures.js";

describe("text helpers", () => {
  it("splits sentences but not at abbreviations or ordinals", () => {
    expect(splitSentences("Das ist z. B. ein Test. Am 3. Oktober feiern viele Menschen. Wer kommt? Ich!")).toEqual([
      "Das ist z. B. ein Test.",
      "Am 3. Oktober feiern viele Menschen.",
      "Wer kommt?",
      "Ich!",
    ]);
    expect(splitSentences("")).toEqual([]);
    expect(splitSentences("Er sagte: „Gut.“ Dann ging er.")).toEqual(["Er sagte: „Gut.“", "Dann ging er."]);
  });

  it("counts words with inner hyphens as one", () => {
    expect(words("Die U-Bahn fährt um 8 Uhr.")).toEqual(["Die", "U-Bahn", "fährt", "um", "Uhr"]);
    expect(countWords("Größe, Maße und Füße")).toBe(4);
  });

  it("splits paragraphs at blank lines", () => {
    expect(paragraphs("Eins.\n\n  Zwei\nund drei.\n\n\n")).toEqual(["Eins.", "Zwei und drei."]);
  });

  it("decodes entities", () => {
    expect(decodeEntities("a &amp; b &#252; &#xFC; &bdquo;x&ldquo; &unknown; &#0;")).toBe("a & b ü ü „x“ &unknown; ");
  });

  it("keeps only the reading paragraphs of MediaWiki HTML", () => {
    const paras = htmlToParagraphs(PAGE_HTML);
    expect(paras).toEqual([
      "Der Igel ist ein kleines Tier mit Stacheln. Er lebt in Gärten, Hecken und am Rand von Wäldern in ganz Europa.",
      "Am Tag schläft der Igel. In der Nacht sucht er Futter: Käfer, Würmer und Schnecken. Im Winter hält der Igel einen langen Winterschlaf & wacht erst im Frühling auf.",
    ]);
  });

  it("takes paragraphs up to a word budget, at least one", () => {
    const paras = ["eins zwei drei", "vier fünf", "sechs"];
    expect(takeParagraphs(paras, 5)).toEqual({ paragraphs: ["eins zwei drei", "vier fünf"], cut: true });
    expect(takeParagraphs(paras, 1)).toEqual({ paragraphs: ["eins zwei drei"], cut: true });
    expect(takeParagraphs(paras, 99)).toEqual({ paragraphs: paras, cut: false });
  });
});
