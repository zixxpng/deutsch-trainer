/* ===== Kurs: Kapitelübersicht und Kapitelseite ===== */
const chTopics=c=>[...new Set(c.g.flatMap(g=>g[2].map(p=>p[0])))];
/* Fortschritt eines Themas: Trefferquote, gewichtet mit der Menge (ab 12 Aufgaben voll) */
const tScore=id=>{const n=tN(id);if(n)return Math.min(1,n/12)*mastery(id);const x=S.topics[id];return x&&x[1]?Math.min(1,x[1]/12)*(x[0]/x[1]):0};
function chProgress(lv,c){const ids=chTopics(c).concat("ws-"+chKey(lv,c.n));return ids.reduce((s,id)=>s+tScore(id),0)/ids.length}
function renderKurs(){
  const lv=st.kursLv==="C1"?"C1":"B2",K=KURS[lv];
  document.querySelectorAll("#lvSeg button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lv===lv)));
  const last=st.lastCh&&st.lastCh.startsWith(lv)?K.ch.find(c=>chKey(lv,c.n)===st.lastCh):null;
  const next=last||K.ch.find(c=>chProgress(lv,c)<.85)||K.ch[0];
  $("kursNext").innerHTML='<div class="continue"><p><strong>'+(last?"Weiter mit Kapitel "+next.n:"Starte mit Kapitel "+next.n)+': '+esc(next.t)+'</strong><span class="note">'+esc(next.g.map(g=>g[0]).join(" · "))+'</span></p><button type="button" class="btn inline" data-ch="'+next.n+'">Öffnen</button></div>';
  $("chapters").innerHTML=K.ch.map(c=>{const p=chProgress(lv,c),pc=Math.round(p*100);
    return'<li><button type="button" class="chapter-btn'+(p>=.85?" done":"")+'" data-ch="'+c.n+'"><span class="chnum" aria-hidden="true">'+c.n+'</span><span><span class="ct"><span class="sr-only">Kapitel '+c.n+': </span>'+esc(c.t)+'</span><span class="cs">'+esc(c.th)+'</span><span class="cg">'+c.g.map(g=>'<span>'+esc(g[0])+'</span>').join("")+'</span><span class="cprog"><i><b style="width:'+pc+'%"></b></i>'+(pc?pc+" % geübt":"noch nicht begonnen")+'</span></span></button></li>'}).join("");
}
$("lvSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.kursLv=b.dataset.lv;saveSt();renderKurs()});
$("v-kurs").addEventListener("click",e=>{const b=e.target.closest("[data-ch]");if(b&&!$("kursList").hidden)openChapter(st.kursLv==="C1"?"C1":"B2",+b.dataset.ch)});

const SKILL={L:"Lesen",H:"Hören",S:"Sprechen",W:"Schreiben"};
const vocLi=w=>'<li><span class="w">'+esc(w.full)+(w.pl&&w.pl!=="nur Plural"?'<small>die '+esc(w.pl)+'</small>':w.plOnly?'<small>nur Plural</small>':w.kind==="V"?'<small>Verb</small>':w.kind==="Adj"?'<small>Adjektiv</small>':w.kind==="A"?'<small>Ausdruck</small>':'')+'</span><span class="d">'+esc(w.d)+'</span></li>';
const wsLines=ls=>(ls||[]).map(l=>{const[w,p,d]=l.split("|"),m=w.match(/^(der|die|das) (.+)$/),kind=p==="V"?"V":p==="Adj"?"Adj":p==="A"?"A":"N";return{full:w,pl:kind==="N"?(p==="Pl"?"nur Plural":p):"",plOnly:p==="Pl",kind,d}});
function readHTML(key,i,L){
  const r=READ[key+"-"+i];
  return'<details class="reading" id="rd-'+i+'"><summary><span class="rk">Lesetext</span><b>'+esc(L.t)+'</b><span class="note">'+(r?r.ok+" von "+r.n+" richtig":L.q.length+" Fragen")+'</span></summary>'+
   '<div class="rtext">'+esc(L.x).replace(/\n/g,"</p><p>").replace(/^/,"<p>")+'</p></div>'+
   '<ol class="rq" data-rd="'+i+'">'+L.q.map((q,j)=>'<li data-q="'+j+'"><p>'+esc(q[0])+'</p><div class="ropts">'+shuffle([q[1]].concat(q[2])).map(o=>'<button type="button" class="opt small" data-o="'+esc(o)+'">'+esc(o)+'</button>').join("")+'</div></li>').join("")+'</ol><p class="note rres" role="status"></p></details>';
}
function openChapter(lv,n,opt){
  opt=opt||{};
  const K=KURS[lv],c=K.ch.find(x=>x.n===n);if(!c)return;
  st.kursLv=lv;st.lastCh=chKey(lv,n);saveSt();
  const prev=K.ch.find(x=>x.n===n-1),next=K.ch.find(x=>x.n===n+1),key=chKey(lv,n),words=VOC[key]||[],kd=KD[key];
  const from={lv,n},sfrom={ch:true,lv,n,label:"Kapitel "+n};
  const gHTML=c.g.map((g,gi)=>{const r=REFI[g[1]];
    const btns=g[2].map((p,pi)=>{const t=TOPIC[p[0]];return'<button type="button" class="btn inline'+(pi?" ghost":"")+'" data-go="'+gi+'-'+pi+'">'+(pi?esc(t.l)+" üben":g[2].length>1?"Üben: "+esc(t.l):"Üben")+'</button>'}).join("");
    const lvw=g[2].length?'<span class="acc '+levelClass(g[2][0][0])+'">'+levelWord(g[2][0][0])+'</span>':'';
    return'<div class="gpoint"><h3>'+esc(g[0])+' '+lvw+'</h3>'+(r?'<p class="gsum">'+r.short+'</p>'+(r.ex?'<div class="gex">'+r.ex.map(x=>"<span>"+x+"</span>").join("")+'</div>':''):'')+
      '<div class="gactions">'+btns+'</div>'+(r&&r.body?'<details class="gfull"><summary>Ganze Regel mit Tabellen</summary><div class="refbody">'+r.body+'</div></details>':'')+'</div>'}).join("");
  const szOf=ids=>(ids||[]).map(id=>SZI[id]).filter(Boolean);
  const chSz=SZ.filter(s=>s.ch===key);
  const nRead=kd?kd.m.filter((m,i)=>READ[key+"-"+i]).length:0,nReadAll=kd?kd.m.filter(m=>m.lesen).length:0,nSz=chSz.filter(s=>SZS.done[s.id]).length;
  const modHTML=kd?kd.m.map((m,i)=>{
    const sk=[...(m.sk||"")].map(x=>SKILL[x]).filter(Boolean),ws=wsLines(m.ws),sz=szOf(m.sz);
    return'<section class="module" id="mod-'+i+'" aria-labelledby="mh-'+i+'"><div class="modhead"><span class="modn">'+(i+1)+'</span><div><h3 id="mh-'+i+'">Modul '+(i+1)+'</h3><span class="note">'+sk.join(" · ")+'</span></div></div>'+
     '<p>'+esc(m.sum)+'</p>'+
     (m.lesen?readHTML(key,i,m.lesen):'')+
     (ws.length?'<details class="gfull"><summary>Wortschatz aus dem Modul <small>'+ws.length+'</small></summary><ul class="vocab">'+ws.map(vocLi).join("")+'</ul></details>':'')+
     (m.alltag?'<p class="alltag"><b>Im Alltag:</b> '+esc(m.alltag)+'</p>':'')+
     ((sz.length||(m.red&&m.red.length))?'<div class="modact">'+sz.map(s=>'<button type="button" class="btn inline" data-sz="'+s.id+'">'+(s.typ==="text"?"Schreiben":s.typ==="dialog"?"Rollenspiel":"Sprechen")+': '+esc(s.t)+(SZS.done[s.id]?' <span class="okdot" aria-label="schon geübt"></span>':'')+'</button>').join("")+(m.red||[]).filter(k=>CHC[k]).map(k=>'<button type="button" class="btn inline ghost" data-red="'+k+'">Redemittel: '+esc(CHC[k].l)+'</button>').join("")+'</div>':'')+
    '</section>'}).join(""):'';
  $("kursChap").innerHTML=
   '<div class="chap-nav"><button type="button" class="iconbtn" id="chBack"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Alle Kapitel</button><span class="note">'+esc(K.book)+'</span></div>'+
   '<header class="chap-hero"><div class="kicker">'+lvBadge(lv)+'<span>Kapitel '+n+' von '+K.ch.length+'</span></div><h1 id="chTitleH" tabindex="-1">'+esc(c.t)+'</h1><p class="lede">'+esc(c.th)+'</p>'+
    '<div class="chstats"><span><b>'+Math.round(100*chProgress(lv,c))+' %</b> Grammatik und Wortschatz</span>'+(kd?'<span><b>'+nRead+'/'+nReadAll+'</b> Texte gelesen</span><span><b>'+nSz+'/'+chSz.length+'</b> Sprechaufgaben</span>':'')+'</div></header>'+
   '<nav class="toc" aria-label="Inhalt des Kapitels">'+(kd?'<a href="#mods" data-jump="mods">Module</a>':'<a href="#hMods" data-jump="hMods">Themen</a>')+'<a href="#hGram" data-jump="hGram">Grammatik</a>'+(words.length?'<a href="#hWs" data-jump="hWs">Wortschatz</a>':'')+(kd&&(kd.por||kd.film)?'<a href="#hMore" data-jump="hMore">Porträt und Film</a>':'')+'<a href="#hStrat" data-jump="hStrat">Prüfung</a></nav>'+
   (kd?'<section class="block" aria-labelledby="hAuf"><h2 id="hAuf">Auftakt</h2><p>'+esc(kd.auf.sum)+'</p>'+(kd.auf.ws&&kd.auf.ws.length?'<ul class="vocab compact">'+wsLines(kd.auf.ws).map(vocLi).join("")+'</ul>':'')+'</section>'+
     '<div id="mods" class="modules">'+modHTML+'</div>'
    :'<section class="block" aria-labelledby="hMods"><h2 id="hMods">Darum geht es</h2><ul class="mods">'+c.m.map(m=>'<li><b>'+esc(m[0])+'</b><span>'+esc(m[1])+'</span></li>').join("")+'</ul></section>')+
   '<section class="block" aria-labelledby="hGram"><h2 id="hGram">Grammatik</h2>'+gHTML+'</section>'+
   (words.length?'<section class="block" aria-labelledby="hWs"><h2 id="hWs">Wortschatz <small>'+words.length+' Wörter · '+levelWord("ws-"+key)+'</small> <button type="button" class="btn inline" id="wsGo">Wörter üben</button></h2><details class="gfull"><summary>Alle Wörter anzeigen</summary><ul class="vocab">'+words.map(vocLi).join("")+'</ul></details></section>':'')+
   (kd&&(kd.por||kd.film)?'<section class="block" aria-labelledby="hMore"><h2 id="hMore">Porträt und Film</h2><div class="duo">'+
     (kd.por?'<div class="szbox"><span class="rk">Porträt</span><h3>'+esc(kd.por.t)+'</h3><p>'+esc(kd.por.sum)+'</p></div>':'')+
     (kd.film?'<div class="szbox"><span class="rk">Film</span><h3>'+esc(kd.film.t)+'</h3><p>'+esc(kd.film.sum)+'</p>'+(kd.film.ws&&kd.film.ws.length?'<ul class="vocab compact">'+wsLines(kd.film.ws).map(vocLi).join("")+'</ul>':'')+'</div>':'')+
    '</div></section>':'')+
   '<section class="block" aria-labelledby="hRed"><h2 id="hRed">Redemittel für dieses Kapitel</h2><p class="note">Wendungen für die Sprech- und Schreibaufgaben des Kapitels.</p><div class="linkchips">'+c.r.filter(k=>CHC[k]).map(k=>'<button type="button" data-red="'+k+'">'+esc(CHC[k].l)+'</button>').join("")+'</div></section>'+
   '<section class="strat" aria-labelledby="hStrat"><h2 id="hStrat">Prüfung und Strategie</h2>'+(kd&&kd.pruef?'<p><b>Passt zu:</b> '+esc(kd.pruef)+'</p>':'')+'<p><b>'+esc(c.s[0])+':</b> '+esc(c.s[1])+'</p></section>'+
   '<nav class="chap-nav" aria-label="Kapitel blättern">'+(prev?'<button type="button" class="btn inline ghost" data-nav="'+prev.n+'">Kapitel '+prev.n+': '+esc(prev.t)+'</button>':'<span></span>')+(next?'<button type="button" class="btn inline ghost" data-nav="'+next.n+'">Kapitel '+next.n+': '+esc(next.t)+'</button>':'')+'</nav>';
  $("kursList").hidden=true;$("kursChap").hidden=false;
  setHash("#kurs-"+key,true);
  const C=$("kursChap");
  C.onclick=e=>{
    const go=e.target.closest("[data-go]"),ref=e.target.closest("[data-ref]"),red=e.target.closest("[data-red]"),nav=e.target.closest("[data-nav]"),sz=e.target.closest("[data-sz]"),jump=e.target.closest("[data-jump]"),ro=e.target.closest(".rq .opt");
    if(e.target.closest("#chBack"))return closeChapter();
    if(e.target.closest("#wsGo"))return openSession("ws-"+key,{from});
    if(go){const[gi,pi]=go.dataset.go.split("-").map(Number),p=c.g[gi][2][pi];return openSession(p[0],{sub:p[1],label:p[1]?c.g[gi][0]:null,from})}
    if(sz)return openSz(sz.dataset.sz,{from:sfrom});
    if(jump){e.preventDefault();const t=$(jump.dataset.jump);if(t)t.scrollIntoView({behavior:smooth(),block:"start"});return}
    if(ro)return answerRead(key,ro);
    if(ref)return openRef(ref.dataset.ref);
    if(red){st.chCats=[red.dataset.red];st.chSide="all";st.chStar=false;st.chView="liste";saveSt();show("chunks");return}
    if(nav){openChapter(lv,+nav.dataset.nav);window.scrollTo(0,0)}
  };
  window.scrollTo(0,0);
  if(opt.read!=null&&$("rd-"+opt.read)){const d=$("rd-"+opt.read);d.open=true;setTimeout(()=>d.scrollIntoView({behavior:"auto",block:"start"}),0);d.querySelector("summary").focus({preventScroll:true})}
  else focusHead("chTitleH");
}
function answerRead(key,b){
  const li=b.closest("li"),ol=b.closest(".rq"),i=+ol.dataset.rd,j=+li.dataset.q,L=KD[key].m[i].lesen,q=L.q[j];
  if(li.dataset.done)return;li.dataset.done="1";
  const ok=b.dataset.o===q[1];
  li.querySelectorAll(".opt").forEach(x=>{x.disabled=true;if(x.dataset.o===q[1])x.classList.add("right");else if(x===b)x.classList.add("wrong")});
  const all=[...ol.children],done=all.filter(x=>x.dataset.done);
  li.dataset.ok=ok?"1":"";
  if(done.length===all.length){
    const nOk=all.filter(x=>x.dataset.ok).length;
    READ[key+"-"+i]={ok:nOk,n:all.length,d:dayKey(new Date())};store.set("kt6-read",READ);markPlan("read:"+key+"-"+i);
    all.forEach(x=>record("lesen",!!x.dataset.ok,{topic:"lesen"}));
    ol.nextElementSibling.textContent=nOk+" von "+all.length+" richtig. "+(nOk===all.length?"Sehr gut gelesen!":"Lies die Stellen zu den falschen Antworten noch einmal genau.");
    const s=ol.closest("details").querySelector("summary .note");if(s)s.textContent=nOk+" von "+all.length+" richtig";
  }
}
function closeChapter(){
  $("kursChap").hidden=true;$("kursList").hidden=false;renderKurs();
  setHash("#kurs",true);
  window.scrollTo(0,0);focusHead("kursTitle");
}
