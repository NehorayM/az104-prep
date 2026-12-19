/* ---------- עוד UX: חיפוש מהיר, סימון לחזרה, תחומים חלשים, יעד יומי, הגדרות ---------- */
(function(){
const nav=document.querySelector('nav'),navHt=()=>nav.offsetHeight;
const P=(a,b)=>b?Math.round(a/b*100):0;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const plain=h=>{const d=document.createElement('div');d.innerHTML=h;return (d.textContent||'').replace(/\s+/g,' ').trim()};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const langText=el=>{if(!el)return'';const c=el.cloneNode(true);c.querySelectorAll('button,.np,.dp,.sn,.star,.'+(LANG==='he'?'en':'he')).forEach(x=>x.remove());return c.textContent.replace(/\s+/g,' ').trim()};
function flash(el){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)}
function scrollToEl(el,extra){window.scrollTo({top:el.getBoundingClientRect().top+scrollY-navHt()-(extra||0)-10,behavior:'instant'})}
function goQ(i){if(window.qShowQ)window.qShowQ(i);const q=document.querySelector(`#questions .q[data-i="${i}"]`);if(!q)return;const sc=document.getElementById('scoreCard');scrollToEl(q,sc?sc.offsetHeight+14:0);flash(q)}

/* ---------- סימון שאלות לחזרה ---------- */
let marks={};try{marks=JSON.parse(store('az104-marks')||'{}')}catch(e){}
window.qMarks=marks;
function saveMarks(){store('az104-marks',JSON.stringify(marks));window.qMarks=marks;updMarkOpt()}
function bmBtn(q){
  if(q.querySelector('.bm'))return;const m=q.querySelector('.meta');if(!m)return;
  const b=document.createElement('button');b.type='button';b.className='bm';m.appendChild(b);paintBm(b,+q.dataset.i);
}
function paintBm(b,i){const on=!!marks[i];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.innerHTML=on?T('🔖 לחזרה','🔖 To review'):T('🔖 סמן לחזרה','🔖 Mark to review');
  b.title=on?L('לחץ כדי להסיר מהרשימה לחזרה','Click to remove from the review list'):L('שמור את השאלה לחזרה מאוחר יותר','Save this question to review later')}
function addBms(){if(typeof mock!=='undefined'&&mock)return;document.querySelectorAll('#questions .q[data-i]').forEach(bmBtn)}
document.getElementById('questions').addEventListener('click',e=>{const b=e.target.closest('.bm');if(!b)return;const i=+b.closest('.q').dataset.i;
  if(marks[i])delete marks[i];else marks[i]=1;saveMarks();paintBm(b,i)});
const qShow=document.getElementById('qShow');
function updMarkOpt(){const o=qShow.querySelector('option[value="mark"]');if(!o)return;const n=Object.keys(marks).length;
  o.dataset.he=`רק שסימנתי לחזרה (${n})`;o.dataset.en=`Only marked to review (${n})`;o.textContent=L(o.dataset.he,o.dataset.en)}
updMarkOpt();
window.qMarkSync=()=>{marks=window.qMarks||{};updMarkOpt();document.querySelectorAll('#questions .bm').forEach(b=>paintBm(b,+b.closest('.q').dataset.i))};
new MutationObserver(addBms).observe(document.getElementById('questions'),{childList:true});addBms();

/* ---------- יעד יומי ---------- */
let day={d:today(),ids:{}};try{const x=JSON.parse(store('az104-today')||'null');if(x&&x.d===today())day=x}catch(e){}
let goal=+store('az104-goal')||20;
let snap=JSON.stringify(res);
function count(i){if(day.d!==today())day={d:today(),ids:{}};const was=Object.keys(day.ids).length;day.ids[i]=1;store('az104-today',JSON.stringify(day));
  const now=Object.keys(day.ids).length;if(was<goal&&now>=goal)goalToast()}
function diffRes(){}
window.dayCount=i=>{count(i);sched()};
document.getElementById('questions').addEventListener('click',e=>{const b=e.target.closest('.q>button:not(.aud)');if(!b)return;const i=b.closest('.q').dataset.i;
  setTimeout(()=>{if(res[i]!==undefined)count(i);snap=JSON.stringify(res);sched()},30)});
function goalToast(){
  const t=document.createElement('div');t.className='lvtoast ux';t.setAttribute('role','status');
  t.innerHTML=`<span class="goalic" aria-hidden="true">🎯</span><div><div class="lvk">${T('היעד היומי הושג!','Daily goal reached!')}</div><b>${T(`ענית היום על ${goal} שאלות`,`You answered ${goal} questions today`)}</b></div><button type="button" class="lvx" aria-label="${L('סגור','Close')}">✕</button>`;
  document.body.appendChild(t);const close=()=>{t.classList.add('out');setTimeout(()=>t.remove(),350)};t.addEventListener('click',close);setTimeout(close,6000);
}

/* ---------- כרטיס: היום והתחומים שלך ---------- */
const card=document.createElement('div');card.className='card ux wkcard';card.id='wkCard';
const after=document.getElementById('lvCard')||document.getElementById('myProgress');after.after(card);
function doms(){
  return DOMAIN_ORDER.map(d=>{const ids=QS.map((q,i)=>q[0]===d?i:-1).filter(i=>i>=0);const a=ids.filter(i=>res[i]!==undefined),c=a.filter(i=>res[i]===1);
    return {d,n:ids.length,a:a.length,c:c.length,acc:P(c.length,a.length),cov:P(a.length,ids.length)}});
}
function weakest(ds){const ok=ds.filter(x=>x.a>=5);if(ok.length)return ok.slice().sort((x,y)=>x.acc-y.acc||x.cov-y.cov)[0];return ds.slice().sort((x,y)=>x.cov-y.cov)[0]}
function render(){
  if(day.d!==today())day={d:today(),ids:{}};
  const n=Object.keys(day.ids).length,gp=Math.min(100,P(n,goal)),ds=doms(),w=weakest(ds);
  const r=26,c=2*Math.PI*r;
  card.innerHTML=`<div class="wkgrid"><div class="goal">
    <span class="goalring${gp>=100?' done':''}"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="rg"/><circle cx="32" cy="32" r="${r}" class="rf" style="stroke-dasharray:${c};stroke-dashoffset:${c*(1-gp/100)}"/></svg><b dir="ltr">${n}/${goal}</b></span>
    <div><h3>${T('היעד היומי','Daily goal')}</h3><p class="count">${gp>=100?T('הושג. כל הכבוד.','Reached. Well done.'):T(`עוד ${goal-n} שאלות היום`,`${goal-n} more questions today`)}</p>
    <label class="count">${T('יעד:','Goal:')} <select class="goalsel" data-aria-he="יעד יומי" data-aria-en="Daily goal" aria-label="${L('יעד יומי','Daily goal')}">${[10,20,30,50,80].map(v=>`<option value="${v}"${v===goal?' selected':''}>${v}</option>`).join('')}</select> ${T('שאלות ביום','questions a day')}</label></div></div>
    <div class="wk"><h3>${T('התחומים שלך','Your domains')}</h3><p class="count">${T('אחוז הנכונות מתוך השאלות שענית בכל תחום. לחיצה על תחום פותחת את השאלות שלו.','Percent right of the questions you answered in each domain. Click a domain to open its questions.')}</p>
    <div class="wkrows">${ds.map(x=>`<button type="button" class="wkrow${w&&x.d===w.d?' weak':''}" data-dom="${esc(x.d)}"><span class="wkn">${T(x.d,DOMAIN_EN[x.d])}</span><span class="pbar ${x.a?(x.acc>=80?'good':x.acc<60?'low':''):''}"><i style="width:${x.a?x.acc:0}%"></i></span><b dir="ltr">${x.a?x.acc+'%':'–'}</b><span class="wka" dir="ltr">${x.a}/${x.n}</span></button>`).join('')}</div>
    ${w?`<button type="button" class="lvgo main wkgo" data-dom="${esc(w.d)}" data-wrong="${w.a>=5&&ds.some(x=>x.a)?1:0}">${w.a>=5?T(`תרגל את התחום החלש: ${w.d}`,`Practice your weakest domain: ${DOMAIN_EN[w.d]}`):T(`התחל תחום חדש: ${w.d}`,`Start a new domain: ${DOMAIN_EN[w.d]}`)}</button>`:''}</div></div>`;
}
card.addEventListener('change',e=>{if(e.target.matches('.goalsel')){goal=+e.target.value;store('az104-goal',goal);render()}});
card.addEventListener('click',e=>{const b=e.target.closest('[data-dom]');if(!b)return;
  document.getElementById('qDomain').value=b.dataset.dom;document.getElementById('qType').value='';
  qShow.value=b.dataset.wrong==='1'&&doms().find(x=>x.d===b.dataset.dom).a>doms().find(x=>x.d===b.dataset.dom).c?'wrong':'';
  qShow.dispatchEvent(new Event('change',{bubbles:true}));
  const t=document.getElementById('qDomain').closest('.tools')||document.getElementById('qs');scrollToEl(t)});

let rt=0;const sched=()=>{clearTimeout(rt);rt=setTimeout(()=>{diffRes();render()},90)};
const _ov=overall;overall=function(){_ov.apply(this,arguments);sched()};
document.getElementById('langBtn').addEventListener('click',()=>setTimeout(()=>{render();updMarkOpt();document.querySelectorAll('#questions .bm').forEach(b=>paintBm(b,+b.closest('.q').dataset.i));fillSet()},0));
render();

/* ---------- חיפוש מהיר בכל החוברת ---------- */
const pal=document.createElement('dialog');pal.id='palDlg';pal.className='lvdlg paldlg ux';document.body.appendChild(pal);
pal.innerHTML=`<div class="palin"><span aria-hidden="true">🔍</span><input type="search" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div><div class="palres" role="listbox"></div><div class="palfoot count"></div>`;
const pin=pal.querySelector('input'),pres=pal.querySelector('.palres'),pfoot=pal.querySelector('.palfoot');
let IDX=null,hits=[],act=0;
const KIND={sec:['סעיף','Section'],ch:['פרק','Chapter'],kw:['מונח','Term'],lab:['מעבדה','Lab'],q:['שאלה','Question']};
function build(){
  const I=[];
  document.querySelectorAll('nav .navlinks a').forEach(a=>{const id=a.getAttribute('href').slice(1);I.push({k:'sec',t:langText(a),s:(a.textContent||'').toLowerCase(),go:()=>{const e=document.getElementById(id);if(e)scrollToEl(e)}})});
  document.querySelectorAll('#learn .chapter').forEach(c=>{const h=c.querySelector('h3');I.push({k:'ch',t:langText(h),s:(c.textContent||'').toLowerCase().slice(0,4000),go:()=>{scrollToEl(c);flash(c)}})});
  document.querySelectorAll('.kw[data-term]').forEach(r=>{I.push({k:'kw',t:r.dataset.term,sub:langText(r.querySelector('.term')),s:r.dataset.s||'',go:()=>{const d=r.closest('details');if(d)d.open=true;const s=document.getElementById('search');if(s&&s.value){s.value='';s.dispatchEvent(new Event('input',{bubbles:true}))}scrollToEl(r,8);flash(r)}})});
  document.querySelectorAll('details.lab').forEach(l=>{const sm=l.querySelector('summary');I.push({k:'lab',t:langText(sm),s:(l.textContent||'').toLowerCase().slice(0,3000),go:()=>{l.open=true;scrollToEl(l);flash(l)}})});
  QS.forEach((q,i)=>{const he=plain(q[1]),en=plain((QS_EN[i]||[])[0]||'');I.push({k:'q',i,t:`${i+1}. `+(LANG==='he'?he:en),s:(he+' '+en+' '+q[0]+' '+(DOMAIN_EN[q[0]]||'')).toLowerCase(),go:()=>goQ(i)})});
  return I;
}
function search(v){
  v=v.trim().toLowerCase();
  if(!v){hits=IDX.filter(x=>x.k==='sec'||x.k==='ch').slice(0,30);return}
  const words=v.split(/\s+/),num=/^\d+$/.test(v)?+v:0,out=[];
  for(const x of IDX){const tl=x.t.toLowerCase();let sc=0;
    if(num&&x.k==='q'&&x.i===num-1)sc=100;
    else if(words.every(w=>tl.includes(w)))sc=tl.startsWith(v)?60:tl.includes(v)?45:35;
    else if(words.every(w=>x.s.includes(w)))sc=10;
    if(sc){sc+=({sec:6,ch:5,kw:4,lab:3,q:0})[x.k];out.push([sc,x])}}
  out.sort((a,b)=>b[0]-a[0]);hits=out.slice(0,40).map(a=>a[1]);
}
function hl(t,v){t=esc(t.length>140?t.slice(0,140)+'…':t);const w=v.trim();if(!w)return t;const k=t.toLowerCase().indexOf(esc(w).toLowerCase());return k<0?t:t.slice(0,k)+'<mark>'+t.slice(k,k+esc(w).length)+'</mark>'+t.slice(k+esc(w).length)}
function draw(){
  const v=pin.value;
  pres.innerHTML=hits.length?hits.map((x,k)=>`<button type="button" role="option" class="palit${k===act?' on':''}" data-k="${k}"><span class="palk k-${x.k}">${L(...KIND[x.k])}</span><span class="palt">${hl(x.t,v)}${x.sub&&x.sub!==x.t?`<small>${esc(x.sub.replace(x.t,'').trim().slice(0,70))}</small>`:''}</span></button>`).join('')
    :`<p class="palnone">${L('לא נמצא. נסה מילה אחרת.','Nothing found. Try another word.')}</p>`;
  pfoot.textContent=v.trim()?L(`${hits.length} תוצאות · ↑↓ מעבר · Enter פתיחה`,`${hits.length} results · ↑↓ move · Enter open`):L('חפש מונח, שאלה (גם לפי מספר), מעבדה או פרק','Search a term, a question (also by number), a lab or a chapter');
  const a=pres.querySelector('.on');if(a)a.scrollIntoView({block:'nearest'});
}
function openPal(){if(document.getElementById('examMode')&&!document.getElementById('examMode').classList.contains('hide'))return;
  IDX=build();pin.placeholder=L('חיפוש בכל החוברת…','Search the whole workbook…');pin.value='';act=0;search('');draw();if(!pal.open)pal.showModal();pin.focus()}
function pick(k){const x=hits[k];if(!x)return;pal.close();setTimeout(()=>x.go(),20)}
pin.addEventListener('input',()=>{act=0;search(pin.value);draw()});
pin.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();act=Math.min(hits.length-1,act+1);draw()}else if(e.key==='ArrowUp'){e.preventDefault();act=Math.max(0,act-1);draw()}else if(e.key==='Enter'){e.preventDefault();pick(act)}});
pres.addEventListener('click',e=>{const b=e.target.closest('.palit');if(b)pick(+b.dataset.k)});
pal.addEventListener('click',e=>{if(e.target===pal)pal.close()});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&(e.key==='k'||e.key==='K'||e.code==='KeyK')){e.preventDefault();if(pal.open)pal.close();else openPal()}});
window.palOpen=openPal;

