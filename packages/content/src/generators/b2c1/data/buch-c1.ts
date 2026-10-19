// legacy/src/data/buch-c1.js: banks for the C1 topics added from the textbook plan, and the TRENN rows it appends.
// Legacy header of this file: “Grammatikpunkte aus dem Lehrbuch, Beispielsätze neu geschrieben.” Whether
// textbook-derived exercises may stay is an open owner question (docs/plan/STATUS.md, Blocked); see the parity report.
// Imported once from the legacy constants (pnpm --filter @dt/content import:generators); since then this file is the
// source of truth. Positions are part of progress keys (bank items are keyed <bank id>#<index>): only append.

import type { BankRow } from "../types.js";

export const KON1: readonly BankRow[] = [
  [
    "Ich komme morgen, ___ es heute Abend noch stark regnet.",
    "außer wenn",
    ["es sei denn", "sonst", "folglich"],
    "außer wenn leitet einen Nebensatz ein (Verb am Ende) und schränkt die Aussage ein: = wenn … nicht.",
  ],
  [
    "Wir fahren am Wochenende ans Meer, ___, das Wetter ist schlecht.",
    "es sei denn",
    ["außer wenn", "falls", "sonst"],
    "es sei denn steht mit Komma vor einem Hauptsatz (Verb auf Position 2).",
  ],
  [
    "Du musst dich beeilen, ___ verpasst du den Zug.",
    "sonst",
    ["folglich", "außer wenn", "es sei denn"],
    "sonst / andernfalls = negative Folge; danach Inversion (Verb direkt nach dem Konnektor).",
  ],
  [
    "Er hat die Frist verpasst, ___ wurde sein Antrag abgelehnt.",
    "folglich",
    ["sonst", "andernfalls", "es sei denn"],
    "folglich, somit, demnach, infolgedessen = logische Folge.",
  ],
  [
    "Bitte zahlen Sie bis Freitag, ___ müssen wir Mahngebühren berechnen.",
    "andernfalls",
    ["folglich", "demnach", "außer wenn"],
    "andernfalls = sonst: Was passiert, wenn die Bedingung nicht erfüllt wird.",
  ],
  [
    "Die Studie hat 5000 Personen befragt. ___ sind die Ergebnisse aussagekräftig.",
    "Somit",
    ["Sonst", "Andernfalls", "Es sei denn"],
    "somit = folglich, daraus ergibt sich.",
  ],
  [
    "Gönn dir einfach mal eine Pause, ___ kommen die guten Ideen von selbst.",
    "dann",
    ["sonst", "andernfalls", "außer wenn"],
    "dann drückt hier eine (meist positive) Folge aus.",
  ],
  [
    "„Ich helfe dir, es sei denn, ich muss arbeiten.“",
    "Ich helfe dir, wenn ich nicht arbeiten muss.",
    [
      "Ich helfe dir, weil ich arbeiten muss.",
      "Ich helfe dir, obwohl ich arbeiten muss.",
      "Ich muss arbeiten, deshalb helfe ich dir.",
    ],
    "es sei denn = außer wenn = wenn … nicht.",
    "Was bedeutet der Satz?",
  ],
  [
    "Die Miete ist stark gestiegen, ___",
    "folglich müssen wir umziehen.",
    ["folglich wir müssen umziehen.", "folglich wir umziehen müssen.", "folglich umziehen wir müssen."],
    "folglich steht auf Position 1 → das konjugierte Verb folgt direkt.",
    "Wie geht der Satz richtig weiter?",
  ],
  [
    "Das Experiment lässt sich nicht wiederholen, ___ ist es wissenschaftlich wertlos.",
    "demnach",
    ["es sei denn", "außer wenn", "sonst"],
    "demnach = folglich, also.",
  ],
  [
    "Das Konzert findet draußen statt, ___ es am Abend gewittern sollte.",
    "außer wenn",
    ["es sei denn", "sonst", "demnach"],
    "Verb am Ende → Nebensatz → außer wenn.",
  ],
  [
    "Wir nehmen das Angebot an, ___, der Preis steigt noch.",
    "es sei denn",
    ["außer wenn", "falls", "wenn"],
    "Verb auf Position 2 → Hauptsatz → es sei denn.",
  ],
  [
    "Der Zug hatte eine Stunde Verspätung. ___ verpasste ich meinen Anschluss.",
    "Infolgedessen",
    ["Andernfalls", "Es sei denn", "Außer wenn"],
    "infolgedessen = als Folge davon.",
  ],
];

export const KON2: readonly BankRow[] = [
  [
    "Das Hotel war schön. ___ war das Frühstück enttäuschend.",
    "Allerdings",
    ["Stattdessen", "Daraufhin", "Vielmehr"],
    "allerdings = Einschränkung.",
  ],
  [
    "Mein Bruder liebt Großstädte. Ich ___ lebe lieber auf dem Land.",
    "dagegen",
    ["stattdessen", "daraufhin", "bis dahin"],
    "dagegen = Gegensatz zu einer anderen Person oder Sache.",
  ],
  [
    "Eigentlich wollte ich Jura studieren. ___ habe ich eine Ausbildung zur Köchin gemacht.",
    "Stattdessen",
    ["Daraufhin", "Gleichzeitig", "Vielmehr"],
    "stattdessen = an Stelle von etwas anderem.",
  ],
  [
    "Erfolg hat wenig mit Glück zu tun. ___ ist er das Ergebnis harter Arbeit.",
    "Vielmehr",
    ["Stattdessen", "Allerdings", "Daraufhin"],
    "vielmehr korrigiert eine vorher verneinte Aussage: nicht A, vielmehr B.",
  ],
  [
    "Die Prüfung ist in drei Wochen. ___ muss ich noch viel lernen.",
    "Bis dahin",
    ["Daraufhin", "Mittlerweile", "Stattdessen"],
    "bis dahin = bis zu diesem Zeitpunkt in der Zukunft.",
  ],
  [
    "Ich habe mich an der Rezeption beschwert. ___ bekam ich ein anderes Zimmer.",
    "Daraufhin",
    ["Bis dahin", "Vielmehr", "Dagegen"],
    "daraufhin = als Reaktion darauf, danach.",
  ],
  [
    "Vor einem Jahr konnte ich kaum Deutsch. ___ lese ich Zeitungsartikel ohne Wörterbuch.",
    "Mittlerweile",
    ["Bis dahin", "Stattdessen", "Daraufhin"],
    "mittlerweile / inzwischen = in der Zeit bis jetzt hat sich etwas verändert.",
  ],
  [
    "Ich koche das Abendessen. ___ kannst du den Tisch decken.",
    "Währenddessen",
    ["Daraufhin", "Vielmehr", "Dagegen"],
    "währenddessen = zur gleichen Zeit.",
  ],
  [
    "Viele wünschen sich mehr Freizeit. ___ wollen sie aber nicht auf Geld verzichten.",
    "Gleichzeitig",
    ["Stattdessen", "Daraufhin", "Bis dahin"],
    "gleichzeitig = zur gleichen Zeit; oft auch: andererseits.",
  ],
  [
    "Ich hatte keine Zeit. Stattdessen ___",
    "hat meine Schwester die Kinder abgeholt.",
    [
      "meine Schwester hat die Kinder abgeholt.",
      "meine Schwester die Kinder abgeholt hat.",
      "abgeholt hat meine Schwester die Kinder.",
    ],
    "Diese Konnektoren besetzen Position 1 → das Verb folgt sofort.",
    "Wie geht der Satz richtig weiter?",
  ],
  [
    "Die Einnahmen sind leicht gestiegen. ___ haben sich die Kosten verdoppelt.",
    "Demgegenüber",
    ["Daraufhin", "Bis dahin", "Vielmehr"],
    "demgegenüber = im Vergleich dazu, im Gegensatz dazu.",
  ],
];

