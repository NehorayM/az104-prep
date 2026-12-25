// Search, reference, roadmap, chapter states, three learners, five widths. Load ?test=1, eval, await REFERENCE()
window.REFERENCE=async function(){
  const t=window.__t, $=id=>document.getElementById(id), out=[], ok=(c,m)=>out.push((c?'ok   ':'FAIL ')+m), keep=JSON.stringify(t.P), sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const clean=id=>!/\bundefined\b|\bNaN\b|\[object/.test($(id).innerText);
  const wipe=()=>{ Object.keys(t.P).forEach(k=>delete t.P[k]); t.normaliseProfile(t.P); Object.assign(t.P,{xp:0,coins:0,answered:0,correct:0,streak:0,charge:0,nextChest:25}); };
  try{
    for(const w of ['peering','lifecycle','deallocate','rbac','kql']) ok(t.findRun(w).length>0,'search finds "'+w+'" ('+t.findRun(w).length+')');
    ok(!t.findRun('zzqq').length,'search with no match is empty');
    for(const k of ['search','cmd','aws','trap','marks']){ t.refOpen(k); await sleep(30); ok(t.route==='refScreen'&&clean('refScreen')&&$('refBody').children.length>1,k+' tab opens clean'); }
    t.refOpen('search'); const i=$('refBody').querySelector('input'); i.value='bastion'; i.oninput(); const hit=[...$('refBody').querySelectorAll('button.card')][0]; hit.click(); await sleep(150); ok(t.route!=='refScreen','a result opens its page ('+t.route+')');
    ok(t.SYL.every(o=>/^https:\/\/learn\.microsoft\.com\//.test(o.ref)),'every objective has an official link'); ok(t.QS.every(q=>t.SYL.some(o=>o.id===q.ob)&&q.w&&q.lv),'every question has an objective, a level and an explanation');
    ok(t.SYL.every(o=>o.ch>0),'every objective points to its own chapter, not to the overview');
    wipe(); t.stuOpen(4); ok(t.stuState(4)===1,'opening a chapter is only Opened'); $('stuReadBtn').click(); ok(t.stuState(4)===2,'reading is Studying'); t.stuMarkQuiz(4,80); ok(t.stuState(4)===3,'the quiz is Knowledge check passed');
    const st=document.querySelector('#stuBody .stustar'); st.click(); ok(t.P.stuMarks.length===1,'a topic can be bookmarked'); st.click(); ok(!t.P.stuMarks.length,'and removed');
    wipe(); t.renderRoad(); ok(t.roadLevel()===0&&$('pathList').querySelectorAll('.stage').length===10,'a new learner starts at level 1 of 10');
    ok(t.ROAD.every(l=>l.tasks.every(x=>{ const r=t.roadTask(x); return r.goal>0&&r.label&&!/undefined/.test(r.label); })),'every roadmap task can be shown');
    t.P.study={0:{read:1,best:100,qn:12}}; t.roadCheck(); ok(t.roadLevel()===1,'finishing chapter 1 opens level 2 at once');
    t.P.study[16]={read:1,best:100,qn:12}; t.roadCheck(); ok(t.roadLevel()===1,'level 2 stays open until commands are practised');
    t.P.ex={}; t.EXS.filter(x=>x.kind==='cmd').slice(0,5).forEach(x=>t.P.ex[x.id]={d:'x',h:1}); t.roadCheck(); ok(t.roadLevel()===1,'exercises solved with hints do not count');
    Object.values(t.P.ex).forEach(r=>r.h=0); t.roadCheck(); ok(t.roadLevel()===2,'unaided exercises open level 3');
    // three learners
    const day=20000, fill=(n,first,reps)=>{ for(let k=0;k<n;k++){ const f=(k%100)<first*100; t.P.qa[k]=[f?1:0,0,1+reps,(f?1:0)+reps,1,day,day-(reps?10:0)]; } };
    wipe(); t.P.qa={}; fill(60,.45,0); const novice=t.readiness();
    wipe(); t.P.qa={}; fill(500,.45,8); t.P.finals=[]; const memo=t.readiness();
    wipe(); t.P.qa={}; fill(550,.95,0); t.P.ex={}; t.EXS.forEach(x=>t.P.ex[x.id]={d:'x',h:0}); t.P.finals=[{id:1,acc:92,first:true},{id:2,acc:88,first:true}]; const pro=t.readiness();
    ok(novice.pct<30,'AWS holder new to Azure: '+novice.pct+'%'); ok(memo.pct<=65&&!memo.rd.ready,'memorizer (45% first time, 100% on repeats): '+memo.pct+'%, not ready'); ok(pro.pct>=85&&pro.rd.ready,'experienced admin: '+pro.pct+'%, criteria met');
    wipe(); t.P.qa={}; const z=t.readiness().pct; t.P.xp=99999; t.P.badges=['q50']; ok(t.readiness().pct===z,'XP and badges do not change readiness');
  }catch(e){ out.push('FAIL '+e.stack); }
  finally{ Object.keys(t.P).forEach(k=>delete t.P[k]); Object.assign(t.P,JSON.parse(keep)); t.saveProfile(); t.go('homeScreen'); }
  // five widths, side by side in frames
  await Promise.all([360,390,768,1024,1440].map(async w=>{
    const f=document.createElement('iframe'); f.style.cssText='position:fixed;left:0;top:0;height:800px;opacity:0;pointer-events:none;width:'+w+'px'; f.src='/?test=1&w='+w; document.body.appendChild(f);
    try{ await new Promise(r=>f.onload=r); for(let k=0;k<40&&!f.contentWindow.__t;k++) await sleep(100); const T=f.contentWindow.__t, D=f.contentDocument, bad=[];
      const steps={home:()=>T.go('homeScreen'),study:()=>T.STUDY_T.openStudy2(),ch1:()=>T.stuOpen(0),ch12:()=>T.stuOpen(11),labs:()=>T.stuOpen(15),cli:()=>T.stuOpen(16),search:()=>T.refOpen('search'),commands:()=>T.refOpen('cmd'),aws:()=>T.refOpen('aws'),traps:()=>T.refOpen('trap'),exercises:()=>T.exList(),net:()=>T.exShow(T.EXS.find(x=>x.kind==='net')),sim:()=>T.exShow(T.EXS.find(x=>x.kind==='sim')),syllabus:()=>T.sylOpen(),road:()=>{ T.renderRoad(); T.go('pathScreen'); },ready:()=>T.openReadiness(),papers:()=>{ T.renderPapers(); T.go('paperScreen'); }};
      for(const n in steps){ steps[n](); await sleep(60); if(D.documentElement.scrollWidth>w+1) bad.push(n); const s=D.querySelector('.screen:not(.hidden)'); if(s&&s.scrollWidth>s.clientWidth+1&&getComputedStyle(s).overflowX!=='hidden') bad.push(n+' (screen)'); }
      ok(!bad.length,w+'px: no sideways scroll on '+Object.keys(steps).length+' screens'+(bad.length?' — '+bad:'')); }catch(e){ ok(false,w+'px '+e.message); } f.remove(); }));
  return out;
};
