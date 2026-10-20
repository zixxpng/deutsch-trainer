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
} as const;

export function formatRate(rate: number): string {
  return `${String(rate).replace(".", ",")}×`;
}
