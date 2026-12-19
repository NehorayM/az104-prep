
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function load(k){try{return JSON.parse(store(k)||'{}')}catch(e){return {}}}
let LANG=store('az104-lang')==='en'?'en':'he';
const T=(h,e)=>`<span class="he">${h}</span><span class="en">${e===undefined||e===null||e===''?h:e}</span>`;
const L=(h,e)=>LANG==='en'?e:h;
const opt=(v,h,e)=>`<option value="${v}" data-he="${h}" data-en="${e}">${L(h,e)}</option>`;
const DOMAIN_EN={זהויות:'Identity',ממשל:'Governance',אחסון:'Storage',מחשוב:'Compute',רשתות:'Networking',ניטור:'Monitoring',גיבוי:'Backup'};
const hasHe=s=>/[֐-׿]/.test(s||'');

/* ---------- מילות מפתח ---------- */
let known=load('az104-known');
const total=DOMAINS.reduce((s,d)=>s+d.groups.reduce((a,g)=>a+g.items.length,0),0);
const host=document.getElementById('domains');
let starNo=0;
DOMAINS.forEach((d,di)=>{
  const de=DOM_EN[di];
  const det=document.createElement('details');det.className='domain';if(di===0)det.open=true;
  const n=d.groups.reduce((a,g)=>a+g.items.length,0);
  const ns=d.groups.reduce((a,g)=>a+g.items.filter(it=>STARS.has(it[0])).length,0);
  det.innerHTML=`<summary><span>${T(d.name,de.name)}</span><span class="w">${T(`${n} מונחים · ${ns} ★${ns?` (${starNo+1}–${starNo+ns})`:''} · ${d.w}`,`${n} terms · ${ns} ★${ns?` (${starNo+1}–${starNo+ns})`:''} · ${d.w.replace('כל התחומים','all domains')}`)}</span></summary>`;
  d.groups.forEach((g,gi)=>{
    const gEl=document.createElement('div');gEl.className='group';
    gEl.innerHTML=`<h3>${T(g.name,de.groups[gi])}</h3>`;
    g.items.forEach((it,ii)=>{
      const id=`${di}-${gi}-${ii}`;const st=STARS.has(it[0]);const x=TX[it[0]]||[];const nu=NUMS[it[0]];const fa=FACTS[it[0]];
      const aws=it[2]?(hasHe(it[2])?T(it[2],x[4]):it[2]):'';
      const row=document.createElement('div');row.className='kw'+(st?' starred':'');
      row.dataset.s=[it[0],it[1],it[2],x[0],x[1],x[2],x[4],...(nu||[]),...(fa?fa.h.concat(fa.e):[])].join(' ').toLowerCase();row.dataset.star=st?1:0;row.dataset.term=it[0];
      if(known[id])row.classList.add('done');
      row.innerHTML=`<input type="checkbox" data-aria-he="יודע" data-aria-en="I know this" aria-label="${L('יודע','I know this')}" ${known[id]?'checked':''}><div class="term">${st?`<span class="sn" dir="ltr">${++starNo}.</span>`:''}${it[0]}${st?'<span class="star">★</span>':''}${aws?`<span class="aws">AWS: ${aws}</span>`:''}</div><div class="desc"><span class="one">${T(it[1],x[0])}</span>${x[1]?`<div class="book">${T(x[1],x[2])}</div>`:''}${fa?`<div class="kfacts he"><b class="kh">מה צריך לדעת למבחן</b><ul>${fa.h.map(t=>`<li>${t}</li>`).join('')}</ul></div><div class="kfacts en"><b class="kh">What to know for the exam</b><ul>${fa.e.map(t=>`<li>${t}</li>`).join('')}</ul></div>`:''}${nu?`<span class="nums">${T('<b>מספרים לזכור:</b> '+nu[0],'<b>Numbers to remember:</b> '+nu[1])}</span>`:''}${it[3]?`<span class="tip">${T('מלכודת: '+it[3],'Exam trap: '+(x[3]||''))}</span>`:''}${fa&&fa.r&&fa.r.length?`<div class="rel">${T('קשור, להמשך הלמידה:','Related, to keep learning:')} ${fa.r.map(t=>`<a href="#kw" data-go="${t}">${t}</a>`).join('')}</div>`:''}</div>`;
      row.querySelector('input').addEventListener('change',e=>{known[id]=e.target.checked;row.classList.toggle('done',e.target.checked);store('az104-known',JSON.stringify(known));upd();filterKw()});
      gEl.appendChild(row);
    });
    det.appendChild(gEl);
  });
  host.appendChild(det);
});
const starTotal=document.querySelectorAll('.kw.starred').length;
function upd(){
  const k=document.querySelectorAll('.kw.done').length;const ks=document.querySelectorAll('.kw.starred.done').length;
  document.getElementById('count').innerHTML=T(`${k} מתוך ${total} מונחים סומנו · ${ks} מתוך ${starTotal} מונחי ★`,`${k} of ${total} terms checked · ${ks} of ${starTotal} ★ terms`);
  document.getElementById('bar').style.width=(k/total*100)+'%';overall();
}
upd();
function filterKw(){
  const q=document.getElementById('search').value.trim().toLowerCase();
  const os=document.getElementById('onlyStar').checked,ot=document.getElementById('onlyTodo').checked;
  document.querySelectorAll('details.domain').forEach(det=>{
    let any=false;det.querySelectorAll('.kw').forEach(r=>{const m=(!q||r.dataset.s.includes(q))&&(!os||r.dataset.star==='1')&&(!ot||!r.classList.contains('done'));r.classList.toggle('hide',!m);if(m)any=true});
    det.querySelectorAll('.group').forEach(g=>g.classList.toggle('hide',!g.querySelector('.kw:not(.hide)')));
    det.classList.toggle('hide',!any);if((q||os||ot)&&any)det.open=true;
  });
}
host.addEventListener('click',e=>{
  const a=e.target.closest('a[data-go]');if(!a)return;e.preventDefault();
  const r=[...host.querySelectorAll('.kw')].find(x=>x.dataset.term===a.dataset.go);if(!r)return;
  if(r.classList.contains('hide')){document.getElementById('search').value='';document.getElementById('onlyStar').checked=false;document.getElementById('onlyTodo').checked=false;filterKw()}
  r.closest('details').open=true;r.scrollIntoView({block:'center'});
  r.classList.remove('flash');void r.offsetWidth;r.classList.add('flash');
});
['search','onlyStar','onlyTodo'].forEach(id=>document.getElementById(id).addEventListener(id==='search'?'input':'change',filterKw));
const showBook=document.getElementById('showBook');
function bookMode(){host.classList.toggle('nobook',!showBook.checked);store('az104-book',showBook.checked?'1':'0')}
showBook.checked=store('az104-book')!=='0';showBook.addEventListener('change',bookMode);bookMode();

