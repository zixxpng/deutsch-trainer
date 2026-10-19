/* ===== Adaptives Lernen =====
   1. Sicherheit pro Thema (Elo-Wert): steigt bei richtigen, sinkt bei falschen Antworten, gewichtet nach Schwierigkeit.
   2. Wiederholung pro Aufgabe (Leitner-Fächer): Falsches kommt bald wieder, Sicheres immer seltener.
   3. Übungsform nach Niveau: erst auswählen, dann selbst schreiben, dann ganze Sätze formulieren.
   Jede Aufgabe soll so schwer sein, dass man sie mit etwa 70 % Wahrscheinlichkeit schafft. */
const LVBASE={G:1000,B2:1120,C1:1240};
const MODEOFF={mc:-120,tl:-20,type:110,write:170};
const MODENAME={mc:"Auswählen",tl:"Satz bauen",type:"Selbst schreiben",write:"Ganzen Satz schreiben"};
const BOXDAYS=[0,1,3,7,14,30,60];
const TARGET=.72;
let RTG=store.get("kt6-rating",{});
let IT=store.get("kt6-items",{});
let PL=store.get("kt6-place",null);
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const tLv=tp=>(TOPIC[tp]&&TOPIC[tp].lv)||"B2";
const startR=tp=>PL&&PL[tLv(tp)]!=null?PL[tLv(tp)]:LVBASE[tLv(tp)]-40;
const getR=tp=>RTG[tp]?RTG[tp].r:startR(tp);
const elo=(R,D)=>1/(1+Math.pow(10,(D-R)/400));
const itemD=(it,mode)=>LVBASE[tLv(it.topic)]+MODEOFF[mode]+((IT[it.k]&&IT[it.k].adj)||0);
/* Sicherheit 0–1: Wahrscheinlichkeit, eine typische Aufgabe ohne Auswahl richtig zu schreiben */
const mastery=tp=>elo(getR(tp),LVBASE[tLv(tp)]+MODEOFF.type);
const tN=tp=>RTG[tp]?RTG[tp].n:0;
function saveAdapt(){
  const keys=Object.keys(IT);
  if(keys.length>2500){keys.sort((a,b)=>(IT[b].b-IT[a].b)||((IT[a].last||0)-(IT[b].last||0)));keys.slice(0,keys.length-2200).forEach(k=>delete IT[k])}
  store.set("kt6-rating",RTG);store.set("kt6-items",IT);
}

/* ---------- Übungsform wählen ---------- */
const wc=s=>String(s).trim().split(/\s+/).filter(Boolean).length;
const MEANING=/bedeutet|Bedeutung|Wie sicher|Kann man|Was meint|Welche Aussage|Wofür|Was stimmt|Warum|Wie wirkt|Wie reagier|Wann |Wer |Wo |Was macht|Was passiert|Was sagt|Was zeigt|Was empfiehlt|Was fordern|Was wenden|Was rät|Wie lange|Wie viele|Welche Folge|Welchen Vorteil|Welche Regel|drückt|Welche Funktion|Welcher Ton|Welche Haltung|richtig weiter|auch richtig|Umschreibung/;
function modesFor(it){
  if(it.t==="tl")return["tl"];
  if(it.t!=="mc"||!it.a||it.read)return["mc"];
  if(it.noType)return["mc"];
  if(MEANING.test(it.q||"")||(it.o&&it.o.length<4)||it.a==="–")return["mc"];
  const gap=/___/.test(it.s||""),a=String(it.a).replace(/ … /g," ");
  const m=["mc"];
  /* Lücke, aber die Lösung ist der ganze Satz (Reihenfolge im Mittelfeld) → ganzen Satz schreiben */
  if(gap&&it.full&&it.full===it.a){m.push("write");return m}
  if(it.voc){if(wc(a)<=4)m.push("type");return m}
  if(gap&&wc(a)<=5)m.push("type");
  else if(!gap&&it.full){if(wc(a)<=3)m.push("type");else m.push("write")}
  return m;
}
function pickMode(it){
  const ms=modesFor(it);if(ms.length===1)return ms[0];
  const R=getR(it.topic);let best=ms[0],bd=9;
  ms.forEach(m=>{const d=Math.abs(elo(R,itemD(it,m))-TARGET)+Math.random()*.1;if(d<bd){bd=d;best=m}});
  return best;
}

