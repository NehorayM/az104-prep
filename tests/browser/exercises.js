// Hands-on and syllabus screens. Load ?test=1, then eval this file and: await EXERCISES()
window.EXERCISES=async function(){
  const t=window.__t, $=id=>document.getElementById(id), out=[], errs=[];
  const ok=(c,m)=>{ out.push(c?null:'FAIL '+m); }, keep=JSON.stringify(t.P);
  const btn=n=>[...$('exBody').querySelectorAll('button')].find(b=>b.textContent===n);
  try{
    t.P.ex={};
    for(const x of t.EXS){
      t.exShow(x);
      if(x.kind==='cmd'){ const i=$('exBody').querySelector('input'); i.value='az nothing'; btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a wrong command'); i.value=x.sol; btn('Check').click(); }
      else if(x.kind==='kql'){ const i=$('exBody').querySelector('textarea'); i.value='Nope | count'; btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a bad query'); i.value=x.sol; btn('Check').click(); }
      else if(x.kind==='tpl'){ const i=$('exBody').querySelector('textarea'); btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects the starting file'); i.value=x.sol; btn('Check').click(); }
      else if(x.kind==='num'){ const i=$('exBody').querySelector('input'); i.value=String(x.ans+1); btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a wrong number'); i.value=String(x.ans); btn('Check').click(); }
      else if(x.kind==='mc'){ const o=k=>$('exBody').querySelector('.stuo[data-i="'+k+'"]'); o((x.a+1)%x.o.length).click(); btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a wrong choice'); o(x.a).click(); btn('Check').click(); }
      else { const s=[...$('exBody').querySelectorAll('select')], asks=x.flows||x.asks; s.forEach((v,k)=>v.value=x.kind==='net'?asks[k].at:(asks[k].ok?'1':'0')); btn('Check').click(); }
      ok(!!t.P.ex[x.id]&&!t.P.ex[x.id].h,x.id+' is solved with its own solution');
      ok(!/\bundefined\b|\bNaN\b|\[object/.test($('exScreen').innerText),x.id+' screen is clean');
      ok(document.documentElement.scrollWidth<=innerWidth+1,x.id+' no horizontal overflow');
    }
    for(const x of t.EXS){ t.exShow(x); btn('Show solution').click(); ok($('exBody').querySelector('.card pre'),x.id+' shows a solution'); }
    const c0=t.EXS.find(x=>x.kind==='cmd'); t.exShow(c0); delete t.P.ex[c0.id]; btn('Hint').click(); $('exBody').querySelector('input').value=c0.sol; btn('Check').click(); ok(t.P.ex[c0.id].h===1,'a solve after a hint is marked as helped');
    t.sylOpen(); ok($('sylBody').querySelectorAll('.card').length===t.SYL.length&&t.SYL.length===82,'82 objectives listed ('+t.SYL.length+')');
    ok(!/\bundefined\b|\bNaN\b/.test($('sylScreen').innerText),'syllabus is clean');
    ok(t.SYL.every(o=>o.q.length&&o.ch>=0),'every objective has questions and a chapter: missing '+t.SYL.filter(o=>!o.q.length||o.ch<0).map(o=>o.id));
    t.exList(); ok($('exBody').querySelectorAll('button.card').length===t.EXS.length,'list shows all exercises');
  }catch(e){ out.push('FAIL '+e.stack); }
  finally{ Object.keys(t.P).forEach(k=>delete t.P[k]); Object.assign(t.P,JSON.parse(keep)); t.saveProfile(); }
  return {exercises:t.EXS.length, fails:out.filter(Boolean)};
};