/* ---------- רשימת מוכנות ---------- */
let ready=load('az104-ready4');
const cl=document.getElementById('checklist');
CHECKLIST.forEach((t,i)=>{
  const l=document.createElement('label');l.innerHTML=`<input type="checkbox" ${ready[i]?'checked':''}><span>${T(t,CHECKLIST_EN[i])}</span>`;
  l.querySelector('input').addEventListener('change',e=>{ready[i]=e.target.checked;store('az104-ready4',JSON.stringify(ready))});
  cl.appendChild(l);
});

/* ---------- מעבדות ---------- */
let labs=load('az104-labs');
const ll=document.getElementById('labList');
function labCount(){const n=Object.values(labs).filter(Boolean).length;document.getElementById('labCount').innerHTML=T(`${n} מתוך ${LABS.length} מעבדות הושלמו`,`${n} of ${LABS.length} labs completed`);overall()}
/* מדריך מפורט למעבדה (LG בקבצי p4j_guide). בלי מדריך: רשימת הצעדים הקצרה */
const tv=v=>Array.isArray(v)?T(v[0],v[1]):`<span dir="ltr">${v}</span>`;
function lgHtml(i,Lb,E){
  const G=(typeof LG!=='undefined')&&LG[i];
  const short=`<ol>${Lb.s.map((x,k)=>`<li>${T(x,(E.s||[])[k])}</li>`).join('')}</ol>`;
  if(!G)return `<h4>${T('הצעדים','Steps')}</h4>${short}`;
  return `<details class="lgsum ux"><summary>${T('הצעדים בקצרה','The steps in short')}</summary>${short}</details>
  ${G.pre?`<div class="lgpre">${T(`<b>לפני שמתחילים:</b> ${G.pre[0]} המדריך מניח שהפורטל באנגלית, ולכן שמות המסכים והשדות באנגלית.`,`<b>Before you start:</b> ${G.pre[1]} The guide assumes the portal is in English.`)}</div>`:''}
  <h4>${T('המדריך המלא, צעד אחר צעד','The full guide, step by step')}</h4>
  <ol class="lgsteps">${G.st.map(s=>`<li class="lgst"><div class="lgh">${T(s.h[0],s.h[1])}</div>
    ${s.p?`<div class="lgpath" dir="ltr"><span class="lgpi">${T('איפה','Where')}</span> ${s.p}</div>`:''}
    ${s.f&&s.f.length?`<div class="tw"><table class="lgf"><thead><tr><th>${T('שדה','Field')}</th><th>${T('מה לרשום או לבחור','What to enter or pick')}</th><th>${T('למה','Why')}</th></tr></thead><tbody>${s.f.map(r=>`<tr><td${Array.isArray(r[0])?'':' dir="ltr"'}>${Array.isArray(r[0])?T(r[0][0],r[0][1]):r[0]}</td><td>${tv(r[1])}</td><td>${r[2]||r[3]?T(r[2],r[3]):''}</td></tr>`).join('')}</tbody></table></div>`:''}
    ${s.d?`<ul class="lgdo">${s.d.map(x=>`<li>${T(x[0],x[1])}</li>`).join('')}</ul>`:''}
    ${s.w?`<p class="lgwhy">${T(`<b>למה:</b> ${s.w[0]}`,`<b>Why:</b> ${s.w[1]}`)}</p>`:''}
    ${s.k?`<p class="lgok">${T(`<b>מה תראה:</b> ${s.k[0]}`,`<b>What you see:</b> ${s.k[1]}`)}</p>`:''}</li>`).join('')}</ol>`;
}
LABS.forEach((Lb,i)=>{
  const E=LABS_EN[i]||{};
  const d=document.createElement('details');d.className='lab';
  d.innerHTML=`<summary><input type="checkbox" data-aria-he="הושלמה" data-aria-en="Completed" aria-label="${L('הושלמה','Completed')}" ${labs[i]?'checked':''}><span>${T(`מעבדה ${i+1}: ${Lb.t}`,`Lab ${i+1}: ${E.t}`)}</span></summary><div class="body"><p>${T(`<b>המטרה:</b> ${Lb.g}`,`<b>Goal:</b> ${E.g}`)}</p>${lgHtml(i,Lb,E)}<h4>${T('מה לבדוק בסוף','What to verify')}</h4><ul>${Lb.c.map((x,k)=>`<li>${T(x,(E.c||[])[k])}</li>`).join('')}</ul><div class="note">${T(`<b>המלכודת שהמעבדה מלמדת:</b> ${Lb.x}`,`<b>The trap this lab teaches:</b> ${E.x}`)}</div><p class="count">${T('בסוף: מוחקים את קבוצת המשאבים של המעבדה.','When done: delete the lab\'s resource group.')}</p></div>`;
  const cb=d.querySelector('summary input');
  cb.addEventListener('click',e=>e.stopPropagation());
  cb.addEventListener('change',e=>{labs[i]=e.target.checked;store('az104-labs',JSON.stringify(labs));labCount()});
  ll.appendChild(d);
});
labCount();

