// Free-response answer forms (tick boxes, agree or disagree, Greatest-to-Least ranking) and graph-paper pads, on every
// class-style question that uses them: answers save as text, come back after a reload, and show in the scoring view.
const { chromium } = require('playwright')
;(async () => {
  const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } })
  const p = await ctx.newPage()
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
  let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++ }
  await p.goto(base + '#frq'); await p.waitForTimeout(900)
  const list = await p.evaluate(() => Object.values(window.App.S.B.frq).filter(f => f.parts.some(x => x.form || (x.pads || []).some(d => d.kind === 'grid'))).map(f => ({ id: f.id, parts: f.parts.map(x => ({ label: x.label, form: x.form || null, grid: (x.pads || []).filter(d => d.kind === 'grid').length })) })))
  ok(list.length >= 1, 'questions with answer forms or graph paper: ' + list.map(f => f.id).join(', '))
  for (const f of list) {
    await p.evaluate(id => { window.App.S.session = null; window.App.start({ kind: 'frq', title: 'Forms test', tab: 'frq', ids: [], frqIds: [id], nMcq: 0, mode: 'study', timed: false }) }, f.id)
    await p.waitForTimeout(700)
    const begin = p.locator('button:has-text("Begin")'); if (await begin.count()) { await begin.first().click(); await p.waitForTimeout(400) }
    const want = {}
    for (const [k, part] of f.parts.entries()) {
      const sec = p.locator('.frq-part').nth(k)
      if (part.grid) ok(await sec.locator('svg.pad .pad-grid').count() > 0, f.id + ' ' + part.label + ' has graph paper for the free-body diagram')
      if (!part.form) continue
      ok(await sec.locator('textarea').count() === 0, f.id + ' ' + part.label + ' shows the ' + part.form.kind + ' form instead of a text box')
      if (part.form.kind === 'check') { await sec.locator('.fm-opt').nth(0).click(); await sec.locator('.fm-opt').nth(part.form.options.length - 1).click(); want[part.label] = part.form.options[0] + ', ' + part.form.options[part.form.options.length - 1] }
      if (part.form.kind === 'pick') { await sec.locator('.fm-opt').nth(1).click(); want[part.label] = part.form.options[1] }
      if (part.form.kind === 'rank') {
        const it = part.form.items
        await sec.locator('.fm-box').nth(0).fill(it[1].toLowerCase()); await sec.locator('.fm-box').nth(1).fill(it[0] + '=' + it[2])
        want[part.label] = it[1] + ' > ' + it[0] + ' = ' + it[2]
      }
    }
    await p.waitForTimeout(1000)
    const got = await p.evaluate(id => Object.assign({}, (window.App.S.session.frqText || {})[id]), f.id)
    ok(Object.keys(want).every(l => got[l] === want[l]), f.id + ' answers are kept as text: ' + JSON.stringify(got))
    await p.reload(); await p.waitForTimeout(1200)
    const resume = p.locator('button:has-text("Resume"), button:has-text("Continue")'); if (await resume.count()) { await resume.first().click(); await p.waitForTimeout(600) }
    if (!(await p.locator('.fm').count())) { await p.goto(base + '#exam'); await p.waitForTimeout(800) }
    const back = await p.evaluate(() => [...document.querySelectorAll('.fm')].map(fm => fm.classList.contains('fm-rank') ? [...fm.querySelectorAll('.fm-box')].map(x => x.value).filter(Boolean).join(' > ') : [...fm.querySelectorAll('input:checked')].map(x => x.value).join(', ')))
    ok(Object.values(want).every(v => back.indexOf(v) >= 0), f.id + ' the forms show the same answers after a reload: ' + JSON.stringify(back))
    // a rank alternative clears the boxes
    const rankIdx = f.parts.findIndex(x => x.form && x.form.kind === 'rank')
    if (rankIdx >= 0) {
      const sec = p.locator('.frq-part').nth(rankIdx)
      await sec.locator('.fm-alt').nth(1).click(); await p.waitForTimeout(900)
      const v = await p.evaluate(a => (window.App.S.session.frqText[a.id] || {})[a.l], { id: f.id, l: f.parts[rankIdx].label })
      ok(v === f.parts[rankIdx].form.alts[1] && (await sec.locator('.fm-box').evaluateAll(xs => xs.every(x => !x.value))), f.id + ' choosing "' + f.parts[rankIdx].form.alts[1] + '" replaces the ranking')
    }
    // phone width: nothing sideways
    await p.setViewportSize({ width: 375, height: 800 }); await p.waitForTimeout(300)
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), f.id + ' no sideways scrolling on a phone')
    await p.screenshot({ path: (process.env.SHOTS || require('os').tmpdir()) + '/forms-' + f.id + '-phone.png', fullPage: true })
    await p.setViewportSize({ width: 1100, height: 900 })
    await p.evaluate(() => { window.App.S.session = null; window.Store.save('session', null) })
  }
  console.log(errs.length ? errs.join('\n') : 'no errors')
  console.log(fails ? fails + ' failed' : 'all passed')
  await b.close()
  if (fails || errs.length) process.exitCode = 1
})()