/* ---------- כפתורים בניווט: חיפוש והגדרות ---------- */
const sb=document.createElement('button');sb.type='button';sb.className='navic';sb.id='palBtn';sb.textContent='🔍';
const gb=document.createElement('button');gb.type='button';gb.className='navic';gb.id='setBtn';gb.textContent='⚙';gb.setAttribute('aria-haspopup','true');gb.setAttribute('aria-expanded','false');
const lvb=document.getElementById('lvBtn')||document.getElementById('themeBtn');lvb.before(sb);document.getElementById('themeBtn').before(gb);
function aria(){sb.title=L('חיפוש בכל החוברת (Ctrl+K)','Search the whole workbook (Ctrl+K)');sb.setAttribute('aria-label',sb.title);gb.title=L('הגדרות','Settings');gb.setAttribute('aria-label',gb.title)}
aria();sb.addEventListener('click',openPal);

/* תפריט הגדרות */
const menu=document.createElement('div');menu.id='setMenu';menu.className='setmenu ux hide';menu.setAttribute('role','dialog');document.body.appendChild(menu);
const FS=[90,100,110,125,140];let fs=+store('az104-fs')||100;if(!FS.includes(fs))fs=100;
function applyFs(){document.documentElement.style.setProperty('--fz',fs/100);document.documentElement.classList.toggle('fsz',fs!==100)}
applyFs();
function fillSet(){
  const th=store('az104-theme')||'auto';
  menu.innerHTML=`<div class="setsec"><div class="seth">${T('גודל טקסט','Text size')}</div><div class="segm"><button type="button" data-fs="-1" aria-label="${L('הקטנה','Smaller')}">A−</button><b dir="ltr">${fs}%</b><button type="button" data-fs="1" aria-label="${L('הגדלה','Larger')}">A+</button></div></div>
  <div class="setsec"><div class="seth">${T('ערכת צבעים','Color theme')}</div><div class="segm">${[['auto','לפי המערכת','System'],['light','בהיר','Light'],['dark','כהה','Dark']].map(x=>`<button type="button" data-th="${x[0]}" class="${th===x[0]?'on':''}">${T(x[1],x[2])}</button>`).join('')}</div></div>
  <div class="setsec"><div class="seth">${T('גיבוי ההתקדמות','Progress backup')}</div><p class="count">${T('ההתקדמות נשמרת רק בדפדפן הזה. שמור קובץ גיבוי כדי להעביר אותה למחשב אחר.','Progress is saved only in this browser. Save a backup file to move it to another computer.')}</p>
    <div class="segm"><button type="button" data-act="exp">${T('שמירה לקובץ','Save to file')}</button><button type="button" data-act="imp">${T('טעינה מקובץ','Load from file')}</button></div><input type="file" accept=".json,application/json" class="hide" id="impFile"></div>
  <div class="setsec"><button type="button" class="setlink" data-act="keys">${T('קיצורי מקלדת','Keyboard shortcuts')} <kbd>?</kbd></button></div>`;
}
function placeMenu(){const r=gb.getBoundingClientRect();menu.style.top=(r.bottom+8)+'px';const w=Math.min(320,innerWidth-16);menu.style.width=w+'px';
  let x=r.left+r.width/2-w/2;x=Math.max(8,Math.min(innerWidth-w-8,x));menu.style.left=x+'px'}
