/* ===================== B2-GRAMMATIK: Verben & Zeiten ===================== */
const pick=a=>a[Math.floor(Math.random()*a.length)];
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const uniq=a=>[...new Set(a)];
function opts(correct,dis,n){n=n||4;const d=uniq(dis.filter(x=>x&&x!==correct));return[correct,...shuffle(d).slice(0,n-1)]}

/* Personen: p = 1 ich, 2 du, 3 er/sie, 4 wir, 6 sie (Pl.) */
const SUBJ=[{s:"ich",o:"ich",p:1},{s:"wir",o:"wir",p:4},{s:"Lisa",o:"sie",p:3},{s:"mein Bruder",o:"er",p:3},{s:"die Studierenden",o:"sie",p:6},{s:"Imane",o:"sie",p:3},{s:"meine Eltern",o:"sie",p:6}];
const AUXF={
 haben:{1:"habe",2:"hast",3:"hat",4:"haben",6:"haben"}, sein:{1:"bin",2:"bist",3:"ist",4:"sind",6:"sind"},
 hatte:{1:"hatte",2:"hattest",3:"hatte",4:"hatten",6:"hatten"}, war:{1:"war",2:"warst",3:"war",4:"waren",6:"waren"},
 haette:{1:"hätte",2:"hättest",3:"hätte",4:"hätten",6:"hätten"}, waere:{1:"wäre",2:"wärst",3:"wäre",4:"wären",6:"wären"},
 werden:{1:"werde",2:"wirst",3:"wird",4:"werden",6:"werden"}, wuerde:{1:"würde",2:"würdest",3:"würde",4:"würden",6:"würden"},
 muessen:{1:"muss",2:"musst",3:"muss",4:"müssen",6:"müssen"}, koennen:{1:"kann",2:"kannst",3:"kann",4:"können",6:"können"},
 sollen:{1:"soll",2:"sollst",3:"soll",4:"sollen",6:"sollen"}, duerfen:{1:"darf",2:"darfst",3:"darf",4:"dürfen",6:"dürfen"},
 wollen:{1:"will",2:"willst",3:"will",4:"wollen",6:"wollen"}, lassen:{1:"lasse",2:"lässt",3:"lässt",4:"lassen",6:"lassen"}
};
const isPl=p=>p===4||p===6;

