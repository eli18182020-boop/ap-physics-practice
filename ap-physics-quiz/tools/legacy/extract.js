// Dumps the old single-file page's question data to old.json. node extract.js <old-index.html>
// The old page is in git history: git show 5386492:ap-physics-quiz/index.html > old-index.html
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+path.resolve(process.argv[2]||'old-index.html')+'#quiz');await p.waitForTimeout(300);
const d=await p.evaluate(()=>{
  const keys={};ALLQ.forEach(q=>Object.keys(q).forEach(k=>keys[k]=(keys[k]||0)+1));
  const clean=o=>JSON.parse(JSON.stringify(o));
  return {keys,Q:clean(Q.map(q=>q.id)),ALLQ:clean(ALLQ),STIMS:clean(STIMS),FRQS:clean(FRQS),TOP:clean(TOPICS),fkeys:Object.keys(FRQS[0]),pkeys:Object.keys(FRQS[0].parts[0]),tasks:typeof TASKS!=='undefined'?TASKS.length:0}});
fs.writeFileSync('old.json',JSON.stringify(d));console.log(JSON.stringify(d.keys),d.fkeys,d.pkeys,d.tasks,d.ALLQ.length,d.FRQS.map(f=>f.id+':'+f.type+':'+f.pts+':'+f.parts.length).join(' '));
await b.close()})();
