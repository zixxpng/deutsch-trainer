// legacy/src/data/buch-b2.js: banks for the B2 topics added from the textbook plan.
// Legacy header of this file: “Grammatikpunkte aus dem Lehrbuch, Beispielsätze neu geschrieben.” Whether
// textbook-derived exercises may stay is an open owner question (docs/plan/STATUS.md, Blocked); see the parity report.
// Imported once from the legacy constants (pnpm --filter @dt/content import:generators); since then this file is the
// source of truth. Positions are part of progress keys (bank items are keyed <bank id>#<index>): only append.

import type { BankRow } from "../types.js";

export const NEGWB: readonly BankRow[] = [
  [
    "Ohne Erlaubnis ist das Parken hier ___. (nicht legal)",
    "illegal",
    ["unlegal", "inlegal", "legallos"],
    "Vor l wird in- zu il-: legal → illegal. Ebenso: real → irreal, tolerant → intolerant.",
  ],
  [
    "Diese Vorstellung ist völlig ___. (nicht real)",
    "irreal",
    ["inreal", "nichtreal", "reallos"],
    "Vor r wird in- zu ir-: irreal, irrelevant, irrational.",
  ],
  [
    "Mein Nachbar ist seit drei Monaten ___. (ohne Arbeit)",
    "arbeitslos",
    ["arbeitsfrei", "unarbeitsam", "arbeitsleer"],
    "-los = ohne etwas. Achtung: arbeitsfrei heißt „frei von der Arbeit“ (ein freier Tag).",
  ],
  [
    "Bier ohne Alkohol ist ___.",
    "alkoholfrei",
    ["unalkoholisch", "alkoholleer", "inalkoholisch"],
    "-frei = ohne etwas, oft positiv: alkoholfrei, zuckerfrei, barrierefrei.",
  ],
  [
    "Die Rede klang gut, war aber eigentlich ___. (ohne Inhalt)",
    "inhaltsleer",
    ["uninhaltlich", "ininhaltlich", "inhaltsfrei"],
    "-leer betont, dass etwas fehlt, das eigentlich da sein sollte: inhaltsleer, menschenleer.",
  ],
  [
    "Wir haben uns leider ___. (falsch verstanden)",
    "missverstanden",
    ["disverstanden", "unverstanden", "nichtverstanden"],
    "miss- = falsch, schlecht: missverstehen, misslingen, das Misstrauen.",
  ],
  [
    "Viele Jugendliche zeigen ___ an Politik. (kein Interesse)",
    "Desinteresse",
    ["Uninteresse", "Ininteresse", "Missinteresse"],
    "des-/dis- vor Fremdwörtern: das Desinteresse, die Disharmonie, disqualifizieren.",
  ],
  [
    "Ich bin ___ und gehe deshalb nur ins flache Becken. (kann nicht schwimmen)",
    "Nichtschwimmer",
    ["Unschwimmer", "Missschwimmer", "Schwimmloser"],
    "Nicht- vor Nomen: der Nichtschwimmer, der Nichtraucher, die Nichtteilnahme.",
  ],
  [
    "Sein Verhalten zeigt eine große ___. (keine Toleranz)",
    "Intoleranz",
    ["Untoleranz", "Nichttoleranz", "Distoleranz"],
    "in- vor Fremdwörtern: die Intoleranz, inakzeptabel, inkompetent.",
  ],
  [
    "Für mich ist diese Regel völlig ___. (nicht verständlich)",
    "unverständlich",
    ["inverständlich", "missverständlich", "verständnislos"],
    "un- vor deutschen Adjektiven: unverständlich, unmöglich, unklar. missverständlich = kann falsch verstanden werden.",
  ],
];

export const NEGW: readonly BankRow[] = [
  [
    "Hast du schon gegessen? – Nein, ___.",
    "noch nicht",
    ["noch nie", "nicht mehr", "nirgends"],
    "schon/bereits → noch nicht (es kann noch passieren).",
  ],
  [
    "Wohnst du immer noch in Köln? – Nein, ich wohne ___ in Köln.",
    "nicht mehr",
    ["noch nicht", "noch nie", "nirgends"],
    "(immer) noch → nicht mehr.",
  ],
  [
    "Warst du schon einmal in Wien? – Nein, ich war ___ dort.",
    "noch nie",
    ["nicht mehr", "nie mehr", "niemand"],
    "schon (ein)mal → noch nie.",
  ],
  ["Ist da jemand? – Nein, da ist ___.", "niemand", ["nichts", "nirgends", "nie"], "jemand / alle → niemand."],
  [
    "Hast du etwas gehört? – Nein, ich habe ___ gehört.",
    "nichts",
    ["niemand", "nie", "nirgends"],
    "etwas / alles → nichts.",
  ],
  [
    "Ich habe meine Brille überall gesucht, aber ich habe sie ___ gefunden.",
    "nirgends",
    ["niemand", "nichts", "keine"],
    "irgendwo / überall → nirgends / nirgendwo.",
  ],
  [
    "Er kommt immer pünktlich? – Nein, er kommt ___ pünktlich.",
    "nie",
    ["nichts", "nirgends", "niemand"],
    "immer → nie / niemals.",
  ],
];

