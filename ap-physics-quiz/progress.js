/* What the student has learned, and keeping it: the "My progress" page (#progress), spaced review (#reviews, and
   #reviews-<topic> for one topic), and the status every other page shows for a topic.

   A topic's status comes from everything the student has done on it:
     - learned: the lesson is finished, or practice (tests, quizzes, adaptive practice, reviews) is strong
       (3+ answers, mastery 0.75+ over the latest answers);
     - mastered: learned, at least MASTER_BOX reviews passed in a row on schedule, and practice is not weak;
     - started: anything at all (lesson opened, quick checks, practice, a review); new: nothing yet.
   Spaced review keeps learned topics from fading: a review the day after learning, then 3 days, a week, 2 weeks, a
   month, 2 months, 4 months, 6 months after each review passed on time. A review is a few recall questions from the
   lesson ("Test yourself"), one of its quick checks and a practice question from the bank. A score of 75% or more
   passes (the gap grows), 50–74% holds (the same gap, halved), under 50% starts over from one day.
   The record is state.learn[topic].r = { b: reviews passed in a row (0–7), due: day number, last: day number,
   n: reviews done, lapse: reviews failed, h: [[day, percent], ...] (the latest 10) }. Day numbers are days since
   1970 counted in the student's own time zone, so a "day" here ends at their midnight, not in the afternoon or
   evening (as UTC days would for students in the Americas). */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, App = g.App
  var DAY = 86400000, INT = [1, 3, 7, 14, 30, 60, 120, 180], MASTER_BOX = 3, PER_SESSION = 6
  function S() { return App.S }
  function B() { return S().B }
  function dayOf(ms) { return Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / DAY) }
  function today() { return dayOf(Date.now()) }
  function allTopics() { return B().allTopics || B().topics }
  function allUnits() { return B().allUnits || B().units }
  function hasPractice(id) { return B().topics.some(function (t) { return t.id === id }) }
  function ready(id) { return !!(App.learnReady && App.learnReady(id)) }

  /** Practice numbers per topic (from the engine: tests, quizzes, adaptive practice and reviews). */
  function stats() { var m = {}; Engine.analyze(S().state, null).topics.forEach(function (s) { m[s.id] = s }); return m }

  function topic(id, st) {
    st = st || stats()
    var L = S().state.learn[id] || null, p = st[id] || null, c = L && L.c ? L.c : {}, keys = Object.keys(c)
    var practiced = !!(p && (p.a || p.fa)), r = L && L.r && typeof L.r === 'object' ? L.r : null
    var viaLesson = !!(L && L.d), viaPractice = !!(practiced && p.level === 'strong' && p.a >= 3)
    var learned = viaLesson || viaPractice, weak = !!(practiced && p.level === 'weak')
    var learnedDay = viaLesson ? dayOf(L.d) : viaPractice ? (p.last || today()) : null
    var due = r ? r.due : learned ? learnedDay + 1 : null
    var reviewable = ready(id) || hasPractice(id) || !!B().notes[id]
    var mastered = learned && !!r && r.b >= MASTER_BOX && !weak
    return {
      id: id, lessonReady: ready(id), opened: L ? L.o || 0 : 0, done: L ? L.d || 0 : 0, checks: keys.length, checksRight: keys.filter(function (k) { return c[k] === 1 }).length,
      sections: L && L.s ? Object.keys(L.s).length : 0,
      practice: practiced ? { a: p.a, c: p.c, m: p.m, level: p.level, fa: p.fa, fc: p.fc, last: p.last } : null,
      review: r, due: due, dueNow: reviewable && due !== null && due <= today(), weak: weak, learned: learned, via: viaLesson ? 'lesson' : viaPractice ? 'practice' : null,
      mastered: mastered, reviewable: reviewable,
      status: mastered ? 'mastered' : learned ? 'learned' : (L || practiced || r) ? 'started' : 'new'
    }
  }
  var LABEL = { mastered: 'Mastered', learned: 'Learned', started: 'In progress', 'new': 'Not started' }
  var CHIP = { mastered: 'chip-good', learned: 'chip-accent', started: '', 'new': '' }
  function chip(info) { return h('span', { class: 'chip ' + CHIP[info.status], text: LABEL[info.status] }) }
  function inDays(d) { var n = d - today(); return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + (n < 14 ? n + ' days' : n < 60 ? Math.round(n / 7) + ' weeks' : Math.round(n / 30) + ' months') }
  function dueText(info) {
    if (info.due === null) return ''
    return info.dueNow ? 'A review is due now.' : 'Next review ' + inDays(info.due) + '.'
  }
  function dateText(day) { return UI.fmtDate ? UI.fmtDate(day * DAY + DAY / 2) : new Date(day * DAY).toDateString() }

  function unit(u, st) {
    var list = allTopics().filter(function (t) { return t.unit === u.unit }).map(function (t) { return topic(t.id, st) })
    var n = list.length, count = function (f) { return list.filter(f).length }
    var learned = count(function (x) { return x.learned }), mastered = count(function (x) { return x.mastered }), started = count(function (x) { return x.status !== 'new' })
    var tests = S().state.history.filter(function (e) { return (e.units || []).some(function (x) { return x[0] === u.unit }) }).map(function (e) {
      var x = e.units.filter(function (y) { return y[0] === u.unit })[0]
      return { at: e.at, title: e.title, c: x[1], n: x[2] }
    }).slice(-5).reverse()
    var a = 0, c = 0
    list.forEach(function (x) { if (x.practice) { a += x.practice.a; c += x.practice.c } })
    return { unit: u.unit, name: u.name, weight: u.weight, topics: list, n: n, learned: learned, mastered: mastered, started: started,
      lessonsDone: count(function (x) { return x.done }), due: count(function (x) { return x.dueNow }), a: a, c: c, tests: tests,
      status: mastered === n ? 'mastered' : learned === n ? 'learned' : started ? 'started' : 'new' }
  }

  /** The topics due for review, most overdue first. */
  function dueList(st) {
    st = st || stats()
    return allTopics().map(function (t) { return topic(t.id, st) }).filter(function (x) { return x.dueNow }).sort(function (a, b) { return a.due - b.due || (a.id < b.id ? -1 : 1) })
  }
  function upcoming(st, days) {
    st = st || stats()
    var td = today()
    return allTopics().map(function (t) { return topic(t.id, st) }).filter(function (x) { return x.reviewable && x.due !== null && x.due > td && x.due <= td + days }).sort(function (a, b) { return a.due - b.due })
  }

  /** Saves one review of a topic. score: 0–1. Returns what happened. */
  function record(id, score) {
    // a review alone does not count as opening the lesson (o stays 0 until it is opened)
    var info = topic(id), st = S().state, L = st.learn[id] || (st.learn[id] = { o: 0, d: 0, c: {} }), td = today()
    // a first review is due when the topic's schedule says (the day after it was learned), so an early one keeps it
    var r = L.r && typeof L.r === 'object' ? L.r : { b: 0, due: info.due !== null ? info.due : td, last: 0, n: 0, lapse: 0, h: [] }
    var onTime = td >= r.due, before = r.b, result
    if (score >= 0.75) {
      result = 'pass'
      if (onTime) { r.b = Math.min(r.b + 1, INT.length - 1); r.due = td + INT[r.b] }
      else r.due = Math.max(r.due, td + INT[r.b])
    } else if (score >= 0.5) { result = 'hold'; r.due = td + Math.max(1, Math.round(INT[r.b] / 2)) }
    else { result = 'fail'; r.b = 0; r.due = td + 1; r.lapse = (r.lapse || 0) + 1 }
    r.last = td; r.n = (r.n || 0) + 1
    r.h = (r.h || []).concat([[td, Math.round(score * 100)]]).slice(-10)
    L.r = r
    App.saveState()
    return { result: result, early: !onTime, before: before, after: r.b, due: r.due }
  }

  /** Lessons / Review / My progress, at the top of those pages. */
  function tabs(active) {
    var n = dueList().length
    function tab(key, href, label, extra) { return h('a', { class: 'seg-b', href: href, 'aria-current': key === active ? 'page' : null }, h('span', { text: label }), extra || null) }
    return h('nav', { class: 'seg learn-tabs', 'aria-label': 'Learn' },
      tab('learn', '#learn', 'Lessons'),
      tab('reviews', '#reviews', 'Review', n ? h('span', { class: 'badge', text: String(n), 'aria-label': n + ' due' }) : null),
      tab('progress', '#progress', 'My progress'))
  }

  // ---------- My progress ----------
  App.views.progress = function (el) {
    var st = stats(), us = allUnits().map(function (u) { return unit(u, st) }), all = []
    us.forEach(function (u) { all = all.concat(u.topics) })
    var page = h('div', { class: 'page fade-in learn progress' }), h1 = h('h1', { text: 'My progress' })
    page.appendChild(tabs('progress'))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Learn' }), h1,
      h('p', { class: 'lede', text: 'What you have learned, unit by unit and topic by topic, from your lessons, quick checks, tests, quizzes, practice and reviews. A topic counts as learned once you finish its lesson or your practice on it is strong, and as mastered once it has also passed three reviews in a row on schedule.' })))
    var count = function (f) { return all.filter(f).length }
    var a = 0, c = 0
    all.forEach(function (x) { if (x.practice) { a += x.practice.a; c += x.practice.c } })
    var days = activeDays()
    var tiles = [
      ['Topics learned', count(function (x) { return x.learned }) + ' of ' + all.length],
      ['Topics mastered', count(function (x) { return x.mastered }) + ' of ' + all.length],
      ['Units learned', us.filter(function (u) { return u.status === 'learned' || u.status === 'mastered' }).length + ' of ' + us.length],
      ['Lessons finished', count(function (x) { return x.done }) + ' of ' + all.length],
      ['Reviews due now', String(count(function (x) { return x.dueNow }))],
      ['Practice questions', a ? a + ', ' + Math.round(c / a * 100) + '% right' : 'none yet'],
      ['Days studied', days.week + ' in the last 7 · ' + days.month + ' in the last 30']
    ]
    page.appendChild(h('section', { class: 'section' }, h('div', { class: 'pg-tiles' }, tiles.map(function (x) { return h('div', { class: 'card pg-tile' }, h('span', { class: 'fine', text: x[0] }), h('b', { class: 'num', text: x[1] })) }))))
    var due = all.filter(function (x) { return x.dueNow })
    if (due.length) page.appendChild(h('div', { class: 'note note-warn pg-due' }, h('span', { text: due.length + (due.length === 1 ? ' topic is' : ' topics are') + ' due for review: ' + due.slice(0, 6).map(function (x) { return x.id }).join(', ') + (due.length > 6 ? ' and more' : '') + '. ' }),
      h('a', { href: '#reviews', text: 'Start a review' })))
    us.forEach(function (u) { page.appendChild(unitCard(u)) })
    var feed = recent(12)
    if (feed.length) page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'pg-recent' }, h('div', { class: 'section-head' }, h('h2', { id: 'pg-recent', text: 'Recently' })),
      h('ul', { class: 'list pg-feed' }, feed.map(function (x) { return h('li', null, h('span', { class: 'fine num', text: dateText(x.day) }), h('span', { class: 'grow', text: x.text })) }))))
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }
  function bar(u) {
    var segs = [['mastered', u.mastered], ['learned', u.learned - u.mastered], ['started', u.started - u.learned], ['new', u.n - u.started]]
    return h('div', { class: 'pg-bar', role: 'img', 'aria-label': u.mastered + ' mastered, ' + (u.learned - u.mastered) + ' learned, ' + (u.started - u.learned) + ' in progress, ' + (u.n - u.started) + ' not started' },
      segs.filter(function (x) { return x[1] > 0 }).map(function (x) { return h('i', { class: 'pg-' + x[0], style: { flex: String(x[1]) } }) }))
  }
  function unitCard(u) {
    var final = (Engine.UNITS || [1, 2]).indexOf(u.unit) >= 0
    var sec = h('section', { class: 'section pg-unit', 'aria-labelledby': 'pg-u' + u.unit })
    sec.appendChild(h('div', { class: 'unit-head' },
      h('span', { class: 'unit-sym', text: (App.UNIT_SYM && App.UNIT_SYM[u.unit]) || String(u.unit), 'aria-hidden': 'true' }),
      h('div', { style: { flex: '1 1 240px' } }, h('h2', { id: 'pg-u' + u.unit, text: 'Unit ' + u.unit + ' · ' + u.name }),
        h('p', { class: 'fine', text: u.learned + ' of ' + u.n + ' topics learned · ' + u.mastered + ' mastered · ' + u.lessonsDone + (u.lessonsDone === 1 ? ' lesson' : ' lessons') + ' finished' + (u.a ? ' · ' + u.a + ' practice questions, ' + Math.round(u.c / u.a * 100) + '% right' : '') })),
      h('span', { class: 'chip ' + CHIP[u.status], text: u.status === 'mastered' ? 'Unit mastered' : u.status === 'learned' ? 'Unit learned' : LABEL[u.status] }),
      final ? h('span', { class: 'chip chip-warn', text: 'On your final' }) : null))
    sec.appendChild(bar(u))
    var rows = h('div', { class: 'pg-rows', role: 'table', 'aria-label': 'Unit ' + u.unit + ' topics' },
      h('div', { class: 'pg-row pg-head', role: 'row' }, ['Topic', 'Lesson', 'Practice', 'Review', 'Status'].map(function (x) { return h('span', { role: 'columnheader', text: x }) })))
    u.topics.forEach(function (x) {
      var t = B().topic[x.id], p = x.practice
      var lesson = !x.lessonReady && !x.opened ? 'Coming soon' : x.done ? 'Finished' + (x.checks ? ' · ' + x.checksRight + '/' + x.checks + ' checks' : '') : x.opened ? 'Started' + (x.sections ? ' · ' + x.sections + ' sections read' : '') + (x.checks ? ' · ' + x.checksRight + '/' + x.checks + ' checks' : '') : 'Not opened'
      var prac = p ? p.c + '/' + p.a + ' right' + (p.m !== null ? ' · ' + ({ weak: 'weak', shaky: 'shaky', strong: 'strong' }[p.level] || '') : '') : hasPractice(x.id) ? 'None yet' : 'Questions coming'
      var rv = x.review ? x.review.n + (x.review.n === 1 ? ' review' : ' reviews') + (x.review.h && x.review.h.length ? ', last ' + x.review.h[x.review.h.length - 1][1] + '%' : '') + ' · ' + (x.dueNow ? 'due now' : 'next ' + inDays(x.due)) : x.due !== null ? (x.dueNow ? 'First review due' : 'First review ' + inDays(x.due)) : '—'
      rows.appendChild(h('div', { class: 'pg-row', role: 'row' },
        h('span', { role: 'cell', class: 'pg-name' }, h('b', { class: 'num', text: x.id + ' ' }), h('span', { text: t.name }),
          h('span', { class: 'pg-links' },
            x.lessonReady ? h('a', { href: '#learn-' + x.id, text: 'Lesson' }) : null,
            x.lessonReady ? h('a', { href: '#recap-' + x.id, text: 'Recap' }) : null,
            x.reviewable && x.status !== 'new' ? h('a', { href: '#reviews-' + x.id, text: 'Review' }) : null)),
        h('span', { role: 'cell', 'data-k': 'Lesson', text: lesson }),
        h('span', { role: 'cell', 'data-k': 'Practice', text: prac }),
        h('span', { role: 'cell', 'data-k': 'Review', class: x.dueNow ? 'pg-duecell' : '', text: rv }),
        h('span', { role: 'cell', 'data-k': 'Status' }, chip(x), x.weak ? h('span', { class: 'chip chip-bad', text: 'Needs work' }) : null)))
    })
    sec.appendChild(rows)
    if (u.tests.length) sec.appendChild(h('div', { class: 'pg-tests' }, h('p', { class: 'lx-call-k', text: 'Tests and quizzes with this unit' }),
      h('ul', { class: 'list' }, u.tests.map(function (e) { return h('li', null, h('span', { class: 'fine num', text: UI.fmtDate(e.at) }), h('span', { class: 'grow', text: e.title }), h('span', { class: 'num', text: e.c + '/' + e.n + ' on Unit ' + u.unit })) }))))
    return sec
  }
  /** Days with any studying (lessons, reviews, tests, practice) in the last 7 and 30 days. */
  function activeDays() {
    var td = today(), set = {}, st = S().state
    Object.keys(st.learn).forEach(function (k) { var L = st.learn[k]; if (L.o) set[dayOf(L.o)] = 1; if (L.d) set[dayOf(L.d)] = 1; if (L.r && L.r.h) L.r.h.forEach(function (x) { set[x[0]] = 1 }) })
    st.history.forEach(function (e) { set[dayOf(e.at)] = 1 })
    Object.keys(st.topics).forEach(function (k) { if (st.topics[k].last) set[st.topics[k].last] = 1 })
    var w = 0, m = 0
    Object.keys(set).forEach(function (d) { d = +d; if (td - d < 7) w++; if (td - d < 30) m++ })
    return { week: w, month: m }
  }
  function recent(n) {
    var st = S().state, out = []
    Object.keys(st.learn).forEach(function (k) {
      var L = st.learn[k], t = B().topic[k]
      if (!t) return
      if (L.d) out.push({ day: dayOf(L.d), at: L.d, text: 'Finished the lesson ' + k + ' ' + t.name })
      if (L.r && L.r.h) L.r.h.forEach(function (x) { out.push({ day: x[0], at: x[0] * DAY + 1, text: 'Reviewed ' + k + ' ' + t.name + ': ' + x[1] + '%' }) })
    })
    st.history.forEach(function (e) { out.push({ day: dayOf(e.at), at: e.at, text: e.title + (e.n ? ': ' + e.c + '/' + e.n + ' multiple choice' : '') }) })
    return out.sort(function (a, b) { return b.at - a.at }).slice(0, n)
  }

  // ---------- review sessions ----------
  var R = null // { topics: [ids], ti, items, ii, graded: [scores], done: [results], loading, one }
  App.views.reviews = function (el, arg) {
    var one = arg && arg.topic && B().topic[arg.topic] ? arg.topic : null
    if (one && (!R || R.finished || !R.one || R.topics[0] !== one)) startSession([one], true)
    if (!one && R && R.one && !R.finished) R = null // left a one-topic review for the list
    if (R && !R.finished) return drawSession(el)
    if (R && R.finished && !R.shown) { R.shown = true; return drawSummary(el) }
    R = null
    landing(el)
  }
  function landing(el) {
    var st = stats(), due = dueList(st), soon = upcoming(st, 7)
    var page = h('div', { class: 'page fade-in learn reviews' }), h1 = h('h1', { text: 'Review' })
    page.appendChild(tabs('reviews'))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Learn' }), h1,
      h('p', { class: 'lede', text: 'Short reviews, spaced further apart each time you pass one: the day after you learn a topic, then 3 days, a week, 2 weeks, a month and longer. Each review asks you to recall the key ideas and equations from memory, then answer a quick check and a practice question. That is what moves a topic into long-term memory.' })))
    var mins = Math.min(due.length, PER_SESSION) * 3
    page.appendChild(h('section', { class: 'section' }, h('div', { class: 'card learn-sum' },
      h('div', { class: 'learn-sum-text' }, h('b', { text: due.length ? due.length + (due.length === 1 ? ' topic is' : ' topics are') + ' due for review' : 'Nothing is due for review' }),
        h('p', { class: 'fine', text: due.length ? (due.length > PER_SESSION ? 'A session covers the ' + PER_SESSION + ' most overdue, about ' + mins + ' minutes. ' : 'About ' + mins + ' minutes. ') + 'Most overdue first.' : soon.length ? 'The next one is ' + inDays(soon[0].due) + '. Learned topics come here on their own when they are due.' : 'Finish a lesson, or practice a topic until it is strong, and its first review shows up here the next day.' })),
      due.length ? UI.btn('Start review', { kind: 'primary', icon: 'play', onclick: function () { startSession(due.slice(0, PER_SESSION).map(function (x) { return x.id }), false); App.rerender() } }) : null)))
    function list(title, items, note) {
      if (!items.length) return
      page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: title }), note ? h('p', { text: note }) : null),
        h('ul', { class: 'list' }, items.map(function (x) {
          var t = B().topic[x.id]
          return h('li', null, h('div', { class: 'grow' }, h('div', { class: 'title', text: x.id + ' ' + t.name }),
            h('div', { class: 'fine', text: (x.review ? x.review.n + (x.review.n === 1 ? ' review done' : ' reviews done') + ' · ' : 'First review · ') + (x.dueNow ? (x.due < today() ? 'due ' + (today() - x.due) + (today() - x.due === 1 ? ' day ago' : ' days ago') : 'due today') : 'due ' + inDays(x.due)) })),
            chip(x), h('a', { class: 'btn btn-sm', href: '#reviews-' + x.id, text: 'Review now' }))
        }))))
    }
    list('Due now', due)
    list('Coming up this week', soon, 'You can review these early; early reviews keep the schedule.')
    // any topic
    var st2 = allTopics().filter(function (t) { var x = topic(t.id, st); return x.reviewable && x.status !== 'new' })
    if (st2.length) {
      var sel = h('select', { id: 'rv-any' }, st2.map(function (t) { return h('option', { value: t.id, text: t.id + ' ' + t.name }) }))
      page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'Review any topic' })),
        h('div', { class: 'card row' }, h('label', { class: 'field', 'for': 'rv-any' }, h('span', { class: 'label', text: 'Topic' }), sel),
          UI.btn('Review it', { icon: 'refresh', onclick: function () { App.go('reviews-' + sel.value) } }))))
    }
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }

  var sessionSeq = 0 // never restarts, so a lesson still loading for an earlier session can never fill this one
  function startSession(ids, one) { R = { topics: ids, ti: 0, items: null, ii: 0, graded: [], done: [], one: one, finished: false, seq: ++sessionSeq } }
  function pickBank(id, k) {
    var seen = S().state.seen, qs = (B().byTopic[id] || []).filter(function (q) { return !q.set && q.choices && q.choices.length })
    // missed last time first, then never seen, then the ones seen longest ago
    function score(q) { var s = seen[q.id]; return !s || !s.n ? 2 : s.lastOk === false ? 3 : Math.min(1, (today() - (s.last || 0)) / 30) }
    var r = Engine.rng((Date.now() ^ (id.charCodeAt(0) * 977 + id.charCodeAt(2) * 131)) >>> 0)
    return Engine.shuffle(qs, r).sort(function (a, b) { return score(b) - score(a) }).slice(0, k)
  }
  function permFor(q) { var p = []; for (var i = 0; i < q.choices.length; i++) p.push(i); return q.ordered ? p : Engine.shuffle(p, Engine.rng((Date.now() * 7 + q.id.length) >>> 0)) }
  function buildItems(id, L) {
    var x = topic(id), n = x.review ? x.review.n : 0, items = []
    var checks = []
    if (L) L.sections.forEach(function (sec) { sec.blocks.forEach(function (b) { if (b.kind === 'check' && !b.more) checks.push(b) }) })
    if (!L && B().notes[id]) items.push({ type: 'note' })
    if (L && L.recall && L.recall.length) {
      var k = Math.min(3, L.recall.length)
      for (var i = 0; i < k; i++) items.push({ type: 'recall', c: L.recall[(n * k + i) % L.recall.length] })
    }
    var nChecks = L && L.recall && L.recall.length ? 1 : 2
    for (var j = 0; j < Math.min(nChecks, checks.length); j++) items.push({ type: 'check', b: checks[(n * nChecks + j) % checks.length] })
    if (hasPractice(id)) pickBank(id, L ? 1 : 3).forEach(function (q) { items.push({ type: 'bank', q: q, it: { id: q.id, topic: q.topic, unit: q.unit, perm: permFor(q) } }) })
    return items
  }
  function loadTopic(done) {
    var id = R.topics[R.ti], seq = R.seq
    R.loading = true
    var finish = function (L) { if (!R || R.seq !== seq || R.topics[R.ti] !== id) return; R.loading = false; R.items = buildItems(id, L); R.ii = 0; R.graded = []; done() }
    // the lesson list decides whether there is a lesson to draw recall cards and quick checks from
    var index = App.Learn ? App.Learn.loadIndex().catch(function () { return null }) : Promise.resolve(null)
    index.then(function () {
      if (ready(id) && App.Learn) App.Learn.loadLesson(id).then(finish, function () { finish(null) })
      else finish(null)
    })
  }
  function drawSession(el) {
    UI.clear(el)
    if (!R.items) {
      el.appendChild(h('div', { class: 'page loading' }, h('div', null, h('div', { class: 'spinner' }), h('p', { text: 'Getting the review ready…' }))))
      if (!R.loading) loadTopic(function () { if (S().view === 'reviews') App.rerender() })
      return
    }
    var id = R.topics[R.ti], t = B().topic[id]
    var page = h('div', { class: 'page page-narrow fade-in learn reviews' }), h1 = h('h1', { text: id + ' ' + t.name })
    page.appendChild(h('nav', { class: 'crumbs', 'aria-label': 'Where you are' }, h('a', { href: '#reviews', onclick: function (e) {
      R = null
      if (/^#?reviews$/.test(location.hash)) { e.preventDefault(); App.rerender() } // already on #reviews: no hashchange to redraw it
    }, text: 'Review' }), h('span', { 'aria-hidden': 'true', text: ' › ' }),
      h('span', { text: R.topics.length > 1 ? 'Topic ' + (R.ti + 1) + ' of ' + R.topics.length : 'One topic' })))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Review · Unit ' + t.unit }), h1))
    if (!R.items.length) {
      page.appendChild(h('div', { class: 'card stack' }, h('p', { text: 'There is nothing to review on this topic yet.' }), UI.btn(R.ti + 1 < R.topics.length ? 'Next topic' : 'Finish', { kind: 'primary', onclick: function () { nextTopic() } })))
      el.appendChild(page); return
    }
    if (R.ii >= R.items.length) { page.appendChild(topicResult(id)); el.appendChild(page); App.focusHead(h1); return }
    var item = R.items[R.ii]
    page.appendChild(h('p', { class: 'fine rv-pos', text: 'Question ' + (R.ii + 1) + ' of ' + R.items.length }))
    page.appendChild(h('div', { class: 'rv-pips', 'aria-hidden': 'true' }, R.items.map(function (_, i) { return h('i', { class: i < R.ii ? 'on' : i === R.ii ? 'cur' : '' }) })))
    page.appendChild(drawItem(item, id))
    el.appendChild(page)
    App.focusHead(h1)
  }
  function nextItem(score) {
    if (!R || !R.items) return // the session was left (an old page's button)
    if (score !== null && score !== undefined) R.graded.push(score)
    R.ii++
    App.rerender()
  }
  function drawItem(item, id) {
    var box = h('section', { class: 'card stack rv-item' })
    if (item.type === 'note') {
      box.appendChild(h('p', { class: 'lx-call-h' }, UI.icon('book'), h('span', { class: 'lx-call-k', text: 'Read the review card first' })))
      box.appendChild(App.noteCard(id))
      box.appendChild(h('div', { class: 'row row-end' }, UI.btn('I have read it', { kind: 'primary', iconEnd: 'right', onclick: function () { nextItem(null) } })))
    } else if (item.type === 'recall') {
      var ans = h('div', { class: 'lx-recall-a', hidden: true }, h('p', { class: 'lx-call-k', text: 'Answer' }), h('div', { class: 'lx-text', rich: item.c.a }))
      var grade = h('div', { class: 'row rv-grade', hidden: true }, h('span', { class: 'fine', text: 'How did you do?' }),
        UI.btn('I knew it', { kind: 'primary', icon: 'check', onclick: function () { nextItem(1) } }),
        UI.btn('Partly', { onclick: function () { nextItem(0.5) } }),
        UI.btn('I did not know it', { onclick: function () { nextItem(0) } }))
      var show = UI.btn('Show the answer', { kind: 'primary', icon: 'eye', onclick: function () { ans.hidden = false; grade.hidden = false; show.hidden = true; var f = grade.querySelector('button'); if (f) f.focus() } })
      box.appendChild(h('p', { class: 'lx-call-h' }, UI.icon('spark'), h('span', { class: 'lx-call-k', text: 'From memory' })))
      box.appendChild(h('div', { class: 'lx-text rv-q', rich: item.c.q }))
      box.appendChild(h('p', { class: 'fine', text: 'Say or write your answer before you look. Be honest when you grade it: that is what sets the schedule.' }))
      box.appendChild(show); box.appendChild(ans); box.appendChild(grade)
    } else if (item.type === 'check') {
      var b = item.b, fb = h('div', { class: 'lx-fb', 'aria-live': 'polite' }), btns = []
      var list = h('div', { class: 'lx-choices', role: 'group', 'aria-label': 'Answer choices' })
      ;(b.choices || []).forEach(function (c, i) {
        var bt = h('button', { type: 'button', class: 'lx-choice', onclick: function () { pick(i) } }, h('span', { class: 'lx-letter', text: String.fromCharCode(65 + i) }), h('span', { rich: c }))
        btns.push(bt); list.appendChild(bt)
      })
      var pick = function (i) {
        var right = i === b.answer
        btns.forEach(function (bt, k) { bt.disabled = true; bt.classList.toggle('right', k === b.answer); bt.classList.toggle('wrong', k === i && !right) })
        UI.clear(fb).appendChild(h('div', { class: 'lx-fb-in ' + (right ? 'ok' : 'no') },
          h('p', { class: 'lx-fb-h' }, UI.icon(right ? 'check' : 'x'), h('b', { text: right ? 'Right.' : 'Not quite. The answer is ' + String.fromCharCode(65 + b.answer) + '.' })),
          h('div', { class: 'lx-text', rich: b.explain }),
          h('div', { class: 'row row-end' }, UI.btn('Next', { kind: 'primary', iconEnd: 'right', onclick: function () { nextItem(right ? 1 : 0) } }))))
        var nb = fb.querySelector('.row-end button'); if (nb) nb.focus()
      }
      box.appendChild(h('p', { class: 'lx-call-h' }, UI.icon('spark'), h('span', { class: 'lx-call-k', text: 'Quick check' })))
      box.appendChild(h('div', { class: 'lx-text', rich: b.q }))
      if (b.figures && b.figures.length && App.Learn) box.appendChild(App.Learn.figs(b.figures))
      box.appendChild(list); box.appendChild(fb)
    } else if (item.type === 'bank') {
      var it = item.it
      var draw = function (focusPos) {
        UI.clear(box)
        box.appendChild(h('p', { class: 'lx-call-h' }, UI.icon('target'), h('span', { class: 'lx-call-k', text: 'Practice question' })))
        box.appendChild(App.renderQuestion({ item: it, index: 0, answer: item.pick === undefined ? undefined : item.pick, reveal: !!item.checked, elim: {}, showMeta: false,
          onPick: item.checked ? null : function (pos) { item.pick = App.togglePick(it, item.pick, pos); draw(pos) } }))
        if (item.checked) {
          box.appendChild(App.renderExplain({ item: it, answer: item.pick }))
          box.appendChild(h('div', { class: 'row row-end' }, UI.btn('Next', { kind: 'primary', iconEnd: 'right', onclick: function () { nextItem(item.ok ? 1 : 0) } })))
        } else box.appendChild(h('div', { class: 'row row-end' }, UI.btn('Check answer', { kind: 'primary', icon: 'check', disabled: !App.chose(item.pick), onclick: function () {
          item.checked = true; item.ok = Engine.isRight(it, item.pick)
          if (App.recordOne) App.recordOne(item.q, item.ok)
          App.saveState()
          draw()
          var vd = box.querySelector('.verdict'); if (vd) { if (vd.scrollIntoView) vd.scrollIntoView({ block: 'center' }); App.focusHead(vd) }
        } })))
        // the redraw replaced the button that had focus: put it back on the same choice
        if (focusPos !== undefined) { var fc = box.querySelector('.choice[data-pos="' + focusPos + '"]'); if (fc && !fc.disabled) fc.focus() }
      }
      draw()
    }
    return box
  }
  function topicResult(id) {
    var t = B().topic[id], n = R.graded.length, sum = R.graded.reduce(function (a, b) { return a + b }, 0), score = n ? sum / n : 1
    if (!n) return h('section', { class: 'card stack rv-result' }, h('p', { text: 'Nothing was graded on this topic, so its schedule stays as it was.' }),
      h('div', { class: 'row' }, UI.btn(R.ti + 1 < R.topics.length ? 'Next topic' : 'Finish', { kind: 'primary', iconEnd: 'right', onclick: function () { nextTopic() } })))
    if (!R.recorded) { R.recorded = record(id, score); R.done.push({ id: id, score: score, res: R.recorded }) }
    var res = R.recorded, x = topic(id)
    var head = res.result === 'pass' ? 'Passed' : res.result === 'hold' ? 'Nearly' : 'Not yet'
    var msg = res.result === 'pass' ? (res.early ? 'Well remembered. This was an early review, so the schedule stays: next review ' + inDays(res.due) + '.' : 'Well remembered. The gap grows: next review ' + inDays(res.due) + '.')
      : res.result === 'hold' ? 'Some of it has faded. Read the recap now; the next review is ' + inDays(res.due) + ', with the same gap as before.'
        : 'This one has slipped. Read the recap or the lesson again today; the review comes back tomorrow and the gaps start over.'
    return h('section', { class: 'card stack rv-result' },
      h('p', { class: 'lx-call-h' }, UI.icon(res.result === 'pass' ? 'check' : 'refresh'), h('span', { class: 'lx-call-k', text: head }), h('b', { text: id + ' ' + t.name + ': ' + Math.round(score * 100) + '%' })),
      h('p', { text: msg }),
      h('p', { class: 'fine' }, 'Status: ', chip(x), x.mastered && res.before < MASTER_BOX ? ' This topic is now mastered.' : null),
      h('div', { class: 'row' },
        ready(id) ? h('a', { class: 'btn', href: '#recap-' + id }, UI.icon('list'), h('span', { text: 'Read the recap' })) : null,
        UI.btn(R.ti + 1 < R.topics.length ? 'Next topic' : 'Finish', { kind: 'primary', iconEnd: 'right', onclick: function () { nextTopic() } })))
  }
  function nextTopic() {
    if (!R) return
    R.ti++; R.items = null; R.recorded = null
    if (R.ti >= R.topics.length) { R.finished = true; if (R.one) App.go('reviews'); else App.rerender(); return }
    App.rerender()
  }
  function drawSummary(el) {
    var page = h('div', { class: 'page page-narrow fade-in learn reviews' }), h1 = h('h1', { text: 'Review done' })
    page.appendChild(tabs('reviews'))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Review' }), h1,
      h('p', { class: 'lede', text: 'Each topic is scheduled again from how well you remembered it.' })))
    if (!R.done.length) page.appendChild(h('p', { class: 'muted', text: 'Nothing was graded in this review.' }))
    page.appendChild(h('ul', { class: 'list' }, R.done.map(function (d) {
      var t = B().topic[d.id]
      return h('li', null, h('div', { class: 'grow' }, h('div', { class: 'title', text: d.id + ' ' + t.name }), h('div', { class: 'fine', text: 'Next review ' + inDays(d.res.due) })),
        h('span', { class: 'chip ' + (d.res.result === 'pass' ? 'chip-good' : d.res.result === 'hold' ? 'chip-warn' : 'chip-bad'), text: Math.round(d.score * 100) + '%' }))
    })))
    page.appendChild(h('div', { class: 'row', style: { 'margin-top': '16px' } }, UI.btn('Back to Review', { kind: 'primary', onclick: function () { R = null; App.rerender() } }), h('a', { class: 'btn', href: '#progress', text: 'My progress' })))
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }

  App.Progress = { topic: topic, unit: unit, stats: stats, dueList: dueList, upcoming: upcoming, record: record, chip: chip, dueText: dueText, tabs: tabs, INT: INT, MASTER_BOX: MASTER_BOX, today: today }
})(window)
