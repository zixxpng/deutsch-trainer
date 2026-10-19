/* ===== hub & sessions ===== */
const HUBLV=[["","Alle"],["G","Basis"],["B2","B2"],["C1","C1"]];
const LVORD={G:0,B2:1,C1:2};
const visibleTopics=()=>TOPICS.filter(t=>!t.hidden&&(!st.hubLv||t.lv===st.hubLv)).map((t,i)=>[t,i]).sort((a,b)=>(LVORD[a[0].lv]-LVORD[b[0].lv])||a[1]-b[1]).map(x=>x[0]);
function renderHub(){
  const tile=t=>'<button type="button" class="ttile" data-t="'+t.id+'"><span class="tn">'+esc(t.l)+'</span><span class="ts">'+esc(t.sub)+'</span><span class="foot">'+lvBadge(t.lv)+masteryHTML(t.id)+'</span></button>';
  const vis=visibleTopics(),lvName=st.hubLv?LVNAME[st.hubLv]:"";
  const h2=store.get("kt4-b2-hist",[]),hc=store.get("kt5-c1-hist",[]),last=(h2.concat(hc)).slice(-1)[0];
  const weak=TOPICS.filter(t=>!t.hidden&&tN(t.id)>=6).sort((a,b)=>mastery(a.id)-mastery(b.id)).slice(0,3).filter(t=>mastery(t.id)<.7);
  const due=dueCount();
  $("hub").innerHTML=
   '<div class="hubhead"><h1 id="uebenTitle" tabindex="-1">Üben</h1><p class="lede">'+vis.length+' Themen'+(lvName?' auf Niveau '+lvName:'')+'. Jede Übung passt sich an: Was du sicher kannst, wird schwerer, vom Auswählen über das Selbstschreiben bis zum ganzen Satz.</p></div>'+
   '<div class="hero-actions">'+
    '<button type="button" class="mixbtn" id="mixGo"><span><strong>Gemischt üben'+(lvName?' · '+lvName:'')+'</strong><span class="sub">Aufgaben aus allen '+(lvName?lvName+'-':'')+'Themen, unsichere öfter</span></span>'+ICON.arrow+'</button>'+
    (due?'<button type="button" class="mixbtn light" id="revGo"><span><strong>Wiederholen</strong><span class="sub">'+due+' Aufgabe'+(due>1?"n":"")+' fällig</span></span>'+ICON.arrow+'</button>':'')+
    '<button type="button" class="mixbtn light" id="examGo"><span><strong>Prüfung simulieren</strong><span class="sub">'+(last?'Zuletzt '+last.s+' % · ':'')+'ohne Hilfe, mit Auswertung</span></span>'+ICON.arrow+'</button>'+
   '</div>'+
   (weak.length?'<div class="catblock"><h2>Jetzt dran <small>deine schwächsten Themen</small></h2><div class="tgrid">'+weak.map(tile).join("")+'</div></div>':'')+
   '<div class="filterrow"><div class="seg lvseg3" id="hubLv" role="group" aria-label="Niveau filtern">'+HUBLV.map(([k,l])=>'<button type="button" data-lv="'+k+'" aria-pressed="'+(st.hubLv===k)+'">'+l+'</button>').join("")+'</div></div>'+
   CATS.map(c=>{const ts=vis.filter(t=>t.cat===c.id);return ts.length?'<section class="catblock" aria-label="'+esc(c.l)+'"><h2>'+esc(c.l)+' <small>'+ts.length+'</small></h2><div class="tgrid">'+ts.map(tile).join("")+'</div></section>':""}).join("");
  $("mixGo").onclick=()=>openSession("mix");
  $("examGo").onclick=()=>show("pruef");
  if($("revGo"))$("revGo").onclick=()=>openSession("review");
  $("hubLv").onclick=e=>{const b=e.target.closest("button");if(!b)return;st.hubLv=b.dataset.lv;saveSt();renderHub();$("hubLv").querySelector('[data-lv="'+st.hubLv+'"]').focus()};
  $("hub").querySelectorAll(".ttile").forEach(b=>b.onclick=()=>openSession(b.dataset.t));
}
/* Gemischt: unsichere und lange nicht geübte Themen öfter, sichere selten */
function mixPick(){
  const pool=visibleTopics().filter(t=>t.cat!=="wo"),w=pool.map(t=>{const n=tN(t.id);return{t,w:n<4?1.3:.25+2.6*(1-mastery(t.id))}});
  let r=Math.random()*w.reduce((s,x)=>s+x.w,0);for(const x of w){r-=x.w;if(r<=0)return x.t}return pool[0]||TOPICS[0];
}
function sessionNext(){
  if(st.topic==="place")return placeNext();
  if(ROUND&&ROUND.n>=ROUND.size)return renderRoundSummary();
  if(st.topic==="review")return reviewNext();
  if(st.topic==="mix"){
    if(ROUND&&ROUND.due.length&&ROUND.n%3===2){const it=itemFromKey(ROUND.due.shift());if(it){$("sTag").textContent=TOPIC[it.topic].l+" · Wiederholung";return renderAdaptive(it,genericDone(it),()=>NEXT())}}
    const t=mixPick();$("sTag").textContent=t.l;
    if(t.special==="kasus"){kasusAuto();return}
    if(t.special==="pron"){pronNew();return}
    genericNext(t.id);return}
  const t=TOPIC[st.topic];
  if(t.special==="kasus")return KFN[st.kmode]();
  if(t.special==="pron")return pronNew();
  genericNext(t.id);
}
NEXT=()=>{sessionNext();const c=$("card");if(!$("v-ueben").hidden&&c.getBoundingClientRect().top<0)c.scrollIntoView({behavior:smooth(),block:"start"})};
/* opt: {sub:[…], label, from:{lv,n}} → Teil-Übung aus dem Kurs, „Zurück“ führt ins Kapitel */
let FROM=null;
function openSession(id,opt){
  opt=opt||{};
  if(!SPECIAL[id]&&!TOPIC[id])return;
  if(CUR!=="ueben")show("ueben",{keep:true});
  st.topic=id;saveSt();queue=[];GQ=[];
  SUB=opt.sub?{tp:id,sub:opt.sub}:null;FROM=opt.from||null;
  $("hub").hidden=true;$("sess").hidden=false;
  const t=TOPIC[id]||SPECIAL[id],sp=!!SPECIAL[id];
  if(id==="place")startPlacement();else newRound(id,opt.sub);
  $("sTitle").textContent=id==="mix"?"Gemischt üben"+(st.hubLv?" · "+LVNAME[st.hubLv]:""):(opt.label||t.l);
  $("sTag").textContent=sp?"":[opt.label?t.l:"",LVNAME[t.lv]||""].filter(Boolean).join(" · ");
  $("backTxt").textContent=FROM?(FROM.view?FROM.label:"Kapitel "+FROM.n):sp&&id!=="mix"?"Heute":"Übersicht";
  $("ruleBox").hidden=true;$("ruleBtn").setAttribute("aria-expanded","false");$("ruleBtn").hidden=sp;
  $("ruleBox").innerHTML=sp?"":esc(t.rule)+(t.ref&&REFI[t.ref]?' <a href="#gram" data-ref="'+t.ref+'">Ganze Regel mit Tabellen</a>':'');
  const isK=!sp&&t.special==="kasus";
  $("modes").hidden=!isK;$("openSet").hidden=!isK;
  $("speakTog").hidden=isK||sp||t.special==="pron";
  $("speakTog").setAttribute("aria-pressed",st.speak?"true":"false");
  if(isK)renderKModes();else $("modeDesc").textContent=sp?t.sub:t.sub+" · "+levelWord(id);
  sessionNext();window.scrollTo(0,0);focusHead("sTitle");
}
function closeSession(){
  const was=st.topic;st.topic=null;saveSt();SUB=null;ROUND=null;PLACE=null;$("sess").hidden=true;$("hub").hidden=false;
  if(FROM){const f=FROM;FROM=null;if(f.view){show(f.view);return}show("kurs");openChapter(f.lv,f.n);return}
  if(was==="place"||was==="review"){show("heute");return}
  renderHub();window.scrollTo(0,0);focusHead("uebenTitle");
}
function renderKModes(){
  $("modes").innerHTML=KMODES.map(m=>'<button type="button" class="mode" data-m="'+m.id+'" aria-pressed="'+(st.kmode===m.id)+'">'+m.l+'</button>').join("");
  $("modeDesc").textContent=KMODES.find(m=>m.id===st.kmode).d;
}
$("modes").addEventListener("click",e=>{const b=e.target.closest(".mode");if(!b)return;st.kmode=b.dataset.m;saveSt();renderKModes();b.scrollIntoView({inline:"nearest",block:"nearest"});sessionNext()});
$("back").onclick=closeSession;
$("ruleBtn").onclick=()=>{const open=$("ruleBox").hidden;$("ruleBox").hidden=!open;$("ruleBtn").setAttribute("aria-expanded",String(open))};
$("ruleBox").addEventListener("click",e=>{const a=e.target.closest("[data-ref]");if(!a)return;e.preventDefault();openRef(a.dataset.ref)});
$("speakTog").onclick=()=>{st.speak=!st.speak;saveSt();$("speakTog").setAttribute("aria-pressed",st.speak?"true":"false");sessionNext()};