export const VERGL: readonly BankRow[] = [
  [
    "Die Prüfung war viel leichter, ___ ich gedacht hatte.",
    "als",
    ["wie", "wenn", "dass"],
    "Ungleichheit: Komparativ + als. Der Vergleichssatz ist ein Nebensatz, das Verb steht am Ende.",
  ],
  [
    "Der Film war genauso spannend, ___ alle gesagt hatten.",
    "wie",
    ["als", "wenn", "ob"],
    "Gleichheit: (genau)so + Grundform + wie.",
  ],
  [
    "Die Wohnung ist nicht so groß, ___ ich sie mir vorgestellt habe.",
    "wie",
    ["als", "dass", "wenn"],
    "Auch verneint bleibt es beim Grundmuster: nicht so … wie.",
  ],
  [
    "Das Seminar war ganz anders, ___ ich erwartet hatte.",
    "als",
    ["wie", "wenn", "ob"],
    "Nach anders, ander(e)s, etwas/nichts anderes steht als.",
  ],
  [
    "Die Miete ist heute doppelt so hoch, ___ sie vor zehn Jahren war.",
    "wie",
    ["als", "wenn", "dass"],
    "doppelt / halb / dreimal so + Grundform + wie.",
  ],
  [
    "Nichts ist schlimmer, ___ ohne Kaffee in eine Prüfung zu gehen.",
    "als",
    ["wie", "dass", "so"],
    "nichts + Komparativ + als.",
  ],
  [
    "___ länger ich in Deutschland lebe, desto besser verstehe ich den Humor.",
    "Je",
    ["Desto", "Umso", "Wenn"],
    "je + Komparativ leitet den Nebensatz ein (Verb am Ende).",
  ],
  [
    "Je mehr man übt, ___ sicherer wird man.",
    "desto",
    ["je", "als", "so"],
    "Hauptsatz mit desto oder umso + Komparativ.",
  ],
  [
    "Je ___ die Anweisungen sind, desto weniger Fehler passieren. (klar)",
    "klarer",
    ["klar", "am klarsten", "mehr klar"],
    "Nach je steht immer der Komparativ.",
  ],
  [
    "Je früher wir losfahren, umso ___ Stau gibt es. (wenig)",
    "weniger",
    ["wenig", "am wenigsten", "mehr wenig"],
    "Auch nach umso steht der Komparativ.",
  ],
  [
    "Je mehr Sprachen man lernt, ___",
    "desto leichter lernt man neue.",
    ["desto man lernt leichter neue.", "desto leichter man lernt neue.", "desto leichter neue lernt man."],
    "Nach desto/umso + Komparativ folgt sofort das konjugierte Verb.",
    "Wie geht der Satz richtig weiter?",
  ],
  ["Es hat viel länger gedauert, ___ wir geplant hatten.", "als", ["wie", "so", "dass"], "länger = Komparativ → als."],
  ["Niemand kocht so gut ___ meine Großmutter.", "wie", ["als", "wenn", "denn"], "so + Grundform + wie."],
  [
    "„Je eher du anfängst, desto früher bist du fertig.“ Was bedeutet der Satz?",
    "Wenn du früh anfängst, bist du auch früh fertig.",
    [
      "Obwohl du früh anfängst, bist du spät fertig.",
      "Du musst früh anfangen, weil du fertig bist.",
      "Du bist schon fertig, deshalb fängst du früh an.",
    ],
    "je …, desto … hat oft eine konditionale Bedeutung: wenn …, dann …",
    "Was bedeutet der Satz?",
  ],
];

export const ALSOB: readonly BankRow[] = [
  [
    "Er tut so, als ob er die Antwort ___.",
    "wüsste",
    ["weiß", "wusste", "gewusst"],
    "Irrealer Vergleich: als ob + Konjunktiv II. Er weiß die Antwort in Wirklichkeit nicht.",
  ],
  [
    "Sie sieht aus, als ___ sie die ganze Nacht gearbeitet.",
    "hätte",
    ["habe", "hat", "wäre"],
    "Bei als ohne ob steht das Verb direkt nach als: als hätte sie …",
  ],
  [
    "Mir kommt es so vor, als ___ wir uns schon ewig kennen.",
    "würden",
    ["werden", "hätten", "wären"],
    "als + würde + Infinitiv am Ende: als würden wir uns kennen.",
  ],
  [
    "Der Chef behandelt uns, als ob wir Kinder ___.",
    "wären",
    ["sind", "waren", "seien"],
    "als ob + Konjunktiv II von sein: wären.",
  ],
  [
    "Er redet, als ___ er der größte Experte der Welt.",
    "wäre",
    ["ist", "sei", "würde"],
    "als + Verb im Konjunktiv II direkt danach.",
  ],
  [
    "Sie tut so, ___",
    "als ob sie nichts gehört hätte.",
    ["als ob sie hätte nichts gehört.", "als ob sie nichts gehört hat.", "als sie nichts gehört hätte."],
    "als ob → Verb am Ende; als → Verb direkt nach als. Vergangenheit: hätte/wäre + Partizip II.",
    "Wie geht der Satz richtig weiter?",
  ],
  [
    "Es hört sich an, als ob es draußen ___.",
    "regnen würde",
    ["regnet", "geregnet", "regne"],
    "als ob + Konjunktiv II; bei den meisten Verben mit würde + Infinitiv.",
  ],
  [
    "Du siehst aus, als ___ du einen Geist gesehen.",
    "hättest",
    ["hast", "habest", "wärst"],
    "Vergangenheit im irrealen Vergleich: hätte + Partizip II.",
  ],
  [
    "Ich fühle mich so leicht, als ob ich ___.",
    "fliegen könnte",
    ["fliegen kann", "fliegen gekonnt", "könnte fliegen"],
    "als ob + Verb am Ende; Modalverb im Konjunktiv II.",
  ],
  [
    "„Er tut so, als ob er krank wäre.“",
    "Er ist wahrscheinlich nicht krank.",
    ["Er ist sicher krank.", "Er war gestern krank.", "Er wird bald krank."],
    "Der irreale Vergleich beschreibt etwas, das nicht der Wirklichkeit entspricht.",
    "Was bedeutet der Satz?",
  ],
  [
    "Nach dem Streit lachte sie, als ___ nichts passiert.",
    "wäre",
    ["ist", "sei", "hätte"],
    "passieren bildet das Perfekt mit sein → als wäre nichts passiert.",
  ],
  [
    "Das Haus sieht aus, als ob dort seit Jahren niemand mehr ___.",
    "wohnen würde",
    ["wohnt", "gewohnt", "wohnen wird"],
    "als ob + würde + Infinitiv.",
  ],
];

