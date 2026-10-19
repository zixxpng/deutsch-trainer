/* ===== Sprechen: Gedanken schriftlich formulieren =====
   Rollenspiele (Claude spielt das Gegenüber), freies Sprechen und Schreiben, Frage des Tages.
   Mit Claude: Antworten im Gespräch, Korrekturen, ausführliches Feedback.
   Ohne Claude: Leitpunkte als Gesprächsschritte, Textanalyse, Musterlösung. */
let AI=null,AIOFF=false;
const aiOn=()=>!!AI&&!AIOFF;
/* sample ist selbst aufrufbar: sample(input, opts) → {text} */
const askClaude=(input,opts)=>typeof AI==="function"?AI(input,opts):AI.sample(input,opts);
(async()=>{try{if(window.claude&&typeof window.claude.use==="function"){AI=await window.claude.use("sample");if(AI&&CUR==="sprechen")refreshSprechen()}}catch(e){AI=null}})();
let SZS=store.get("kt6-sz",{done:{},drafts:{},tf:{}});SZS.done=SZS.done||{};SZS.drafts=SZS.drafts||{};SZS.tf=SZS.tf||{};
const saveSZ=()=>store.set("kt6-sz",SZS);
const SZI={};SZ.forEach(s=>{if(!s.grp)s.grp=s.ch?"kapitel":"alltag";SZI[s.id]=s});
const chunkTxt=c=>c.replace(/\[([^|\]]*)\|[^\]]*\]/g,"$1");
/* Satzanfang zum Einfügen: bis „dass“, „ob“, Doppelpunkt oder Komma */
function chunkStem(t){const m=t.match(/^(.*?(?:,? dass|,? ob|,? weil|,? wenn|:)) /);if(m)return m[1]+" ";const c=t.indexOf(", ");if(c>12)return t.slice(0,c+2);return t.replace(/[.!?]$/,"")}
const redFor=cats=>cats.filter(k=>CHC[k]).map(k=>({k,l:CHC[k].l,c:CH.filter(x=>x[0]===k).map(x=>chunkTxt(x[1]))}));
const wcount=s=>(s.match(/[A-Za-zÄÖÜäöüß0-9]+(?:[-'][A-Za-zÄÖÜäöüß0-9]+)*/g)||[]).length;
const SZTYPHELP={dialog:"Du schreibst deine Repliken, dein Gegenüber antwortet.",monolog:"Formuliere zusammenhängend, so wie du sprechen würdest.",text:"Schreib einen zusammenhängenden Text."};
const partnerName=sc=>sc.rolle?sc.rolle.split(":")[0]:"Dein Gegenüber";

/* ---------- Übersicht ---------- */
const SZLV=[["","Alle"],["B2","B2"],["C1","C1"]],SZTY=[["","Alle"],["dialog","Rollenspiel"],["monolog","Frei sprechen"],["text","Schreiben"]];
function tfToday(){
  const lv=st.kursLv==="C1"?"C1":"B2",pool=TAGESFRAGEN.filter(x=>x[0]===lv||(lv==="C1"&&x[0]==="B2")),n=Math.floor(Date.now()/864e5);
  return pool[n%pool.length];
}
function szRecommend(){
  const lv=st.kursLv==="C1"?"C1":"B2",ch=st.lastCh&&st.lastCh.startsWith(lv)?st.lastCh:lv+"-1";
  const open=s=>!SZS.done[s.id];
  const fromCh=SZ.filter(s=>s.ch===ch&&open(s));
  const rest=SZ.filter(s=>s.lv===lv&&open(s)&&s.ch!==ch);
  const out=[];const add=s=>{if(s&&!out.includes(s))out.push(s)};
  add(fromCh.find(s=>s.typ==="dialog"));add(fromCh.find(s=>s.typ!=="dialog"));
  add(rest.find(s=>s.grp==="alltag"));add(rest.find(s=>s.grp==="pruefung"));
  fromCh.concat(rest).forEach(s=>{if(out.length<3)add(s)});
  return out.slice(0,3);
}
const szCard=s=>{const d=SZS.done[s.id];
  return'<button type="button" class="szcard'+(d?" done":"")+'" data-sz="'+s.id+'"><span class="sztyp">'+SZKIND[s.typ]+'</span><span class="szt">'+esc(s.t)+'</span><span class="szs">'+esc(s.sit.length>120?s.sit.slice(0,118).replace(/\s+\S*$/,"")+" …":s.sit)+'</span><span class="foot">'+lvBadge(s.lv)+(s.ch?'<span class="acc">Kapitel '+s.ch.split("-")[1]+'</span>':'')+(d?'<span class="acc good">'+(d.lvl?"zuletzt "+esc(d.lvl):d.n+"× geübt")+'</span>':'')+'</span></button>'};
function renderSprechen(){
  $("szPage").hidden=true;$("szList").hidden=false;
  const tf=tfToday(),tfDone=SZS.tf[dayKey(new Date())];
  const vis=SZ.filter(s=>(!st.szLv||s.lv===st.szLv)&&(!st.szTyp||s.typ===st.szTyp));
  const rec=szRecommend();
  const nDone=Object.keys(SZS.done).length;
  $("szList").innerHTML=
   '<div class="pagehead"><h1 id="szTitle" tabindex="-1">Sprechen</h1><p class="lede">Hier übst du, deine Gedanken frei zu formulieren: in Rollenspielen, als kleiner Vortrag oder als Text. '+(aiOn()?'Claude spielt dein Gegenüber und gibt dir ehrliches, freundliches Feedback.':'Du bekommst eine Auswertung deines Textes und eine Musterlösung zum Vergleichen.')+'</p></div>'+
   '<section class="tfcard" aria-labelledby="tfH"><h2 id="tfH">Frage des Tages</h2><p class="tfq">'+esc(tf[1])+'</p><p class="note">Tipp: '+esc(tf[2])+'</p>'+
    '<label class="sr-only" for="tfTxt">Deine Antwort</label><textarea id="tfTxt" class="inp area" rows="3" placeholder="Schreib drei bis fünf Sätze. Es muss nicht perfekt sein.">'+esc(tfDone&&tfDone.q===tf[1]?tfDone.text:"")+'</textarea>'+
    '<div class="gactions"><span class="note" id="tfWc"></span><button type="button" class="btn inline" id="tfGo">'+(aiOn()?"Feedback holen":"Auswerten")+'</button></div><div id="tfRes"></div></section>'+
   (rec.length?'<section class="catblock"><h2>Für dich als Nächstes</h2><div class="szgrid">'+rec.map(szCard).join("")+'</div></section>':'')+
   '<div class="filterrow"><div class="seg lvseg3" id="szLvSeg" role="group" aria-label="Niveau">'+SZLV.map(([k,l])=>'<button type="button" data-k="'+k+'" aria-pressed="'+((st.szLv||"")===k)+'">'+l+'</button>').join("")+'</div>'+
    '<div class="seg" id="szTySeg" role="group" aria-label="Art">'+SZTY.map(([k,l])=>'<button type="button" data-k="'+k+'" aria-pressed="'+((st.szTyp||"")===k)+'">'+l+'</button>').join("")+'</div></div>'+
   '<p class="note">'+vis.length+' Szenarien'+(nDone?', '+nDone+' davon schon geübt':'')+'. <button type="button" class="linkbtn" id="toRed">Redemittel üben und nachschlagen</button></p>'+
   SZGROUPS.map(g=>{const ss=vis.filter(s=>s.grp===g.id);if(!ss.length)return"";
     if(g.id==="kapitel"){const chs=[...new Set(ss.map(s=>s.ch))];
       return'<section class="catblock"><h2>'+esc(g.l)+' <small>'+ss.length+'</small></h2><p class="note">'+esc(g.d)+'</p>'+chs.map(ch=>{const K=KURS[ch.split("-")[0]],c=K&&K.ch.find(x=>chKey(ch.split("-")[0],x.n)===ch);
         return'<details class="szch"'+(ch===st.lastCh?" open":"")+'><summary><span>'+esc(ch.replace("-"," · Kapitel "))+(c?": "+esc(c.t):"")+'</span><small>'+ss.filter(s=>s.ch===ch).length+'</small></summary><div class="szgrid">'+ss.filter(s=>s.ch===ch).map(szCard).join("")+'</div></details>'}).join("")+'</section>'}
     return'<section class="catblock"><h2>'+esc(g.l)+' <small>'+ss.length+'</small></h2><p class="note">'+esc(g.d)+'</p><div class="szgrid">'+ss.map(szCard).join("")+'</div></section>'}).join("");
  const T=$("tfTxt"),W=()=>{$("tfWc").textContent=wcount(T.value)+" Wörter"};W();T.oninput=W;
  $("tfGo").onclick=()=>{const v=T.value.trim();if(wcount(v)<3){$("tfRes").innerHTML='<p class="note">Schreib mindestens einen ganzen Satz.</p>';return}
    SZS.tf[dayKey(new Date())]={q:tf[1],text:v};saveSZ();markPlan("tf");
    const sc={id:"tf",lv:tf[0],typ:"monolog",t:"Frage des Tages",sit:tf[1],pts:[],gram:tf[2],red:[],min:40};
    if(aiOn())aiFeedback(sc,v,$("tfRes"),$("tfGo"));else $("tfRes").innerHTML=localFeedbackHTML(sc,v,true)};
  $("szLvSeg").onclick=e=>{const b=e.target.closest("button");if(!b)return;st.szLv=b.dataset.k;saveSt();renderSprechen();$("szLvSeg").querySelector('[data-k="'+st.szLv+'"]').focus()};
  $("szTySeg").onclick=e=>{const b=e.target.closest("button");if(!b)return;st.szTyp=b.dataset.k;saveSt();renderSprechen();$("szTySeg").querySelector('[data-k="'+st.szTyp+'"]').focus()};
  $("toRed").onclick=()=>show("chunks");
}
$("szList").addEventListener("click",e=>{const b=e.target.closest("[data-sz]");if(b)openSz(b.dataset.sz)});
function refreshSprechen(){if($("szPage").hidden)renderSprechen();else if(SZCUR)openSz(SZCUR.sc.id,{keepFrom:true})}

/* ---------- Szenario ---------- */
let SZCUR=null;
function openSz(id,opt){
  opt=opt||{};const sc=SZI[id];if(!sc)return;
  if(CUR!=="sprechen")show("sprechen",{keep:true});
  const from=opt.keepFrom&&SZCUR?SZCUR.from:(opt.from||null);
  SZCUR={sc,from,chat:[],busy:false,ctl:null,step:0};
  const reds=redFor(sc.red||[]),dlg=sc.typ==="dialog";
  const draft=SZS.drafts[id]||"";
  $("szList").hidden=true;$("szPage").hidden=false;
  $("szPage").innerHTML=
   '<div class="chap-nav"><button type="button" class="iconbtn" id="szBack"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>'+(from?esc(from.label):"Alle Szenarien")+'</button><span class="note">'+SZKIND[sc.typ]+'</span></div>'+
   '<header class="chap-hero"><div class="kicker">'+lvBadge(sc.lv)+(sc.ch?'<span>'+esc(sc.ch.replace("-"," · Kapitel "))+'</span>':'')+'</div><h1 id="szH" tabindex="-1">'+esc(sc.t)+'</h1><p class="lede">'+esc(sc.sit)+'</p></header>'+
   '<div class="szlayout"><div class="szmain">'+
    (dlg?'<p class="note">'+(aiOn()?'Du sprichst mit <b>'+esc(partnerName(sc))+'</b>. Schreib so, wie du sprechen würdest. Unter deinen Nachrichten erscheinen kleine Korrekturen.':'Schreib deine Repliken. Ohne Verbindung zu Claude führen dich die Leitpunkte Schritt für Schritt durch das Gespräch. Am Ende siehst du eine Beispiel-Antwort und eine Auswertung.')+'</p>'+
      '<div class="chat" id="szChat" aria-live="polite"></div>'+
      '<form id="szF" class="chatin" autocomplete="off"><label class="sr-only" for="szIn">Deine Nachricht</label><textarea id="szIn" class="inp area" rows="2" placeholder="Deine Antwort …" spellcheck="false"></textarea><button class="btn inline" id="szSend" type="submit">Senden</button></form>'+
      '<p class="note kbd">Enter sendet, Umschalt + Enter macht eine neue Zeile.</p>'+
      '<div class="gactions"><button type="button" class="btn inline ghost" id="szEnd">Gespräch auswerten</button><button type="button" class="btn inline ghost" id="szRestart">Neu beginnen</button></div>'
    :'<p class="note">'+SZTYPHELP[sc.typ]+(sc.min?' Ziel: mindestens <b>'+sc.min+' Wörter</b>.':'')+'</p>'+
      '<label class="sr-only" for="szIn">Dein Text</label><textarea id="szIn" class="inp area big" rows="10" spellcheck="false" placeholder="Fang einfach an. Nutze die Leitpunkte als Gliederung.">'+esc(draft)+'</textarea>'+
      '<div class="wcrow"><span id="szWc" class="note"></span><span class="meter" aria-hidden="true"><i id="szWcBar"></i></span></div>'+
      '<div class="gactions">'+(aiOn()?'<button type="button" class="btn inline" id="szAi">Feedback von Claude</button>':'')+'<button type="button" class="btn inline'+(aiOn()?" ghost":"")+'" id="szSelf">Auswerten</button><button type="button" class="btn inline ghost" id="szModel">Musterlösung</button></div>')+
    '<div id="szRes"></div>'+
   '</div><aside class="szside">'+
    (sc.pts&&sc.pts.length?'<section class="szbox"><h2>Leitpunkte</h2><ul class="checks" id="szPts">'+sc.pts.map((p,i)=>'<li><label><input type="checkbox" data-p="'+i+'"><span>'+esc(p)+'</span></label></li>').join("")+'</ul></section>':'')+
    (reds.length?'<section class="szbox"><h2>Redemittel</h2><p class="note">Antippen fügt den Anfang an der Cursor-Position ein.</p>'+reds.map(r=>'<h3>'+esc(r.l)+'</h3><div class="rchips">'+shuffle(r.c.slice()).slice(0,5).map(c=>'<button type="button" class="rchip" data-ins="'+esc(chunkStem(c))+'" title="'+esc(c)+'">'+esc(chunkStem(c))+'</button>').join("")+'</div>').join("")+'</section>':'')+
    (sc.gram?'<section class="szbox"><h2>Grammatik einbauen</h2><p>'+esc(sc.gram)+'</p></section>':'')+
   '</aside></div>';
  const I=$("szIn");
  $("szBack").onclick=closeSz;
  $("szPage").querySelectorAll(".rchip").forEach(b=>{b.addEventListener("pointerdown",e=>e.preventDefault());b.onclick=()=>{const s=I.selectionStart??I.value.length,e2=I.selectionEnd??I.value.length,t=b.dataset.ins,pre=I.value.slice(0,s),sp=pre&&!/\s$/.test(pre)?" ":"";
    I.value=pre+sp+t+I.value.slice(e2);const p=s+sp.length+t.length;I.focus();I.setSelectionRange(p,p);I.dispatchEvent(new Event("input"))}});
  if(dlg)initDialog();
  else{
    const W=()=>{const n=wcount(I.value);$("szWc").textContent=n+(sc.min?" von "+sc.min+" Wörtern":" Wörter");const b=$("szWcBar");b.style.width=sc.min?Math.min(100,100*n/sc.min)+"%":"0";b.classList.toggle("done",sc.min&&n>=sc.min);SZS.drafts[id]=I.value;saveSZ()};
    W();I.oninput=W;
    if($("szAi"))$("szAi").onclick=()=>{const v=I.value.trim();if(wcount(v)<5){$("szRes").innerHTML='<p class="note">Schreib zuerst ein paar Sätze.</p>';return}szDone(sc);aiFeedback(sc,v,$("szRes"),$("szAi"))};
    $("szSelf").onclick=()=>{const v=I.value.trim();if(wcount(v)<5){$("szRes").innerHTML='<p class="note">Schreib zuerst ein paar Sätze.</p>';return}szDone(sc);$("szRes").innerHTML=localFeedbackHTML(sc,v);$("szRes").scrollIntoView({behavior:smooth(),block:"start"})};
    $("szModel").onclick=()=>{$("szRes").innerHTML=modelHTML(sc);$("szRes").scrollIntoView({behavior:smooth(),block:"start"})};
  }
  setHash("#sprechen-"+id,true);
  window.scrollTo(0,0);focusHead("szH");
}
function closeSz(){
  if(SZCUR&&SZCUR.ctl)SZCUR.ctl.abort();
  const f=SZCUR&&SZCUR.from;SZCUR=null;
  if(f&&f.ch){show("kurs");openChapter(f.lv,f.n);return}
  if(f&&f.view){show(f.view);return}
  renderSprechen();setHash("#sprechen",true);window.scrollTo(0,0);focusHead("szTitle");
}
function szDone(sc,lvl){const d=SZS.done[sc.id]||(SZS.done[sc.id]={n:0});d.n++;d.last=dayKey(new Date());if(lvl)d.lvl=lvl;saveSZ();markPlan("sz:"+sc.id);markPlan("sz")}
const modelHTML=sc=>{const m=sc.muster||sc.beispiel;return m?'<section class="szbox model"><h2>'+(sc.muster?"Musterlösung":"So könnte der Anfang klingen")+'</h2><p class="note">Eine von vielen guten Möglichkeiten. Markier dir Wendungen, die du übernehmen möchtest.</p><div class="modeltxt">'+esc(m).replace(/\n/g,"<br>")+'</div></section>':'<p class="note">Für diese Aufgabe gibt es keine Musterlösung.</p>'};

/* ---------- Rollenspiel ---------- */
function chatHTML(){
  const sc=SZCUR.sc;
  return SZCUR.chat.map(m=>{
    if(m.role==="coach")return'<div class="msg coach"><span>'+esc(m.text)+'</span></div>';
    if(m.role==="assistant")return'<div class="msg them"><b>'+esc(partnerName(sc))+'</b><span>'+esc(m.text)+'</span></div>';
    const k=m.fix||[];
    return'<div class="msg me"><span>'+esc(m.text)+'</span>'+(k.length?'<ul class="fixes">'+k.map(f=>'<li><s>'+esc(f.falsch)+'</s> → <mark>'+esc(f.richtig)+'</mark>'+(f.erklaerung?'<small>'+esc(f.erklaerung)+'</small>':'')+'</li>').join("")+'</ul>':m.checked?'<small class="okmark">Keine Fehler gefunden</small>':'')+(m.besser?'<p class="better">Natürlicher: '+esc(m.besser)+'</p>':'')+'</div>';
  }).join("")+(SZCUR.busy?'<div class="msg them typing"><b>'+esc(partnerName(sc))+'</b><span>schreibt …</span></div>':'');
}
function drawChat(){const C=$("szChat");if(!C)return;C.innerHTML=chatHTML();const last=C.lastElementChild;if(last&&last.getBoundingClientRect().bottom>window.innerHeight-120)last.scrollIntoView({behavior:smooth(),block:"end"})}
function initDialog(){
  const sc=SZCUR.sc;
  SZCUR.chat=[{role:"assistant",text:sc.start||"Hallo!"}];
  if(!aiOn()&&sc.pts&&sc.pts.length)SZCUR.chat.push({role:"coach",text:"Schritt 1: "+sc.pts[0]});
  drawChat();
  const I=$("szIn");
  $("szF").addEventListener("submit",e=>{e.preventDefault();sendTurn()});
  I.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendTurn()}});
  $("szEnd").onclick=endDialog;
  $("szRestart").onclick=()=>{if(SZCUR.ctl)SZCUR.ctl.abort();openSz(sc.id,{keepFrom:true})};
}
async function sendTurn(){
  const S0=SZCUR;if(!S0||S0.busy)return;const I=$("szIn"),v=I.value.trim();if(!v)return;
  I.value="";const sc=S0.sc;const me={role:"user",text:v};S0.chat.push(me);
  if(!aiOn()){S0.step++;
    const pts=sc.pts||[];
    if(S0.step<pts.length)S0.chat.push({role:"coach",text:"Schritt "+(S0.step+1)+": "+pts[S0.step]});
    else if(S0.step===pts.length)S0.chat.push({role:"coach",text:"Alle Leitpunkte sind dran gewesen. Tipp auf „Gespräch auswerten“ oder schreib weiter."});
    drawChat();I.focus();return}
  S0.busy=true;drawChat();
  const ctl=new AbortController();S0.ctl=ctl;
  try{
    const r=await askClaude(dialogPrompt(sc,S0.chat),{modelTier:"default",cache:false,signal:ctl.signal});
    if(SZCUR!==S0)return;
    const j=parseJSON(r.text);
    if(j){me.fix=(j.korrekturen||[]).filter(f=>f&&f.falsch&&f.richtig&&f.falsch!==f.richtig).slice(0,4);me.checked=true;if(j.besser&&j.besser.trim()&&j.besser.trim()!==v)me.besser=j.besser.trim();
      if(j.antwort)S0.chat.push({role:"assistant",text:String(j.antwort)});if(j.ende)S0.chat.push({role:"coach",text:"Das Gespräch ist zu Ende. Tipp auf „Gespräch auswerten“ für dein Feedback."})}
    else S0.chat.push({role:"assistant",text:r.text.trim()});
  }catch(e){if(SZCUR!==S0||(e&&e.name==="AbortError"))return;aiError(e,m=>S0.chat.push({role:"coach",text:m}))}
  S0.busy=false;S0.ctl=null;drawChat();if(!TOUCH)$("szIn")&&$("szIn").focus({preventScroll:true});
}
function endDialog(){
  const sc=SZCUR.sc,mine=SZCUR.chat.filter(m=>m.role==="user").map(m=>m.text);
  if(!mine.length){$("szRes").innerHTML='<p class="note">Schreib zuerst mindestens eine Antwort.</p>';return}
  szDone(sc);
  if(aiOn())aiFeedback(sc,null,$("szRes"),$("szEnd"));
  else $("szRes").innerHTML=localFeedbackHTML(sc,mine.join("\n"));
  $("szRes").scrollIntoView({behavior:smooth(),block:"start"});
}

/* ---------- Claude ---------- */
const transcript=(sc,chat)=>chat.filter(m=>m.role!=="coach").map(m=>(m.role==="assistant"?partnerName(sc):"Lernende Person")+": "+m.text).join("\n");
function dialogPrompt(sc,chat){
  return"Du bist Gesprächspartner in einem Rollenspiel für eine Person, die Deutsch lernt (Ziel-Niveau "+sc.lv+").\n"+
  "Deine Rolle: "+sc.rolle+"\nSituation aus Sicht der lernenden Person: "+sc.sit+"\nZiele der lernenden Person: "+(sc.pts||[]).join("; ")+"\n\n"+
  "Regeln für deine Antwort in der Rolle: Bleib in der Rolle. Sprich natürlich und idiomatisch, auf Niveau "+sc.lv+", in ein bis drei Sätzen, mit höchstens einer Frage. Lenke das Gespräch so, dass die Person ihre Ziele erreichen kann, und mach es ihr nicht zu leicht: frag nach, wenn etwas unklar oder zu knapp ist. Wenn alle Ziele erreicht sind, beende das Gespräch freundlich in der Rolle und setze \"ende\" auf true.\n"+
  "Außerhalb der Rolle: Prüfe nur die letzte Nachricht der lernenden Person auf echte Fehler (Grammatik, Wortwahl, Rechtschreibung, Register). Ignoriere fehlende Kommas und Großschreibung am Satzanfang. Erfinde keine Fehler.\n\n"+
  "Bisheriges Gespräch:\n"+transcript(sc,chat)+"\n\n"+
  "Antworte ausschließlich mit einem JSON-Objekt ohne Markdown:\n"+
  '{"antwort":"deine nächste Replik in der Rolle","korrekturen":[{"falsch":"wörtliches Zitat aus der letzten Nachricht","richtig":"korrigierte Form","erklaerung":"sehr kurze Erklärung auf Deutsch"}],"besser":"eine natürlichere Formulierung der letzten Nachricht auf Niveau '+sc.lv+', nur wenn sie deutlich besser ist, sonst leerer String","ende":false}';
}
function feedbackPrompt(sc,text){
  const dlg=sc.typ==="dialog";
  return"Du bist eine erfahrene, freundliche Deutschlehrerin und Prüferin (Goethe/telc). Bewerte "+(dlg?"die Beiträge der lernenden Person in diesem Rollenspiel":"diesen Text einer lernenden Person")+". Ziel-Niveau: "+sc.lv+".\n"+
  "Aufgabe: "+sc.t+"\nSituation: "+sc.sit+"\n"+(sc.pts&&sc.pts.length?"Leitpunkte: "+sc.pts.join("; ")+"\n":"")+(sc.gram?"Grammatik-Schwerpunkt: "+sc.gram+"\n":"")+"\n"+
  (dlg?"Gespräch:\n"+transcript(sc,SZCUR.chat):"Text:\n"+text)+"\n\n"+
  "Sei ehrlich und konkret, aber ermutigend. Nenne nur echte Fehler, wörtlich zitiert, höchstens acht, die wichtigsten zuerst. Die verbesserte Version soll die Gedanken der Person behalten, Fehler korrigieren und den Ausdruck ein Stück über ihr aktuelles Niveau heben.\n"+
  "Antworte ausschließlich mit einem JSON-Objekt ohne Markdown:\n"+
  '{"niveau":"geschätztes Niveau, z. B. B1+, B2, B2+, C1","gesamt":"zwei bis drei Sätze Gesamteindruck","leitpunkte":[{"punkt":"Leitpunkt","erfuellt":true,"kommentar":"kurz"}],"staerken":["konkrete Stärke"],"fehler":[{"falsch":"wörtliches Zitat","richtig":"Korrektur","erklaerung":"kurze Regel","typ":"Grammatik|Wortschatz|Stil|Rechtschreibung"}],"ausdruck":[{"statt":"einfache Formulierung aus dem Text","besser":"anspruchsvollere Alternative"}],"verbessert":"'+(dlg?"die Beiträge der Person als verbesserte Version, eine Replik pro Zeile":"der ganze Text als verbesserte Version")+'","tipp":"ein konkreter nächster Lernschritt","nachfrage":"eine Anschlussfrage, über die die Person weiterschreiben kann"}';
}
function parseJSON(t){if(!t)return null;const s=t.indexOf("{"),e=t.lastIndexOf("}");if(s<0||e<s)return null;try{return JSON.parse(t.slice(s,e+1))}catch(x){return null}}
function aiError(e,say){
  const c=e&&e.code;
  if(c==="not_granted"){AIOFF=true;say("Claude ist für diese Seite nicht freigegeben. Du kannst trotzdem weiterüben: mit Auswertung und Musterlösung.")}
  else if(c==="rate_limited")say("Gerade kommen zu viele Anfragen. Warte einen Moment und versuch es dann noch einmal.");
  else say("Das hat nicht geklappt. Versuch es gleich noch einmal oder nutze die Auswertung ohne Claude.");
}
async function aiFeedback(sc,text,host,btn){
  if(btn){if(btn.disabled)return;btn.disabled=true}
  host.innerHTML='<div class="szbox loading"><p>Claude liest '+(sc.typ==="dialog"?"euer Gespräch":"deinen Text")+' …</p></div>';
  const S0=SZCUR;
  try{
    const r=await askClaude(feedbackPrompt(sc,text),{modelTier:"default",cache:false});
    if(sc.id!=="tf"&&SZCUR!==S0)return;
    const j=parseJSON(r.text);
    if(!j){host.innerHTML='<section class="szbox"><h2>Feedback</h2><div class="modeltxt">'+esc(r.text).replace(/\n/g,"<br>")+'</div></section>';return}
    if(sc.id!=="tf"&&j.niveau)szSetLvl(sc,j.niveau);
    host.innerHTML=aiFeedbackHTML(sc,j);
    const nf=host.querySelector(".nfbtn");if(nf)nf.onclick=()=>{const I=sc.id==="tf"?$("tfTxt"):$("szIn");if(!I)return;I.value=I.value.replace(/\s*$/,"")+(I.value.trim()?"\n\n":"");I.focus();I.setSelectionRange(I.value.length,I.value.length);I.dispatchEvent(new Event("input"))};
    host.scrollIntoView({behavior:smooth(),block:"start"});
  }catch(e){aiError(e,m=>{host.innerHTML='<p class="note">'+esc(m)+'</p>'+(sc.id==="tf"?localFeedbackHTML(sc,text||"",true):sc.typ!=="dialog"?localFeedbackHTML(sc,text||""):"")});if(AIOFF){const b=$("szAi");if(b)b.hidden=true;if($("tfGo"))$("tfGo").textContent="Auswerten"}}
  finally{if(btn)btn.disabled=false}
}
function szSetLvl(sc,l){const d=SZS.done[sc.id]||(SZS.done[sc.id]={n:1});d.lvl=String(l).slice(0,6);const h=SZS.lv||(SZS.lv=[]);h.push([dayKey(new Date()),d.lvl,sc.typ]);if(h.length>40)h.splice(0,h.length-40);saveSZ()}
function aiFeedbackHTML(sc,j){
  const L=a=>Array.isArray(a)?a:[];
  return'<section class="szbox fb-ai"><div class="sumhead"><div class="ring big"><b>'+esc(j.niveau||"?")+'</b></div><div><h2>Feedback</h2><p>'+esc(j.gesamt||"")+'</p></div></div>'+
   (L(j.leitpunkte).length?'<h3>Leitpunkte</h3><ul class="ptlist">'+L(j.leitpunkte).map(p=>'<li class="'+(p.erfuellt?"ok":"miss")+'"><b>'+(p.erfuellt?"Erfüllt":"Fehlt noch")+':</b> '+esc(p.punkt||"")+(p.kommentar?' <span class="note">'+esc(p.kommentar)+'</span>':'')+'</li>').join("")+'</ul>':'')+
   (L(j.staerken).length?'<h3>Das ist dir gut gelungen</h3><ul class="plain">'+L(j.staerken).map(s=>'<li>'+esc(s)+'</li>').join("")+'</ul>':'')+
   (L(j.fehler).length?'<h3>Fehler und Korrekturen</h3><ul class="fixes big">'+L(j.fehler).map(f=>'<li><s>'+esc(f.falsch||"")+'</s> → <mark>'+esc(f.richtig||"")+'</mark>'+(f.typ?' <span class="acc">'+esc(f.typ)+'</span>':'')+(f.erklaerung?'<small>'+esc(f.erklaerung)+'</small>':'')+'</li>').join("")+'</ul>':'<p class="note">Keine nennenswerten Fehler gefunden.</p>')+
   (L(j.ausdruck).length?'<h3>Ausdruck auf dem nächsten Niveau</h3><ul class="fixes">'+L(j.ausdruck).map(a=>'<li><span class="statt">'+esc(a.statt||"")+'</span> → <mark>'+esc(a.besser||"")+'</mark></li>').join("")+'</ul>':'')+
   (j.verbessert?'<details class="gfull"><summary>Verbesserte Version</summary><div class="modeltxt">'+esc(j.verbessert).replace(/\n/g,"<br>")+'</div></details>':'')+
   (j.tipp?'<p class="rec"><b>Nächster Schritt:</b> '+esc(j.tipp)+'</p>':'')+
   (j.nachfrage?'<div class="nachfrage"><p><b>Weiterdenken:</b> '+esc(j.nachfrage)+'</p><button type="button" class="btn inline ghost nfbtn">Darauf antworten</button></div>':'')+
   '</section>'+(sc.id!=="tf"&&(sc.muster||sc.beispiel)?'<details class="gfull"><summary>'+(sc.muster?"Musterlösung":"Beispiel-Antwort")+' ansehen</summary><div class="modeltxt">'+esc(sc.muster||sc.beispiel).replace(/\n/g,"<br>")+'</div></details>':'');
}

/* ---------- Auswertung ohne Claude ---------- */
const NSW=["weil","dass","obwohl","wenn","als","nachdem","damit","sodass","während","indem","ob","bevor","seitdem","seit","falls","sobald","solange","wodurch","weshalb","wobei","anstatt","ohne"];
const KAW=["deshalb","deswegen","daher","darum","trotzdem","dennoch","außerdem","zudem","allerdings","jedoch","stattdessen","folglich","somit","einerseits","andererseits","zwar","sowohl","weder","nicht nur","zum einen","schließlich","insbesondere"];
const RICH=[
 {re:/\b(würde|würden|hätte|hätten|wäre|wären|könnte|könnten|sollte|sollten|müsste|müssten|dürfte)\b/i,l:"Konjunktiv II",tip:"Formuliere einen Wunsch oder Vorschlag im Konjunktiv II: Es wäre sinnvoll, wenn …"},
 {re:/\b(wird|werden|wurde|wurden|worden)\b[^.!?]{0,60}\b(ge\w+[tn]|\w+iert)\b/i,l:"Passiv",tip:"Bau einen Satz im Passiv ein: In vielen Firmen wird inzwischen … angeboten."},
 {re:/\b(der|die|das|den|dem|denen|dessen|deren)\b[^.!?]{0,4},?\s*(der|die|das|den|dem|denen|dessen|deren)\s/i,l:"Relativsatz",tip:"Erkläre ein Nomen genauer mit einem Relativsatz: Menschen, die …"},
 {re:/\bzu\s+\w+en\b|\bum\b[^.!?]{1,40}\bzu\s+\w+/i,l:"Infinitiv mit zu",tip:"Nutze einen Infinitiv mit zu: Es ist wichtig, … zu …"},
 {re:/\b\w+(ung|heit|keit|ion|ität)\b/i,l:"Nomen auf -ung/-heit/-keit",tip:"Nominalisiere einen Gedanken: statt „weil sie umgezogen ist“ → „wegen ihres Umzugs“."}
];
function analyze(text,sc){
  const lower=" "+text.toLowerCase().replace(/[„“"‚‘»«]/g," ")+" ";
  const words=wcount(text),sents=text.split(/[.!?]+(?:\s|$)/).filter(s=>wcount(s)>0),avg=sents.length?words/sents.length:0;
  const has=w=>new RegExp("[\\s,;:(]"+w.replace(/ /g,"\\s+")+"[\\s,.;:!?)]").test(lower);
  const ns=NSW.filter(has),ka=KAW.filter(has),rich=RICH.filter(r=>r.re.test(text));
  const chunks=redFor(sc.red||[]).flatMap(r=>r.c);
  const usedRed=chunks.filter(c=>{const key=chunkStem(c).toLowerCase().replace(/[.,:!?]/g,"").trim().split(/\s+/).slice(0,4).join(" ");return key.length>6&&lower.replace(/[.,:!?]/g," ").replace(/\s+/g," ").includes(key)});
  const uniqW=new Set((text.toLowerCase().match(/[a-zäöüß]+/g)||[])).size;
  return{words,sents:sents.length,avg,ns,ka,rich,usedRed,ttr:words?uniqW/words:0};
}
function localFeedbackHTML(sc,text,short){
  const a=analyze(text,sc),tips=[];
  if(sc.min&&a.words<sc.min)tips.push("Dein Text hat "+a.words+" Wörter. Für die Aufgabe brauchst du etwa "+sc.min+". Ergänze ein Beispiel oder eine Begründung.");
  if(a.avg&&a.avg<9)tips.push("Deine Sätze sind recht kurz (Schnitt "+a.avg.toFixed(0)+" Wörter). Verbinde zwei Gedanken mit einem Nebensatz.");
  if(a.ns.length<2)tips.push("Nutze mehr Nebensätze. Probier: obwohl, während, sodass, indem.");
  if(a.ka.length<2)tips.push("Verbinde deine Gedanken mit Konnektoren wie außerdem, allerdings, deshalb, trotzdem.");
  const miss=RICH.filter(r=>!a.rich.includes(r));
  if(miss.length)tips.push(rnd(miss).tip);
  if(sc.red&&sc.red.length&&!a.usedRed.length)tips.push("Bau zwei Redemittel aus der Liste rechts ein. Sie machen deinen Text sofort idiomatischer.");
  const chip=(ok,l)=>'<span class="fchip'+(ok?" on":"")+'">'+esc(l)+'</span>';
  return'<section class="szbox"><h2>Auswertung</h2>'+
   '<div class="tiles small"><div class="tile"><div class="n">'+a.words+'</div><div class="l">Wörter</div></div><div class="tile"><div class="n">'+a.sents+'</div><div class="l">Sätze</div></div><div class="tile"><div class="n">'+(a.avg?a.avg.toFixed(1):"–")+'</div><div class="l">Wörter pro Satz</div></div><div class="tile"><div class="n">'+(a.ns.length+a.ka.length)+'</div><div class="l">Verbindungen</div></div></div>'+
   '<h3>Das hast du verwendet</h3><div class="fchips">'+(a.ns.length?a.ns.map(w=>chip(1,w)).join(""):'')+(a.ka.length?a.ka.map(w=>chip(1,w)).join(""):'')+RICH.map(r=>chip(a.rich.includes(r),r.l)).join("")+'</div>'+
   (a.usedRed.length?'<p class="note">Redemittel erkannt: '+a.usedRed.slice(0,4).map(c=>"„"+esc(chunkStem(c).trim())+"“").join(", ")+'</p>':'')+
   (tips.length?'<h3>So wird dein Text noch besser</h3><ul class="plain">'+tips.slice(0,4).map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul>':'<p class="rec">Sehr abwechslungsreich formuliert. Vergleiche jetzt mit der Musterlösung.</p>')+
   (sc.pts&&sc.pts.length?'<p class="note">Geh die Leitpunkte durch und hake ab, was du behandelt hast.</p>':'')+
   '</section>'+(short?'':modelHTML(sc));
}
