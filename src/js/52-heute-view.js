/* ===== Heute: Tagesplan, Niveaus, Überblick ===== */
let PLAN=store.get("kt6-plan",{d:"",done:{}});
let READ=store.get("kt6-read",{});
function markPlan(k){const d=dayKey(new Date());if(PLAN.d!==d)PLAN={d,done:{}};if(!PLAN.done[k]){PLAN.done[k]=1;store.set("kt6-plan",PLAN)}}
const planDone=k=>PLAN.d===dayKey(new Date())&&!!PLAN.done[k];
const HFROM={view:"heute",label:"Heute"};

function curChapter(){
  const lv=st.kursLv==="C1"?"C1":"B2",K=KURS[lv];
  const c=(st.lastCh&&st.lastCh.startsWith(lv)&&K.ch.find(x=>chKey(lv,x.n)===st.lastCh))||K.ch.find(x=>chProgress(lv,x)<.85)||K.ch[0];
  return{lv,c,key:chKey(lv,c.n)};
}
function planItems(){
  const {lv,c,key}=curChapter(),items=[],due=dueCount();
  items.push(due?{k:"review",t:"Wiederholen",s:due+" Aufgabe"+(due>1?"n":"")+" fällig. Was du falsch hattest, kommt jetzt wieder, bevor du es vergisst.",go:()=>openSession("review",{from:HFROM})}
    :{k:"review",t:"Wiederholen",s:"Heute ist nichts fällig. Neue Wiederholungen entstehen beim Üben.",done:true});
  const tps=chTopics(c).filter(t=>TOPIC[t]);
  if(tps.length){const tp=tps.slice().sort((a,b)=>(tN(a)<10?-1:mastery(a))-(tN(b)<10?-1:mastery(b)))[0];
    items.push({k:"t:"+tp,t:"Grammatik: "+TOPIC[tp].l,s:"Kapitel "+c.n+" · "+levelWord(tp)+" · 10 Aufgaben",go:()=>openSession(tp,{from:HFROM})})}
  if(TOPIC["ws-"+key])items.push({k:"t:ws-"+key,t:"Wortschatz: Kapitel "+c.n,s:(VOC[key]||[]).length+" Wörter zum Thema „"+c.t+"“ · "+levelWord("ws-"+key),go:()=>openSession("ws-"+key,{from:HFROM})});
  const kd=KD[key];
  if(kd){const i=kd.m.findIndex((m,j)=>m.lesen&&!READ[key+"-"+j]);
    if(i>=0)items.push({k:"read:"+key+"-"+i,t:"Lesen: „"+kd.m[i].lesen.t+"“",s:"Kurzer Text mit "+kd.m[i].lesen.q.length+" Fragen aus Kapitel "+c.n,go:()=>{show("kurs",{keep:true});openChapter(lv,c.n,{read:i})}})}
  const sc=szRecommend()[0];
  if(sc)items.push({k:"sz",t:"Sprechen: "+sc.t,s:SZKIND[sc.typ]+" · "+SZTYPHELP[sc.typ],go:()=>openSz(sc.id,{from:HFROM})});
  const tf=tfToday();
  items.push({k:"tf",t:"Frage des Tages",s:tf[1],go:()=>{show("sprechen");const t=$("tfTxt");if(t){t.scrollIntoView({behavior:smooth(),block:"center"});t.focus({preventScroll:true})}}});
  items.forEach(x=>{if(planDone(x.k))x.done=true});
  return items;
}