/* keyboard + phone keyboard handling */
document.addEventListener("pointerdown",e=>{const a=document.activeElement;if(e.target.closest(".keep")&&a&&a.tagName==="INPUT")e.preventDefault()},true);
if(TOUCH){
  document.addEventListener("focusin",e=>{if(e.target.tagName==="INPUT"&&e.target.type!=="search")document.body.classList.add("kb")});
  document.addEventListener("focusout",e=>{if(e.target.tagName==="INPUT")setTimeout(()=>{if(!document.activeElement||document.activeElement.tagName!=="INPUT")document.body.classList.remove("kb")},120)});
}
document.addEventListener("keydown",e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable||e.target.closest("button,summary")||!$("sheet").hidden||e.metaKey||e.ctrlKey||e.altKey)return;
  const host=st.view==="ueben"?"card":st.view==="chunks"?"chCard":null;if(!host)return;
  const pre=host==="card"?"":host+"-";
  if(e.key==="Enter"){const g=$(pre+"go");if(g&&!g.disabled){e.preventDefault();g.click()}return}
  const k={"1":0,"2":1,"3":2,"4":3}[e.key];
  if(k!==undefined){const o=$(host).querySelectorAll(".opt:not(#allok)");if(o[k]){e.preventDefault();o[k].click()}}
});

