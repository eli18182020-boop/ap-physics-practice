// Tests the save module (store.js) against a fake database, including two devices and tabs closed mid-write.
// Uses the app's own merge rules (mergeDoc in app.js). Usage: node tools/test-store.js [app folder]  (exits 1 on failure)
const path = require('path'), fs = require('fs')
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'))
const file = path.join(dir, 'store.js')
const appSrc = fs.readFileSync(path.join(dir, 'app.js'), 'utf8')
const from = appSrc.indexOf('function normalizeState'), to = appSrc.indexOf('/** A saved test or attempt is usable')
if (from < 0 || to < 0) { console.log('FAIL could not find mergeDoc in app.js'); process.exit(1) }
globalThis.Engine = globalThis.Engine || { emptyState: () => ({ v: 1, seen: {}, frqSeen: {}, topics: {}, history: [], seq: 1, prefs: {}, ad: null, fbd: {}, frqWork: {} }) }
const mergeDoc = new Function(appSrc.slice(from, to) + '\nreturn mergeDoc')()

let pass = 0, fails = 0
const ok = (c, m) => { if (c) pass++; else fails++; console.log((c ? 'PASS ' : 'FAIL ') + m) }
const tick = ms => new Promise(r => setTimeout(r, ms))

// one shared database; each "device" has its own localStorage; set/delete can land, hang or fail
const server = {}
let netMode = 'ok' // ok | hang (never answers, not written) | land-hang (written, never answers) | fail | refuse (not allowed)
let reachable = true, canWrite = null, setCalls = 0, getDelay = 0
function fakeLS() {
  const m = {}
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v) }, removeItem: k => { delete m[k] },
    key: i => Object.keys(m)[i] || null, get length() { return Object.keys(m).length }, _m: m }
}
function act(write) {
  setCalls++
  if (netMode === 'refuse') return Promise.reject({ code: 'invalid_argument', message: 'not allowed' })
  if (netMode === 'hang') return new Promise(() => {})
  if (netMode === 'fail') return Promise.reject(new Error('offline'))
  write()
  return netMode === 'land-hang' ? new Promise(() => {}) : Promise.resolve()
}
const col = { doc: n => ({
  get: () => { const v = { exists: n in server, data: (d => () => d)(server[n]), metadata: { fromCache: false } }; return getDelay ? new Promise(r => setTimeout(() => r(v), getDelay)) : Promise.resolve(v) },
  set: v => act(() => { server[n] = v }),
  delete: () => act(() => { delete server[n] }) }) }
// other accounts (signed in on the same browser) get their own documents
let uidV = 'u1'
const others = {}
function colOf(p) {
  if (p === 'data/users/u1') return col
  const m = others[p] || (others[p] = {})
  return { doc: n => ({ get: () => Promise.resolve({ exists: n in m, data: () => m[n], metadata: { fromCache: false } }), set: v => act(() => { m[n] = v }), delete: () => act(() => { delete m[n] }) }) }
}
globalThis.claude = { use: k => (reachable ? Promise.resolve(k === 'db' ? { collection: colOf } : { id: () => uidV, can: () => canWrite }) : new Promise(() => {})) }
// a separate page (its own window and localStorage), so two devices can be open at the same time
function loadW(ls) { const w = { localStorage: ls, claude: globalThis.claude }; globalThis.window = w; delete require.cache[require.resolve(file)]; require(file); delete globalThis.window; return w.Store }
function load(ls) { globalThis.localStorage = ls; delete require.cache[require.resolve(file)]; delete globalThis.Store; require(file); return globalThis.Store }
const srv = n => (server[n] ? JSON.parse(server[n].json) : null)
const copy = (ls, n) => (ls._m['ap1-final.sync.' + n] ? JSON.parse(ls._m['ap1-final.sync.' + n]) : null)
const open = (S, names) => S.open(names || ['state', 'session'], { merge: mergeDoc })
const ses = (id, updated, answers) => ({ id, updated, stage: 'mcq', answers: answers || {} })
const st = (hist, prefs) => ({ v: 1, seq: 1, history: hist.map(id => ({ id, at: 1 })), seen: {}, frqSeen: {}, topics: {}, prefs: prefs || {}, fbd: {}, frqDrafts: {}, padDrafts: {}, kept: [] })
const reset = () => { Object.keys(server).forEach(k => delete server[k]); netMode = 'ok'; reachable = true; canWrite = null; uidV = 'u1' }