/* ---------- שאלות ---------- */
const DOMAIN_ORDER=[`זהויות`,`ממשל`,`אחסון`,`מחשוב`,`רשתות`,`ניטור`,`גיבוי`];
const EXAM_GROUP={זהויות:'id',ממשל:'id',אחסון:'st',מחשוב:'cp',רשתות:'nw',ניטור:'mn',גיבוי:'mn'};
const GROUP_NAME={id:['זהויות וממשל','Identity & governance'],cp:['מחשוב','Compute'],st:['אחסון','Storage'],nw:['רשתות','Networking'],mn:['ניטור וגיבוי','Monitoring & backup']};
const qTypeOf=q=>{const x=q[5]||{};if(x.c)return'case';if(x.t==='yn'||x.t==='order'||x.t==='match')return x.t;return Array.isArray(q[3])?'multi':'single'};
const isRows=q=>{const t=(q[5]||{}).t;return t==='order'||t==='match'};
const qe=i=>QS_EN[i]||[];
let res=load('az104-qres');
const sel=document.getElementById('qDomain');sel.insertAdjacentHTML('beforeend',DOMAIN_ORDER.map(d=>opt(d,d,DOMAIN_EN[d])).join(''));
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const qh=document.getElementById('questions');
let mock=null,timerId=null;
const prevTag=i=>res[i]===undefined?'':res[i]?T(' · עניתי נכון',' · answered right'):T(' · טעיתי',' · got it wrong');
const metaLine=(q,num,tag,i,mockMode)=>`<div class="meta">${T(`שאלה ${num} · ${q[0]}`,`Question ${num} · ${DOMAIN_EN[q[0]]}`)}${tag}${mockMode?'':prevTag(i)}</div>`;

