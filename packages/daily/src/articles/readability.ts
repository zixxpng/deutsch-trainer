import type { Level, ReadabilityMetrics } from "@dt/core";

const GERMAN_ABBREVIATIONS = new Set([
  "z.b.",
  "d.h.",
  "bzw.",
  "ca.",
  "dr.",
  "prof.",
  "usw.",
  "nr.",
  "u.a.",
  "abs.",
  "art.",
  "inkl.",
  "evtl.",
  "vgl.",
  "min.",
  "std.",
]);

const SUBORDINATING_CONJUNCTIONS = new Set([
  "weil",
  "dass",
  "da",
  "wenn",
  "als",
  "obwohl",
  "obgleich",
  "sodass",
  "damit",
  "während",
  "nachdem",
  "bevor",
  "falls",
  "sofern",
  "indem",
  "solange",
  "sobald",
]);

/**
 * Counts syllables in a German word using vowel grouping and diphthong rules.
 */
export function countSyllablesGerman(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-zäöüß]/g, "");
  if (!clean) return 0;
  if (clean.length <= 3) return 1;

  // Diphthongs in German represent a single vowel nucleus:
  // ei, ey, ai, ay, eu, äu, au, ie
  const normalized = clean
    .replace(/ei|ey|ai|ay/g, "E")
    .replace(/eu|äu/g, "U")
    .replace(/au/g, "A")
    .replace(/ie/g, "I");

  const vowelMatches = normalized.match(/[aeiouyäöüEUA I]/gi);
  let count = vowelMatches ? vowelMatches.length : 1;

  // Trailing unstressed -e in certain suffixes doesn't add an extra syllable if preceded by vowel
  if (clean.endsWith("e") && count > 1 && /[aeiouyäöü]e$/i.test(clean)) {
    count = Math.max(1, count - 1);
  }

  return Math.max(1, count);
}

/**
 * Splits text into sentences, protecting standard German abbreviations.
 */
export function splitSentences(text: string): string[] {
  if (!text.trim()) return [];

  // Protect abbreviations with temporary markers
  let protectedText = text;
  const abbreviationMap = new Map<string, string>();
  let markerIdx = 0;

  for (const abbr of GERMAN_ABBREVIATIONS) {
    const regex = new RegExp(`\\b${abbr.replace(/\./g, "\\.")}`, "gi");
    protectedText = protectedText.replace(regex, (match) => {
      const marker = `__ABBR_${markerIdx++}__`;
      abbreviationMap.set(marker, match);
      return marker;
    });
  }

  // Split on sentence terminators: . ! ? followed by space and capital letter or abbreviation marker
  const rawSentences = protectedText.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9„"'\_])/);

  return rawSentences
    .map((s) => {
      let restored = s;
      for (const [marker, orig] of abbreviationMap.entries()) {
        restored = restored.replace(new RegExp(marker, "g"), orig);
      }
      return restored.trim();
    })
    .filter((s) => s.length > 0);
}

/**
 * Tokenizes text into lowercase German words, removing punctuation.
 */
export function tokenizeWords(text: string): string[] {
  const matches = text.match(/[A-ZÄÖÜa-zäöüß]+/g);
  return matches ? matches.map((w) => w.toLowerCase()) : [];
}

/**
 * Computes readability metrics according to the 1st Wiener Sachtextformel (WST 1)
 * and lexical characteristics.
 */
export function computeReadabilityMetrics(text: string): ReadabilityMetrics {
  const sentences = splitSentences(text);
  const words = tokenizeWords(text);

  if (words.length === 0 || sentences.length === 0) {
    return {
      wst: 4.0,
      avgSentenceLen: 6.0,
      rareWordShare: 0.05,
      subordinateRate: 0.05,
    };
  }

  const numWords = words.length;
  const numSentences = Math.max(1, sentences.length);
  const avgSentenceLen = numWords / numSentences;

  let multiSyllableCount = 0; // >= 3 syllables
  let singleSyllableCount = 0; // == 1 syllable
  let longWordCount = 0; // > 6 letters
  let complexWordCount = 0; // > 8 letters (rare / compound proxy)
  let subordinateConjunctionCount = 0;

  for (const word of words) {
    const syllables = countSyllablesGerman(word);
    if (syllables >= 3) multiSyllableCount++;
    if (syllables === 1) singleSyllableCount++;
    if (word.length > 6) longWordCount++;
    if (word.length > 8) complexWordCount++;
    if (SUBORDINATING_CONJUNCTIONS.has(word)) subordinateConjunctionCount++;
  }

  const ms = (multiSyllableCount / numWords) * 100;
  const sl = avgSentenceLen;
  const iw = (longWordCount / numWords) * 100;
  const es = (singleSyllableCount / numWords) * 100;

  // WST 1 formula: 0.1935*MS + 0.1672*SL + 0.1297*IW - 0.0327*ES - 0.875
  const wstRaw = 0.1935 * ms + 0.1672 * sl + 0.1297 * iw - 0.0327 * es - 0.875;
  const wst = Math.round(Math.max(1.0, Math.min(16.0, wstRaw)) * 10) / 10;

  const rareWordShare = Math.round((complexWordCount / numWords) * 100) / 100;
  const subordinateRate = Math.round((subordinateConjunctionCount / numSentences) * 100) / 100;

  return {
    wst,
    avgSentenceLen: Math.round(avgSentenceLen * 10) / 10,
    rareWordShare,
    subordinateRate,
  };
}

/**
 * Classifies text into a CEFR Level (A1, A2, B1, B2, C1) with a confidence score.
 */
export function classifyCEFRLevel(metrics: ReadabilityMetrics): { level: Level; confidence: number } {
  const { wst, avgSentenceLen, rareWordShare } = metrics;

  // Multi-variable scoring
  if (wst <= 5.2 && avgSentenceLen <= 9 && rareWordShare <= 0.12) {
    return { level: "A1", confidence: 0.92 };
  }
  if (wst <= 6.8 && avgSentenceLen <= 12 && rareWordShare <= 0.2) {
    return { level: "A2", confidence: 0.88 };
  }
  if (wst <= 9.0 && avgSentenceLen <= 15) {
    return { level: "B1", confidence: 0.85 };
  }
  if (wst <= 11.5 && avgSentenceLen <= 19) {
    return { level: "B2", confidence: 0.87 };
  }

  return { level: "C1", confidence: 0.94 };
}

/**
 * Estimates reading time in minutes based on word count and CEFR level.
 */
export function estimateReadingMinutes(wordCount: number, level: Level): number {
  const wordsPerMinute: Record<Level, number> = {
    A1: 100,
    A2: 120,
    B1: 140,
    B2: 165,
    C1: 190,
    C2: 210,
  };

  const speed = wordsPerMinute[level] || 150;
  return Math.max(1, Math.ceil(wordCount / speed));
}
