// German UI copy of the Profil screens (du, short, no jargon). Kept in one place so the i18n work (WS-01 task 1.7)
// can move it into apps/web/src/locales/de.json. AI limits and privacy notes follow docs/plan/guides/free-ai.md.

import type { PresetId } from "@dt/ai";
import type { HelperLang, Level } from "@dt/core";
import type { Goal, Interest } from "../../platform/profile.js";

export const LEVEL_OPTIONS: readonly Level[] = ["A1", "A2", "B1", "B2", "C1"];

export const GOAL_LABELS: Record<Goal, string> = {
  alltag: "Alltag",
  beruf: "Beruf",
  studium: "Studium",
  pruefung: "Prüfung",
};

export const INTEREST_LABELS: Record<Interest, string> = {
  alltag: "Alltag",
  arbeit: "Arbeit",
  gesellschaft: "Gesellschaft",
  politik: "Politik",
  wirtschaft: "Wirtschaft",
  wissenschaft: "Wissenschaft",
  technik: "Technik",
  umwelt: "Umwelt",
  gesundheit: "Gesundheit",
  kultur: "Kultur",
  geschichte: "Geschichte",
  sport: "Sport",
  reisen: "Reisen",
  essen: "Essen",
};

/** Helper languages offered now. English first (owner decision 5); more follow with their translation files. */
export const HELPER_OPTIONS: readonly { id: HelperLang | "none"; label: string }[] = [
  { id: "en", label: "Englisch" },
  { id: "none", label: "Nur Deutsch" },
];

