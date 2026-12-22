// compares every force diagram in the bank and the lessons: live copy (8766) against the changed copy (8769); pictures of the changed ones
const { chromium } = require('playwright'), fs = require('fs'), R = '/home/user/storage/ap-physics-quiz/data/'
;(async () => { const F = []
  const walk = (o, id) => { if (!o || typeof o !== 'object') return; if (o.type === 'fbd') F.push([id, o]); if (Array.isArray(o)) o.forEach(x => walk(x, id)); else Object.keys(o).forEach(k => walk(o[k], o.id && k !== 'figures' ? o.id : id)) }
  ;['mcq', 'frq'].forEach(n => walk(JSON.parse(fs.readFileSync(R + n + '.json')), n))
  fs.readdirSync(R + 'lessons').filter(f => /^\d/.test(f)).forEach(f => walk(JSON.parse(fs.readFileSync(R + 'lessons/' + f)), 'lesson ' + f.slice(0, 3)))
  const b = await chromium.launch(), out = []
  for (const port of [8766, 8769]) { const p = await b.newPage(); await p.goto('http://127.0.0.1:' + port + '/index.html'); await p.waitForFunction(() => window.Fig)
    out.push(await p.evaluate(F => F.map(([id, s]) => { const v = Fig.render(s).querySelector('svg'); return [v.outerHTML, +v.getAttribute('viewBox').split(' ')[2]] }), F)) }
  const ch = F.map((f, i) => i).filter(i => out[0][i][0] !== out[1][i][0])
  console.log(F.length, 'force diagrams; changed', ch.length, '; still wider than 400:', out[1].filter(o => o[1] > 400).length)
  ch.forEach(i => console.log(F[i][0], out[0][i][1], '->', out[1][i][1]))
  const p = await b.newPage({ viewport: { width: 1240, height: 600 }, deviceScaleFactor: 1.6 }); await p.goto('http://127.0.0.1:8769/index.html'); await p.waitForFunction(() => window.Fig)
  await p.evaluate(L => { document.body.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px;background:#fff"></div>'; const c = document.body.firstChild
    L.forEach(([id, s, old]) => { const a = document.createElement('div'); a.innerHTML = '<small>' + id + ' before</small><figure class="fig fig-dg fig-fbd">' + old + '</figure>'; c.appendChild(a); const d = document.createElement('div'); d.innerHTML = '<small>' + id + ' after</small>'; d.appendChild(Fig.render(s)); c.appendChild(d) }) }, ch.filter(i => !process.argv[2] || process.argv[2].split(',').includes(F[i][0])).map(i => [F[i][0], F[i][1], out[0][i][0]]))
  await p.screenshot({ path: __dirname + '/../t9/eye/fbdcmp.png', fullPage: true }); await b.close() })()