/* Verb-Datenbank: i Infinitiv · sep Präfix · aux h/s · p2 Partizip II · prt Präteritum 3. Sg. (ohne Präfix) · pr3 Präsens 3. Sg. (ohne Präfix) · c passende Ergänzungen */
const V=[
 {i:"ankommen",sep:"an",aux:"s",p2:"angekommen",prt:"kam",pr3:"kommt",c:["pünktlich in Freiberg","erst spät am Abend","sicher in Dresden"]},
 {i:"anrufen",sep:"an",aux:"h",p2:"angerufen",prt:"rief",pr3:"ruft",c:["die Vermieterin","den Kundenservice","die Familie"]},
 {i:"abholen",sep:"ab",aux:"h",p2:"abgeholt",prt:"holte",pr3:"holt",c:["die Studierendenkarte","das Paket bei der Post","die Schlüssel"]},
 {i:"einreichen",sep:"ein",aux:"h",p2:"eingereicht",prt:"reichte",pr3:"reicht",c:["den Antrag","alle Unterlagen","die Hausarbeit"]},
 {i:"ausfüllen",sep:"aus",aux:"h",p2:"ausgefüllt",prt:"füllte",pr3:"füllt",c:["das Formular","den Fragebogen"]},
 {i:"einziehen",sep:"ein",aux:"s",p2:"eingezogen",prt:"zog",pr3:"zieht",c:["in die neue Wohnung","ins Wohnheim"]},
 {i:"umziehen",sep:"um",aux:"s",p2:"umgezogen",prt:"zog",pr3:"zieht",c:["nach Freiberg","in eine größere Wohnung"]},
 {i:"aufstehen",sep:"auf",aux:"s",p2:"aufgestanden",prt:"stand",pr3:"steht",c:["sehr früh","um sechs Uhr"]},
 {i:"einkaufen",sep:"ein",aux:"h",p2:"eingekauft",prt:"kaufte",pr3:"kauft",c:["im Supermarkt","für die ganze Woche"]},
 {i:"mitbringen",sep:"mit",aux:"h",p2:"mitgebracht",prt:"brachte",pr3:"bringt",c:["einen Kuchen","alle Dokumente"]},
 {i:"vorbereiten",sep:"vor",aux:"h",p2:"vorbereitet",prt:"bereitete",pr3:"bereitet",c:["die Präsentation","das Meeting"]},
 {i:"teilnehmen",sep:"teil",aux:"h",p2:"teilgenommen",prt:"nahm",pr3:"nimmt",c:["an dem Workshop","am Sprachkurs"]},
 {i:"anfangen",sep:"an",aux:"h",p2:"angefangen",prt:"fing",pr3:"fängt",c:["mit dem Studium","mit der Arbeit"]},
 {i:"verstehen",sep:"",aux:"h",p2:"verstanden",prt:"verstand",pr3:"versteht",c:["die Erklärung","den Professor sofort"]},
 {i:"bekommen",sep:"",aux:"h",p2:"bekommen",prt:"bekam",pr3:"bekommt",c:["eine Antwort","das Visum","eine Zusage"]},
 {i:"beginnen",sep:"",aux:"h",p2:"begonnen",prt:"begann",pr3:"beginnt",c:["mit dem Studium","mit der Masterarbeit"]},
 {i:"bezahlen",sep:"",aux:"h",p2:"bezahlt",prt:"bezahlte",pr3:"bezahlt",c:["die Miete","den Semesterbeitrag"]},
 {i:"besuchen",sep:"",aux:"h",p2:"besucht",prt:"besuchte",pr3:"besucht",c:["das Museum","die Altstadt"]},
 {i:"erklären",sep:"",aux:"h",p2:"erklärt",prt:"erklärte",pr3:"erklärt",c:["das Problem","den Weg"]},
 {i:"vergessen",sep:"",aux:"h",p2:"vergessen",prt:"vergaß",pr3:"vergisst",c:["den Termin","den Schlüssel"]},
 {i:"verlieren",sep:"",aux:"h",p2:"verloren",prt:"verlor",pr3:"verliert",c:["den Ausweis","den Schlüssel"]},
 {i:"erreichen",sep:"",aux:"h",p2:"erreicht",prt:"erreichte",pr3:"erreicht",c:["den Zug","das Ziel"]},
 {i:"studieren",sep:"",aux:"h",p2:"studiert",prt:"studierte",pr3:"studiert",c:["in Freiberg","Mathematik"]},
 {i:"reparieren",sep:"",aux:"h",p2:"repariert",prt:"reparierte",pr3:"repariert",c:["die Heizung","das Fahrrad"]},
 {i:"fahren",sep:"",aux:"s",p2:"gefahren",prt:"fuhr",pr3:"fährt",c:["nach Dresden","mit dem Zug"]},
 {i:"fliegen",sep:"",aux:"s",p2:"geflogen",prt:"flog",pr3:"fliegt",c:["nach Casablanca","nach Hause"]},
 {i:"gehen",sep:"",aux:"s",p2:"gegangen",prt:"ging",pr3:"geht",c:["zur Bibliothek","früh ins Bett"]},
 {i:"bleiben",sep:"",aux:"s",p2:"geblieben",prt:"blieb",pr3:"bleibt",c:["zu Hause","länger im Büro"]},
 {i:"laufen",sep:"",aux:"s",p2:"gelaufen",prt:"lief",pr3:"läuft",c:["zum Bahnhof","durch den Park"]},
 {i:"schreiben",sep:"",aux:"h",p2:"geschrieben",prt:"schrieb",pr3:"schreibt",c:["eine E-Mail","die Hausarbeit"]},
 {i:"lesen",sep:"",aux:"h",p2:"gelesen",prt:"las",pr3:"liest",c:["den Artikel","das ganze Buch"]},
 {i:"finden",sep:"",aux:"h",p2:"gefunden",prt:"fand",pr3:"findet",c:["eine Wohnung","den Fehler"]},
 {i:"treffen",sep:"",aux:"h",p2:"getroffen",prt:"traf",pr3:"trifft",c:["die Kommilitonen","eine Entscheidung"]},
 {i:"nehmen",sep:"",aux:"h",p2:"genommen",prt:"nahm",pr3:"nimmt",c:["den Bus","ein Taxi"]},
 {i:"essen",sep:"",aux:"h",p2:"gegessen",prt:"aß",pr3:"isst",c:["in der Mensa","zu Mittag"]},
 {i:"helfen",sep:"",aux:"h",p2:"geholfen",prt:"half",pr3:"hilft",c:["der Nachbarin","dem neuen Kollegen"]},
 {i:"sprechen",sep:"",aux:"h",p2:"gesprochen",prt:"sprach",pr3:"spricht",c:["mit dem Professor","über das Projekt"]},
 {i:"schlafen",sep:"",aux:"h",p2:"geschlafen",prt:"schlief",pr3:"schläft",c:["sehr schlecht","nur fünf Stunden"]},
 {i:"arbeiten",sep:"",aux:"h",p2:"gearbeitet",prt:"arbeitete",pr3:"arbeitet",c:["im Hotel","bis spät in die Nacht"]},
 {i:"warten",sep:"",aux:"h",p2:"gewartet",prt:"wartete",pr3:"wartet",c:["auf den Bus","eine Stunde"]},
 {i:"denken",sep:"",aux:"h",p2:"gedacht",prt:"dachte",pr3:"denkt",c:["an die Prüfung"]},
 {i:"bringen",sep:"",aux:"h",p2:"gebracht",prt:"brachte",pr3:"bringt",c:["das Paket zur Post"]},
 {i:"kennen",sep:"",aux:"h",p2:"gekannt",prt:"kannte",pr3:"kennt",c:["die Stadt gut"]},
 {i:"stellen",sep:"",aux:"h",p2:"gestellt",prt:"stellte",pr3:"stellt",c:["den Antrag","eine Frage"]},
 {i:"übersetzen",sep:"",aux:"h",p2:"übersetzt",prt:"übersetzte",pr3:"übersetzt",c:["den Text","die Dokumente"]},
 {i:"unterschreiben",sep:"",aux:"h",p2:"unterschrieben",prt:"unterschrieb",pr3:"unterschreibt",c:["den Mietvertrag","das Formular"]},
 {i:"entscheiden",sep:"",aux:"h",p2:"entschieden",prt:"entschied",pr3:"entscheidet",c:["sehr schnell"]},
 {i:"werden",sep:"",aux:"s",p2:"geworden",prt:"wurde",pr3:"wird",c:["sehr nervös","Managerin"],noPrt:false},
 {i:"sein",sep:"",aux:"s",p2:"gewesen",prt:"war",pr3:"ist",c:["sehr müde","in Berlin"]},
 {i:"haben",sep:"",aux:"h",p2:"gehabt",prt:"hatte",pr3:"hat",c:["keine Zeit","viel Glück"]}
];
const base=v=>v.sep?v.i.slice(v.sep.length):v.i;
const presStem=v=>base(v).replace(/e?n$/,"");
const auxOf=(v,p)=>(v.aux==="s"?AUXF.sein:AUXF.haben)[p];
const auxPrt=(v,p)=>(v.aux==="s"?AUXF.war:AUXF.hatte)[p];
const auxK2=(v,p)=>(v.aux==="s"?AUXF.waere:AUXF.haette)[p];
function prtForm(v,p){const s=v.prt;if(!isPl(p))return s;return /e$/.test(s)?s+"n":s+"en"}
function weakPrt(v,p){let s=presStem(v);s+=/[td]$/.test(s)?"ete":"te";return isPl(p)?s+"n":s}
const zuInf=v=>v.sep?v.sep+"zu"+base(v):"zu "+v.i;
const wrongZu=v=>v.sep?"zu "+v.i:"zu"+v.i;
function p2Wrong(v){const st=presStem(v),out=[];
  if(v.sep){out.push("ge"+v.i,v.sep+"ge"+st+"t",v.sep+"ge"+base(v))}
  else if(/^(be|ver|er|ent|zer|emp|miss|über|unter)/.test(v.i)){out.push("ge"+v.p2,st+"t",v.i,v.p2.replace(/en$/,"t"))}
  else if(/ieren$/.test(v.i))out.push("ge"+v.p2,v.i);
  else{out.push("ge"+st+"t",v.i,"ge"+st+"en")}
  return uniq(out).filter(x=>x!==v.p2)}
const subjNot=(fn)=>SUBJ.filter(fn);
function vSubj(){return pick(SUBJ)}
const VNORM=V.filter(v=>!["sein","haben","werden"].includes(v.i));
const MODV=["anrufen","abholen","einreichen","ausfüllen","einkaufen","mitbringen","vorbereiten","teilnehmen","bezahlen","besuchen","erklären","fahren","gehen","schreiben","lesen","nehmen","sprechen","arbeiten","stellen","übersetzen","unterschreiben","aufstehen","reparieren"].map(x=>V.find(v=>v.i===x));
const noMein=c=>!/\b(mein|meine|meinen|meiner|meinem)\b/.test(c);

