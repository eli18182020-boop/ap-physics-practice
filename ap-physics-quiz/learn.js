/* The Learn tab: a lesson for every topic of AP Physics 1, taught from the beginning, with diagrams, worked examples
   that open one step at a time, and quick checks. Lessons are data (data/lessons/<topic>.json, format in
   docs/LESSONS_GUIDE.md), loaded when opened; data/lessons/index.json lists the ones that exist. Text in lessons is the
   bank's small markup, drawn with Rich (never parsed as HTML). Progress lives in state.learn:
   { "<topic>": { o: first opened (ms), d: finished (ms) or 0, c: { "<check key>": 1 right first time | 0 } } }. */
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
    if (!L[id] && make) L[id] = { o: Date.now(), d: 0, c: {} }
    return L[id] || null
  }
  function status(id) { var r = rec(id); return !r ? 'new' : r.d ? 'done' : 'started' }
  function statusChip(id) {
    var st = status(id)
    return h('span', { class: 'chip ' + (st === 'done' ? 'chip-good' : st === 'started' ? 'chip-accent' : ''), text: st === 'done' ? 'Finished' : st === 'started' ? 'Started' : 'Not started' })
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
      if (arg && arg.topic) lessonView(el, arg.topic, token)
      else mapView(el)
    }, function () { if (current(token)) failed(el, 'The lessons did not load', function () { App.rerender() }) })
  }

  // ---------- the course map ----------
  function mapView(el) {
    var page = h('div', { class: 'page fade-in learn' }), h1 = h('h1', { text: 'Learn AP Physics 1' })
    var all = topics(), ready = all.filter(function (t) { return indexEntry(t.id) }), done = ready.filter(function (t) { return status(t.id) === 'done' })
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Learn' }), h1,
      h('p', { class: 'lede', text: 'Every topic of the course, taught from the beginning: explanations, diagrams, worked examples you open one step at a time, and quick checks as you go. Units 1 and 2 are on your final.' })))
    var last = App.pref('learnLast'), lastT = last && indexEntry(last) ? S().B.topic[last] : null
    var nextT = ready.filter(function (t) { return status(t.id) !== 'done' })[0]
    page.appendChild(h('section', { class: 'section' }, h('div', { class: 'card learn-sum' },
      h('div', { class: 'learn-sum-text' },
        h('b', { text: done.length + ' of ' + ready.length + ' lessons finished' }),
        h('p', { class: 'fine', text: ready.length < all.length ? (all.length - ready.length) + ' more lessons are on their way; they appear here as soon as they are ready.' : 'All ' + all.length + ' topics of AP Physics 1.' }),
        App.meter(ready.length ? done.length / ready.length : 0, done.length + ' of ' + ready.length + ' lessons finished')),
      h('div', { class: 'row' },
        lastT ? h('a', { class: 'btn btn-primary', href: '#learn-' + lastT.id }, UI.icon('play'), h('span', { text: 'Continue: ' + lastT.id + ' ' + lastT.name })) : null,
        !lastT && nextT ? h('a', { class: 'btn btn-primary', href: '#learn-' + nextT.id }, UI.icon('play'), h('span', { text: 'Start with ' + nextT.id + ' ' + nextT.name })) : null))))
    units().forEach(function (u) {
      var list = all.filter(function (t) { return t.unit === u.unit })
      var nDone = list.filter(function (t) { return status(t.id) === 'done' }).length
      var sec = h('section', { class: 'section learn-unit', 'aria-labelledby': 'lu-' + u.unit })
      sec.appendChild(h('div', { class: 'unit-head' },
        h('span', { class: 'unit-sym', text: (App.UNIT_SYM && App.UNIT_SYM[u.unit]) || String(u.unit), 'aria-hidden': 'true' }),
        h('div', { style: { flex: '1 1 220px' } }, h('h2', { id: 'lu-' + u.unit, text: 'Unit ' + u.unit + ' · ' + u.name }),
          h('p', { class: 'fine', text: (u.weight ? u.weight + ' of the AP exam · ' : '') + list.length + ' topics' + (nDone ? ' · ' + nDone + ' finished' : '') })),
        FINAL_UNITS.indexOf(u.unit) >= 0 ? h('span', { class: 'chip chip-warn', text: 'On your final' }) : null))
      var ol = h('ol', { class: 'learn-list' })
      list.forEach(function (t) {
        var e = indexEntry(t.id)
        if (!e) { ol.appendChild(h('li', { class: 'learn-item off' }, h('span', { class: 'tid', text: t.id }), h('span', { class: 'tn', text: t.name }), h('span', { class: 'chip', text: 'Coming soon' }))); return }
        ol.appendChild(h('li', null, h('a', { class: 'learn-item', href: '#learn-' + t.id },
          h('span', { class: 'tid', text: t.id }), h('span', { class: 'tn', text: t.name }),
          h('span', { class: 'fine num', text: 'About ' + e.minutes + ' min' }), statusChip(t.id))))
      })
      sec.appendChild(ol)
      page.appendChild(sec)
    })
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }

  // ---------- one lesson ----------
  function lessonView(el, id, token) {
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
      drawLesson(el, t, L)
    }, function () { if (current(token)) failed(el, 'This lesson did not load', function () { App.rerender() }) })
  }

  function drawLesson(el, t, L) {
    var r = rec(t.id, true)
    App.pref('learnLast', t.id) // saves state too
    var u = unitOf(t.unit), page = h('div', { class: 'page fade-in learn lesson' }), h1 = h('h1', { rich: L.title || t.name })
    var nChecks = 0, nEx = 0
    L.sections.forEach(function (s) { s.blocks.forEach(function (b) { if (b.kind === 'check') nChecks++; if (b.kind === 'example') nEx++ }) })
    page.appendChild(h('nav', { class: 'crumbs', 'aria-label': 'Where you are' }, h('a', { href: '#learn', text: 'All lessons' }), h('span', { 'aria-hidden': 'true', text: ' › ' }), h('span', { text: 'Unit ' + u.unit + ': ' + u.name })))
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Unit ' + u.unit + ' · Topic ' + t.id }), h1,
      h('p', { class: 'fine lesson-meta' }, 'About ' + (L.minutes || 20) + ' minutes · ' + L.sections.length + ' sections · ' + nEx + ' worked examples · ' + nChecks + ' quick checks ',
        FINAL_UNITS.indexOf(t.unit) >= 0 ? h('span', { class: 'chip chip-warn', text: 'On your final' }) : null, ' ', statusChip(t.id))))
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
      var sec = h('section', { class: 'lx-sec', id: 'lx-sec-' + si, 'aria-labelledby': 'lx-h-' + si })
      sec.appendChild(h('h2', { id: 'lx-h-' + si, class: 'lx-h2' }, h('span', { class: 'lx-num', text: (si + 1) + '' }), h('span', { rich: s.title })))
      s.blocks.forEach(function (b, bi) { var n = block(b, t.id, 's' + si + 'b' + bi); if (n) sec.appendChild(n) })
      page.appendChild(sec)
    })
    if (L.summary && L.summary.length) page.appendChild(h('section', { class: 'lx-sec', 'aria-labelledby': 'lx-sum' }, h('div', { class: 'card lx-summary' },
      h('h2', { id: 'lx-sum', class: 'lx-h2' }, h('span', { text: 'What to remember' })), h('ul', { class: 'lx-list' }, L.summary.map(function (x) { return h('li', { rich: x }) })))))
    if (L.vocab && L.vocab.length) page.appendChild(h('section', { class: 'lx-sec', 'aria-labelledby': 'lx-voc' }, h('h2', { id: 'lx-voc', class: 'lx-h2' }, h('span', { text: 'Words to know' })),
      h('dl', { class: 'lx-vocab' }, L.vocab.map(function (v) { return [h('dt', { rich: v.term }), h('dd', { rich: v.def })] }))))
    page.appendChild(endBar(t, r))
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }

  function endBar(t, r) {
    var B = S().B, ready = topics().filter(function (x) { return indexEntry(x.id) }), i = ready.map(function (x) { return x.id }).indexOf(t.id)
    var prev = i > 0 ? ready[i - 1] : null, next = i >= 0 && i < ready.length - 1 ? ready[i + 1] : null
    var doneBtn = UI.btn(r.d ? 'Finished ✓ (mark as not finished)' : 'Mark this lesson as finished', { kind: r.d ? null : 'primary', icon: r.d ? null : 'check', onclick: function () {
      var x = rec(t.id, true); x.d = x.d ? 0 : Date.now(); App.saveState()
      UI.toast(x.d ? 'Lesson finished. Practice it next to make it stick.' : 'Marked as not finished.')
      App.rerender(true)
    } })
    var acts = h('div', { class: 'row' }, doneBtn,
      hasPractice(t.id) ? UI.btn('Practice ' + t.id, { icon: 'target', onclick: function () { App.start(App.topicConfig(t.id)) } }) : null,
      B.notes[t.id] ? UI.btn('Review card', { icon: 'book', onclick: function () { App.openNote(t.id) } }) : null)
    return h('section', { class: 'section lx-end' }, h('div', { class: 'card' },
      h('p', { class: 'fine', text: hasPractice(t.id) ? 'Done reading? Practice this topic with exam-style questions, each with a full explanation.' : 'Practice questions for this unit are on their way. Use the quick checks above in the meantime.' }),
      acts,
      h('nav', { class: 'row lx-pn', 'aria-label': 'Other lessons' },
        prev ? h('a', { class: 'btn', href: '#learn-' + prev.id }, UI.icon('left'), h('span', { text: prev.id + ' ' + prev.name })) : null,
        h('a', { class: 'btn btn-ghost', href: '#learn' }, h('span', { text: 'All lessons' })),
        next ? h('a', { class: 'btn', href: '#learn-' + next.id }, h('span', { text: next.id + ' ' + next.name }), UI.icon('right')) : null)))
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
            h('span', { class: 'chip ' + (it.sheet ? 'chip-accent' : 'chip-warn'), text: it.sheet ? 'On the equation sheet' : 'Not on the sheet: know it' })),
            h('div', { class: 'lx-text lx-eq-say', rich: it.say }))
        }))
      case 'example': return example(b)
      case 'check': return check(b, id, key)
    }
    return null
  }

  function example(b) {
    var steps = b.steps || [], shown = 0
    var ol = h('ol', { class: 'lx-steps' }), ans = h('div', { class: 'lx-answer', hidden: true }, h('p', { class: 'lx-call-k', text: 'Answer' }), h('div', { class: 'lx-text', rich: b.answer }))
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

  App.learnReady = function (id) { return !!indexEntry(id) }
  App.loadLessonIndex = loadIndex
})(window)
