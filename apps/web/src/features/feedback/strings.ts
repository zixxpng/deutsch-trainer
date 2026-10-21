// German UI strings of the feedback component, in one place so i18n (WS-01 task 1.7) can take them over.
// Copy: "du", sentence case, short; honest (a wrong answer is never praised). Helper-language texts come from the
// grader's translation files (GradeError.helper), never from here.

export const feedbackStrings = {
  yourAnswer: "Deine Antwort",
  /** Title of an open task checked without AI: it is not graded, so no "Fast richtig." */
  openTitle: "Dein Text im Überblick.",
  emptyAnswer: "keine Antwort",
  corrected: "Korrektur",
  aiSuggestion: "Vorschlag der KI",
  diffLegend: "Durchgestrichen: so stand es bei dir. Fett und markiert: so ist es richtig.",
  diffSrCorrect: (text: string) => `Richtig ist: ${text}`,
  diffSrRemoved: (words: string) => `Gestrichen: ${words}.`,
  diffSrAdded: (words: string) => `Neu: ${words}.`,
  findingsTitle: (n: number) => (n === 1 ? "1 Stelle zum Verbessern" : `${n} Stellen zum Verbessern`),
  severity: { major: "Fehler", minor: "Kleiner Fehler" },
  missingHere: "hier fehlt etwas",
  markLabel: (numbers: number[], severity: string, text: string) => `${severity} ${numbers.join(" und ")}: ${text}`,
  groupTitle: (n: number) => `${n} Hinweise`,
  suggestion: "Besser",
  rule: "Regel ansehen",
  rubricTitle: "Checkliste",
  rubricSelf: "Schätze selbst ein",
  rubricSelfCheck: "Trifft zu",
  rubricValue: (score: number, max: number) => `${score} von ${max}`,
  appeal: "Meine Antwort stimmt auch",
  appealHint: "Andere Lösungen können auch richtig sein. Sei ehrlich zu dir.",
  appealedTitle: "Von dir als richtig gezählt.",
  appealedNote:
    "Deine Antwort zählt als „auch richtig“. Fehlt diese Lösung in der Übung? Dann melde es, damit sie ergänzt wird.",
  report: "Fehler melden",
  reportHint: "Öffnet GitHub mit einem vorausgefüllten Bericht. Es wird nichts automatisch gesendet.",
} as const;