/* ---------- Präteritum ---------- */
function gPrt(){
  const v=pick(V),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),f=prtForm(v,S.p);
  const tail=v.sep?" "+v.sep:"";
  const dis=[weakPrt(v,S.p),v.p2,(isPl(S.p)?base(v):v.pr3),prtForm(v,isPl(S.p)?3:4),presStem(v)+"ete"];
  return{t:"mc",q:"Ergänze im Präteritum.",s:"Letzte Woche ___ "+S.s+" "+c+tail+".",o:opts(f,dis),a:f,h:v.i,k:"prt|"+v.i+S.p+c,
    ex:v.i+" → Präteritum "+v.prt+(isPl(S.p)?" · Plural: "+f:"")+(v.sep?" · Präfix „"+v.sep+"“ steht am Satzende":"")+(/te$/.test(v.prt)?" (regelmäßig: -te)":" (unregelmäßig)")}
}
/* ---------- Perfekt ---------- */
function gPerfTiles(){
  const v=pick(V.filter(x=>x.i!=="werden")),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),a=auxOf(v,S.p);
  const wrongAux=(v.aux==="s"?AUXF.haben:AUXF.sein)[S.p];
  return{t:"tl",q:"Bilde einen Satz im Perfekt: ("+S.s+" · "+v.i+" · "+c+")",pre:cap1(S.s),post:".",tiles:[a,c,v.p2],decoy:[wrongAux,pick(p2Wrong(v))],k:"perfT|"+v.i+S.p+c,
    ex:"Perfekt = "+(v.aux==="s"?"sein":"haben")+" + Partizip II am Ende"+(v.aux==="s"?" (Bewegung / Zustandsänderung → sein)":"")+" · "+v.i+" → "+v.p2}
}
function gPerfP2(){
  const v=pick(VNORM),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),a=auxOf(v,S.p);
  return{t:"mc",q:"Welches Partizip II ist richtig?",s:cap1(S.s)+" "+a+" "+c+" ___.",o:opts(v.p2,p2Wrong(v)),a:v.p2,h:v.i,k:"perfP|"+v.i+c,
    ex:v.sep?"trennbar: Präfix + ge + Stamm → "+v.p2:/^(be|ver|er|ent|zer|emp|über|unter)/.test(v.i)?"untrennbares Präfix → kein ge- → "+v.p2:/ieren$/.test(v.i)?"Verben auf -ieren → kein ge- → "+v.p2:"→ "+v.p2}
}
function gPerfAux(){
  const v=pick(VNORM.concat(V.filter(x=>x.i==="sein"))),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),a=auxOf(v,S.p);
  const all=[AUXF.haben[S.p],AUXF.sein[S.p],AUXF.hatte[S.p],AUXF.war[S.p]];
  return{t:"mc",q:"haben oder sein? (Perfekt)",s:cap1(S.s)+" ___ "+c+" "+v.p2+".",o:opts(a,all),a,k:"perfA|"+v.i+S.p+c,
    ex:v.aux==="s"?"sein: Bewegung von A nach B, Zustandsänderung, sein/bleiben/werden":"haben: alle anderen Verben (auch mit Akkusativ-Objekt)"}
}
/* ---------- Plusquamperfekt ---------- */
const FOLLOW=[["machte|machten {o} erst einmal eine Pause"],["rief|riefen {o} sofort die Familie an"],["hatte|hatten {o} endlich Zeit für einen Kaffee"],["war|waren {o} sehr erleichtert"]];
function gPlusq(){
  const v=pick(VNORM),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),f=v.p2+" "+auxPrt(v,S.p);
  const fl=pick(FOLLOW)[0].replace(/^(\S+)\|(\S+)/,(m,a,b)=>isPl(S.p)?b:a).replace("{o}",S.o);
  const subPrt=(v.sep||"")+prtForm(v,S.p);
  const dis=[v.p2+" "+(v.aux==="s"?AUXF.hatte:AUXF.war)[S.p],v.p2+" "+auxOf(v,S.p),subPrt];
  return{t:"mc",q:"Nachdem … (Zeitenfolge)",s:"Nachdem "+S.s+" "+c+" ___, "+fl+".",o:opts(f,dis),a:f,h:v.i,k:"plusq|"+v.i+S.p+c,
    ex:"nachdem + Plusquamperfekt (hatte/war + Partizip II), Hauptsatz im Präteritum. Die Handlung im nachdem-Satz passiert vorher."}
}
/* ---------- Futur I / II ---------- */
const PREDS=["krank","schon zu Hause","noch im Büro","sehr müde","im Urlaub","total gestresst","schon angekommen","noch in der Bibliothek"];
const PERS=[{s:"Lisa",o:"Lisa"},{s:"Herr Becker",o:"Herr Becker"},{s:"Imane",o:"Imane"},{s:"Der Professor",o:"der Professor"},{s:"Mein Mitbewohner",o:"mein Mitbewohner"},{s:"Die Vermieterin",o:"die Vermieterin"}];
function gFut2(){
  const v=pick(VNORM),S=pick(SUBJ.filter(x=>x.p!==2&&x.p!==1)),c=pick(v.c),aux=v.aux==="s"?"sein":"haben",w=AUXF.werden[S.p];
  const a=w+" … "+aux;
  const dis=[w+" … "+(aux==="sein"?"haben":"sein"),auxOf(v,S.p)+" … "+aux,AUXF.wuerde[S.p]+" … "+aux,w+" … werden"];
  return{t:"mc",q:"Vermutung über die Vergangenheit (Futur II)",s:cap1(S.s)+" ___ wohl "+c+" "+v.p2+" ___.",o:opts(a,dis),a,k:"fut2|"+v.i+S.p+c,
    ex:"Futur II = werden + Partizip II + haben/sein · drückt eine Vermutung über etwas Vergangenes aus („wohl“, „bestimmt“)."}
}
function gFut1(){
  const P=pick(PERS),pr=pick(PREDS.filter(x=>x!=="schon angekommen"));
  const a="wird … sein";
  return{t:"mc",q:"Vermutung über die Gegenwart (Futur I)",s:"Er geht nicht ans Telefon. "+P.s+" ___ wohl "+pr+" ___.",o:opts(a,["ist … sein","wird … gewesen","würde … werden","wird … werden"]),a,k:"fut1|"+P.s+pr,
    ex:"Futur I mit „wohl“ = Vermutung über jetzt: werden + Infinitiv (sein)."}
}
/* ---------- Konjunktiv II ---------- */
const K2C=[{v:"haben",t:"mehr Zeit",m:"öfter reisen"},{v:"sein",t:"nicht so müde",m:"heute noch ins Kino gehen"},{v:"können",t:"besser kochen",m:"nicht so oft in der Mensa essen"},{v:"wissen",t:"die Antwort",m:"es dir sofort sagen"},{v:"haben",t:"ein Auto",m:"am Wochenende an die Ostsee fahren"},{v:"müssen",t:"nicht arbeiten",m:"länger schlafen"},{v:"haben",t:"weniger Stress",m:"besser schlafen"},{v:"können",t:"fließend Deutsch sprechen",m:"leichter einen Job finden"},{v:"sein",t:"schon in Freiberg",m:"dich sofort besuchen"},{v:"dürfen",t:"selbst entscheiden",m:"das Projekt anders planen"}];
const K2F={haben:["hätte","hätten","habe","haben","hatte","hatten"],sein:["wäre","wären","bin","sind","war","waren"],können:["könnte","könnten","kann","können","konnte","konnten"],wissen:["wüsste","wüssten","weiß","wissen","wusste","wussten"],müssen:["müsste","müssten","muss","müssen","musste","mussten"],dürfen:["dürfte","dürften","darf","dürfen","durfte","durften"]};
const K2S=[{s:"ich",o:"ich",p:1},{s:"wir",o:"wir",p:4},{s:"meine Schwester",o:"sie",p:3},{s:"wir beide",o:"wir",p:4}];
const K2IND={haben:{1:"habe",3:"hat",4:"haben"},sein:{1:"bin",3:"ist",4:"sind"},können:{1:"kann",3:"kann",4:"können"},wissen:{1:"weiß",3:"weiß",4:"wissen"},müssen:{1:"muss",3:"muss",4:"müssen"},dürfen:{1:"darf",3:"darf",4:"dürfen"}};
function k2form(verb,p,kind){const f=K2F[verb];const pl=isPl(p)?1:0;return kind==="k2"?f[pl]:kind==="ind"?K2IND[verb][pl?4:p]:f[4+pl]}
function gK2a(){
  const C=pick(K2C),S=pick(K2S),a=k2form(C.v,S.p,"k2");
  const ind=k2form(C.v,S.p,"ind");
  const dis=[ind,k2form(C.v,S.p,"prt"),AUXF.wuerde[S.p]+" "+C.v];
  const main=(isPl(S.p)?"würden":"würde")+" "+S.o+" "+C.m;
  return{t:"mc",q:"Irreale Bedingung (Konjunktiv II)",s:"Wenn "+S.s+" "+C.t+" ___, "+main+".",o:opts(a,dis),a,h:C.v,k:"k2a|"+C.t+S.p,
    ex:"haben, sein, Modalverben und wissen bilden eine eigene Form: hätte, wäre, könnte, müsste, dürfte, wüsste. „würde haben“ vermeidet man."}
}
function gK2main(){
  const C=pick(K2C),S=pick(K2S),cond=k2form(C.v,S.p,"k2"),a=AUXF.wuerde[S.p];
  return{t:"mc",q:"Irreale Folge (Konjunktiv II)",s:"Wenn "+S.s+" "+C.t+" "+cond+", ___ "+S.o+" "+C.m+".",o:opts(a,[AUXF.werden[S.p],isPl(S.p)?"wurden":"wurde",isPl(S.p)?"wären":"wäre"]),a,k:"k2m|"+C.t+S.p,
    ex:"Folge im Konjunktiv II: würde + Infinitiv (würde ≠ wurde, das ist Präteritum von werden)."}
}
const K2PAST=["wäre alles anders gekommen","wäre der Tag ganz anders verlaufen"];
function gK2past(){
  const v=pick(VNORM),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),a=v.p2+" "+auxK2(v,S.p);
  const dis=[v.p2+" "+(v.aux==="s"?AUXF.haette:AUXF.waere)[S.p],v.p2+" "+auxPrt(v,S.p),(v.sep?v.sep:"")+base(v).replace(/^/,"")+" "+AUXF.wuerde[S.p]];
  return{t:"mc",q:"Irreale Vergangenheit (Konjunktiv II)",s:"Wenn "+S.s+" "+c+" ___, "+pick(K2PAST)+".",o:opts(a,dis),a,h:v.i,k:"k2p|"+v.i+S.p+c,
    ex:"Vergangenheit im Konjunktiv II: hätte/wäre + Partizip II · "+v.i+" bildet das Perfekt mit "+(v.aux==="s"?"sein → wäre":"haben → hätte")+"."}
}
function gK2modal(){
  const v=pick(MODV.filter(x=>x.aux==="h")),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),m=pick(["sollen","können","müssen"]);
  return{t:"tl",q:"Bedauern / Kritik: Bilde den Satz („"+m+"“, Vergangenheit, Konjunktiv II)",pre:cap1(S.s),post:".",tiles:[AUXF.haette[S.p],c+" früher",v.i,m],decoy:["ge"+m.replace(/en$/,"t").replace("müsst","musst").replace("könnt","konnt"),AUXF.hatte[S.p]],k:"k2mod|"+v.i+S.p+m+c,
    ex:"hätte + Infinitiv + Modalverb im Infinitiv (Doppelinfinitiv): „Ich hätte früher anrufen sollen.“ Kein „gesollt“."}
}
const K2BANK=[
 ["___ Sie mir bitte kurz helfen?","Könnten",["Können","Konnten","Würden helfen"],"Höfliche Bitte: Konjunktiv II von können."],
 ["Ich ___ gern einen Termin für nächste Woche.","hätte",["habe","hatte","würde"],"„Ich hätte gern …“ = höflicher Wunsch."],
 ["___ es möglich, den Termin zu verschieben?","Wäre",["Ist es","War","Würde"],"„Wäre es möglich, … zu …?“ = sehr höflich."],
 ["Er tut so, als ob er alles ___.","wüsste",["weiß","wusste","wissen würde"],"als ob + Konjunktiv II: irrealer Vergleich."],
 ["Sie sieht aus, als ___ sie die ganze Nacht nicht geschlafen.","hätte",["habe","hat","wäre"],"„als“ + Verb direkt danach: als hätte sie …"],
 ["Wenn ich doch nur mehr Zeit ___!","hätte",["habe","hatte","haben würde"],"Irrealer Wunsch: Wenn … doch nur + Konjunktiv II."],
 ["An deiner Stelle ___ ich mit dem Professor sprechen.","würde",["werde","wurde","wäre"],"Ratschlag: An deiner Stelle würde ich …"],
 ["Du ___ mehr schlafen.","solltest",["sollst","solltet","musst"],"Ratschlag: „Du solltest …“ (Konjunktiv II von sollen)."],
 ["Ich ___ fast den Zug verpasst.","hätte",["habe","hatte","wäre"],"„fast/beinahe“ + Konjunktiv II Vergangenheit = ist nicht passiert."],
 ["___ Sie so freundlich, mir die Unterlagen zu schicken?","Wären",["Sind","Waren","Würden"],"Sehr höflich: Wären Sie so freundlich, … zu …?"]
];
/* Bank row: [Satz mit ___ (oder Ausgangssatz), Lösung, [Distraktoren], Erklärung, eigene Frage?]
   Ohne ___ ist die Lösung ein ganzer Satz → wird in der Rückmeldung komplett gezeigt. */