export const REDE: readonly BankRow[] = [
  [
    "___ dem Bericht der Polizei gab es keine Verletzten.",
    "Laut",
    ["Zufolge", "Wie", "Aus"],
    "laut + Dativ (oder Genitiv) steht vor dem Nomen.",
  ],
  [
    "Dem Bericht ___ ist die Arbeitslosigkeit gesunken.",
    "zufolge",
    ["laut", "wie", "über"],
    "zufolge + Dativ steht nach dem Nomen.",
  ],
  [
    "___ der Minister betonte, sind weitere Maßnahmen geplant.",
    "Wie",
    ["Laut", "Zufolge", "Nach"],
    "Nebensatz mit wie gibt eine Aussage wieder: Wie X sagt/betont/berichtet, …",
  ],
  [
    "Meiner Meinung ___ ist das Konzept nicht durchdacht.",
    "nach",
    ["laut", "zufolge", "wie"],
    "nach kann vor oder nach dem Nomen stehen: nach Angaben von … / meiner Meinung nach.",
  ],
  [
    "Die Forscherin erklärt, die Ergebnisse ___ eindeutig. (sein)",
    "seien",
    ["sein", "seid", "gewesen"],
    "Konjunktiv I von sein, 3. Person Plural: sie seien.",
  ],
  [
    "Der Sprecher erklärte, man ___ das Problem bald lösen. (können)",
    "könne",
    ["können", "gekonnt", "konnten"],
    "Konjunktiv I: man könne.",
  ],
  [
    "Laut Angaben ___ Veranstalter kamen über 10.000 Besucher.",
    "der",
    ["den", "dem", "die"],
    "Angaben der Veranstalter: Genitivattribut (wessen Angaben?).",
  ],
  [
    "Die Experten behaupten, viele Jugendliche ___ zu wenig Schlaf. (haben)",
    "hätten",
    ["haben", "habe", "hatten"],
    "Konjunktiv I (sie haben) = Indikativ → Konjunktiv II: sie hätten.",
  ],
  [
    "Sie sagte, sie ___ gestern beim Arzt gewesen.",
    "sei",
    ["ist", "war", "seien"],
    "Vergangenheit in der indirekten Rede: sei/habe + Partizip II.",
  ],
  [
    "___ neuen Studie zufolge trinken die Deutschen weniger Kaffee.",
    "Einer",
    ["Eine", "Einen", "Eines"],
    "zufolge + Dativ: einer Studie zufolge.",
  ],
  [
    "Die Professorin meint: „Lesen ist die beste Übung.“",
    "Laut der Professorin ist Lesen die beste Übung.",
    [
      "Laut die Professorin ist Lesen die beste Übung.",
      "Der Professorin laut ist Lesen die beste Übung.",
      "Laut der Professorin Lesen ist die beste Übung.",
    ],
    "laut + Dativ vor dem Nomen; danach Verb auf Position 2.",
    "Gib die Aussage mit laut wieder.",
  ],
  [
    "Nach Angaben ___ steigen die Kosten. (das Ministerium)",
    "des Ministeriums",
    ["dem Ministerium", "das Ministerium", "den Ministerium"],
    "Angaben des Ministeriums: Genitivattribut.",
  ],
];

export const SUBJOBJ: readonly BankRow[] = [
  [
    "Die Angabe falscher Informationen ist nicht ratsam.",
    "Es ist nicht ratsam, falsche Informationen anzugeben.",
    [
      "Es ist nicht ratsam, falsche Informationen angeben.",
      "Es ist nicht ratsam, dass falsche Informationen anzugeben.",
      "Es ist nicht ratsam, falsche Informationen zu angeben.",
    ],
    "Das Subjekt (die Angabe) wird zum Infinitivsatz. Trennbares Verb: an-zu-geben.",
    "Welcher Subjektsatz ist richtig?",
  ],
  [
    "Viele Bewerber befürchten eine Absage.",
    "Viele Bewerber befürchten, eine Absage zu bekommen.",
    [
      "Viele Bewerber befürchten, dass sie eine Absage zu bekommen.",
      "Viele Bewerber befürchten, eine Absage bekommen zu werden.",
      "Viele Bewerber befürchten, zu eine Absage bekommen.",
    ],
    "Gleiches Subjekt → Infinitivsatz mit zu.",
    "Welcher Objektsatz ist richtig?",
  ],
  [
    "Ich erwarte eine schnelle Antwort.",
    "Ich erwarte, dass man mir schnell antwortet.",
    [
      "Ich erwarte, mir schnell zu antworten.",
      "Ich erwarte, dass mir schnell antworten.",
      "Ich erwarte, schnell geantwortet zu haben.",
    ],
    "Verschiedene Subjekte (ich ≠ man) → dass-Satz, kein Infinitivsatz.",
    "Welcher Objektsatz ist richtig?",
  ],
  [
    "Die Kritik des Chefs hat sie gekränkt.",
    "Dass der Chef sie kritisiert hat, hat sie gekränkt.",
    [
      "Dass der Chef hat sie kritisiert, hat sie gekränkt.",
      "Dass sie den Chef kritisiert hat, hat sie gekränkt.",
      "Den Chef zu kritisieren, hat sie gekränkt.",
    ],
    "Der Genitiv (des Chefs) wird zum Subjekt des dass-Satzes. Verb am Ende.",
    "Welcher Subjektsatz ist richtig?",
  ],
  [
    "Er fürchtet die Kritik der Kollegen.",
    "Er fürchtet, von den Kollegen kritisiert zu werden.",
    [
      "Er fürchtet, die Kollegen zu kritisieren.",
      "Er fürchtet, von den Kollegen zu kritisieren.",
      "Er fürchtet, dass von den Kollegen kritisiert zu werden.",
    ],
    "Er wird kritisiert → Passiv. Infinitiv Passiv: Partizip II + zu werden.",
    "Welcher Objektsatz ist richtig?",
  ],
  [
    "Die Teilnahme am Kurs ist Pflicht.",
    "Es ist Pflicht, am Kurs teilzunehmen.",
    [
      "Es ist Pflicht, am Kurs zu teilnehmen.",
      "Es ist Pflicht, am Kurs teilnehmen.",
      "Es ist Pflicht, dass am Kurs teilzunehmen.",
    ],
    "Trennbares Verb: teil-zu-nehmen.",
    "Welcher Subjektsatz ist richtig?",
  ],
  [
    "Die Pünktlichkeit der Mitarbeiter ist dem Chef wichtig.",
    "Dem Chef ist wichtig, dass die Mitarbeiter pünktlich sind.",
    [
      "Dem Chef ist wichtig, pünktlich zu sein.",
      "Dem Chef ist wichtig, dass die Mitarbeiter sind pünktlich.",
      "Dem Chef ist wichtig, die Mitarbeiter pünktlich sind.",
    ],
    "Das Subjekt des Nebensatzes (die Mitarbeiter) ist nicht der Chef → dass-Satz.",
    "Welcher Subjektsatz ist richtig?",
  ],
  [
    "Sie bestreitet den Diebstahl des Geldes.",
    "Sie bestreitet, das Geld gestohlen zu haben.",
    [
      "Sie bestreitet, das Geld gestohlen zu sein.",
      "Sie bestreitet, dass das Geld gestohlen zu haben.",
      "Sie bestreitet, das Geld zu gestohlen haben.",
    ],
    "Vergangenheit → Infinitiv Perfekt: Partizip II + zu haben.",
    "Welcher Objektsatz ist richtig?",
  ],
  [
    "Ihm ist es wichtig, ___. (Er wird respektiert.)",
    "respektiert zu werden",
    ["zu respektiert werden", "respektiert werden zu", "zu respektieren"],
    "Infinitiv Passiv Präsens: Partizip II + zu werden.",
  ],
];