/* Niveau pro Bereich */
const meanM=ids=>ids.length?ids.reduce((s,id)=>s+mastery(id),0)/ids.length:0;
function gramLevels(){
  const by=lv=>TOPICS.filter(t=>!t.hidden&&t.cat!=="wo"&&t.lv===lv).map(t=>t.id);
  const m={G:meanM(by("G")),B2:meanM(by("B2")),C1:meanM(by("C1"))};
  const n=TOPICS.reduce((s,t)=>s+tN(t.id),0);
  const est=n<25&&!PL?null:m.C1>=.7?"C1":m.C1>=.5&&m.B2>=.75?"B2+":m.B2>=.7?"B2":m.B2>=.5?"B1+":"B1";
  return{m,est,n};
}
function wsLevel(lv){const ks=KURS[lv].ch.map(c=>"ws-"+chKey(lv,c.n)).filter(k=>TOPIC[k]);return ks.length?ks.reduce((s,k)=>s+(tN(k)>=3?mastery(k):0),0)/ks.length:0}
function readStats(){const all=Object.keys(KD).reduce((s,k)=>s+KD[k].m.filter(m=>m.lesen).length,0),r=Object.values(READ),ok=r.reduce((s,x)=>s+x.ok,0),n=r.reduce((s,x)=>s+x.n,0);return{all,done:r.length,acc:n?ok/n:null}}

