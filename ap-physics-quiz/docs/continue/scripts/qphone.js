// every question of the given topics with its explanation at phone width: small words, sideways scrolling, errors, and pictures
// node t8/qphone.js BASE TOPIC,TOPIC [ids to photograph] [width]
const { chromium } = require('playwright')
;(async () => {
  const base = process.argv[2], topics = process.argv[3].split(','), shots = (process.argv[4] || '').split(',').filter(Boolean), width = +(process.argv[5] || 390)
  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width, height: 800 } }), p = await c.newPage()
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await p.goto(base + '#mcq'); await p.waitForFunction(() => window.App && App.S && App.S.state)
  const ids = await p.evaluate(ts => Object.keys(Engine.bank().q).filter(id => ts.includes(Engine.bank().q[id].topic) && /^p/.test(id)), topics)
  await p.evaluate(ids => { App.S.session = null; App.start({ kind: 'retry', title: 'Preview', ids, mode: 'study', timed: false }) }, ids)
  await p.waitForTimeout(500)
  const begin = p.locator('button:has-text("Begin")'); if (await begin.count()) { await begin.first().click(); await p.waitForTimeout(300) }
  let small = [], wide = [], seen = new Set(), right = 0
  for (let i = 0; i < ids.length; i++) {
    const id = await p.evaluate(() => { const s = App.S.session; return s.items[s.pos].id })
    const k = await p.evaluate(() => { const s = App.S.session, it = s.items[s.pos], q = Engine.bank().q[it.id]; return it.perm ? it.perm.indexOf(q.answer) : q.answer })
    await p.locator('.choice').nth(k).click(); await p.waitForTimeout(80)
    const chk = p.locator('button:has-text("Check")'); if (await chk.count()) { await chk.first().click(); await p.waitForTimeout(150) }
    const r = await p.evaluate(() => {
      const o = { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, figs: 0, min: 99, right: !!document.querySelector('.choice.is-right') && !document.querySelector('.choice.is-wrong') }
      document.querySelectorAll('main svg.fg, .page svg.fg').forEach(x => { const w = x.getBoundingClientRect().width; if (!w) return; o.figs++; const z = w / x.viewBox.baseVal.width; x.querySelectorAll('text').forEach(t => { if (t.textContent.trim()) o.min = Math.min(o.min, parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize) * z) }) })
      o.pic = !!document.querySelector('.ex-picture'); return o
    })
    seen.add(id); if (r.over > 0) wide.push(id + ' ' + r.over); if (r.min < 9) small.push(id + ' ' + r.min.toFixed(1)); if (!r.pic) errs.push(id + ' no picture block'); if (r.right) right++
    if (shots.includes(id)) await p.screenshot({ path: __dirname + '/out/q-' + id + '.png', fullPage: true })
    const next = p.locator('button:has-text("Next")'); if (await next.count()) { await next.first().click(); await p.waitForTimeout(120) }
  }
  console.log(seen.size + ' questions at ' + width + ' px | sideways scrolling: ' + (wide.join(', ') || 'none') + ' | words under 9 px: ' + (small.join(', ') || 'none') + ' | marked right: ' + right + ' | errors: ' + (errs.join(' | ') || 'none'))
  await b.close()
})()
