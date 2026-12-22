// which graph labels moved between two versions of fig.js? node t8/labeldiff.js BASE OLD_FIG_JS
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
const D = path.join(__dirname, '../phys/data'), figs = []
const walk = (o, id) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(x => walk(x, id)); if (o.id && typeof o.id === 'string') id = o.id; if (o.type === 'xy' && o.marks && o.marks.length) figs.push([id, o]); Object.keys(o).forEach(k => walk(o[k], id)) }
walk(JSON.parse(fs.readFileSync(D + '/mcq.json')), 'mcq'); walk(JSON.parse(fs.readFileSync(D + '/frq.json')), 'frq')
fs.readdirSync(D + '/lessons').filter(f => /^\d/.test(f)).forEach(f => walk(JSON.parse(fs.readFileSync(D + '/lessons/' + f)), f))
;(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 760, height: 900 } })
  await p.goto(process.argv[2]); await p.waitForFunction(() => window.Fig)
  const run = () => p.evaluate(F => F.map(([id, f]) => { let n; try { n = Fig.render(f) } catch (e) { return 'ERR ' + e.message } document.body.appendChild(n); const r = [...n.querySelectorAll('text.fg-tp')].map(t => t.textContent + '@' + t.getAttribute('x') + ',' + t.getAttribute('y')); n.remove(); return r }), figs)
  const now = await run(); await p.addScriptTag({ content: fs.readFileSync(process.argv[3], 'utf8') }); const old = await run()
  let moved = 0; figs.forEach(([id], i) => { if (JSON.stringify(now[i]) !== JSON.stringify(old[i])) { moved++; console.log(id, 'was', old[i].filter((x, k) => x !== now[i][k]), 'now', now[i].filter((x, k) => x !== old[i][k])) } })
  console.log(figs.length + ' graphs with labels, ' + moved + ' changed'); await b.close() })()
