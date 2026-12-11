// Two devices signed in to the same account, both open at once, sharing one pretend database.
// Usage (local server running): node tools/browser-test-two-devices.js   (BASE sets the address)
const { chromium } = require('playwright')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
const db = new Map()
;(async () => {
  const b = await chromium.launch(), errs = []
  async function device(label) {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 850 } })
    await ctx.exposeFunction('dbGet', k => (db.has(k) ? db.get(k) : null))
    await ctx.exposeFunction('dbSet', (k, v) => { if (v === null) db.delete(k); else db.set(k, v); return true })
    await ctx.addInitScript(() => {
      const ref = (c, n) => ({
        get: () => window.dbGet(c + '/' + n).then(d => ({ exists: !!d, data: () => d || undefined, metadata: { fromCache: false } })),
        set: v => window.dbSet(c + '/' + n, v).then(() => undefined),
        delete: () => window.dbSet(c + '/' + n, null).then(() => undefined) })
      window.claude = { use: k => Promise.resolve(k === 'db' ? { collection: c => ({ doc: n => ref(c, n) }) } : k === 'user' ? { id: () => Promise.resolve('u_me'), can: () => Promise.resolve(true) } : null) }
    })
    const p = await ctx.newPage()
    p.on('pageerror', e => errs.push(label + ' pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(label + ' console: ' + m.text()) })
    return p
  }
  const seen = () => Object.keys(JSON.parse(db.get('data/users/u_me/state').json).seen || {}).length
  const toasts = p => p.$$eval('.toast', a => a.map(x => x.textContent))
  const comeBack = async p => { await p.evaluate(() => { window.dispatchEvent(new Event('focus')) }); await p.waitForTimeout(700) }
  async function answerAdaptive(p) {
    await p.locator('.choice').first().click(); await p.waitForTimeout(150)
    const check = p.locator('button', { hasText: /^Check/ }); if (await check.count()) await check.first().click()
    await p.waitForTimeout(200)
    const next = p.locator('button', { hasText: /^Next/ }); if (await next.count()) await next.first().click()
    await p.waitForTimeout(1800) // the state is saved after a short pause
  }
  const A = await device('A'), B = await device('B')
  await A.goto(base + '#adaptive'); await A.waitForTimeout(1200)
  await answerAdaptive(A)
  console.log('A answered one: questions saved', seen())
  await B.goto(base + '#adaptive'); await B.waitForTimeout(1200)
  await answerAdaptive(B); await answerAdaptive(B)
  console.log('B (opened after) answered two: questions saved', seen())
  await answerAdaptive(A) // A was open the whole time and never reloaded, so it does not know B's answers yet
  console.log('A answered again without reloading: questions saved', seen(), '(3 means B\'s answers were kept)')
  console.log('A toasts:', JSON.stringify(await toasts(A)))
  await comeBack(B)
  const bSeen = await B.evaluate(() => Object.keys(App.S.state.seen).length)
  console.log('B came back to its tab: its page now knows', bSeen, 'questions | toasts:', JSON.stringify(await toasts(B)))
  // a test started on A shows up on B; finished or discarded on B, A leaves it
  await A.goto(base + '#quiz'); await A.waitForTimeout(800)
  await A.locator('button', { hasText: 'Start' }).first().click(); await A.waitForTimeout(800)
  const begin = A.locator('button', { hasText: /^Begin|Start the test|Start section/ }); if (await begin.count()) { await begin.first().click(); await A.waitForTimeout(400) }
  await A.locator('.choice').first().click(); await A.waitForTimeout(1500)
  await B.waitForTimeout(5200); await B.goto(base + '#quiz'); await comeBack(B)
  console.log('B sees the test in progress:', await B.locator('button', { hasText: 'Discard' }).count() > 0)
  await B.locator('button', { hasText: 'Discard' }).first().click(); await B.waitForTimeout(300)
  await B.locator('[role=dialog] button, dialog button', { hasText: /^Discard$/ }).last().click(); await B.waitForTimeout(1200)
  console.log('B discarded it: session stored', db.has('data/users/u_me/session'))
  await A.waitForTimeout(5200); await comeBack(A)
  console.log('A after coming back: view', await A.evaluate(() => App.S.view), '| toasts:', JSON.stringify(await toasts(A)))
  console.log(errs.length ? errs.join('\n') : 'no errors')
  await b.close()
})()
