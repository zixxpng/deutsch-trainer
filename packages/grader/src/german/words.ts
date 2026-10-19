// Closed word classes of German used by the deterministic layers (L2 diff, word-order analysis).
// All keys are lowercase. Facts of German grammar; no third-party lists.

const set = (s: string) => new Set(s.split(" "));

export const PREPOSITIONS = set(
  "ab an auf aus außer bei bis binnen dank durch entlang für gegen gegenüber gemäß hinter in infolge innerhalb außerhalb " +
    "laut mit mithilfe nach neben ohne seit statt anstatt trotz über um unter ungeachtet von vor während wegen zu zufolge " +
    "zwischen angesichts aufgrund anhand oberhalb unterhalb jenseits diesseits mittels inmitten",
);

/** Contractions of preposition + article: base preposition and the article they contain. */
export const CONTRACTIONS: Record<string, { prep: string; article: "dem" | "der" | "das" }> = {
  am: { prep: "an", article: "dem" },
  ans: { prep: "an", article: "das" },
  aufs: { prep: "auf", article: "das" },
  beim: { prep: "bei", article: "dem" },
  durchs: { prep: "durch", article: "das" },
  fürs: { prep: "für", article: "das" },
  hinterm: { prep: "hinter", article: "dem" },
  hinters: { prep: "hinter", article: "das" },
  im: { prep: "in", article: "dem" },
  ins: { prep: "in", article: "das" },
  übers: { prep: "über", article: "das" },
  überm: { prep: "über", article: "dem" },
  ums: { prep: "um", article: "das" },
  unterm: { prep: "unter", article: "dem" },
  unters: { prep: "unter", article: "das" },
  vom: { prep: "von", article: "dem" },
  vorm: { prep: "vor", article: "dem" },
  vors: { prep: "vor", article: "das" },
  zum: { prep: "zu", article: "dem" },
  zur: { prep: "zu", article: "der" },
};

export const SUBORDINATORS = set(
  "weil dass ob wenn als obwohl obgleich obschon nachdem bevor ehe damit sodass während da falls sobald solange seit " +
    "seitdem bis indem je sofern soweit wohingegen wie",
);

export const COORDINATORS = set("und oder aber denn sondern");

/** Adverbial connectors (occupy the Vorfeld) and correlatives. */
export const CONNECTOR_ADVERBS = set(
  "deshalb deswegen daher darum trotzdem dennoch außerdem zudem allerdings jedoch stattdessen folglich somit also dann " +
    "danach davor sonst desto umso zwar sowohl weder entweder einerseits andererseits anschließend vorher nachher " +
    "dagegen hingegen ebenso",
);

/** Words introducing infinitive clauses ("um … zu"). */
export const INFINITIVE_CONJ = set("um ohne statt anstatt");

export const QUESTION_WORDS = set(
  "wer wen wem wessen was wann wo wohin woher wie warum weshalb wieso weswegen wozu womit worauf woran worüber wovon " +
    "wofür wobei wodurch worum worin wogegen wonach wovor welche welcher welches welchen welchem",
);

export const ADVERBS = set(
  "heute morgen gestern übermorgen vorgestern jetzt nun dann hier dort da sehr gern gerne lieber auch schon noch nur " +
    "leider vielleicht bald immer nie niemals oft manchmal selten früher später lange viel mehr weniger wenig ganz fast " +
    "genau wirklich natürlich sicher bestimmt wieder zusammen allein gleich sofort endlich schließlich zuerst zuletzt " +
    "inzwischen kaum ziemlich besonders eigentlich überhaupt wohl etwa ungefähr längst bereits erst morgens abends " +
    "nachts mittags vormittags nachmittags damals überall irgendwo unterwegs draußen drinnen oben unten links rechts " +
    "vorne hinten bitte danke ja nein doch mal eben halt bloß ebenfalls gestern heutzutage meistens normalerweise " +
    "trotzdem deshalb dennoch außerdem ebenso genauso so sogar zumindest wenigstens hoffentlich anscheinend offenbar " +
    "tatsächlich jedenfalls dringend gemeinsam jeweils teilweise völlig total extra",
);

/** Modal particles that can be added or dropped without changing grammaticality. */
export const MODAL_PARTICLES = set("doch mal ja eben halt wohl bloß etwa ruhig");

/** Particles that are interchangeable in wishes ("Wenn ich doch/nur/bloß …"). */
export const WISH_PARTICLES = set("doch nur bloß");

export const NEGATION = set("nicht nie niemals");

export const PERSONAL_PRONOUNS = set(
  "ich mich mir du dich dir er ihn ihm sie ihr es wir uns euch ihnen man jemand niemand",
);
export const REFLEXIVE_PRONOUNS = set("sich mich mir dich dir uns euch");

