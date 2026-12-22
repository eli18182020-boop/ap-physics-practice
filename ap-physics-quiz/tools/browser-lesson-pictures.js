// Shows one lesson the way the student sees it, for whoever writes or reviews it: opens the lesson in the app (served
// locally), opens every derivation and setup, and saves pictures of each derivation, setups block, demonstration (at
// the start, with every slider at its lowest and at its highest) and the Test yourself cards. Also reports page errors,
// demonstrations that could not be drawn, and sideways scrolling on a phone.
// Usage: node tools/browser-lesson-pictures.js TOPIC OUTDIR [--dark]   (app served at BASE, default http://127.0.0.1:8766/index.html)
// The lesson does not need to be in data/lessons/index.json: the index is extended for this run only.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
const [id, outDir] = process.argv.slice(2), dark = process.argv.includes('--dark')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
if (!id || !outDir) { console.error('usage: node lessonshot.js TOPIC OUTDIR [--dark]'); process.exit(2) }
fs.mkdirSync(outDir, { recursive: true })
const tag = dark ? '-dark' : ''
const lessonDir = [path.join(__dirname, '../data/lessons'), path.join(__dirname, '../phys/data/lessons')].find(d => fs.existsSync(path.join(d, id + '.json')))
if (!lessonDir) { console.error('no lesson file for ' + id); process.exit(2) }
const lessonText = () => fs.readFileSync(path.join(lessonDir, id + '.json'), 'utf8')
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light' })
  const addToIndex = async (route) => {
    const r = await route.fetch(), j = await r.json().catch(() => ({ lessons: [] }))
    if (!j.lessons.some(l => l.topic === id)) j.lessons.push({ topic: id, unit: +id.split('.')[0], title: 'Lesson ' + id, sections: [] })
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) })
  }
  await ctx.route('**/data/lessons/index.json', addToIndex)
  await ctx.route('**/data/lessons/' + id + '.json', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: lessonText() }))
  const p = await ctx.newPage(), errs = []
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await p.goto(base + '#learn-' + id)
  try { await p.waitForSelector('.lesson .lx-sec', { timeout: 20000 }) } catch (e) { console.log('PROBLEM the lesson did not open: ' + errs.join(' | ')); await b.close(); process.exit(1) }
  await p.waitForTimeout(500)
  await p.locator('.lesson').screenshot({ path: path.join(outDir, 'whole' + tag + '.png') }) // the page as the student first sees it
  const out = [path.join(outDir, 'whole' + tag + '.png')]
  await p.evaluate(() => document.querySelectorAll('details.lx-more').forEach(d => { d.open = true })) // optional extras
  await p.waitForTimeout(300)
  const shot = async (loc, name) => { const f = path.join(outDir, name + tag + '.png'); await loc.scrollIntoViewIfNeeded(); await loc.screenshot({ path: f }); out.push(f) }
  // derivations: every step shown
  const ders = p.locator('.lesson .lx-derive')
  for (let i = 0, n = await ders.count(); i < n; i++) {
    const d = ders.nth(i), all = d.locator('button:has-text("Show every step")')
    if (await all.count()) await all.first().click()
    await p.waitForTimeout(150); await shot(d, 'derive-' + (i + 1))
  }
  // worked examples: the whole solution shown
  const exs = p.locator('.lesson .lx-ex')
  for (let i = 0, n = await exs.count(); i < n; i++) {
    const d = exs.nth(i), all = d.locator('button:has-text("Show the whole solution")')
    if (await all.count()) await all.first().click()
    await p.waitForTimeout(100); await shot(d, 'example-' + (i + 1))
  }
  // setups: every answer shown
  const sets = p.locator('.lesson .lx-setups-box')
  for (let i = 0, n = await sets.count(); i < n; i++) {
    const s = sets.nth(i), btns = s.locator('button:has-text("Show the setup")')
    for (let k = await btns.count() - 1; k >= 0; k--) await btns.nth(k).click()
    await p.waitForTimeout(150); await shot(s, 'setups-' + (i + 1))
  }
  // demonstrations: at the start, every slider at its lowest, every slider at its highest
  const demos = p.locator('.lesson .lx-demo')
  const notes = []
  for (let i = 0, n = await demos.count(); i < n; i++) {
    const d = demos.nth(i)
    if (await d.locator('.note:has-text("could not be drawn")').count()) notes.push('PROBLEM demonstration ' + (i + 1) + ' could not be drawn (a formula failed)')
    await shot(d, 'demo-' + (i + 1) + '-start')
    for (const end of ['min', 'max']) {
      await d.locator('input[type=range]').evaluateAll((els, end) => els.forEach(e => { e.value = e[end]; e.dispatchEvent(new Event('input', { bubbles: true })) }), end)
      await p.waitForTimeout(250); await shot(d, 'demo-' + (i + 1) + '-all-' + end)
      const empty = await d.evaluate(el => [...el.querySelectorAll('.lx-demo-plots figure')].filter(f => !f.querySelector('path.fg-line')).length)
      if (empty) notes.push('note demonstration ' + (i + 1) + ': ' + empty + ' graph(s) show no curve with every slider at its ' + (end === 'min' ? 'lowest' : 'highest'))
    }
    const reset = d.locator('button:has-text("Reset")'); if (await reset.count()) await reset.click()
  }
  const rc = p.locator('#lx-recall')
  if (await rc.count()) {
    const btns = rc.locator('.lx-rc button'); for (let k = 0, n = await btns.count(); k < n; k++) await btns.nth(k).click()
    await shot(rc, 'recall')
  }
  const counts = [await ders.count(), await sets.count(), await demos.count()]
  // the one-page recap, top part
  await p.goto(base + '#recap-' + id); await p.waitForTimeout(1200)
  const rcp = path.join(outDir, 'recap' + tag + '.png'); await p.screenshot({ path: rcp, fullPage: false }); out.push(rcp)
  const eqs = await p.locator('.rc-eq').count()
  // phone width: no sideways scrolling
  const ph = await b.newContext({ viewport: { width: 360, height: 760 }, colorScheme: dark ? 'dark' : 'light' })
  await ph.route('**/data/lessons/index.json', addToIndex)
  await ph.route('**/data/lessons/' + id + '.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: lessonText() }))
  const q = await ph.newPage()
  for (const h of ['#learn-' + id, '#recap-' + id]) {
    await q.goto(base + h); await q.waitForTimeout(1500)
    const w = await q.evaluate(() => { const wide = [...document.querySelectorAll('.lesson *, .recap *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.fig-scroll, .table-wrap, pre')).slice(0, 3).map(e => e.tagName.toLowerCase() + '.' + [...e.classList].join('.')); return { sw: document.documentElement.scrollWidth, wide } })
    if (w.sw > 362) notes.push('PROBLEM on a phone ' + h + ' scrolls sideways (' + w.sw + ' px wide): ' + w.wide.join(', '))
  }
  notes.forEach(n => console.log(n))
  if (errs.length) console.log('PROBLEM page errors: ' + errs.slice(0, 5).join(' | '))
  console.log('pictures (' + out.length + '): ' + out.map(f => path.basename(f)).join(' '))
  console.log('recap lists ' + eqs + ' equations; ' + counts[0] + ' derivations, ' + counts[1] + ' setups blocks, ' + counts[2] + ' demonstrations')
  await b.close()
  process.exit(errs.length || notes.some(n => n.startsWith('PROBLEM')) ? 1 : 0)
})()
