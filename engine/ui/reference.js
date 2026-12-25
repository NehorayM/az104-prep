// ================= SEARCH, REFERENCE & CHAPTER STATES =================
const SYL_BY={}; SYL.forEach(o=>{ SYL_BY[o.id]=o; });
const plainOf=html=>{ const d=document.createElement('div'); d.innerHTML=html; return d.textContent.replace(/\s+/g,' ').trim(); };
function stuOpenAt(ch,k){ stuOpen(ch); setTimeout(()=>{ const t=$('stuT'+k); if(t) t.scrollIntoView({block:'start'}); },80); }
// Built on first use. Exam questions are left out on purpose: finding one here would spoil it.
let findIx=null;
function findIndex(){
  if(findIx) return findIx;
  findIx=[];
  STU_CH.forEach((c,i)=>c.topics.forEach((t,k)=>findIx.push({kind:'Chapter '+(i+1),nm:t.nm,tx:t.blocks.map(b=>plainOf(lbHTML(b))).join(' '),go:()=>stuOpenAt(i,k)})));
  EXS.forEach(x=>findIx.push({kind:x.kind==='sim'?'Simulated lab':'Exercise',nm:x.title,tx:x.task||x.story||'',go:()=>exShow(x)}));
  Object.keys(CODEX).forEach(k=>findIx.push({kind:'Term',nm:k,tx:CODEX[k],he:1}));
  SYL.forEach(o=>findIx.push({kind:'Objective '+o.id,nm:o.nm,tx:'',go:()=>{ if(o.ch>=0) stuOpen(o.ch); }}));
  findIx.forEach(e=>{ e.lo=(e.nm+' '+e.tx).toLowerCase(); });
  return findIx;
}
function findRun(q){
  const w=String(q||'').toLowerCase().split(/\s+/).filter(Boolean); if(!w.length) return [];
  return findIndex().filter(e=>w.every(x=>e.lo.includes(x)))
    .map(e=>({e,s:w.reduce((a,x)=>a+(e.nm.toLowerCase().includes(x)?5:1),0)})).sort((a,b)=>b.s-a.s).slice(0,40).map(o=>o.e);
}
const REF_TABS=[['search','Search'],['cmd','Commands'],['aws','AWS → Azure'],['trap','Exam traps'],['marks','Bookmarks']];
function refOpen(tab){
  const b=$('refBody'); b.innerHTML='';
  const bar=el('div',null,'chiprow'); REF_TABS.forEach(([k,n])=>{ const c=el('button',n,'minichip'+(k===tab?' on':'')); c.setAttribute('aria-pressed',k===tab); c.onclick=()=>refOpen(k); bar.appendChild(c); }); b.appendChild(bar);
  if(tab==='search'){
    const i=el('input',null,'exin'); i.type='search'; i.placeholder='Search chapters, terms, exercises…'; i.setAttribute('aria-label','Search all learning content'); b.appendChild(i);
    const out=el('div',null,'exz'); out.setAttribute('aria-live','polite'); b.appendChild(out);
    const w1=()=>i.value.trim().toLowerCase().split(/\s+/)[0]||'';
    i.oninput=()=>{ const r=findRun(i.value); out.innerHTML='';
      if(!i.value.trim()) return; out.appendChild(el('div',r.length?plural(r.length,'result')+(r.length===40?' (first 40)':''):'Nothing found. Try one word, such as peering.','meta'));
      r.forEach(e=>{ const p=Math.max(0,e.tx.toLowerCase().indexOf(w1())-50), c=el(e.go?'button':'div','<b>'+esc(e.nm)+'</b> <span class="meta">'+esc(e.kind)+'</span><div class="meta"'+(e.he?' dir="rtl" lang="he"':'')+'>'+esc((p?'… ':'')+e.tx.slice(p,p+150))+'</div>','card'); if(e.go) c.onclick=e.go; out.appendChild(c); }); };
    setTimeout(()=>{ if(route==='refScreen') i.focus(); },60);
  } else if(tab==='cmd'){
    b.appendChild(el('div','Every command here also appears as an exercise or in the CLI chapter. Names such as rg-web are examples.','meta'));
    STU_CH.forEach(c=>c.topics.forEach(t=>t.blocks.forEach(k=>{ if(k.t==='table'&&/Azure CLI/.test((k.head||[]).join())) b.appendChild(el('div',exTable(k.head,k.rows))); })));
    ['cli','ps'].forEach(sh=>{ b.appendChild(el('div',sh==='cli'?'Azure CLI':'Azure PowerShell','sechead'));
      EXS.filter(x=>x.kind==='cmd'&&x.shell===sh).forEach(x=>b.appendChild(el('div','<b>'+esc(x.title)+'</b><pre dir="ltr">'+esc(x.sol)+'</pre><div class="meta">'+esc(x.why)+'</div>','card'))); });
  } else if(tab==='aws'){
    STU_CH[0].topics.forEach((t,k)=>{ const h=t.blocks.filter(x=>x.t==='table').map(lbHTML).join(''); if(!h) return; b.appendChild(el('div',esc(t.nm),'sechead')); b.appendChild(el('div',h,'tbl')); const g=el('button','Read this topic','btn ghost sm'); g.onclick=()=>stuOpenAt(0,k); b.appendChild(g); });
  } else if(tab==='trap'){
    STU_CH.forEach((c,i)=>{ const T=[]; c.topics.forEach((t,k)=>t.blocks.forEach(x=>{ if(x.t==='trap') T.push([k,x]); })); if(!T.length) return;
      b.appendChild(el('div',c.em+' '+esc(c.nm),'sechead')); T.forEach(([k,x])=>{ const r=el('button',mdInline(x.x),'card'); r.onclick=()=>stuOpenAt(i,k); b.appendChild(r); }); });
  } else {
    const M=(P.stuMarks||[]).filter(m=>STU_CH[m[0]]&&STU_CH[m[0]].topics[m[1]]);
    if(!M.length) b.appendChild(el('div','No saved topics yet. Open a chapter and tap ☆ next to a topic.','card'));
    M.forEach(m=>{ const r=el('button','<b>'+esc(STU_CH[m[0]].topics[m[1]].nm)+'</b><div class="meta">'+esc(STU_CH[m[0]].nm)+'</div>','card'); r.onclick=()=>stuOpenAt(m[0],m[1]); b.appendChild(r); });
  }
  go('refScreen'); $('refScreen').scrollTop=0;
}
// ☆ beside each topic of the open chapter
function stuMarkStars(i){
  document.querySelectorAll('#stuBody .stutopic').forEach((s,k)=>{
    const has=()=>(P.stuMarks||[]).some(m=>m[0]===i&&m[1]===k), h=s.querySelector('h2'), b=el('button','','stustar');
    const paint=()=>{ b.textContent=has()?'★':'☆'; b.setAttribute('aria-pressed',has()); b.setAttribute('aria-label',(has()?'Remove bookmark: ':'Bookmark: ')+STU_CH[i].topics[k].nm); };
    b.onclick=()=>{ P.stuMarks=has()?P.stuMarks.filter(m=>!(m[0]===i&&m[1]===k)):(P.stuMarks||[]).concat([[i,k]]); saveProfile(); paint(); };
    paint(); h.appendChild(b);
  });
}
// What has been shown for a chapter. Opening and rereading never go past Studying.
const STU_STATES=['Not started','Opened','Studying','Knowledge check passed','Practical exercise completed','Independently validated','Mastered'];
function stuState(i){
  const r=stuRec(i)||{}, ob=SYL.filter(o=>o.ch===i), ex=EXS.filter(x=>ob.some(o=>o.id===x.obj)||(x.kind==='cmd'&&i===16)||(x.kind==='kql'&&i===17));
  const un=ex.filter(x=>exRec(x.id)&&!exRec(x.id).h), qs=[...new Set(ob.flatMap(o=>o.q))].map(q=>(P.qa||{})[q]).filter(a=>a&&!a[1]);
  const valid=qs.length>=10&&qs.filter(a=>a[0]).length/qs.length>=.8, quiz=stuBest(i)>=STU_PASS;
  if(!quiz) return r.read||stuBest(i)?2:r.op?1:0;
  if(ex.length&&!un.length) return 3;
  if(!ob.length||!valid) return ex.length?4:3;
  return un.length===ex.length?6:5;
}
$('refBack').onclick=()=>{ go('homeScreen'); renderHome(); };
$('refOpen').onclick=()=>refOpen('search');