/** Separable verb particles (can stand alone at the clause end). */
export const SEPARABLE_PARTICLES = set(
  "ab an auf aus bei ein fest fort her hin los mit nach vor vorbei weg weiter zu zurück zusammen um teil statt " +
    "heim kennen frei fern hoch nieder bereit herein heraus hinein hinaus herum vorbei voran voraus entgegen dar",
);

/** Inseparable prefixes (participle without ge-). */
export const INSEPARABLE_PREFIXES = ["be", "emp", "ent", "er", "ge", "miss", "ver", "zer"];

export const NUMBER_WORDS: Record<string, string> = {
  "0": "null",
  "1": "eins",
  "2": "zwei",
  "3": "drei",
  "4": "vier",
  "5": "fünf",
  "6": "sechs",
  "7": "sieben",
  "8": "acht",
  "9": "neun",
  "10": "zehn",
  "11": "elf",
  "12": "zwölf",
  "13": "dreizehn",
  "14": "vierzehn",
  "15": "fünfzehn",
  "16": "sechzehn",
  "17": "siebzehn",
  "18": "achtzehn",
  "19": "neunzehn",
  "20": "zwanzig",
  "30": "dreißig",
  "40": "vierzig",
  "50": "fünfzig",
  "60": "sechzig",
  "70": "siebzig",
  "80": "achtzig",
  "90": "neunzig",
  "100": "hundert",
  "1000": "tausend",
};

/** Accepted spelling variants (current orthography allows both). Values are token sequences. */
export const SPELLING_VARIANTS: [string, string][] = [
  ["nach hause", "nachhause"],
  ["zu hause", "zuhause"],
  ["kennenlernen", "kennen lernen"],
  ["sodass", "so dass"],
  ["mithilfe", "mit hilfe"],
  ["aufgrund", "auf grund"],
  ["infrage", "in frage"],
  ["zurzeit", "zur zeit"],
];

export interface Confusion {
  tag: "KONNEKTOR" | "PRONOMEN" | "PRAEPOSITION" | "VERB.KONJUGATION" | "WORTWAHL" | "ENDUNG.ARTIKEL";
  variant: string;
}

/** Real-word confusions: expected → learner → tag. Checked before the typo rule. */
export const CONFUSIONS: Record<string, Record<string, Confusion>> = {
  dass: { das: { tag: "KONNEKTOR", variant: "dass" } },
  das: { dass: { tag: "PRONOMEN", variant: "das" } },
  seit: { seid: { tag: "PRAEPOSITION", variant: "seit" } },
  seid: { seit: { tag: "VERB.KONJUGATION", variant: "seid" } },
  wenn: { wen: { tag: "KONNEKTOR", variant: "default" }, wann: { tag: "KONNEKTOR", variant: "wenn" } },
  wann: { wenn: { tag: "KONNEKTOR", variant: "wann" } },
  wen: { wenn: { tag: "PRONOMEN", variant: "default" } },
  denn: { den: { tag: "KONNEKTOR", variant: "default" } },
  war: { wahr: { tag: "WORTWAHL", variant: "war" } },
  wahr: { war: { tag: "WORTWAHL", variant: "default" } },
  ihn: { in: { tag: "PRONOMEN", variant: "ihn" } },
  in: { ihn: { tag: "PRAEPOSITION", variant: "default" } },
  wieder: { wider: { tag: "WORTWAHL", variant: "wieder" } },
  wider: { wieder: { tag: "WORTWAHL", variant: "default" } },
  ist: { isst: { tag: "WORTWAHL", variant: "default" } },
  isst: { ist: { tag: "WORTWAHL", variant: "default" } },
  man: { mann: { tag: "PRONOMEN", variant: "default" } },
  mann: { man: { tag: "WORTWAHL", variant: "default" } },
  statt: { stadt: { tag: "WORTWAHL", variant: "default" } },
  stadt: { statt: { tag: "WORTWAHL", variant: "default" } },
  viel: { fiel: { tag: "WORTWAHL", variant: "default" } },
  fiel: { viel: { tag: "WORTWAHL", variant: "default" } },
};

/** Umlaut pairs where the form without umlaut is another real form (the umlaut is grammar, not spelling). */
export const GRAMMATICAL_UMLAUT_WORDS: Record<
  string,
  "VERB.KONJUNKTIV" | "VERB.KONJUGATION" | "ENDUNG.NOMEN" | "ENDUNG.ADJEKTIV" | "WORTWAHL"
