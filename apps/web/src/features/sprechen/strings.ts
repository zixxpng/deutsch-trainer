// German UI copy of Sprechen (WS-04), in one place so i18n (WS-01 task 1.7) can take it over. "du", sentence case,
// short; encouraging but honest (offline modes never claim a sentence was correct).

export const t = {
  hubTitle: "Sprechen",
  hubLead: "Rollenspiele für Alltag, Beruf und Prüfung. Du schreibst, dein Gegenüber antwortet.",
  modes: { scenarios: "Szenarien", free: "Freies Gespräch", exam: "Prüfung" },
  modeLabel: "Art des Gesprächs",
  levelLabel: "Niveau",
  levelAll: "Alle",
  groupLabel: "Bereich",
  groups: { all: "Alle", alltag: "Alltag", beruf: "Beruf", studium: "Studium", kapitel: "Aus dem Kurs" },
  searchLabel: "Szenarien durchsuchen",
  searchPlaceholder: "Thema oder Rolle",
  count: (n: number) => (n === 1 ? "1 Szenario" : `${n} Szenarien`),
  noResults: "Keine passenden Szenarien",
  noResultsHint: "Ändere den Filter oder den Suchbegriff.",
  resetFilters: "Filter zurücksetzen",
  goalsCount: (n: number) => (n === 1 ? "1 Ziel" : `${n} Ziele`),
  scriptedTag: "auch offline als Dialog",
  loading: "Szenarien werden geladen …",
  loadFailed: "Die Szenarien konnten nicht geladen werden.",
  retry: "Erneut versuchen",
  unknownScenario: "Dieses Szenario gibt es nicht.",
  toHub: "Zur Übersicht",

  aiOn: (provider: string, lite: boolean) => `KI: ${provider}${lite ? ", leichtes Modell" : ""}`,
  aiOff: "Ohne KI übst du mit geführten Dialogen.",
  aiSetup: "KI einrichten",

  dailyTitle: "Frage des Tages",
  dailyHint: "Erzähl in ein paar Sätzen. Lena fragt nach.",
  dailyStart: "Darüber sprechen",
  topicsTitle: "Oder such dir ein Thema aus",
  freeLevel: "Dein Niveau",

  examLead: "Sprechteile im Stil von Goethe und telc: Vortrag, Diskussion, Erfahrungsbericht.",

  // Start dialog
  start: "Gespräch starten",
  cancel: "Abbrechen",
  yourRole: "Deine Rolle",
  partner: "Dein Gegenüber",
  register: (r: "du" | "Sie") => (r === "du" ? "duzt dich" : "siezt dich"),
  yourGoals: "Deine Ziele",
  difficulty: "Schwierigkeit",
  difficulties: { einfach: "Einfach", normal: "Normal", herausfordernd: "Schwer" },
  coaching: "Korrekturen",
  coachingModes: { session: "Am Ende", turn: "Nach jeder Nachricht" },
  coachingSessionHint: "Eine Anfrage pro Nachricht, die Auswertung kommt am Schluss. Schont dein Tageslimit.",
  coachingTurnHint:
    "Braucht zwei Anfragen pro Nachricht. Bei kostenlosen Cloud-Zugängen ist das Limit schneller erreicht.",
  coachingLocalHint: "Dein Modell läuft lokal, Korrekturen nach jeder Nachricht kosten nichts.",
  offlineNote: "Ohne KI führt dich ein Dialog Schritt für Schritt durch die Ziele.",
  scriptedNote: "Ohne KI spielst du einen vorbereiteten Dialog mit mehreren Verläufen.",

  // Session
  sessionLoading: "Rollenspiel wird vorbereitet …",
  goalsButton: "Situation und Ziele",
  goalsProgress: (done: number, total: number) => `${done} von ${total}`,
  goalsProgressSr: (done: number, total: number) => `${done} von ${total} Zielen erreicht`,
  finish: "Fertig",
  situation: "Situation",
  modeAi: (provider: string, lite: boolean) => `Mit KI (${provider}${lite ? ", leichtes Modell" : ""})`,
  modeScripted: "Vorbereiteter Dialog, ohne KI",
  modeGuided: "Geführt, ohne KI",
  conversationWith: (name: string) => `Gespräch mit ${name}`,
  listen: "Anhören",
  stopListening: "Anhören beenden",
  noSpeech: "Dein Browser kann keine Texte vorlesen.",
  simpler: "Einfacher, bitte",
  simplerBusy: "Wird vereinfacht …",
  corrections: (n: number) => (n === 1 ? "1 Korrektur" : `${n} Korrekturen`),
  noCorrections: "Keine Fehler gefunden",
  hide: "Ausblenden",
  natural: "Natürlicher",
  inputLabel: (name: string) => `Deine Antwort an ${name}`,
  inputPlaceholder: "Schreib deine Antwort …",
  send: "Senden",
  stop: "Antwort abbrechen",
  tip: "Tipp",
  tipTitle: "Du könntest sagen",
  tipEmpty: "Gerade kein Vorschlag. Beschreib einfach, was du möchtest.",
  umlauts: "Umlaute",
  chars: (n: number, max: number) => `${n} von ${max} Zeichen`,
  allGoalsDone: "Alle Ziele erreicht. Du kannst das Gespräch beenden oder weiterreden.",
  scriptEnd: "Der Dialog ist zu Ende.",
  showReport: "Auswertung ansehen",

  // Offline coach notes
  guidedStep: (n: number, total: number, goal: string) => `Schritt ${n} von ${total}: ${goal}`,
  guidedTooShort: "Schreib einen ganzen Satz, dann geht es weiter.",
  guidedExample: (example: string) => `So könntest du es auch sagen: „${example}“`,
  guidedDone: "Du hast alle Schritte geschafft.",

  // AI problems
  rateLimited: "Dein KI-Zugang hat gerade sein Limit erreicht.",
  aiFailed: "Die KI hat gerade nicht geantwortet.",
  retrySend: "Nochmal senden",
  retryIn: (s: number) => `Nochmal senden (${s} s)`,
  continueOffline: "Ohne KI weiter",
  switchedOffline: "Ab hier geht es ohne KI weiter, Schritt für Schritt.",
  switchedToChosen: "Das leichte Modell ist nicht erreichbar, dein gewähltes Modell übernimmt.",

  // Report
  reportBusy: "Dein Gespräch wird ausgewertet …",
  reportAllGoals: "Alle Ziele erreicht",
  reportSomeGoals: (done: number, total: number) => `${done} von ${total} Zielen erreicht`,
  reportLead: (title: string) => `Rollenspiel „${title}“`,
  reportGoals: "Ziele",
  reportGoalDone: "erreicht",
  reportGoalOpen: "offen",
  reportCorrections: "Daran kannst du arbeiten",
  reportNoCorrections: "Die KI hat keine Fehler gefunden.",
  reportNoAi: "Mit KI bekommst du hier Korrekturen zu deinen Sätzen.",
  reportCoachFailed:
    "Die Auswertung durch die KI hat nicht geklappt. Deine Ziele und der Verlauf sind trotzdem gespeichert.",
  reportCoachRetry: "Auswertung wiederholen",
  saveCard: "Als Karteikarte merken",
  savedCard: "Gemerkt",
  savedCardToast: "Für deine Karteikarten gemerkt.",
  transcript: (n: number) => `Verlauf (${n} Nachrichten)`,
  you: "Du",
  coachName: "Hinweis",
  again: "Nochmal üben",
} as const;

