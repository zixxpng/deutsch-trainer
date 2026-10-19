/* ===== persisted decks (no repeats until the whole pool has been seen) ===== */
let DECKS=store.get("kt4-decks",{});
function deckNext(id,n){
  let d=DECKS[id];
  if(!d||!d.q||d.n!==n||!d.q.length){d={n,q:shuffle([...Array(n).keys()])};
    const last=DECKS[id]&&DECKS[id].last;if(last!=null&&d.q.length>1&&d.q[d.q.length-1]===last){d.q.unshift(d.q.pop())}}
  const i=d.q.pop();d.last=i;DECKS[id]=d;store.set("kt4-decks",DECKS);return i;
}

/* ===== pronoun bank ===== */
const PR=[
 ["Ich habe Imane angerufen und ___ alles erzählt.","sie (Imane)",["sie","ihr","ihnen","ihre"],"ihr","erzählen: Person im Dativ · sie → ihr"],
 ["Imane? Ich habe ___ gestern in der Stadt gesehen.","sie (Imane)",["sie","ihr","ihnen","Ihnen"],"sie","sehen + Akk. · sie bleibt sie"],
 ["Meine Eltern? Ich telefoniere jeden Sonntag mit ___.","sie (Pl.)",["sie","ihr","ihnen","ihren"],"ihnen","mit + Dat. · sie (Pl.) → ihnen"],
 ["Frau Becker, ich danke ___ für alles.","Sie",["Ihnen","ihnen","Sie","Ihr"],"Ihnen","danken + Dat. · Sie → Ihnen (groß)"],
 ["Herr Becker, wie geht es ___?","Sie",["Ihnen","ihnen","Ihr","Sie"],"Ihnen","es geht + Dat. · Sie → Ihnen"],
 ["Imane wohnt mit ___ Mann in Freiberg.","ihr (Imanes)",["ihrem","ihren","ihr","ihrer"],"ihrem","Nomen danach → Possessiv · mit + Dat. m → ihrem"],
 ["Ich helfe Imane und ___ Schwester beim Umzug.","ihr (Imanes)",["ihrer","ihre","ihr","ihren"],"ihrer","helfen + Dat. f → ihrer"],
 ["Die Kinder spielen mit ___ Freunden.","ihr (der Kinder)",["ihren","ihnen","ihrem","ihre"],"ihren","Possessiv · Dat. Pl. → ihren"],
 ["Mein Bruder hat Geburtstag. Ich schenke ___ ein Buch.","er",["ihm","ihn","er","sein"],"ihm","schenken: Person im Dativ · er → ihm"],
 ["Mein Bruder? Ich besuche ___ am Wochenende.","er",["ihn","ihm","er","sein"],"ihn","besuchen + Akk. · er → ihn"],
 ["Mein Bruder und ___ Frau kommen morgen.","sein / ihr?",["seine","ihre","sein","seiner"],"seine","Besitzer = er → sein- · die Frau, Nom. → seine"],
 ["Lisa und ___ Mann wohnen in Berlin.","sein / ihr?",["ihr","sein","ihre","ihrem"],"ihr","Besitzerin = Lisa → ihr- · der Mann, Nom. → ihr"],
 ["Die Universität unterstützt ___ Studierenden.","sein / ihr?",["ihre","seine","ihren","ihnen"],"ihre","die Universität → ihr- · Akk. Pl. → ihre"],
 ["Das Land und ___ Kultur faszinieren mich.","sein / ihr?",["seine","ihre","sein","seiner"],"seine","das Land → sein- · die Kultur → seine"],
 ["Frau Becker, ist das ___ Tasche?","Ihr (Sie)",["Ihre","ihre","Ihr","Ihren"],"Ihre","Possessiv von Sie → Ihr- · die Tasche → Ihre"],
 ["Herr Becker, haben Sie ___ Schlüsselbund gefunden?","Ihr (Sie)",["Ihren","Ihr","ihren","Ihnen"],"Ihren","der Schlüsselbund, Akk. → Ihren"],
 ["Die Gäste waren zufrieden. Wir haben ___ ein Upgrade gegeben.","sie (Pl.)",["ihnen","ihr","sie","ihren"],"ihnen","geben: Person im Dativ · sie (Pl.) → ihnen"],
 ["Die Gäste haben ___ Pässe an der Rezeption vergessen.","ihr (der Gäste)",["ihre","ihren","ihnen","ihr"],"ihre","Possessiv · Akk. Pl. → ihre"],
 ["Meine Nachbarn sind nett. Ich kenne auch ___ Kinder.","ihr (der Nachbarn)",["ihre","ihren","ihnen","ihr"],"ihre","Possessiv · Akk. Pl. → ihre"],
 ["Kennst du Lisa? Ich arbeite mit ___ zusammen.","sie (Lisa)",["ihr","ihnen","sie","ihrer"],"ihr","kein Nomen danach → Pronomen · mit + Dat. → ihr"],
 ["Wo bleibt Imane? Ich warte schon auf ___.","sie (Imane)",["sie","ihr","ihnen","ihre"],"sie","warten auf + Akk. · sie bleibt sie"],
 ["Ich habe mit Imane über ___ Arbeit gesprochen.","ihr (Imanes)",["ihre","ihrer","ihr","ihren"],"ihre","über + Akk. f → ihre"],
 ["Ich wohne vorerst bei Imane und ___ Mann.","ihr (Imanes)",["ihrem","ihren","ihr","seinem"],"ihrem","bei + Dat. m → ihrem"],
 ["Liebe Freunde, ich danke ___ für alles!","ihr (ihr alle)",["euch","ihnen","Ihnen","ihr"],"euch","danken + Dat. · ihr (Pl.) → euch"],
 ["Habt ___ heute Abend Zeit?","ihr (ihr alle)",["ihr","Sie","euch","ihnen"],"ihr","Subjekt · ihr (Pl.) bleibt ihr"],
 ["Der Professor hat ___ Studierenden geholfen.","sein / ihr?",["seinen","ihren","seine","ihnen"],"seinen","der Professor → sein- · helfen + Dat. Pl. → seinen"],
 ["Die Professorin hat ___ neues Buch vorgestellt.","sein / ihr?",["ihr","ihre","ihren","sein"],"ihr","die Professorin → ihr- · das Buch, Akk. → ihr"],
 ["Frau Müller, ich gebe ___ den Schlüssel morgen zurück.","Sie",["Ihnen","ihnen","Sie","Ihr"],"Ihnen","zurückgeben: Person im Dativ · Sie → Ihnen"],
 ["Die Kinder? Ich bringe ___ heute zur Schule.","sie (Pl.)",["sie","ihnen","ihr","ihre"],"sie","bringen + Akk. · sie bleibt sie"],
 ["Die Firma hat ___ Sitz in München.","sein / ihr?",["ihren","seinen","ihr","ihrem"],"ihren","die Firma → ihr- · der Sitz, Akk. → ihren"],
 ["Imane hat ___ beste Freundin eingeladen.","ihr (Imanes)",["ihre","ihrer","ihren","ihr"],"ihre","einladen + Akk. f → ihre"],
 ["Die Blumen gefallen ___ bestimmt, Imane liebt Tulpen.","sie (Imane)",["ihr","sie","ihnen","ihre"],"ihr","gefallen + Dat. · sie → ihr"],
 ["Meine Eltern? Das Geschenk hat ___ sehr gefallen.","sie (Pl.)",["ihnen","sie","ihr","ihren"],"ihnen","gefallen + Dat. · sie (Pl.) → ihnen"],
 ["Herr Becker, ich erinnere mich gut an ___.","Sie",["Sie","Ihnen","Ihr","ihn"],"Sie","sich erinnern an + Akk. · Sie bleibt Sie"],
 ["Mein Mitbewohner sucht ___ Handy.","sein / ihr?",["sein","seinen","ihr","seine"],"sein","das Handy, Akk. → sein (ohne Endung)"],
 ["Meine Mitbewohnerin sucht ___ Schlüsselbund.","sein / ihr?",["ihren","ihr","seinen","ihre"],"ihren","die Mitbewohnerin → ihr- · der Schlüsselbund, Akk. → ihren"]
];

