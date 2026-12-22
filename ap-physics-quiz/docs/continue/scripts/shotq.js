// node t8/shotq.js out.png t6/5.2/mcq.json:p52k ...   photographs every drawing of the named questions from their files
const { chromium } = require('playwright'), fs = require('fs')
;(async () => { const [out, ...ids] = process.argv.slice(2); const F = []
  ids.forEach(a => { const i = a.lastIndexOf(':'), q = JSON.parse(fs.readFileSync(a.slice(0, i))).find(x => x.id === a.slice(i + 1)); ['figures', 'explainFigures'].forEach(k => (q[k] || []).forEach(f => F.push([q.id + ' ' + k, f]))) })
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 860, height: 600 } }); await p.goto('http://127.0.0.1:8766/index.html'); await p.waitForFunction(() => window.Fig)
  await p.evaluate(F => { document.body.innerHTML = '<div style="columns:2;padding:12px"></div>'; const c = document.body.firstChild; F.forEach(([t, f]) => { const d = document.createElement('div'); d.style = 'break-inside:avoid;margin-bottom:14px;width:400px'; d.append(t); d.appendChild(Fig.render(f)); c.appendChild(d) }) }, F)
  await p.screenshot({ path: out, fullPage: true }); await b.close() })()
