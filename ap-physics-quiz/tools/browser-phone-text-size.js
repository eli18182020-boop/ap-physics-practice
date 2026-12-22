// how small does figure text get on a phone? node t8/phonetext.js BASE [width] [ids]
const { chromium } = require('playwright')
;(async () => {
  const base = process.argv[2] || 'http://127.0.0.1:8766/index.html', width = +(process.argv[3] || 390)
  const b = await chromium.launch(), idx = await (await fetch(base.replace('index.html', 'data/lessons/index.json'))).json()
  const all = (Array.isArray(idx) ? idx : idx.ready || idx.lessons || []).map(x => x.topic || x.id || x).filter(x => !process.argv[4] || process.argv[4].split(',').includes(x))
  let next = 0; const rows = []
  async function lane() {
    const c = await b.newContext({ viewport: { width, height: 844 } }), p = await c.newPage()
    while (next < all.length) {
      const id = all[next++]
      await p.goto(base + '#learn-' + id); await p.waitForSelector('.lesson .lx-sec', { timeout: 20000 })
      await p.$$eval('.lesson details', d => d.forEach(n => { n.open = true }))
      for (const t of await p.$$('.lesson button:has-text("Show every step"), .lesson button:has-text("Show the whole solution"), .lesson button:has-text("Show the setup"), .lesson button:has-text("Show answer")')) await t.click().catch(() => {})
      await p.waitForTimeout(250)
      rows.push(...(await p.$$eval('.lesson svg', (s, id) => s.filter(x => x.viewBox && x.viewBox.baseVal && x.viewBox.baseVal.width > 60 && x.getBoundingClientRect().width > 0).map(x => {
        const k = x.getBoundingClientRect().width / x.viewBox.baseVal.width, f = [...x.querySelectorAll('text:not(.dg-halo)')].filter(t => t.textContent.trim()).map(t => parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize) * k)
        const h = x.closest('.demo, .lx-demo') ? 'demo' : (x.closest('figure') || {}).className || ''
        return { id, cls: x.getAttribute('class'), kind: h, vb: Math.round(x.viewBox.baseVal.width), w: Math.round(x.getBoundingClientRect().width), k: +k.toFixed(2), min: f.length ? +Math.min(...f).toFixed(1) : 99 }
      }), id)))
    }
  }
  await Promise.all([0, 1, 2, 3].map(lane)); await b.close()
  const g = {}
  rows.forEach(r => { const k = r.cls + ' | ' + r.kind; (g[k] = g[k] || []).push(r) })
  console.log(rows.length + ' figures at ' + width + ' px wide')
  Object.keys(g).forEach(k => { const a = g[k].map(r => r.min).sort((x, y) => x - y); console.log(k.padEnd(48), 'n=' + a.length, 'smallest', a[0], 'middle', a[a.length >> 1], 'under 9px:', a.filter(x => x < 9).length, 'under 7.5px:', a.filter(x => x < 7.5).length) })
  rows.filter(r => r.min < 8).sort((a, b) => a.min - b.min).slice(0, 14).forEach(r => console.log(JSON.stringify(r)))
  const over = rows.filter(r => r.w > width); console.log('wider than the screen:', over.length)
})()
