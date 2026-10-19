/* ===== settings & stats ===== */
const DEF={cases:{N:true,A:true,D:true,G:true},dets:{der:true,ein:true,null:true},ctx:{wohnen:true,uni:true,amt:true,job:true,text:true},showCase:true,showGender:true,traps:false,kmode:"tap",view:"heute",topic:null,goal:30,kursLv:"B2",hubLv:"",gramLv:"",theme:"light",speak:false,chSide:"all",chCats:[],chStar:false,chMode:"cloze",chView:"ueben"};
const saved=store.get("kt3-settings",{});
const st=Object.assign({},DEF,saved);["cases","dets","ctx"].forEach(k=>st[k]=Object.assign({},DEF[k],saved[k]||{}));
if(saved.mode&&!saved.kmode)st.kmode=saved.mode;
/* Version 6: hell als Standard, Kasus passt sich automatisch an */
if(!saved.v6){if(st.theme==="system")st.theme="light";if(st.kmode==="tap")st.kmode="auto";st.view="heute";st.v6=1;try{localStorage.setItem("kt3-settings",JSON.stringify(st))}catch(e){}}
const ERRL={Artikel:"Artikel / Possessiv",Adjektiv:"Adjektivendung",Nomen:"Nomen-Endung",Kasus:"Kasus erkennen",Pronomen:"Pronomen"};
let S=store.get("kt3-stats",null);
if(!S)S={n:0,ok:0,streak:0,best:0,err:{},cs:{N:[0,0],A:[0,0],D:[0,0],G:[0,0]},modes:{},days:{}};
S.topics=S.topics||{};
let SEEN=store.get("kt4-seen",{});
let STARS=store.get("kt4-stars",{});
const saveSt=()=>store.set("kt3-settings",st), saveS=()=>store.set("kt3-stats",S);
const dayKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function record(mode,ok,o){o=o||{};
  S.n++;if(ok){S.ok++;S.streak++;S.best=Math.max(S.best,S.streak)}else S.streak=0;
  const m=S.modes[mode]||(S.modes[mode]=[0,0]);m[1]++;if(ok)m[0]++;
  const tp=o.topic||(mode==="pron"?"pron":["tap","type","case","spot","speak","mine"].includes(mode)?"kasus":null);
  if(tp){const t=S.topics[tp]||(S.topics[tp]=[0,0]);t[1]++;if(ok)t[0]++}
  if(o.c){S.cs[o.c][1]++;if(ok)S.cs[o.c][0]++}
  (o.errs||[]).forEach(e=>S.err[e]=(S.err[e]||0)+1);
  const d=dayKey(new Date());S.days[d]=(S.days[d]||0)+1;
  saveS();renderToday();
  if(mode!=="g"&&mode!=="chunks"&&tp)adaptRecordSimple(tp,mode,ok);
  if(ROUND&&st.topic&&CUR==="ueben"&&mode!=="chunks")roundCount(o.item||null,ok);
}
function renderToday(){const n=S.days[dayKey(new Date())]||0,b=$("todayBar");$("todayTxt").textContent="Heute "+n+"/"+st.goal;b.style.width=Math.min(100,100*n/st.goal)+"%";b.classList.toggle("done",n>=st.goal);$("todayTxt").parentElement.title=n>=st.goal?"Tagesziel erreicht":"Noch "+(st.goal-n)+" Aufgaben bis zum Tagesziel"}
function dayStreak(){let n=0;const d=new Date();if(!S.days[dayKey(d)])d.setDate(d.getDate()-1);while(S.days[dayKey(d)]){n++;d.setDate(d.getDate()-1)}return n}
const acc=id=>{const t=S.topics[id];return t&&t[1]?t[0]/t[1]:null};

const applyTheme=()=>{const r=document.documentElement;if(st.theme==="system")r.removeAttribute("data-theme");else r.setAttribute("data-theme",st.theme)};
applyTheme();