export const WEITERF: readonly BankRow[] = [
  [
    "Er hat die Prüfung mit 1,0 bestanden, ___ alle überrascht hat.",
    "was",
    ["das", "welches", "worüber"],
    "was bezieht sich auf die ganze Aussage des Hauptsatzes.",
  ],
  [
    "Ich werde bei der Arbeit ständig unterbrochen, ___ ich mich sehr ärgere.",
    "worüber",
    ["was", "darüber", "über das"],
    "sich ärgern über → wo(r) + über = worüber.",
  ],
  [
    "Der Zug fiel aus, ___ ich zu spät zur Arbeit kam.",
    "weshalb",
    ["was", "worüber", "womit"],
    "weshalb / weswegen = und deshalb.",
  ],
  [
    "Sie hat mir beim Umzug geholfen, ___ ich ihr sehr dankbar bin.",
    "wofür",
    ["was", "wovon", "woran"],
    "dankbar sein für → wofür.",
  ],
  [
    "Er kam zwei Stunden zu spät, ___ niemand verstehen konnte.",
    "was",
    ["worauf", "womit", "das"],
    "verstehen + Akkusativ → was (bezieht sich auf den ganzen Satz).",
  ],
  [
    "Die Firma hat 50 neue Stellen geschaffen, ___ sich viele in der Region freuen.",
    "worüber",
    ["was", "wofür", "woran"],
    "sich freuen über → worüber.",
  ],
  [
    "Multitasking kostet viel Energie, ___ man es möglichst vermeiden sollte.",
    "weswegen",
    ["was", "worüber", "womit"],
    "weswegen leitet eine Folge ein.",
  ],
  [
    "Das ist das Buch, ___ ich dir empfohlen habe.",
    "das",
    ["was", "wo", "worüber"],
    "Hier bezieht sich das Pronomen auf ein Nomen (das Buch) → normaler Relativsatz mit das.",
  ],
  [
    "Alles, ___ er sagt, klingt logisch.",
    "was",
    ["das", "welches", "worüber"],
    "Nach alles, nichts, etwas, das steht was.",
  ],
  [
    "Er hat sich nicht entschuldigt, ___ ich mich sehr gewundert habe.",
    "worüber",
    ["was", "wofür", "womit"],
    "sich wundern über → worüber.",
  ],
  [
    "Sie lernt jeden Tag Vokabeln, ___ man an ihren Noten deutlich sieht.",
    "was",
    ["das", "worüber", "weshalb"],
    "was greift die ganze Aussage auf (man sieht es).",
  ],
];

export const NVTK: readonly BankRow[] = [
  [
    "Seit der Gründung der Firma ist viel passiert.",
    "Seitdem die Firma gegründet wurde, ist viel passiert.",
    [
      "Seit die Firma gründete, ist viel passiert.",
      "Seitdem die Firma gegründet hat, ist viel passiert.",
      "Bevor die Firma gegründet wurde, ist viel passiert.",
    ],
    "seit + Dat. → seit(dem) + Nebensatz. Die Firma wird gegründet → Passiv.",
    "Welche Verbalform passt?",
  ],
  [
    "Nach dem Ende des Krieges stieg die Bevölkerung schnell an.",
    "Nachdem der Krieg zu Ende gegangen war, stieg die Bevölkerung schnell an.",
    [
      "Nachdem der Krieg zu Ende geht, stieg die Bevölkerung schnell an.",
      "Bevor der Krieg zu Ende ging, stieg die Bevölkerung schnell an.",
      "Als der Krieg zu Ende gehen wird, stieg die Bevölkerung schnell an.",
    ],
    "nach + Dat. → nachdem + Plusquamperfekt (Hauptsatz im Präteritum).",
    "Welche Verbalform passt?",
  ],
  [
    "Beim Aufräumen habe ich alte Fotos gefunden.",
    "Als ich aufräumte, habe ich alte Fotos gefunden.",
    [
      "Bevor ich aufräumte, habe ich alte Fotos gefunden.",
      "Nachdem ich aufräume, habe ich alte Fotos gefunden.",
      "Seit ich aufräume, habe ich alte Fotos gefunden.",
    ],
    "bei + Dat. → als (einmalig, Vergangenheit) / wenn / während.",
    "Welche Verbalform passt?",
  ],
  [
    "Bevor die Krise begann, waren die Zahlen stabil.",
    "Vor Beginn der Krise waren die Zahlen stabil.",
    [
      "Vor dem Beginn die Krise waren die Zahlen stabil.",
      "Nach Beginn der Krise waren die Zahlen stabil.",
      "Bei Beginn die Krise waren die Zahlen stabil.",
    ],
    "bevor → vor + Dativ.",
    "Welche Nominalform passt?",
  ],
  [
    "Bis die Ergebnisse veröffentlicht werden, dauert es noch.",
    "Bis zur Veröffentlichung der Ergebnisse dauert es noch.",
    [
      "Bis die Veröffentlichung der Ergebnisse dauert es noch.",
      "Bis zu der Veröffentlichung die Ergebnisse dauert es noch.",
      "Seit der Veröffentlichung der Ergebnisse dauert es noch.",
    ],
    "bis → bis zu + Dativ (bis zur, bis zum).",
    "Welche Nominalform passt?",
  ],
  [
    "Während man Kohle förderte, wurde unter Tage schwer gearbeitet.",
    "Während der Kohleförderung wurde unter Tage schwer gearbeitet.",
    [
      "Während die Kohleförderung wurde unter Tage schwer gearbeitet.",
      "Während dem Kohleförderung wurde unter Tage schwer gearbeitet.",
      "Nach der Kohleförderung wurde unter Tage schwer gearbeitet.",
    ],
    "während (Konnektor) → während + Genitiv.",
    "Welche Nominalform passt?",
  ],
  [
    "Weil die Konkurrenz stark ist, müssen die Kosten sinken.",
    "Wegen der starken Konkurrenz müssen die Kosten sinken.",
    [
      "Wegen die starke Konkurrenz müssen die Kosten sinken.",
      "Trotz der starken Konkurrenz müssen die Kosten sinken.",
      "Durch die stark Konkurrenz müssen die Kosten sinken.",
    ],
    "weil/da → wegen / aufgrund + Genitiv.",
    "Welche Nominalform passt?",
  ],
  [
    "Aufgrund steigender Kosten erhöhen viele Firmen die Preise.",
    "Weil die Kosten steigen, erhöhen viele Firmen die Preise.",
    [
      "Obwohl die Kosten steigen, erhöhen viele Firmen die Preise.",
      "Indem die Kosten steigen, erhöhen viele Firmen die Preise.",
      "Damit die Kosten steigen, erhöhen viele Firmen die Preise.",
    ],
    "aufgrund + Gen. → weil / da.",
    "Welche Verbalform passt?",
  ],
  [
    "Indem man Produktionsstätten verlagert, spart man Kosten.",
    "Durch die Verlagerung von Produktionsstätten spart man Kosten.",
    [
      "Durch die Verlagerung die Produktionsstätten spart man Kosten.",
      "Trotz der Verlagerung von Produktionsstätten spart man Kosten.",
      "Durch der Verlagerung von Produktionsstätten spart man Kosten.",
    ],
    "indem → durch + Akkusativ. Akkusativ ohne Artikel → von + Dativ.",
    "Welche Nominalform passt?",
  ],
  [
    "Durch regelmäßiges Training verbessert sich die Ausdauer.",
    "Dadurch, dass man regelmäßig trainiert, verbessert sich die Ausdauer.",
    [
      "Dadurch, man trainiert regelmäßig, verbessert sich die Ausdauer.",
      "Damit man regelmäßig trainiert, verbessert sich die Ausdauer.",
      "Obwohl man regelmäßig trainiert, verbessert sich die Ausdauer.",
    ],
    "durch + Akk. → indem / dadurch, dass.",
    "Welche Verbalform passt?",
  ],
  [
    "Nachdem er die Schule abgeschlossen hatte, reiste er durch Asien.",
    "Nach dem Schulabschluss reiste er durch Asien.",
    [
      "Nach der Schulabschluss reiste er durch Asien.",
      "Vor dem Schulabschluss reiste er durch Asien.",
      "Seit dem Schulabschluss reiste er durch Asien.",
    ],
    "nachdem → nach + Dativ.",
    "Welche Nominalform passt?",
  ],
  [
    "Wegen der hohen Nachfrage sind die Tickets ausverkauft.",
    "Da die Nachfrage hoch ist, sind die Tickets ausverkauft.",
    [
      "Obwohl die Nachfrage hoch ist, sind die Tickets ausverkauft.",
      "Da die Nachfrage ist hoch, sind die Tickets ausverkauft.",
      "Indem die Nachfrage hoch ist, sind die Tickets ausverkauft.",
    ],
    "wegen + Gen. → da / weil + Verb am Ende.",
    "Welche Verbalform passt?",
  ],
];

