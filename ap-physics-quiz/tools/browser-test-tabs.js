// Browser test of the Adaptive, Free-body, Free response, builder and Results tabs in one profile.
const { chromium } = require('playwright')
const SHOTS = (process.env.SHOTS || require('os').tmpdir()) + '/'
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } })
  const errs = []
  p.on('pageerror', e => errs.push('pageerror: ' + e.message))
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
  const base = (process.env.BASE || 'http://127.0.0.1:8766/index.html')
  const say = (...a) => console.log(...a)
  const nav = () => p.$eval('.top-nav a[aria-current="page"]', e => e.textContent).catch(() => 'none')
  const h1 = () => p.$eval('h1', e => e.textContent).catch(() => 'NO H1')

  // --- Adaptive: answer 4 questions with the keyboard
  await p.goto(base + '#adaptive'); await p.waitForTimeout(600)
  for (let i = 0; i < 4; i++) {
    const head = await p.$eval('.q-num', e => e.textContent).catch(() => '?')
    await p.keyboard.press('b'); await p.waitForTimeout(150)
    const multi = await p.$('.multi-hint')
    if (multi) { await p.keyboard.press('c'); await p.waitForTimeout(100) }
    await p.keyboard.press('Enter'); await p.waitForTimeout(250)
    const note = await p.$eval('.note[role="status"]', e => e.textContent.slice(0, 60)).catch(() => 'NO NOTE')
    const remember = await p.$$eval('.ex-block.key', a => a.length)
    say('adaptive', head, '|', note, '| remember blocks:', remember)
    if (i === 0) await p.screenshot({ path: SHOTS + 'adaptive-checked.png', fullPage: true })
    await p.waitForTimeout(450); await p.keyboard.press('Enter'); await p.waitForTimeout(250)
  }
  say('adaptive stat:', await p.$$eval('.ad-stat b', a => a.map(x => x.textContent).join(' / ')))

  // --- Free-body diagrams: draw gravity down and normal up on task 1, then check
  await p.goto(base + '#diagrams'); await p.waitForTimeout(600)
  const chipNames = await p.$$eval('.fchips button', a => a.map(x => x.textContent))
  say('fbd chips:', chipNames.join(', '))
  const task = await p.$eval('.q-stem', e => e.textContent.slice(0, 90))
  say('fbd task 1:', task)
  const cv = await p.$('svg.canvas'); await cv.scrollIntoViewIfNeeded()
  const box = await cv.boundingBox()
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2
  async function drag(name, dx, dy) {
    const btn = p.locator('.fchips button', { hasText: name }).first()
    await btn.click(); await p.waitForTimeout(100)
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + dx, cy + dy, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(150)
  }
  const grav = chipNames.find(n => /grav|weight/i.test(n)), norm = chipNames.find(n => /normal/i.test(n))
  if (grav) await drag(grav, 0, box.height * 0.25)
  if (norm) await drag(norm, 0, -box.height * 0.25)
  say('fbd rows:', await p.$$eval('.frow', a => a.map(x => x.querySelector('b').textContent + ' ' + x.querySelectorAll('input')[0].value + '° len ' + x.querySelectorAll('input')[1].value).join('; ')))
  await p.locator('button', { hasText: 'Check diagram' }).click(); await p.waitForTimeout(200)
  say('fbd feedback:', await p.$eval('[aria-live="polite"]', e => e.textContent.slice(0, 160)).catch(() => 'none'))
  await p.screenshot({ path: SHOTS + 'fbd-checked.png', fullPage: true })
  await p.locator('button', { hasText: 'Next diagram' }).click(); await p.waitForTimeout(300)
  say('fbd after next:', await p.$eval('.q-num', e => e.textContent))

  // --- Free response gallery: Practise the first question
  await p.goto(base + '#frq'); await p.waitForTimeout(600)
  await p.screenshot({ path: SHOTS + 'frq-gallery.png', fullPage: true })
  const cards = await p.$$eval('.frq-card', a => a.length)
  say('frq cards:', cards)
  await p.locator('button', { hasText: 'Practice' }).first().click(); await p.waitForTimeout(600)
  say('frq practise ->', await h1(), '| tab:', await nav(), '| hash', await p.evaluate(() => location.hash))
  // intro screen may need a start button
  const startBtn = p.locator('button', { hasText: /^Start|Begin/ }).first()
  if (await startBtn.count()) { await startBtn.click(); await p.waitForTimeout(400) }
  say('frq session head:', await p.$eval('.frq-head, .q-head', e => e.textContent.slice(0, 80)).catch(() => 'none'))
  const ta = p.locator('textarea').first()
  if (await ta.count()) { await ta.fill('Test answer for part a.'); await p.waitForTimeout(700) }
  await p.goto(base + '#frq'); await p.waitForTimeout(500)
  say('frq resume card present:', !!(await p.$('text=Pick up where you left off')))

  // --- Builder
  await p.goto(base + '#build'); await p.waitForTimeout(500)
  say('build ->', await h1(), '| tab:', await nav())
  await p.screenshot({ path: SHOTS + 'build.png', fullPage: true })

  // --- Results after adaptive answers
  await p.goto(base + '#results'); await p.waitForTimeout(600)
  say('results ->', await h1(), '| sections:', await p.$$eval('h2', a => a.map(x => x.textContent).join(' | ')))
  await p.screenshot({ path: SHOTS + 'results-after.png', fullPage: true })

  // --- Study guide
  await p.goto(base + '#study'); await p.waitForTimeout(500)
  await p.screenshot({ path: SHOTS + 'study-full.png', fullPage: true })
  say('study h2s:', await p.$$eval('h2', a => a.length))

  // --- Dark theme and phone width on quiz
  await p.emulateMedia({ colorScheme: 'dark' })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.goto(base + '#quiz'); await p.waitForTimeout(500)
  await p.screenshot({ path: SHOTS + 'quiz-dark-phone.png', fullPage: false })
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  say('phone horizontal overflow px:', overflow)
  await p.goto(base + '#adaptive'); await p.waitForTimeout(500)
  await p.screenshot({ path: SHOTS + 'adaptive-dark-phone.png', fullPage: false })
  say('phone overflow adaptive:', await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
  await p.goto(base + '#diagrams'); await p.waitForTimeout(500)
  say('phone overflow diagrams:', await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
  await p.screenshot({ path: SHOTS + 'diagrams-dark-phone.png', fullPage: false })

  say(errs.join('\n') || 'no errors')
  await b.close()
})()
