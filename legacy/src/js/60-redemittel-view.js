/* ===== Chunks ===== */
const CHX=CH.map((c,i)=>{const m=c[1].match(/\[([^\]]+)\]/);const opts=m?m[1].split("|"):null;
  return{i,cat:c[0],side:CHC[c[0]].s,raw:c[1],text:c[1].replace(/\[([^|\]]+)[^\]]*\]/,"$1"),cl:opts?{a:opts[0],d:opts.slice(1),s:c[1].replace(/\[[^\]]+\]/,"___")}:null}});
const CHMODES=[{id:"cloze",l:"Ergänzen"},{id:"sit",l:"Was sagst du?"},{id:"func",l:"Wofür?"},{id:"build",l:"Satz bauen"},{id:"say",l:"Laut sagen"}];
function chPool(){return CHX.filter(c=>(st.chSide==="all"||c.side===st.chSide)&&(!st.chCats.length||st.chCats.includes(c.cat))&&(!st.chStar||STARS[c.i]))}
function renderChunkControls(){
  $("chSide").innerHTML=[["all","Alle"],["S","Sprechen"],["W","Schreiben"]].map(([k,l])=>'<button type="button" class="mode" data-side="'+k+'" aria-pressed="'+(st.chSide===k)+'">'+l+'</button>').join("")+
    '<button type="button" class="mode" id="chStarT" aria-pressed="'+st.chStar+'">Nur Favoriten</button>';
  const cats=Object.keys(CHC).filter(k=>st.chSide==="all"||CHC[k].s===st.chSide);
  const chips=['<button type="button" class="tog" data-cat="" aria-pressed="'+(!st.chCats.length)+'">Alle Funktionen</button>'].concat(cats.map(k=>'<button type="button" class="tog" data-cat="'+k+'" aria-pressed="'+st.chCats.includes(k)+'">'+esc(CHC[k].l)+'</button>'));
  const half=Math.ceil(chips.length/2);
  $("chCats").innerHTML='<div class="catrow">'+chips.slice(0,half).join("")+'</div><div class="catrow">'+chips.slice(half).join("")+'</div>';
  const sel=$("chCats").querySelector('.tog[aria-pressed="true"]:not([data-cat=""])');$("chCats").scrollLeft=sel?Math.max(0,sel.offsetLeft-$("chCats").offsetLeft-24):0;
  $("chModes").innerHTML=CHMODES.map(m=>'<button type="button" class="mode" data-cm="'+m.id+'" aria-pressed="'+(st.chMode===m.id)+'">'+m.l+'</button>').join("");
  document.querySelectorAll("#chSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.cv===st.chView?"true":"false"));
  $("chPractice").hidden=st.chView!=="ueben";$("chList").hidden=st.chView!=="liste";
  $("chCount").textContent=chPool().length+" Redemittel ausgewählt";
}
$("chSide").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.id==="chStarT")st.chStar=!st.chStar;else{st.chSide=b.dataset.side;st.chCats=st.chCats.filter(k=>st.chSide==="all"||CHC[k].s===st.chSide)}saveSt();renderChunkControls();chRefresh()});
$("chCats").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.cat;if(!k)st.chCats=[];else st.chCats=st.chCats.includes(k)?st.chCats.filter(x=>x!==k):st.chCats.concat([k]);saveSt();renderChunkControls();chRefresh()});
$("chModes").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.chMode=b.dataset.cm;saveSt();renderChunkControls();chNext()});
$("chSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.chView=b.dataset.cv;saveSt();renderChunkControls();chRefresh()});
function chRefresh(){if(st.chView==="liste")renderChunkList();else chNext()}
function chPickFrom(pool,key){const sig=key+"|"+st.chSide+"|"+st.chCats.join(",")+"|"+st.chStar+"|"+pool.length;return pool[deckNext("ch-"+sig,pool.length)]}
function chItem(){
  let pool=chPool();if(!pool.length)return null;
  const mode=st.chMode;
  if(mode==="cloze"){const p=pool.filter(c=>c.cl);if(!p.length)return{empty:"In dieser Auswahl gibt es keine Lückenübungen. Wähle mehr Themen."};const c=chPickFrom(p,"cl");
    return{t:"mc",topic:"chunks",q:"Ergänze die Wendung ("+CHC[c.cat].l+")",s:c.cl.s,o:opts(c.cl.a,c.cl.d),a:c.cl.a,ex:CHC[c.cat].l+": "+CHC[c.cat].d,c}}
  if(mode==="func"){const c=chPickFrom(pool,"fn"),side=c.side;const others=shuffle(Object.keys(CHC).filter(k=>CHC[k].s===side&&k!==c.cat)).slice(0,3);
    return{t:"mc",topic:"chunks",q:"Wofür benutzt man diese Wendung?",s:"„"+c.text+"“",o:opts(CHC[c.cat].l,others.map(k=>CHC[k].l)),a:CHC[c.cat].l,full:c.text,ex:CHC[c.cat].d,c}}
  if(mode==="sit"){const c=chPickFrom(pool,"st"),side=c.side;const cats=shuffle(Object.keys(CHC).filter(k=>CHC[k].s===side&&k!==c.cat)).slice(0,3);
    const dis=cats.map(k=>rnd(CHX.filter(x=>x.cat===k)).text);
    return{t:"mc",topic:"chunks",q:"Situation: "+CHC[c.cat].d,s:"Was passt am besten?",o:opts(c.text,dis),a:c.text,full:c.text,ex:"Kategorie: "+CHC[c.cat].l,c}}
  if(mode==="build"){const p=pool.filter(c=>{const n=c.text.replace(/…/g,"").trim().split(/\s+/).length;return n>=4&&n<=13});if(!p.length)return{empty:"Keine passenden Redemittel in dieser Auswahl."};const c=chPickFrom(p,"bd");
    const words=c.text.replace(/\s*…\s*$/,"").split(/\s+/);const tail=/…\s*$/.test(c.text)?" …":"";
    return{t:"tl",topic:"chunks",q:"Bau die Wendung ("+CHC[c.cat].l+")",pre:"",post:tail,tiles:words,decoy:[],ex:CHC[c.cat].d,c}}
  const c=chPickFrom(pool,"sy");return{t:"say",c};
}
function chNext(){
  if(st.chView!=="ueben")return;
  const it=chItem();
  if(!it||it.empty){cardFrame('<span>Redemittel</span><span></span>','<p class="note">'+(it&&it.empty||"Keine Redemittel in dieser Auswahl. Wähle andere Funktionen oder schalte „Nur Favoriten“ aus.")+'</p>',"chCard");return}
  if(it.t==="say"){
    const c=it.c,same=shuffle(CHX.filter(x=>x.cat===c.cat)).slice(0,3);
    cardFrame('<span>'+CHC[c.cat].l+'</span><span>Laut sagen</span>','<p class="q">'+esc(CHC[c.cat].d)+'</p><p class="sentence">Was sagst du? Sag einen passenden Satz laut.</p>',"chCard");
    setActions('<button class="btn" id="chCard-go" type="button">Beispiele zeigen</button>',"chCard");
    $("chCard-go").onclick=()=>{showFB("neutral",'<ul class="rules">'+same.map(x=>"<li>"+esc(x.text)+"</li>").join("")+'</ul>',"chCard");
      setActions('<button class="btn ghost" id="chNo" type="button">Fiel mir nichts ein</button><button class="btn" id="chYes" type="button">Hab’s gesagt</button>',"chCard");
      $("chNo").onclick=()=>{record("chunks",false,{topic:"chunks"});chNext()};$("chYes").onclick=()=>{record("chunks",true,{topic:"chunks"});chNext()}};
    return}
  renderItem(it,"chCard",ok=>{record("chunks",ok,{topic:"chunks"})},chNext);
  const host=$("chCard");
  // star button
  const slot=host.querySelector(".meta span:last-child");slot.innerHTML=starBtn(it.c.i,"Redemittel als Favorit markieren");
  slot.querySelector(".star").onclick=e=>toggleStar(it.c.i,e.currentTarget);
}
function renderChunkList(){
  const q=($("chSearch").value||"").toLowerCase();
  const pool=chPool().filter(c=>!q||c.text.toLowerCase().includes(q));
  const groups={};pool.forEach(c=>(groups[c.cat]=groups[c.cat]||[]).push(c));
  $("chListBody").innerHTML=Object.keys(groups).map(k=>'<details class="ref"'+(q||st.chCats.length?" open":"")+'><summary><span class="rt">'+esc(CHC[k].l)+'<small>'+(CHC[k].s==="S"?"Sprechen":"Schreiben")+' · '+groups[k].length+' Wendungen · '+esc(CHC[k].d)+'</small></span></summary><ul class="chl">'+
    groups[k].map(c=>'<li>'+starBtn(c.i)+'<span>'+(c.cl?esc(c.cl.s).replace("___","<b>"+esc(c.cl.a)+"</b>"):esc(c.text))+'</span></li>').join("")+'</ul></details>').join("")||'<p class="empty">Keine Redemittel gefunden. Andere Suche oder weniger Filter probieren.</p>';
}
$("chSearch").addEventListener("input",renderChunkList);
$("chListBody").addEventListener("click",e=>{const b=e.target.closest(".star");if(!b)return;toggleStar(+b.dataset.i,b);$("chCount").textContent=chPool().length+" Redemittel ausgewählt"});


$("chToSz").onclick=()=>show("sprechen");
