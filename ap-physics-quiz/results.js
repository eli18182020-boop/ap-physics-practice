/* The results screen: scores, what they say, weak topics, follow-up quizzes, and a review of every question. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, Engine = g.Engine, Store = g.Store, Rich = g.Rich
  var App = g.App = g.App || {}
  App.views = App.views || {}
  var LETTERS = 'ABCD'
  var DIFF = { 1: 'Straightforward', 2: 'Exam level', 3: 'Challenging' }
  function given(a) { return a !== undefined && a !== null && !(Array.isArray(a) && !a.length) }
  function lt(a) { return Array.isArray(a) ? App.letters(a) : LETTERS[a] }
  function chosenWhy(q, chosen) { return Array.isArray(chosen) ? chosen.filter(function (x) { return q.answer.indexOf(x) < 0 }).concat(q.answer.filter(function (x) { return chosen.indexOf(x) < 0 })).map(function (x) { return q.rationales[x] }).join(' ') : q.rationales[chosen] }

  function stat(k, v, small, sub, cls) {
    return h('div', { class: 'stat' + (cls ? ' ' + cls : '') }, h('span', { class: 'k', text: k }), h('span', { class: 'v' }, v, small ? h('small', { text: small }) : null), h('span', { class: 's', text: sub || '' }))
  }
  /** An AP estimate only means something for a test that is long enough and spans most of the course. */
  function apEligible(res) { return Object.keys(res.byUnit).length >= 2 && (res.mcq.n >= 30 || (res.mcq.n >= 15 && res.frq.scored > 0)) }
  function unitName(u) { var x = App.S.B.units.filter(function (y) { return y.unit === +u })[0]; return x ? x.name : '' }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many) }
  /** Every topic in this test, in course order: multiple choice right out of asked (c, n), free-response points earned
      out of possible on the parts scored (fp, fm), and whether it has free-response parts not scored yet (fu). */
  function topicResults(res) {
    var map = {}
    function row(id) { return map[id] || (map[id] = { id: id, c: 0, n: 0, fp: 0, fm: 0, fu: false }) }
    Object.keys(res.byTopic).forEach(function (t) { var r = row(t); r.c = res.byTopic[t].c; r.n = res.byTopic[t].n })
    Object.keys(res.frq.per).forEach(function (id) {
      var fr = res.frq.per[id]
      Object.keys(fr.parts).forEach(function (l) { var p = fr.parts[l], r = row(p.topic); if (fr.scored) { r.fp += p.pts; r.fm += p.max } else r.fu = true })
    })
    var order = App.S.B.topics.map(function (t) { return t.id })
    return Object.keys(map).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b) }).map(function (k) { return map[k] })
  }
  function topicBar(r) {
    var B = App.S.B, t = B.topic[r.id], mc = r.n ? r.c / r.n : null, fr = r.fm ? r.fp / r.fm : null
    var frac = mc !== null && fr !== null ? (mc + fr) / 2 : mc !== null ? mc : fr
    var frText = r.fm ? (r.n ? 'free response ' + r.fp + ' of ' + r.fm + ' points' : 'free response') : r.fu ? 'free response not scored' : ''
    return { label: r.id, sub: (t ? t.name : '') + (frText ? ' · ' + frText : ''), frac: frac, text: r.n ? r.c + ' / ' + r.n : r.fm ? r.fp + ' / ' + r.fm + ' pts' : '—',
      note: r.n && !r.fm ? UI.pct(mc) : '' } // with free response the bar blends both sections, so no single percentage
  }

  /** Plain sentences about what the numbers show. */
  function insights(s, res) {
    var out = [], units = Object.keys(res.byUnit).map(function (u) { var e = res.byUnit[u]; return { u: +u, n: e.n, c: e.c, p: e.c / e.n } }).filter(function (x) { return x.n >= 2 })
    if (units.length >= 2) {
      var hi = units.slice().sort(function (a, b) { return b.p - a.p || b.n - a.n })[0], lo = units.slice().sort(function (a, b) { return a.p - b.p || b.n - a.n })[0]
      if (hi.u !== lo.u && hi.p > lo.p) out.push('Strongest: Unit ' + hi.u + ' (' + hi.c + ' of ' + hi.n + '). Most to gain: Unit ' + lo.u + ', ' + unitName(lo.u) + ' (' + lo.c + ' of ' + lo.n + ').')
    }
    var skills = Object.keys(res.bySkill).map(function (k) { var e = res.bySkill[k]; return { k: k, n: e.n, c: e.c, p: e.c / e.n } }).filter(function (x) { return x.n >= 3 }).sort(function (a, b) { return a.p - b.p })
    if (skills.length >= 2 && res.mcq.pct !== null && skills[0].p < res.mcq.pct - 0.12) out.push((Engine.SKILLS[skills[0].k] || skills[0].k) + ' questions cost you the most: ' + skills[0].c + ' of ' + skills[0].n + ' right.')
    var d1 = res.byDiff[1], d3 = res.byDiff[3]
    if (d1 && d3 && d1.n >= 3 && d3.n >= 3) {
      if (d1.c / d1.n < 0.7) out.push('You missed ' + (d1.n - d1.c) + ' of the ' + d1.n + ' straightforward questions. Those are the fastest points to win back.')
      else if (d3.c / d3.n < 0.5) out.push('You handled the straightforward questions (' + d1.c + ' of ' + d1.n + ') and lost most ground on the challenging ones (' + d3.c + ' of ' + d3.n + ').')
    }
    if (res.mcq.blank && s.mode === 'exam') out.push('You left ' + res.mcq.blank + ' blank. On the real exam a guess can only help, so never leave a bubble empty.')
    if (res.mcq.n >= 5 && (s.el && s.el.mcq)) {
      var per = s.el.mcq / res.mcq.n, limit = s.minutes ? s.minutes.mcq * 60 : 0
      if (s.timed && limit && s.el.mcq > limit + 30) out.push('You went ' + UI.fmtMins(Math.ceil((s.el.mcq - limit) / 60)) + ' over the time limit for multiple choice. Practice moving on after about 2 minutes and coming back.')
      else if (per < 50 && res.mcq.pct !== null && res.mcq.pct < 0.7) out.push('You averaged ' + Math.round(per) + ' seconds per question, and the exam allows 120. Using that time to draw a quick diagram and check signs and directions would likely catch some of these.')
      var slow = 0, slowMiss = 0
      res.per.forEach(function (p) { if (p.secs > 180) { slow++; if (!p.ok) slowMiss++ } })
      if (slow >= 3 && slowMiss / slow > 0.6) out.push(slow + ' questions took you more than three minutes, and you missed ' + slowMiss + ' of them. When a question stalls, flag it, guess, and move on.')
    }
    return out
  }

  function summaryText(s, res, an) {
    var B = App.S.B, L = []
    var us = Object.keys(res.byUnit).map(Number).sort(function (x, y) { return x - y })
    L.push('AP Physics 1 ' + (us.some(function (u) { return Engine.UNITS.indexOf(u) < 0 }) ? 'practice (' + Engine.unitList(us) + ')' : 'final practice (Units 1 and 2)') + ': ' + s.title + ' (' + (s.mode === 'study' ? 'study mode' : 'exam mode') + ', ' + UI.fmtDate(s.finished || s.updated || Date.now()) + ')')
    if (res.mcq.n) L.push('Multiple choice: ' + res.mcq.correct + '/' + res.mcq.n + ' (' + UI.pct(res.mcq.pct) + ')')
    if (res.frq.scored) L.push('Free response: ' + res.frq.pts + '/' + res.frq.scoredMax + ' (' + UI.pct(res.frq.pct) + ')')
    if (apEligible(res) && res.ap) L.push('Rough AP estimate: ' + res.ap + (res.frq.scored ? '' : ' (from multiple choice only)'))
    L.push('By unit: ' + Object.keys(res.byUnit).map(function (u) { return 'U' + u + ' ' + res.byUnit[u].c + '/' + res.byUnit[u].n }).join(', '))
    var weak = an.weak.filter(function (t) { return t.missedNow > 0 }).slice(0, 10)
    if (weak.length) L.push('Topics to work on: ' + weak.map(function (t) { var e = res.byTopic[t.id]; return t.id + ' ' + t.name + (e ? ' (' + e.c + '/' + e.n + ')' : '') }).join('; '))
    var missed = []
    s.items.forEach(function (it, i) { if (!res.per[i].ok) { var q = Engine.question(it); missed.push(it.topic + ' ' + (Engine.SKILLS[q.skill] || q.skill).toLowerCase()) } })
    if (missed.length) L.push('Missed questions (topic, type): ' + missed.join('; '))
    return L.join('\n')
  }
  function coachPrompt(s, res, an) {
    var B = App.S.B, L = ['You are an AP Physics 1 teacher. A student preparing for a final exam on Unit 1 (kinematics) and Unit 2 (force and translational dynamics) just finished a practice test. From the data below, write a short study plan. ' + App.AI.SCOPE,
      'Do three things: (1) name the two or three patterns behind the mistakes (for example sign conventions, reading graphs, missing or extra forces on a free-body diagram, confusing velocity with acceleration), citing the topics; (2) list what to study next, in priority order, with one concrete action each; (3) end with one sentence of honest encouragement. Keep it under 230 words.', '', summaryText(s, res, an), '', 'Details of each missed multiple-choice question:']
    var count = 0
    s.items.forEach(function (it, i) {
      var p = res.per[i], q = Engine.question(it)
      if (p.ok || count >= 18) return
      count++
      var t = B.topic[it.topic]
      L.push('- ' + it.topic + ' ' + (t ? t.name : '') + ' [' + q.skill + ', difficulty ' + q.difficulty + ']: ' + (p.blank || p.chosen === undefined ? 'left blank.' : 'the mistake behind the chosen answer: ' + App.AI.plain(chosenWhy(q, p.chosen)).slice(0, 260)) + ' Key idea: ' + App.AI.plain(q.takeaway).slice(0, 200))
    })
    Object.keys(res.frq.per).forEach(function (id) {
      var fr = res.frq.per[id]
      if (!fr.scored) return
      var lost = Object.keys(fr.parts).filter(function (l) { return fr.parts[l].pts < fr.parts[l].max }).map(function (l) { return l + ' (topic ' + fr.parts[l].topic + ')' })
      L.push('- Free response "' + B.frq[id].title + '": ' + fr.pts + '/' + fr.max + (lost.length ? ', lost points on ' + lost.join(', ') : ''))
    })
    return L.join('\n')
  }

  /** Scoring free response after the test. Every change is applied to the results and the long-term record at once
      (App.rescoreAttempt) and saved shortly after. */
  function scoring(el, s) {
    var h1 = h('h1', { text: 'Free-response scoring' })
    var page = h('div', { class: 'page page-narrow fade-in' })
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: s.title }), h1,
      h('p', { class: 'lede', text: 'Tick each point you earned against the scoring guideline. Each change is saved as you go, and your results update with it.' })))
    var list = h('div', { class: 'stack', style: { 'margin-top': '22px' } })
    function changed() { App.rescoreAttempt(s) }
    s.frqs.forEach(function (id, i) { list.appendChild(App.renderFrqScore({ session: s, id: id, n: i + 1, onChange: changed })) })
    page.appendChild(list)
    page.appendChild(h('div', { class: 'card row', style: { 'margin-top': '18px', position: 'sticky', bottom: '10px' } }, h('span', { class: 'spacer' }),
      UI.btn('Back to the results', { kind: 'primary', cls: 'btn-lg', icon: 'left', onclick: function () {
        App.rescoreAttempt(s)
        App.S.arg = {}
        App.rerender()
      } })))
    el.appendChild(page)
    App.focusHead(h1)
  }

  App.views.review = function (el, arg) {
    var st = App.S, s = st.last, B = st.B
    if (!s) {
      var lastId = st.state.kept[st.state.kept.length - 1]
      if (!lastId) { App.go('results'); return }
      el.appendChild(h('div', { class: 'page loading' }, h('div', null, h('div', { class: 'spinner' }), h('p', { text: 'Loading your last results…' }))))
      Store.read('att-' + lastId).then(function (att) { if (att && App.usable(att)) { st.last = att; if (st.view === 'review') App.rerender() } else if (st.view === 'review') App.go('results') })
      return
    }
    if (!App.usable(s)) { st.last = null; App.go('results'); return }
    if (arg && arg.scoring) { scoring(el, s); return }

    var res = Engine.score(s), rec = Engine.recommend(st.state, res), an = rec.analysis
    var page = h('div', { class: 'page fade-in' }), h1 = h('h1', { text: s.title })
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: 'Results · ' + UI.fmtDate(s.finished || s.updated || Date.now()) + ' · ' + (s.mode === 'study' ? 'study mode' : 'exam mode') + (s.endedEarly ? ' · ended early' : '') }), h1))

    // score tiles
    var tiles = h('div', { class: 'score-tiles' })
    if (res.mcq.n) tiles.appendChild(stat('Multiple choice', String(res.mcq.correct), ' / ' + res.mcq.n, UI.pct(res.mcq.pct) + (res.mcq.blank ? ' · ' + res.mcq.blank + ' unanswered' : '')))
    if (res.frq.n) {
      var unscored = res.frq.n - res.frq.scored
      tiles.appendChild(res.frq.scored ? stat('Free response', String(res.frq.pts), ' / ' + res.frq.scoredMax, UI.pct(res.frq.pct) + (unscored ? ' · ' + unscored + ' not scored' : ''))
        : stat('Free response', '—', '', 'Not scored yet'))
    }
    if (res.mcq.n && s.el && s.el.mcq > 5) tiles.appendChild(stat('Time on multiple choice', UI.fmtTime(s.el.mcq), '', Math.round(s.el.mcq / res.mcq.n) + ' s per question · the exam allows 120 s'))
    // The AP estimate blends both sections only when free response was scored; otherwise it says it is multiple choice alone.
    var showAp = apEligible(res) && !!res.ap, frqIn = res.frq.scored > 0
    if (showAp) tiles.appendChild(stat('Rough AP estimate', String(res.ap), ' of 5', frqIn ? UI.pct(res.pct) + ' of the points' : 'From multiple choice only', 'stat-ap'))
    else if (res.pct !== null) tiles.appendChild(stat('Overall', UI.pct(res.pct), '', !res.mcq.n ? 'Free response only, so no AP estimate' : Object.keys(res.byUnit).length >= 2 ? 'Too short for an AP estimate' : 'Take a test on both units for an AP estimate', 'stat-ap'))
    page.appendChild(tiles)
    var CUTS = 'cut-offs typical of released exams (about 70% for a 5, 55% for a 4, 40% for a 3). Real cut-offs change every year'
    if (showAp) page.appendChild(h('p', { class: 'fine', style: { 'margin-top': '8px' }, text: frqIn
      ? 'The estimate weights the two sections equally' + (res.frq.scored < res.frq.n ? ', counting only the free-response questions you scored,' : '') + ' and uses ' + CUTS + ', and self-scored free response is only as strict as you were.'
      : 'Free response was not scored, so this estimate uses multiple choice alone' + (s.frqs.length ? ' (score the free response below to include it)' : '') + '. On the real exam free response is half the score. It uses ' + CUTS + '.' }))

    // actions
    var missedIds = []
    s.items.forEach(function (it, i) { if (!res.per[i].ok) missedIds.push(it.id) })
    var coachBox = h('div', { hidden: true, style: { 'margin-top': '14px' } })
    page.appendChild(h('div', { class: 'row', style: { 'margin-top': '18px' } },
      missedIds.length ? UI.btn('Retry the ' + missedIds.length + ' I missed', { kind: 'primary', icon: 'refresh', onclick: function () { App.start({ kind: 'retry', title: 'Retry: ' + s.title, ids: missedIds.slice(0, 40), mode: 'study', timed: false }) } }) : null,
      s.config && !s.config.ids ? UI.btn('New version of this test', { icon: 'play', title: 'Same settings, different questions', onclick: function () { App.start(s.config) } }) : null,
      UI.btn('Copy summary', { icon: 'copy', title: 'Copy a text summary of these results', onclick: function () { copy(summaryText(s, res, an)) } }),
      UI.btn('Study plan from Claude', { icon: 'spark', cls: 'ai-only', onclick: function (ev) { App.AI.coach(coachPrompt(s, res, an), coachBox, ev.currentTarget) } })))
    page.appendChild(coachBox)

    // what this says
    var notes = insights(s, res)
    if (notes.length) page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-says' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-says', text: 'What this says' })),
      h('ul', { class: 'list' }, notes.map(function (t) { return h('li', null, h('span', { text: t })) }))))

    // breakdowns: by unit, question type and difficulty (multiple choice), and every topic in the test (both sections)
    var topicRows = topicResults(res)
    if (res.mcq.n || topicRows.length) {
      var brk = h('section', { class: 'section', 'aria-labelledby': 'h-break' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-break', text: 'Results by topic and question type' }),
        h('p', { text: 'Multiple choice: questions right out of questions asked. Free response: points earned out of points possible, on the questions you scored.' })))
      if (res.mcq.n) {
        var unitRows = Object.keys(res.byUnit).sort().map(function (u) { var e = res.byUnit[u]; return { label: 'Unit ' + u, sub: unitName(u), frac: e.c / e.n, text: e.c + ' / ' + e.n, note: UI.pct(e.c / e.n) } })
        var skillRows = Object.keys(res.bySkill).map(function (k) { var e = res.bySkill[k]; return { label: Engine.SKILLS[k] || k, frac: e.c / e.n, text: e.c + ' / ' + e.n, note: UI.pct(e.c / e.n) } })
        var diffRows = Object.keys(res.byDiff).sort().map(function (k) { var e = res.byDiff[k]; return { label: DIFF[k] || k, frac: e.c / e.n, text: e.c + ' / ' + e.n, note: UI.pct(e.c / e.n) } })
        brk.appendChild(h('div', { class: 'grid grid-2' },
          h('div', { class: 'card' }, h('h3', { style: { 'margin-bottom': '8px' }, text: 'Multiple choice by unit' }), App.unitBars(unitRows)),
          h('div', { class: 'card' }, h('h3', { style: { 'margin-bottom': '8px' }, text: 'By question type' }), App.unitBars(skillRows), h('h3', { style: { margin: '16px 0 8px' }, text: 'By difficulty' }), App.unitBars(diffRows))))
      }
      if (topicRows.length) {
        var topicUnits = B.units.map(function (u) { return { u: u, rows: topicRows.filter(function (r) { return B.topic[r.id] && B.topic[r.id].unit === u.unit }) } }).filter(function (x) { return x.rows.length })
        brk.appendChild(h('div', { class: 'grid grid-2', style: { 'margin-top': '14px' } }, topicUnits.map(function (x) {
          return h('div', { class: 'card' }, h('h3', { style: { 'margin-bottom': '8px' }, text: 'By topic · Unit ' + x.u.unit }), App.unitBars(x.rows.map(topicBar)))
        })))
      }
      page.appendChild(brk)
    }

    // what to work on: the topics that cost points in this test, most points lost first, then weak topics from earlier tests
    var lostBy = {}
    topicRows.forEach(function (r) { var mc = r.n - r.c, fr = r.fm - r.fp; if (mc > 0 || fr > 0) lostBy[r.id] = { mc: mc, fr: fr, row: r } })
    var nowWeak = an.topics.filter(function (t) { return lostBy[t.id] }).sort(function (a, b) { var x = lostBy[a.id], y = lostBy[b.id]; return (y.mc + y.fr) - (x.mc + x.fr) || b.priority - a.priority })
    var oldWeak = an.weak.filter(function (t) { return !lostBy[t.id] })
    var weak = nowWeak.concat(oldWeak)
    if (weak.length) {
      var weakShown = 8, weakUl = h('ul', { class: 'weak-list' })
      var weakMore = weak.length > weakShown ? UI.btn('Show all ' + weak.length, { cls: 'btn-sm', onclick: function () { weakShown = weak.length; drawWeak(); weakMore.hidden = true } }) : null
      var weakItem = function (t) {
        var lost = lostBy[t.id], why = []
        if (lost && lost.mc > 0) why.push('Missed ' + lost.mc + ' of ' + plural(lost.row.n, 'multiple-choice question', 'multiple-choice questions') + ' here')
        if (lost && lost.fr > 0) why.push((why.length ? 'lost ' : 'Lost ') + lost.fr + ' of ' + plural(lost.row.fm, 'free-response point', 'free-response points'))
        if (!why.length) why.push(t.a ? 'Still shaky from earlier tests (' + t.c + ' of ' + t.a + ' right overall)' : 'Still shaky from earlier free response (' + t.fc + ' of ' + t.fa + ' points)')
        return h('li', { class: 'weak' },
          h('div', null, h('span', { class: 'tid', text: t.id }), h('b', { text: t.name }), ' ', App.levelChip(t.level)),
          h('div', { class: 'why', text: why.join('; ') + '.' }),
          h('div', { class: 'acts' }, B.notes[t.id] ? UI.btn('Review card', { cls: 'btn-sm', icon: 'book', onclick: function () { App.openNote(t.id) } }) : null,
            UI.btn('Practice', { cls: 'btn-sm', icon: 'target', onclick: function () { App.start(App.topicConfig(t.id)) } })))
      }
      var drawWeak = function () { UI.clear(weakUl); weak.slice(0, weakShown).forEach(function (t) { weakUl.appendChild(weakItem(t)) }) }
      drawWeak()
      var weakHint = nowWeak.length ? 'Topics that cost you points in this test come first, the most points lost first' + (oldWeak.length ? ', then weak topics from earlier tests.' : '.') : 'These topics are still weak from earlier tests, the weakest first.'
      page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-weak' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-weak', text: 'What to work on' }), h('p', { text: weakHint })),
        weakUl, weakMore ? h('div', { style: { 'margin-top': '10px' } }, weakMore) : null))
    }

    // follow-up quizzes
    page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-next2' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-next2', text: 'Your next quizzes' }), h('p', { text: 'Built from these results. Each one branches into the topics your weak spots depend on.' })),
      h('div', { class: 'grid grid-cards' }, rec.quizzes.map(function (q, i) { return App.quizCard(q, i === 0 && q.key === 'fix') }))))

    // takeaways from the missed questions
    var seenTake = {}, takes = []
    s.items.forEach(function (it, i) { var q = Engine.question(it); if (!res.per[i].ok && q.takeaway && !seenTake[q.takeaway]) { seenTake[q.takeaway] = 1; takes.push({ topic: it.topic, text: q.takeaway }) } })
    if (takes.length) {
      var shown = 8, ul = h('ul', { class: 'list' })
      var more = takes.length > shown ? UI.btn('Show all ' + takes.length, { cls: 'btn-sm', onclick: function () { shown = takes.length; drawTakes(); more.hidden = true } }) : null
      var drawTakes = function () { UI.clear(ul); takes.slice(0, shown).forEach(function (t) { ul.appendChild(h('li', null, h('span', { class: 'chip', text: t.topic }), h('span', { class: 'grow ex-text', rich: t.text }))) }) }
      drawTakes()
      page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-take' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-take', text: 'Remember these' }), h('p', { text: 'The one-line lesson from each question you missed.' })), ul, more ? h('div', { style: { 'margin-top': '10px' } }, more) : null))
    }

    // free response
    if (s.frqs.length) {
      page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-frq' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-frq', text: 'Free response' }),
        UI.btn(res.frq.scored < res.frq.n ? 'Score free response' : 'Open scoring and model answers', { kind: res.frq.scored < res.frq.n ? 'primary' : '', icon: 'edit', onclick: function () { App.S.arg = { scoring: true }; App.rerender() } })),
        h('ul', { class: 'list' }, s.frqs.map(function (id, i) {
          var f = B.frq[id], fr = res.frq.per[id]
          var byPart = Object.keys(fr.parts).map(function (l) { return l + ' ' + fr.parts[l].pts + '/' + fr.parts[l].max }).join(' · ')
          return h('li', null, h('div', { class: 'grow' }, h('div', { class: 'title', text: 'Free response ' + (i + 1) + ' · ' + f.title }),
            h('div', { class: 'fine', text: App.frqUnitLabel(f) + ' · ' + f.type + (fr.scored && fr.pts === fr.max ? ' · full marks' : '') }),
            fr.scored ? h('div', { class: 'fine', text: 'Points by part: ' + byPart }) : null),
            fr.scored ? h('span', { class: 'chip ' + (fr.pts / fr.max >= 0.7 ? 'chip-good' : fr.pts / fr.max >= 0.4 ? 'chip-warn' : 'chip-bad'), text: fr.pts + ' / ' + fr.max }) : h('span', { class: 'chip', text: 'Not scored' }))
        }))))
    }

    // every question
    if (res.mcq.n) {
      var counts = { all: res.mcq.n, missed: 0, blank: 0, flagged: 0, right: 0 }
      res.per.forEach(function (p, i) { if (p.ok) counts.right++; else if (p.blank) counts.blank++; else counts.missed++; if (s.flags && s.flags[i]) counts.flagged++ })
      var filter = counts.missed + counts.blank ? 'missed' : 'all', fbar = h('div', { class: 'filters', role: 'group', 'aria-label': 'Filter questions' }), listEl = h('div')
      var FILTERS = [['missed', 'Missed', counts.missed + counts.blank], ['all', 'All', counts.all], ['right', 'Correct', counts.right], ['flagged', 'Flagged', counts.flagged]]
      var drawList = function () {
        UI.clear(fbar); UI.clear(listEl)
        FILTERS.forEach(function (f) {
          if (!f[2] && f[0] !== 'all') return
          fbar.appendChild(h('button', { type: 'button', class: 'btn btn-sm' + (filter === f[0] ? ' btn-on' : ''), 'aria-pressed': filter === f[0] ? 'true' : 'false', text: f[1] + ' (' + f[2] + ')', onclick: function () { filter = f[0]; drawList() } }))
        })
        s.items.forEach(function (it, i) {
          var p = res.per[i], a = s.answers[i]
          if (filter === 'missed' && p.ok) return
          if (filter === 'right' && !p.ok) return
          if (filter === 'flagged' && !(s.flags && s.flags[i])) return
          var t = B.topic[it.topic], key = Engine.keyPos(it), body = h('div', { class: 'rev-body' }), filled = false
          var d = h('details', { class: 'rev', ontoggle: function () {
            if (!d.open || filled) return
            filled = true
            body.appendChild(App.renderQuestion({ item: it, items: s.items, index: i, answer: a, reveal: true, showMeta: true }))
            if (p.secs >= 1) body.appendChild(h('p', { class: 'fine', style: { 'margin-top': '10px' }, text: 'Time on this question: ' + UI.fmtTime(p.secs) }))
            body.appendChild(App.renderExplain({ item: it, answer: a }))
          } },
            h('summary', null, h('span', { class: 'n', text: String(i + 1) }),
              h('span', { class: 'mark ' + (p.ok ? 'ok' : p.blank || !App.chose(a) ? 'skip' : 'no'), role: 'img', 'aria-label': p.ok ? 'Correct' : p.blank ? 'Not answered' : 'Missed' }, UI.icon(p.ok ? 'check' : p.blank || !App.chose(a) ? 'more' : 'x', 14)),
              h('span', { class: 't', text: it.topic + ' ' + (t ? t.name : '') }),
              h('span', { class: 'fine num', text: p.ok ? lt(key) : (App.chose(a) ? 'You ' + lt(a) + ' · answer ' + lt(key) : 'Answer ' + lt(key)) })), body)
          listEl.appendChild(d)
        })
      }
      drawList()
      page.appendChild(h('section', { class: 'section', 'aria-labelledby': 'h-rev' }, h('div', { class: 'section-head' }, h('h2', { id: 'h-rev', text: 'Every question, explained' }), h('p', { text: 'Open a question to see why each choice is right or wrong.' })), fbar, listEl))
    }

    page.appendChild(h('div', { class: 'row', style: { 'margin-top': '28px' } }, h('a', { class: 'btn', href: '#quiz' }, UI.icon('home'), h('span', { text: 'Multiple choice' })), h('a', { class: 'btn btn-ghost', href: '#results', text: 'All results' })))
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)
  }

  function copy(text) {
    function fallback() {
      var ta = h('textarea', { rows: 10, readonly: true, 'data-autofocus': true })
      ta.value = text
      UI.dialog({ title: 'Results summary', body: h('div', { class: 'stack' }, h('p', { class: 'dlg-msg', text: 'Select the text and copy it.' }), ta) })
      setTimeout(function () { try { ta.select() } catch (e) {} }, 50)
    }
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) { fallback(); return }
      navigator.clipboard.writeText(text).then(function () { UI.toast('Summary copied. Paste it into a chat to ask for more practice on these topics.') }, fallback)
    } catch (e) { fallback() }
  }
})(window)