export const WER: readonly BankRow[] = [
  [
    "___ zu spät kommt, den bestraft das Leben.",
    "Wer",
    ["Wen", "Wem", "Der"],
    "Im Nebensatz ist die Person Subjekt → wer (Nominativ).",
  ],
  [
    "Wer zu spät kommt, ___ bestraft das Leben.",
    "den",
    ["der", "dem", "wer"],
    "Im Hauptsatz: bestrafen + Akkusativ → den.",
  ],
  [
    "___ man vertraut, dem erzählt man auch Geheimnisse.",
    "Wem",
    ["Wer", "Wen", "Den"],
    "vertrauen + Dativ → wem. Im Hauptsatz: erzählen (jemandem) → dem.",
  ],
  [
    "Wer viel reist, ___ lernt viel über andere Kulturen.",
    "der",
    ["den", "dem", "wen"],
    "Beide Teile im Nominativ → der. Hier darf man der auch weglassen: Wer viel reist, lernt viel.",
  ],
  ["___ ich einmal geholfen habe, der vergisst das nicht.", "Wem", ["Wen", "Wer", "Den"], "helfen + Dativ → wem."],
  ["___ du einlädst, der sollte auch etwas mitbringen.", "Wen", ["Wer", "Wem", "Den"], "einladen + Akkusativ → wen."],
  ["Wer Hilfe braucht, ___ helfen wir gern.", "dem", ["den", "der", "wem"], "Im Hauptsatz: helfen + Dativ → dem."],
  [
    "Wer sich für Kunst interessiert, ___ empfehle ich dieses Museum.",
    "dem",
    ["den", "der", "wen"],
    "empfehlen: die Person steht im Dativ → dem.",
  ],
  [
    "Wem die Arbeit keinen Spaß macht, ___ sollte sich eine neue Stelle suchen.",
    "der",
    ["dem", "den", "wer"],
    "Im Hauptsatz ist die Person Subjekt → der.",
  ],
  [
    "___ das Training regelmäßig besucht, den nimmt der Trainer ins Team auf.",
    "Wer",
    ["Wen", "Wem", "Den"],
    "besuchen: die Person ist Subjekt → wer.",
  ],
  [
    "Wen das Thema interessiert, ___ kann sich gern bei mir melden.",
    "der",
    ["den", "dem", "wer"],
    "Im Nebensatz Akkusativ (wen), im Hauptsatz Subjekt (der).",
  ],
  [
    "___ man nicht kennt, dem sollte man nicht sofort sein Passwort geben.",
    "Wen",
    ["Wem", "Wer", "Den"],
    "kennen + Akkusativ → wen.",
  ],
  [
    "Jemand lernt eine Sprache früh. Er spricht sie oft ohne Akzent.",
    "Wer eine Sprache früh lernt, spricht sie oft ohne Akzent.",
    [
      "Wen eine Sprache früh lernt, der spricht sie oft ohne Akzent.",
      "Wer eine Sprache früh lernt, den spricht sie oft ohne Akzent.",
      "Wer lernt eine Sprache früh, der spricht sie oft ohne Akzent.",
    ],
    "Beide Pronomen im Nominativ → der kann wegfallen. Im wer-Satz steht das Verb am Ende.",
    "Verbinde die Sätze mit wer.",
  ],
];

