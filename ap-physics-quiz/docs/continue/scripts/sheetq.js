// node t8/sheetq.js 5.4 5.5 ...   one picture per topic of every drawing, straight from t6/TOPIC/mcq.json (never out of date) -> t9/eye/q5.4.png
const { chromium } = require('playwright'), fs = require('fs')
;(async () => { const b = await chromium.launch(); await Promise.all(process.argv.slice(2).map(async t => {
  const Q = JSON.parse(fs.readFileSync(__dirname + '/../t6/' + t + '/mcq.json')).map(q => [q.id, (q.figures || []).map(f => ['question', f]).concat((q.explainFigures || []).map(f => ['picture it', f]))])
  const p = await b.newPage({ viewport: { width: 1640, height: 600 } }); await p.goto('http://127.0.0.1:8766/index.html'); await p.waitForFunction(() => window.Fig)
  await p.evaluate(Q => { document.body.innerHTML = '<div style="columns:4;column-gap:12px;padding:8px;background:#fff"></div>'; const c = document.body.firstChild
    Q.forEach(([id, F]) => F.forEach(([k, f], i) => { const d = document.createElement('div'); d.style = 'break-inside:avoid;margin-bottom:10px;width:390px;font-size:13px;' + (i ? '' : 'border-top:3px solid #888'); const h = document.createElement('b'); h.textContent = id + ' ' + k; d.append(h); d.appendChild(Fig.render(f)); c.appendChild(d) })) }, Q)
  await p.screenshot({ path: __dirname + '/../t9/eye/q' + t + '.png', fullPage: true }); console.log(t, Q.length) })); await b.close() })()