> = {
  schön: "WORTWAHL",
  schon: "WORTWAHL",
  zählen: "WORTWAHL",
  zahlen: "WORTWAHL",
  drücken: "WORTWAHL",
  drucken: "WORTWAHL",
  fördern: "WORTWAHL",
  fordern: "WORTWAHL",
  // plurals with umlaut (A1–A2 core vocabulary)
  mütter: "ENDUNG.NOMEN",
  väter: "ENDUNG.NOMEN",
  brüder: "ENDUNG.NOMEN",
  töchter: "ENDUNG.NOMEN",
  äpfel: "ENDUNG.NOMEN",
  gärten: "ENDUNG.NOMEN",
  vögel: "ENDUNG.NOMEN",
  mäntel: "ENDUNG.NOMEN",
  häuser: "ENDUNG.NOMEN",
  bäume: "ENDUNG.NOMEN",
  hände: "ENDUNG.NOMEN",
  städte: "ENDUNG.NOMEN",
  bücher: "ENDUNG.NOMEN",
  wörter: "ENDUNG.NOMEN",
  männer: "ENDUNG.NOMEN",
  länder: "ENDUNG.NOMEN",
  dörfer: "ENDUNG.NOMEN",
  züge: "ENDUNG.NOMEN",
  stühle: "ENDUNG.NOMEN",
  bälle: "ENDUNG.NOMEN",
  füße: "ENDUNG.NOMEN",
  gäste: "ENDUNG.NOMEN",
  söhne: "ENDUNG.NOMEN",
  nächte: "ENDUNG.NOMEN",
  ärzte: "ENDUNG.NOMEN",
  plätze: "ENDUNG.NOMEN",
  säfte: "ENDUNG.NOMEN",
  bahnhöfe: "ENDUNG.NOMEN",
  tücher: "ENDUNG.NOMEN",
  hüte: "ENDUNG.NOMEN",
  böden: "ENDUNG.NOMEN",
  läden: "ENDUNG.NOMEN",
  gründe: "ENDUNG.NOMEN",
};

/** Stems of strong verbs with umlaut in the 2nd/3rd person singular (fährt, läuft, hält …). */
export const UMLAUT_VERB_STEMS = [
  "fähr",
  "läuf",
  "schläf",
  "träg",
  "fäng",
  "häl",
  "läss",
  "wäsch",
  "fäll",
  "schläg",
  "wächs",
  "gräb",
  "läd",
  "rät",
  "brät",
  "stöß",
  "bläs",
  "säuf",
  "stößt",
];

/** Comparative/superlative stems with umlaut (älter, jünger, größer …). */
export const UMLAUT_COMPARATIVE_STEMS = [
  "älter",
  "jünger",
  "größer",
  "länger",
  "kürzer",
  "stärker",
  "ärmer",
  "wärmer",
  "kälter",
  "schärfer",
  "klüger",
  "gröber",
  "näher",
  "öfter",
  "höher",
  "dümmer",
  "gesünder",
  "röter",
];

/** Dative verbs (case government: REKTION when the dative object is wrong). Present-tense and infinitive stems. */
export const DATIVE_VERB_STEMS = [
  "helf",
  "hilf",
  "dank",
  "gefall",
  "gefäll",
  "gehör",
  "antwort",
  "gratulier",
  "folg",
  "vertrau",
  "zuhör",
  "hör zu",
  "schmeck",
  "pass",
  "fehl",
  "begegn",
  "glaub",
  "verzeih",
  "widersprech",
  "zustimm",
  "stimm zu",
  "ähnel",
  "gelingt",
  "geling",
  "schad",
  "nütz",
];

/** Nomen-Verb-Verbindungen: noun → verbs that form the fixed expression. */
export const COLLOCATIONS: Record<string, string[]> = {
  entscheidung: ["treffen", "trifft", "triffst", "traf", "trafen", "getroffen"],
  rolle: ["spielen", "spielt", "spielst", "spielte", "spielten", "gespielt"],
  frage: ["stellen", "stellt", "stellst", "stellte", "stellten", "gestellt"],
  kritik: ["üben", "übt", "übst", "übte", "übten", "geübt"],
  betracht: ["ziehen", "zieht", "ziehst", "zog", "zogen", "gezogen", "kommen", "kommt", "kam", "gekommen"],
  rücksicht: ["nehmen", "nimmt", "nimmst", "nahm", "nahmen", "genommen"],
  bezug: ["nehmen", "nimmt", "nimmst", "nahm", "nahmen", "genommen"],
  maßnahmen: ["ergreifen", "ergreift", "ergriff", "ergriffen"],
  verfügung: ["stellen", "stellt", "stellte", "gestellt", "stehen", "steht", "stand", "gestanden"],
  einfluss: ["nehmen", "nimmt", "nahm", "genommen", "haben", "hat", "hatte", "gehabt"],
  kauf: ["nehmen", "nimmt", "nahm", "genommen"],
  abschied: ["nehmen", "nimmt", "nahm", "genommen"],
  antrag: ["stellen", "stellt", "stellte", "gestellt"],
};
