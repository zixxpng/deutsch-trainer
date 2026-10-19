/* ===== extra items for small banks (more variety, fewer repeats) ===== */
KAD.F=["K","SO","GG"];
NEG.push(
 ["Ich habe ihn nicht gesehen.",["Ich habe ihn gesehen nicht.","Ich nicht habe ihn gesehen."],"nicht steht nach dem Pronomen und vor dem Partizip am Ende."],
 ["Wir haben keinen Termin bekommen.",["Wir haben nicht Termin bekommen.","Wir haben Termin keinen bekommen."],"„einen Termin“ verneint man mit kein → keinen Termin."],
 ["Ich trinke keinen Kaffee.",["Ich trinke nicht Kaffee.","Ich trinke Kaffee kein."],"Nomen ohne Artikel → kein (mit Endung)."],
 ["Das Zimmer ist nicht sauber.",["Das Zimmer nicht ist sauber.","Das Zimmer ist kein sauber."],"Adjektive verneint man mit nicht, nie mit kein."],
 ["Er hat kein Auto.",["Er hat nicht Auto.","Er hat Auto kein."],"ein Auto → kein Auto."],
 ["Sie hat sich noch nicht entschieden.",["Sie hat sich noch entschieden nicht.","Sie hat noch nicht sich entschieden."],"Das Reflexivpronomen steht vor nicht · noch nicht vor dem Partizip."],
 ["Ich habe niemanden getroffen.",["Ich habe nicht niemanden getroffen.","Ich habe niemand nicht getroffen."],"Nur eine Verneinung · niemand im Akkusativ → niemanden."],
 ["Ich habe das Buch nie gelesen.",["Ich habe das Buch nie nicht gelesen.","Ich habe nie das Buch nicht gelesen."],"nie ersetzt nicht – keine doppelte Verneinung."],
 ["Das stimmt doch gar nicht!",["Das stimmt doch nicht gar!","Das gar stimmt doch nicht!"],"gar nicht = überhaupt nicht, immer als Block."],
 ["Ich brauche keine Hilfe, danke.",["Ich brauche nicht Hilfe, danke.","Ich brauche Hilfe keine, danke."],"Nomen ohne Artikel → keine."],
 ["Wir wohnen nicht mehr in Marokko.",["Wir wohnen kein mehr in Marokko.","Wir wohnen mehr nicht in Marokko."],"nicht mehr = früher ja, jetzt nicht."],
 ["Ich habe keine Lust mehr.",["Ich habe nicht Lust mehr.","Ich habe keine mehr Lust."],"kein + Nomen + mehr."],
 ["Der Vermieter hat mir die Kaution nicht zurückgezahlt.",["Der Vermieter hat mir die Kaution zurückgezahlt nicht.","Der Vermieter nicht hat mir die Kaution zurückgezahlt."],"nicht steht nach den Objekten und vor dem Partizip."],
 ["Das ist nicht mein Schlüssel.",["Das ist kein mein Schlüssel.","Das nicht ist mein Schlüssel."],"Mit Possessivartikel (mein, dein …) → nicht. kein nur statt ein oder ohne Artikel."],
 ["Weil ich keine Zeit hatte, bin ich nicht gekommen.",["Weil ich nicht Zeit hatte, bin ich nicht gekommen.","Weil ich keine Zeit hatte, bin ich gekommen nicht."],"keine Zeit (Nomen) · nicht vor dem Partizip."],
 ["Ich verstehe nicht, warum er nicht antwortet.",["Ich nicht verstehe, warum er antwortet nicht.","Ich verstehe nicht, warum er antwortet nicht."],"Im Nebensatz steht nicht vor dem Verb am Ende."]
);
TRENN.push(
 ["Ich ___ mir die Sache noch einmal.","überlege",["lege … über"],"überlegen (nachdenken) ist untrennbar."],
 ["Ihm ist kalt, deshalb ___ er sich eine Decke ___.","legt … über",["überlegt"],"über|legen (etwas darüberlegen) ist trennbar."],
 ["Nach dem Sport ___ ich mich schnell ___.","ziehe … um",["umziehe"],"sich um|ziehen (Kleidung wechseln) ist trennbar."],
 ["Die Polizei ___ das Gebäude.","umstellt",["stellt … um"],"umstellen (von allen Seiten umgeben) ist untrennbar."],
 ["Im März ___ wir die Uhren auf Sommerzeit ___.","stellen … um",["umstellen"],"um|stellen (ändern) ist trennbar."],
 ["Ich ___ dir das Geld morgen ___.","gebe … zurück",["zurückgebe"],"zurück|geben ist trennbar."],
 ["Ich ___ den Vertrag noch einmal genau ___.","lese … durch",["durchlese"],"durch|lesen (von Anfang bis Ende) ist trennbar."],
 ["Der Zug ___ um 8:15 Uhr ___.","fährt … ab",["abfährt"],"ab|fahren ist trennbar."],
 ["Am Samstag ___ wir mit Freunden ___.","gehen … aus",["ausgehen"],"aus|gehen ist trennbar."],
 ["Darf ich ___? Das ist meine Kollegin Frau Weber.","vorstellen",["stellen … vor"],"Infinitiv nach Modalverb: trennbare Verben bleiben zusammen (vorstellen)."],
 ["Der Arzt ___ den Patienten gründlich.","untersucht",["sucht … unter"],"untersuchen ist untrennbar."]
);
PA.push(
 ["___ sollten sich bis Freitag melden.","Die","an dem Kurs","interessierend","interessiert",2,"en","Studierenden","die Studierenden, die an dem Kurs interessiert sind"],
 ["Wir haben uns ___ angesehen.","die","neu","eröffnend","eröffnet",2,"e","Bibliothek","die Bibliothek, die neu eröffnet wurde"],
 ["___ wurden sofort beantwortet.","Die","per E-Mail","schickend","geschickt",2,"en","Fragen","die Fragen, die per E-Mail geschickt wurden"],
 ["Das ist ___.","ein","immer häufiger","auftretend","aufgetreten",1,"es","Problem","ein Problem, das immer häufiger auftritt"],
 ["Wir diskutieren über ___.","die","in der Zeitung","veröffentlichend","veröffentlicht",2,"e","Studie","die Studie, die in der Zeitung veröffentlicht wurde"],
 ["Mit ___ bin ich sehr zufrieden.","der","gestern","reparierend","repariert",2,"en","Waschmaschine","die Waschmaschine, die gestern repariert wurde"],
 ["___ haben die Klausur bestanden.","Alle","regelmäßig","teilnehmend","teilgenommen",1,"en","Studierenden","alle Studierenden, die regelmäßig teilnehmen"],
 ["Ich habe ___ unterschrieben.","den","vom Vermieter","vorbereitend","vorbereitet",2,"en","Vertrag","den Vertrag, der vom Vermieter vorbereitet wurde"],
 ["Wir müssen ___ ernst nehmen.","die","von den Gästen","äußernd","geäußert",2,"e","Kritik","die Kritik, die von den Gästen geäußert wurde"],
 ["Das sind ___.","die","am häufigsten","stellend","gestellt",2,"en","Fragen","die Fragen, die am häufigsten gestellt werden"],
 ["___ macht den Bauern Sorgen.","Der","weiter","sinkend","gesunken",1,"e","Wasserstand","der Wasserstand, der weiter sinkt"],
 ["Ich habe ___ angerufen.","die","in der Anzeige","nennend","genannt",2,"e","Nummer","die Nummer, die in der Anzeige genannt wird"],
 ["___ verursachen hohe Kosten.","Die","ständig","wechselnd","gewechselt",1,"en","Mitarbeiter","die Mitarbeiter, die ständig wechseln"]
);
WS.push(["Am Anfang","war","alles","sehr neu für mich",""],["Normalerweise","stehe","ich","um sieben Uhr","auf"],["Morgen früh","muss","ich","zum Bürgeramt","gehen"],["Letztes Jahr","haben","wir","in Marokko Urlaub","gemacht"],["Zum Schluss","möchte","ich","mich bei Ihnen","bedanken"],["Meiner Meinung nach","sollte","die Stadt","mehr Radwege","bauen"],["Im Hotel","arbeite","ich","seit zwei Jahren",""],["Aus diesem Grund","habe","ich","mich für Freiberg","entschieden"],["Damit ich die Prüfung bestehe,","übe","ich","jeden Tag",""],["Bevor ich nach Deutschland kam,","habe","ich","in Marokko","studiert"],["Sobald ich die Antwort habe,","melde","ich","mich bei Ihnen",""],["Am liebsten","würde","ich","in einer WG","wohnen"],["Ab nächster Woche","fängt","mein Praktikum","","an"],["Ohne deine Hilfe","hätte","ich","das nie","geschafft"]);
KA.push(["F","Ich habe den Bus verpasst.","musste ich ein Taxi nehmen."],["F","Die Heizung ist kaputt.","ist es in der Wohnung sehr kalt."],["F","Viele Menschen arbeiten im Homeoffice.","stehen viele Büros leer."],
 ["K","Ich hatte wenig Zeit.","habe ich den Text noch einmal korrigiert."],["K","Die Miete ist sehr hoch.","möchte ich in der Wohnung bleiben."],["K","Der Kunde war unfreundlich.","ist die Rezeptionistin höflich geblieben."],
 ["A","Das Praktikum war interessant.","war es gut bezahlt."],["A","Fahrradfahren ist gesund.","schont es die Umwelt."],
 ["S","Wir sind nicht ins Kino gegangen.","haben wir zu Hause einen Film gesehen."],
 ["SO","Zieh dich warm an.","erkältest du dich."],["SO","Wir müssen früh buchen.","sind alle Zimmer weg."],
 ["Z","Die Gäste haben eingecheckt.","haben sie ihre Koffer aufs Zimmer gebracht."],
 ["GG","Das Angebot klingt gut.","muss ich es erst mit meinem Mann besprechen."],["GG","Die Stelle ist interessant.","ist sie nur befristet."]);
