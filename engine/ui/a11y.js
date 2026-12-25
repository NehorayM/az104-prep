// ---------- what a screen reader and a keyboard need, in one place ----------
// The screens show state by colour and by class. This turns the same state into words.
(()=>{
  const say=document.createElement('div'); say.id='srSay'; say.className='sronly'; say.setAttribute('role','status'); say.setAttribute('aria-live','polite'); document.body.appendChild(say);
  let last=''; const speak=m=>{ if(!m||m===last) return; last=m; say.textContent=''; setTimeout(()=>{ say.textContent=m; },60); setTimeout(()=>{ if(last===m) last=''; },1500); };
  ['toast','verdict'].forEach(id=>{ const e=$(id); if(e){ e.setAttribute('role','status'); e.setAttribute('aria-live','polite'); } });
  // a chosen, right or wrong answer
  const opt=b=>{
    const c=b.classList, body=(b.querySelector('span:last-child')||b).textContent.trim(), l=(b.querySelector('.ltr')||{}).textContent;
    b.setAttribute('aria-pressed',c.contains('sel')?'true':'false');
    const st=c.contains('ok')?'Right answer':c.contains('no')?'Wrong answer, your choice':c.contains('dim')?'Removed':'';
    if(l&&st) b.setAttribute('aria-label',l+', '+body+'. '+st); else b.removeAttribute('aria-label');
  };
  const each=n=>{ if(n.nodeType===1){ if(n.matches('.opt')) opt(n); n.querySelectorAll&&n.querySelectorAll('.opt').forEach(opt); } };
  ['qOpts','duelOpts','tourOpts'].forEach(id=>{ const e=$(id); if(e) new MutationObserver(ms=>ms.forEach(m=>{ if(m.type==='attributes') each(m.target); else m.addedNodes.forEach(each); })).observe(e,{subtree:true,childList:true,attributes:true,attributeFilter:['class']}); });
  // the result of an answer, and the number of a new question
  const ex=$('explain'); if(ex) new MutationObserver(()=>{ const h=ex.querySelector('.exhead'); if(h&&!ex.classList.contains('hidden')) speak([...h.childNodes].filter(n=>!(n.classList&&n.classList.contains('tag'))).map(n=>n.textContent).join(' ').trim()+'. The explanation is below.'); }).observe(ex,{childList:true});
  const qt=$('qText'); if(qt) new MutationObserver(()=>{ if(route==='quizScreen') speak((typeof sim!=='undefined'&&sim&&sim.running?'Question '+(sim.i+1)+' of '+simLen()+'. ':'')+qt.textContent); }).observe(qt,{childList:true,characterData:true,subtree:true});
  // a new screen: when the button that had the focus is gone, start from the top of the screen
  SCREENS.forEach(id=>{ const s=$(id); if(!s) return; s.tabIndex=-1; new MutationObserver(()=>{ if(s.classList.contains('hidden')||route!==id) return; const a=document.activeElement; if(!a||a===document.body||!a.getClientRects().length) s.focus({preventScroll:true}); }).observe(s,{attributes:true,attributeFilter:['class']}); });
})();
