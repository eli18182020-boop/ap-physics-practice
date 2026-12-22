const dir = require('path').resolve(process.argv[2] || require('path').join(__dirname, '..'))
require(dir + '/rich.js'); require(dir + '/gen.js'); require(dir + '/engine.js')
const E = globalThis.Engine, fs = require('fs')
const rd = f => JSON.parse(fs.readFileSync(dir + '/data/' + f))
E.init({ topics: rd('topics.json'), mcq: rd('mcq.json'), sets: rd('sets.json'), frq: rd('frq.json'), notes: fs.existsSync(dir + '/data/notes.json') ? rd('notes.json') : [] })
const st = E.emptyState()
for (const [k, p] of Object.entries(E.PRESETS)) {
  const cfg = Object.assign({ kind: k, title: p.title, style: k === 'class' ? 'class' : 'mixed' }, p)
  for (const units of [[1, 2], [1], [2]]) {
    if (k !== 'class' && units.length < 2) continue
    const ex = E.buildExam(Object.assign({}, cfg, { units }), st, 42 + units.length)
    const byT = {}; ex.items.forEach(i => byT[i.topic] = (byT[i.topic] || 0) + 1)
    console.log(k, units.join('+'), 'n=' + ex.items.length, 'frq=' + ex.frqs.join(','), 'min', JSON.stringify(ex.minutes), 'class', ex.items.filter(i => (E.question(i).style === 'class')).length, JSON.stringify(byT))
  }
}
const td = E.buildExam({ kind: 'followup', trapDrill: true, nMcq: 10 }, st, 5); console.log('trap', td.items.length, td.items.every(i => E.question(i).trap))
const tr = E.buildExam({ kind: 'custom', nMcq: 12, style: 'trap', units: [1, 2] }, st, 9); console.log('trapstyle', tr.items.length, tr.items.every(i => E.question(i).trap))
// multi scoring
const m = E.bank().q['c11b']; const it = { id: 'c11b', topic: m.topic, unit: 1, perm: [0, 1, 2, 3] }
console.log('multi key', E.keyPos(it), E.isRight(it, [1, 2]), E.isRight(it, [2, 1]), E.isRight(it, [1]), E.isRight(it, [1, 2, 3]))
const sess = { items: [it], frqs: [], answers: { 0: [2, 1] }, times: {} }; console.log('score', JSON.stringify(E.score(sess).mcq), JSON.stringify(E.score(sess).per))
const three = Object.values(E.bank().q).find(q => q.choices.length === 3); const ex3 = E.buildExam({ ids: [three.id] }, st, 3); console.log('3-choice perm', ex3.items[0].perm)
const rec = E.recommend(st, null); console.log(rec.quizzes.map(q => q.key))
// ---------- regression checks for the test-building fixes (exit code 1 on any failure) ----------
let fails = 0
const check = (c, m) => { if (!c) { fails++; console.log('FAIL ' + m) } }
const fresh = () => E.emptyState(), Bk = E.bank(), cls = it => !it.gen && E.question(it).style === 'class'
const mkSess = (e, i) => ({ id: 's' + i, kind: e.kind, items: e.items, frqs: e.frqs, answers: {}, times: {}, frqScore: {}, mode: 'exam' })
// Set questions keep their stimulus when rebuilt from ids (retry, Second chance), and stay next to each other.
{ const e = E.buildExam({ kind: 'retry', ids: ['k6', 'y11c', 'k4'], mode: 'study' }, fresh(), 1)
  check(e.items.map(i => i.id + ':' + (i.set || '')).join(' ') === 'k4:vt k6:vt y11c:', 'ids keep sets together: ' + e.items.map(i => i.id + ':' + i.set).join(' '))
  check(E.groupSets(['k6', 'a', 'k4', 'b']).join() === 'k4,k6,a,b', 'groupSets')
  const s2 = fresh(); ['k4', 'k5', 'k6', 'y11c', 'f1'].forEach(id => { s2.seen[id] = { n: 1, c: 0, lastOk: false, last: 1 } })
  const rq = E.recommend(s2, null).quizzes.find(q => q.key === 'retry'), re = E.buildExam(rq.config, s2, 4), ks = re.items.map((it, k) => it.set === 'vt' ? k : -1).filter(k => k >= 0)
  check(ks.length === 3 && ks[2] - ks[0] === 2, 'Second chance keeps the vt set together with its stimulus') }