/* ===== settings sheet (Kasus) ===== */
function tog(parent,label,get,set){const b=document.createElement("button");b.type="button";b.className="tog";b.textContent=label;const sync=()=>b.setAttribute("aria-pressed",get()?"true":"false");sync();b.onclick=()=>{set(!get());sync();saveSt();M.dirty=true};parent.appendChild(b)}
Object.keys(CTX).forEach(k=>tog($("fCtx"),CTX[k],()=>st.ctx[k],v=>{st.ctx[k]=v;if(!Object.values(st.ctx).some(x=>x))st.ctx[k]=true}));
["N","A","D","G"].forEach(k=>tog($("fCase"),CN[CI[k]],()=>st.cases[k],v=>{st.cases[k]=v;if(!Object.values(st.cases).some(x=>x))st.cases[k]=true}));
[["der","der-Wörter"],["ein","ein-Wörter & Possessiv"],["null","ohne Artikel"]].forEach(([k,l])=>tog($("fDet"),l,()=>st.dets[k],v=>{st.dets[k]=v;if(!Object.values(st.dets).some(x=>x))st.dets[k]=true}));
tog($("fOpt"),"Kasus zeigen",()=>st.showCase,v=>st.showCase=v);
tog($("fOpt"),"Genus zeigen",()=>st.showGender,v=>st.showGender=v);
tog($("fOpt"),"Fallen-Fokus",()=>st.traps,v=>st.traps=v);
$("openSet").onclick=()=>{M.dirty=false;$("sheet").hidden=false;$("closeSet").focus()};
const closeSheet=()=>{$("sheet").hidden=true;if(M.dirty){queue=[];sessionNext()}};
$("closeSet").onclick=closeSheet;
$("sheet").addEventListener("click",e=>{if(e.target===$("sheet"))closeSheet()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("sheet").hidden)closeSheet()});

