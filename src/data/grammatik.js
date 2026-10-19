/* ===================== Grammatik-Nachschlagewerk =====================
   Eine Seite pro Regel. Kurs, Üben und Grammatik verlinken hierher.
   lv: G = Grundlagen, B2, C1 · src: Kapitel im Lehrbuch · t: Übungsthemen */
const RGRP=[["kasus","Kasus und Wortformen"],["verb","Verben"],["praep","Präpositionen"],["satz","Satzbau und Konnektoren"],["stil","Stil und Textgrammatik"]];
const T_=(head,rows)=>'<div class="tbl"><table><thead><tr>'+head.map(h=>"<th>"+h+"</th>").join("")+'</tr></thead><tbody>'+rows.map(r=>"<tr>"+r.map((c,i)=>i===0?"<th>"+c+"</th>":"<td>"+c+"</td>").join("")+"</tr>").join("")+'</tbody></table></div>';
const EX_=a=>'<ul class="exs">'+a.map(x=>"<li>"+x+"</li>").join("")+"</ul>";
const UL_=a=>'<ul class="rules">'+a.map(x=>"<li>"+x+"</li>").join("")+"</ul>";

const REF=[
/* ---------------- Kasus und Wortformen ---------------- */
{id:"r_signal",grp:"kasus",lv:"G",t:"Artikel: die Signale",kw:"der die das den dem des Kasus Nominativ Akkusativ Dativ Genitiv",t2:["kasus"],
 short:"Jeder Kasus hat ein Signal (r, e, s, n, m). Der bestimmte Artikel zeigt es immer.",
 body:T_(["","mask.","fem.","neutr.","Plural"],[["Nom.","de<b>r</b>","di<b>e</b>","da<b>s</b>","di<b>e</b>"],["Akk.","de<b>n</b>","di<b>e</b>","da<b>s</b>","di<b>e</b>"],["Dat.","de<b>m</b>","de<b>r</b>","de<b>m</b>","de<b>n</b> + Nomen -n"],["Gen.","de<b>s</b> + Nomen -(e)s","de<b>r</b>","de<b>s</b> + Nomen -(e)s","de<b>r</b>"]])+
 "<p>Genauso funktionieren dieser, jeder, welcher, alle (Plural): dies<b class=e>er</b> Plan, mit jed<b class=e>em</b> Kind, all<b class=e>e</b> Gäste.</p>"},
{id:"r_ein",grp:"kasus",lv:"G",t:"ein-Wörter und Possessivartikel",kw:"ein kein mein dein sein ihr unser euer Ihr",t2:["kasus"],
 short:"ein, kein und alle Possessivartikel haben dieselben Endungen. An drei Stellen sind sie „nackt“, ohne Signal.",
 body:T_(["","mask.","fem.","neutr.","Plural"],[["Nom.","ein ◦","ein<b>e</b>","ein ◦","kein<b>e</b>"],["Akk.","ein<b>en</b>","ein<b>e</b>","ein ◦","kein<b>e</b>"],["Dat.","ein<b>em</b>","ein<b>er</b>","ein<b>em</b>","kein<b>en</b>"],["Gen.","ein<b>es</b>","ein<b>er</b>","ein<b>es</b>","kein<b>er</b>"]])+
 "<p>◦ = nackt: Dann übernimmt das Adjektiv das Signal: ein neu<b class=e>er</b> Plan, ein neu<b class=e>es</b> Buch. Der Stamm zeigt den Besitzer: er/es → sein-, sie → ihr-, Sie → Ihr-, wir → unser-.</p>"},
{id:"r_adj",grp:"kasus",lv:"G",t:"Adjektivdeklination",kw:"Adjektivendung Adjektiv Endung schwach stark gemischt",t2:["kasus"],
 short:"Das Signal steht nur einmal: im Artikel, wenn er es zeigen kann, sonst im Adjektiv. Wenn der Artikel es schon zeigt, bekommt das Adjektiv nur -e oder -en.",
 ex:["mit dem neu<b class=e>en</b> Kollegen","ein neu<b class=e>er</b> Kollege","mit gut<b class=e>em</b> Kaffee"],
 body:T_(["","m: der / ein / –","f: die / eine / –","n: das / ein / –","Pl: die / –"],[["Nom.","-e / <b>-er</b> / <b>-er</b>","-e / -e / -e","-e / <b>-es</b> / <b>-es</b>","-en / -e"],["Akk.","-en / -en / -en","-e / -e / -e","-e / <b>-es</b> / <b>-es</b>","-en / -e"],["Dat.","-en / -en / <b>-em</b>","-en / -en / <b>-er</b>","-en / -en / <b>-em</b>","-en / -en"],["Gen.","-en / -en / -en","-en / -en / <b>-er</b>","-en / -en / -en","-en / <b>-er</b>"]])+
 UL_(["<strong>Artikel trägt das Signal</strong> → Adjektiv -e nur im Nominativ Singular und im Akkusativ von die/das, sonst -en.","<strong>Kein Träger</strong> (kein Artikel, Zahlen, viele, einige, nacktes ein) → Adjektiv kopiert die Endung von der/die/das/dem/den.","Artikel endet auf <strong>-n oder -m</strong> → Adjektiv immer -en.","Genitiv maskulin/neutral ohne Artikel → -en, weil das Nomen das -s trägt: wegen schlecht<b class=e>en</b> Wetter<b class=e>s</b>.","Adjektive als Nomen werden genauso dekliniert: ein Deutsch<b class=e>er</b>, die Bekannt<b class=e>en</b>, etwas Neu<b class=e>es</b>."])},
{id:"r_nomen",grp:"kasus",lv:"G",t:"Nomen: Plural, n-Deklination, Genitiv",kw:"Plural n-Deklination Kollege Student Herr Dativ Plural Genitiv s",t2:["kasus"],
 short:"Das Nomen ändert sich nur in drei Fällen: Dativ Plural (+n), Genitiv maskulin/neutral (+(e)s) und bei der n-Deklination.",
 body:UL_(["<strong>Dativ Plural:</strong> + n (mit den Kinder<b class=e>n</b>), außer der Plural endet auf -n oder -s (mit den Autos).","<strong>Genitiv m/n:</strong> + s / es (des Plan<b class=e>s</b>, des Haus<b class=e>es</b>).","<strong>n-Deklination:</strong> maskuline Nomen auf -e (der Kollege, der Kunde), auf -ent, -ant, -ist, -at, -oge (der Student, der Praktikant, der Polizist, der Soldat, der Psychologe) und einige ohne Endung (der Mensch, der Herr, der Nachbar) → -(e)n in allen Fällen außer Nominativ Singular.","Mischformen mit Genitiv -ns: der Name → des Namens, der Glaube → des Glaubens, das Herz → des Herzens."])+
 T_(["Plural","typisch für","Beispiel"],[["– / ¨","m/n auf -er, -en, -el, -chen, -lein","der Laden → die Läden"],["-(e)n","fast alle Feminina, n-Deklination","die Tafel → die Tafeln"],["-e / ¨e","viele Maskulina und Neutra","der Tag → die Tage"],["-er / ¨er","einsilbige Neutra, -tum","das Kind → die Kinder"],["-s","Fremdwörter, Abkürzungen, Vokal am Ende","das Auto → die Autos"]])},
{id:"r_pron",grp:"kasus",lv:"G",t:"Personalpronomen und Possessiv",kw:"ihr ihnen Ihnen sie Sie ihm ihn Pronomen",t2:["pron"],
 short:"Kein Nomen danach → Pronomen (ihr, ihnen, Ihnen). Nomen danach → Possessivartikel mit der Endung des Nomens (ihrer Schwester).",
 body:T_(["","er","sie (Sg.)","es","wir","ihr","sie (Pl.)","Sie"],[["Nom.","er","sie","es","wir","ihr","sie","Sie"],["Akk.","ihn","sie","es","uns","euch","sie","Sie"],["Dat.","ihm","<b>ihr</b>","ihm","uns","euch","<b>ihnen</b>","<b>Ihnen</b>"]])+
 EX_(["Ich helfe <b class=e>ihr</b>. Ich danke <b class=e>ihnen</b>.","Ich helfe <b class=e>ihrer</b> Schwester. Ich danke <b class=e>ihren</b> Eltern."])},
{id:"r_indef",grp:"kasus",lv:"B2",src:"B2 · Kapitel 5",t:"Indefinitpronomen",kw:"jemand niemand man einer keiner irgendwo nirgends irgendwann nie etwas nichts",t2:["indef"],
 short:"Indefinitpronomen sprechen über Personen, Orte, Zeiten und Dinge, die nicht genauer bestimmt sind. Jedes hat eine verneinte Form.",
 ex:["Hat <b class=e>jemand</b> angerufen? – Nein, <b class=e>niemand</b>.","Ich brauche einen Stift. Hast du <b class=e>einen</b>?"],
 body:T_(["","Nominativ","Akkusativ","Dativ"],[["man","man","einen","einem"],["jemand / niemand","jemand","jemanden","jemandem"],["irgendwer","irgendwer","irgendwen","irgendwem"],["einer (m / n / f)","einer / eins / eine","einen / eins / eine","einem / einem / einer"]])+
 T_(["","unbestimmt","verneint"],[["Person","man, jemand, einer, irgendwer","niemand, keiner"],["Ort","irgendwo, irgendwohin, irgendwoher","nirgendwo, nirgends"],["Zeit","irgendwann","nie, niemals"],["Sache","etwas, irgendwas, eins","nichts, keins"]])+
 "<p>Gesprochen hört man im Akkusativ und Dativ oft die Nominativform: Hast du jemand gesehen?</p>"},
{id:"r_komp",grp:"kasus",lv:"B2",src:"B2 · Kapitel 2",t:"Komparativ und Superlativ",kw:"größer am besten mehr lieber Steigerung",t2:["komp"],
 short:"Komparativ: + er (oft mit Umlaut). Superlativ: am …sten oder der/die/das …ste. Vor einem Nomen gibt es die normale Adjektivendung.",
 ex:["Berlin ist <b class=e>größer als</b> Freiberg.", "gut → <b class=e>besser</b> → <b class=e>am besten</b>"],
 body:T_(["Grundform","Komparativ","Superlativ"],[["gut","besser","am besten"],["viel","mehr","am meisten"],["gern","lieber","am liebsten"],["hoch","höher","am höchsten"],["nah","näher","am nächsten"],["groß","größer","am größten"]])+
 EX_(["Berlin ist <b class=e>größer als</b> Freiberg.","Wir suchen eine <b class=e>größere</b> Wohnung.","Sie spricht <b class=e>genauso gut wie</b> ihr Bruder."])},
{id:"r_kette",grp:"kasus",lv:"G",t:"Die Entscheidungskette",kw:"Strategie Kasus Endung finden",t2:["kasus"],
 short:"Fünf Fragen, in dieser Reihenfolge, führen zu jeder richtigen Endung.",
 body:'<ol class="rules"><li>Welches Nomen? Genus und Zahl.</li><li>Welcher Kasus? Rolle im Satz, Verb oder Präposition.</li><li>Welcher Artikel? der-Wort, ein-Wort oder keiner.</li><li>Zeigt der Artikel das Signal? Dann Adjektiv -e/-en, sonst trägt das Adjektiv das Signal.</li><li>Braucht das Nomen etwas? Dativ Plural -n, Genitiv -s, n-Deklination.</li></ol>'},

/* ---------------- Verben ---------------- */
{id:"r_verg",grp:"verb",lv:"G",t:"Vergangenheit: Präteritum, Perfekt, Plusquamperfekt",kw:"Präteritum Perfekt Plusquamperfekt Partizip haben sein",t2:["prt","perf","plusq"],
 short:"Perfekt im Gespräch und in E-Mails, Präteritum in Texten (und bei sein, haben, Modalverben), Plusquamperfekt für das, was noch früher war.",
 body:T_(["Zeit","Bildung","Beispiel"],[["Präteritum","Stamm + te / eigener Stamm","sie arbeitete, er kam"],["Perfekt","haben/sein + Partizip II","ich habe gearbeitet, er ist gekommen"],["Plusquamperfekt","hatte/war + Partizip II","nachdem ich gegessen hatte"]])+
 UL_(["<strong>sein</strong> bei Bewegung von A nach B, bei Zustandsänderung (einschlafen, aufwachen, sterben) und bei sein, bleiben, werden.","<strong>Partizip II:</strong> ge…t / ge…en; trennbar: an<b class=e>ge</b>kommen; kein ge- bei be-, ver-, er-, ent-, zer-, über-, unter- und bei -ieren (verstanden, studiert).","Unregelmäßig gemischt: kennen – kannte – gekannt, denken – dachte – gedacht, bringen – brachte – gebracht, wissen – wusste – gewusst."])},
{id:"r_futur",grp:"verb",lv:"G",t:"Futur I und II",kw:"werden Vermutung wohl Zukunft",t2:["futur"],
 short:"Futur I (werden + Infinitiv) für Pläne und Vermutungen über jetzt. Futur II (werden + Partizip II + haben/sein) für Vermutungen über Vergangenes.",
 ex:["Er <b class=e>wird</b> wohl krank <b class=e>sein</b>.","Sie <b class=e>wird</b> den Zug verpasst <b class=e>haben</b>."]},
{id:"r_konj2",grp:"verb",lv:"B2",src:"B2 · Kapitel 6",t:"Konjunktiv II",kw:"würde hätte wäre könnte Wunsch Höflichkeit irreal",t2:["konj2"],
 short:"Für Wünsche, höfliche Bitten, Ratschläge, Vermutungen und alles, was nicht real ist.",
 body:T_(["","Gegenwart","Vergangenheit"],[["meiste Verben","würde + Infinitiv: er würde gehen","hätte/wäre + Partizip II: er wäre gegangen"],["eigene Formen","hätte, wäre, könnte, müsste, dürfte, sollte, wüsste, bräuchte","—"],["mit Modalverb","sie könnte anrufen","hätte + Infinitiv + Modalverb: sie hätte anrufen müssen"]])+
 EX_(["<b class=e>Könnten</b> Sie mir bitte helfen? (Bitte)","An deiner Stelle <b class=e>würde</b> ich früher losfahren. (Rat)","Wenn ich mehr Zeit <b class=e>hätte</b>, <b class=e>würde</b> ich öfter reisen. (irreal)","Ich <b class=e>hätte</b> fast den Zug verpasst. (ist nicht passiert)"])},
{id:"r_konj1",grp:"verb",lv:"B2",src:"B2 · Kapitel 8",t:"Konjunktiv I: indirekte Rede",kw:"sei habe könne indirekte Rede Nachrichten",t2:["konj1"],
 short:"Mit dem Konjunktiv I zeigt man, dass man fremde Worte wiedergibt, typisch in Nachrichten und Fachtexten. Bildung: Infinitivstamm + Endung.",
 ex:["Die Ministerin sagt, die Lage <b class=e>sei</b> stabil.", "Er berichtet, er <b class=e>habe</b> nichts davon gewusst."],
 body:T_(["","sein","haben","können","andere"],[["ich","sei","habe → hätte","könne","sehe → würde sehen"],["er/sie/es","sei","habe","könne","sehe"],["wir","seien","haben → hätten","können → könnten","sehen → würden sehen"],["sie/Sie","seien","haben → hätten","können → könnten","sehen → würden sehen"]])+
 "<p>Sieht der Konjunktiv I aus wie der Indikativ, nimmt man den Konjunktiv II. Vergangenheit: sei/habe + Partizip II.</p>"+EX_(["Der Minister sagt, die Lage <b class=e>sei</b> stabil.","Die Forscher erklären, sie <b class=e>hätten</b> neue Daten.","Sie berichtet, sie <b class=e>habe</b> nichts gewusst."])},
{id:"r_passiv",grp:"verb",lv:"B2",src:"B2 · Kapitel 5 und 6",t:"Passiv und Passiversatzformen",kw:"werden worden Vorgangspassiv Zustandspassiv lassen sich bar zu",t2:["passiv","passersatz"],
 short:"Im Passiv steht die Handlung im Vordergrund, nicht die handelnde Person. Das Akkusativobjekt des Aktivsatzes wird zum Subjekt.",
 ex:["Die Wohnung <b class=e>wird</b> gerade <b class=e>renoviert</b>. (Vorgang)", "Die Wohnung <b class=e>ist</b> schon <b class=e>renoviert</b>. (Zustand)"],
 body:T_(["Zeit","Vorgangspassiv","Beispiel"],[["Präsens","werden + Partizip II","Die Wohnung wird renoviert."],["Präteritum","wurde + Partizip II","Die Wohnung wurde renoviert."],["Perfekt","sein + Partizip II + worden","Die Wohnung ist renoviert worden."],["Plusquamperfekt","war + Partizip II + worden","Die Wohnung war renoviert worden."],["mit Modalverb","Modalverb + Partizip II + werden","Die Wohnung muss renoviert werden."]])+
 "<p><strong>Zustandspassiv</strong> (sein + Partizip II) beschreibt das Ergebnis: Die Wohnung <b class=e>ist</b> renoviert. Vorgang: Die Wohnung <b class=e>wird</b> gerade renoviert.</p>"+
 T_(["Ersatzform","Bedeutung","Beispiel"],[["sich lassen + Infinitiv","kann … werden","Das Problem lässt sich lösen."],["sein + Adjektiv auf -bar / -lich","kann … werden","Das Problem ist lösbar."],["sein + zu + Infinitiv","kann / muss … werden","Der Antrag ist bis Freitag einzureichen."]])},
{id:"r_passc1",grp:"verb",lv:"C1",src:"C1 · Kapitel 7",t:"Passiv: Besonderheiten",kw:"unpersönliches Passiv es Modalverb Perfekt Nebensatz",t2:["passc1"],
 short:"Ohne Subjekt steht es als Platzhalter auf Position 1. Mit Modalverb im Perfekt stehen drei Verben am Ende.",
 ex:["<b class=e>Es</b> wurde lange diskutiert. → Lange <b class=e>wurde</b> diskutiert.", "Der Täter <b class=e>hat</b> schnell gefasst <b class=e>werden können</b>."],
 body:"<p><strong>Unpersönliches Passiv:</strong> <b class=e>Es</b> wurde lange diskutiert. → Lange <b class=e>wurde</b> diskutiert. Im Nebensatz kein es: …, dass lange diskutiert wurde.</p>"+
 T_(["","Bildung","Beispiel"],[["Präsens","Modalverb + Partizip II + werden","Der Fall muss geklärt werden."],["Präteritum","Modalverb (Prät.) + Partizip II + werden","Der Fall musste geklärt werden."],["Perfekt","haben + Partizip II + werden + Modalverb","Der Fall hat geklärt werden müssen."],["Konjunktiv II Verg.","hätte + Partizip II + werden + Modalverb","Der Fall hätte geklärt werden müssen."]])+
 "<p>Im Nebensatz steht das konjugierte Verb dann vor dem Partizip: …, dass der Fall <b class=e>hat</b> geklärt werden müssen. Für die Vergangenheit nimmt man im Passiv meist das Präteritum.</p>"},
{id:"r_modal",grp:"verb",lv:"G",t:"Modalverben",kw:"müssen können dürfen sollen wollen möchten brauchen",t2:["modal"],
 short:"Modalverb + Infinitiv ohne zu. Im Perfekt: haben + Infinitiv + Modalverb im Infinitiv.",
 body:T_(["Modalverb","Bedeutung","Alternative mit zu"],[["dürfen","Erlaubnis","die Erlaubnis haben, es ist erlaubt"],["nicht dürfen","Verbot","es ist verboten"],["können","Möglichkeit / Fähigkeit","die Möglichkeit haben, in der Lage sein"],["müssen","Notwendigkeit","es ist notwendig, gezwungen sein"],["sollen","Auftrag","den Auftrag haben, verpflichtet sein"],["wollen","Absicht","die Absicht haben, vorhaben"],["nicht müssen","keine Notwendigkeit","nicht brauchen + zu"]])+
 EX_(["Ich <b class=e>habe</b> lange arbeiten <b class=e>müssen</b>.","Du <b class=e>brauchst</b> heute nicht <b class=e>zu</b> kommen."])},
{id:"r_modsubj",grp:"verb",lv:"C1",src:"C1 · Kapitel 8",t:"Subjektive Modalverben",kw:"soll will muss dürfte könnte Behauptung Vermutung",t2:["modsubj"],
 short:"Modalverben können auch ausdrücken, wie sicher der Sprecher ist oder woher eine Information kommt.",
 ex:["Er <b class=e>soll</b> sehr reich sein. (man sagt es)", "Sie <b class=e>muss</b> den Termin vergessen <b class=e>haben</b>. (fast sicher)"],
 body:T_(["Modalverb","Bedeutung","Umschreibung"],[["sollen","fremde Behauptung","man sagt / in der Zeitung steht, dass …"],["wollen","eigene Behauptung","er behauptet von sich, dass …"],["müssen","fast sicher","ich bin überzeugt, alles deutet darauf hin"],["nicht können","ausgeschlossen","es ist unmöglich, dass …"],["dürfte","sehr wahrscheinlich","aller Wahrscheinlichkeit nach"],["können","möglich","es kann sein, dass …"],["könnte","vielleicht","es ist nicht ausgeschlossen, dass …"]])+
 "<p><strong>Vergangenheit:</strong> Modalverb + Partizip II + haben/sein: Er <b class=e>soll</b> abgereist <b class=e>sein</b>. Passiv: Es <b class=e>soll</b> renoviert <b class=e>worden sein</b>. Objektiv dagegen: Er <b class=e>hat</b> abreisen <b class=e>müssen</b> (Pflicht).</p>"},
{id:"r_modalit",grp:"verb",lv:"C1",src:"C1 · Kapitel 10",t:"Modalitätsverben",kw:"sein zu haben zu scheinen drohen brauchen verstehen wissen",t2:["modalit"],
 short:"Diese Verben + zu + Infinitiv funktionieren ähnlich wie Modalverben.",
 ex:["Das Problem <b class=e>ist</b> leicht <b class=e>zu</b> lösen. (kann gelöst werden)", "Du <b class=e>brauchst</b> nicht <b class=e>zu</b> warten. (musst nicht)"],
 body:T_(["Verb + zu","Beispiel","entspricht"],[["sein","Das Problem ist leicht zu lösen.","kann gelöst werden (passivisch)"],["sein","Die Gebühr ist sofort zu zahlen.","muss gezahlt werden"],["haben","Ich habe noch viel zu tun.","muss (aktiv)"],["haben (verneint)","Du hast hier nichts zu sagen.","darfst nicht"],["nicht brauchen","Du brauchst nicht zu warten.","musst nicht"],["scheinen","Er scheint krank zu sein.","anscheinend"],["drohen","Die Brücke droht einzustürzen.","ist in Gefahr"],["wissen / verstehen","Sie weiß sich zu helfen.","kann"]])},
{id:"r_lassen",grp:"verb",lv:"G",t:"lassen",kw:"lassen machen lassen gelassen",t2:["lassen"],
 short:"lassen hat vier Bedeutungen: veranlassen, erlauben, nicht mitnehmen und kann … werden.",
 body:UL_(["etwas machen lassen = jemand anderes macht es: Ich lasse das Fahrrad reparieren.","jemanden etwas tun lassen = erlauben: Sie lässt die Kinder spielen.","sich lassen + Infinitiv = kann … werden: Das lässt sich ändern.","als Vollverb = nicht mitnehmen: Ich habe den Schlüssel zu Hause <b class=e>gelassen</b>.","Mit Infinitiv im Perfekt steht „lassen“ statt „gelassen“: Ich habe das Auto reparieren <b class=e>lassen</b>."])},
{id:"r_refl",grp:"verb",lv:"G",t:"Reflexive Verben",kw:"mich mir dich dir sich",t2:["refl"],
 short:"Gibt es kein anderes Akkusativobjekt, steht das Reflexivpronomen im Akkusativ, sonst im Dativ. Sichtbar ist der Unterschied nur bei ich und du.",
 ex:["Ich wasche <b class=e>mich</b>.","Ich wasche <b class=e>mir</b> die Hände.","Ich kann <b class=e>mir</b> das vorstellen."]},
{id:"r_trenn",grp:"verb",lv:"C1",src:"C1 · Kapitel 1",t:"Trennbare und untrennbare Verben",kw:"durch über um unter wider wieder Präfix betont",t2:["trenn"],
 short:"be-, ver-, er-, ent-, zer-, ge-, emp-, miss- sind nie trennbar. durch-, über-, um-, unter-, wider-, wieder- können beides sein: betont = trennbar.",
 ex:["Ich <b class=e>steige</b> in Leipzig <b class=e>um</b>. (trennbar)", "Sie <b class=e>unterschreibt</b> den Vertrag. (untrennbar)"],
 body:T_(["","trennbar (betont)","untrennbar","beides möglich"],[["durch-","durchfallen, durchhalten","durchqueren","durchschauen, durchsetzen"],["über-","überkochen, übersiedeln","überarbeiten, überraschen","übersetzen, übergehen"],["um-","umsteigen, umziehen","umarmen, umgeben","umfahren, umgehen"],["unter-","unterbringen, untergehen","unterbrechen, unterschreiben","unterhalten, unterstellen"],["wider-","widerspiegeln","widersprechen, widerstehen","—"],["wieder-","wiedersehen, wiederfinden","—","wiederholen"]])+
 EX_(["Die Fähre <b class=e>setzt</b> uns ans andere Ufer <b class=e>über</b>. (wörtlich, trennbar)","Sie <b class=e>übersetzt</b> den Text. (übertragen, untrennbar)"])},

/* ---------------- Präpositionen ---------------- */
{id:"r_vpraep",grp:"praep",lv:"B2",src:"B2 · Kapitel 8",t:"Verben, Nomen und Adjektive mit Präposition",kw:"warten auf sich freuen über stolz auf Angst vor Präposition Kasus",t2:["vpraep","adjp"],
 short:"Viele Verben, Nomen und Adjektive verlangen eine feste Präposition mit festem Kasus. Verwandte Wörter haben oft dieselbe.",
 ex:["Ich freue mich schon <b class=e>auf</b> den Urlaub.", "Sie ist sehr stolz <b class=e>auf</b> ihre Tochter."],
 body:T_(["Verb","Nomen","Adjektiv","Präposition"],[["abhängen","die Abhängigkeit","abhängig","von + D"],["sich freuen","die Freude","erfreut","über + A"],["helfen","die Hilfe","hilfreich","bei + D"],["sich sorgen","die Sorge","besorgt","um + A"],["sich interessieren","das Interesse","interessiert","für + A / an + D"],["teilnehmen","die Teilnahme","—","an + D"],["sich erinnern","die Erinnerung","—","an + A"],["—","der Stolz","stolz","auf + A"],["—","die Wut","wütend","auf + A"],["—","die Verwandtschaft","verwandt","mit + D"]])+
 "<p>Bei auf und über in festen Verbindungen steht fast immer der Akkusativ. Lerne die Verbindungen als Block: sich freuen <b class=e>auf</b> (Zukunft) / <b class=e>über</b> (Gegenwart, Vergangenheit).</p>"},
{id:"r_dawo",grp:"praep",lv:"B2",src:"B2 · Kapitel 8",t:"Präpositionaladverbien: darauf, worüber",kw:"da wo darauf worauf daran woran Sache Person",t2:["dawo"],
 short:"Bei Sachen: da(r) + Präposition und wo(r) + Präposition. Bei Personen: Präposition + Pronomen oder Fragewort.",
 ex:["<b class=e>Worauf</b> wartest du? – Ich warte <b class=e>darauf</b>.", "<b class=e>Auf wen</b> wartest du? – <b class=e>Auf</b> Lisa."],
 body:T_(["","Sache","Person"],[["Frage","Worauf wartest du? – Auf den Bus.","Auf wen wartest du? – Auf Lisa."],["Antwort","Ich warte schon lange darauf.","Ich warte schon lange auf sie."]])+
 "<p>Vor einem Vokal steht ein r: dar<b class=e>auf</b>, wor<b class=e>über</b>. da(r)- kündigt auch einen dass-Satz oder Infinitiv an: Ich freue mich <b class=e>darauf</b>, dich zu sehen.</p>"},
{id:"r_gen",grp:"praep",lv:"B2",src:"B2 · Kapitel 10",t:"Präpositionen mit Genitiv und während",kw:"während trotz wegen innerhalb außerhalb aufgrund dank infolge angesichts anlässlich jenseits",t2:["gen"],
 short:"Diese Präpositionen verlangen den Genitiv. In der gesprochenen Sprache hört man bei wegen, trotz, während und dank oft den Dativ.",
 ex:["<b class=e>Wegen des</b> Streiks fallen Züge aus.", "<b class=e>Während</b> ich koche, höre ich Radio."],
 body:T_(["Bedeutung","Präpositionen","Beispiel"],[["Zeit","während, innerhalb, außerhalb","innerhalb einer Woche"],["Ort","innerhalb, außerhalb, jenseits, unweit, inmitten","außerhalb der Stadt"],["Grund","wegen, aufgrund, dank, infolge, angesichts, anlässlich","aufgrund des Streiks"],["Gegengrund","trotz","trotz der Kälte"]])+
 "<p><strong>Konnektor während:</strong> zeitlich (<b class=e>Während</b> ich koche, höre ich Radio) oder als Gegensatz (<b class=e>Während</b> sie gern kocht, bestelle ich lieber).</p>"},
{id:"r_wechsel",grp:"praep",lv:"G",t:"Wechselpräpositionen: legen oder liegen?",kw:"wohin wo legen liegen stellen stehen setzen sitzen hängen",t2:["wechsel"],
 short:"an, auf, hinter, in, neben, über, unter, vor, zwischen: Wohin? → Akkusativ. Wo? → Dativ.",
 body:T_(["Bewegung (wohin? + Akk.)","Position (wo? + Dat.)"],[["legen: Ich lege das Buch auf den Tisch.","liegen: Das Buch liegt auf dem Tisch."],["stellen: Ich stelle die Vase ins Regal.","stehen: Die Vase steht im Regal."],["setzen: Ich setze mich auf den Stuhl.","sitzen: Ich sitze auf dem Stuhl."],["hängen: Ich hänge das Bild an die Wand.","hängen: Das Bild hängt an der Wand."]])},

/* ---------------- Satzbau und Konnektoren ---------------- */
{id:"r_wortst",grp:"satz",lv:"B2",src:"B2 · Kapitel 1",t:"Wortstellung im Satz",kw:"Position 2 Mittelfeld tekamolo Dativ Akkusativ Pronomen Inversion",t2:["ws","mf"],
 short:"Das konjugierte Verb steht auf Position 2. Im Mittelfeld gilt als Faustregel: temporal – kausal – modal – lokal (tekamolo).",
 ex:["Gestern habe ich <b class=e>meiner Schwester</b> einen Brief geschrieben.", "<b class=e>Aus Heimweh</b> ruft sie jeden Abend ihre Mutter an."],
 body:T_(["Pos. 1","Verb","Mittelfeld","Ende"],[["Ich","bin","letztes Jahr · aus Neugier · ganz spontan · nach Kanada","ausgewandert."],["Aus Neugier","bin","ich letztes Jahr ganz spontan nach Kanada","ausgewandert."]])+
 UL_(["Was auf Position 1 steht, wird betont; das Subjekt folgt dann direkt nach dem Verb.","Dativ meist vor der Zeitangabe, Akkusativ nach den Angaben (temporal, kausal, modal) und vor oder nach der Ortsangabe.","Zwei Nomen: Dativ vor Akkusativ. Pronomen vor Nomen. Zwei Pronomen: Akkusativ vor Dativ (Ich gebe <b class=e>es ihm</b>).","Präpositionalergänzungen stehen am Ende des Mittelfelds: Sie wartet seit Wochen <b class=e>auf eine Antwort</b>."])},
{id:"r_neg",grp:"satz",lv:"B2",src:"B2 · Kapitel 1",t:"Negation",kw:"nicht kein nie niemand nichts nirgends un- -los",t2:["neg"],
 short:"kein vor Nomen ohne Artikel oder mit ein, sonst nicht. Ganzer Satz verneint → nicht steht möglichst weit hinten.",
 ex:["Ich habe <b class=e>keine</b> Zeit. Ich komme heute <b class=e>nicht</b>.", "Sie war <b class=e>noch nie</b> in Wien. Er wohnt <b class=e>nicht mehr</b> hier."],
 body:T_(["positiv","negativ"],[["etwas","nichts"],["jemand / alle","niemand"],["irgendwo / überall","nirgendwo / nirgends"],["schon / bereits","noch nicht"],["schon (ein)mal","noch nie"],["immer","nie / niemals"],["(immer) noch","nicht mehr / nie mehr"]])+
 UL_(["<strong>Position von nicht:</strong> am Satzende, aber vor dem zweiten Verbteil (Partizip, Infinitiv, Präfix), vor Adjektiven, vor Präpositionalergänzungen und Ortsangaben.","Verneint nicht nur einen Satzteil, steht es direkt davor: <b class=e>Nicht</b> sie hat das gesagt, sondern ihr Bruder.","<strong>Wortbildung:</strong> un- (unklar), in-/il-/ir- (intolerant, illegal, irreal), des-/dis- (das Desinteresse), miss- (missverstehen), -los / -frei / -leer (arbeitslos, alkoholfrei, inhaltsleer), Nicht- (der Nichtraucher)."])},
{id:"r_ns",grp:"satz",lv:"G",t:"Nebensätze und ihre Konnektoren",kw:"weil obwohl wenn als nachdem bevor während damit sodass seit bis sobald ob",t2:["ns"],
 short:"Konnektor + Subjekt + … + konjugiertes Verb am Ende. Steht der Nebensatz vorn, folgt im Hauptsatz sofort das Verb.",
 body:T_(["Bedeutung","Konnektoren"],[["Grund","weil, da"],["Gegengrund","obwohl"],["Bedingung","wenn, falls, sofern"],["Zeit: gleichzeitig","als (einmal, Vergangenheit), wenn (wiederholt), während, solange"],["Zeit: vorher / nachher","nachdem (+ Plusquamperfekt), bevor"],["Zeit: Beginn / Ende","seit(dem), bis, sobald"],["Zweck","damit, um … zu"],["Folge","sodass, so …, dass"],["Art und Weise","indem, dadurch, dass"],["indirekte Ja/Nein-Frage","ob"]])+
 "<p>Zeitenwechsel bei nachdem: Präsens ↔ Perfekt, Präteritum ↔ Plusquamperfekt.</p>"},
{id:"r_ka",grp:"satz",lv:"G",t:"Konnektoren mit Inversion",kw:"deshalb trotzdem außerdem stattdessen sonst denn aber Position 0",t2:["ka"],
 short:"deshalb, trotzdem, außerdem, sonst usw. stehen auf Position 1, das Verb folgt sofort. und, aber, oder, denn, sondern stehen auf Position 0.",
 body:T_(["Bedeutung","Inversion (Position 1)","Position 0 (keine Inversion)"],[["Folge","deshalb, deswegen, daher, darum, folglich","—"],["Gegengrund","trotzdem, dennoch","aber"],["Grund","—","denn"],["Ergänzung","außerdem, zudem","und"],["Alternative","sonst, stattdessen","oder, sondern"]])+
 EX_(["Ich war krank, <b class=e>deshalb bin</b> ich zu Hause geblieben.","Ich war krank, <b class=e>denn ich hatte</b> Fieber."])},
{id:"r_zw",grp:"satz",lv:"B2",src:"B2 · Kapitel 3",t:"Zweiteilige Konnektoren",kw:"sowohl als auch weder noch entweder oder nicht nur sondern auch zwar aber einerseits andererseits je desto",t2:["zw"],
 short:"Sie verbinden Sätze oder Satzteile und zeigen die Beziehung genau: Aufzählung, Alternative, Gegensatz, Vergleich.",
 ex:["Ich spreche <b class=e>sowohl</b> Arabisch <b class=e>als auch</b> Französisch.", "Das Zimmer ist <b class=e>zwar</b> klein, <b class=e>aber</b> sehr hell."],
 body:T_(["Funktion","Konnektor","Beispiel"],[["Aufzählung","nicht nur …, sondern auch / sowohl … als auch","Sie spricht sowohl Arabisch als auch Französisch."],["negative Aufzählung","weder … noch","Ich habe weder Zeit noch Geld."],["Alternative","entweder … oder","Entweder wir fahren heute oder gar nicht."],["Einschränkung","zwar …, aber","Das Zimmer ist zwar klein, aber hell."],["Gegensatz","einerseits …, andererseits","Einerseits mag ich die Stadt, andererseits ist sie teuer."],["Vergleich","je …, desto / umso","Je mehr ich übe, desto sicherer werde ich."]])+
 "<p>Komma steht immer bei nicht nur …, sondern auch · zwar …, aber · einerseits …, andererseits · je …, desto.</p>"},
{id:"r_inf",grp:"satz",lv:"B2",src:"B2 · Kapitel 3",t:"Infinitiv mit zu, um … zu, ohne … zu, (an)statt … zu",kw:"zu Infinitiv um zu damit ohne dass anstatt",t2:["inf"],
 short:"zu + Infinitiv nach vielen Verben und Ausdrücken. Nach Modalverben nie. Gleiches Subjekt → Infinitiv, verschiedene Subjekte → damit, ohne dass, (an)statt dass.",
 ex:["Ich lerne Deutsch, <b class=e>um</b> in Deutschland <b class=e>zu</b> studieren.", "Er ging, <b class=e>ohne</b> sich <b class=e>zu</b> verabschieden."],
 body:T_(["Bedeutung","gleiches Subjekt","verschiedene Subjekte"],[["Zweck","Ich rufe an, um einen Termin zu vereinbaren.","Ich rufe an, damit die Firma ein Angebot schickt."],["Einschränkung","Er ging, ohne sich zu verabschieden.","Er ging, ohne dass jemand es merkte."],["Alternative","Statt zu telefonieren, schreibe ich eine Mail.","Statt dass wir telefonieren, schreibe ich."]])+
 UL_(["Trennbare Verben: an<b class=e>zu</b>rufen, ein<b class=e>zu</b>kaufen.","Infinitiv Perfekt: gelöst zu haben, angekommen zu sein.","damit geht auch bei gleichem Subjekt: Ich rufe an, damit ich einen Termin bekomme."])},
{id:"r_vergl",grp:"satz",lv:"B2",src:"B2 · Kapitel 2 und 6",t:"Vergleichssätze: als, wie, je … desto, als ob",kw:"als wie je desto umso als ob als wenn irreal",t2:["vergl","komp"],
 short:"Gleichheit mit wie, Ungleichheit mit als. je … desto verbindet zwei Komparative. Irreale Vergleiche stehen im Konjunktiv II.",
 ex:["Es ist teurer, <b class=e>als</b> ich dachte. Es ist so teuer, <b class=e>wie</b> ich dachte.", "<b class=e>Je</b> mehr ich lese, <b class=e>desto</b> besser schreibe ich."],
 body:UL_(["<strong>Gleichheit:</strong> (genau)so + Grundform + wie: Es ist so teuer, <b class=e>wie</b> ich dachte.","<strong>Ungleichheit:</strong> Komparativ + als, anders als, nichts anderes als: Es ist teurer, <b class=e>als</b> ich dachte.","<strong>je … desto/umso:</strong> je + Komparativ (Nebensatz, Verb am Ende), desto/umso + Komparativ + Verb: <b class=e>Je</b> länger ich warte, <b class=e>desto</b> nervöser werde ich. Oft konditional: wenn …, dann …"])+
 "<p><strong>Irrealer Vergleich</strong> nach Verben wie aussehen, sich fühlen, tun, sich verhalten, es kommt mir vor. Der Vergleichssatz steht immer nach dem Hauptsatz.</p>"+
 EX_(["Er tut so, <b class=e>als ob</b> er alles <b class=e>wüsste</b>.","Sie sieht aus, <b class=e>als hätte</b> sie nicht geschlafen.","Es kommt mir vor, <b class=e>als wenn</b> wir uns schon lange <b class=e>kennen würden</b>."])},
{id:"r_rel",grp:"satz",lv:"G",t:"Relativsätze",kw:"der die das den dem denen dessen deren wo was Relativpronomen",t2:["rel"],
 short:"Genus und Zahl vom Bezugswort, Kasus aus dem Relativsatz. Formen wie der Artikel, außer Dativ Plural denen und Genitiv dessen/deren.",
 body:T_(["","mask.","fem.","neutr.","Plural"],[["Nom.","der","die","das","die"],["Akk.","den","die","das","die"],["Dat.","dem","der","dem","<b>denen</b>"],["Gen.","<b>dessen</b>","<b>deren</b>","<b>dessen</b>","<b>deren</b>"]])+
 UL_(["Präposition steht vor dem Relativpronomen: die Kollegin, <b class=e>mit der</b> ich arbeite.","Orte: wo, wohin, woher; bei Städten und Ländern immer: Sie kommt aus Rabat, <b class=e>wo</b> auch ihre Familie lebt.","was nach das, etwas, alles, nichts und nach einem ganzen Satz: Alles, <b class=e>was</b> du sagst, stimmt."])},
{id:"r_wer",grp:"satz",lv:"B2",src:"B2 · Kapitel 4",t:"Relativsätze mit wer",kw:"wer wen wem der den dem unbestimmte Person Sprichwort",t2:["wer"],
 short:"wer beschreibt eine unbestimmte Person (= jeder, der …). Der Nebensatz steht vorn, der Hauptsatz beginnt mit der/den/dem.",
 ex:["<b class=e>Wer</b> viel liest, (<b class=e>der</b>) schreibt besser.", "<b class=e>Wem</b> du vertraust, <b class=e>dem</b> erzählst du alles."],
 body:T_(["Nebensatz","Hauptsatz"],[["Wer viel liest (Nom.),","(der) weiß viel. (Nom.)"],["Wer zu spät kommt (Nom.),","den bestraft das Leben. (Akk.)"],["Wem du vertraust (Dat.),","dem erzählst du alles. (Dat.)"],["Wen das interessiert (Akk.),","der kann sich melden. (Nom.)"]])+
 "<p>Jedes Pronomen bekommt den Kasus von seinem eigenen Verb. Sind beide gleich, kann der/den/dem wegfallen.</p>"},
{id:"r_modsatz",grp:"satz",lv:"B2",src:"B2 · Kapitel 7",t:"Modalsätze: indem, dadurch, dass",kw:"indem dadurch dass ohne dass Mittel Methode wie",t2:["modsatz"],
 short:"Modalsätze sagen, wie etwas geschieht. indem nennt das Mittel. dadurch, dass ist zweiteilig und oft auch kausal.",
 ex:["Man lernt, <b class=e>indem</b> man übt.","Die Sprache verschwand <b class=e>dadurch, dass</b> niemand sie weitergab.","<b class=e>Dadurch, dass</b> er umzog, verlor er den Kontakt."],
 body:"<p>indem wird immer zusammengeschrieben. Nicht verwechseln mit dem Relativsatz: das Buch, <b class=e>in dem</b> alles steht. Die nominale Variante ist durch + Akkusativ: <b class=e>durch</b> regelmäßiges Üben.</p>"},
{id:"r_iq",grp:"satz",lv:"G",t:"Indirekte Fragen",kw:"ob wann wo wie indirekte Frage höflich",t2:["iq"],
 short:"W-Frage → Fragewort + … + Verb am Ende. Ja/Nein-Frage → ob + … + Verb am Ende.",
 ex:["Können Sie mir sagen, <b class=e>wann</b> der Kurs <b class=e>beginnt</b>?","Ich weiß nicht, <b class=e>ob</b> das Büro heute <b class=e>geöffnet ist</b>."]},
{id:"r_kon1",grp:"satz",lv:"C1",src:"C1 · Kapitel 1",t:"Konnektoren: Bedingung und Folge",kw:"außer wenn es sei denn folglich somit demnach infolgedessen sonst andernfalls dann",t2:["kon1"],
 short:"außer wenn und es sei denn schränken eine Aussage ein. folglich, somit, demnach nennen eine Folge, sonst und andernfalls eine negative Folge.",
 ex:["Ich komme, <b class=e>außer wenn</b> es regnet.", "Beeil dich, <b class=e>sonst</b> verpasst du den Zug."],
 body:T_(["Konnektor","leitet ein","Bedeutung","Beispiel"],[["wenn, falls","Nebensatz","Bedingung","Ich komme, wenn ich Zeit habe."],["außer wenn","Nebensatz","Einschränkung (= wenn … nicht)","Ich komme, außer wenn es regnet."],["es sei denn","Hauptsatz","Einschränkung","Ich komme, es sei denn, es regnet."],["dann","Hauptsatz","meist positive Folge","Mach eine Pause, dann geht es besser."],["folglich, somit, demnach, infolgedessen","Hauptsatz","Folge","Er hat gelogen, folglich vertraut ihm niemand."],["sonst, andernfalls","Hauptsatz","negative Folge","Beeil dich, sonst kommst du zu spät."]])},
{id:"r_kon2",grp:"satz",lv:"C1",src:"C1 · Kapitel 9",t:"Konnektoren: allerdings, vielmehr, mittlerweile …",kw:"allerdings dagegen demgegenüber stattdessen vielmehr bis dahin daraufhin gleichzeitig inzwischen mittlerweile währenddessen",t2:["kon2"],
 short:"Diese Konnektoren leiten immer einen Hauptsatz ein und machen Texte flüssiger.",
 body:T_(["Bedeutung","Konnektor","Beispiel"],[["Einschränkung","allerdings","Die Wohnung ist schön. Allerdings ist sie laut."],["Gegensatz","dagegen, demgegenüber","Er liebt die Stadt, ich dagegen das Land."],["Alternative","stattdessen","Ich wollte fliegen. Stattdessen nahm ich den Zug."],["Korrektur","vielmehr","Es ist kein Zufall. Vielmehr steckt Absicht dahinter."],["Zeit","bis dahin, daraufhin, gleichzeitig, inzwischen, mittlerweile, währenddessen","Ich habe mich beschwert. Daraufhin bekam ich ein neues Zimmer."]])},
{id:"r_subjobj",grp:"satz",lv:"C1",src:"C1 · Kapitel 3",t:"Subjekt- und Objektsätze",kw:"dass Satz Infinitivsatz Subjektsatz Objektsatz verbalisieren",t2:["subjobj"],
 short:"Ein Subjekt oder Akkusativobjekt kann als dass-Satz oder Infinitivsatz formuliert werden. Das macht Texte verbaler und leichter lesbar.",
 ex:["Die Angabe falscher Daten ist verboten. → Es ist verboten, falsche Daten <b class=e>anzugeben</b>.", "Er fürchtet Kritik. → Er fürchtet, <b class=e>kritisiert zu werden</b>."],
 body:T_(["Nominal","Verbal"],[["Die Angabe falscher Daten ist verboten.","Es ist verboten, falsche Daten anzugeben."],["Viele fürchten eine Absage.","Viele fürchten, eine Absage zu bekommen."],["Sie befürchtet die Kritik der Chefin.","Sie befürchtet, dass die Chefin sie kritisiert. / … von der Chefin kritisiert zu werden."]])+
 "<p>Infinitivsatz nur, wenn das Subjekt des Nebensatzes im Hauptsatz vorkommt oder man ist. Manchmal muss man dafür ins Passiv wechseln.</p>"},
{id:"r_weiterf",grp:"satz",lv:"C1",src:"C1 · Kapitel 3",t:"Weiterführende Nebensätze",kw:"was worüber wofür weshalb weswegen kommentieren",t2:["weiterf"],
 short:"Sie beziehen sich auf die ganze Aussage des Hauptsatzes und kommentieren oder führen sie weiter. Sie stehen immer danach.",
 ex:["Er hat bestanden, <b class=e>was</b> alle überrascht hat.","Ich werde oft unterbrochen, <b class=e>worüber</b> ich mich ärgere.","Der Zug fiel aus, <b class=e>weshalb</b> ich zu spät kam."],
 body:"<p>Einleitung mit was, wo(r) + Präposition (je nach Verb: sich ärgern über → worüber) oder weshalb / weswegen. Bezieht sich das Pronomen nur auf ein Nomen, ist es ein normaler Relativsatz.</p>"},
{id:"r_zuals",grp:"satz",lv:"C1",src:"C1 · Kapitel 5",t:"Negative Konsekutivsätze",kw:"zu um zu als dass so dass nicht Folge",t2:["zuals"],
 short:"zu + Adjektiv im Hauptsatz drückt aus, dass etwas deshalb nicht passiert. Nebensatz mit um … zu (gleiches Subjekt) oder als dass + Konjunktiv II.",
 ex:["Das Wasser ist <b class=e>zu</b> kalt, <b class=e>um</b> darin <b class=e>zu</b> schwimmen.", "Er ist <b class=e>zu</b> müde, <b class=e>als dass</b> er fahren <b class=e>könnte</b>."],
 body:T_(["zu …, um zu / als dass","so …, dass … nicht"],[["Das Wasser ist zu kalt, um zu schwimmen.","Das Wasser ist so kalt, dass man nicht schwimmen kann."],["Er ist zu müde, als dass er fahren könnte.","Er ist so müde, dass er nicht fahren kann."]])+
 "<p>Im Satz mit als dass steht kein nicht: Die Verneinung steckt schon im zu.</p>"},
{id:"r_infz",grp:"satz",lv:"C1",src:"C1 · Kapitel 6",t:"Infinitivsätze in Gegenwart und Vergangenheit",kw:"zu haben zu sein worden zu sein zu werden Infinitiv Perfekt Passiv",t2:["infz","inf"],
 short:"Gleichzeitig: Infinitiv Präsens. Vorher: Infinitiv Perfekt. Beides gibt es aktiv und passiv.",
 ex:["Ich bin froh, die Prüfung <b class=e>bestanden zu haben</b>.", "Er hofft, bald <b class=e>befördert zu werden</b>."],
 body:T_(["","Aktiv","Passiv"],[["Präsens","zu fragen","gefragt zu werden"],["Perfekt","gefragt zu haben / gekommen zu sein","gefragt worden zu sein"]])+
 EX_(["Sie ist froh, die Prüfung <b class=e>bestanden zu haben</b>.","Er hofft, bald <b class=e>befördert zu werden</b>.","Sie erinnert sich, oft <b class=e>getröstet worden zu sein</b>."])+
 "<p>Mit Modalverb im Präsens: Er glaubt, helfen <b class=e>zu können</b>. In der Vergangenheit nimmt man mit Modalverb meist einen dass-Satz.</p>"},
{id:"r_kondc1",grp:"satz",lv:"C1",src:"C1 · Kapitel 10",t:"Konditionalsätze ohne wenn, Partizipialgruppen",kw:"uneingeleitet Verb Position 1 hätte genau betrachtet kurz gesagt abgesehen verglichen angenommen",t2:["kondc1"],
 short:"Ohne wenn steht das Verb auf Position 1. Partizipialgruppen sind feste, verkürzte Bedingungen.",
 ex:["<b class=e>Hast</b> du Zeit, (dann) komm vorbei.", "<b class=e>Genau betrachtet</b> ist das Problem klein."],
 body:T_(["mit wenn","ohne wenn"],[["Wenn du Zeit hast, komm vorbei.","Hast du Zeit, (dann) komm vorbei."],["Wenn ich das gewusst hätte, …","Hätte ich das gewusst, …"],["Wenn Sie Fragen haben sollten, …","Sollten Sie Fragen haben, …"]])+
 "<p><strong>Partizipialgruppen:</strong> genau betrachtet, kurz gesagt, anders formuliert, grob geschätzt, im Grunde genommen, streng genommen. Mit Ergänzung: abgesehen von + D, verglichen mit + D, ausgehend von + D, angenommen, dass …</p>"},

/* ---------------- Stil und Textgrammatik ---------------- */
{id:"r_es",grp:"stil",lv:"B2",src:"B2 · Kapitel 2",t:"Das Wort es",kw:"es Platzhalter es gibt es geht um Wetter",t2:["es"],
 short:"es kann Pflicht sein (Wetter, feste Wendungen) oder einen dass-Satz bzw. Infinitiv ankündigen. Steht dieser vorn, fällt es weg.",
 ex:["<b class=e>Es</b> geht um deine Bewerbung.", "Ich finde <b class=e>es</b> wichtig, pünktlich zu sein."],
 body:UL_(["<strong>Pflicht als Subjekt:</strong> Wetter (es regnet), Zeit (es ist spät), feste Wendungen: es gibt, es geht um, es handelt sich um, es kommt auf … an, es fehlt an.","<strong>Pflicht als Objekt:</strong> es eilig haben, es ernst meinen, es gut haben, es weit bringen. Als Objekt nie auf Position 1.","<strong>Platzhalter:</strong> <b class=e>Es</b> ist wichtig, dass alle kommen. → Dass alle kommen, ist wichtig. Ich finde <b class=e>es</b> schön, dich zu sehen.","Im unpersönlichen Passiv nur auf Position 1: Es wird getanzt. → Heute wird getanzt."])},
{id:"r_nvv",grp:"stil",lv:"B2",src:"B2 · Kapitel 4",t:"Nomen-Verb-Verbindungen",kw:"Funktionsverbgefüge Entscheidung treffen Rolle spielen in Kraft treten",t2:["nvv"],
 short:"Das Verb hat kaum Bedeutung, das Nomen trägt sie. Typisch für Schriftsprache und Nachrichten.",
 ex:["Wir müssen bis Freitag eine Entscheidung <b class=e>treffen</b>.", "Pünktlichkeit <b class=e>spielt</b> in Deutschland eine große Rolle."],
 body:T_(["Verbindung","Bedeutung"],[["eine Entscheidung treffen","entscheiden"],["eine Frage stellen","fragen"],["Kritik üben","kritisieren"],["Abschied nehmen","sich verabschieden"],["die Flucht ergreifen","fliehen"],["eine Rolle spielen","wichtig sein"],["unter Druck stehen","gestresst sein"],["in Betracht ziehen","als Möglichkeit sehen"],["in Frage stellen","bezweifeln"],["in Kraft treten","gültig werden"],["zur Sprache bringen","ansprechen"],["Beachtung finden","beachtet werden (passivisch)"]])},
{id:"r_textz",grp:"stil",lv:"B2",src:"B2 · Kapitel 7",t:"Textzusammenhang",kw:"Kohäsion Verweis Pronomen damals dort dabei darüber Synonym",t2:["textz"],
 short:"Gute Texte verweisen nach vorn und zurück, statt Wörter zu wiederholen.",
 ex:["Wir waren in Hamburg. <b class=e>Dort</b> haben wir den Hafen besucht.", "Viele ziehen in die Städte. <b class=e>Das</b> hat Folgen für die Dörfer."],
 body:T_(["Mittel","Beispiele","Funktion"],[["Artikelwörter","der, dieser, sein","zeigen, ob etwas schon genannt wurde"],["Pronomen","er, das, deren, keiner","verweisen auf Nomen oder ganze Sätze"],["Zeit und Ort","damals, danach, dort, hier","ordnen Ereignisse ein"],["Konnektoren","deshalb, trotzdem, sowohl … als auch","zeigen logische Beziehungen"],["Präpositionaladverbien","darüber, dabei, daran","stehen für Satzteile oder Sätze"],["Synonyme","Wien → die Hauptstadt → die Stadt","vermeiden Wiederholung"]])},
{id:"r_nom",grp:"stil",lv:"B2",t:"Nominalstil: Grundlagen",kw:"wegen trotz während bei nach vor seit zu durch Nominalstil",t2:["nom"],
 short:"Nebensätze werden zu Präpositionalgruppen. Das ist typisch für Berichte und Fachtexte.",
 ex:["<b class=e>weil</b> der Zug Verspätung hatte → <b class=e>wegen der</b> Verspätung des Zuges", "<b class=e>indem</b> man übt → <b class=e>durch</b> Üben"],
 body:T_(["Nebensatz","Präposition + Nomen"],[["weil der Zug Verspätung hatte","wegen / aufgrund der Verspätung (+ G)"],["obwohl es regnete","trotz des Regens (+ G)"],["während wir aßen","während des Essens (+ G)"],["wenn es Probleme gibt","bei Problemen (+ D)"],["nachdem ich angekommen war","nach meiner Ankunft (+ D)"],["bevor ich abreise","vor meiner Abreise (+ D)"],["seit ich umgezogen bin","seit meinem Umzug (+ D)"],["damit die Kosten sinken","zur Senkung der Kosten (+ D)"],["indem man übt","durch Üben (+ A)"]])},
{id:"r_nomverb",grp:"stil",lv:"B2",src:"B2 · Kapitel 9",t:"Nominalisierung von Verben",kw:"Nomen aus Verben -ung -nis -ion Genitiv durch von",t2:["nomverb"],
 short:"Aus Verben werden Nomen mit typischen Endungen. Die Ergänzungen ändern sich dabei: Subjekt → Genitiv, Handelnder → durch.",
 ex:["entscheiden → <b class=e>die Entscheidung</b>, erleben → <b class=e>das Erlebnis</b>", "Die Preise steigen. → <b class=e>der Anstieg der Preise</b>"],
 body:T_(["Muster","Verb → Nomen"],[["Stamm, oft mit Vokalwechsel","abbauen → der Abbau, wählen → die Wahl"],["das + Infinitiv","lernen → das Lernen"],["-ung (feminin)","entstehen → die Entstehung"],["-e","folgen → die Folge, helfen → die Hilfe"],["-nis","erleben → das Erlebnis, erkennen → die Erkenntnis"],["-(t)ion","reagieren → die Reaktion"]])+
 EX_(["Der Körper reagiert auf Musik. → die Reaktion <b class=e>des Körpers</b> auf Musik","Musik senkt den Blutdruck. → die Senkung <b class=e>des Blutdrucks durch</b> Musik","Musik baut Stress ab. → der Abbau <b class=e>von</b> Stress <b class=e>durch</b> Musik"])},
{id:"r_mp",grp:"stil",lv:"B2",src:"B2 · Kapitel 9",t:"Modalpartikeln",kw:"doch ja mal denn aber eben halt eigentlich schon etwa",t2:["mp"],
 short:"Kleine Wörter der gesprochenen Sprache, die Gefühle und Absichten zeigen. Sie stehen meist direkt nach dem Verb bzw. den Pronomen.",
 ex:["Komm <b class=e>doch</b> mit!", "Wie heißt du <b class=e>denn</b>?"],
 body:T_(["Partikel","Wirkung","Beispiel"],[["aber","Überraschung, Freundlichkeit","Das ist aber schön!"],["doch","Ermunterung, Empörung, Erinnerung","Komm doch mit! Das ist doch unmöglich!"],["ja","Überraschung, Bekanntes","Du bist ja auch hier!"],["mal","macht Bitten weicher","Hilf mir mal!"],["denn","interessierte Frage","Wie geht's dir denn?"],["eben / halt","so ist es nun mal","Das ist eben so."],["eigentlich","neues Thema, höfliche Frage","Wie heißt du eigentlich?"],["etwa","befürchtete Ja-Antwort","Hast du etwa alles gegessen?"]])},
{id:"r_pa",grp:"stil",lv:"B2",src:"B2 · Kapitel 10",t:"Partizipien als Adjektive",kw:"Partizip I Partizip II Partizipialattribut steigend bestellt",t2:["pa"],
 short:"Partizip I (Infinitiv + d) = aktiv und gleichzeitig. Partizip II = meist passiv oder abgeschlossen. Vor dem Nomen mit Adjektivendung.",
 ex:["die <b class=e>steigenden</b> Mieten (= die Mieten, die steigen)", "die gestern <b class=e>bestellten</b> Bücher (= die Bücher, die gestern bestellt wurden)"],
 body:T_(["Partizipialattribut","Relativsatz"],[["die seit Jahren steigend<b>en</b> Mieten","die Mieten, die seit Jahren steigen"],["ein schnell ausgelöst<b>er</b> Notruf","ein Notruf, der schnell ausgelöst wird"],["der auf der Messe vorgestellt<b>e</b> Roboter","der Roboter, der auf der Messe vorgestellt worden ist"]])+
 "<p>Alles, was im Relativsatz steht, kommt zwischen Artikel und Partizip.</p>"},
{id:"r_rede",grp:"stil",lv:"C1",src:"C1 · Kapitel 2",t:"Redewiedergabe",kw:"laut zufolge nach wie Konjunktiv I Quelle zitieren",t2:["rede","konj1"],
 short:"Fremde Aussagen gibt man mit Präpositionen, einem wie-Satz oder in indirekter Rede wieder.",
 ex:["<b class=e>Laut</b> der Studie schlafen wir zu wenig.", "<b class=e>Wie</b> die Autorin schreibt, ist Lesen wichtig."],
 body:T_(["Mittel","Stellung","Beispiel"],[["laut + Dativ","vor dem Nomen","Laut der Studie schlafen wir zu wenig."],["nach + Dativ","vor oder nach dem Nomen","Nach Angaben der Polizei … / Meiner Meinung nach …"],["zufolge + Dativ","nach dem Nomen","Der Studie zufolge schlafen wir zu wenig."],["wie-Satz","Nebensatz vorn","Wie die Autorin schreibt, …"],["Konjunktiv I","indirekte Rede","Sie sagt, sie sei überzeugt."]])},
{id:"r_nvc1",grp:"stil",lv:"C1",src:"C1 · Kapitel 2, 4, 5, 6, 9",t:"Nominalisierung und Verbalisierung",kw:"Nominalform Verbalform temporal kausal modal konzessiv final konditional Präpositionalergänzung",t2:["nvtk","nvkf","nvpe"],
 short:"Fachtexte nutzen die Nominalform, gesprochene Sprache die Verbalform. Auf C1-Niveau muss man in beide Richtungen umformen können.",
 ex:["<b class=e>Weil</b> die Konkurrenz stark ist … ↔ <b class=e>Wegen der</b> starken Konkurrenz …", "<b class=e>Wenn</b> es regnet … ↔ <b class=e>Bei</b> Regen …"],
 body:T_(["Bedeutung","Verbalform (Konnektor)","Nominalform (Präposition)"],[["Zeit","seit(dem)","seit + D"],["","nachdem","nach + D"],["","als, wenn","bei + D"],["","bis","bis zu + D"],["","bevor","vor + D"],["","während","während + G"],["Grund","weil, da","wegen, aufgrund + G"],["Art und Weise","indem, dadurch, dass","durch + A"],["Gegengrund","obwohl, trotzdem, zwar … aber","trotz + G"],["Zweck","um … zu, damit","zu + D, für + A"],["Bedingung","wenn, falls, sofern","bei + D"],["","wenn … nicht","ohne + A"]])+
 "<p><strong>Umformen:</strong> Akkusativ/Dativ → Präpositionalattribut oder Genitiv; Personalpronomen → Possessivartikel; Adverb → Adjektiv; transitives Verb: Objekt → Genitiv, Handelnder → durch + A; intransitives Verb: Subjekt → Genitiv.</p>"+
 EX_(["Weil die Preise <b class=e>stark</b> steigen, … → Wegen des <b class=e>starken</b> Anstiegs der Preise …","Präpositionalergänzung: Ich freue mich <b class=e>auf</b> deinen Besuch. → Ich freue mich <b class=e>darauf</b>, dass du kommst."])},
{id:"r_modpart",grp:"stil",lv:"C1",src:"C1 · Kapitel 7",t:"Modales Partizip",kw:"zu Partizip I zu beachtende Regeln Gesetz Anweisung",t2:["modpart"],
 short:"zu + Partizip I + Adjektivendung. Es ersetzt einen Relativsatz im Passiv mit Modalverb.",
 ex:["die <b class=e>zu beachtenden</b> Regeln = die Regeln, die beachtet werden müssen", "ein leicht <b class=e>zu lösendes</b> Problem = ein Problem, das leicht gelöst werden kann"],
 body:T_(["modales Partizip","Relativsatz"],[["die zu beachtenden Regeln","die Regeln, die beachtet werden müssen"],["ein leicht zu lösendes Problem","ein Problem, das leicht gelöst werden kann"],["eine nicht zu unterschätzende Gefahr","eine Gefahr, die nicht unterschätzt werden darf"],["die einzureichenden Unterlagen","die Unterlagen, die eingereicht werden müssen"]])+
 "<p>Nur bei Verben, die ein Passiv bilden können. Typisch für Gesetze, Formulare, Anweisungen und wissenschaftliche Texte.</p>"}
];
const REFI=Object.fromEntries(REF.map(r=>[r.id,r]));