// A full final (and any long >= 4 that is not class style) has exactly one FRQ of each AP type, however often they were seen.
{ let s = fresh(); for (let i = 0; i < 6; i++) { const e = E.buildExam(Object.assign({ kind: 'full' }, E.PRESETS.full), s, 100 + i); check(e.frqs.join() === 'A,B,C,D', 'full final #' + (i + 1) + ' FRQs ' + e.frqs); E.record(s, mkSess(e, i), E.score(mkSess(e, i))) }
  s = fresh(); s.frqSeen = { A: { n: 3 }, B: { n: 3 }, C: { n: 3 }, D: { n: 3 } }
  let bad = 0; for (let k = 0; k < 100; k++) if (E.buildExam(Object.assign({ kind: 'full' }, E.PRESETS.full), s, k).frqs.join() !== 'A,B,C,D') bad++
  check(!bad, 'full final with A-D seen 3 times: ' + bad + ' of 100 off')
  for (const st of ['mixed', 'ap', 'trap']) { const e = E.buildExam({ kind: 'custom', nMcq: 5, long: 4, units: [2], style: st }, fresh(), 3); check(e.frqs.join() === 'A,B,C,D', 'Unit 2 ' + st + ' 4 FRQs: ' + e.frqs) }
  check(E.buildExam({ kind: 'frq', ids: [], long: 4, nMcq: 0, style: 'ap' }, s, 2).frqs.join() === 'A,B,C,D', 'full written section') }
// The class-style test keeps its class-format written question and class-format MC questions on repeat attempts.
for (const u of [[1], [2], [1, 2]]) {
  const s = fresh(), out = []
  for (let i = 0; i < 5; i++) { const e = E.buildExam(Object.assign({ kind: 'class', style: 'class', genShare: 0.08 }, E.PRESETS.class, { units: u }), s, 50 + i); out.push(e.frqs.join() + '/' + e.items.filter(cls).length); E.record(s, mkSess(e, i), E.score(mkSess(e, i)), Date.now() + i * 86400000) }
  check(out.every(x => /^K\d\/([7-9]|10)$/.test(x)), 'class test ' + u + ' repeats: ' + out.join(' '))
}
// Build your own: class style keeps the chosen topics; topics steer the FRQ; style filters hold for set members and the 'also' fallback.
for (let sd = 1; sd < 4; sd++) { const e = E.buildExam({ kind: 'custom', nMcq: 10, units: [1, 2], topics: ['2.7'], style: 'class' }, fresh(), sd); check(e.items.every(i => i.topic === '2.7'), 'class custom keeps topic 2.7') }
// A topic steers the written question to one that assesses it (any of them, across seeds); 2.4 is assessed only by K5.
for (const [tp, fs] of [['2.6', ['D', 'K4']], ['1.2', ['K1']], ['2.1', ['K2', 'K3']], ['2.8', ['K5']]]) {
  const got = new Set()
  for (let sd = 1; sd < 13; sd++) { const f = E.buildExam({ kind: 'custom', nMcq: 5, long: 1, units: [1, 2], topics: [tp] }, fresh(), sd).frqs.join(); got.add(f); check(fs.includes(f), 'topic ' + tp + ' steers the FRQ to one of ' + fs + ' (got ' + f + ')') }
  check(got.size === fs.length, 'topic ' + tp + ' reaches every matching FRQ: ' + [...got])
}
{ let bad = 0; for (let sd = 1; sd <= 60; sd++) { const e = E.buildExam({ kind: 'custom', nMcq: 10, units: [1], topics: ['1.3'], style: 'trap' }, fresh(), sd); if (!e.items.every(i => E.question(i).trap) || e.items.some(i => /^k[456]$/.test(i.id) && i.set !== 'vt')) bad++ }
  check(!bad, 'trap style: only trick questions, set members keep the stimulus (' + bad + ' bad)')
  bad = 0; for (let sd = 1; sd <= 30; sd++) if (E.buildExam({ kind: 'custom', nMcq: 40, units: [1, 2], style: 'ap' }, fresh(), sd).items.some(cls)) bad++
  check(!bad, 'ap style: no class-format questions (' + bad + ' bad)') }
