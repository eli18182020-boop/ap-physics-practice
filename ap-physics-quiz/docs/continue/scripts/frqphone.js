// free-response questions at phone width, writing screen and scoring screen: node t8/frqphone.js U5A,U5B
const { chromium } = require('playwright')
;(async () => { const ids = process.argv[2].split(','), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } }), errs = []
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await p.goto('http://127.0.0.1:8766/index.html#mcq'); await p.waitForFunction(() => window.App && App.S && App.S.state)
  await p.evaluate(ids => { App.S.session = null; App.start({ kind: 'retry', title: 'Preview', ids: ['p51a'], frqIds: ids, mode: 'study', timed: false }) }, ids); await p.waitForTimeout(300)
  const measure = async (n) => { const r = await p.evaluate(() => { let min = 99; document.querySelectorAll('main svg.fg, .page svg.fg').forEach(x => { const w = x.getBoundingClientRect().width; if (w) x.querySelectorAll('text').forEach(t => { if (t.textContent.trim()) min = Math.min(min, parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize) * w / x.viewBox.baseVal.width) }) }); return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, min: +min.toFixed(1), stage: App.S.session && App.S.session.stage } }); console.log(n, JSON.stringify(r)) }
  for (const st of ['frq', 'score']) for (let i = 0; i < ids.length; i++) { await p.evaluate(([st, i]) => { App.S.session.stage = st; App.S.session.fpos = i; App.rerender() }, [st, i]); await p.waitForTimeout(400); await measure(ids[i] + ' ' + st); await p.screenshot({ path: __dirname + '/out/fp-' + ids[i] + '-' + st + '.png', fullPage: true }) }
  console.log('errors: ' + (errs.join(' | ') || 'none')); await b.close() })()
