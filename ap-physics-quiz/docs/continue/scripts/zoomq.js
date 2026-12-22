// node t8/zoomq.js out.png scale file:id ...   like shotq.js, at a higher scale, at phone width, in the app's own fonts
const { chromium } = require('playwright'), fs = require('fs')
;(async () => { const [out, sc, ...ids] = process.argv.slice(2); const F = []
  ids.forEach(a => { const i = a.lastIndexOf(':'), q = JSON.parse(fs.readFileSync(a.slice(0, i))).find(x => x.id === a.slice(i + 1)); ['figures', 'explainFigures'].forEach(k => (q[k] || []).forEach(f => F.push([q.id + ' ' + k, f]))) })
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 600 }, deviceScaleFactor: +sc }); await p.goto('http://127.0.0.1:8766/index.html'); await p.waitForFunction(() => window.Fig); await p.evaluate(() => document.fonts.ready)
  await p.evaluate(F => { document.body.innerHTML = ''; F.forEach(([t, f]) => { const d = document.createElement('div'); d.append(t); d.appendChild(Fig.render(f)); document.body.appendChild(d) }) }, F)
  await p.screenshot({ path: out, fullPage: true }); await b.close() })()
