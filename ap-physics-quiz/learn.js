/* The Learn tab: a lesson for every topic of AP Physics 1, taught from the beginning, with diagrams, worked examples
   that open one step at a time, and quick checks. Lessons are data (data/lessons/<topic>.json, format in
   docs/LESSONS_GUIDE.md), loaded when opened; data/lessons/index.json lists the ones that exist. Text in lessons is the
   bank's small markup, drawn with Rich (never parsed as HTML). Progress lives in state.learn:
   { "<topic>": { o: first opened (ms), d: finished (ms) or 0, c: { "<check key>": 1 right first time | 0 },
   s: { "<section index>": 1 } sections read, r: spaced-review record (progress.js) } }.
   Also here: the recap page (#recap-<topic>), everything in a lesson on one page for coming back to later. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, App = g.App, Rich = g.Rich, Fig = g.Fig
  function S() { return App.S }
  var FINAL_UNITS = [1, 2]
  var cache = { index: null, lessons: {} }, drawSeq = 0
  var CALL = {
    key: { label: 'Key idea', icon: 'bulb' }, trap: { label: 'Watch out', icon: 'flag' }, detail: { label: 'Detail to know', icon: 'list' },
    exam: { label: 'On the AP exam', icon: 'target' }, lab: { label: 'In the lab', icon: 'chart' }
  }

  function getJson(path) { return fetch(path).then(function (r) { if (!r.ok) throw new Error(path + ' ' + r.status); return r.json() }) }
  function loadIndex() {
    if (cache.index) return Promise.resolve(cache.index)
    return getJson('data/lessons/index.json').then(function (d) { cache.index = (d && d.lessons) || []; return cache.index })
  }
  function loadLesson(id) {
    if (cache.lessons[id]) return Promise.resolve(cache.lessons[id])
    return getJson('data/lessons/' + id + '.json').then(function (d) { cache.lessons[id] = d; return d })
  }
  function indexEntry(id) { return (cache.index || []).filter(function (e) { return e.topic === id })[0] || null }
  function topics() { var B = S().B; return B.allTopics || B.topics }
  function units() { var B = S().B; return B.allUnits || B.units }
  function unitOf(n) { return units().filter(function (u) { return u.unit === n })[0] || { unit: n, name: '' } }
  function rec(id, make) {
    var L = S().state.learn
    if (make) { if (!L[id]) L[id] = { o: Date.now(), d: 0, c: {} }; else if (!L[id].o) L[id].o = Date.now() } // a review alone leaves o at 0
    return L[id] || null
  }
  function status(id) { var r = rec(id); return !r ? 'new' : r.d ? 'done' : 'started' }
  function statusChip(id) {
    var st = status(id)
    return h('span', { class: 'chip ' + (st === 'done' ? 'chip-good' : st === 'started' ? 'chip-accent' : ''), text: st === 'done' ? 'Lesson finished' : st === 'started' ? 'Lesson started' : 'Not started' })
  }
  /** Learned / mastered / review due, from progress.js (lessons, quick checks, tests, quizzes and reviews together). */
  function progressChips(id, info) {
    var P = App.Progress
    if (!P) return statusChip(id)
    info = info || P.topic(id)
    return [P.chip(info), info.dueNow ? h('span', { class: 'chip chip-warn', text: 'Review due' }) : null, info.weak ? h('span', { class: 'chip chip-bad', text: 'Needs work' }) : null]
  }
  function hasPractice(id) { var B = S().B; return B.topics.some(function (t) { return t.id === id }) }
  /** Whether a render that started earlier still owns the page. */
  function current(token) { return token === drawSeq && S().view === 'learn' }
  function loading(el, msg) { UI.clear(el).appendChild(h('div', { class: 'page loading' }, h('div', null, h('div', { class: 'spinner' }), h('p', { text: msg })))) }
  function failed(el, msg, retry) {
    UI.clear(el).appendChild(h('div', { class: 'page loading' }, h('div', { class: 'stack' }, h('h1', { text: msg }),
      h('p', { class: 'muted', text: 'Check your connection and try again.' }), UI.btn('Try again', { kind: 'primary', icon: 'refresh', onclick: retry }))))
  }

  App.views.learn = function (el, arg) {
    var token = ++drawSeq
    if (!cache.index) loading(el, 'Loading the lessons…')
    loadIndex().then(function () {
      if (!current(token)) return
      UI.clear(el)
      if (arg && arg.topic) lessonView(el, arg.topic, token, !!arg.recap)
      else mapView(el)
    }, function () { if (current(token)) failed(el, 'The lessons did not load', function () { App.rerender() }) })
  }

  // ---------- the course map ----------
  function mapView(el) {
    var page = h('div', { class: 'page fade-in learn' }), h1 = h('h1', { text: 'Learn AP Physics 1' }), P = App.Progress
    var all = topics(), ready = all.filter(function (t) { return indexEntry(t.id) }), done = ready.filter(function (t) { return status(t.id) === 'done' })
    var stats = P ? P.stats() : null, infos = {}
    all.forEach(function (t) { infos[t.id] = P ? P.topic(t.id, stats) : null })
    if (P) page.appendChild(P.tabs('learn'))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Learn' }), h1,
      h('p', { class: 'lede', text: 'Every topic of the course, taught from the fundamentals: why each idea is true, where every equation comes from, the ways each equation gets set up, demonstrations you can change, worked examples you open one step at a time, and quick checks as you go. Units 1 and 2 are on your final.' })))
    var last = App.pref('learnLast'), lastT = last && indexEntry(last) ? S().B.topic[last] : null
    var nextT = ready.filter(function (t) { return status(t.id) !== 'done' })[0]
    var learned = P ? all.filter(function (t) { return infos[t.id].learned }).length : 0, mastered = P ? all.filter(function (t) { return infos[t.id].mastered }).length : 0
    var due = P ? all.filter(function (t) { return infos[t.id].dueNow }).length : 0
    page.appendChild(h('section', { class: 'section' }, h('div', { class: 'card learn-sum' },
      h('div', { class: 'learn-sum-text' },
        h('b', { text: P ? learned + ' of ' + all.length + ' topics learned' + (mastered ? ' · ' + mastered + ' mastered' : '') : done.length + ' of ' + ready.length + ' lessons finished' }),
        h('p', { class: 'fine', text: done.length + ' of ' + ready.length + ' lessons finished' + (ready.length < all.length ? '; ' + (all.length - ready.length) + ' more lessons are on their way and appear here as soon as they are ready.' : '.') + (due ? ' ' + due + (due === 1 ? ' topic is' : ' topics are') + ' due for review.' : '') }),
        App.meter(all.length ? learned / all.length : 0, learned + ' of ' + all.length + ' topics learned')),
      h('div', { class: 'row' },
        lastT ? h('a', { class: 'btn btn-primary', href: '#learn-' + lastT.id }, UI.icon('play'), h('span', { text: 'Continue: ' + lastT.id + ' ' + lastT.name })) : null,
        !lastT && nextT ? h('a', { class: 'btn btn-primary', href: '#learn-' + nextT.id }, UI.icon('play'), h('span', { text: 'Start with ' + nextT.id + ' ' + nextT.name })) : null,
        due ? h('a', { class: 'btn', href: '#reviews' }, UI.icon('refresh'), h('span', { text: 'Review ' + due + (due === 1 ? ' topic' : ' topics') })) : null,
        P ? h('a', { class: 'btn btn-ghost', href: '#progress' }, h('span', { text: 'My progress' })) : null))))
    units().forEach(function (u) {
      var list = all.filter(function (t) { return t.unit === u.unit })
      var nDone = list.filter(function (t) { return status(t.id) === 'done' }).length
      var nLearned = P ? list.filter(function (t) { return infos[t.id].learned }).length : 0
      var sec = h('section', { class: 'section learn-unit', 'aria-labelledby': 'lu-' + u.unit })
      sec.appendChild(h('div', { class: 'unit-head' },
        h('span', { class: 'unit-sym', text: (App.UNIT_SYM && App.UNIT_SYM[u.unit]) || String(u.unit), 'aria-hidden': 'true' }),
        h('div', { style: { flex: '1 1 220px' } }, h('h2', { id: 'lu-' + u.unit, text: 'Unit ' + u.unit + ' · ' + u.name }),
          h('p', { class: 'fine', text: (u.weight ? u.weight + ' of the AP exam · ' : '') + list.length + ' topics' + (P ? ' · ' + nLearned + ' learned' : '') + (nDone ? ' · ' + nDone + (nDone === 1 ? ' lesson' : ' lessons') + ' finished' : '') }),
          P && nLearned ? App.meter(nLearned / list.length, nLearned + ' of ' + list.length + ' topics learned') : null),
        P && nLearned === list.length ? h('span', { class: 'chip chip-good', text: list.every(function (t) { return infos[t.id].mastered }) ? 'Unit mastered' : 'Unit learned' }) : null,
        FINAL_UNITS.indexOf(u.unit) >= 0 ? h('span', { class: 'chip chip-warn', text: 'On your final' }) : null))
      var ol = h('ol', { class: 'learn-list' })
      list.forEach(function (t) {
        var e = indexEntry(t.id), inf = infos[t.id]
        if (!e) {
          ol.appendChild(h('li', { class: 'learn-item off' }, h('span', { class: 'tid', text: t.id }), h('span', { class: 'tn', text: t.name }),
            inf && inf.status !== 'new' ? progressChips(t.id, inf) : null, h('span', { class: 'chip', text: 'Lesson coming soon' })))
          return
        }
        ol.appendChild(h('li', null, h('a', { class: 'learn-item', href: '#learn-' + t.id },
          h('span', { class: 'tid', text: t.id }), h('span', { class: 'tn', text: t.name }),
          h('span', { class: 'fine num', text: 'About ' + e.minutes + ' min' }), progressChips(t.id, inf))))
      })
      sec.appendChild(ol)
      page.appendChild(sec)
    })
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }

  // ---------- one lesson ----------
  function lessonView(el, id, token, recap) {
    var t = S().B.topic[id]
    if (!t || !indexEntry(id)) {
      el.appendChild(h('div', { class: 'page fade-in' }, h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Learn' }), h('h1', { text: t ? t.id + ' ' + t.name : 'Lesson not found' }),
        h('p', { class: 'lede', text: t ? 'This lesson is not ready yet. It will appear in the Learn tab as soon as it is.' : 'There is no lesson with that name.' })),
        h('p', null, h('a', { class: 'btn', href: '#learn' }, UI.icon('left'), h('span', { text: 'All lessons' })))))
      return
    }
    loading(el, 'Loading the lesson…')
    loadLesson(id).then(function (L) {
      if (!current(token)) return
      UI.clear(el)
      if (recap) drawRecap(el, t, L); else drawLesson(el, t, L)
    }, function () { if (current(token)) failed(el, 'This lesson did not load', function () { App.rerender() }) })
  }

  function drawLesson(el, t, L) {
    var r = rec(t.id, true)
    App.pref('learnLast', t.id) // saves state too
    var u = unitOf(t.unit), page = h('div', { class: 'page fade-in learn lesson' }), h1 = h('h1', { rich: L.title || t.name })
    var nChecks = 0, nEx = 0, nDer = 0, nDemo = 0
    L.sections.forEach(function (s) { s.blocks.forEach(function (b) { if (b.more) return; if (b.kind === 'check') nChecks++; if (b.kind === 'example') nEx++; if (b.kind === 'derive') nDer++; if (b.kind === 'demo') nDemo++ }) })
    page.appendChild(h('nav', { class: 'crumbs', 'aria-label': 'Where you are' }, h('a', { href: '#learn', text: 'All lessons' }), h('span', { 'aria-hidden': 'true', text: ' › ' }), h('span', { text: 'Unit ' + u.unit + ': ' + u.name })))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Unit ' + u.unit + ' · Topic ' + t.id }), h1,
      h('p', { class: 'fine lesson-meta' }, 'About ' + (L.minutes || 20) + ' minutes · ' + L.sections.length + ' sections · ' + (nDer ? nDer + (nDer === 1 ? ' derivation · ' : ' derivations · ') : '') + nEx + (nEx === 1 ? ' worked example · ' : ' worked examples · ') + (nDemo ? nDemo + (nDemo === 1 ? ' demonstration · ' : ' demonstrations · ') : '') + nChecks + (nChecks === 1 ? ' quick check ' : ' quick checks '),
        FINAL_UNITS.indexOf(t.unit) >= 0 ? h('span', { class: 'chip chip-warn', text: 'On your final' }) : null, ' ', statusChip(t.id), ' ', App.Progress ? progressChips(t.id) : null),
      h('p', { class: 'row lesson-links' }, h('a', { class: 'btn btn-sm', href: '#recap-' + t.id }, UI.icon('list'), h('span', { text: 'One-page recap' })),
        App.Progress ? h('a', { class: 'btn btn-sm btn-ghost', href: '#reviews-' + t.id }, UI.icon('refresh'), h('span', { text: 'Review this topic' })) : null)))
    if (L.intro) page.appendChild(h('div', { class: 'lx-text lx-intro', rich: L.intro }))
    var pre = h('div', { class: 'grid grid-2 lesson-pre' })
    if (L.goals && L.goals.length) pre.appendChild(h('div', { class: 'card card-flat' }, h('h2', { class: 'lx-h3', text: 'By the end you can' }), h('ul', { class: 'lx-list' }, L.goals.map(function (x) { return h('li', { rich: x }) }))))
    var toc = h('ol', { class: 'lx-toc' }, L.sections.map(function (s, i) {
      return h('li', null, h('a', { href: '#learn-' + t.id, rich: s.title, onclick: function (e) { e.preventDefault(); var n = document.getElementById('lx-sec-' + i); if (n) { n.scrollIntoView({ block: 'start' }); App.focusHead(n.querySelector('h2')) } } }))
    }))
    var before = (L.before || []).filter(function (b) { return S().B.topic[b] })
    pre.appendChild(h('div', { class: 'card card-flat' }, h('h2', { class: 'lx-h3', text: 'In this lesson' }), toc,
      before.length ? h('p', { class: 'fine lx-before' }, 'Know these first: ', before.map(function (b, i) { return [i ? ', ' : '', indexEntry(b) ? h('a', { href: '#learn-' + b, text: b + ' ' + S().B.topic[b].name }) : b + ' ' + S().B.topic[b].name] })) : null))
    page.appendChild(pre)
    L.sections.forEach(function (s, si) {
      var sec = h('section', { class: 'lx-sec', id: 'lx-sec-' + si, 'data-si': String(si), 'aria-labelledby': 'lx-h-' + si })
      sec.appendChild(h('h2', { id: 'lx-h-' + si, class: 'lx-h2' }, h('span', { class: 'lx-num', text: (si + 1) + '' }), h('span', { rich: s.title })))
      var extra = []
      s.blocks.forEach(function (b, bi) { var k = 's' + si + 'b' + bi; if (b.more) { extra.push([b, k]); return } var n = block(b, t.id, k); if (n) sec.appendChild(n) })
      if (extra.length) sec.appendChild(goDeeper(extra, t.id))
      page.appendChild(sec)
    })
    if (L.summary && L.summary.length) page.appendChild(h('section', { class: 'lx-sec', 'aria-labelledby': 'lx-sum' }, h('div', { class: 'card lx-summary' },
      h('h2', { id: 'lx-sum', class: 'lx-h2' }, h('span', { text: 'What to remember' })), h('ul', { class: 'lx-list' }, L.summary.map(function (x) { return h('li', { rich: x }) })))))
    if (L.vocab && L.vocab.length) page.appendChild(h('section', { class: 'lx-sec', 'aria-labelledby': 'lx-voc' }, h('h2', { id: 'lx-voc', class: 'lx-h2' }, h('span', { text: 'Words to know' })),
      h('dl', { class: 'lx-vocab' }, L.vocab.map(function (v) { return [h('dt', { rich: v.term }), h('dd', { rich: v.def })] }))))
    if (L.recall && L.recall.length) page.appendChild(h('section', { class: 'lx-sec', id: 'lx-recall', 'aria-labelledby': 'lx-rc' }, h('h2', { id: 'lx-rc', class: 'lx-h2' }, h('span', { text: 'Test yourself' })),
      h('p', { class: 'fine', text: 'Answer each one in your head or on paper before you open it. Pulling an answer out of memory is what makes it stick, and these questions come back in your reviews.' }),
      recallList(L.recall)))
    page.appendChild(endBar(t, r))
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
    watchSections(t.id, page)
    if (jump && jump.topic === t.id) { var target = document.getElementById(jump.id); jump = null; if (target) setTimeout(function () { target.scrollIntoView({ block: 'start' }); App.focusHead(target.querySelector('h2') || target) }, 0) }
  }

  /** Marks each section read once most of it has been on screen (saved, at most every few seconds). */
  var jump = null
  function watchSections(id, page) {
    if (!('IntersectionObserver' in g)) return
    var timer = 0, io = new g.IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        // a section counts as read once a third of it, or half the screen's height of it, has been in view (long sections never reach a third)
        var view = e.rootBounds ? e.rootBounds.height : (g.innerHeight || 800)
        if (!e.isIntersecting || !page.isConnected || (e.intersectionRatio < 0.35 && e.intersectionRect.height < view * 0.5)) return
        var si = e.target.getAttribute('data-si'), x = rec(id, true)
        x.s = x.s || {}
        if (!x.s[si]) { x.s[si] = 1; clearTimeout(timer); timer = setTimeout(function () { App.saveState() }, 2500) }
        io.unobserve(e.target)
      })
    }, { threshold: [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1] })
    Array.prototype.forEach.call(page.querySelectorAll('.lx-sec[data-si]'), function (n) { io.observe(n) })
    var prev = S().cleanup
    S().cleanup = function () { io.disconnect(); if (prev) prev() }
  }

  function recallList(list) {
    return h('div', { class: 'lx-recall' }, list.map(function (c, i) {
      var a = h('div', { class: 'lx-recall-a', hidden: true }, h('p', { class: 'lx-call-k', text: 'Answer' }), h('div', { class: 'lx-text', rich: c.a }))
      var bt = UI.btn('Show answer', { cls: 'btn-sm', icon: 'eye', onclick: function () { a.hidden = !a.hidden; bt.querySelector('span').textContent = a.hidden ? 'Show answer' : 'Hide answer'; bt.setAttribute('aria-expanded', a.hidden ? 'false' : 'true') } })
      bt.setAttribute('aria-expanded', 'false')
      return h('div', { class: 'card card-flat lx-rc' }, h('div', { class: 'lx-rc-q' }, h('span', { class: 'lx-num', text: String(i + 1) }), h('div', { class: 'lx-text', rich: c.q })), bt, a)
    }))
  }

  function endBar(t, r) {
    var B = S().B, ready = topics().filter(function (x) { return indexEntry(x.id) }), i = ready.map(function (x) { return x.id }).indexOf(t.id)
    var prev = i > 0 ? ready[i - 1] : null, next = i >= 0 && i < ready.length - 1 ? ready[i + 1] : null
    var doneBtn = UI.btn(r.d ? 'Finished ✓ (mark as not finished)' : 'Mark this lesson as finished', { kind: r.d ? null : 'primary', icon: r.d ? null : 'check', onclick: function () {
      var x = rec(t.id, true); x.d = x.d ? 0 : Date.now(); App.saveState()
      UI.toast(x.d ? 'Lesson finished. Practice it next to make it stick.' : 'Marked as not finished.')
      App.rerender(true)
    } })
    var inf = App.Progress ? App.Progress.topic(t.id) : null
    var acts = h('div', { class: 'row' }, doneBtn,
      h('a', { class: 'btn', href: '#recap-' + t.id }, UI.icon('list'), h('span', { text: 'One-page recap' })),
      hasPractice(t.id) ? UI.btn('Practice ' + t.id, { icon: 'target', onclick: function () { App.start(App.topicConfig(t.id)) } }) : null,
      B.notes[t.id] ? UI.btn('Review card', { icon: 'book', onclick: function () { App.openNote(t.id) } }) : null)
    return h('section', { class: 'section lx-end' }, h('div', { class: 'card' },
      h('p', { class: 'fine', text: (hasPractice(t.id) ? 'Done reading? Practice this topic with exam-style questions, each with a full explanation.' : 'Practice questions for this unit are on their way. Use the quick checks above in the meantime.')
        + (inf && inf.learned ? ' ' + App.Progress.dueText(inf) : ' When you mark the lesson finished, its first review is set for tomorrow, then 3 days, a week, 2 weeks and a month later, so it stays with you.') }),
      acts,
      h('nav', { class: 'row lx-pn', 'aria-label': 'Other lessons' },
        prev ? h('a', { class: 'btn', href: '#learn-' + prev.id }, UI.icon('left'), h('span', { text: prev.id + ' ' + prev.name })) : null,
        h('a', { class: 'btn btn-ghost', href: '#learn' }, h('span', { text: 'All lessons' })),
        next ? h('a', { class: 'btn', href: '#learn-' + next.id }, h('span', { text: next.id + ' ' + next.name }), UI.icon('right')) : null)))
  }

  /** The optional extras of a section (blocks with more: true), closed until the student opens them. */
  var EXTRA = { derive: 'where an equation comes from', setups: 'more setups', example: 'worked example', check: 'quick check', demo: 'demonstration', lab: 'in the lab', detail: 'details', trap: 'a mistake to avoid', exam: 'exam tip' }
  function goDeeper(list, id) {
    var names = [], body = h('div', { class: 'disclose-body lx-more-body' }), drawn = false
    list.forEach(function (x) { var n = x[0].title ? null : EXTRA[x[0].kind]; if (x[0].title) names.push(h('span', { rich: x[0].title })); else if (n) names.push(n) })
    return h('details', { class: 'disclose lx-more', ontoggle: function (e) {
      if (drawn || !e.currentTarget.open) return
      drawn = true
      list.forEach(function (x) { var n = block(x[0], id, x[1]); if (n) body.appendChild(n) })
    } }, h('summary', null, h('b', { text: 'Go deeper' }), h('span', { class: 'fine lx-more-what' }, ' optional' + (names.length ? ': ' : ''), names.map(function (n, i) { return [i ? '; ' : '', n] }))), body)
  }
  function figs(list) { var d = Fig.renderAll(list || []); d.className = 'figs lx-figs'; return d }

  function block(b, id, key) {
    switch (b.kind) {
      case 'text': return h('div', { class: 'lx-text', rich: b.html })
      case 'figures': return figs(b.figures)
      case 'key': case 'trap': case 'detail': case 'exam': case 'lab': {
        var c = CALL[b.kind]
        return h('aside', { class: 'lx-call lx-' + b.kind },
          h('p', { class: 'lx-call-h' }, UI.icon(c.icon), h('span', { class: 'lx-call-k', text: c.label }), b.title ? h('b', { rich: b.title }) : null),
          h('div', { class: 'lx-text', rich: b.html }))
      }
      case 'equation':
        return h('div', { class: 'lx-eqs' }, (b.items || []).map(function (it) {
          return h('div', { class: 'lx-eq' }, h('div', { class: 'lx-eq-top' }, h('span', { class: 'lx-eq-f', rich: it.eq }),
            sheetChip(it)),
            h('div', { class: 'lx-text lx-eq-say', rich: it.say }))
        }))
      case 'example': return example(b)
      case 'check': return check(b, id, key)
      case 'derive': return derive(b, false)
      case 'setups': return setups(b, false)
      case 'demo': return demo(b)
    }
    return null
  }

  function example(b) {
    var steps = b.steps || [], shown = 0
    var ol = h('ol', { class: 'lx-steps' }), ans = h('div', { class: 'lx-answer', hidden: true }, h('p', { class: 'lx-call-k', text: 'Answer' }), h('div', { class: 'lx-text', rich: b.answer }), b.answerFigures && b.answerFigures.length ? figs(b.answerFigures) : null)
    var live = h('p', { class: 'sr-only', 'aria-live': 'polite' })
    var nextBtn = UI.btn('Show the first step', { kind: 'primary', cls: 'btn-sm', iconEnd: 'right', onclick: function () { reveal(1) } })
    var allBtn = UI.btn('Show the whole solution', { cls: 'btn-sm', onclick: function () { reveal(steps.length) } })
    function reveal(n) {
      var to = Math.min(steps.length, shown + n)
      for (; shown < to; shown++) ol.appendChild(h('li', { class: 'lx-step fade-in', rich: steps[shown] }))
      live.textContent = 'Step ' + shown + ' of ' + steps.length + ' shown.'
      if (shown >= steps.length) { ans.hidden = false; nextBtn.hidden = true; allBtn.hidden = true; live.textContent = 'Whole solution shown.' }
      else nextBtn.querySelector('span').textContent = 'Next step (' + (shown + 1) + ' of ' + steps.length + ')'
    }
    return h('div', { class: 'card lx-ex' },
      h('p', { class: 'lx-call-h' }, UI.icon('edit'), h('span', { class: 'lx-call-k', text: 'Worked example' }), b.title ? h('b', { rich: b.title }) : null),
      h('div', { class: 'lx-text', rich: b.problem }), b.figures && b.figures.length ? figs(b.figures) : null,
      h('p', { class: 'fine', text: 'Try it yourself first, then open the solution one step at a time.' }),
      ol, ans, h('div', { class: 'row lx-ex-btns' }, nextBtn, allBtn), live)
  }

  function check(b, id, key) {
    var r = rec(id), before = r && r.c && key in r.c ? r.c[key] : null
    var fb = h('div', { class: 'lx-fb', 'aria-live': 'polite' }), btns = []
    var list = h('div', { class: 'lx-choices', role: 'group', 'aria-label': 'Answer choices' })
    ;(b.choices || []).forEach(function (c, i) {
      var bt = h('button', { type: 'button', class: 'lx-choice', onclick: function () { pick(i) } }, h('span', { class: 'lx-letter', text: String.fromCharCode(65 + i) }), h('span', { rich: c }))
      btns.push(bt); list.appendChild(bt)
    })
    function pick(i) {
      var right = i === b.answer
      btns.forEach(function (bt, k) {
        bt.disabled = true
        bt.classList.toggle('right', k === b.answer)
        bt.classList.toggle('wrong', k === i && !right)
        if (k === i) bt.setAttribute('aria-pressed', 'true')
      })
      var x = rec(id, true)
      if (!(key in x.c)) { x.c[key] = right ? 1 : 0; App.saveState() }
      UI.clear(fb).appendChild(h('div', { class: 'lx-fb-in ' + (right ? 'ok' : 'no') },
        h('p', { class: 'lx-fb-h' }, UI.icon(right ? 'check' : 'x'), h('b', { text: right ? 'Right.' : 'Not quite. The answer is ' + String.fromCharCode(65 + b.answer) + '.' })),
        h('div', { class: 'lx-text', rich: b.explain }),
        UI.btn('Try it again', { cls: 'btn-sm btn-ghost', icon: 'refresh', onclick: reset })))
    }
    function reset() {
      btns.forEach(function (bt) { bt.disabled = false; bt.classList.remove('right', 'wrong'); bt.removeAttribute('aria-pressed') })
      UI.clear(fb)
      if (btns[0]) btns[0].focus()
    }
    return h('div', { class: 'card lx-check' },
      h('p', { class: 'lx-call-h' }, UI.icon('spark'), h('span', { class: 'lx-call-k', text: 'Quick check' }), before !== null ? h('span', { class: 'fine', text: before ? '(you got this one before)' : '(you missed this one before)' }) : null),
      h('div', { class: 'lx-text', rich: b.q }), b.figures && b.figures.length ? figs(b.figures) : null, list, fb)
  }

  // ---------- where an equation comes from ----------
  /** b: an equation item or a derivation. A special case (work: true, or any derivation under Go deeper) is one to
      work out from the general rules when needed, so it never says "know it". */
  function sheetChip(b) {
    if (b.sheet === undefined || b.sheet === null) return null
    var work = b.work || (b.more && b.result)
    return h('span', { class: 'chip ' + (b.beyond || (work && !b.sheet) ? '' : b.sheet ? 'chip-accent' : 'chip-warn'),
      text: b.beyond ? 'Beyond the exam: just for interest' : b.sheet ? 'On the equation sheet' : work ? 'Not on the sheet: work it out' : 'Not on the sheet: know it' })
  }
  function symTable(list) {
    return h('dl', { class: 'lx-syms' }, list.map(function (x) {
      return h('div', { class: 'lx-sym' }, h('dt', { rich: x.sym }), h('dd', null, h('span', { rich: x.means }), x.unit ? h('span', { class: 'lx-sym-u', rich: x.unit }) : null))
    }))
  }
  function stepNode(st) {
    return h('li', { class: 'lx-step fade-in' }, st.text ? h('div', { class: 'lx-text', rich: st.text }) : null,
      st.eq ? h('div', { class: 'lx-eq-f lx-step-eq', rich: st.eq }) : null, st.figures && st.figures.length ? figs(st.figures) : null)
  }
  /** A derivation: where an equation comes from, one step at a time, then the result, what each symbol means, when it
      can be used, and a check that it makes sense. open: every step shown at once (the recap page). */
  function derive(b, open) {
    var steps = b.steps || [], shown = 0
    var ol = h('ol', { class: 'lx-steps lx-dsteps' })
    var tail = h('div', { class: 'lx-dres', hidden: !open },
      h('div', { class: 'lx-eq lx-eq-res' }, h('p', { class: 'lx-call-k', text: 'Result' }), h('div', { class: 'lx-eq-top' }, h('span', { class: 'lx-eq-f', rich: b.result }), sheetChip(b))),
      b.symbols && b.symbols.length ? h('div', { class: 'lx-dnote' }, h('p', { class: 'lx-call-k', text: 'What each symbol means' }), symTable(b.symbols)) : null,
      b.when ? h('div', { class: 'lx-dnote' }, h('p', { class: 'lx-call-k', text: 'When you can use it' }), h('div', { class: 'lx-text', rich: b.when })) : null,
      b.sense ? h('div', { class: 'lx-dnote' }, h('p', { class: 'lx-call-k', text: 'Does it make sense?' }), h('div', { class: 'lx-text', rich: b.sense })) : null)
    var live = h('p', { class: 'sr-only', 'aria-live': 'polite' })
    var nextBtn = UI.btn('Show the first step', { kind: 'primary', cls: 'btn-sm', iconEnd: 'right', onclick: function () { reveal(1) } })
    var allBtn = UI.btn('Show every step', { cls: 'btn-sm', onclick: function () { reveal(steps.length) } })
    function reveal(n) {
      var to = Math.min(steps.length, shown + n)
      for (; shown < to; shown++) ol.appendChild(stepNode(steps[shown]))
      live.textContent = 'Step ' + shown + ' of ' + steps.length + ' shown.'
      if (shown >= steps.length) {
        var had = document.activeElement === nextBtn || document.activeElement === allBtn
        tail.hidden = false; nextBtn.hidden = true; allBtn.hidden = true; live.textContent = 'Every step and the result shown.'
        if (had) App.focusHead(tail) // the button that had focus is gone: keep the place on the page
      }
      else nextBtn.querySelector('span').textContent = 'Next step (' + (shown + 1) + ' of ' + steps.length + ')'
    }
    if (open) steps.forEach(function (st) { ol.appendChild(stepNode(st)) })
    return h('div', { class: 'card lx-derive' },
      h('p', { class: 'lx-call-h' }, UI.icon('bulb'), h('span', { class: 'lx-call-k', text: 'Where it comes from' }), b.title ? h('b', { rich: b.title }) : null),
      b.start ? h('div', { class: 'lx-text', rich: b.start }) : null,
      open ? null : h('p', { class: 'fine', text: 'Before each step, try to guess the next move.' }),
      ol, tail, open ? null : h('div', { class: 'row lx-ex-btns' }, nextBtn, allBtn), live)
  }

  // ---------- the ways an equation gets set up ----------
  function setups(b, open) {
    var grid = h('div', { class: 'lx-setups' }, (b.items || []).map(function (it, i) {
      var body = h('div', { class: 'lx-setup-ans', hidden: !open },
        h('div', { class: 'lx-setup-eqs' }, (it.setup || []).map(function (e) { return h('div', { class: 'lx-eq-f', rich: e }) })),
        it.note ? h('div', { class: 'lx-text lx-setup-note', rich: it.note }) : null)
      var btn = open ? null : UI.btn('Show the setup', { cls: 'btn-sm', icon: 'eye', onclick: function () { var had = document.activeElement === btn; body.hidden = false; btn.hidden = true; if (had) App.focusHead(body) } })
      return h('div', { class: 'card card-flat lx-setup' }, h('p', { class: 'lx-setup-h' }, h('span', { class: 'lx-num', text: String(i + 1) }), h('b', { rich: it.title })),
        it.situation ? h('div', { class: 'lx-text', rich: it.situation }) : null, it.figures && it.figures.length ? figs(it.figures) : null, btn, body)
    }))
    return h('div', { class: 'card lx-setups-box' }, h('p', { class: 'lx-call-h' }, UI.icon('list'), h('span', { class: 'lx-call-k', text: 'Ways it gets set up' }), b.title ? h('b', { rich: b.title }) : null),
      b.intro ? h('div', { class: 'lx-text', rich: b.intro }) : null,
      open ? null : h('p', { class: 'fine', text: 'For each situation, write the setup yourself first, then open it to check.' }), grid)
  }

  // ---------- a demonstration to try ----------
  function decimals(step) { var t = String(step || 1); return t.indexOf('.') < 0 ? 0 : Math.min(4, t.length - t.indexOf('.') - 1) }
  /** A slider's step: its own, or a hundredth of its range (the readout shows as many decimals as the step has). */
  function stepOf(p) { return p.step || (p.max - p.min) / 100 }
  /** The unit after a number: none when the number is missing, and no space before a bare degree sign (30°). */
  function unitAfter(x, u) { return u && isFinite(x) ? (u === '°' ? '' : ' ') + u : '' }
  function demo(b) {
    var E = g.Expr, params = b.params || [], vals = b.values || [], names = params.map(function (p) { return p.id }).concat(vals.map(function (v) { return v.id }))
    var scope = {}, vf, plots
    try {
      vf = vals.map(function (v) { return E.compile(v.expr, names) })
      plots = (b.plots || []).map(function (pl) {
        return { pl: pl,
          curves: (pl.curves || []).map(function (c) {
            var nm = names.concat([c['var'] || 'x'])
            return { c: c, x: c.x !== undefined ? E.compile(String(c.x), nm) : null, y: E.compile(String(c.y), nm),
              from: c.from !== undefined ? E.compile(String(c.from), names) : null, to: c.to !== undefined ? E.compile(String(c.to), names) : null }
          }),
          points: (pl.points || []).map(function (pt) { return { pt: pt, x: E.compile(String(pt.x), names), y: E.compile(String(pt.y), names) } }) }
      })
    } catch (e) { return h('p', { class: 'note', text: 'This demonstration could not be drawn.' }) }
    function reset() { params.forEach(function (p) { scope[p.id] = p.value }) }
    reset()
    var outs = {}, inputs = {}, uid = 'dm' + (++demoSeq)
    var ctrls = h('div', { class: 'lx-demo-ctrls' }, params.map(function (p, i) {
      // aria-live off: an output is a live region by default, and Play changes it every frame (the slider itself has aria-valuetext)
      var out = h('output', { class: 'num', 'for': uid + '-' + i, 'aria-live': 'off' })
      var inp = h('input', { type: 'range', id: uid + '-' + i, min: String(p.min), max: String(p.max), step: String(stepOf(p)), value: String(p.value),
        oninput: function () { stop(); scope[p.id] = +inp.value; schedule() }, onchange: function () { announce() } })
      outs[p.id] = out; inputs[p.id] = inp
      return h('div', { class: 'lx-demo-ctrl' }, h('label', { class: 'lx-demo-lab', 'for': uid + '-' + i }, h('span', { rich: p.label }), p.sym ? ' ' : null, p.sym ? h('span', { rich: p.sym }) : null), inp, out)
    }))
    var readBox = vals.length ? h('dl', { class: 'lx-demo-vals' }) : null
    // the results are read out once a slider is let go or Play stops, not on every frame
    var said = h('p', { class: 'sr-only', 'aria-live': 'polite' })
    function announce() {
      if (!readBox) return
      if (pending) { g.cancelAnimationFrame && g.cancelAnimationFrame(pending); draw() }
      said.textContent = Array.prototype.map.call(readBox.children, function (d) { var dt = d.querySelector('dt'), dd = d.querySelector('dd'); return (dt ? dt.textContent : '') + ': ' + (dd ? dd.textContent : '') }).join('; ')
    }
    var plotBox = h('div', { class: 'figs lx-figs lx-demo-plots' }), figBox = h('div', { class: 'figs lx-figs lx-demo-figs' })
    function num(v) { return Math.round(v * 1e6) / 1e6 }
    function plotSpec(P) {
      var pl = P.pl, ax = E.live({ x: pl.x || {}, y: pl.y || {} }, scope, names)
      var series = P.curves.map(function (C) {
        var v = C.c['var'] || 'x', lo = C.from ? C.from(scope) : ax.x.min, hi = C.to ? C.to(scope) : ax.x.max, pts = [], n = C.c.samples || 90, s2 = {}
        if (!(isFinite(lo) && isFinite(hi))) return null
        Object.keys(scope).forEach(function (k) { s2[k] = scope[k] })
        for (var i = 0; i <= n; i++) {
          s2[v] = lo + (hi - lo) * i / n
          vals.forEach(function (w, j) { if (w.id !== v) s2[w.id] = vf[j](s2) }) // values that depend on the swept variable follow it
          var X = C.x ? C.x(s2) : s2[v], Y = C.y(s2)
          if (isFinite(X) && isFinite(Y)) pts.push([num(X), num(Y)])
        }
        return { name: C.c.name, pts: pts, mode: 'line', dash: !!C.c.dash }
      }).filter(function (q) { return q && q.pts.length > 1 })
      var inX = function (x) { return (ax.x.min === undefined || x >= ax.x.min - 1e-9) && (ax.x.max === undefined || x <= ax.x.max + 1e-9) }
      var inY = function (y) { return (ax.y.min === undefined || y >= ax.y.min - 1e-9) && (ax.y.max === undefined || y <= ax.y.max + 1e-9) }
      var marks = P.points.map(function (Q) { return { x: num(Q.x(scope)), y: num(Q.y(scope)), text: Q.pt.text ? E.fill(Q.pt.text, scope, names) : '' } }).filter(function (m) { return isFinite(m.x) && isFinite(m.y) && inX(m.x) && inY(m.y) })
      return { type: 'xy', alt: pl.alt ? E.fill(pl.alt, scope, names) : 'A graph that follows the sliders.', caption: pl.caption ? E.fill(pl.caption, scope, names) : undefined,
        xLabel: pl.xLabel, yLabel: pl.yLabel, x: ax.x, y: ax.y, series: series.length ? series : [{ pts: [[ax.x.min || 0, ax.y.min || 0]], mode: 'points' }], marks: marks }
    }
    function draw() {
      pending = 0
      vals.forEach(function (v, i) { scope[v.id] = vf[i](scope) })
      params.forEach(function (p) {
        var t = E.fmt(scope[p.id], decimals(stepOf(p))) + unitAfter(scope[p.id], p.unit)
        outs[p.id].textContent = t; inputs[p.id].setAttribute('aria-valuetext', t)
        if (+inputs[p.id].value !== scope[p.id]) inputs[p.id].value = String(scope[p.id])
      })
      if (readBox) {
        UI.clear(readBox)
        vals.forEach(function (v) {
          if (v.hide) return
          readBox.appendChild(h('div', { class: 'lx-demo-val' }, h('dt', null, h('span', { rich: v.label }), v.sym ? ' ' : null, v.sym ? h('span', { rich: v.sym }) : null),
            h('dd', { class: 'num', text: E.fmt(scope[v.id], v.digits) + unitAfter(scope[v.id], v.unit) })))
        })
      }
      UI.clear(plotBox)
      plots.forEach(function (P) { try { plotBox.appendChild(Fig.render(plotSpec(P), { avail: plotBox.clientWidth, low: true })) } catch (e) {} })
      UI.clear(figBox)
      ;(b.figures || []).forEach(function (f) { try { figBox.appendChild(Fig.render(E.live(f, scope, names))) } catch (e) {} })
    }
    var pending = 0
    function schedule() { if (!pending) pending = (g.requestAnimationFrame || function (f) { return setTimeout(f, 16) })(draw) }
    // Play: sweeps one slider from where it is to its end
    var raf = 0, playBtn = null, pp = b.play ? params.filter(function (p) { return p.id === b.play.param })[0] : null
    function stop() { var was = !!raf; if (raf) { g.cancelAnimationFrame(raf); raf = 0 } if (playBtn) playBtn.querySelector('span').textContent = 'Play'; if (was) announce() }
    function start() {
      if (scope[pp.id] >= pp.max - 1e-9) scope[pp.id] = pp.min
      var rate = (pp.max - pp.min) / ((b.play.seconds || 4) * 1000), t0 = null, v0 = scope[pp.id]
      playBtn.querySelector('span').textContent = 'Pause'
      function frame(ts) {
        if (!box.isConnected) { raf = 0; return }
        if (t0 === null) t0 = ts
        scope[pp.id] = Math.min(pp.max, v0 + rate * (ts - t0))
        draw()
        if (scope[pp.id] >= pp.max) { raf = 0; stop(); announce(); return }
        raf = g.requestAnimationFrame(frame)
      }
      raf = g.requestAnimationFrame(frame)
    }
    if (pp && g.requestAnimationFrame) playBtn = UI.btn('Play', { cls: 'btn-sm', kind: 'primary', icon: 'play', onclick: function () { if (raf) stop(); else start() } })
    var resetBtn = UI.btn('Reset', { cls: 'btn-sm btn-ghost', icon: 'refresh', onclick: function () { stop(); reset(); draw() } })
    var box = h('div', { class: 'card lx-demo' },
      h('p', { class: 'lx-call-h' }, UI.icon('chart'), h('span', { class: 'lx-call-k', text: 'Try it' }), b.title ? h('b', { rich: b.title }) : null),
      b.intro ? h('div', { class: 'lx-text', rich: b.intro }) : null,
      h('div', { class: 'lx-demo-top lx-demo-n' + params.length }, ctrls, h('div', { class: 'row lx-demo-btns' }, playBtn, resetBtn)), readBox, said, plotBox, figBox,
      b.notice && b.notice.length ? h('div', { class: 'lx-dnote' }, h('p', { class: 'lx-call-k', text: 'What to notice' }), h('ul', { class: 'lx-list' }, b.notice.map(function (x) { return h('li', { rich: x }) }))) : null)
    draw()
    return box
  }
  var demoSeq = 0

  // ---------- the recap page: everything in a lesson on one page ----------
  function drawRecap(el, t, L) {
    var u = unitOf(t.unit), P = App.Progress, inf = P ? P.topic(t.id) : null, B = S().B
    var page = h('div', { class: 'page fade-in learn lesson recap' }), h1 = h('h1', { rich: (L.title || t.name) })
    page.appendChild(h('nav', { class: 'crumbs', 'aria-label': 'Where you are' }, h('a', { href: '#learn', text: 'All lessons' }), h('span', { 'aria-hidden': 'true', text: ' › ' }),
      h('a', { href: '#learn-' + t.id, text: t.id + ' lesson' }), h('span', { 'aria-hidden': 'true', text: ' › ' }), h('span', { text: 'Recap' })))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Recap · Unit ' + u.unit + ' · Topic ' + t.id }), h1,
      h('p', { class: 'lede', text: 'The whole lesson on one page: what to remember, every equation with where it comes from and when to use it, the ways it gets set up, the mistakes to avoid, and questions to test yourself. Come back to it whenever you need this topic again.' }),
      h('p', { class: 'fine lesson-meta' }, inf ? progressChips(t.id, inf) : statusChip(t.id), inf && inf.learned ? ' ' + P.dueText(inf) : null),
      h('p', { class: 'row' },
        P ? h('a', { class: 'btn btn-primary', href: '#reviews-' + t.id }, UI.icon('refresh'), h('span', { text: 'Review this topic now' })) : null,
        h('a', { class: 'btn', href: '#learn-' + t.id }, UI.icon('book'), h('span', { text: 'Open the full lesson' })),
        hasPractice(t.id) ? UI.btn('Practice ' + t.id, { icon: 'target', onclick: function () { App.start(App.topicConfig(t.id)) } }) : null,
        B.notes[t.id] ? UI.btn('Review card', { icon: 'book', onclick: function () { App.openNote(t.id) } }) : null)))
    var found = { key: [], eq: [], der: [], set: [], trap: [], detail: [], exam: [], lab: [] }
    L.sections.forEach(function (sec, si) {
      sec.blocks.forEach(function (b) {
        if (b.more) return // the recap keeps to the core of the lesson
        var at = { b: b, si: si, title: sec.title }
        if (b.kind === 'key') found.key.push(at)
        else if (b.kind === 'equation') (b.items || []).forEach(function (it) { found.eq.push({ b: it, si: si }) })
        else if (b.kind === 'derive') found.der.push(at)
        else if (b.kind === 'setups') found.set.push(at)
        else if (found[b.kind]) found[b.kind].push(at)
      })
    })
    function part(id, title, nodes) {
      if (!nodes || !nodes.length) return
      page.appendChild(h('section', { class: 'lx-sec', 'aria-labelledby': 'rc-' + id }, h('h2', { id: 'rc-' + id, class: 'lx-h2' }, h('span', { text: title })), nodes))
    }
    function toLesson(si, label) {
      return h('a', { class: 'fine rc-jump', href: '#learn-' + t.id, onclick: function () { jump = { topic: t.id, id: 'lx-sec-' + si } } }, label || 'See it in the lesson (section ' + (si + 1) + ')')
    }
    if (L.summary && L.summary.length) part('sum', 'What to remember', [h('div', { class: 'card lx-summary' }, h('ul', { class: 'lx-list' }, L.summary.map(function (x) { return h('li', { rich: x }) })))])
    part('key', 'Key ideas', found.key.map(function (x) { return h('aside', { class: 'lx-call lx-key' }, h('p', { class: 'lx-call-h' }, UI.icon('bulb'), x.b.title ? h('b', { rich: x.b.title }) : h('span', { class: 'lx-call-k', text: 'Key idea' })), h('div', { class: 'lx-text', rich: x.b.html })) }))
    var derived = found.der.map(function (x) { return String(x.b.result || '').replace(/\s+/g, ' ') })
    var eqNodes = found.der.map(function (x) {
      var b = x.b
      return h('div', { class: 'card card-flat rc-eq' },
        h('div', { class: 'lx-eq-top' }, h('span', { class: 'lx-eq-f', rich: b.result }), sheetChip(b)),
        b.title ? h('p', { class: 'fine', rich: b.title }) : null,
        b.symbols && b.symbols.length ? symTable(b.symbols) : null,
        b.when ? h('div', { class: 'lx-dnote' }, h('p', { class: 'lx-call-k', text: 'When you can use it' }), h('div', { class: 'lx-text', rich: b.when })) : null,
        h('details', { class: 'disclose' }, h('summary', { text: 'Where it comes from' }), h('div', { class: 'disclose-body' }, derive(b, true))),
        toLesson(x.si))
    }).concat(found.eq.filter(function (x) { return derived.indexOf(String(x.b.eq || '').replace(/\s+/g, ' ')) < 0 }).map(function (x) {
      return h('div', { class: 'card card-flat rc-eq' }, h('div', { class: 'lx-eq-top' }, h('span', { class: 'lx-eq-f', rich: x.b.eq }), sheetChip({ sheet: !!x.b.sheet, beyond: x.b.beyond, work: x.b.work })), h('div', { class: 'lx-text lx-eq-say', rich: x.b.say }), toLesson(x.si))
    }))
    part('eq', 'Equations, where they come from, and when to use them', eqNodes)
    part('set', 'How the equations get set up', found.set.map(function (x) { return setups(x.b, true) }))
    part('trap', 'Mistakes to avoid', found.trap.map(function (x) { return h('aside', { class: 'lx-call lx-trap' }, h('p', { class: 'lx-call-h' }, UI.icon('flag'), x.b.title ? h('b', { rich: x.b.title }) : h('span', { class: 'lx-call-k', text: 'Watch out' })), h('div', { class: 'lx-text', rich: x.b.html })) }))
    var more = found.detail.concat(found.exam, found.lab)
    part('more', 'Details, exam tips and labs', more.length ? [h('div', { class: 'stack' }, more.map(function (x) {
      var c = CALL[x.b.kind]
      return h('details', { class: 'disclose rc-more' }, h('summary', null, h('span', { class: 'lx-call-k', text: c.label + ': ' }), h('span', { rich: x.b.title || x.title })), h('div', { class: 'disclose-body lx-text', rich: x.b.html }))
    }))] : null)
    if (L.vocab && L.vocab.length) part('voc', 'Words to know', [h('dl', { class: 'lx-vocab' }, L.vocab.map(function (v) { return [h('dt', { rich: v.term }), h('dd', { rich: v.def })] }))])
    if (L.recall && L.recall.length) part('rc', 'Test yourself', [h('p', { class: 'fine', text: 'Answer each one before you open it.' }), recallList(L.recall)])
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }

  App.Learn = { loadIndex: loadIndex, loadLesson: loadLesson, indexEntry: indexEntry, rec: rec, figs: figs, recallList: recallList, derive: derive, setups: setups }
  App.learnReady = function (id) { return !!indexEntry(id) }
  App.loadLessonIndex = loadIndex
})(window)
