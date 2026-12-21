#!/usr/bin/env node
// Checks the v2 content files. node tools/validate.mjs [files…]   (no files = everything)
import fs from 'node:fs'; import path from 'node:path'; import {E,ROOT} from '../tests/unit/load.mjs';
const rel=f=>path.relative(ROOT,path.resolve(f)), ls=d=>fs.existsSync(ROOT+'/'+d)?fs.readdirSync(ROOT+'/'+d).filter(f=>/\.(json|md)$/.test(f)).map(f=>d+'/'+f):[];
const args=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const files=args.length?args.map(rel):['exam/bank','exam/labs','exam/sims','exam/exercises','exam/study'].flatMap(ls);
const errs=[], notes=[], bad=(w,m)=>errs.push(w+': '+m), note=(w,m)=>notes.push(w+': '+m);
const OBJ=new Set([...fs.readFileSync(ROOT+'/inbox/objectives.md','utf8').matchAll(/^- (\d\.\d\.\d) /gm)].map(m=>m[1]));
const KQ=JSON.parse(fs.readFileSync(ROOT+'/exam/kql_data.json','utf8'));
const old=JSON.parse(fs.readFileSync(ROOT+'/exam/questions.json','utf8')).questions, oldId=new Map(old.map(q=>[q.id,q]));
const txt=x=>typeof x==='string'&&x.trim().length>0, url=u=>/^https:\/\/(learn|docs)\.microsoft\.com\/|^https:\/\/(azure|www)\.microsoft\.com\/|^https:\/\/microsoftlearning\.github\.io\//.test(u||'');
const norm=s=>String(s).toLowerCase().replace(/\W+/g,' ').trim();
const cut=s=>/[a-z,]$/.test(String(s).trim())&&String(s).length>=215&&String(s).length<=221;
const walk=(o,f,p='')=>{ if(typeof o==='string') f(o,p); else if(o&&typeof o==='object') Object.keys(o).forEach(k=>walk(o[k],f,p+'.'+k)); };
function dia(w,d){ if(!d) return; if(!txt(d.alt)) bad(w,'diagram has no alt'); const ids=new Set(); const cell=new Set();
  (d.n||[]).forEach(n=>{ if(!txt(n.id)||!txt(n.t)) bad(w,'diagram node without id/t'); ids.add(n.id); const c=n.c+','+n.r; if(cell.has(c)) bad(w,'two diagram nodes in cell '+c); cell.add(c); if(!(n.c>=0&&n.c<=3&&n.r>=0&&n.r<=4)) bad(w,'diagram node '+n.id+' is off the grid'); });
  (d.l||[]).forEach(l=>{ if(!ids.has(l[0])||!ids.has(l[1])) bad(w,'diagram link '+l.join('>')+' has an unknown node'); }); }
const allStems=new Map(old.map(q=>[norm(q.q),q.id])); const allIds=new Map();
const uniq=(w,id)=>{ if(!txt(id)) return bad(w,'no id'); if(allIds.has(id)) bad(w,'id '+id+' is also in '+allIds.get(id)); allIds.set(id,w); };
function bias(w,qs,right,opts,max){ let lg=0,n=0; const L={}; qs.forEach(q=>{ const o=opts(q), r=right(q); if(o.length<4) return; n++; L['ABCDEF'[r]]=(L['ABCDEF'[r]]||0)+1; const len=o.map(x=>x.length), m=Math.max(...len); if(len[r]===m&&len.filter(x=>x===m).length===1) lg++; });
  if(n>=10){ if(lg/n>max) bad(w,'the right option is the longest in '+lg+' of '+n+' ('+Math.round(lg/n*100)+'%, limit '+max*100+'%)'); 'ABCD'.split('').forEach(l=>{ const p=(L[l]||0)/n; if(n>=30&&(p<.16||p>.34)) bad(w,'letter '+l+' is right in '+Math.round(p*100)+'%'); }); }
  return {n,lg,L}; }
