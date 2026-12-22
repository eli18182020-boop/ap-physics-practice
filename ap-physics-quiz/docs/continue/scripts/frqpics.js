const { chromium } = require('playwright'), fs = require('fs')
;(async () => { const M = JSON.parse(fs.readFileSync(__dirname + '/../phys/data/mcq.json')); const out = []
  const walk = (o) => { if (!o || typeof o !== 'object') return; if (o.type === 'xy' && o.marks && o.marks.length) out.push(o); Object.values(o).forEach(walk) }
  M.filter(q => ['p54f', 'p51h'].includes(q.id)).forEach(walk)
  const F = JSON.parse(fs.readFileSync(__dirname + '/../phys/data/frq.json')).filter(q => q.unit === +process.argv[2])
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 420, height: 900 } }); await p.goto('http://127.0.0.1:8766/index.html'); await p.waitForFunction(() => window.Fig)
  await p.evaluate(F => { document.body.innerHTML = ''; F.forEach(f => document.body.appendChild(Fig.render(f))) }, out)
  await p.screenshot({ path: __dirname + '/out/two.png', fullPage: true })
  const p2 = await b.newPage({ viewport: { width: 1300, height: 900 } }); await p2.goto('http://127.0.0.1:8766/index.html'); await p2.waitForFunction(() => window.Fig)
  await p2.evaluate(F => { document.body.innerHTML = '<div style="columns:3;padding:12px"></div>'; const c = document.body.firstChild; F.forEach(q => [[q.id, q.figures]].concat(q.parts.flatMap(x => [[q.id + x.label + ' prompt', x.figures], [q.id + x.label + ' model', x.modelFigures]])).forEach(([t, fs]) => (fs || []).forEach(f => { const d = document.createElement('div'); d.style = 'break-inside:avoid;margin-bottom:14px;width:380px'; d.append(t); d.appendChild(Fig.render(f)); c.appendChild(d) }))) }, F)
  await p2.screenshot({ path: __dirname + '/out/frq' + process.argv[2] + '.png', fullPage: true }); await b.close() })()
