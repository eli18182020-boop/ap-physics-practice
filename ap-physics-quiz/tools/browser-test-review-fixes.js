// Browser test for the fixes that came out of the code review of the progress and review pages and the new lesson
// parts: each check below failed before its fix. Serves lesson 1.2 with the test section (fixtures/lesson-1.2-v2.json),
// changed so one slider has no step and one graph draws a value that follows the swept variable.
// Usage (local server running): node tools/browser-test-review-fixes.js   (BASE sets the address)
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
const fixture = JSON.parse(fs.readFileSync([path.join(__dirname, 'fixtures/lesson-1.2-v2.json'), path.join(__dirname, '../t7/fixture-1.2.json')].find(f => fs.existsSync(f)), 'utf8'))
const demo = fixture.sections[fixture.sections.length - 1].blocks.find(b => b.kind === 'demo')
const pa = demo.params.find(p => p.id === 'a'); delete pa.step; pa.min = -3; pa.max = 3
demo.plots.push({ alt: 'The velocity value drawn against time', xLabel: 'Time (s)', yLabel: 'Velocity (m/s)', x: { min: 0, max: 6 }, y: { min: -40, max: 40 }, curves: [{ name: 'v', y: 'v', var: 't' }] })
const body = JSON.stringify(fixture)
const DAY = 86400000
let pass = 0, fail = 0
const errs = []
function ok(c, m, x) { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x).slice(0, 300) : '')) } }