function correctSet(q){return new Set(Array.isArray(q[3])?q[3]:[q[3]])}
function buildRows(q,i,num,mockMode){
  const t=q[5].t,e=qe(i),el=document.createElement('div');el.className='q';el.dataset.i=i;
  const optsH=t==='order'?q[2].map((_,k)=>String(k+1)):q[5].o,optsE=t==='order'?optsH:(e[3]||optsH);
  const tag=`<span class="tag">${t==='order'?T('סידור','Ordering'):T('התאמה','Matching')}</span>`;
  const hint=t==='order'?`<p class="count">${T('לכל שלב, בחר את המיקום שלו ברצף.','For each step, choose its position in the sequence.')}</p>`:`<p class="count">${T('לכל שורה, בחר את ההתאמה. אפשר להשתמש באותה אפשרות יותר מפעם אחת, ולא חייבים להשתמש בכולן.','For each row, choose the match. An option can be used more than once, or not at all.')}</p>`;
  el.innerHTML=metaLine(q,num,tag,i,mockMode)+`<div class="qx">${T(q[1],e[0])}</div>${hint}`+shuffle(q[2].map((_,j)=>j)).map(j=>`<div class="row" data-j="${j}"><span>${T(q[2][j],(e[1]||[])[j])}</span><select data-aria-he="בחירה" data-aria-en="Choice" aria-label="${L('בחירה','Choice')}">${opt('','בחר','Choose')}${optsH.map((o,k)=>opt(k,o,optsE[k])).join('')}</select></div>`).join('')+(mockMode?'':`<button type="button">${T('בדיקה','Check')}</button>`)+`<div class="exp"></div>`;
  if(!mockMode)el.querySelector('button').addEventListener('click',()=>grade(el,q,i,true));
  return el;
}
function gradeRows(el,q,i,save){
  const t=q[5].t,e=qe(i),rows=[...el.querySelectorAll('.row')];
  const vals=rows.map(r=>r.querySelector('select').value);
  if(save&&vals.some(v=>v==='')){el.querySelector('.exp').innerHTML=T('השלם את כל השורות קודם.','Complete all rows first.');el.classList.add('shown');return null}
  if(el.dataset.done)return null;el.dataset.done=1;
  const optsH=t==='order'?q[2].map((_,k)=>String(k+1)):q[5].o,optsE=t==='order'?optsH:(e[3]||optsH);
  let ok=true;
  rows.forEach((r,n)=>{const j=+r.dataset.j,want=t==='order'?j:q[3][j],good=vals[n]!==''&&+vals[n]===want;if(!good)ok=false;
    r.classList.add(good?'right':'wrong');if(!good){const f=document.createElement('b');f.className='fix';f.innerHTML=T('נכון: '+optsH[want],'Correct: '+optsE[want]);r.appendChild(f)}});
  const blank=vals.every(v=>v==='');
  el.querySelector('.exp').innerHTML=`<b>${blank?T('לא נענתה.','Not answered.'):ok?T('נכון.','Correct.'):T('לא נכון.','Incorrect.')}</b> ${T(q[4],e[2])}`;el.classList.add('shown');
  el.querySelectorAll('select').forEach(x=>x.disabled=true);
  if(save){res[i]=ok?1:0;store('az104-qres',JSON.stringify(res));score()}
  return ok;
}
function buildQ(q,i,num,mockMode){
  if(isRows(q))return buildRows(q,i,num,mockMode);
  const t=qTypeOf(q),multi=t==='multi',e=qe(i);
  const order=t==='yn'?q[2].map((_,j)=>j):shuffle(q[2].map((_,j)=>j));
  const el=document.createElement('div');el.className='q';el.dataset.i=i;
  const tag=t==='multi'?`<span class="tag">${T('בחירה מרובה','Multiple answers')}</span>`:t==='yn'?`<span class="tag">${T('כן או לא','Yes or no')}</span>`:t==='case'?`<span class="tag">${T('תרחיש','Case study')}</span>`:'';
  const need=multi?`<p class="count">${T(`בחר ${q[3].length} תשובות.`,`Choose ${q[3].length} answers.`)}</p>`:'';
  el.innerHTML=metaLine(q,num,tag,i,mockMode)+`<div class="qx">${T(q[1],e[0])}</div>${need}`+order.map(j=>`<label><input type="${multi?'checkbox':'radio'}" name="q${i}" value="${j}"><span>${T(q[2][j],(e[1]||[])[j])}</span></label>`).join('')+(mockMode?'':`<button type="button">${T('בדיקה','Check')}</button>`)+`<div class="exp"></div>`;
  if(!mockMode)el.querySelector('button').addEventListener('click',()=>grade(el,q,i,true));
  return el;
}
function grade(el,q,i,save){
  if(isRows(q))return gradeRows(el,q,i,save);
  const e=qe(i);
  const chosen=[...el.querySelectorAll('input:checked')].map(x=>+x.value);
  if(!chosen.length&&save){el.querySelector('.exp').innerHTML=T('בחר תשובה קודם.','Choose an answer first.');el.classList.add('shown');return null}
  if(el.dataset.done)return null;el.dataset.done=1;
  const cs=correctSet(q);const ok=chosen.length===cs.size&&chosen.every(c=>cs.has(c));
  el.querySelectorAll('label').forEach(l=>{const v=+l.querySelector('input').value;if(cs.has(v))l.classList.add('right');else if(chosen.includes(v))l.classList.add('wrong')});
  el.querySelector('.exp').innerHTML=`<b>${!chosen.length?T('לא נענתה.','Not answered.'):ok?T('נכון.','Correct.'):T('לא נכון.','Incorrect.')}</b> ${T(q[4],e[2])}`;el.classList.add('shown');
  el.querySelectorAll('input').forEach(x=>x.disabled=true);
  if(save){res[i]=ok?1:0;store('az104-qres',JSON.stringify(res));score()}
  return ok;
}
function bars(rows){/* rows: [nameHe,nameEn,pct,label] → שורות של גרף עמודות עם קו 70% */
  return `<div class="bars">${rows.map(r=>`<div class="bar-row" title="${r[1]}: ${r[3]}"><span class="bl">${T(r[0],r[1])}</span><span class="bt"><i style="width:${Math.max(r[2],1)}%" class="${r[2]>=70?'ok':'low'}"></i><em style="inset-inline-start:70%"></em></span><span class="bv">${r[3]}</span></div>`).join('')}</div>`;
}
function score(){
  if(mock)return;
  const vals=Object.values(res);const r=vals.filter(v=>v===1).length;
  const by={};QS.forEach((q,i)=>{if(res[i]===undefined)return;const g=EXAM_GROUP[q[0]];by[g]=by[g]||[0,0];by[g][1]++;if(res[i])by[g][0]++});
  document.getElementById('score').innerHTML=T(`${vals.length} מתוך ${QS.length} נענו · ${r} נכונות${vals.length?` (${Math.round(r/vals.length*100)}%)`:''}`,`${vals.length} of ${QS.length} answered · ${r} correct${vals.length?` (${Math.round(r/vals.length*100)}%)`:''}`);
  const rows=Object.keys(GROUP_NAME).filter(g=>by[g]).map(g=>{const p=Math.round(by[g][0]/by[g][1]*100);return [GROUP_NAME[g][0],GROUP_NAME[g][1],p,`${p}%`]});
  document.getElementById('mockResult').innerHTML=rows.length?bars(rows):'';overall();
}
function caseCard(c){const d=document.createElement('div');d.className='case';d.dataset.case=c;const E=CASES_EN[c]||{};d.innerHTML=`<h3>${T(CASES[c].t,E.t)}</h3><div class="he">${CASES[c].h}</div><div class="en">${E.h||CASES[c].h}</div>`;return d}
const QPAGE=20;let qPage=0;
function qIds(){
  const dom=sel.value,ty=document.getElementById('qType').value,sh=document.getElementById('qShow').value;
  return QS.map((_,i)=>i).filter(i=>{const q=QS[i];if(dom&&q[0]!==dom)return false;if(ty&&qTypeOf(q)!==ty)return false;
    if(sh==='wrong'&&res[i]!==0)return false;if(sh==='new'&&res[i]!==undefined)return false;if(sh==='mark'&&!(window.qMarks&&window.qMarks[i]))return false;return true});
}
function pagerHtml(n,pages){
  const from=qPage*QPAGE+1,to=Math.min(n,(qPage+1)*QPAGE);
  const opts=Array.from({length:pages},(_,k)=>{const f=k*QPAGE+1,t=Math.min(n,(k+1)*QPAGE);return `<option value="${k}"${k===qPage?' selected':''}>${f}–${t}</option>`}).join('');
  return `<button type="button" data-pg="-1" ${qPage?'':'disabled'} data-aria-he="העמוד הקודם" data-aria-en="Previous page" aria-label="${L('העמוד הקודם','Previous page')}"><span class="pa">‹</span> ${T('הקודם','Previous')}</button>`+
    `<span class="pinfo">${T(`שאלות ${from}–${to} מתוך ${n}`,`Questions ${from}–${to} of ${n}`)}<span class="pgdone"></span></span>`+
    `<select data-pgsel data-aria-he="בחירת עמוד" data-aria-en="Choose page" aria-label="${L('בחירת עמוד','Choose page')}">${opts}</select>`+
    `<button type="button" data-pg="1" ${qPage<pages-1?'':'disabled'} data-aria-he="העמוד הבא" data-aria-en="Next page" aria-label="${L('העמוד הבא','Next page')}">${T('הבא','Next')} <span class="pa">›</span></button>`+
    `<form class="pjump"><input type="number" min="1" max="${QS.length}" inputmode="numeric" data-ph-he="שאלה מס׳" data-ph-en="Question no." placeholder="${L('שאלה מס׳','Question no.')}" data-aria-he="מעבר לשאלה לפי מספר" data-aria-en="Go to question number" aria-label="${L('מעבר לשאלה לפי מספר','Go to question number')}"><button type="submit">${T('מעבר','Go')}</button></form>`;
}
function renderList(keep){
  qh.innerHTML='';
  if(keep!==true)qPage=0;
  const ids=qIds(),n=ids.length,pages=Math.max(1,Math.ceil(n/QPAGE));qPage=Math.max(0,Math.min(qPage,pages-1));
  let lastCase=null;
  ids.slice(qPage*QPAGE,(qPage+1)*QPAGE).forEach(i=>{
    const q=QS[i],c=(q[5]||{}).c;if(c&&c!==lastCase)qh.appendChild(caseCard(c));lastCase=c||null;
    qh.appendChild(buildQ(q,i,i+1,false));
  });
  if(!n)qh.innerHTML=`<div class="card">${T('אין שאלות שמתאימות לסינון.','No questions match the filter.')}</div>`;
  ['qPagerTop','qPagerBot'].forEach(id=>{const p=document.getElementById(id);if(p){p.innerHTML=n>QPAGE?pagerHtml(n,pages):'';p.classList.toggle('hide',n<=QPAGE)}});
  score();
}
function qGoPage(k,scroll){
  const pages=Math.max(1,Math.ceil(qIds().length/QPAGE));if(k<0||k>=pages)return false;
  qPage=k;renderList(true);
  if(scroll!==false){const t=document.getElementById('qPagerTop'),sc=document.getElementById('scoreCard');const top=t.getBoundingClientRect().top+scrollY-(document.querySelector('nav').offsetHeight)-(sc?sc.offsetHeight+14:0)-8;window.scrollTo({top,behavior:'instant'})}
  return true;
}
window.qPageGo=d=>qGoPage(qPage+d);
window.qPageNow=()=>qPage;
window.qShowQ=i=>{if(mock)return;let ids=qIds();if(!ids.includes(i)){['qDomain','qType','qShow'].forEach(id=>document.getElementById(id).value='');ids=qIds()}const k=Math.floor(ids.indexOf(i)/QPAGE);if(k!==qPage||!qh.querySelector(`.q[data-i="${i}"]`))qGoPage(k,false)};
['qPagerTop','qPagerBot'].forEach(id=>{const p=document.getElementById(id);if(!p)return;
  p.addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(b&&!b.disabled)qGoPage(qPage+(+b.dataset.pg))});
  p.addEventListener('change',e=>{if(e.target.matches('[data-pgsel]'))qGoPage(+e.target.value)});
  p.addEventListener('submit',e=>{e.preventDefault();const v=+e.target.querySelector('input').value;if(!(v>=1&&v<=QS.length))return;window.qShowQ(v-1);
    const q=qh.querySelector(`.q[data-i="${v-1}"]`);if(q){const sc=document.getElementById('scoreCard');window.scrollTo({top:q.getBoundingClientRect().top+scrollY-document.querySelector('nav').offsetHeight-(sc?sc.offsetHeight+14:0)-8,behavior:'instant'});q.classList.add('flash');setTimeout(()=>q.classList.remove('flash'),1600)}})});
