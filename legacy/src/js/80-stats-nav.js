/* ===== Fortschritt ===== */
function renderStats(){
  const pct=(a,b)=>b?Math.round(100*a/b):0;
  const days=[];const d=new Date();d.setDate(d.getDate()-13);for(let i=0;i<14;i++){days.push(S.days[dayKey(d)]||0);d.setDate(d.getDate()+1)}
  const mx=Math.max(st.goal,...days);
  const bar=(l,a,b,col,v)=>'<div class="bar"><span title="'+esc(l)+'">'+esc(l)+'</span><div class="track"><div class="fill" style="width:'+pct(a,b)+'%'+(col?';background:'+col:'')+'"></div></div><span class="v">'+(v!=null?v:b?pct(a,b)+" %":"–")+'</span></div>';
  const errTot=Object.values(S.err).reduce((a,b)=>a+b,0);
  const tcol=t=>{const x=S.topics[t];if(!x||!x[1])return"";const p=x[0]/x[1];return p>=.85?"var(--ok)":p>=.6?"":"var(--bad)"};
  const lvRow=lv=>{const K=KURS[lv],ps=K.ch.map(c=>chProgress(lv,c)),avg=ps.reduce((a,b)=>a+b,0)/ps.length;
    return bar(K.name+" · "+ps.filter(p=>p>=.85).length+" von "+K.ch.length+" Kapiteln sicher",Math.round(avg*100),100,"",Math.round(avg*100)+" %")};
  const hist=EXAMS.map(x=>({x,h:store.get(x.hist,[])})).filter(o=>o.h.length);
  const used=TOPICS.filter(t=>!t.hidden&&(S.topics[t.id]||[0,0])[1]);
  $("v-stats").innerHTML=
   '<div class="chap-nav"><button type="button" class="iconbtn" id="stBack"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Heute</button></div>'+
   '<div class="pagehead"><h1 id="statsTitle" tabindex="-1">Statistik und Einstellungen</h1><p class="lede">'+(SYNC.on?'Dein Fortschritt wird mit deinem Konto gespeichert und erscheint auf jedem Gerät, auf dem du diese Seite öffnest.':'Dein Fortschritt ist in diesem Browser gespeichert. Mit einer Sicherung nimmst du ihn auf ein anderes Gerät mit.')+'</p></div>'+
   '<div class="tiles"><div class="tile"><div class="n">'+S.n+'</div><div class="l">Aufgaben gelöst</div></div><div class="tile"><div class="n">'+pct(S.ok,S.n)+' %</div><div class="l">richtig</div></div><div class="tile"><div class="n">'+S.best+'</div><div class="l">beste Serie</div></div><div class="tile"><div class="n">'+dayStreak()+'</div><div class="l">Tage in Folge</div></div></div>'+
   '<section class="block"><h2>Letzte 14 Tage</h2><div class="days" role="img" aria-label="Aufgaben pro Tag in den letzten 14 Tagen: '+days.join(", ")+'">'+days.map(v=>'<div class="'+(v?v>=st.goal?"goal":"":"zero")+'" style="height:'+Math.max(3,100*v/mx)+'%" title="'+v+' Aufgaben"></div>').join("")+'</div><div class="dayl"><span>vor 13 Tagen</span><span>Ziel: '+st.goal+' pro Tag</span><span>heute</span></div></section>'+
   '<section class="block"><h2>Kurs</h2><div class="bars">'+lvRow("B2")+lvRow("C1")+'</div><p class="note">Ein Kapitel gilt als sicher, wenn seine Grammatik und sein Wortschatz oft und überwiegend richtig geübt wurden.</p></section>'+
   '<section class="block"><h2>Themen</h2>'+(used.length?CATS.map(c=>{const ts=used.filter(t=>t.cat===c.id);return ts.length?'<h3>'+esc(c.l)+'</h3><div class="bars">'+ts.map(t=>{const x=S.topics[t.id];return bar(t.l,x[0],x[1],tcol(t.id))}).join("")+'</div>':""}).join(""):'<p class="note">Noch keine Themen geübt. Starte im Kurs oder unter Üben.</p>')+
    (S.topics.chunks?'<h3>Redemittel</h3><div class="bars">'+bar("Redemittel",S.topics.chunks[0],S.topics.chunks[1])+'</div>':'')+'</section>'+
   (S.cs.N[1]+S.cs.A[1]+S.cs.D[1]+S.cs.G[1]?'<section class="block"><h2>Kasus: Trefferquote</h2><div class="bars">'+["N","A","D","G"].map(k=>bar(CN[CI[k]],S.cs[k][0],S.cs[k][1])).join("")+'</div>'+
    (errTot?'<h3>Wo deine Kasus-Fehler liegen</h3><div class="bars">'+Object.keys(ERRL).map(k=>bar(ERRL[k],S.err[k]||0,errTot,"var(--bad)",S.err[k]||0)).join("")+'</div>':'')+'</section>':'')+
   (hist.length?'<section class="block"><h2>Prüfungen</h2><div class="bars">'+hist.map(o=>o.h.slice(-4).reverse().map(h=>bar(o.x.l+" · "+h.d,h.s,100,h.s>=80?"var(--ok)":"")).join("")).join("")+'</div></section>':'')+
   '<section class="block" aria-labelledby="setH"><h2 id="setH">Einstellungen</h2>'+
    '<div class="setrow"><div class="lbl"><b>Tagesziel</b><span>Aufgaben pro Tag</span></div><div class="seg" id="goalSeg" role="group" aria-label="Tagesziel">'+[15,30,50,80].map(g=>'<button type="button" data-g="'+g+'" aria-pressed="'+(st.goal===g)+'">'+g+'</button>').join("")+'</div></div>'+
    '<div class="setrow"><div class="lbl"><b>Darstellung</b><span>Hell ist Standard, dunkel für abends</span></div><div class="seg" id="themeSeg" role="group" aria-label="Darstellung">'+[["light","Hell"],["dark","Dunkel"],["system","Wie Gerät"]].map(([k,l])=>'<button type="button" data-th="'+k+'" aria-pressed="'+(st.theme===k)+'">'+l+'</button>').join("")+'</div></div>'+
    '<div class="setrow"><div class="lbl"><b>Sicherung</b><span>'+(SYNC.on?'Synchronisiert automatisch. Als Text nur nötig, wenn du die Datei offline nutzt.':'Fortschritt auf ein anderes Gerät übertragen')+'</span></div><div class="gactions"><button type="button" class="btn inline ghost" id="bkOut">Sicherung erstellen</button><button type="button" class="btn inline ghost" id="bkIn">Sicherung laden</button></div></div>'+
    '<div id="bkBox" hidden></div>'+
    '<div class="setrow"><div class="lbl"><b>Statistik zurücksetzen</b><span>Löscht Ergebnisse und Verlauf, nicht die Einstellungen</span></div><button class="btn inline ghost danger" id="reset" type="button">Zurücksetzen</button></div>'+
   '</section>';
  $("goalSeg").onclick=e=>{const b=e.target.closest("button");if(!b)return;st.goal=+b.dataset.g;saveSt();renderToday();renderStats();$("goalSeg").querySelector('[data-g="'+st.goal+'"]').focus()};
  $("themeSeg").onclick=e=>{const b=e.target.closest("button");if(!b)return;st.theme=b.dataset.th;saveSt();applyTheme();renderStats();$("themeSeg").querySelector('[data-th="'+st.theme+'"]').focus()};
  $("stBack").onclick=()=>show("heute");
  $("bkOut").onclick=backupOut;$("bkIn").onclick=backupIn;
  $("reset").onclick=function(){if(this.dataset.c){S={n:0,ok:0,streak:0,best:0,err:{},cs:{N:[0,0],A:[0,0],D:[0,0],G:[0,0]},modes:{},days:{},topics:{}};saveS();EXAMS.forEach(x=>store.set(x.hist,[]));RTG={};IT={};PL=null;READ={};saveAdapt();store.set("kt6-place",null);store.set("kt6-read",READ);renderToday();renderStats()}else{this.dataset.c="1";this.textContent="Wirklich löschen? Nochmal tippen"}};
}
/* Sicherung als Text: funktioniert überall (kopieren, per Nachricht schicken, einfügen) */
const BK_KEYS=()=>{const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^kt/.test(k))out.push(k)}}catch(e){}return out};
function backupOut(){
  const data={app:"deutsch-trainer",v:1,d:new Date().toISOString(),keys:{}};BK_KEYS().forEach(k=>{try{data.keys[k]=localStorage.getItem(k)}catch(e){}});
  const code=JSON.stringify(data);
  $("bkBox").hidden=false;
  $("bkBox").innerHTML='<label class="note" for="bkTxt">Diesen Text kopieren und auf dem anderen Gerät unter „Sicherung laden“ einfügen.</label><textarea id="bkTxt" class="search" rows="4" readonly style="min-height:96px;padding:10px 14px;font:13px/1.4 var(--sans)">'+esc(code)+'</textarea><div class="gactions"><button type="button" class="btn inline" id="bkCopy">Kopieren</button></div>';
  $("bkCopy").onclick=async()=>{const t=$("bkTxt");t.select();try{await navigator.clipboard.writeText(t.value);$("bkCopy").textContent="Kopiert"}catch(e){document.execCommand&&document.execCommand("copy");$("bkCopy").textContent="Markiert, jetzt kopieren"}};
}
function backupIn(){
  $("bkBox").hidden=false;
  $("bkBox").innerHTML='<label class="note" for="bkTxt">Sicherungstext hier einfügen. Der aktuelle Stand auf diesem Gerät wird ersetzt.</label><textarea id="bkTxt" class="search" rows="4" style="min-height:96px;padding:10px 14px;font:13px/1.4 var(--sans)"></textarea><p class="note" id="bkMsg" role="status"></p><div class="gactions"><button type="button" class="btn inline" id="bkLoad">Laden</button></div>';
  $("bkLoad").onclick=()=>{let data;try{data=JSON.parse($("bkTxt").value)}catch(e){$("bkMsg").textContent="Das ist kein gültiger Sicherungstext. Bitte den ganzen Text einfügen.";return}
    if(!data||data.app!=="deutsch-trainer"||!data.keys){$("bkMsg").textContent="Dieser Text stammt nicht aus dem Deutsch-Trainer.";return}
    try{Object.entries(data.keys).forEach(([k,v])=>localStorage.setItem(k,v))}catch(e){$("bkMsg").textContent="Speichern ist in diesem Browser nicht möglich (privates Fenster?).";return}
    location.reload()};
}