export const NVKF: readonly BankRow[] = [
  [
    "Obwohl sie sehr motiviert war, gab sie nach zwei Wochen auf.",
    "Trotz ihrer großen Motivation gab sie nach zwei Wochen auf.",
    [
      "Trotz ihre große Motivation gab sie nach zwei Wochen auf.",
      "Wegen ihrer großen Motivation gab sie nach zwei Wochen auf.",
      "Trotz ihrer großen Motivation sie gab nach zwei Wochen auf.",
    ],
    "obwohl → trotz + Genitiv.",
    "Welche Nominalform passt?",
  ],
  [
    "Trotz intensiver Vorbereitung fiel er durch.",
    "Obwohl er sich intensiv vorbereitet hatte, fiel er durch.",
    [
      "Obwohl er hatte sich intensiv vorbereitet, fiel er durch.",
      "Weil er sich intensiv vorbereitet hatte, fiel er durch.",
      "Trotzdem er sich intensiv vorbereitet hatte, fiel er durch.",
    ],
    "trotz → obwohl + Verb am Ende. „trotzdem“ ist kein Nebensatz-Konnektor (nur umgangssprachlich).",
    "Welche Verbalform passt?",
  ],
  [
    "Er ist zwar erfahren, ___ er macht oft Flüchtigkeitsfehler.",
    "aber",
    ["trotzdem", "obwohl", "dennoch"],
    "zwar …, aber: Nach aber bleibt die normale Wortstellung (er macht).",
  ],
  [
    "Sie hatte Fieber. ___ ging sie zur Arbeit.",
    "Trotzdem",
    ["Obwohl", "Trotz", "Zwar"],
    "trotzdem / dennoch: Hauptsatz mit Inversion.",
  ],
  [
    "Um die Qualität zu sichern, prüfen wir jedes Teil.",
    "Zur Sicherung der Qualität prüfen wir jedes Teil.",
    [
      "Zur Sicherung die Qualität prüfen wir jedes Teil.",
      "Zum Sicherung der Qualität prüfen wir jedes Teil.",
      "Trotz der Sicherung der Qualität prüfen wir jedes Teil.",
    ],
    "um … zu / damit → zu + Dativ (die Sicherung → zur).",
    "Welche Nominalform passt?",
  ],
  [
    "Für eine bessere Planung brauchen wir Ihre Daten.",
    "Damit wir besser planen können, brauchen wir Ihre Daten.",
    [
      "Um wir besser planen zu können, brauchen wir Ihre Daten.",
      "Damit wir besser planen können, wir brauchen Ihre Daten.",
      "Obwohl wir besser planen können, brauchen wir Ihre Daten.",
    ],
    "für + Akk. → damit / um … zu.",
    "Welche Verbalform passt?",
  ],
  [
    "Damit die Umwelt geschützt wird, sollten wir weniger fliegen.",
    "Zum Schutz der Umwelt sollten wir weniger fliegen.",
    [
      "Zum Schutz die Umwelt sollten wir weniger fliegen.",
      "Zur Schutz der Umwelt sollten wir weniger fliegen.",
      "Trotz des Schutzes der Umwelt sollten wir weniger fliegen.",
    ],
    "der Schutz → zum Schutz (zu + dem).",
    "Welche Nominalform passt?",
  ],
  [
    "Wenn es regnet, fällt das Fest aus.",
    "Bei Regen fällt das Fest aus.",
    ["Mit Regen fällt das Fest aus.", "Ohne Regen fällt das Fest aus.", "Bei Regnen fällt das Fest aus."],
    "wenn / falls / sofern → bei + Dativ.",
    "Welche Nominalform passt?",
  ],
  [
    "Ohne Ihre Unterschrift ist der Vertrag ungültig.",
    "Wenn Sie nicht unterschreiben, ist der Vertrag ungültig.",
    [
      "Wenn Sie unterschreiben, ist der Vertrag ungültig.",
      "Obwohl Sie nicht unterschreiben, ist der Vertrag ungültig.",
      "Wenn Sie nicht unterschreiben, der Vertrag ist ungültig.",
    ],
    "ohne + Akk. → wenn … nicht.",
    "Welche Verbalform passt?",
  ],
  [
    "Falls Sie Fragen haben, wenden Sie sich an die Rezeption.",
    "Bei Fragen wenden Sie sich an die Rezeption.",
    [
      "Trotz Fragen wenden Sie sich an die Rezeption.",
      "Ohne Fragen wenden Sie sich an die Rezeption.",
      "Bei der Fragen wenden Sie sich an die Rezeption.",
    ],
    "falls → bei + Dativ.",
    "Welche Nominalform passt?",
  ],
  [
    "Wenn die Kontrollen nicht verschärft werden, steigt das Risiko.",
    "Ohne Verschärfung der Kontrollen steigt das Risiko.",
    [
      "Bei Verschärfung der Kontrollen steigt das Risiko.",
      "Ohne Verschärfung die Kontrollen steigt das Risiko.",
      "Trotz Verschärfung der Kontrollen steigt das Risiko.",
    ],
    "wenn … nicht → ohne + Akkusativ.",
    "Welche Nominalform passt?",
  ],
  [
    "Für eine bessere Aussprache sollte man laut lesen.",
    "Um seine Aussprache zu verbessern, sollte man laut lesen.",
    [
      "Um seine Aussprache verbessern, sollte man laut lesen.",
      "Damit seine Aussprache zu verbessern, sollte man laut lesen.",
      "Obwohl man seine Aussprache verbessert, sollte man laut lesen.",
    ],
    "für + Akk. → um … zu (gleiches Subjekt).",
    "Welche Verbalform passt?",
  ],
];

