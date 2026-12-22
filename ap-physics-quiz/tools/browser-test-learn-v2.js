// Browser test for the Learn tab's new parts: derivations, setups, demonstrations, Test yourself cards, the recap page,
// progress tracking, spaced review sessions. Serves lesson 1.2 with a test section added (t7/fixture-1.2.json).
// Usage (local server running): node tools/browser-test-learn-v2.js   (BASE sets the address)
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
const fixture = fs.readFileSync([path.join(__dirname, 'fixtures/lesson-1.2-v2.json'), path.join(__dirname, '../t7/fixture-1.2.json')].find(f => fs.existsSync(f)), 'utf8')
let pass = 0, fail = 0
function ok(c, m, x) { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x).slice(0, 300) : '')) } }
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } })
  await ctx.route('**/data/lessons/1.2.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: fixture }))
  const p = await ctx.newPage(), errs = []
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await p.goto(base + '#learn-1.2'); await p.waitForSelector('.lx-derive')
  // derivation
  const der = p.locator('.lx-derive').first()
  ok(await p.locator('.lx-derive').count() === 1, 'one derivation drawn')
  ok(await der.locator('.lx-dres').isHidden(), 'result hidden before the steps')
  await der.locator('button:has-text("Show the first step")').click()
  ok(await der.locator('.lx-step').count() === 1, 'first step shown')
  await der.locator('button:has-text("Show every step")').click()
  ok(await der.locator('.lx-step').count() === 3 && await der.locator('.lx-dres').isVisible(), 'every step and the result shown')
  ok(await der.locator('.lx-sym').count() === 3 && await der.locator('.chip:has-text("On the equation sheet")').count() === 1, 'symbols and sheet chip')
  ok(await der.locator('figure').count() === 1, 'a step figure drawn')
  // setups
  const set = p.locator('.lx-setups-box')
  ok(await set.locator('.lx-setup').count() === 4, 'four setups')
  ok(await set.locator('.lx-setup-ans').first().isHidden(), 'setup hidden at first')
  await set.locator('.lx-setup').nth(1).locator('button:has-text("Show the setup")').click()
  ok(await set.locator('.lx-setup').nth(1).locator('.lx-setup-ans').isVisible() && await set.locator('.lx-setup').nth(1).locator('.lx-eq-f').count() === 2, 'setup revealed')
  // demonstration
  const dm = p.locator('.lx-demo')
  ok(await dm.locator('input[type=range]').count() === 3, 'three sliders')
  const val = async (i) => (await dm.locator('.lx-demo-val dd').nth(i).textContent()).trim()
  ok(await val(0) === '6.0 m/s' && await val(1) === '0.0 m', 'readouts at the start', [await val(0), await val(1)])
  ok(await val(2) === '3.00 s', 'turnaround time', await val(2))
  ok(await dm.locator('figure').count() === 3, 'two graphs and a table')
  const path0 = await dm.locator('figure').first().locator('path.fg-line').first().getAttribute('d')
  await dm.locator('input[type=range]').nth(1).evaluate(e => { e.value = '2'; e.dispatchEvent(new Event('input', { bubbles: true })) })
  await p.waitForTimeout(150)
  const path1 = await dm.locator('figure').first().locator('path.fg-line').first().getAttribute('d')
  ok(path0 !== path1, 'graph redraws when a slider moves')
  ok(await val(2) === '—', 'no turnaround when a and v0 have the same sign', await val(2))
  ok((await dm.locator('output').nth(1).textContent()).trim() === '2.0 m/s²', 'slider value shown')
  await dm.locator('button:has-text("Play")').click()
  await p.waitForTimeout(1200)
  const tNow = parseFloat((await dm.locator('output').nth(2).textContent()).replace('\u2212', '-'))
  ok(tNow > 0.5, 'play runs the clock', tNow)
  await p.waitForTimeout(2500)
  const cells = await dm.locator('table td').allTextContents()
  ok(cells[0] === '6.0' && cells[1] === '18.0' && cells[2] === '72.0', 'table follows the sliders at the end of play', cells)
  await dm.locator('button:has-text("Reset")').click(); await p.waitForTimeout(100)
  ok(await val(0) === '6.0 m/s', 'reset')
  // Test yourself
  ok(await p.locator('#lx-recall .lx-rc').count() === 8, 'eight recall cards')
  await p.locator('#lx-recall .lx-rc').first().locator('button').click()
  ok(await p.locator('#lx-recall .lx-recall-a').first().isVisible(), 'recall answer opens')
  // sections read are recorded
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(400)
  for (let i = 0, n = await p.locator('.lx-sec[data-si]').count(); i < n; i++) { await p.locator('.lx-sec[data-si]').nth(i).evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(120) }
  await p.waitForTimeout(300)
  const seen = await p.evaluate(() => Object.keys((App.S.state.learn['1.2'] || {}).s || {}).length)
  ok(seen >= 6, 'sections read recorded', seen)
  // finish -> learned, review due tomorrow
  await p.locator('button:has-text("Mark this lesson as finished")').click(); await p.waitForTimeout(300)
  const inf = await p.evaluate(() => { const x = App.Progress.topic('1.2'); return { s: x.status, due: x.due - App.Progress.today(), now: x.dueNow } })
  ok(inf.s === 'learned' && inf.due === 1 && !inf.now, 'finished lesson is learned, first review tomorrow', inf)
  // recap
  await p.goto(base + '#recap-1.2'); await p.waitForSelector('.recap')
  ok(await p.locator('#rc-eq').count() === 1 && await p.locator('.rc-eq').count() >= 2, 'recap lists the equations', await p.locator('.rc-eq').count())
  ok(await p.locator('.recap .lx-setup-ans:visible').count() === 4, 'recap shows every setup open')
  ok(await p.locator('.recap .lx-rc').count() === 8, 'recap has the recall cards')
  await p.locator('.rc-eq details summary').first().click()
  ok(await p.locator('.rc-eq details .lx-step').first().isVisible(), 'derivation opens in the recap')
  await p.locator('.rc-jump').first().click(); await p.waitForSelector('.lx-derive'); await p.waitForTimeout(300)
  const top = await p.evaluate(() => { const n = document.querySelector('.lx-sec[data-si]:last-of-type'); return Math.round(document.getElementById('lx-sec-7').getBoundingClientRect().top) })
  ok(top > -10 && top < 130, 'recap link jumps to the section', top)
  // progress page
  await p.goto(base + '#progress'); await p.waitForSelector('.pg-unit')
  ok(await p.locator('.pg-unit').count() === 8, 'eight units on My progress')
  const row = await p.locator('.pg-row', { hasText: '1.2 ' }).first().textContent()
  ok(/Finished/.test(row) && /Learned/.test(row) && /First review tomorrow/.test(row), 'topic row shows lesson, status and review', row)
  ok(await p.locator('.learn-tabs a[aria-current="page"]').textContent() === 'My progress', 'sub-tabs mark the page')
  // a due review, run through a session
  await p.evaluate(() => { const L = App.S.state.learn['1.2']; L.d = Date.now() - 3 * 86400000; App.saveState() })
  await p.goto(base + '#reviews'); await p.waitForSelector('.learn-sum')
  ok(/due for review/.test(await p.locator('.learn-sum b').textContent()), 'review page shows topics due')
  await p.locator('button:has-text("Start review")').click(); await p.waitForTimeout(200)
  let guard = 0, kinds = []
  while (guard++ < 40) {
    await p.waitForTimeout(150)
    if (await p.locator('.rv-result').count()) {
      const r = await p.locator('.rv-result').textContent(); kinds.push('result')
      await p.locator('.rv-result button').last().click(); continue
    }
    if (await p.locator('h1:has-text("Review done")').count()) break
    if (await p.locator('button:has-text("Show the answer")').count()) { kinds.push('recall'); await p.click('button:has-text("Show the answer")'); await p.click('button:has-text("I knew it")'); continue }
    if (await p.locator('.rv-item .lx-choice').count()) { kinds.push('check'); await p.locator('.rv-item .lx-choice').first().click(); await p.click('.rv-item button:not(.choice):has-text("Next")'); continue }
    if (await p.locator('.rv-item .choice').count()) { kinds.push('bank'); await p.locator('.rv-item .choice').first().click(); await p.click('button:has-text("Check answer")'); await p.waitForTimeout(100); await p.click('.rv-item button:not(.choice):has-text("Next")'); continue }
    if (await p.locator('button:has-text("I have read it")').count()) { kinds.push('note'); await p.click('button:has-text("I have read it")'); continue }
    if (await p.locator('.page.loading').count()) continue
    kinds.push('?'); break
  }
  ok(kinds.includes('recall') && kinds.includes('check') && kinds.includes('bank'), 'a review asks recall, a quick check and a practice question', kinds)
  ok(await p.locator('h1:has-text("Review done")').count() === 1, 'review finishes with a summary')
  const r = await p.evaluate(() => App.S.state.learn['1.2'].r)
  ok(r && r.n === 1 && r.h.length === 1 && r.due > r.last, 'review recorded with its next date', r)
  // one-topic review from the recap link
  await p.goto(base + '#reviews-1.1'); await p.waitForTimeout(800)
  ok(await p.locator('h1:has-text("1.1")').count() === 1, 'one-topic review opens')
  // phone: no sideways scroll on the new pages
  const ph = await b.newContext({ viewport: { width: 360, height: 760 } })
  await ph.route('**/data/lessons/1.2.json', r2 => r2.fulfill({ status: 200, contentType: 'application/json', body: fixture }))
  const q = await ph.newPage()
  for (const hsh of ['#learn-1.2', '#recap-1.2', '#progress', '#reviews', '#learn']) {
    await q.goto(base + hsh); await q.waitForTimeout(900)
    const w = await q.evaluate(() => document.documentElement.scrollWidth)
    ok(w <= 362, 'phone ' + hsh + ' has no sideways scroll', w)
  }
  ok(!errs.length, 'no page errors', errs)
  console.log(pass + ' passed, ' + fail + ' failed')
  await b.close(); process.exit(fail ? 1 : 0)
})()