// nMcq 0 means no multiple-choice questions at all; fewer questions than units still adds up.
for (const u of [[1, 2], [1], [2]]) { const e = E.buildExam({ kind: 'custom', nMcq: 0, long: 1, units: u }, fresh(), 2); check(e.items.length === 0 && e.frqs.length === 1, 'nMcq 0 on ' + u + ': ' + e.items.length + ' MC, ' + e.frqs.length + ' FRQ') }
check(E.buildExam({ kind: 'custom', nMcq: 1, units: [1, 2] }, fresh(), 3).items.length === 1, 'nMcq 1 over two units gives 1')
// The builder's limits (frqPool, mcqPool) match what buildExam delivers.
for (const u of [[1], [2], [1, 2]]) for (const st of ['mixed', 'ap', 'class', 'trap']) {
  const max = Math.min(4, E.frqPool({ units: u, style: st }).length)
  for (let k = 1; k <= max; k++) { const e = E.buildExam({ kind: 'custom', nMcq: 5, long: k, units: u, style: st }, fresh(), k); check(e.frqs.length === k && (st !== 'ap' || e.frqs.every(id => Bk.frq[id].style !== 'class')), 'Unit ' + u + ' ' + st + ' asked ' + k + ' FRQs, got ' + e.frqs) }
}
check(E.frqPool({ units: [1], style: 'ap' }).map(f => f.id).join() === 'C', 'Unit 1 AP pool is C')
for (const c of [{ units: [1], topics: ['1.4'], style: 'trap', nMcq: 20 }, { units: [1], style: 'trap', nMcq: 40 }, { units: [1, 2], style: 'mixed', nMcq: 40 }]) {
  const p = E.mcqPool(c), got = E.buildExam(Object.assign({ kind: 'custom' }, c), fresh(), 3).items.length
  check(got === Math.min(p, c.nMcq), 'mcqPool ' + JSON.stringify(c) + ' pool ' + p + ' built ' + got)
}
// ---------- app.js: free-response drafts, scoring free response later, keeping every attempt (loaded with stubs) ----------
{
  const G = globalThis, saved = {}, asked = [], prev = {}
  ;['window', 'document', 'location', 'UI', 'Store'].forEach(k => { prev[k] = G[k] })
  const node = () => ({ appendChild() {}, setAttribute() {}, classList: { add() {}, toggle() {} }, style: {} })
  Object.assign(G, { window: G, document: { readyState: 'loading', addEventListener() {} }, location: { hash: '' },
    UI: { h: node, btn: node, icon: node, clear: x => x, toast() {}, dialog: () => Promise.resolve(), confirm: t => { asked.push(t); return Promise.resolve(false) } },
    Store: { save: (n, v) => { saved[n] = v === null || v === undefined ? null : JSON.parse(JSON.stringify(v)) }, read: () => Promise.resolve(null), mode: () => 'local', flushAll() {}, onChange() {} } })
  try {
    require(dir + '/app.js')
    const App = G.App, S = App.S, copy = x => JSON.parse(JSON.stringify(x))
    S.B = Bk
    S.state = Object.assign(E.emptyState(), { frqDrafts: {}, padDrafts: {}, kept: [] })
    // Drafts are copied into a new test without being deleted; carried-over text alone is not work in progress.
    const padPart = Bk.frq.A.parts.find(p => p.pads && p.pads.length), padA = padPart && padPart.pads[0].id
    S.state.frqDrafts.A = { '(a)': 'old text' }
    if (padA) S.state.padDrafts[padA] = [['1,2', '3,4']]
    const full = App.presetConfig('full', 'exam')
    App.start(full)
    const s1 = S.session
    check(s1.frqText.A && s1.frqText.A['(a)'] === 'old text' && S.state.frqDrafts.A && s1.carried, 'drafts copied into the test and kept')
    check(!padA || (s1.frqPads[padA] && S.state.padDrafts[padA] && s1.frqPads[padA] !== S.state.padDrafts[padA]), 'pad drafts copied into the test and kept')
    App.start(App.presetConfig('quick', 'exam'))
    check(asked.length === 0 && S.session !== s1 && S.state.frqDrafts.A, 'carried drafts alone do not ask before the test is replaced')
    // Typing keeps a draft per question, and an edited test asks first.
    App.start(full)
    const s2 = S.session
    s2.frqText.B = { '(a)': 'typed' }
    App.saveDraft(s2, 'B')
    check(S.state.frqDrafts.B && S.state.frqDrafts.B['(a)'] === 'typed' && S.state.frqDrafts.A, 'typing saves the draft of that question')
    App.start(App.presetConfig('quick', 'exam'))
    check(asked.length === 1 && S.session === s2, 'an edited test asks before it is replaced')
    // Finishing deletes the drafts of the questions finished in that test, and only those.
    s2.frqs = ['B']; s2.frqScore.B = {}
    Bk.frq.B.parts.forEach(p => { s2.frqScore.B[p.label] = p.rubric.map((r, k) => k === 0) })
    s2.items.forEach((it, i) => { s2.answers[i] = 0; s2.times[i] = 3.14159 }); s2.pos = 3; s2.elim = { 0: { 1: 1 } }
    const before = copy(S.state)
    App.finish()
    check(!S.state.frqDrafts.B && S.state.frqDrafts.A, 'finishing deletes only the finished question\'s draft')
    const att = saved['att-' + s2.id]
    check(att && !('pos' in att) && !('elim' in att) && att.times[0] === 3.1 && S.state.kept.indexOf(s2.id) >= 0, 'a compact attempt is stored and kept')
    // Scoring again later replaces the earlier free-response points in the topic record instead of adding or skipping them.
    const fold = sc => { const st = copy(before), ss = copy(s2); delete ss.frqFolded; delete ss.frqFoldedPts; ss.frqScore = sc; E.record(st, ss, E.score(ss), s2.finished); return st }
    const same = (a, b) => Object.keys(Object.assign({}, a.topics, b.topics)).every(k => { const x = a.topics[k] || {}, y = b.topics[k] || {}; return (x.fa || 0) === (y.fa || 0) && (x.fc || 0) === (y.fc || 0) && JSON.stringify((x.recent || []).slice().sort()) === JSON.stringify((y.recent || []).slice().sort()) })
    const sc2 = copy(s2.frqScore); Bk.frq.B.parts.forEach(p => { sc2.B[p.label] = p.rubric.map(() => true) })
    S.last.frqScore = copy(sc2); App.rescoreAttempt(S.last)
    const sc3 = copy(sc2); sc3.B[Bk.frq.B.parts[0].label][0] = false
    S.last.frqScore = copy(sc3); App.rescoreAttempt(S.last); App.rescoreAttempt(S.last)
    check(same(S.state, fold(sc3)), 're-scoring twice leaves one fold of the final score in the topic record')
    check(S.state.history.find(e => e.id === s2.id).fp === E.score(S.last).frq.pts, 'the history entry follows the new score')
    S.last.frqScore = {}; App.rescoreAttempt(S.last)
    check(same(S.state, fold({})), 'leaving the question out takes its points back out')
    check(!S.state.frqSeen.B || !S.state.frqSeen.B.max, 'leaving the question out also clears its last score')
    check(saved['att-' + s2.id] && !Object.keys(saved['att-' + s2.id].frqScore).length, 'each change saves the attempt')
    // Re-scoring an older attempt keeps the last score that a later attempt of the same question set.
    S.last.frqScore = copy(sc2); App.rescoreAttempt(S.last)
    check(S.state.frqSeen.B && S.state.frqSeen.B.att === s2.id && S.state.frqSeen.B.pts === S.state.frqSeen.B.max, 'scoring it again sets the last score from this attempt')
    S.state.frqSeen.B = Object.assign(S.state.frqSeen.B, { pts: 1, max: 9, att: 'later' })
    S.state.history.push({ id: 'later', at: Date.now() + 1000 })
    S.last.frqScore = copy(sc3); App.rescoreAttempt(S.last)
    check(S.state.frqSeen.B.att === 'later' && S.state.frqSeen.B.pts === 1 && S.state.frqSeen.B.max === 9, 're-scoring an older attempt keeps a later attempt\'s last score')
    S.state.history = S.state.history.filter(e => e.id !== 'later')
    // Every test with a history row keeps its full review (the history keeps 150).
    for (let i = 0; i < 160; i++) { App.start(App.presetConfig('quick', 'exam')); S.session.id = 'k' + i; App.finish() }
    const ids = S.state.history.map(e => e.id)
    check(S.state.kept.length === ids.length && ids.every(id => saved['att-' + id]) && saved['att-k0'] === null, 'attempts kept for all ' + ids.length + ' history rows, older ones deleted')
  } catch (e) { check(false, 'app.js checks threw: ' + (e && e.stack || e)) }
  Object.keys(prev).forEach(k => { if (prev[k] === undefined) delete G[k]; else G[k] = prev[k] })
}
// The topics someone asked about on the Ask tab: a questions quiz after the fix-it quiz, and none when the fix-it quiz already covers them.
{ const today = Math.floor(Date.now() / 86400000), s3 = fresh()
  Object.values(Bk.q).filter(q => q.topic === '2.2').slice(0, 4).forEach(q => { s3.seen[q.id] = { n: 1, c: 0, lastOk: false, last: Date.now() } })
  s3.topics['2.2'] = { a: 4, c: 0, recent: [0, 0, 0, 0], last: Date.now() } // a weak topic
  s3.asked = { '1.3': { n: 1, last: today } }
  let keys = E.recommend(s3, null).quizzes.map(q => q.key)
  check(keys[0] === 'fix' && keys[1] === 'asked', 'questions quiz comes right after the fix-it quiz: ' + keys)
  const aq = E.recommend(s3, null).quizzes[1], ex = E.buildExam(aq.config, s3, 7)
  check(ex.items.filter(it => it.topic === '1.3').length >= 3, 'the questions quiz is mostly on the topic asked about')
  s3.asked = { '2.2': { n: 2, last: today } }
  keys = E.recommend(s3, null).quizzes.map(q => q.key)
  check(keys.indexOf('asked') < 0, 'no separate questions quiz when the fix-it quiz already covers the topic: ' + keys)
  s3.asked = { '1.3': { n: 1, last: today - 30 } }
  keys = E.recommend(s3, null).quizzes.map(q => q.key)
  check(keys.indexOf('asked') < 0, 'a question asked more than three weeks ago no longer counts')
  const s4 = fresh(); s4.asked = { '1.3': { n: 1, last: today } }
  check(E.recommend(s4, null).quizzes[0].key === 'asked', 'with no weak topics, the questions quiz comes first') }