export const INDEF: readonly BankRow[] = [
  [
    "Hat ___ meinen Schlüssel gesehen?",
    "jemand",
    ["niemand", "jemanden", "jemandem"],
    "Frage nach einer unbekannten Person, Subjekt → jemand.",
  ],
  [
    "Ich habe heute mit ___ gesprochen, alle waren im Urlaub.",
    "niemandem",
    ["jemandem", "keinen", "nichts"],
    "mit + Dativ → niemandem. Gesprochen hört man oft auch „mit niemand“.",
  ],
  [
    "Kennst du ___, der mir beim Umzug helfen kann?",
    "jemanden",
    ["jemandem", "niemanden", "irgendwas"],
    "kennen + Akkusativ → jemanden.",
  ],
  [
    "Hast du eine Kopfschmerztablette? – Ja, ich habe noch ___.",
    "eine",
    ["einen", "eins", "keine"],
    "die Tablette → eine (Akkusativ feminin).",
  ],
  [
    "Ich brauche einen Stift. Hast du ___?",
    "einen",
    ["eins", "eine", "einer"],
    "der Stift → einen (Akkusativ maskulin).",
  ],
  [
    "Hast du ein Ladekabel? – Nein, leider habe ich ___.",
    "keins",
    ["keinen", "keine", "nichts"],
    "das Kabel → keins (Akkusativ neutral).",
  ],
  [
    "In Deutschland muss ___ den Müll trennen.",
    "man",
    ["jemanden", "einem", "keinen"],
    "man steht nur im Nominativ und macht eine Aussage allgemein.",
  ],
  [
    "So etwas kann ___ schon mal passieren.",
    "einem",
    ["man", "einen", "einer"],
    "man hat im Akkusativ einen und im Dativ einem. passieren + Dativ → einem.",
  ],
  ["Ich habe noch ___ gegessen und habe großen Hunger.", "nichts", ["niemand", "nirgends", "keins"], "etwas → nichts."],
  [
    "Lass uns ___ fahren, wo es warm ist.",
    "irgendwohin",
    ["irgendwo", "irgendwoher", "irgendwann"],
    "Richtung (wohin?) → irgendwohin.",
  ],
  [
    "Ich würde heute Abend gern ___ unternehmen, egal was.",
    "irgendwas",
    ["irgendwer", "irgendwo", "irgendwann"],
    "Sache, nicht genauer bestimmt → irgendwas (etwas).",
  ],
  [
    "Kann mir ___ helfen? Egal wer!",
    "irgendwer",
    ["irgendwo", "irgendwann", "irgendwie"],
    "Person, egal welche → irgendwer.",
  ],
  [
    "Wir sehen uns bestimmt ___ wieder.",
    "irgendwann",
    ["irgendwer", "irgendwohin", "irgendwas"],
    "Zeit, nicht genauer bestimmt → irgendwann.",
  ],
  [
    "Ich war noch ___ so nervös wie heute.",
    "nie",
    ["niemand", "nichts", "nirgends"],
    "Zeit, verneint → nie / niemals.",
  ],
];

export const NVV: readonly BankRow[] = [
  [
    "Bitte ___ Sie bis Freitag eine Entscheidung.",
    "treffen",
    ["machen", "tun", "geben"],
    "eine Entscheidung treffen = entscheiden.",
  ],
  ["Darf ich Ihnen eine Frage ___?", "stellen", ["machen", "fragen", "geben"], "eine Frage stellen = fragen."],
  [
    "Gesundheit ___ in meinem Leben eine wichtige Rolle.",
    "spielt",
    ["macht", "hat", "nimmt"],
    "eine Rolle spielen = wichtig sein.",
  ],
  [
    "Wir müssen das Problem endlich zur Sprache ___.",
    "bringen",
    ["kommen", "machen", "stellen"],
    "etwas zur Sprache bringen = über etwas sprechen.",
  ],
  [
    "Vor jeder Prüfung ___ ich unter großem Druck.",
    "stehe",
    ["liege", "setze", "nehme"],
    "unter Druck stehen = gestresst sein.",
  ],
  [
    "Der Vorschlag ___ bei allen auf große Zustimmung.",
    "stieß",
    ["kam", "traf", "nahm"],
    "auf Zustimmung stoßen = Zustimmung bekommen.",
  ],
  [
    "Die Polizei hat die Ermittlungen ___.",
    "aufgenommen",
    ["gestellt", "gegeben", "getroffen"],
    "Ermittlungen aufnehmen = anfangen zu ermitteln.",
  ],
  [
    "Die neue Regel ___ schnell Wirkung.",
    "zeigte",
    ["machte", "nahm", "stellte"],
    "Wirkung zeigen / eine Wirkung haben = wirken.",
  ],
  [
    "Als die Polizei kam, ___ die Diebe die Flucht.",
    "ergriffen",
    ["nahmen", "machten", "brachten"],
    "die Flucht ergreifen = fliehen.",
  ],
  [
    "Wir sollten auch diese Möglichkeit in Betracht ___.",
    "ziehen",
    ["nehmen", "stellen", "bringen"],
    "etwas in Betracht ziehen = an eine Möglichkeit denken.",
  ],
  ["Das neue Gesetz ___ im Januar in Kraft.", "tritt", ["kommt", "geht", "steht"], "in Kraft treten = gültig werden."],
  [
    "Die Opposition hat scharfe Kritik an dem Plan ___.",
    "geübt",
    ["gemacht", "gegeben", "gestellt"],
    "Kritik üben = kritisieren.",
  ],
  [
    "Ich ___ mir große Hoffnungen auf die Stelle.",
    "mache",
    ["stelle", "gebe", "nehme"],
    "sich Hoffnungen machen = hoffen.",
  ],
  [
    "Können Sie bitte dazu Stellung ___?",
    "nehmen",
    ["geben", "machen", "stellen"],
    "Stellung nehmen = seine Meinung sagen.",
  ],
  [
    "Am Bahnhof mussten wir Abschied ___.",
    "nehmen",
    ["machen", "geben", "tun"],
    "Abschied nehmen = sich verabschieden.",
  ],
  [
    "etwas in Frage stellen",
    "etwas bezweifeln",
    ["etwas fragen", "etwas beantworten", "etwas vorschlagen"],
    "Typ 2: Die Bedeutung kommt nicht direkt aus dem Nomen.",
    "Was bedeutet die Verbindung?",
  ],
  [
    "Beachtung finden",
    "beachtet werden",
    ["etwas beachten", "etwas finden", "aufmerksam sein"],
    "Manche Verbindungen haben passivische Bedeutung: Beachtung finden = beachtet werden.",
    "Was bedeutet die Verbindung?",
  ],
  [
    "sich vor etwas in Acht nehmen",
    "vorsichtig sein",
    ["etwas beachten", "etwas mitnehmen", "etwas schätzen"],
    "sich in Acht nehmen = aufpassen, vorsichtig sein.",
    "Was bedeutet die Verbindung?",
  ],
];

