/* ---------- UX: ערכת צבעים, ניווט פעיל, חזרה למעלה, המשך מאיפה שעצרת ---------- */
(function(){
const root=document.documentElement,nav=document.querySelector('nav'),links=[...nav.querySelectorAll('.navlinks a')];
const navHt=()=>nav.offsetHeight;

/* ערכת צבעים: אוטומטי, בהיר, כהה */
const tb=document.getElementById('themeBtn');
const TH=['auto','light','dark'],THN={auto:['צבעים: לפי המערכת','Theme: system'],light:['צבעים: בהיר','Theme: light'],dark:['צבעים: כהה','Theme: dark']};
let th=store('az104-theme');if(!TH.includes(th))th='auto';
function setTheme(t){th=t;if(t==='auto')delete root.dataset.theme;else root.dataset.theme=t;store('az104-theme',t);
  tb.textContent=t==='light'?'☀':t==='dark'?'☾':'◐';const n=THN[t];tb.title=L(n[0],n[1]);tb.dataset.ariaHe=n[0];tb.dataset.ariaEn=n[1];tb.setAttribute('aria-label',L(n[0],n[1]))}
setTheme(th);
tb.addEventListener('click',()=>setTheme(TH[(TH.indexOf(th)+1)%3]));
document.getElementById('langBtn').addEventListener('click',()=>setTheme(th));

/* פסקת הפתיחה: מקוצרת, עם כפתור עוד */
const hi=document.getElementById('hIntro'),hm=document.getElementById('hMore');
function hFit(){if(hi.classList.contains('open'))return;hm.classList.toggle('hide',hi.scrollHeight<=hi.clientHeight+4)}
hm.addEventListener('click',()=>{const o=hi.classList.toggle('open');hm.setAttribute('aria-expanded',o);hm.innerHTML=o?T('פחות','Less'):T('עוד','More');if(!o)hFit()});
hFit();addEventListener('resize',hFit);document.getElementById('langBtn').addEventListener('click',()=>setTimeout(hFit,0));

/* הסעיף הפעיל בניווט */
const secs=links.map(a=>document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
let act=null;
function spy(){
  const y=navHt()+innerHeight*0.25;let cur=null;
  for(const s of secs){if(s.getBoundingClientRect().top<=y)cur=s;else break}
  if(scrollY<40)cur=null;
  if(cur===act)return;act=cur;
  links.forEach(a=>{const on=cur&&a.getAttribute('href')==='#'+cur.id;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
  const a=cur&&links.find(x=>x.classList.contains('on'));
  if(a){const box=a.parentElement,r=a.getBoundingClientRect(),b=box.getBoundingClientRect();if(r.left<b.left+8||r.right>b.right-8)box.scrollBy({left:(r.left+r.width/2)-(b.left+b.width/2),behavior:'smooth'})}
}

/* חזרה למעלה */
const top=document.createElement('button');top.type='button';top.id='toTop';top.className='hide';top.textContent='↑';
top.dataset.ariaHe='חזרה למעלה';top.dataset.ariaEn='Back to top';top.setAttribute('aria-label',L('חזרה למעלה','Back to top'));top.title=L('חזרה למעלה','Back to top');
document.body.appendChild(top);
top.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
function topPos(){const bar=document.getElementById('audBar');const up=bar&&!bar.classList.contains('hide')?bar.offsetHeight+24:0;top.style.bottom=(16+up)+'px';top.classList.toggle('hide',scrollY<innerHeight*1.5)}

/* המשך מאיפה שעצרת: נשמר עוגן (מונח, שאלה, מעבדה, פרק או סעיף) והמרחק ממנו */
const AN='.kw[data-aud],.q[data-i],details.lab,.chapter,section[id]';
function anchorNow(){
  let y=navHt()+40,el=null;
  for(;y<innerHeight*0.6;y+=30){el=document.elementFromPoint(Math.round(innerWidth/2),y);if(el&&!el.closest('.sticky-score,#resume,#toTop,#audBar'))break}
  if(!el)return null;
  const a=el.closest(AN);if(!a||a.closest('#examMode'))return null;
  const sec=a.closest('section[id]');const r=a.getBoundingClientRect();
  let k,v;
  if(a.matches('.kw[data-aud]')){k='kw';v=a.dataset.aud}
  else if(a.matches('.q[data-i]')){k='q';v=+a.dataset.i}
  else if(a.matches('details.lab')){k='lab';v=[...document.querySelectorAll('details.lab')].indexOf(a)}
  else if(a.matches('.chapter')){k='ch';v=[...document.querySelectorAll('.chapter')].indexOf(a)}
  else {k='sec';v=a.id}
  return {k,v,dy:Math.round(y-r.top),sec:sec&&sec.id,page:window.qPageNow?window.qPageNow():0,t:Date.now()};
}
let saveT=0;
function savePos(){clearTimeout(saveT);saveT=setTimeout(()=>{if(scrollY<300)return;const a=anchorNow();if(a)store('az104-pos',JSON.stringify(a))},400)}
function findAnchor(p){
  if(p.k==='kw')return document.querySelector(`.kw[data-aud="${p.v}"]`);
  if(p.k==='q'){let e=document.querySelector(`#questions .q[data-i="${p.v}"]`);if(!e&&window.qShowQ){window.qShowQ(p.v);e=document.querySelector(`#questions .q[data-i="${p.v}"]`)}return e}
  if(p.k==='lab')return document.querySelectorAll('details.lab')[p.v];
  if(p.k==='ch')return document.querySelectorAll('.chapter')[p.v];
  return document.getElementById(p.v);
}
function goPos(p){
  if(p.sec==='qs'&&p.k!=='q'&&p.page&&window.qShowQ&&window.qPageNow&&window.qPageNow()!==p.page&&window.qPageGo)window.qPageGo(p.page-window.qPageNow());
  const e=findAnchor(p);if(!e)return;
  const d=e.closest('details.domain');if(d&&!d.open)d.open=true;
  const sc=e.closest('#qs')&&document.getElementById('scoreCard');const off=navHt()+(sc?sc.offsetHeight+14:0)+20;
  const y=e.getBoundingClientRect().top+scrollY-off+Math.max(0,Math.min(p.dy-20,e.offsetHeight-40));
  window.scrollTo({top:Math.max(0,y),behavior:'instant'});
}
let saved=null;try{saved=JSON.parse(store('az104-pos')||'null')}catch(e){}
if(saved&&!location.hash&&scrollY<100){
  const la=links.find(a=>a.getAttribute('href')==='#'+saved.sec);const secName=la?[...la.querySelectorAll(':scope>.he,:scope>.en')].map(x=>x.outerHTML).join(''):'';
  const t=document.createElement('div');t.id='resume';t.setAttribute('role','status');
  t.innerHTML=`<span class="rt">${T('להמשיך מאיפה שעצרת?','Continue where you left off?')}${secName?` <b>${secName}</b>`:''}</span><button type="button" data-r="go">${T('המשך','Continue')}</button><button type="button" data-r="x" class="rx" data-aria-he="סגירה" data-aria-en="Close" aria-label="${L('סגירה','Close')}">✕</button>`;
  document.body.appendChild(t);
  const close=()=>{t.classList.add('out');setTimeout(()=>t.remove(),300)};
  t.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='go')goPos(saved);close()});
  setTimeout(close,15000);
  addEventListener('scroll',function f(){if(scrollY>innerHeight){close();removeEventListener('scroll',f)}},{passive:true});
}

/* קישור בניווט: גלילה מדויקת מתחת לסרגל */
links.forEach(a=>a.addEventListener('click',e=>{const s=document.getElementById(a.getAttribute('href').slice(1));if(!s)return;e.preventDefault();
  window.scrollTo({top:s.getBoundingClientRect().top+scrollY-navHt()-8,behavior:'smooth'});history.replaceState(null,'','#'+s.id)}));

let raf=0;
addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;spy();topPos();savePos()})},{passive:true});
addEventListener('resize',()=>{spy();topPos()});
new MutationObserver(topPos).observe(document.getElementById('audBar')||document.body,{attributes:true,attributeFilter:['class']});
spy();topPos();

