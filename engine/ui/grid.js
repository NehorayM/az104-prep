// ---------- questions answered row by row: matching, ordering, hot area ----------
// A row question is stored like a multi-answer one: its options are codes such as "2B" (row 2,
// choice B), so marking, saving, history and duels need nothing special. Only the drawing differs.
const gridRow=code=>parseInt(code,10);
function gridHow(q){ return q.k==='order'?'Put the steps in order: choose one step for each position.':'Choose one answer for each row.'; }
function gridDraw(box,q,cur,onPick,locked){
  const t=document.createElement('div'); t.className='grid'+(locked?' locked':'');
  q.rows.forEach((r,i)=>{
    const id='gr_'+i, d=document.createElement('div'); d.className='gridrow'; d.dataset.row=i+1;
    const lb=document.createElement('label'); lb.htmlFor=id; lb.textContent=r.t;
    const s=document.createElement('select'); s.id=id; s.disabled=!!locked;
    s.innerHTML='<option value="">Choose…</option>'+r.c.map((c,k)=>'<option value="'+(i+1)+LTRS[k]+'">'+esc(c)+'</option>').join('');
    const mine=[...cur].find(x=>gridRow(x)===i+1); s.value=mine||'';
    s.onchange=()=>onPick(i+1,s.value);
    const n=document.createElement('span'); n.className='gridnote';
    d.append(lb,s,n); t.appendChild(d);
  });
  box.appendChild(t);
}
// The answers after choosing `val` ('' clears) in row `row`.
function gridSet(cur,row,val){ const a=[...cur].filter(x=>gridRow(x)!==row); if(val) a.push(val); return a.sort(); }
const gridText=(q,code)=>{ const r=q.rows[gridRow(code)-1]; return r?r.c[LTRS.indexOf(code.slice(-1))]:''; };
function gridPaint(box,q,picked){
  const p=new Set(picked);
  box.querySelectorAll('.gridrow').forEach(d=>{
    const n=+d.dataset.row, right=q.a.find(x=>gridRow(x)===n), ok=p.has(right);
    d.classList.toggle('ok',ok); d.classList.toggle('no',!ok);
    d.querySelector('select').disabled=true;
    d.querySelector('.gridnote').textContent=ok?'✓ Right':'✗ Right answer: '+gridText(q,right);
  });
}
function gridExplain(q,picked,ok,timedOut){
  const p=new Set(picked);
  return '<div class="exhead '+(ok?'ok':'no')+'">'+(timedOut?'⏱ Time ran out':ok?'✅ Correct':'❌ Not quite')+'</div>'+
    '<div class="exlbl">The right answer</div><div class="exwhy exeach">'+q.rows.map((r,i)=>{
      const c=q.a.find(x=>gridRow(x)===i+1), good=p.has(c), mine=[...p].find(x=>gridRow(x)===i+1);
      return '<div class="exitem exopt '+(good?'good':'bad')+'"><span class="k">'+(good?'✓':'✗')+'</span><span><b>'+esc(r.t)+'</b>'+
        '<i>'+esc(gridText(q,c))+(good||!mine?'':' (you chose '+esc(gridText(q,mine))+')')+'</i></span></div>'; }).join('')+'</div>'+
    (q.w?'<div class="exlbl">Why</div><div class="exnote">'+esc(q.w)+'</div>':'')+(q.x&&!q.w.startsWith(q.x)?'<div class="exnote"><b>Remember</b> '+esc(q.x)+'</div>':'');
}