export const TEXTZ: readonly BankRow[] = [
  [
    "Wien hat viele Sehenswürdigkeiten. ___ bekannteste ist das Schloss Schönbrunn.",
    "Die",
    ["Das", "Der", "Dessen"],
    "Der Artikel verweist auf ein bekanntes Nomen: die (Sehenswürdigkeit).",
  ],
  [
    "Ich habe mir ein neues Fahrrad gekauft. ___ war teuer, aber es fährt super.",
    "Es",
    ["Er", "Sie", "Ihn"],
    "Personalpronomen nach Genus des Nomens: das Fahrrad → es.",
  ],
  [
    "1999 zog meine Familie nach Leipzig. ___ war ich gerade zehn Jahre alt.",
    "Damals",
    ["Heute", "Dort", "Deshalb"],
    "Temporaladverb verweist auf einen Zeitpunkt, der schon genannt wurde.",
  ],
  [
    "Letzten Sommer waren wir in Hamburg. ___ haben wir eine Hafenrundfahrt gemacht.",
    "Dort",
    ["Darauf", "Dafür", "Deren"],
    "Lokaladverb verweist auf einen genannten Ort.",
  ],
  [
    "Meine Kollegin hat gestern angerufen. ___ Sohn hat die Prüfung bestanden.",
    "Ihr",
    ["Sein", "Ihre", "Dessen"],
    "Possessivartikel: Besitzerin = die Kollegin → ihr-; der Sohn → Ihr.",
  ],
  [
    "Immer mehr junge Leute ziehen in die Städte. ___ hat Folgen für die Dörfer.",
    "Das",
    ["Er", "Sie", "Dort"],
    "das / dies verweist auf einen ganzen Satz.",
  ],
  [
    "Der Autor beschreibt seine Kindheit. ___ erzählt er auch von seinem Großvater.",
    "Dabei",
    ["Dafür", "Damit", "Davon"],
    "dabei = bei dieser Gelegenheit; verbindet Handlungen.",
  ],
  [
    "Ich habe lange über dein Angebot nachgedacht. ___ möchte ich mit dir sprechen.",
    "Darüber",
    ["Daran", "Darauf", "Damit"],
    "Präpositionaladverb steht für einen Satzteil: sprechen über → darüber.",
  ],
  [
    "Zuerst haben wir das Museum besucht, ___ sind wir essen gegangen.",
    "danach",
    ["davor", "damals", "dort"],
    "Verbindungsadverbien ordnen Ereignisse: zuerst, dann, danach, zum Schluss.",
  ],
  [
    "Die Galerie zeigt Werke aus fünf Jahrhunderten. ___ Sammlung gehört zu den bedeutendsten Europas.",
    "Ihre",
    ["Seine", "Ihr", "Dessen"],
    "die Galerie → ihr-; die Sammlung (Nominativ) → Ihre.",
  ],
  [
    "Goethe wurde 1749 in Frankfurt geboren. ___ schrieb schon mit 24 Jahren einen Bestseller.",
    "Der junge Dichter",
    ["Die junge Dichterin", "Das Gedicht", "Diese Stadt"],
    "Synonyme und Umschreibungen vermeiden Wiederholungen.",
    "Welche Umschreibung passt?",
  ],
  [
    "Für das Problem gibt es zwei Lösungen. ___ ist billiger, die andere schneller.",
    "Die eine",
    ["Der eine", "Das eine", "Eine"],
    "die Lösung → die eine … die andere.",
  ],
  [
    "Ich habe drei Bewerbungen geschrieben, aber ___ hat zu einem Gespräch geführt.",
    "keine",
    ["keiner", "keins", "nichts"],
    "Indefinitpronomen verweist auf die Bewerbung (feminin) → keine.",
  ],
];