['qDomain','qType','qShow'].forEach(id=>document.getElementById(id).addEventListener('change',()=>renderList()));
document.getElementById('qReset').addEventListener('click',()=>{if(confirm(L('למחוק את כל התשובות השמורות?','Delete all saved answers?'))){res={};store('az104-qres','{}');renderList()}});

/* ---------- מבחן מדומה ---------- */
/* משקל לפי אמצע הטווח הרשמי, מנורמל. שאלות התרחיש והכן או לא נספרות בתוך המשקל של התחום שלהן. */
const MOCK_W={id:.243,cp:.243,st:.189,nw:.189,mn:.136};
function freshFirst(list){/* קודם שאלות שלא נענו, אחר כך שגויות, ובסוף כאלה שנענו נכון */
  const a=list.filter(i=>res[i]===undefined),b=list.filter(i=>res[i]===0),c=list.filter(i=>res[i]===1);
  return shuffle(a).concat(shuffle(b),shuffle(c));
}
function pickMock(){
  const idx=QS.map((_,i)=>i);
  const cases=[...new Set(QS.map(q=>(q[5]||{}).c).filter(Boolean))];
  const series=[...new Set(QS.map(q=>(q[5]||{}).s).filter(Boolean))];
  const c=cases[Math.floor(Math.random()*cases.length)],s=series[Math.floor(Math.random()*series.length)];
  const caseQ=idx.filter(i=>(QS[i][5]||{}).c===c),ynQ=idx.filter(i=>(QS[i][5]||{}).s===s);
  const pool=idx.filter(i=>{const x=QS[i][5]||{};return !x.c&&!x.s});
  const restN=50-caseQ.length-ynQ.length;
  const fixed={};caseQ.concat(ynQ).forEach(i=>{const g=EXAM_GROUP[QS[i][0]];fixed[g]=(fixed[g]||0)+1});
  const buckets={};pool.forEach(i=>{const g=EXAM_GROUP[QS[i][0]];(buckets[g]=buckets[g]||[]).push(i)});
  let picked=[];Object.keys(MOCK_W).forEach(g=>{const n=Math.max(0,Math.round(50*MOCK_W[g])-(fixed[g]||0));picked=picked.concat(freshFirst(buckets[g]||[]).slice(0,n))});
  const left=freshFirst(pool.filter(i=>!picked.includes(i)));while(picked.length<restN&&left.length)picked.push(left.shift());
  picked=shuffle(picked.slice(0,restN));
  return {singles:picked,yn:ynQ,cs:caseQ,c};
}
function startExam(p,sim){
  if(mock&&!mock.done&&!confirm(L('להתחיל מבחן חדש?','Start a new exam?')))return;
  mock={list:[],end:Date.now()+100*60*1000,sim};
  qh.innerHTML='';['qPagerTop','qPagerBot'].forEach(id=>document.getElementById(id).classList.add('hide'));let n=1;
  const intro=document.createElement('div');intro.className='note';
  intro.innerHTML=sim==null?T('<b>מבחן מדומה אקראי.</b> אין משוב עד הסוף, כמו במבחן. המבחן בוחר קודם שאלות שעוד לא ענית עליהן. התרחיש וסדרת הכן או לא מופיעים בסוף. לחץ על סיום המבחן כשתסיים, או חכה שהזמן ייגמר.','<b>Random mock exam.</b> No feedback until the end, like the real exam. It picks questions you have not answered yet first. The case study and the yes-or-no series come last. Click End exam when you finish, or wait for the time to run out.')
    :T(`<b>סימולציה ${sim+1} מתוך ${SIMS.length}.</b> ${p.all.length} שאלות קבועות, 100 דקות, בלי משוב עד הסוף. הסדר כמו במבחן: שאלות רגילות, סדרת כן או לא, ותרחיש בסוף. בסוף תקבל ציון, פירוט לפי תחום, והסבר לכל שאלה.`,`<b>Simulation ${sim+1} of ${SIMS.length}.</b> ${p.all.length} fixed questions, 100 minutes, no feedback until the end. The order is like the exam: regular questions, a yes-or-no series, and a case study at the end. At the end you get a score, a breakdown by domain, and an explanation for every question.`);
  qh.appendChild(intro);
  const add=i=>{const el=buildQ(QS[i],i,n++,true);qh.appendChild(el);mock.list.push([el,i,res[i]===undefined])};
  p.singles.forEach(add);p.yn.forEach(add);
  if(p.c){qh.appendChild(caseCard(p.c));p.cs.forEach(add)}
  document.getElementById('mockEnd').classList.remove('hide');document.getElementById('mockResult').innerHTML='';
  document.getElementById('examProg').classList.remove('hide');examProg();
  document.getElementById('score').innerHTML=sim==null?T(`מבחן מדומה: ${mock.list.length} שאלות`,`Mock exam: ${mock.list.length} questions`):T(`סימולציה ${sim+1}: ${mock.list.length} שאלות`,`Simulation ${sim+1}: ${mock.list.length} questions`);
  clearInterval(timerId);timerId=setInterval(tick,1000);tick();
  document.getElementById('qs').scrollIntoView();
}
document.getElementById('mockStart').addEventListener('click',()=>startExam(pickMock(),null));

