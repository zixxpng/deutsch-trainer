/* ===== shared UI helpers ===== */
const ICON={
 arrow:'<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
 star:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>'
};
const LVNAME={G:"Basis",B2:"B2",C1:"C1"};
const lvBadge=lv=>lv?'<span class="lvl '+lv+'">'+LVNAME[lv]+'</span>':"";
function accHTML(id){
  const a=acc(id),n=(S.topics[id]||[0,0])[1];
  if(a==null)return'<span class="acc">neu</span>';
  const p=Math.round(a*100);
  return'<span class="acc '+(a>=.85?"good":a<.6?"low":"")+'" title="'+n+' Aufgaben, '+p+' % richtig"><i><b style="width:'+p+'%"></b></i>'+p+' %</span>';
}
/* Sicherheit statt reiner Trefferquote: berücksichtigt, wie schwer die gelösten Aufgaben waren */
function masteryHTML(id){
  const n=tN(id);if(n<5)return'<span class="acc">'+"neu"+'</span>';
  const p=Math.round(100*mastery(id));
  return'<span class="acc '+(p>=85?"good":p<50?"low":"")+'" title="Sicherheit '+p+' % nach '+n+' Aufgaben"><i><b style="width:'+p+'%"></b></i>'+p+' %</span>';
}
const starBtn=(i,label)=>'<button type="button" class="star" data-i="'+i+'" aria-pressed="'+(STARS[i]?"true":"false")+'" aria-label="'+(label||"Als Favorit markieren")+'">'+ICON.star+'</button>';
function toggleStar(i,btn){STARS[i]=!STARS[i];if(!STARS[i])delete STARS[i];store.set("kt4-stars",STARS);if(btn)btn.setAttribute("aria-pressed",STARS[i]?"true":"false")}
/* Fokus auf die Überschrift einer neuen Ansicht (Screenreader, Tastatur) */
function focusHead(id){const h=$(id);if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}}
const smooth=()=>matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
