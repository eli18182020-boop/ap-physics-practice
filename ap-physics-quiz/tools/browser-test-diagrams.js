// The Picture it block in answer explanations: every question with diagrams shows them, none fails to draw,
// generated questions draw theirs again from the generator after a reload, and free-response model answers draw theirs.
// Usage (local server running): node tools/browser-test-diagrams.js   (BASE sets the address)
const { chromium } = require('playwright')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
let fails = 0
const ok = (cond, what) => { console.log((cond ? 'PASS ' : 'FAIL ') + what); if (!cond) fails++ }

;(async () => {
  const b = await chromium.launch(), errs = []
  for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 1000, height: 900 }, colorScheme: theme })
    p.on('pageerror', e => errs.push(theme + ' pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(theme + ' console: ' + m.text()) })
    await p.goto(base); await p.waitForTimeout(2500)
    const r = await p.evaluate(() => {
      const B = Engine.bank(), out = { n: 0, figs: 0, bad: [], gen: { defs: 0, withFigs: 0, bad: [] }, frq: { n: 0, bad: [] } }
      const host = document.createElement('div'); document.body.appendChild(host)
      Object.keys(B.q).forEach(id => {
        const q = B.q[id]
        if (!q.explainFigures) return
        out.n++
        const perm = q.choices.map((c, i) => i)
        host.textContent = ''
        host.appendChild(App.renderExplain({ item: { id, topic: q.topic, perm }, answer: Array.isArray(q.answer) ? q.answer : q.answer }))
        const block = host.querySelector('.ex-picture'), figs = block ? block.querySelectorAll('figure') : []
        out.figs += figs.length
        if (!block) out.bad.push(id + ': no Picture it block')
        else if (figs.length !== q.explainFigures.length) out.bad.push(id + ': ' + figs.length + ' of ' + q.explainFigures.length + ' figures')
        else if (block.querySelector('.fig-fallback')) out.bad.push(id + ': a figure did not draw')
        else if ([...figs].some(f => { const x = f.querySelector('svg') || f.querySelector('table'); return !x || x.getBoundingClientRect().width < 40 })) out.bad.push(id + ': a figure is empty')
      })
      // generated questions: the figures are left out of saved tests and drawn again from the generator and seed
      Gen.list().forEach(def => {
        out.gen.defs++
        const q = Gen.make(def.id, 12345)
        if (!q.explainFigures) return
        out.gen.withFigs++
        const saved = JSON.parse(JSON.stringify(q))
        if (saved.explainFigures) out.gen.bad.push(def.id + ': figures were saved with the question')
        const figs = App.explainFigs({ id: q.id, gen: def.id, seed: 12345, topic: q.topic, perm: [0, 1, 2, 3], q: saved }, saved)
        if (!figs || figs.length !== q.explainFigures.length) out.gen.bad.push(def.id + ': not drawn again after a reload')
        host.textContent = ''
        host.appendChild(App.renderExplain({ item: { id: q.id, gen: def.id, seed: 12345, topic: q.topic, perm: q.choices.map((c, i) => i), q: saved }, answer: 0 }))
        if (host.querySelector('.fig-fallback') || !host.querySelector('.ex-picture')) out.gen.bad.push(def.id + ': a figure did not draw')
      })
      Object.keys(B.frq).forEach(id => B.frq[id].parts.forEach(part => {
        ;(part.modelFigures || []).forEach(f => {
          if (f.type !== 'fbd' && f.type !== 'scene') return
          out.frq.n++
          const node = Fig.render(f)
          if (node.classList.contains('fig-fallback')) out.frq.bad.push(id + ' ' + part.label + ': a figure did not draw')
        })
      }))
      host.remove()
      return out
    })
    if (theme === 'light') {
      console.log(r.n + ' questions with diagrams (' + r.figs + ' figures); ' + r.gen.withFigs + ' of ' + r.gen.defs + ' generators; ' + r.frq.n + ' free-response diagrams')
      ok(r.n > 0, 'some questions have diagrams')
    }
    ok(!r.bad.length, theme + ': every question’s diagrams draw in its explanation' + (r.bad.length ? ': ' + r.bad.slice(0, 8).join('; ') : ''))
    ok(!r.gen.bad.length, theme + ': generated questions draw theirs, also after a reload' + (r.gen.bad.length ? ': ' + r.gen.bad.slice(0, 8).join('; ') : ''))
    ok(!r.frq.bad.length, theme + ': free-response model answers draw theirs' + (r.frq.bad.length ? ': ' + r.frq.bad.join('; ') : ''))
    await p.close()
  }
  // a phone: the diagrams shrink to fit instead of scrolling sideways
  const ph = await b.newPage({ viewport: { width: 375, height: 800 } })
  await ph.goto(base); await ph.waitForTimeout(2500)
  const wide = await ph.evaluate(() => {
    const B = Engine.bank(), id = Object.keys(B.q).find(k => B.q[k].explainFigures)
    if (!id) return null
    const q = B.q[id], main = document.querySelector('main') || document.body
    main.textContent = ''
    main.appendChild(App.renderExplain({ item: { id, topic: q.topic, perm: q.choices.map((c, i) => i) }, answer: q.answer }))
    return [...document.querySelectorAll('.ex-picture figure')].map(f => f.getBoundingClientRect().right)
  })
  ok(wide && wide.every(x => x <= 376), 'on a phone the diagrams fit the screen: ' + JSON.stringify(wide))
  const real = errs.filter(e => !/Failed to load resource/.test(e))
  console.log(real.length ? real.join('\n') : 'no errors')
  console.log(fails ? fails + ' failed' : 'all passed')
  await b.close()
  process.exit(fails || real.length ? 1 : 0)
})()
