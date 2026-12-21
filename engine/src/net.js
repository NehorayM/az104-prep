// ================= NETWORK EVALUATOR (pure) =================
// Follows a packet the way Azure does: route at the source, NSGs out, then NSGs in.
const NET_DEF_IN=[{p:65000,n:'AllowVnetInBound',act:'Allow',proto:'*',src:'VirtualNetwork',dst:'VirtualNetwork',port:'*'},
  {p:65001,n:'AllowAzureLoadBalancerInBound',act:'Allow',proto:'*',src:'AzureLoadBalancer',dst:'*',port:'*'},
  {p:65500,n:'DenyAllInBound',act:'Deny',proto:'*',src:'*',dst:'*',port:'*'}];
const NET_DEF_OUT=[{p:65000,n:'AllowVnetOutBound',act:'Allow',proto:'*',src:'VirtualNetwork',dst:'VirtualNetwork',port:'*'},
  {p:65001,n:'AllowInternetOutBound',act:'Allow',proto:'*',src:'*',dst:'Internet',port:'*'},
  {p:65500,n:'DenyAllOutBound',act:'Deny',proto:'*',src:'*',dst:'*',port:'*'}];
function netFind(t,ip){
  const nic=(t.nics||[]).find(n=>n.ip===ip||n.vm===ip); if(nic) ip=nic.ip;
  let vnet=null, sub=null;
  if(ipNum(ip)!=null) (t.vnets||[]).forEach(v=>(v.subnets||[]).forEach(s=>{ if(cidrHas(s.p,ip)){ vnet=v; sub=s; } }));
  return {ip,nic,vnet,sub};
}
function netPeer(t,a,b){                       // the link as a sees it
  return (t.peerings||[]).find(p=>p.from===a&&p.to===b&&(t.peerings||[]).some(q=>q.from===b&&q.to===a))||null;
}
function netVnetSpace(t,v){                    // what the VirtualNetwork tag covers, seen from v
  const out=v.space.slice();
  (t.vnets||[]).forEach(o=>{ if(o!==v&&netPeer(t,v.n,o.n)) out.push(...o.space); });
  if(v.gw) (t.onprem||[]).forEach(x=>out.push(x));
  return out;
}
function netTag(t,v,spec,ip,nic){
  if(spec==='*'||spec==='Any') return true;
  if(Array.isArray(spec)) return spec.some(x=>netTag(t,v,x,ip,nic));
  if(spec==='VirtualNetwork') return netVnetSpace(t,v).some(c=>cidrHas(c,ip));
  if(spec==='Internet') return !(t.vnets||[]).some(x=>x.space.some(c=>cidrHas(c,ip)))&&!(t.onprem||[]).some(c=>cidrHas(c,ip));
  if(spec==='AzureLoadBalancer') return ip==='168.63.129.16';
  if(/^asg:/.test(spec)) return !!(nic&&(nic.asg||[]).includes(spec.slice(4)));
  return String(spec).includes('/')?cidrHas(spec,ip):spec===ip;
}
function netPort(spec,port){
  return String(spec).split(',').some(x=>{ x=x.trim(); if(x==='*') return true;
    const m=/^(\d+)-(\d+)$/.exec(x); return m?port>=+m[1]&&port<=+m[2]:+x===port; });
}
function netNsg(t,name,dir,v,f,S,D){
  const own=((t.nsgs||{})[name]||[]).filter(r=>r.dir===dir), all=own.concat(dir==='in'?NET_DEF_IN:NET_DEF_OUT).sort((a,b)=>a.p-b.p);
  return all.find(r=>(r.proto==='*'||r.proto.toLowerCase()===f.proto.toLowerCase())&&netPort(r.port,f.port)&&
    netTag(t,v,r.src,S.ip,S.nic)&&netTag(t,v,r.dst,D.ip,D.nic));
}
// effective routes of a subnet: user routes beat BGP beat system on the same prefix
function netRoutes(t,v,sub){
  const out=v.space.map(p=>({p,hop:'VirtualNetwork',src:'Default'}));
  (t.vnets||[]).forEach(o=>{ if(o!==v&&netPeer(t,v.n,o.n)) o.space.forEach(p=>out.push({p,hop:'VNetPeering',to:o.n,src:'Default'})); });
  if(v.gw) (t.onprem||[]).forEach(p=>out.push({p,hop:'VirtualNetworkGateway',src:'BGP'}));
  out.push({p:'0.0.0.0/0',hop:'Internet',src:'Default'});
  ((t.rts||{})[sub.rt]||[]).forEach(r=>out.push(Object.assign({src:'User'},r)));
  return out;
}
function netRoute(t,v,sub,ip){
  const rank={User:0,BGP:1,Default:2};
  return netRoutes(t,v,sub).filter(r=>cidrHas(r.p,ip))
    .sort((a,b)=>cidrParse(b.p).len-cidrParse(a.p).len||rank[a.src]-rank[b.src])[0]||null;
}
// flow: {from,to,port,proto}. Returns {ok, why, at, steps}
function netFlow(t,f){
  f=Object.assign({proto:'Tcp'},f);
  const steps=[], say=(ok,s)=>{ steps.push({ok,s}); return ok; }, end=(ok,at,why)=>({ok,at,why,steps});
  const S=f.from==='Internet'?{ip:f.ip||'203.0.113.10'}:netFind(t,f.from);
  const D=f.to==='Internet'?{ip:f.ip||'203.0.113.10'}:netFind(t,f.to);
  if(f.name){                                  // name resolution comes before any packet
    const z=(t.dns||[]).find(x=>f.name===x.host+'.'+x.zone||f.name===x.name);
    const linked=z&&(!z.links||z.links.includes(S.vnet&&S.vnet.n));
    if(!linked) { say(false,'DNS: '+f.name+(z?' — the private zone '+z.zone+' is not linked to '+(S.vnet||{}).n:' does not resolve')); return end(false,'dns','The name does not resolve to the private address.'); }
    say(true,'DNS: '+f.name+' → '+z.ip);
    if(z.ip!==D.ip){ return end(false,'dns','The record points at '+z.ip+', not '+D.ip+'.'); }
  }
  if(S.sub){
    const r=netRoute(t,S.vnet,S.sub,D.ip);
    say(r&&r.hop!=='None','Route at '+S.sub.n+': '+D.ip+' matches '+(r?r.p+' → '+r.hop+(r.ip?' ('+r.ip+')':''):'nothing')+(r?' ['+r.src+']':''));
    if(!r||r.hop==='None') return end(false,'route','The route drops the traffic (next hop None).');
    const inVnet=D.vnet===S.vnet, peered=D.vnet&&S.vnet!==D.vnet&&netPeer(t,S.vnet.n,D.vnet.n);
    if(r.hop==='VirtualAppliance'){
      const nva=(t.nics||[]).find(n=>n.ip===r.ip);
      if(!nva||nva.off) { say(false,'Appliance '+r.ip+' is not running'); return end(false,'route','The next hop appliance is not there.'); }
      if(!nva.fwd) { say(false,'IP forwarding is off on '+nva.vm); return end(false,'route','The appliance NIC drops traffic that is not addressed to it: IP forwarding is off.'); }
      say(true,'Forwarded by '+nva.vm);
      const N=netFind(t,nva.ip);
      if(D.vnet&&D.vnet!==N.vnet){ const p=netPeer(t,D.vnet.n,N.vnet.n);
        if(!p||!p.fwd){ say(false,'Peering '+D.vnet.n+' → '+N.vnet.n+' does not allow forwarded traffic'); return end(false,'peering','The destination peering does not allow forwarded traffic.'); } }
    } else if(D.vnet&&!inVnet&&!peered){ say(false,S.vnet.n+' and '+D.vnet.n+' are not peered (peering is not transitive)'); return end(false,'peering','There is no peering between the two networks.'); }
    else if(r.hop==='Internet'&&!D.vnet&&!t.egress&&!(S.sub.nat||(S.nic&&S.nic.pip))){ say(false,'No NAT gateway, public IP or outbound rule'); return end(false,'egress','The subnet has no explicit way out to the internet.'); }
    for(const [lvl,name] of [['NIC',S.nic&&S.nic.nsg],['subnet',S.sub.nsg]]){ if(!name) continue;
      const m=netNsg(t,name,'out',S.vnet,f,S,D), ok=m.act==='Allow';
      say(ok,'Outbound, '+lvl+' NSG '+name+': '+m.n+' (priority '+m.p+') → '+m.act);
      if(!ok) return end(false,'nsg','Outbound rule '+m.n+' on '+name+' denies it.'); }
  }
  if(D.sub){
    if(!S.sub&&f.from==='Internet'&&!(D.nic&&D.nic.pip)) { say(false,'No public IP on '+f.to); return end(false,'publicip','The VM has no public address.'); }
    for(const [lvl,name] of [['subnet',D.sub.nsg],['NIC',D.nic&&D.nic.nsg]]){ if(!name) continue;
      const m=netNsg(t,name,'in',D.vnet,f,S,D), ok=m.act==='Allow';
      say(ok,'Inbound, '+lvl+' NSG '+name+': '+m.n+' (priority '+m.p+') → '+m.act);
      if(!ok) return end(false,'nsg','Inbound rule '+m.n+' on '+name+' denies it.'); }
    if(D.nic&&D.nic.listens&&!D.nic.listens.includes(f.port)){ say(false,D.nic.vm+' does not listen on '+f.port); return end(false,'app','The network allows it, but nothing listens on port '+f.port+'.'); }
  }
  say(true,'Delivered'); return end(true,'ok','The traffic arrives.');
}
