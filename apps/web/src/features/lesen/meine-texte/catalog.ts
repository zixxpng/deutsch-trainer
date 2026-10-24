// The learner's own study texts, shipped with the app at the owner's request (2026-10-24, "Ship all 19 in the app").
// Each entry names its file in ./texte, the title, a topic and an emoji for the shelf, and where the text comes from.
// `thirdParty` texts look like news or DW material and must come out before any public release (see README.md).

import type { Level } from "@dt/core";
import type { LesenEmojiName } from "../ui/emoji.js";

export interface BundledText {
  file: string;
  title: string;
  topic: string;
  emoji: LesenEmojiName;
  /** A level the learner gave the text; otherwise it is estimated. */
  level?: Level;
  /** Where it comes from, when it is not the learner's own text. */
  origin?: string;
  thirdParty?: boolean;
}

export const BUNDLED_TEXTS: readonly BundledText[] = [
  { file: "selbststaendigkeit", title: "Der Schritt in die Selbstständigkeit", topic: "Arbeit", emoji: "briefcase" },
  {
    file: "konflikt-der-generationen",
    title: "Der Konflikt der Generationen",
    topic: "Gesellschaft",
    emoji: "hourglass",
  },
  { file: "fortbewegungsmittel", title: "Die Evolution der Fortbewegungsmittel", topic: "Technik", emoji: "bicycle" },
  {
    file: "menschliches-denken",
    title: "Die Evolution des menschlichen Denkens",
    topic: "Philosophie",
    emoji: "thinking",
  },
  {
    file: "kurzvideo-plattformen",
    title: "Die Faszination und die Gefahren der Kurzvideo-Plattformen",
    topic: "Medien",
    emoji: "phone",
  },
  { file: "hobbys", title: "Die Rolle von Hobbys im Leben", topic: "Freizeit", emoji: "puzzle" },
  {
    file: "gesunder-lebensstil",
    title: "Die Übertreibung des gesunden Lebensstils",
    topic: "Gesundheit",
    emoji: "salad",
  },
  {
    file: "wirtschaft-und-bildung",
    title: "Die Wechselwirkung zwischen Wirtschaft und Bildungssystem",
    topic: "Bildung",
    emoji: "gradcap",
  },
  { file: "monotonie", title: "Die zunehmende Monotonie des modernen Lebens", topic: "Alltag", emoji: "coffee" },
  { file: "disziplin-und-motivation", title: "Disziplin und Motivation im Alltag", topic: "Alltag", emoji: "target" },
  {
    file: "kuenstliche-intelligenz",
    title: "Chancen und Risiken der künstlichen Intelligenz",
    topic: "Technik",
    emoji: "robot",
  },
  {
    file: "fitness-fuer-den-kopf",
    title: "Fitness für den Kopf",
    topic: "Gesundheit",
    emoji: "brain",
    origin: "Deutschlern-Magazin (vermutlich DW)",
    thirdParty: true,
  },
  {
    file: "frankreich-balanceakt",
    title: "Frankreichs prekärer Balanceakt: Schulreformen, Sparpolitik und die Erwartungen der Finanzmärkte",
    topic: "Politik",
    emoji: "newspaper",
    origin: "Zusammenfassung von Nachrichten",
    thirdParty: true,
  },
  {
    file: "ki-assistenten",
    title: "KI-Assistenten: Die stille Revolution der menschlichen Kognition und Autonomie",
    topic: "Technik",
    emoji: "speech",
    origin: "Zusammenfassung von Nachrichten",
    thirdParty: true,
  },
  {
    file: "manuel-neuer",
    title: "Manuel Neuer: Zwischen sportlicher Legende und der schwierigen Frage nach dem richtigen Abschied",
    topic: "Sport",
    emoji: "soccer",
    origin: "Zusammenfassung von Nachrichten",
    thirdParty: true,
  },
  { file: "mein-urlaub", title: "Mein Urlaub", topic: "Reisen", emoji: "palm", level: "A2" },
  {
    file: "globale-sprache",
    title: "Perspektiven und Paradoxien der globalen Sprache",
    topic: "Sprache",
    emoji: "globe",
  },
  {
    file: "erfolg-und-druck",
    title: "Wenn Erfolg zum gesellschaftlichen Druck wird",
    topic: "Gesellschaft",
    emoji: "trophy",
  },
  {
    file: "angst-vor-der-natur",
    title: "Wenn Menschen Angst vor der Natur haben",
    topic: "Natur",
    emoji: "tree",
    origin: "Deutschlern-Magazin (vermutlich DW)",
    thirdParty: true,
  },
];
