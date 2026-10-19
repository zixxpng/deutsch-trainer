/* ===================== B2-GRAMMATIK: Präpositionen, Satzbau, Stil ===================== */
const ARTD={der:DER};
function npForm(g,noun,cas,det){
  const gi2={m:0,f:1,n:2,p:3}[g],ci2=CI[cas];
  let art;
  if(!det||det==="der")art=DER[ci2][gi2];else{const e=EIN[ci2][gi2];art=det+e}
  let n=noun;if(g==="p"&&cas==="D"&&!/[ns]$/.test(n))n+="n";
  return art+" "+n;
}
const CONTR={"an dem":"am","in dem":"im","von dem":"vom","zu dem":"zum","zu der":"zur","bei dem":"beim","an das":"ans","in das":"ins"};
function pp(prep,np){const a=np.split(" ")[0],r=np.slice(a.length);const k=prep+" "+a;return(CONTR[k]||k)+r}

/* ---------- Verb + Präposition ---------- */
const VP=[
 {v:"sich freuen auf",p:"auf",c:"A",f:["Ich freue mich schon {X}.","Freust du dich auch {X}?"],n:["m:Urlaub","f:Party","n:Wochenende"],da:"Ich freue mich schon ___, dich wiederzusehen.",wo:"___ freust du dich am meisten?"},
 {v:"sich freuen über",p:"über",c:"A",f:["Ich habe mich sehr {X} gefreut.","Die Gäste freuen sich {X}."],n:["n:Geschenk","f:Nachricht","m:Besuch"],da:"Ich habe mich sehr ___ gefreut, dass du angerufen hast.",wo:"___ hast du dich so gefreut?"},
 {v:"warten auf",p:"auf",c:"A",f:["Wir warten schon seit einer Stunde {X}.","Ich warte immer noch {X}."],n:["m:Bus","f:Antwort","n:Paket"],da:"Ich warte noch ___, dass der Vermieter antwortet.",wo:"___ wartest du?"},
 {v:"sich interessieren für",p:"für",c:"A",f:["Sie interessiert sich sehr {X}.","Ich interessiere mich schon lange {X}."],n:["f:Datenanalyse","m:Sport","n:Thema"],da:"Ich interessiere mich ___, wie Sprachen funktionieren.",wo:"___ interessierst du dich?"},
 {v:"sich bewerben um",p:"um",c:"A",no:["für"],f:["Ich bewerbe mich {X}.","Viele Studierende bewerben sich {X}."],n:["f:Stelle","m:Studienplatz","n:Stipendium"],da:"Ich bewerbe mich ___, in Freiberg zu studieren.",wo:"___ bewirbst du dich?"},
 {v:"teilnehmen an",p:"an",c:"D",f:["Ich nehme morgen {X} teil.","Wer nimmt alles {X} teil?"],n:["m:Workshop","f:Konferenz","n:Seminar"],da:"Ich nehme gern ___ teil.",wo:"___ nimmst du teil?"},
 {v:"sich erinnern an",p:"an",c:"A",f:["Ich erinnere mich gern {X}.","Erinnerst du dich noch {X}?"],n:["m:Tag","f:Reise","n:Konzert"],da:"Ich erinnere mich gut ___, wie aufgeregt ich war.",wo:"___ erinnerst du dich?"},
 {v:"denken an",p:"an",c:"A",f:["Ich denke oft {X}.","Denk bitte {X}!"],n:["f:Prüfung","m:Termin","n:Gespräch"],da:"Denk bitte ___, die Miete zu überweisen!",wo:"___ denkst du gerade?"},
 {v:"sich gewöhnen an",p:"an",c:"A",f:["Ich habe mich schnell {X} gewöhnt.","Man gewöhnt sich {X}."],n:["n:Wetter","f:Kälte","m:Alltag"],da:"Ich habe mich ___ gewöhnt, früh aufzustehen.",wo:"___ musstest du dich gewöhnen?"},
 {v:"sich kümmern um",p:"um",c:"A",f:["Wer kümmert sich {X}?","Ich kümmere mich {X}."],n:["f:Anmeldung","m:Hund","n:Problem"],da:"Ich kümmere mich ___, dass alles pünktlich fertig ist.",wo:"___ kümmerst du dich heute?"},
 {v:"es geht um",p:"um",c:"A",f:["In dem Artikel geht es {X}.","Es geht {X}."],n:["f:Klimakrise","m:Wohnungsmarkt","n:Bildungssystem"],da:"Es geht ___, eine Lösung für alle zu finden.",wo:"___ geht es in dem Text?"},
 {v:"sich beschäftigen mit",p:"mit",c:"D",f:["In meiner Masterarbeit beschäftige ich mich {X}.","Wir beschäftigen uns im Seminar {X}."],n:["f:Datenanalyse","m:Rohstoffmarkt","n:Thema"],da:"Ich beschäftige mich gerade ___, wie man Daten visualisiert.",wo:"___ beschäftigst du dich gerade?"},
 {v:"abhängen von",p:"von",c:"D",f:["Das hängt {X} ab.","Alles hängt {X} ab."],n:["n:Wetter","f:Situation","m:Preis"],da:"Das hängt ___ ab, wie viel Zeit wir haben.",wo:"___ hängt das ab?"},
 {v:"sich beschweren über",p:"über",c:"A",f:["Der Gast beschwert sich {X}.","Viele Gäste haben sich {X} beschwert."],n:["m:Lärm","f:Klimaanlage","n:Frühstück"],da:"Der Gast beschwert sich ___, dass das Zimmer nicht fertig ist.",wo:"___ hat sich der Gast beschwert?"},
 {v:"sich beschweren bei",p:"bei",c:"D",f:["Er hat sich {X} beschwert.","Sie können sich gern {X} beschweren."],n:["f:Rezeption","m:Manager","f:Hotelleitung"]},
 {v:"sich entschuldigen für",p:"für",c:"A",f:["Ich entschuldige mich {X}.","Wir entschuldigen uns {X}."],n:["f:Verspätung","m:Fehler","n:Missverständnis"],da:"Ich entschuldige mich ___, dass ich zu spät bin.",wo:"___ entschuldigst du dich?"},
 {v:"sich entschuldigen bei",p:"bei",c:"D",f:["Ich muss mich {X} entschuldigen.","Hast du dich schon {X} entschuldigt?"],n:["f:Kundin","m:Gast","p:Nachbarn"]},
 {v:"Angst haben vor",p:"vor",c:"D",f:["Viele Studierende haben Angst {X}.","Ich habe ein bisschen Angst {X}."],n:["f:Prüfung","m:Vortrag","n:Referat"],da:"Ich habe Angst ___, vor vielen Leuten zu sprechen.",wo:"___ hast du Angst?"},
 {v:"sich vorbereiten auf",p:"auf",c:"A",f:["Ich bereite mich {X} vor.","Wie bereitest du dich {X} vor?"],no:["für"],n:["f:Prüfung","n:Vorstellungsgespräch","m:Vortrag"],da:"Ich bereite mich ___ vor, das Gespräch auf Deutsch zu führen.",wo:"___ bereitest du dich vor?"},
 {v:"sich verlassen auf",p:"auf",c:"A",f:["Man kann sich {X} verlassen.","Ich verlasse mich {X}."],n:["f:Kollegin","m:Fahrplan","n:Team"],da:"Du kannst dich ___ verlassen, dass ich pünktlich bin.",wo:"___ kann man sich hier verlassen?"},
 {v:"fragen nach",p:"nach",c:"D",f:["Der Gast hat {X} gefragt.","Hat jemand {X} gefragt?"],n:["m:Weg","f:Rechnung","n:WLAN-Passwort"],da:"Er hat ___ gefragt, wann das Frühstück beginnt.",wo:"___ hat der Gast gefragt?"},
 {v:"sprechen über",p:"über",c:"A",f:["Wir haben lange {X} gesprochen.","Lass uns morgen {X} sprechen."],n:["n:Projekt","f:Zukunft","m:Vertrag"],da:"Wir haben ___ gesprochen, wie wir das Problem lösen.",wo:"___ habt ihr gesprochen?"},
 {v:"sprechen mit",p:"mit",c:"D",f:["Ich muss dringend {X} sprechen.","Hast du schon {X} gesprochen?"],n:["m:Professor","f:Vermieterin","p:Nachbarn"]},
 {v:"diskutieren über",p:"über",c:"A",f:["Im Seminar diskutieren wir {X}.","Die Politiker diskutieren {X}."],n:["f:Digitalisierung","m:Klimawandel","n:Gesetz"],da:"Wir haben lange ___ diskutiert, ob das sinnvoll ist.",wo:"___ diskutiert ihr gerade?"},
 {v:"sich ärgern über",p:"über",c:"A",f:["Ich ärgere mich {X}.","Er hat sich sehr {X} geärgert."],n:["m:Lärm","f:Verspätung","n:Ergebnis"],da:"Ich ärgere mich ___, dass ich den Termin vergessen habe.",wo:"___ ärgerst du dich so?"},
 {v:"sich konzentrieren auf",p:"auf",c:"A",f:["Ich muss mich jetzt {X} konzentrieren.","Konzentrier dich {X}!"],n:["f:Arbeit","n:Studium","m:Text"],da:"Ich konzentriere mich ___, die Prüfung zu bestehen.",wo:"___ musst du dich konzentrieren?"},
 {v:"zweifeln an",p:"an",c:"D",f:["Niemand zweifelt {X}.","Ich zweifle nicht {X}."],n:["m:Erfolg","f:Qualität","n:Ergebnis"],da:"Ich zweifle nicht ___, dass du es schaffst.",wo:"___ zweifelst du?"},
 {v:"arbeiten an",p:"an",c:"D",f:["Ich arbeite gerade {X}.","Wir arbeiten seit Wochen {X}."],n:["f:Präsentation","n:Projekt","m:Bericht"],da:"Wir arbeiten ___, den Service zu verbessern.",wo:"___ arbeitest du gerade?"},
 {v:"leiden unter",p:"unter",c:"D",no:["an"],f:["Viele Menschen leiden {X}.","Ich leide sehr {X}."],n:["f:Hitze","m:Stress","m:Lärm"],da:"Viele leiden ___, dass sie keine Wohnung finden.",wo:"___ leidest du am meisten?"},
 {v:"sich erholen von",p:"von",c:"D",f:["Ich muss mich {X} erholen.","Hast du dich gut {X} erholt?"],n:["f:Reise","m:Stress","f:Prüfungsphase"],da:"Ich muss mich erst ___ erholen, dass ich so viel gearbeitet habe.",wo:"___ musst du dich erholen?"},
 {v:"sich einsetzen für",p:"für",c:"A",f:["Die Organisation setzt sich {X} ein.","Sie setzt sich seit Jahren {X} ein."],n:["f:Umwelt","m:Tierschutz","n:Recht auf Bildung"],da:"Ich setze mich ___ ein, dass alle die gleichen Chancen haben.",wo:"___ setzt du dich ein?"},
 {v:"hinweisen auf",p:"auf",c:"A",f:["Ich möchte Sie {X} hinweisen.","Der Professor hat uns {X} hingewiesen."],n:["f:Frist","n:Problem","m:Fehler"],da:"Ich möchte Sie ___ hinweisen, dass die Frist morgen endet.",wo:"___ hat er dich hingewiesen?"},
 {v:"sich bedanken für",p:"für",c:"A",f:["Ich bedanke mich herzlich {X}.","Wir bedanken uns {X}."],n:["f:Einladung","n:Geschenk","m:Rat"],da:"Ich möchte mich ___ bedanken, dass Sie mir geholfen haben.",wo:"___ hast du dich bedankt?"},
 {v:"sich bedanken bei",p:"bei",c:"D",f:["Ich möchte mich {X} bedanken.","Hast du dich schon {X} bedankt?"],n:["p:Gastgeber","f:Vermieterin","m:Professor"]},
 {v:"sich wenden an",p:"an",c:"A",f:["Bitte wenden Sie sich {X}.","Ich habe mich {X} gewandt."],n:["f:Rezeption","n:Sekretariat","m:Kundenservice"]},
 {v:"sich entscheiden für",p:"für",c:"A",f:["Ich habe mich {X} entschieden.","Wir entscheiden uns {X}."],n:["m:Studiengang","f:Wohnung","n:Angebot"],da:"Ich habe mich ___ entschieden, in Freiberg zu studieren.",wo:"___ hast du dich entschieden?"},
 {v:"sich informieren über",p:"über",c:"A",f:["Ich informiere mich {X}.","Haben Sie sich schon {X} informiert?"],n:["p:Studiengänge","n:Angebot","f:Anmeldung"],da:"Ich informiere mich ___, welche Unterlagen ich brauche.",wo:"___ hast du dich informiert?"},
 {v:"sich treffen mit",p:"mit",c:"D",f:["Ich treffe mich heute {X}.","Morgen treffen wir uns {X}."],n:["p:Kommilitonen","m:Tutor","f:Lerngruppe"]},
 {v:"einladen zu",p:"zu",c:"D",f:["Wir laden Sie herzlich {X} ein.","Sie hat mich {X} eingeladen."],n:["f:Feier","n:Fest","m:Empfang"],da:"Sie hat uns ___ eingeladen, das Wochenende bei ihr zu verbringen.",wo:"___ hat sie dich eingeladen?"},
 {v:"gehören zu",p:"zu",c:"D",f:["Das gehört {X}.","Diese Aufgabe gehört {X}."],n:["m:Alltag","p:Aufgaben","m:Service"]},
 {v:"sich verabschieden von",p:"von",c:"D",f:["Ich habe mich {X} verabschiedet.","Wir verabschieden uns {X}."],n:["f:Familie","p:Kollegen","m:Gast"]},
 {v:"überzeugt sein von",p:"von",c:"D",f:["Ich bin {X} überzeugt.","Nicht alle sind {X} überzeugt."],n:["f:Idee","m:Plan","n:Konzept"],da:"Ich bin ___ überzeugt, dass wir das schaffen.",wo:"___ bist du überzeugt?"},
 {v:"zufrieden sein mit",p:"mit",c:"D",f:["Der Gast ist sehr zufrieden {X}.","Bist du zufrieden {X}?"],n:["m:Service","f:Unterkunft","n:Ergebnis"],da:"Ich bin ___ zufrieden, wie das Projekt läuft.",wo:"___ bist du nicht zufrieden?"}
];
const PCONF={auf:["an","für","über"],an:["auf","für","zu"],über:["von","auf","an"],für:["auf","an","über"],mit:["von","bei","zu"],von:["über","mit","aus"],nach:["um","von","zu"],um:["für","nach","auf"],vor:["über","von","an"],zu:["an","für","nach"],bei:["mit","an","zu"],unter:["von","bei","an"]};
const PCASE={auf:"W",an:"W",über:"W",vor:"W",unter:"W",in:"W",für:"A",um:"A",mit:"D",von:"D",nach:"D",zu:"D",bei:"D",aus:"D"};
function altP(e){const stem=e.v.replace(/ \S+$/,""),sib=VP.filter(x=>x.v.replace(/ \S+$/,"")===stem).map(x=>x.p);return PCONF[e.p].filter(q=>!sib.includes(q)&&!(e.no||[]).includes(q))}
function gVP(){
  const e=VP[deckNext("vp",VP.length)],fr=pick(e.f),[g,noun]=pick(e.n).split(":");
  const np=npForm(g,noun,e.c),other=e.c==="A"?"D":"A",np2=npForm(g,noun,other);
  const a=pp(e.p,np),alts=altP(e);
  const dis=[pp(e.p,np2)];alts.forEach(q=>{const c=PCASE[q]==="W"?e.c:PCASE[q];dis.push(pp(q,npForm(g,noun,c)))});
  return{t:"mc",q:"Präposition und Kasus",s:fr.replace("{X}","___"),o:opts(a,dis),a,h:(({m:"der",f:"die",n:"das",p:"die"})[g]?({m:"der",f:"die",n:"das",p:"die"})[g]+" ":"")+noun,k:"vp|"+e.v+fr+noun,
    ex:"<strong>"+e.v+" + "+(e.c==="A"?"Akkusativ":"Dativ")+"</strong>"}
}
const daF=p=>(/^[aeiouäöü]/.test(p)?"dar":"da")+p, woF=p=>(/^[aeiouäöü]/.test(p)?"wor":"wo")+p;
function gDaWo(){
  const cand=VP.filter(e=>e.da),e=cand[deckNext("dawo",cand.length)%cand.length];
  if(Math.random()<.55){const a=daF(e.p);
    return{t:"mc",q:"da(r)- + Präposition",s:e.da,o:opts(a,altP(e).map(daF).concat([e.p+" das"])),a,k:"da|"+e.v,
      ex:e.v+" → „"+a+"“ kündigt den dass-Satz oder die Infinitivgruppe an. Vor Vokal: dar- (darauf, daran, darüber)."}}
  const a=woF(e.p),wq=e.wo.startsWith("___")?cap1(a):a;
  return{t:"mc",q:"Frage nach einer Sache",s:e.wo,o:opts(wq,altP(e).map(x=>cap1(woF(x))).concat(["Was"])),a:wq,k:"wo|"+e.v,
    ex:e.v+" → Frage nach Sachen: „"+cap1(a)+"…?“ · nach Personen: „"+cap1(e.p)+" wen/wem …?“"}
}

