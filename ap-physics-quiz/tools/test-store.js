// Tests the save module (store.js) against a fake database, including two devices and tabs closed mid-write.
// Uses the app's own merge rules (mergeDoc in app.js). Usage: node tools/test-store.js [app folder]  (exits 1 on failure)
const path = require('path'), fs = require('fs')
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'))
const file = path.join(dir, 'store.js')
const appSrc = fs.readFileSync(path.join(dir, 'app.js'), 'utf8')
const from = appSrc.indexOf('function normalizeState'), to = appSrc.indexOf('/** A saved test or attempt is usable')
if (from < 0 || to < 0) { console.log('FAIL could not find mergeDoc in app.js'); process.exit(1) }
const mergeDoc = new Function(appSrc.slice(from, to) + '\nreturn mergeDoc')()

let pass = 0, fails = 0
const ok = (c, m) => { if (c) pass++; else fails++; console.log((c ? 'PASS ' : 'FAIL ') + m) }
const tick = ms => new Promise(r => setTimeout(r, ms))

// one shared database; each "device" has its own localStorage; set/delete can land, hang or fail
const server = {}
let netMode = 'ok' // ok | hang (never answers, not written) | land-hang (written, never answers) | fail | refuse (not allowed)
let reachable = true, canWrite = null, setCalls = 0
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
  get: () => Promise.resolve({ exists: n in server, data: () => server[n], metadata: { fromCache: false } }),
  set: v => act(() => { server[n] = v }),
  delete: () => act(() => { delete server[n] }) }) }
globalThis.claude = { use: k => (reachable ? Promise.resolve(k === 'db' ? { collection: () => col } : { id: () => 'u1', can: () => canWrite }) : new Promise(() => {})) }
function load(ls) { globalThis.localStorage = ls; delete require.cache[require.resolve(file)]; delete globalThis.Store; require(file); return globalThis.Store }
const srv = n => (server[n] ? JSON.parse(server[n].json) : null)
const copy = (ls, n) => (ls._m['ap1-final.sync.' + n] ? JSON.parse(ls._m['ap1-final.sync.' + n]) : null)
const open = (S, names) => S.open(names || ['state', 'session'], { merge: mergeDoc })
const ses = (id, updated, answers) => ({ id, updated, stage: 'mcq', answers: answers || {} })
const st = (hist, prefs) => ({ v: 1, seq: 1, history: hist.map(id => ({ id, at: 1 })), seen: {}, frqSeen: {}, topics: {}, prefs: prefs || {}, fbd: {}, frqDrafts: {}, padDrafts: {}, kept: [] })
const reset = () => { Object.keys(server).forEach(k => delete server[k]); netMode = 'ok'; reachable = true; canWrite = null }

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
  netMode = 'ok'; const m2 = JSON.parse(ls._m['ap1-final.readonly']); m2.at -= 4 * 86400000; ls._m['ap1-final.readonly'] = JSON.stringify(m2)
  S = load(ls); r = await open(S); await tick(5)
  ok(S.mode() === 'db' && srv('state') && srv('state').history.length === 2 && !ls._m['ap1-final.state'], 'once given access, their browser progress moves to the database')

  // 15. a value too large for the database is reported, not treated as a refusal
  reset(); netMode = 'refuse'; ls = fakeLS(); S = load(ls); await open(S)
  S.save('state', Object.assign(st(['big']), { pad: 'x'.repeat(300000) })); await tick(5)
  ok(S.mode() === 'db' && S.error() && S.error().code === 'invalid_argument', 'an over-large document is reported as a saving problem')

  console.log(pass + ' passed, ' + fails + ' failed')
  process.exit(fails ? 1 : 0)
})()
