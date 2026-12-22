const { chromium } = require('playwright')
const SH = (process.env.SHOTS || require('os').tmpdir()) + '/'
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } })
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', e => errs.push('pageerror: ' + e.message))
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
  const base = (process.env.BASE || 'http://127.0.0.1:8766/index.html')
  await p.goto(base + '#quiz'); await p.waitForTimeout(600)
  // study mode class-style test on unit 1
  await p.click('.seg-b:has-text("Study mode")'); await p.waitForTimeout(200)
  await p.click('.seg-b:has-text("Unit 1")'); await p.waitForTimeout(200)
  // CARD=unit takes a whole Unit test; without it, the Class-style test. The card is found by its name, so new cards don't matter.
  const unit = process.env.CARD === 'unit', N = unit ? 15 : 10
  await p.locator('article.preset', { has: p.locator('h2,h3', { hasText: unit ? 'Unit test' : 'Class-style test' }) }).locator('button:has-text("Start")').click(); await p.waitForTimeout(400)
  console.log('intro h1:', await p.$eval('h1', e => e.textContent))
  await p.click('button:has-text("Begin")'); await p.waitForTimeout(400)
  let multiSeen = false, colsSeen = false, threeSeen = false, figSeen = false
  for (let i = 0; i < N; i++) {
    const info = await p.evaluate(() => ({ multi: !!document.querySelector('.choices.multi'), cols: !!document.querySelector('.with-cells'), n: document.querySelectorAll('.choice').length, figs: document.querySelectorAll('.choice .fig-svg, .q-stem ~ .figs .fig-svg').length }))
    if (info.multi) { multiSeen = true; await p.click('.choice[data-pos="0"]'); await p.click('.choice[data-pos="1"]'); await p.screenshot({ path: SH + 'multi-pick.png' }) }
    else await p.click('.choice[data-pos="0"]')
    if (info.cols && !colsSeen) { colsSeen = true }
    if (info.n === 3) threeSeen = true
    if (info.figs) figSeen = true
    await p.click('button:has-text("Check answer")'); await p.waitForTimeout(250)
    if (info.multi && !p._m) { p._m = 1; await p.screenshot({ path: SH + 'multi-explain.png', fullPage: true }) }
    if (info.cols && !p._c) { p._c = 1; await p.screenshot({ path: SH + 'cols-explain.png', fullPage: true }) }
    const nextLabel = i < N - 1 ? 'Next' : 'Review'
    await p.click('.exam-foot-in button:has-text("' + nextLabel + '")'); await p.waitForTimeout(250)
  }
  console.log({ multiSeen, colsSeen, threeSeen, figSeen })
  console.log('after mc h1:', await p.$eval('h1', e => e.textContent))
  await p.click('button:has-text("Submit")'); await p.waitForTimeout(400)
  const h1 = await p.$eval('h1', e => e.textContent).catch(() => '')
  console.log('frq stage h1:', h1)
  if (/Free response/.test(h1)) { await p.click('button:has-text("Begin free response")'); await p.waitForTimeout(400) }
  // draw on a pad if any
  const pad = await p.$('svg.pad')
  console.log('pads:', (await p.$$('svg.pad')).length)
  if (pad) {
    await pad.scrollIntoViewIfNeeded(); const bb = await pad.boundingBox()
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width / 2 + 60, bb.y + bb.height / 2 - 40, { steps: 6 }); await p.mouse.up()
    console.log('strokes drawn:', await p.$$eval('.pad-ink polyline', l => l.length))
  }
  await p.fill('textarea', 'Using Newton second law, a = F/m. Test answer.')
  await p.screenshot({ path: SH + 'frq-write.png', fullPage: false })
  await p.click('button:has-text("Finish and score")'); await p.waitForTimeout(400)
  console.log('score h1:', await p.$eval('h1', e => e.textContent))
  await p.screenshot({ path: SH + 'frq-score.png', fullPage: true })
  const cb = await p.$$('.rubric input[type=checkbox]'); if (cb[0]) await cb[0].check()
  await p.click('button:has-text("See my results")').catch(e => console.log('no finish btn', e.message))
  await p.waitForTimeout(600)
  console.log('review h1:', await p.$eval('h1', e => e.textContent), '| hash', await p.evaluate(() => location.hash))
  await p.screenshot({ path: SH + 'review.png', fullPage: true })
  await p.goto(base + '#results'); await p.waitForTimeout(500)
  await p.screenshot({ path: SH + 'results-after.png', fullPage: true })
  console.log(errs.join('\n') || 'no errors')
  await b.close()
})()