/* ---------- Wortstellung: Verb an Position 2 ---------- */
const WS=[["Morgen","habe","ich","einen Termin beim Bürgeramt",""],["Heute Abend","koche","ich","für meine Mitbewohner",""],["Leider","kann","ich","heute nicht","kommen"],["Eigentlich","wollte","ich","dich gestern","anrufen"],["Zum Glück","hat","der Vermieter","schnell","geantwortet"],["Am Wochenende","fahren","wir","nach Dresden",""],["Nach dem Seminar","gehe","ich","in die Mensa",""],["Im Sommer","möchte","meine Schwester","nach Marokko","fliegen"],["Gestern","habe","ich","meine Studierendenkarte","abgeholt"],["Dann","rufe","ich","Sie","zurück"],["Vielleicht","können","wir","uns morgen","treffen"],["Jeden Morgen","trinkt","mein Bruder","einen Kaffee",""],["Nächste Woche","muss","ich","den Antrag","einreichen"],["In Freiberg","gibt","es","viele Studierende",""],["Am Montag","fängt","der Kurs","","an"],["Natürlich","helfe","ich","dir",""],["Ehrlich gesagt","habe","ich","das nicht","verstanden"],["Weil ich krank war,","bin","ich","zu Hause","geblieben"],["Wenn du Zeit hast,","können","wir","heute Abend","kochen"],["Nachdem ich angekommen war,","habe","ich","meine Schwester","angerufen"],["Obwohl es regnet,","gehen","wir","spazieren",""],["Als ich klein war,","wollte","ich","Ärztin","werden"],["Falls Sie Fragen haben,","können","Sie","mich jederzeit","anrufen"],["Seit drei Monaten","wohne","ich","in Freiberg",""],["Trotzdem","bin","ich","zur Arbeit","gegangen"],["Deshalb","lerne","ich","jeden Tag Deutsch",""]];
function gWS(){
  const i=deckNext("ws",WS.length),w=WS[i],tiles=[w[1],w[2]].concat(w[3]?[w[3]]:[]).concat(w[4]?[w[4]]:[]);
  return{t:"tl",q:"Ordne den Satz. Achte auf die Position des Verbs.",pre:w[0],post:".",tiles,decoy:[],k:"ws"+i,
    ex:"Was auch immer auf Position 1 steht (Zeit, Adverb, ganzer Nebensatz): Das konjugierte Verb steht auf Position 2, das Subjekt direkt danach. Infinitiv, Partizip oder Präfix ans Ende."}
}
/* ---------- Mittelfeld: Dativ / Akkusativ / Pronomen ---------- */
const MFP=[["dem Kunden","ihm","den Kunden","ihn"],["der Kollegin","ihr","die Kollegin","sie"],["meiner Schwester","ihr","meine Schwester","sie"],["den Gästen","ihnen","die Gäste","sie"],["dem Professor","ihm","den Professor","ihn"]];
const MFV=[["gebe",[["den Schlüssel","ihn"],["die Rechnung","sie"],["das Formular","es"]]],["zeige",[["den Weg","ihn"],["das Zimmer","es"],["die Fotos","sie"]]],["erkläre",[["das Problem","es"],["die Regeln","sie"],["den Ablauf","ihn"]]],["schicke",[["die Unterlagen","sie"],["den Vertrag","ihn"],["das Angebot","es"]]],["empfehle",[["das Restaurant","es"],["den Kurs","ihn"],["die Stadtführung","sie"]]]];
function gMF(){
  const [vb,things]=pick(MFV),P=pick(MFP),T=pick(things),mode=pick(["nn","pn","np","pp"]);
  const D=mode[0]==="p"?P[1]:P[0],Dw=mode[0]==="p"?P[3]:P[2],A=mode[1]==="p"?T[1]:T[0];
  const first=mode==="nn"||mode==="pn"?[D,A]:[A,D];
  const S=x=>"Ich "+vb+" "+x.join(" ")+".";
  const a=S(first),sw=S([first[1],first[0]]);
  const fw=first.map(x=>x===D?Dw:x),sww=[fw[1],fw[0]];
  return{t:"mc",q:"Welche Reihenfolge ist richtig?",s:"Ich "+vb+" ___ . ("+(mode[0]==="p"?"Person als Pronomen":"Person als Nomen")+", "+(mode[1]==="p"?"Sache als Pronomen":"Sache als Nomen")+")",o:opts(a,[sw,S(fw),S(sww)]),a,k:"mf|"+vb+P[0]+T[0]+mode,full:a,
    ex:{nn:"Zwei Nomen: Dativ vor Akkusativ (Person vor Sache).",pn:"Pronomen vor Nomen: das kurze Pronomen steht zuerst.",np:"Pronomen vor Nomen: das Akkusativ-Pronomen kommt vor das Dativ-Nomen.",pp:"Zwei Pronomen: Akkusativ vor Dativ („ich gebe ihn ihm“)."}[mode]}
}
/* ---------- Nebensätze ---------- */
const NS=[
 ["G","Ich bleibe heute zu Hause","ich|eine starke Erkältung|habe"],["G","Wir nehmen ein Taxi","der letzte Bus|schon weg|ist"],["G","Sie lernt jeden Tag Deutsch","sie|in Deutschland|studieren|will"],["G","Ich konnte nicht schlafen","die Nachbarn|so laut|waren"],["G","Der Gast beschwert sich","das Zimmer|nicht sauber|ist"],
 ["K","Er ist zur Arbeit gegangen","er|krank|war"],["K","Wir sind spazieren gegangen","es|den ganzen Tag|geregnet|hat"],["K","Sie hat die Prüfung bestanden","sie|kaum|gelernt|hatte"],["K","Ich verstehe den Text nicht","ich|ihn|zweimal|gelesen|habe"],["K","Die Wohnung ist sehr teuer","sie|ziemlich klein|ist"],
 ["B","Ruf mich bitte an","du|Fragen|hast"],["B","Wir sagen das Picknick ab","es|morgen|regnet"],["B","Sie bekommen eine Ermäßigung","Sie|einen Studierendenausweis|haben"],["B","Melden Sie sich bitte bei uns","der Termin|nicht|passt"],
 ["N","Wir gingen spazieren","wir|zu Mittag|gegessen|hatten"],["N","Sie fand schnell eine Stelle","sie|ihr Studium|abgeschlossen|hatte"],["N","Ich rief sofort meine Schwester an","ich|in Freiberg|angekommen|war"],
 ["V","Ich trinke immer einen Kaffee","ich|zur Arbeit|gehe"],["V","Bitte lesen Sie den Vertrag genau","Sie|ihn|unterschreiben"],["V","Wir müssen noch einkaufen","die Geschäfte|schließen"],
 ["W","Ich höre gern Musik","ich|koche"],["W","Er hat telefoniert","er|Auto|gefahren|ist"],
 ["Z","Ich spreche langsam","alle|mich|verstehen"],["Z","Sie schreibt sich alles auf","sie|nichts|vergisst"],["Z","Wir stellen den Wecker","wir|den Zug|nicht verpassen"],
 ["F","Es hat stark geschneit","die Züge|nicht mehr|fuhren"],["F","Er hat verschlafen","er|den Bus|verpasst|hat"],
 ["I","Man lernt eine Sprache am besten","man|sie|jeden Tag|spricht"],["I","Sie hat viel Geld gespart","sie|jeden Tag mit dem Fahrrad|gefahren|ist"],["I","Du kannst Energie sparen","du|die Heizung|herunterdrehst"],
 ["S","Ich fahre viel Fahrrad","ich|in Freiberg|wohne"],["S","Sie ist viel ruhiger","sie|regelmäßig Yoga|macht"],
 ["E","Bitte warten Sie hier","Sie|aufgerufen|werden"],["E","Ich bleibe in der Bibliothek","sie|schließt"],
 ["SO","Ich rufe dich an","ich|angekommen|bin"],["SO","Wir fangen an","alle|da|sind"],
 ["SL","Du darfst hier wohnen","du|in Freiberg|studierst"],
 ["AO","Er tut so","er|alles|wüsste"],["AO","Sie redet mit uns","sie|die Chefin|wäre"],
 ["OD","Er hat das Hotel verlassen","jemand|etwas|gemerkt|hat"],
 ["ALS","Ich war sehr aufgeregt","ich|zum ersten Mal in Deutschland|ankam"],["ALS","Meine Schwester hat mich abgeholt","ich|in Freiberg|ankam"],
 ["WENN","Meine Oma hat sich jedes Mal gefreut","wir|sie|besucht|haben"],
 ["OB","Ich weiß nicht","der Kurs|heute|stattfindet"],["OB","Ich wollte fragen","die Bibliothek|am Sonntag geöffnet|ist"]
];
const NSC={G:["weil","da"],K:["obwohl"],B:["wenn","falls"],N:["nachdem"],V:["bevor"],W:["während"],Z:["damit"],F:["sodass"],I:["indem"],S:["seitdem","seit"],E:["bis"],SO:["sobald"],SL:["solange"],AO:["als ob"],OD:["ohne dass"],ALS:["als"],WENN:["wenn"],OB:["ob"]};
const NSD={G:["obwohl","damit","bevor"],K:["weil","damit","sodass"],B:["obwohl","nachdem","damit"],N:["obwohl","damit","falls"],V:["obwohl","sodass","damit"],W:["damit","sodass","falls"],Z:["obwohl","nachdem","während"],F:["obwohl","bevor","falls"],I:["obwohl","damit","bis"],S:["bevor","obwohl","damit"],E:["obwohl","damit","nachdem"],SO:["obwohl","damit","ohne dass"],SL:["obwohl","damit","nachdem"],AO:["weil","damit","obwohl"],OD:["damit","weil","nachdem"],ALS:["wenn","wann","ob"],WENN:["als","wann","ob"],OB:["wenn","dass","als"]};
const NSX={G:"Grund → weil / da",K:"Gegengrund (Konzession) → obwohl",B:"Bedingung → wenn / falls",N:"vorher passiert → nachdem (+ Plusquamperfekt)",V:"nachher passiert → bevor",W:"gleichzeitig → während",Z:"Ziel/Zweck → damit (bei gleichem Subjekt auch um … zu)",F:"Folge → sodass",I:"Mittel/Methode (wie?) → indem",S:"Beginn in der Vergangenheit, dauert an → seitdem / seit",E:"Endpunkt → bis",SO:"sofort danach → sobald",SL:"für die ganze Dauer → solange",AO:"irrealer Vergleich → als ob + Konjunktiv II",OD:"etwas passiert nicht → ohne dass",ALS:"einmalig in der Vergangenheit → als",WENN:"wiederholt in der Vergangenheit (jedes Mal) → wenn",OB:"indirekte Ja/Nein-Frage → ob"};
const tok=s=>s.split("|");
function gNSconn(){
  const i=deckNext("ns",NS.length),[r,m,sub]=NS[i],a=pick(NSC[r]),subS=tok(sub).join(" ");
  return{t:"mc",q:"Welcher Konnektor passt?",s:m+", ___ "+subS+".",o:opts(a,NSD[r]),a,k:"nsc"+i,ex:NSX[r]+" · Im Nebensatz steht das konjugierte Verb am Ende."}
}
function gNStiles(){
  const i=deckNext("ns2",NS.length),[r,m,sub]=NS[i],c=NSC[r][0];
  const t=tok(sub);const fin=t[t.length-1];
  return{t:"tl",q:"Bilde den Nebensatz: Verb ans Ende.",pre:m+", "+c,post:".",tiles:t,decoy:[],k:"nst"+i,ex:"Im Nebensatz: Subjekt direkt nach dem Konnektor, konjugiertes Verb („"+fin+"“) ganz am Ende. Pronomen stehen vor Nomen."}
}
const KA=[["F","Ich war krank.","bin ich zu Hause geblieben."],["F","Der Zug hatte Verspätung.","kam ich zu spät zur Vorlesung."],["F","Die Mieten in München sind sehr hoch.","suchen viele Studierende ein Zimmer im Umland."],["F","Ich möchte in Deutschland studieren.","lerne ich jeden Tag Deutsch."],["F","Das Hotel ist ausgebucht.","müssen wir eine andere Unterkunft suchen."],
 ["K","Ich war krank.","bin ich zur Arbeit gegangen."],["K","Das Hotel war teuer.","waren die Zimmer nicht sauber."],["K","Es hat den ganzen Tag geregnet.","sind wir wandern gegangen."],["K","Die Prüfung war sehr schwer.","habe ich sie bestanden."],
 ["A","Die Wohnung ist hell.","ist sie sehr günstig."],["A","Das Hotel liegt zentral.","hat es einen schönen Garten."],["A","Ich arbeite im Hotel.","studiere ich Mathematik."],
 ["S","Ich bin nicht mit dem Bus gefahren.","bin ich zu Fuß gegangen."],["S","Wir haben nicht gekocht.","haben wir Pizza bestellt."],
 ["SO","Wir müssen uns beeilen.","verpassen wir den Zug."],["SO","Du musst den Antrag bis Freitag einreichen.","bekommst du kein Visum."],["SO","Nimm einen Regenschirm mit.","wirst du nass."],
 ["Z","Zuerst habe ich gefrühstückt.","bin ich zur Uni gefahren."],["Z","Wir haben das Formular ausgefüllt.","haben wir es unterschrieben."],
 ["GG","Die Wohnung ist schön.","ist sie ziemlich laut."],["GG","Der Kurs ist interessant.","findet er erst abends statt."]];
