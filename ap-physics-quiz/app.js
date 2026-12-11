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

  var UNIT_SYM = { 1: 'Δx', 2: 'ΣF' }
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
    ;['seen', 'frqSeen', 'topics', 'prefs', 'fbd', 'frqDrafts', 'padDrafts'].forEach(function (k) { if (!st[k] || typeof st[k] !== 'object') st[k] = {} })
    if (st.ad && typeof st.ad !== 'object') st.ad = null
    if (!Array.isArray(st.history)) st.history = []
    if (!Array.isArray(st.kept)) st.kept = []
    st.seq = st.seq || 1
    st.v = 1
    return st
  }
  /** Combines the stored record with one from a visit that could not reach the database. */
  function mergeDoc(name, stored, local) {
    if (!stored) return local
    if (!local) return stored
    if (name === 'session') return (local.updated || 0) > (stored.updated || 0) ? local : stored
    if (name !== 'state') return stored
    var a = normalizeState(stored), b = normalizeState(local), ids = {}
    a.history.forEach(function (e) { ids[e.id] = 1 })
    b.history.forEach(function (e) { if (!ids[e.id]) a.history.push(e) })
    a.history.sort(function (x, y) { return x.at - y.at })
    function fold(key, size) { Object.keys(b[key]).forEach(function (k) { if (!a[key][k] || size(b[key][k]) > size(a[key][k])) a[key][k] = b[key][k] }) }
    fold('seen', function (x) { return x.n || 0 })
    fold('frqSeen', function (x) { return x.n || 0 })
    fold('topics', function (x) { return (x.a || 0) + (x.fa || 0) })
    b.kept.forEach(function (id) { if (a.kept.indexOf(id) < 0) a.kept.push(id) })
    Object.keys(b.fbd).forEach(function (k) { if (!a.fbd[k]) a.fbd[k] = b.fbd[k] })
    if (!a.ad && b.ad) a.ad = b.ad
    a.seq = Math.max(a.seq, b.seq)
    Object.keys(b.prefs).forEach(function (k) { a.prefs[k] = b.prefs[k] })
    return a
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
    var m = /^unit-([12])$/.exec(name)
    if (m) { name = 'study'; arg.unit = +m[1] }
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
    var tab = { build: 'quiz', review: 'results', exam: (S.session && S.session.tab) || 'quiz' }[name] || name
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
  function sessionProgress(s) { return !!s && (Object.keys(s.answers || {}).length > 0 || Object.keys(s.frqText || {}).length > 0) }
  App.newSession = function (exam, config) {
    return { v: 1, id: 'a' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), kind: exam.kind, title: exam.title, mode: exam.mode, timed: exam.timed, order: exam.order, config: config,
      items: exam.items, frqs: exam.frqs, seq: exam.seq, minutes: exam.minutes, branch: exam.branch,
      answers: {}, times: {}, flags: {}, elim: {}, checked: {}, frqText: {}, frqNum: {}, frqScore: {},
      stage: 'intro', pos: 0, fpos: 0, el: { mcq: 0, frq: 0 }, started: Date.now(), updated: Date.now() }
  }
  App.build = function (config) {
    var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0
    return Engine.buildExam(config, S.state, seed)
  }
  /** Builds a test from a configuration and opens it. Asks first when another test is in progress. */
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
      UI.confirm('Replace the test in progress?', 'You have answers in “' + S.session.title + '”. Starting a new test discards that work.', 'Discard and start', true).then(function (yes) { if (yes) begin() })
    } else begin()
  }
  App.presetConfig = function (key, mode) {
    var p = Engine.PRESETS[key]
    var cfg = { kind: key, title: p.title, nMcq: p.nMcq, long: p.long, short: p.short, units: Engine.UNITS.slice(), difficulty: 'standard', order: 'mixed', mode: mode, timed: mode === 'exam' }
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
    var branch = (t.related || []).slice(0, 2)
    branch.forEach(function (r) { focus[r] = 1 })
    return { kind: 'followup', title: topicId + ' ' + t.name, focus: focus, branch: branch, mode: 'study', timed: false }
  }
  App.unitConfig = function (unit) {
    var u = S.B.units.filter(function (x) { return x.unit === unit })[0]
    return { kind: 'unit', title: 'Unit ' + unit + ' quiz', units: [unit], nMcq: 15, short: 0, long: 0, mode: App.pref('mode') || 'exam', timed: (App.pref('mode') || 'exam') === 'exam', difficulty: 'standard', order: 'mixed', unitName: u.name }
  }
  App.describe = function (nMcq, nLong, nShort) {
    var parts = []
    if (nMcq) parts.push(nMcq + ' multiple-choice')
    if (nLong + nShort) parts.push((nLong + nShort) + ' free-response')
    return parts.join(' + ')
  }
  App.minutes = function (nMcq, nLong, nShort) { return Math.ceil(nMcq * Engine.MIN_PER_MCQ) + ((nLong || 0) + (nShort || 0)) * Engine.MIN_PER_FRQ }
  /** Free-response answers typed in the earlier version of this site go into the first test that uses the question. */
  App.applyDrafts = function (ses) {
    var st = S.state, used = false
    ;(ses.frqs || []).forEach(function (id) {
      var d = st.frqDrafts[id], f = S.B.frq[id]
      if (d && f) { ses.frqText[id] = Object.assign({}, d); delete st.frqDrafts[id]; used = true }
      if (f) f.parts.forEach(function (p) { (p.pads || []).forEach(function (pd) { var k = st.padDrafts[pd.id]; if (k && k.length) { (ses.frqPads = ses.frqPads || {})[pd.id] = k; delete st.padDrafts[pd.id]; used = true } }) })
    })
    if (used) App.saveState()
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
      h('div', { class: 'row' }, UI.btn('Practice ' + t.id, { kind: 'primary', cls: 'btn-sm', icon: 'target', onclick: function () { closeLayers(); App.start(App.topicConfig(topicId)) } })))
  }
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
    var nGen = g.Gen ? g.Gen.list().length : 0
    page.appendChild(h('header', { class: 'hero' },
      h('p', { class: 'eyebrow', text: 'Units 1 and 2 · ' + B.topics.length + ' topics · ' + B.mcqCount + ' questions' + (nGen ? ' + ' + nGen + ' that come with new numbers each time' : '') }),
      h1,
      h('p', { class: 'lede', text: 'Choose a test. Every one draws questions you have not seen first, explains every answer choice, and feeds the follow-up quizzes below.' })))

    if (S.session) {
      var s = S.session, done = Object.keys(s.answers).length
      page.appendChild(h('section', { class: 'card resume', 'aria-label': 'Test in progress' },
        h('div', { class: 'grow' }, h('h3', { text: 'Pick up where you left off' }),
          h('p', { class: 'muted', text: s.title + ' · ' + (s.stage === 'frq' || s.stage === 'score' || s.stage === 'frqintro' ? 'free-response section' : done + ' of ' + s.items.length + ' answered') + ' · ' + MODES[s.mode].label.toLowerCase() })),
        UI.btn('Discard', { kind: 'ghost', onclick: function () { UI.confirm('Discard this test?', 'Your answers in “' + s.title + '” will be deleted.', 'Discard', true).then(function (yes) { if (yes) { S.session = null; Store.save('session', null); App.rerender() } }) } }),
        UI.btn('Resume', { kind: 'primary', iconEnd: 'right', onclick: function () { App.go('exam') } })))
    }

    // start a test
    var modeBlurb = h('p', { text: MODES[mode].blurb })
    var seg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'How to take the test' }, Object.keys(MODES).map(function (k) {
      return h('button', { type: 'button', class: 'seg-b', role: 'radio', 'aria-checked': k === mode ? 'true' : 'false', text: MODES[k].label, onclick: function () { App.pref('mode', k); App.rerender(true) } })
    }))
    var cards = h('div', { class: 'grid grid-cards' })
    ;['full', 'half', 'quick'].forEach(function (key) {
      var p = Engine.PRESETS[key], mins = App.minutes(p.nMcq, p.long, p.short)
      cards.appendChild(h('article', { class: 'card preset' + (key === 'full' ? ' preset-main' : '') },
        h('h3', { text: p.title }),
        h('div', { class: 'meta' }, h('span', { class: 'chip', text: p.nMcq + ' multiple-choice' }), p.long + p.short ? h('span', { class: 'chip', text: (p.long + p.short) + ' free-response' }) : null, h('span', { class: 'chip', text: mode === 'exam' ? UI.fmtMins(mins) : 'untimed' })),
        h('p', { text: p.blurb }),
        UI.btn('Start', { kind: key === 'full' ? 'primary' : 'plain', iconEnd: 'right', onclick: function () { App.start(App.presetConfig(key, mode)) } })))
    })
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
      h('div', { class: 'mode-row' }, seg, modeBlurb), cards))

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
  App.footer = function () {
    var mode = Store.mode()
    var saved = mode === 'db' ? 'Your progress is saved to your account for this page.' : mode === 'local' ? 'Your progress is saved in this browser only.' : 'Progress cannot be saved in this view, so it lasts until you close the page.'
    return h('footer', { class: 'site-foot' },
      h('p', { class: 'fine', text: 'These are original practice questions written in the style of the AP Physics 1 exam, for a final on Units 1 and 2. This page is not affiliated with or endorsed by College Board, and AP score estimates are rough guides, not predictions.' }),
      h('p', { class: 'fine', text: saved }))
  }

  // ---------- build your own ----------
  App.views.build = function (el) {
    var B = S.B, saved = App.pref('build') || {}
    var cfg = { nMcq: saved.nMcq === undefined ? 20 : saved.nMcq, units: (saved.units || Engine.UNITS).filter(function (u) { return Engine.UNITS.indexOf(u) >= 0 }), off: Object.assign({}, saved.off || {}), long: saved.long || 0, short: 0,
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
      return { el: h('div', { class: 'field' }, h('span', { class: 'label', text: label }), h('div', { class: 'stepper' }, minus, out, plus), hint ? h('p', { class: 'hint', text: hint }) : null), sync: sync }
    }
    function frqCount() { return B.frqList.filter(function (f) { return f.topics.some(function (t) { return cfg.units.indexOf(+t.split('.')[0]) >= 0 }) }).length }

    form.appendChild(radio('Multiple-choice questions', 'nMcq', [[0, 'None'], [5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30'], [40, '40']], 'The real exam allows 2 minutes per question.'))

    // units and topics
    var unitBox = h('div', { class: 'row' }), topicBox = h('div', { class: 'stack' })
    function drawUnits() {
      UI.clear(unitBox)
      B.units.forEach(function (u) {
        var on = cfg.units.indexOf(u.unit) >= 0
        unitBox.appendChild(h('button', { type: 'button', class: 'btn btn-sm' + (on ? ' btn-on' : ''), 'aria-pressed': on ? 'true' : 'false', title: u.name, onclick: function () {
          if (on) cfg.units = cfg.units.filter(function (x) { return x !== u.unit }); else { cfg.units.push(u.unit); cfg.units.sort() }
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
      var tp = topicsOn(), mins = App.minutes(cfg.nMcq, cfg.long, cfg.short), ok = cfg.units.length > 0 && tp.length > 0 && (cfg.nMcq > 0 || cfg.long + cfg.short > 0)
      go.disabled = !ok
      summary.textContent = !cfg.units.length ? 'Choose at least one unit.' : !tp.length ? 'Choose at least one topic.' : !(cfg.nMcq || cfg.long + cfg.short) ? 'Add some questions.'
        : App.describe(cfg.nMcq, cfg.long, cfg.short) + ' questions on ' + tp.length + ' topic' + (tp.length === 1 ? '' : 's') + ' · about ' + UI.fmtMins(mins) + (cfg.mode === 'exam' && cfg.timed ? ' on the clock' : ' at exam pace')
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
    var B = S.B, an = Engine.analyze(S.state, null), stats = {}
    an.topics.forEach(function (t) { stats[t.id] = t })
    an.units.forEach(function (u) {
      var sec = h('section', { class: 'section', id: 'unit-sec-' + u.unit, 'aria-labelledby': 'h-unit-' + u.unit })
      sec.appendChild(h('div', { class: 'unit-head' },
        h('span', { class: 'unit-sym', text: UNIT_SYM[u.unit], 'aria-hidden': 'true' }),
        h('div', { style: { flex: '1 1 220px' } }, h('h2', { id: 'h-unit-' + u.unit, text: 'Unit ' + u.unit + ' · ' + u.name }),
          h('p', { class: 'fine', text: (u.a ? u.c + ' of ' + u.a + ' multiple-choice questions right so far' : 'Not practiced yet') + ' · ' + u.topics + ' topics' })),
        UI.btn('Unit ' + u.unit + ' quiz', { cls: 'btn-sm', icon: 'play', onclick: function () { App.start(App.unitConfig(u.unit)) } })))
      B.topics.filter(function (t) { return t.unit === u.unit }).forEach(function (t) {
        var st = stats[t.id], body = h('div'), filled = false
        var d = h('details', { class: 'topic', id: 'topic-' + t.id.replace('.', '-'), ontoggle: function () { if (d.open && !filled) { filled = true; body.appendChild(App.noteCard(t.id)) } } },
          h('summary', null, h('span', { class: 'tid', text: t.id }), h('span', { class: 'tn', text: t.name }),
            st.a ? h('span', { class: 'fine num', text: st.c + '/' + st.a + ' right' }) : null, App.levelChip(st.level)), body)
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
      h('p', { class: 'lede', text: st.history.length ? 'Every test and quiz you have finished, with a full review of each recent one, plus your weak areas across everything you have answered (adaptive practice included).'
        : any ? 'Your answers so far are counted below. Finish a test in the Multiple choice tab and it will show up here with a full review.' : 'Nothing here yet. Finish a test and it will show up with a full review.' })))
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
      page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'Finished tests' }), h('p', { text: 'Open Review for every question with its explanation. The 12 most recent tests keep their full review.' })), App.historyList(st.history.slice().reverse())))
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
  /** A labelled bar list: rows = [{label, sub, frac (0–1 or null), text, note}] */
  App.unitBars = function (rows) {
    return h('table', { class: 'bars' }, h('tbody', null, rows.map(function (r) {
      return h('tr', { title: r.label + (r.sub ? ' · ' + r.sub : '') + ': ' + r.text + (r.note ? ' (' + r.note + ')' : '') },
        h('th', { scope: 'row' }, r.label, r.sub ? h('small', { text: r.sub }) : null),
        h('td', null, h('div', { class: 'bar' }, r.frac === null || r.frac === undefined ? null : h('i', { style: { width: Math.round(r.frac * 100) + '%' } }))),
        h('td', { class: 'val' }, h('b', { text: r.text }), r.note ? h('span', { class: 'muted', text: '  ' + r.note }) : null))
    })))
  }

  // ---------- finishing ----------
  /** Scores the test in progress, folds it into the long-term record and opens the results. */
  App.finish = function () {
    var s = S.session
    if (!s) return
    s.stage = 'done'
    s.finished = Date.now()
    var res = Engine.score(s)
    Engine.record(S.state, s, res, s.finished)
    S.state.kept.push(s.id)
    while (S.state.kept.length > 12) Store.save('att-' + S.state.kept.shift(), null)
    Store.save('att-' + s.id, s)
    Store.save('session', null)
    Store.save('state', S.state)
    S.last = s
    S.session = null
    App.go('review')
  }
  /** Saves a finished attempt again (free-response scores can be entered later from the results). */
  App.saveAttempt = function (s) { Store.save('att-' + s.id, s, 500); Store.save('state', S.state, 500) }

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
  var storeOpen = null
  function boot() {
    root = document.getElementById('view')
    loadingView('Loading the question bank…')
    storeOpen = storeOpen || Store.open(['state', 'session'], { merge: mergeDoc })
    Promise.all([Promise.all(['topics', 'mcq', 'sets', 'frq', 'notes'].map(getJson)), storeOpen]).then(function (r) {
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
    document.addEventListener('visibilitychange', function () { if (document.hidden) { if (S.session) App.saveSession(0); Store.flushAll() } })
    Store.onChange(function (mode, err) { if (err && mode !== 'loading' && S.ready && !S.warned) { S.warned = true; UI.toast('Saving ran into a problem. Your work is kept on this device for now.') } })
    if (g.claude && typeof g.claude.use === 'function') {
      Promise.resolve(g.claude.use('sample')).then(function (fn) { if (fn) { S.sample = fn; document.documentElement.classList.add('has-ai') } }).catch(function () {})
    }
    boot()
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init()
})(window)
