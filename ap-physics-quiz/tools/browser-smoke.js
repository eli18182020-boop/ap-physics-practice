const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } })
  const errs = []
  p.on('pageerror', e => errs.push('pageerror: ' + e.message))
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
  const base = (process.env.BASE || 'http://127.0.0.1:8766/index.html')
  const out = process.env.SHOTS || require('os').tmpdir()
  for (const r of ['quiz', 'build', 'adaptive', 'diagrams', 'frq', 'study', 'formulas', 'ask', 'format', 'results']) {
    await p.goto(base + '#' + r); await p.waitForTimeout(700)
    const h1 = await p.$eval('h1', e => e.textContent).catch(() => 'NO H1')
    const cur = await p.$eval('.top-nav a[aria-current="page"]', e => e.textContent).catch(() => 'none')
    console.log(r, '->', h1, '| tab:', cur)
    await p.screenshot({ path: out + '/' + r + '.png', fullPage: false })
  }
  console.log(errs.join('\n') || 'no errors')
  await b.close()
})()
