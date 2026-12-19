/* ---------- רמות: 10 דרגות לפי ההתקדמות, רצף ימים, עזרת מקלדת ---------- */
(function(){
const P=(a,b)=>b?Math.round(a/b*100):0;
const nav=document.querySelector('nav'),navHt=()=>nav.offsetHeight;
let chRead={};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* מסלול לימוד לפי תחום: פרק, מונחים, מעבדות, שאלות */
const TRACK=['id','st','cp','nw','mn'];
const TR_HE=['זהויות וממשל','אחסון','מחשוב','רשתות','ניטור וגיבוי'],TR_EN=['Identity and governance','Storage','Compute','Networking','Monitoring and backup'];
/* לכל מעבדה התחום שלה, לפי הסדר ב-LABS */
const LAB_DOM=['id','id','id','id','st','st','cp','cp','cp','cp','cp','nw','nw','nw','nw','mn','cp','st','cp','mn'];
const labDom=i=>LAB_DOM[i]||'mn';

/* המדדים */
function metrics(){
  try{chRead=JSON.parse(store('az104-chread')||'{}')}catch(e){chRead={}}
  const chN=document.querySelectorAll('#learn .chapter').length||5;
  const kwT=document.querySelectorAll('.kw').length,kwK=document.querySelectorAll('.kw.done').length;
  const ans=Object.keys(res).length,cor=Object.values(res).filter(v=>v===1).length;
  const sims=SIMS.map((x,k)=>simRes[k]||null);
  const exAt=x=>sims.filter(r=>r&&r.best>=x).length;
  const taken=sims.filter(Boolean).length;
  const lastAvg=Math.round(sims.reduce((a,r)=>a+(r?r.last:0),0)/SIMS.length);
  const doms=[...document.querySelectorAll('details.domain')];
  const dm=TRACK.map((g,k)=>{const d=doms[k];const qi=QS.map((q,i)=>EXAM_GROUP[q[0]]===g?i:-1).filter(i=>i>=0);
    const li=LABS.map((x,i)=>labDom(i)===g?i:-1).filter(i=>i>=0);
    return {g,ch:chRead[k]?1:0,kwT:d?d.querySelectorAll('.kw').length:0,kwK:d?d.querySelectorAll('.kw.done').length:0,
      li,labK:li.filter(i=>labs[i]).length,labT:li.length,qn:qi.length,qa:qi.filter(i=>res[i]!==undefined).length,qc:qi.filter(i=>res[i]===1).length}});
  return {ch:Object.keys(chRead).length,chN,kwp:P(kwK,kwT),kwK,kwT,labs:Object.values(labs).filter(Boolean).length,labN:LABS.length,
    ans,qn:QS.length,corp:P(cor,QS.length),acc:P(cor,ans),taken,exN:SIMS.length,exAt,lastAvg,dm,
    ready:P(Object.values(ready).filter(Boolean).length,CHECKLIST.length)};
}

/* דרישה: [עברית, אנגלית, ערך נוכחי, יעד, טקסט ערך, יעד לקפיצה] */
const R=(he,en,v,t,shown,go)=>({he,en,v,t,shown,go});
function reqs(m,lv){
  const ex=(n,x)=>R(n===m.exN?`כל ${n} המבחנים עם ${x}% ומעלה`:n===1?`מבחן אחד עם ${x}% ומעלה`:`${n} מבחנים עם ${x}% ומעלה`,n===m.exN?`All ${n} exams at ${x}% or more`:n===1?`1 exam at ${x}% or more`:`${n} exams at ${x}% or more`,m.exAt(x),n,`${m.exAt(x)}/${n}`,'simList');
  /* רמות 2 עד 6: תחום אחד בכל רמה. לומדים, מתרגלים במעבדה, ואז שאלות */
  if(lv>=2&&lv<=6){const k=lv-2,d=m.dm[k],qp=P(d.qc,d.qn),lb=d.labT===1?['המעבדה של התחום','The lab of this domain']:[`כל ${d.labT} המעבדות של התחום`,`All ${d.labT} labs of this domain`];
    return [R(`1. לקרוא את פרק ${k+1}`,`1. Read chapter ${k+1}`,d.ch,1,`${d.ch}/1`,'learn:'+k),
      R(`2. לסמן את כל ${d.kwT} המונחים של התחום`,`2. Tick all ${d.kwT} terms of this domain`,d.kwK,d.kwT,`${d.kwK}/${d.kwT}`,'kw:'+k),
      R('3. '+lb[0],'3. '+lb[1],d.labK,d.labT,`${d.labK}/${d.labT}`,'lab:'+k),
      R(`4. 70% מ-${d.qn} השאלות של התחום נכונות`,`4. 70% of the ${d.qn} questions of this domain right`,qp,70,`${qp}%`,'qs:'+k)]}
  switch(lv){
    /* אחרי כל התחומים: הכול ביחד, ואז מבחנים */
    case 7:return [R('כל המונחים, גם כלי העבודה','All terms, also the tools',m.kwK,m.kwT,`${m.kwK}/${m.kwT}`,'kw:5'),R(`כל ${m.qn} השאלות נענו`,`All ${m.qn} questions answered`,m.ans,m.qn,`${m.ans}/${m.qn}`,'qs'),R('75% מהשאלות נכונות','75% of questions right',m.corp,75,`${m.corp}%`,'qs'),ex(1,70),R('50% מרשימת המוכנות','50% of the readiness checklist',m.ready,50,`${m.ready}%`,'checklist')];
    case 8:return [ex(m.exN,70),R('80% מהשאלות נכונות','80% of questions right',m.corp,80,`${m.corp}%`,'qs'),R('80% מרשימת המוכנות','80% of the readiness checklist',m.ready,80,`${m.ready}%`,'checklist')];
    case 9:return [ex(m.exN,80),R('85% מהשאלות נכונות','85% of questions right',m.corp,85,`${m.corp}%`,'qs')];
    case 10:return [ex(m.exN,85),R('ממוצע הניסיון האחרון בכל המבחנים 85% ומעלה','Average of the last try in every exam 85% or more',m.lastAvg,85,`${m.lastAvg}%`,'simList'),R('90% מהשאלות נכונות','90% of questions right',m.corp,90,`${m.corp}%`,'qs'),R('כל רשימת המוכנות','The whole readiness checklist',m.ready,100,`${m.ready}%`,'checklist')];
  }
  return [];
}
const LV=[null,
  ['מתחיל','Beginner','פתחת את החוברת. מתחילים מהתחום הראשון: פרק 1, המונחים שלו, מעבדה ושאלות.','You opened the workbook. Start with the first domain: chapter 1, its terms, a lab and questions.'],
  ['תחום 1: זהויות וממשל','Domain 1: identity and governance','סיימת את התחום הראשון: למדת, תרגלת במעבדות וענית על השאלות. עכשיו אחסון.','You finished the first domain: you learned it, practiced it in labs and answered its questions. Next is storage.'],
  ['תחום 2: אחסון','Domain 2: storage','גם האחסון סגור, כולל המעבדות. עכשיו מחשוב.','Storage is done too, labs included. Next is compute.'],
  ['תחום 3: מחשוב','Domain 3: compute','המחשוב סגור, עם כל המעבדות שלו. עכשיו רשתות.','Compute is done, with all its labs. Next is networking.'],
  ['תחום 4: רשתות','Domain 4: networking','הרשתות סגורות, כולל המעבדות. נשאר תחום אחד.','Networking is done, labs included. One domain is left.'],
  ['תחום 5: ניטור וגיבוי','Domain 5: monitoring and backup','עברת את כל 5 התחומים: פרקים, מונחים, מעבדות ושאלות. עכשיו הכול ביחד.','You went through all 5 domains: chapters, terms, labs and questions. Now everything together.'],
  ['קרוב למבחן','Almost there','ענית על כל המאגר ועברת מבחן ראשון.','You answered the whole bank and passed a first exam.'],
  ['עובר את הסף','Passing','עברת את כל 5 המבחנים. אתה כבר בטווח של מעבר.','You passed all 5 exams. You are already in passing range.'],
  ['עובר בביטחון','Confident pass','80% ומעלה בכל המבחנים. יש לך מרווח מעל הסף.','80% or more in every exam. You have a margin above the bar.'],
  ['מוכן לגמרי: עובר את המבחן','Fully ready: you pass the exam','85% ומעלה בכל המבחנים, גם בניסיון האחרון, וכל החומר סגור. זה רף גבוה בהרבה מסף המעבר.','85% or more in every exam, also in the last try, and all material done. This bar is far above the pass mark.']];
const ok=r=>r.v>=r.t;
const frac=rs=>rs.length?rs.reduce((a,r)=>a+Math.min(1,r.t?r.v/r.t:1),0)/rs.length:1;
function levelOf(m){let lv=1;for(let k=2;k<=10;k++){if(reqs(m,k).every(ok))lv=k;else break}return lv}

/* רצף ימים */
let days=[];try{days=JSON.parse(store('az104-days')||'[]')}catch(e){}if(!Array.isArray(days))days=[];
function markDay(){const t=today();if(days[days.length-1]!==t){days.push(t);days=days.slice(-400);store('az104-days',JSON.stringify(days))}}
function streak(){if(!days.length)return 0;const set=new Set(days);const d=new Date();let n=0;
  const key=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  if(!set.has(key(d)))d.setDate(d.getDate()-1);
  while(set.has(key(d))){n++;d.setDate(d.getDate()-1)}return n}

/* כפתור רמה בניווט */
const nb=document.createElement('button');nb.type='button';nb.className='lvbtn';nb.id='lvBtn';
document.getElementById('themeBtn').before(nb);
/* פס רמה בכותרת */
const hs=document.createElement('button');hs.type='button';hs.className='lvstrip ux';hs.id='lvStrip';
document.querySelector('header .wrap h1').after(hs);
/* כרטיס רמה בפרק המוכנות */
const card=document.createElement('div');card.className='card ux lvcard';card.id='lvCard';
const mp=document.getElementById('myProgress');mp.before(card);
/* חלון הסולם */
const dlg=document.createElement('dialog');dlg.id='lvDlg';dlg.className='lvdlg ux';document.body.appendChild(dlg);
const help=document.createElement('dialog');help.id='keyDlg';help.className='lvdlg ux';document.body.appendChild(help);

function ring(lv,p,big){const r=big?34:15,c=2*Math.PI*r,s=big?84:38;
  return `<span class="lvring${big?' big':''} l${lv}"><svg viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s/2}" cy="${s/2}" r="${r}" class="rg"/><circle cx="${s/2}" cy="${s/2}" r="${r}" class="rf" style="stroke-dasharray:${c};stroke-dashoffset:${c*(1-p)}"/></svg><b>${lv}</b></span>`}
function reqList(rs,withGo){return `<ul class="lvreq">${rs.map(r=>`<li class="${ok(r)?'ok':''}"><span class="lvm">${ok(r)?'✓':'○'}</span><span class="lvt">${T(r.he,r.en)}</span><span class="lvv" dir="ltr">${r.shown}</span>${withGo&&!ok(r)?`<button type="button" class="lvgo" data-go="${r.go}">${T('לשם','Go')}</button>`:''}</li>`).join('')}</ul>`}
function toEl(e){if(!e)return;const d=e.closest('details');if(d&&!d.open)d.open=true;
  window.scrollTo({top:e.getBoundingClientRect().top+scrollY-navHt()-12,behavior:'smooth'});
  e.classList.remove('lvflash');void e.offsetWidth;e.classList.add('lvflash');setTimeout(()=>e.classList.remove('lvflash'),1600)}
function go(id){if(dlg.open)dlg.close();
  const [w,ks]=id.split(':'),k=+ks;
  if(ks===undefined){const e=document.getElementById(id);if(!e)return;const d=e.closest('details');if(d&&!d.open)d.open=true;
    return window.scrollTo({top:e.getBoundingClientRect().top+scrollY-navHt()-12,behavior:'smooth'})}
  if(w==='learn')return toEl(document.querySelectorAll('#learn .chapter')[k]);
  if(w==='kw'){const d=document.querySelectorAll('details.domain')[k];if(!d)return;d.open=true;return toEl(d.querySelector('.kw:not(.done)')||d)}
  if(w==='lab'){const all=document.querySelectorAll('#labList details.lab'),g=TRACK[k];
    const i=LABS.map((x,i)=>i).find(i=>labDom(i)===g&&!labs[i]);const e=all[i!==undefined?i:LAB_DOM.indexOf(g)];if(e){e.open=true;toEl(e)}return}
  if(w==='qs'){const g=TRACK[k],ds=DOMAIN_ORDER.filter(d=>EXAM_GROUP[d]===g);
    const left=d=>QS.some((q,i)=>q[0]===d&&res[i]===undefined),bad=d=>QS.some((q,i)=>q[0]===d&&res[i]===0);
    const d=ds.find(left)||ds.find(bad)||ds[0],sh=document.getElementById('qShow');
    document.getElementById('qDomain').value=d;document.getElementById('qType').value='';
    sh.value=left(d)?'new':bad(d)?'wrong':'';sh.dispatchEvent(new Event('change',{bubbles:true}));
    const t=document.getElementById('qDomain');return toEl(t.closest('.tools')||document.getElementById('qs'))}
}
/* תגית רמה על כל מעבדה ועל כל תחום מונחים, כדי לראות איפה זה בתוכנית */
const tag=k=>`<span class="lvtag ux">${T(`רמה ${k+2} · ${TR_HE[k]}`,`Level ${k+2} · ${TR_EN[k]}`)}</span>`;
document.querySelectorAll('#labList details.lab>summary').forEach((sm,i)=>sm.insertAdjacentHTML('beforeend',tag(TRACK.indexOf(labDom(i)))));
document.querySelectorAll('details.domain>summary').forEach((sm,k)=>{if(k<TRACK.length)sm.insertAdjacentHTML('beforeend',tag(k))});

let cur=0;
function render(){
  const m=metrics(),lv=levelOf(m),nx=lv<10?reqs(m,lv+1):[],p=lv<10?frac(nx):1,pp=Math.round(p*100),st=streak();
  cur=lv;const n=LV[lv];
  nb.innerHTML=`${ring(lv,p)}<span class="lvn">${T(n[0].split(':')[0],n[1].split(':')[0])}</span>`;
  nb.title=L(`רמה ${lv} מתוך 10: ${n[0]}`,`Level ${lv} of 10: ${n[1]}`);nb.setAttribute('aria-label',nb.title);
  hs.innerHTML=`${ring(lv,p)}<span class="lvh"><b>${T(`רמה ${lv} מתוך 10 · ${n[0]}`,`Level ${lv} of 10 · ${n[1]}`)}</b><span class="lvsub">${lv<10?T(`${pp}% בדרך לרמה ${lv+1}`,`${pp}% of the way to level ${lv+1}`):T('הגעת לרמה הגבוהה ביותר','You reached the top level')}${st?` · ${T(st===1?'🔥 יום אחד ברצף':`🔥 ${st} ימים ברצף`,`🔥 ${st}-day streak`)}`:''}</span></span><span class="lvsteps" aria-hidden="true">${Array.from({length:10},(x,k)=>`<i class="${k<lv?'on':''}"></i>`).join('')}</span>`;
  hs.title=L('פתח את סולם הרמות','Open the level ladder');
  const nextGo=nx.find(r=>!ok(r));
  card.innerHTML=`<div class="lvtop">${ring(lv,p,true)}<div class="lvinfo"><div class="lvk">${T(`רמה ${lv} מתוך 10`,`Level ${lv} of 10`)}</div><h3>${T(n[0],n[1])}</h3><p>${T(n[2],n[3])}</p>
    <div class="lvmeta">${T(`ימים שלמדת: ${days.length}`,`Days studied: ${days.length}`)} · ${T(`רצף: ${st}`,`Streak: ${st}`)}</div></div></div>
    ${lv<10?`<div class="lvnext"><div class="lvnh">${T(`כדי לעלות לרמה ${lv+1}, ${LV[lv+1][0]}:`,`To reach level ${lv+1}, ${LV[lv+1][1]}:`)} <b dir="ltr">${pp}%</b></div><span class="pbar"><i style="width:${pp}%"></i></span>${reqList(nx,true)}</div>`
      :`<p class="lvdone">${T('כל הדרישות של רמה 10 מתקיימות. תשמור על זה: עשה שוב מבחן אחד בשבוע עד יום המבחן.','Every level 10 requirement is met. Keep it up: retake one exam a week until exam day.')}</p>`}
    <div class="lvbtns">${nextGo?`<button type="button" class="lvgo main" data-go="${nextGo.go}">${T('למשימה הבאה','To the next task')}</button>`:''}<button type="button" class="lvopen">${T('כל 10 הרמות','All 10 levels')}</button></div>
    <p class="count">${T('הרמה מחושבת מהנתונים שבחוברת. בכל רמה צריך גם את כל הדרישות של הרמות שלפניה. זו תוכנית לימוד לפי תחום: ברמות 2 עד 6 כל רמה היא תחום אחד. קוראים את הפרק, מסמנים את המונחים, עושים את המעבדות של התחום ועונים על השאלות שלו. אחר כך הכול ביחד, ואז מבחנים. ברמה 10 צריך 85% בכל המבחנים, גם בניסיון האחרון. סף המעבר המשוער הוא 70%, אז זה מרווח גדול. אין כלי שמבטיח ציון, אבל ברמה הזו אתה מוכן.','The level comes from your data in the workbook. Each level also needs every requirement of the levels below it. This is a study plan by domain: in levels 2 to 6, each level is one domain. Read the chapter, tick the terms, do the labs of that domain and answer its questions. Then everything together, and then exams. Level 10 needs 85% in every exam, also in the last try. The estimated pass mark is 70%, so that is a big margin. No tool can promise a score, but at this level you are ready.')}</p>`;
  if(dlg.open)fillDlg(m,lv);
  checkUp(lv);
}
function fillDlg(m,lv){
  m=m||metrics();lv=lv||levelOf(m);
  dlg.innerHTML=`<div class="lvdh"><h3>${T('סולם הרמות','The level ladder')}</h3><button type="button" class="lvx" aria-label="${L('סגור','Close')}">✕</button></div>
  <ol class="lvlad">${LV.slice(1).map((n,k)=>{const l=k+1,rs=reqs(m,l),st=l<=lv?'done':l===lv+1?'next':'lock';
    return `<li class="${st}"><div class="lvrow">${ring(l,l<=lv?1:l===lv+1?frac(rs):0)}<div><b>${T(n[0],n[1])}</b><div class="count">${T(n[2],n[3])}</div></div><span class="lvst">${l<=lv?T('✓ הושג','✓ Reached'):l===lv+1?T('הבאה','Next'):'🔒'}</span></div>${rs.length&&l>lv?reqList(rs,l===lv+1):''}</li>`}).join('')}</ol>`;
}
function openDlg(){fillDlg();if(!dlg.open)dlg.showModal();const n=dlg.querySelector('li.next')||dlg.querySelector('li.done:last-of-type');if(n)n.scrollIntoView({block:'center'})}

/* עלייה ברמה: חגיגה קטנה */
let maxLv=+store('az104-lvmax')||0;
function checkUp(lv){
  if(!maxLv){maxLv=lv;store('az104-lvmax',lv);return}
  if(lv<=maxLv)return;maxLv=lv;store('az104-lvmax',lv);
  const n=LV[lv],t=document.createElement('div');t.className='lvtoast ux';t.setAttribute('role','status');
  const cols=['var(--accent)','var(--good)','var(--warn)','var(--bad)','#8250df'];
  t.innerHTML=`<div class="conf" aria-hidden="true">${Array.from({length:28},(x,k)=>`<i style="--x:${Math.round(Math.random()*100)}%;--d:${(Math.random()*.6).toFixed(2)}s;--r:${Math.round(Math.random()*360)}deg;background:${cols[k%cols.length]}"></i>`).join('')}</div>
    ${ring(lv,1,true)}<div><div class="lvk">${T('עלית רמה!','Level up!')}</div><b>${T(`רמה ${lv}: ${n[0]}`,`Level ${lv}: ${n[1]}`)}</b><div class="count">${T(n[2],n[3])}</div></div><button type="button" class="lvx" aria-label="${L('סגור','Close')}">✕</button>`;
  document.body.appendChild(t);
  const close=()=>{t.classList.add('out');setTimeout(()=>t.remove(),350)};
  t.querySelector('.lvx').addEventListener('click',close);t.addEventListener('click',e=>{if(!e.target.closest('.lvx')){close();openDlg()}});
  setTimeout(close,9000);
}

/* עזרת מקלדת */
function fillHelp(){
  const k=(key,he,en)=>`<tr><td><kbd>${key}</kbd></td><td>${T(he,en)}</td></tr>`;
  help.innerHTML=`<div class="lvdh"><h3>${T('קיצורי מקלדת','Keyboard shortcuts')}</h3><button type="button" class="lvx" aria-label="${L('סגור','Close')}">✕</button></div>
  <table class="keys"><tbody>${k('Ctrl+K','חיפוש בכל החוברת','Search the whole workbook')}${k('/','חיפוש מונח','Search a term')}${k('L','סולם הרמות','Level ladder')}${k('?','החלון הזה','This window')}${k('Esc','סגירת חלון','Close a window')}</tbody></table>
  <h4>${T('במבחן','In an exam')}</h4><table class="keys"><tbody>${k('1–9','בחירת תשובה','Choose an answer')}${k('← →','מעבר בין שאלות','Move between questions')}${k('M','סימון לבדיקה','Mark for review')}</tbody></table>`;
}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  const ex=document.getElementById('examMode');if(ex&&!ex.classList.contains('hide'))return;
  if(e.key==='/'){const s=document.getElementById('search');if(s){e.preventDefault();if(dlg.open)dlg.close();if(help.open)help.close();go('kw');setTimeout(()=>s.focus({preventScroll:true}),350)}}
  else if(e.key==='?'){e.preventDefault();fillHelp();if(!help.open)help.showModal()}
  else if((e.key==='l'||e.key==='L'||e.code==='KeyL')&&!help.open){e.preventDefault();if(dlg.open)dlg.close();else openDlg()}
});

/* אירועים */
[nb,hs].forEach(b=>b.addEventListener('click',openDlg));
card.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)return go(g.dataset.go);if(e.target.closest('.lvopen'))openDlg()});
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.lvx'))return dlg.close();const g=e.target.closest('[data-go]');if(g)go(g.dataset.go)});
help.addEventListener('click',e=>{if(e.target===help||e.target.closest('.lvx'))help.close()});
let rt=0;const sched=()=>{clearTimeout(rt);rt=setTimeout(render,80)};
const _ov=overall;overall=function(){_ov.apply(this,arguments);sched()};
document.addEventListener('change',e=>{if(!e.target.closest('#examMode'))markDay();sched()});
document.addEventListener('click',e=>{if(e.target.closest('.q>button:not(.aud),.chread'))markDay();if(e.target.closest('.chread,.q>button'))sched()});
document.getElementById('langBtn').addEventListener('click',()=>setTimeout(()=>{render();if(help.open)fillHelp()},0));
render();
window.lvNow=()=>{const m=metrics();return {level:levelOf(m),m}};
})();