const KAC={F:["Deshalb","Deswegen","Daher","Folglich"],K:["Trotzdem","Dennoch"],A:["Außerdem","Zudem","Darüber hinaus"],S:["Stattdessen"],SO:["Sonst","Andernfalls"],Z:["Danach","Anschließend"],GG:["Allerdings"]};
const KAD={F:["K","SO","Z"],K:["F","S","SO"],A:["S","SO","F"],S:["K","A","SO"],SO:["S","A","Z"],Z:["K","S","SO"],GG:["F","S","SO"]};
const KAX={F:"Folge → deshalb, deswegen, daher, folglich",K:"Gegensatz zur Erwartung → trotzdem, dennoch",A:"zusätzliche Information → außerdem, zudem, darüber hinaus",S:"Alternative → stattdessen",SO:"negative Folge, wenn nicht → sonst, andernfalls",Z:"zeitliche Abfolge → danach, anschließend",GG:"Einschränkung → allerdings"};
function gKA(){
  const i=deckNext("ka",KA.length),[r,s1,s2]=KA[i],a=pick(KAC[r]);
  return{t:"mc",q:"Welches Wort verbindet die Sätze?",s:s1+" ___ "+s2,o:opts(a,KAD[r].map(x=>pick(KAC[x]))),a,k:"ka"+i,ex:KAX[r]+" · Das Adverb steht auf Position 1, danach kommt sofort das Verb (Inversion)."}
}
const ZW=[
 ["Ich spreche ___ Arabisch ___ Französisch, das ist bei der Arbeit sehr praktisch.","sowohl … als auch",["weder … noch","entweder … oder","je … desto"]],
 ["Er spricht ___ Englisch ___ Spanisch, nur Deutsch.","weder … noch",["sowohl … als auch","je … desto","zwar … aber"]],
 ["Wir fahren ___ mit dem Zug ___ mit dem Bus, das entscheiden wir morgen.","entweder … oder",["sowohl … als auch","weder … noch","je … desto"]],
 ["Die Wohnung ist ___ klein, ___ sie ist sehr günstig.","zwar … aber",["sowohl … als auch","entweder … oder","je … desto"]],
 ["___ mehr ich übe, ___ sicherer werde ich.","je … desto",["zwar … aber","sowohl … als auch","entweder … oder"]],
 ["Sie ist ___ intelligent, ___ auch sehr fleißig.","nicht nur … sondern",["weder … noch","entweder … oder","je … desto"]],
 ["___ der Professor ___ die Studierenden waren mit dem Ergebnis zufrieden.","sowohl … als auch",["entweder … oder","zwar … aber","je … desto"]],
 ["Ich habe ___ Zeit ___ Lust, heute auszugehen. Ich bleibe zu Hause.","weder … noch",["sowohl … als auch","entweder … oder","je … desto"]],
 ["Du kannst ___ heute ___ morgen vorbeikommen, beides passt mir.","entweder … oder",["weder … noch","zwar … aber","je … desto"]],
 ["Der Kurs ist ___ anstrengend, ___ ich lerne sehr viel.","zwar … aber",["weder … noch","entweder … oder","je … desto"]],
 ["___ früher wir losfahren, ___ weniger Stau gibt es.","je … desto",["zwar … aber","sowohl … als auch","weder … noch"]],
 ["Das Hotel bietet ___ ein Frühstück, ___ auch einen Shuttle-Service an.","nicht nur … sondern",["weder … noch","entweder … oder","je … desto"]],
 ["Die Stelle ist ___ gut bezahlt ___ interessant. Ich bewerbe mich nicht.","weder … noch",["sowohl … als auch","nicht nur … sondern","je … desto"]],
 ["___ Sie zahlen die Rechnung bis Freitag, ___ wir müssen eine Mahnung schicken.","entweder … oder",["sowohl … als auch","weder … noch","zwar … aber"]],
 ["Die Digitalisierung bringt ___ Chancen ___ Risiken mit sich.","sowohl … als auch",["entweder … oder","je … desto","zwar … aber"]],
 ["Der Text ist ___ lang, ___ gut verständlich.","zwar … aber",["weder … noch","entweder … oder","je … desto"]],
 ["___ länger ich in Deutschland lebe, ___ besser verstehe ich die Kultur.","je … desto",["zwar … aber","sowohl … als auch","entweder … oder"]],
 ["Er hat ___ angerufen ___ geschrieben. Ich habe nichts von ihm gehört.","weder … noch",["sowohl … als auch","entweder … oder","nicht nur … sondern"]],
 ["Wir brauchen ___ mehr Personal, ___ auch eine bessere Organisation.","nicht nur … sondern",["weder … noch","entweder … oder","je … desto"]],
 ["Das Studium ist ___ teuer, ___ es lohnt sich.","zwar … aber",["sowohl … als auch","weder … noch","je … desto"]]
];
const ZWX={"sowohl … als auch":"beides (+ / +)","weder … noch":"keins von beiden (– / –)","entweder … oder":"eins von beiden (Alternative)","zwar … aber":"Einräumung + Gegensatz","je … desto":"Je + Komparativ (Verb am Ende), desto + Komparativ + Verb","nicht nur … sondern":"nicht nur A, sondern auch B (Steigerung)"};
function gZW(){const i=deckNext("zw",ZW.length),[s,a,d]=ZW[i];return{t:"mc",q:"Zweiteiliger Konnektor",s,o:opts(a,d),a,k:"zw"+i,ex:a+": "+ZWX[a]}}
/* ---------- Relativsätze ---------- */
const REL={N:["der","die","das","die"],A:["den","die","das","die"],D:["dem","der","dem","denen"],G:["dessen","deren","dessen","deren"]};
const RN=[["der Kollege","m","P"],["die Kollegin","f","P"],["der Professor","m","P"],["die Nachbarin","f","P"],["die Kollegen","p","P"],["der Vermieter","m","P"],["die Studierenden","p","P"],["der Laptop","m","O"],["das Buch","n","O"],["die Lampe","f","O"],["die Bücher","p","O"],["das Fahrrad","n","O"],["der Kurs","m","C"],["das Seminar","n","C"],["die Vorlesung","f","C"],["die Kurse","p","C"],["die Wohnung","f","L1"],["das Zimmer","n","L1"],["die Zimmer","p","L1"],["das Café","n","L2"],["das Restaurant","n","L2"],["der Stadtteil","m","L2"]];
const RT=[["P","N","","{R} mir bei der Anmeldung geholfen {hat|haben}"],["P","N","","{R} im dritten Stock {wohnt|wohnen}"],["P","A","","{R} ich gestern kennengelernt habe"],["P","A","","{R} ich schon lange kenne"],["P","D","","{R} ich bei der Arbeit oft helfe"],["P","D","","{R} ich vertraue"],["P","G","","{R} Eltern in Marokko leben"],["P","A","auf","auf {R} ich schon seit einer Stunde warte"],["P","A","über","über {R} wir gestern gesprochen haben"],["P","D","mit","mit {R} ich zusammenarbeite"],["P","D","von","von {R} ich dir erzählt habe"],
 ["O","N","","{R} auf dem Tisch {liegt|liegen}"],["O","A","","{R} ich gestern gekauft habe"],["O","A","","{R} du mir empfohlen hast"],["O","G","","{R} Preis viel zu hoch ist"],["O","D","mit","mit {R} ich nicht zufrieden bin"],["O","A","für","für {R} ich viel Geld bezahlt habe"],
 ["C","N","","{R} morgen {beginnt|beginnen}"],["C","A","","{R} ich dieses Semester besuche"],["C","A","für","für {R} ich mich angemeldet habe"],["C","D","in","in {R} wir viel diskutieren"],["C","G","","{R} Inhalt sehr praktisch ist"],
 ["L1","D","in","in {R} ich wohne"],["L1","G","","{R} Miete sehr hoch ist"],["L1","A","","{R} ich dir empfohlen habe"],["L1","N","","{R} in der Nähe der Uni {liegt|liegen}"],["L2","D","in","in {R} wir uns oft treffen"],["L2","A","","{R} ich dir empfohlen habe"],["L2","N","","{R} in der Nähe der Uni {liegt|liegen}"]];