export function checkQ(w,q,cases){
  uniq(w,q.id); if(!OBJ.has(q.obj)) bad(w,'unknown objective '+q.obj); if(!(q.s>=0&&q.s<24)) bad(w,'bad section'); if(![1,2,3].includes(q.lvl)) bad(w,'lvl must be 1-3');
  if(!['single','multi','yn','match','order','hot','perm','cli','ps','iac','kql','net'].includes(q.type)) bad(w,'unknown type '+q.type);
  ['q','w','x'].forEach(k=>{ if(!txt(q[k])) bad(w,'no '+k); }); if(!url(q.ref)) bad(w,'ref must be an official page'); dia(w,q.dia);
  if(q.case&&!(cases||{})[q.case]) bad(w,'case '+q.case+' is not defined');
  const k=norm(q.q)+(q.case||'')+(q.ex||''); if(allStems.has(k)) bad(w,'same stem as '+allStems.get(k)); allStems.set(k,q.id);
  if(q.rows){ if(q.rows.length<2||q.rows.length>6) bad(w,'2-6 rows'); q.rows.forEach((r,i)=>{ if(!txt(r.t)||!Array.isArray(r.c)||r.c.length<2||!r.c.every(txt)||!(r.a>=0&&r.a<r.c.length)) bad(w,'row '+(i+1)+' is broken'); else if(new Set(r.c.map(norm)).size!==r.c.length&&new Set(r.c).size!==r.c.length) bad(w,'row '+(i+1)+' repeats a choice'); });
    if(q.rows.length>=3&&q.rows.every(r=>r.a===q.rows[0].a)) bad(w,'every row has the same right index'); }
  else if(q.steps){ if(q.steps.length<3||q.steps.length>6) bad(w,'3-6 steps'); if(new Set(q.steps.concat(q.extra||[])).size!==q.steps.length+(q.extra||[]).length) bad(w,'repeated step'); }
  else { const o=q.o||[]; if(!o.every(txt)||o.length<2) bad(w,'options'); if(new Set(o.map(x=>String(x).trim().toLowerCase())).size!==o.length) bad(w,'repeated option');
    const a=q.a||[], L='ABCDEFGH'; if(!a.length||!a.every(l=>L.indexOf(l)>=0&&L.indexOf(l)<o.length)) bad(w,'answer '+a+' is not an option');
    if(q.type==='yn'){ if(o.join()!=='Yes,No') bad(w,'yn options must be Yes, No'); } else { if(o.length<4) bad(w,'needs 4 options'); o.forEach((_,i)=>{ if(!new RegExp('\\b'+L[i]+'\\b').test(q.w)) bad(w,'the explanation does not mention option '+L[i]); }); }
    if(a.length>1&&!/\(Select (TWO|THREE)\.\)$/.test(q.q)) bad(w,'multi stem must end with (Select TWO.)'); if(a.length===1&&/Select (TWO|THREE)/.test(q.q)) bad(w,'says Select TWO with one answer'); }
}
function md(w,s){ const fm=/^---\n([\s\S]*?)\n---\n/.exec(s); if(!fm) return bad(w,'no front matter');
  const n=+path.basename(w).slice(0,2); if(n>=17){ if(!/^objs:/m.test(fm[1])) bad(w,'no objs'); (/^objs:(.*)$/m.exec(fm[1])||['',''])[1].split(',').map(x=>x.trim()).filter(Boolean).forEach(o=>{ if(!OBJ.has(o)) bad(w,'unknown objective '+o); }); }
  if((s.match(/^```/gm)||[]).length%2) bad(w,'unclosed code fence'); if((s.match(/^::cli/gm)||[]).length!==(s.match(/^::end/gm)||[]).length) bad(w,'::cli without ::end');
  const qz=s.split(/^## Check yourself\s*$/m)[1]; if(!qz) return bad(w,'no Check yourself');
  const qs=[]; qz.split('\n').forEach(l=>{ const m=/^\d+\.\s+(.+)/.exec(l), o=/^\s+- \[( |x)\] (.+)/.exec(l); if(m) qs.push({q:m[1],o:[],a:-1,k:0}); else if(o&&qs.length){ const q=qs[qs.length-1]; if(o[1]==='x'){ q.a=q.o.length; q.k++; } q.o.push(o[2].trim()); } });
  qs.forEach((q,i)=>{ if(q.k!==1) bad(w,'check '+(i+1)+' has '+q.k+' right options'); if(q.o.length!==4) bad(w,'check '+(i+1)+' has '+q.o.length+' options'); });
  if(qs.length<10||qs.length>20) bad(w,qs.length+' check questions'); bias(w+' checks',qs,q=>q.a,q=>q.o,.34);
  s.split('\n').forEach((l,i)=>{ if(cut(l)) note(w,'line '+(i+1)+' may be cut off'); l.split('|').forEach(c=>{ const t=c.trim(); if(t.length>=216&&t.length<=221&&!/[.!?):*`]$/.test(t)) bad(w,'line '+(i+1)+' has a cell cut at '+t.length+' characters'); }); });
  ex_used.push(...[...s.matchAll(/^exercise:\s*(\S+)/gm)].map(m=>[w,m[1]])); }
