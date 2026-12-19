// A walk through the built app for ANY exam — what a person would do in their first hour.
// Load index.html?test=1, keep the tab in front, then in the console:
//
//     eval(await (await fetch('/tests/browser/smoke.js')).text());  await SMOKE();
//
// It changes the saved profile, so use a browser that is not signed in (a private window works).
// It fails on any JavaScript error, and on "undefined", "NaN", "[object Object]" or an unfilled
// {{placeholder}} anywhere on a screen it visits.
window.SMOKE=async function(){
  const t=window.__t, $=id=>document.getElementById(id), sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let pass=0; const fails=[], errors=[];
  const ok=(c,m)=>{ if(c) pass++; else { fails.push(m); console.error('SMOKE FAIL:',m); } };
  const eq=(a,b,m)=>ok(a===b,m+'  (expected '+JSON.stringify(b)+', got '+JSON.stringify(a)+')');
  const onErr=e=>errors.push(String((e.error&&e.error.stack)||e.message||e.reason));
  addEventListener('error',onErr); addEventListener('unhandledrejection',onErr);
  if(!t){ return {pass:0,fails:['load the page with ?test=1']}; }
  if(document.hidden) console.warn('SMOKE: this tab is in the background — clocks will not run');
  const shown=()=>document.querySelector('.screen:not(.hidden)');
  const BAD=/\bundefined\b|\bNaN\b|\[object Object\]|\{\{[a-zA-Z]+\}\}/;
  const clean=where=>{
    const s=shown(), txt=s?s.innerText:'';
    const m=BAD.exec(txt);
    ok(!m, where+': the screen is clean'+(m?' — found "'+m[0]+'" near: '+txt.slice(Math.max(0,m.index-60),m.index+40).replace(/\s+/g,' '):''));
    const ov=[...document.querySelectorAll('.overlay:not(.hidden)')].map(x=>x.innerText).join(' ');
    ok(!BAD.test(ov), where+': no overlay shows a broken value');
  };
  const vis=el=>!!el&&!el.classList.contains('hidden')&&getComputedStyle(el).display!=='none';
  const home=async()=>{ ['modeAsk','brkAsk'].forEach(id=>{ const e=$(id); if(e) e.classList.add('hidden'); });
    try{ t.leaveGame&&t.leaveGame(); }catch(e){} t.go('homeScreen'); await sleep(60); };

  // ---------------------------------------------------------------- the build itself
  ok(t.QS.length>=10,'the bank has questions ('+t.QS.length+')');
  ok(document.title&&!/\{\{/.test(document.title),'the title is filled in: '+document.title);
  ok(!/\{\{[a-zA-Z]+\}\}/.test(document.body.innerHTML),'no {{placeholder}} is left in the page');
  ok(t.DOMAINS.length>0&&t.DOMAINS.every(d=>d.secs.length),'every domain has sections');
  eq(t.SECTIONS.length,t.SHORT.length,'every section has a short name');
  ok(t.QS.every(q=>q.s>=0&&q.s<t.SECTIONS.length),'every question is in a real section');
  ok(t.QS.every(q=>q.a.length&&q.a.every(a=>q.o.some(o=>o[0]===a))),'every answer is one of its options');
  eq(t.PAPER_COUNT,Math.ceil(t.QS.length/t.PAPER_LEN),'the bank is cut into papers of '+t.PAPER_LEN);
  await home(); clean('home');

  // ---------------------------------------------------------------- every tab
  for(const [btn,scr] of t.NAVS){
    const b=$(btn); if(!vis(b)) continue;
    b.click(); await sleep(120);
    eq(t.route,scr,'the '+btn+' tab opens '+scr);
    clean(btn);
  }
  await home();

  // ---------------------------------------------------------------- every entry on the home screen
  const entries=['practiceTile','paperOpen','courseOpen','studyModeOpen','mockOpen','weakOpen','reviewOpen',
    'markOpen','flashOpen','timerOpen','shopOpen','achOpen','recOpen','bankOpen','themeOpen','voiceOpen',
    'logOpen','pathOpen','readyCard','simOpen'];
  for(const id of entries){
    await home();
    const b=$(id); if(!vis(b)) continue;
    b.click(); await sleep(150);
    clean(id);
  }
  await home();
  // what the exam does not have is not offered
  eq(vis($('flashOpen')),Object.keys(t.CODEX).length>=4,'flashcards are offered exactly when there is a glossary');

  // ---------------------------------------------------------------- a whole practice exam
  t.simClearSave(); delete t.P.lastPaper;
  $('paperOpen').click(); await sleep(60);
  eq(t.route,'paperScreen','the practice exams list opens');
  const rows=$('paperList').querySelectorAll('.item');
  eq(rows.length,t.PAPER_COUNT,'one row per paper');
  [...rows[0].querySelectorAll('button')].pop().click(); await sleep(60);
  ok(vis($('modeAsk')),'starting a paper asks simulation or practice');
  $('modeAskExam').click(); await sleep(80);
  const sim=t.sim;
  ok(!!sim,'the exam is running');
  eq(t.route,'quizScreen','on the question screen');
  eq(t.simQLeft,t.SIM_QSEC,'the question clock starts at '+t.SIM_QSEC+'s');
  const len=sim?sim.qs.length:0; let right=0;
  for(let i=0;i<len;i++){
    const q=t.QS[sim.qs[i]], opts=[...$('qOpts').children];
    eq(opts.length,q.o.length,'question '+(i+1)+' shows all its options');
    if(i===0) clean('an exam question');
    const good=i%3!==2;
    const pick=good?q.a.slice():[q.o.map(o=>o[0]).find(l=>!q.a.includes(l))];
    pick.forEach(l=>{ const b=opts.find(x=>x.dataset.ltr===l); if(b) b.click(); });
    if(good) right++;
    $('simNext').click(); await sleep(20);
  }
  eq(t.route,'simRevScreen','the review screen follows the last question');
  clean('exam review');
  $('simRevSubmit').click(); await sleep(120);
  eq(t.route,'simDoneScreen','submitting shows the result');
  clean('exam result');
  const sc=parseInt($('simScore').textContent,10), lo=t.saaScaled(0), hi=t.saaScaled(1);
  ok(sc>=lo&&sc<=hi,'the score '+sc+' is on the exam\'s scale ('+lo+'–'+hi+')');
  ok($('simMeta').textContent.indexOf(right+' / '+len+' correct')===0,'and the raw count is right ('+right+'/'+len+')');
  ok(/PASS/.test($('simVerdict').textContent),'a verdict is given');
  eq(/BELOW/.test($('simVerdict').textContent),sc<t.SAA_PASS,'pass or fail follows the pass mark '+t.SAA_PASS);

  // the redo list keeps it, and the mistakes exam gathers what was missed
  await home(); $('navRedo').click(); await sleep(150);
  clean('redo');
  ok($('redoList').children.length>0,'the finished exam is on the Redo page');
  const ms=t.mistakeSet();
  ok(ms.qs.length>0,'the questions answered wrong are gathered ('+ms.qs.length+')');
  t.renderMistakes(); t.go('mistakeScreen'); await sleep(80); clean('mistakes');

  // ---------------------------------------------------------------- the domain mock
  await home(); t.startMock(); await sleep(80);
  eq(t.route,'quizScreen','the domain mock starts');
  eq(t.mock&&t.mock.qs.length,Math.min(20,t.QS.length),'with the right number of questions');
  clean('domain mock');
  await home();

  // ---------------------------------------------------------------- study
  const CH=t.STUDY_T.STU_CH||[];
  for(let i=0;i<CH.length;i++){
    t.STUDY_T.stuOpen(i); await sleep(60);
    eq(t.route,'stuReadScreen','chapter '+(i+1)+' opens');
    eq(document.querySelectorAll('#stuBody .stutopic').length,CH[i].topics.length,'chapter '+(i+1)+' shows all its topics');
    clean('chapter '+(i+1));
    const cards=[...document.querySelectorAll('#stuQuiz .stuq')];
    eq(cards.length,CH[i].quiz.length,'chapter '+(i+1)+' shows its checks');
    cards.forEach((c,k)=>{ const b=c.querySelectorAll('.stuo')[CH[i].quiz[k].a]; if(b) b.click(); });
    ok(cards.every(c=>c.querySelector('.stuo.ok')),'every check in chapter '+(i+1)+' marks its right answer');
  }
  if(CH.length){ await home(); $('navPlay').click(); await sleep(80); clean('study list'); }

  // ---------------------------------------------------------------- the games
  for(const g of t.GAMES){
    await home();
    t.launchGame(g.id); await sleep(30);
    eq(t.route,'gameScreen',g.id+' opens');
    for(let i=0;i<60&&t.gRunning;i++) t.gStep(1/30);
    ok(isFinite(t.gScore)&&t.gScore>=0,g.id+' keeps a sensible score');
    t.endGame(); await sleep(40);
    clean(g.id+' result');
  }
  if(Object.keys(t.CODEX).length>=4){
    await home(); t.openFlash(); await sleep(60); clean('flashcards');
    t.flipFlash(); t.stepFlash(1); await sleep(30); clean('flashcards, turned');
  }

  // ---------------------------------------------------------------- readiness, path, casino
  await home(); t.openReadiness(); await sleep(80); clean('readiness');
  if(t.PATH.length){ await home(); $('pathOpen').click(); await sleep(80); clean('learning path'); }
  await home(); $('navCasino').click(); await sleep(300); clean('casino');
  await home();

  removeEventListener('error',onErr); removeEventListener('unhandledrejection',onErr);
  errors.forEach(e=>fails.push('JavaScript error: '+e.slice(0,300)));
  console.log(fails.length?('SMOKE: '+pass+' passed, '+fails.length+' FAILED'):('SMOKE: '+pass+' checks, all passing'));
  return {pass, failed:fails.length, fails};
};
console.log('SMOKE ready — run  await SMOKE()');