export const NVPE: readonly BankRow[] = [
  [
    "Ich freue mich auf deinen Besuch.",
    "Ich freue mich darauf, dass du mich besuchst.",
    [
      "Ich freue mich darauf, dich zu besuchen.",
      "Ich freue mich darüber, dass du mich besuchst morgen.",
      "Ich freue mich, darauf dass du mich besuchst.",
    ],
    "Die Präposition wird zum Präpositionaladverb im Hauptsatz (darauf). Verschiedene Subjekte → dass-Satz.",
    "Welche Verbalform passt?",
  ],
  [
    "Sie hat sich über die Kritik geärgert.",
    "Sie hat sich darüber geärgert, dass man sie kritisiert hat.",
    [
      "Sie hat sich darüber geärgert, sie zu kritisieren.",
      "Sie hat sich darauf geärgert, dass man sie kritisiert hat.",
      "Sie hat sich darüber geärgert, dass man hat sie kritisiert.",
    ],
    "sich ärgern über → darüber, dass …",
    "Welche Verbalform passt?",
  ],
  [
    "Viele Firmen setzen künstliche Intelligenz ___ ein, Kosten zu sparen.",
    "dafür",
    ["darum", "damit", "darauf"],
    "etwas für etwas einsetzen → dafür + Infinitivsatz.",
  ],
  ["Ich habe mich ___ gewöhnt, früh aufzustehen.", "daran", ["darauf", "dafür", "damit"], "sich gewöhnen an → daran."],
  [
    "Wir haben uns ___ geeinigt, das Projekt zu verschieben.",
    "darauf",
    ["daran", "dafür", "damit"],
    "sich einigen auf → darauf.",
  ],
  ["Sie zweifelt ___, dass das Projekt Erfolg hat.", "daran", ["darüber", "davon", "darauf"], "zweifeln an → daran."],
  ["Es kommt ___ an, wie man es formuliert.", "darauf", ["daran", "dafür", "davon"], "ankommen auf → darauf."],
  [
    "Er hat sich ___ beschwert, dass das Zimmer schmutzig war.",
    "darüber",
    ["darauf", "daran", "dafür"],
    "sich beschweren über → darüber.",
  ],
  [
    "Wir warten darauf, dass der Vertrag unterschrieben wird.",
    "Wir warten auf die Unterzeichnung des Vertrags.",
    [
      "Wir warten darauf die Unterzeichnung des Vertrags.",
      "Wir warten auf die Unterzeichnung der Vertrag.",
      "Wir warten für die Unterzeichnung des Vertrags.",
    ],
    "dass-Satz → Präposition + Nomen (warten auf + Akk.).",
    "Welche Nominalform passt?",
  ],
  ["Der Erfolg hängt ___ ab, ob alle mitmachen.", "davon", ["daran", "darauf", "dafür"], "abhängen von → davon."],
  [
    "Sie interessiert sich sehr ___, wie Sprachen entstehen.",
    "dafür",
    ["daran", "darauf", "darüber"],
    "sich interessieren für → dafür. Bei vielen Verben darf man es auch weglassen.",
  ],
];

export const ZUALS: readonly BankRow[] = [
  [
    "Das Wasser ist zu kalt, ___ darin zu schwimmen.",
    "um",
    ["als dass", "damit", "sodass"],
    "zu + Adjektiv …, um … zu + Infinitiv (gleiches Subjekt).",
  ],
  [
    "Er ist viel zu müde, als dass er noch Auto fahren ___.",
    "könnte",
    ["kann", "konnte", "können"],
    "Nach als dass steht der Konjunktiv II.",
  ],
  [
    "Die Aufgabe ist zu schwer, ___ ich sie allein lösen könnte.",
    "als dass",
    ["um", "sodass", "damit"],
    "Konjunktiv II im Nebensatz → als dass.",
  ],
  [
    "Das Buch ist so langweilig, dass niemand es zu Ende liest.",
    "Das Buch ist zu langweilig, als dass es jemand zu Ende lesen würde.",
    [
      "Das Buch ist zu langweilig, als dass niemand es zu Ende liest.",
      "Das Buch ist zu langweilig, um es niemand zu Ende zu lesen.",
      "Das Buch ist so langweilig, um es zu Ende zu lesen.",
    ],
    "zu …, als dass enthält die Verneinung schon. Im Nebensatz steht keine zweite Negation.",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "Persönliche Daten sind zu wichtig, um sie bedenkenlos ins Netz zu ___.",
    "stellen",
    ["stellt", "gestellt", "gestellt haben"],
    "um … zu + Infinitiv am Ende.",
  ],
  [
    "Die Wohnung ist ___ teuer, als dass wir sie mieten könnten.",
    "zu",
    ["so", "sehr", "viel"],
    "Der Hauptsatz enthält zu vor dem Adjektiv.",
  ],
  ["Es ist schon zu spät, um noch etwas ___ ändern.", "zu", ["um", "als", "damit"], "um … zu + Infinitiv."],
  [
    "„Er ist zu jung, um das zu verstehen.“",
    "Er versteht es nicht, weil er so jung ist.",
    ["Er versteht es, obwohl er jung ist.", "Er ist jung, damit er es versteht.", "Er versteht es, weil er jung ist."],
    "Negative Folge: Etwas passiert nicht, weil eine Eigenschaft zu stark ist.",
    "Was bedeutet der Satz?",
  ],
  [
    "Der Vortrag war zu kompliziert, als dass die Zuhörer ihm hätten folgen ___.",
    "können",
    ["konnten", "gekonnt", "könnten"],
    "Vergangenheit: hätte + Infinitiv + Modalverb im Infinitiv.",
  ],
  [
    "Der Koffer ist so schwer, dass ich ihn nicht tragen kann.",
    "Der Koffer ist zu schwer, als dass ich ihn tragen könnte.",
    [
      "Der Koffer ist zu schwer, als dass ich ihn nicht tragen könnte.",
      "Der Koffer ist zu schwer, um ich ihn zu tragen.",
      "Der Koffer ist zu schwer, dass ich ihn tragen kann.",
    ],
    "so …, dass … nicht = zu …, als dass + Konjunktiv II (ohne nicht).",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "Sie hat zu wenig Zeit, ___ sich um alles selbst zu kümmern.",
    "um",
    ["als dass", "sodass", "damit"],
    "Gleiches Subjekt, Infinitiv mit zu → um.",
  ],
  [
    "Das Zimmer ist zu klein, ___ wir alle darin schlafen könnten.",
    "als dass",
    ["um", "damit", "sodass"],
    "Anderes Subjekt (wir) und Konjunktiv II → als dass.",
  ],
];

export const INFZ: readonly BankRow[] = [
  [
    "Viele Teilnehmer berichten, dass sie sehr zufrieden gewesen sind.",
    "Viele Teilnehmer berichten, sehr zufrieden gewesen zu sein.",
    [
      "Viele Teilnehmer berichten, sehr zufrieden zu sein gewesen.",
      "Viele Teilnehmer berichten, sehr zufrieden gewesen zu haben.",
      "Viele Teilnehmer berichten, sehr zufrieden zu gewesen sein.",
    ],
    "Vergangenheit → Infinitiv Perfekt: Partizip II + zu sein/haben.",
    "Welcher Infinitivsatz ist richtig?",
  ],
  [
    "Es ist wichtig, dass man gut informiert wird.",
    "Es ist wichtig, gut informiert zu werden.",
    [
      "Es ist wichtig, gut zu informiert werden.",
      "Es ist wichtig, gut informiert werden zu.",
      "Es ist wichtig, gut informiert zu haben.",
    ],
    "Passiv Präsens → Partizip II + zu werden.",
    "Welcher Infinitivsatz ist richtig?",
  ],
  [
    "Er behauptet, dass er die E-Mail nie bekommen hat.",
    "Er behauptet, die E-Mail nie bekommen zu haben.",
    [
      "Er behauptet, die E-Mail nie zu bekommen haben.",
      "Er behauptet, die E-Mail nie bekommen zu sein.",
      "Er behauptet, die E-Mail nie bekommen gehabt zu haben.",
    ],
    "Aktiv Vergangenheit → Partizip II + zu haben.",
    "Welcher Infinitivsatz ist richtig?",
  ],
  [
    "Sie erinnert sich, dass sie als Kind oft getröstet worden ist.",
    "Sie erinnert sich, als Kind oft getröstet worden zu sein.",
    [
      "Sie erinnert sich, als Kind oft getröstet zu werden worden.",
      "Sie erinnert sich, als Kind oft getröstet worden zu haben.",
      "Sie erinnert sich, als Kind oft getröstet geworden zu sein.",
    ],
    "Passiv Vergangenheit → Partizip II + worden zu sein.",
    "Welcher Infinitivsatz ist richtig?",
  ],
  [
    "Ich bin froh, dass ich die Prüfung bestanden habe.",
    "Ich bin froh, die Prüfung bestanden zu haben.",
    [
      "Ich bin froh, die Prüfung zu bestanden haben.",
      "Ich bin froh, die Prüfung bestanden zu sein.",
      "Ich bin froh, die Prüfung zu bestehen haben.",
    ],
    "Infinitiv Perfekt Aktiv: Partizip II + zu haben.",
    "Welcher Infinitivsatz ist richtig?",
  ],
  [
    "Er freut sich, dass er eingeladen worden ist.",
    "Er freut sich, eingeladen worden zu sein.",
    [
      "Er freut sich, eingeladen zu werden sein.",
      "Er freut sich, eingeladen worden zu haben.",
      "Er freut sich, zu eingeladen worden sein.",
    ],
    "Infinitiv Perfekt Passiv: Partizip II + worden zu sein.",
    "Welcher Infinitivsatz ist richtig?",
  ],
  [
    "Sie hofft, bald befördert zu ___.",
    "werden",
    ["sein", "haben", "worden"],
    "Passiv Präsens (Zukunft): befördert zu werden.",
  ],
  [
    "Ich bedaure, so spät gekommen zu ___.",
    "sein",
    ["haben", "werden", "worden"],
    "kommen bildet das Perfekt mit sein → gekommen zu sein.",
  ],
  [
    "Die Chefin hofft, dass die Mitarbeiter pünktlich kommen.",
    "Ein Infinitivsatz ist hier nicht möglich.",
    [
      "Die Chefin hofft, pünktlich zu kommen.",
      "Die Chefin hofft, die Mitarbeiter pünktlich zu kommen.",
      "Die Chefin hofft, pünktlich gekommen zu sein.",
    ],
    "Infinitivsatz nur, wenn das Subjekt des dass-Satzes im Hauptsatz vorkommt oder man ist. Hier: Chefin ≠ Mitarbeiter.",
    "Kann man einen Infinitivsatz bilden?",
  ],
  [
    "Der Arzt bestätigt, dass er helfen kann.",
    "Der Arzt bestätigt, helfen zu können.",
    [
      "Der Arzt bestätigt, zu helfen können.",
      "Der Arzt bestätigt, helfen können zu.",
      "Der Arzt bestätigt, geholfen zu können.",
    ],
    "Mit Modalverb im Präsens: Infinitiv + zu + Modalverb.",
    "Welcher Infinitivsatz ist richtig?",
  ],
  [
    "Die Kinder wünschen sich, ernst genommen zu ___.",
    "werden",
    ["sein", "haben", "worden"],
    "Passiv Präsens: Partizip II + zu werden.",
  ],
];

