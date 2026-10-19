/* ===== Prüfungen ===== */
function stemOf(a){const m=a.match(/^(.*?)(en|em|er|es|e)$/);return m?m[1]:a}
function altsFor(tok){
  const c=tok.ans[0],base=tok.base,bl=base.toLowerCase(),cap=/^[A-ZÄÖÜ]/.test(c);
  const fix=s=>cap?s.charAt(0).toUpperCase()+s.slice(1):s;
  let out=[];
  if(["der","die","das"].includes(bl))out=["der","die","das","den","dem","des"].map(fix);
  else if(tok.sk==="pron"){
    if(base==="sie")out=["sie","ihr","ihnen","ihre","ihn"];
    else if(base==="Sie")out=["Sie","Ihr","Ihre","Ihnen"];
    else if(base==="er")out=["er","ihn","ihm","ihr"];
    else out=["","e","en","em","er","es"].map(e=>base+e);
  }
  else if(["ein","kein","mein","dein","sein","ihr","Ihr","unser"].includes(base))out=["","e","en","em","er","es"].map(e=>fix(base+e));
  else if(["jed","all","dies"].includes(bl))out=ADJE.map(e=>fix(base+e));
  else if(["fill","sig","adjn"].includes(tok.sk)){const s=stemOf(c);out=ADJE.map(e=>s+e)}
  else if(tok.sk==="nom"){out=[base,base+"n",base+"s"];if(!/[ern]$/.test(base))out.push(base+"en",base+"es")}
  const ok=tok.ans.map(a=>a.toLowerCase());
  return[...new Set(out)].filter(x=>!ok.includes(x.toLowerCase()));
}
function makeOptions(it){
  const correct=it.k.map(t=>t.ans[0]);
  const scored=it.k.map((t,j)=>j).filter(j=>it.k[j].sk);
  const singles=[];
  scored.forEach(j=>altsFor(it.k[j]).forEach(a=>{const v=[...correct];v[j]=a;singles.push(v)}));
  const pool=shuffle(singles),chosen=[],used=new Set(),key=v=>v.join(" ");
  for(const v of pool){const j=v.findIndex((x,i)=>x!==correct[i]);if(!used.has(j)){used.add(j);chosen.push(v)}if(chosen.length===3)break}
  for(const v of pool){if(chosen.length>=3)break;if(!chosen.some(c=>key(c)===key(v)))chosen.push(v)}
  if(chosen.length<3&&scored.length>1){const a=altsFor(it.k[scored[0]]),b=altsFor(it.k[scored[1]]);for(const x of a)for(const y of b){if(chosen.length>=3)break;const v=[...correct];v[scored[0]]=x;v[scored[1]]=y;if(!chosen.some(c=>key(c)===key(v)))chosen.push(v)}}
  return shuffle([correct,...chosen.slice(0,3)]);
}
function examPick(){
  const seen=store.get("kt-exam-seen",{});
  const out=[],usedG=new Set();
  Object.entries(QUOTA).forEach(([k,q])=>{
    const cand=shuffle(EX.filter(e=>e.p===k)).sort((a,b)=>(seen[a.id]||0)-(seen[b.id]||0));
    let n=0;for(const e of cand){if(n>=q)break;if(usedG.has(e.g))continue;usedG.add(e.g);out.push(e);n++}
  });
  out.forEach(e=>seen[e.id]=(seen[e.id]||0)+1);store.set("kt-exam-seen",seen);
  return shuffle(out).map(e=>({...e,opts:makeOptions(e)}));
}
function levelOf(score,min){
  if(score>=95&&min>=85)return["Meisterhaft","Du beherrschst diesen Bereich sicher, auch in schwierigen Fällen. Das entspricht C1-Niveau in diesem Bereich."];
  if(score>=85&&min>=70)return["Sicher – bestanden","Du wendest die Regeln zuverlässig an. Das entspricht solidem B2-Niveau. Jetzt geht es um Tempo beim Sprechen."];
  if(score>=70)return["Fast da","Das Grundprinzip sitzt, aber einzelne Bereiche wackeln noch (B1+/B2−). Trainiere gezielt die Bereiche unten."];
  if(score>=50)return["Auf dem Weg","Du verstehst die Ideen, wendest sie aber noch nicht zuverlässig an (B1). Lies die Regel im Thema, dann übe gezielt."];
  return["Aufbauphase","Die Regeln sind noch nicht verankert (A2–B1). Arbeite die Themen einzeln durch, mit der Regel-Box oben."];
}
let E=null;
const EXAMS=[
 {id:"b2",l:"B2-Grammatik-Check",d:"Aufgaben aus allen Basis- und B2-Themen",hist:"kt4-b2-hist",lv:["G","B2"]},
 {id:"c1",l:"C1-Grammatik-Check",d:"Aufgaben aus allen C1-Themen",hist:"kt5-c1-hist",lv:["C1"]},
 {id:"k",l:"Kasus-Prüfung",d:"33 Aufgaben zu Artikeln, Adjektiven, Nomen und Pronomen",hist:"kt-exam-hist"}
];
function examIntro(){
  E=null;
  const row=x=>{const h=store.get(x.hist,[]),l=h[h.length-1],n=x.id==="k"?33:gcCount(x.lv);
    return'<button type="button" class="mixbtn light" data-x="'+x.id+'"><span><strong>'+x.l+'</strong><span class="sub">'+(x.id==="k"?x.d:n+" "+x.d)+' · ca. '+Math.round(n*.45)+' Minuten'+(l?' · zuletzt '+l.s+' %':'')+'</span></span>'+ICON.arrow+'</button>'};
  const trend=x=>{const h=store.get(x.hist,[]);return h.length>1?'<p class="note">'+x.l+': '+h.slice(-6).map(v=>v.s+" %").join(" → ")+'</p>':""};
  $("xBody").innerHTML='<div class="sesshead"><button class="iconbtn" id="xHub" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Üben</button></div>'+
   '<h1 id="xTitle" tabindex="-1">Prüfung simulieren</h1><p class="lede">Wie in der echten Prüfung: keine Hinweise, keine Rückmeldung, kein Zurück. Jede Runde zieht neue Sätze.</p>'+
   '<div class="xchoice">'+EXAMS.map(row).join("")+'</div>'+
   '<ul class="rules"><li><strong>Bestanden:</strong> mindestens 80 % (Kasus-Prüfung: 85 %) und kein Bereich unter 70 %.</li><li>Am Ende siehst du deine Fehler mit Erklärung und die Themen, die du üben solltest.</li></ul>'+
   EXAMS.map(trend).join("");
  $("xHub").onclick=()=>show("ueben");
  $("xBody").querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>startExam(b.dataset.x));
}
function startExam(kind){
  if(kind==="k"){E={kind:"k",items:examPick(),i:0,ans:[],t0:Date.now()};examShow()}
  else{const x=EXAMS.find(e=>e.id===kind);E={kind,x,items:gcPick(x.lv),i:0,res:[],t0:Date.now()};b2Show()}
  window.scrollTo(0,0);
}
function examShow(){
  const it=E.items[E.i];
  $("xBody").innerHTML='<div class="meta"><span>Aufgabe '+(E.i+1)+' von '+E.items.length+'</span><span>'+(it.n?esc(it.n):"")+'</span></div>'+
   '<div class="track"><div class="fill" style="width:'+(100*E.i/E.items.length)+'%"></div></div>'+
   '<p class="sentence">'+it.t.replace("___",'<span class="gap">?</span>')+'</p>'+
   '<div class="opts">'+it.opts.map((o,j)=>'<button type="button" class="opt" data-j="'+j+'"><span class="k" aria-hidden="true">'+(j+1)+'</span><span>'+esc(o.join(" "))+'</span></button>').join("")+'</div>';
  $("xBody").querySelectorAll(".opt").forEach(b=>b.addEventListener("click",()=>examPickOpt(+b.dataset.j)));
}
function examPickOpt(j){if(!E||E.kind!=="k"||E.i>=E.items.length)return;E.ans.push(E.items[E.i].opts[j]);E.i++;E.i<E.items.length?examShow():examResult()}
document.addEventListener("keydown",e=>{if(st.view!=="pruef"||!E||E.i>=E.items.length||e.target.closest("button"))return;const m={"1":0,"2":1,"3":2,"4":3,a:0,b:1,c:2,d:3}[e.key.toLowerCase()];
  if(m===undefined)return;const o=$("xBody").querySelectorAll(".opt");if(o[m]){e.preventDefault();o[m].click()}});
