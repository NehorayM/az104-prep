// ================= SCORING (pure) =================
// The one place a sitting is marked. Everything that shows a score reads the result this
// returns, or the `sc` saved from it. Nothing turns a rounded percentage back into a score.
const SCO_SHRINK=6;   // six questions' worth of overall accuracy steadies a thin domain
function scoScaled(f,scale,passPct){
  f=Math.max(0,Math.min(1,Number(f)||0));
  const p=passPct/100;
  // 1e-9 absorbs float noise, so exactly 70% is 700 and not 699
  return Math.round((f<=p?scale.min+(f/p)*(scale.pass-scale.min):scale.pass+((f-p)/(1-p))*(scale.max-scale.pass))+1e-9);
}
// pairs: [{d:domain, ok:boolean}], doms: [{id,w}]
function scoMark(pairs,doms,scale,passPct){
  const n=doms.map(()=>0), c=doms.map(()=>0); let N=0, C=0;
  (pairs||[]).forEach(p=>{ n[p.d]++; N++; if(p.ok){ c[p.d]++; C++; } });
  if(!N) return null;
  const overall=C/N; let f=0, W=0;
  doms.forEach((d,i)=>{ f+=d.w*((c[i]+SCO_SHRINK*overall)/(n[i]+SCO_SHRINK)); W+=d.w; });
  f/=W;
  const scaled=scoScaled(f,scale,passPct);
  return {frac:f, pct:Math.round(f*100), scaled, passed:scaled>=scale.pass, n, c, N, C, raw:Math.round(overall*100)};
}
// How many picks a question needs, and what state an answer is in.
function qNeed(q){ return q.rows?q.rows.length:q.a.length; }
function qState(q,picked){
  const n=(picked||[]).length;
  return !n?'blank':n<qNeed(q)?'partial':'full';
}
function qRight(q,picked){
  const s=new Set(picked||[]);
  return s.size===q.a.length&&q.a.every(a=>s.has(a));
}
// Split n questions between weighted domains: whole shares first, then the largest
// remainders. `turn` rotates equal remainders, so two tied domains take turns.
function scoAllocate(n,doms,turn){
  const W=doms.reduce((s,d)=>s+d.w,0), ex=doms.map(d=>n*d.w/W), out=ex.map(x=>Math.floor(x+1e-9));
  const order=doms.map((d,i)=>({i,r:Math.round((ex[i]-out[i])*1e6)}))
    .sort((a,b)=>b.r-a.r||((a.i+(turn||0))%doms.length)-((b.i+(turn||0))%doms.length));
  for(let k=0,left=n-out.reduce((a,b)=>a+b,0);k<left;k++) out[order[k%order.length].i]++;
  return out;
}
// Keep series and case studies whole and in order; shuffle everything else around them.
function scoUnits(idx,groupOf){
  const by=new Map(), units=[];
  idx.forEach(i=>{ const g=groupOf(i); if(!g){ units.push([i]); return; }
    if(!by.has(g)){ const u=[]; by.set(g,u); units.push(u); } by.get(g).push(i); });
  units.forEach(u=>u.sort((a,b)=>a-b));
  return units;
}
function scoDraw(n,doms,poolOf,groupOf,rnd,turn){
  rnd=rnd||Math.random;
  const mix=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const want=scoAllocate(n,doms,turn), chosen=[]; const taken=new Set();
  doms.forEach((d,k)=>{
    let left=want[k];
    const units=mix(scoUnits(poolOf(d),groupOf));
    units.forEach(u=>{ if(u.length<=left&&!u.some(i=>taken.has(i))){ chosen.push(u); u.forEach(i=>taken.add(i)); left-=u.length; } });
  });
  // a domain too small to fill its share: top up from anywhere, single questions only
  let have=chosen.reduce((s,u)=>s+u.length,0);
  if(have<n){ const rest=mix(doms.flatMap(d=>scoUnits(poolOf(d),groupOf)).filter(u=>u.length===1&&!taken.has(u[0])));
    while(have<n&&rest.length){ const u=rest.pop(); if(taken.has(u[0])) continue; chosen.push(u); taken.add(u[0]); have++; } }
  return mix(chosen).flat();
}
