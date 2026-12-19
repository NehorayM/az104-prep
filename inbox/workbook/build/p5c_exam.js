/* ---------- מבחנים 1 עד 5: סימולציה או תרגול, משוב אחרי כל תשובה, ניווט בין שאלות, דף תוצאות ---------- */
(()=>{
const GN={id:['זהויות וממשל','Identities and governance'],st:['אחסון','Storage'],cp:['מחשוב','Compute'],nw:['רשתות','Networking'],mn:['ניטור וגיבוי','Monitoring and backup']};
const GW={id:'20–25%',st:'15–20%',cp:'20–25%',nw:'15–20%',mn:'10–15%'};/* משקל התחום במבחן, לפי רשימת הנושאים הרשמית */
const EXAM_MIN=100,PASS=700,BREAKS=2,BREAK_MIN=6;
const TYPE={single:['בחירה אחת','Single answer'],multi:['בחירה מרובה','Multiple answers'],yn:['כן או לא','Yes or no'],order:['סידור','Ordering'],match:['התאמה','Matching'],case:['תרחיש','Case study']};
const MODE={sim:['סימולציה','Simulation'],prac:['תרגול','Practice'],redo:['סקירה','Review'],finish:['השלמה','Finishing']};
const LET='ABCDEFGHI';
const OK_LINES=[['יפה. ככה בונים ביטחון.','Nice. That is how confidence is built.'],['נכון. עוד אחת כזו.','Right. Another one like that.'],['בדיוק. אתה רואה את ההבדל.','Exactly. You see the difference.'],['מעולה. זה בדיוק מה שהמבחן בודק.','Great. That is just what the exam checks.']];
const BAD_LINES=[['טעות עכשיו היא תשובה נכונה במבחן.','A mistake now is a right answer on exam day.'],['קרא את ההסבר פעם אחת. בפעם הבאה זה שלך.','Read the explanation once. Next time it is yours.'],['זו בדיוק השאלה שכדאי לפגוש לפני המבחן.','This is exactly the question to meet before the exam.'],['לא נורא. סמן אותה לחזרה והמשך.','No problem. Mark it to review and move on.']];
const RES_LINES=[['הציון הזה מראה איפה להתחזק, לא מי אתה.','This score shows where to get stronger, not who you are.'],['כל מבחן כאן הוא חזרה גנרלית. תמשיך.','Every exam here is a rehearsal. Keep going.']];
const pickLine=a=>{const x=a[Math.floor(Math.random()*a.length)];return T(x[0],x[1])};
const fmt=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const plain=h=>{const d=document.createElement('div');d.innerHTML=h||'';return (d.textContent||'').replace(/\s+/g,' ').trim()};
const kindOf=q=>isRows(q)?'rows':Array.isArray(q[3])?'multi':'single';
const scaled=(ok,n)=>n?Math.round(ok/n*1000):0;
const pctOf=h=>h.N?Math.round(h.ok/h.N*100):0;

/* ---------- מונחים לתיבת "לפני שעונים" ---------- */
let TERMS=null;
function terms(){
  if(TERMS)return TERMS;TERMS=[];
  DOMAINS.forEach(d=>d.groups.forEach(g=>g.items.forEach(it=>{const x=TX[it[0]]||[];const name=it[0];
    const keys=[name.replace(/\s*\(.*?\)\s*/g,' ').trim()];const ab=(name.match(/\(([^)]+)\)/)||[])[1];if(ab&&ab.length>=2)keys.push(ab);
    TERMS.push({name,keys:keys.filter(k=>k.length>=3||/^[A-Z]{2,}$/.test(k)),he:it[1],en:x[0],trH:it[3],trE:x[3],f:FACTS[name]})})));
  TERMS=TERMS.filter(t=>t.keys.length);TERMS.sort((a,b)=>b.keys[0].length-a.keys[0].length);return TERMS;
}
const reCache={};
function hit(k,txt){const re=reCache[k]||(reCache[k]=new RegExp('(^|[^A-Za-z0-9])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^A-Za-z0-9]|$)',k===k.toUpperCase()?'':'i'));return re.test(txt)}
const mtCache={};
function matchTerms(i){
  if(mtCache[i])return mtCache[i];
  const q=QS[i],e=QS_EN[i]||[];const txt=' '+plain([q[1],...(Array.isArray(q[2])?q[2]:[]),e[0],...(e[1]||[])].join(' '))+' ';
  const out=[];
  for(const t of terms()){if(out.length>=3)break;
    if(out.some(o=>o.name.toLowerCase().includes(t.keys[0].toLowerCase())))continue;
    if(t.keys.some(k=>hit(k,txt)))out.push(t)}
  return mtCache[i]=out;
}
function primer(i){
  const ts=matchTerms(i);if(!ts.length)return '';
  const g=EXAM_GROUP[QS[i][0]];
  const rel=[];ts.forEach(t=>((t.f&&t.f.r)||[]).forEach(r=>{if(rel.length<2&&!ts.some(x=>x.name===r)&&!rel.some(x=>x.name===r)){const o=terms().find(x=>x.name===r);if(o)rel.push(o)}}));
  const facts=[];ts.forEach(t=>{if(t.f)t.f.h.slice(0,2).forEach((h,k)=>{if(facts.length<3)facts.push([h,t.f.e[k]])})});
  const traps=ts.filter(t=>t.trH).slice(0,2);
  const card=t=>`<div class="ex-term"><b dir="ltr">${esc(t.name)}</b><span>${T(t.he,t.en||'')}</span></div>`;
  return `<details class="ex-primer ux"><summary>📘 ${T(`לפני שעונים · ${GN[g][0]}`,`Before you answer · ${GN[g][1]}`)}</summary>
   <div class="ex-ph">${T('על מה השאלה נשענת','What this question turns on')}</div>${ts.map(card).join('')}
   ${rel.length?`<div class="ex-ph">${T('קרוב, דע את ההבדל','Close by, know the difference')}</div>${rel.map(card).join('')}`:''}
   ${facts.length?`<div class="ex-ph">${T('מה לדעת למבחן','What to know for the exam')}</div>${facts.map(f=>`<div class="ex-li">→ ${T(f[0],f[1]||'')}</div>`).join('')}`:''}
   ${traps.length?`<div class="ex-ph">${T('איפה טועים','Where people go wrong')}</div>${traps.map(t=>`<div class="ex-li bad">✗ ${T(t.trH,t.trE||'')}</div>`).join('')}`:''}
  </details>`;
}

/* ---------- מצב ושמירה ---------- */
let runs={};try{runs=JSON.parse(store('az104-xmrun')||'{}')}catch(e){runs={}}
const saveRuns=()=>store('az104-xmrun',JSON.stringify(runs));
let R=null,els={},tid=0,armed=0;
const ov=document.createElement('div');ov.id='examMode';ov.className='hide';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');document.body.appendChild(ov);
let xfs=+store('az104-xmfs')||0;
function openOv(){ov.className='ex-on'+(xfs?' ex-fs'+xfs:'');document.body.classList.add('xm-on')}
function closeOv(){ov.className='hide';document.body.classList.remove('xm-on');clearInterval(tid);R=null;els={};ov.innerHTML='';renderSims();if(typeof score==='function')score();overall()}
function persist(){if(!R||R.stage!=='q'||R.mode==='redo')return;R.lastTick=R.lastTick||Date.now();const c=Object.assign({},R);delete c.stage;runs[R.k]=c;saveRuns()}

/* ---------- בחירת מצב ---------- */
function intro(k){
  const S=SIMS[k],n=S.all.length,run=runs[k];
  clearInterval(tid);els={};openOv();
  ov.innerHTML=`<div class="ex-sheetwrap" data-bg="1"><div class="ex-sheet" role="document">
   <h3>${T(`איך אתה רוצה לעשות את מבחן ${k+1}?`,`How do you want to sit Exam ${k+1}?`)}</h3>
   <p class="count">${T(`${n} שאלות ו-${EXAM_MIN} דקות בשני המצבים. ההבדל הוא אם אפשר לעצור.`,`${n} questions and ${EXAM_MIN} minutes either way. What changes is whether you can stop.`)}</p>
   ${run?`<button type="button" class="ex-opt cont" data-x="resume"><span>▶</span><div><b>${T(`המשך מאיפה שעצרת · ${MODE[run.mode][0]}`,`Continue where you stopped · ${MODE[run.mode][1]}`)}</b><small>${T(`ענית על ${Object.keys(run.ans).length} מתוך ${run.ids.length} · נשארו ${fmt(run.remain)}`,`${Object.keys(run.ans).length} of ${run.ids.length} answered · ${fmt(run.remain)} left`)}</small></div></button>`:''}
   <button type="button" class="ex-opt" data-x="sim"><span>⏱</span><div><b>${T('סימולציה','Simulation')}</b><small>${T(`תנאי מבחן. ${BREAKS} הפסקות של ${BREAK_MIN} דקות, והמבחן מחכה בזמן ההפסקה. אחרי זה אין יציאה, והשעון רץ.`,`Exam conditions. ${BREAKS} breaks of ${BREAK_MIN} minutes, and the paper waits for them. After that, leaving is not offered and the clock keeps running.`)}</small></div></button>
   <button type="button" class="ex-opt" data-x="prac"><span>☕</span><div><b>${T('תרגול','Practice')}</b><small>${T('עוצרים מתי שרוצים, לכמה זמן שרוצים. המבחן נעצר כשיוצאים וממשיך מאותו מקום.','Stop as often as you like, for as long as you like. The paper pauses when you leave and picks up where you left it.')}</small></div></button>
   <p class="count">${T('בשני המצבים אותן שאלות ואותו שעון. אחרי כל תשובה רואים אם צדקת ולמה. ניסיון בתרגול מסומן ככזה ברשומות.','Both have the same questions and the same clock. After each answer you see if you were right and why. A practice run is marked as one in your records.')}</p>
   <p class="count">${T(`במבחן של מיקרוסופט: 100 דקות בלי מעבדות, 120 אם ייתכנו מעבדות. הציון כאן בסולם 1000 הוא הערכה ליניארית, וסף המעבר הוא ${PASS}. מיקרוסופט משקללת לפי קושי.`,`In Microsoft's exam: 100 minutes without labs, 120 if labs may appear. The score here out of 1000 is a linear estimate, and the pass mark is ${PASS}. Microsoft weights by difficulty.`)}</p>
   <button type="button" class="ex-later" data-x="close">${T('לא עכשיו','Not now')}</button>
  </div></div>`;
  R={k,stage:'intro'};
}
function newRun(k,mode,ids,ans,remain){
  return {k,mode,ids:ids||SIMS[k].all.slice(),pos:0,ans:ans||{},flags:[],remain:remain==null?EXAM_MIN*60000:remain,breaks:BREAKS,brUntil:0,lastTick:Date.now(),spent:0,qSpent:0};
}
function begin(run){
  R=run;els={};R.stage='q';const now=Date.now();
  if(R.mode==='sim'&&R.lastTick&&!(R.brUntil&&now<R.brUntil))R.remain-=Math.max(0,now-R.lastTick-(R.brUntil?Math.max(0,R.brUntil-R.lastTick):0));/* בסימולציה השעון רץ גם כשהדף סגור */
  R.lastTick=now;
  if(R.pos==null||R.pos>=R.ids.length)R.pos=0;
  if(R.mode==='finish'){const fb=R.ids.findIndex(i=>!R.ans[i]);if(fb>=0)R.pos=fb}
  clearInterval(tid);tid=setInterval(tick,1000);
  frame();show();if(R.brUntil&&now<R.brUntil)breakBox();persist();
}
function frame(){
  openOv();
  ov.innerHTML=`<div class="ex-top"><div class="ex-tb">
    <span class="ex-name"></span><span class="ex-tag"></span><span class="ex-num" dir="ltr"></span>
    <button type="button" class="ex-ic" data-x="fs" aria-label="${L('גודל טקסט','Text size')}" title="${L('גודל טקסט','Text size')}">Aa</button>
    <button type="button" class="ex-ic" data-x="bm"></button>
    <button type="button" class="ex-ic" data-x="abort" aria-label="${L('יציאה','Leave')}" title="${L('יציאה','Leave')}">✕</button></div>
    <div class="ex-prog"><i></i></div>
    <div class="ex-panel"><span class="ex-rem"></span><span class="ex-pace"></span><span class="ex-sofar"></span></div></div>
   <div class="ex-body"></div>
   <div class="ex-foot"><div class="ex-btns"></div><div class="ex-grid"></div><div class="ex-fl"><span class="ex-cnt"></span><button type="button" class="ex-submit" data-x="submit"></button></div></div>`;
}

/* ---------- שאלה ---------- */
function elFor(i,n){
  if(els[i])return els[i];
  const q=QS[i],el=buildQ(q,i,n,true);el.dataset.i=i;
  const qx=el.querySelector('.qx');if(qx)qx.insertAdjacentHTML('afterend',primer(i));
  if(kindOf(q)!=='single'){const b=document.createElement('button');b.type='button';b.className='ex-check';b.dataset.x='check';b.innerHTML=T('בדיקה','Check');el.querySelector('.exp').before(b)}
  if(R.ans[i]){setVal(el,q,R.ans[i].v);gradeEl(el,i,true)}
  els[i]=el;return el;
}
function getVal(el,q){if(isRows(q)){const o={};el.querySelectorAll('.row').forEach(r=>o[r.dataset.j]=r.querySelector('select').value);return o}return [...el.querySelectorAll('input:checked')].map(x=>+x.value)}
function setVal(el,q,v){if(!v)return;if(isRows(q)){el.querySelectorAll('.row').forEach(r=>{const s=r.querySelector('select');if(v[r.dataset.j]!=null)s.value=v[r.dataset.j]})}else el.querySelectorAll('input').forEach(x=>{x.checked=Array.isArray(v)&&v.includes(+x.value)})}
function hasVal(el,q){const v=getVal(el,q);if(isRows(q))return Object.values(v).every(x=>x!=='');if(kindOf(q)==='multi')return v.length===q[3].length;return v.length>0}
function gradeEl(el,i,restore){
  const q=QS[i];const v=getVal(el,q);const ok=!!grade(el,q,i,false);
  if(!restore){R.ans[i]={v,ok};res[i]=ok?1:0;store('az104-qres',JSON.stringify(res));persist();if(window.dayCount)window.dayCount(i)}
  const A=R.ans[i],okNow=A.ok;
  const cb=el.querySelector('.ex-check');if(cb)cb.remove();
  let hd;
  if(isRows(q))hd=okNow?T('✅ נכון','✅ Correct'):A.rev?T('💡 התשובות מופיעות בכל שורה','💡 The answers are shown on each row'):T('❌ לא בדיוק. התיקון מופיע בכל שורה.','❌ Not quite. The fix is shown on each row.');
  else{const labs=[...el.querySelectorAll(':scope>label')],cs=correctSet(q);const lets=labs.map((l,n)=>cs.has(+l.querySelector('input').value)?LET[n]:null).filter(Boolean).join(', ');
    hd=okNow?T(`✅ נכון · ${lets}`,`✅ Correct · ${lets}`):A.rev?T(`💡 התשובה היא ${lets}`,`💡 The answer is ${lets}`):T(`❌ לא בדיוק · התשובה היא ${lets}`,`❌ Not quite · the answer is ${lets}`)}
  const g=EXAM_GROUP[q[0]],ty=qTypeOf(q);
  const fb=document.createElement('div');fb.className='ex-fb ux '+(okNow?'ok':'bad');
  fb.innerHTML=`<div class="ex-fbh"><b>${hd}</b><span class="ex-chip">${T(GN[g][0],GN[g][1])}</span></div><div class="ex-chips"><span class="ex-chip">${T(TYPE[ty][0],TYPE[ty][1])}</span><span class="ex-chip">${T(`תחום: ${q[0]}`,`Domain: ${DOMAIN_EN[q[0]]}`)}</span></div><div class="ex-ph">${T('למה','Why')}</div>`;
  el.querySelector('.exp').before(fb);
  const after=document.createElement('div');after.className='ux ex-after';
  const ts=matchTerms(i).filter(t=>t.f&&t.f.h.length);const tip=ts.length?ts[0].f:null;
  after.innerHTML=(tip?`<div class="ex-tip"><b>🎯 ${T('מה המבחן בודק כאן','What the exam checks here')}</b><div>${T(tip.h[0],tip.e[0]||'')}</div></div>`:'')+`<div class="ex-line">🚀 ${okNow?pickLine(OK_LINES):pickLine(BAD_LINES)}</div>`;
  el.querySelector('.exp').after(after);
  if(window.audExpBtns)window.audExpBtns(ov);
}
function show(){
  if(!R)return;const i=R.ids[R.pos],q=QS[i];
  const body=ov.querySelector('.ex-body');body.innerHTML='';
  const c=(q[5]||{}).c;
  if(c){const d=document.createElement('details');d.className='ex-case';d.open=R.caseOpen!==false;d.innerHTML=`<summary>${T('תיאור התרחיש','Case description')}</summary>`;d.appendChild(caseCard(c));d.addEventListener('toggle',()=>{R.caseOpen=d.open});body.appendChild(d)}
  body.appendChild(elFor(i,R.pos+1));
  if(window.audExpBtns)window.audExpBtns(ov);
  R.qSpent=0;head();foot();ov.scrollTop=0;persist();
}
function counts(){const a=R.ids.filter(i=>R.ans[i]),ok=a.filter(i=>R.ans[i].ok);return {a:a.length,ok:ok.length,n:R.ids.length}}
function head(){
  const i=R.ids[R.pos],q=QS[i],c=counts(),g=EXAM_GROUP[q[0]];
  ov.querySelector('.ex-name').innerHTML=T(`מבחן ${R.k+1} · ${MODE[R.mode][0]}`,`Exam ${R.k+1} · ${MODE[R.mode][1]}`);
  ov.querySelector('.ex-tag').innerHTML=T(GN[g][0],GN[g][1]);
  ov.querySelector('.ex-num').textContent=`${R.pos+1} / ${c.n}`;
  const bm=ov.querySelector('[data-x="bm"]'),on=!!(window.qMarks&&window.qMarks[i]);bm.textContent=on?'★':'☆';bm.classList.toggle('on',on);
  bm.title=on?L('הסר מהרשימה לחזרה','Remove from the review list'):L('שמור לחזרה אחרי המבחן','Save to review after the exam');bm.setAttribute('aria-label',bm.title);
  ov.querySelector('.ex-prog i').style.width=Math.round(c.a/c.n*100)+'%';
  const s=scaled(c.ok,c.a);
  ov.querySelector('.ex-sofar').innerHTML=`<small>${T('ציון עד עכשיו','Score so far')}</small>`+(c.a?`<b class="${s>=PASS?'good':'low'}" dir="ltr">${s}</b><span><span dir="ltr">/ 1000</span> · ${T(`עובר ${PASS}`,`pass ${PASS}`)} · ${T(`${c.ok}/${c.a} נכונות`,`${c.ok}/${c.a} right`)}</span>`:`<b>–</b><span>${T('ענה על שאלה כדי להתחיל','answer one to start')}</span>`);
  tick(true);
}
function foot(){
  const c=counts(),i=R.ids[R.pos],fl=R.flags.includes(i);
  const redo=R.mode==='redo',sim=R.mode==='sim';
  const quit=redo?`<button type="button" data-x="savequit" class="pri">${T('שמור וסגור','Save & close')}</button>`
    :sim?(R.breaks>0?`<button type="button" data-x="brk" class="warn">${T(`הפסקה (${R.breaks})`,`Break (${R.breaks})`)}</button>`:`<button type="button" disabled>${T('אין יציאה','No leaving')}</button>`)
    :`<button type="button" data-x="quit" class="warn">${T('יציאה','Quit')}</button>`;
  ov.querySelector('.ex-btns').innerHTML=`<button type="button" data-x="prev" ${R.pos?'':'disabled'}>‹ ${T('הקודם','Prev')}</button>
   <button type="button" data-x="flag" class="${fl?'on':''}" aria-pressed="${fl}">⚑ ${T('סימון','Flag')}</button>
   ${redo?(R.ans[i]?`<button type="button" data-x="again">↺ ${T('ענה שוב','Answer again')}</button>`:`<button type="button" data-x="reveal">💡 ${T('תשובה','Answer')}</button>`):''}
   <button type="button" data-x="aud">🔊 ${T('הקראה','Read')}</button>
   <button type="button" data-x="next" ${R.pos<c.n-1?'':'disabled'}>${T('הבא','Next')} ›</button>${quit}`;
  ov.querySelector('.ex-grid').innerHTML=R.ids.map((x,p)=>{const a=R.ans[x];return `<button type="button" data-go="${p}" class="${a?(a.ok?'ok':'bad'):''}${p===R.pos?' cur':''}${R.flags.includes(x)?' fl':''}" aria-label="${L(`שאלה ${p+1}`,`Question ${p+1}`)}" title="${p+1}"></button>`}).join('');
  ov.querySelector('.ex-cnt').innerHTML=T(`${c.a} / ${c.n} נענו`,`${c.a} / ${c.n} answered`)+(c.a?' · '+T(`${c.ok}/${c.a} נכונות עד עכשיו`,`${c.ok}/${c.a} right so far`):'')+`<span class="ex-keys"> · ${T('מקלדת: 1–9 בחירה · Enter בדיקה · חצים מעבר · F סימון','Keys: 1–9 choose · Enter check · arrows move · F flag')}</span>`;
  const sb=ov.querySelector('.ex-submit');armed=0;sb.classList.remove('armed');
  sb.classList.toggle('hide',redo);sb.innerHTML=T('הגשת המבחן','Submit exam');
}
function tick(noTime){
  if(!R||R.stage!=='q')return;const now=Date.now(),d=noTime?0:now-(R.lastTick||now);if(!noTime)R.lastTick=now;
  const onBreak=R.brUntil&&now<R.brUntil;
  if(R.brUntil&&!onBreak){R.brUntil=0;const b=ov.querySelector('.ex-break');if(b)b.remove()}
  if(R.mode!=='redo'&&!onBreak){R.remain-=d;R.spent=(R.spent||0)+d}
  if(!onBreak)R.qSpent=(R.qSpent||0)+d;
  const rm=ov.querySelector('.ex-rem'),pc=ov.querySelector('.ex-pace');if(!rm)return;
  if(R.mode==='redo'){rm.innerHTML=`<small>${T('סקירה','Review')}</small><b>${T('ללא שעון','no timer')}</b>`;pc.innerHTML=''}
  else{rm.innerHTML=`<small>${T('זמן שנשאר','Paper remaining')}</small><b dir="ltr" class="${R.remain<10*60000?'low':''}">${fmt(R.remain)}</b>`;
    const pace=EXAM_MIN*60000/R.ids.length,left=pace-(R.qSpent||0),i=R.ids[R.pos];
    pc.innerHTML=R.ans[i]?'':`<small>${T('קצב לשאלה','Pace per question')}</small><b dir="ltr" class="${left<0?'low':''}">${left<0?'+'+fmt(-left):'⏳ '+fmt(left)}</b>`}
  if(onBreak){const b=ov.querySelector('.ex-break .ex-bt');if(b)b.textContent=fmt(R.brUntil-now)}
  if(!noTime&&Math.floor(now/1000)%5===0)persist();
  if(R.mode!=='redo'&&R.remain<=0)finish(true);
}
function go(p){if(p<0||p>=R.ids.length)return;R.pos=p;show()}
function breakBox(){
  const b=document.createElement('div');b.className='ex-break';
  b.innerHTML=`<div class="ex-sheet"><div class="ex-bi">☕</div><h3>${T('הפסקה','Break')}</h3><b class="ex-bt" dir="ltr">${fmt(R.brUntil-Date.now())}</b><p class="count">${T(`השעון של המבחן עצור. ${R.breaks===1?'נשארה עוד הפסקה אחת':R.breaks?`נשארו עוד ${R.breaks} הפסקות`:'זו ההפסקה האחרונה'}. בסוף ההפסקה המבחן ממשיך לבד.`,`The exam clock is stopped. ${R.breaks===1?'1 more break left':R.breaks?`${R.breaks} more breaks left`:'This is the last break'}. When the break ends, the exam goes on by itself.`)}</p><button type="button" class="pri" data-x="endbrk">${T('חזרה למבחן','Back to the exam')}</button></div>`;
  ov.appendChild(b);
}
function takeBreak(){if(R.breaks<=0)return;R.breaks--;R.brUntil=Date.now()+BREAK_MIN*60000;persist();breakBox();foot()}

/* ---------- סיום ---------- */
function finish(timeUp){
  if(!R||R.stage!=='q')return;clearInterval(tid);
  const k=R.k,mode=R.mode;
  if(mode==='redo'){R.stage='done';closeOv();toast(L('הסקירה נשמרה. התשובות עודכנו במאגר השאלות.','Review saved. Your answers were updated in the question bank.'));return}
  R.stage='done';
  const by={};let ok=0;
  R.ids.forEach(i=>{const a=R.ans[i],g=EXAM_GROUP[QS[i][0]];by[g]=by[g]||[0,0];by[g][1]++;if(a&&a.ok){ok++;by[g][0]++}if(!a)res[i]=0});
  store('az104-qres',JSON.stringify(res));
  const N=R.ids.length,pct=Math.round(ok/N*100),sc=scaled(ok,N),min=Math.max(1,Math.round((R.spent||0)/60000));
  const o=simRes[k]||{best:0,n:0};const hist=(o.hist||[]).slice();
  const base=R.baseMode||mode;
  const entry={d:Date.now(),s:sc,ok,N,min,mode:base,by,time:timeUp?1:0};
  if(mode==='finish'&&hist.length){entry.fin=1;entry.min=(hist[hist.length-1].min||0)+min;hist[hist.length-1]=entry}else hist.push(entry);
  const n=mode==='finish'?(o.n||1):(o.n||0)+1;
  simRes[k]=Object.assign({},o,{best:Math.max(o.best||0,pct),bestS:Math.max(o.bestS||0,sc),last:pct,n,scaled:sc,date:Date.now(),hist:hist.slice(-10),
    lastRun:{ids:R.ids,ans:R.ans,flags:R.flags,remain:Math.max(0,R.remain),mode:base}});
  store('az104-sims',JSON.stringify(simRes));
  delete runs[k];saveRuns();
  results(k,timeUp);
}
function results(k,timeUp){
  const o=simRes[k],h=o&&(o.hist||[]).slice(-1)[0];if(!h)return;clearInterval(tid);els={};R={k,stage:'res'};
  const pass=h.s>=PASS,lr=o.lastRun||{},left=(lr.ids||[]).filter(i=>!(lr.ans||{})[i]).length,canFin=left>0&&(lr.remain||0)>30000;
  const r=52,c=2*Math.PI*r;
  openOv();
  ov.innerHTML=`<div class="ex-res">
   <span class="ex-ring ${pass?'pass':'fail'}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" class="rg"/><circle cx="60" cy="60" r="${r}" class="rf" style="stroke-dasharray:${c};stroke-dashoffset:${c*(1-h.s/1000)}"/></svg><b dir="ltr">${h.s}</b></span>
   <h2>${T(`מבחן ${k+1} · ${pass?'עובר':'מתחת לסף'} · ${h.s} / 1000, נדרש ${PASS}`,`Exam ${k+1} · ${pass?'PASS':'BELOW PASS'} · ${h.s} / 1000, ${PASS} needed`)}</h2>
   <p class="count">${T(`${h.ok} / ${h.N} נכונות · ${h.min} דק׳ · ${MODE[h.mode][0]}`,`${h.ok} / ${h.N} correct · ${h.min} min · ${MODE[h.mode][1]}`)}${timeUp||h.time?' · '+T('הזמן נגמר','time ran out'):''}</p>
   <p class="ex-motto">${pickLine(RES_LINES)}</p>
   <div class="ex-rbtns">${k<SIMS.length-1?`<button type="button" class="pri" data-x="nextexam">${T(`מבחן ${k+2} ›`,`Exam ${k+2} ›`)}</button>`:''}<button type="button" data-x="review">✎ ${T('סקירת המבחן','Review this exam')}</button><button type="button" data-x="csv">⬇ CSV</button><button type="button" data-x="close">${T('לרשימת המבחנים','Back to the exams')}</button></div>
   ${canFin?`<button type="button" class="ex-fin" data-x="finish">↩ ${T(`השלם את השאלות שלא הגעת אליהן (נשארו ${left})`,`Finish the questions you did not reach (${left} left)`)}</button>`:''}
   <div class="ex-sec">${T(`פירוט לפי תחום · ${pctOf(h)}% נכונות`,`Domain breakdown · ${pctOf(h)}% right`)}</div>
   <div class="ex-doms">${Object.keys(GN).filter(g=>h.by[g]).map(g=>{const [a,b]=h.by[g],p=Math.round(a/b*100);return `<div class="ex-dom"><div><b>${T(GN[g][0],GN[g][1])}</b><span dir="ltr">${a}/${b}</span></div><span class="pbar ${p>=70?'good':'low'}"><i style="width:${p}%"></i></span><small>${T(`${p}% · <span dir="ltr">${GW[g]}</span> מהמבחן האמיתי`,`${p}% · ${GW[g]} of the real exam`)}</small></div>`}).join('')}</div>
   <div class="ex-sec">${T('ניסיונות אחרונים','Recent')}</div>
   <div class="ex-hist">${(o.hist||[]).slice().reverse().slice(0,5).map(x=>`<div class="ex-h"><span>${x.s>=PASS?'✅':'📝'}</span><div><b><span dir="ltr">${x.s} / 1000</span> · ${x.s>=PASS?T('עובר','pass'):T(`מתחת ל-${PASS}`,`below ${PASS}`)} · ${T(MODE[x.mode][0],MODE[x.mode][1])}${x.fin?' · '+T('הושלם','finished'):''}</b><small><span dir="ltr">${new Date(x.d).toISOString().slice(0,10)}</span> · ${x.min} ${L('דק׳','min')} · ${Object.keys(GN).filter(g=>x.by&&x.by[g]).map(g=>`${L(GN[g][0],GN[g][1])} ${Math.round(x.by[g][0]/x.by[g][1]*100)}%`).join(' · ')}</small></div></div>`).join('')}</div>
  </div>`;
  ov.scrollTop=0;renderSims();if(typeof score==='function')score();overall();
}
function toast(msg){const t=document.createElement('div');t.className='ex-toast ux';t.setAttribute('role','status');t.textContent=msg;document.body.appendChild(t);setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),400)},3500)}
function csv(k){
  const o=simRes[k],lr=o&&o.lastRun;if(!lr)return;const he=LANG==='he';
  const rows=[[L('מספר','No.'),L('תחום','Domain'),L('סוג','Type'),L('מצב','Status'),L('שאלה','Question'),L('תשובה נכונה','Correct answer'),L('הסבר','Explanation')]];
  lr.ids.forEach((i,p)=>{const a=lr.ans[i],fl=(lr.flags||[]).includes(i);if(a&&a.ok&&!fl)return;const q=QS[i],e=QS_EN[i]||[];
    const st=!a?L('לא נענתה','Blank'):!a.ok?L('שגויה','Wrong'):L('סומנה','Flagged');
    let corr;if(!isRows(q)){const opts=he?q[2]:(e[1]||q[2]);corr=[...correctSet(q)].map(j=>plain(opts[j])).join(' | ')}else corr=L('ראה את השאלה בחוברת','See the question in the workbook');
    rows.push([p+1,he?q[0]:DOMAIN_EN[q[0]],L(...TYPE[qTypeOf(q)]),st,plain(he?q[1]:(e[0]||q[1])),corr,plain(he?q[4]:(e[2]||q[4]))])});
  const txt='﻿'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const u=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=`AZ-104_Exam${k+1}_review_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
}
function finishRun(k){const lr=simRes[k].lastRun;const run=newRun(k,'finish',lr.ids,JSON.parse(JSON.stringify(lr.ans)),lr.remain);run.flags=(lr.flags||[]).slice();run.baseMode=lr.mode;begin(run)}

/* ---------- אירועים ---------- */
ov.addEventListener('change',e=>{
  if(!R||R.stage!=='q')return;const qel=e.target.closest('.q');if(!qel||qel.dataset.done)return;const i=+qel.dataset.i;
  if(kindOf(QS[i])==='single'&&e.target.matches('input')){gradeEl(qel,i);head();foot()}
});
ov.addEventListener('click',e=>{
  if(e.target.dataset&&e.target.dataset.bg){closeOv();return}
  const g=e.target.closest('[data-go]');if(g&&R&&R.stage==='q'&&g.closest('.ex-grid')){go(+g.dataset.go);return}
  const b=e.target.closest('[data-x]');if(!b||!R)return;const a=b.dataset.x;
  if(a==='close'){closeOv();return}
  if(R.stage==='intro'){
    if(a==='sim'||a==='prac'){delete runs[R.k];saveRuns();begin(newRun(R.k,a))}
    else if(a==='resume')begin(runs[R.k]);
    return}
  if(R.stage==='res'){
    const k=R.k;
    if(a==='nextexam')intro(k+1);
    else if(a==='review'){const lr=simRes[k].lastRun;const run=newRun(k,'redo',lr.ids,JSON.parse(JSON.stringify(lr.ans)));run.flags=(lr.flags||[]).slice();begin(run)}
    else if(a==='finish')finishRun(k);
    else if(a==='csv')csv(k);
    return}
  if(R.stage!=='q')return;
  const i=R.ids[R.pos];
  if(a==='prev')go(R.pos-1);
  else if(a==='next')go(R.pos+1);
  else if(a==='flag'){const f=R.flags.indexOf(i);f<0?R.flags.push(i):R.flags.splice(f,1);foot();persist()}
  else if(a==='bm'){window.qMarks=window.qMarks||{};if(window.qMarks[i])delete window.qMarks[i];else window.qMarks[i]=1;store('az104-marks',JSON.stringify(window.qMarks));if(window.qMarkSync)window.qMarkSync();head()}
  else if(a==='fs'){xfs=(xfs+1)%3;store('az104-xmfs',xfs);ov.classList.remove('ex-fs1','ex-fs2');if(xfs)ov.classList.add('ex-fs'+xfs)}
  else if(a==='aud'){const el=els[i];if(el&&window.audPlayQ)window.audPlayQ(i,el)}
  else if(a==='check'){const el=els[i];if(!hasVal(el,QS[i])){toast(isRows(QS[i])?L('השלם את כל השורות קודם.','Complete all rows first.'):L(`בחר ${QS[i][3].length} תשובות.`,`Choose ${QS[i][3].length} answers.`));return}gradeEl(el,i);head();foot()}
  else if(a==='reveal'){const el=els[i];el.querySelectorAll('input:checked').forEach(x=>x.checked=false);el.querySelectorAll('select').forEach(s=>s.value='');R.ans[i]={v:isRows(QS[i])?{}:[],ok:false,rev:1};res[i]=0;store('az104-qres',JSON.stringify(res));delete els[i];show()}
  else if(a==='again'){delete R.ans[i];delete els[i];show()}
  else if(a==='brk')takeBreak();
  else if(a==='endbrk'){R.brUntil=0;const x=ov.querySelector('.ex-break');if(x)x.remove();persist()}
  else if(a==='quit'){persist();closeOv();toast(L('המבחן נשמר. אפשר להמשיך מאותה שאלה.','The exam was saved. You can continue from the same question.'))}
  else if(a==='savequit')finish(false);
  else if(a==='abort'){
    if(R.mode==='prac'||R.mode==='finish'){persist();closeOv();toast(L('המבחן נשמר. אפשר להמשיך מאותה שאלה.','The exam was saved. You can continue from the same question.'));return}
    if(R.mode==='redo'){finish(false);return}
    if(confirm(L('לבטל את הניסיון? בסימולציה הוא לא יישמר.','Cancel this attempt? In a simulation it will not be saved.'))){delete runs[R.k];saveRuns();closeOv()}}
  else if(a==='submit'){const c=counts(),left=c.n-c.a;
    if(left&&!armed){armed=1;b.innerHTML=T(`להגיש עם ${left} ריקות?`,`Submit with ${left} blank?`);b.classList.add('armed');setTimeout(()=>{if(armed&&b.isConnected){armed=0;b.classList.remove('armed');b.innerHTML=T('הגשת המבחן','Submit exam')}},4000);return}
    finish(false)}
});
addEventListener('keydown',e=>{
  if(!R||R.stage!=='q'||e.ctrlKey||e.metaKey||e.altKey)return;if(ov.querySelector('.ex-break'))return;
  const t=e.target;if(t&&t.matches&&t.matches('select,textarea,input[type=text],input[type=number],input[type=search]'))return;
  const el=els[R.ids[R.pos]];if(!el)return;const rtl=document.documentElement.dir==='rtl';const btn=x=>ov.querySelector(`.ex-btns [data-x="${x}"]`);
  if(/^(Digit|Numpad)[1-9]$/.test(e.code)){const k=+e.code.slice(-1)-1;const ins=[...el.querySelectorAll(':scope>label>input')];if(ins[k]&&!ins[k].disabled){ins[k].click();e.preventDefault()}return}
  if(e.key==='Enter'){const b=el.querySelector('.ex-check');if(b){b.click();e.preventDefault()}return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const fwd=(e.key==='ArrowLeft')===rtl;const b=btn(fwd?'next':'prev');if(b&&!b.disabled){b.click();e.preventDefault()}return}
  if(e.code==='KeyF'||e.code==='KeyM'){const b=btn('flag');if(b){b.click();e.preventDefault()}}
});
addEventListener('pagehide',()=>{if(R&&R.stage==='q')persist()});
document.getElementById('langBtn').addEventListener('click',()=>{if(!R)return;if(R.stage==='intro')intro(R.k);else if(R.stage==='q'){els={};frame();show();if(R.brUntil&&Date.now()<R.brUntil)breakBox()}else if(R.stage==='res')results(R.k,false)});

/* ---------- רשימת המבחנים ---------- */
renderSims=function(){
  const el=document.getElementById('simList');if(!el)return;
  const bestOf=r=>r?(r.bestS!=null?r.bestS:(r.best||0)*10):0;
  const att=SIMS.filter((x,k)=>simRes[k]).length,passed=SIMS.filter((x,k)=>bestOf(simRes[k])>=PASS).length;
  const best=Math.max(0,...SIMS.map((x,k)=>bestOf(simRes[k])));
  const cnt=g=>SIMS.map(x=>x.all.filter(i=>EXAM_GROUP[QS[i][0]]===g).length);
  el.innerHTML=`<div class="ex-stats ux"><div><b dir="ltr">${att} / ${SIMS.length}</b><small>${T('נעשו','Attempted')}</small></div><div><b>${passed}</b><small>${T('עברו','Passed')}</small></div><div><b>${att?best:'–'}</b><small>${T('הכי טוב / 1000','Best / 1000')}</small></div></div>
   <details class="ex-what ux"><summary>📊 ${T('מה יש במבחנים','What is in these papers')}</summary><div class="ex-tw"><table><thead><tr><th>${T('תחום','Domain')}</th>${SIMS.map((x,k)=>`<th>${T(`מבחן ${k+1}`,`Exam ${k+1}`)}</th>`).join('')}<th>${T('במבחן האמיתי','Real exam')}</th></tr></thead><tbody>${Object.keys(GN).map(g=>`<tr><td>${T(GN[g][0],GN[g][1])}</td>${cnt(g).map(n=>`<td>${n}</td>`).join('')}<td dir="ltr">${GW[g]}</td></tr>`).join('')}<tr class="tot"><td>${T('סה״כ','Total')}</td>${SIMS.map(x=>`<td>${x.all.length}</td>`).join('')}<td></td></tr></tbody></table></div>
   <p class="count">${T('כל השאלות במבחנים לקוחות ממאגר השאלות של החוברת, וכל שאלה מופיעה במבחן אחד בלבד. בחלק מהמבחנים יש סדרת כן או לא או תרחיש.','All exam questions come from the workbook bank, and each question appears in one exam only. Some exams include a yes-or-no series or a case study.')}</p></details>
   ${SIMS.map((x,k)=>{const r=simRes[k],run=runs[k],h=r&&r.hist&&r.hist.slice(-1)[0];const last=h?h.s:(r?(r.scaled!=null?r.scaled:(r.last||0)*10):null),bs=bestOf(r);
     const lr=r&&r.lastRun,left=lr?lr.ids.filter(i=>!lr.ans[i]).length:0,canFin=left>0&&lr.remain>30000;
     const ic=run?'⏸':!r?'📄':bs>=PASS?'✅':'📝';
     const sub=run?T(`בתהליך · ${MODE[run.mode][0]} · ענית על ${Object.keys(run.ans).length}/${run.ids.length}`,`In progress · ${MODE[run.mode][1]} · ${Object.keys(run.ans).length}/${run.ids.length} answered`)
       :r?T(`${r.n} ${r.n===1?'ניסיון':'ניסיונות'} · אחרון ${last}`,`${r.n} attempt${r.n===1?'':'s'} · last ${last}`):T(`${x.all.length} שאלות · ${EXAM_MIN} דקות${x.yn.length?' · כן או לא':''}${x.c?' · תרחיש':''}`,`${x.all.length} questions · ${EXAM_MIN} minutes${x.yn.length?' · yes or no':''}${x.c?' · case study':''}`);
     return `<div class="ex-row ux${bs>=PASS?' passed':''}"><span class="ex-ri">${ic}</span><div class="ex-rn"><b>${T(`מבחן ${k+1}`,`Exam ${k+1}`)}</b><small>${sub}</small>${r?`<span class="pbar ${last>=PASS?'good':'low'}"><i style="width:${Math.round(last/10)}%"></i></span>`:''}</div>
      ${r?`<div class="ex-rs"><b dir="ltr">${bs}</b><small>${h?T(MODE[h.mode][0],MODE[h.mode][1]):T('הכי טוב','best')}</small></div>`:''}
      ${canFin&&!run?`<button type="button" class="ex-sm" data-fin="${k}" title="${L(`השלם ${left} שאלות שלא הגעת אליהן`,`Finish ${left} questions you did not reach`)}">↩ ${left}</button>`:''}
      ${h&&!run?`<button type="button" class="ex-sm" data-res="${k}">${T('תוצאות','Results')}</button>`:''}
      <button type="button" class="${run?'pri':''}" data-sim="${k}">${run?T('המשך','Continue'):r?T('שוב','Retake'):T('התחל','Start')}</button></div>`}).join('')}`;
};
document.getElementById('simList').addEventListener('click',e=>{
  const s=e.target.closest('[data-sim]'),f=e.target.closest('[data-fin]'),r=e.target.closest('[data-res]');
  if(s)intro(+s.dataset.sim);else if(f)finishRun(+f.dataset.fin);else if(r)results(+r.dataset.res,false);
});
renderSims();
window.examIntro=intro;
window.examState=()=>R&&{k:R.k,stage:R.stage,mode:R.mode,pos:R.pos,ans:R.ans&&Object.keys(R.ans).length,remain:R.remain};
})();