ZW.push(
 ["Ich trinke ___ Kaffee ___ Tee, nur Wasser.","weder … noch",["sowohl … als auch","je … desto","zwar … aber"]],
 ["___ wir nehmen die Wohnung in der Altstadt, ___ wir bleiben im Wohnheim.","entweder … oder",["sowohl … als auch","je … desto","weder … noch"]],
 ["Die Wohnung hat ___ einen Balkon, ___ auch einen Garten.","nicht nur … sondern",["weder … noch","je … desto","entweder … oder"]],
 ["Das Hotel ist ___ modern, ___ das Personal ist unfreundlich.","zwar … aber",["sowohl … als auch","entweder … oder","je … desto"]],
 ["___ öfter ich Deutsch spreche, ___ weniger Fehler mache ich.","je … desto",["zwar … aber","sowohl … als auch","entweder … oder"]],
 ["Wir suchen Mitarbeiter mit Erfahrung ___ an der Rezeption ___ im Service.","sowohl … als auch",["weder … noch","je … desto","zwar … aber"]],
 ["Ich habe die Mail ___ gelesen, ___ noch nicht beantwortet.","zwar … aber",["weder … noch","entweder … oder","je … desto"]],
 ["Die Kinder wollen ___ Gemüse ___ Obst essen, nur Pizza.","weder … noch",["sowohl … als auch","zwar … aber","je … desto"]],
 ["___ kommst du heute mit, ___ wir gehen ohne dich.","entweder … oder",["sowohl … als auch","weder … noch","je … desto"]],
 ["Er ist ___ ein guter Koch, ___ auch ein toller Gastgeber.","nicht nur … sondern",["weder … noch","entweder … oder","je … desto"]]
);
NOM.push(
 ["Weil das Wetter schlecht war","Wegen des schlechten Wetters","wurde der Ausflug abgesagt.",["Wegen dem schlechten Wetters","Trotz des schlechten Wetters","Wegen des schlechte Wetters"]],
 ["Nachdem er angekommen war","Nach seiner Ankunft","rief er sofort seine Familie an.",["Nach seine Ankunft","Vor seiner Ankunft","Nach seinem Ankunft"]],
 ["Während sie studierte","Während ihres Studiums","arbeitete sie in einem Hotel.",["Während ihrem Studiums","Während ihr Studium","Nach ihres Studiums"]],
 ["Wenn man das Gerät benutzt","Bei der Benutzung des Geräts","muss man die Anleitung beachten.",["Bei die Benutzung des Geräts","Bei der Benutzung das Gerät","Trotz der Benutzung des Geräts"]],
 ["Obwohl die Anfrage dringend war","Trotz der Dringlichkeit der Anfrage","kam keine Antwort.",["Trotz die Dringlichkeit der Anfrage","Wegen der Dringlichkeit der Anfrage","Trotz der Dringlichkeit die Anfrage"]],
 ["Bevor das Semester beginnt","Vor Beginn des Semesters","müssen sich alle zurückmelden.",["Vor Beginn das Semester","Nach Beginn des Semesters","Vor dem Beginn das Semesters"]],
 ["Seit sie die Stelle gewechselt hat","Seit ihrem Stellenwechsel","ist sie viel zufriedener.",["Seit ihren Stellenwechsel","Seit ihres Stellenwechsels","Trotz ihres Stellenwechsels"]],
 ["Weil die Kosten gestiegen sind","Aufgrund der gestiegenen Kosten","erhöht der Vermieter die Miete.",["Aufgrund die gestiegenen Kosten","Trotz der gestiegenen Kosten","Aufgrund der gestiegene Kosten"]]
);

