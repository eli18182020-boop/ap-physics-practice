// do words and numbers in graphs run into each other or stick out? node t8/overlap.js BASE widths
const { chromium } = require('playwright')
;(async () => {
  const base = process.argv[2], widths = (process.argv[3] || '360,768').split(',').map(Number), b = await chromium.launch()
  const idx = await (await fetch(base.replace('index.html', 'data/lessons/index.json'))).json(), jobs = []
  widths.forEach(w => idx.lessons.forEach(l => jobs.push([w, l.topic])))
  let next = 0, n = 0; const bad = []
  async function lane() {
    const c = await b.newContext({ viewport: { width: 800, height: 900 } }), p = await c.newPage(), errs = []
    p.on('pageerror', e => errs.push(e.message))
    while (next < jobs.length) {
      const [w, id] = jobs[next++]
      await p.setViewportSize({ width: w, height: 900 }); await p.goto(base + '#learn-' + id); await p.waitForSelector('.lesson .lx-sec', { timeout: 20000 })
      await p.waitForFunction(id => (document.querySelector('.lesson .eyebrow') || {}).textContent.includes(id), id)
      await p.$$eval('.lesson details', d => d.forEach(n => { n.open = true }))
      for (const t of await p.$$('.lesson button:has-text("Show every step"), .lesson button:has-text("Show the whole solution"), .lesson button:has-text("Show the setup"), .lesson button:has-text("Show answer")')) await t.click().catch(() => {})
      await p.waitForTimeout(200)
      const r = await p.$$eval('.lesson svg.fg:not(.dg)', s => s.filter(x => x.getBoundingClientRect().width > 0).map(x => {
        const R = x.getBoundingClientRect(), T = [...x.querySelectorAll('text:not(.dg-halo)')].filter(t => t.textContent.trim()).map(t => ({ t: t.textContent, r: t.getBoundingClientRect() })), out = []
        T.forEach((a, i) => {
          if (a.r.left < R.left - 4 || a.r.right > R.right + 6 || a.r.top < R.top - 4 || a.r.bottom > R.bottom + 4) out.push('sticks out: ' + a.t)
          T.slice(i + 1).forEach(c => { const ox = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), oy = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top); if (ox > 1.5 && oy > 4) out.push('overlap: ' + a.t + ' / ' + c.t) })
        })
        return out
      }))
      n += r.length; r.forEach((o, i) => { if (o.length) bad.push(w + 'px ' + id + ' graph ' + (i + 1) + ': ' + o.slice(0, 3).join('; ')) })
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) bad.push(w + 'px ' + id + ' page scrolls sideways')
    }
    errs.forEach(e => bad.push('ERROR ' + e))
  }
  await Promise.all([0, 1, 2, 3].map(lane)); await b.close()
  console.log(n + ' graphs looked at, ' + bad.length + ' with a problem'); bad.slice(0, 40).forEach(x => console.log(x))
})()
