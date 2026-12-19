
/* ---------- שמע: הקראה בעברית ובאנגלית, מקבצי mp3 ליד החוברת, ועם קול הדפדפן כגיבוי ---------- */
(()=>{
const AUD_DIR='AZ-104_audio/';
const SKIP='figure,svg,button,.pager,.hmore,.ux,input,select,textarea,script,style,.navprog,#myProgress,#simList,#questions,.result,.sticky-score,.tools,.exp,#examProg,.aud,.rel,.sn,.star,summary .count';
const BLOCK=/^(P|DIV|LI|H1|H2|H3|H4|H5|TR|UL|OL|TABLE|SECTION|DETAILS|SUMMARY|BLOCKQUOTE|LABEL)$/;
function clean(s){return s.replace(/[★✓✗→←↔⇄•·]/g,' ').replace(/\s+([.,:;!?])/g,'$1').replace(/([.!?:])\s*\.+/g,'$1').replace(/\s{2,}/g,' ').replace(/^[\s.]+/,'').trim()}
function textOf(root,lang,extraSkip){
  const other=lang==='he'?'en':'he';let out='';
  const brk=()=>{out=out.replace(/[\s,]+$/,'');if(out&&!/[.!?:]$/.test(out))out+='.';if(out)out+=' '};
  const walk=n=>{
    if(n.nodeType===3){out+=n.textContent;return}
    if(n.nodeType!==1)return;
    if(n.classList.contains(other))return;
    if(n.matches(SKIP)||(extraSkip&&n.matches(extraSkip)))return;
    const tag=n.tagName;
    if(tag==='BR'){brk();return}
    if(tag==='TD'||tag==='TH'){n.childNodes.forEach(walk);out+=', ';return}
    let blk=BLOCK.test(tag);
    if(!blk&&!n.classList.contains('he')&&!n.classList.contains('en')&&n.isConnected){const d=getComputedStyle(n).display;blk=d!=='inline'&&d!=='contents'&&d!=='none'}
    if(blk)brk();
    n.childNodes.forEach(walk);
    if(blk)brk();
  };
  walk(root);return clean(out);
}
const strip=h=>{const d=document.createElement('div');d.innerHTML=h||'';return d};
/* כל יחידות ההקראה, לפי סדר המסמך */
function units(){
  const U=[];const add=(id,el,get,host,kind)=>U.push({id,el,get,host:host||el,kind:kind||'unit'});
  const intro=(sec,skip)=>add('s-'+sec.id,sec,l=>textOf(sec,l,skip),sec.querySelector('h2'));
  document.querySelectorAll('section[id]').forEach(sec=>{
    const id=sec.id;
    if(id==='src')return;
    if(id==='learn'){intro(sec,'.chapter');sec.querySelectorAll('.chapter').forEach((c,k)=>add('ch-'+k,c,l=>textOf(c,l),c.querySelector('h3,h2')));return}
    if(id==='kw'){add('s-kw',sec,l=>[...sec.querySelectorAll(':scope>h2,:scope>p')].map(x=>textOf(x,l)).filter(Boolean).join(' '),sec.querySelector('h2'));
      sec.querySelectorAll('.kw').forEach((r,k)=>{r.dataset.aud='kw-'+k;add('kw-'+k,r,l=>textOf(r,l,'input'),r.querySelector('.term'),'kw')});return}
    if(id==='labs'){intro(sec,'details.lab');sec.querySelectorAll('details.lab').forEach((d,k)=>add('lab-'+k,d,l=>textOf(d,l),d.querySelector('summary'),'lab'));return}
    if(id==='qs'){intro(sec);return}
    intro(sec);
  });
  return U;
}
function qUnits(){
  const U=[];
  document.querySelectorAll('#questions .case').forEach(c=>{const key=c.dataset.case;if(key)U.push({id:'case-'+key,el:c,get:l=>textOf(c,l),host:c.querySelector('h3'),kind:'case'})});
  document.querySelectorAll('#questions .q').forEach(q=>{const i=+q.dataset.i;U.push({id:'q-'+i,el:q,get:l=>qText(i,l),host:q.querySelector('.qx'),kind:'q'})});
  return U;
}
/* שאלה: הגזע והתשובות, מהנתונים עצמם, כדי שהטקסט לא יהיה תלוי בסדר הערבוב */
function qText(i,l){
  const q=QS[i],e=QS_EN[i]||[];const t=(q[5]||{}).t;
  const stem=textOf(strip(l==='he'?q[1]:(e[0]||q[1])),l);
  const opts=(l==='he'?q[2]:(e[1]||q[2])).map(x=>textOf(strip(x),l));
  const say=(he,en)=>l==='he'?he:en;
  const lead=t==='order'?say('הפריטים לסידור:','The items to order:'):t==='match'?say('השורות:','The rows:'):say('התשובות:','The answers:');
  return clean(stem+' '+lead+' '+opts.map((o,k)=>(t==='yn'?'':say('תשובה ','Answer ')+(k+1)+'. ')+o+(/[.!?]$/.test(o)?'':'.')).join(' '));
}
function qxText(i,l){const q=QS[i],e=QS_EN[i]||[];return textOf(strip(l==='he'?q[4]:(e[2]||q[4])),l)}

/* ---------- מצב יצוא: מחולל השמע קורא את כל הטקסטים מכאן ---------- */
function dumpAll(){
  const all={};const put=(id,get)=>{all[id]={he:get('he'),en:get('en')}};
  units().forEach(u=>put(u.id,u.get));
  QS.forEach((_,i)=>{put('q-'+i,l=>qText(i,l));put('qx-'+i,l=>qxText(i,l))});
  Object.keys(CASES).forEach(c=>{const d=document.createElement('div');d.innerHTML=caseCard(c).innerHTML;put('case-'+c,l=>textOf(d,l))});
  return all;
}
window.audDumpNow=dumpAll;
if(location.hash==='#auddump'){
  const all=dumpAll();
  const pre=document.createElement('pre');pre.id='audDump';pre.textContent=JSON.stringify(all);document.body.appendChild(pre);
  return;
}

/* ---------- הנגן ---------- */
let S={};try{S=JSON.parse(localStorage.getItem('az104-aud')||'{}')}catch(e){}
S.rate=S.rate||1;if(S.cont===undefined)S.cont=true;
const save=()=>{try{localStorage.setItem('az104-aud',JSON.stringify(S))}catch(e){}};
const audio=new Audio();audio.preload='auto';
let cur=null,list=[],playing=false,useTTS=false,ttsUtt=null;
const bar=document.createElement('div');bar.id='audBar';bar.className='hide';bar.setAttribute('role','region');
bar.innerHTML=`<div class="acap" aria-live="off"></div><div class="apr"><i></i></div><button type="button" class="ab" data-a="prev" data-aria-he="הקודם" data-aria-en="Previous">⏮</button><button type="button" class="ab main" data-a="play" data-aria-he="נגן או השהה" data-aria-en="Play or pause">⏸</button><button type="button" class="ab" data-a="next" data-aria-he="הבא" data-aria-en="Next">⏭</button><span class="al"></span><span class="apc ux" dir="ltr"></span><select data-aria-he="מהירות" data-aria-en="Speed">${[0.8,1,1.15,1.3,1.5,1.75].map(r=>`<option value="${r}" ${r==S.rate?'selected':''}>${r}×</option>`).join('')}</select><label class="ac"><input type="checkbox" ${S.cont?'checked':''}><span class="he">רצוף</span><span class="en">Continuous</span></label><button type="button" class="ab" data-a="stop" data-aria-he="סגור" data-aria-en="Close">✕</button>`;
document.body.appendChild(bar);
const apc=bar.querySelector('.apc');
const lab=bar.querySelector('.al'),playBtn=bar.querySelector('[data-a="play"]'),cap=bar.querySelector('.acap'),prog=bar.querySelector('.apr i');
/* תזמון מילים: קבצי סקריפט קטנים ליד קבצי השמע */
const W={};let want=null;
window.AUDW=(key,words)=>{W[key]=words;if(want===key)prepare()};
function loadWords(key){if(W[key]){prepare();return}const s=document.createElement('script');s.src=AUD_DIR+key+'.js';s.onerror=()=>s.remove();document.head.appendChild(s)}
let cues=null,ranges=null,lastW=-1,lastC=-1;
const HL=('highlights' in CSS)&&typeof Highlight!=='undefined';
/* משפטים לכתוביות, לפי סימני הפיסוק בטקסט המוקרא */
function mkCues(text,words){
  const sp=[];let c=0;
  words.forEach((w,k)=>{const i=text.indexOf(w[2],c);if(i<0||i-c>60)return;sp.push({k,t:w[0],s:i,e:i+w[2].length});c=i+w[2].length});
  const out=[];let g=[];
  sp.forEach((x,n)=>{g.push(x);const gap=n+1<sp.length?text.slice(x.e,sp[n+1].s):'';
    if(n+1===sp.length||/[.?!:]/.test(gap)||(gap.includes(',')&&g.length>=7)||g.length>=14){out.push(g);g=[]}});
  return out.map((g,n)=>{const s0=g[0].s,s1=n+1<out.length?out[n+1][0].s:text.length;return {t:g[0].t,txt:text.slice(s0,s1).trim(),w:g.map(x=>({k:x.k,s:x.s-s0,e:x.e-s0}))}});
}
/* טווחים בדף לכל מילה, כדי לסמן איפה מקריאים */
function mkRanges(el,lang,words){
  const other=lang==='he'?'en':'he';const nodes=[];let flat='';
  const walk=n=>{if(n.nodeType===3){nodes.push([n,flat.length]);flat+=n.textContent;return}
    if(n.nodeType!==1||n.classList.contains(other)||n.matches(SKIP))return;n.childNodes.forEach(walk)};
  walk(el);
  const at=i=>{let lo=0,hi=nodes.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(nodes[m][1]<=i)lo=m;else hi=m-1}return nodes[lo]};
  const R=[];let c=0;
  words.forEach((w,k)=>{let i=flat.indexOf(w[2],c);
    if(i<0||i-c>80){const nx=words[k+1];i=nx?flat.indexOf(w[2]+' '+nx[2]):-1;if(i<0)i=flat.indexOf(w[2]);if(i<0){R.push(null);return}}
    const a=at(i),b=at(i+w[2].length-1);if(!a||!b){R.push(null);return}
    try{const r=document.createRange();r.setStart(a[0],i-a[1]);r.setEnd(b[0],i+w[2].length-b[1]);R.push(r)}catch(e){R.push(null)}
    c=i+w[2].length});
  return R;
}
function prepare(){
  if(!cur)return;const l=LANG==='en'?'en':'he';const key=l+'/'+cur.id;if(want!==key||!W[key])return;
  cues=mkCues(cur.get(l),W[key]);ranges=mkRanges(cur.el,l,W[key]);lastW=-1;lastC=-1;
}
function clearMarks(){if(HL)CSS.highlights.delete('aud-w');cap.innerHTML='';prog.style.width='0';apc.textContent='';lastW=-1;lastC=-1}
function esc(s){return s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}
function showCue(ci,wk){
  const c=cues[ci];if(!c)return;
  if(ci!==lastC){lastC=ci;let h='',p=0;c.w.forEach(x=>{h+=esc(c.txt.slice(p,x.s))+`<span data-k="${x.k}">${esc(c.txt.slice(x.s,x.e))}</span>`;p=x.e});cap.innerHTML=h+esc(c.txt.slice(p))}
  cap.querySelectorAll('span.on').forEach(s=>s.classList.remove('on'));const s=cap.querySelector(`span[data-k="${wk}"]`);if(s)s.classList.add('on');
}
function onTime(){
  if(!cur||useTTS)return;const d=audio.duration;if(d){const p=audio.currentTime/d*100;prog.style.width=p+'%';apc.textContent=Math.floor(p)+'%'}
  if(!cues||!cues.length)return;const t=audio.currentTime;const ws=W[want];if(!ws)return;
  let lo=0,hi=ws.length-1,k=-1;while(lo<=hi){const m=(lo+hi)>>1;if(ws[m][0]<=t+0.05){k=m;lo=m+1}else hi=m-1}
  if(k<0||k===lastW)return;lastW=k;
  let ci=0;for(let n=0;n<cues.length;n++)if(cues[n].t<=t+0.05)ci=n;
  showCue(ci,k);
  const r=ranges&&ranges[k];
  if(r&&HL){CSS.highlights.set('aud-w',new Highlight(r));
    if(S.follow!==false&&!cur.el.closest('details:not([open])')){const b=r.getBoundingClientRect();const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navh'))||60;
      if(b.height&&(b.bottom>innerHeight-bar.offsetHeight-20||b.top<top+10))scrollBy({top:b.top-top-innerHeight*0.25,behavior:'smooth'})}}
}
audio.addEventListener('timeupdate',onTime);
bar.querySelector('select').addEventListener('change',e=>{S.rate=+e.target.value;save();audio.playbackRate=S.rate});
bar.querySelector('input').addEventListener('change',e=>{S.cont=e.target.checked;save()});
bar.addEventListener('click',e=>{const a=(e.target.closest('[data-a]')||{}).dataset;if(!a||!a.a)return;
  if(a.a==='play')toggle();else if(a.a==='next')step(1);else if(a.a==='prev')step(-1);else if(a.a==='stop')stop(true)});
function setPlaying(p){playing=p;playBtn.textContent=p?'⏸':'▶';document.querySelectorAll('.aud.on').forEach(b=>b.classList.remove('on'));if(p&&cur&&cur.btn)cur.btn.classList.add('on')}
function visible(u){if(u.el.closest('.hide'))return false;const d=u.el.closest('details');return !!u.el.isConnected&&(u.el.offsetParent!==null||!!d)}
function playUnit(u,scroll){
  stopSound();cur=u;u.label=u.kind==='qx'?L('הסבר','Explanation'):(label(u)||u.id);
  document.querySelectorAll('.aud-on').forEach(x=>x.classList.remove('aud-on'));
  if(u.el.closest('details')&&!u.el.closest('details').open&&u.kind!=='lab')u.el.closest('details').open=true;
  if(u.kind!=='qx')u.el.classList.add('aud-on');
  if(scroll)u.el.scrollIntoView({block:'start'});
  bar.classList.remove('hide');document.body.classList.add('aud-pad');
  lab.textContent=(u.label||'').slice(0,80);
  const l=LANG==='en'?'en':'he';useTTS=false;
  clearMarks();cues=null;ranges=null;want=l+'/'+u.id;loadWords(want);
  audio.src=AUD_DIR+l+'/'+u.id+'.mp3';audio.playbackRate=S.rate;
  audio.play().then(()=>setPlaying(true)).catch(()=>speak(u));
  setPlaying(true);
}
function speak(u){
  if(!('speechSynthesis' in window)){setPlaying(false);return}
  useTTS=true;speechSynthesis.cancel();const l=LANG==='en'?'en':'he';
  const txt=u.get(l);const parts=txt.match(/[^.!?]+[.!?]*/g)||[txt];let k=0;
  const say=()=>{if(!useTTS||cur!==u)return;if(k>=parts.length){ended();return}
    cap.textContent=parts[k].trim();ttsUtt=new SpeechSynthesisUtterance(parts[k++]);ttsUtt.lang=l==='en'?'en-US':'he-IL';ttsUtt.rate=S.rate;
    const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith(l==='en'?'en':'he'));if(v)ttsUtt.voice=v;
    ttsUtt.onend=say;ttsUtt.onerror=()=>setPlaying(false);speechSynthesis.speak(ttsUtt)};
  say();setPlaying(true);
}
function stopSound(){audio.pause();useTTS=false;if('speechSynthesis' in window)speechSynthesis.cancel();clearMarks()}
function stop(hide){stopSound();setPlaying(false);document.querySelectorAll('.aud-on').forEach(x=>x.classList.remove('aud-on'));if(hide){bar.classList.add('hide');document.body.classList.remove('aud-pad');cur=null}}
function toggle(){if(!cur)return;if(playing){if(useTTS){speechSynthesis.cancel();useTTS=false}else audio.pause();setPlaying(false)}else{if(!useTTS&&audio.src&&audio.currentTime>0&&!audio.ended){audio.play();setPlaying(true)}else playUnit(cur)}}
function seq(){return list.filter(u=>u.kind!=='qx'&&visible(u))}
function step(d){if(!cur)return;const s=seq();let k=s.findIndex(u=>u.id===cur.id&&u.el===cur.el);if(k<0)k=s.findIndex(u=>cur.el.compareDocumentPosition(u.el)&Node.DOCUMENT_POSITION_FOLLOWING)-(d>0?1:0);const n=s[k+d];const inQ=e=>!!(e&&e.closest('#questions'));
  if(n&&!(d>0&&inQ(cur.el)&&!inQ(n.el))){playUnit(n,true);return}
  if(d>0&&inQ(cur.el)&&window.qPageGo&&window.qPageGo(1)){refresh();const f=seq().find(u=>u.el.closest('#questions'));if(f){playUnit(f,true);return}}
  if(n){playUnit(n,true);return}
  stop(false)}
