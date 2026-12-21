// ================= KQL SANDBOX (pure) =================
// A small, real interpreter for the operators AZ-104 uses, over sample tables. Times are
// numbers (ms); "now" is fixed with the data, so ago(1h) always means the same rows.
const KQ_UNIT={d:864e5,h:36e5,m:6e4,s:1e3,ms:1};
const KQ_AGG=['count','countif','sum','avg','min','max','dcount','percentile','arg_max','arg_min'];
class KqlError extends Error{}
function kqLex(s){
  const re=/\s+|\/\/[^\n]*|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\d+(?:\.\d+)?(?:ms|d|h|m|s)\b)|(\d+(?:\.\d+)?)|([A-Za-z_][\w]*(?:-[a-z]+(?=\s))?)|(!(?:contains|startswith|endswith|has|in)\b|==|!=|=~|!~|<=|>=|\.\.|[|(),=<>+\-*\/%])/gy;
  const out=[]; let i=0;
  while(i<s.length){ re.lastIndex=i; const m=re.exec(s); if(!m) throw new KqlError('Syntax error near "'+s.slice(i,i+12)+'"'); i=re.lastIndex;
    if(m[1]) out.push({k:'str',v:m[1].slice(1,-1)}); else if(m[2]){ const u=/([a-z]+)$/.exec(m[2])[1]; out.push({k:'num',v:parseFloat(m[2])*KQ_UNIT[u],span:1}); }
    else if(m[3]) out.push({k:'num',v:+m[3]});
    else if(m[4]){ const kw=['project-away','project-rename']; if(m[4].includes('-')&&!kw.includes(m[4])){ const p=m[4].split('-'); out.push({k:'id',v:p[0]},{k:'op',v:'-'},{k:'id',v:p.slice(1).join('-')}); } else out.push({k:'id',v:m[4]}); }
    else if(m[5]) out.push({k:'op',v:m[5]}); }
  return out;
}
function kqlRun(src,data){
  const T=kqLex(src); let p=0; const now=Date.parse(data.now);
  const pk=o=>T[p+(o||0)], isOp=v=>pk()&&pk().k==='op'&&pk().v===v, isId=v=>pk()&&pk().k==='id'&&pk().v.toLowerCase()===v;
  const eat=v=>{ if(!isOp(v)) throw new KqlError('Expected "'+v+'"'+(pk()?' before "'+pk().v+'"':' at the end')); p++; };
  const name=()=>{ const t=pk(); if(!t||t.k!=='id') throw new KqlError('Expected a column name'+(t?' before "'+t.v+'"':' at the end')); p++; return t.v; };
  let cols=[];
  const col=n=>{ if(!cols.includes(n)){ const c=cols.find(x=>x.toLowerCase()===n.toLowerCase());
    throw new KqlError('Failed to resolve column "'+n+'"'+(c?' — names are case-sensitive, did you mean '+c+'?':'')); } return n; };
  // ---- expressions: each compiles to a function of a row (and, for aggregates, of its group)
  const str=v=>v==null?'':String(v);
  const orE=()=>{ let l=andE(); while(isId('or')){ p++; const a=l,r=andE(); l=(x,g)=>a(x,g)||r(x,g); } return l; };
  const andE=()=>{ let l=cmp(); while(isId('and')){ p++; const a=l,r=cmp(); l=(x,g)=>a(x,g)&&r(x,g); } return l; };
  const list=()=>{ eat('('); const a=[]; do{ a.push(add()); }while(isOp(',')&&++p); eat(')'); return a; };
  const cmp=()=>{
    const l=add(), t=pk(); if(!t) return l;
    const o=t.v.toLowerCase();
    if(t.k==='op'&&['==','!=','=~','!~','<','>','<=','>='].includes(o)){ p++; const r=add();
      const low=v=>str(v).toLowerCase(), eq=(a,b)=>a===b||(typeof a!==typeof b&&str(a)===str(b));
      return {'==':(x,g)=>eq(l(x,g),r(x,g)),'!=':(x,g)=>!eq(l(x,g),r(x,g)),'=~':(x,g)=>low(l(x,g))===low(r(x,g)),'!~':(x,g)=>low(l(x,g))!==low(r(x,g)),
        '<':(x,g)=>l(x,g)<r(x,g),'>':(x,g)=>l(x,g)>r(x,g),'<=':(x,g)=>l(x,g)<=r(x,g),'>=':(x,g)=>l(x,g)>=r(x,g)}[o]; }
    if(t.k==='op'&&o==='=') throw new KqlError('"=" assigns a name. Use "==" to compare.');
    const base=o.replace(/^!/,'');
    if(['contains','has','startswith','endswith'].includes(base)){ p++; const r=add(), neg=o[0]==='!';
      const f={contains:(a,b)=>a.includes(b),startswith:(a,b)=>a.startsWith(b),endswith:(a,b)=>a.endsWith(b),
        has:(a,b)=>new RegExp('(^|[^a-z0-9])'+b.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z0-9])').test(a)}[base];
      return (x,g)=>f(str(l(x,g)).toLowerCase(),str(r(x,g)).toLowerCase())!==neg; }
    if(base==='in'){ p++; const a=list(), neg=o[0]==='!'; return (x,g)=>a.some(r=>r(x,g)===l(x,g))!==neg; }
    if(o==='between'){ p++; eat('('); const a=add(); eat('..'); const b=add(); eat(')'); return (x,g)=>{ const v=l(x,g); return v>=a(x,g)&&v<=b(x,g); }; }
    return l;
  };
  const add=()=>{ let l=mul(); while(isOp('+')||isOp('-')){ const o=T[p++].v,a=l,r=mul(); l=o==='+'?(x,g)=>a(x,g)+r(x,g):(x,g)=>a(x,g)-r(x,g); } return l; };
  const mul=()=>{ let l=un(); while(isOp('*')||isOp('/')||isOp('%')){ const o=T[p++].v,a=l,r=un(); l=o==='*'?(x,g)=>a(x,g)*r(x,g):o==='%'?(x,g)=>a(x,g)%r(x,g):(x,g)=>a(x,g)/r(x,g); } return l; };
  const un=()=>{ if(isOp('-')){ p++; const a=un(); return (x,g)=>-a(x,g); } return prim(); };
  let aggs=false, lastFn='';
  const prim=()=>{
    const t=pk(); if(!t) throw new KqlError('The query ends too early');
    if(t.k==='str'||t.k==='num'){ p++; return ()=>t.v; }
    if(isOp('(')){ p++; const e=orE(); eat(')'); return e; }
    if(t.k!=='id') throw new KqlError('Unexpected "'+t.v+'"');
    const n=t.v, ln=n.toLowerCase();
    if(ln==='true'||ln==='false'){ p++; return ()=>ln==='true'; }
    if(!(pk(1)&&pk(1).k==='op'&&pk(1).v==='(')){ p++; const c=col(n); return x=>x[c]; }
    p+=2; lastFn=ln;
    if(ln==='arg_max'||ln==='arg_min'){ throw new KqlError(n+' must stand alone in summarize'); }
    if(ln==='datetime'){ let s=''; while(pk()&&!isOp(')')) s+=T[p++].v; eat(')'); const v=Date.parse(s.replace(/^(\d{4}-\d{2}-\d{2})$/,'$1T00:00:00Z')); return ()=>v; }
    const a=[]; if(!isOp(')')) do{ a.push(orE()); }while(isOp(',')&&++p); eat(')');
    const need=k=>{ if(a.length<k) throw new KqlError(n+'() needs '+k+' argument'+(k>1?'s':'')); };
    if(KQ_AGG.includes(ln)){
      if(!aggs) throw new KqlError(n+'() works only inside summarize');
      const vals=(g,k)=>g.map(r=>a[k||0](r)).filter(v=>v!=null);
      if(ln==='count') return (x,g)=>g.length; need(1);
      const sum=v=>v.reduce((q,w)=>q+w,0);
      return {countif:(x,g)=>g.filter(r=>a[0](r)).length,sum:(x,g)=>sum(vals(g)),avg:(x,g)=>{ const v=vals(g); return v.length?sum(v)/v.length:null; },
        min:(x,g)=>vals(g).reduce((q,w)=>w<q?w:q),max:(x,g)=>vals(g).reduce((q,w)=>w>q?w:q),dcount:(x,g)=>new Set(vals(g)).size,
        percentile:(x,g)=>{ const v=vals(g).sort((q,w)=>q-w); return v[Math.min(v.length-1,Math.max(0,Math.ceil(a[1]()/100*v.length)-1))]; }}[ln];
    }
    const F={ago:x=>now-a[0](x),now:()=>now,bin:(x,g)=>Math.floor(a[0](x,g)/a[1](x,g))*a[1](x,g),tostring:(x,g)=>str(a[0](x,g)),toint:(x,g)=>Math.trunc(Number(a[0](x,g))),
      tolower:(x,g)=>str(a[0](x,g)).toLowerCase(),toupper:(x,g)=>str(a[0](x,g)).toUpperCase(),strcat:(x,g)=>a.map(f=>str(f(x,g))).join(''),isempty:(x,g)=>str(a[0](x,g))==='',
      isnotempty:(x,g)=>str(a[0](x,g))!=='',round:(x,g)=>{ const k=Math.pow(10,a[1]?a[1](x,g):0); return Math.round(a[0](x,g)*k)/k; },iff:(x,g)=>a[0](x,g)?a[1](x,g):a[2](x,g),not:(x,g)=>!a[0](x,g)};
    if(!F[ln]) throw new KqlError('Unknown function "'+n+'"');
    need({now:0,bin:2,iff:3}[ln]===undefined?1:{now:0,bin:2,iff:3}[ln]); return F[ln];
  };
  const named=agg=>{ aggs=agg; let nm=null; const s=p;
    if(pk()&&pk().k==='id'&&pk(1)&&pk(1).k==='op'&&pk(1).v==='='){ nm=name(); p++; }
    const q=p; lastFn=''; const single=pk()&&pk().k==='id'&&(!pk(1)||pk(1).v!=='('); const first=pk()&&pk().v;
    let arg=null; if(agg&&pk()&&pk().k==='id'&&/^arg_m(ax|in)$/i.test(pk().v)){ const mx=/max/i.test(pk().v); p++; eat('('); aggs=false; const by=orE(); const byN=T[q+2].v; eat(','); let cs;
      if(isOp('*')){ p++; cs=cols.slice(); } else { cs=[col(name())]; while(isOp(',')){ p++; cs.push(col(name())); } } eat(')'); aggs=agg;
      arg={by,cs:[byN].concat(cs.filter(c=>c!==byN)),mx}; return {arg}; }
    const f=orE();
    if(!nm){ if(single&&p===q+1) nm=first; else if(lastFn==='bin'&&T[q].v.toLowerCase()==='bin') nm=T[q+2].v; else { const fn=/^\w+$/.test(first)?first:'Column'; const inner=T[q+2]&&T[q+2].k==='id'?T[q+2].v:''; nm=fn+'_'+(/^count$/i.test(fn)||/^countif$/i.test(fn)?'':inner); } }
    aggs=false; return {n:nm,f}; };
  const listOf=agg=>{ const a=[named(agg)]; while(isOp(',')){ p++; a.push(named(agg)); } return a; };
  let render=null;
  const pipeline=()=>{
    const tn=name(), tk=Object.keys(data.tables).find(k=>k===tn);
    if(!tk){ const c=Object.keys(data.tables).find(k=>k.toLowerCase()===tn.toLowerCase()); throw new KqlError('Failed to resolve table "'+tn+'"'+(c?' — did you mean '+c+'?':'')); }
    const tb=data.tables[tk]; cols=tb.cols.slice();
    let rows=tb.rows.map(r=>{ const o={}; cols.forEach((c,i)=>{ o[c]=c==='TimeGenerated'?Date.parse(r[i]):r[i]; }); return o; });
    while(isOp('|')){
      p++; const op=name().toLowerCase();
      if(op==='where'||op==='filter'){ const f=orE(); rows=rows.filter(r=>f(r)); }
      else if(op==='project'){ const e=listOf(false); rows=rows.map(r=>{ const o={}; e.forEach(x=>o[x.n]=x.f(r)); return o; }); cols=e.map(x=>x.n); }
      else if(op==='project-away'){ const d=[col(name())]; while(isOp(',')){ p++; d.push(col(name())); } cols=cols.filter(c=>!d.includes(c)); }
      else if(op==='extend'){ const e=listOf(false); rows=rows.map(r=>{ const o=Object.assign({},r); e.forEach(x=>o[x.n]=x.f(r)); return o; }); e.forEach(x=>{ if(!cols.includes(x.n)) cols.push(x.n); }); }
      else if(op==='count'){ rows=[{Count:rows.length}]; cols=['Count']; }
      else if(op==='take'||op==='limit'){ const t=T[p++]; if(!t||t.k!=='num') throw new KqlError(op+' needs a number'); rows=rows.slice(0,t.v); }
      else if(op==='distinct'){ const d=[col(name())]; while(isOp(',')){ p++; d.push(col(name())); } const s=new Set(); rows=rows.filter(r=>{ const k=JSON.stringify(d.map(c=>r[c])); return s.has(k)?false:s.add(k); }); cols=d; }
      else if(op==='sort'||op==='order'||op==='top'){
        let n=Infinity; if(op==='top'){ const t=T[p++]; if(!t||t.k!=='num') throw new KqlError('top needs a number'); n=t.v; }
        if(!isId('by')) throw new KqlError(op+' needs "by"'); p++;
        const ks=[]; do{ const f=add(); let d=-1; if(isId('asc')){ d=1; p++; } else if(isId('desc')) p++; ks.push([f,d]); }while(isOp(',')&&++p);
        rows=rows.map((r,i)=>[r,i]).sort((a,b)=>{ for(const [f,d] of ks){ const x=f(a[0]),y=f(b[0]); if(x<y) return -d; if(x>y) return d; } return a[1]-b[1]; }).map(x=>x[0]).slice(0,n);
      }
      else if(op==='summarize'){
        const ag=isId('by')?[]:listOf(true); let by=[]; if(isId('by')){ p++; by=listOf(false); }
        const G=new Map(); rows.forEach(r=>{ const kv=by.map(b=>b.f(r)), k=JSON.stringify(kv); if(!G.has(k)) G.set(k,{kv,g:[]}); G.get(k).g.push(r); });
        if(!by.length&&!G.size) G.set('',{kv:[],g:[]});
        const nc=by.map(b=>b.n);
        rows=[...G.values()].map(({kv,g})=>{ const o={}; by.forEach((b,i)=>o[b.n]=kv[i]);
          ag.forEach(x=>{ if(x.arg){ const b=g.reduce((m,r)=>m==null||(x.arg.mx?x.arg.by(r)>x.arg.by(m):x.arg.by(r)<x.arg.by(m))?r:m,null); x.arg.cs.forEach(c=>{ if(!(c in o)) o[c]=b?b[c]:null; }); } else o[x.n]=x.f(g[0]||{},g); }); return o; });
        ag.forEach(x=>x.arg?x.arg.cs.forEach(c=>{ if(!nc.includes(c)) nc.push(c); }):nc.push(x.n)); cols=nc;
      }
      else if(op==='join'){
        let kind='innerunique'; if(isId('kind')){ p++; eat('='); kind=name().toLowerCase(); }
        if(!['inner','leftouter','innerunique','leftanti'].includes(kind)) throw new KqlError('This sandbox has no join kind "'+kind+'"');
        const L=rows, LC=cols; eat('('); const R=pipeline(); eat(')'); const RC=cols;
        if(!isId('on')) throw new KqlError('join needs "on" and a column'); p++; const key=name();
        if(!LC.includes(key)||!RC.includes(key)) throw new KqlError('"'+key+'" must be a column on both sides of the join');
        const src=kind==='innerunique'?L.filter((r,i)=>L.findIndex(z=>z[key]===r[key])===i):L;
        const rn=RC.map(c=>LC.includes(c)?c+'1':c); rows=[];
        src.forEach(l=>{ const m=R.filter(r=>r[key]===l[key]);
          if(kind==='leftanti'){ if(!m.length) rows.push(l); return; }
          (m.length?m:kind==='leftouter'?[null]:[]).forEach(r=>{ const o=Object.assign({},l); RC.forEach((c,i)=>o[rn[i]]=r?r[c]:null); rows.push(o); }); });
        cols=kind==='leftanti'?LC:LC.concat(rn);
      }
      else if(op==='render'){ render=name().toLowerCase(); }
      else throw new KqlError('Unknown operator "'+op+'"');
    }
    return rows;
  };
  const rows=pipeline();
  if(pk()) throw new KqlError('Unexpected "'+pk().v+'" — is a "|" missing before it?');
  const isT=c=>/^TimeGenerated/.test(c)||rows.some(r=>typeof r[c]==='number'&&r[c]>1e12);
  return {cols,render,rows:rows.map(r=>cols.map(c=>{ const v=r[c]; return typeof v==='number'?(isT(c)?new Date(v).toISOString().slice(0,19)+'Z':Math.round(v*100)/100):v==null?'':v; }))};
}
// Same answer? Column order and names are forgiven only when `loose`; row order only when not sorted.
function kqlSame(a,b,ordered){
  const key=r=>JSON.stringify(r.map(v=>String(v)));
  if(a.cols.length!==b.cols.length||a.rows.length!==b.rows.length) return false;
  const idx=b.cols.map(c=>a.cols.findIndex(x=>x.toLowerCase()===c.toLowerCase()));
  const A=idx.some(i=>i<0)?a.rows:a.rows.map(r=>idx.map(i=>r[i]));
  let x=A.map(key), y=b.rows.map(key); if(!ordered){ x=x.sort(); y=y.sort(); }
  return x.every((v,i)=>v===y[i]);
}