export const T = {
  profil: {
    title: "Profil",
    lead: "Dein Niveau, deine Ziele und deine Daten. Alles bleibt auf diesem Gerät.",
    avatar: "Dein Avatar",
    avatarLead: "Such dir ein Tier aus. Es begrüßt dich auf Heute und bleibt nur auf diesem Gerät.",
    avatarNames: {
      owl: "Eule",
      fox: "Fuchs",
      panda: "Panda",
      koala: "Koala",
      cat: "Katze",
      bear: "Bär",
      rabbit: "Hase",
      penguin: "Pinguin",
    },
    learning: "Lernen",
    learningLead: "Danach richtet sich dein Tagesplan.",
    level: "Niveau",
    levelNone: "Noch nicht festgelegt. Wähle dein Niveau oder mach später den Einstufungstest.",
    goals: "Ziele",
    interests: "Interessen",
    interestsHint: "Für Artikel und Videos, die zu dir passen.",
    helper: "Erklärungen zusätzlich auf",
    helperHint: "Weitere Sprachen kommen später.",
    minutes: "Minuten pro Tag",
    minutesUnit: (n: number) => `${n}`,
    more: "Einstellungen und Daten",
    ai: "KI einrichten",
    data: "Daten und Sicherung",
    licenses: "Über und Lizenzen",
    licensesSub: "Schriften, Inhalte und ihre Lizenzen",
    saved: "Gespeichert",
  },
  aiStatus: {
    none: "Ohne KI",
    connected: (name: string) => `Verbunden mit ${name}`,
    keyMissing: (name: string) => `${name}: Schlüssel fehlt auf diesem Gerät`,
  },
  reminder: {
    title: "Zeit für eine Sicherung",
    never:
      "Du hast noch keine Sicherung gemacht. Ohne Sicherung kann dein Fortschritt verloren gehen, zum Beispiel wenn der Browser Daten löscht.",
    since: (days: number) =>
      `Deine letzte Sicherung ist ${days} Tage her. Eine neue Sicherung schützt deinen Fortschritt.`,
    now: "Jetzt sichern",
    later: "Später erinnern",
  },
  data: {
    title: "Daten und Sicherung",
    lead: "Dein Fortschritt liegt nur auf diesem Gerät. Mit einer Sicherung nimmst du ihn auf ein anderes Gerät mit.",
    back: "Profil",
    storage: "Speicher",
    storageUsed: (used: string, quota: string) => `Belegt: ${used} von etwa ${quota}`,
    storageUnknown: "Dein Browser zeigt nicht an, wie viel Platz belegt ist.",
    persistExplain:
      "Wird der Speicher knapp, darf dein Browser Daten von Webseiten löschen, auch deinen Fortschritt. Mit „Dauerhaft speichern“ bittest du ihn, deine Daten zu behalten.",
    persistAction: "Dauerhaft speichern",
    persistGranted: "Dein Browser behält deine Daten dauerhaft.",
    persistDenied:
      "Dein Browser hat nicht zugestimmt. Installiere die App oder mach regelmäßig eine Sicherung, dann bist du auf der sicheren Seite.",
    persistUnsupported: "Dein Browser bietet das nicht an. Mach regelmäßig eine Sicherung.",
    create: "Sicherung erstellen",
    createLead: "Eine Datei mit deinem ganzen Lernstand. Bewahre sie gut auf.",
    lastBackup: (date: string) => `Letzte Sicherung: ${date}`,
    noBackup: "Du hast noch keine Sicherung gemacht.",
    withMedia: "Mit Medien",
    withMediaHint: "Bilder und Audio aus deinen Karteikarten. Die Datei wird größer.",
    withKeys: "Mit KI-Schlüsseln",
    withKeysHint: "Nur ankreuzen, wenn du die Datei sicher aufbewahrst: Wer sie hat, kann deine Schlüssel nutzen.",
    download: "Sicherung herunterladen",
    share: "Sicherung teilen",
    created: "Sicherung erstellt",
    createdHint: (name: string) => `Gespeichert als „${name}“.`,
    shared: "Sicherung geteilt",
    createFailed: "Die Sicherung konnte nicht erstellt werden. Versuch es noch einmal.",
    dropped: (n: number) =>
      n === 1 ? "Ein beschädigter Eintrag wurde weggelassen." : `${n} beschädigte Einträge wurden weggelassen.`,
    restore: "Sicherung laden",
    restoreLead: "Hol deinen Lernstand aus einer Sicherungsdatei auf dieses Gerät.",
    chooseFile: "Datei auswählen",
    chosen: (name: string) => `Ausgewählt: ${name}`,
    mode: "So übernehmen",
    merge: "Zusammenführen",
    mergeHint: "Behält, was auf diesem Gerät ist, und ergänzt alles aus der Sicherung.",
    replace: "Ersetzen",
    replaceHint: "Löscht den Lernstand auf diesem Gerät und übernimmt nur die Sicherung.",
    restoreAction: "Sicherung laden",
    replaceConfirmTitle: "Lernstand ersetzen?",
    replaceConfirm:
      "Dein Lernstand auf diesem Gerät wird gelöscht und durch die Sicherung ersetzt. Das lässt sich nicht rückgängig machen.",
    replaceConfirmAction: "Ersetzen",
    cancel: "Abbrechen",
    restored: "Sicherung geladen",
    restoredSummary: (events: number, cards: number) =>
      `${events} ${events === 1 ? "Eintrag" : "Einträge"} aus deinem Lernverlauf und ${cards} ${cards === 1 ? "Karte" : "Karten"} übernommen.`,
    restoredKeys: (n: number) =>
      n === 1 ? "Ein KI-Schlüssel wurde übernommen." : `${n} KI-Schlüssel wurden übernommen.`,
    mediaMissing: (n: number) =>
      n === 1 ? "Eine Mediendatei fehlte in der Sicherung." : `${n} Mediendateien fehlten in der Sicherung.`,
    restoreFailed: "Das hat nicht geklappt.",
    legacy: "Daten aus der alten Version übernehmen",
    legacyLead:
      "Öffne die alte Version, geh zu „Statistik und Einstellungen“ → „Sicherung erstellen“ und kopiere den Text. Füge ihn hier ein oder wähle die gespeicherte Datei.",
    legacyField: "Sicherungstext der alten Version",
    legacyFile: "Datei auswählen",
    legacyAction: "Übernehmen",
    legacyEmpty: "Füge zuerst den Sicherungstext ein oder wähle eine Datei.",
    legacyDone: "Alte Daten übernommen",
    legacySummary: (events: number, topics: number) =>
      `${events} ${events === 1 ? "Eintrag" : "Einträge"} aus deinem Lernverlauf, ${topics} ${topics === 1 ? "Thema" : "Themen"} mit Lernstand.`,
    legacyAgain: "Diese Daten hast du schon übernommen. Es wurde nichts doppelt gespeichert.",
    legacyContent:
      "Die Kursinhalte konnten nicht geladen werden. Prüfe deine Internetverbindung und versuch es noch einmal.",
    legacyFailed: "Die alten Daten konnten nicht übernommen werden. Es wurde nichts verändert.",
    deleteAll: "Alle Daten löschen",
    deleteLead:
      "Löscht deinen Lernstand, deine Karten, Einstellungen, Medien und KI-Schlüssel auf diesem Gerät. Mach vorher eine Sicherung, wenn du etwas behalten willst.",
    deleteAction: "Alle Daten löschen",
    deleteConfirmTitle: "Wirklich alles löschen?",
    deleteConfirm:
      "Alles, was du auf diesem Gerät gelernt und eingestellt hast, wird gelöscht. Das lässt sich nicht rückgängig machen.",
    deleteType: "Tippe zur Bestätigung „löschen“ ein",
    deleteWord: "löschen",
    deleteConfirmAction: "Endgültig löschen",
    deleted: "Alle Daten wurden gelöscht",
    deleteFailed: "Das Löschen hat nicht geklappt. Versuch es noch einmal.",
    install: "App installieren",
  },
  storageError: "Hier lässt sich nichts speichern.",
  loading: "Wird geladen …",
} as const;

