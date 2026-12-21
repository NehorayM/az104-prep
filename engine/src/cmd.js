// ================= COMMAND CHECKER (pure) =================
// Reads one Azure CLI or PowerShell line and compares it with what the task needs.
// It never runs anything.
function cmdTokens(s){
  const out=[]; let b='', q=null, had=false;
  s=String(s||'').replace(/[`\\]\r?\n/g,' ').trim();
  for(const ch of s){
    if(q){ if(ch===q) q=null; else b+=ch; continue; }
    if(ch==='"'||ch==="'"){ q=ch; had=true; continue; }
    if(/\s/.test(ch)){ if(b||had) out.push(b); b=''; had=false; continue; }
    b+=ch;
  }
  if(b||had) out.push(b);
  return {t:out,open:!!q};
}
function cmdParse(s,shell){
  const {t,open}=cmdTokens(s); if(open) return {err:'A quote is not closed.'};
  if(!t.length) return {err:'Type a command.'};
  const isP=x=>shell==='ps'?/^-[A-Za-z]/.test(x):/^--?[a-z]/.test(x);
  let k=0; const head=[];
  while(k<t.length&&!isP(t[k])) head.push(t[k++]);
  const p={};
  while(k<t.length){
    let n=t[k++], v=[]; const e=n.indexOf('=');
    if(shell!=='ps'&&e>0){ v.push(n.slice(e+1)); n=n.slice(0,e); }
    while(k<t.length&&!isP(t[k])) v.push(t[k++]);
    p[n.toLowerCase()]=v.join(' ');
  }
  return {head:head.join(' '),p};
}
// need: {cmd:"az vm create", req:{"--name|-n":"vm1"}, opt:["--no-wait"]}. A value "*" takes anything,
// "/re/" is a pattern. PowerShell parameters may be shortened, as in the real shell.
function cmdCheck(line,shell,accept){
  const c=cmdParse(line,shell); if(c.err) return {ok:false,msg:c.err};
  const low=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim();
  const tries=accept.map(n=>{
    const heads=[].concat(n.cmd);
    if(!heads.some(h=>low(h)===low(c.head))) return {d:0,msg:'"'+c.head+'" is not the command this task needs.'};
    const used=new Set();
    const find=names=>names.split('|').map(low).reduce((r,nm)=>r!=null?r:(nm in c.p?nm:(shell==='ps'?Object.keys(c.p).find(k=>k.length>2&&nm.startsWith(k)):null)),null);
    for(const names of Object.keys(n.req||{})){
      const k=find(names), w=n.req[names];
      if(k==null) return {d:1,msg:'The parameter '+names.split('|')[0]+' is missing.'};
      used.add(k);
      const v=c.p[k], ok=w==='*'?v!=='':/^\/.*\/$/.test(w)?new RegExp('^(?:'+w.slice(1,-1)+')$','i').test(v):low(v)===low(w);
      if(!ok) return {d:2,msg:names.split('|')[0]+(v===''?' has no value.':' is "'+v+'", which is not what the task asks for.')};
    }
    const opt=(n.opt||[]).concat(shell==='ps'?['-Verbose','-ErrorAction','-Confirm','-Force','-AsJob']:['--output|-o','--query','--only-show-errors','--verbose','--debug','--subscription']);
    const allowed=new Set(opt.map(find).filter(x=>x!=null));
    const extra=Object.keys(c.p).find(k=>!used.has(k)&&!allowed.has(k));
    if(extra) return {d:3,msg:extra+' is not needed here, or is not a parameter of this command.'};
    return {d:9,ok:true};
  });
  const best=tries.sort((a,b)=>b.d-a.d)[0];
  return best.ok?{ok:true}:{ok:false,msg:best.msg};
}