export const PASSC1: readonly BankRow[] = [
  [
    "___ wurde letzte Nacht in drei Wohnungen eingebrochen.",
    "Es",
    ["Man", "Er", "Sie"],
    "Passiv ohne Subjekt: es steht als Platzhalter auf Position 1.",
  ],
  [
    "In drei Wohnungen ___ letzte Nacht eingebrochen.",
    "wurde",
    ["wurde es", "wurden", "ist"],
    "Steht etwas anderes auf Position 1, fällt es weg.",
  ],
  [
    "Die Nachbarn haben bemerkt, dass …",
    "… eingebrochen wurde.",
    ["… es eingebrochen wurde.", "… wurde eingebrochen.", "… es wurde eingebrochen."],
    "Im Nebensatz steht kein es.",
    "Wie geht der Nebensatz richtig weiter?",
  ],
  [
    "Der Täter hat schnell gefasst werden ___.",
    "können",
    ["gekonnt", "konnte", "könnte"],
    "Perfekt Passiv mit Modalverb: haben + Partizip II + werden + Modalverb im Infinitiv.",
  ],
  [
    "Die Zeitung schrieb, dass …",
    "… der Täter schnell hat gefasst werden können.",
    [
      "… der Täter schnell gefasst werden können hat.",
      "… der Täter schnell gefasst hat werden können.",
      "… der Täter hat schnell gefasst werden können.",
    ],
    "Bei drei Verben am Ende steht hat vor dem Partizip II.",
    "Wie geht der Nebensatz richtig weiter?",
  ],
  [
    "Der Antrag ___ bis Montag eingereicht werden.",
    "musste",
    ["wurde", "hatte", "worden"],
    "Präteritum Passiv mit Modalverb: Modalverb im Präteritum + Partizip II + werden.",
  ],
  [
    "Das Problem hätte viel früher erkannt werden ___.",
    "müssen",
    ["gemusst", "musste", "worden"],
    "Konjunktiv II Vergangenheit: hätte + Partizip II + werden + Modalverb.",
  ],
  [
    "Im Restaurant wird nicht geraucht.",
    "Es wird im Restaurant nicht geraucht.",
    [
      "Im Restaurant es wird nicht geraucht.",
      "Es im Restaurant wird nicht geraucht.",
      "Im Restaurant wird es nicht geraucht.",
    ],
    "es nur auf Position 1, nie im Mittelfeld.",
    "Welche Variante ist auch richtig?",
  ],
  [
    "Am Wochenende ___ viel gefeiert.",
    "wird",
    ["werden", "ist", "wird es"],
    "Unpersönliches Passiv: Verb immer in der 3. Person Singular.",
  ],
  [
    "Der Unfall hätte leicht vermieden ___ können.",
    "werden",
    ["worden", "geworden", "sein"],
    "Passiv-Infinitiv: Partizip II + werden.",
  ],
];

export const MODPART: readonly BankRow[] = [
  [
    "die Hinweise, die beachtet werden müssen",
    "die zu beachtenden Hinweise",
    ["die beachtenden Hinweise", "die zu beachteten Hinweise", "die zu beachtende Hinweise"],
    "zu + Partizip I + Adjektivendung. Bedeutung: muss/soll beachtet werden.",
    "Welches modale Partizip passt?",
  ],
  [
    "ein Problem, das gelöst werden kann",
    "ein zu lösendes Problem",
    ["ein lösendes Problem", "ein zu gelöstes Problem", "ein zu lösende Problem"],
    "Bedeutung: kann gelöst werden. Endung nach ein (neutral, Nominativ): -es.",
    "Welches modale Partizip passt?",
  ],
  [
    "eine Frist, die nicht überschritten werden darf",
    "eine nicht zu überschreitende Frist",
    ["eine zu nicht überschreitende Frist", "eine nicht überschreitende Frist", "eine nicht zu überschrittene Frist"],
    "nicht steht vor zu. Bedeutung: darf nicht.",
    "Welches modale Partizip passt?",
  ],
  [
    "die bis Freitag einzureichenden Unterlagen",
    "die Unterlagen, die bis Freitag eingereicht werden müssen",
    [
      "die Unterlagen, die bis Freitag eingereicht haben",
      "die Unterlagen, die bis Freitag einreichen",
      "die Unterlagen, die bis Freitag eingereicht worden sind",
    ],
    "Modales Partizip = Relativsatz im Passiv mit Modalverb. Trennbar: ein-zu-reichend.",
    "Was bedeutet die Wortgruppe?",
  ],
  [
    "Das ist eine kaum zu ___ Leistung. (überbieten)",
    "überbietende",
    ["überbietend", "überboten", "überbietenden"],
    "eine … Leistung: Nominativ feminin nach eine → -e.",
  ],
  [
    "Wir müssen die ___ Kosten genau kalkulieren. (zu erwarten)",
    "zu erwartenden",
    ["zu erwartende", "erwartenden", "zu erwarteten"],
    "die … Kosten: Akkusativ Plural nach die → -en.",
  ],
  [
    "Bitte geben Sie die ___ Formulare an der Rezeption ab. (ausfüllen, muss)",
    "auszufüllenden",
    ["zu ausfüllenden", "ausfüllenden", "auszufüllende"],
    "Trennbare Verben: zu steht nach dem Präfix (aus-zu-füllend).",
  ],
  [
    "ein Fehler, der nicht übersehen werden kann",
    "ein nicht zu übersehender Fehler",
    ["ein nicht zu übersehende Fehler", "ein zu nicht übersehender Fehler", "ein nicht übersehender Fehler"],
    "ein … Fehler: Nominativ maskulin nach ein → -er.",
    "Welches modale Partizip passt?",
  ],
  [
    "„Die zu prüfenden Anträge liegen auf dem Tisch.“",
    "Die Anträge müssen noch geprüft werden.",
    ["Die Anträge sind schon geprüft.", "Die Anträge prüfen etwas.", "Die Anträge werden gerade geprüft."],
    "Das modale Partizip drückt Notwendigkeit aus (müssen/sollen).",
    "Was bedeutet der Satz?",
  ],
  [
    "Das Projekt hat ein nicht zu ___ Risiko. (unterschätzen)",
    "unterschätzendes",
    ["unterschätzende", "unterschätzenden", "unterschätztes"],
    "ein … Risiko: Akkusativ neutral nach ein → -es.",
  ],
];