/* ---------- אחוזים: כמה עשית בכל חלק ---------- */
const P=(a,b)=>b?Math.round(a/b*100):0;
const pctBar=(p,cls)=>`<span class="pbar ${cls||''}"><i style="width:${p}%"></i></span>`;
let chRead={};try{chRead=JSON.parse(store('az104-chread')||'{}')}catch(e){}
const chapters=[...document.querySelectorAll('#learn .chapter')];
chapters.forEach((c,k)=>{const h=c.querySelector('h3');if(!h)return;
  const b=document.createElement('button');b.type='button';b.className='chread';b.dataset.k=k;h.appendChild(b);
  b.addEventListener('click',e=>{e.stopPropagation();if(chRead[k])delete chRead[k];else chRead[k]=1;store('az104-chread',JSON.stringify(chRead));upd()})});
/* תגיות אחוז בניווט */
const badge={};['learn','kw','labs','qs','ready'].forEach(id=>{const a=links.find(x=>x.getAttribute('href')==='#'+id);if(!a)return;const b=document.createElement('span');b.className='np';a.appendChild(b);badge[id]=b});
/* אחוז בכל תחום של מילות מפתח */
document.querySelectorAll('details.domain>summary').forEach(sm=>{const d=document.createElement('span');d.className='dp';sm.insertBefore(d,sm.querySelector('.w')?.nextSibling||null)});
/* פסים במעבדות, ברשימת המוכנות ובשאלות */
const mk=(after,cls,before)=>{if(!after)return null;const d=document.createElement('div');d.className='ux uxp '+cls;before?after.parentElement.insertBefore(d,after):after.after(d);return d};
const labP=mk(document.getElementById('labCount'),'labp');
const cl=document.getElementById('checklist');const rdP=cl?mk(cl.querySelector('label'),'rdp',true):null;
const sc=document.getElementById('scoreCard');let qP=null;if(sc){qP=document.createElement('div');qP.className='ux uxp qp';sc.appendChild(qP)}
function line(p,h,e){return `<span class="pl">${T(h,e)}</span>${pctBar(p)}<b class="pv">${p}%</b>`}
function upd(){
  const nCh=Object.keys(chRead).length,kwAll=document.querySelectorAll('.kw').length,kwDone=document.querySelectorAll('.kw.done').length;
  const nl=Object.values(labs).filter(Boolean).length,na=Object.keys(res).length,nc=Object.values(res).filter(v=>v===1).length;
  const nr=Object.values(ready).filter(Boolean).length,rt=CHECKLIST.length;
  const v={learn:P(nCh,chapters.length),kw:P(kwDone,kwAll),labs:P(nl,LABS.length),qs:P(na,QS.length),ready:P(nr,rt)};
  for(const k in badge){badge[k].textContent=v[k]+'%';badge[k].classList.toggle('full',v[k]===100);badge[k].classList.toggle('zero',v[k]===0)}
  chapters.forEach((c,k)=>{const b=c.querySelector('.chread');if(!b)return;const on=!!chRead[k];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
    b.innerHTML=on?T('✓ קראתי','✓ Read'):T('סמן שקראתי','Mark as read')});
  document.querySelectorAll('details.domain').forEach(d=>{const t=d.querySelectorAll('.kw').length,k=d.querySelectorAll('.kw.done').length,p=P(k,t),e=d.querySelector('.dp');
    if(e)e.innerHTML=pctBar(p)+`<b>${p}%</b>`;if(e)e.title=L(`${k} מתוך ${t} מונחים מסומנים`,`${k} of ${t} terms ticked`)});
  if(labP)labP.innerHTML=line(v.labs,'התקדמות','Progress');
  if(rdP)rdP.innerHTML=line(v.ready,'סומן ברשימה','Ticked');
  if(qP)qP.innerHTML=line(v.qs,'נענו','Answered')+`<span class="pl">${T('נכונות','Correct')}</span>${pctBar(P(nc,QS.length),'good')}<b class="pv">${P(nc,QS.length)}%</b>`;
  const shown=[...document.querySelectorAll('#questions .q')];
  document.querySelectorAll('.pager .pgdone').forEach(e=>{const a=shown.filter(q=>res[+q.dataset.i]!==undefined).length;e.innerHTML=shown.length?' · '+T(`נענו בעמוד ${a}/${shown.length}`,`${a}/${shown.length} answered on this page`):''});
  const mp=document.getElementById('myProgress');
  if(mp&&window.audStats){const st=window.audStats(),bars=mp.querySelector('.bars');
    if(bars&&!bars.querySelector('.aud-row')){const r=document.createElement('div');r.className='bar-row aud-row';bars.appendChild(r)}
    const r=bars&&bars.querySelector('.aud-row');if(r){const p=P(st.heard,st.total);r.innerHTML=`<span>${T('שמע שהושמע','Audio heard')}</span><span class="bt"><i style="width:${Math.max(p,1)}%"></i></span><span class="bv" dir="ltr">${st.heard}/${st.total}</span>`}
    const c2=mp.querySelector('.ch-row')||(bars&&bars.insertBefore(Object.assign(document.createElement('div'),{className:'bar-row ch-row'}),bars.firstChild));
    if(c2){const p=P(nCh,chapters.length);c2.innerHTML=`<span>${T('פרקי לימוד שקראתי','Study chapters read')}</span><span class="bt"><i style="width:${Math.max(p,1)}%"></i></span><span class="bv" dir="ltr">${nCh}/${chapters.length}</span>`}}
}
let ut=0;const sched=()=>{clearTimeout(ut);ut=setTimeout(upd,60)};window.uxUpd=sched;
const _ov=overall;overall=function(){_ov.apply(this,arguments);sched()};
document.addEventListener('change',sched);
new MutationObserver(sched).observe(document.getElementById('questions'),{childList:true});
document.getElementById('langBtn').addEventListener('click',()=>setTimeout(upd,0));
/* אחרי בדיקה: ההסבר נגלל לתוך המסך */
document.getElementById('questions').addEventListener('click',e=>{const b=e.target.closest('.q>button:not(.aud)');if(!b)return;sched();
  setTimeout(()=>{const x=b.closest('.q').querySelector('.exp');if(!x||!x.offsetHeight)return;const bar=document.getElementById('audBar');const lim=innerHeight-(bar&&!bar.classList.contains('hide')?bar.offsetHeight+20:0);
    const r=x.getBoundingClientRect();if(r.bottom>lim)window.scrollBy({top:Math.min(r.bottom-lim+16,r.top-navHt()-80),behavior:'smooth'})},60)});
upd();

/* טבעת קריאה: כמה מהעמוד עברת */
top.innerHTML='<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="rg"/><circle cx="22" cy="22" r="19" class="rf"/></svg><span class="ta">↑</span><span class="tp"></span>';
const rf=top.querySelector('.rf'),tp=top.querySelector('.tp'),RC=2*Math.PI*19;rf.style.strokeDasharray=RC;
function ring(){const h=document.documentElement.scrollHeight-innerHeight;const p=h>0?Math.min(100,Math.round(scrollY/h*100)):0;rf.style.strokeDashoffset=RC*(1-p/100);tp.textContent=p+'%';top.title=L(`חזרה למעלה · עברת ${p}% מהעמוד`,`Back to top · ${p}% of the page`)}
addEventListener('scroll',()=>requestAnimationFrame(ring),{passive:true});ring();
})();
