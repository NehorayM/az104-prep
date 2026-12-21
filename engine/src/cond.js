// ================= CONDITIONS & IP MATH (pure) =================
function ipNum(s){
  const m=/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s).trim()); if(!m) return null;
  const p=m.slice(1).map(Number); if(p.some(x=>x>255)) return null;
  return p.reduce((a,b)=>a*256+b,0);
}
function ipStr(n){ return [16777216,65536,256,1].map(k=>Math.floor(n/k)%256).join('.'); }
function cidrParse(s){
  const m=/^([\d.]+)\/(\d{1,2})$/.exec(String(s).trim()); if(!m) return null;
  const ip=ipNum(m[1]), len=+m[2]; if(ip==null||len>32) return null;
  const size=Math.pow(2,32-len), base=Math.floor(ip/size)*size;
  return {base,len,size,end:base+size-1,aligned:base===ip};
}
function cidrHas(c,x){                       // is x (an address or a range) inside c?
  const a=cidrParse(c); if(!a) return false;
  const b=String(x).includes('/')?cidrParse(x):(n=>n==null?null:{base:n,end:n})(ipNum(x));
  return !!b&&b.base>=a.base&&b.end<=a.end;
}
function cidrOverlap(x,y){ const a=cidrParse(x), b=cidrParse(y); return !!a&&!!b&&a.base<=b.end&&b.base<=a.end; }
// Azure keeps five addresses in every subnet: the first four and the last.
function cidrAzure(c){
  const a=cidrParse(c); if(!a) return null;
  return {network:ipStr(a.base),broadcast:ipStr(a.end),total:a.size,usable:Math.max(0,a.size-5),
    first:ipStr(a.base+4),last:ipStr(a.end-1),reserved:[0,1,2,3].map(k=>ipStr(a.base+k)).concat(ipStr(a.end)),valid:a.len>=2&&a.len<=29};
}
// {f:"field",op:"eq",v:..}, {all:[..]}, {any:[..]}, {not:{..}}. v may be {f:"otherField"}.
function condTest(c,st){
  if(!c) return true;
  if(c.all) return c.all.every(x=>condTest(x,st));
  if(c.any) return c.any.some(x=>condTest(x,st));
  if(c.not) return !condTest(c.not,st);
  const get=v=>(v&&typeof v==='object'&&!Array.isArray(v)&&v.f)?st[v.f]:v;
  const a=st[c.f], b=get(c.v), s=x=>String(x==null?'':x).trim();
  switch(c.op||'eq'){
    case 'eq': return typeof b==='boolean'?!!a===b:s(a).toLowerCase()===s(b).toLowerCase();
    case 'ne': return !condTest(Object.assign({},c,{op:'eq'}),st);
    case 'in': return b.map(x=>s(x).toLowerCase()).includes(s(a).toLowerCase());
    case 'nin': return !condTest(Object.assign({},c,{op:'in'}),st);
    case 're': return new RegExp(b,'i').test(s(a));
    case 'nre': return !new RegExp(b,'i').test(s(a));
    case 'lt': return Number(a)<Number(b);
    case 'gt': return Number(a)>Number(b);
    case 'lte': return Number(a)<=Number(b);
    case 'gte': return Number(a)>=Number(b);
    case 'empty': return !s(a);
    case 'cidr': return !!cidrParse(a)&&cidrParse(a).aligned;
    case 'ncidr': return !(cidrParse(a)&&cidrParse(a).aligned);
    case 'inside': return cidrHas(b,a);
    case 'outside': return !cidrHas(b,a);
    case 'overlap': return cidrOverlap(a,b);
  }
  throw new Error('unknown op '+c.op);
}
// A stage of a simulated lab: the rules that match are what is wrong with it.
function simStageCheck(stage,st){ return (stage.rules||[]).filter(r=>condTest(r.when,st)); }