/* יחידות ששמעת עד הסוף נשמרות, לאחוז השמע */
let heard={};try{heard=JSON.parse(localStorage.getItem('az104-heard')||'{}')}catch(e){}
function markHeard(u){if(!u||!u.id||heard[u.id])return;heard[u.id]=1;try{localStorage.setItem('az104-heard',JSON.stringify(heard))}catch(e){}if(window.uxUpd)window.uxUpd()}
window.audStats=()=>({heard:Object.keys(heard).length,total:units().length+QS.length*2+Object.keys(CASES).length,ids:heard});
function ended(){markHeard(cur);setPlaying(false);if(cur&&cur.kind==='qx')return;if(S.cont)step(1)}
audio.addEventListener('ended',ended);
audio.addEventListener('error',()=>{if(cur&&playing&&!useTTS)speak(cur)});

/* כפתורי ההשמעה ליד כל יחידה */
function mkBtn(u){
  if(!u.host)return;const old=u.host.querySelector(':scope>.aud');if(old){u.btn=old;old._u=u;return}
  const b=document.createElement('button');b.type='button';b.className='aud';b.textContent='🔊';
  b.dataset.ariaHe='השמע';b.dataset.ariaEn='Listen';b.setAttribute('aria-label',L('השמע','Listen'));
  b._u=u;u.btn=b;u.host.appendChild(b);
}
function label(u){return u.host?textOf(u.host,LANG==='en'?'en':'he').replace(/\.$/,''):''}
function refresh(){
  const base=units(),qs=qUnits();list=[];
  base.forEach(u=>{list.push(u);if(u.id==='s-qs')qs.forEach(q=>list.push(q))});
  list.forEach(mkBtn);
  if(cur){const m=list.find(u=>u.el===cur.el&&u.id===cur.id);if(m){m.btn=m.btn||cur.btn;cur=Object.assign(m,{label:cur.label})}}
}
document.addEventListener('click',e=>{const b=e.target.closest('.aud');if(!b||!b._u)return;e.preventDefault();e.stopPropagation();
  const u=b._u;if(cur&&cur.el===u.el&&cur.id===u.id&&playing){toggle();return}playUnit(u,false)},true);