/* ===== Navigation ===== */
const VIEWS={heute:"v-heute",kurs:"v-kurs",ueben:"v-ueben",pruef:"v-pruef",sprechen:"v-sprechen",chunks:"v-chunks",gram:"v-gram",stats:"v-stats"};
const TABOF={pruef:"ueben",chunks:"sprechen",stats:"heute"};
const HEADS={heute:"heuteTitle",kurs:"kursTitle",ueben:"uebenTitle",sprechen:"szTitle",chunks:"chTitle",gram:"gramTitle",stats:"statsTitle",pruef:"xTitle"};
let CUR=null;
/* Adresse mitführen (Zurück-Taste, Lesezeichen); in manchen Rahmen ist history gesperrt */
function setHash(hash,replace){if(location.hash===hash)return;try{history[replace?"replaceState":"pushState"](null,"",hash)}catch(e){}}
function show(v,opt){
  opt=opt||{};
  if(!VIEWS[v])v="heute";
  const same=CUR===v;CUR=v;
  st.view=v==="pruef"?"ueben":v;saveSt();
  Object.entries(VIEWS).forEach(([k,id])=>$(id).hidden=k!==v);
  $("main").classList.toggle("wide",v==="kurs"||v==="gram"||v==="heute"||v==="sprechen");
  document.querySelectorAll("nav.tabs button").forEach(b=>{if(b.dataset.v===(TABOF[v]||v))b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  /* gleiche Registerkarte noch einmal antippen → zurück zur Startseite des Bereichs */
  if(same&&opt.tab){if(v==="kurs"&&!$("kursChap").hidden)return closeChapter();if(v==="ueben"&&!$("sess").hidden)return closeSession();if(v==="sprechen"&&!$("szPage").hidden)return closeSz()}
  if(v==="heute")renderHeute();
  if(v==="sprechen"&&$("szPage").hidden)renderSprechen();
  if(v==="kurs"&&$("kursChap").hidden)renderKurs();
  if(v==="ueben"&&!$("hub").hidden)renderHub();
  if(v==="pruef"&&!E)examIntro();
  if(v==="chunks"){renderChunkControls();if(st.chView==="liste")renderChunkList();else if(!M.chInit)chNext();M.chInit=true}
  if(v==="gram"&&!opt.keep)renderGram();
  if(v==="stats")renderStats();
  const hash="#"+(v==="kurs"&&!$("kursChap").hidden&&st.lastCh?"kurs-"+st.lastCh:v==="sprechen"&&!$("szPage").hidden&&SZCUR?"sprechen-"+SZCUR.sc.id:v);
  setHash(hash,opt.replace);
  if(!opt.keep){window.scrollTo(0,0);if(!(v==="ueben"&&!$("sess").hidden)&&!(v==="sprechen"&&!$("szPage").hidden))focusHead(HEADS[v])}
}
document.querySelector("nav.tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b)show(b.dataset.v,{tab:true})});
document.querySelector(".brand").addEventListener("click",e=>{e.preventDefault();show("heute",{tab:true})});
function route(replace){
  const h=(location.hash||"").slice(1),v=h;
  const m=h.match(/^kurs-(B2|C1)-(\d+)$/);
  if(m){show("kurs",{keep:true,replace:true});openChapter(m[1],+m[2]);return}
  const sm=h.match(/^sprechen-([\w-]+)$/);
  if(sm&&SZI[sm[1]]){show("sprechen",{keep:true,replace:true});openSz(sm[1]);return}
  if(v==="sprechen"&&!$("szPage").hidden){SZCUR=null;$("szPage").hidden=true;$("szList").hidden=false}
  if(VIEWS[v]){if(v==="kurs")closeChapterQuiet();show(v,{replace});return}
  show(st.view||"heute",{replace:true});
}
function closeChapterQuiet(){$("kursChap").hidden=true;$("kursList").hidden=false}
window.addEventListener("popstate",()=>route(true));

