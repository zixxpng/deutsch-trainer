import type { Exercise, Level, VocabEntry } from "@dt/core";
import { splitSentences, tokenizeWords } from "./readability.js";

/**
 * Common German noun patterns and their likely grammatical gender for deterministic extraction.
 */
function inferArticle(noun: string): "der" | "die" | "das" {
  // Feminine suffixes
  if (
    noun.endsWith("ung") ||
    noun.endsWith("heit") ||
    noun.endsWith("keit") ||
    noun.endsWith("schaft") ||
    noun.endsWith("tion") ||
    noun.endsWith("tät") ||
    noun.endsWith("ik")
  ) {
    return "die";
  }

  // Neuter suffixes
  if (
    noun.endsWith("chen") ||
    noun.endsWith("lein") ||
    noun.endsWith("ment") ||
    noun.endsWith("tum") ||
    noun.endsWith("um")
  ) {
    return "das";
  }

  // Masculine suffixes
  if (noun.endsWith("ismus") || noun.endsWith("ling") || noun.endsWith("or") || noun.endsWith("er")) {
    return "der";
  }

  return "das";
}

/**
 * Extracts key vocabulary words from article text to form a glossary.
 */
export function extractGlossary(text: string, _level: Level): VocabEntry[] {
  const sentences = splitSentences(text);
  const detected = new Map<string, VocabEntry>();

  // Look for articles preceding nouns in sentences
  const articleRegex = /\b(der|die|das|dem|den|des|ein|eine|einem|einen|einer|eines)\s+([A-ZÄÖÜ][a-zäöüß]{3,})\b/g;

  for (const sentence of sentences) {
    for (const match of sentence.matchAll(articleRegex)) {
      if (!match[1] || !match[2]) continue;
      const art = match[1].toLowerCase();
      const noun = match[2];

      if (detected.has(noun) || detected.size >= 10) continue;

      let canonicalArticle: "der" | "die" | "das" = "das";
      if (art === "der") canonicalArticle = "der";
      else if (art === "die" || art === "eine" || art === "einer") canonicalArticle = "die";
      else if (art === "das") canonicalArticle = "das";
      else {
        canonicalArticle = inferArticle(noun);
      }

      detected.set(noun, {
        lemma: noun,
        kind: "N",
        article: canonicalArticle,
        definition: `Schlüsselbegriff aus dem Text: „${noun}“`,
      });
    }
  }

  // Fallback if regex found few words: pick capitalized words
  if (detected.size < 4) {
    const words = text.match(/\b[A-ZÄÖÜ][a-zäöüß]{4,}\b/g) || [];
    for (const word of words) {
      if (detected.size >= 8) break;
      if (!detected.has(word) && !["Deutschland", "Berlin", "Europa"].includes(word)) {
        detected.set(word, {
          lemma: word,
          kind: "N",
          article: inferArticle(word),
          definition: `Wort aus dem Artikel: „${word}“`,
        });
      }
    }
  }

  return Array.from(detected.values());
}

/**
 * Generates deterministic exercises directly from the article's text.
 */
export function generateArticleExercises(
  articleId: string,
  text: string,
  level: Level,
  sourceName: string,
): Exercise[] {
  const exercises: Exercise[] = [];
  const sentences = splitSentences(text);
  const glossary = extractGlossary(text, level);

  const sourceRef = {
    kind: "external" as const,
    license: "CC-BY-SA" as const,
    attribution: sourceName,
  };

  // 1. Article drill for extracted glossary nouns
  for (let i = 0; i < Math.min(2, glossary.length); i++) {
    const item = glossary[i];
    if (item?.article) {
      exercises.push({
        id: `${articleId}-art-${i + 1}`,
        key: `lesen.${articleId}.art.${item.lemma.toLowerCase()}`,
        topicId: "lesen",
        level,
        skill: "lesen",
        prompt: `Welcher Artikel gehört zum Nomen „${item.lemma}“?`,
        explanation: `Es heißt **${item.article} ${item.lemma}**.`,
        source: sourceRef,
        kind: "choice",
        sentence: `___ ${item.lemma}`,
        options: ["der", "die", "das"],
        answer: item.article,
      });
    }
  }

  // 2. Context Gap-Fill Exercise from an actual article sentence
  const candidates = sentences.filter((s) => {
    const wordCount = tokenizeWords(s).length;
    return wordCount >= 7 && wordCount <= 20;
  });

  if (candidates.length > 0 && candidates[0]) {
    const sentence = candidates[0];
    const words = sentence.split(/\s+/);
    // Find a substantive word in the middle
    let targetIdx = -1;
    for (let i = 2; i < words.length - 2; i++) {
      const w = words[i];
      if (w) {
        const cleanWord = w.replace(/[^A-ZÄÖÜa-zäöüß]/g, "");
        if (cleanWord.length >= 4) {
          targetIdx = i;
          break;
        }
      }
    }

    const rawTarget = targetIdx !== -1 ? words[targetIdx] : undefined;
    if (rawTarget) {
      const cleanTarget = rawTarget.replace(/[^A-ZÄÖÜa-zäöüß]/g, "");
      const punctuation = rawTarget.replace(/[A-ZÄÖÜa-zäöüß]/g, "");
      const gappedWords = [...words];
      gappedWords[targetIdx] = `[${cleanTarget[0]}...]${punctuation}`;
      const gappedSentence = gappedWords.join(" ");

      exercises.push({
        id: `${articleId}-gap-1`,
        key: `lesen.${articleId}.gap.1`,
        topicId: "lesen",
        level,
        skill: "lesen",
        prompt: "Ergänze das passende Wort aus dem Text:",
        explanation: `Das richtige Wort lautet **${cleanTarget}**.`,
        source: sourceRef,
        kind: "gap",
        sentence: gappedSentence,
        answers: [[cleanTarget, cleanTarget.toLowerCase()]],
      });
    }
  }

  // 3. Sentence tiles reconstruction from a short sentence
  const shortSentences = sentences.filter((s) => {
    const wordCount = tokenizeWords(s).length;
    return wordCount >= 4 && wordCount <= 8 && !s.includes(":");
  });

  if (shortSentences.length > 0 && shortSentences[0]) {
    const targetSentence = shortSentences[0].replace(/[.!?]$/, "").trim();
    const tokens = targetSentence.split(/\s+/);

    exercises.push({
      id: `${articleId}-tiles-1`,
      key: `lesen.${articleId}.tiles.1`,
      topicId: "lesen",
      level,
      skill: "lesen",
      prompt: "Bringe die Wörter in die richtige Reihenfolge:",
      explanation: `Richtig: „${targetSentence}.“`,
      source: sourceRef,
      kind: "tiles",
      pre: "",
      post: ".",
      tiles: tokens,
    });
  }

  return exercises;
}