/* ---------- סימולציות קבועות: כל השאלות מחולקות ל-5 מבחנים מאוזנים ---------- */
const SIMS=(()=>{
  const N=5,sims=[...Array(N)].map(()=>({singles:[],yn:[],cs:[],c:null,by:{}}));
  let seed=104;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const idx=QS.map((_,i)=>i),put=(k,i)=>{const g=EXAM_GROUP[QS[i][0]];sims[k].by[g]=(sims[k].by[g]||0)+1};
  const cases=[...new Set(QS.map(q=>(q[5]||{}).c).filter(Boolean))].sort();
  cases.forEach((c,k)=>{sims[k%N].c=c;sims[k%N].cs=idx.filter(i=>(QS[i][5]||{}).c===c);sims[k%N].cs.forEach(i=>put(k%N,i))});
  const series=[...new Set(QS.map(q=>(q[5]||{}).s).filter(Boolean))].sort();
  series.forEach((s,k)=>{const t=(k+1)%N;sims[t].yn=idx.filter(i=>(QS[i][5]||{}).s===s);sims[t].yn.forEach(i=>put(t,i))});
  const size=k=>sims[k].singles.length+sims[k].yn.length+sims[k].cs.length;
  const pool=idx.filter(i=>{const x=QS[i][5]||{};return !x.c&&!x.s});
  ['id','cp','st','nw','mn'].forEach(g=>{
    sh(pool.filter(i=>EXAM_GROUP[QS[i][0]]===g)).forEach(i=>{
      let best=0;for(let k=1;k<N;k++){const a=(sims[k].by[g]||0)-(sims[best].by[g]||0);if(a<0||(a===0&&size(k)<size(best)))best=k}
      sims[best].singles.push(i);put(best,i);
    });
  });
  sims.forEach(x=>{x.singles=sh(x.singles);x.all=x.singles.concat(x.yn,x.cs)});
  return sims;
})();
let simRes=load('az104-sims');
function renderSims(){
  const el=document.getElementById('simList');if(!el)return;
  el.innerHTML=SIMS.map((x,k)=>{const r=simRes[k];const best=r?r.best:null;
    return `<div class="sim"><div class="simh"><b>${T(`סימולציה ${k+1}`,`Simulation ${k+1}`)}</b><span class="count">${T(`${x.all.length} שאלות${x.c?' · תרחיש':''}${x.yn.length?' · כן או לא':''}`,`${x.all.length} questions${x.c?' · case study':''}${x.yn.length?' · yes or no':''}`)}</span></div>
    <div class="bt"><i style="width:${best||0}%" class="${best>=85?'':'low'}"></i><em style="inset-inline-start:85%"></em></div>
    <div class="count">${r?T(`הכי טוב: ${r.best}% · אחרון: ${r.last}% · ${r.n} ניסיונות`,`Best: ${r.best}% · Last: ${r.last}% · ${r.n} attempts`):T('עוד לא נעשה','Not taken yet')}</div>
    <button type="button" class="primary" data-sim="${k}">${r?T('שוב','Again'):T('התחל','Start')}</button></div>`}).join('');
  el.querySelectorAll('button[data-sim]').forEach(b=>b.addEventListener('click',()=>startExam(SIMS[+b.dataset.sim],+b.dataset.sim)));
}
function examProg(){
  if(!mock||mock.done)return;
  const a=mock.list.filter(([el])=>el.querySelector('input:checked')||[...el.querySelectorAll('select')].some(x=>x.value!=='')).length,N=mock.list.length;
  document.getElementById('examBar').style.width=(a/N*100)+'%';
  document.getElementById('examTxt').innerHTML=T(`ענית על ${a} מתוך ${N}`,`${a} of ${N} answered`);
}
qh.addEventListener('change',examProg);
function tick(){
  if(!mock||mock.done)return;const ms=mock.end-Date.now();
  if(ms<=0){endMock();return}
  const m=Math.floor(ms/60000),s=Math.floor(ms%60000/1000);
  document.getElementById('timer').innerHTML=T(`נשארו ${m}:${String(s).padStart(2,'0')}`,`${m}:${String(s).padStart(2,'0')} left`);
}
function endMock(){
  if(!mock||mock.done)return;clearInterval(timerId);
  let ok=0,nNew=0,okNew=0;const by={};
  mock.list.forEach(([el,i,isNew])=>{const r=grade(el,QS[i],i,false);if(r)ok++;if(isNew){nNew++;if(r)okNew++}res[i]=r?1:0;const g=EXAM_GROUP[QS[i][0]];by[g]=by[g]||[0,0];by[g][1]++;if(r)by[g][0]++});
  store('az104-qres',JSON.stringify(res));
  const N=mock.list.length,pct=Math.round(ok/N*100),pNew=nNew?Math.round(okNew/nNew*100):null;
  document.getElementById('timer').innerHTML='';document.getElementById('mockEnd').classList.add('hide');
  document.getElementById('score').innerHTML=T(`תוצאה: ${ok} מתוך ${N}, ${pct}%`,`Result: ${ok} of ${N}, ${pct}%`);
  const head=mock.sim!=null?`<h3>${T(`סימולציה ${mock.sim+1}: ${pct}%`,`Simulation ${mock.sim+1}: ${pct}%`)} ${pct>=85?T('· עברת את יעד המוכנות','· readiness target met'):pct>=70?T('· מעל הסף המשוער','· above the estimated pass line'):T('· מתחת לסף המשוער','· below the estimated pass line')}</h3><p class="count">${T('הסף המשוער לעבור הוא בערך 70%. היעד שלך הוא 85% ומעלה. הציון האמיתי במבחן משוקלל, ולכן זו רק הערכה.','The estimated pass line is about 70%. Your target is 85% or more. The real exam score is weighted, so this is only an estimate.')}</p>`:'';
  const verdict=pct>=85?T('מעולה. זה הרף שקבענו למוכנות.','Excellent. That is the readiness bar.'):pct>=70?T('קרוב. חזור על התחומים החלשים ונסה שוב.','Close. Review the weak domains and try again.'):T('עוד לא. חזור על מילות המפתח והמעבדות של התחומים החלשים.','Not yet. Go back to the keywords and labs of the weak domains.');
  const fresh=nNew===N?T(`כל ${N} השאלות היו חדשות לך, אז הציון הזה מודד ידע ולא זיכרון.`,`All ${N} questions were new to you, so this score measures knowledge, not memory.`):nNew?T(`${nNew} מתוך ${N} השאלות היו חדשות לך, ועליהן קיבלת ${pNew}%. זה המספר האמין יותר.`,`${nNew} of ${N} questions were new to you, and you scored ${pNew}% on them. That is the more reliable number.`):T('כל השאלות כבר היו מוכרות לך, אז הציון מודד בעיקר זיכרון. המדד האמיתי עכשיו הוא מבחן התרגול הרשמי.','You had seen all these questions before, so this score mostly measures memory. Your real benchmark now is the official practice assessment.');
  const rows=Object.keys(GROUP_NAME).filter(g=>by[g]).map(g=>{const p=Math.round(by[g][0]/by[g][1]*100);return [GROUP_NAME[g][0],GROUP_NAME[g][1],p,`${by[g][0]}/${by[g][1]}`]});
  document.getElementById('mockResult').innerHTML=`${head}${verdict}<br>${fresh}${bars(rows)}<button type="button" id="backList" class="ghost">${T('חזרה למאגר','Back to the question bank')}</button>`;
  document.getElementById('backList').addEventListener('click',()=>{mock=null;renderList();document.getElementById('qs').scrollIntoView()});
  qh.querySelectorAll('.q').forEach(e=>e.classList.add('shown'));
  if(mock.sim!=null){const k=mock.sim,o=simRes[k]||{best:0,n:0};simRes[k]={best:Math.max(o.best,pct),last:pct,n:o.n+1};store('az104-sims',JSON.stringify(simRes));renderSims()}
  document.getElementById('examProg').classList.add('hide');
  mock.done=true;overall();
}
document.getElementById('mockEnd').addEventListener('click',()=>{if(confirm(L('לסיים את המבחן ולקבל ציון?','End the exam and get your score?')))endMock()});
renderSims();renderList();

