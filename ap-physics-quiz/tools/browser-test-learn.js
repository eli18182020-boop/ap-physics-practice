// Browser test of the Learn tab: the course map, opening a lesson, quick checks, worked examples that open step by
// step, marking a lesson finished (kept after a reload), links between lessons, review cards and the study guide,
// and phone layout. Usage (local server running): node tools/browser-test-learn.js   (BASE sets the address)
const { chromium } = require('playwright')
;(async () => {
  const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
  const b = await chromium.launch()
  const errs = []
  let fails = 0
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++ }
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } })
  const p = await ctx.newPage()
  p.on('pageerror', e => errs.push('pageerror: ' + e.message))
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push('console: ' + m.text()) })
  await p.goto(base + '#learn'); await p.waitForSelector('.learn h1', { timeout: 15000 })
  const map = await p.evaluate(() => ({ h1: document.querySelector('h1').textContent, units: document.querySelectorAll('.learn-unit').length, ready: [...document.querySelectorAll('a.learn-item')].map(a => a.getAttribute('href')), soon: document.querySelectorAll('.learn-item.off').length, tab: (document.querySelector('.top-nav a[aria-current="page"]') || {}).textContent }))
  ok(map.h1 === 'Learn AP Physics 1' && map.tab === 'Learn', 'the Learn tab opens on the course map: ' + map.h1)
  ok(map.units === 8, 'the map lists all 8 units: ' + map.units)
  ok(map.ready.length + map.soon === 43, 'every one of the 43 topics is listed, ready or coming soon: ' + map.ready.length + ' + ' + map.soon)
  if (!map.ready.length) { console.log('no lessons ready yet: lesson checks skipped'); await b.close(); process.exit(fails || errs.length ? 1 : 0) }
  const first = map.ready[0], id = first.replace('#learn-', '')
  await p.click('a.learn-item[href="' + first + '"]'); await p.waitForSelector('.lesson .lx-sec', { timeout: 15000 })
  const les = await p.evaluate(() => ({ h1: document.querySelector('h1').textContent, secs: document.querySelectorAll('.lx-sec[id^="lx-sec-"]').length, toc: document.querySelectorAll('.lx-toc a').length, checks: document.querySelectorAll('.lx-check').length, ex: document.querySelectorAll('.lx-ex').length, figs: document.querySelectorAll('.lesson figure').length, fallback: document.querySelectorAll('.fig-fallback').length, calls: document.querySelectorAll('.lx-call').length, hash: location.hash }))
  // what the lesson file holds outside the closed Go deeper boxes (figures shown before anything is opened)
  const want = await p.evaluate(id => fetch('data/lessons/' + id + '.json').then(r => r.json()).then(L => {
    const core = [].concat(...L.sections.map(s => s.blocks)).filter(b => !b.more), n = k => core.filter(b => b.kind === k).length
    return { secs: L.sections.length, checks: n('check'), ex: n('example'), figs: core.reduce((t, b) => t + (/^(figures|example|check)$/.test(b.kind) && b.figures ? b.figures.length : 0), 0) }
  }), id)
  ok(les.hash === first && les.secs === want.secs && les.toc === les.secs, 'lesson ' + id + ' opens with its sections and contents list: ' + JSON.stringify(les))
  ok(les.checks === want.checks && les.ex === want.ex && les.figs >= want.figs && want.figs >= 3 && les.fallback === 0, 'it shows every check, worked example and drawing in the lesson file, none failed to draw: ' + JSON.stringify(want))
  // contents link scrolls to a section without leaving the lesson
  await p.click('.lx-toc li:nth-child(3) a'); await p.waitForTimeout(300)
  ok(await p.evaluate(() => location.hash) === first && await p.evaluate(() => { const r = document.getElementById('lx-sec-2').getBoundingClientRect(); return r.top >= -2 && r.top < 200 }), 'a contents link jumps to its section')
  // a worked example opens one step at a time
  const ex = p.locator('.lx-ex').first()
  const nSteps = await ex.evaluate(e => e.querySelectorAll('.lx-step').length)
  await ex.locator('.lx-ex-btns .btn').first().click()
  const one = await ex.evaluate(e => ({ steps: e.querySelectorAll('.lx-step').length, ans: !e.querySelector('.lx-answer').hidden }))
  await ex.locator('.lx-ex-btns .btn').nth(1).click()
  const all = await ex.evaluate(e => ({ steps: e.querySelectorAll('.lx-step').length, ans: !e.querySelector('.lx-answer').hidden, btns: [...e.querySelectorAll('.lx-ex-btns .btn')].filter(x => !x.hidden).length }))
  ok(nSteps === 0 && one.steps === 1 && !one.ans && all.steps >= 2 && all.ans && all.btns === 0, 'a worked example shows one step, then the whole solution and the answer: ' + JSON.stringify([one, all]))
  // a quick check: wrong answer first
  const chk = p.locator('.lx-check').first()
  const choices = await chk.locator('.lx-choice').count()
  // find the right answer from the lesson file
  const L = await p.evaluate(id => fetch('data/lessons/' + id + '.json').then(r => r.json()), id)
  let firstCheck = null, key = null
  L.sections.some((s, si) => s.blocks.some((bl, bi) => { if (bl.kind === 'check') { firstCheck = bl; key = 's' + si + 'b' + bi; return true } return false }))
  const wrongIdx = (firstCheck.answer + 1) % choices
  await chk.locator('.lx-choice').nth(wrongIdx).click()
  const fb = await chk.evaluate(e => ({ no: !!e.querySelector('.lx-fb-in.no'), right: e.querySelectorAll('.lx-choice.right').length, wrong: e.querySelectorAll('.lx-choice.wrong').length, disabled: [...e.querySelectorAll('.lx-choice')].every(x => x.disabled), text: e.querySelector('.lx-fb-in').textContent.length }))
  ok(fb.no && fb.right === 1 && fb.wrong === 1 && fb.disabled && fb.text > 40, 'a wrong answer is marked, the right one shown, with the explanation: ' + JSON.stringify(fb))
  await chk.locator('.lx-fb .btn').click()
  await chk.locator('.lx-choice').nth(firstCheck.answer).click()
  ok(await chk.evaluate(e => !!e.querySelector('.lx-fb-in.ok')), 'trying again with the right answer says so')
  // finish the lesson
  await p.click('.lx-end .btn-primary'); await p.waitForTimeout(800)
  await p.reload(); await p.waitForSelector('.lesson .lx-sec', { timeout: 15000 })
  const kept = await p.evaluate(() => ({ chip: [...document.querySelectorAll('.lesson-meta .chip')].map(c => c.textContent), done: document.querySelector('.lx-end .btn').textContent, before: (document.querySelector('.lx-check .lx-call-h .fine') || {}).textContent }))
  ok(kept.chip.includes('Lesson finished') && kept.chip.includes('Learned') && /Finished/.test(kept.done), 'the finished mark is kept after a reload: ' + JSON.stringify(kept))
  ok(kept.before === '(you missed this one before)', 'the check remembers the first answer was wrong: ' + kept.before)
  // the map shows it finished and offers to continue
  await p.goto(base + '#learn'); await p.waitForSelector('.learn-sum', { timeout: 15000 })
  const m2 = await p.evaluate(id => ({ sum: document.querySelector('.learn-sum b').textContent, cont: (document.querySelector('.learn-sum .btn-primary') || {}).textContent || '', chip: document.querySelector('a.learn-item[href="#learn-' + id + '"] .chip').textContent }), id)
  ok(/^1 of \d+ topics learned/.test(m2.sum) && m2.chip === 'Learned' && m2.cont.indexOf(id) >= 0, 'the map counts it and offers to continue: ' + JSON.stringify(m2))
  // review card and study guide link to the lesson
  await p.goto(base + '#study'); await p.waitForTimeout(1500)
  const sg = await p.evaluate(id => ({ link: !!document.querySelector('.guide a[href="#learn-' + id + '"]'), units: [...document.querySelectorAll('.guide[id^="sg-u"]')].map(s => s.id), toc: [...document.querySelectorAll('.toc a')].map(a => a.textContent) }), id)
  ok(sg.units.length >= 2 && sg.toc.indexOf('Unit 1') >= 0, 'the study guide lists its unit sections: ' + JSON.stringify(sg))
  ok(sg.link, 'the study guide links to the lesson ' + id)
  await p.click('#topic-' + id.replace('.', '-') + ' > summary'); await p.waitForTimeout(300)
  ok(await p.evaluate(id => !!document.querySelector('#topic-' + id.replace('.', '-') + ' a[href="#learn-' + id + '"]'), id), 'the review card has a Lesson button')
  // a lesson that is not ready, and one that does not exist
  await p.goto(base + '#learn-9.9'); await p.waitForTimeout(800)
  ok(await p.evaluate(() => document.querySelector('h1').textContent === 'Lesson not found'), 'an unknown lesson says so')
  // phone
  const ph = await (await b.newContext({ viewport: { width: 375, height: 800 }, deviceScaleFactor: 1 })).newPage()
  ph.on('pageerror', e => errs.push('phone pageerror: ' + e.message))
  // graphs on a phone: words and numbers stay readable, also after the phone is turned; the sliders stay on screen
  if (map.ready.includes('#learn-7.3')) {
    const c2 = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true }), q = await c2.newPage()
    q.on('pageerror', e => errs.push(e.message))
    const small = () => q.$$eval('.lesson svg.fg:not(.dg)', a => a.filter(x => x.getBoundingClientRect().width > 0).map(x => {
      const k = x.getBoundingClientRect().width / x.viewBox.baseVal.width
      return Math.min(...[...x.querySelectorAll('text:not(.dg-halo)')].map(t => parseFloat(t.getAttribute('font-size')) * k))
    }))
    await q.goto(base + '#learn-7.3'); await q.waitForSelector('.lesson .lx-demo', { timeout: 15000 })
    await q.$$eval('.lesson details', d => d.forEach(n => { n.open = true })); await q.waitForTimeout(400)
    const a1 = await small()
    ok(a1.length > 3 && Math.min(...a1) >= 9, 'graph text is readable on a phone: smallest ' + Math.min(...a1).toFixed(1) + ' px in ' + a1.length + ' graphs')
    const named = await q.$$eval('.lesson figure.fig-xy', a => a.every(f => { const n = f.querySelector('figcaption') ? f.querySelector('svg') : f; return n.getAttribute('role') === 'img' && n.getAttribute('aria-label') }))
    ok(named, 'a graph that was drawn again keeps its description')
    await q.setViewportSize({ width: 800, height: 390 }); await q.waitForTimeout(400)
    const w1 = await q.$$eval('.lesson svg.fg:not(.dg)', a => Math.max(...a.map(x => x.viewBox.baseVal.width))), a2 = await small()
    ok(w1 === 520 && Math.min(...a2) >= 9, 'turned sideways, the graphs are drawn wide again (' + w1 + ')')
    await q.setViewportSize({ width: 390, height: 800 }); await q.waitForTimeout(400)
    ok(Math.min(...await small()) >= 9, 'turned back, they are narrow and readable again')
    await q.setViewportSize({ width: 390, height: 710 }); await q.goto(base + '#learn-7.2'); await q.waitForSelector('.lesson .lx-demo'); await q.waitForTimeout(500)
    const st = await q.$eval('.lesson .lx-demo', x => {
      window.scrollBy(0, x.querySelector('.lx-demo-figs').getBoundingClientRect().bottom - innerHeight + 5)
      const t = x.querySelector('.lx-demo-top').getBoundingClientRect()
      return { top: Math.round(t.top), bottom: Math.round(t.bottom), sliders: x.querySelectorAll('.lx-demo-top input').length }
    })
    ok(st.top === 0 && st.bottom > 60 && st.sliders === 3, 'on a phone the sliders stay on screen above the moving picture: ' + JSON.stringify(st))
    await c2.close()
  }
  // the label beside each result: printed on the exam's sheet, to know, to work out, or beyond the exam
  for (const x of ['2.5', '3.4', '4.3', '5.6'].filter(x => map.ready.includes('#learn-' + x))) {
    await p.goto(base + '#learn-' + x); await p.waitForSelector('.lesson .lx-sec', { timeout: 15000 })
    await p.$$eval('.lesson details', d => d.forEach(n => { n.open = true })); await p.waitForTimeout(400)
    const got = await p.$$eval('.lesson .lx-eq-top .chip', c => c.map(n => n.textContent).sort())
    const want = await p.evaluate(async x => {
      const L = await (await fetch('data/lessons/' + x + '.json')).json(), out = []
      const say = (b, special) => out.push(b.beyond ? 'Beyond the exam: just for interest' : b.sheet ? 'On the equation sheet' : special ? 'Not on the sheet: work it out' : 'Not on the sheet: know it')
      L.sections.forEach(s => s.blocks.forEach(b => { if (b.kind === 'derive') say(b, b.work || b.more); if (b.kind === 'equation') b.items.forEach(it => say(it, it.work)) }))
      return out.sort()
    }, x)
    ok(want.length > 0 && JSON.stringify(got) === JSON.stringify(want), x + ' labels every result the way its lesson file says: ' + want.length)
  }
  if (map.ready.includes('#learn-5.6')) {
    await p.goto(base + '#recap-5.6'); await p.waitForSelector('.recap .rc-eq', { timeout: 15000 })
    const rc = await p.$$eval('.rc-eq', a => a.map(n => [n.querySelector('.lx-eq-f').textContent, (n.querySelector('.chip') || {}).textContent]))
    ok(rc.some(r => /mg/.test(r[0]) && /work it out/.test(r[1])) && rc.some(r => /Σ/.test(r[0]) && /On the equation sheet/.test(r[1])), 'the recap page says "work it out" for a special case: ' + JSON.stringify(rc))
  }
  await ph.goto(base + '#learn-' + id); await ph.waitForSelector('.lesson .lx-sec', { timeout: 15000 })
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= 376), 'the lesson does not scroll sideways on a phone')
  await ph.goto(base + '#learn'); await ph.waitForSelector('.learn-unit', { timeout: 15000 })
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= 376), 'the course map does not scroll sideways on a phone')
  console.log(errs.length ? errs.join('\n') : 'no errors')
  console.log(fails ? fails + ' failed' : 'all passed')
  await b.close()
  process.exit(fails || errs.length ? 1 : 0)
})()
