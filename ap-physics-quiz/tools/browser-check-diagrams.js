// Draws explanation diagrams in a browser and checks how they look: a figure that failed to draw, labels that
// overlap each other or an arrow head, and text that runs outside the drawing. Saves one picture per question.
// Usage: node dgview.js APPDIR FILE.json OUTDIR [--dark] [--width 680]
//   FILE: { "<id>": [figure, ...] } or { "<id>": { "explainFigures": [...] } };  APPDIR holds rich.js, fig.js, diagrams.js, styles.css
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
const [app, file, outDir] = process.argv.slice(2), dark = process.argv.includes('--dark')
const wi = process.argv.indexOf('--width'), width = wi > 0 ? +process.argv[wi + 1] : 680
if (!app || !file || !outDir) { console.error('usage: node dgview.js APPDIR FILE.json OUTDIR [--dark]'); process.exit(2) }
const raw = JSON.parse(fs.readFileSync(file)), figs = {}
Object.keys(raw).forEach(k => { const v = raw[k]; figs[k] = Array.isArray(v) ? v : (v && v.explainFigures) || [] })
fs.mkdirSync(outDir, { recursive: true })
const A = p => 'file://' + path.resolve(app, p)
const html = `<!DOCTYPE html><html${dark ? ' data-theme="dark"' : ''}><head><meta charset="utf-8"><link rel="stylesheet" href="${A('styles.css')}">
<style>body{padding:16px;width:${width}px} .case{margin:0 0 18px;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface)} .case h3{font:600 13px var(--font-ui);margin:0 0 6px}</style></head>
<body><div id="out"></div><script src="${A('rich.js')}"></script><script src="${A('fig.js')}"></script><script src="${A('diagrams.js')}"></script></body></html>`
const tmp = path.join(outDir, '_page.html'); fs.writeFileSync(tmp, html)

;(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: width + 40, height: 900 }, deviceScaleFactor: 1 })
  const errs = []; p.on('pageerror', e => errs.push(e.message))
  await p.goto('file://' + path.resolve(tmp))
  const report = {}
  for (const id of Object.keys(figs)) {
    const res = await p.evaluate(([id, list]) => {
      const out = document.getElementById('out'); out.textContent = ''
      const c = document.createElement('div'); c.className = 'case'; c.id = 'case'
      const h3 = document.createElement('h3'); h3.textContent = id; c.appendChild(h3)
      const row = document.createElement('div'); row.className = 'ex-figs'; c.appendChild(row); out.appendChild(c)
      const probs = []
      list.forEach((f, i) => {
        let node
        try { node = window.Fig.render(f) } catch (e) { probs.push('figure ' + (i + 1) + ': ' + e.message); return }
        row.appendChild(node)
        if (node.classList.contains('fig-fallback')) { probs.push('figure ' + (i + 1) + ' did not draw (check its fields)'); return }
        const svg = node.querySelector('svg'); if (!svg) return
        // boxes in the drawing's own coordinates, with any rotate/translate on the element or its groups applied
        // (getBBox alone ignores them, so a rotated axis title looked as if it ran outside the drawing)
        const inv = svg.getScreenCTM().inverse()
        const box = el => { const b = el.getBBox(), m = inv.multiply(el.getScreenCTM())
          const xs = [], ys = []; [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].forEach(([x, y]) => { xs.push(m.a * x + m.c * y + m.e); ys.push(m.b * x + m.d * y + m.f) })
          const x0 = Math.min(...xs), y0 = Math.min(...ys); return { x: x0, y: y0, width: Math.max(...xs) - x0, height: Math.max(...ys) - y0 } }
        const vb = svg.viewBox.baseVal, texts = [...svg.querySelectorAll('text:not(.dg-halo)')].map(t => ({ t: t.textContent, b: box(t), inShape: !!t.closest('g[transform]') }))
        const heads = [...svg.querySelectorAll('polygon.dg-h')].map(box)
        const shafts = [...svg.querySelectorAll('line.dg-l')].map(l => ['x1', 'y1', 'x2', 'y2'].map(k => +l.getAttribute(k)))
        const onShaft = (a, l) => { const n = Math.max(1, Math.ceil(Math.hypot(l[2] - l[0], l[3] - l[1]) / 2)); for (let k = 0; k <= n; k++) { const x = l[0] + (l[2] - l[0]) * k / n, y = l[1] + (l[3] - l[1]) * k / n; if (x > a.x + 2 && x < a.x + a.width - 2 && y > a.y + 2 && y < a.y + a.height - 2) return true } return false }
        const over = (a, c, m) => a.x + m < c.x + c.width && c.x + m < a.x + a.width && a.y + m < c.y + c.height && c.y + m < a.y + a.height
        for (let x = 0; x < texts.length; x++) {
          const a = texts[x].b
          if (a.x < vb.x - 1 || a.y < vb.y - 1 || a.x + a.width > vb.x + vb.width + 1 || a.y + a.height > vb.y + vb.height + 1) probs.push('figure ' + (i + 1) + ': "' + texts[x].t + '" runs outside the drawing')
          for (let y = x + 1; y < texts.length; y++) if (over(a, texts[y].b, 1.5)) probs.push('figure ' + (i + 1) + ': labels "' + texts[x].t + '" and "' + texts[y].t + '" overlap')
          heads.forEach(hb => { if (over(a, hb, 1.5)) probs.push('figure ' + (i + 1) + ': label "' + texts[x].t + '" covers an arrow head') })
          if (!texts[x].inShape && shafts.some(l => onShaft(a, l))) probs.push('figure ' + (i + 1) + ': label "' + texts[x].t + '" sits on an arrow')
        }
        const r = node.getBoundingClientRect()
        if (r.width < 60 || r.height < 40) probs.push('figure ' + (i + 1) + ': drawn very small (' + Math.round(r.width) + '×' + Math.round(r.height) + ' px)')
      })
      return probs
    }, [id, figs[id]])
    const safe = id.replace(/[^a-z0-9._-]+/gi, '_')
    await (await p.$('#case')).screenshot({ path: path.join(outDir, safe + (dark ? '.dark' : '') + '.png') })
    if (res.length) report[id] = res
  }
  fs.unlinkSync(tmp)
  Object.keys(report).forEach(id => report[id].forEach(e => console.log('LOOK ' + id + ' ' + e)))
  errs.forEach(e => console.log('ERROR ' + e))
  console.log(Object.keys(figs).length + ' questions drawn, ' + Object.keys(report).length + ' with layout problems; pictures in ' + outDir)
  await b.close()
  process.exit(Object.keys(report).length || errs.length ? 1 : 0)
})()
