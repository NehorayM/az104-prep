// Hands-on and syllabus screens. Load ?test=1, then eval this file and: await EXERCISES()
window.EXERCISES=async function(){
  const t=window.__t, $=id=>document.getElementById(id), out=[], errs=[];
  const ok=(c,m)=>{ out.push(c?null:'FAIL '+m); }, keep=JSON.stringify(t.P);
  const btn=n=>[...$('exBody').querySelectorAll('button')].find(b=>b.textContent===n);
  try{
    t.P.ex={};
    for(const x of t.EXS){
      t.exShow(x);
      if(x.kind==='sim'){ for(const [k,g] of x.stages.entries()){ btn('Apply').click(); ok($('exBody').querySelector('.card.bad'),x.id+' stage '+(k+1)+' rejects the start');
          g.fields.forEach(f=>{ const i=$('sim_'+f.id); if(f.type==='check') i.checked=!!g.answer[f.id]; else i.value=g.answer[f.id]; i.dispatchEvent(new Event('change')); }); btn('Apply').click(); if(k<x.stages.length-1) btn('Next stage ▸').click(); } }
      else if(x.kind==='cmd'){ const i=$('exBody').querySelector('input'); i.value='az nothing'; btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a wrong command'); i.value=x.sol; btn('Check').click(); }
      else if(x.kind==='kql'){ const i=$('exBody').querySelector('textarea'); i.value='Nope | count'; btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a bad query'); i.value=x.sol; btn('Check').click(); }
      else if(x.kind==='tpl'){ const i=$('exBody').querySelector('textarea'); btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects the starting file'); i.value=x.sol; btn('Check').click(); }
      else if(x.kind==='num'){ const i=$('exBody').querySelector('input'); i.value=String(x.ans+1); btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a wrong number'); i.value=String(x.ans); btn('Check').click(); }
      else if(x.kind==='mc'){ const o=k=>$('exBody').querySelector('.stuo[data-i="'+k+'"]'); o((x.a+1)%x.o.length).click(); btn('Check').click(); ok(!t.P.ex[x.id],x.id+' rejects a wrong choice'); o(x.a).click(); btn('Check').click(); }
      else { const s=[...$('exBody').querySelectorAll('select')], asks=x.flows||x.asks; s.forEach((v,k)=>v.value=x.kind==='net'?asks[k].at:(asks[k].ok?'1':'0')); btn('Check').click(); }
      ok(!!t.P.ex[x.id]&&!t.P.ex[x.id].h,x.id+' is solved with its own solution');
      ok(!/\bundefined\b|\bNaN\b|\[object/.test($('exScreen').innerText),x.id+' screen is clean');
      ok(document.documentElement.scrollWidth<=innerWidth+1,x.id+' no horizontal overflow');
    }
    for(const x of t.EXS.filter(y=>y.kind!=='sim')){ t.exShow(x); btn('Show solution').click(); ok($('exBody').querySelector('.card pre'),x.id+' shows a solution'); }
    const c0=t.EXS.find(x=>x.kind==='cmd'); t.exShow(c0); delete t.P.ex[c0.id]; btn('Hint').click(); $('exBody').querySelector('input').value=c0.sol; btn('Check').click(); ok(t.P.ex[c0.id].h===1,'a solve after a hint is marked as helped');
    t.sylOpen(); ok($('sylBody').querySelectorAll('.card').length===t.SYL.length&&t.SYL.length===82,'82 objectives listed ('+t.SYL.length+')');
    ok(!/\bundefined\b|\bNaN\b/.test($('sylScreen').innerText),'syllabus is clean');
    ok(t.SYL.every(o=>o.q.length&&o.ch>=0),'every objective has questions and a chapter: missing '+t.SYL.filter(o=>!o.q.length||o.ch<0).map(o=>o.id));
    t.P.ex={}; t.P.qa={}; t.P.finals=[]; const r0=t.readiness().pct; const q=t.QS[0]; t.qaNote(0,true,false); const r1=t.readiness(); for(let k=0;k<50;k++) t.qaNote(0,true,false);
    ok(r0===0&&t.readiness().pct===r1.pct,'repeating one question does not raise readiness ('+r0+', '+r1.pct+', '+t.readiness().pct+')');
    t.openReadiness(); ok($('rdyWhy').children.length>3&&!/undefined|NaN/.test($('rdyWhy').innerText),'readiness is explained');
    t.P.qa={}; t.P.qaSeeded=0; t.P.examHist={h:{qs:[0],ans:{0:q.a},mode:'exam',d0:1e12}}; t.qaSeed(); ok(t.P.qa[0]&&t.P.qa[0][0]===1,'first attempts are rebuilt from kept exams');
    { const raw=[]; let links=0; for(let i=0;i<24;i++){ t.STUDY_T.stuOpen(i); const s=$('stuReadScreen'); links+=s.querySelectorAll('.exlink').length; if(/undefined|NaN|\[object|\*\*|^\? |exercise: /m.test(s.innerText)) raw.push(i+1); }
      ok(!raw.length,'chapters show no raw text: '+raw); ok(links>=43,'chapters link to exercises: '+links);
      t.STUDY_T.stuOpen(18); document.querySelector('.exlink').click(); ok(t.route==='exScreen','a chapter link opens the exercise'); $('exBack').click(); ok(t.route==='stuReadScreen','back returns to the chapter'); }
    t.exList(); ok($('exBody').querySelectorAll('button.card').length===t.EXS.length,'list shows all exercises');
  }catch(e){ out.push('FAIL '+e.stack); }
  finally{ Object.keys(t.P).forEach(k=>delete t.P[k]); Object.assign(t.P,JSON.parse(keep)); t.saveProfile(); }
  return {exercises:t.EXS.length, fails:out.filter(Boolean)};
};
