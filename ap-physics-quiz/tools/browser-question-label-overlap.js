// do words and numbers run into each other in the graphs of the practice and free-response questions? node t8/overlapq.js BASE [widths] [dg]
// add dg to look at the drawings too
const { chromium } = require('playwright')
;(async () => {
  const base = process.argv[2], widths = (process.argv[3] || '316,640').split(',').map(Number), all = process.argv[4] === 'dg', b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 900 } })
  await p.goto(base); await p.waitForFunction(() => window.Fig && window.Engine)
  const get = f => p.evaluate(async f => (await fetch('data/' + f)).json(), f), m = await get('mcq.json'), fr = await get('frq.json'), F = []
  const walk = (o, id) => { if (Array.isArray(o)) o.forEach(x => walk(x, id)); else if (o && typeof o === 'object') { if (typeof o.type === 'string' && (o.type === 'xy' || (all && o.alt))) F.push([id, o]); else Object.values(o).forEach(x => walk(x, id)) } }
  ;(m.questions || m).forEach(q => walk(q, q.id)); (fr.questions || fr).forEach(q => walk(q, q.id))
  let n = 0; const bad = []
  for (const w of widths) {
    const r = await p.evaluate(([F, w, all]) => {
      document.body.innerHTML = ''; return F.map(([id, f]) => {
        const d = document.createElement('div'); d.style.width = w + 'px'; let el; try { el = Fig.render(f) } catch (e) { return [id, 0, ['ERROR ' + e.message]] } d.appendChild(el); document.body.appendChild(d)
        const out = []; let n = 0
        d.querySelectorAll(all ? 'svg.fg' : 'svg.fg:not(.dg)').forEach(x => { n++
          const R = x.getBoundingClientRect(), T = [...x.querySelectorAll('text:not(.dg-halo)')].filter(t => t.textContent.trim()).map(t => ({ t: t.textContent, r: t.getBoundingClientRect() }))
          T.forEach((a, i) => { if (a.r.left < R.left - 4 || a.r.right > R.right + 6 || a.r.top < R.top - 4 || a.r.bottom > R.bottom + 4) out.push('sticks out: ' + a.t)
            T.slice(i + 1).forEach(c => { const ox = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), oy = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top); if (ox > 1.5 && oy > 4) out.push('overlap: ' + a.t + ' / ' + c.t) }) }) })
        d.remove(); return [id, n, out] }) }, [F, w, all])
    r.forEach(([id, k, o]) => { n += k; if (o.length) bad.push(w + 'px ' + id + ': ' + o.slice(0, 3).join('; ')) })
  }
  await b.close(); console.log(n + ' graphs looked at, ' + bad.length + ' with a problem'); bad.slice(0, 60).forEach(x => console.log(x))
})()