/* הסבר לשאלה: כפתור השמעה מופיע רק אחרי שעונים */
const qh=document.getElementById('questions');
function expBtns(root){
  (root||qh).querySelectorAll('.q.shown .exp').forEach(x=>{
    if(x.querySelector('.aud')||!x.querySelector('b')||x.textContent.length<25)return;
    const q=x.closest('.q'),i=+q.dataset.i;const u={id:'qx-'+i,el:x,host:x,kind:'qx',get:l=>qxText(i,l)};
    u.label=L('הסבר','Explanation');mkBtn(u);x.insertBefore(u.btn,x.firstChild);
  });
}
let pend=0;new MutationObserver(()=>{if(pend)return;pend=requestAnimationFrame(()=>{pend=0;refresh();expBtns()})}).observe(qh,{childList:true,subtree:true});
document.getElementById('langBtn').addEventListener('click',()=>{stop(false);setTimeout(()=>{document.querySelectorAll('#audBar [data-aria-en], .aud').forEach(o=>o.setAttribute('aria-label',o.dataset[LANG==='en'?'ariaEn':'ariaHe']))},0)});
bar.querySelectorAll('[data-aria-en]').forEach(o=>o.setAttribute('aria-label',o.dataset[LANG==='en'?'ariaEn':'ariaHe']));
window.audExpBtns=expBtns;
window.audPlayQ=(i,el)=>{const u={id:'q-'+i,el,host:el.querySelector('.qx'),kind:'q',get:l=>qText(i,l)};playUnit(u,false)};
refresh();
})();