export const MODSATZ: readonly BankRow[] = [
  [
    "Man lernt eine Sprache am besten, ___ man viel spricht.",
    "indem",
    ["in dem", "damit", "sodass"],
    "indem beschreibt das Mittel oder die Methode. Immer zusammengeschrieben.",
  ],
  [
    "___, dass sie jeden Tag übt, macht sie schnell Fortschritte.",
    "Dadurch",
    ["Damit", "Daher", "Indem"],
    "dadurch, dass: dadurch gehört zum Hauptsatz, dass leitet den Nebensatz ein.",
  ],
  [
    "Er hat das Problem gelöst, ___ er den Kundenservice angerufen hat.",
    "indem",
    ["obwohl", "damit", "ohne dass"],
    "Wie hat er es gelöst? → indem + Verb am Ende.",
  ],
  [
    "Die Sprache ist ___ ausgestorben, dass die Kinder sie nicht mehr gelernt haben.",
    "dadurch",
    ["damit", "darum", "indem"],
    "dadurch steht im Hauptsatz, der Nebensatz beginnt mit dass.",
  ],
  [
    "Das ist das Wörterbuch, ___ alle Fachbegriffe erklärt werden.",
    "in dem",
    ["indem", "dadurch", "womit"],
    "Relativsatz: das Wörterbuch → in + dem. Nicht mit indem verwechseln.",
  ],
  [
    "Wie kann man Energie sparen? – ___ man das Licht ausschaltet.",
    "Indem",
    ["Damit", "Obwohl", "Sodass"],
    "Antwort auf Wie? / Wodurch? → Indem …",
  ],
  [
    "Wir sparen Geld. Wir kochen selbst.",
    "Wir sparen Geld, indem wir selbst kochen.",
    [
      "Wir sparen Geld, indem kochen wir selbst.",
      "Wir sparen Geld, dadurch wir selbst kochen.",
      "Wir sparen Geld, in dem wir selbst kochen.",
    ],
    "indem + Verb am Ende.",
    "Verbinde die Sätze.",
  ],
  [
    "Dadurch, ___ viele Menschen online einkaufen, schließen kleine Geschäfte.",
    "dass",
    ["weil", "indem", "ob"],
    "dadurch, dass hat oft auch eine kausale Bedeutung (= weil).",
  ],
  [
    "Er hat den Raum verlassen, ___ sich zu verabschieden.",
    "ohne",
    ["indem", "um", "statt dass"],
    "ohne … zu: etwas Erwartetes passiert nicht (gleiches Subjekt).",
  ],
  [
    "Sie ist gegangen, ___ jemand es gemerkt hat.",
    "ohne dass",
    ["ohne", "indem", "dadurch, dass"],
    "ohne dass bei verschiedenen Subjekten.",
  ],
  [
    "Kinder lernen viel ___ Nachahmen.",
    "durch",
    ["indem", "mit dem", "von"],
    "Nominale Variante: durch + Akkusativ (durch Nachahmen, durch regelmäßiges Üben).",
  ],
  [
    "Indem man regelmäßig Sport treibt, ___ man Stress ab.",
    "baut",
    ["abbaut", "baute ab", "bauen"],
    "Nebensatz auf Position 1 → danach steht sofort das konjugierte Verb.",
  ],
];

export const ADJP: readonly BankRow[] = [
  ["Ich bin sehr stolz ___ meine Tochter.", "auf", ["über", "von", "für"], "stolz auf + Akk."],
  [
    "Sie ist manchmal neidisch ___ ihre Schwester.",
    "auf",
    ["über", "an", "für"],
    "neidisch auf + Akk. (auch: der Neid auf).",
  ],
  [
    "Freiberg ist bekannt ___ seine Bergakademie.",
    "für",
    ["auf", "über", "mit"],
    "bekannt für + Akk. = berühmt für. bekannt mit + Dat. = jemanden kennen.",
  ],
  ["Ich bin schon sehr gespannt ___ die Ergebnisse.", "auf", ["über", "für", "an"], "gespannt auf + Akk."],
  [
    "Er ist finanziell noch ___ seinen Eltern abhängig.",
    "von",
    ["an", "auf", "bei"],
    "abhängig von + Dat. (auch: die Abhängigkeit von).",
  ],
  [
    "Die Angst ___ der Prüfung war unbegründet.",
    "vor",
    ["für", "über", "an"],
    "die Angst vor + Dat. (sich ängstigen vor).",
  ],
  [
    "Danke für deine Hilfe ___ dem Umzug!",
    "bei",
    ["an", "für", "zu"],
    "die Hilfe bei + Dat. (helfen bei, hilfreich bei).",
  ],
  ["Die Teilnahme ___ dem Kurs ist kostenlos.", "an", ["in", "zu", "auf"], "die Teilnahme an + Dat. (teilnehmen an)."],
  [
    "Hast du schon eine Antwort ___ deine Bewerbung bekommen?",
    "auf",
    ["für", "zu", "über"],
    "die Antwort auf + Akk. (antworten auf).",
  ],
  [
    "Mein Interesse ___ Geschichte ist sehr groß.",
    "an",
    ["auf", "über", "zu"],
    "das Interesse an + Dat. (sich interessieren für + Akk.).",
  ],
  [
    "Die Suche ___ einer Wohnung dauert in München lange.",
    "nach",
    ["für", "von", "um"],
    "die Suche nach + Dat. (suchen nach).",
  ],
  ["Er war sehr wütend ___ seinen Chef.", "auf", ["an", "gegen", "mit"], "wütend auf + Akk. (Person); die Wut auf."],
  [
    "Ich habe keine Erinnerung mehr ___ diesen Tag.",
    "an",
    ["von", "über", "auf"],
    "die Erinnerung an + Akk. (sich erinnern an).",
  ],
  [
    "Sie war sehr erfreut ___ das Angebot.",
    "über",
    ["auf", "an", "für"],
    "erfreut über + Akk. (sich freuen über, die Freude über).",
  ],
  ["Bist du ___ Paul verwandt?", "mit", ["zu", "von", "bei"], "verwandt mit + Dat. (die Verwandtschaft mit)."],
  [
    "Ihre Bitte ___ Unterstützung kam leider zu spät.",
    "um",
    ["für", "nach", "auf"],
    "die Bitte um + Akk. (bitten um).",
  ],
  ["Ich bin ___ meiner neuen Stelle sehr zufrieden.", "mit", ["über", "von", "für"], "zufrieden mit + Dat."],
  ["Wir sind dir ___ deine Geduld sehr dankbar.", "für", ["über", "auf", "an"], "dankbar für + Akk."],
];

