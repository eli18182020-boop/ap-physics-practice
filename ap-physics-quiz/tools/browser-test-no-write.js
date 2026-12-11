// A friend from outside the organization: the database reads (nothing stored) but refuses every write.
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch(), errs = []
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } })
  await ctx.addInitScript(() => {
    const snap = () => ({ exists: false, data: () => undefined, metadata: { fromCache: false } })
    const refuse = () => new Promise((res, rej) => setTimeout(() => rej({ code: 'invalid_argument', message: 'not allowed' }), 50))
    const col = { doc: () => ({ get: () => Promise.resolve(snap()), set: refuse, delete: refuse }) }
    window.__writes = 0
    window.claude = { use: k => Promise.resolve(k === 'db' ? { collection: () => col } : k === 'user' ? { id: () => Promise.resolve('u_friend'), can: () => Promise.resolve(null) } : null) }
  })
  const p = await ctx.newPage()
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
  const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
  await p.goto(base + '#adaptive'); await p.waitForTimeout(1500)
  await p.locator('.choice').first().click(); await p.waitForTimeout(200)
  const check = p.locator('button', { hasText: /^Check/ }); if (await check.count()) await check.first().click()
  await p.waitForTimeout(2500)
  console.log('toasts shown:', JSON.stringify(await p.$$eval('.toast', a => a.map(x => x.textContent))))
  console.log('footer:', await p.$eval('.save-note', e => e.textContent))
  console.log('saved in this browser:', await p.evaluate(() => !!localStorage.getItem('ap1-final.state')), '| memo:', await p.evaluate(() => !!localStorage.getItem('ap1-final.readonly')))
  await p.reload(); await p.waitForTimeout(1500)
  console.log('after reload footer:', await p.$eval('.save-note', e => e.textContent))
  const seen = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ap1-final.state')).seen || {}).length)
  console.log('questions remembered after reload:', seen)
  console.log(errs.length ? errs.join('\n') : 'no errors')
  await b.close()
})()
