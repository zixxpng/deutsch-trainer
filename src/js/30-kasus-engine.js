/* ===== Kasus engine ===== */
const gi=(g,num)=>num==="p"?3:{m:0,f:1,n:2}[g];
function detParts(d,ci,g){
  if(d.id==="null")return null;
  if(d.full)return{parts:[{t:DER[ci][g],h:true}],end:"x"};
  if(d.fixed)return{parts:[{t:d.fixed}],end:""};
  const e=d.tab[ci][g];return{parts:[{t:d.stem},{t:e,h:true}],end:e};
}
function adjEnding(d,ci,g){
  if(d.grp==="der")return{e:weakEnd(ci,g),mode:"weak"};
  if(d.grp==="ein")return EIN[ci][g]===""?{e:STRONG[ci][g],mode:"leer"}:{e:weakEnd(ci,g),mode:"weak"};
  return{e:STRONG[ci][g],mode:"strong"};
}
function nounParts(n,ci,num,ae){
  if(n.adjN)return{opts:[[{t:n.w},{t:ae,h:true}]],why:"Adjektiv-Nomen: gleiche Endung wie ein Adjektiv an dieser Stelle → -"+ae};
  if(num==="p"){const b=n.pl;if(ci===2&&!/[ns]$/.test(b))return{opts:[[{t:b},{t:"n",h:true}]],why:"Dativ Plural → + n"};
    if(ci===2)return{opts:[[{t:b}]],why:"Dativ Plural, aber der Plural endet schon auf -"+b.slice(-1)+" → kein zusätzliches n"};
    return{opts:[[{t:b}]],why:"Plural, keine Extra-Endung"}}
  if(n.weak&&ci>0)return{opts:[[{t:n.w},{t:n.weak.slice(n.w.length),h:true}]],why:"n-Deklination: alle Fälle außer Nom. Sg. → -"+n.weak.slice(n.w.length)};
  if(n.weak)return{opts:[[{t:n.w}]],why:"n-Deklination, aber im Nom. Sg. ohne Endung"};
  if(ci===3&&n.g!=="f"&&n.gen)return{opts:n.gen.map(x=>[{t:n.w},{t:x.slice(n.w.length),h:true}]),why:"Genitiv m/n → + "+n.gen[0].slice(n.w.length)+(n.gen.length>1?" (auch: "+n.gen.slice(1).join(", ")+")":"")};
  return{opts:[[{t:n.w}]],why:"keine Änderung"};
}
const txt=p=>p.map(x=>x.t).join("");
const hl=p=>p.map(x=>x.h&&x.t?"<mark>"+x.t+"</mark>":x.t).join("");
function pickTemplate(allCases){
  let pool=T.filter(t=>(allCases||st.cases[t.c])&&st.ctx[t.x]&&t.d.some(k=>st.dets[DETS[k].grp]));
  if(!pool.length)pool=T.filter(t=>t.d.some(k=>st.dets[DETS[k].grp]));
  if(!pool.length)pool=T;
  if(st.traps&&Math.random()<.6){const tr=pool.filter(t=>t.c==="G"||t.n.some(k=>N[k].weak||N[k].adjN));if(tr.length)pool=tr}
  return rnd(pool);
}
function build(fixed,allCases){
  for(let tries=0;tries<300;tries++){
    const fr=fixed?fixed.fr:pickTemplate(allCases);
    const nk=fixed?fixed.nk:rnd(fr.n),n=N[nk];
    const nums=[...fr.num].filter(x=>x==="p"?!!(n.pl||n.adjN):!n.plOnly);
    if(!nums.length){if(fixed)return null;continue}
    const ci=CI[fr.c];
    const num=nums.length===2?(Math.random()<.4?"p":"s"):nums[0];
    const dets=fr.d.map(k=>DETS[k]).filter(d=>d&&(st.dets[d.grp]||tries>150)&&!(d.sg&&num==="p")&&!(d.pl&&num==="s")&&!(d.noGen&&ci===3)&&!(d.id==="null"&&num==="s"&&n.pl&&fr.d.length>1));
    if(!dets.length){if(fixed&&tries>40)return null;continue}
    const d=rnd(dets),g=gi(n.g,num);
    let adj=null;
    if(fr.a.length){const need=d.id==="null"&&!n.adjN;if(need||!fr.adjOpt||Math.random()<.6)adj=rnd(fr.a)}
    const ae=adjEnding(d,ci,g),dp=detParts(d,ci,g),np=nounParts(n,ci,num,ae.e);
    const ap=adj?[{t:STEM[adj]||adj},{t:ae.e,h:true}]:null;
    const opts=np.opts.map(nn=>{const arr=[];if(dp)arr.push(dp.parts);if(ap)arr.push(ap);arr.push(nn);return arr});
    return{fr,n,nk,ci,num,d,g,adj,ae,dp,np,ap,opts};
  }
  return build(null,true);
}
let queue=[];
function nextCur(allCases){
  queue.forEach(q=>q.wait--);
  const i=queue.findIndex(q=>q.wait<=0);
  if(i>=0){const q=queue.splice(i,1)[0];const c=build({fr:q.fr,nk:q.nk},allCases);if(c)return c}
  return build(null,allCases);
}
function requeue(c){if(!queue.some(q=>q.fr===c.fr&&q.nk===c.nk))queue.push({fr:c.fr,nk:c.nk,wait:3})}