const CN2={N:"Nominativ",A:"Akkusativ",D:"Dativ",G:"Genitiv"};
function gRel(){
  const T=pick(RT),cands=RN.filter(n=>n[2]===T[0]),N=pick(cands),g={m:0,f:1,n:2,p:3}[N[1]],pl=N[1]==="p";
  const r=REL[T[1]][g],pre=T[2]?T[2]+" ":"",a=pre+r;
  const clause=T[3].replace(/\{([^|}]*)\|([^}]*)\}/,(m,x,y)=>pl?y:x).replace((T[2]?T[2]+" ":"")+"{R}","___");
  const dis=[];["N","A","D","G"].forEach(c=>dis.push(pre+REL[c][g]));[0,1,2,3].forEach(k=>dis.push(pre+REL[T[1]][k]));
  return{t:"mc",q:"Welches Relativpronomen passt?",s:"Das "+(pl?"sind":"ist")+" "+N[0]+", "+clause+".",o:opts(a,dis.filter(x=>x!==a)),a,k:"rel|"+N[0]+T[3],
    ex:"Genus/Zahl kommt vom Bezugswort ("+N[0]+"), der Kasus von der Rolle im Relativsatz: "+(T[2]?T[2]+" + "+CN2[T[1]]:CN2[T[1]])+" → „"+a+"“."+(T[1]==="D"&&pl?" Dativ Plural: denen.":"")+(T[1]==="G"?" Genitiv: dessen (m/n), deren (f/Pl.).":"")}
}
/* ---------- Infinitiv mit zu ---------- */
const ZUF=["Ich habe vergessen, {c} ___.","Es ist wichtig, {c} ___.","Ich versuche, {c} ___.","Ich habe vor, morgen {c} ___.","Vergiss nicht, {c} ___!","Es fällt mir schwer, {c} ___."];
function gZu(){
  const v=pick(MODV),c=pick(v.c),f=pick(ZUF),a=zuInf(v);
  return{t:"mc",q:"Infinitiv mit zu",s:f.replace("{c}",c),o:opts(a,[v.i,wrongZu(v),"zu "+v.p2]),a,h:v.i,k:"zu|"+v.i+c+f,
    ex:v.sep?"Trennbares Verb: „zu“ steht zwischen Präfix und Stamm → "+a+".":"„zu“ steht vor dem Infinitiv → "+a+"."}
}
const ZUP=["Ich bin froh, {c} ___.","Sie ist stolz darauf, {c} ___.","Er bedauert, {c} nicht ___."];
function gZuPerf(){
  const v=pick(MODV.filter(x=>x.i!=="aufstehen")),c=pick(v.c),f=pick(ZUP),aux=v.aux==="s"?"sein":"haben",a=v.p2+" zu "+aux;
  return{t:"mc",q:"Infinitiv Perfekt (abgeschlossene Handlung)",s:f.replace("{c}",c),o:opts(a,[v.p2+" zu "+(aux==="sein"?"haben":"sein"),"zu "+v.p2+" "+aux,v.p2+" "+aux+" zu"]),a,h:v.i,k:"zup|"+v.i+c+f,
    ex:"Infinitiv Perfekt = Partizip II + zu + haben/sein: Die Handlung ist schon passiert."}
}
const UMZU=[["Ich lerne Deutsch, ___ in Deutschland zu studieren.","um",["damit","dass","für"],"gleiches Subjekt → um … zu"],["Ich spreche langsam, ___ mich alle verstehen.","damit",["um","dass","für"],"verschiedene Subjekte → damit"],["Sie spart Geld, ___ eine Reise nach Japan zu machen.","um",["damit","ohne","für"],"Zweck, gleiches Subjekt → um … zu"],["Er ist einfach gegangen, ___ sich zu verabschieden.","ohne",["um","damit","dass"],"ohne … zu = etwas passiert nicht"],["___ zu lernen, hat er die ganze Nacht Serien geschaut.","Statt",["Um","Damit","Weil"],"(an)statt … zu = Alternative, die nicht passiert"],["Ich schreibe dir die Adresse auf, ___ du sie nicht vergisst.","damit",["um","ohne","statt"],"verschiedene Subjekte (ich/du) → damit"],["Viele Studierende arbeiten, ___ die Miete bezahlen zu können.","um",["damit","dass","ohne"],"um … zu + Modalverb: zu können"],["Sie hat das Formular unterschrieben, ___ es genau zu lesen.","ohne",["um","damit","dass"],"ohne … zu: Sie hat es nicht gelesen."]];
/* ---------- Indirekte Fragen ---------- */
const IQ=[["Wann beginnt der Kurs?","wann|der Kurs|beginnt"],["Wo ist das Studierendensekretariat?","wo|das Studierendensekretariat|ist"],["Wie viel kostet das Semesterticket?","wie viel|das Semesterticket|kostet"],["Ist die Bibliothek am Sonntag geöffnet?","ob|die Bibliothek|am Sonntag geöffnet|ist"],["Brauche ich einen Termin?","ob|ich|einen Termin|brauche"],["Wann muss ich die Unterlagen einreichen?","wann|ich|die Unterlagen|einreichen|muss"],["Wo kann ich die Studierendenkarte abholen?","wo|ich|die Studierendenkarte|abholen|kann"],["Hat der Vermieter schon geantwortet?","ob|der Vermieter|schon geantwortet|hat"],["Wie lange dauert die Bearbeitung?","wie lange|die Bearbeitung|dauert"],["Warum ist der Zug so spät?","warum|der Zug|so spät|ist"],["Kann ich den Termin verschieben?","ob|ich|den Termin|verschieben|kann"],["Wer ist für die Anmeldung zuständig?","wer|für die Anmeldung|zuständig|ist"],["Welche Unterlagen brauche ich?","welche Unterlagen|ich|brauche"],["Wie funktioniert das Semesterticket?","wie|das Semesterticket|funktioniert"],["Gibt es hier eine Apotheke?","ob|es|hier eine Apotheke|gibt"],["Haben Sie heute noch einen Termin frei?","ob|Sie|heute noch einen Termin frei|haben"],["Was muss ich als Nächstes tun?","was|ich|als Nächstes|tun|muss"],["Bis wann muss ich die Miete überweisen?","bis wann|ich|die Miete|überweisen|muss"],["Wann sind Sie in Freiberg angekommen?","wann|Sie|in Freiberg|angekommen|sind"],["Muss ich das Formular selbst ausfüllen?","ob|ich|das Formular selbst|ausfüllen|muss"]];
const IQF=[["Können Sie mir sagen,","?"],["Ich weiß leider nicht,","."],["Wissen Sie zufällig,","?"],["Ich wollte fragen,","."],["Ich frage mich,","."]];
function gIQ(){
  const i=deckNext("iq",IQ.length),[d,ind]=IQ[i],F=pick(IQF),t=tok(ind);
  return{t:"tl",q:"Indirekte Frage: „"+d+"“",pre:F[0],post:F[1],tiles:t,decoy:t[0]==="ob"?["dass"]:[],k:"iq"+i+F[0],
    ex:(t[0]==="ob"?"Ja/Nein-Frage → ob":"W-Frage → das Fragewort bleibt")+" · Das konjugierte Verb geht ans Ende, Modalverb nach dem Infinitiv."}
}
/* ---------- Negation ---------- */
const NEG=[["Ich habe den Brief nicht bekommen.",["Ich habe den Brief bekommen nicht.","Ich nicht habe den Brief bekommen."],"nicht steht vor dem Partizip am Satzende."],["Ich kann heute nicht kommen.",["Ich kann heute kommen nicht.","Ich nicht kann heute kommen."],"nicht steht vor dem Infinitiv am Ende."],["Ich habe keine Zeit.",["Ich habe nicht Zeit.","Ich habe Zeit nicht."],"Nomen ohne Artikel oder mit „ein“ → kein."],["Das ist kein Problem.",["Das ist nicht Problem.","Das ist Problem nicht."],"Nomen ohne bestimmten Artikel → kein."],["Wir fahren nicht mit dem Bus, sondern mit dem Zug.",["Wir fahren mit dem Bus nicht, sondern mit dem Zug.","Wir nicht fahren mit dem Bus, sondern mit dem Zug."],"Kontrast: nicht steht direkt vor dem verneinten Teil (… sondern …)."],["Ich rufe dich heute nicht an.",["Ich rufe dich heute an nicht.","Ich nicht rufe dich heute an."],"nicht steht vor dem Präfix am Satzende."],["Die Wohnung ist nicht groß.",["Die Wohnung nicht ist groß.","Die Wohnung ist groß nicht."],"nicht steht vor dem Adjektiv."],["Ich habe noch keine Wohnung gefunden.",["Ich habe noch nicht Wohnung gefunden.","Ich habe keine noch Wohnung gefunden."],"noch kein (+ Nomen) / noch nicht (+ Verb)."],["Sie kommt nicht aus Spanien.",["Sie kommt aus Spanien nicht.","Sie nicht kommt aus Spanien."],"nicht steht vor Ortsangaben mit Präposition."],["Ich finde das gar nicht schlimm.",["Ich finde das nicht gar schlimm.","Ich finde gar das nicht schlimm."],"gar nicht = überhaupt nicht."],["Niemand hat mich angerufen.",["Niemand hat mich nicht angerufen.","Nicht niemand hat mich angerufen."],"Im Deutschen nur EINE Verneinung: niemand, nichts, nie, kein …"],["Ich habe nichts verstanden.",["Ich habe nicht nichts verstanden.","Ich habe nicht etwas verstanden."],"etwas → nichts (keine doppelte Verneinung)."],["Er hat seine Hausaufgaben noch nicht gemacht.",["Er hat seine Hausaufgaben nicht noch gemacht.","Er hat seine Hausaufgaben noch gemacht nicht."],"noch nicht = not yet."],["Ich war noch nie in Berlin.",["Ich war nie noch in Berlin.","Ich war noch nicht nie in Berlin."],"noch nie = never (before)."]];
function gNeg(){const i=deckNext("neg",NEG.length),[a,d,x]=NEG[i];return{t:"mc",q:"Welcher Satz ist richtig?",s:"",o:opts(a,d),a,k:"neg"+i,ex:x}}
/* ---------- Nominalstil ---------- */
const NOM=[
 ["Weil der Zug Verspätung hatte","Wegen der Verspätung des Zuges","kamen viele Gäste zu spät.",["Wegen die Verspätung des Zuges","Trotz der Verspätung des Zuges","Wegen der Verspätung der Zug"]],
 ["Obwohl es stark regnete","Trotz des starken Regens","fand das Konzert statt.",["Wegen des starken Regens","Trotz des starken Regen","Trotz der starke Regen"]],
 ["Während wir gegessen haben","Während des Essens","haben wir über die Reise gesprochen.",["Während dem Essens","Während das Essen","Nach des Essens"]],
 ["Nachdem ich das Studium abgeschlossen hatte","Nach dem Abschluss des Studiums","habe ich eine Stelle gesucht.",["Nach den Abschluss des Studiums","Vor dem Abschluss des Studiums","Nach dem Abschluss das Studium"]],
 ["Bevor ich abreise","Vor meiner Abreise","muss ich noch die Wohnung putzen.",["Vor meine Abreise","Nach meiner Abreise","Vor meinem Abreise"]],
 ["Seit ich umgezogen bin","Seit meinem Umzug","fahre ich mit dem Fahrrad zur Uni.",["Seit meinen Umzug","Seit meines Umzugs","Seit mein Umzug"]],
 ["Damit die Kosten sinken","Zur Senkung der Kosten","spart das Hotel Energie.",["Zu der Senkung die Kosten","Zum Senkung der Kosten","Wegen der Senkung der Kosten"]],
 ["Indem man regelmäßig übt","Durch regelmäßiges Üben","verbessert man seine Aussprache.",["Durch regelmäßigem Üben","Durch regelmäßige Üben","Trotz regelmäßigen Übens"]],
 ["Wenn es Probleme gibt","Bei Problemen","wenden Sie sich bitte an die Rezeption.",["Bei Probleme","Bei den Probleme","Trotz Problemen"]],
 ["Weil die Nachfrage steigt","Aufgrund der steigenden Nachfrage","erhöhen viele Hotels ihre Preise.",["Aufgrund die steigende Nachfrage","Trotz der steigenden Nachfrage","Aufgrund der steigende Nachfrage"]],
 ["Obwohl er sich sehr bemüht hat","Trotz seiner großen Bemühungen","hat er die Stelle nicht bekommen.",["Wegen seiner großen Bemühungen","Trotz seine großen Bemühungen","Trotz seiner große Bemühungen"]],
 ["Als ich in Freiberg ankam","Bei meiner Ankunft in Freiberg","hat mich meine Schwester abgeholt.",["Bei meine Ankunft in Freiberg","Bei meinem Ankunft in Freiberg","Trotz meiner Ankunft in Freiberg"]],
 ["Während das Seminar stattfand","Während des Seminars","war das Handy ausgeschaltet.",["Während das Seminar","Während dem Seminars","Wegen des Seminars"]],
 ["Weil sie krank war","Wegen ihrer Krankheit","konnte sie nicht an der Prüfung teilnehmen.",["Wegen ihre Krankheit","Trotz ihrer Krankheit","Wegen ihrer Krank"]],
 ["Wenn man die Ergebnisse analysiert","Bei der Analyse der Ergebnisse","zeigt sich ein klarer Trend.",["Bei der Analyse die Ergebnisse","Bei die Analyse der Ergebnisse","Trotz der Analyse der Ergebnisse"]],
 ["Um die Qualität zu verbessern","Zur Verbesserung der Qualität","hat das Unternehmen neue Mitarbeiter eingestellt.",["Zu Verbesserung der Qualität","Zur Verbesserung die Qualität","Trotz der Verbesserung der Qualität"]],
 ["Nachdem der Vertrag unterschrieben worden war","Nach der Unterzeichnung des Vertrags","bekam ich die Schlüssel.",["Nach der Unterzeichnung der Vertrag","Vor der Unterzeichnung des Vertrags","Nach die Unterzeichnung des Vertrags"]],
 ["Weil Fachkräfte fehlen","Aufgrund des Fachkräftemangels","bleiben viele Stellen unbesetzt.",["Aufgrund der Fachkräftemangel","Trotz des Fachkräftemangels","Aufgrund des Fachkräftemangel"]],
 ["Wenn das Wetter schlecht ist","Bei schlechtem Wetter","findet die Führung im Museum statt.",["Bei schlechtes Wetter","Bei schlechten Wetter","Trotz schlechtem Wetter"]],
 ["Bevor die Prüfung beginnt","Vor Beginn der Prüfung","müssen alle Handys ausgeschaltet werden.",["Vor Beginn die Prüfung","Nach Beginn der Prüfung","Vor den Beginn der Prüfung"]],
 ["Obwohl die Preise hoch sind","Trotz der hohen Preise","ist das Hotel immer ausgebucht.",["Trotz die hohen Preise","Wegen der hohen Preise","Trotz der hohe Preise"]],
 ["Weil immer mehr Menschen digital arbeiten","Aufgrund der zunehmenden Digitalisierung der Arbeit","verändern sich viele Berufe.",["Aufgrund die zunehmende Digitalisierung der Arbeit","Trotz der zunehmenden Digitalisierung der Arbeit","Aufgrund der zunehmende Digitalisierung der Arbeit"]]
];
function gNom(){
  const i=deckNext("nom",NOM.length),[v,n,r,d]=NOM[i];
  return{t:"mc",q:"Nominalstil: Welcher Ausdruck ersetzt den Nebensatz?",s:"„"+v+", "+r+"“<br>→ ___ "+r,o:opts(n,d),a:n,k:"nom"+i,
    ex:"Präpositionen wie wegen, trotz, während, aufgrund + Genitiv · bei, nach, seit, vor, zu + Dativ · durch + Akkusativ. Typisch für wissenschaftliche Texte und Berichte."};
}
/* ---------- Partizipialattribute ---------- */
const PA=[["___ belasten viele Studierende.","Die","seit Jahren","steigend","gestiegen",1,"en","Mieten","die Mieten, die seit Jahren steigen"],["Ich habe ___ abgeholt.","die","gestern","bestellend","bestellt",2,"en","Bücher","die Bücher, die ich gestern bestellt habe"],["___ ist sehr beliebt.","Der","von der Uni","anbietend","angeboten",2,"e","Kurs","der Kurs, der von der Uni angeboten wird"],["Wir suchen ___.","eine","gut","bezahlend","bezahlt",2,"e","Stelle","eine Stelle, die gut bezahlt wird"],["___ wurde sofort repariert.","Die","im Winter","ausfallend","ausgefallen",2,"e","Heizung","die Heizung, die im Winter ausgefallen ist"],["___ müssen ihren Ausweis zeigen.","Die","spät","ankommend","angekommen",1,"en","Gäste","die Gäste, die spät ankommen"],["Das ist ___.","ein","stark","wachsend","gewachsen",1,"er","Markt","ein Markt, der stark wächst"],["Wir diskutieren über ___.","die","immer weiter","zunehmend","zugenommen",1,"e","Digitalisierung","die Digitalisierung, die immer weiter zunimmt"],["___ liegen auf dem Tisch.","Die","bereits","ausfüllend","ausgefüllt",2,"en","Formulare","die Formulare, die bereits ausgefüllt wurden"],["Mit ___ ist der Kunde zufrieden.","dem","schnell","lösend","gelöst",2,"en","Problem","das Problem, das schnell gelöst wurde"],["___ wurde von der Mutter getröstet.","Das","laut","weinend","geweint",1,"e","Kind","das Kind, das laut weint"],["Ich habe ___ nicht verstanden.","den","schnell","sprechend","gesprochen",1,"en","Professor","den Professor, der schnell spricht"],["___ ist inzwischen gelöst.","Das","oft","kritisierend","kritisiert",2,"e","Problem","das Problem, das oft kritisiert wurde"],["In ___ gibt es kaum freie Wohnungen.","der","ständig","wachsend","gewachsen",1,"en","Stadt","die Stadt, die ständig wächst"],["___ werden automatisch gelöscht.","Die","nicht","benutzend","benutzt",2,"en","Konten","die Konten, die nicht benutzt werden"],["Ich lese gerade ___.","einen","gestern","erscheinend","erschienen",2,"en","Artikel","einen Artikel, der gestern erschienen ist"],["___ ist im Preis enthalten.","Das","täglich frisch","zubereitend","zubereitet",2,"e","Frühstück","das Frühstück, das täglich frisch zubereitet wird"],["Wir brauchen eine Lösung für ___.","die","dauerhaft","steigend","gestiegen",1,"en","Kosten","die Kosten, die dauerhaft steigen"]];
function gPA(){
  const i=deckNext("pa",PA.length),[f,art,mid,p1,p2,t,end,n,rel]=PA[i];
  const P=t===1?p1:p2,Q=t===1?p2:p1,e2=end==="en"?"e":"en";
  const mk=(x,e)=>art+" "+mid+" "+x+e+" "+n;
  const a=mk(P,end);
  return{t:"mc",q:"Ersetze den Relativsatz: „"+rel+"“",s:f,o:opts(a,[mk(Q,end),mk(P,e2),mk(Q,e2)]),a,k:"pa"+i,
    ex:(t===1?"Partizip I (Infinitiv + d): aktiv und gleichzeitig (etwas passiert gerade).":"Partizip II: passiv oder abgeschlossen.")+" Das Partizip bekommt die normale Adjektivendung (-"+end+")."}
}
/* ---------- es ---------- */
const ES=[["___ geht um deine Anmeldung.","Es",["Er","Sie","Man"],"Es geht um + Akk.: festes Subjekt „es“."],["Ich finde ___ wichtig, dass alle pünktlich sind.","es",["sich","ihn","–"],"es kündigt den dass-Satz an (Korrelat)."],["___ kommt darauf an, wie viel Zeit wir haben.","Es",["Er","Sie","Man"],"Es kommt darauf an, ob/wie …"],["Heute wird ___ im Hotel gefeiert.","–",["es","sich","man"],"Passiv ohne Subjekt: „es“ nur auf Position 1 (Es wird gefeiert / Heute wird gefeiert)."],["___ wird heute im Hotel gefeiert.","Es",["Man","Er","Das"],"Position 1 darf nicht leer sein → Platzhalter „es“."],["Ich habe ___ eilig.","es",["mich","mir","–"],"es eilig haben = feste Wendung."],["Wie geht ___ Ihnen?","es",["Sie","sich","–"],"Wie geht es Ihnen? (es = Subjekt)."],["Mir gefällt ___ hier in Freiberg.","es",["sich","mich","–"],"Ohne Subjekt geht es nicht: Mir gefällt es hier."],["___ handelt sich um ein Missverständnis.","Es",["Das","Er","Man"],"Es handelt sich um + Akk. (nur mit „es“)."],["___ gibt viele Gründe für ein Studium in Deutschland.","Es",["Das","Man","Er"],"es gibt + Akk."],["Dass du gekommen bist, freut ___ sehr.","mich",["es mich","sich","es"],"Steht der dass-Satz vorne, fällt das Korrelat „es“ weg."],["___ freut mich sehr, dass du gekommen bist.","Es",["Er","Sich","Man"],"Steht der dass-Satz hinten, kündigt „es“ ihn an."],["Ich halte ___ für möglich, dass der Kurs ausfällt.","es",["sich","ihn","–"],"etwas für möglich halten: „es“ steht für den dass-Satz."],["___ ist schon spät, wir sollten gehen.","Es",["Er","Sie","Man"],"Zeitangaben: Es ist spät / früh / zehn Uhr."],["___ tut mir leid, dass ich zu spät bin.","Es",["Er","Sie","Ich"],"Es tut mir leid, dass …"]];
/* ---------- Modalpartikeln ---------- */
const MP=[["Komm ___ rein, die Tür ist offen!","doch",["denn","eben","etwa"],"doch in Aufforderungen: freundlich-ermunternd."],["Wo bist du ___? Ich warte schon seit einer Stunde!","denn",["doch","mal","eben"],"denn in Fragen: Interesse oder leichte Ungeduld."],["Kannst du mir ___ kurz helfen?","mal",["ja","eben","etwa"],"mal macht Bitten weicher und beiläufig."],["Das ist ___ toll! Damit habe ich nicht gerechnet.","ja",["denn","mal","eben"],"ja drückt Überraschung aus."],["Du weißt ___, dass ich am Montag arbeite.","doch",["mal","denn","eben"],"doch = das solltest du eigentlich wissen (leichter Vorwurf)."],["Das ist ___ so, daran kann man nichts ändern.","eben",["denn","mal","etwa"],"eben/halt: So ist es nun mal (Resignation)."],["Was machst du ___ beruflich?","eigentlich",["eben","mal","halt"],"eigentlich in Fragen: Themenwechsel, ehrliches Interesse."],["Das wird ___ klappen, mach dir keine Sorgen!","schon",["denn","mal","etwa"],"schon beruhigt: Es wird sicher gut gehen."],["Bist du ___ krank? Du siehst so blass aus.","etwa",["mal","schon","eben"],"etwa: Man befürchtet, dass die Antwort Ja ist."],["Ich kann ___ nicht kochen, deshalb esse ich in der Mensa.","halt",["denn","mal","etwa"],"halt (umgangssprachlich) = eben: So ist es nun mal."],["Das habe ich dir ___ gesagt!","doch",["mal","denn","etwa"],"doch: Ich habe es dir schon gesagt (Vorwurf)."],["Wie heißt du ___?","denn",["doch","eben","halt"],"denn macht Fragen freundlicher, interessierter."],["Sie ist ___ erst seit einem Monat hier, deshalb kennt sie die Stadt noch nicht.","ja",["denn","etwa","mal"],"ja: bekannte Tatsache als Begründung."],["Probier ___ den Kuchen, der ist lecker!","mal",["denn","etwa","eben"],"mal: lockere Aufforderung."],["Das ist ___ nicht so schlimm.","doch",["denn","mal","etwa"],"doch: beruhigt, widerspricht einer Sorge."],["Hast du ___ schon die neue Wohnung gesehen?","eigentlich",["eben","halt","etwa"],"eigentlich: beiläufige Frage, neues Thema."],["Das kann ___ jedem passieren.","doch",["denn","etwa","mal"],"doch: tröstend, das weißt du doch."],["Warte ___ kurz, ich komme gleich!","mal",["denn","etwa","ja"],"mal: macht die Bitte freundlich."],["Na, dann versuchen wir es ___ noch einmal.","eben",["denn","etwa","ja"],"eben: na gut, dann machen wir es so."],["Der Zug ist ___ schon wieder zu spät!","ja",["denn","etwa","mal"],"ja: Überraschung, Ärger."]];
/* ---------- Komparation ---------- */
const KOMP=[["Berlin ist viel ___ als Freiberg. (groß)","größer",["großer","mehr groß","größte"],"Komparativ: + er, bei kurzen Adjektiven oft mit Umlaut: groß → größer. Danach als."],["Die Miete in München ist ___ als in Freiberg. (hoch)","höher",["hocher","höcher","mehr hoch"],"hoch verliert im Komparativ das c: hoch → höher → am höchsten."],["Im Juli ist es hier am ___. (warm)","wärmsten",["warmsten","wärmste","wärmer"],"Superlativ nach am: am + Adjektiv + -sten, mit Umlaut: am wärmsten."],["Das ist die ___ Wohnung, die ich je gesehen habe. (schön)","schönste",["schönsten","schöner","schönst"],"Superlativ vor dem Nomen bekommt die Adjektivendung: die schönste Wohnung (Nom. fem. nach die → -e)."],["Ich suche eine ___ Wohnung als diese. (groß)","größere",["größer","größeren","großere"],"Komparativ vor dem Nomen + Adjektivendung: eine größere Wohnung (Akk. fem. → -e)."],["Mit dem Zug bist du ___ als mit dem Bus. (schnell)","schneller",["schnellerer","mehr schnell","am schnellsten"],"Komparativ als Adverb, ohne Endung: schneller als."],["Ich trinke ___ Tee als Kaffee. (gern)","lieber",["gerner","mehr gern","liebsten"],"Unregelmäßig: gern → lieber → am liebsten."],["Das ist das ___ Hotel der Stadt. (gut)","beste",["besten","gutste","bessere"],"Unregelmäßig: gut → besser → am besten. Vor dem Nomen: das beste Hotel."],["Heute habe ich ___ Zeit als gestern. (viel)","mehr",["vieler","mehrere","meisten"],"Unregelmäßig: viel → mehr → am meisten. mehr hat nie eine Endung."],["Der Bahnhof ist ___ als die Uni. (nah)","näher",["naher","nahher","mehr nah"],"nah → näher → am nächsten (Superlativ mit ch)."],["Mein Bruder ist zwei Jahre ___ als ich. (jung)","jünger",["junger","jüngerer","am jüngsten"],"Komparativ mit Umlaut: jung → jünger."],["Dieses Semester ist viel ___ als das letzte. (anstrengend)","anstrengender",["anstrengenderer","mehr anstrengend","anstrengendste"],"Auch lange Adjektive bilden den Komparativ mit -er, nie mit mehr: anstrengender."],["Freiberg ist genauso schön ___ Dresden.","wie",["als","dann","wenn"],"Gleichheit: (genau)so + Grundform + wie."],["Die Prüfung war schwieriger, ___ ich dachte.","als",["wie","dann","ob"],"Ungleichheit: Komparativ + als."],["___ mehr ich übe, desto sicherer werde ich.","Je",["Desto","Als","Wie"],"je + Komparativ im Nebensatz, desto/umso + Komparativ im Hauptsatz."],["Je länger ich hier wohne, ___ besser gefällt es mir.","desto",["je","als","sodass"],"je …, desto / umso …: zweiter Teil mit desto oder umso."],["Am ___ gefällt mir die Altstadt. (gut)","besten",["bestens","guten","beste"],"am besten: Superlativ als Adverb (nach am immer -sten)."],["Das war die ___ Entscheidung meines Lebens. (wichtig)","wichtigste",["wichtigsten","wichtiger","wichtigere"],"Superlativ vor dem Nomen: die wichtigste Entscheidung (Nom. fem. → -e)."],["Wir brauchen eine ___ Lösung. (einfach, Komparativ)","einfachere",["einfacher","einfachste","einfacheren"],"Komparativ + Adjektivendung: eine einfachere Lösung (Akk. fem. → -e)."],["Die Preise sind ___ als letztes Jahr. (teuer)","teurer",["teuersten","mehr teuer","teurere"],"teuer verliert im Komparativ das e: teurer (ebenso dunkel → dunkler)."],["Er spricht ___ Deutsch als ich. (gut)","besser",["guter","mehr gut","am besten"],"gut → besser → am besten."],["Das ist eine der ___ Städte Deutschlands. (alt)","ältesten",["älteste","alten","ältere"],"eine der + Superlativ im Genitiv Plural: eine der ältesten Städte (→ -en)."]];
/* ---------- legen/liegen, stellen/stehen … ---------- */
const WV=[
 {tr:"lege",in:"liegt",inPl:"liegen",x:"legen → wohin? (Akk.) · liegen → wo? (Dat.)",o:[["das Buch","das Buch","n"],["das Handy","das Handy","n"],["der Schlüssel","den Schlüssel","m"],["die Zeitung","die Zeitung","f"]],pl:[["auf","Tisch","m"],["auf","Schreibtisch","m"],["auf","Boden","m"],["in","Schublade","f"]]},
 {tr:"stelle",in:"steht",x:"stellen → wohin? (Akk.) · stehen → wo? (Dat.)",o:[["die Flasche","die Flasche","f"],["die Lampe","die Lampe","f"],["der Koffer","den Koffer","m"],["das Glas","das Glas","n"]],pl:[["auf","Tisch","m"],["in","Regal","n"],["neben","Tür","f"],["auf","Boden","m"]]},
 {tr:"hänge",in:"hängt",x:"hängen (transitiv) → wohin? (Akk.) · hängen (intransitiv) → wo? (Dat.)",o:[["das Bild","das Bild","n"],["die Jacke","die Jacke","f"],["der Kalender","den Kalender","m"]],pl:[["an","Wand","f"],["an","Tür","f"],["an","Haken","m"]]},
 {tr:"setze mich",in:"sitze",x:"sich setzen → wohin? (Akk.) · sitzen → wo? (Dat.)",o:[["ich","mich","p"]],pl:[["auf","Sofa","n"],["auf","Stuhl","m"],["neben","Fenster","n"],["auf","Bank","f"]]}
];
function gWV(){
  const W=pick(WV),O=pick(W.o),P=pick(W.pl),move=Math.random()<.5,cas=move?"A":"D";
  const art=(g,c)=>pp(P[0],npForm(g,P[1],c)).replace(" "+P[1],"");
  const a=art(P[2],cas);
  const dis=[art(P[2],move?"D":"A")];["m","f","n"].filter(g=>g!==P[2]).forEach(g=>dis.push(art(g,cas)));
  const person=O[2]==="p";
  const s=person?(move?"Ich setze mich "+"___ "+P[1]+".":"Ich sitze ___ "+P[1]+"."):(move?"Ich "+W.tr+" "+O[1]+" ___ "+P[1]+".":cap1(O[0])+" "+W.in+" ___ "+P[1]+".");
  if(Math.random()<.5&&W.tr!=="hänge"){ // Verb wählen
    const vs=person?(move?["setze","sitze"]:["sitze","setze"]):(move?[W.tr,W.tr==="lege"?"liege":"stehe"]:[W.in,W.tr==="lege"?"legt":"stellt"]);
    const sv=person?(move?"Ich ___ mich "+a+" "+P[1]+".":"Ich ___ "+a+" "+P[1]+"."):(move?"Ich ___ "+O[1]+" "+a+" "+P[1]+".":cap1(O[0])+" ___ "+a+" "+P[1]+".");
    const dis2=person?["setzt","sitzt"]:(move?[W.tr==="lege"?"liegt":"steht",W.tr==="lege"?"gelegt":"gestellt"]:[W.tr==="lege"?"liegen":"stehen",W.tr==="lege"?"gelegt":"gestellt"]);
    return{t:"mc",q:"Welches Verb passt?",s:sv,o:opts(vs[0],[vs[1]].concat(dis2)),a:vs[0],h:({lege:"legen oder liegen",stelle:"stellen oder stehen",hänge:"hängen","setze mich":"sich setzen oder sitzen"})[W.tr],k:"wvv|"+W.tr+O[0]+P[1]+move,ex:W.x}}
  return{t:"mc",q:"Wohin oder wo?",s,o:opts(a,dis),a,h:P[0],k:"wva|"+W.tr+O[0]+P[1]+move,ex:W.x+" · "+P[0]+" + "+(cas==="A"?"Akkusativ":"Dativ")}
}

