import type { Article } from "@dt/core";
import { extractGlossary, generateArticleExercises } from "../exercises.js";
import { classifyCEFRLevel, computeReadabilityMetrics, estimateReadingMinutes } from "../readability.js";

interface WikimediaFeaturedResponse {
  tfa?: {
    type: string;
    title: string;
    displaytitle?: string;
    extract: string;
    extract_html?: string;
    content_urls?: {
      desktop?: {
        page: string;
      };
    };
  };
}

/**
 * Strips HTML tags into clean Markdown paragraphs.
 */
function htmlToMarkdown(html: string): string {
  return html
    .replace(/<p[^>]*>/gi, "")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<b[^>]*>(.*?)<\/b>/gi, "**$1**")
    .replace(/<i[^>]*>(.*?)<\/i>/gi, "*$1*")
    .replace(/<a[^>]*>(.*?)<\/a>/gi, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Fetches the German "Artikel des Tages" for a given ISO date (YYYY-MM-DD).
 * The Wikimedia REST API is free and supports browser CORS requests.
 */
export async function fetchWikipediaFeaturedArticle(
  dateIso?: string,
  fetchFn: typeof fetch = fetch,
): Promise<Article | null> {
  try {
    const targetDate = dateIso ? new Date(dateIso) : new Date();
    const yyyy = targetDate.getUTCFullYear();
    const mm = String(targetDate.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(targetDate.getUTCDate()).padStart(2, "0");

    const url = `https://de.wikipedia.org/api/rest_v1/feed/featured/${yyyy}/${mm}/${dd}`;
    const res = await fetchFn(url, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!res.ok) return null;

    const data = (await res.json()) as WikimediaFeaturedResponse;
    const tfa = data.tfa;
    if (!tfa || !tfa.extract) return null;

    const rawText = tfa.extract_html ? htmlToMarkdown(tfa.extract_html) : tfa.extract;
    const cleanTitle = (tfa.displaytitle || tfa.title).replace(/<[^>]+>/g, "");
    const metrics = computeReadabilityMetrics(rawText);
    const { level, confidence } = classifyCEFRLevel(metrics);
    const words = rawText.match(/[A-ZÄÖÜa-zäöüß]+/g) || [];
    const wordCount = words.length;
    const readingMinutes = estimateReadingMinutes(wordCount, level);
    const id = `wiki-${yyyy}${mm}${dd}-${encodeURIComponent(tfa.title.toLowerCase().replace(/[^a-z0-9]/g, "-"))}`;

    const sourceUrl =
      tfa.content_urls?.desktop?.page || `https://de.wikipedia.org/wiki/${encodeURIComponent(tfa.title)}`;

    const exercises = generateArticleExercises(id, rawText, level, "Wikipedia");
    const glossary = extractGlossary(rawText, level);

    return {
      id,
      date: `${yyyy}-${mm}-${dd}`,
      tier: "full",
      source: {
        name: "Wikipedia (Artikel des Tages)",
        url: sourceUrl,
      },
      license: "CC-BY-SA",
      attribution: `Wikipedia-Autoren (CC BY-SA 4.0) · ${sourceUrl}`,
      title: cleanTitle,
      teaser: tfa.extract.slice(0, 180) + (tfa.extract.length > 180 ? "…" : ""),
      text: rawText,
      wordCount,
      readingMinutes,
      level,
      levelConfidence: confidence,
      metrics,
      topics: ["Wissen", "Kultur", "Gesellschaft"],
      glossary,
      exercises,
      writingPrompt: `Was ist deine Meinung zum Thema „${cleanTitle}“? Schreibe eine kurze Stellungnahme.`,
      origin: "device",
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    // Network errors or offline mode fall back gracefully
    return null;
  }
}