/* ===== shared rendering ===== */
const verb=(t,num)=>t.replace(/\{([^|}]*)\|([^}]*)\}/g,(m,a,b)=>num==="p"?b:a);
const fillS=(cur,fill)=>verb(cur.fr.t,cur.num).replace("___",fill);
const lead=cur=>cur.fr.t.startsWith("___");
const capHTML=s=>s.replace(/^(<[^>]+>)*([a-zäöü])/,(m,a,b)=>(a||"")+b.toUpperCase());
function solution(cur){let s=cur.opts[0].map(hl).join(" ");if(lead(cur))s=capHTML(s);return fillS(cur,s)}
const gapS=cur=>fillS(cur,'<span class="gap">?</span>');
function metaHTML(cur,hideCase){
  const right=(!hideCase&&st.showCase)?CN[cur.ci]+" · "+esc(cur.fr.why):"Kasus selbst erkennen";
  return '<span>'+CTX[cur.fr.x]+'</span><span>'+right+'</span>';
}
function hintsHTML(cur,o){o=o||{};
  const h=[];
  if(!o.noWords){
    h.push(cur.d.id!=="null"?'<span class="hint">'+cur.d.label+'</span>':'<span class="hint soft">ohne Artikel</span>');
    if(cur.adj)h.push('<span class="hint">'+cur.adj+'</span>');
    h.push('<span class="hint">'+(cur.n.adjN?cur.n.disp:cur.n.w)+'</span>');
  }
  if(cur.num==="p"&&!cur.n.plOnly)h.push('<span class="hint soft">Plural</span>');
  if(st.showGender&&!cur.n.adjN&&!cur.n.plOnly)h.push('<span class="hint soft">'+{m:"der",f:"die",n:"das"}[cur.n.g]+" "+cur.n.w+'</span>');
  return '<div class="hints">'+h.join("")+'</div>';
}
function chainHTML(cur,wrong){
  wrong=wrong||new Set();
  const c=[];
  const nn=cur.n.adjN?cur.n.disp:({m:"der",f:"die",n:"das"}[cur.n.g]+" "+cur.n.w);
  const gname=cur.n.plOnly?"nur Plural":cur.n.adjN?"Adjektiv-Nomen":GN[{m:0,f:1,n:2}[cur.n.g]];
  c.push({k:"Nomen",v:nn+" · "+gname+(cur.num==="p"?" · Plural":" · Singular"),r:"Artikel"});
  c.push({k:"Kasus",v:esc(cur.fr.why)+" → <strong>"+CN[cur.ci]+"</strong>",r:"Kasus"});
  let a3;
  if(cur.d.id==="null")a3="kein Artikel → niemand zeigt das Signal";
  else if(cur.d.grp==="null")a3="„"+txt(cur.dp.parts)+"“ wirkt wie kein Artikel → das Adjektiv trägt das Signal";
  else if(cur.d.grp==="der")a3="„"+txt(cur.dp.parts)+"“ ist ein der-Wort und zeigt das Signal selbst";
  else if(cur.dp.end==="")a3="„"+txt(cur.dp.parts)+"“ ist hier <strong>nackt</strong> (kein Signal)";
  else a3="„"+txt(cur.dp.parts)+"“ zeigt das Signal -"+cur.dp.end;
  c.push({k:"Artikel",v:a3,r:"Artikel"});
  if(cur.adj){let a4;
    if(cur.ae.mode==="weak")a4="Signal steht im Artikel → "+(cur.ae.e==="e"?"Nom. Sg. / Akk. f-n Sg. → <mark>-e</mark>":"alle anderen Felder → <mark>-en</mark>");
    else if(cur.ae.mode==="leer")a4="Artikel nackt → Adjektiv übernimmt das Signal → <mark>-"+cur.ae.e+"</mark>";
    else a4=(cur.ci===3&&(cur.g===0||cur.g===2))?"Genitiv m/n ohne Artikel: Signal sitzt am Nomen (-s) → <mark>-en</mark>":"Adjektiv bekommt die Signal-Endung → <mark>-"+cur.ae.e+"</mark>";
    c.push({k:"Adjektiv",v:(STEM[cur.adj]?cur.adj+" → "+STEM[cur.adj]+"- · ":"")+a4,r:"Adjektiv"});
  }else c.push({k:"Adjektiv",v:"kein Adjektiv"});
  c.push({k:"Nomen-End.",v:cur.np.why,r:"Nomen"});
  let note="";
  if(cur.fr.con&&cur.d.id==="der"){const dw=txt(cur.dp.parts);if(cur.fr.con[dw])note='<p class="note">Gesprochen meist: <em>'+cur.fr.con[dw]+" "+cur.opts[0].slice(1).map(txt).join(" ")+'</em></p>'}
  return '<ol class="chain">'+c.map(x=>'<li class="'+(x.r&&wrong.has(x.r)?"err":"")+'"><span class="k">'+x.k+'</span><span>'+x.v+'</span></li>').join("")+'</ol>'+note;
}
const whyHTML=(cur,wrong,open)=>'<details class="why"'+(open?" open":"")+'><summary>Erklärung in 5 Schritten</summary>'+chainHTML(cur,wrong)+'</details>';
function showFB(cls,html,cardId){const f=$(cardId?cardId+"-fb":"fb");f.className="fb "+cls+" pop";f.innerHTML=html;f.hidden=false;
  requestAnimationFrame(()=>{const r=f.getBoundingClientRect();const limit=window.innerHeight-(document.body.classList.contains("kb")?40:130);if(r.top>limit*0.7)f.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"})})}
function setActions(html,cardId){$(cardId?cardId+"-act":"act").innerHTML=html}
function cardFrame(meta,body,cardId){
  const id=cardId||"card",c=$(id);c.onclick=null;c.classList.remove("pop");void c.offsetWidth;c.classList.add("pop");
  const pre=cardId?cardId+"-":"";
  c.innerHTML='<div class="meta">'+meta+'</div>'+body+'<div id="'+pre+'fb" role="status" aria-live="polite" hidden></div><div class="actionbar" id="'+pre+'act"></div>';
  setTimeout(()=>{const ae=document.activeElement;if(!ae||ae.tagName!=="INPUT")document.body.classList.remove("kb")},0);
}
const umlHTML=id=>'<div class="uml" data-for="'+id+'"><button type="button" tabindex="-1">ä</button><button type="button" tabindex="-1">ö</button><button type="button" tabindex="-1">ü</button><button type="button" tabindex="-1">ß</button></div>';
function wireUml(){document.querySelectorAll("#card .uml").forEach(u=>u.querySelectorAll("button").forEach(b=>{
  b.addEventListener("pointerdown",e=>e.preventDefault());
  b.addEventListener("click",()=>{const i=$(u.dataset.for);const s=i.selectionStart??i.value.length,e=i.selectionEnd??i.value.length;i.value=i.value.slice(0,s)+b.textContent+i.value.slice(e);i.focus();i.setSelectionRange(s+1,s+1)})}))}
const norm=s=>s.trim().replace(/[.,!?;:]+$/,"").replace(/\s+/g," ").toLowerCase();
function fillGap(s,a,hlOn){
  if(a==="–")return s.replace(/___ ?/,"");
  const parts=a.split(" … ");let r=s;parts.forEach(x=>r=r.replace("___",hlOn?"<mark>"+esc(x)+"</mark>":esc(x)));
  r=r.replace(/ ?___/g,"");
  return r.replace(/^(<mark>)?([a-zäöü])/,(m,p,c)=>(p||"")+c.toUpperCase());
}
const gapHTML=s=>s.replace(/___/g,'<span class="gap">?</span>');

/* ===== Kasus modes ===== */
const KMODES=[
 {id:"auto",l:"Automatisch",d:"Die Übungsform passt sich an: erst erkennen, dann Endungen, dann selbst schreiben."},
 {id:"tap",l:"Endungen",d:"Tippe für jedes Wort die richtige Endung an."},
 {id:"type",l:"Schreiben",d:"Schreib die ganze Wortgruppe."},
 {id:"case",l:"Kasus?",d:"Welcher Kasus gehört in die Lücke?"},
 {id:"spot",l:"Fehler finden",d:"Tippe das falsche Wort an oder bestätige den Satz."},
 {id:"speak",l:"Sprechen",d:"Sag den ganzen Satz laut, dann vergleiche."},
 {id:"mine",l:"Meine Fehler",d:"Sätze aus deinen eigenen Fehlerprotokollen."}
];
let cur=null,answered=false,M={},NEXT=()=>{};
const ADJE=["e","en","em","er","es"];
function slotsFor(c){
  const s=[];
  if(c.d.id!=="null"){
    if(c.d.full){const w=DER[c.ci][c.g];s.push({role:"Artikel",stem:"d",ans:[w.slice(1)],opts:["er","ie","as","en","em","es"]})}
    else if(c.d.fixed)s.push({fixed:c.d.fixed});
    else{const e=c.d.tab[c.ci][c.g];s.push({role:"Artikel",stem:c.d.stem,ans:[e||"–"],opts:c.d.grp==="ein"?["–"].concat(ADJE):ADJE})}
  }
  if(c.adj)s.push({role:"Adjektiv",stem:STEM[c.adj]||c.adj,ans:[c.ae.e],opts:ADJE});
  const n=c.n;
  if(n.adjN)s.push({role:"Nomen",stem:n.w,ans:[c.ae.e],opts:ADJE});
  else if(c.num==="p")s.push({role:"Nomen",stem:n.pl,ans:[(c.ci===2&&!/[ns]$/.test(n.pl))?"n":"–"],opts:["–","n"]});
  else{
    const ans=c.np.opts.map(o=>o.length>1?o[1].t:"–");
    const base=/e$/.test(n.w)?["–","n","s"]:["–","s","es","en"];
    const order=["–","n","en","s","es"];
    s.push({role:"Nomen",stem:n.w,ans,opts:order.filter(x=>base.includes(x)||ans.includes(x))});
  }
  return s;
}
function tapPhrase(){
  return M.slots.map((s,i)=>{
    let stem=s.fixed||s.stem;if(i===0&&lead(cur))stem=stem.charAt(0).toUpperCase()+stem.slice(1);
    if(s.fixed)return stem;
    const ch=M.choice[i];
    return stem+(ch==null?'<span class="sl">▢</span>':ch==="–"?"":"<b>"+ch+"</b>");
  }).join(" ");
}
function tapNew(){
  cur=nextCur();answered=false;M={slots:slotsFor(cur)};M.choice=M.slots.map(()=>null);
  const groups=M.slots.map((s,i)=>s.fixed?"":'<div class="slot"><div class="lab">'+s.role+' · <span>'+(i===0&&lead(cur)?s.stem.charAt(0).toUpperCase()+s.stem.slice(1):s.stem)+'…</span></div><div class="chips" data-s="'+i+'">'+s.opts.map(o=>'<button type="button" class="chip" data-e="'+o+'" aria-pressed="false">'+o+'</button>').join("")+'</div></div>').join("");
  cardFrame(metaHTML(cur),'<p class="sentence" id="snt">'+fillS(cur,tapPhrase())+'</p>'+hintsHTML(cur,{noWords:true})+'<div class="slots">'+groups+'</div>');
  setActions('<button class="btn" id="go" type="button" disabled>Prüfen</button>');
  $("card").querySelectorAll(".chips").forEach(g=>g.addEventListener("click",e=>{
    const b=e.target.closest(".chip");if(!b||answered)return;const i=+g.dataset.s;M.choice[i]=b.dataset.e;
    g.querySelectorAll(".chip").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));
    $("snt").innerHTML=fillS(cur,tapPhrase());
    $("go").disabled=M.slots.some((s,j)=>!s.fixed&&M.choice[j]==null);
  }));
  $("go").onclick=()=>answered?NEXT():tapCheck();
}
function tapCheck(){
  answered=true;const wrong=new Set();
  M.slots.forEach((s,i)=>{if(s.fixed)return;const ok=s.ans.includes(M.choice[i]);if(!ok)wrong.add(s.role);
    const g=$("card").querySelector('.chips[data-s="'+i+'"]');
    g.querySelectorAll(".chip").forEach(x=>{const e=x.dataset.e;x.setAttribute("aria-pressed","false");if(s.ans.includes(e))x.classList.add("right");else if(e===M.choice[i])x.classList.add("wrong");x.disabled=true})});
  const ok=!wrong.size;
  record("tap",ok,{c:cur.fr.c,errs:[...wrong]});if(!ok)requeue(cur);
  showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Richtig.":"Noch nicht. Fehler bei: "+[...wrong].join(", "))+'</div><div class="sol">'+solution(cur)+'</div>'+whyHTML(cur,wrong,!ok)+(ok?"":'<p class="note">Diese Kombination kommt gleich noch einmal.</p>'));
  $("go").textContent="Weiter";$("go").focus({preventScroll:true});
}
function typeNew(){
  cur=nextCur();answered=false;
  cardFrame(metaHTML(cur),'<p class="sentence">'+gapS(cur)+'</p>'+hintsHTML(cur)+
   '<form class="inrow" id="tf" autocomplete="off"><input class="inp" id="ti" aria-label="Deine Antwort" placeholder="ganze Wortgruppe" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="go"></form>'+umlHTML("ti"));
  setActions('<button class="btn keep" id="go" type="button">Prüfen</button>');
  wireUml();
  $("tf").addEventListener("submit",e=>{e.preventDefault();answered?NEXT():typeCheck()});
  $("go").onclick=()=>answered?NEXT():typeCheck();
  if(!TOUCH||M.kbOpen)$("ti").focus({preventScroll:true});
}
function typeCheck(){
  const raw=$("ti").value;if(!raw.trim())return;answered=true;M.kbOpen=document.activeElement===$("ti");
  const optsT=cur.opts.map(o=>o.map(txt).join(" "));
  const ok=optsT.some(o=>norm(o)===norm(raw));
  const roles=[];if(cur.dp)roles.push("Artikel");if(cur.ap)roles.push("Adjektiv");roles.push("Nomen");
  const wrong=new Set();
  if(!ok){const u=raw.trim().split(/\s+/),c=cur.opts[0].map(txt);
    if(u.length===c.length)c.forEach((t,i)=>{if(!cur.opts.map(o=>txt(o[i]).toLowerCase()).includes(u[i].toLowerCase().replace(/[.,!?]$/,"")))wrong.add(roles[i])});
    requeue(cur)}
  record("type",ok,{c:cur.fr.c,errs:[...wrong]});
  showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Richtig.":"Noch nicht.")+'</div><div class="sol">'+solution(cur)+'</div>'+(ok?"":'<div class="yours">Deine Antwort: <s>'+esc(raw)+'</s>'+(wrong.size?" · Fehler bei: "+[...wrong].join(", "):"")+'</div>')+whyHTML(cur,wrong,!ok));
  $("go").textContent="Weiter";
}
function caseNew(){
  cur=nextCur(true);answered=false;
  cardFrame('<span>'+CTX[cur.fr.x]+'</span><span>Welcher Kasus?</span>','<p class="sentence">'+gapS(cur)+'</p>'+hintsHTML(cur)+
   '<div class="opts cases">'+["N","A","D","G"].map(k=>'<button type="button" class="opt" data-k="'+k+'">'+CN[CI[k]]+'</button>').join("")+'</div>');
  setActions("");
  $("card").querySelector(".cases").addEventListener("click",e=>{const b=e.target.closest(".opt");if(!b||answered)return;answered=true;
    const ok=b.dataset.k===cur.fr.c;
    $("card").querySelectorAll(".cases .opt").forEach(x=>{x.disabled=true;if(x.dataset.k===cur.fr.c)x.classList.add("right");else if(x===b)x.classList.add("wrong")});
    record("case",ok,{c:cur.fr.c,errs:ok?[]:["Kasus"]});if(!ok)requeue(cur);
    showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Richtig: ":"Nein, das ist ")+CN[cur.ci]+'.</div><div>Auslöser: <strong>'+esc(cur.fr.why)+'</strong></div><div class="sol">'+solution(cur)+'</div>'+whyHTML(cur,new Set(),false));
    setActions('<button class="btn" id="go" type="button">Weiter</button>');$("go").onclick=()=>NEXT();
  });
}
function npTokens(c){
  const parts=c.opts[0],roles=[];if(c.dp)roles.push("Artikel");if(c.ap)roles.push("Adjektiv");roles.push("Nomen");
  const accepted=new Set(c.opts.map(o=>o.map(txt).join(" ").toLowerCase()));
  const n=c.n;
  return parts.map((p,i)=>{
    const w=txt(p),role=roles[i];let alts=[];
    if(role==="Artikel"){const safe=!n.adjN&&!n.weak&&!n.plOnly&&!(!c.adj&&n.pl===n.w)&&!c.d.fixed;
      if(safe)alts=c.d.full?["der","die","das","den","dem","des"]:(c.d.grp==="ein"?["","e","en","em","er","es"]:ADJE).map(e=>c.d.stem+e)}
    else if(role==="Adjektiv"){const s=STEM[c.adj]||c.adj;alts=ADJE.map(e=>s+e)}
    else{if(n.adjN)alts=ADJE.map(e=>n.w+e);
      else if(n.plOnly)alts=[];
      else if(c.num==="p"){if(!n.weak&&!/[ns]$/.test(n.pl))alts=[c.ci===2?n.pl:n.pl+"n"]}
      else if(n.weak)alts=[c.ci===0?n.weak:n.w];
      else if(n.g!=="f")alts=c.ci===3?[n.w]:[n.w+"s"]}
    alts=alts.filter(a=>a!==w&&a).filter(a=>{const ws=parts.map(txt);ws[i]=a;return!accepted.has(ws.join(" ").toLowerCase())});
    return{w,role,alts};
  });
}
function spotNew(){
  cur=nextCur();answered=false;
  const toks=npTokens(cur);let alt=-1,altW=null;
  if(Math.random()<.6){const cand=toks.map((t,i)=>t.alts.length?i:-1).filter(i=>i>=0);if(cand.length){alt=rnd(cand);altW=rnd(toks[alt].alts)}}
  M={toks,alt,altW};
  const words=toks.map((t,i)=>{let w=i===alt?altW:t.w;if(i===0&&lead(cur))w=w.charAt(0).toUpperCase()+w.slice(1);return'<button type="button" class="wbtn" data-i="'+i+'">'+esc(w)+'</button>'});
  cardFrame(metaHTML(cur),'<p class="sentence">'+fillS(cur,words.join(" "))+'</p><p class="prompt">Stimmt die markierte Wortgruppe? Wenn nicht: Tippe auf das falsche Wort.</p>'+
    '<div class="opts"><button type="button" class="opt allok" id="allok">Alles richtig</button></div>');
  setActions("");
  $("card").querySelectorAll(".wbtn").forEach(b=>b.addEventListener("click",()=>spotCheck(+b.dataset.i)));
  $("allok").onclick=()=>spotCheck(-1);
}
function spotCheck(i){
  if(answered)return;answered=true;
  const ok=i===M.alt;
  $("card").querySelectorAll(".wbtn").forEach(b=>{b.disabled=true;const j=+b.dataset.i;if(j===M.alt)b.classList.add(ok?"right":"wrong");else if(j===i)b.classList.add("wrong")});
  $("allok").disabled=true;if(M.alt<0)$("allok").classList.add(ok?"right":"wrong");else if(i<0)$("allok").classList.add("wrong");
  const errs=(!ok&&M.alt>=0)?[M.toks[M.alt].role]:[];
  record("spot",ok,{c:cur.fr.c,errs});if(!ok)requeue(cur);
  const what=M.alt>=0?'Falsch war <s>'+esc(M.altW)+'</s>, richtig ist <mark>'+esc(M.toks[M.alt].w)+'</mark> ('+M.toks[M.alt].role+').':'Der Satz war komplett richtig.';
  showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Gut gesehen.":"Nicht ganz.")+'</div><div>'+what+'</div><div class="sol">'+solution(cur)+'</div>'+whyHTML(cur,new Set(errs),!ok));
  setActions('<button class="btn" id="go" type="button">Weiter</button>');$("go").onclick=()=>NEXT();
}
function speakNew(){
  cur=nextCur();answered=false;
  cardFrame(metaHTML(cur),'<p class="sentence">'+gapS(cur)+'</p>'+hintsHTML(cur)+'<p class="prompt">Sag den ganzen Satz laut, mit allen Endungen. Dann tippe auf „Lösung zeigen“.</p>');
  setActions('<button class="btn" id="go" type="button">Lösung zeigen</button>');
  $("go").onclick=()=>{
    showFB("neutral",'<div class="sol">'+solution(cur)+'</div>'+whyHTML(cur,new Set(),false));
    setActions('<button class="btn ghost" id="sNo" type="button">Fehler gemacht</button><button class="btn" id="sYes" type="button">Richtig gesagt</button>');
    $("sNo").onclick=()=>{record("speak",false,{c:cur.fr.c});requeue(cur);NEXT()};
    $("sYes").onclick=()=>{record("speak",true,{c:cur.fr.c});NEXT()};
  };
}
function pronNew(){
  const it=PR[deckNext("pron",PR.length)];answered=false;
  cardFrame('<span>Pronomen</span><span>'+esc(it[1])+'</span>','<p class="sentence">'+it[0].replace("___",'<span class="gap">?</span>')+'</p>'+
   '<div class="opts">'+shuffle(it[2].slice()).map((o,j)=>'<button type="button" class="opt" data-o="'+esc(o)+'"><span class="k" aria-hidden="true">'+(j+1)+'</span><span>'+esc(o)+'</span></button>').join("")+'</div>');
  setActions("");
  $("card").querySelector(".opts").addEventListener("click",e=>{const b=e.target.closest(".opt");if(!b||answered)return;answered=true;
    const ok=b.dataset.o===it[3];
    $("card").querySelectorAll(".opt").forEach(x=>{x.disabled=true;if(x.dataset.o===it[3])x.classList.add("right");else if(x===b)x.classList.add("wrong")});
    record("pron",ok,{errs:ok?[]:["Pronomen"]});
    showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Richtig.":"Noch nicht.")+'</div><div class="sol">'+it[0].replace("___","<mark>"+esc(it[3])+"</mark>")+'</div><div>'+esc(it[4])+'</div>');
    setActions('<button class="btn" id="go" type="button">Weiter</button>');$("go").onclick=()=>NEXT();
  });
}
function mineNew(){
  const it=MINE[deckNext("mine",MINE.length)];answered=false;
  const m=it[0].match(/\(([^)]*)\)\s*$/);const s=it[0].replace(/\s*\([^)]*\)\s*$/,"");
  cardFrame('<span>Meine Fehler</span><span>'+MINE.length+' Sätze</span>','<p class="sentence">'+esc(s).replace("___",'<span class="gap">?</span>')+'</p>'+(m?'<div class="hints"><span class="hint">'+esc(m[1])+'</span></div>':'')+
   '<form class="inrow" id="mf" autocomplete="off"><input class="inp" id="mi" aria-label="Lücke" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="go"></form>'+umlHTML("mi"));
  setActions('<button class="btn keep" id="go" type="button">Prüfen</button>');
  wireUml();
  const go=()=>{if(answered)return NEXT();const v=$("mi").value;if(!v.trim())return;answered=true;M.kbOpen=document.activeElement===$("mi");
    const ok=it[1].some(a=>norm(a)===norm(v));record("mine",ok);
    showFB(ok?"ok":"bad",'<div class="verdict">'+(ok?"Richtig.":"Noch nicht.")+'</div><div class="sol">'+esc(s).replace("___","<mark>"+esc(it[1][0])+"</mark>")+'</div>'+(ok?"":'<div class="yours">Deine Antwort: <s>'+esc(v)+'</s></div>')+'<div>'+esc(it[2])+'</div>');
    $("go").textContent="Weiter"};
  $("mf").addEventListener("submit",e=>{e.preventDefault();go()});
  $("go").onclick=go;
  if(!TOUCH||M.kbOpen)$("mi").focus({preventScroll:true});
}
/* Automatisch: Form nach Sicherheit wählen (Ziel: etwa 70 % richtig) */
function kasusAuto(){const R=getR("kasus"),c=[["case",caseNew],["tap",tapNew],["spot",spotNew],["type",typeNew]];
  let best=c[1],bd=9;c.forEach(x=>{const d=Math.abs(elo(R,LVBASE.G+KASUSOFF[x[0]])-TARGET)+Math.random()*.12;if(d<bd){bd=d;best=x}});best[1]()}
const KFN={auto:kasusAuto,tap:tapNew,type:typeNew,case:caseNew,spot:spotNew,speak:speakNew,mine:mineNew};