function examResult(){
  const secs=Math.round((Date.now()-E.t0)/1000);
  const per={};Object.keys(SK).forEach(k=>per[k]=[0,0]);
  let full=0;const wrong=[];
  E.items.forEach((it,i)=>{
    const res=it.k.map((tok,j)=>tok.ans.some(a=>a.toLowerCase()===String(E.ans[i][j]).toLowerCase())?"ok":"bad");
    const bad=res.includes("bad");
    res.forEach((r,j)=>{const sk=it.k[j].sk;if(!sk)return;if(!bad){per[sk][0]++;per[sk][1]++}else if(r==="bad")per[sk][1]++});
    if(!bad)full++;else wrong.push({it,a:E.ans[i],res});
  });
  const score=Math.round(100*full/E.items.length);
  const pct=k=>per[k][1]?Math.round(100*per[k][0]/per[k][1]):100;
  const ks=Object.keys(SK).filter(k=>per[k][1]);
  const min=Math.min(...ks.map(pct));
  const [lv,lvTxt]=levelOf(score,min),pass=score>=85&&min>=70;
  const hist=store.get("kt-exam-hist",[]);hist.push({d:new Date().toLocaleDateString("de-DE"),s:score,lv});store.set("kt-exam-hist",hist.slice(-20));
  const weak=ks.filter(k=>pct(k)<85).sort((a,b)=>pct(a)-pct(b));
  const sol=it=>esc(it.t).replace("___","<mark>"+esc(it.k.map(x=>x.ans[0]).join(" "))+"</mark>");
  const yours=w=>w.a.map((u,j)=>w.res[j]==="ok"?esc(u):"<s>"+esc(u)+"</s>").join(" ");
  const errSk=w=>[...new Set(w.it.k.filter((t,j)=>w.res[j]==="bad"&&t.sk).map(t=>SK[t.sk].l))].join(", ");
  $("xBody").innerHTML=
   '<div class="fb '+(pass?"ok":"bad")+'"><div class="verdict">'+(pass?"Bestanden.":"Noch nicht bestanden.")+'</div>'+
   '<div class="sol">'+score+' % · '+lv+'</div><div>'+lvTxt+'</div>'+
   '<p class="note">'+full+' von '+E.items.length+' richtig · '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,"0")+' min</p></div>'+
   '<h2>Deine Fähigkeiten</h2><div class="bars">'+ks.map(k=>{const p=pct(k);return'<div class="bar"><span>'+SK[k].l+'</span><div class="track"><div class="fill" style="width:'+p+'%;background:'+(p>=85?"var(--ok)":p>=70?"var(--ink)":"var(--bad)")+'"></div></div><span class="v">'+p+' %</span></div>'}).join("")+'</div>'+
   (weak.length?'<h2>Woran du arbeiten solltest</h2><ol class="rules">'+weak.map(k=>'<li><strong>'+SK[k].l+' ('+pct(k)+' %)</strong><br>'+SK[k].tip+'<br><span class="note">'+SK[k].train+' · '+SK[k].ref+'</span></li>').join("")+'</ol>':'<p>Keine Schwachstelle unter 85 %. Nächster Schritt: Laut-Modus, schneller werden.</p>')+
   (wrong.length?'<h2>Deine Fehler</h2><div>'+wrong.map(w=>'<div class="xe"><div class="sol" style="font-size:17px">'+sol(w.it)+'</div><div class="yours">Deine Wahl: '+yours(w)+(errSk(w)?' · Fehler bei: '+errSk(w):'')+'</div><p class="note">'+esc(w.it.ex)+'</p></div>').join("")+'</div>':'')+
   '<div class="actionbar"><button class="btn ghost" id="xBack" type="button">Übersicht</button><button class="btn" id="xAgain" type="button">Neuer Versuch</button></div>';
  $("xAgain").onclick=()=>startExam("k");
  $("xBack").onclick=()=>{examIntro();window.scrollTo(0,0)};
  window.scrollTo(0,0);
}
/* Grammatik-Check (B2 oder C1) */
const B2W={konj2:2,passiv:2,vpraep:2,ns:2,rel:2,konj1:1,nvtk:3,nvkf:3,modsubj:3};
const gcTopics=lv=>TOPICS.filter(t=>!t.special&&!t.hidden&&t.cat!=="wo"&&lv.includes(t.lv));
const gcN=(t,lv)=>B2W[t.id]||(lv.includes("B2")?1:2);
const gcCount=lv=>gcTopics(lv).reduce((s,t)=>s+gcN(t,lv),0)+(lv.includes("B2")?6:0);
function gcPick(lv){
  const out=[];
  gcTopics(lv).forEach(t=>{const n=gcN(t,lv),keys=new Set();for(let i=0;i<n;i++){let it;for(let k=0;k<20;k++){it=rnd(t.g)();if(!keys.has(it.k))break}keys.add(it.k);it.topic=t.id;out.push(it)}});
  if(lv.includes("B2")){
    out.push(...examPick().slice(0,4).map(e=>({t:"kx",topic:"kasus",e})));
    out.push(...shuffle(PR.slice()).slice(0,2).map(p=>({t:"mc",topic:"pron",q:"Pronomen ("+p[1]+")",s:p[0],o:p[2],a:p[3],ex:p[4],k:p[0]})));
  }
  return shuffle(out);
}
function b2Show(){
  const it=E.items[E.i],n=E.items.length;
  const head='<div class="meta"><span>Aufgabe '+(E.i+1)+' von '+n+'</span><span>'+(it.t==="kx"?"Kasus":"")+'</span></div><div class="track"><div class="fill" style="width:'+(100*E.i/n)+'%"></div></div>';
  if(it.t==="kx"){const e=it.e;
    $("xBody").innerHTML=head+'<p class="sentence">'+e.t.replace("___",'<span class="gap">?</span>')+'</p>'+(e.n?'<div class="hints"><span class="hint soft">'+esc(e.n)+'</span></div>':'')+
      '<div class="opts">'+e.opts.map((o,j)=>'<button type="button" class="opt" data-j="'+j+'"><span class="k" aria-hidden="true">'+(j+1)+'</span><span>'+esc(o.join(" "))+'</span></button>').join("")+'</div>';
    $("xBody").querySelectorAll(".opt").forEach(b=>b.onclick=()=>{const ch=e.opts[+b.dataset.j];const ok=e.k.every((tok,j)=>tok.ans.some(a=>a.toLowerCase()===String(ch[j]).toLowerCase()));b2Answer(ok,ch.join(" "))});
    return}
  if(it.t==="mc"){
    $("xBody").innerHTML=head+'<p class="q">'+esc(it.q)+'</p>'+(it.s?'<p class="sentence">'+gapHTML(it.s)+'</p>':'')+'<div class="opts">'+shuffle(it.o.slice()).map((o,j)=>'<button type="button" class="opt" data-o="'+esc(o)+'"><span class="k" aria-hidden="true">'+(j+1)+'</span><span>'+esc(o)+'</span></button>').join("")+'</div>';
    $("xBody").querySelectorAll(".opt").forEach(b=>b.onclick=()=>b2Answer(b.dataset.o===it.a,b.dataset.o));
    return}
  const pool=shuffle(it.tiles.map(t=>({t})).concat((it.decoy||[]).map(t=>({t})))),chosen=[];
  $("xBody").innerHTML=head+'<p class="q">'+esc(it.q)+'</p><p class="sentence tlans"><span>'+esc(it.pre)+'</span> <span id="xA" class="tlA"></span><span>'+esc(it.post)+'</span></p><div class="tlpool" id="xP"></div><div class="actionbar"><button class="btn ghost" id="xU" type="button">Zurück</button><button class="btn" id="xG" type="button" disabled>Weiter</button></div>';
  const draw=()=>{$("xA").innerHTML=chosen.map((c,k)=>'<button type="button" class="tile on" data-k="'+k+'">'+esc(c.t)+'</button>').join(" ")||'<span class="sl">Wörter unten der Reihe nach antippen</span>';
    $("xP").innerHTML=pool.map((c,k)=>chosen.includes(c)?'<span class="tile ghosted">'+esc(c.t)+'</span>':'<button type="button" class="tile" data-p="'+k+'">'+esc(c.t)+'</button>').join("");$("xG").disabled=!chosen.length};
  draw();
  $("xBody").onclick=e=>{const p=e.target.closest(".tile[data-p]"),a=e.target.closest(".tile[data-k]");if(p){chosen.push(pool[+p.dataset.p]);draw()}else if(a){chosen.splice(+a.dataset.k,1);draw()}};
  $("xU").onclick=()=>{chosen.pop();draw()};
  $("xG").onclick=()=>{$("xBody").onclick=null;const mine=chosen.map(c=>c.t).join(" ");b2Answer(tilesOK(it,mine),mine)};
}
function b2Answer(ok,mine){E.res.push({ok,mine});E.i++;if(E.i<E.items.length)b2Show();else b2Result();window.scrollTo(0,0)}
function b2Result(){
  const secs=Math.round((Date.now()-E.t0)/1000),per={},cat={};
  E.items.forEach((it,i)=>{const r=E.res[i];const t=per[it.topic]||(per[it.topic]=[0,0]);t[1]++;if(r.ok)t[0]++;const c=TOPIC[it.topic].cat,cc=cat[c]||(cat[c]=[0,0]);cc[1]++;if(r.ok)cc[0]++});
  const right=E.res.filter(r=>r.ok).length,score=Math.round(100*right/E.items.length);
  const cp=c=>Math.round(100*cat[c][0]/cat[c][1]),min=Math.min(...Object.keys(cat).map(cp));
  const [lv,lvTxt]=levelOf(score,min),pass=score>=80&&min>=70;
  const hist=store.get(E.x.hist,[]);hist.push({d:new Date().toLocaleDateString("de-DE"),s:score,lv});store.set(E.x.hist,hist.slice(-20));
  const weakT=Object.keys(per).filter(k=>per[k][0]<per[k][1]).sort((a,b)=>per[a][0]/per[a][1]-per[b][0]/per[b][1]);
  const sol=it=>it.t==="kx"?esc(it.e.t).replace("___","<mark>"+esc(it.e.k.map(x=>x.ans[0]).join(" "))+"</mark>"):solHTML(it);
  const exOf=it=>it.t==="kx"?esc(it.e.ex):it.ex;
  $("xBody").innerHTML='<div class="fb '+(pass?"ok":"bad")+'"><div class="verdict">'+(pass?"Bestanden.":"Noch nicht bestanden.")+'</div><div class="sol">'+score+' % · '+lv+'</div><div>'+lvTxt+'</div><p class="note">'+right+' von '+E.items.length+' richtig · '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,"0")+' min</p></div>'+
   '<h2>Bereiche</h2><div class="bars">'+CATS.filter(c=>cat[c.id]).map(c=>{const p=cp(c.id);return'<div class="bar"><span>'+c.l+'</span><div class="track"><div class="fill" style="width:'+p+'%;background:'+(p>=85?"var(--ok)":p>=70?"var(--ink)":"var(--bad)")+'"></div></div><span class="v">'+p+' %</span></div>'}).join("")+'</div>'+
   (weakT.length?'<h2>Diese Themen solltest du üben</h2><div class="weakl">'+weakT.map(k=>'<button type="button" class="ttile" data-t="'+k+'"><span class="tn">'+TOPIC[k].l+'</span><span class="ts">'+per[k][0]+' von '+per[k][1]+' richtig · '+esc(TOPIC[k].sub)+'</span><span class="ta">Jetzt üben</span></button>').join("")+'</div>':'<p>Alles richtig. Stark!</p>')+
   (E.res.some(r=>!r.ok)?'<h2>Deine Fehler</h2><div>'+E.items.map((it,i)=>E.res[i].ok?"":'<div class="xe"><div class="note">'+TOPIC[it.topic].l+'</div><div class="sol" style="font-size:17px">'+sol(it)+'</div><div class="yours">Deine Antwort: <s>'+esc(E.res[i].mine)+'</s></div><p class="note">'+exOf(it)+'</p></div>').join("")+'</div>':'')+
   '<div class="actionbar"><button class="btn ghost" id="xBack" type="button">Übersicht</button><button class="btn" id="xAgain" type="button">Neuer Versuch</button></div>';
  $("xBody").querySelectorAll(".weakl .ttile").forEach(b=>b.onclick=()=>openSession(b.dataset.t));
  const k=E.kind;$("xAgain").onclick=()=>startExam(k);
  $("xBack").onclick=()=>{examIntro();window.scrollTo(0,0)};
  window.scrollTo(0,0);
}

