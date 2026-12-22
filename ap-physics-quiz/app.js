/* The app shell: loading, saved progress, routing, and the Multiple choice tab (test options), builder, topics and
   Results screens. The exam runner is in exam.js, a test's full review in results.js, the Adaptive practice,
   Free-body diagrams, Free response and Study guide tabs in tabs.js, the optional Claude features in ai.js. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, Engine = g.Engine, Store = g.Store
  var App = g.App = g.App || {}
  App.views = App.views || {}
  var S = App.S = { state: null, session: null, last: null, ready: false, sample: null, view: null, cleanup: null, B: null }
  var root = null

  var UNIT_SYM = { 1: 'Δx', 2: 'ΣF', 3: 'W', 4: 'p', 5: 'τ', 6: 'L', 7: 'T', 8: 'ρ' }
  var OLD_KEY = 'ap1-u12-prep-v1' // the earlier one-page version of this practice site
  var LEVEL = { 'new': { label: 'Not tried yet', cls: '' }, weak: { label: 'Needs work', cls: 'chip-bad' }, shaky: { label: 'Getting there', cls: 'chip-warn' }, strong: { label: 'Strong', cls: 'chip-good' } }
  var MODES = {
    exam: { label: 'Exam mode', blurb: 'Timed like the real exam. You see the answers and explanations after you submit.' },
    study: { label: 'Study mode', blurb: 'Untimed. Check each answer as you go and read why every choice is right or wrong before moving on.' }
  }
  App.UNIT_SYM = UNIT_SYM
  App.LEVEL = LEVEL

  // ---------- saved progress ----------
  function normalizeState(st) {
    if (!st || typeof st !== 'object') st = Engine.emptyState()
    ;['seen', 'frqSeen', 'topics', 'prefs', 'fbd', 'frqDrafts', 'padDrafts', 'asked', 'learn'].forEach(function (k) { if (!st[k] || typeof st[k] !== 'object') st[k] = {} })
    if (!Array.isArray(st.asks)) st.asks = []
    if (!Array.isArray(st.asksGone)) st.asksGone = []
    if (st.ad && typeof st.ad !== 'object') st.ad = null
    if (!Array.isArray(st.history)) st.history = []
    if (!Array.isArray(st.kept)) st.kept = []
    st.seq = st.seq || 1
    st.v = 1
    return st
  }
  /** Combines the stored record with one this device saved but never got confirmed. info.stale: false when the local
      copy was made from the stored version (so it is simply newer), true when another device saved since, null when
      unknown (a visit that could not reach the database). */
  function mergeDoc(name, stored, local, info) {
    var stale = info ? info.stale : null
    if (stale === false) return local
    if (info && 'base' in info) return name === 'state' ? mergeState3(stored, local, info.base) : name === 'session' ? mergeSession3(stored, local, info.base) : stored
    if (!local) return stored
    if (!stored) return stale && name === 'session' ? null : local // a test finished or discarded on another device stays gone
    if (name === 'session') {
      if (stale && local.id !== stored.id) return stored // another device moved on to a different test
      return (local.updated || 0) > (stored.updated || 0) ? local : stored
    }
    if (name !== 'state') return stored
    var a = normalizeState(stored), b = normalizeState(local), ids = {}
    a.history.forEach(function (e) { ids[e.id] = 1 })
    b.history.forEach(function (e) { if (!ids[e.id]) a.history.push(e) })
    a.history.sort(function (x, y) { return x.at - y.at })
    function fold(key, size) { Object.keys(b[key]).forEach(function (k) { if (!a[key][k] || size(b[key][k]) > size(a[key][k])) a[key][k] = b[key][k] }) }
    fold('seen', function (x) { return x.n || 0 })
    fold('frqSeen', function (x) { return x.n || 0 })
    fold('topics', function (x) { return (x.a || 0) + (x.fa || 0) })
    fold('asked', function (x) { return x.n || 0 })
    Object.keys(b.learn).forEach(function (k) { a.learn[k] = mergeLearn(a.learn[k], b.learn[k]) })
    a.asksGone = goneList(a.asksGone, b.asksGone)
    a.asks = byNewest(a.asks.concat(b.asks.filter(function (q) { return !a.asks.some(function (p) { return p.id === q.id }) })), a.asksGone)
    b.kept.forEach(function (id) { if (a.kept.indexOf(id) < 0) a.kept.push(id) })
    Object.keys(b.fbd).forEach(function (k) { if (!a.fbd[k]) a.fbd[k] = b.fbd[k] })
    if (!a.ad && b.ad) a.ad = b.ad
    a.seq = Math.max(a.seq, b.seq)
    if (!stale) Object.keys(b.prefs).forEach(function (k) { a.prefs[k] = b.prefs[k] }) // settings changed elsewhere since win
    return a
  }
  /** One topic's lesson and review record from two devices: opened first, every quick check and section seen on
      either, finished if either finished, and the review record with more reviews in it (the later one on a tie).
      With base z (the version both devices last agreed on; x is the stored copy, y this device's), a change made on
      only one device wins: "mark as not finished" on one device is kept even if the other only read a section, and
      so is the review record of the only device that reviewed. Where both changed it, this device's (y) wins a tie. */
  function mergeLearn(x, y, z) {
    if (!isObj(x)) return y
    if (!isObj(y)) return x
    var b = isObj(z) ? z : null
    var dx = x.d || 0, dy = y.d || 0, d = Math.max(dx, dy)
    if (b) { var dz = b.d || 0; d = dx === dz ? dy : dy === dz ? dx : Math.max(dx, dy) }
    var o = { o: Math.min(x.o || y.o || 0, y.o || x.o || 0), d: d, c: Object.assign({}, y.c || {}, x.c || {}) }
    var sn = Object.assign({}, y.s || {}, x.s || {})
    if (Object.keys(sn).length) o.s = sn
    var r
    if (!isObj(x.r)) r = y.r
    else if (!isObj(y.r)) r = x.r
    else if (b && same(x.r, b.r)) r = y.r
    else if (b && same(y.r, b.r)) r = x.r
    else {
      var nx = x.r.n || 0, ny = y.r.n || 0, lx = x.r.last || 0, ly = y.r.last || 0
      r = nx !== ny ? (nx > ny ? x.r : y.r) : lx !== ly ? (lx > ly ? x.r : y.r) : b ? y.r : x.r
    }
    if (r) o.r = r
    return o
  }
  // Two devices open at once: a three-way merge against base, the version both last agreed on, keeps each change
  // made on either device since. Where both changed the same thing, this device's change wins.
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b) }
  /** Questions asked on the Ask tab, newest first, the last 20, leaving out ones deleted on any device. */
  function byNewest(list, gone) { return list.filter(function (q) { return q && (!gone || gone.indexOf(q.id) < 0) }).sort(function (x, y) { return (y.at || 0) - (x.at || 0) }).slice(0, 20) }
  /** Ids of questions deleted on either device (the newest 60). */
  function goneList(a, b) { var out = (a || []).slice(); (b || []).forEach(function (id) { if (out.indexOf(id) < 0) out.push(id) }); return out.slice(-60) }
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x) }
  function merge3(stored, local, base, depth) {
    if (same(local, base)) return stored
    if (same(stored, base) || same(stored, local)) return local
    if (depth > 0 && isObj(stored) && isObj(local)) {
      var b = isObj(base) ? base : {}, out = {}
      Object.keys(Object.assign({}, stored, local)).forEach(function (k) {
        var v = merge3(stored[k], local[k], b[k], depth - 1)
        if (v !== undefined) out[k] = v
      })
      return out
    }
    return local
  }
  /** Lists of items (or of ids): additions from both devices are kept, and so are removals. */
  function mergeList(stored, local, base, key) {
    function id(x) { return key ? x && x[key] : x }
    var inB = {}, inS = {}, inL = {}, seen = {}, out = []
    ;(base || []).forEach(function (x) { inB[id(x)] = x })
    stored.forEach(function (x) { inS[id(x)] = x })
    local.forEach(function (x) { inL[id(x)] = x })
    stored.concat(local).forEach(function (x) {
      var k = id(x)
      if (seen[k]) return
      seen[k] = 1
      if (k in inB && (!(k in inS) || !(k in inL))) return // removed on one device
      out.push(k in inS && k in inL ? merge3(inS[k], inL[k], inB[k], 1) : x)
    })
    return out
  }
  function mergeState3(stored, local, base) {
    var s = normalizeState(stored), l = normalizeState(local), b = normalizeState(base ? JSON.parse(JSON.stringify(base)) : null)
    var out = merge3(s, l, b, 2)
    if (out === s || out === l) out = Object.assign({}, out)
    out.history = mergeList(s.history, l.history, b.history, 'id').sort(function (x, y) { return x.at - y.at })
    out.kept = mergeList(s.kept, l.kept, b.kept)
    out.asksGone = goneList(s.asksGone, l.asksGone)
    out.asks = byNewest(mergeList(s.asks, l.asks, b.asks, 'id'), out.asksGone)
    // questions asked on both devices about the same topic all count
    out.asked = Object.assign({}, out.asked)
    Object.keys(s.asked).forEach(function (k) {
      var x = s.asked[k], y = l.asked[k], z = b.asked[k] || { n: 0, last: 0 }
      if (y && !same(x, z) && !same(y, z)) out.asked[k] = { n: (x.n || 0) + (y.n || 0) - (z.n || 0), last: Math.max(x.last || 0, y.last || 0) }
    })
    // a topic's lesson record changed on both devices: combine the two (checks, sections, reviews)
    out.learn = Object.assign({}, out.learn)
    Object.keys(s.learn).forEach(function (k) {
      if (l.learn[k] && !same(s.learn[k], b.learn[k]) && !same(l.learn[k], b.learn[k])) out.learn[k] = mergeLearn(s.learn[k], l.learn[k], b.learn[k])
    })
    out.ad = merge3(s.ad, l.ad, b.ad, 0) // adaptive practice moves as a whole
    out.seq = Math.max(s.seq || 1, l.seq || 1)
    return normalizeState(out)
  }
  function mergeSession3(stored, local, base) {
    var bid = base ? base.id : null, sid = stored ? stored.id : null, lid = local ? local.id : null
    if (lid === bid && sid === bid) return stored && local ? merge3(stored, local, base, 2) : null // the same test on both
    if (lid === bid) return stored // the other device finished it, discarded it or started another
    if (sid === bid) return local // this device did
    if (!stored || !local) return stored || local // both did: keep the test still in progress
    return (local.updated || 0) >= (stored.updated || 0) ? local : stored
  }

  /** A saved test or attempt is usable only if every question in it still exists in the bank. */
  function usable(s) {
    if (!s || !Array.isArray(s.items) || !Array.isArray(s.frqs)) return false
    var B = S.B
    return s.items.every(function (it) { return it && Array.isArray(it.perm) && (it.q || B.q[it.id]) && (!it.set || B.sets[it.set]) }) && s.frqs.every(function (id) { return B.frq[id] })
  }
  App.usable = usable
  App.saveState = function () { Store.save('state', S.state, 300) }
  App.saveSession = function (delay) {
    if (!S.session) return
    S.session.updated = Date.now()
    Store.save('session', S.session, delay === undefined ? 700 : delay)
  }
  App.pref = function (key, value) {
    if (value === undefined) return S.state.prefs[key]
    S.state.prefs[key] = value
    App.saveState()
  }

  // ---------- routing ----------
  function route() {
    if (!S.ready) return
    var name = (location.hash || '#quiz').slice(1), arg = {}
    var m = /^unit-([1-8])$/.exec(name)
    if (m) { name = 'study'; arg.unit = +m[1] }
    m = /^learn-(\d\.\d)$/.exec(name)
    if (m) { name = 'learn'; arg.topic = m[1] }
    m = /^recap-(\d\.\d)$/.exec(name)
    if (m) { name = 'learn'; arg.topic = m[1]; arg.recap = true }
    m = /^reviews-(\d\.\d)$/.exec(name)
    if (m) { name = 'reviews'; arg.topic = m[1] }
    if (name === 'home' || name === 'topics') name = name === 'home' ? 'quiz' : 'study'
    if (name === 'history') name = 'results'
    if (!App.views[name]) name = 'quiz'
    if (name === 'exam' && !S.session) name = S.last ? 'review' : 'quiz'
    show(name, arg)
  }
  function show(name, arg) {
    if (S.cleanup) { var c = S.cleanup; S.cleanup = null; try { c() } catch (e) {} }
    S.view = name
    S.arg = arg || {}
    UI.clear(root)
    document.body.setAttribute('data-view', name)
    var tab = { build: 'quiz', review: 'results', reviews: 'learn', progress: 'learn', exam: (S.session && S.session.tab) || 'quiz' }[name] || name
    Array.prototype.forEach.call(document.querySelectorAll('.top-nav a'), function (a) {
      var on = a.getAttribute('href') === '#' + tab
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current')
    })
    App.views[name](root, S.arg)
    if (!S.arg.keepScroll) g.scrollTo(0, 0)
  }
  App.go = function (name) { if (location.hash === '#' + name) route(); else location.hash = name }
  App.rerender = function (keepScroll) { var a = S.arg || {}; a.keepScroll = !!keepScroll; show(S.view, a) }
  /** Moves keyboard focus to the main heading of a freshly drawn screen. */
  App.focusHead = function (el) { if (el) { el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }) } catch (e) {} } }

  // ---------- starting a test ----------
  /** Whether discarding this test would lose work. Free-response text copied in from saved drafts does not count until
      the student edits it (the drafts are kept separately anyway). */
  function sessionProgress(s) {
    if (!s) return false
    if (Object.keys(s.answers || {}).length > 0 || Object.keys(s.frqEdited || {}).length > 0) return true
    return !s.carried && Object.keys(s.frqText || {}).length > 0 // a test saved before edits were tracked
  }
  App.newSession = function (exam, config) {
    return { v: 1, id: 'a' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), kind: exam.kind, title: exam.title, mode: exam.mode, timed: exam.timed, order: exam.order, config: config,
      items: exam.items, frqs: exam.frqs, seq: exam.seq, minutes: exam.minutes, branch: exam.branch,
      answers: {}, times: {}, flags: {}, elim: {}, checked: {}, frqText: {}, frqNum: {}, frqScore: {},
      stage: 'intro', pos: 0, fpos: 0, el: { mcq: 0, frq: 0 }, started: Date.now(), updated: Date.now() }
  }
  App.build = function (config) {
    var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0
    var exam = Engine.buildExam(config, S.state, seed)
    // A custom test can ask for more than its choices allow: say so rather than quietly starting a shorter test.
    if (config.kind === 'custom' && (exam.items.length || exam.frqs.length)) {
      var miss = [], nF = (config.long || 0) + (config.short || 0)
      if (exam.items.length < (config.nMcq || 0)) miss.push(exam.items.length + ' of ' + config.nMcq + ' multiple-choice')
      if (exam.frqs.length < nF) miss.push(exam.frqs.length + ' of ' + nF + ' free-response')
      if (miss.length) UI.toast('Only ' + miss.join(' and ') + ' questions match your choices.')
    }
    return exam
  }
  /** Builds a test from a configuration and opens it. Asks first when another test is in progress. */
  /** What discarding a test deletes: its answers. Free-response writing is kept as drafts. */
  App.discardText = function (s) {
    return 'Your answers' + (s.title ? ' in “' + s.title + '”' : '') + ' will be deleted.' + (s.frqs && s.frqs.length ? ' What you wrote in the free response stays saved as a draft for next time.' : '')
  }
  App.start = function (config) {
    function begin() {
      var exam
      try { exam = App.build(config) } catch (e) { UI.toast('That test could not be built. Try different choices.'); return }
      if (!exam.items.length && !exam.frqs.length) { UI.toast('No questions match those choices. Try adding units or topics.'); return }
      S.session = App.newSession(exam, config)
      if (config.tab) S.session.tab = config.tab
      App.applyDrafts(S.session)
      S.state.seq = Math.max(S.state.seq || 1, exam.seq || 1)
      App.saveState()
      App.saveSession(0)
      App.go('exam')
    }
    if (S.session && sessionProgress(S.session)) {
      UI.confirm('Replace the test in progress?', 'Starting a new test discards the one in progress. ' + App.discardText(S.session), 'Discard and start', true).then(function (yes) { if (yes) begin() })
    } else begin()
  }
  /** What the full, half and quick tests cover: 'final' (Units 1 and 2, the default) or 'all' (every unit that has
      practice questions, weighted like the AP exam). Only offered once a later unit has practice questions. */
  App.scope = function () { return App.pref('scope') === 'all' && S.B.units.length > Engine.UNITS.length ? 'all' : 'final' }
  App.scopeUnits = function () { return App.scope() === 'all' ? S.B.units.map(function (u) { return u.unit }) : Engine.UNITS.slice() }
  App.presetConfig = function (key, mode) {
    var p = Engine.PRESETS[key]
    var cfg = { kind: key, title: p.title, nMcq: p.nMcq, long: p.long, short: p.short, units: Engine.UNITS.slice(), difficulty: 'standard', order: 'mixed', mode: mode, timed: mode === 'exam' }
    if (key !== 'class' && App.scope() === 'all') {
      cfg.units = App.scopeUnits(); cfg.byWeight = true
      cfg.title = key === 'full' ? 'Full AP Physics 1 practice exam' : p.title + ', all units'
    }
    if (key === 'class') {
      var cu = App.pref('classUnit') || 0
      cfg.style = 'class'; cfg.genShare = 0.08
      if (cu) { cfg.units = [cu]; cfg.title = 'Unit ' + cu + ' class-style test' }
      else cfg.title = 'Class-style test, Units 1 and 2'
    }
    return cfg
  }
  App.topicConfig = function (topicId) {
    var t = S.B.topic[topicId], focus = {}
    focus[topicId] = 4
    var branch = (t.related || []).filter(function (r) { return App.hasPractice(r) }).slice(0, 2)
    branch.forEach(function (r) { focus[r] = 1 })
    return { kind: 'followup', title: topicId + ' ' + t.name, focus: focus, branch: branch, mode: 'study', timed: false }
  }
  App.unitConfig = function (unit) {
    var u = S.B.units.filter(function (x) { return x.unit === unit })[0]
    return { kind: 'unit', title: 'Unit ' + unit + ' quiz', units: [unit], nMcq: 15, short: 0, long: 0, mode: App.pref('mode') || 'exam', timed: (App.pref('mode') || 'exam') === 'exam', difficulty: 'standard', order: 'mixed', unitName: u.name }
  }
  /** The unit the "Unit test" card starts on: the one picked last, else the unit of the lesson finished (or opened)
      most recently, else the first unit after the final. Only units with practice questions count. */
  App.testUnit = function () {
    var have = S.B.units.map(function (u) { return u.unit }), pick = App.pref('testUnit'), best = null, L = S.state.learn || {}
    if (have.indexOf(pick) >= 0) return pick
    Object.keys(L).forEach(function (id) {
      var t = S.B.topic[id], at = L[id].d || L[id].o || 0
      if (t && at && have.indexOf(t.unit) >= 0 && (!best || at > best.at)) best = { unit: t.unit, at: at }
    })
    return best ? best.unit : have.filter(function (u) { return Engine.UNITS.indexOf(u) < 0 })[0] || have[0]
  }
  /** A test on one unit: the unit quiz plus a free-response question when the unit has one. */
  App.unitTestConfig = function (unit) {
    var c = App.unitConfig(unit)
    c.title = 'Unit ' + unit + ' test'; c.long = Engine.frqPool({ units: [unit] }).length ? 1 : 0
    return c
  }
  App.describe = function (nMcq, nLong, nShort) {
    var parts = []
    if (nMcq) parts.push(nMcq + ' multiple-choice')
    if (nLong + nShort) parts.push((nLong + nShort) + ' free-response')
    return parts.join(' + ')
  }
  App.minutes = function (nMcq, nLong, nShort) { return Math.ceil(nMcq * Engine.MIN_PER_MCQ) + ((nLong || 0) + (nShort || 0)) * Engine.MIN_PER_FRQ }
  // ---------- free-response drafts ----------
  // What the student writes on a free-response question (text, final answers, drawings) is also kept in the saved
  // progress, per question: state.frqDrafts[frqId] = {label: text}, state.numDrafts[frqId] = {label: typed number},
  // state.padDrafts[padId] = strokes. Answers carried over from the earlier version of this site start out there too.
  // A new test copies the drafts of its questions; a draft is deleted only when its question is finished in a test.
  function frqPadIds(f) { var out = []; f.parts.forEach(function (p) { (p.pads || []).forEach(function (pd) { out.push(pd.id) }) }); return out }
  function copyStrokes(st) { return st.map(function (x) { return x.slice() }) }
  /** Copies the saved drafts of the test's free-response questions into it. The drafts stay where they are. */
  App.applyDrafts = function (ses) {
    var st = S.state, nd = st.numDrafts || {}, used = false
    ;(ses.frqs || []).forEach(function (id) {
      var f = S.B.frq[id]
      if (!f) return
      if (st.frqDrafts[id]) { ses.frqText[id] = Object.assign({}, st.frqDrafts[id]); used = true }
      if (nd[id]) { ses.frqNum[id] = Object.assign({}, nd[id]); used = true }
      frqPadIds(f).forEach(function (pid) { var k = st.padDrafts[pid]; if (k && k.length) { (ses.frqPads = ses.frqPads || {})[pid] = copyStrokes(k); used = true } })
    })
    if (used) ses.carried = true
  }
  /** Saves what is written on one free-response question of the test in progress as its draft. */
  App.saveDraft = function (ses, id) {
    var st = S.state, f = S.B.frq[id]
    if (!f) return
    ;(ses.frqEdited = ses.frqEdited || {})[id] = 1 // the questions written on in this test
    function keep(map, src) {
      var out = {}, any = false
      Object.keys(src || {}).forEach(function (k) { if (String(src[k]).trim()) { out[k] = src[k]; any = true } })
      if (any) map[id] = out; else delete map[id]
    }
    keep(st.frqDrafts, ses.frqText[id])
    keep(st.numDrafts = st.numDrafts || {}, ses.frqNum[id])
    frqPadIds(f).forEach(function (pid) { var k = ses.frqPads && ses.frqPads[pid]; if (k && k.length) st.padDrafts[pid] = copyStrokes(k); else delete st.padDrafts[pid] })
    Store.save('state', st, 1500)
  }
  /** Deletes the drafts of these free-response questions (they were finished in a test, or the test was started over). */
  App.clearDrafts = function (ids) {
    var st = S.state, changed = false
    ;(ids || []).forEach(function (id) {
      var f = S.B.frq[id]
      if (st.frqDrafts[id]) { delete st.frqDrafts[id]; changed = true }
      if (st.numDrafts && st.numDrafts[id]) { delete st.numDrafts[id]; changed = true }
      if (f) frqPadIds(f).forEach(function (pid) { if (st.padDrafts[pid]) { delete st.padDrafts[pid]; changed = true } })
    })
    if (changed) App.saveState()
  }

  // ---------- shared pieces ----------
  App.levelChip = function (level) { var L = LEVEL[level] || LEVEL['new']; return h('span', { class: 'chip ' + L.cls, text: L.label }) }
  App.meter = function (frac, label) {
    var cls = frac === null ? '' : frac >= 0.75 ? ' good' : frac >= 0.5 ? ' warn' : ' bad'
    return h('div', { class: 'meter' + cls, role: 'img', 'aria-label': label || (frac === null ? 'No data yet' : Math.round(frac * 100) + ' percent') }, h('i', { style: { width: (frac === null ? 0 : Math.max(3, Math.round(frac * 100))) + '%' } }))
  }
  /** The review card for one topic. */
  App.noteCard = function (topicId) {
    var n = S.B.notes[topicId], t = S.B.topic[topicId]
    if (!n) return h('div', { class: 'notecard' }, h('p', { class: 'muted', text: 'The review card for this topic is not available.' }))
    function list(title, items, cls) { return items && items.length ? h('div', null, h('h4', { text: title }), h('ul', { class: cls || '' }, items.map(function (x) { return h('li', { rich: x }) }))) : null }
    return h('div', { class: 'notecard' },
      h('p', { class: 'ex-text', rich: n.summary }),
      list('What you must know', n.mustKnow),
      list('Formulas and relationships', n.formulas, 'formulas'),
      list('Mistakes that cost points', n.traps, 'traps'),
      n.tip ? h('div', { class: 'note' }, h('b', { text: 'Exam tip. ' }), h('span', { rich: n.tip })) : null,
      h('div', { class: 'row' },
        App.learnReady && App.learnReady(topicId) ? h('a', { class: 'btn btn-sm', href: '#learn-' + topicId, onclick: closeLayers }, UI.icon('book'), h('span', { text: 'Lesson' })) : null,
        App.hasPractice(topicId) ? UI.btn('Practice ' + t.id, { kind: 'primary', cls: 'btn-sm', icon: 'target', onclick: function () { closeLayers(); App.start(App.topicConfig(topicId)) } }) : null))
  }
  /** Whether a topic has practice questions (written or generated). */
  App.hasPractice = function (topicId) { return S.B.topics.some(function (t) { return t.id === topicId }) }
  var noteHandle = null
  function closeLayers() { if (noteHandle && noteHandle.close) noteHandle.close() }
  App.openNote = function (topicId) {
    var t = S.B.topic[topicId]
    noteHandle = {}
    return UI.dialog({ title: t.id + ' ' + t.name, body: App.noteCard(topicId), side: true, handle: noteHandle })
  }
  function quizCard(q, main) {
    var cfg = q.config, count = cfg.focus ? Object.keys(cfg.focus).reduce(function (t, k) { return t + cfg.focus[k] }, 0) : cfg.ids ? cfg.ids.length : cfg.nMcq
    var B = S.B
    return h('article', { class: 'card rec' + (main ? ' preset-main' : '') },
      h('h3', { text: q.title }),
      h('div', { class: 'detail', text: q.detail }),
      h('p', { text: q.why }),
      cfg.branch && cfg.branch.length ? h('div', { class: 'branch' }, h('span', { text: 'Branches into' }), cfg.branch.map(function (t) { var nm = t + ' ' + (B.topic[t] ? B.topic[t].name : ''); return h('span', { class: 'chip chip-accent chip-clip', title: nm }, h('span', { text: nm })) })) : null,
      h('div', { class: 'row' }, h('span', { class: 'chip', text: 'about ' + count + ' questions' }), cfg.long || cfg.short ? h('span', { class: 'chip', text: '1 free-response' }) : null, h('span', { class: 'chip', text: 'study mode' })),
      UI.btn('Start', { kind: main ? 'primary' : 'plain', iconEnd: 'right', onclick: function () { App.start(cfg) } }))
  }
  App.quizCard = quizCard

  // ---------- the Multiple choice tab: choosing a test ----------
  App.views.quiz = function (el) {
    var B = S.B, st = S.state, mode = App.pref('mode') || 'exam'
    var an = Engine.analyze(st, null), rec = Engine.recommend(st, null)
    var page = h('div', { class: 'page fade-in' })
    var h1 = h('h1', { text: 'Multiple choice' })
    var nGen = g.Gen ? g.Gen.list().length : 0, many = B.units.length > Engine.UNITS.length, scope = App.scope()
    page.appendChild(h('header', { class: 'hero' },
      h('p', { class: 'eyebrow', text: (many ? Engine.unitList(B.units.map(function (u) { return u.unit })) : 'Units 1 and 2') + ' · ' + B.topics.length + ' topics · ' + B.mcqCount + ' questions' + (nGen ? ' + ' + nGen + ' that come with new numbers each time' : '') }),
      h1,
      h('p', { class: 'lede', text: 'Choose a test. Every one draws questions you have not seen first, explains every answer choice, and feeds the follow-up quizzes below.' + (many ? ' The tests start on Units 1 and 2, your final; switch to all units for whole-course AP practice.' : '') })))

    if (S.session) {
      var s = S.session, done = Object.keys(s.answers).length
      page.appendChild(h('section', { class: 'card resume', 'aria-label': 'Test in progress' },
        h('div', { class: 'grow' }, h('h3', { text: 'Pick up where you left off' }),
          h('p', { class: 'muted', text: s.title + ' · ' + (s.stage === 'frq' || s.stage === 'score' || s.stage === 'frqintro' ? 'free-response section' : done + ' of ' + s.items.length + ' answered') + ' · ' + MODES[s.mode].label.toLowerCase() })),
        UI.btn('Discard', { kind: 'ghost', onclick: function () { UI.confirm('Discard this test?', App.discardText(s), 'Discard', true).then(function (yes) { if (yes) { S.session = null; Store.save('session', null); App.rerender() } }) } }),
        UI.btn('Resume', { kind: 'primary', iconEnd: 'right', onclick: function () { App.go('exam') } })))
    }

    // topics due for spaced review
    var dueN = App.Progress ? App.Progress.dueList().length : 0
    if (dueN) page.appendChild(h('div', { class: 'note note-warn rv-banner' }, h('span', { text: dueN + (dueN === 1 ? ' topic you learned is' : ' topics you learned are') + ' due for a short review, so ' + (dueN === 1 ? 'it stays' : 'they stay') + ' with you. ' }), h('a', { href: '#reviews', text: 'Review now' })))

    // start a test
    var modeBlurb = h('p', { text: MODES[mode].blurb })
    var seg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'How to take the test' }, Object.keys(MODES).map(function (k) {
      return h('button', { type: 'button', class: 'seg-b', role: 'radio', 'aria-checked': k === mode ? 'true' : 'false', text: MODES[k].label, onclick: function () { App.pref('mode', k); App.rerender(true) } })
    }))
    var cards = h('div', { class: 'grid grid-cards' })
    var scopeSeg = many ? h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'What the tests cover' }, [['final', 'Units 1 and 2 (your final)'], ['all', 'All units']].map(function (o) {
      return h('button', { type: 'button', class: 'seg-b', role: 'radio', 'aria-checked': o[0] === scope ? 'true' : 'false', text: o[1], onclick: function () { App.pref('scope', o[0]); App.rerender(true) } })
    })) : null
    var BLURB_ALL = { full: 'Forty questions spread over every unit by its weight on the AP exam, plus the four kinds of AP free-response question. Timed like the real exam.', half: 'Twenty questions from every unit, weighted toward your weaker topics, plus two free-response questions.', quick: 'Ten mixed questions from every unit when you only have twenty minutes.' }
    ;['full', 'half', 'quick'].forEach(function (key) {
      var p = Engine.PRESETS[key], mins = App.minutes(p.nMcq, p.long, p.short)
      cards.appendChild(h('article', { class: 'card preset' + (key === 'full' ? ' preset-main' : '') },
        h('h3', { text: scope === 'all' ? (key === 'full' ? 'Full AP practice exam' : p.title) : p.title }),
        h('div', { class: 'meta' }, h('span', { class: 'chip', text: p.nMcq + ' multiple-choice' }), p.long + p.short ? h('span', { class: 'chip', text: (p.long + p.short) + ' free-response' }) : null, h('span', { class: 'chip', text: mode === 'exam' ? UI.fmtMins(mins) : 'untimed' })),
        h('p', { text: scope === 'all' ? BLURB_ALL[key] : p.blurb }),
        UI.btn('Start', { kind: key === 'full' ? 'primary' : 'plain', iconEnd: 'right', onclick: function () { App.start(App.presetConfig(key, mode)) } })))
    })
    // a test on one unit, for whichever unit the student is learning
    if (many) {
      var tu = App.testUnit(), tc = App.unitTestConfig(tu), tuName = B.units.filter(function (u) { return u.unit === tu })[0].name
      cards.appendChild(h('article', { class: 'card preset', id: 'unit-test' },
        h('h3', { text: 'Unit test' }),
        h('div', { class: 'meta' }, h('span', { class: 'chip', text: tc.nMcq + ' multiple-choice' }), tc.long ? h('span', { class: 'chip', text: tc.long + ' free-response' }) : null, h('span', { class: 'chip', text: mode === 'exam' ? UI.fmtMins(App.minutes(tc.nMcq, tc.long, 0)) : 'untimed' })),
        h('p', { text: 'Unit ' + tu + ', ' + tuName + '. Take it when you finish a unit’s lessons, and again a few weeks later. The results show which topics to go back to.' }),
        h('div', { class: 'field' }, h('span', { class: 'label', text: 'Unit' }), h('div', { class: 'seg seg-tight', role: 'radiogroup', 'aria-label': 'Unit for the unit test' }, B.units.map(function (u) {
          return h('button', { type: 'button', class: 'seg-b', role: 'radio', 'aria-checked': u.unit === tu ? 'true' : 'false', 'aria-label': 'Unit ' + u.unit + ', ' + u.name, text: String(u.unit), title: 'Unit ' + u.unit + ', ' + u.name, onclick: function () { App.pref('testUnit', u.unit); App.rerender(true) } })
        }))),
        UI.btn('Start', { kind: 'plain', iconEnd: 'right', onclick: function () { App.start(App.unitTestConfig(tu)) } })))
    }
    // a test written the way the student's teacher writes them
    var cp = Engine.PRESETS['class'], cu = App.pref('classUnit') || 0
    var unitSeg = h('div', { class: 'seg seg-tight', role: 'radiogroup', 'aria-label': 'Unit for the class-style test' }, [0, 1, 2].map(function (u) {
      return h('button', { type: 'button', class: 'seg-b', role: 'radio', 'aria-checked': u === cu ? 'true' : 'false', text: u ? 'Unit ' + u : 'All', title: u ? 'Unit ' + u + ' only' : 'Units 1 and 2', onclick: function () { App.pref('classUnit', u); App.rerender(true) } })
    }))
    cards.appendChild(h('article', { class: 'card preset' },
      h('h3', { text: cp.title }),
      h('div', { class: 'meta' }, h('span', { class: 'chip', text: cp.nMcq + ' multiple-choice' }), h('span', { class: 'chip', text: '1 written problem' }), h('span', { class: 'chip', text: mode === 'exam' ? UI.fmtMins(App.minutes(cp.nMcq, cp.long, 0)) : 'untimed' })),
      h('p', { text: (cu ? 'Unit ' + cu + ' only. ' : 'Both units. ') + 'Questions in the formats of your class quizzes: three-choice questions, table choices, “select all that apply” and “we cannot determine”, plus a written problem in the class style.' }),
      h('div', { class: 'field' }, h('span', { class: 'label', text: 'Unit' }), unitSeg),
      UI.btn('Start', { kind: 'plain', iconEnd: 'right', onclick: function () { App.start(App.presetConfig('class', mode)) } })))
    cards.appendChild(h('article', { class: 'card preset' },
      h('h3', { text: 'Build your own' }),
      h('div', { class: 'meta' }, h('span', { class: 'chip', text: 'any length' }), h('span', { class: 'chip', text: 'any units or topics' })),
      h('p', { text: 'Choose the length, units, topics, difficulty, question style (including trick questions only) and free-response count.' }),
      h('a', { class: 'btn', href: '#build' }, h('span', { text: 'Set it up' }), UI.icon('right'))))
    page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-start' },
      h('div', { class: 'section-head' }, h('h2', { id: 'h-start', text: 'Start a test' })),
      h('div', { class: 'mode-row' }, seg, modeBlurb), scopeSeg ? h('div', { class: 'mode-row' }, scopeSeg, h('p', { text: scope === 'all' ? 'The full, half and quick tests draw on every unit with practice questions.' : 'The full, half and quick tests cover Units 1 and 2, the units on your final.' })) : null, cards))

    // next quizzes
    var tried = st.history.length > 0
    var recGrid = h('div', { class: 'grid grid-cards' }, rec.quizzes.map(function (q, i) { return quizCard(q, tried && i === 0 && q.key === 'fix') }))
    page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-next' },
      h('div', { class: 'section-head' }, h('h2', { id: 'h-next', text: 'Your next quizzes' }),
        h('p', { text: tried ? 'Built from your results so far. They change as you improve.' : 'Finish one test and this fills with quizzes aimed at your weak spots.' })),
      recGrid))

    // units
    var tiles = h('div', { class: 'tiles' }, an.units.map(function (u) {
      var m = u.mastery
      return h('a', { class: 'tile', href: '#unit-' + u.unit, 'aria-label': 'Unit ' + u.unit + ', ' + u.name + (m === null ? ', not tried yet' : ', mastery ' + Math.round(m * 100) + ' percent') },
        h('span', { class: 'tile-top' }, h('span', { text: 'Unit ' + u.unit }), h('span', { text: m === null ? '—' : Math.round(m * 100) + '%' })),
        h('span', { class: 'tile-sym', text: UNIT_SYM[u.unit] }),
        h('span', { class: 'tile-name', text: u.name }),
        App.meter(m, 'Mastery'),
        h('span', { class: 'fine', text: u.covered + ' of ' + u.topics + ' topics practiced' }))
    }))
    page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-units' },
      h('div', { class: 'section-head' }, h('h2', { id: 'h-units', text: 'Units' }), h('p', { text: 'Open a unit for its review cards and topic practice in the Study guide.' })), tiles))

    // recent results
    if (tried) {
      var recent = st.history.slice(-4).reverse()
      page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-recent' },
        h('div', { class: 'section-head' }, h('h2', { id: 'h-recent', text: 'Recent results' }), h('a', { href: '#results', text: 'All results' })),
        App.historyList(recent)))
    }
    page.appendChild(App.footer())
    el.appendChild(page)
  }

  App.historyList = function (entries) {
    return h('ul', { class: 'list' }, entries.map(function (e) {
      var kept = S.state.kept.indexOf(e.id) >= 0
      return h('li', null,
        h('div', { class: 'grow' }, h('div', { class: 'title', text: e.title }), h('div', { class: 'fine', text: UI.fmtDate(e.at) + ' · ' + (e.mode === 'study' ? 'study mode' : 'exam mode') })),
        h('span', { class: 'num', text: e.n ? e.c + '/' + e.n + ' multiple choice' : '' }),
        e.fm ? h('span', { class: 'num', text: e.fp + '/' + e.fm + ' free response' }) : null,
        e.pct !== null && e.pct !== undefined ? h('span', { class: 'chip ' + (e.pct >= 0.72 ? 'chip-good' : e.pct >= 0.5 ? 'chip-warn' : 'chip-bad'), text: UI.pct(e.pct) }) : null,
        kept ? UI.btn('Review', { cls: 'btn-sm', onclick: function () { App.openAttempt(e.id) } }) : null)
    }))
  }
  App.openAttempt = function (id) {
    Store.read('att-' + id).then(function (s) {
      if (!s || !usable(s)) { UI.toast('The details of that attempt are no longer stored.'); return }
      S.last = s
      App.go('review')
    })
  }
  function savedText() {
    var mode = Store.mode()
    return mode === 'db' ? 'Your progress is saved to your account for this page.' : mode === 'local' ? 'Your progress is saved in this browser only.' : 'Progress cannot be saved in this view, so it lasts until you close the page.'
  }
  App.footer = function () {
    return h('footer', { class: 'site-foot' },
      h('p', { class: 'fine', text: 'These are original lessons and practice questions written in the style of the AP Physics 1 exam, set up for a semester final on Units 1 and 2. This page is not affiliated with or endorsed by College Board, and AP score estimates are rough guides, not predictions.' }),
      h('p', { class: 'fine save-note', text: savedText() }))
  }

  // ---------- build your own ----------
  App.views.build = function (el) {
    var B = S.B, saved = App.pref('build') || {}
    var cfg = { nMcq: saved.nMcq === undefined ? 20 : saved.nMcq, units: (saved.units || Engine.UNITS).filter(function (u) { return B.units.some(function (x) { return x.unit === u }) }), off: Object.assign({}, saved.off || {}), long: saved.long || 0, short: 0,
      difficulty: saved.difficulty || 'standard', order: saved.order || 'mixed', mode: saved.mode || App.pref('mode') || 'exam', timed: saved.timed === undefined ? true : saved.timed, fresh: saved.fresh || 'some', style: saved.style || 'mixed' }
    var page = h('div', { class: 'page page-narrow fade-in' })
    var h1 = h('h1', { text: 'Build your own test' })
    if (!cfg.units.length) cfg.units = Engine.UNITS.slice()
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow' }, h('a', { href: '#quiz', text: 'Multiple choice' }), ' / Build'), h1,
      h('p', { class: 'lede', text: 'Each build draws questions you have not seen first, then ones you missed, and changes the numbers in the questions that are generated fresh.' })))
    var form = h('form', { class: 'card stack', onsubmit: function (ev) { ev.preventDefault(); start() } })
    var summary = h('p', { class: 'note', 'aria-live': 'polite' })

    function radio(label, key, options, hint) {
      var seg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label })
      function draw() {
        UI.clear(seg)
        options.forEach(function (o) {
          seg.appendChild(h('button', { type: 'button', class: 'seg-b', role: 'radio', 'aria-checked': cfg[key] === o[0] ? 'true' : 'false', text: o[1], onclick: function () { cfg[key] = o[0]; draw(); refresh() } }))
        })
      }
      draw()
      return h('fieldset', { class: 'field' }, h('legend', { text: label }), seg, hint ? h('p', { class: 'hint', text: hint }) : null)
    }
    function stepper(label, key, max, hint) {
      var out = h('output', { text: String(cfg[key]) })
      var minus = h('button', { type: 'button', 'aria-label': 'Fewer ' + label.toLowerCase(), text: '−', onclick: function () { set(cfg[key] - 1) } })
      var plus = h('button', { type: 'button', 'aria-label': 'More ' + label.toLowerCase(), text: '+', onclick: function () { set(cfg[key] + 1) } })
      function set(v) { cfg[key] = Math.max(0, Math.min(max(), v)); sync(); refresh() }
      function sync() { if (cfg[key] > max()) cfg[key] = max(); out.textContent = String(cfg[key]); minus.disabled = cfg[key] <= 0; plus.disabled = cfg[key] >= max() }
      sync()
      var hintEl = hint ? h('p', { class: 'hint', text: hint }) : null
      return { el: h('div', { class: 'field' }, h('span', { class: 'label', text: label }), h('div', { class: 'stepper' }, minus, out, plus), hintEl), sync: sync, hint: hintEl }
    }
    // The same pool the engine draws from (units and style), so the stepper never offers more than a test can hold.
    function frqPool() { return Engine.frqPool({ units: cfg.units, style: cfg.style }) }
    function frqCount() { return frqPool().length }

    form.appendChild(radio('Multiple-choice questions', 'nMcq', [[0, 'None'], [5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30'], [40, '40']], 'The real exam allows 2 minutes per question.'))

    // units and topics
    var unitBox = h('div', { class: 'row' }), topicBox = h('div', { class: 'stack' })
    function drawUnits() {
      UI.clear(unitBox)
      B.units.forEach(function (u) {
        var on = cfg.units.indexOf(u.unit) >= 0
        unitBox.appendChild(h('button', { type: 'button', class: 'btn btn-sm' + (on ? ' btn-on' : ''), 'aria-pressed': on ? 'true' : 'false', title: u.name, onclick: function () {
          if (on) cfg.units = cfg.units.filter(function (x) { return x !== u.unit }); else { cfg.units.push(u.unit); cfg.units.sort(function (a, b) { return a - b }) }
          drawUnits(); drawTopics(); refresh()
        } }, h('span', { text: 'Unit ' + u.unit + ' · ' + u.name })))
      })
    }
    function drawTopics() {
      UI.clear(topicBox)
      cfg.units.forEach(function (u) {
        var unit = B.units.filter(function (x) { return x.unit === u })[0]
        var boxes = B.topics.filter(function (t) { return t.unit === u }).map(function (t) {
          var cb = h('input', { type: 'checkbox', onchange: function () { if (cb.checked) delete cfg.off[t.id]; else cfg.off[t.id] = 1; refresh() } })
          cb.checked = !cfg.off[t.id]
          return h('label', { class: 'check' }, cb, h('span', null, h('span', { class: 'muted num', text: t.id + ' ' }), t.name))
        })
        topicBox.appendChild(h('div', null, h('h3', { text: 'Unit ' + u + ' · ' + unit.name, style: { 'margin-bottom': '8px' } }), h('div', { class: 'grid grid-2', style: { gap: '6px 18px' } }, boxes)))
      })
    }
    drawUnits(); drawTopics()
    form.appendChild(h('fieldset', { class: 'field' }, h('legend', { text: 'Units' }), unitBox,
      h('details', { class: 'disclose' }, h('summary', { text: 'Pick specific topics' }), h('div', { class: 'disclose-body' }, topicBox))))

    var stLong = stepper('Free-response questions', 'long', function () { return Math.min(4, frqCount()) }, 'About 25 minutes each. With four, you get one of each AP question type.')
    var stShort = { sync: function () {} }
    form.appendChild(stLong.el)
    form.appendChild(radio('Question style', 'style', [['mixed', 'Mixed'], ['class', 'Like my class quizzes'], ['ap', 'AP exam style only'], ['trap', 'Trick questions only']], 'Class-style questions use your quiz formats: three choices, table choices, select all that apply, and “we cannot determine”. Trick questions are the ones built around a common misconception.'))
    form.appendChild(radio('Difficulty', 'difficulty', [['easier', 'Easier'], ['standard', 'Exam level'], ['harder', 'Harder']]))
    form.appendChild(radio('Question order', 'order', [['mixed', 'Mixed, like the exam'], ['unit', 'Unit by unit']]))
    form.appendChild(radio('Questions with new numbers', 'fresh', [['few', 'A few'], ['some', 'Some'], ['many', 'Many']], 'These are generated fresh each time, so you cannot memorize the answer. Trick-questions-only tests use none.'))
    form.appendChild(radio('How to take it', 'mode', [['exam', 'Exam mode'], ['study', 'Study mode']]))
    var timedCb = h('input', { type: 'checkbox', onchange: function () { cfg.timed = timedCb.checked; refresh() } })
    timedCb.checked = cfg.timed
    var timedRow = h('label', { class: 'check' }, timedCb, h('span', { text: 'Run the exam clock' }))
    form.appendChild(timedRow)
    form.appendChild(summary)
    var go = UI.btn('Start test', { kind: 'primary', cls: 'btn-lg', iconEnd: 'right' })
    go.type = 'submit'
    form.appendChild(h('div', { class: 'row row-end' }, h('a', { class: 'btn btn-ghost', href: '#quiz', text: 'Cancel' }), go))

    function topicsOn() { return B.topics.filter(function (t) { return cfg.units.indexOf(t.unit) >= 0 && !cfg.off[t.id] }).map(function (t) { return t.id }) }
    function refresh() {
      stLong.sync(); stShort.sync()
      timedRow.hidden = cfg.mode !== 'exam'
      // Count only what the engine can build from these choices (a trick-questions-only test on one topic runs out).
      var tp = topicsOn(), nMc = tp.length ? Math.min(cfg.nMcq, Engine.mcqPool({ units: cfg.units, topics: tp, style: cfg.style })) : 0
      var mins = App.minutes(nMc, cfg.long, cfg.short), ok = cfg.units.length > 0 && tp.length > 0 && (nMc > 0 || cfg.long + cfg.short > 0)
      go.disabled = !ok
      if (stLong.hint) stLong.hint.textContent = 'About 25 minutes each.' + (cfg.style !== 'class' && Engine.apTypes(frqPool()).length === Engine.apTypes().length ? ' With four, you get one of each AP question type.' : '')
      summary.textContent = !cfg.units.length ? 'Choose at least one unit.' : !tp.length ? 'Choose at least one topic.' : !(cfg.nMcq || cfg.long + cfg.short) ? 'Add some questions.'
        : !(nMc || cfg.long + cfg.short) ? 'No multiple-choice questions match these choices. Try more topics or another question style.'
        : App.describe(nMc, cfg.long, cfg.short) + (nMc + cfg.long + cfg.short === 1 ? ' question on ' : ' questions on ') + tp.length + ' topic' + (tp.length === 1 ? '' : 's') + ' · about ' + UI.fmtMins(mins) + (cfg.mode === 'exam' && cfg.timed ? ' on the clock' : ' at exam pace')
          + (nMc < cfg.nMcq ? (nMc ? '. Only ' + nMc + ' multiple-choice questions match these choices.' : '. No multiple-choice questions match these choices.') : '')
    }
    function start() {
      var tp = topicsOn()
      if (!tp.length) return
      App.pref('build', { nMcq: cfg.nMcq, units: cfg.units, off: cfg.off, long: cfg.long, short: cfg.short, difficulty: cfg.difficulty, order: cfg.order, mode: cfg.mode, timed: cfg.timed, fresh: cfg.fresh, style: cfg.style })
      var allOn = tp.length === B.topics.filter(function (t) { return cfg.units.indexOf(t.unit) >= 0 }).length
      App.start({ kind: 'custom', title: cfg.units.length === 1 ? 'Unit ' + cfg.units[0] + ' test' : 'Custom test', nMcq: cfg.nMcq, units: cfg.units.slice(), topics: allOn ? undefined : tp, long: cfg.long, short: cfg.short,
        difficulty: cfg.difficulty, order: cfg.order, mode: cfg.mode, timed: cfg.mode === 'exam' && cfg.timed, genShare: cfg.fresh === 'few' ? 0.06 : cfg.fresh === 'many' ? 0.5 : 0.18, style: cfg.style })
    }
    refresh()
    page.appendChild(h('div', { class: 'section', style: { 'margin-top': '22px' } }, form))
    el.appendChild(page)
  }

  // ---------- topics and review cards (shown in the Study guide tab) ----------
  App.renderTopics = function (page, arg) {
    var B = S.B, an = Engine.analyze(S.state, null), stats = {}, ustats = {}
    an.topics.forEach(function (t) { stats[t.id] = t })
    an.units.forEach(function (u) { ustats[u.unit] = u })
    ;(B.allUnits || an.units).forEach(function (u0) {
      var u = ustats[u0.unit], list = (B.allTopics || B.topics).filter(function (t) { return t.unit === u0.unit })
      if (!list.some(function (t) { return u || B.notes[t.id] })) return // nothing to show yet for this unit
      var sec = h('section', { class: 'section', id: 'unit-sec-' + u0.unit, 'aria-labelledby': 'h-unit-' + u0.unit })
      sec.appendChild(h('div', { class: 'unit-head' },
        h('span', { class: 'unit-sym', text: UNIT_SYM[u0.unit] || String(u0.unit), 'aria-hidden': 'true' }),
        h('div', { style: { flex: '1 1 220px' } }, h('h2', { id: 'h-unit-' + u0.unit, text: 'Unit ' + u0.unit + ' · ' + u0.name }),
          h('p', { class: 'fine', text: u ? (u.a ? u.c + ' of ' + u.a + ' multiple-choice questions right so far' : 'Not practiced yet') + ' · ' + u.topics + ' topics' : list.length + ' topics · review cards and lessons (practice questions are on their way)' })),
        u ? UI.btn('Unit ' + u0.unit + ' quiz', { cls: 'btn-sm', icon: 'play', onclick: function () { App.start(App.unitConfig(u0.unit)) } }) : null))
      list.forEach(function (t) {
        var st = stats[t.id], body = h('div'), filled = false
        if (!st && !B.notes[t.id]) return
        var d = h('details', { class: 'topic', id: 'topic-' + t.id.replace('.', '-'), ontoggle: function () { if (d.open && !filled) { filled = true; body.appendChild(App.noteCard(t.id)) } } },
          h('summary', null, h('span', { class: 'tid', text: t.id }), h('span', { class: 'tn', text: t.name }),
            st && st.a ? h('span', { class: 'fine num', text: st.c + '/' + st.a + ' right' }) : null, st ? App.levelChip(st.level) : h('span', { class: 'chip', text: 'Review card' })), body)
        sec.appendChild(d)
      })
      page.appendChild(sec)
    })
    if (arg && arg.unit) { arg.keepScroll = true; setTimeout(function () { var target = document.getElementById('unit-sec-' + arg.unit); if (target) target.scrollIntoView({ block: 'start' }) }, 0) }
  }

  // ---------- the Results tab: past tests, where you stand, what to work on ----------
  App.views.results = function (el) {
    var st = S.state, B = S.B, page = h('div', { class: 'page fade-in' }), h1 = h('h1', { text: 'Results' })
    var any = st.history.length || Object.keys(st.seen).length
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Progress' }), h1,
      h('p', { class: 'lede', text: st.history.length ? 'Every test and quiz you have finished, each with a full review, plus your weak areas across everything you have answered (adaptive practice included).'
        : any ? 'Your answers so far are counted below. Finish a test in the Multiple choice tab and it will show up here with a full review.' : 'Nothing here yet. Finish a test and it will show up with a full review.' }),
      App.Progress ? h('p', null, h('a', { class: 'btn btn-sm', href: '#progress' }, UI.icon('list'), h('span', { text: 'What you have learned, unit by unit (My progress)' }))) : null))
    if (any) {
      var an = Engine.analyze(st, null), rec = Engine.recommend(st, null)
      page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'Where you stand' }), h('p', { text: 'Recent-weighted mastery in each unit and topic.' })),
        h('div', { class: 'grid grid-2' },
          h('div', { class: 'card' }, h('h3', { style: { 'margin-bottom': '8px' }, text: 'By unit' }), App.unitBars(an.units.map(function (u) { return { label: 'Unit ' + u.unit, sub: u.name, frac: u.mastery, text: u.mastery === null ? 'not tried' : Math.round(u.mastery * 100) + '%', note: u.a ? u.c + '/' + u.a : '' } }))),
          h('div', { class: 'card' }, h('h3', { style: { 'margin-bottom': '8px' }, text: 'By topic' }), App.unitBars(an.topics.map(function (t) { return { label: t.id, sub: t.name, frac: t.m, text: t.m === null ? 'not tried' : Math.round(t.m * 100) + '%', note: t.a ? t.c + '/' + t.a : '' } }))))))
      var weak = an.weak.slice(0, 8)
      if (weak.length) page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-weak0' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-weak0', text: 'What to work on' }), h('p', { text: 'Your weakest topics across every test and practice question so far.' })),
        h('ul', { class: 'weak-list' }, weak.map(function (t) {
          return h('li', { class: 'weak' },
            h('div', null, h('span', { class: 'tid', text: t.id }), h('b', { text: t.name }), ' ', App.levelChip(t.level)),
            h('div', { class: 'why', text: t.a ? t.c + ' of ' + t.a + ' multiple-choice questions right' + (t.fa ? ', ' + t.fc + ' of ' + t.fa + ' free-response points' : '') + '.' : 'Lost free-response points here.' }),
            h('div', { class: 'acts' }, B.notes[t.id] ? UI.btn('Review card', { cls: 'btn-sm', icon: 'book', onclick: function () { App.openNote(t.id) } }) : null,
              UI.btn('Practice', { cls: 'btn-sm', icon: 'target', onclick: function () { App.start(App.topicConfig(t.id)) } })))
        }))))
      page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-next3' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-next3', text: 'Your next quizzes' }), h('p', { text: 'Built from your results so far. They change as you improve.' })),
        h('div', { class: 'grid grid-cards' }, rec.quizzes.map(function (q, i) { return App.quizCard(q, i === 0 && q.key === 'fix') }))))
    }
    if (st.history.length) {
      page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'Finished tests' }), h('p', { text: 'Open Review on any test to see every question with its explanation.' })), App.historyList(st.history.slice().reverse())))
    }
    if (any) {
      page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'Start over' })),
        h('div', { class: 'card row' }, h('p', { class: 'muted', style: { flex: '1 1 260px' }, text: 'Erase your results and question history so every question counts as new again.' }),
          UI.btn('Reset progress', { kind: 'danger', icon: 'trash', onclick: resetAll }))))
    }
    if (!st.history.length) {
      page.appendChild(h('div', { class: 'section' }, h('a', { class: 'btn btn-primary', href: '#quiz' }, h('span', { text: 'Start a test' }), UI.icon('right'))))
    }
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }
  function resetAll() {
    UI.confirm('Reset all progress?', 'This erases your results, your mastery levels, your adaptive practice and free-body diagrams, and the record of which questions you have seen. It cannot be undone.', 'Reset', true).then(function (yes) {
      if (!yes) return
      ;(S.state.kept || []).forEach(function (id) { Store.save('att-' + id, null) })
      var prefs = S.state.prefs
      S.state = normalizeState(null)
      S.state.prefs = prefs || {}
      S.state.migrated = 1
      S.last = null
      Store.save('state', S.state)
      UI.toast('Progress reset.')
      App.rerender()
    })
  }
  /** A labeled bar list: rows = [{label, sub, frac (0–1 or null), text, note}] */
  App.unitBars = function (rows) {
    return h('table', { class: 'bars' }, h('tbody', null, rows.map(function (r) {
      return h('tr', { title: r.label + (r.sub ? ' · ' + r.sub : '') + ': ' + r.text + (r.note ? ' (' + r.note + ')' : '') },
        h('th', { scope: 'row' }, r.label, r.sub ? h('small', { text: r.sub }) : null),
        h('td', null, h('div', { class: 'bar' }, r.frac === null || r.frac === undefined ? null : h('i', { style: { width: Math.round(r.frac * 100) + '%' } }))),
        h('td', { class: 'val' }, h('b', { text: r.text }), r.note ? h('span', { class: 'muted', text: '  ' + r.note }) : null))
    })))
  }

  // ---------- finishing ----------
  // Every finished test keeps its full review in its own document, att-<id>. KEEP_MAX matches the 150 entries that
  // Engine.record keeps in the history list. KEEP_CHARS keeps the attempts well inside the browser's storage when the
  // database is not available: a stored 40-question final with free response is about 30 KB, a quick check about 7 KB.
  var KEEP_MAX = 150, KEEP_CHARS = 3000000, SIZE_GUESS = 12000
  /** Drops what only the test runner needs, so a stored attempt holds just what its review uses. */
  function compactAttempt(s) {
    ;['pos', 'fpos', 'elim', 'checked', 'scoreInit', 'items0', 'carried', 'frqEdited', 'over_mcq', 'over_frq'].forEach(function (k) { delete s[k] })
    function round(map) { Object.keys(map || {}).forEach(function (k) { if (typeof map[k] === 'number') map[k] = Math.round(map[k] * 10) / 10 }) }
    round(s.times); round(s.el)
    return s
  }
  /** Stores a finished attempt. Older attempts are deleted only past the limits above, or once their history entry is gone. */
  function keepAttempt(att) {
    var st = S.state, size = st.attSize = (st.attSize && typeof st.attSize === 'object') ? st.attSize : {}, inHistory = {}, total = 0
    size[att.id] = JSON.stringify(att).length
    st.kept = st.kept.filter(function (id) { return id !== att.id })
    st.kept.push(att.id)
    st.history.forEach(function (e) { inHistory[e.id] = 1 })
    function drop(id) { Store.save('att-' + id, null); delete size[id] }
    st.kept = st.kept.filter(function (id) { if (inHistory[id]) return true; drop(id); return false })
    st.kept.forEach(function (id) { total += size[id] || SIZE_GUESS })
    while (st.kept.length > 1 && (st.kept.length > KEEP_MAX || total > KEEP_CHARS)) { var old = st.kept.shift(); total -= size[old] || SIZE_GUESS; drop(old) }
    Object.keys(size).forEach(function (id) { if (st.kept.indexOf(id) < 0) delete size[id] })
    Store.save('att-' + att.id, att)
  }
  /** Scores the test in progress, folds it into the long-term record and opens the results. */
  App.finish = function () {
    var s = S.session
    if (!s) return
    s.stage = 'done'
    s.finished = Date.now()
    var res = Engine.score(s)
    Engine.record(S.state, s, res, s.finished)
    noteFolded(s, res, {})
    App.clearDrafts(s.frqs)
    keepAttempt(compactAttempt(s))
    Store.save('session', null)
    Store.save('state', S.state)
    S.last = s
    S.session = null
    App.go('review')
  }
  /** Saves a finished attempt again (free-response scores can be entered later from the results). */
  App.saveAttempt = function (s) { Store.save('att-' + s.id, s, 500); Store.save('state', S.state, 500) }

  // Free-response points scored after the test replace what the same question added before. Engine.foldFrq adds each
  // question once (session.frqFolded); session.frqFoldedPts remembers the points it added, so they can be taken out again.
  function noteFolded(s, res, before) {
    var kept = s.frqFoldedPts = s.frqFoldedPts || {}
    s.frqs.forEach(function (id) {
      if (!(s.frqFolded && s.frqFolded[id]) || before[id]) return
      var parts = res.frq.per[id].parts, out = {}
      Object.keys(parts).forEach(function (l) { out[l] = [parts[l].pts, parts[l].max, parts[l].topic] })
      kept[id] = out
    })
  }
  /** Takes one question's earlier free-response points back out of the topic record: the reverse of Engine.foldFrq. */
  function unfold(st, parts) {
    Object.keys(parts).forEach(function (l) {
      var p = parts[l], ts = st.topics[p[2]]
      if (!ts) return
      ts.fa = Math.max(0, (ts.fa || 0) - p[1]); ts.fc = Math.max(0, (ts.fc || 0) - p[0])
      var v = p[0] === p[1] ? 1 : p[0] > 0 ? 0.5 : 0, k = (ts.recent || []).lastIndexOf(v)
      if (k >= 0) ts.recent.splice(k, 1)
    })
  }
  function samePts(old, parts) {
    var labels = Object.keys(parts)
    return labels.length === Object.keys(old).length && labels.every(function (l) { return old[l] && old[l][0] === parts[l].pts && old[l][1] === parts[l].max })
  }
  /** Applies free-response scores entered or changed after the test: the long-term record and the history entry are
      updated (a re-scored question replaces its earlier points, a question left out loses them) and the attempt is
      saved. Returns the new score. */
  App.rescoreAttempt = function (s) {
    var st = S.state, res = Engine.score(s), old = s.frqFoldedPts || {}, before = {}
    s.frqFolded = s.frqFolded || {}
    s.frqs.forEach(function (id) {
      var fr = res.frq.per[id]
      if (s.frqFolded[id] && old[id] && !(fr.scored && samePts(old[id], fr.parts))) {
        unfold(st, old[id]); delete s.frqFolded[id]; delete old[id]
        var seen = st.frqSeen[id] // its "last score": cleared when it came from this attempt and the question is now left out
        if (seen && !fr.scored && (seen.att === s.id || seen.att === undefined)) { delete seen.pts; delete seen.max; delete seen.att }
      }
      if (s.frqFolded[id]) before[id] = true
    })
    // Re-scoring an older attempt must not replace a "last score" that a later attempt set.
    var order = {}, prior = {}
    st.history.forEach(function (e, i) { order[e.id] = i })
    s.frqs.forEach(function (id) { var x = st.frqSeen[id]; if (x && x.att && x.att !== s.id && x.max) prior[id] = { pts: x.pts, max: x.max, att: x.att } })
    Engine.foldFrq(st, s, res)
    Object.keys(prior).forEach(function (id) { var p = prior[id], x = st.frqSeen[id]; if (x && order[p.att] > order[s.id]) { x.pts = p.pts; x.max = p.max; x.att = p.att } })
    noteFolded(s, res, before)
    App.saveAttempt(s)
    return res
  }

  // ---------- theme ----------
  function initTheme() {
    var btn = document.getElementById('theme-btn')
    if (!btn) return
    function current() { return document.documentElement.getAttribute('data-theme') || (g.matchMedia && g.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') }
    btn.appendChild(UI.icon('sun'))
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark'
      document.documentElement.setAttribute('data-theme', next)
      try { g.localStorage.setItem('ap1-final.theme', next) } catch (e) {}
    })
  }

  // ---------- moving progress over from the earlier one-page version ----------
  /** Reads the earlier version's saved progress from this browser (if any) and folds it in: which questions were
      answered right or wrong, adaptive practice, free-body diagrams, and free-response drafts. */
  function migrateOld(st) {
    var d = null
    try { d = JSON.parse(g.localStorage.getItem(OLD_KEY)) } catch (e) { d = null }
    if (!d || typeof d !== 'object') return
    var B = S.B, day = Math.floor(Date.now() / 86400000), n = 0
    Object.keys(d.hist || {}).forEach(function (id) {
      var q = B.q[id], r = d.hist[id]
      if (!q || !r || st.seen[id]) return
      var ok = !!r.ok
      st.seen[id] = { n: 1, c: ok ? 1 : 0, last: day, lastOk: ok }
      var ts = st.topics[q.topic] || (st.topics[q.topic] = { a: 0, c: 0, recent: [] })
      ts.a++; if (ok) ts.c++; else ts.lastMiss = day
      ts.last = day
      ts.recent.push(ok ? 1 : 0); if (ts.recent.length > 8) ts.recent.shift()
      n++
    })
    if (d.ad && typeof d.ad === 'object' && !st.ad) st.ad = d.ad
    if (d.fbd && typeof d.fbd === 'object') Object.keys(d.fbd).forEach(function (k) { if (!st.fbd[k]) st.fbd[k] = d.fbd[k] })
    if (typeof d.task === 'number') st.prefs.fbdTask = d.task
    Object.keys(d.frq || {}).forEach(function (id) {
      var t = d.frq[id] && d.frq[id].text, out = {}, any = false
      if (!t || !B.frq[id]) return
      Object.keys(t).forEach(function (k) { if (String(t[k]).trim()) { out['(' + k + ')'] = t[k]; any = true } })
      if (any) st.frqDrafts[id] = out
    })
    Object.keys(d.sk || {}).forEach(function (k) { if (Array.isArray(d.sk[k]) && d.sk[k].length) st.padDrafts[k] = d.sk[k] })
    if (n) setTimeout(function () { UI.toast('Your earlier results (' + n + ' answered questions) were carried over.') }, 600)
  }

  // ---------- boot ----------
  function loadingView(msg) { UI.clear(root).appendChild(h('div', { class: 'page loading' }, h('div', null, h('div', { class: 'spinner' }), h('p', { text: msg })))) }
  function errorView(e) {
    UI.clear(root).appendChild(h('div', { class: 'page loading' }, h('div', { class: 'stack' }, h('h1', { text: 'The question bank did not load' }),
      h('p', { class: 'muted', text: 'Check your connection and try again.' }), UI.btn('Try again', { kind: 'primary', icon: 'refresh', onclick: boot }))))
    if (g.console) console.error(e)
  }
  function getJson(name) { return fetch('data/' + name + '.json').then(function (r) { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json() }) }
  // ---------- progress saved on another device or tab while this page was open ----------
  var lastCatchUp = 0, remoteTimer = null
  /** Asks the store for saves made elsewhere (when the page comes back into view or gets focus). */
  function catchUp() {
    if (!S.ready || Date.now() - lastCatchUp < 5000) return
    lastCatchUp = Date.now()
    Store.refresh(function (n) { return n === 'state' ? S.state : S.session })
  }
  /** Replaces the contents of obj with those of next, keeping obj itself (views hold on to it). */
  function replaceInPlace(obj, next) {
    if (obj === next) return
    Object.keys(obj).forEach(function (k) { delete obj[k] })
    Object.assign(obj, next)
  }
  /** Takes in a merged document from the store: another device's progress combined with this one's. */
  function takeRemote(name, v) {
    if (!S.ready) return
    if (name === 'state') replaceInPlace(S.state, normalizeState(v))
    else if (name === 'session') {
      if (v && v.stage !== 'done' && usable(v)) { if (S.session && S.session.id === v.id) replaceInPlace(S.session, v); else S.session = v }
      else S.session = null
    }
    clearTimeout(remoteTimer)
    remoteTimer = setTimeout(showRemote, 80)
  }
  function showRemote() {
    if (S.view === 'exam' && !S.session) { App.go('quiz'); UI.toast('That test was finished or discarded on another device.'); return }
    var a = document.activeElement
    var typing = a && (a.tagName === 'TEXTAREA' || a.isContentEditable || (a.tagName === 'INPUT' && /^(text|number|search)$/.test(a.type)))
    if (!typing && !document.hidden) App.rerender(true)
    UI.toast('Updated with progress from another device or tab.')
  }

  var storeOpen = null
  function boot() {
    root = document.getElementById('view')
    loadingView('Loading the question bank…')
    storeOpen = storeOpen || Store.open(['state', 'session'], { merge: mergeDoc })
    // the lesson list loads with the bank: the review and progress pages, the home page's review banner and the
    // "Lesson" links all need to know which lessons exist (a failed load leaves the Learn tab to try again)
    var lessons = App.loadLessonIndex ? App.loadLessonIndex().catch(function () { return null }) : null
    Promise.all([Promise.all(['topics', 'mcq', 'sets', 'frq', 'notes'].map(getJson)), storeOpen, lessons]).then(function (r) {
      var d = r[0]
      Engine.init({ topics: d[0], mcq: d[1], sets: d[2], frq: d[3], notes: d[4] })
      S.B = Engine.bank()
      S.state = normalizeState(r[1].docs.state)
      if (!S.state.migrated) { migrateOld(S.state); S.state.migrated = 1; App.saveState() }
      var ses = r[1].docs.session
      if (ses && ses.stage !== 'done' && usable(ses)) S.session = ses
      else if (ses) { Store.save('session', null); if (ses.stage !== 'done') setTimeout(function () { UI.toast('Your unfinished test used an older question set and could not be restored.') }, 400) }
      S.ready = true
      route()
    }).catch(errorView)
  }
  function init() {
    initTheme()
    g.addEventListener('hashchange', route)
    g.addEventListener('pagehide', function () { if (S.session) App.saveSession(0); Store.flushAll() })
    document.addEventListener('visibilitychange', function () { if (document.hidden) { if (S.session) App.saveSession(0); Store.flushAll() } else catchUp() })
    g.addEventListener('focus', catchUp)
    Store.onRemote(takeRemote)
    Store.onChange(function (mode, err) { var note = document.querySelector('.save-note'); if (note) note.textContent = savedText(); if (err && mode !== 'loading' && S.ready && !S.warned) { S.warned = true; UI.toast('Saving ran into a problem. Your work is kept on this device for now.') } })
    if (g.claude && typeof g.claude.use === 'function') {
      Promise.resolve(g.claude.use('sample')).then(function (fn) { if (fn) { S.sample = fn; document.documentElement.classList.add('has-ai') } }).catch(function () {})
    }
    boot()
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init()
})(window)
