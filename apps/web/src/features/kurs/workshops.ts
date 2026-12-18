// Original extension lessons. Keep these separate from the scored quizzes so saved results stay comparable.
type Workshop = {
  title: string;
  focus: string;
  paragraphs: string[];
  rule: string;
  example: string;
  tasks: [question: string, model: string, reason: string][];
};

export const workshops: Partial<Record<string, Workshop>> = {
  "B2-1": {
    title: "Der Schlüssel zum Hof",
    focus: "Achte darauf, wer in der Geschichte wem hilft. Wann verändert sich die Rolle der Erzählerin?",
    paragraphs: [
      "In meiner ersten Woche in Bremen gab mir die Hausmeisterin drei Schlüssel. Einer passte zur Haustür, einer zur Wohnung. Wozu der kleine mit dem roten Band gut war, wusste ich lange nicht. Ich hätte einfach fragen können. Aber nach acht Stunden im Büro, in denen ich jedes deutsche Wort zweimal im Kopf umdrehte, wollte ich abends nur noch meine Ruhe.",
      "Im April hing am Eingang ein Zettel. Für den Hofgarten suchte man jemanden, der mittwochs gießen konnte. Ich arbeitete an diesem Tag von zu Hause aus und meldete mich. Erst da erfuhr ich, dass der kleine Schlüssel das Tor zum Hof öffnete. Beim ersten Treffen erklärte mir Herr Kaya, welche Pflanzen wenig Wasser brauchten. Als er merkte, dass ich das Wort „Gießkanne“ nicht kannte, zeichnete er eine auf die Rückseite des Zettels.",
      "Im Juli fiel Herr Kaya nach einer Operation für mehrere Wochen aus. Ausgerechnet jetzt wurden die Blätter der Tomaten gelb. Ich schickte meiner Mutter ein Foto. Sie riet mir, die Erde unter der Oberfläche zu prüfen. Sie war noch nass. Wir hatten es mit dem Gießen zu gut gemeint. Ich schrieb einen neuen Plan und hängte ihn ans Tor.",
      "Gestern klingelte die neue Nachbarin bei mir. In der Hand hielt sie einen kleinen Schlüssel mit einem roten Band. Ich holte meine Jacke. Die Tomaten wollte ich ihr gleich zeigen. Den Namen der Pflanze, die daneben wächst, kenne ich bis heute nicht.",
    ],
    rule: "In einem Aussagesatz steht das gebeugte Verb an zweiter Stelle. Zähle Satzglieder, keine Wörter. Auch eine lange Zeitangabe oder ein ganzer Nebensatz kann die erste Stelle besetzen. Dann folgt das Subjekt oft direkt auf das Verb.",
    example:
      "Ich schickte meiner Mutter ein Foto. → Im Juli schickte ich meiner Mutter ein Foto. → Als die Blätter gelb wurden, schickte ich meiner Mutter ein Foto.",
    tasks: [
      [
        "Was hat die Erzählerin am Anfang vom Fragen abgehalten?",
        "Nach der Arbeit war sie vom Sprechen auf Deutsch erschöpft.",
        "Sie hätte fragen können. Dass sie jedes Wort zweimal im Kopf umdreht, zeigt, wie viel Kraft der Alltag kostet.",
      ],
      [
        "Warum gießt die Gruppe nach dem Anruf weniger?",
        "Die Erde war unter der Oberfläche noch feucht.",
        "Die gelben Blätter allein beweisen keinen Wassermangel. Erst die Bodenprobe klärt die Ursache.",
      ],
      [
        "Was bedeutet das rote Band am Anfang und am Ende?",
        "Zuerst steht es für etwas Fremdes. Später erkennt die Erzählerin daran, wie sie jemandem helfen kann.",
        "Sie übernimmt die Rolle von Herrn Kaya, obwohl ihr noch Wörter fehlen.",
      ],
      [
        "Korrigiere den Satz und begründe die Änderung. „Beim ersten Treffen Herr Kaya erklärte mir den Plan.“",
        "Beim ersten Treffen erklärte mir Herr Kaya den Plan.",
        "„Beim ersten Treffen“ besetzt das Vorfeld. Danach muss „erklärte“ folgen. Auch „erklärte Herr Kaya mir“ ist möglich.",
      ],
      [
        "Verbinde mit „als“ und beginne mit dem Nebensatz. Die Nachbarin klingelte. Ich holte meine Jacke.",
        "Als die Nachbarin klingelte, holte ich meine Jacke.",
        "„Klingelte“ beendet den Nebensatz. Gleich hinter dem Komma beginnt der Hauptsatz mit „holte“.",
      ],
      [
        "Schreibe der Nachbarin eine Einladung in drei Sätzen. Beginne einmal mit einer Zeitangabe und einmal mit einem Nebensatz.",
        "Am Mittwoch treffen wir uns im Hof. Wenn du Zeit hast, zeige ich dir die Beete. Bring gern deine Kinder mit!",
        "Prüfe die Verbposition bei „treffen“ und „zeige“. Der letzte Satz ist eine Aufforderung und beginnt deshalb mit dem Verb.",
      ],
    ],
  },
  "B2-2": {
    title: "Das Schweigen am anderen Ende",
    focus: "Vergleiche, wie zwei Personen dieselbe Gesprächspause deuten. Was ändert sich beim zweiten Versuch?",
    paragraphs: [
      "Als Ben die Leitung eines kleinen Übersetzungsbüros übernahm, führte er eine schnelle Morgenrunde ein. Alle sollten in wenigen Minuten sagen, woran sie arbeiteten und wo sie Hilfe brauchten. Wer von zu Hause aus arbeitete, wurde per Video zugeschaltet. Am ersten Montag fragte Ben, ob das Team einen zusätzlichen Auftrag bis Freitag schaffen würde. Nach drei Sekunden Stille sagte er erleichtert, dann sei ja alles klar.",
      "Am Donnerstag fehlten noch zwölf Seiten. Leila, die von zu Hause aus arbeitete, hatte schon am Montag gewusst, dass der Termin kaum zu halten war. Sie hatte auf eine Gelegenheit gewartet, ihre Bedenken zu erklären. Auf ihrem Bildschirm war Ben noch mitten in der Frage gewesen, als die anderen im Büro schon zum nächsten Punkt übergingen. Je länger sie anschließend über einen passenden Einstieg nachdachte, desto schwerer fiel es ihr, das Gespräch zu unterbrechen.",
      "Ben war überrascht. Er selbst empfand Pausen am Bildschirm als deutlich länger als im Besprechungsraum. Sobald niemand antwortete, fürchtete er, die Verbindung sei abgebrochen. Leila dagegen brauchte die Pause, um das Mikrofon einzuschalten und ihre Unterlagen aufzurufen.",
      "Beim nächsten Auftrag stellte Ben die Frage vorab in den Gruppenchat. In der Sitzung wartete er, bis von allen eine Antwort vorlag. Die Runde dauerte genauso lange wie sonst. Diesmal vereinbarte das Team jedoch zwei Liefertermine. Der Kunde war einverstanden, weil er die zweite Hälfte ohnehin erst eine Woche später brauchte.",
    ],
    rule: "Bei Gleichheit verwendest du „genauso … wie“, bei einem Unterschied den Komparativ mit „als“. Wenn zwei Entwicklungen zusammenhängen, verbindest du sie mit „je … desto“. Nach „je“ steht das Verb am Ende. Auf „desto“ und den zweiten Komparativ folgt das gebeugte Verb.",
    example:
      "Die Pause wirkt länger als sonst. Die Runde dauert genauso lange wie sonst. Je länger Ben wartet, desto mehr Antworten bekommt er.",
    tasks: [
      [
        "Welche Bedeutung gibt Ben der Stille am Montag?",
        "Er versteht sie als Zustimmung zum Termin.",
        "Seine Erleichterung zeigt, dass er keine Einwände erwartet. Eine ausdrückliche Zusage gibt es aber nicht.",
      ],
      [
        "Was verzögert Leilas Antwort zuerst und was danach?",
        "Zuerst kommt das Bild verspätet an. Danach findet sie keinen guten Moment zum Einsteigen.",
        "Die technische Verzögerung erklärt den Anfang. Die steigende Hemmschwelle erklärt, weshalb sie weiter schweigt.",
      ],
      [
        "Woran erkennt man den Erfolg der zweiten Runde?",
        "Das Team vereinbart realistische Teillieferungen, ohne länger zu tagen.",
        "Der Kunde braucht nicht alle Seiten gleichzeitig. Die Lösung berücksichtigt beide Seiten.",
      ],
      [
        "Ergänze „als“ oder „wie“. Die Pause wirkt länger ___ sonst, die Sitzung dauert genauso lange ___ immer.",
        "Die Pause wirkt länger als sonst, die Sitzung dauert genauso lange wie immer.",
        "„Länger“ zeigt einen Unterschied an. „Genauso lange“ drückt Gleichheit aus.",
      ],
      [
        "Formuliere mit „je … desto“. Ben spricht schnell. Leila hat wenig Zeit zum Antworten.",
        "Je schneller Ben spricht, desto weniger Zeit hat Leila zum Antworten.",
        "„Spricht“ steht am Ende des ersten Teils. Im zweiten Teil gehört „Zeit“ zur Gruppe „desto weniger Zeit“, erst dann folgt „hat“.",
      ],
      [
        "Schlage dem Team in drei Sätzen eine Gesprächsregel vor. Begründe sie mit einem Vergleich und nenne eine Ausnahme.",
        "Schicken wir schwierige Fragen vorher herum. Je früher wir die Zahlen kennen, desto genauer können wir planen. Bei dringenden Anfragen reicht ein kurzer Anruf.",
        "Ist klar, was das Team tun soll, welchen Vorteil das hat und wann eine andere Regel gilt?",
      ],
    ],
  },
  "C1-1": {
    title: "Wem gehört der freie Mittwoch?",
    focus:
      "Trenne Beobachtung, Schlussfolgerung und Werturteil. An welcher Stelle wird die eingesparte Zeit nur verlagert?",
    paragraphs: [
      "Im Jahresbericht des Kulturvereins steht ein Satz, den der Vorstand gern zitiert. Die Zahl der ehrenamtlich geleisteten Sitzungsstunden sei innerhalb eines Jahres um ein Drittel gesunken. Als Beleg für den Erfolg der neuen Geschäftsordnung klingt das überzeugend. Wer mittwochs um acht am Vereinsheim vorbeikommt, sieht tatsächlich nur noch selten Licht im ersten Stock.",
      "Bis zum vergangenen Winter hatte der gesamte Vorstand über jede Ausgabe beraten, selbst wenn es nur um den Ersatz eines defekten Kabels ging. Inzwischen dürfen die Arbeitsgruppen kleinere Beträge eigenständig ausgeben, sofern sie den Kauf vorab in eine gemeinsame Liste eintragen. Andernfalls müssen sie auf die nächste Sitzung warten. Die Regel hat den Vorteil, dass niemand wegen einer Kleinigkeit quer durch die Stadt fahren muss.",
      "Die Liste führt allerdings kein Eigenleben. Jeden Dienstag prüft die Kassenwartin die Einträge, fordert fehlende Belege an und ordnet die Ausgaben den einzelnen Veranstaltungen zu. Früher erledigte sie das während der Sitzung, während zwei weitere Mitglieder die Unterlagen sortierten. Heute sitzt sie damit allein am Küchentisch. In der Statistik taucht dieser Abend nicht auf.",
      "Auf der Mitgliederversammlung schlug die Kassenwartin vor, die neue Regel für ein halbes Jahr auszusetzen. Dagegen wandte eine Studentin ein, sie könne überhaupt erst seit der Umstellung im Verein mitarbeiten. Ihre letzte Straßenbahn fahre lange vor dem üblichen Sitzungsende. Der Einwand blieb zunächst unbeantwortet.",
      "Der Verein will nun sechs Wochen lang auch die Vorbereitungszeit erfassen, getrennt nach Personen und Aufgaben. Ob daraus kürzere Listen oder wechselnde Zuständigkeiten folgen, ist offen. Immerhin hat sich die Frage verschoben. Statt zu fragen, wie viele Abende der Verein spart, fragt man jetzt, wer eigentlich noch einen Abend frei hat.",
    ],
    rule: "„Sofern“ nennt eine Bedingung und leitet einen Nebensatz ein. „Andernfalls“ beschreibt die Folge für den Fall, dass diese Bedingung nicht erfüllt ist. „Folglich“ zieht dagegen eine Schlussfolgerung aus einer gegebenen Voraussetzung. Beide Adverbien können im Vorfeld stehen. Dann folgt unmittelbar das finite Verb.",
    example:
      "Sofern der Beleg vorliegt, kann die Kasse zahlen. Andernfalls wartet sie. Der Beleg fehlt. Folglich bleibt die Rechnung vorerst offen.",
    tasks: [
      [
        "Was genau ist um ein Drittel gesunken? Welche weitergehende Aussage wäre voreilig?",
        "Gesunken ist die Zahl der Sitzungsstunden. Über den gesamten Zeitaufwand lässt sich daraus noch nichts ableiten.",
        "Vorbereitung und Einzelarbeit fehlen in der Kennzahl. Eine präzise Antwort nennt die Grenze der Messung.",
      ],
      [
        "Welche Funktion hat der Blick auf das dunkle Vereinsheim?",
        "Er macht die Entlastung zunächst plausibel, blendet aber den privaten Arbeitsplatz der Kassenwartin aus.",
        "Das spätere Bild vom Küchentisch verändert rückwirkend die Bedeutung des ersten Bildes.",
      ],
      [
        "Weshalb wäre die Rückkehr zur alten Regel für die Studentin problematisch?",
        "Die späte Heimfahrt würde ihre Mitarbeit wieder erschweren oder verhindern.",
        "Die Studentin bestreitet die Mehrarbeit der Kassenwartin nicht. Sie bringt eine zweite Form der Teilhabe ins Spiel.",
      ],
      [
        "Formuliere als Bedingung mit „sofern“ und nenne mit „andernfalls“ die Konsequenz. Eintrag vor dem Kauf oder Warten auf die Sitzung.",
        "Sofern die Gruppe den Kauf vorher einträgt, darf sie einen kleinen Betrag selbst ausgeben. Andernfalls muss sie auf die Sitzung warten.",
        "„Andernfalls“ greift den fehlenden Eintrag auf. „Folglich“ würde das Warten fälschlich als Folge der erteilten Erlaubnis darstellen.",
      ],
      [
        "Prüfe den Schluss. „Die Sitzungszeit sinkt. Folglich haben alle mehr Freizeit.“ Formuliere eine haltbare Folgerung.",
        "Die Statistik erfasst die Arbeit am Küchentisch nicht. Folglich reicht sie zur Beurteilung der Gesamtbelastung nicht aus.",
        "Die ursprüngliche Folgerung wechselt unbemerkt von der Summe zu jeder einzelnen Person.",
      ],
      [
        "Sprich als Vorstandsmitglied. Wäge beide Interessen ab, schlage ein Verfahren vor und lege fest, woran du seinen Erfolg messen würdest.",
        "Die kurzen Sitzungen erleichtern die Teilnahme. Die Belegprüfung darf aber nicht an einer Person hängen bleiben. Ich schlage einen wechselnden Dienst vor. Nach sechs Wochen vergleichen wir die höchste individuelle Wochenbelastung mit dem bisherigen Wert.",
        "Dein Vorschlag sollte auch dann überprüfbar sein, wenn die Gesamtzahl der Stunden gleich bleibt.",
      ],
    ],
  },
  "C1-2": {
    title: "Eine Nachricht ist noch kein Auftrag",
    focus: "Verfolge, wie sich die Aussage einer Mitarbeiterin auf dem Weg vom Gespräch zur Überschrift verändert.",
    paragraphs: [
      "„Redaktion fordert Funkstille nach Feierabend“ stand am Dienstag über einem Beitrag im Intranet des Stadttheaters. Noch bevor die Kantine öffnete, hatte sich die Nachricht bis zur Bühnentechnik herumgesprochen. Dort fragte man sich, wie eine kurzfristige Umbesetzung künftig rechtzeitig bekannt gegeben werden sollte. Die Redaktion wusste von ihrer Forderung zu diesem Zeitpunkt noch nichts.",
      "Anlass war ein Gespräch gewesen, das der Personalrat in der Vorwoche mit Beschäftigten verschiedener Abteilungen geführt hatte. Eine Redakteurin hatte erzählt, sie schalte ihr Diensthandy abends nur selten aus. Wenn kurz vor der Premiere eine Besetzungsänderung eintreffe, müsse sie unter Umständen die Internetseite aktualisieren. Was ihr zu schaffen mache, seien die vielen Nachrichten, denen man die Dringlichkeit nicht ansehe.",
      "Im Gesprächsprotokoll hieß es anschließend, die Redaktion wünsche sich eine Beschränkung der abendlichen Kommunikation. Die Redakteurin hatte das Protokoll vor der Veröffentlichung nicht zu Gesicht bekommen. Auf Nachfrage schickte sie dem Personalrat ihre eigenen Notizen. Darin stand lediglich eine Frage. Könnte man bei jeder Nachricht angeben, bis wann eine Antwort gebraucht wird?",
      "Der Verfasser des Intranetbeitrags verteidigte die Überschrift. Eine Frist im Betreff werde die Zahl der Nachrichten kaum verringern. Wer ständig nachsehen müsse, ob etwas eile, sei schließlich genauso gebunden wie zuvor. Der Personalrat hielt dem entgegen, dass sich entsprechend gekennzeichnete Nachrichten technisch filtern ließen. Ob die vorhandenen Geräte diese Funktion unterstützen, hatte allerdings niemand geprüft.",
      "Am Nachmittag erschien eine Korrektur. Die Überschrift lautete nun „Redakteurin regt Antwortfristen an“. Darunter stand noch immer das ursprüngliche Protokoll. Wer nur den letzten Absatz las, erfuhr also weiterhin, was eine ganze Abteilung angeblich wollte.",
    ],
    rule: "Bei indirekter Rede musst du kenntlich machen, wer spricht und wie verbindlich die Aussage ist. Im schriftlichen Bericht markiert der Konjunktiv I die fremde Stimme. Ist die Form mit dem Indikativ identisch, kann der Konjunktiv II als Ersatz dienen. Eine offene Ja-Nein-Frage bleibt mit „ob“ eine Frage.",
    example:
      "„Ich brauche eine Frist.“ → Sie sagt, sie brauche eine Frist. „Wir haben Bedenken.“ → Sie sagen, sie hätten Bedenken. „Ist das möglich?“ → Sie fragt, ob das möglich sei.",
    tasks: [
      [
        "Welche zwei Verschiebungen enthält schon das Protokoll?",
        "Aus einer einzelnen Redakteurin wird die Redaktion. Aus einer Frage zur Kennzeichnung wird der Wunsch nach weniger Kommunikation.",
        "Vergleiche Sprecherkreis und Inhalt getrennt. Die Überschrift verschärft die Aussage später noch zur Forderung nach Funkstille.",
      ],
      [
        "Was ist der stärkste Einwand des Verfassers gegen die Frist im Betreff?",
        "Auch die Prüfung der Dringlichkeit beansprucht Aufmerksamkeit und setzt Erreichbarkeit voraus.",
        "Sein Argument betrifft die Belastung durch das Nachsehen, unabhängig davon, ob eine Antwort nötig ist.",
      ],
      [
        "Unter welcher Voraussetzung entkräftet der Personalrat diesen Einwand?",
        "Die Geräte müssten dringende Nachrichten zuverlässig erkennen und andere zurückhalten können.",
        "Der Text stellt ausdrücklich fest, dass die technische Möglichkeit noch ungeprüft ist.",
      ],
      [
        "Berichte indirekt. Die Redakteurin sagt „Ich schalte mein Diensthandy selten aus.“",
        "Die Redakteurin sagt, sie schalte ihr Diensthandy selten aus.",
        "„Ich“ und „mein“ wechseln die Perspektive. „Schalte“ ist hier die dritte Person Singular im Konjunktiv I. Der Verbzusatz bleibt am Satzende.",
      ],
      [
        "Gib die Frage der Techniker wieder. „Haben wir dafür die richtigen Geräte?“",
        "Die Techniker fragen, ob sie dafür die richtigen Geräte hätten.",
        "„Ob“ leitet die Entscheidungsfrage ein. „Haben“ wäre im Plural nicht vom Indikativ zu unterscheiden. „Hätten“ kennzeichnet hier die Redewiedergabe.",
      ],
      [
        "Verfasse eine kurze Richtigstellung. Nenne die Quelle, korrigiere die Zuschreibung und kennzeichne die offene Frage.",
        "Eine Redakteurin hat angeregt, Nachrichten mit Antwortfristen zu versehen. Unsere frühere Meldung schrieb der gesamten Redaktion eine Forderung nach Funkstille zu. Dafür gibt es keinen Beleg. Ob sich weniger dringende Meldungen automatisch ausblenden lassen, ist noch ungeklärt.",
        "Prüfe, ob deine Korrektur auch ohne Kenntnis der alten Überschrift verständlich ist. Vermeide eine neue unbelegte Behauptung über die Meinung der Abteilung.",
      ],
    ],
  },
};