/** Limits as the providers state them; never promises. Source: docs/plan/guides/free-ai.md (as of October 2026). */
export const LIMITS_AS_OF = "Oktober 2026";

export interface ProviderText {
  name: string;
  /** One line for the provider list. */
  short: string;
  limits: string;
  privacy: string;
  steps?: readonly string[];
}

export const PROVIDER_TEXT: Record<PresetId, ProviderText> = {
  gemini: {
    name: "Google AI Studio (Gemini)",
    short: "Empfohlen: beste Qualität auf Deutsch, kostenloser Schlüssel",
    limits: `Laut Anbieter je nach Modell begrenzt. Nicht bestätigt (Stand ${LIMITS_AS_OF}): Berichte nennen teils nur etwa 20 Anfragen am Tag, früher etwa 10 pro Minute und 1.500 am Tag. Sieh im AI Studio nach, was für dich gilt.`,
    privacy:
      "Im kostenlosen Tarif darf Google deine Texte zur Verbesserung seiner Produkte nutzen; Menschen können sie lesen.",
    steps: [
      "Öffne aistudio.google.com und melde dich mit deinem Google-Konto an.",
      "Erstelle einen API-Schlüssel („Get API key“) und füge ihn hier ein. Er bleibt nur auf diesem Gerät.",
    ],
  },
  ollama: {
    name: "Ollama",
    short: "Programm auf deinem Computer",
    limits: "Keine Grenzen außer deinem Computer.",
    privacy: "Deine Texte bleiben auf deinem Computer.",
  },
  lmstudio: {
    name: "LM Studio",
    short: "Programm auf deinem Computer",
    limits: "Keine Grenzen außer deinem Computer.",
    privacy: "Deine Texte bleiben auf deinem Computer.",
  },
  openrouter: {
    name: "OpenRouter",
    short: "Kostenlose Modelle, auch auf dem Handy",
    limits: `Laut Anbieter (Stand ${LIMITS_AS_OF}): etwa 20 Anfragen pro Minute und 50 am Tag, solange du nie Guthaben gekauft hast.`,
    privacy:
      "Deine Texte gehen an OpenRouter und an den Anbieter des Modells. Was er damit macht, steht bei jedem Modell auf OpenRouter.",
  },
  groq: {
    name: "Groq",
    short: "Sehr schnell, eigener kostenloser Schlüssel",
    limits: `Laut Anbieter (Stand ${LIMITS_AS_OF}): etwa 30 Anfragen pro Minute und je nach Modell rund 1.000 am Tag.`,
    privacy: "Deine Texte gehen an Groq.",
  },
  cerebras: {
    name: "Cerebras",
    short: "Für längere Texte, eigener kostenloser Schlüssel",
    limits: `Laut Anbieter (Stand ${LIMITS_AS_OF}): etwa 1 Million Tokens am Tag und 30 Anfragen pro Minute.`,
    privacy: "Deine Texte gehen an Cerebras.",
  },
  mistral: {
    name: "Mistral",
    short: "Europäischer Anbieter, gut auf Deutsch",
    limits: `Laut Anbieter (Stand ${LIMITS_AS_OF}): etwa 1 Anfrage pro Sekunde.`,
    privacy: "Im kostenlosen Tarif darf Mistral deine Texte zum Training nutzen.",
  },
  custom: {
    name: "Eigener Anbieter",
    short: "Eine eigene Adresse mit OpenAI-kompatibler Schnittstelle",
    limits: "Die Grenzen legt dein Anbieter fest.",
    privacy: "Deine Texte gehen an den Anbieter, dessen Adresse du einträgst.",
  },
};