/* ---------- Ergebnis verbuchen ---------- */
const snapItem=it=>JSON.parse(JSON.stringify({t:it.t,q:it.q,s:it.s,o:it.o,a:it.a,ex:it.ex,full:it.full,pre:it.pre,post:it.post,tiles:it.tiles,decoy:it.decoy,alts:it.alts}));
function adaptRecord(it,mode,ok){
  const tp=it.topic;if(!tp||!TOPIC[tp])return;
  const R=getR(tp),p=elo(R,itemD(it,mode)),rt=RTG[tp]||(RTG[tp]={r:R,n:0});
  const K=rt.n<10?48:rt.n<40?32:20;
  rt.r=Math.round(R+K*((ok?1:0)-p));rt.n++;
  /* Wiederholungsfach: Aufgaben aus Satzbanken immer, erzeugte Sätze nur nach einem Fehler */
  if(it.k&&(it.bank||!ok||IT[it.k])){
    const e=IT[it.k]||(IT[it.k]={tp,b:0,n:0,w:0,adj:0});
    e.tp=tp;e.n++;e.last=today();
    if(ok){if(!(mode==="mc"&&e.b>=2))e.b=Math.min(e.b+1,BOXDAYS.length-1);e.adj=Math.max(-80,e.adj-10);if(e.b>=3)delete e.s}
    else{e.w++;e.b=0;e.adj=Math.min(200,e.adj+30);if(!it.bank)e.s=snapItem(it)}
    e.due=today()+BOXDAYS[e.b];
    if(it.bank){e.bk=it.bank;e.bi=it.bi}
  }
  saveAdapt();
}
/* Kasus und Pronomen haben eigene Abläufe; ihre Ergebnisse fließen nur in die Sicherheit ein */
const KASUSOFF={tap:-60,case:-120,spot:-40,type:110,speak:0,mine:110,pron:-120};
function adaptRecordSimple(tp,mode,ok){
  if(!TOPIC[tp])return;
  const R=getR(tp),p=elo(R,LVBASE[tLv(tp)]+(KASUSOFF[mode]||0)),rt=RTG[tp]||(RTG[tp]={r:R,n:0});
  rt.r=Math.round(R+(rt.n<10?40:24)*((ok?1:0)-p));rt.n++;saveAdapt();
}

/* ---------- Fällige Wiederholungen ---------- */

function dueKeys(tp,sub){
  const d=today(),bankIds=sub?TOPIC[tp].g.filter((g,i)=>sub.includes(i)).map(g=>g.bankId).filter(Boolean):null;
  return Object.keys(IT).filter(k=>{const e=IT[k];return e.due<=d&&(!tp||e.tp===tp)&&(e.bk?BANKREG[e.bk]:e.s)&&(!bankIds||bankIds.includes(e.bk))&&TOPIC[e.tp]})
    .sort((a,b)=>(IT[a].b-IT[b].b)||(IT[a].due-IT[b].due));
}
function itemFromKey(k){
  const e=IT[k];if(!e)return null;let it=null;
  if(e.bk&&BANKREG[e.bk])it=BANKREG[e.bk].make(e.bi);else if(e.s)it=JSON.parse(JSON.stringify(e.s));
  if(it){it.topic=e.tp;it.k=k;it.review=true;if(it.t==="mc"&&it.o)it.o=shuffle(it.o.slice())}
  return it;
}
const dueCount=()=>dueKeys(null).length;