/* ---------- התקדמות כללית ---------- */
function overall(){
  if(!window.__ready)return;
  const ks=document.querySelectorAll('.kw.starred.done').length,k=document.querySelectorAll('.kw.done').length;
  const nl=Object.values(labs).filter(Boolean).length,na=Object.keys(res).length,nc=Object.values(res).filter(v=>v===1).length;
  const sd=Object.keys(simRes).length,sp=Object.values(simRes).filter(r=>r.best>=85).length;
  const P=(a,b)=>b?Math.round(a/b*100):0;
  const rows=[[`מונחי ★ שאני יודע`,`★ terms I know`,P(ks,starTotal),`${ks}/${starTotal}`],[`כל המונחים`,`All terms`,P(k,total),`${k}/${total}`],[`מעבדות`,`Labs`,P(nl,LABS.length),`${nl}/${LABS.length}`],[`שאלות שנענו`,`Questions answered`,P(na,QS.length),`${na}/${QS.length}`],[`שאלות נכונות`,`Questions right`,P(nc,QS.length),`${nc}/${QS.length}`],[`מבחנים שנעשו`,`Exams taken`,P(sd,SIMS.length),`${sd}/${SIMS.length}`],[`מבחנים עם 85% ומעלה`,`Exams at 85% or more`,P(sp,SIMS.length),`${sp}/${SIMS.length}`]];
  const all=Math.round((P(ks,starTotal)+P(nl,LABS.length)+P(nc,QS.length)+P(sp,SIMS.length))/4);
  const el=document.getElementById('myProgress');
  if(el)el.innerHTML=`<h3>${T(`ההתקדמות שלי: ${all}%`,`My progress: ${all}%`)}</h3><p class="count">${T('הציון הכללי הוא ממוצע של ארבעה: מונחי ★, מעבדות, שאלות נכונות, ומבחנים עם 85% ומעלה.','The overall score is the average of four: ★ terms, labs, questions right, and exams at 85% or more.')}</p><div class="bars prog">${rows.map(r=>`<div class="bar-row"><span>${T(r[0],r[1])}</span><span class="bt"><i style="width:${Math.max(r[2],1)}%"></i></span><span class="bv" dir="ltr">${r[3]}</span></div>`).join('')}</div>`;
  const nb=document.getElementById('navBar');if(nb){nb.style.width=all+'%';nb.parentElement.title=L(`התקדמות כללית: ${all}%`,`Overall progress: ${all}%`)}
}

