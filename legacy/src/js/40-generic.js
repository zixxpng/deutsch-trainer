/* Teil-Übung aus dem Kurs: {tp, sub:[Generator-Indizes]} */
let SUB=null;
/* ===== generic items (all other topics) ===== */
function genItem(tp){
  const t=TOPIC[tp],recent=new Set(SEEN[tp]||[]);let it;
  const gens=(SUB&&SUB.tp===tp&&SUB.sub)?t.g.filter((g,i)=>SUB.sub.includes(i)):t.g;
  /* nicht wiederholen, was gerade dran war oder schon sicher sitzt und noch nicht fällig ist */
  const d=today();
  for(let k=0;k<25;k++){it=rnd(gens)();const e=IT[it.k];if(!recent.has(it.k)&&!(e&&e.b>=2&&e.due>d))break}
  const arr=SEEN[tp]||(SEEN[tp]=[]);arr.push(it.k);if(arr.length>120)arr.splice(0,arr.length-120);store.set("kt4-seen",SEEN);
  it.topic=tp;return it;
}
function topicMeta(it,extra){if(it.topic&&it.topic===st.topic&&!extra)return'<span></span><span></span>';const l=TOPIC[it.topic]?TOPIC[it.topic].l:it.c?(CHC[it.c.cat].s==="S"?"Sprechen · ":"Schreiben · ")+CHC[it.c.cat].l:"Redemittel";return'<span>'+esc(l)+'</span><span>'+(extra||"")+'</span>'}
function solHTML(it){
  if(it.t==="tl")return esc(it.pre)+" <mark>"+it.tiles.map(esc).join(" ")+"</mark>"+esc(it.post);
  if(it.full)return"<mark>"+esc(it.full)+"</mark>";
  if(!it.s)return"<mark>"+esc(it.a)+"</mark>";
  return fillGap(it.s,it.a,true);
}
function renderItem(it,host,onDone,next){
  host=host||"card";next=next||(()=>NEXT());
  if(st.speak&&host==="card"&&(it.t==="tl"||it.s))return renderSpeakItem(it,onDone);
  let done=false;const cid=host==="card"?null:host,pre=cid?cid+"-":"",H=$(host);
  const finish=(ok,mine,extra)=>{done=true;onDone(ok,mine);
    showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Richtig.":"Noch nicht.")+'</div><div class="sol">'+solHTML(it)+'</div>'+(extra||"")+'<div class="ex">'+it.ex+'</div>',cid);
    setActions('<button class="btn" id="'+pre+'go" type="button">Weiter</button>',cid);$(pre+"go").onclick=next;$(pre+"go").focus({preventScroll:true})};
  if(it.t==="mc"){
    cardFrame(topicMeta(it),'<p class="q">'+esc(it.q)+'</p>'+(it.s?'<p class="sentence">'+gapHTML(it.s)+'</p>':'')+
      '<div class="opts">'+shuffle(it.o.slice()).map((o,j)=>'<button type="button" class="opt" data-o="'+esc(o)+'"><span class="k" aria-hidden="true">'+(j+1)+'</span><span>'+esc(o)+'</span></button>').join("")+'</div>',cid);
    setActions("",cid);
    H.querySelector(".opts").addEventListener("click",e=>{const b=e.target.closest(".opt");if(!b||done)return;
      const ok=b.dataset.o===it.a;
      H.querySelectorAll(".opt").forEach(x=>{x.disabled=true;if(x.dataset.o===it.a)x.classList.add("right");else if(x===b)x.classList.add("wrong")});
      finish(ok,b.dataset.o);
    });
  } else {
    const pool=shuffle(it.tiles.map((t,i)=>({t,i})).concat((it.decoy||[]).map((t,i)=>({t,i:"d"+i}))));
    const chosen=[];
    cardFrame(topicMeta(it),'<p class="q">'+esc(it.q)+'</p><p class="sentence tlans"><span>'+esc(it.pre)+'</span> <span id="'+pre+'tlA" class="tlA"></span><span>'+esc(it.post)+'</span></p>'+
      '<div class="tlpool" id="'+pre+'tlP"></div>'+(it.decoy&&it.decoy.length?'<p class="note">Achtung: Nicht jedes Wort wird gebraucht.</p>':''),cid);
    setActions('<button class="btn ghost" id="'+pre+'undo" type="button">Zurück</button><button class="btn" id="'+pre+'go" type="button" disabled>Prüfen</button>',cid);
    const A=$(pre+"tlA"),P=$(pre+"tlP");
    const draw=()=>{
      A.innerHTML=chosen.map((c,k)=>'<button type="button" class="tile on" data-k="'+k+'">'+esc(c.t)+'</button>').join(" ")||'<span class="sl">Wörter unten der Reihe nach antippen</span>';
      P.innerHTML=pool.map((c,k)=>chosen.includes(c)?'<span class="tile ghosted">'+esc(c.t)+'</span>':'<button type="button" class="tile" data-p="'+k+'">'+esc(c.t)+'</button>').join("");
      $(pre+"go").disabled=!chosen.length;
    };
    draw();
    H.onclick=e=>{if(done)return;
      const p=e.target.closest(".tile[data-p]"),a=e.target.closest(".tile[data-k]");
      if(p){chosen.push(pool[+p.dataset.p]);draw()}else if(a){chosen.splice(+a.dataset.k,1);draw()}};
    $(pre+"undo").onclick=()=>{if(done)return;chosen.pop();draw()};
    $(pre+"go").onclick=()=>{if(done)return;
      const mine=chosen.map(c=>c.t).join(" "),ok=tilesOK(it,mine);
      A.innerHTML=chosen.map(c=>'<span class="tile '+(ok?"right":"wrong")+'">'+esc(c.t)+'</span>').join(" ");
      finish(ok,mine,ok?"":'<div class="yours">Deine Reihenfolge: <s>'+esc(mine)+'</s></div>');
    };
  }
}
const tilesOK=(it,mine)=>mine===it.tiles.join(" ")||(it.alts||[]).some(a=>a.join(" ")===mine);
function renderSpeakItem(it,onDone){
  answered=false;
  const prompt=it.t==="tl"?'<p class="sentence">'+esc(it.pre)+' <span class="gap">…</span>'+esc(it.post)+'</p><div class="hints">'+shuffle(it.tiles.slice()).map(x=>'<span class="hint">'+esc(x)+'</span>').join("")+'</div>':'<p class="sentence">'+gapHTML(it.s)+'</p>';
  cardFrame(topicMeta(it,"Laut-Modus"),'<p class="q">'+esc(it.q)+'</p>'+prompt+'<p class="prompt">Sag den ganzen Satz laut. Dann prüfe.</p>');
  setActions('<button class="btn" id="go" type="button">Lösung zeigen</button>');
  $("go").onclick=()=>{
    showFB("neutral",'<div class="sol">'+solHTML(it)+'</div><div class="ex">'+it.ex+'</div>');
    setActions('<button class="btn ghost" id="sNo" type="button">Fehler gemacht</button><button class="btn" id="sYes" type="button">Richtig gesagt</button>');
    $("sNo").onclick=()=>{onDone(false);NEXT()};$("sYes").onclick=()=>{onDone(true);NEXT()};
  };
}
const genericDone=it=>(ok,mode)=>{record("g",ok,{topic:it.topic,item:it});adaptRecord(it,mode||"mc",ok);if(!ok&&it.k)requeueG(it)};
let GQ=[];
function requeueG(it){GQ.push({it,wait:4})}
function genericNext(tp){
  GQ.forEach(q=>q.wait--);const i=GQ.findIndex(q=>q.wait<=0&&(!tp||q.it.topic===tp));
  let it=i>=0?GQ.splice(i,1)[0].it:null;
  /* fällige Wiederholungen einstreuen: jede dritte Aufgabe der Runde */
  if(!it&&ROUND&&ROUND.tp===tp&&ROUND.due.length&&ROUND.n%3===1)it=itemFromKey(ROUND.due.shift());
  if(!it)it=genItem(tp);
  renderAdaptive(it,genericDone(it),()=>NEXT());
}

