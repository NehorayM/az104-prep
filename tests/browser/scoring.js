// Regression for the scoring and progress bugs. Load ?test=1, then:
//   eval(await (await fetch('/tests/browser/scoring.js')).text()); await SCORING();
window.SCORING=async function(){
  const t=window.__t, $=id=>document.getElementById(id), out=[], sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const ok=(c,m)=>out.push((c?'ok   ':'FAIL ')+m), keep=JSON.stringify(t.P);
  const reset=()=>{ Object.keys(t.P).forEach(k=>delete t.P[k]); t.normaliseProfile(t.P); Object.assign(t.P,{xp:0,coins:0,answered:0,correct:0,streak:0,charge:0,nextChest:25}); };
  const wrong=q=>[q.o.map(o=>o[0]).find(l=>!q.a.includes(l))].concat(q.a.slice(1));
  const finish=()=>{ t.simSubmit(true); };
  try{
    reset(); t.startPaper(5,'exam');
    t.sim.qs.forEach((qi,i)=>{ t.sim.ans[i]=i<35?t.QS[qi].a.slice():wrong(t.QS[qi]); }); finish();
    const done=+$('simScore').textContent, sit=t.P.sitLog[0].sc, hist=Object.values(t.P.examHist)[0].sc; t.renderPapers();
    ok(done===698&&sit===698&&hist===698&&t.paperSc(5,'best')===698&&$('paperStats').textContent.includes('698'),'exam 5, 35/50: every screen says 698 (result '+done+', log '+sit+', history '+hist+', list '+t.paperSc(5,'best')+')');
    ok(/^10 \/|1 \/ 10/.test($('paperStats').textContent)&&$('paperStats').children[1].textContent.startsWith('0'),'and it is not counted as passed');
    ok(!t.P.simsPassed,'no pass is recorded');
    for(const [sc,pass] of [[699,0],[700,1],[701,1]]){ t.P.papers={}; t.recordPaper(1,70,false,false,sc); t.renderPapers(); ok(t.paperSc(1,'best')===sc&&$('paperStats').children[1].textContent.startsWith(String(pass)),sc+' is '+(pass?'a pass':'not a pass')); }
    reset(); t.P.papers={5:{best:70,tries:1,last:'70%'}}; ok(t.paperSc(5,'best')<700,'an old saved 70% with no proof is not shown as a pass'); t.P.sitLog=[{t:1,sc:698,pp:5,n:50,k:''}]; ok(t.paperSc(5,'best')===698,'and its real score is recovered from the log');
    reset(); t.startPaper(1,'exam'); const q0=t.QS[t.sim.qs[0]]; t.sim.ans[0]=[q0.a[0]]; ok(q0.a.length===2&&t.simAnsweredCount()===0,'one pick of a Select TWO is not an answer'); t.sim.ans[0]=q0.a.slice(); ok(t.simAnsweredCount()===1,'both picks are'); finish(); t.checkBadges();
    ok(t.P.answered===1&&Object.keys(t.P.seen).length===1&&!t.P.badges.includes('q50')&&t.readiness().pct<=1,'49 blanks add no progress (answered '+t.P.answered+', readiness '+t.readiness().pct+'%)');
    reset(); t.startPaper(2,'exam'); const a=t.QS[t.sim.qs[0]].a; a.forEach(l=>t.simPick(l)); ok(!$('explain').classList.contains('show')&&$('simLive').classList.contains('hidden')&&$('exBrief').classList.contains('hidden'),'simulation shows no answer, score or briefing');
    if(a.length===1){ const o=t.QS[t.sim.qs[0]].o.find(x=>x[0]!==a[0])[0]; t.simPick(o); ok(t.sim.ans[0][0]===o,'and the answer can be changed'); }
    const before=t.simTotalLeft(); t.simQTick(130); ok(t.sim&&t.sim.i===0&&t.simQLeft>0&&t.simTotalLeft()>=before-131,'more than two minutes on a question is allowed'); finish();
    t.startPaper(2,'practice'); t.QS[t.sim.qs[0]].a.forEach(l=>t.simPick(l)); ok($('explain').classList.contains('show'),'practice explains at once'); finish();
    let bad=0; for(let k=0;k<60;k++){ const qs=t.simBuild(), n=t.DOMAINS.map(d=>qs.filter(i=>t.domainOf(t.QS[i].s)===d.id).length); if(qs.length!==50||new Set(qs).size!==50||n[4]!==7||n[0]!==12||n[1]+n[3]!==19) bad++;
      const g={}; qs.forEach((i,p)=>{ const x=t.QS[i].g; if(x)(g[x]=g[x]||[]).push(p); }); if(Object.values(g).some(p=>p[p.length-1]-p[0]!==p.length-1)) bad++; } ok(!bad,'60 random exams: 50 questions, exact domain shares, series whole');
    reset(); for(let i=0;i<16;i++) t.stuOpen(i); ok(!Object.values(t.P.study).some(r=>r.read),'opening all chapters marks none as read'); $('stuReadBtn').click(); ok(t.P.study[15].read===1,'the button does');
    const dr=t.QS.findIndex(q=>/disaster/i.test(q.q)&&!/\bsas\b/i.test(q.q)); ok(!t.conceptsFor(t.QS[dr]).includes('sas'),'"disaster" is not SAS');
  }catch(e){ out.push('FAIL '+e.stack); }
  finally{ try{ t.simClearSave(); }catch(e){} Object.keys(t.P).forEach(k=>delete t.P[k]); Object.assign(t.P,JSON.parse(keep)); t.saveProfile(); t.go('homeScreen'); }
  return out;
};