export const AI = {
  title: "KI einrichten",
  lead: "KI ist freiwillig und kostenlos. Alles funktioniert auch ohne sie.",
  back: "Profil",
  choose: "Wie möchtest du lernen?",
  current: "Gerade aktiv",
  options: {
    none: { title: "Ohne KI", description: "Alles funktioniert, auch offline. Nichts verlässt dein Gerät." },
    local: { title: "Auf diesem Computer", description: "Am privatesten: ein KI-Programm auf deinem Computer." },
    openrouter: { title: "OpenRouter", description: "Mit einem Klick verbinden, auch auf dem Handy." },
    key: { title: "Eigener Schlüssel", description: "Ein kostenloser Schlüssel, zum Beispiel von Google." },
  },
  noneText: "Übungen, Karteikarten, Lesen und Hören brauchen keine KI. Rollenspiele laufen als geführte Gespräche.",
  noneAction: "Ohne KI lernen",
  noneDone: "Du lernst jetzt ohne KI.",
  privacyTitle: "Datenschutz",
  privacy:
    "Wenn du einen Online-Anbieter nutzt, gehen deine Texte an diesen Anbieter. Schreib keine persönlichen Daten in Übungen oder Rollenspiele. Für volle Privatsphäre nutze ein Modell auf deinem Computer.",
  keyNote:
    "Dein Schlüssel bleibt in diesem Browser. Wer dieses Browserprofil benutzt, kann ihn lesen. In Sicherungen ist er nur, wenn du „Mit KI-Schlüsseln“ ankreuzt.",
  limitsTitle: "Kostenlose Grenzen",
  limitsNote: "Die Anbieter ändern ihre Grenzen oft; das sind ihre Angaben, keine Zusage.",
  local: {
    program: "Programm",
    steps: (name: string) => [
      name === "Ollama" ? "Installiere Ollama (ollama.com)." : "Installiere LM Studio (lmstudio.ai).",
      "Lade dort ein Modell herunter. Gut auf Deutsch sind offene Modelle mit 12 bis 24 Milliarden Parametern; dafür brauchst du etwa 16 bis 32 GB Arbeitsspeicher.",
      name === "Ollama"
        ? "Erlaube in Ollama diese Seite. Am einfachsten startest du Ollama dafür so:"
        : "Schalte in LM Studio unter „Developer“ den Server und „CORS“ ein.",
    ],
    address: "Adresse des Programms",
    notHere:
      "Das geht nur, wenn du die Web-App auf einem Computer öffnest oder die Desktop-App nutzt. In dieser Datei-Version geht es nicht.",
  },
  openrouter: {
    steps: [
      "Tippe auf „Mit OpenRouter verbinden“, melde dich dort an und bestätige.",
      "Du kommst automatisch hierher zurück. Die App wählt ein kostenloses Modell.",
    ],
    connect: "Mit OpenRouter verbinden",
    connecting: "Verbindung wird hergestellt …",
    connected: "Mit OpenRouter verbunden",
    manual: "Lieber einen Schlüssel einfügen",
    noRedirect:
      "In der Datei-Version geht das Verbinden mit einem Klick nicht. Erstelle auf openrouter.ai einen Schlüssel und füge ihn hier ein.",
  },
  key: {
    provider: "Anbieter",
    field: "API-Schlüssel",
    fieldHint: "Beginnt meist mit Buchstaben und ist lang. Er bleibt nur auf diesem Gerät.",
    createKey: (name: string) => `Schlüssel bei ${name} erstellen`,
    baseUrl: "Adresse (endet meist auf /v1)",
    model: "Modell",
    modelHint: "Den genauen Namen findest du bei deinem Anbieter.",
    appOnly:
      "Groq, Cerebras und Mistral erlauben keine Anfragen aus dem Browser. Sie funktionieren in der Desktop- und Android-App.",
    missing: "Bitte gib deinen Schlüssel ein.",
    missingUrl: "Bitte gib die Adresse ein, zum Beispiel https://example.org/v1.",
  },
  test: "Verbindung testen",
  testing: "Wird getestet …",
  testOk: (n: number) =>
    n > 0 ? `Verbindung klappt. ${n} ${n === 1 ? "Modell" : "Modelle"} gefunden.` : "Verbindung klappt.",
  noModels: "Verbindung klappt, aber es ist kein Modell installiert. Lade zuerst ein Modell herunter.",
  pickModel: "Modell",
  recommended: "empfohlen",
  save: "Speichern und verwenden",
  saved: (name: string) => `${name} ist eingerichtet.`,
  remove: "Schlüssel entfernen",
  removeLocal: "Verbindung entfernen",
  removed: "Entfernt. Du lernst jetzt ohne KI.",
  missingKeyHere:
    "Auf diesem Gerät fehlt der Schlüssel (er war nicht in der Sicherung). Gib ihn neu ein oder verbinde dich neu.",
  translator: "Übersetzen im Browser",
  translatorHint:
    "Chrome übersetzt auf deinem Gerät, ohne Schlüssel und ohne Internet, nachdem es die Sprache einmal geladen hat.",
} as const;
