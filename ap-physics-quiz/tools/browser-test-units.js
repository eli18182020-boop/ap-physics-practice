// The tests page once later units have practice questions: "final" against "whole course", and the Unit test card.
// Works from whichever units have questions; with Units 1 and 2 only, it checks that nothing extra is shown.
const { chromium } = require('playwright')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
let pass = 0, fail = 0
function ok(c, m, x) { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')) } }
const J = JSON.stringify
;(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } }), errs = []
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await p.goto(base + '#mcq'); await p.waitForSelector('#h-start')
  const U = await p.evaluate(() => Engine.bank().units.map(u => u.unit)), later = U.filter(u => u > 2)
  const seg = await p.$$eval('[aria-label="What the tests cover"] button', bs => bs.map(x => [x.textContent, x.getAttribute('aria-checked')]))
  if (!later.length) {
    ok(!seg.length && !(await p.$('#unit-test')), 'with Units 1 and 2 only, no scope choice and no Unit test card')
  } else {
    ok(seg.length === 2 && seg[0][1] === 'true', 'scope choice shown, final first and selected', seg)
    let cfg = await p.evaluate(() => App.presetConfig('full', 'study'))
    ok(J(cfg.units) === '[1,2]' && !cfg.byWeight, 'the final covers Units 1 and 2', cfg.units)
    let ex = await p.evaluate(() => { const e = Engine.buildExam(App.presetConfig('full', 'study'), App.S.state, 7), F = Engine.bank().frq; return { u: e.items.map(i => i.unit), f: e.frqs.map(id => F[id].unit) } })
    ok(ex.u.length === 40 && ex.u.concat(ex.f).every(u => u <= 2), 'a full practice final has 40 questions, all from Units 1 and 2', ex.f)
    await p.click('[aria-label="What the tests cover"] button:has-text("All units")'); await p.waitForTimeout(250)
    ok(/Full AP practice exam/.test(await p.textContent('.preset-main h3')), 'all-units card title')
    cfg = await p.evaluate(() => App.presetConfig('full', 'study'))
    ok(J(cfg.units) === J(U) && cfg.byWeight, 'all units covers every unit with practice', cfg.units)
    ex = await p.evaluate(() => { const e = Engine.buildExam(App.presetConfig('full', 'study'), App.S.state, 7); return { u: e.items.map(i => i.unit), f: e.frqs.length } })
    ok(ex.u.length === 40 && later.every(u => ex.u.includes(u)) && ex.f === 4, 'an all-units exam has 40 questions with every later unit in it, and 4 free-response', ex.f)
    ok((await p.evaluate(() => App.presetConfig('class', 'study').units)).every(u => u <= 2), 'the class-style test stays on Units 1 and 2')
    await p.click('[aria-label="What the tests cover"] button:has-text("Units 1 and 2")'); await p.waitForTimeout(200)

    // the Unit test card
    const btns = () => p.$$eval('#unit-test [role=radio]', a => a.map(x => [x.textContent, x.getAttribute('aria-checked')]))
    let bs = await btns()
    ok(J(bs.map(x => +x[0])) === J(U) && bs.filter(x => x[1] === 'true').map(x => x[0]).join() === String(later[0]), 'the Unit test card lists every unit with practice and starts on the first later one', bs)
    await p.evaluate(u => { const L = App.S.state.learn; L['1.2'] = { o: 5, d: 10, c: {} }; L['2.4'] = { o: 90, d: 0, c: {} }; App.rerender(true) }); await p.waitForTimeout(150)
    ok(await p.evaluate(() => App.testUnit()) === 2, 'it starts on the unit of the latest lesson')
    const last = later[later.length - 1]
    await p.click('#unit-test [aria-label^="Unit ' + last + ',"]'); await p.waitForTimeout(200)
    bs = await btns(); ok(bs.filter(x => x[1] === 'true').map(x => x[0]).join() === String(last), 'choosing a unit is kept', bs)
    ok(new RegExp('Unit ' + last + ',').test(await p.textContent('#unit-test > p')), 'the card names the unit')
    for (const u of U) {
      const r = await p.evaluate(u => { const c = App.unitTestConfig(u), e = Engine.buildExam(c, App.S.state, 3), F = Engine.bank().frq; return { t: c.title, n: e.items.length, u: [...new Set(e.items.map(i => i.unit))], topics: new Set(e.items.map(i => i.topic)).size, all: Engine.bank().topics.filter(t => t.unit === u).length, f: e.frqs.map(id => F[id].topics.some(t => +t[0] === u)), want: c.long } }, u)
      ok(r.n === 15 && J(r.u) === J([u]) && r.topics === Math.min(r.all, 15) && r.f.length === r.want && r.f.every(Boolean), r.t + ': 15 questions from every topic of the unit, ' + r.f.length + ' free-response', r)
    }
    const fits = await p.$eval('#unit-test', x => { const c = x.getBoundingClientRect(); return [...x.querySelectorAll('.seg-b')].every(b => { const r = b.getBoundingClientRect(); return r.left >= c.left && r.right <= c.right && r.width >= 24 }) && document.documentElement.scrollWidth <= innerWidth })
    ok(fits, 'the unit buttons fit on a phone')
    await p.click('#unit-test button:has-text("Start")'); await p.waitForTimeout(400)
    ok(await p.evaluate(u => App.S.session && App.S.session.title === 'Unit ' + u + ' test', last), 'Start opens the unit’s test')
    await p.evaluate(() => { App.S.session = null; Store.save('session', null) })

    // the topic label above a question wraps: no topic's name makes the page scroll sideways
    await p.setViewportSize({ width: 360, height: 800 })
    const over = []
    for (const [t, id] of await p.evaluate(() => { const B = Engine.bank(), o = {}; Object.values(B.q).forEach(q => { o[q.topic] = o[q.topic] || q.id }); return Object.entries(o) })) {
      await p.evaluate(id => { App.S.session = null; App.start({ kind: 'retry', title: 'Preview', ids: [id], mode: 'study', timed: false }) }, id); await p.waitForSelector('.choice, button:has-text("Begin")')
      const bg = p.locator('button:has-text("Begin")'); if (await bg.count()) await bg.first().click()
      await p.waitForSelector('.choice'); const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (w > 0) over.push([t, w])
    }
    ok(!over.length, 'a question of every topic fits a 360 px phone', over)
    await p.setViewportSize({ width: 390, height: 800 }); await p.evaluate(() => { App.S.session = null; Store.save('session', null) }); await p.goto(base + '#mcq'); await p.waitForSelector('#h-start')

    // follow-up quizzes stay on the final until a later lesson is finished
    const rec = await p.evaluate(t => {
      const st = JSON.parse(JSON.stringify(App.S.state)); st.learn = {}; st.topics['1.1'] = { a: 1, c: 1, recent: [1] }
      const g = s => { const q = Engine.recommend(s, null).quizzes, tr = q.filter(x => x.key === 'traps')[0], ga = q.filter(x => x.key === 'gaps')[0]; return { gaps: ga ? Object.keys(ga.config.focus) : [], traps: tr.config.units } }
      const a = g(st); st.learn[t] = { d: 1 }; return { a, b: g(st) }
    }, later[0] + '.1')
    ok(rec.a.gaps.every(x => +x[0] <= 2) && J(rec.a.traps) === '[1,2]', 'follow-up quizzes stay on Units 1 and 2 at first', rec.a)
    ok(rec.b.traps.includes(later[0]) && !rec.b.traps.some(u => u > later[0]), 'a finished lesson brings its unit into them, and no other', rec.b)
    // adaptive practice on one unit
    await p.goto(base + '#adaptive'); await p.waitForSelector('#ad-scope')
    await p.selectOption('#ad-scope', 'u' + later[0]); await p.waitForTimeout(250)
    const l3 = await p.evaluate(() => App.S.state.ad.list), t3 = await p.evaluate(u => Engine.bank().topics.filter(t => t.unit === u).map(t => t.id), later[0])
    ok(J(l3.slice().sort()) === J(t3), 'adaptive practice on Unit ' + later[0] + ' only', l3)
    await p.selectOption('#ad-scope', 'all')
  }
  ok(!errs.length, 'no page errors', errs)
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); process.exit(fail ? 1 : 0)
})()