;(async () => {
  const b = await chromium.launch()
  async function fresh(opts, setup) {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1200, height: 900 } }, opts || {}))
    await ctx.route('**/data/lessons/1.2.json', r => r.fulfill({ status: 200, contentType: 'application/json', body }))
    if (setup) await setup(ctx)
    const p = await ctx.newPage()
    p.on('pageerror', e => errs.push(e.message))
    return { ctx, p }
  }
  /** Sets saved progress, then loads the page afresh at hash (so nothing is left from the session that set it). */
  async function seeded(p, fn, hash) {
    await p.goto(base + '#quiz'); await p.waitForSelector('.hero h1')
    await p.evaluate(fn)
    await p.evaluate(() => App.saveState()); await p.waitForTimeout(900)
    await p.goto(base + '#' + hash); await p.reload(); await p.waitForTimeout(600)
  }
  const learnedAgo = days => `(() => { const t = Date.now() - ${days} * ${DAY}; return { o: t, d: t, c: {} } })()`

  // 1. the lesson list loads at start-up: the home banner's review has the lesson's recall cards, and My progress
  //    links to lessons, without visiting the Learn tab first
  {
    const { ctx, p } = await fresh()
    await seeded(p, new Function(`App.S.state.learn['1.2'] = ${learnedAgo(3)}`), 'quiz')
    await p.waitForSelector('.rv-banner a')
    await p.click('.rv-banner a'); await p.waitForSelector('button:has-text("Start review")')
    await p.click('button:has-text("Start review")'); await p.waitForSelector('.rv-item')
    const first = (await p.locator('.rv-item .lx-call-k').first().textContent()).trim()
    ok(first === 'From memory', 'a review started from the home banner begins with the lesson\'s recall cards', first)
    await p.goto(base + '#progress'); await p.reload(); await p.waitForSelector('.pg-rows')
    ok(await p.locator('.pg-row a[href="#learn-1.2"]').count() === 1 && await p.locator('.pg-row a[href="#recap-1.2"]').count() === 1, 'a fresh My progress page links to the lesson and its recap')
    await ctx.close()
  }

  // 2. the "Review" crumb in a review of several topics goes back to the list, and nothing breaks after
  {
    const { ctx, p } = await fresh()
    await seeded(p, new Function(`App.S.state.learn['1.1'] = ${learnedAgo(3)}; App.S.state.learn['1.2'] = ${learnedAgo(3)}`), 'reviews')
    await p.waitForSelector('button:has-text("Start review")'); await p.click('button:has-text("Start review")'); await p.waitForSelector('.rv-item')
    ok(/Topic 1 of 2/.test(await p.locator('.crumbs').textContent()), 'a review of two topics')
    const n0 = errs.length
    await p.click('.crumbs a[href="#reviews"]'); await p.waitForTimeout(400)
    ok((await p.locator('h1').first().textContent()).trim() === 'Review' && await p.locator('button:has-text("Start review")').count() === 1, 'the Review crumb shows the review list again')
    ok(errs.length === n0, 'no errors after leaving the review', errs.slice(n0))
    await ctx.close()
  }

  // 3. a first review done early keeps the schedule; 4. a review alone does not count as opening the lesson
  {
    const { ctx, p } = await fresh()
    await p.goto(base + '#quiz'); await p.waitForSelector('.hero h1')
    const r = await p.evaluate(() => { const t = Date.now(); App.S.state.learn['1.2'] = { o: t, d: t, c: {} }; const x = App.Progress.record('1.2', 1); return { early: x.early, after: x.after, due: x.due - App.Progress.today() } })
    ok(r.early === true && r.after === 0 && r.due === 1, 'a first review on the day the lesson was finished is early: the next review stays tomorrow', r)
    const o = await p.evaluate(() => { delete App.S.state.learn['1.2']; App.Progress.record('1.2', 1); return { o: App.S.state.learn['1.2'].o, opened: App.Progress.topic('1.2').opened } })
    ok(o.o === 0 && o.opened === 0, 'a review of a topic whose lesson was never opened leaves it "not opened"', o)
    await p.goto(base + '#learn-1.2'); await p.waitForSelector('.lx-sec')
    ok(await p.evaluate(() => App.S.state.learn['1.2'].o > 0), 'opening the lesson afterwards records it as opened')
    await ctx.close()
  }

  // 5. a lesson still loading for a review that was left cannot fill the next review
  {
    const { ctx, p } = await fresh({}, ctx => ctx.route('**/data/lessons/1.1.json', async r => { await new Promise(f => setTimeout(f, 2500)); r.fulfill({ response: await r.fetch() }) }))
    await seeded(p, new Function(`App.S.state.learn['1.1'] = ${learnedAgo(3)}; App.S.state.learn['1.2'] = ${learnedAgo(3)}`), 'quiz')
    await p.goto(base + '#learn'); await p.waitForSelector('.unit-head') // the lesson list is loaded, so 1.1's lesson is fetched (slowly)
    await p.goto(base + '#reviews-1.1'); await p.waitForTimeout(200)
    await p.goto(base + '#reviews'); await p.waitForTimeout(200)
    await p.goto(base + '#reviews-1.2'); await p.waitForSelector('.rv-item')
    const before = { h1: await p.locator('h1').first().textContent(), pos: await p.locator('.rv-pos').textContent(), item: await p.locator('.rv-item').innerText() }
    await p.waitForTimeout(3200)
    const after = { h1: await p.locator('h1').first().textContent(), pos: await p.locator('.rv-pos').textContent(), item: await p.locator('.rv-item').innerText() }
    ok(before.h1 === after.h1 && before.pos === after.pos && before.item === after.item && /^1\.2 /.test(after.h1), 'the review of 1.2 keeps its own questions when 1.1\'s lesson arrives late', [before.pos, after.pos])
    await ctx.close()
  }

  // 6. review days end at the student's own midnight, not at UTC's (6 pm in Chicago in winter)
  {
    const { ctx, p } = await fresh({ timezoneId: 'America/Chicago' })
    await p.clock.setFixedTime(new Date('2026-12-18T00:30:00Z')) // 6:30 pm on Dec 17 in Chicago
    await p.goto(base + '#quiz'); await p.waitForSelector('.hero h1')
    const x = await p.evaluate(() => { const t = Date.now() - 3600000; App.S.state.learn['1.2'] = { o: t, d: t, c: {} }; const i = App.Progress.topic('1.2'); return { now: i.dueNow, due: i.due - App.Progress.today(), today: App.Progress.today() } })
    ok(x.today === Date.UTC(2026, 11, 17) / 86400000, 'today is Dec 17 in Chicago at 6:30 pm', x.today)
    ok(x.now === false && x.due === 1, 'a lesson finished at 5:30 pm is not due for review an hour later', x)
    await ctx.close()
  }

  // 7. keyboard focus stays on the practice question in a review
  {
    // the lesson list without 1.3, so its review is the card and practice questions whatever lessons exist
    const { ctx, p } = await fresh({}, ctx => ctx.route('**/data/lessons/index.json', async r => { const j = await (await r.fetch()).json(); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ lessons: j.lessons.filter(l => l.topic !== '1.3') }) }) }))
    await seeded(p, () => { App.S.state.learn['1.3'] = { o: Date.now(), d: 0, c: {} } }, 'reviews-1.3')
    await p.waitForSelector('button:has-text("I have read it")'); await p.click('button:has-text("I have read it")'); await p.waitForSelector('.rv-item .choice')
    await p.focus('.rv-item .choice[data-pos="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(150)
    ok(await p.evaluate(() => document.activeElement.matches('.choice[data-pos="1"]')), 'after picking a choice, focus stays on it')
    await p.focus('.rv-item button:not(.choice):has-text("Check answer")'); await p.keyboard.press('Enter'); await p.waitForTimeout(200)
    ok(await p.evaluate(() => !!document.activeElement.closest('.verdict')), 'after checking, focus moves to the verdict', await p.evaluate(() => document.activeElement.className))
    await ctx.close()
  }

  // 8–12. the lesson's parts
  {
    const { ctx, p } = await fresh()
    await p.goto(base + '#learn-1.2'); await p.waitForSelector('.lx-derive')
    await p.focus('.lx-derive button:has-text("Show every step")'); await p.keyboard.press('Enter'); await p.waitForTimeout(150)
    ok(await p.evaluate(() => document.activeElement.matches('.lx-dres')), 'after "Show every step", focus moves to the result', await p.evaluate(() => document.activeElement.className))
    await p.focus('.lx-setup button:has-text("Show the setup")'); await p.keyboard.press('Enter'); await p.waitForTimeout(150)
    ok(await p.evaluate(() => document.activeElement.matches('.lx-setup-ans')), 'after "Show the setup", focus moves to the setup', await p.evaluate(() => document.activeElement.className))
    const dm = p.locator('.lx-demo'), outA = dm.locator('.lx-demo-ctrl').nth(1).locator('output'), inA = dm.locator('input[type=range]').nth(1)
    ok(/^[−-]2\.00 m\/s²$/.test((await outA.textContent()).trim()), 'a slider with no step shows the decimals of its hundredth-of-range step', await outA.textContent())
    await inA.focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150)
    const shown = (await outA.textContent()).trim()
    const iv = +(await inA.inputValue())
    ok(/^[−-]1\.\d\d m\/s²$/.test(shown) && Math.abs(+shown.replace('−', '-').split(' ')[0] - iv) < 0.006 && (await inA.getAttribute('aria-valuetext')) === shown, 'its readout follows each small step', [shown, iv, await inA.getAttribute('aria-valuetext')])
    const d = await dm.locator('figure').nth(2).locator('path.fg-line').first().getAttribute('d')
    const ys = (d.match(/-?\d+(\.\d+)?/g) || []).map(Number).filter((_, i) => i % 2 === 1)
    ok(new Set(ys.map(y => Math.round(y))).size > 5, 'a curve drawn from a value that depends on the swept time is not flat', ys.slice(0, 6))
    ok(await dm.locator('.lx-demo-vals[aria-live]').count() === 0 && await dm.locator('output[aria-live="off"]').count() === 3, 'the readouts are not live regions that speak on every frame')
    await inA.evaluate(e => e.dispatchEvent(new Event('change', { bubbles: true })))
    const said = await dm.locator('p.sr-only[aria-live="polite"]').count() ? await dm.locator('p.sr-only[aria-live="polite"]').textContent() : ''
    ok(/^Velocity now v: [−-]?\d/.test(said) && /Position now/.test(said), 'letting go of a slider reads the results out once', said)
    await p.goto(base + '#recap-1.2'); await p.waitForSelector('.rc-jump')
    const id = await p.locator('.rc-jump').first().evaluate(a => { a.click(); return null })
    await p.waitForSelector('.lx-sec'); await p.waitForTimeout(400)
    ok(await p.evaluate(() => document.activeElement.tagName === 'H2' && !!document.activeElement.closest('.lx-sec')), 'a recap link to a section puts focus on that section\'s heading', await p.evaluate(() => document.activeElement.tagName + ' ' + document.activeElement.textContent.slice(0, 40)))
    await ctx.close()
  }

  ok(!errs.length, 'no page errors', errs)
  console.log(pass + ' passed, ' + fail + ' failed')
  await b.close()
  process.exit(fail ? 1 : 0)
})()
