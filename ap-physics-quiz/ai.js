/* Optional Claude features: a tutor for one question, a second opinion on free-response scoring, and a study plan.
   They appear only when the page has been granted the "sample" capability, and every call starts from a click.
   Whatever Claude returns is shown as plain text, never as markup. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, Engine = g.Engine, Rich = g.Rich, Store = g.Store
  var App = g.App = g.App || {}
  var LETTERS = 'ABCD'

  function plain(src) {
    return Rich.plain(String(src === undefined || src === null ? '' : src)
      .replace(/<sup>([\s\S]*?)<\/sup>/g, '^$1')
      .replace(/<sub>([\s\S]*?)<\/sub>/g, function (m, x) { return /^[\d.,+\-−]+$/.test(x) ? x : '_' + x }))
  }
  function figs(list) { return list && list.length ? ' ' + list.map(function (f) { return '[Figure: ' + (f.alt || f.type) + ']' }).join(' ') : '' }
  // Claude.ai asks each person, at their first request in a visit, whether this page may use Claude ("Give this artifact
  // access?"). "Don't allow" makes every request fail with not_granted, and closing the box makes them fail with an error
  // saying access is not confirmed. Either way it does not ask again until the whole page is reloaded (reloading the
  // page's own frame is not enough), so the messages say how to get the box back instead of "try again in a moment".
  var RELOAD = 'reload this page (in the Claude app, close it and open it again)'
  var CONSENT = 'The first time you ask, Claude.ai shows a box called “Give this artifact access?”. Choose “Allow use of Claude”. Answers count toward your own Claude usage.'
  function failText(e) {
    var code = e && e.code, msg = String((e && e.message) || '')
    if (e && e.name === 'AbortError') return 'Stopped.'
    if (code === 'not_granted') return 'Claude was not allowed to answer on this page: “Don’t allow” was chosen in the box Claude.ai shows the first time you ask. To change that, ' + RELOAD + ', ask again, and choose “Allow use of Claude”.'
    if (code === 'rate_limited') return 'Claude is busy, or your Claude usage limit has been reached (answers here count toward your own usage). Wait a while and try again.'
    if (/access|confirm|consent|permission/i.test(msg)) return 'The box asking whether this page may use Claude was closed without an answer, so Claude cannot answer during this visit. ' + RELOAD.charAt(0).toUpperCase() + RELOAD.slice(1) + ', ask again, and choose “Allow use of Claude”.'
    return 'That did not work. Try again in a minute. If the box asking to “Allow use of Claude” was closed or refused, ' + RELOAD + ' first.'
  }
  var STYLE = 'Write plain text only: no Markdown, no asterisks, no LaTeX. Write formulas like v = v0 + at, a = F_net/m and 6.67 × 10^-11. Speak to the student as "you".'
  // the class's scope, shared by every prompt (the tutor, the free-response grader and the study plan)
  var SCOPE = 'The student\'s semester final covers AP Physics 1 Unit 1 (kinematics) and Unit 2 (force and translational dynamics). For anything in Units 1 and 2, stay inside them as the student\'s class has taught them: never use or suggest banked curves or banked surfaces; work, energy, power or potential energy; torque, rotation, rolling or angular momentum; impulse, momentum or collisions. Springs are Hooke\'s law (F = kx) only, with no oscillations or periods. Center of mass is position only. Circular motion is uniform circular motion, plus the top and bottom of a vertical circle. A question that is itself about a later unit of AP Physics 1 (work and energy, linear momentum, torque and rotation, angular momentum, oscillations, fluids) may use that unit and the earlier ones, at the level of the algebra-based AP course, with no calculus.'

  function questionBlock(it, a) {
    var q = Engine.question(it), B = App.S.B, key = Engine.keyPos(it), t = B.topic[it.topic], out = []
    out.push('Topic: ' + it.topic + (t ? ' ' + t.name : ''))
    if (it.set && B.sets[it.set]) out.push('Shared information: ' + plain(B.sets[it.set].intro) + figs(B.sets[it.set].figures))
    out.push('Question: ' + plain(q.stem) + figs(q.figures) + (q.ask ? ' ' + plain(q.ask) : ''))
    if (q.multi) out.push('This is a select-all-that-apply question: every true statement must be selected.')
    it.perm.forEach(function (orig, pos) { out.push(LETTERS[pos] + '. ' + (q.cells ? q.cols.map(function (c, k) { return plain(c) + ': ' + plain(q.cells[orig][k]) }).join('; ') : plain(q.choices[orig])) + (q.choiceFigures && q.choiceFigures[orig] ? ' [Figure: ' + q.choiceFigures[orig].alt + ']' : '')) })
    out.push('Correct answer: ' + (Array.isArray(key) ? key.map(function (p) { return LETTERS[p] }).join(' and ') : LETTERS[key]))
    out.push('The student ' + (Array.isArray(a) && a.length ? 'selected ' + a.map(function (p) { return LETTERS[p] }).join(' and ') : a !== undefined && a !== null && a >= 0 ? 'chose ' + LETTERS[a] : 'did not choose an answer') + '.')
    out.push('Worked solution: ' + plain(q.solution))
    it.perm.forEach(function (orig, pos) { out.push('About choice ' + LETTERS[pos] + ': ' + plain(q.rationales[orig])) })
    return out.join('\n')
  }

  /** A short tutoring chat about one question. */
  function openAsk(it, a) {
    var sample = App.S.sample
    if (!sample) return
    var log = h('div', { class: 'chat-log', 'aria-live': 'polite' }), msgs = [], busy = false, ctl = null
    var input = h('input', { type: 'text', placeholder: 'Ask about this problem', 'aria-label': 'Your question', autocomplete: 'off', 'data-autofocus': true })
    var send = UI.btn('Ask', { kind: 'primary' })
    send.type = 'submit'
    var intro = 'You are a patient AP Physics 1 tutor helping a high-school student review one practice question for a final exam. Everything you say must be correct physics and consistent with the worked solution below. ' + SCOPE + ' ' +
      'Explain the idea instead of repeating the key, keep each reply under 170 words unless asked for more, and name the specific mistake when the student got it wrong. ' +
      'Reason from the ideas first (a free-body diagram, the sign of the acceleration, what a graph slope means) before any numbers. ' +
      'If the student asks for a similar question, write one new four-choice question on the same idea and give its answer on a final line that starts with "Answer:". ' + STYLE
    function ask(text) {
      text = String(text || '').trim()
      if (busy || !text) return
      busy = true; send.disabled = true; input.value = ''
      log.appendChild(h('div', { class: 'chat-msg me', text: text }))
      var out = h('div', { class: 'chat-msg ai', text: 'Thinking…' })
      log.appendChild(out)
      if (out.scrollIntoView) out.scrollIntoView({ block: 'nearest' })
      msgs.push({ role: 'user', content: msgs.length ? text : intro + '\n\n' + questionBlock(it, a) + '\n\nThe student asks: ' + text })
      ctl = new AbortController()
      Promise.resolve().then(function () { return sample(msgs, { cache: false, signal: ctl.signal, onText: function (p) { if (p && p.text) out.textContent = p.text } }) }).then(function (r) {
        out.textContent = (r && r.text ? r.text : 'No answer came back.') + (r && r.truncated ? ' …' : '')
        msgs.push({ role: 'assistant', content: (r && r.text) || '' })
      }, function (e) { msgs.pop(); out.textContent = failText(e) }).then(function () { busy = false; send.disabled = false; ctl = null })
    }
    var quick = ['Explain this more simply', 'Why is my answer wrong?', 'What should I review for this?', 'Give me a similar question']
    var body = h('div', { class: 'chat' },
      h('p', { class: 'fine', text: 'Claude sees this question, its solution and your answer. Its replies are generated, so check anything surprising against the worked solution. ' + CONSENT }),
      h('div', { class: 'row' }, quick.map(function (t) { return UI.btn(t, { cls: 'btn-sm', onclick: function () { ask(t) } }) })),
      log,
      h('form', { class: 'chat-form', onsubmit: function (ev) { ev.preventDefault(); ask(input.value) } }, input, send))
    UI.dialog({ title: 'Ask about this question', side: true, body: body, onclose: function () { if (ctl) ctl.abort() } })
  }

  function gradePrompt(f, text, num) {
    var out = ['You are an AP Physics 1 exam reader scoring one free-response question with its scoring guide. Score strictly, as on the real exam: award a rubric line only when the response clearly shows what that line requires. ' +
      'The student may have drawn on a pad or worked on paper. You cannot see drawings: when a rubric line needs a drawing (a free-body diagram or a sketched graph), or the response says the work is on paper, use null for those lines. ' + SCOPE + ' Do not take points away for leaving out ideas outside that scope.', '',
      'QUESTION: ' + plain(f.intro) + figs(f.figures), '']
    f.parts.forEach(function (p) {
      out.push('PART ' + p.label + ' (' + p.points + ' point' + (p.points === 1 ? '' : 's') + '): ' + plain(p.prompt) + figs(p.figures))
      p.rubric.forEach(function (r, k) { out.push('  Rubric line ' + (k + 1) + ' (' + r.pts + ' pt): ' + plain(r.criterion)) })
      out.push('  Model answer: ' + plain(p.model))
      if (p.form) out.push('  Answer form: ' + (p.form.kind === 'rank' ? 'a ranking of ' + p.form.items.join(', ') + ' from greatest to least written like "B > A = C", or one of: ' + p.form.alts.join(' | ')
        : p.form.kind === 'check' ? 'tick boxes (every one that applies) from: ' + p.form.options.join(', ') : 'choose one of: ' + p.form.options.join(', ')) + '. The student response is what they chose.')
      out.push('  Student response: """' + String((text && text[p.label]) || '').slice(0, 2500) + '"""' + (p.numeric && num && String(num[p.label] || '').trim() ? '  Final numeric answer entered: ' + String(num[p.label]).slice(0, 40) : ''))
      out.push('')
    })
    out.push('Return only JSON in exactly this shape, with one entry per part in order and one mark per rubric line in order:')
    out.push('{"parts":[{"label":"(a)","marks":[true],"comment":"one or two sentences to the student: what earned or lost each point and what a full-credit answer needs"}],"overall":"one or two sentences of advice"}')
    out.push('Each mark is true, false or null. In the comments, ' + STYLE.charAt(0).toLowerCase() + STYLE.slice(1))
    return out.join('\n')
  }
  function normalize(val, f) {
    if (typeof val === 'string') { var m = /\{[\s\S]*\}/.exec(val); try { val = m ? JSON.parse(m[0]) : null } catch (e) { val = null } }
    if (!val || !Array.isArray(val.parts)) return null
    var out = { parts: {}, overall: typeof val.overall === 'string' ? val.overall.slice(0, 600) : '' }, squash = function (x) { return String(x).replace(/\s/g, '').toLowerCase() }
    f.parts.forEach(function (p, i) {
      var hit = val.parts.filter(function (x) { return x && squash(x.label) === squash(p.label) })[0] || (val.parts.length === f.parts.length ? val.parts[i] : null)
      if (!hit) return
      out.parts[p.label] = { marks: p.rubric.map(function (r, k) { var v = Array.isArray(hit.marks) ? hit.marks[k] : null; return v === true ? true : v === false ? false : null }), comment: typeof hit.comment === 'string' ? hit.comment.slice(0, 700) : '' }
    })
    return Object.keys(out.parts).length ? out : null
  }
  function persist(s) { if (App.S.session === s) App.saveSession(0); else App.saveAttempt(s) }

  /** Shows Claude's suggested marks under each part. */
  function showGrade(s, id, boxes, onApply) {
    var f = App.S.B.frq[id], data = s.frqAi && s.frqAi[id]
    if (!data) return
    f.parts.forEach(function (p) {
      var box = boxes[p.label], d = data.parts[p.label]
      if (!box) return
      UI.clear(box)
      if (!d) { box.hidden = true; return }
      var got = 0, unsure = false
      p.rubric.forEach(function (r, k) { if (d.marks[k] === true) got += r.pts; if (d.marks[k] === null) unsure = true })
      box.hidden = false
      box.appendChild(h('div', { class: 'ai-box' },
        h('div', { class: 'who' }, UI.icon('spark', 14), 'Claude’s read: ' + got + ' of ' + p.points + (unsure ? ' (could not judge all of it)' : '')),
        h('div', { class: 'ai-text', text: d.comment || 'No comment.' }),
        h('div', { class: 'row' }, UI.btn('Use these marks', { cls: 'btn-sm', onclick: function () {
          var sc = s.frqScore[id] = s.frqScore[id] || {}
          f.parts.forEach(function (q) { if (!Array.isArray(sc[q.label])) sc[q.label] = q.rubric.map(function () { return false }) })
          d.marks.forEach(function (v, k) { if (v !== null) sc[p.label][k] = v })
          if (onApply) onApply()
        } }), h('span', { class: 'fine', text: 'A suggestion, not a ruling. The guideline decides.' }))))
    })
  }
  function grade(s, id, boxes, button, onApply) {
    var sample = App.S.sample, f = App.S.B.frq[id]
    if (!sample || !f) return
    var first = f.parts[0].label
    button.disabled = true
    Object.keys(boxes).forEach(function (k) { boxes[k].hidden = k !== first; UI.clear(boxes[k]) })
    boxes[first].appendChild(h('div', { class: 'ai-box' }, h('div', { class: 'who' }, UI.icon('spark', 14), 'Claude'), h('div', { class: 'ai-text', text: 'Reading your answers against the scoring guideline…' })))
    var prompt = gradePrompt(f, s.frqText[id], s.frqNum[id])
    Promise.resolve().then(function () { return typeof sample.json === 'function' ? sample.json(prompt) : sample(prompt).then(function (r) { return r.text }) }).then(function (val) {
      var parsed = normalize(val, f)
      if (!parsed) throw new Error('unreadable')
      s.frqAi = s.frqAi || {}
      s.frqAi[id] = parsed
      persist(s)
      showGrade(s, id, boxes, onApply)
    }).catch(function (e) {
      UI.clear(boxes[first]).appendChild(h('div', { class: 'ai-box' }, h('div', { class: 'who' }, UI.icon('spark', 14), 'Claude'), h('div', { class: 'ai-text', text: failText(e) })))
    }).then(function () { button.disabled = false })
  }

  /** Streams a study plan into `box`. */
  function coach(prompt, box, button) {
    var sample = App.S.sample
    if (!sample) return
    var out = h('div', { class: 'ai-text', text: 'Thinking about your results…' })
    UI.clear(box).appendChild(h('div', { class: 'ai-box' }, h('div', { class: 'who' }, UI.icon('spark', 14), 'Study plan from Claude'), out,
      h('p', { class: 'fine', text: 'Generated from the results above. Treat it as advice and check it against the review cards.' })))
    box.hidden = false
    button.disabled = true
    Promise.resolve().then(function () { return sample(prompt + '\n\n' + STYLE, { onText: function (p) { if (p && p.text) out.textContent = p.text } }) })
      .then(function (r) { out.textContent = (r && r.text) || 'No answer came back.' }, function (e) { out.textContent = failText(e) })
      .then(function () { button.disabled = false })
  }

  App.AI = { openAsk: openAsk, grade: grade, showGrade: showGrade, coach: coach, plain: plain, SCOPE: SCOPE, failText: failText, CONSENT: CONSENT }
})(window)
