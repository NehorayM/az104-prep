// Runs Skyforge's QA_BANK with every check guarded, so one that throws is reported and the rest still run.
// Usage (in a page with ?test=1):  await QA_EACH('/qa_bank.js')
window.QA_EACH=async function(url){
  let txt=await (await fetch(url+'?'+Date.now())).text();
  const at=txt.indexOf('window.QA_BANK=async function(opts){');
  const end=txt.indexOf("console.log('QA_BANK ready");
  let body=txt.slice(at,end);
  body=body.replace(/(^|[\s;{}])(?:await\s+)?([A-Za-z][A-Za-z0-9_]*)\(([^()]*)\);/g,(m,pre,fn,args)=>
    (/^(if|return|ok|eq)$/.test(fn)?m:pre+"await __g(()=>"+fn+"("+args+"),'"+fn+"');"));
  body=body.replace('window.QA_BANK=async function(opts){',
    "window.QA_BANK=async function(opts){ const __g=async(f,n)=>{ try{ await f(); }catch(e){ fails.push('THREW in '+n+': '+(e&&e.message)); } };");
  txt=txt.slice(0,at)+body+txt.slice(end);
  new Function(txt); (0,eval)(txt);
  return 'loaded';
};