function toggleMenu(o){o=o==null?menu.classList.contains('hide'):o;if(o){fillSet();placeMenu()}menu.classList.toggle('hide',!o);gb.setAttribute('aria-expanded',o)}
gb.addEventListener('click',e=>{e.stopPropagation();toggleMenu()});
document.addEventListener('click',e=>{if(!menu.classList.contains('hide')&&!e.target.closest('#setMenu,#setBtn'))toggleMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.classList.contains('hide'))toggleMenu(false)});
addEventListener('resize',()=>{if(!menu.classList.contains('hide'))placeMenu()});
menu.addEventListener('click',e=>{
  const f=e.target.closest('[data-fs]'),t=e.target.closest('[data-th]'),a=e.target.closest('[data-act]');
  if(f){const k=Math.max(0,Math.min(FS.length-1,FS.indexOf(fs)+(+f.dataset.fs)));fs=FS[k];store('az104-fs',fs);const an=document.elementFromPoint(innerWidth/2,navHt()+60),top0=an&&an.getBoundingClientRect().top;applyFs();if(an){window.scrollBy(0,an.getBoundingClientRect().top-top0)}fillSet()}
  if(t){const tb=document.getElementById('themeBtn');for(let n=0;n<3&&(store('az104-theme')||'auto')!==t.dataset.th;n++)tb.click();fillSet()}
  if(a&&a.dataset.act==='exp')exportProg();
  if(a&&a.dataset.act==='imp')menu.querySelector('#impFile').click();
  if(a&&a.dataset.act==='keys'){toggleMenu(false);document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'?',bubbles:true}))}
});
const SKIPK=['az104-pos'];
function exportProg(){
  const o={app:'az104-workbook',v:1,date:new Date().toISOString(),data:{}};
  for(let k=0;k<localStorage.length;k++){const key=localStorage.key(k);if(key&&key.startsWith('az104-')&&!SKIPK.includes(key))o.data[key]=localStorage.getItem(key)}
  const b=new Blob([JSON.stringify(o,null,1)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download=`AZ-104_progress_${today()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
}
menu.addEventListener('change',e=>{if(e.target.id!=='impFile')return;const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{let o;try{o=JSON.parse(r.result)}catch(x){o=null}
    if(!o||o.app!=='az104-workbook'||!o.data){alert(L('זה לא קובץ גיבוי של החוברת.','This is not a workbook backup file.'));return}
    const keys=Object.keys(o.data).filter(k=>k.startsWith('az104-')&&typeof o.data[k]==='string');
    if(!confirm(L(`לטעון את הגיבוי מ-${String(o.date||'').slice(0,10)}? ההתקדמות הנוכחית בדפדפן הזה תוחלף.`,`Load the backup from ${String(o.date||'').slice(0,10)}? The current progress in this browser will be replaced.`)))return;
    keys.forEach(k=>store(k,o.data[k]));location.reload()};
  r.readAsText(f)});
document.getElementById('langBtn').addEventListener('click',()=>setTimeout(aria,0));
})();
