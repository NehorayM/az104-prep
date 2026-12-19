// Evaluates the workbook's data parts in a sandbox and dumps them as JSON (read-only use of inbox/workbook).
const fs=require('fs'),vm=require('vm'),path=require('path');
const B=path.join(__dirname,'..','workbook','build');
const files=['p2_domains.js','p2e_1.js','p2e_2.js','p2e_3.js','p2e_4.js','p2e_5.js','p4_data.js','p4b_qs.js','p4e_1.js','p4e_2.js','p4e_3.js','p4e_4.js','p4e_5.js','p4e_6.js','p4f_multi.js','p4g_labs.js','p4h_nums.js','p4i_facts1.js','p4i_facts2.js','p4i_facts3.js','p4i_facts4.js','p4i_facts5.js','p4j_guide1.js','p4j_guide2.js','p4j_guide3.js','p4j_guide4.js'];
let src=files.map(f=>fs.readFileSync(path.join(B,f),'utf8')).join('\n;\n');
src+='\n;globalThis.__OUT={DOMAINS,DOM_EN,TX,QS,QS_EN,CASES,CASES_EN,LABS,LABS_EN,CHECKLIST_EN,STARS,NUMS,FACTS,LG,OKNO_EN,CANNO_EN};';
const ctx={console};vm.createContext(ctx);vm.runInContext(src,ctx);
fs.writeFileSync(path.join(__dirname,'workbook_data.json'),JSON.stringify(ctx.__OUT,null,1));
const o=ctx.__OUT;console.log('QS',o.QS.length,'QS_EN',o.QS_EN.length,'CASES',Object.keys(o.CASES_EN),'LABS_EN',o.LABS_EN.length);
