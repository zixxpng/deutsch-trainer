/* ===== Grammatik: Nachschlagen ===== */
/* Welche Kapitel verweisen auf eine Regel? */
const REFCH={};
Object.entries(KURS).forEach(([lv,K])=>K.ch.forEach(c=>c.g.forEach(g=>{(REFCH[g[1]]=REFCH[g[1]]||[]).push({lv,n:c.n,t:c.t})})));
const normQ=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function refHTML(r,open){
  const chs=(REFCH[r.id]||[]).filter((x,i,a)=>a.findIndex(y=>y.lv===x.lv&&y.n===x.n)===i);
  const topics=(r.t2||[]).filter(id=>TOPIC[id]);
  return'<details class="ref" id="ref-'+r.id+'"'+(open?" open":"")+'><summary><span class="rt">'+r.t+'<small>'+r.short+'</small></span>'+lvBadge(r.lv)+'</summary><div class="refbody">'+
   (r.ex?EX_(r.ex):"")+(r.body||"")+
   (chs.length?'<p class="src">Im Kurs: '+chs.map(x=>'<a href="#kurs-'+chKey(x.lv,x.n)+'" data-chap="'+x.lv+'|'+x.n+'">'+x.lv+' · Kapitel '+x.n+' ('+esc(x.t)+')</a>').join(", ")+'</p>':"")+
   (topics.length?'<div class="gactions">'+topics.map((id,i)=>'<button type="button" class="btn inline'+(i?" ghost":"")+'" data-topic="'+id+'">'+(topics.length>1?esc(TOPIC[id].l)+" üben":"Üben")+'</button>').join("")+'</div>':"")+
   '</div></details>';
}
function renderGram(openId){
  const q=normQ(($("gramSearch").value||"").trim());
  document.querySelectorAll("#gramLv button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lv===st.gramLv)));
  const hit=r=>(!st.gramLv||r.lv===st.gramLv)&&(!q||normQ(r.t+" "+r.kw+" "+r.short.replace(/<[^>]+>/g,"")).includes(q));
  const html=RGRP.map(([g,l])=>{const rs=REF.filter(r=>r.grp===g&&hit(r));return rs.length?'<section class="gsection" aria-label="'+l+'"><h2>'+l+'</h2>'+rs.map(r=>refHTML(r,r.id===openId||(q&&rs.length<=2))).join("")+'</section>':""}).join("");
  $("gramBody").innerHTML=html||'<p class="empty">Nichts gefunden zu „'+esc($("gramSearch").value)+'“. Versuch es mit einem anderen Stichwort, z. B. Passiv, Relativsatz oder indem.</p>';
}
function openRef(id){
  show("gram",{keep:true});$("gramSearch").value="";st.gramLv="";saveSt();renderGram(id);
  const el=$("ref-"+id);if(el){el.open=true;requestAnimationFrame(()=>{el.scrollIntoView({behavior:smooth(),block:"start"});el.querySelector("summary").focus({preventScroll:true})})}
}
$("gramSearch").addEventListener("input",()=>renderGram());
$("gramLv").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.gramLv=b.dataset.lv;saveSt();renderGram()});
$("gramBody").addEventListener("click",e=>{
  const t=e.target.closest("[data-topic]"),c=e.target.closest("[data-chap]");
  if(t)openSession(t.dataset.topic);
  if(c){e.preventDefault();const[lv,n]=c.dataset.chap.split("|");show("kurs",{keep:true});openChapter(lv,+n)}
});