/* Satzbank: jede Aufgabe hat einen festen Schlüssel, damit sie gezielt wiederholt werden kann */
function bankItem(bank,id,q,i){const b=bank[i];const it={t:"mc",q:b[4]||q,s:b[0],o:opts(b[1],b[2]),a:b[1],ex:b[3],k:id+"#"+i,bank:id,bi:i};if(!/___/.test(b[0]))it.full=b[1];return it}
function bankMC(bank,id,q){BANKREG[id]={make:i=>bank[i]?bankItem(bank,id,q,i):null,n:bank.length};const f=()=>bankItem(bank,id,q,deckNext(id,bank.length));f.bankId=id;return f}

/* ---------- Konjunktiv I ---------- */
const K1V={sein:{ich:"bin",ind:"ist",k1:"sei",k2:"wäre",pl:"seien",plInd:"sind",plK2:"wären"},haben:{ich:"habe",ind:"hat",k1:"habe",k2:"hätte",pl:"hätten",plInd:"haben",plK2:"hätten"},können:{ich:"kann",ind:"kann",k1:"könne",k2:"könnte",pl:"könnten",plInd:"können"},müssen:{ich:"muss",ind:"muss",k1:"müsse",k2:"müsste",pl:"müssten",plInd:"müssen"},wissen:{ich:"weiß",ind:"weiß",k1:"wisse",k2:"wüsste",pl:"wüssten",plInd:"wissen"},werden:{ich:"werde",ind:"wird",k1:"werde",k2:"würde",pl:"würden",plInd:"werden"},kommen:{ich:"komme",ind:"kommt",k1:"komme",k2:"käme",pl:"kämen",plInd:"kommen"},brauchen:{ich:"brauche",ind:"braucht",k1:"brauche",k2:"bräuchte"},finden:{ich:"finde",ind:"findet",k1:"finde",k2:"fände",pl:"fänden",plInd:"finden"},wollen:{ich:"will",ind:"will",k1:"wolle",k2:"wollte"},dürfen:{ich:"darf",ind:"darf",k1:"dürfe",k2:"dürfte",pl:"dürften",plInd:"dürfen"}};
const K1ST=[["sein","sehr zufrieden"],["haben","keine Zeit"],["können","das Problem nicht lösen"],["müssen","morgen früher gehen"],["wissen","nichts davon"],["werden","das noch einmal prüfen"],["kommen","etwas später"],["brauchen","mehr Zeit für das Projekt"],["finden","die Idee interessant"],["wollen","nächstes Jahr umziehen"],["dürfen","keine Auskunft geben"],["haben","große Pläne"],["sein","mit dem Ergebnis nicht einverstanden"]];
const SPK=[["Der Professor","er"],["Die Ministerin","sie"],["Unser Chef","er"],["Die Vermieterin","sie"],["Der Trainer","er"],["Die Sachbearbeiterin","sie"]];
const SPKPL=[["Die Studierenden","sie"],["Die Gäste","sie"],["Die Nachbarn","sie"]];
function gK1(){
  const r=Math.random();
  if(r<.25){ // Perfekt in indirekter Rede
    const v=pick(VNORM),c=pick(v.c.filter(noMein)),[sp,pr]=pick(SPK),k1=v.aux==="s"?"sei":"habe",ind=v.aux==="s"?"ist":"hat",k2=v.aux==="s"?"wäre":"hätte";
    return{t:"mc",q:"Indirekte Rede, Schriftsprache (Konjunktiv I)",s:sp+" sagt: „Ich "+(v.aux==="s"?"bin":"habe")+" "+c+" "+v.p2+".“<br>"+sp+" sagt, "+pr+" ___ "+c+" "+v.p2+".",o:opts(k1,[ind,k2,v.aux==="s"?"war":"hatte"]),a:k1,k:"k1p|"+v.i+c+sp,
      ex:"Vergangenheit in indirekter Rede: sei/habe + Partizip II. In der gesprochenen Sprache hört man oft auch „wäre/hätte“."}}
  if(r<.45){ // Plural → Ersatzform
    const cand=K1ST.filter(x=>K1V[x[0]].pl),[vb,t]=pick(cand),f=K1V[vb],[sp,pr]=pick(SPKPL);
    const dis=[f.plInd,f.k1,vb==="sein"?"wären":f.k2];
    return{t:"mc",q:"Indirekte Rede im Plural",s:sp+" sagen: „Wir "+f.plInd+" "+t+".“<br>"+sp+" sagen, "+pr+" ___ "+t+".",o:opts(f.pl,dis),a:f.pl,k:"k1pl|"+vb+t+sp,
      ex:vb==="sein"?"sein hat einen eigenen Konjunktiv I im Plural: sie seien.":"Konjunktiv I Plural („sie "+f.plInd+"“) sieht aus wie der Indikativ → man nimmt Konjunktiv II: "+f.pl+"."}}
  const [vb,t]=pick(K1ST),f=K1V[vb],[sp,pr]=pick(SPK);
  return{t:"mc",q:"Indirekte Rede, Schriftsprache (Konjunktiv I)",s:sp+" sagt: „Ich "+f.ich+" "+t+".“<br>"+sp+" sagt, "+pr+" ___ "+t+".",o:opts(f.k1,[f.ind,f.k2,f.ich==="bin"?"sein":vb==="haben"?"hatte":f.k1+"t"].filter(x=>x!==f.k1)),a:f.k1,k:"k1|"+vb+t+sp,
    ex:"Konjunktiv I (3. Person Sg.) = Stamm + e: "+f.k1+(vb==="sein"?" (Sonderform)":"")+". Typisch für Nachrichten, Berichte und wissenschaftliche Texte."}
}
/* ---------- Passiv ---------- */
const PV=[
 {i:"reparieren",p2:"repariert",pr3:"repariert",prt:"reparierte",o:[["die Heizung","die Heizung"],["das Fahrrad","das Fahrrad"],["der Aufzug","den Aufzug"]],bar:"reparierbar"},
 {i:"renovieren",p2:"renoviert",pr3:"renoviert",prt:"renovierte",o:[["die Wohnung","die Wohnung"],["das Gebäude","das Gebäude"],["die Zimmer","die Zimmer",1]]},
 {i:"prüfen",p2:"geprüft",pr3:"prüft",prt:"prüfte",o:[["der Antrag","den Antrag"],["die Unterlagen","die Unterlagen",1]],bar:"prüfbar"},
 {i:"bearbeiten",p2:"bearbeitet",pr3:"bearbeitet",prt:"bearbeitete",o:[["der Antrag","den Antrag"],["die Anfrage","die Anfrage"]]},
 {i:"einreichen",sep:"ein",p2:"eingereicht",pr3:"reicht",prt:"reichte",o:[["der Antrag","den Antrag"],["die Unterlagen","die Unterlagen",1]]},
 {i:"ausfüllen",sep:"aus",p2:"ausgefüllt",pr3:"füllt",prt:"füllte",o:[["das Formular","das Formular"],["der Fragebogen","den Fragebogen"]]},
 {i:"verschieben",p2:"verschoben",pr3:"verschiebt",prt:"verschob",o:[["der Termin","den Termin"],["die Prüfung","die Prüfung"],["das Meeting","das Meeting"]],bar:"verschiebbar"},
 {i:"absagen",sep:"ab",p2:"abgesagt",pr3:"sagt",prt:"sagte",o:[["das Konzert","das Konzert"],["die Veranstaltung","die Veranstaltung"]]},
 {i:"eröffnen",p2:"eröffnet",pr3:"eröffnet",prt:"eröffnete",o:[["das Konto","das Konto"],["das Restaurant","das Restaurant"]]},
 {i:"bauen",p2:"gebaut",pr3:"baut",prt:"baute",o:[["die Bibliothek","die Bibliothek"],["die Brücke","die Brücke"],["neue Wohnungen","neue Wohnungen",1]]},
 {i:"bestätigen",p2:"bestätigt",pr3:"bestätigt",prt:"bestätigte",o:[["die Buchung","die Buchung"],["der Termin","den Termin"]]},
 {i:"überweisen",p2:"überwiesen",pr3:"überweist",prt:"überwies",o:[["die Miete","die Miete"],["der Semesterbeitrag","den Semesterbeitrag"]]},
 {i:"unterschreiben",p2:"unterschrieben",pr3:"unterschreibt",prt:"unterschrieb",o:[["der Vertrag","den Vertrag"],["die Dokumente","die Dokumente",1]]},
 {i:"verkaufen",p2:"verkauft",pr3:"verkauft",prt:"verkaufte",o:[["das Haus","das Haus"],["die Tickets","die Tickets",1]]},
 {i:"übersetzen",p2:"übersetzt",pr3:"übersetzt",prt:"übersetzte",o:[["der Text","den Text"],["die Dokumente","die Dokumente",1]],bar:"übersetzbar"},
 {i:"lösen",p2:"gelöst",pr3:"löst",prt:"löste",o:[["das Problem","das Problem"],["die Aufgaben","die Aufgaben",1]],bar:"lösbar"},
 {i:"erreichen",p2:"erreicht",pr3:"erreicht",prt:"erreichte",o:[["das Ziel","das Ziel"],["die Ziele","die Ziele",1]],bar:"erreichbar"},
 {i:"vermeiden",p2:"vermieden",pr3:"vermeidet",prt:"vermied",o:[["der Fehler","den Fehler"],["solche Probleme","solche Probleme",1]],bar:"vermeidbar"},
 {i:"erklären",p2:"erklärt",pr3:"erklärt",prt:"erklärte",o:[["das Phänomen","das Phänomen"],["die Ergebnisse","die Ergebnisse",1]],bar:"erklärbar"},
 {i:"bezahlen",p2:"bezahlt",pr3:"bezahlt",prt:"bezahlte",o:[["die Rechnung","die Rechnung"],["die Mieten","die Mieten",1]],bar:"bezahlbar"}
];
const PT={pres:{t:["heute","gerade","jeden Tag"],q:"Präsens"},prt:{t:["gestern","letzte Woche"],q:"Präteritum"},perf:{t:["schon","gestern"],q:"Perfekt"},mod:{t:["bis Freitag","dringend"],q:"mit Modalverb (müssen)"}};
function gPassiv(){
  const v=pick(PV),ob=pick(v.o),pl=!!ob[2],tense=pick(["pres","prt","perf","mod"]),tm=pick(PT[tense].t);
  const sep=v.sep?" "+v.sep:"",inf=v.i;
  const src={pres:"Man "+v.pr3+" "+ob[1]+" "+tm+sep+".",prt:"Man "+v.prt+" "+ob[1]+" "+tm+sep+".",perf:"Man hat "+ob[1]+" "+tm+" "+v.p2+".",mod:"Man muss "+ob[1]+" "+tm+" "+inf+"."}[tense];
  const aux={pres:pl?"werden":"wird",prt:pl?"wurden":"wurde",perf:pl?"sind":"ist",mod:pl?"müssen":"muss"}[tense];
  const tiles=[aux,tm,v.p2].concat(tense==="perf"?["worden"]:tense==="mod"?["werden"]:[]);
  const decoy=tense==="perf"?["geworden"]:tense==="mod"?["worden"]:[pl?(tense==="pres"?"wird":"wurde"):(tense==="pres"?"werden":"wurden")];
  return{t:"tl",q:"Forme ins Passiv um ("+PT[tense].q+"): „"+src+"“",pre:cap1(ob[0]),post:".",tiles,decoy,k:"pas|"+v.i+ob[0]+tense+tm,
    ex:{pres:"Präsens: werden + Partizip II",prt:"Präteritum: wurde + Partizip II",perf:"Perfekt: sein + Partizip II + worden (nicht „geworden“)",mod:"Modalverb + Partizip II + werden (Infinitiv Passiv)"}[tense]+(pl?" · Subjekt im Plural → Verb im Plural":"")+" · Das Akkusativ-Objekt wird zum Subjekt (Nominativ)."}
}
function gPassivWorden(){
  const v=pick(PV),ob=pick(v.o),pl=!!ob[2];
  return{t:"mc",q:"Passiv im Perfekt",s:cap1(ob[0])+" "+(pl?"sind":"ist")+" gestern "+v.p2+" ___.",o:opts("worden",["geworden","werden","gewesen"]),a:"worden",k:"pw|"+v.i+ob[0],
    ex:"Im Passiv-Perfekt steht „worden“ ohne ge-. „geworden“ nur bei werden als Vollverb (Sie ist Ärztin geworden)."}
}
function gPassivZustand(){
  const v=pick(PV),ob=pick(v.o),pl=!!ob[2];
  const vorg=cap1(ob[0])+" "+(pl?"werden":"wird")+" gerade "+v.p2+".",zust=cap1(ob[0])+" "+(pl?"sind":"ist")+" schon "+v.p2+".";
  const which=Math.random()<.5;
  const s=which?vorg:zust,a=which?"Die Handlung läuft gerade (Vorgangspassiv).":"Die Handlung ist abgeschlossen, das Ergebnis zählt (Zustandspassiv).";
  return{t:"mc",q:"Was drückt der Satz aus?",s,o:opts(a,["Die Handlung läuft gerade (Vorgangspassiv).","Die Handlung ist abgeschlossen, das Ergebnis zählt (Zustandspassiv).","Jemand hat die Absicht, es zu tun.","Es ist eine Vermutung."]),a,k:"pz|"+v.i+ob[0]+which,
    ex:"werden + Partizip II = Vorgang · sein + Partizip II = Zustand (Ergebnis)."}
}
/* ---------- Passiversatz ---------- */
function gPassErsatz(){
  const v=pick(PV.filter(x=>x.bar)),ob=pick(v.o),pl=!!ob[2],N=cap1(ob[0]);
  const lasst=pl?"lassen":"lässt",ist=pl?"sind":"ist",kann=pl?"können":"kann",muss=pl?"müssen":"muss";
  const r=Math.random();
  if(r<.4){const a=N+" "+lasst+" sich leicht "+v.i+".";
    return{t:"mc",q:"Welcher Satz bedeutet dasselbe?",s:"„"+N+" "+kann+" leicht "+v.p2+" werden.“",o:opts(a,[N+" "+lasst+" leicht "+v.i+".",N+" "+lasst+" sich leicht "+v.p2+".",N+" "+ist+" leicht "+v.p2+"."]),a,k:"pe1|"+v.i+ob[0],
      ex:"sich lassen + Infinitiv = kann … werden. Das „sich“ ist Pflicht."}}
  if(r<.7){const a=N+" "+ist+" leicht "+v.bar+".";
    return{t:"mc",q:"Welcher Satz bedeutet dasselbe?",s:"„"+N+" "+kann+" leicht "+v.p2+" werden.“",o:opts(a,[N+" "+ist+" leicht "+v.p2+".",N+" "+ist+" leicht ge"+v.bar+".",N+" "+(pl?"haben":"hat")+" leicht "+v.bar+"."]),a,k:"pe2|"+v.i+ob[0],
      ex:"Adjektiv auf -bar = kann … werden: "+v.i+" → "+v.bar+"."}}
  const zi=v.sep?v.sep+"zu"+v.i.slice(v.sep.length):"zu "+v.i;
  const a=N+" "+ist+" bis Freitag "+zi+".";
  return{t:"mc",q:"Welcher Satz bedeutet dasselbe?",s:"„"+N+" "+muss+" bis Freitag "+v.p2+" werden.“",o:opts(a,[N+" "+(pl?"haben":"hat")+" bis Freitag "+zi+".",N+" "+ist+" bis Freitag zu "+v.p2+".",N+" "+ist+" bis Freitag "+v.i+" zu."]),a,k:"pe3|"+v.i+ob[0],
    ex:"sein + zu + Infinitiv = muss/kann … werden (typisch für Behördensprache). Mit „haben … zu“ wäre es aktiv."}
}
/* ---------- Modalverben ---------- */
const MODS=["müssen","können","wollen","dürfen"];
const MODPRT={müssen:"gemusst",können:"gekonnt",wollen:"gewollt",dürfen:"gedurft"};
function gModPerf(){
  const v=pick(MODV),S=pick(SUBJ.filter(x=>x.p!==2)),c=pick(v.c),m=pick(MODS);
  return{t:"tl",q:"Perfekt mit Modalverb: ("+S.s+" · "+m+" · "+v.i+" · "+c+")",pre:cap1(S.s),post:".",tiles:[AUXF.haben[S.p],c,v.i,m],decoy:[MODPRT[m],v.p2],k:"mp|"+v.i+m+S.p+c,
    ex:"Modalverb + Infinitiv im Perfekt: haben + Infinitiv + Modalverb im Infinitiv („Ich habe arbeiten müssen“), nicht „gemusst“. Immer mit haben."}
}
function gModZu(){
  const v=pick(MODV),c=pick(v.c),m=pick(["Ich muss","Wir möchten","Du kannst","Ich sollte","Wir wollen"]);
  return{t:"mc",q:"Modalverb + Infinitiv",noType:1,s:m+" morgen "+c+" ___.",o:opts(v.i,[zuInf(v),wrongZu(v),v.p2]),a:v.i,k:"mz|"+v.i+m+c,
    ex:"Nach Modalverben (müssen, können, wollen, dürfen, sollen, möchten) steht der Infinitiv OHNE zu."}
}
function gBrauchen(){
  const v=pick(MODV),c=pick(v.c),S=pick([{s:"Du",b:"brauchst",m:"musst"},{s:"Sie",b:"brauchen",m:"müssen"},{s:"Ihr",b:"braucht",m:"müsst"}]);
  return{t:"mc",q:"Formuliere mit „brauchen“: „"+S.s+" "+S.m+" heute nicht "+c+" "+v.i+".“",s:S.s+" "+S.b+" heute nicht "+c+" ___.",o:opts(zuInf(v),[v.i,wrongZu(v),v.p2]),a:zuInf(v),k:"br|"+v.i+c+S.s,
    ex:"nicht müssen = nicht brauchen + zu + Infinitiv"+(v.sep?" · trennbar: „zu“ steht zwischen Präfix und Stamm ("+zuInf(v)+")":"")+"."}
}
/* ---------- Modalverben subjektiv ---------- */
const MSUB=[["muss","Ich bin mir fast sicher, dass {S} {P} ist."],["dürfte","Wahrscheinlich ist {S} {P}."],["könnte","Vielleicht ist {S} {P}, aber ich weiß es nicht."],["kann nicht","Es ist unmöglich, dass {S} {P} ist."],["soll","Man sagt, dass {S} {P} ist."]];
function gModSubj(){
  const P=pick(PERS),pr=pick(PREDS),M=pick(MSUB);
  const fill=t=>t.replace("{S}",P.o).replace("{P}",pr);
  const a=fill(M[1]);
  const prSent=M[0]==="kann nicht"?P.s+" kann nicht "+pr+" sein.":P.s+" "+M[0]+" "+pr+" sein.";
  return{t:"mc",q:"Was bedeutet der Satz?",s:"„"+prSent+"“",o:opts(a,MSUB.filter(x=>x!==M).map(x=>fill(x[1]))),a,k:"ms|"+P.s+pr+M[0],
    ex:"Subjektive Modalverben: muss ≈ fast sicher · dürfte ≈ wahrscheinlich · könnte ≈ vielleicht · kann nicht ≈ unmöglich · soll ≈ man sagt (Hörensagen)."}
}
/* ---------- lassen ---------- */
const LASSEN=[
 ["Ich habe mein Visum verlängern ___.","lassen",["gelassen","gelasst","lassen gehabt"],"lassen + Infinitiv im Perfekt: Ersatzinfinitiv „lassen“ (nicht gelassen)."],
 ["Ich habe mein Handy zu Hause ___.","gelassen",["lassen","gelasst","gelasen"],"lassen als Vollverb (= nicht mitnehmen) → Partizip „gelassen“."],
 ["Ich ___ mir morgen die Haare schneiden.","lasse",["lass","lässt","lassen"],"sich etwas machen lassen = jemand anderes macht es für mich."],
 ["Das Problem ___ sich leicht lösen.","lässt",["lasst","lässt es","ließen"],"sich lassen + Infinitiv = kann … werden (Passiversatz)."],
 ["___ mich bitte ausreden!","Lass",["Lässt","Lasse","Lassen"],"Imperativ (du): Lass …!"],
 ["Wir ___ das Auto in der Werkstatt reparieren.","lassen",["lässt","lasst","lassten"],"etwas reparieren lassen = in Auftrag geben."],
 ["Meine Eltern haben mich allein nach Deutschland reisen ___.","lassen",["gelassen","lässt","lasst"],"jemanden etwas tun lassen = erlauben · im Perfekt: Ersatzinfinitiv."],
 ["Sie ___ ihre Tasche im Zug liegen.","ließ",["lass","ließt","lasste"],"Präteritum von lassen: ließ."],
 ["Der Mann ___ sich nicht überzeugen.","ließ",["ließen","lass","lasste"],"sich nicht überzeugen lassen = man konnte ihn nicht überzeugen."],
 ["___ Sie mich kurz nachsehen.","Lassen",["Lasst","Lass","Lässt"],"Höflicher Imperativ (Sie): Lassen Sie mich …"]
];
/* ---------- Reflexiv ---------- */
const REFL=[
 ["Ich wasche {R} vor dem Essen die Hände.","Du wäschst {R} vor dem Essen die Hände.","D"],["Ich wasche {R} jeden Morgen kalt.","Du wäschst {R} jeden Morgen kalt.","A"],
 ["Ich ziehe {R} schnell eine Jacke an.","Du ziehst {R} schnell eine Jacke an.","D"],["Ich ziehe {R} schnell um, dann komme ich.","Du ziehst {R} schnell um, dann kommen wir.","A"],
 ["Ich stelle {R} kurz vor: Ich heiße Lina.","Stellst du {R} kurz vor?","A"],["Ich kann {R} das Leben in Freiberg gut vorstellen.","Kannst du {R} das Leben in Freiberg vorstellen?","D"],
 ["Ich merke {R} den Namen sofort.","Merkst du {R} den Namen?","D"],["Ich wünsche {R} mehr Zeit für Hobbys.","Was wünschst du {R} zum Geburtstag?","D"],
 ["Ich kann {R} diese Reise nicht leisten.","Kannst du {R} die Wohnung leisten?","D"],["Ich sehe {R} den Film heute Abend an.","Siehst du {R} den Film auch an?","D"],
 ["Ich beeile {R}, sonst verpasse ich den Bus.","Beeil {R}, sonst verpasst du den Bus!","A"],["Ich freue {R} sehr auf das Wochenende.","Freust du {R} auf das Wochenende?","A"],
 ["Ich erinnere {R} gut an meinen ersten Tag.","Erinnerst du {R} an deinen ersten Tag?","A"],["Ich bewerbe {R} um ein Stipendium.","Bewirbst du {R} um ein Stipendium?","A"],
 ["Ich mache {R} Sorgen um die Prüfung.","Machst du {R} Sorgen um die Prüfung?","D"],["Ich gebe {R} viel Mühe mit der Hausarbeit.","Gibst du {R} Mühe?","D"],
 ["Ich erhole {R} am Wochenende.","Erholst du {R} am Wochenende?","A"],["Ich konzentriere {R} auf die Prüfung.","Konzentrierst du {R} auf die Prüfung?","A"],
 ["Ich überlege {R} das noch einmal.","Überlegst du {R} das noch einmal?","D"],["Ich habe {R} beim Sport verletzt.","Hast du {R} beim Sport verletzt?","A"],
 ["Ich habe {R} beim Sport den Arm verletzt.","Hast du {R} den Arm verletzt?","D"],["Ich kaufe {R} ein neues Fahrrad.","Kaufst du {R} ein neues Fahrrad?","D"],
 ["Ich putze {R} die Zähne.","Putzt du {R} die Zähne?","D"],["Ich entscheide {R} für den Master in Freiberg.","Entscheidest du {R} für Freiberg?","A"]
];
function gRefl(){
  const i=deckNext("refl",REFL.length*2),it=REFL[i>>1],du=i&1,s=it[du],a=du?(it[2]==="A"?"dich":"dir"):(it[2]==="A"?"mich":"mir");
  return{t:"mc",q:"Akkusativ oder Dativ?",s:s.replace("{R}","___"),o:opts(a,du?["dich","dir","sich","euch"]:["mich","mir","sich","uns"]),a,k:"refl|"+i,
    ex:it[2]==="D"?"Es gibt schon ein Akkusativ-Objekt im Satz (oder das Verb verlangt Dativ) → Reflexivpronomen im Dativ (mir/dir).":"Kein anderes Akkusativ-Objekt → Reflexivpronomen im Akkusativ (mich/dich)."}
}
/* ---------- trennbar / untrennbar ---------- */
const TRENN=[
 ["Er ___ den Text ins Deutsche.","übersetzt",["setzt … über"],"übersetzen (Text) ist untrennbar. „über|setzen“ (mit der Fähre) ist trennbar."],
 ["Die Fähre ___ uns ans andere Ufer ___.","setzt … über",["übersetzt"],"mit dem Boot ans andere Ufer bringen = über|setzen (trennbar)."],
 ["Ich ___ die Wohnung in Freiberg.","umziehe",["ziehe … um"],"FALSCH"],
 ["Wir ___ nächsten Monat ___.","ziehen … um",["umziehen"],"umziehen (Wohnung wechseln) ist trennbar."],
 ["Der Taxifahrer ___ den Fußgänger fast ___.","fuhr … um",["umfuhr"],"um|fahren (umstoßen) ist trennbar."],
 ["Der Bus ___ die Baustelle.","umfährt",["fährt … um"],"umfahren (um etwas herumfahren) ist untrennbar."],
 ["Ich ___ den Vertrag morgen.","unterschreibe",["schreibe … unter"],"unterschreiben ist untrennbar."],
 ["Der Professor ___ die Vorlesung für zehn Minuten.","unterbricht",["bricht … unter"],"unterbrechen ist untrennbar."],
 ["Kannst du das Wort bitte ___?","wiederholen",["wieder holen"],"wiederholen (noch einmal sagen) ist untrennbar."],
 ["Ich ___ das Buch morgen aus der Bibliothek ___.","hole … wieder",["wiederhole"],"wieder|holen (zurückholen) ist trennbar."],
 ["Wir ___ das Thema im Seminar ___.","sprechen … durch",["durchsprechen"],"durch|sprechen (von Anfang bis Ende) ist trennbar."],
 ["Die Polizei ___ das ganze Haus.","durchsucht",["sucht … durch"],"durchsuchen ist meist untrennbar (gründlich suchen)."],
 ["Ich ___ die Prüfung nicht.","bestehe",["stehe … be"],"Präfix be- ist immer untrennbar."],
 ["Wann ___ der Kurs ___?","fängt … an",["anfängt"],"an|fangen ist trennbar, im Hauptsatz steht „an“ am Ende."]
];
TRENN.splice(2,1);
function gTrenn(){const i=deckNext("trenn",TRENN.length),b=TRENN[i];return{t:"mc",q:"Trennbar oder untrennbar?",s:b[0],o:opts(b[1],b[2]),a:b[1],ex:b[3],k:"tr"+i}}