export const NOMV: readonly BankRow[] = [
  [
    "wählen",
    "die Wahl",
    ["die Wählung", "der Wahl", "das Wahl"],
    "Verb ohne Endung, mit Vokaländerung: wählen → die Wahl.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "erleben",
    "das Erlebnis",
    ["die Erlebung", "der Erleb", "die Erlebnis"],
    "-nis: erleben → das Erlebnis (meist neutral).",
    "Wie heißt das passende Nomen?",
  ],
  [
    "reagieren",
    "die Reaktion",
    ["die Reagierung", "das Reaktion", "die Reaktierung"],
    "Verben auf -ieren → oft die …-ion: reagieren → die Reaktion.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "entstehen",
    "die Entstehung",
    ["der Entstand", "die Entstehnis", "die Entstandung"],
    "-ung: entstehen → die Entstehung. Nomen auf -ung sind immer feminin.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "abbauen",
    "der Abbau",
    ["die Abbauung", "das Abbau", "die Abbaunis"],
    "Verbstamm ohne Endung: abbauen → der Abbau.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "folgen",
    "die Folge",
    ["der Folg", "die Folgung", "das Folgnis"],
    "-e: folgen → die Folge.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "erkennen",
    "die Erkenntnis",
    ["der Erkenntnis", "die Erkenntung", "das Erkennnis"],
    "-nis: erkennen → die Erkenntnis (Achtung: feminin).",
    "Wie heißt das passende Nomen?",
  ],
  [
    "helfen",
    "die Hilfe",
    ["die Helfung", "der Helf", "das Hilfe"],
    "-e mit Vokaländerung: helfen → die Hilfe.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "glauben",
    "der Glaube",
    ["die Glaubung", "die Glaube", "der Glaubnis"],
    "glauben → der Glaube (Genitiv: des Glaubens).",
    "Wie heißt das passende Nomen?",
  ],
  [
    "verstehen",
    "das Verständnis",
    ["die Verstehung", "das Verstehnis", "die Verständnis"],
    "verstehen → das Verständnis.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "beginnen",
    "der Beginn",
    ["die Beginnung", "das Beginn", "die Begonnenheit"],
    "Verbstamm ohne Endung: beginnen → der Beginn.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "ankommen",
    "die Ankunft",
    ["die Ankommung", "der Ankunft", "das Ankommnis"],
    "Unregelmäßig: ankommen → die Ankunft.",
    "Wie heißt das passende Nomen?",
  ],
  [
    "teilnehmen",
    "die Teilnahme",
    ["die Teilnehmung", "der Teilnahm", "das Teilnahme"],
    "teilnehmen → die Teilnahme (wie annehmen → die Annahme).",
    "Wie heißt das passende Nomen?",
  ],
  [
    "entscheiden",
    "die Entscheidung",
    ["die Entschiedung", "das Entscheidnis", "der Entscheidung"],
    "-ung: entscheiden → die Entscheidung.",
    "Wie heißt das passende Nomen?",
  ],
];

export const NOMS: readonly BankRow[] = [
  [
    "Der Körper reagiert auf Musik.",
    "die Reaktion des Körpers auf Musik",
    ["die Reaktion dem Körper auf Musik", "die Reaktion des Körpers an Musik", "die Reagierung des Körpers auf Musik"],
    "Das Subjekt wird zum Genitiv. Die Präposition bleibt (reagieren auf → die Reaktion auf).",
    "Wie heißt die Nominalgruppe?",
  ],
  [
    "Die Preise steigen.",
    "der Anstieg der Preise",
    ["der Anstieg die Preise", "der Anstieg den Preisen", "die Steigung der Preise"],
    "Subjekt → Genitiv. steigen → der Anstieg.",
    "Wie heißt die Nominalgruppe?",
  ],
  [
    "Musik baut Stress ab.",
    "der Abbau von Stress durch Musik",
    ["der Abbau des Stresses von Musik", "der Abbau Stress durch Musik", "die Abbauung von Stress durch Musik"],
    "Akkusativ ohne Artikel → von + Dativ. Das Subjekt (der Handelnde) → durch + Akkusativ.",
    "Wie heißt die Nominalgruppe?",
  ],
  [
    "Man entwickelt neue Medikamente.",
    "die Entwicklung neuer Medikamente",
    ["die Entwicklung von neue Medikamente", "die Entwicklung neuen Medikamenten", "das Entwickeln neue Medikamente"],
    "Akkusativ mit Adjektiv → Genitiv (neuer Medikamente).",
    "Wie heißt die Nominalgruppe?",
  ],
  [
    "Die Regierung verändert das Gesetz.",
    "die Veränderung des Gesetzes durch die Regierung",
    [
      "die Veränderung der Regierung durch das Gesetz",
      "die Veränderung des Gesetz durch die Regierung",
      "die Veränderung das Gesetz von der Regierung",
    ],
    "Akkusativ mit Artikel → Genitiv; der Handelnde → durch + Akkusativ.",
    "Wie heißt die Nominalgruppe?",
  ],
  [
    "Die Gäste kommen an.",
    "die Ankunft der Gäste",
    ["die Ankunft den Gästen", "das Ankommen von die Gäste", "die Ankunft des Gastes"],
    "Subjekt im Plural → Genitiv Plural (der Gäste).",
    "Wie heißt die Nominalgruppe?",
  ],
];