// The Formula sheet tab's data: every entry on a real topic, every topic covered, and only the small markup the page renders.
{ const ok = /^(?:[^<]|<\/?(?:i|b|sub|sup)>)*$/
  require(dir + '/formulas.js')
  const F = globalThis.Formulas, ids = rd('topics.json').topics.map(t => t.id)
  check(F && Array.isArray(F.list) && F.list.length >= 40, 'formulas.js loads its list: ' + (F && F.list && F.list.length))
  const bad = F.list.filter(x => ids.indexOf(x.t) < 0 || typeof x.sheet !== 'boolean' || ['name', 'f', 'sym', 'use', 'trap'].some(k => typeof x[k] !== 'string' || !x[k].trim()))
  check(!bad.length, 'every formula has a real topic, a yes/no sheet flag and all its text: ' + bad.map(x => x.name).join(', '))
  // every topic of a unit the formula sheet covers (units are added whole)
  const fUnits = new Set(F.list.map(x => x.t.split('.')[0]))
  const none = ids.filter(id => fUnits.has(id.split('.')[0]) && !F.list.some(x => x.t === id))
  check(!none.length, 'every topic of the units on the formula sheet has at least one formula: ' + none.join(', '))
  const names = F.list.map(x => x.t + ' ' + x.name)
  check(new Set(names).size === names.length, 'no formula is listed twice in a topic')
  const marks = F.list.flatMap(x => ['name', 'f', 'sym', 'use', 'trap'].filter(k => !ok.test(x[k])).map(k => x.name + '.' + k))
    .concat(F.general.flatMap(gr => gr.rows.filter(r => !ok.test(r)).map(() => gr.name)))
  check(!marks.length, 'formula text uses only <i>, <b>, <sub> and <sup>: ' + marks.join(', '))
  check(F.list.some(x => x.sheet) && F.list.some(x => !x.sheet), 'some formulas are on the sheet and some are not') }
{ const want = [[[4], 'Unit 4'], [[1, 2], 'Units 1 and 2'], [[1, 2, 3], 'Units 1\u20133'], [[1, 2, 3, 4, 8], 'Units 1\u20134 and 8'], [[1, 3, 5], 'Units 1, 3 and 5'], [[1, 2, 3, 4, 5, 6, 7, 8], 'Units 1\u20138']]
  want.forEach(w => check(Engine.unitList(w[0]) === w[1], 'units ' + w[0].join(',') + ' are written "' + w[1] + '", not "' + Engine.unitList(w[0]) + '"')) }
console.log(fails ? fails + ' check(s) failed' : 'all checks passed')
if (fails) process.exitCode = 1
