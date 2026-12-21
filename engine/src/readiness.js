// ================= READINESS (pure) =================
// An internal, deliberately conservative estimate. It reads only first attempts made without
// help, how much of each domain has been tried, practical work, retention, and exams never
// seen before. XP, coins, badges, opened chapters and repeats are not inputs at all.
const RDY={target:40, minSample:25, finalPass:80, domFloor:70, w:{acc:.45,cov:.15,lab:.15,fin:.25}};
function rdyLower(c,n){              // lower end of the 80% Wilson interval: a small sample stays low
  if(!n) return 0;
  const z=1.2816, p=c/n, z2=z*z;
  return Math.max(0,(p+z2/(2*n)-z*Math.sqrt((p*(1-p)+z2/(4*n))/n))/(1+z2/n));
}
// qa: {questionIndex:[firstOk,firstAssisted,attempts,correct,lastOk,lastDay,firstDay]}
// x: {doms:[{id,w,short}], domOf, lvlOf, qa, today, labs:{core,done}, trouble:{need,done}, finals:[{id,acc,first,d}]}
function rdyCompute(x){
  const doms=x.doms.map(d=>({id:d.id,w:d.w,short:d.short,n:0,c:0,un:0,hardN:0,hardC:0,recN:0,recC:0,retN:0,retC:0,assisted:0}));
  const rows=Object.keys(x.qa||{}).map(k=>({i:+k,r:x.qa[k]})).filter(o=>Array.isArray(o.r)&&x.domOf(o.i)!=null);
  const recent=new Set(rows.filter(o=>!o.r[1]).sort((a,b)=>(b.r[6]||0)-(a.r[6]||0)).slice(0,100).map(o=>o.i));
  let tries=0, right=0, rep=0, repC=0;
  rows.forEach(({i,r})=>{
    const d=doms[x.domOf(i)]; if(!d) return;
    const [fok,fas,n,c,lok,ld,fd]=r;
    d.un++; tries+=n||0; right+=c||0;
    rep+=Math.max(0,(n||0)-1); repC+=Math.max(0,(c||0)-(fok?1:0));
    if(fas){ d.assisted++; } else {
      d.n++; if(fok) d.c++;
      if((x.lvlOf?x.lvlOf(i):2)>=2){ d.hardN++; if(fok) d.hardC++; }
      if(recent.has(i)){ d.recN++; if(fok) d.recC++; }
    }
    if(n>1&&(ld-fd)>=7){ d.retN++; if(lok) d.retC++; }
  });
  let W=0, A=0, C=0;
  doms.forEach(d=>{
    d.acc=d.n?d.c/d.n:0;
    // recent first attempts count for a third, so an early bad week fades but does not vanish
    const blend=d.recN>=10?rdyLower(d.c,d.n)*.67+rdyLower(d.recC,d.recN)*.33:rdyLower(d.c,d.n);
    // easy questions alone cannot carry a domain
    const hard=d.n>=10?Math.min(1,.7+.3*Math.min(1,d.hardN/Math.max(1,d.n*.5))):1;
    d.est=blend*hard; d.cov=Math.min(1,d.n/RDY.target); d.enough=d.n>=RDY.minSample;
    W+=d.w; A+=d.w*d.est; C+=d.w*d.cov;
  });
  A/=W; C/=W;
  const ret=doms.reduce((s,d)=>[s[0]+d.retN,s[1]+d.retC],[0,0]);
  const retention=ret[0]>=10?ret[1]/ret[0]:null;
  if(retention!=null) A*=.85+.15*retention;
  const lab=x.labs&&x.labs.core?Math.min(1,x.labs.done/x.labs.core):0;
  const best={};
  (x.finals||[]).forEach(f=>{ if(f.first&&(!best[f.id]||f.acc>best[f.id])) best[f.id]=f.acc; });
  const fs=Object.values(best).sort((a,b)=>b-a);
  const fin=((fs[0]||0)+(fs[1]||0))/200;
  let pct=100*(RDY.w.acc*A+RDY.w.cov*C+RDY.w.lab*lab+RDY.w.fin*fin);
  const weak=doms.filter(d=>d.n>0).sort((a,b)=>a.acc-b.acc)[0]||null;
  const crit=[
    {k:'finals',ok:fs.filter(v=>v>=RDY.finalPass).length>=2,t:'Two unseen final exams at '+RDY.finalPass+'%+ on the first attempt',v:fs.filter(v=>v>=RDY.finalPass).length+' of 2'},
    {k:'sample',ok:doms.every(d=>d.enough),t:'At least '+RDY.minSample+' different questions first-answered without help in every domain',v:doms.filter(d=>d.enough).length+' of '+doms.length+' domains'},
    {k:'floor',ok:doms.every(d=>d.enough&&d.acc*100>=RDY.domFloor),t:'No domain below '+RDY.domFloor+'% first-attempt accuracy',v:doms.filter(d=>d.enough&&d.acc*100>=RDY.domFloor).length+' of '+doms.length+' domains'},
    {k:'labs',ok:!!(x.labs&&x.labs.core&&x.labs.done>=x.labs.core),t:'Every core practical exercise validated',v:x.labs?x.labs.done+' of '+x.labs.core:'0'},
    {k:'trouble',ok:!!(x.trouble&&x.trouble.done>=x.trouble.need),t:'Troubleshooting exercises solved without hints',v:x.trouble?x.trouble.done+' of '+x.trouble.need:'0'}
  ];
  // caps: what is not proven limits the number, whatever the average says
  const caps=[];
  if(!crit[1].ok) caps.push([60,'some domains have too few first attempts']);
  if(crit[1].ok&&!crit[2].ok) caps.push([65,'a domain is below '+RDY.domFloor+'%']);
  if(!crit[0].ok) caps.push([75,'fewer than two unseen finals at '+RDY.finalPass+'%']);
  if(!crit[3].ok) caps.push([85,'practical work is not finished']);
  const cap=caps.sort((a,b)=>a[0]-b[0])[0]||null;
  const uncapped=Math.round(pct);
  if(cap) pct=Math.min(pct,cap[0]);
  pct=Math.max(0,Math.min(100,Math.round(pct)));
  const ready=crit.every(c=>c.ok);
  const N=doms.reduce((s,d)=>s+d.n,0);
  return {pct,uncapped,cap:cap&&uncapped>cap[0]?cap:null,crit,ready,domains:doms,weak,retention,
    confidence:N<50?'Low':N<doms.length*RDY.minSample?'Medium-low':doms.every(d=>d.enough)?(N>=250?'High':'Medium'):'Medium-low',
    parts:{accuracy:A,coverage:C,labs:lab,finals:fin},
    first:{n:N,c:doms.reduce((s,d)=>s+d.c,0)}, repeat:{n:rep,c:repC}, assisted:doms.reduce((s,d)=>s+d.assisted,0),
    unique:rows.length, attempts:tries, correct:right};
}
// One attempt at one question, folded into its record.
function qaAdd(rec,ok,assisted,day){
  if(!Array.isArray(rec)) return [ok?1:0,assisted?1:0,1,ok?1:0,ok?1:0,day,day];
  const r=rec.slice(); r[2]++; if(ok) r[3]++; r[4]=ok?1:0; r[5]=day; return r;
}
// Two devices' records of the same question: the earlier first attempt, the fuller history.
function qaMerge(a,b){
  if(!Array.isArray(a)) return b; if(!Array.isArray(b)) return a;
  const first=(a[6]||0)<=(b[6]||0)?a:b, more=(a[2]||0)>(b[2]||0)?a:(b[2]||0)>(a[2]||0)?b:(a[5]||0)>=(b[5]||0)?a:b;
  return [first[0],first[1],more[2],more[3],more[4],more[5],first[6]];
}