function renderHeute(){
  const h=new Date().getHours(),greet=h<11?"Guten Morgen":h<18?"Guten Tag":"Guten Abend";
  const today=S.days[dayKey(new Date())]||0,streak=dayStreak();
  const items=planItems(),nd=items.filter(x=>x.done).length;
  const G=gramLevels(),rs=readStats(),szN=Object.keys(SZS.done).length,lastLv=(SZS.lv||[]).slice(-1)[0];
  const {lv,c}=curChapter();
  const cheer=nd>=items.length?"Dein Plan für heute ist geschafft. Alles, was du jetzt noch machst, ist ein Bonus.":
    streak>=2?"Du bist seit "+streak+" Tagen dabei. Genau diese Regelmäßigkeit bringt dich weiter.":
    S.n?"Schön, dass du wieder da bist. Schon 20 Minuten am Tag machen einen Unterschied.":"Willkommen! Starte mit der Einstufung, dann passt sich alles an dein Niveau an.";
  const bar=(l,p,v,cls)=>'<div class="bar"><span>'+esc(l)+'</span><div class="track"><div class="fill'+(cls?" "+cls:"")+'" style="width:'+Math.round(100*p)+'%"></div></div><span class="v">'+v+'</span></div>';
  const weak=TOPICS.filter(t=>!t.hidden&&tN(t.id)>=6).sort((a,b)=>mastery(a.id)-mastery(b.id)).slice(0,3).filter(t=>mastery(t.id)<.7);
  $("v-heute").innerHTML=
   '<div class="pagehead"><h1 id="heuteTitle" tabindex="-1">'+greet+'</h1><p class="lede">'+cheer+'</p></div>'+
   (!PL&&S.n<40?'<button type="button" class="mixbtn" id="placeGo"><span><strong>Finde dein Niveau</strong><span class="sub">Einstufung mit 18 Aufgaben, etwa zehn Minuten. Danach passen sich Übungen und Plan an dich an.</span></span>'+ICON.arrow+'</button>':'')+
   '<section class="block" aria-labelledby="planH"><h2 id="planH">Dein Plan für heute <small>'+nd+' von '+items.length+'</small></h2>'+
    '<ol class="plan">'+items.map((x,i)=>'<li class="'+(x.done?"done":"")+'"><button type="button" data-plan="'+i+'"'+(x.go?"":" disabled")+'><span class="pcheck" aria-hidden="true"></span><span class="pt"><b>'+esc(x.t)+'</b><span>'+esc(x.s)+'</span></span>'+(x.go?ICON.arrow:"")+'</button><span class="sr-only">'+(x.done?"erledigt":"offen")+'</span></li>').join("")+'</ol>'+
    '<p class="note">Aktuelles Kapitel: '+lv+' · Kapitel '+c.n+', „'+esc(c.t)+'“. Der Plan richtet sich nach deinem Kurs und deinen Schwächen.</p></section>'+
   '<section class="block" aria-labelledby="lvH"><h2 id="lvH">Wo du stehst</h2>'+
    '<div class="areas">'+
     '<div class="area"><h3>Grammatik'+(G.est?' <span class="lvtag">≈ '+G.est+'</span>':'')+'</h3><div class="bars">'+bar("Basis",G.m.G,Math.round(100*G.m.G)+" %")+bar("B2",G.m.B2,Math.round(100*G.m.B2)+" %")+bar("C1",G.m.C1,Math.round(100*G.m.C1)+" %")+'</div>'+(G.est?'':'<p class="note">Noch zu wenig Daten. Die Einstufung oder ein paar Runden Üben reichen.</p>')+'</div>'+
     '<div class="area"><h3>Wortschatz</h3><div class="bars">'+bar("B2-Kapitel",wsLevel("B2"),Math.round(100*wsLevel("B2"))+" %")+bar("C1-Kapitel",wsLevel("C1"),Math.round(100*wsLevel("C1"))+" %")+'</div></div>'+
     '<div class="area"><h3>Lesen</h3><div class="bars">'+bar("Texte gelesen",rs.all?rs.done/rs.all:0,rs.done+" / "+rs.all)+bar("Fragen richtig",rs.acc||0,rs.acc==null?"–":Math.round(100*rs.acc)+" %")+'</div></div>'+
     '<div class="area"><h3>Sprechen und Schreiben'+(lastLv?' <span class="lvtag">≈ '+esc(lastLv[1])+'</span>':'')+'</h3><div class="bars">'+bar("Szenarien geübt",szN/SZ.length,szN+" / "+SZ.length)+'</div>'+(lastLv?'<p class="note">Niveau-Schätzung aus deinem letzten Feedback von Claude.</p>':'<p class="note">Nach dem ersten Feedback von Claude steht hier eine Niveau-Schätzung.</p>')+'</div>'+
    '</div>'+
    '<p class="note">Sicherheit heißt: wie wahrscheinlich du eine typische Aufgabe ohne Auswahl richtig schreibst. Sie steigt vor allem mit richtigen Antworten auf den schwierigen Stufen.</p>'+
   '</section>'+
   (weak.length?'<section class="block"><h2>Hier lohnt sich Üben am meisten</h2><div class="tgrid">'+weak.map(t=>'<button type="button" class="ttile" data-t="'+t.id+'"><span class="tn">'+esc(t.l)+'</span><span class="ts">'+esc(t.sub)+'</span><span class="foot">'+lvBadge(t.lv)+'<span class="acc low">'+levelWord(t.id)+'</span></span></button>').join("")+'</div></section>':'')+
   '<section class="block"><h2>Überblick</h2><div class="tiles"><div class="tile"><div class="n">'+today+'</div><div class="l">Aufgaben heute</div></div><div class="tile"><div class="n">'+streak+'</div><div class="l">Tage in Folge</div></div><div class="tile"><div class="n">'+S.n+'</div><div class="l">Aufgaben insgesamt</div></div><div class="tile"><div class="n">'+dueCount()+'</div><div class="l">zum Wiederholen</div></div></div>'+
    '<div class="gactions"><button type="button" class="btn inline ghost" id="toStats">Statistik und Einstellungen</button>'+(PL?'<button type="button" class="btn inline ghost" id="placeAgain">Einstufung wiederholen</button>':'')+'</div></section>';
  const H=$("v-heute");
  H.querySelectorAll("[data-plan]").forEach(b=>b.onclick=()=>{const x=items[+b.dataset.plan];if(x&&x.go)x.go()});
  H.querySelectorAll(".ttile").forEach(b=>b.onclick=()=>openSession(b.dataset.t,{from:HFROM}));
  if($("placeGo"))$("placeGo").onclick=()=>openSession("place",{from:HFROM});
  if($("placeAgain"))$("placeAgain").onclick=()=>openSession("place",{from:HFROM});
  $("toStats").onclick=()=>show("stats");
}