/* ---------- Runden ---------- */
let ROUND=null;
function startRound(tp,opt){opt=opt||{};ROUND={tp,size:opt.size||10,n:0,ok:0,r0:tp&&tp!=="mix"&&tp!=="review"?getR(tp):null,miss:[],due:opt.due||(tp&&TOPIC[tp]?dueKeys(tp,opt.sub).slice(0,4):[]),touched:{}}}
function newRound(id,sub){
  if(id==="review")return startRound("review",{size:Math.min(20,Math.max(1,dueCount())),due:dueKeys(null)});
  if(id==="mix")return startRound("mix",{due:dueKeys(null).filter(k=>visibleTopics().some(x=>x.id===IT[k].tp)).slice(0,3)});
  startRound(id,{sub});
}
function roundCount(it,ok){if(!ROUND)return;ROUND.n++;if(ok)ROUND.ok++;else if(it&&ROUND.miss.length<6&&!ROUND.miss.some(x=>x.k&&x.k===it.k))ROUND.miss.push(it);if(it&&it.topic)ROUND.touched[it.topic]=1}
function renderRoundSummary(){
  if(ROUND.tp==="review")markPlan("review");else if(ROUND.tp&&TOPIC[ROUND.tp])markPlan("t:"+ROUND.tp);
  const R=ROUND,pct=Math.round(100*R.ok/Math.max(1,R.n)),tp=R.tp&&TOPIC[R.tp]?R.tp:null;
  const m0=tp?elo(R.r0,LVBASE[tLv(tp)]+MODEOFF.type):null,m1=tp?mastery(tp):null,dm=tp?Math.round(100*(m1-m0)):0;
  const msg=R.tp==="review"?(pct>=80?"Sehr gut erinnert. Diese Aufgaben kommen erst in ein paar Tagen wieder.":"Was noch nicht saß, kommt schon morgen wieder. So bleibt es hängen."):pct>=90?"Stark! Die nächste Runde wird etwas anspruchsvoller.":pct>=70?"Gut gemacht. Was noch nicht saß, kommt in den nächsten Tagen wieder.":"Dranbleiben lohnt sich. Lies die Regel noch einmal und versuch dann die nächste Runde.";
  cardFrame('<span>Runde geschafft</span><span></span>',
   '<div class="sumhead"><div class="ring" style="--p:'+pct+'"><b>'+R.ok+'/'+R.n+'</b></div><div><h2>'+(pct>=90?"Sehr gut":pct>=70?"Gut gemacht":"Weiter so")+'</h2><p class="note">'+msg+'</p></div></div>'+
   (tp?'<div class="bars"><div class="bar"><span>Sicherheit · '+esc(TOPIC[tp].l)+'</span><div class="track"><div class="fill" style="width:'+Math.round(100*m1)+'%"></div></div><span class="v">'+Math.round(100*m1)+' %'+(dm?' <em class="'+(dm>0?"up":"down")+'">'+(dm>0?"+":"")+dm+'</em>':'')+'</span></div></div>':'')+
   (R.miss.length?'<div class="misslist"><h3>Kommt wieder</h3><ul>'+R.miss.map(it=>'<li>'+solHTML(it)+'</li>').join("")+'</ul></div>':'')+
   (tp&&pct<70&&TOPIC[tp].ref?'<button type="button" class="btn ghost" id="sumRule">Regel noch einmal lesen</button>':''));
  setActions('<button class="btn ghost" id="sumBack" type="button">Fertig</button><button class="btn" id="sumNext" type="button">Nächste Runde</button>');
  $("sumNext").onclick=()=>{newRound(R.tp,SUB&&SUB.sub);sessionNext()};
  $("sumBack").onclick=()=>closeSession();
  if($("sumRule"))$("sumRule").onclick=()=>openRef(TOPIC[tp].ref);
  $("sumNext").focus({preventScroll:true});
}

/* ---------- Eingabe prüfen ---------- */
/* akzeptierte Varianten: mit/ohne Artikel, ohne „jemanden/etwas/sich“ bei Wortschatz */
function accVariants(it,ans){const na=normA(ans),v=[na];const a=na.replace(/^(der|die|das) /,"");if(a!==na)v.push(a);
  if(it.voc){const b=na.replace(/^(jemanden|jemandem|jemands|etwas|sich|jdn\.?|jdm\.?) /,"");if(b!==na)v.push(b)}return v}