const ex_used=[];
for(const f of files){
  if(f.endsWith('.md')){ md(f,fs.readFileSync(ROOT+'/'+f,'utf8')); continue; }
  let j; try{ j=JSON.parse(fs.readFileSync(ROOT+'/'+f,'utf8')); }catch(e){ bad(f,'not valid JSON: '+e.message); continue; }
  walk(j,(s,p)=>{ if(/\bundefined\b|\[object|TODO|lorem/i.test(s)) bad(f,'leftover text at '+p); if(cut(s)) note(f,'may be cut off at '+p); });
  if(f.startsWith('exam/bank/edit')){ (j.edits||[]).forEach(e=>{ const q=oldId.get(e.id); if(!q) return bad(f,'no question '+e.id); if(!txt(e.why)) bad(f,e.id+': no why');
      const m={...q,...e}, L=m.o.map(o=>o[0]); if(m.o.some(o=>!Array.isArray(o))) return bad(f,e.id+': o must be [["A","…"],…]'); if(!m.a.every(a=>L.includes(a))) bad(f,e.id+': answer is not an option'); if(m.type!=='yn') L.forEach(l=>{ if(!new RegExp('\\b'+l+'\\b').test(m.w)) bad(f,e.id+': explanation does not mention '+l); });
      if(String(m.a)!==String(q.a)&&!e.newKey) bad(f,e.id+': the answer changed, add newKey'); });
    Object.entries(j.refs||{}).forEach(([k,u])=>{ if(!oldId.has(k)) bad(f,'refs: no question '+k); if(!url(u)) bad(f,'refs: '+k+' is not an official page'); }); }
  else if(f.startsWith('exam/bank/')){ (j.questions||[]).forEach(q=>checkQ(f+' '+q.id,q,j.cases)); Object.entries(j.cases||{}).forEach(([k,c])=>{ if(!txt(c.title)||!Array.isArray(c.tabs)||c.tabs.length<3) bad(f,'case '+k+' needs a title and 3+ tabs'); dia(f+' '+k,c.dia); const n=j.questions.filter(q=>q.case===k).length; if(n<4) bad(f,'case '+k+' has '+n+' questions'); });
    const b=bias(f,j.questions.filter(q=>q.o&&q.a.length===1&&q.type!=='yn'),q=>'ABCDEF'.indexOf(q.a[0]),q=>q.o,.30); const ty={}; j.questions.forEach(q=>ty[q.type]=(ty[q.type]||0)+1); note(f,j.questions.length+' questions '+JSON.stringify(ty)+' longest-right '+b.lg+'/'+b.n+' letters '+JSON.stringify(b.L)); }
  else if(f.startsWith('exam/labs/')){ const w=f; uniq(w,j.id); ['title','goal','lic','cost','start','cleanCheck'].forEach(k=>{ if(!txt(j[k])) bad(w,'no '+k); }); if(!(j.min>0)) bad(w,'no min');
    ['prereq','perms','clean','refs','objs'].forEach(k=>{ if(!Array.isArray(j[k])||!j[k].length) bad(w,'no '+k); }); (j.objs||[]).forEach(o=>{ if(!OBJ.has(o)) bad(w,'unknown objective '+o); }); (j.refs||[]).forEach(u=>{ if(!url(u)) bad(w,'ref '+u); });
    if(!(j.steps||[]).length) bad(w,'no steps'); (j.steps||[]).forEach((s,i)=>{ if(!txt(s.do)||!txt(s.expect)) bad(w,'step '+(i+1)+' needs do and expect'); if(s.set&&!s.set.every(r=>Array.isArray(r)&&r.length===2)) bad(w,'step '+(i+1)+' set'); });
    if((j.check||[]).length<3||!j.check.every(r=>r.length===2)) bad(w,'3+ checks of [what, expected]'); if((j.trouble||[]).length<3||!j.trouble.every(r=>r.length===3)) bad(w,'3+ trouble rows of 3'); if(!j.challenge||!txt(j.challenge.task)||!(j.challenge.done||[]).length) bad(w,'no challenge'); if(!j.dia) bad(w,'no diagram'); dia(w,j.dia);
    if(j.sim&&!fs.existsSync(ROOT+'/exam/sims/'+j.sim+'.json')) bad(w,'sim '+j.sim+' does not exist'); }
  else if(f.startsWith('exam/sims/')){ const w=f; uniq(w,j.id); dia(w,j.dia); if(!txt(j.story)||!txt(j.title)) bad(w,'title/story'); const st={}, seen=new Set(); if(!((j.stages||[]).length>=3)) bad(w,'3+ stages');
    (j.stages||[]).forEach((g,i)=>{ const at=w+' stage '+(i+1); if(!txt(g.t)||!txt(g.task)||!txt(g.ok)) bad(at,'t/task/ok'); (g.fields||[]).forEach(x=>{ if(seen.has(x.id)) bad(at,'field '+x.id+' repeats'); seen.add(x.id); if(!txt(x.label)) bad(at,'field '+x.id+' has no label'); if(x.type==='select'&&!(x.opts||[]).length) bad(at,x.id+' has no opts'); st[x.id]=x.def; });
      const chk=c=>{ if(!c) return; if(c.all||c.any) return (c.all||c.any).forEach(chk); if(c.not) return chk(c.not); if(!seen.has(c.f)) bad(at,'rule uses unknown field '+c.f); if(c.v&&c.v.f&&!seen.has(c.v.f)) bad(at,'rule uses unknown field '+c.v.f); }; (g.rules||[]).forEach(r=>{ chk(r.when); if(!txt(r.msg)) bad(at,'rule without msg'); });
      try{ if(!E.simStageCheck(g,st).length) bad(at,'the defaults already pass'); Object.keys(g.answer||{}).forEach(k=>{ const x=(g.fields||[]).find(y=>y.id===k); if(!x) bad(at,'answer for unknown field '+k); else if(x.type==='select'&&!x.opts.includes(g.answer[k])) bad(at,'answer '+k+' is not an option'); }); Object.assign(st,g.answer||{}); const left=E.simStageCheck(g,st); if(left.length) bad(at,'the answer fails: '+left.map(r=>r.msg).join(' / ')); }catch(e){ bad(at,e.message); } }); }
  else if(f.startsWith('exam/exercises/')){ (j.items||[]).forEach(x=>{ const w=f+' '+x.id; uniq(w,x.id); ['title','task','why'].forEach(k=>{ if(!txt(x[k])) bad(w,'no '+k); }); if(!OBJ.has(x.obj)) bad(w,'unknown objective'); if(!(x.ch>=17&&x.ch<=24)) bad(w,'ch 17-24'); if(x.ref&&!url(x.ref)) bad(w,'ref'); dia(w,x.dia);
      try{ if(x.kind==='cmd'){ const r=E.cmdCheck(x.sol,x.shell,x.accept); if(!r.ok) bad(w,'the solution is rejected: '+r.msg); if(x.start&&E.cmdCheck(x.start,x.shell,x.accept).ok) bad(w,'the broken command already passes'); if(!txt(x.out)) bad(w,'no output'); }
        else if(x.kind==='kql'){ const r=E.kqlRun(x.sol,KQ); if(!r.rows.length) bad(w,'the solution returns no rows'); if(x.start){ let same=false; try{ same=E.kqlSame(E.kqlRun(x.start,KQ),r,x.ordered); }catch(e){} if(same) bad(w,'the starting query already passes'); } }
        else if(x.kind==='net'){ if((x.flows||[]).length<2) bad(w,'2+ flows'); x.flows.forEach(fl=>{ const r=E.netFlow(x.topo,fl); if(r.at!==fl.at) bad(w,fl.from+' > '+fl.to+':'+fl.port+' is '+r.at+' ('+r.why+'), the file says '+fl.at); }); }
        else if(x.kind==='rbac'){ if((x.asks||[]).length<3) bad(w,'3+ asks'); x.asks.forEach(a=>{ if(!(a.at in x.model.scopes)) bad(w,'unknown scope '+a.at); const r=E.rbCheck(x.model,a.who,a.act,a.at); if(r.ok!==a.ok) bad(w,a.who+' / '+a.act+' / '+a.at+' is '+r.ok+' ('+r.why+')'); }); if(new Set(x.asks.map(a=>a.ok)).size<2) bad(w,'all asks have the same answer'); }
        else if(x.kind==='tpl'){ const t=s=>x.checks.filter(c=>new RegExp(c.re,'im').test(s)===!!c.not); if(!t(x.start).length&&!(x.lang==='arm'&&(()=>{ try{ JSON.parse(x.start); return false; }catch(e){ return true; } })())) bad(w,'the starting file already passes'); const l=t(x.sol); if(l.length) bad(w,'the solution fails: '+l.map(c=>c.msg)); if(x.lang==='arm') JSON.parse(x.sol); }
        else if(x.kind==='num'){ if(typeof x.ans!=='number'||!txt(x.q)) bad(w,'q/ans'); } else if(x.kind==='mc'){ if(!(x.o||[]).length||!(x.a>=0&&x.a<x.o.length)) bad(w,'o/a'); } else bad(w,'unknown kind '+x.kind); }catch(e){ bad(w,e.message); } }); }
}
if(!args.length){ const ids=new Set(allIds.keys()); ex_used.forEach(([w,id])=>{ if(!ids.has(id)) bad(w,'exercise '+id+' does not exist'); }); }
if(!process.argv.includes('--quiet')) notes.forEach(n=>console.log('  note  '+n));
errs.forEach(e=>console.log('  ✗ '+e)); console.log(errs.length?errs.length+' problems in '+files.length+' files':'OK — '+files.length+' files checked');
process.exitCode=errs.length?1:0;
