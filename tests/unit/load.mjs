// Loads the pure engine modules into one scope, the way the page does.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import {fileURLToPath} from 'node:url';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const files=fs.readdirSync(ROOT+'/engine/src').filter(f=>['scoring.js','readiness.js','cond.js','net.js','rbac.js','cmd.js','kql.js'].includes(f));
const src=files.map(f=>fs.readFileSync(ROOT+'/engine/src/'+f,'utf8')).join('\n');
const names=[...src.matchAll(/^(?:function|const|class)\s+([A-Za-z_]\w*)/gm)].map(m=>m[1]);
export const E=vm.runInThisContext('(()=>{'+src+'\nreturn {'+names.join(',')+'};})()');
export const readJson=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
