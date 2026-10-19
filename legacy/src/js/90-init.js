/* ===== Start ===== */
renderToday();
if(st.topic&&(st.topic==="mix"||TOPIC[st.topic])&&(!location.hash||location.hash==="#ueben")){st.view="ueben";openSession(st.topic)}
else{if(st.topic&&!TOPIC[st.topic]&&st.topic!=="mix"){st.topic=null;saveSt()}route(true)}
/* Nur zum Testen: ?debug in der Adresse */
if(/[?&]debug\b/.test(location.search))window.__DT={TOPICS,TOPIC,REF,REFI,KURS,VOC,CH,CHC,CHX,KD,SZ,SZI,genItem,modesFor,pickMode,mastery,getR,examPick,gcPick,openSession,openSz,show,analyze,BANKREG,get IT(){return IT},get RT(){return RTG},dueKeys,itemFromKey,next:()=>NEXT(),get ROUND(){return ROUND}};