;(async () => {
  // 1. normal writes
  let ls = fakeLS(), S = load(ls)
  let r = await open(S); ok(r.mode === 'db', 'opens in database mode')
  S.save('state', st(['a'])); await tick(5)
  ok(srv('state').history.length === 1 && copy(ls, 'state') === null, 'a confirmed write leaves no copy on the device')

  // 2. one write at a time; the newest value is kept while a write hangs; failure keeps it; later success clears it
  netMode = 'hang'; S.save('session', ses('s1', 1)); await tick(2)
  S.save('session', ses('s1', 2)); S.save('session', ses('s1', 3), 300); S.flushAll(); await tick(5)
  ok(copy(ls, 'session') && copy(ls, 'session').v.updated === 3, 'the newest value is kept on the device while a write hangs')
  ok(srv('session') === null, 'the database does not have it yet')
  reset(); ls = fakeLS(); S = load(ls); await open(S)
  netMode = 'fail'; S.save('state', st(['a', 'b'])); await tick(5)
  ok(copy(ls, 'state') && S.error() && S.error().message === 'offline', 'a failed write keeps the copy and reports the error')
  netMode = 'ok'; S.save('state', st(['a', 'b', 'c'])); await tick(5)
  ok(srv('state').history.length === 3 && copy(ls, 'state') === null && S.error() === null, 'a later success clears the copy and the error')

  // 3. tab closed mid-write, the write never landed: the next visit uses the copy and sends it
  reset(); ls = fakeLS(); S = load(ls); await open(S)
  S.save('session', ses('s1', 1)); await tick(5)
  netMode = 'hang'; S.save('session', ses('s1', 2, { 0: 1 })); S.save('session', ses('s1', 3, { 0: 1, 1: 2 }), 700); S.flushAll(); await tick(5)
  netMode = 'ok'; S = load(ls); r = await open(S); await tick(5)
  ok(r.docs.session.updated === 3 && r.merged.indexOf('session') >= 0, 'reopen after an unsent write uses the newest copy')
  ok(srv('session').updated === 3 && copy(ls, 'session') === null, 'it is then written and the copy removed')

  // 4. tab closed mid-write, the write landed but never answered: still treated as this device's own newer value
  reset(); ls = fakeLS(); S = load(ls); await open(S)
  S.save('session', ses('s1', 1)); await tick(5)
  netMode = 'land-hang'; S.save('session', ses('s1', 2)); S.save('session', ses('s1', 3), 700); S.flushAll(); await tick(5)
  netMode = 'ok'; S = load(ls); r = await open(S); await tick(5)
  ok(r.docs.session.updated === 3 && srv('session').updated === 3, 'reopen after a landed but unanswered write keeps the newest value')

  // 5. two devices: A closes mid-write (it lands), B finishes that test, A opens again: the test stays finished
  reset(); const lsA = fakeLS(), lsB = fakeLS()
  let A = load(lsA); await open(A)
  A.save('session', ses('s1', 1, { 0: 1 })); await tick(5)
  netMode = 'land-hang'; A.save('session', ses('s1', 2, { 0: 1, 1: 2 })); A.flushAll(); await tick(5); netMode = 'ok'
  let B = load(lsB); r = await open(B); ok(r.docs.session.updated === 2, 'device B sees the test')
  B.save('session', null); await tick(5)
  A = load(lsA); r = await open(A); await tick(5)
  ok(r.docs.session === null && srv('session') === null && copy(lsA, 'session') === null, 'a test finished on device B is not brought back by device A: ' + JSON.stringify(r.docs.session))

  // 6. two devices: A's write never lands, B keeps working on the same test later: B's newer answers win
  reset(); A = load(lsA); await open(A)
  A.save('session', ses('s1', 1)); await tick(5)
  netMode = 'hang'; A.save('session', ses('s1', 2, { 0: 'A' })); A.flushAll(); await tick(5); netMode = 'ok'
  B = load(lsB); await open(B); B.save('session', ses('s1', 5, { 0: 'B' })); await tick(5)
  A = load(lsA); r = await open(A); await tick(5)
  ok(r.docs.session.updated === 5 && srv('session').updated === 5, 'device B\'s later work on the same test wins')

  // 7. two devices: B moved on to a different test: A's old copy does not replace it
  reset(); A = load(lsA); await open(A)
  A.save('session', ses('s1', 1)); await tick(5)
  netMode = 'hang'; A.save('session', ses('s1', 9, { 0: 1 })); A.flushAll(); await tick(5); netMode = 'ok'
  B = load(lsB); await open(B); B.save('session', ses('s2', 4)); await tick(5)
  A = load(lsA); r = await open(A); await tick(5)
  ok(r.docs.session.id === 's2' && srv('session').id === 's2', 'a different test started on device B is kept')

  // 8. two devices: progress is merged, settings changed elsewhere win
  reset(); A = load(lsA); await open(A)
  A.save('state', st(['a'], { theme: 'light' })); await tick(5)
  netMode = 'hang'; A.save('state', st(['a', 'fromA'], { theme: 'dark' })); A.flushAll(); await tick(5); netMode = 'ok'
  B = load(lsB); await open(B); B.save('state', st(['a', 'fromB'], { theme: 'sepia' })); await tick(5)
  A = load(lsA); r = await open(A); await tick(5)
  const ids = r.docs.state.history.map(e => e.id).sort().join()
  ok(ids === 'a,fromA,fromB' && r.docs.state.prefs.theme === 'sepia', 'tests from both devices are kept and device B\'s settings win: ' + ids + ' ' + r.docs.state.prefs.theme)
  ok(srv('state').history.length === 3 && copy(lsA, 'state') === null, 'the merged progress is written and the copy removed')

  // 9. a delete that never landed is finished on the next visit
  reset(); ls = fakeLS(); S = load(ls); await open(S)
  S.save('session', ses('s1', 1)); await tick(5)
  netMode = 'hang'; S.save('session', null); S.flushAll(); await tick(5); netMode = 'ok'
  S = load(ls); r = await open(S); await tick(5)
  ok(r.docs.session === null && srv('session') === null, 'a discarded test stays discarded after the tab closed mid-delete')

  // 10. a visit that could not reach the database, then one that can: merged in and sent
  reset(); ls = fakeLS(); S = load(ls); await open(S); S.save('state', st(['a'])); await tick(5)
  reachable = false; S = load(ls)
  const pLocal = open(S); await tick(10100); r = await pLocal
  ok(r.mode === 'local' && r.docs.state === null, 'without the database the visit runs in local mode')
  S.save('state', st(['offline'])); S.save('att-x1', { id: 'x1' }); await tick(5)
  reachable = true; S = load(ls); r = await open(S); await tick(5)
  ok(r.docs.state.history.map(e => e.id).sort().join() === 'a,offline' && !ls._m['ap1-final.state'], 'local-mode progress is merged in and its local copy removed')
  await tick(1600)
  ok(srv('att-x1') && !ls._m['ap1-final.att-x1'], 'a past attempt saved in local mode is sent to the database')

  // 11. left-over past attempts: sent when unchanged elsewhere, dropped when changed elsewhere
  reset(); ls = fakeLS(); S = load(ls); await open(S)
  S.save('att-k1', { id: 'k1', n: 1 }); await tick(5)
  netMode = 'hang'; S.save('att-n1', { id: 'n1' }); S.save('att-k1', null); S.flushAll(); await tick(5); netMode = 'ok'
  server['att-k1'] = { json: JSON.stringify({ id: 'k1', n: 2 }), at: 999999999999999 } // rewritten elsewhere since
  ok(copy(ls, 'att-n1') && copy(ls, 'att-k1'), 'copies of unsent past attempts are kept')
  S = load(ls); await open(S)
  r = await S.read('att-n1'); ok(r && r.id === 'n1', 'reading an unsent past attempt finds the device copy')
  await tick(1600)
  ok(srv('att-n1') && copy(ls, 'att-n1') === null, 'an unsent past attempt is sent after opening')
  ok(srv('att-k1') && srv('att-k1').n === 2 && copy(ls, 'att-k1') === null, 'a copy of an attempt changed elsewhere since is dropped')

  // 12. read() prefers this device's unsent newer value only when it was built on the stored one
  reset(); ls = fakeLS(); S = load(ls); await open(S)
  S.save('att-r1', { id: 'r1', v: 1 }); await tick(5)
  netMode = 'hang'; S.save('att-r1', { id: 'r1', v: 2 }); await tick(5); netMode = 'ok'
  reachable = true; S = load(ls); await S.open(['state'], { merge: mergeDoc })
  r = await S.read('att-r1'); ok(r && r.v === 2, 'read returns the newer unsent value from this device')

  // 13. a Viewer the platform says cannot write: local mode at once, no error, progress kept in this browser
  reset(); canWrite = false; ls = fakeLS(); S = load(ls); setCalls = 0
  r = await open(S)
  ok(r.mode === 'local' && S.error() === null, 'a visitor who cannot write saves in this browser, with no error')
  S.save('state', st(['v1'])); await tick(5)
  ok(setCalls === 0 && JSON.parse(ls._m['ap1-final.state']).history.length === 1, 'their progress goes to this browser and nothing is sent')
  S = load(ls); r = await open(S)
  ok(r.docs.state && r.docs.state.history[0].id === 'v1', 'their progress is there on the next visit')

  // 14. an outside visitor (the platform says nothing) whose writes are refused: switches once, quietly, and remembers
  reset(); netMode = 'refuse'; ls = fakeLS(); S = load(ls)
  const changes = []; S.onChange((m, e) => changes.push(e ? e.message : null))
  r = await open(S); ok(r.mode === 'db', 'an outside visitor starts in database mode (reads work)')
  S.save('state', st(['o1'])); S.save('session', ses('s1', 1), 700); await tick(5)
  ok(S.mode() === 'local' && S.error() === null && changes.every(e => e === null), 'a refused write switches to this browser without an error')
  await tick(5); S.flushAll(); await tick(5)
  ok(JSON.parse(ls._m['ap1-final.state']).history[0].id === 'o1' && JSON.parse(ls._m['ap1-final.session']).id === 's1', 'the refused value and the waiting one are both saved in this browser')
  ok(!Object.keys(ls._m).some(k => k.indexOf('ap1-final.sync.') === 0), 'no database copies are left behind')
  await tick(10200)
  ok(S.error() === null, 'no slow-save warning appears after the switch')
  setCalls = 0; S = load(ls); r = await open(S); S.save('state', st(['o1', 'o2'])); await tick(5)
  ok(r.mode === 'local' && setCalls === 0 && JSON.parse(ls._m['ap1-final.state']).history.length === 2, 'the next visit saves in this browser straight away')
  const memo = JSON.parse(ls._m['ap1-final.readonly']); memo.at -= 4 * 86400000; ls._m['ap1-final.readonly'] = JSON.stringify(memo)
  S = load(ls); r = await open(S); await tick(5)
  ok(S.mode() === 'local' && r.docs.state.history.length === 2 && JSON.parse(ls._m['ap1-final.state']).history.length === 2, 'after a few days it tries the database again, and nothing is lost when it is still refused')
  netMode = 'ok'; const mq = JSON.parse(ls._m['ap1-final.readonly']); mq.at -= 4 * 86400000; ls._m['ap1-final.readonly'] = JSON.stringify(mq)
  S = load(ls); r = await open(S); await tick(5)
  ok(S.mode() === 'db' && srv('state') && srv('state').history.length === 2 && !ls._m['ap1-final.state'], 'once given access, their browser progress moves to the database')

  // 14b. a friend refused earlier whom the owner has just made a Contributor: the platform now says they can write,
  // so the note is dropped at once and their browser progress moves to the database (no waiting for the recheck)
  reset(); netMode = 'refuse'; ls = fakeLS(); S = load(ls); await open(S)
  S.save('state', st(['c1'])); await tick(5); S.flushAll(); await tick(5)
  ok(S.mode() === 'local' && ls._m['ap1-final.readonly'], 'a refused friend saves in this browser and the page notes it')
  netMode = 'ok'; canWrite = true; S = load(ls); r = await open(S); await tick(5)
  ok(S.mode() === 'db' && !ls._m['ap1-final.readonly'] && srv('state') && srv('state').history[0].id === 'c1', 'once made a Contributor, the next visit saves to the database with their progress')
  canWrite = null

  // 15. a value too large for the database is reported, not treated as a refusal
  reset(); netMode = 'refuse'; ls = fakeLS(); S = load(ls); await open(S)
  S.save('state', Object.assign(st(['big']), { pad: 'x'.repeat(300000) })); await tick(5)
  ok(S.mode() === 'db' && S.error() && S.error().code === 'invalid_argument', 'an over-large document is reported as a saving problem')

  // 16. two devices open at the same time: each save merges in what the other saved since
  reset(); const lA = fakeLS(), lB = fakeLS()
  server.state = { json: JSON.stringify(st(['a'])), at: 1000 }
  server.session = { json: JSON.stringify(ses('s1', 1)), at: 1000 }
  const PA = loadW(lA), PB = loadW(lB), gotA = [], gotB = []
  PA.onRemote((n, v) => gotA.push([n, v])); PB.onRemote((n, v) => gotB.push([n, v]))
  await PA.open(['state', 'session'], { merge: mergeDoc }); await PB.open(['state', 'session'], { merge: mergeDoc })
  PA.save('state', st(['a', 'fromA'], { theme: 'dark' })); await tick(5)
  PB.save('state', st(['a', 'fromB'])); await tick(5)
  const hs = srv('state').history.map(e => e.id).sort().join()
  ok(hs === 'a,fromA,fromB' && srv('state').prefs.theme === 'dark', 'tests saved on both devices are kept, and a setting changed on one stays: ' + hs + ' ' + srv('state').prefs.theme)
  ok(gotB.length === 1 && gotB[0][0] === 'state' && gotB[0][1].history.length === 3, 'the page on the second device is given the merged progress')
  // a removal on one device and an addition on the other
  const aState = st(['fromA', 'fromB'], { theme: 'dark' }) // A drops 'a'
  PA.save('state', aState); await tick(5)
  PB.save('state', Object.assign(st(['a', 'fromA', 'fromB', 'b2'], { theme: 'dark' }))); await tick(5)
  ok(srv('state').history.map(e => e.id).sort().join() === 'b2,fromA,fromB', 'a test removed on one device stays removed while one added on the other is kept: ' + srv('state').history.map(e => e.id).sort().join())
  // the same test answered on both
  PB.save('session', ses('s1', 5, { 0: 1, 1: 2, 2: 3 })); await tick(5)
  PA.save('session', ses('s1', 6, { 5: 4 })); await tick(5)
  ok(Object.keys(srv('session').answers).sort().join() === '0,1,2,5', 'answers given on both devices in the same test are all kept: ' + Object.keys(srv('session').answers).join())
  // finished on one device, then the other (still showing it) saves a change
  PB.save('session', null); await tick(5)
  gotA.length = 0
  PA.save('session', ses('s1', 9, { 0: 1, 1: 2, 2: 3, 5: 4, 6: 1 })); await tick(5)
  ok(srv('session') === null && gotA.some(x => x[0] === 'session' && x[1] === null), 'a test finished on one device is not brought back by the other, which is told it is gone')
  // coming back to an idle page: refresh picks up the other device's save without writing
  PB.save('state', st(['b2', 'fromA', 'fromB', 'b3'], { theme: 'dark' })); await tick(5)
  gotA.length = 0; setCalls = 0
  let mine = JSON.parse(srv('state') ? JSON.stringify(st(['b2', 'fromA', 'fromB'], { theme: 'dark' })) : 'null')
  const changed = await PA.refresh(n => (n === 'state' ? mine : null)); await tick(5)
  ok(changed.join() === 'state' && gotA.length === 1 && gotA[0][1].history.some(e => e.id === 'b3') && setCalls === 0, 'returning to an idle page brings in the other device\'s progress, with no write: ' + changed)
  const again = await PA.refresh(n => (n === 'state' ? gotA[0][1] : null))
  ok(again.length === 0, 'nothing more to bring in once it is up to date')
  // a newer save made while the other device's progress is being read is merged too
  PB.save('state', st(['b2', 'fromA', 'fromB', 'b3', 'b4'], { theme: 'dark' })); await tick(5)
  getDelay = 30
  PA.save('state', st(['b2', 'fromA', 'fromB', 'b3', 'a5'], { theme: 'dark' })); await tick(5)
  PA.save('state', st(['b2', 'fromA', 'fromB', 'b3', 'a5', 'a6'], { theme: 'dark' })); await tick(120)
  getDelay = 0
  ok(srv('state').history.map(e => e.id).sort().join() === 'a5,a6,b2,b3,b4,fromA,fromB', 'a save made during the check is merged as well: ' + srv('state').history.map(e => e.id).sort().join())
  // no merge when nothing was saved elsewhere
  gotA.length = 0; PA.save('state', st(['b2', 'fromA', 'fromB', 'b3', 'a4'], { theme: 'dark' })); await tick(5)
  ok(gotA.length === 0 && srv('state').history.length === 5, 'a normal save on one device does not trigger a merge')

  // two accounts on one browser: one person's copies never reach the other's progress
  reset(); ls = fakeLS(); S = load(ls); await open(S)
  netMode = 'hang'; S.save('state', st(['secret1'])); await tick(5)
  ok(copy(ls, 'state') && copy(ls, 'state').uid === 'u1', 'a copy kept on the device records whose it is')
  netMode = 'ok'; uidV = 'u2'; S = load(ls); r = await open(S)
  ok(r.mode === 'db' && !(r.docs.state && r.docs.state.history.some(e => e.id === 'secret1')), 'another account opening on the same browser does not get it')
  ok(copy(ls, 'state') && copy(ls, 'state').uid === 'u1', 'and it stays for its owner')
  uidV = 'u1'; S = load(ls); r = await open(S); await tick(5)
  ok(r.docs.state && r.docs.state.history.some(e => e.id === 'secret1') && srv('state').history.some(e => e.id === 'secret1'), 'its owner gets it back next time, and it is sent')
  // a visitor who may not save keeps local copies; another account does not merge them, and another such visitor starts fresh
  uidV = 'u3'; canWrite = false; S = load(ls); r = await open(S)
  ok(r.mode === 'local', 'a visitor who may not save opens in local mode')
  S.save('state', st(['private3'])); await tick(5)
  ok(JSON.parse(ls._m['ap1-final.local-who']) === 'u3', 'the browser notes whose local copies it holds')
  uidV = 'u2'; canWrite = null; S = load(ls); r = await open(S); await tick(5)
  const u2 = others['data/users/u2'] && others['data/users/u2'].state ? JSON.parse(others['data/users/u2'].state.json) : null
  ok(r.mode === 'db' && !(r.docs.state && r.docs.state.history.some(e => e.id === 'private3')) && !(u2 && u2.history.some(e => e.id === 'private3')), 'an account that can save does not take in another person\'s local copies')
  ok(!!ls._m['ap1-final.state'], 'and leaves them alone')
  uidV = 'u4'; canWrite = false; S = load(ls); r = await open(S)
  ok(r.mode === 'local' && r.docs.state === null && !ls._m['ap1-final.state'], 'another visitor who may not save starts fresh instead of seeing them')
  S = load(ls); r = await open(S)
  ok(r.mode === 'local' && JSON.parse(ls._m['ap1-final.local-who']) === 'u4', 'the browser then holds that visitor\'s copies')

  // questions from the Ask tab: deleted ones stay deleted, and counts from both devices add up
  const withAsks = (ids, gone, asked) => Object.assign(st([]), { asks: ids.map((id, i) => ({ id, at: 100 + i, q: id })), asksGone: gone || [], asked: asked || {} })
  let mAsk = mergeDoc('state', withAsks(['q1', 'q2']), withAsks(['q1'], ['q2']), { stale: null })
  ok(mAsk.asks.map(x => x.id).join() === 'q1' && mAsk.asksGone.indexOf('q2') >= 0, 'a question deleted on one device is not brought back by an older copy: ' + mAsk.asks.map(x => x.id))
  mAsk = mergeDoc('state', withAsks(['q1', 'q2', 'q3'], [], { '1.3': { n: 2, last: 6 } }), withAsks(['q1'], ['q2'], { '1.3': { n: 2, last: 7 } }), { stale: true, base: withAsks(['q1', 'q2'], [], { '1.3': { n: 1, last: 5 } }) })
  ok(mAsk.asks.map(x => x.id).sort().join() === 'q1,q3', 'three-way: a deletion and a new question both survive: ' + mAsk.asks.map(x => x.id))
  ok(mAsk.asked['1.3'].n === 3 && mAsk.asked['1.3'].last === 7, 'questions on the same topic asked on both devices all count: ' + JSON.stringify(mAsk.asked['1.3']))
  mAsk = mergeDoc('state', withAsks(Array.from({ length: 25 }, (_, i) => 'k' + i)), withAsks([]), { stale: null })
  ok(mAsk.asks.length === 20 && mAsk.asks[0].id === 'k24', 'the newest 20 questions are kept')

  // lessons and spaced reviews: what was learned on either device is kept
  const withLearn = (learn) => Object.assign(st([]), { learn })
  const lnA = { o: 100, d: 0, c: { a: 1 }, s: { 0: 1, 1: 1 }, r: { b: 2, due: 50, last: 40, n: 3, lapse: 0, h: [[40, 90]] } }
  const lnB = { o: 90, d: 500, c: { b: 0 }, s: { 2: 1 }, r: { b: 1, due: 45, last: 44, n: 2, lapse: 1, h: [[44, 60]] } }
  let mL = mergeDoc('state', withLearn({ '1.2': lnA }), withLearn({ '1.2': lnB }), { stale: null }).learn['1.2']
  ok(mL && mL.o === 90 && mL.d === 500 && mL.c.a === 1 && mL.c.b === 0 && Object.keys(mL.s).length === 3, 'a lesson read on two devices: first opened, finished, every check and section kept: ' + JSON.stringify(mL))
  ok(mL.r && mL.r.n === 3 && mL.r.b === 2, 'the review record with more reviews in it is kept: ' + JSON.stringify(mL && mL.r))
  mL = mergeDoc('state', withLearn({ '1.1': lnA }), withLearn({ '1.2': lnB }), { stale: null }).learn
  ok(mL['1.1'] && mL['1.2'], 'lessons on different topics from each device both stay')
  const lBase = { o: 90, d: 0, c: {}, r: { b: 1, due: 41, last: 38, n: 2, lapse: 0, h: [] } }
  const lnS = Object.assign({}, lBase, { d: 600 }), lnL = Object.assign({}, lBase, { r: { b: 2, due: 52, last: 45, n: 3, lapse: 0, h: [[45, 100]] } })
  mL = mergeDoc('state', withLearn({ '1.2': lnS }), withLearn({ '1.2': lnL }), { stale: true, base: withLearn({ '1.2': lBase }) }).learn['1.2']
  ok(mL && mL.d === 600 && mL.r.n === 3 && mL.r.b === 2, 'three-way: a lesson finished on one device and reviewed on the other keeps both: ' + JSON.stringify(mL))
  mL = mergeDoc('state', withLearn({ '1.2': lBase }), withLearn({ '1.2': lnL }), { stale: true, base: withLearn({ '1.2': lBase }) }).learn['1.2']
  ok(mL && mL.r.n === 3, 'three-way: a review on this device only is kept')
  // "mark as not finished" on one device survives the other device only reading a section since
  const lDone = Object.assign({}, lBase, { d: 600 })
  const lnU = Object.assign({}, lDone, { d: 0 }), lnR = Object.assign({}, lDone, { s: Object.assign({}, lDone.s || {}, { 5: 1 }) })
  mL = mergeDoc('state', withLearn({ '1.2': lnU }), withLearn({ '1.2': lnR }), { stale: true, base: withLearn({ '1.2': lDone }) }).learn['1.2']
  ok(mL && mL.d === 0 && mL.s && mL.s[5] === 1, 'three-way: marked not finished on the other device, a section read here: both kept: ' + JSON.stringify(mL))
  mL = mergeDoc('state', withLearn({ '1.2': lnR }), withLearn({ '1.2': lnU }), { stale: true, base: withLearn({ '1.2': lDone }) }).learn['1.2']
  ok(mL && mL.d === 0 && mL.s && mL.s[5] === 1, 'three-way: marked not finished here, a section read on the other device: both kept: ' + JSON.stringify(mL))
  // both devices reviewed the same topic the same day: this device's record wins the tie
  const rS = { b: 1, due: 53, last: 50, n: 1, lapse: 0, h: [[50, 100]] }, rL = { b: 0, due: 51, last: 50, n: 1, lapse: 1, h: [[50, 20]] }
  mL = mergeDoc('state', withLearn({ '1.2': Object.assign({}, lBase, { r: rS }) }), withLearn({ '1.2': Object.assign({}, lBase, { r: rL }) }), { stale: true, base: withLearn({ '1.2': lBase }) }).learn['1.2']
  ok(mL && mL.r && mL.r.h[0][1] === 20, 'three-way: a review on both devices with the same count and day keeps this device\'s: ' + JSON.stringify(mL && mL.r))

  console.log(pass + ' passed, ' + fails + ' failed')
  process.exit(fails ? 1 : 0)
})()
