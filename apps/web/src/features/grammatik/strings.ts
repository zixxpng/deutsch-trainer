// German UI copy of Grammatik (WS-02), ported from legacy 65-grammatik-view.js and index.html.

export const t = {
  title: "Grammatik",
  lead: "Regeln mit Tabellen und Beispielen zum Nachschlagen. Von jeder Regel kommst du direkt zu den passenden Übungen.",
  search: "Grammatik durchsuchen",
  searchPlaceholder: "z. B. Passiv, Relativsatz, indem",
  filter: "Niveau filtern",
  all: "Alle",
  basis: "Basis",
  loading: "Grammatik wird geladen …",
  loadFailed: "Die Grammatik konnte nicht geladen werden.",
  retry: "Erneut versuchen",
  nothingFound: (q: string) => (q ? `Nichts gefunden zu „${q}“.` : "Auf diesem Niveau gibt es keine Regeln."),
  nothingFoundHint: "Versuch es mit einem anderen Stichwort, z. B. Passiv, Relativsatz oder indem.",
  allRules: "Alle Regeln",
  notFound: "Diese Regel gibt es nicht.",
  inCourse: "Im Kurs",
  practice: "Üben",
  practiceOne: "Üben",
  practiceTopic: (title: string) => `${title} üben`,
  examples: "Beispiele",
} as const;
