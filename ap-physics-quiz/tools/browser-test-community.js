// The Ask a question and Teacher format tabs, with a pretend Claude, database and photo store.
// Plays three people: the page owner, a friend who may save (a Contributor) and a friend who may not (outside the organization).
// Usage (local server running): node tools/browser-test-community.js   (BASE sets the address)
const { chromium } = require('playwright')
const base = process.env.BASE || 'http://127.0.0.1:8766/index.html'
const db = new Map(), blobs = new Set(), prompts = []
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
let fails = 0
const ok = (cond, what) => { console.log((cond ? 'PASS ' : 'FAIL ') + what); if (!cond) fails++ }
// someone else's question and photos, sent before the owner opens the page
db.set('asks/u_friend', { last: 1 })
db.set('asks/u_friend/items/a1', { at: 1765000000000, q: 'Why is the normal force less than mg on a ramp?', topic: '2.6', a: 'Step 1. Only the perpendicular part of gravity is balanced by the normal force.', photos: [] })
db.set('formats/u_friend', { last: 1 })
db.set('formats/u_friend/items/f1', { at: 1765000000000, unit: 2, topic: '', kind: 'Quiz or test', note: 'Every question has a free-body diagram to draw.', photos: ['b_seed'] })
blobs.add('b_seed')

;(async () => {
  const b = await chromium.launch(), errs = []
  async function person(label, who) {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } })
    await ctx.route('**/_blob/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }))
    await ctx.exposeFunction('dbOp', (op, path, v, asWho) => {
      const segs = path.split('/').length
      if (op === 'get') return db.has(path) ? db.get(path) : null
      if (op === 'list') { // the documents directly in a collection
        return [...db.keys()].filter(k => k.startsWith(path + '/') && k.split('/').length === segs + 1).map(k => ({ id: k.split('/').pop(), data: db.get(k) }))
      }
      // writes: an outside visitor may write nothing; others only their own saved progress, their own asks/formats, or (the owner) anything
      const own = path.startsWith('data/users/' + asWho.uid + '/') || path.startsWith('asks/' + asWho.uid) || path.startsWith('formats/' + asWho.uid)
      if (asWho.level === 'view' || (!asWho.owner && !own)) return 'refused'
      if (op === 'set') db.set(path, v); else db.delete(path)
      return true
    })
    await ctx.exposeFunction('assetOp', (op, id) => { if (op === 'up') { const n = 'b_' + label + blobs.size; blobs.add(n); return n } blobs.delete(id); return true })
    await ctx.exposeFunction('samplePrompt', (p, n) => { prompts.push({ label, p, n }); return true })
    await ctx.addInitScript(w => {
      const me = JSON.parse(w)
      const snap = (id, d) => ({ id, exists: !!d, data: () => d || undefined, metadata: { fromCache: false } })
      const write = (op, path, v) => window.dbOp(op, path, v, me).then(r => { if (r === 'refused') throw { code: 'invalid_argument', message: 'not allowed' } })
      const ref = path => ({ get: () => window.dbOp('get', path).then(d => snap(path.split('/').pop(), d)), set: v => write('set', path, v), delete: () => write('delete', path) })
      const query = (path, ord) => ({
        orderBy: (f, dir) => query(path, { f, dir }), limit: () => query(path, ord),
        get: () => window.dbOp('list', path).then(list => {
          if (ord) list.sort((a, c) => (ord.dir === 'desc' ? -1 : 1) * ((a.data[ord.f] || 0) - (c.data[ord.f] || 0)))
          return { docs: list.map(x => snap(x.id, x.data)) }
        }) })
      const dbApi = { doc: ref, collection: c => Object.assign(query(c), { doc: n => ref(c + '/' + n) }) }
      const user = { id: () => Promise.resolve(me.uid), isOwner: () => Promise.resolve(!!me.owner), can: () => Promise.resolve(me.level === 'view' ? null : true),
        profiles: ids => Promise.resolve(Object.fromEntries(ids.map(i => [i, { name: i === 'u_friend' ? 'Friend One' : 'Friend Two' }]))) }
      const assets = me.level === 'view' ? null : { upload: () => window.assetOp('up').then(id => ({ id, url: '/_blob/' + id })), delete: id => window.assetOp('del', id) }
      const sample = me.deny ? () => Promise.reject({ code: 'not_granted', message: 'the viewer has not allowed Claude access for this artifact' }) : (p, o) => window.samplePrompt(p, (o.images || []).length).then(() => new Promise(res => {
        const text = '1. What the question asks: the time to go up and come back down.\n2. The idea: free fall, a = -9.8 m/s^2 the whole time.\nTOPIC: 1.3'
        setTimeout(() => { o.onText && o.onText({ text: text.slice(0, 40) }) }, 50)
        setTimeout(() => { o.onText && o.onText({ text }); res({ text }) }, 150)
      }))
      sample.limits = () => Promise.resolve({ images: true })
      const has = k => !(me.public && (k === 'user' || k === 'sample' || k === 'assets'))
      window.claude = { use: k => new Promise(r => setTimeout(() => r(!has(k) ? null : k === 'db' ? dbApi : k === 'user' ? user : k === 'assets' ? assets : k === 'sample' ? sample : null), 300)) }
    }, JSON.stringify(who))
    const p = await ctx.newPage()
    p.on('pageerror', e => errs.push(label + ' pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(label + ' console: ' + m.text()) })
    return p
  }
  const toasts = p => p.$$eval('.toast', a => a.map(x => x.textContent))
  const state = p => p.evaluate(() => window.App.S.state)
  async function ask(p, q, withPhoto) {
    await p.fill('#ask-text', q)
    if (withPhoto) await p.setInputFiles('input[type=file]', { name: 'q.png', mimeType: 'image/png', buffer: PNG })
    await p.waitForTimeout(400)
    await p.click('button:has-text("Explain step by step")')
    await p.waitForTimeout(1500)
  }

  // ---------- the owner ----------
  const O = await person('owner', { uid: 'u_owner', owner: true, level: 'admin' })
  await O.goto(base + '#ask'); await O.waitForTimeout(1500)
  ok(await O.locator('text=Questions your friends asked').count() === 1, 'owner sees the friends\' questions section')
  ok(await O.locator('.ask-item', { hasText: 'normal force less than mg' }).count() === 1, 'owner sees a friend\'s question')
  ok(await O.locator('.ask-item', { hasText: 'Friend One' }).count() === 1, 'the friend\'s name comes from their profile')
  ok(!(await O.locator('#ask-text').isDisabled()) && !(await O.locator('button:has-text("Explain step by step")').isDisabled()), 'opened straight on the tab, the owner can still ask once Claude connects')
  await ask(O, 'A ball is thrown up at 12 m/s. How long until it comes back?', true)
  const ans = await O.locator('.ask-answer').first().textContent()
  ok(/free fall/.test(ans) && !/TOPIC/.test(ans), 'the answer shows, without the topic line')
  ok(prompts.length === 1 && prompts[0].n === 1 && /banked/.test(prompts[0].p) && /TOPIC: <id>/.test(prompts[0].p), 'the photo and the course limits go to Claude')
  ok(await O.locator('.ask-practice', { hasText: '1.3' }).count() === 1, 'a practice card for the topic follows')
  let st = await state(O)
  ok(st.asks.length === 1 && st.asks[0].topic === '1.3' && st.asked['1.3'] && st.asked['1.3'].n === 1, 'the question and its topic are saved in the owner\'s progress')
  await O.waitForTimeout(2200)
  ok(!db.has('asks/u_owner/items/' + st.asks[0].id), 'the owner\'s own question is not copied to the shared list')
  const saved = JSON.parse(db.get('data/users/u_owner/state').json)
  ok(saved.asks && saved.asks.length === 1 && saved.asked['1.3'], 'saved progress (synced) includes the question')
  await O.goto(base + '#results'); await O.waitForTimeout(800)
  await O.goto(base + '#quiz'); await O.waitForTimeout(800)
  const recs = await O.evaluate(() => window.Engine.recommend(window.App.S.state, null).quizzes.map(r => r.key))
  ok(recs[0] === 'asked', 'follow-up quizzes start with the topics asked about: ' + recs.join(','))
  await O.goto(base + '#ask'); await O.waitForTimeout(800)
  await O.click('.ask-item summary >> nth=0'); await O.waitForTimeout(200)
  await O.click('button:has-text("Practice this topic")'); await O.waitForTimeout(300)
  await O.click('button:has-text("Practice 6 questions")'); await O.waitForTimeout(1200)
  const sess = await O.evaluate(() => { const s = window.App.S.session; return s && s.items.map(it => it.topic || (window.App.S.B.q[it.id] || {}).topic) })
  ok(!!sess && sess.length >= 4, 'the practice quiz starts, ' + (sess ? sess.length : 0) + ' questions')
  ok(!!sess && sess.filter(t => t === '1.3').length >= 4, 'most of its questions are on topic 1.3: ' + JSON.stringify(sess))
  await O.evaluate(() => { window.App.S.session = null; window.Store.save('session', null) })
  await O.goto(base + '#ask'); await O.waitForTimeout(800)
  await O.click('.ask-item summary >> nth=0'); await O.waitForTimeout(200)
  await O.click('button:has-text("Practice this topic")'); await O.waitForTimeout(300)
  await O.click('button:has-text("Adaptive practice")'); await O.waitForTimeout(1200)
  st = await state(O)
  ok(st.ad && st.ad.scope === '1.3' && !('adScope' in st), 'adaptive practice switches to the topic')
  // with a question already checked in adaptive practice, the switch still happens and Next moves into the topic
  await O.evaluate(() => { window.App.S.state.ad.scope = 'all'; window.App.saveState() }); await O.goto(base + '#quiz'); await O.goto(base + '#adaptive'); await O.waitForTimeout(800)
  await O.locator('.choice').first().click(); await O.waitForTimeout(150)
  const chk = O.locator('button', { hasText: /^Check/ }); if (await chk.count()) await chk.first().click()
  await O.waitForTimeout(200)
  await O.goto(base + '#ask'); await O.waitForTimeout(800)
  await O.click('.ask-item summary >> nth=0'); await O.click('button:has-text("Practice this topic")'); await O.waitForTimeout(300)
  await O.click('button:has-text("Adaptive practice")'); await O.waitForTimeout(800)
  st = await state(O)
  ok(st.ad.scope === '1.3' && st.ad.checked, 'switching topic keeps the checked question on screen')
  await O.locator('button', { hasText: /^Next/ }).first().click(); await O.waitForTimeout(600)
  st = await state(O)
  const nextTopic = await O.evaluate(() => { const A = window.App.S.state.ad; return (window.App.S.B.q[A.cur] || {}).topic })
  ok(nextTopic === '1.3', 'Next moves into the topic: ' + nextTopic)
  // the answer's topic line: hidden, parsed, and never cuts the answer short
  const parse = await O.evaluate(() => { const C = window.App.Community; return [
    C.stripTopic('6. The most common mistake on this topic: forgetting the sign of g.\nTOPIC: 1.4'), C.topicOf('a\nTOPIC: 1.4'),
    C.topicOf('Answer.\n**TOPIC:** 2.5'), C.stripTopic('Answer.\n**TOPIC:** 2.5'), C.topicOf('Answer.\nTOPIC: `2.5`'),
    C.stripTopic('Answer.\nTOPIC: 2.5\n\nGood luck!'), C.topicOf('Answer.\nTOPIC: 2.5\n\nGood luck!'),
    C.stripTopic('Step one.\nTOP', true), C.topicOf('x\nTOPIC: none'), C.stripTopic('Topic: kinematics is fun') ] })
  ok(parse[0] === '6. The most common mistake on this topic: forgetting the sign of g.' && parse[1] === '1.4', 'a last line that mentions "topic:" is kept whole')
  ok(parse[2] === '2.5' && parse[3] === 'Answer.' && parse[4] === '2.5', 'a topic line with stray formatting is still read and hidden')
  ok(parse[5] === 'Answer.\n\nGood luck!' && parse[6] === '2.5', 'a topic line followed by more text is hidden and read')
  ok(parse[7] === 'Step one.' && parse[8] === null && parse[9] === 'Topic: kinematics is fun', 'while streaming the start of the topic line is hidden; "none" and ordinary text are left alone: ' + JSON.stringify(parse.slice(7)))
  // teacher format, as the owner
  await O.goto(base + '#format'); await O.waitForTimeout(1500)
  ok(await O.locator('text=Review queue').count() === 1 && await O.locator('.seg-b', { hasText: 'Waiting (1)' }).count() === 1, 'the review queue shows one waiting')
  ok(await O.locator('.fmt-card', { hasText: 'free-body diagram to draw' }).count() === 1, 'the friend\'s note shows')
  await O.click('.fmt-card .ph-btn'); await O.waitForTimeout(300)
  ok(await O.locator('.ph-full').count() === 1, 'a photo opens full size'); await O.keyboard.press('Escape'); await O.waitForTimeout(300)
  await O.click('.fmt-card button:has-text("Approve")'); await O.waitForTimeout(500)
  const rv = db.get('reviews/u_friend/items/f1') || {}
  ok(rv.status === 'approved' && JSON.stringify(rv.photos) === '["b_seed"]', 'approving saves the decision, with exactly the photos approved')
  ok(await O.locator('.seg-b', { hasText: 'Approved (1)' }).count() === 1, 'the counts update')
  // the sender swaps the photos after approval: it goes back to waiting
  db.set('formats/u_friend/items/f1', Object.assign({}, db.get('formats/u_friend/items/f1'), { photos: ['b_swapped'] }))
  await O.goto(base + '#quiz'); await O.goto(base + '#format'); await O.waitForTimeout(1500)
  ok(await O.locator('.seg-b', { hasText: 'Waiting (1)' }).count() === 1 && await O.locator('.fmt-card', { hasText: 'Changed since it was approved' }).count() === 1, 'photos changed after approval need approving again')
  await O.click('.fmt-card button:has-text("Approve")'); await O.waitForTimeout(500)
  ok(JSON.stringify((db.get('reviews/u_friend/items/f1') || {}).photos) === '["b_swapped"]', 'approving again records the new photos')
  await O.setInputFiles('form input[type=file]', { name: 't.png', mimeType: 'image/png', buffer: PNG }); await O.waitForTimeout(400)
  await O.click('button:has-text("Add to the approved list")'); await O.waitForTimeout(1200)
  const ownFmt = [...db.keys()].filter(k => k.startsWith('formats/u_owner/items/'))
  ok(ownFmt.length === 1 && (db.get('reviews/u_owner/items/' + ownFmt[0].split('/').pop()) || {}).status === 'approved' && db.has('formats/u_owner'), 'the owner\'s own photos go straight to approved')

  // ---------- a friend who may save ----------
  const F = await person('friend', { uid: 'u_friend2', owner: false, level: 'interact' })
  await F.goto(base + '#ask'); await F.waitForTimeout(1500)
  ok(await F.locator('.note', { hasText: 'The page owner can see the questions you ask' }).count() === 1, 'the friend is told the owner sees their questions')
  ok(await F.locator('text=Questions your friends asked').count() === 0, 'the friend does not see the owner\'s inbox')
  await ask(F, 'Two blocks are pushed together on ice. Which force is bigger?', true)
  await F.waitForTimeout(800)
  const fq = [...db.keys()].filter(k => k.startsWith('asks/u_friend2/items/'))
  ok(fq.length === 1 && db.get(fq[0]).photos.length === 1 && /free fall/.test(db.get(fq[0]).a), 'the friend\'s question, photo and answer reach the owner')
  ok(db.has('asks/u_friend2'), 'with an index entry the owner can list')
  await O.goto(base + '#ask'); await O.waitForTimeout(1500)
  ok(await O.locator('.ask-item', { hasText: 'Two blocks are pushed together' }).count() === 1 && await O.locator('.ask-item', { hasText: 'Friend Two' }).count() === 1, 'the owner sees the new question with the friend\'s name')
  await F.goto(base + '#format'); await F.waitForTimeout(1500)
  ok(await F.locator('text=Review queue').count() === 0 && await F.locator('button:has-text("Send for review")').count() === 1, 'the friend gets the send form, not the queue')
  await F.click('button:has-text("Send for review")'); await F.waitForTimeout(300)
  ok((await toasts(F)).some(t => /Add at least one photo/.test(t)), 'sending with no photo asks for one')
  await F.setInputFiles('form input[type=file]', { name: 'w.png', mimeType: 'image/png', buffer: PNG }); await F.waitForTimeout(400)
  await F.fill('#fmt-note', 'Answers need units.')
  await F.click('button:has-text("Send for review")'); await F.waitForTimeout(1500)
  const ff = [...db.keys()].filter(k => k.startsWith('formats/u_friend2/items/'))
  ok(ff.length === 1 && db.get(ff[0]).note === 'Answers need units.' && db.get(ff[0]).photos.length === 1, 'the friend\'s photos are sent for review')
  ok(await F.locator('.fmt-card', { hasText: 'Waiting for review' }).count() === 1, 'the friend sees it waiting')
  await F.click('.fmt-card button:has-text("Delete")'); await F.waitForTimeout(300)
  await F.click('.dlg-foot button:has-text("Delete")'); await F.waitForTimeout(600)
  ok(![...db.keys()].some(k => k.startsWith('formats/u_friend2/items/')), 'the friend can delete it before review')
  ok(![...db.keys()].some(k => k.startsWith('reviews/u_friend2')), 'and cannot write decisions')
  // deleting a question removes it from the owner's list, with its photos
  await F.goto(base + '#ask'); await F.waitForTimeout(1500)
  const fdoc = [...db.keys()].find(k => k.startsWith('asks/u_friend2/items/')), fpics = db.get(fdoc).photos
  await F.click('.ask-item summary >> nth=0'); await F.waitForTimeout(200)
  await F.click('.ask-item button:has-text("Delete") >> nth=0'); await F.waitForTimeout(800)
  ok(!db.has(fdoc) && fpics.every(id => !blobs.has(id)), 'deleting a question removes the owner\'s copy and its photos')
  ok((await state(F)).asksGone.length === 1, 'and it is remembered as deleted')
  // a question sent long ago (no longer in the last 20) can still be deleted
  db.set('asks/u_friend2/items/old1', { at: 1700000000000, q: 'An old question about friction', topic: '2.8', a: 'Old answer.', photos: [] })
  await F.reload(); await F.waitForTimeout(1800)
  ok(await F.locator('text=Sent earlier').count() === 1 && await F.locator('.ask-item', { hasText: 'An old question about friction' }).count() === 1, 'older questions sent to the owner are listed under Sent earlier')
  await F.click('.ask-item:has-text("An old question") summary'); await F.click('.ask-item:has-text("An old question") button:has-text("Delete")'); await F.waitForTimeout(600)
  ok(!db.has('asks/u_friend2/items/old1'), 'and can be deleted there')

  // ---------- a friend from outside the organization ----------
  const V = await person('outside', { uid: 'u_out', owner: false, level: 'view' })
  const before = db.size
  await V.goto(base + '#ask'); await V.waitForTimeout(1500)
  ok(await V.locator('.note', { hasText: 'Your questions are kept in this browser only' }).count() === 1, 'an outside friend is told their questions stay private')
  await ask(V, 'What is the acceleration at the top of the throw?', false)
  ok(/free fall/.test(await V.locator('.ask-answer').first().textContent()), 'an outside friend still gets an answer')
  await V.waitForTimeout(2500)
  ok(db.size === before, 'nothing is written to the database for them')
  ok(!(await toasts(V)).some(t => /problem/i.test(t)), 'with no error message')
  ok(await V.evaluate(() => JSON.parse(localStorage.getItem('ap1-final.state')).asks.length) === 1, 'their question is kept in their browser')
  await V.goto(base + '#format'); await V.waitForTimeout(1500)
  ok(await V.locator('text=You cannot send photos from here').count() === 1, 'the format tab explains they cannot send photos')

  // ---------- someone on the public link the platform tells the page nothing about, with Claude unavailable ----------
  const P = await person('public', { uid: 'u_pub', owner: false, level: 'view', public: true })
  await P.goto(base + '#ask'); await P.waitForTimeout(1500)
  ok(await P.locator('.note-warn', { hasText: 'Claude is not available' }).count() === 1 && await P.locator('button:has-text("Explain step by step")').isDisabled(), 'with Claude unavailable the Ask tab says so and the button is off')
  await P.goto(base + '#format'); await P.waitForTimeout(1500)
  ok(await P.locator('text=You cannot send photos from here').count() === 1, 'a public-link visitor is told how to send photos instead')

  // ---------- someone who chose "Don't allow" in the box Claude.ai shows ----------
  const D = await person('denied', { uid: 'u_den', owner: false, level: 'view', deny: true })
  await D.goto(base + '#ask'); await D.waitForTimeout(1500)
  ok(await D.locator('.fine', { hasText: 'Allow use of Claude' }).count() >= 1, 'the Ask tab says to choose Allow use of Claude when Claude.ai asks')
  await ask(D, 'Why does a dropped ball speed up?', false)
  const said = await D.locator('.ask-answer').first().textContent()
  ok(/Don’t allow/.test(said) && /reload this page/.test(said) && /Allow use of Claude/.test(said), 'after Don’t allow the answer says how to get the box back: ' + said.slice(0, 80))
  ok(!(await D.locator('button:has-text("Explain step by step")').isDisabled()), 'and the button stays on')
  ok(await D.evaluate(() => document.documentElement.classList.contains('has-ai')), 'and the other Ask Claude buttons stay')

  // ---------- phone layout: all eight tabs fit ----------
  const ph = await (await b.newContext({ viewport: { width: 375, height: 800 } })).newPage()
  await ph.goto(base + '#ask'); await ph.waitForTimeout(1200)
  const nav = await ph.$$eval('.top-nav a', a => a.map(x => { const r = x.getBoundingClientRect(); return [r.left >= 0 && r.right <= 376, r.height] }))
  ok(nav.length === 9 && nav.every(n => n[0] && n[1] <= 48), 'on a phone every tab is visible: ' + JSON.stringify(nav))
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= 376), 'the Ask tab does not scroll sideways on a phone')

  const real = errs.filter(e => !/Failed to load resource/.test(e))
  console.log(real.length ? real.join('\n') : 'no errors')
  console.log(fails ? fails + ' failed' : 'all passed')
  await b.close()
  process.exit(fails || real.length ? 1 : 0)
})()
