import { describe, expect, it } from "vitest";
import {
  classifyCEFRLevel,
  computeReadabilityMetrics,
  countSyllablesGerman,
  estimateReadingMinutes,
  splitSentences,
} from "../src/articles/readability.js";

describe("readability engine", () => {
  describe("countSyllablesGerman", () => {
    it("correctly counts syllables for typical German words", () => {
      expect(countSyllablesGerman("Haus")).toBe(1);
      expect(countSyllablesGerman("Brot")).toBe(1);
      expect(countSyllablesGerman("Katze")).toBe(2);
      expect(countSyllablesGerman("arbeiten")).toBe(3);
      expect(countSyllablesGerman("Universität")).toBe(5);
      expect(countSyllablesGerman("Wohnungsgeberbestätigung")).toBe(8);
    });

    it("handles diphthongs as single syllables", () => {
      expect(countSyllablesGerman("Mein")).toBe(1);
      expect(countSyllablesGerman("Freund")).toBe(1);
      expect(countSyllablesGerman("Baum")).toBe(1);
      expect(countSyllablesGerman("Bäume")).toBe(2);
      expect(countSyllablesGerman("Liebe")).toBe(2);
    });
  });

  describe("splitSentences", () => {
    it("splits standard sentences correctly", () => {
      const text = "Das ist ein Satz. Das ist der zweite Satz! Und hier kommt Nummer drei?";
      const sentences = splitSentences(text);
      expect(sentences).toHaveLength(3);
      expect(sentences[0]).toBe("Das ist ein Satz.");
      expect(sentences[1]).toBe("Das ist der zweite Satz!");
      expect(sentences[2]).toBe("Und hier kommt Nummer drei?");
    });

    it("does not split on standard German abbreviations", () => {
      const text = "Wir treffen uns z.B. morgen um ca. 14 Uhr. Dr. Müller kommt auch.";
      const sentences = splitSentences(text);
      expect(sentences).toHaveLength(2);
      expect(sentences[0]).toContain("z.B.");
      expect(sentences[0]).toContain("ca.");
      expect(sentences[1]).toContain("Dr. Müller");
    });
  });

  describe("computeReadabilityMetrics and classifyCEFRLevel", () => {
    it("classifies simple A1 text appropriately", () => {
      const a1Text = `
        Hallo! Ich heiße Anna. Ich wohne in Berlin. 
        Berlin ist eine große Stadt in Deutschland. 
        Ich habe einen Hund und eine Katze. 
        Mein Hund heißt Bello. Er spielt gerne im Park. 
        Am Wochenende trinke ich Kaffee mit Freunden.
      `;
      const metrics = computeReadabilityMetrics(a1Text);
      expect(metrics.avgSentenceLen).toBeLessThan(10);
      expect(metrics.wst).toBeLessThan(6.0);

      const { level } = classifyCEFRLevel(metrics);
      expect(["A1", "A2"]).toContain(level);
    });

    it("classifies complex academic C1 text appropriately", () => {
      const c1Text = `
        Die dialektische Rekonstruktion gesellschaftlicher Transformationsprozesse
        erfordert eine differenzierte methodologische Betrachtungsweise,
        insbesondere im Hinblick auf soziokulturelle Diskrepanzen innerhalb
        pluralistischer Demokratien. Die empirische Evidenz verdeutlicht
        überdies signifikante Korrelationen zwischen institutioneller
        Resilienz und partizipativen Entscheidungsprozessen.
      `;
      const metrics = computeReadabilityMetrics(c1Text);
      expect(metrics.avgSentenceLen).toBeGreaterThan(15);
      expect(metrics.wst).toBeGreaterThan(10.0);

      const { level } = classifyCEFRLevel(metrics);
      expect(["B2", "C1"]).toContain(level);
    });
  });

  describe("estimateReadingMinutes", () => {
    it("calculates realistic reading times", () => {
      expect(estimateReadingMinutes(100, "A1")).toBe(1);
      expect(estimateReadingMinutes(300, "B1")).toBe(3);
      expect(estimateReadingMinutes(800, "C1")).toBe(5);
    });
  });
});