const writeQ=q=>{const m=String(q).match(/^Welche[rs]? (.+?) (?:ist|passt)(?: richtig)?\?$/);return m?"Forme den Satz um: "+m[1]+".":q};
const normA=s=>String(s).replace(/[„“"‚‘'«»]/g,"").replace(/[.,!?;:]+(\s|$)/g,"$1").replace(/\s+/g," ").trim().toLowerCase();
function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
/* Tippfehler nur anbieten, wenn der Unterschied kein typischer Grammatikfehler ist (Umlaut, Endung) */
function typoOK(nv,na,it){
  if(lev(nv,na)!==1)return false;
  let i=0;while(i<nv.length&&i<na.length&&nv[i]===na[i])i++;
  if(["aä","oö","uü","sß"].includes([nv[i]||"",na[i]||""].sort().join("")))return false;
  if(na.slice(i).split(" ")[0].length<=3)return false;
  return !!it.voc||na.length>=8;
}
function wordDiff(mine,model){
  const A=mine.split(/\s+/),B=model.split(/\s+/),nb=B.map(normA);
  return A.map(w=>nb.includes(normA(w))?esc(w):'<s>'+esc(w)+'</s>').join(" ");
}

/* ---------- Aufgabe in der gewählten Form zeigen ---------- */
/* Ergebnis wird erst beim Weitergehen verbucht: so kann man „Tippfehler“ oder „auch richtig“ noch korrigieren */
function renderAdaptive(it,onDone,next){
  const mode=it.forceMode||pickMode(it);
  if(mode==="mc"||mode==="tl"||st.speak)return renderItem(it,"card",ok=>onDone(ok,mode),next);
  let phase="ask",verdict=null;
  const ans=String(it.a).replace(/ … /g," "),gap=/___/.test(it.s||""),multi=mode==="write";
  const shown=gap?'<p class="sentence">'+gapHTML(it.s)+'</p>':(it.s?'<p class="sentence">'+it.s+'</p>':'');
  const two=/ … /.test(it.a)?'<p class="note">Zwei Lücken: Schreib beide Teile nacheinander, mit Leerzeichen.</p>':'';
  /* Hilfe beim Schreiben: Grundform, wenn bekannt, sonst die Anfangsbuchstaben (wie im C-Test) */
  const hint=mode!=="type"?"":it.h?'<div class="hints"><span class="hint">'+esc(it.h)+'</span></div>':'<div class="hints"><span class="hint soft">Beginnt mit: '+esc(String(it.a).split(" … ").map(p=>p.split(" ").map(w=>w.length<=2||(it.voc&&/^(der|die|das)$/.test(w))?w:w.slice(0,1)+"…").join(" ")).join(" … "))+'</span></div>';
  cardFrame(topicMeta(it,MODENAME[mode]),'<p class="q">'+esc(multi?writeQ(it.q):it.q)+(multi?' <b>Schreib den ganzen Satz.</b>':'')+'</p>'+shown+hint+two+
   '<form id="af" autocomplete="off">'+(multi?'<textarea class="inp area" id="ai" rows="3" aria-label="Dein Satz" spellcheck="false" autocapitalize="sentences"></textarea>':'<div class="inrow"><input class="inp" id="ai" aria-label="Deine Antwort" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="go"></div>')+'</form>'+umlHTML("ai")+
   '<p class="note"><button type="button" class="linkbtn" id="aiHint">Weiß ich nicht, Auswahl zeigen</button></p>');
  setActions('<button class="btn keep" id="go" type="button">Prüfen</button>');
  wireUml();
  const I=$("ai");
  const leave=()=>{if(phase==="leaving")return;phase="leaving";onDone(verdict,mode);next()};
  const nextBtn=(also)=>{
    setActions((also?'<button class="btn ghost" id="alsoOk" type="button">'+also+'</button>':'')+'<button class="btn" id="go" type="button">Weiter</button>');
    $("go").onclick=leave;if(also)$("alsoOk").onclick=()=>{verdict=true;leave()};
    $("go").focus({preventScroll:true});
  };
  const fb=(ok,extra)=>{phase="shown";verdict=ok;
    showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Richtig.":"Noch nicht.")+'</div><div class="sol">'+solHTML(it)+'</div>'+(extra||"")+'<div class="ex">'+it.ex+'</div>')};
  const check=()=>{
    if(phase==="shown")return leave();if(phase!=="ask")return;
    const v=I.value;if(!v.trim())return;M.kbOpen=document.activeElement===I;I.readOnly=true;
    const nv=normA(v),na=normA(ans),vars=accVariants(it,ans);
    if(nv===na){fb(true);return nextBtn()}
    if(mode==="type"&&vars.includes(nv)){fb(true,/^(der|die|das) /.test(na)&&!/^(der|die|das) /.test(nv)?'<p class="note">Richtig. Lern das Nomen immer mit Artikel.</p>':'');return nextBtn()}
    if(mode==="type"){
      if(typoOK(nv,na,it)){phase="confirm";
        showFB("neutral",'<div class="verdict">Fast. Nur vertippt?</div><div class="yours">Deine Antwort: <s>'+esc(v)+'</s></div><div class="sol">'+solHTML(it)+'</div><p class="note">Bei Endungen ist ein Buchstabe oft genau der Grammatikfehler. Sei ehrlich zu dir.</p>');
        setActions('<button class="btn ghost" id="tyNo" type="button">Nein, war falsch</button><button class="btn" id="tyYes" type="button">Ja, nur vertippt</button>');
        $("tyYes").onclick=()=>{verdict=true;leave()};$("tyNo").onclick=()=>{verdict=false;leave()};$("tyYes").focus({preventScroll:true});return}
      fb(false,'<div class="yours">Deine Antwort: <s>'+esc(v)+'</s></div>');return nextBtn("Meine Antwort stimmt auch");
    }
    /* ganzer Satz: oft gibt es mehrere richtige Formulierungen → Vergleich und ehrliche Selbsteinschätzung */
    phase="confirm";
    showFB("neutral",'<div class="verdict">Vergleiche mit der Musterlösung</div><div class="yours">Dein Satz: '+wordDiff(v,ans)+'</div><div class="sol">'+solHTML(it)+'</div><div class="ex">'+it.ex+'</div><p class="note">Durchgestrichen sind Wörter, die in der Musterlösung nicht vorkommen. Eine andere Wortstellung kann trotzdem richtig sein.</p>');
    setActions('<button class="btn ghost" id="wrNo" type="button">Meiner hatte Fehler</button><button class="btn" id="wrYes" type="button">Meiner war richtig</button>');
    $("wrYes").onclick=()=>{verdict=true;leave()};$("wrNo").onclick=()=>{verdict=false;leave()};$("wrNo").focus({preventScroll:true});
  };
  $("af").addEventListener("submit",e=>{e.preventDefault();check()});
  I.addEventListener("keydown",e=>{if(e.key==="Enter"&&(!multi||e.metaKey||e.ctrlKey)){e.preventDefault();check()}});
  $("go").onclick=check;
  $("aiHint").onclick=()=>{if(phase!=="ask")return;const it2=Object.assign({},it,{forceMode:"mc"});renderItem(it2,"card",ok=>onDone(ok,"mc"),next)};
  if(!TOUCH||M.kbOpen)I.focus({preventScroll:true});
}

/* ---------- Einstufung ---------- */
const PLACE_TOPICS={G:["prt","perf","rel","ns","wechsel","modal","ka","iq"],B2:["konj2","passiv","vpraep","zw","inf","wer","vergl","konj1","nvv","gen","indef","modsatz"],C1:["kon1","rede","subjobj","weiterf","nvtk","zuals","passc1","modpart","modsubj","modalit","kondc1","infz"]};
let PLACE=null;
function startPlacement(){PLACE={lv:"B2",i:0,n:18,res:{G:[0,0],B2:[0,0],C1:[0,0]},used:new Set()};}
function placementItem(){
  const pool=PLACE_TOPICS[PLACE.lv].filter(t=>TOPIC[t]&&!PLACE.used.has(t));
  const tp=rnd(pool.length?pool:PLACE_TOPICS[PLACE.lv]);PLACE.used.add(tp);
  const it=genItem(tp);it.forceMode="mc";return it;
}
function placementAnswer(ok){
  const r=PLACE.res[PLACE.lv];r[1]++;if(ok)r[0]++;PLACE.i++;
  const order=["G","B2","C1"],k=order.indexOf(PLACE.lv);
  PLACE.lv=ok?order[Math.min(2,k+1)]:order[Math.max(0,k-1)];
}
function placementResult(){
  const acc=lv=>{const r=PLACE.res[lv];return r[1]?r[0]/r[1]:null};
  const P={};["G","B2","C1"].forEach(lv=>{const a=acc(lv);P[lv]=a==null?(lv==="C1"?LVBASE.C1-120:LVBASE[lv]):Math.round(LVBASE[lv]+Math.max(-250,Math.min(250,(a-.6)*600)))});
  if(acc("G")==null)P.G=LVBASE.G+150;
  PL=P;store.set("kt6-place",PL);
  const aB2=acc("B2")||0,aC1=acc("C1")||0;
  const level=aC1>=.7?"C1":aB2>=.7?"B2+":aB2>=.45?"B2":"B1+";
  const rec=aC1>=.6&&aB2>=.75?{lv:"C1",n:1,t:"Starte mit dem C1-Kurs, Kapitel 1."}:aB2>=.45?{lv:"B2",n:1,t:"Starte mit dem B2-Kurs, Kapitel 1, und übe die markierten Themen."}:{lv:"B2",n:1,t:"Festige zuerst die Basis-Themen und beginne parallel mit B2, Kapitel 1."};
  store.set("kt6-place-res",{level,rec,d:new Date().toLocaleDateString("de-DE"),res:PLACE.res});
  return{level,rec,res:PLACE.res};
}

const SPECIAL={
 mix:{l:"Gemischt üben",sub:"Grammatik aus allen Bereichen. Unsichere Themen kommen öfter, dazu fällige Wiederholungen."},
 review:{l:"Wiederholen",sub:"Aufgaben, die heute fällig sind. Was du falsch hattest, kommt früher wieder, Sicheres immer seltener."},
 place:{l:"Einstufung",sub:"18 Aufgaben, die sich deinem Niveau anpassen. Danach weißt du, wo du stehst und womit du anfangen solltest."}
};
function levelWord(tp){
  const n=tN(tp),m=mastery(tp);
  if(n<5)return"noch neu für dich";
  return"Sicherheit "+Math.round(100*m)+" %";
}
const levelClass=tp=>{const n=tN(tp),m=mastery(tp);return n<5?"":m>=.85?"good":m<.5?"low":""};

/* ---------- Wiederholen ---------- */
function reviewNext(){
  const k=ROUND.due.shift(),it=k&&itemFromKey(k);
  if(!it){if(ROUND.n)return renderRoundSummary();
    cardFrame('<span>Wiederholen</span><span></span>','<h2 class="cardh">Heute ist nichts fällig</h2><p class="note">Alles, was du falsch hattest, ist wiederholt. Neue Wiederholungen entstehen, wenn du übst.</p>');
    setActions('<button class="btn" id="go" type="button">Gemischt üben</button>');$("go").onclick=()=>openSession("mix");return}
  $("sTag").textContent=TOPIC[it.topic].l;
  const done=genericDone(it);
  renderAdaptive(it,(ok,mode)=>{done(ok,mode);GQ=GQ.filter(q=>q.it!==it);if(!ok)ROUND.due.splice(3,0,k)},()=>NEXT());
}

/* ---------- Einstufung ---------- */
function placeNext(){
  if(PLACE.i>=PLACE.n)return renderPlaceResult();
  const it=placementItem(),sp=st.speak;st.speak=false;
  $("sTag").textContent="Aufgabe "+(PLACE.i+1)+" von "+PLACE.n;
  renderItem(it,"card",ok=>{placementAnswer(ok);adaptRecord(it,"mc",ok)},()=>NEXT());st.speak=sp;
}
function renderPlaceResult(){
  const r=placementResult(),pc=lv=>{const x=r.res[lv];return x[1]?Math.round(100*x[0]/x[1]):null};
  $("sTag").textContent="Ergebnis";
  cardFrame('<span>Einstufung</span><span></span>',
   '<div class="sumhead"><div class="ring big"><b>'+r.level+'</b></div><div><h2>Dein Niveau: '+r.level+'</h2><p class="note">Eine erste Schätzung aus '+PLACE.n+' Aufgaben. Sie wird mit jeder Übung genauer, weil der Trainer deine Antworten laufend auswertet.</p></div></div>'+
   '<div class="bars">'+["G","B2","C1"].map(lv=>{const p=pc(lv);return'<div class="bar"><span>'+(lv==="G"?"Basis-Grammatik":lv+"-Grammatik")+'</span><div class="track"><div class="fill" style="width:'+(p||0)+'%"></div></div><span class="v">'+(p==null?"–":p+" %")+'</span></div>'}).join("")+'</div>'+
   '<p class="rec"><b>Empfehlung:</b> '+esc(r.rec.t)+'</p>');
  setActions('<button class="btn ghost" id="plHome" type="button">Zu Heute</button><button class="btn" id="plGo" type="button">Kurs öffnen</button>');
  $("plHome").onclick=()=>closeSession();
  $("plGo").onclick=()=>{st.kursLv=r.rec.lv;saveSt();const lv=r.rec.lv,n=r.rec.n;st.topic=null;PLACE=null;ROUND=null;$("sess").hidden=true;$("hub").hidden=false;show("kurs");openChapter(lv,n)};
  $("plGo").focus({preventScroll:true});
}
