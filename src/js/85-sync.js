/* ===== Synchronisation über Geräte =====
   Als veröffentlichte Seite: Fortschritt liegt zusätzlich in einem privaten Dokument pro Person
   (data/users/<id>/progress), nur für diese Person lesbar. Die Seite rendert immer sofort aus dem
   Browser-Speicher; der Abgleich kommt dazu, sobald die Plattform antwortet. Als lokale Datei: nichts. */
const SYNC_KEYS=["kt3-stats","kt3-settings","kt4-stars","kt-exam-hist","kt4-b2-hist","kt5-c1-hist","kt6-rating","kt6-items","kt6-place","kt6-sz","kt6-read"];
const SYNC={ref:null,busy:false,again:false,timer:null,on:false};
const SET_SKIP=["view","topic"];
const pickSettings=()=>Object.fromEntries(Object.entries(st).filter(([k])=>!SET_SKIP.includes(k)));
const HIST_KEYS=["kt-exam-hist","kt4-b2-hist","kt5-c1-hist"];
/* Lernstand (Sicherheit pro Thema, Wiederholungsfächer ohne Satz-Kopien, Sprechen, Lesen) */
const itemsLite=()=>{const o={};Object.keys(IT).forEach(k=>{const e=Object.assign({},IT[k]);delete e.s;o[k]=e});return o};
const syncPayload=()=>{const hist={};HIST_KEYS.forEach(k=>hist[k]=store.get(k,[]));return{stats:JSON.stringify(S),settings:JSON.stringify(pickSettings()),stars:JSON.stringify(STARS),hist:JSON.stringify(hist),
  adapt:JSON.stringify({rt:RTG,pl:PL,pr:store.get("kt6-place-res",null),it:itemsLite()}),extra:JSON.stringify({sz:{done:SZS.done,lv:SZS.lv||[]},read:READ})}};
