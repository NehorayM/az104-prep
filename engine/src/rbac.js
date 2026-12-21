// ================= RBAC EVALUATOR (pure) =================
// Roles reduced to what the exam tests. Additive assignments, inherited down the tree;
// a deny assignment wins; a lock stops the management action whatever the role.
const RB_ROLES={
  'Owner':{a:['*'],d:[]},'Contributor':{a:['*'],n:['Microsoft.Authorization/*/write','Microsoft.Authorization/*/delete'],d:[]},
  'Reader':{a:['*/read'],d:[]},
  'User Access Administrator':{a:['*/read','Microsoft.Authorization/*'],d:[]},
  'Role Based Access Control Administrator':{a:['*/read','Microsoft.Authorization/roleAssignments/write','Microsoft.Authorization/roleAssignments/delete'],d:[]},
  'Virtual Machine Contributor':{a:['Microsoft.Compute/virtualMachines/*','Microsoft.Compute/disks/*','Microsoft.Network/networkInterfaces/*','Microsoft.Network/virtualNetworks/read','Microsoft.Network/virtualNetworks/subnets/join/action','Microsoft.Resources/subscriptions/resourceGroups/read'],d:[]},
  'Network Contributor':{a:['Microsoft.Network/*','Microsoft.Resources/subscriptions/resourceGroups/read'],d:[]},
  'Storage Account Contributor':{a:['Microsoft.Storage/storageAccounts/*','Microsoft.Resources/subscriptions/resourceGroups/read'],d:[]},
  'Storage Blob Data Reader':{a:['Microsoft.Storage/storageAccounts/blobServices/containers/read'],d:['Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read']},
  'Storage Blob Data Contributor':{a:['Microsoft.Storage/storageAccounts/blobServices/containers/read','Microsoft.Storage/storageAccounts/blobServices/containers/write','Microsoft.Storage/storageAccounts/blobServices/containers/delete'],d:['Microsoft.Storage/storageAccounts/blobServices/containers/blobs/*']},
  'Backup Operator':{a:['Microsoft.RecoveryServices/vaults/*/read','Microsoft.RecoveryServices/vaults/backupFabrics/protectionContainers/protectedItems/backup/action','Microsoft.RecoveryServices/vaults/backupFabrics/protectionContainers/protectedItems/recoveryPoints/restore/action'],d:[]},
  'Monitoring Reader':{a:['*/read'],d:[]}
};
const RB_ACTIONS={
  'Start a VM':['Microsoft.Compute/virtualMachines/start/action',0],'Create a VM':['Microsoft.Compute/virtualMachines/write',0],
  'Delete a VM':['Microsoft.Compute/virtualMachines/delete',0],'View a VM':['Microsoft.Compute/virtualMachines/read',0],
  'Assign a role':['Microsoft.Authorization/roleAssignments/write',0],'Remove a lock':['Microsoft.Authorization/locks/delete',0],
  'Edit an NSG':['Microsoft.Network/networkSecurityGroups/write',0],'Create a storage account':['Microsoft.Storage/storageAccounts/write',0],
  'Delete a storage account':['Microsoft.Storage/storageAccounts/delete',0],'List storage account keys':['Microsoft.Storage/storageAccounts/listkeys/action',0],
  'Read a blob with Entra sign-in':['Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read',1],
  'Upload a blob with Entra sign-in':['Microsoft.Storage/storageAccounts/blobServices/containers/blobs/write',1],
  'Restore a VM backup':['Microsoft.RecoveryServices/vaults/backupFabrics/protectionContainers/protectedItems/recoveryPoints/restore/action',0]
};
function rbMatch(p,a){ return new RegExp('^'+p.split('*').map(x=>x.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$','i').test(a); }
function rbUp(m,scope){ const out=[]; let s=scope; while(s&&out.length<9){ out.push(s); s=(m.scopes[s]||{}).in; } return out; }
// m: {scopes:{name:{in:parent}}, groups:{g:[users]}, assign:[{who,role,at}], deny:[{who,act,at}], locks:[{at,kind}]}
function rbCheck(m,who,action,scope){
  const A=RB_ACTIONS[action]; if(!A) throw new Error('unknown action '+action);
  const [op,data]=A, chain=rbUp(m,scope);
  const me=[who]; let grew=true;
  while(grew){ grew=false; Object.keys(m.groups||{}).forEach(g=>{ if(!me.includes(g)&&m.groups[g].some(x=>me.includes(x))){ me.push(g); grew=true; } }); }
  const den=(m.deny||[]).find(d=>me.includes(d.who)&&chain.includes(d.at)&&d.act===action);
  if(den) return {ok:false,why:'A deny assignment at '+den.at+' blocks it, whatever the roles allow.'};
  const hit=(m.assign||[]).find(x=>{ if(!me.includes(x.who)||!chain.includes(x.at)) return false;
    const r=RB_ROLES[x.role]; if(!r) throw new Error('unknown role '+x.role);
    return data?r.d.some(p=>rbMatch(p,op)):r.a.some(p=>rbMatch(p,op))&&!(r.n||[]).some(p=>rbMatch(p,op)); });
  if(!hit){ const any=(m.assign||[]).filter(x=>me.includes(x.who)&&chain.includes(x.at)).map(x=>x.role+' at '+x.at);
    return {ok:false,why:(any.length?any.join(', ')+' does not include it':'No assignment reaches '+scope)+(data?'. Reading data with an Entra identity needs a data role.':'.')}; }
  if(!data){
    const lk=(m.locks||[]).find(l=>chain.includes(l.at)&&!/^Microsoft\.Authorization/.test(op)&&(l.kind==='ReadOnly'?!/\/read$/.test(op):/\/delete$/.test(op)));
    if(lk) return {ok:false,why:hit.role+' allows it, but the '+lk.kind+' lock at '+lk.at+' stops it.'};
  }
  return {ok:true,why:hit.role+' at '+hit.at+(hit.who!==who?' (through '+hit.who+')':'')+' allows it.'};
}
