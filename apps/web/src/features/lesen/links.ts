// "Mehr lesen im Netz": real German sites for learners, as links only (their texts are copyrighted, CLAUDE.md §7).
// Most come from the learner's own telc B2 study page or were named by them; nothing is fetched from them.

import type { LesenEmojiName } from "./ui/emoji.js";

export interface WebSource {
  name: string;
  url: string;
  levels: string;
  lead: string;
  emoji: LesenEmojiName;
}

export const WEB_SOURCES: readonly WebSource[] = [
  {
    // CC BY-NC 4.0: where the platform can read sites without CORS headers (the apps), the newest B1–C1 texts also
    // come into Lesen in full (packages/daily, CLAUDE.md §7). The link is for the browser, the other levels and the quiz.
    name: "Deutsch-Lesen.com",
    url: "https://deutsch-lesen.com/B2/",
    levels: "A1–C2",
    lead: "Jeden Tag neue Nachrichten, jede auf sechs Niveaus, mit Quiz.",
    emoji: "sun",
  },
  {
    name: "deutschlesen.com",
    url: "https://www.deutschlesen.com/b2",
    levels: "A1–C1",
    lead: "Lesetexte nach Niveau, dazu Übungen zu Hören, Sprechen und Wortschatz.",
    emoji: "openbook",
  },
  {
    name: "nachrichtenleicht",
    url: "https://www.nachrichtenleicht.de/",
    levels: "A2–B1",
    lead: "Nachrichten der Woche in einfacher Sprache, vom Deutschlandfunk.",
    emoji: "newspaper",
  },
  {
    name: "DW Deutsch lernen",
    url: "https://learngerman.dw.com/de/deutsch-lernen/s-9095",
    levels: "A1–C1",
    lead: "Kurze Artikel mit Wortliste und Audio, nach Niveau sortiert.",
    emoji: "globe",
  },
  {
    name: "Deutsch Perfekt",
    url: "https://www.deutsch-perfekt.com/",
    levels: "B1–C1",
    lead: "Magazin für Deutschlernende, jeder Artikel mit Niveau.",
    emoji: "star",
  },
  {
    name: "Zeit Campus",
    url: "https://www.zeit.de/campus/index",
    levels: "B2–C1",
    lead: "Studium, Arbeit, Leben: oft genau der Wortschatz von telc B2.",
    emoji: "gradcap",
  },
  {
    name: "Spiegel Wissenschaft",
    url: "https://www.spiegel.de/wissenschaft/",
    levels: "B2–C1",
    lead: "Sachtexte über Forschung, wie in Teil 2 der Prüfung.",
    emoji: "bulb",
  },
  {
    name: "tagesschau.de",
    url: "https://www.tagesschau.de/",
    levels: "B2–C1",
    lead: "Die Nachrichten der ARD, kurz und aktuell.",
    emoji: "newspaper",
  },
  {
    name: "telc Deutsch B2",
    url: "https://www.telc.net/en/language-examinations/german/telc-deutsch-b2.html",
    levels: "B2",
    lead: "Die offiziellen Modelltests: Aufbau und Zeit der Prüfung.",
    emoji: "trophy",
  },
];