export const GENP: readonly BankRow[] = [
  [
    "Bitte bezahlen Sie die Rechnung ___ einer Woche.",
    "innerhalb",
    ["außerhalb", "jenseits", "anlässlich"],
    "innerhalb + Gen. = in einem Zeitraum.",
  ],
  [
    "Das Hotel liegt etwas ___ der Stadt, aber es gibt einen Bus.",
    "außerhalb",
    ["innerhalb", "während", "trotz"],
    "außerhalb + Gen. = nicht in einem Ort.",
  ],
  [
    "___ des großen Interesses bietet die Uni einen zweiten Kurs an.",
    "Aufgrund",
    ["Trotz", "Während", "Außerhalb"],
    "aufgrund + Gen. = wegen (Grund).",
  ],
  [
    "___ der hohen Preise ist das Restaurant jeden Abend voll.",
    "Trotz",
    ["Dank", "Innerhalb", "Anlässlich"],
    "trotz + Gen. = Gegengrund.",
  ],
  [
    "___ seines 100. Geburtstags gab es ein großes Fest.",
    "Anlässlich",
    ["Angesichts", "Infolge", "Trotz"],
    "anlässlich + Gen. = aus Anlass von.",
  ],
  [
    "___ einer guten Ausbildung hat sie schnell eine Stelle gefunden.",
    "Dank",
    ["Trotz", "Außerhalb", "Anlässlich"],
    "dank + Gen. = positiver Grund.",
  ],
  [
    "Das Dorf liegt ___ des Flusses.",
    "jenseits",
    ["innerhalb", "während", "anlässlich"],
    "jenseits + Gen. = auf der anderen Seite.",
  ],
  [
    "___ der Krise hat die Firma Rekordgewinne gemacht.",
    "Trotz",
    ["Anlässlich", "Innerhalb", "Jenseits"],
    "trotz + Gen. = obwohl es eine Krise gab.",
  ],
  [
    "___ der vielen Beschwerden hat die Stadt die Regel geändert.",
    "Angesichts",
    ["Jenseits", "Innerhalb", "Anlässlich"],
    "angesichts + Gen. = weil man etwas sieht oder bedenkt.",
  ],
];

export const GENF: readonly BankRow[] = [
  [
    "Wegen ___ fallen heute viele Züge aus. (der Streik)",
    "des Streiks",
    ["den Streik", "der Streik", "des Streik"],
    "wegen + Genitiv: des Streiks. Gesprochen hört man oft „wegen dem Streik“, schriftlich ist der Genitiv richtig.",
  ],
  [
    "Trotz ___ gingen wir schwimmen. (die Kälte)",
    "der Kälte",
    ["die Kälte", "den Kälten", "des Kälte"],
    "Genitiv feminin: der Kälte.",
  ],
  [
    "Während ___ darf man nicht telefonieren. (der Flug)",
    "des Fluges",
    ["den Flug", "der Flug", "des Flug"],
    "Genitiv maskulin: des + Nomen mit -(e)s.",
  ],
  [
    "Innerhalb ___ bekommen Sie eine Antwort. (die nächsten Tage)",
    "der nächsten Tage",
    ["die nächsten Tage", "den nächsten Tagen", "des nächsten Tages"],
    "Genitiv Plural: der + Adjektiv -en.",
  ],
  [
    "Aufgrund ___ wurde das Spiel abgesagt. (starker Regen)",
    "starken Regens",
    ["starkem Regen", "starker Regen", "starkes Regens"],
    "Genitiv maskulin ohne Artikel: Adjektiv -en, Nomen -s.",
  ],
  [
    "Während ___ klingelte ein Handy. (die Präsentation)",
    "der Präsentation",
    ["die Präsentation", "dem Präsentation", "des Präsentation"],
    "Genitiv feminin: der Präsentation.",
  ],
  [
    "„Während meine Schwester gern kocht, bestelle ich lieber Pizza.“",
    "Gegensatz",
    ["Zeit (gleichzeitig)", "Grund", "Bedingung"],
    "während kann adversativ sein: zwei Dinge werden gegenübergestellt.",
    "Welche Bedeutung hat während?",
  ],
  [
    "„Während ich koche, höre ich Radio.“",
    "Zeit (gleichzeitig)",
    ["Gegensatz", "Grund", "Folge"],
    "Temporales während: zwei Handlungen passieren zur gleichen Zeit.",
    "Welche Bedeutung hat während?",
  ],
  [
    "Während er telefonierte, ___",
    "schrieb sie eine E-Mail.",
    ["sie schrieb eine E-Mail.", "schrieb eine E-Mail sie.", "sie eine E-Mail schrieb."],
    "Der Nebensatz steht auf Position 1, dann folgt sofort das Verb.",
    "Wie geht der Satz richtig weiter?",
  ],
];
