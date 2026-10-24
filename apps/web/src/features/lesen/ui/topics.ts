// A picture for every text: an own text has its own, a daily text gets one from its topics and title (the wikis'
// categories), else its source's. And a picture per source, the source's avatar.

import type { Article } from "@dt/core";
import type { LesenEmojiName } from "./emoji.js";

const SOURCE: Record<string, LesenEmojiName> = {
  "Meine Texte": "writing",
  MiniKlexikon: "seedling",
  Klexikon: "owl",
  Wikivoyage: "compass",
  Wikipedia: "books",
  "Deutsch-Lesen.com": "sun",
};

export const sourceEmoji = (name: string): LesenEmojiName => SOURCE[name] ?? "openbook";

const TOPIC: readonly [RegExp, LesenEmojiName][] = [
  [/tier|säuget|vogel|vögel|fisch|insekt|hund|katze|igel/i, "cat"],
  [/pflanz|baum|bäume|wald|blume|natur|garten|umwelt/i, "tree"],
  [/bahn|zug|verkehr|auto|fahrrad/i, "train"],
  [/stadt|städte|ort|land|insel|reise|gebirge|fluss/i, "compass"],
  [/sport|fußball|spiel/i, "soccer"],
  [/musik|lied|oper|band/i, "headphone"],
  [/geschichte|jahrhundert|krieg|antike|mittelalter/i, "hourglass"],
  [/wissenschaft|physik|chemie|mathematik|astronomie|stern|planet/i, "bulb"],
  [/technik|computer|internet|maschine/i, "robot"],
  [/politik|staat|partei|wahl|recht/i, "newspaper"],
  [/essen|lebensmittel|küche|obst|gemüse|getränk|brot/i, "salad"],
  [/sprache|schrift|literatur|buch|bibliothek/i, "speech"],
  [/schule|bildung|universität/i, "gradcap"],
  [/wetter|sonne|klima|jahreszeit/i, "sun"],
  [/beruf|arbeit|wirtschaft|unternehmen|handel/i, "briefcase"],
];

export function topicEmoji(article: Article, own?: { emoji: LesenEmojiName }): LesenEmojiName {
  if (own) return own.emoji;
  const hay = `${article.topics.join(" ")} ${article.title}`;
  return TOPIC.find(([re]) => re.test(hay))?.[1] ?? sourceEmoji(article.source.name);
}