const payloadKey=p=>p.stats+"|"+p.settings+"|"+p.stars+"|"+p.hist+"|"+p.adapt+"|"+p.extra;
function mergeAdapt(r){
  const a=parse(r.adapt,null),x=parse(r.extra,null);
  if(a){
    Object.entries(a.rt||{}).forEach(([k,v])=>{if(!RTG[k]||(v&&v.n>RTG[k].n))RTG[k]=v});
    Object.entries(a.it||{}).forEach(([k,v])=>{const l=IT[k];if(!l||(v&&v.n>l.n)){const s=l&&l.s;IT[k]=Object.assign({},v);if(s&&v.b<3)IT[k].s=s}});
    if(!PL&&a.pl){PL=a.pl;syncSet("kt6-place",PL);if(a.pr)syncSet("kt6-place-res",a.pr)}
    syncSet("kt6-rating",RTG);syncSet("kt6-items",IT);
  }
  if(x){
    Object.entries((x.sz&&x.sz.done)||{}).forEach(([k,v])=>{if(!SZS.done[k]||(v&&v.n>SZS.done[k].n))SZS.done[k]=v});
    if(x.sz&&Array.isArray(x.sz.lv)&&x.sz.lv.length>(SZS.lv||[]).length)SZS.lv=x.sz.lv;
    Object.entries(x.read||{}).forEach(([k,v])=>{if(!READ[k])READ[k]=v});
    syncSet("kt6-sz",SZS);syncSet("kt6-read",READ);
  }
}
const syncSet=store.set;
SYNC.last=payloadKey(syncPayload());
/* Nur echte Änderungen zählen (ein Wechsel der Registerkarte nicht) */
store.set=(k,v)=>{syncSet(k,v);if(!SYNC_KEYS.includes(k))return;const key=payloadKey(syncPayload());if(key!==SYNC.last){SYNC.last=key;syncSet("kt-sync-mod",Date.now());syncSoon()}};
/* Statistik zusammenführen: immer den weiter fortgeschrittenen Wert behalten, nie doppelt zählen */
function mergeStats(a,b){
  const mx=(x,y)=>Math.max(x||0,y||0),pair=(x,y)=>(!x?y:!y?x:(y[1]>x[1]?y:x));
  const m={n:mx(a.n,b.n),ok:mx(a.ok,b.ok),best:mx(a.best,b.best),streak:(b.n>a.n?b:a).streak||0,err:{},cs:{},modes:{},days:{},topics:{}};
  ["err","days"].forEach(f=>new Set([...Object.keys(a[f]||{}),...Object.keys(b[f]||{})]).forEach(k=>m[f][k]=mx((a[f]||{})[k],(b[f]||{})[k])));
  ["cs","modes","topics"].forEach(f=>new Set([...Object.keys(a[f]||{}),...Object.keys(b[f]||{})]).forEach(k=>m[f][k]=pair((a[f]||{})[k],(b[f]||{})[k])));
  ["N","A","D","G"].forEach(k=>{if(!m.cs[k])m.cs[k]=[0,0]});
  return m;
}
const parse=(s,d)=>{try{return s?JSON.parse(s):d}catch(e){return d}};
async function syncPull(){
  if(!SYNC.ref)return;
  let snap;try{snap=await SYNC.ref.get()}catch(e){return}
  const localMod=store.get("kt-sync-mod",0),lastSync=store.get("kt-sync-at",0);
  if(!snap.exists){if(S.n||Object.keys(STARS).length)syncPush();return}
  const r=snap.data()||{};
  S=mergeStats(S,parse(r.stats,{}));syncSet("kt3-stats",S);mergeAdapt(r);
  if((r.at||0)>lastSync&&(r.at||0)>=localMod){
    const rs=parse(r.settings,null);if(rs){SET_SKIP.forEach(k=>delete rs[k]);Object.assign(st,rs);syncSet("kt3-settings",st)}
    STARS=parse(r.stars,STARS);syncSet("kt4-stars",STARS);
    const h=parse(r.hist,{});Object.entries(h).forEach(([k,v])=>{if(Array.isArray(v)&&v.length>=store.get(k,[]).length)syncSet(k,v)});
  }
  syncSet("kt-sync-at",r.at||Date.now());
  applyTheme();renderToday();refreshView();
  const now=syncPayload();SYNC.last=payloadKey(now);
  if(localMod>(r.at||0)||now.stats!==r.stats||now.adapt!==r.adapt||now.extra!==r.extra)syncPush();
}
function syncSoon(){if(!SYNC.ref)return;clearTimeout(SYNC.timer);SYNC.timer=setTimeout(syncPush,4000)}
async function syncPush(){
  if(!SYNC.ref)return;clearTimeout(SYNC.timer);
  if(SYNC.busy){SYNC.again=true;return}
  SYNC.busy=true;
  const at=Date.now(),p=syncPayload();
  try{await SYNC.ref.set(Object.assign({v:1,at},p));syncSet("kt-sync-at",at)}
  catch(e){if(e&&(e.code==="invalid_argument"||e.code==="revoked"||e.code==="not_granted"||e.code==="quota_exceeded")){SYNC.ref=null;SYNC.on=false}}
  SYNC.busy=false;if(SYNC.again){SYNC.again=false;syncPush()}
}
/* Nach einem Abgleich die aktuelle Ansicht neu zeichnen, ohne eine laufende Übung zu stören */
function refreshView(){
  if(CUR==="kurs"&&$("kursChap").hidden)renderKurs();
  if(CUR==="ueben"&&!$("hub").hidden)renderHub();
  if(CUR==="stats")renderStats();
  if(CUR==="heute")renderHeute();
  if(CUR==="sprechen"&&$("szPage").hidden)renderSprechen();
}
(async()=>{
  if(!window.claude||typeof window.claude.use!=="function")return;
  let db=null,user=null;
  try{[db,user]=await Promise.all([window.claude.use("db"),window.claude.use("user")])}catch(e){return}
  if(!db||!user)return;
  let id=null;try{id=await user.id()}catch(e){}
  if(!id)return;
  try{SYNC.ref=db.doc("data/users/"+id+"/progress")}catch(e){return}
  SYNC.on=true;
  await syncPull();
  if(CUR==="stats")renderStats();
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")syncPull();else if(SYNC.timer)syncPush()});
  window.addEventListener("pagehide",()=>{if(SYNC.timer)syncPush()});
})();