export const MODC1: readonly BankRow[] = [
  [
    "Man sagt, dass er sehr reich ist.",
    "Er soll sehr reich sein.",
    ["Er will sehr reich sein.", "Er muss sehr reich sein.", "Er soll sehr reich gewesen sein."],
    "sollen = man sagt / man liest (fremde Behauptung).",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "Er behauptet, dass er den Unfall gesehen hat.",
    "Er will den Unfall gesehen haben.",
    ["Er soll den Unfall gesehen haben.", "Er will den Unfall sehen.", "Er hat den Unfall sehen wollen."],
    "wollen = er behauptet es selbst. Vergangenheit: Modalverb + Partizip II + haben/sein.",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "In der Zeitung stand, dass das Museum renoviert worden ist.",
    "Das Museum soll renoviert worden sein.",
    [
      "Das Museum soll renoviert sein worden.",
      "Das Museum will renoviert worden sein.",
      "Das Museum hat renoviert werden sollen.",
    ],
    "Passiv Vergangenheit subjektiv: sollen + Partizip II + worden sein.",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "Ich bin mir sicher, dass er den Termin vergessen hat.",
    "Er muss den Termin vergessen haben.",
    ["Er musste den Termin vergessen.", "Er dürfte den Termin vergessen haben.", "Er soll den Termin vergessen haben."],
    "müssen = fast sicher. „Er musste …“ wäre objektiv (Pflicht).",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "Wahrscheinlich ist sie schon zu Hause.",
    "Sie dürfte schon zu Hause sein.",
    ["Sie darf schon zu Hause sein.", "Sie will schon zu Hause sein.", "Sie muss schon zu Hause gewesen sein."],
    "dürfte (Konjunktiv II) = sehr wahrscheinlich.",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "Es ist unmöglich, dass er das allein geschafft hat.",
    "Er kann das nicht allein geschafft haben.",
    [
      "Er konnte das nicht allein schaffen.",
      "Er muss das nicht allein geschafft haben.",
      "Er soll das nicht allein geschafft haben.",
    ],
    "nicht können = ausgeschlossen, unmöglich.",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "Vielleicht hat sie recht.",
    "Sie könnte recht haben.",
    ["Sie muss recht haben.", "Sie soll recht haben.", "Sie will recht haben."],
    "könnte (Konjunktiv II) = möglich, aber unsicher.",
    "Welcher Satz bedeutet dasselbe?",
  ],
  [
    "„Die Firma soll pleite sein.“",
    "Man hört oder liest, dass die Firma pleite ist.",
    [
      "Die Firma muss pleite gehen.",
      "Die Firma behauptet, pleite zu sein.",
      "Es ist sicher, dass die Firma pleite ist.",
    ],
    "sollen gibt eine fremde Information wieder, die man nicht überprüfen kann.",
    "Was bedeutet der Satz?",
  ],
  [
    "„Er will Arzt sein, aber niemand hat ihn je im Krankenhaus gesehen.“",
    "Er behauptet, Arzt zu sein.",
    ["Er möchte Arzt werden.", "Man sagt, er sei Arzt.", "Er ist sicher Arzt."],
    "Subjektives wollen: die Person behauptet etwas über sich selbst.",
    "Was bedeutet will hier?",
  ],
  [
    "Der Täter soll durch das Fenster geflohen ___.",
    "sein",
    ["haben", "werden", "gewesen"],
    "fliehen bildet das Perfekt mit sein → geflohen sein.",
  ],
  [
    "Sie muss die Nachricht schon gelesen ___.",
    "haben",
    ["sein", "werden", "gehabt"],
    "lesen bildet das Perfekt mit haben → gelesen haben.",
  ],
  [
    "„Er hat das Formular ausfüllen müssen.“",
    "Es war für ihn notwendig.",
    [
      "Ich bin sicher, dass er es ausgefüllt hat.",
      "Man sagt, er habe es ausgefüllt.",
      "Er behauptet, es ausgefüllt zu haben.",
    ],
    "haben + Infinitiv + Modalverb = objektive Bedeutung (Notwendigkeit), nicht Vermutung.",
    "Was bedeutet der Satz?",
  ],
  [
    "Welche Aussage drückt die größte Sicherheit aus?",
    "Er muss krank sein.",
    ["Er dürfte krank sein.", "Er kann krank sein.", "Er könnte krank sein."],
    "Skala: muss (fast sicher) > dürfte (wahrscheinlich) > kann (möglich) > könnte (vielleicht).",
    "Vermutung: Wie sicher?",
  ],
];

export const KONDC1: readonly BankRow[] = [
  [
    "Wenn du mehr Zeit hast, komm doch vorbei.",
    "Hast du mehr Zeit, komm doch vorbei.",
    [
      "Du hast mehr Zeit, komm doch vorbei.",
      "Hättest du mehr Zeit, komm doch vorbei.",
      "Mehr Zeit hast du, komm doch vorbei.",
    ],
    "Ohne wenn steht das konjugierte Verb auf Position 1.",
    "Welche Variante ohne wenn ist richtig?",
  ],
  [
    "___ ich das gewusst, wäre ich früher gekommen.",
    "Hätte",
    ["Wenn", "Habe", "Hatte"],
    "Irrealer Konditionalsatz ohne wenn: Hätte ich das gewusst, …",
  ],
  [
    "Sollten Sie Fragen haben, ___ Sie mich gern an.",
    "rufen",
    ["anrufen", "rufe", "gerufen"],
    "Nach dem Konditionalsatz folgt der Hauptsatz mit dem Verb zuerst.",
  ],
  [
    "Regnet es morgen, ___ wir zu Hause.",
    "bleiben",
    ["bleibt", "geblieben", "bleiben würden"],
    "Konditionalsatz ohne wenn auf Position 1 → Hauptsatz beginnt mit dem Verb (oft auch mit dann/so).",
  ],
  [
    "„Kommt der Bus nicht, nehmen wir ein Taxi.“",
    "Wenn der Bus nicht kommt, nehmen wir ein Taxi.",
    [
      "Weil der Bus nicht kommt, nehmen wir ein Taxi.",
      "Obwohl der Bus nicht kommt, nehmen wir ein Taxi.",
      "Der Bus kommt nicht, deshalb nehmen wir ein Taxi.",
    ],
    "Verb auf Position 1 + Komma + Hauptsatz = Bedingung, nicht Grund.",
    "Was bedeutet der Satz?",
  ],
  [
    "Wenn man es genau betrachtet, ist das Problem klein.",
    "Genau betrachtet ist das Problem klein.",
    [
      "Genau betrachtend ist das Problem klein.",
      "Genau zu betrachten ist das Problem klein.",
      "Genau betrachtet hat das Problem klein.",
    ],
    "Partizipialgruppe = verkürzter Konditionalsatz mit Partizip II.",
    "Welche Partizipialgruppe passt?",
  ],
  [
    "„Kurz gesagt: Das Projekt war ein Erfolg.“",
    "Wenn man es kurz sagt",
    ["Weil es kurz gesagt wurde", "Obwohl man es kurz sagt", "Nachdem man es gesagt hat"],
    "kurz gesagt = wenn man es kurz sagt.",
    "Was bedeutet „kurz gesagt“?",
  ],
  [
    "___ von den Kosten ist das Projekt eine gute Idee.",
    "Abgesehen",
    ["Ausgehend", "Verglichen", "Angenommen"],
    "abgesehen von + Dativ = wenn man … nicht berücksichtigt.",
  ],
  [
    "___ mit dem Vorjahr sind die Zahlen gestiegen.",
    "Verglichen",
    ["Abgesehen", "Angenommen", "Genau genommen"],
    "verglichen mit + Dativ.",
  ],
  [
    "___, dass alle zustimmen, können wir morgen anfangen.",
    "Angenommen",
    ["Abgesehen", "Verglichen", "Ausgehend"],
    "angenommen, dass … = wenn wir annehmen, dass …",
  ],
  [
    "___ von diesen Zahlen lässt sich ein klarer Trend erkennen.",
    "Ausgehend",
    ["Verglichen", "Angenommen", "Kurz gesagt"],
    "ausgehend von + Dativ = wenn man von … ausgeht.",
  ],
  [
    "Grob ___ wohnen hier 2000 Menschen.",
    "geschätzt",
    ["schätzend", "geschätzen", "schätzt"],
    "Feste Partizipialgruppe: grob geschätzt.",
  ],
  [
    "Wäre das Wetter besser gewesen, ___ wir gewandert.",
    "wären",
    ["hätten", "sind", "würden"],
    "wandern bildet das Perfekt mit sein → wären gewandert.",
  ],
];

