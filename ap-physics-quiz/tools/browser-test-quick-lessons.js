// Browser test of quick lessons (version 3): blocks marked "more" stay closed under "Go deeper" until opened, are drawn
// once, do not count in the header, and stay out of the recap page and the reviews.
// Usage: node tools/browser-test-quick-lessons.js   (app served at BASE, default http://127.0.0.1:8766/index.html)
const { chromium } = require('playwright')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
const check = (q, more) => Object.assign({ kind: 'check', q: '<p>' + q + '</p>', choices: ['a', 'b', 'c', 'd'], answer: 0, explain: '<p>Because.</p>' }, more ? { more: true } : {})
const L = { topic: '3.1', unit: 3, v: 3, title: 'Quick lesson', minutes: 18, intro: '<p>Intro.</p>', goals: ['One'], before: [], summary: ['Core point.'], vocab: [{ term: 'word', def: 'meaning' }],
  recall: [1, 2, 3, 4, 5, 6].map(i => ({ q: '<p>Card ' + i + '?</p>', a: '<p>Answer ' + i + '.</p>' })),
  sections: [
    { title: 'First idea', blocks: [{ kind: 'text', html: '<p>Core text.</p>' }, check('Core check?'),
      { kind: 'trap', title: 'Extra trap', html: '<p>Hidden trap text.</p>', more: true }, check('Extra check?', true),
      { kind: 'derive', more: true, title: 'Extra <i>x</i> derivation', start: '<p>Start.</p>', steps: [{ text: '<p>a</p>' }, { text: '<p>b</p>' }], result: '<i>x</i> = 1', sheet: false, symbols: [{ sym: 'x', means: 'thing' }], when: '<p>Always.</p>' }] },
    { title: 'Second idea', blocks: [{ kind: 'text', html: '<p>More core text.</p>' }] }] }
let pass = 0, fail = 0
const ok = (c, name) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + name) }
;(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 800 } }), errs = []
  await ctx.route('**/data/lessons/index.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ lessons: [{ topic: '3.1', unit: 3, title: L.title, minutes: 18, sections: ['First idea', 'Second idea'], v: 3 }] }) }))
  await ctx.route('**/data/lessons/3.1.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(L) }))
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
  await p.goto(base + '#learn-3.1'); await p.waitForSelector('.lx-sec')
  const meta = await p.textContent('.lesson-meta')
  ok(/About 18 minutes/.test(meta) && /1 quick check /.test(meta) && !/derivation/.test(meta), 'the header counts only the core: ' + meta.trim().slice(0, 90))
  const box = p.locator('details.lx-more')
  ok(await box.count() === 1, 'one Go deeper box, only in the section that has extras')
  ok(!(await box.evaluate(d => d.open)) && !(await p.locator('text=Hidden trap text.').count()), 'it starts closed and its content is not drawn')
  const sum = await box.locator('summary').innerText()
  ok(/Go deeper/.test(sum) && /optional/.test(sum) && /Extra trap/.test(sum) && /quick check/.test(sum) && /Extra x derivation/.test(sum), 'its label lists what is inside: ' + sum.replace(/\s+/g, ' '))
  await box.locator('summary').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150)
  ok(await p.locator('text=Hidden trap text.').isVisible() && await box.locator('.lx-derive').count() === 1, 'the keyboard opens it and draws the extras')
  await box.locator('summary').click(); await p.waitForTimeout(100); await box.locator('summary').click(); await p.waitForTimeout(100)
  ok(await box.locator('.lx-trap').count() === 1, 'opening it again does not draw them twice')
  await box.locator('.lx-choice').first().click(); await p.waitForTimeout(100)
  ok(await p.evaluate(() => App.S.state.learn['3.1'].c.s0b3 === 1), 'a check inside it is recorded under its own key')
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling on a phone')
  await p.goto(base + '#recap-3.1'); await p.waitForSelector('.recap .lx-sec')
  const rc = await p.textContent('.recap')
  ok(/Core point/.test(rc) && !/Extra trap|Hidden trap/.test(rc) && !(await p.locator('.rc-eq').count()), 'the recap keeps to the core')
  await p.goto(base + '#reviews-3.1'); await p.waitForTimeout(700)
  const press = async t => { const x = p.locator('button:visible').filter({ hasText: t }).first(); if (!(await x.count())) return false; await x.click({ timeout: 1500 }); await p.waitForTimeout(80); return true }
  let seen = await p.textContent('body')
  for (let i = 0; i < 7; i++) {
    if (!(await press(/^Show (the )?answer/))) { const c = p.locator('.lx-choice:visible, .choice:visible').first(); if (await c.count()) { await c.click({ timeout: 1500 }); await press(/^Check/) } }
    seen += await p.textContent('body')
    if (!(await press(/knew it|Got it|Almost|Next|Continue|See how/))) break
    seen += await p.textContent('body')
  }
  ok(/Card 1\?/.test(seen) && /Core check\?/.test(seen) && !/Extra check\?/.test(seen), 'a review uses the core only')
  ok(!errs.length, 'no page errors ' + errs.join(' | '))
  await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
