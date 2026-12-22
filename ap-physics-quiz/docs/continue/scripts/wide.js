// what sticks out sideways on a phone in a topic's practice? node t8/wide.js 5.5
const { chromium } = require('playwright')
;(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } }); await p.goto('http://127.0.0.1:8766/index.html'); await p.waitForFunction(() => window.App && App.S && App.S.state)
  const t = process.argv[2]
  await p.evaluate(t => { const ids = Object.keys(Engine.bank().q).filter(id => Engine.bank().q[id].topic === t && /^p/.test(id)).slice(0, 2); App.S.session = null; App.start({ kind: 'retry', title: 'Preview', ids, mode: 'study', timed: false }) }, t); await p.waitForTimeout(500)
  const begin = p.locator('button:has-text("Begin")'); if (await begin.count()) { await begin.first().click(); await p.waitForTimeout(300) }
  await p.locator('.choice').first().click(); const chk = p.locator('button:has-text("Check")'); if (await chk.count()) { await chk.first().click(); await p.waitForTimeout(200) }
  console.log(await p.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > W + 1).slice(0, 12).map(e => e.tagName + '.' + e.className + ' right=' + Math.round(e.getBoundingClientRect().right) + ' ' + e.textContent.slice(0, 70)).join('\n') || 'none' }))
  await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: __dirname + '/out/wide.png' }); await b.close() })()