/* ---------- שפה: החלפה בלי לאבד את המקום ---------- */
function pairOf(el){/* האיבר המקביל בשפה השנייה: לפי המיקום בין האחים עם אותה מחלקה */
  const cls=el.classList.contains('he')?'he':'en',oth=cls==='he'?'en':'he',p=el.parentElement;if(!p)return null;
  const mine=[...p.children].filter(c=>c.classList.contains(cls)),other=[...p.children].filter(c=>c.classList.contains(oth));
  return other[mine.indexOf(el)]||null;
}
function langRoot(el){let r=null;for(let p=el;p&&p!==document.body;p=p.parentElement){if(p.classList&&(p.classList.contains('he')||p.classList.contains('en')))r=p}return r}
function captureAnchor(){
  const navB=document.querySelector('nav').getBoundingClientRect().bottom,x=Math.round(innerWidth/2);
  for(let dy=12;dy<260;dy+=16){
    const y=navB+dy,el=document.elementFromPoint(x,y);if(!el||el===document.documentElement||el===document.body||el.closest('nav,.sticky-score'))continue;
    const R=langRoot(el);
    if(R){const path=[];for(let p=el;p!==R;p=p.parentElement)path.unshift([...p.parentElement.children].indexOf(p));const b=el.getBoundingClientRect();return {R,path,y,ratio:b.height?(y-b.top)/b.height:0}}
    const b=el.getBoundingClientRect();if(b.height<700)return {el,top:b.top};
  }
  return null;
}
function restoreAnchor(a){
  if(!a)return;let d=0;
  if(a.R){let n=pairOf(a.R);if(!n)return;for(const k of a.path){const c=n.children[k];if(!c)break;n=c}const b=n.getBoundingClientRect();d=b.top+a.ratio*b.height-a.y}
  else d=a.el.getBoundingClientRect().top-a.top;
  window.scrollBy({top:d,behavior:'instant'});
}
function applyLang(){
  const h=document.documentElement;h.lang=LANG;h.dir=LANG==='en'?'ltr':'rtl';
  document.title=L('חוברת AZ-104','AZ-104 workbook');
  document.querySelectorAll('option[data-en]').forEach(o=>o.textContent=o.dataset[LANG]);
  document.querySelectorAll('[data-aria-en]').forEach(o=>o.setAttribute('aria-label',o.dataset[LANG==='en'?'ariaEn':'ariaHe']));
  document.querySelectorAll('[data-ph-en]').forEach(o=>o.placeholder=LANG==='en'?o.dataset.phEn:o.dataset.phHe);
  document.getElementById('langBtn').textContent=LANG==='en'?'עברית':'English';
}
document.getElementById('langBtn').addEventListener('click',()=>{
  const a=captureAnchor();LANG=LANG==='en'?'he':'en';store('az104-lang',LANG);applyLang();restoreAnchor(a);
});
applyLang();
function navH(){document.documentElement.style.setProperty('--navh',document.querySelector('nav').offsetHeight+'px')}
navH();addEventListener('resize',navH);document.getElementById('langBtn').addEventListener('click',navH);
window.__ready=true;overall();