export interface FreeTopic {
  id: string;
  title: string;
  description: string;
  opening: string;
}

/** Topics of "Freies Gespräch". Lena opens with a question about the topic. */
export const FREE_TOPICS: readonly FreeTopic[] = [
  {
    id: "reisen",
    title: "Urlaub und Reisen",
    description: "Traumziele, Reiseerlebnisse, Pläne",
    opening: "Hey! Sag mal, warst du dieses Jahr schon irgendwo im Urlaub?",
  },
  {
    id: "arbeit",
    title: "Arbeit und Ausbildung",
    description: "Alltag im Job, Studium, Wünsche",
    opening: "Hallo! Was machst du eigentlich so beruflich, oder studierst du?",
  },
  {
    id: "freizeit",
    title: "Freizeit und Hobbys",
    description: "Sport, Musik, Wochenende",
    opening: "Hi! Was machst du denn am liebsten am Wochenende?",
  },
  {
    id: "essen",
    title: "Essen und Kochen",
    description: "Lieblingsgerichte, Rezepte, Restaurants",
    opening: "Hallo! Ich hab gerade total Hunger. Was isst du eigentlich am liebsten?",
  },
  {
    id: "wohnen",
    title: "Wohnen und Stadt",
    description: "Deine Wohnung, dein Viertel, Umzug",
    opening: "Hi! Wohnst du eigentlich schon lange in deiner Stadt?",
  },
  {
    id: "medien",
    title: "Filme, Bücher, Serien",
    description: "Was du gerade schaust oder liest",
    opening: "Hey! Hast du in letzter Zeit eine gute Serie oder einen guten Film gesehen?",
  },
];
