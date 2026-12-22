// the practice pages once Unit 3 has questions: node t8/homeshot.js BASE
const { chromium } = require('playwright')
;(async () => {
  const base = process.argv[2], b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 390, height: 800 } })
  p.on('pageerror', e => errs.push(e.message))
  for (const [h, n] of [['quiz', 'home'], ['progress', 'progress'], ['learn', 'learn'], ['learn-3.1', 'lesson'], ['adaptive', 'adaptive'], ['build', 'build']]) {
    await p.goto(base + '#' + h); await p.waitForTimeout(700)
    const t = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: (document.querySelector('h1') || {}).textContent, eb: (document.querySelector('.hero .eyebrow') || {}).textContent, way: (document.body.innerText.match(/[^.\n]*on their way[^.\n]*/g) || []).slice(0, 3) }))
    console.log(h, JSON.stringify(t)); if (h === 'quiz') await p.screenshot({ path: __dirname + '/out/h-' + n + '.png', fullPage: true })
    if (h === 'learn-3.1') console.log((await p.$$eval('.lesson button', a => a.slice(-6).map(x => x.textContent))).join(' | '))
  }
  console.log('errors', errs); await b.close()
})()