export const MODALIT: readonly BankRow[] = [
  [
    "„Das Problem ist schnell zu lösen.“",
    "Das Problem kann schnell gelöst werden.",
    ["Man löst das Problem gerade.", "Das Problem hat sich gelöst.", "Das Problem löst andere Probleme."],
    "sein + zu + Infinitiv = kann (oder muss) … werden, je nach Kontext.",
    "Was bedeutet der Satz?",
  ],
  [
    "„Die Gebühr ist bis Montag zu bezahlen.“",
    "Die Gebühr muss bis Montag bezahlt werden.",
    ["Die Gebühr ist schon bezahlt.", "Die Gebühr hat bis Montag gezahlt.", "Die Gebühr bezahlt man gern."],
    "sein + zu mit Frist → muss … werden (typisch für Behördensprache).",
    "Was bedeutet der Satz?",
  ],
  [
    "„Du hast hier nichts zu sagen.“",
    "Du darfst hier nicht mitbestimmen.",
    ["Du musst hier nichts sagen.", "Du kannst hier nichts sagen, weil es laut ist.", "Du willst hier nichts sagen."],
    "nichts zu sagen haben = keine Entscheidungsmacht haben (nicht dürfen).",
    "Was bedeutet der Satz?",
  ],
  [
    "„Ich habe heute noch viel zu tun.“",
    "Ich muss heute noch viel tun.",
    ["Ich kann heute noch viel tun.", "Ich darf heute noch viel tun.", "Ich will heute noch viel tun."],
    "haben + zu + Infinitiv = müssen (aktiv).",
    "Was bedeutet der Satz?",
  ],
  [
    "„Du brauchst dich nicht zu entschuldigen.“",
    "Du musst dich nicht entschuldigen.",
    ["Du darfst dich nicht entschuldigen.", "Du sollst dich entschuldigen.", "Du kannst dich nicht entschuldigen."],
    "nicht brauchen + zu = nicht müssen.",
    "Was bedeutet der Satz?",
  ],
  [
    "„Es scheint zu regnen.“",
    "Anscheinend regnet es.",
    ["Es regnet bestimmt nicht.", "Es soll morgen regnen.", "Es hat aufgehört zu regnen."],
    "scheinen + zu = anscheinend.",
    "Was bedeutet der Satz?",
  ],
  [
    "„Das alte Haus droht einzustürzen.“",
    "Es besteht die Gefahr, dass das Haus einstürzt.",
    ["Das alte Haus wird abgerissen.", "Jemand droht, das Haus zu zerstören.", "Das alte Haus ist eingestürzt."],
    "drohen + zu = in Gefahr sein, dass etwas Negatives passiert.",
    "Was bedeutet der Satz?",
  ],
  [
    "„Sie weiß sich zu helfen.“",
    "Sie kann sich selbst helfen.",
    ["Sie weiß, wer ihr hilft.", "Sie muss sich helfen lassen.", "Sie hilft anderen gern."],
    "wissen / verstehen + zu = können (eine Fähigkeit haben).",
    "Was bedeutet der Satz?",
  ],
  ["Er scheint heute krank ___ sein.", "zu", ["um", "als", "so"], "scheinen + zu + Infinitiv."],
  [
    "Das Formular ist bis Freitag ___. (abgeben)",
    "abzugeben",
    ["zu abgeben", "abgegeben", "abgeben"],
    "sein + zu + Infinitiv; trennbar: ab-zu-geben.",
  ],
  [
    "Der Termin ___ sich nicht verschieben zu lassen.",
    "scheint",
    ["droht", "braucht", "hat"],
    "scheinen + zu: Es sieht so aus, als ob …",
  ],
  [
    "Du brauchst morgen nicht früh ___ kommen.",
    "zu",
    ["um", "so", "als"],
    "nicht brauchen + zu + Infinitiv. Umgangssprachlich fällt zu oft weg.",
  ],
  [
    "Der Plan scheint gescheitert zu ___.",
    "sein",
    ["haben", "werden", "gewesen"],
    "scheitern bildet das Perfekt mit sein → gescheitert zu sein.",
  ],
  [
    "„Das Missverständnis ist leicht aufzuklären.“",
    "Das Missverständnis lässt sich leicht aufklären.",
    [
      "Das Missverständnis ist aufgeklärt.",
      "Das Missverständnis lässt leicht aufklären.",
      "Das Missverständnis hat sich leicht aufgeklärt.",
    ],
    "sein + zu = sich lassen + Infinitiv = kann … werden.",
    "Welcher Satz bedeutet dasselbe?",
  ],
];

export const TRENN_C1: readonly BankRow[] = [
  [
    "Ich ___ in der Führerscheinprüfung leider ___.",
    "fiel … durch",
    ["durchfiel"],
    "durch|fallen (nicht bestehen) ist trennbar.",
  ],
  ["Die Expedition ___ die Wüste in zehn Tagen.", "durchquert", ["quert … durch"], "durchqueren ist immer untrennbar."],
  ["Die Kinder ___ ihre Großmutter zur Begrüßung.", "umarmen", ["armen … um"], "umarmen ist untrennbar."],
  ["Bitte ___ Sie in Leipzig in den ICE ___.", "steigen … um", ["umsteigen"], "um|steigen ist trennbar."],
  [
    "Er ___ seiner Chefin nie.",
    "widerspricht",
    ["spricht … wider"],
    "widersprechen ist untrennbar (wie widerstehen, widerlegen).",
  ],
  ["Wir ___ uns hoffentlich bald ___.", "sehen … wieder", ["wiedersehen"], "wieder|sehen ist trennbar."],
  ["Pass auf, die Milch ___ gleich ___!", "kocht … über", ["überkocht"], "über|kochen ist trennbar."],
  [
    "Er ___ den Text vor der Abgabe noch einmal.",
    "überarbeitet",
    ["arbeitet … über"],
    "überarbeiten (verbessern) ist untrennbar.",
  ],
  [
    "Die Stadt ___ die Flüchtlinge in einer Schule ___.",
    "bringt … unter",
    ["unterbringt"],
    "unter|bringen ist trennbar.",
  ],
  [
    "Wir ___ uns stundenlang über Politik.",
    "unterhalten",
    ["halten … unter"],
    "sich unterhalten (sprechen) ist untrennbar.",
  ],
  ["Man sollte die eigenen Fähigkeiten nicht ___.", "überschätzen", ["schätzen über"], "überschätzen ist untrennbar."],
  ["Sie ___ ihre alte Garage in ein Atelier ___.", "baut … um", ["umbaut"], "um|bauen (anders bauen) ist trennbar."],
];
