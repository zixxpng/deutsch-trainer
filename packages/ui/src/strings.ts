// Built-in German UI strings of the components, in one place so i18n (task 1.7) can take them over.
// Every component that shows one also accepts a prop to override it. UI copy: German, "du", sentence case, short.

export const uiStrings = {
  close: "Schließen",
  loading: "Wird geladen …",
  gap: "Lücke",
  correct: "richtig",
  wrong: "falsch",
  level: "Niveau",
  opensInNewTab: "(öffnet in einem neuen Tab)",
  search: "Suchen",
  clearSearch: "Suche löschen",
  umlautGroup: "Sonderzeichen einfügen",
  umlautShift: "Großbuchstaben",
  words: (n: number) => (n === 1 ? "1 Wort" : `${n} Wörter`),
  wordsMin: (n: number) => `mindestens ${n}`,
  wordsMax: (n: number) => `höchstens ${n}`,
  wordsTooMany: (n: number) => (n === 1 ? "1 Wort zu viel" : `${n} Wörter zu viel`),
  wordsMissing: (n: number) => (n === 1 ? "noch 1 Wort" : `noch ${n} Wörter`),
  you: "Du",
  coach: "Tipp",
  typing: "schreibt …",
  flipToBack: "Antwort zeigen",
  flipToFront: "Frage zeigen",
  play: "Abspielen",
  pause: "Pause",
  back5: "5 Sekunden zurück",
  position: "Position",
  speed: (rate: number) => `Geschwindigkeit ${formatRate(rate)}`,
  timeOf: (current: string, total: string) => `${current} von ${total}`,
  wordNotFound: "Kein Eintrag im Wörterbuch.",
  plural: "Plural",
  saveWord: "Wort speichern",
  savedWord: "Gespeichert",
  verdict: {
    correct: "Richtig.",
    acceptable: "Auch richtig.",
    partial: "Fast richtig.",
    wrong: "Noch nicht.",
  },
  solution: "Lösung",
  yourAnswer: "Deine Antwort",
  why: "Warum?",
  appeal: "Meine Antwort stimmt auch",
  trend: { up: "gestiegen", down: "gesunken", flat: "gleich geblieben" },
  // App shell and page templates
  mainNav: "Hauptnavigation",
  railCollapse: "Seitenleiste einklappen",
  railExpand: "Seitenleiste ausklappen",
  skipToContent: "Zum Inhalt springen",
  back: "Zurück",
  exitSession: "Beenden",
  sessionProgress: "Fortschritt",
  /** Read after "Deutsch-Trainer" on the brand link. */
  brandHomeSuffix: ", zu Heute",
  profile: "Profil",
  inProgress: "Entsteht gerade",
  dailyGoal: "Tagesziel",
  goalValue: (done: number, target: number) => `${done} von ${target} Minuten`,
  goalShort: (done: number, target: number) => `${done} / ${target} Min.`,
  profileRow: "Dein Lernprofil",
  streak: (days: number) => (days === 1 ? "1 Tag in Folge" : `${days} Tage in Folge`),
  searchOpen: "Suchen",
  searchTitle: "Suche",
  searchLabel: "Suchbegriff",
  searchPlaceholder: "Bereiche, Kapitel, Übungen …",
  searchResults: "Treffer",
  searchIdle: "Tippe ein Wort, um Bereiche, Kapitel, Übungen und Texte zu finden.",
  searchLoading: "Wird gesucht …",
  searchEmpty: (query: string) => `Keine Treffer für „${query}“.`,
  searchEmptyHint: "Prüfe die Schreibweise oder versuche ein kürzeres Wort.",
  searchCount: (n: number) => (n === 1 ? "1 Treffer" : `${n} Treffer`),
  searchFailed: (n: number) =>
    n === 1
      ? "Ein Bereich konnte gerade nicht durchsucht werden."
      : `${n} Bereiche konnten gerade nicht durchsucht werden.`,
  offline: "Offline",
  offlineHint: "Du bist offline. Üben geht weiter; neue Artikel und Videos laden, sobald du wieder online bist.",
  install: {
    action: "Installieren",
    available: {
      title: "App installieren",
      description: "Dann startet der Deutsch-Trainer wie eine App, im eigenen Fenster und auch ohne Internet.",
    },
    ios: {
      title: "Zum Home-Bildschirm hinzufügen",
      description: "Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“.",
    },
    installed: {
      title: "Als App installiert",
      description: "Du nutzt den Deutsch-Trainer als App. Er funktioniert auch ohne Internet.",
    },
  },
  // Comfort settings (task 1.6)
  comfort: {
    title: "Darstellung",
    description: "Gilt sofort und bleibt auf diesem Gerät gespeichert.",
    theme: "Farbschema",
    themeOptions: { system: "System", light: "Hell", dark: "Dunkel" },
    fontSize: "Schriftgröße",
    /** Visible label and accessible name; the name starts with the visible letters (WCAG 2.5.3). */
    fontSizeOptions: {
      s: { label: "S", name: "S, klein" },
      m: { label: "M", name: "M, normal" },
      l: { label: "L", name: "L, groß" },
      xl: { label: "XL", name: "XL, sehr groß" },
    },
    motion: "Bewegung",
    motionOptions: { system: "System", reduce: "Aus" },
    motionSystemReduces: "Dein Gerät reduziert Bewegung bereits.",
    motionHint: "„Aus“ stoppt Übergänge und Animationen in der App.",
    contrast: "Hoher Kontrast",
    contrastHint: "Kräftigere Schrift, Linien und Rahmen.",
    spacing: "Mehr Abstand zwischen Buchstaben",
    spacingHint: "Weitere Buchstaben- und Wortabstände. Hilft vielen beim Lesen, etwa bei Legasthenie.",
  },
  /** The shortcut hint: "⌘ K" on Apple devices, "Strg K" elsewhere. */
  searchShortcut: (apple: boolean) => (apple ? "⌘ K" : "Strg K"),
} as const;

export function formatRate(rate: number): string {
  return `${String(rate).replace(".", ",")}×`;
}
