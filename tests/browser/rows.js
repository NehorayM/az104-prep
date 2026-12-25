// Row questions (matching, ordering, hot area) and the reserved finals. Load ?test=1, eval, await ROWS()
window.ROWS=async function(){
  const t=window.__t, $=id=>document.getElementById(id), out=[], ok=(c,m)=>out.push((c?'ok   ':'FAIL ')+m), keep=JSON.stringify(t.P), sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const errs=[]; const oe=e=>errs.push(e.message); window.addEventListener('error',oe);
  const set=(i,v)=>{ const s=$('gr_'+i); s.value=v; s.dispatchEvent(new Event('change')); };
  const ansOf=()=>(t.sim.ans[t.sim.i]||[]).slice().sort();
  try{
    const rows=t.QS.map((q,i)=>i).filter(i=>t.QS[i].rows); ok(rows.length>0,rows.length+' row questions');
    ok(rows.every(i=>{ const q=t.QS[i]; return q.a.length===q.rows.length&&q.a.every((c,k)=>+c.slice(0,-1)===k+1&&t.gridText(q,c)); }),'every row has exactly one right choice');
    ok(t.QS.every((q,i)=>!q.f===(i<t.QN)),'the finals sit at the end');
    const paper=Math.floor(rows.find(i=>i<t.QN)/t.PAPER_LEN)+1, at=t.paperQs(paper).findIndex(i=>t.QS[i].rows);
    // practice: nothing is shown until each row is set, then every row is marked
    t.startPaper(paper,'practice'); t.simGo?t.simJump(at):0; t.simLoad(); let q=t.QS[t.sim.qs[t.sim.i]];
    ok(!!q.rows&&$('qOpts').querySelectorAll('select').length===q.rows.length,'one list per row'); ok(!$('qOpts').querySelector('.opt'),'no lettered options beside the rows');
    ok([...$('qOpts').querySelectorAll('select')].every(s=>s.labels.length&&s.labels[0].textContent),'every list has a label'); ok(/each|order/i.test($('qMulti').textContent),'says how to answer');
    const wrong=q.rows[0].c.map((_,k)=>'1'+'ABCDEFGHIJ'[k]).find(c=>c!==q.a[0]);
    set(0,wrong); ok(ansOf().join()===wrong,'a row is saved'); set(0,q.a[0]); ok(ansOf().join()===q.a[0],'changing a row replaces it'); set(0,''); ok(!ansOf().length,'a row can be cleared');
    q.a.slice(0,-1).forEach((c,i)=>set(i,c)); ok(!t.simRevealed(),'not revealed while a row is empty'); set(q.a.length-1,q.a[q.a.length-1]); await sleep(50);
    ok(t.simRevealed()&&$('qOpts').querySelectorAll('.gridrow.ok').length===q.rows.length,'all right: every row green'); ok(/Correct/.test($('explain').innerText)&&!/undefined|NaN/.test($('explain').innerText),'explanation is clean');
    set(0,wrong); ok(ansOf().join()===q.a.slice().sort().join(),'locked after the reveal'); t.simAbandon();
    // exam: no reveal, comes back after moving away, marked at the end
    t.P.simSave=null; t.startPaper(paper,'exam'); t.simJump(at); q=t.QS[t.sim.qs[t.sim.i]]; q.a.forEach((c,i)=>set(i,c)); await sleep(30);
    ok(!t.simRevealed()&&!$('qOpts').querySelector('.gridrow.ok'),'exam mode shows nothing'); t.simGo(at?-1:1); t.simJump(at); ok(q.a.every((c,i)=>$('gr_'+i).value===c),'answers are still there after moving');
    t.sim.qs.forEach((qi,k)=>{ if(k!==at) t.sim.ans[k]=t.QS[qi].a.slice(); }); const n=t.sim.qs.length; t.simSubmit(true); await sleep(200); ok(t.paperRec(paper)&&t.paperRec(paper).best===100,'a full right paper is 100% ('+n+')');
    // drawn everywhere with nothing broken
    let bad=0; for(const i of rows){ const b=document.createElement('div'); t.gridDraw(b,t.QS[i],new Set(),()=>{}); t.gridPaint(b,t.QS[i],[]); if(/undefined|NaN/.test(b.textContent)||b.querySelectorAll('.no').length!==t.QS[i].rows.length) bad++; } ok(!bad,'all '+rows.length+' draw and mark');
    // finals stay out of every other pool
    const pools=[t.poolFor?t.poolFor(-1):[],...Object.values(t.bySec)].flat(); ok(pools.every(i=>i<t.QN),'finals are not in practice pools'); let mix=0; for(let k=0;k<20;k++) mix+=t.simBuild().filter(i=>i>=t.QN).length; ok(!mix,'finals are not in 20 random exams');
    if(t.PAPER_COUNT>t.PAPER_MAIN){ delete t.P.papers[t.PAPER_COUNT]; t.startPaper(t.PAPER_COUNT,'practice'); ok(t.sim.mode==='exam','the first sitting of a final is a simulation'); t.simAbandon(); t.renderPapers(); ok(/Final exam/.test($('paperList').innerText),'the list names the finals'); }
    ok(!errs.length,'no page errors '+errs.join('; '));
  }catch(e){ out.push('FAIL threw '+e.message+' '+(e.stack||'').split('\n')[1]); }
  window.removeEventListener('error',oe); Object.keys(t.P).forEach(k=>delete t.P[k]); Object.assign(t.P,JSON.parse(keep)); t.saveProfile&&t.saveProfile();
  return {pass:out.filter(x=>x[0]==='o').length,fail:out.filter(x=>x[0]==='F'),all:out};
};
