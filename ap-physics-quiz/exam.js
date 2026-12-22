/* The test in progress: instructions, the multiple-choice runner, the answer review, the free-response section and
   self-scoring. Also the shared question, explanation and scoring-card renderers used by the results screen. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, Engine = g.Engine, Fig = g.Fig, Store = g.Store, Rich = g.Rich
  var App = g.App = g.App || {}
  App.views = App.views || {}
  var LETTERS = 'ABCD'
  function S() { return App.S }

  // ---------- shared renderers ----------
  /** The first and last index of the run of questions that share this question's stimulus, or null when it stands alone. */
  function setRange(items, i) {
    var id = items[i] && items[i].set, a = i, b = i
    if (!id) return null
    while (a > 0 && items[a - 1].set === id) a--
    while (b < items.length - 1 && items[b + 1].set === id) b++
    return a === b ? null : [a, b]
  }
  function given(a) { return a !== undefined && a !== null && !(Array.isArray(a) && !a.length) }
  function chose(a) { return given(a) && (Array.isArray(a) || a >= 0) } // -1 means "show me the answer"
  function picked(a, pos) { return Array.isArray(a) ? a.indexOf(pos) >= 0 : a === pos }
  function letters(list) { var l = list.map(function (p) { return LETTERS[p] }); return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] }
  App.letters = letters
  App.given = given
  App.chose = chose

  /** One multiple-choice question. o: { item, items, index, total?, answer, reveal, elim, flagged, showMeta, onPick, onElim, onFlag } */
  App.renderQuestion = function (o) {
    var it = o.item, q = Engine.question(it), B = S().B, wrap = h('div', { class: 'q' }), key = Engine.keyPos(it), multi = !!q.multi
    function isKey(pos) { return multi ? key.indexOf(pos) >= 0 : pos === key }
    if (it.set && B.sets[it.set]) {
      var st = B.sets[it.set], range = o.items ? setRange(o.items, o.index) : null
      wrap.appendChild(h('div', { class: 'stim' },
        h('div', { class: 'stim-label', text: range ? 'Questions ' + (range[0] + 1) + '–' + (range[1] + 1) + ' refer to the following' : 'This question refers to the following' }),
        h('div', { class: 'read', rich: st.intro }),
        st.figures && st.figures.length ? Fig.renderAll(st.figures) : null))
    }
    var topic = B.topic[it.topic]
    wrap.appendChild(h('div', { class: 'q-head' },
      h('h2', { class: 'q-num', text: 'Question ' + (o.index + 1) + (o.total ? ' of ' + o.total : '') }),
      o.showMeta && topic ? h('span', { class: 'chip chip-wrap', text: topic.id + ' ' + topic.name }) : null,
      o.showMeta && it.gen ? h('span', { class: 'chip chip-accent', title: 'This question is generated with new numbers each time', text: 'new numbers' }) : null,
      o.showMeta && q.trap ? h('span', { class: 'chip chip-warn', title: 'This question tests a common misconception', text: 'trick question' }) : null,
      h('span', { class: 'spacer' }),
      o.onFlag ? UI.btn(o.flagged ? 'Flagged' : 'Flag', { icon: 'flag', cls: 'btn-sm' + (o.flagged ? ' btn-on' : ''), title: 'Mark this question to come back to (F)', onclick: o.onFlag }) : null))
    wrap.appendChild(h('div', { class: 'read q-stem', rich: q.stem }))
    if (q.figures && q.figures.length) wrap.appendChild(Fig.renderAll(q.figures))
    if (q.ask) wrap.appendChild(h('div', { class: 'read q-ask', rich: q.ask }))
    if (multi) wrap.appendChild(h('p', { class: 'multi-hint' }, UI.icon('list', 15), h('span', { text: 'Select every choice that is correct. There can be more than one.' })))
    var hasFigs = !!(q.choiceFigures && q.choiceFigures.length), cols = q.cols && q.cells
    var list = h('div', { class: 'choices' + (hasFigs ? ' with-figs' : '') + (q.grid ? ' fig-grid' : '') + (cols ? ' with-cells' : '') + (multi ? ' multi' : ''), role: 'group', 'aria-label': multi ? 'Answer choices, select all that apply' : 'Answer choices' })
    if (cols) list.appendChild(h('div', { class: 'cells-head', 'aria-hidden': 'true' }, h('span', { class: 'letter-pad' }), h('span', { class: 'cells', style: { '--nc': q.cols.length } }, q.cols.map(function (c) { return h('span', { class: 'cell', rich: c }) }))))
    it.perm.forEach(function (orig, pos) {
      var mine = picked(o.answer, pos), right = o.reveal && isKey(pos), wrong = o.reveal && mine && !isKey(pos), out = !o.reveal && o.elim && o.elim[pos]
      var tag = right ? h('span', { class: 'choice-tag' }, UI.icon('check', 15), multi ? (mine ? 'Selected, correct' : 'Should be selected') : mine ? 'Your answer, correct' : 'Correct answer')
        : wrong ? h('span', { class: 'choice-tag' }, UI.icon('x', 15), multi ? 'Selected, but false' : 'Your answer') : null
      var body = cols ? h('span', { class: 'cells', style: { '--nc': q.cols.length } }, q.cells[orig].map(function (c, k) { return h('span', { class: 'cell' }, h('span', { class: 'cl', text: Rich.plain(q.cols[k]) }), h('span', { rich: c })) }))
        : q.choices[orig] ? h('span', { class: 'choice-text read', rich: q.choices[orig] }) : null
      var b = h('button', { type: 'button', class: 'choice' + (multi ? ' choice-multi' : '') + (right ? ' is-right' : '') + (wrong ? ' is-wrong' : '') + (out ? ' elim' : ''), 'data-pos': pos, 'aria-pressed': mine ? 'true' : 'false',
        disabled: o.reveal || !o.onPick, onclick: function () { if (o.onPick) o.onPick(pos) } },
        h('span', { class: 'letter', text: LETTERS[pos] }),
        h('span', { class: 'choice-body' }, body,
          hasFigs && q.choiceFigures[orig] ? Fig.render(q.choiceFigures[orig], { compact: true }) : null, tag))
      list.appendChild(h('div', { class: 'choice-row' }, b,
        o.onElim && !o.reveal ? h('button', { type: 'button', class: 'elim-btn', 'aria-pressed': out ? 'true' : 'false', 'aria-label': (out ? 'Restore choice ' : 'Cross out choice ') + LETTERS[pos], title: 'Cross out', onclick: function () { o.onElim(pos) } }, UI.icon('strike', 17)) : null))
    })
    wrap.appendChild(list)
    return wrap
  }

  /** The new answer after pressing a choice: a select-all question toggles it in a sorted list, others select or deselect it. */
  App.togglePick = function (item, cur, pos) {
    if (Engine.isMulti(item)) {
      var a = Array.isArray(cur) ? cur.slice() : [], k = a.indexOf(pos)
      if (k >= 0) a.splice(k, 1); else a.push(pos)
      a.sort()
      return a.length ? a : undefined
    }
    return cur === pos ? undefined : pos
  }

  /** The diagrams for an explanation: a sketch of what is happening and a free-body diagram, where they help. A generated
      question keeps them out of saved tests (they would make every save bigger), so they are drawn again from its
      generator and seed, and used only when that gives the same question. */
  function explainFigs(it, q) {
    if (q.explainFigures) return q.explainFigures
    if (it.gen && g.Gen) { try { var r = g.Gen.make(it.gen, it.seed); if (r && r.stem === q.stem && r.explainFigures) return r.explainFigures } catch (e) {} }
    return null
  }
  function pictureBlock(it, q) {
    var figs = explainFigs(it, q)
    if (!figs || !figs.length) return null
    var d = h('div', { class: 'ex-figs' })
    figs.forEach(function (f) { d.appendChild(Fig.render(f)) })
    return h('div', { class: 'ex-block ex-picture' }, h('h4', null, UI.icon('eye', 15), 'Picture it'), d)
  }
  App.explainFigs = explainFigs

  /** Why each choice is right or wrong. o: { item, answer } */
  App.renderExplain = function (o) {
    if (Engine.isMulti(o.item)) return explainMulti(o)
    var it = o.item, q = Engine.question(it), B = S().B, key = Engine.keyPos(it), a = o.answer, ok = a === key, topic = B.topic[it.topic]
    function why(pos) { return q.rationales[it.perm[pos]] || '' }
    function block(cls, icon, title, body) { return h('div', { class: 'ex-block ' + cls }, h('h4', null, icon ? UI.icon(icon, 15) : null, title), body) }
    var box = h('div', { class: 'explain' })
    box.appendChild(h('div', { class: 'verdict ' + (ok ? 'good' : chose(a) ? 'bad' : 'skip'), role: 'status' },
      h('span', { class: 'mark ' + (ok ? 'ok' : chose(a) ? 'no' : 'skip') }, UI.icon(ok ? 'check' : chose(a) ? 'x' : 'more', 14)),
      ok ? 'Correct' : chose(a) ? 'Not quite. You chose ' + LETTERS[a] + '; the answer is ' + LETTERS[key] + '.' : 'Not answered. The answer is ' + LETTERS[key] + '.'))
    if (chose(a) && !ok) box.appendChild(block('bad', 'x', 'Why ' + LETTERS[a] + ' is not right', h('div', { class: 'ex-text', rich: why(a) })))
    box.appendChild(block('good', 'check', 'Why ' + LETTERS[key] + ' is right', h('div', { class: 'ex-text', rich: why(key).replace(/^\s*Correct\.\s*/i, '') })))
    var pic = pictureBlock(it, q)
    if (pic) box.appendChild(pic)
    box.appendChild(block('', 'edit', 'Work it through', h('div', { class: 'ex-text', rich: q.solution })))
    var rest = it.perm.map(function (x, pos) { return pos }).filter(function (pos) { return pos !== key && pos !== a })
    if (rest.length) {
      box.appendChild(block('', 'list', rest.length === 3 ? 'Why the other choices are wrong' : 'The other wrong choices', h('div', { class: 'ex-choices' }, rest.map(function (pos) {
        var txt = q.choices[it.perm[pos]]
        return h('div', { class: 'ex-choice' }, h('span', { class: 'letter', text: LETTERS[pos] }), h('div', { class: 'ex-text' }, txt ? h('div', { class: 'ch', rich: txt }) : null, h('div', { rich: why(pos) })))
      }))))
    }
    if (q.takeaway) box.appendChild(block('key', 'bulb', 'Remember', h('div', { class: 'ex-text', rich: q.takeaway })))
    box.appendChild(h('div', { class: 'row' },
      topic && B.notes[it.topic] ? UI.btn('Review card: ' + topic.id + ' ' + topic.name, { icon: 'book', cls: 'btn-sm', onclick: function () { App.openNote(it.topic) } }) : null,
      UI.btn('Ask Claude about this', { icon: 'spark', cls: 'btn-sm ai-only', onclick: function () { App.AI.openAsk(it, a) } })))
    return box
  }

  function explainTail(box, it, q, a) {
    var B = S().B, topic = B.topic[it.topic]
    if (q.takeaway) box.appendChild(h('div', { class: 'ex-block key' }, h('h4', null, UI.icon('bulb', 15), 'Remember'), h('div', { class: 'ex-text', rich: q.takeaway })))
    box.appendChild(h('div', { class: 'row' },
      topic && B.notes[it.topic] ? UI.btn('Review card: ' + topic.id + ' ' + topic.name, { icon: 'book', cls: 'btn-sm', onclick: function () { App.openNote(it.topic) } }) : null,
      UI.btn('Ask Claude about this', { icon: 'spark', cls: 'btn-sm ai-only', onclick: function () { App.AI.openAsk(it, a) } })))
  }
  /** A select-all-that-apply question: whether each statement is true, and why. */
  function explainMulti(o) {
    var it = o.item, q = Engine.question(it), key = Engine.keyPos(it), a = Array.isArray(o.answer) ? o.answer : [], ok = Engine.isRight(it, a), any = chose(o.answer)
    var box = h('div', { class: 'explain' })
    box.appendChild(h('div', { class: 'verdict ' + (ok ? 'good' : any ? 'bad' : 'skip'), role: 'status' },
      h('span', { class: 'mark ' + (ok ? 'ok' : any ? 'no' : 'skip') }, UI.icon(ok ? 'check' : any ? 'x' : 'more', 14)),
      ok ? 'Correct. ' + letters(key) + (key.length === 1 ? ' is' : ' are') + ' the true statement' + (key.length === 1 ? '.' : 's.')
        : any ? 'Not quite. You selected ' + letters(a.slice().sort()) + '; the answer is ' + letters(key) + '.' : 'Not answered. The answer is ' + letters(key) + '.'))
    if (q.why) box.appendChild(h('div', { class: 'ex-block good' }, h('h4', null, UI.icon('check', 15), 'The idea behind it'), h('div', { class: 'ex-text', rich: q.why })))
    box.appendChild(h('div', { class: 'ex-block' }, h('h4', null, UI.icon('list', 15), 'Each statement'), h('div', { class: 'ex-choices' }, it.perm.map(function (orig, pos) {
      var tru = key.indexOf(pos) >= 0, sel = a.indexOf(pos) >= 0, miss = tru !== sel
      return h('div', { class: 'ex-choice' + (miss ? ' ex-miss' : '') }, h('span', { class: 'letter', text: LETTERS[pos] }),
        h('div', { class: 'ex-text' }, h('div', { class: 'ch', rich: q.choices[orig] }),
          h('div', { class: 'tf' }, h('span', { class: 'chip ' + (tru ? 'chip-good' : 'chip-bad'), text: tru ? 'True' : 'False' }), any ? h('span', { class: 'fine', text: miss ? (tru ? 'You did not select it' : 'You selected it') : (sel ? 'You selected it' : 'You left it out') }) : null),
          h('div', { rich: q.rationales[orig] || '' })))
    }))))
    var pic = pictureBlock(it, q)
    if (pic) box.appendChild(pic)
    box.appendChild(h('div', { class: 'ex-block' }, h('h4', null, UI.icon('edit', 15), 'Work it through'), h('div', { class: 'ex-text', rich: q.solution })))
    explainTail(box, it, q, o.answer)
    return box
  }

  /** Reads a typed number such as "4.60", "-460 kJ", "1.08e-3" or "1.08 × 10^-3". */
  function parseNum(str) {
    var t = String(str === undefined || str === null ? '' : str).trim().replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, '')
    var m = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:(?:[x×*·]10\^?|e)([+-]?\d+))?/i.exec(t)
    if (!m) return null
    var v = parseFloat(m[1])
    if (m[2] !== undefined) v *= Math.pow(10, parseInt(m[2], 10))
    return isFinite(v) ? v : null
  }
  App.parseNum = parseNum
  /** 'ok' | 'sign' (right size, wrong sign) | 'no' | null (nothing typed) */
  function numCheck(num, typed) {
    var v = parseNum(typed)
    if (v === null) return null
    var tol = num.tol * Math.abs(num.value) + 1e-12
    if (Math.abs(v - num.value) <= tol) return 'ok'
    if (num.value !== 0 && Math.abs(-v - num.value) <= tol) return 'sign'
    return 'no'
  }
  function frqHasText(s, id) {
    var t = s.frqText[id] || {}, n = s.frqNum[id] || {}, f = S().B.frq[id], pads = s.frqPads || {}
    var drew = !!f && f.parts.some(function (p) { return (p.pads || []).some(function (pd) { return pads[pd.id] && pads[pd.id].length }) })
    return drew || Object.keys(t).some(function (k) { return String(t[k]).trim() }) || Object.keys(n).some(function (k) { return String(n[k]).trim() })
  }
  App.frqHasText = frqHasText
  function frqHead(f, n, total) {
    return h('div', { class: 'q-head' }, h('h2', { class: 'q-num', text: 'Free response ' + n + (total ? ' of ' + total : '') }),
      h('span', { class: 'chip', text: f.type + ' · ' + f.points + ' points' }), h('span', { class: 'chip', text: App.frqUnitLabel(f) }))
  }
  App.frqUnitLabel = function (f) { var us = f.topics.map(function (t) { return t.split('.')[0] }).filter(function (u, i, a) { return a.indexOf(u) === i }).sort(); return us.length > 1 ? 'Units ' + us.join(' and ') : 'Unit ' + us[0] }
  // ---------- drawing pads (free-body diagrams and sketched graphs) ----------
  var PAD_W = 320, PAD_H = 210, SVGNS = 'http://www.w3.org/2000/svg'
  function svgEl(name, attrs, parent) { var e = document.createElementNS(SVGNS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e }
  function arrow(parent, x1, y1, x2, y2) {
    var a = Math.atan2(y2 - y1, x2 - x1), hd = 8, bx = x2 - hd * Math.cos(a), by = y2 - hd * Math.sin(a), px = 4 * Math.sin(a), py = -4 * Math.cos(a)
    svgEl('line', { x1: x1, y1: y1, x2: bx, y2: by, class: 'pad-axis' }, parent)
    svgEl('polygon', { points: x2 + ',' + y2 + ' ' + (bx + px) + ',' + (by + py) + ' ' + (bx - px) + ',' + (by - py), class: 'pad-axis-head' }, parent)
  }
  /** One drawing pad. pad: {id, kind:'dot'|'grid'|'axes', cap, xl, yl}. 'grid' is square graph paper with heavier centre lines, as on a
      printed test's free-body-diagram grids. strokes: [["x,y", …], …]. onChange(strokes) is called after each stroke; null makes it read-only. */
  App.renderPad = function (pad, strokes, onChange) {
    strokes = strokes || []
    var svg = svgEl('svg', { class: 'pad' + (onChange ? '' : ' pad-ro'), viewBox: '0 0 ' + PAD_W + ' ' + PAD_H, role: 'img', 'aria-label': (onChange ? 'Drawing pad: ' : 'Your drawing: ') + pad.cap })
    if (pad.kind === 'dot') svgEl('circle', { cx: 160, cy: 105, r: 6, class: 'pad-dot' }, svg)
    else if (pad.kind === 'grid') {
      for (var gi = 0; gi <= 12; gi++) {
        var gp = 7 + gi * 16, mid = gi === 6
        svgEl('line', { x1: 64, y1: gp, x2: 256, y2: gp, class: mid ? 'pad-axis' : 'pad-grid' }, svg)
        svgEl('line', { x1: 64 + gi * 16, y1: 7, x2: 64 + gi * 16, y2: 199, class: mid ? 'pad-axis' : 'pad-grid' }, svg)
      }
      svgEl('circle', { cx: 160, cy: 103, r: 4, class: 'pad-dot' }, svg)
    }
    else {
      arrow(svg, 38, 180, 38, 16); arrow(svg, 38, 180, 306, 180)
      var yl = svgEl('text', { x: 46, y: 20, class: 'pad-label' }, svg); yl.textContent = pad.yl || ''
      var xl = svgEl('text', { x: 300, y: 198, 'text-anchor': 'end', class: 'pad-label' }, svg); xl.textContent = pad.xl || ''
    }
    var ink = svgEl('g', { class: 'pad-ink' }, svg)
    function draw() { while (ink.firstChild) ink.removeChild(ink.firstChild); strokes.forEach(function (p) { svgEl('polyline', { points: p.join(' ') }, ink) }) }
    draw()
    var clear = null
    if (onChange) {
      var cur = null
      var pt = function (e) { var r = svg.getBoundingClientRect(); return Math.round((e.clientX - r.left) / r.width * PAD_W) + ',' + Math.round((e.clientY - r.top) / r.height * PAD_H) }
      svg.addEventListener('pointerdown', function (e) { cur = [pt(e)]; strokes.push(cur); try { svg.setPointerCapture(e.pointerId) } catch (x) {} e.preventDefault() })
      svg.addEventListener('pointermove', function (e) { if (cur) { var p = pt(e); if (p !== cur[cur.length - 1]) { cur.push(p); draw() } } })
      var end = function () { if (cur) { cur = null; onChange(strokes) } }
      svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end)
      clear = UI.btn('Clear', { kind: 'ghost', cls: 'btn-sm', onclick: function () { strokes.length = 0; draw(); onChange(strokes) } })
      var undo = UI.btn('Undo', { kind: 'ghost', cls: 'btn-sm', onclick: function () { strokes.pop(); draw(); onChange(strokes) } })
    }
    return h('figure', { class: 'pad-fig' }, svg, h('figcaption', null, h('span', { rich: pad.cap }), onChange ? h('span', { class: 'pad-acts' }, undo, clear) : null))
  }
  /** An answer form for a free-response part, in place of the text box: the printed test's tick boxes, agree or disagree
      blanks, or a Greatest-to-Least ranking table with "Or" alternatives. The choice is kept as plain text in the part's
      answer (for example "Gravity", "Disagree", "B > A = C" or "All zero"), so saving, reviewing and Claude's checking
      read it like a typed answer. form: { kind: 'check'|'pick', options } or { kind: 'rank', items, alts }. */
  App.renderForm = function (form, value, label, onChange) {
    value = String(value || '')
    var name = 'fm' + Math.random().toString(36).slice(2, 9)
    if (form.kind === 'check' || form.kind === 'pick') {
      var picked = value ? value.split(/\s*,\s*/) : []
      var inputs = form.options.map(function (op) {
        var inp = h('input', { type: form.kind === 'check' ? 'checkbox' : 'radio', name: name, value: op, onchange: function () {
          onChange(inputs.filter(function (x) { return x.checked }).map(function (x) { return x.value }).join(', '))
        } })
        inp.checked = picked.indexOf(op) >= 0
        return inp
      })
      return h('fieldset', { class: 'fm fm-' + form.kind },
        h('legend', { class: 'fine', text: form.kind === 'check' ? 'Tick every one that applies' : 'Choose one' }),
        h('div', { class: 'fm-opts' }, inputs.map(function (inp, i) { return h('label', { class: 'fm-opt' }, inp, h('span', { text: form.options[i] })) })))
    }
    // rank: one box per position, Greatest to Least; equal items share a box ("A = C"); or one of the alternatives
    var alt = form.alts.indexOf(value) >= 0 ? value : ''
    var parts = alt ? [] : value.split(/\s*>\s*/).filter(Boolean)
    var boxes = form.items.map(function (x, i) {
      var inp = h('input', { type: 'text', class: 'fm-box', maxlength: 9, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
        'aria-label': 'Rank position ' + (i + 1) + (i === 0 ? ', greatest' : i === form.items.length - 1 ? ', least' : ''),
        oninput: function () { if (altBtns.some(function (b) { return b.getAttribute('aria-pressed') === 'true' })) setAlt(''); emit() } })
      inp.value = parts[i] || ''
      return inp
    })
    function clean(v) { return String(v).toUpperCase().replace(/[^A-Z=]/g, '').replace(/=+/g, ' = ').replace(/^ = | = $/g, '') }
    function emit() { var a = altBtns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true' })[0]; onChange(a ? a.dataset.alt : boxes.map(function (b) { return clean(b.value) }).filter(Boolean).join(' > ')) }
    function setAlt(v) { altBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.alt === v)) }); if (v) boxes.forEach(function (b) { b.value = '' }) }
    var altBtns = form.alts.map(function (a) {
      var b = h('button', { type: 'button', class: 'fm-alt', 'aria-pressed': String(a === alt), text: a, onclick: function () { setAlt(b.getAttribute('aria-pressed') === 'true' ? '' : a); emit() } })
      b.dataset.alt = a
      return b
    })
    var n = form.items.length
    return h('fieldset', { class: 'fm fm-rank' },
      h('legend', { class: 'fine', text: 'Rank ' + form.items.join(', ') + ' from greatest to least. Put equal ones in one box, like A = C. Or choose one of the boxes after “Or”.' }),
      h('div', { class: 'fm-rank-row' },
        h('div', { class: 'fm-table', role: 'group', 'aria-label': 'Ranking, greatest to least' },
          h('div', { class: 'fm-cells', style: { 'grid-template-columns': 'repeat(' + n + ', minmax(0, 1fr))' } }, boxes),
          h('div', { class: 'fm-cells fm-scale', style: { 'grid-template-columns': 'repeat(' + n + ', minmax(0, 1fr))' } }, form.items.map(function (x, i) {
            return h('span', { text: i === 0 ? 'Greatest' : i === n - 1 ? 'Least' : '→' })
          }))),
        h('span', { class: 'fm-or', text: 'Or' }),
        h('div', { class: 'fm-alts', role: 'group', 'aria-label': 'Or choose one' }, altBtns)))
  }
  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(520, Math.max(96, ta.scrollHeight + 2)) + 'px' }

  /** A free-response question with answer boxes. o: { frq, n, total, text, num, pads, onText(label, v), onNum(label, v), onPad(id, strokes) } */
  App.renderFrq = function (o) {
    var f = o.frq, wrap = h('div', { class: 'q' })
    wrap.appendChild(frqHead(f, o.n, o.total))
    wrap.appendChild(h('div', { class: 'read', rich: f.intro }))
    if (f.figures && f.figures.length) wrap.appendChild(Fig.renderAll(f.figures))
    f.parts.forEach(function (p) {
      var id = 'ans-' + f.id + '-' + p.label.replace(/[^a-z0-9]/gi, '')
      var ta = h('textarea', { id: id, rows: 4, 'aria-label': 'Your answer to part ' + p.label, placeholder: 'Type your answer and your reasoning. If the part asks for a drawing, sketch it on paper and describe it here.',
        oninput: function () { autosize(ta); o.onText(p.label, ta.value) } })
      ta.value = (o.text && o.text[p.label]) || ''
      var numRow = null
      if (p.numeric) {
        var inp = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Final numeric answer to part ' + p.label, placeholder: 'e.g. 4.60 or 1.2e-3', oninput: function () { o.onNum(p.label, inp.value) } })
        inp.value = (o.num && o.num[p.label]) || ''
        numRow = h('div', { class: 'frq-num' }, h('span', { text: 'Final answer' }), inp, p.numeric.unit ? h('span', { class: 'read', rich: p.numeric.unit }) : null)
      }
      wrap.appendChild(h('section', { class: 'frq-part' },
        h('div', { class: 'frq-part-head' }, h('span', { class: 'frq-label', text: p.label }), h('span', { class: 'chip', text: p.points + (p.points === 1 ? ' point' : ' points') })),
        h('div', { class: 'read', rich: p.prompt }),
        p.figures && p.figures.length ? Fig.renderAll(p.figures) : null,
        p.pads && p.pads.length ? h('div', { class: 'pads' }, p.pads.map(function (pd) { return App.renderPad(pd, ((o.pads || {})[pd.id] || []).slice(), o.onPad ? function (st) { o.onPad(pd.id, st) } : null) })) : null,
        h('div', { class: 'frq-answer' }, p.form ? App.renderForm(p.form, (o.text && o.text[p.label]) || '', p.label, function (v) { o.onText(p.label, v) }) : ta, numRow)))
      if (!p.form) setTimeout(function () { autosize(ta) }, 0)
    })
    return wrap
  }

  /** A scoring card for one free-response question. o: { session, id, n, onChange() } */
  App.renderFrqScore = function (o) {
    var s = o.session, f = S().B.frq[o.id], text = s.frqText[o.id] || {}, num = s.frqNum[o.id] || {}
    var chip = h('span', { class: 'chip' }), card = h('section', { class: 'card frq-score', 'aria-label': 'Scoring for free response ' + o.n }), boxes = [], partChips = []
    function included() { return !!s.frqScore[o.id] }
    function include(on) {
      if (on) { var sc = s.frqScore[o.id] = s.frqScore[o.id] || {}; f.parts.forEach(function (p) { if (!Array.isArray(sc[p.label])) sc[p.label] = p.rubric.map(function () { return false }) }) }
      else delete s.frqScore[o.id]
    }
    function partPts(p) { var sc = s.frqScore[o.id], t = 0; if (sc) p.rubric.forEach(function (r, k) { if (sc[p.label] && sc[p.label][k]) t += r.pts }); return t }
    function total() { var t = 0; f.parts.forEach(function (p) { t += partPts(p) }); return t }
    function sync() {
      var on = included()
      chip.className = 'chip ' + (on ? 'chip-accent' : '')
      chip.textContent = on ? total() + ' / ' + f.points + ' points' : 'Left out of your score'
      boxes.forEach(function (b) { b.cb.disabled = !on; b.cb.checked = on && !!(s.frqScore[o.id][b.label] || [])[b.k] })
      partChips.forEach(function (c) {
        c.el.className = 'chip' + (on ? ' chip-accent' : '')
        c.el.textContent = on ? partPts(c.p) + ' / ' + c.p.points + (c.p.points === 1 ? ' point' : ' points') : c.p.points + (c.p.points === 1 ? ' point' : ' points')
      })
      segOn.setAttribute('aria-checked', on ? 'true' : 'false'); segOff.setAttribute('aria-checked', on ? 'false' : 'true')
    }
    function changed() { sync(); if (o.onChange) o.onChange() }
    var segOn = h('button', { type: 'button', class: 'seg-b', role: 'radio', text: 'Score it', onclick: function () { include(true); changed() } })
    var segOff = h('button', { type: 'button', class: 'seg-b', role: 'radio', text: 'Leave it out', onclick: function () { include(false); changed() } })
    card.appendChild(h('div', { class: 'row' }, h('h3', { style: { flex: '1 1 240px' }, text: 'Free response ' + o.n + ' · ' + f.title }), chip))
    card.appendChild(h('div', { class: 'row', style: { 'margin-top': '10px' } }, h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Count this question' }, segOn, segOff),
      UI.btn('Check my answers with Claude', { icon: 'spark', cls: 'btn-sm ai-only', onclick: function (ev) { App.AI.grade(s, o.id, aiBoxes, ev.currentTarget, function () { changed() }) } })))
    card.appendChild(h('details', { class: 'disclose', style: { 'margin-top': '14px' } }, h('summary', { text: 'The question and its data' }),
      h('div', { class: 'disclose-body' }, h('div', { class: 'read', rich: f.intro }), f.figures && f.figures.length ? Fig.renderAll(f.figures) : null)))
    var aiBoxes = {}
    f.parts.forEach(function (p) {
      var mine = String(text[p.label] || '').trim(), chk = p.numeric ? numCheck(p.numeric, num[p.label]) : null
      var numLine = null
      if (p.numeric && String(num[p.label] || '').trim()) {
        numLine = h('p', { class: 'row' }, h('span', { class: 'chip ' + (chk === 'ok' ? 'chip-good' : chk === 'sign' ? 'chip-warn' : 'chip-bad') }, UI.icon(chk === 'ok' ? 'check' : 'x', 13),
          chk === 'ok' ? 'Final answer matches' : chk === 'sign' ? 'Right size, wrong sign' : 'Final answer does not match'),
          h('span', { class: 'fine' }, 'You entered ' + String(num[p.label]).trim() + ' ', p.numeric.unit ? h('span', { rich: p.numeric.unit }) : null))
      }
      var rub = h('ul', { class: 'rubric' }, p.rubric.map(function (r, k) {
        var cb = h('input', { type: 'checkbox', onchange: function () { include(true); s.frqScore[o.id][p.label][k] = cb.checked; changed() } })
        boxes.push({ cb: cb, label: p.label, k: k })
        return h('li', null, h('label', { class: 'check' }, cb, h('span', null, h('span', { class: 'pts', text: r.pts + (r.pts === 1 ? ' point  ' : ' points  ') }), h('span', { class: 'ex-text', rich: r.criterion }))))
      }))
      var ai = aiBoxes[p.label] = h('div', { hidden: true })
      var partChip = h('span', { class: 'chip' })
      partChips.push({ el: partChip, p: p })
      card.appendChild(h('section', { class: 'frq-part' },
        h('div', { class: 'frq-part-head' }, h('span', { class: 'frq-label', text: p.label }), partChip),
        h('div', { class: 'read', rich: p.prompt }),
        p.figures && p.figures.length ? Fig.renderAll(p.figures) : null,
        h('div', { class: 'stack', style: { 'margin-top': '12px' } },
          h('div', null, h('h4', { class: 'fine', text: 'Your answer' }), h('div', { class: 'yours' + (mine ? '' : ' empty'), text: mine || 'Nothing typed for this part.' }), numLine,
            p.pads && p.pads.some(function (pd) { return s.frqPads && s.frqPads[pd.id] && s.frqPads[pd.id].length }) ? h('div', { class: 'pads' }, p.pads.map(function (pd) { return App.renderPad(pd, (s.frqPads && s.frqPads[pd.id]) || [], null) })) : null),
          h('div', null, h('h4', { class: 'fine', style: { 'margin-bottom': '6px' }, text: 'Scoring guideline: tick each point you earned' }), rub),
          ai,
          h('details', { class: 'disclose', open: true }, h('summary', { text: 'Model answer' }), h('div', { class: 'disclose-body' }, h('div', { class: 'ex-text', rich: p.model }), p.modelFigures && p.modelFigures.length ? Fig.renderAll(p.modelFigures) : null)),
          p.errors ? h('details', { class: 'disclose' }, h('summary', { text: 'Common errors on this part' }), h('div', { class: 'disclose-body' }, h('div', { class: 'ex-text', rich: p.errors }))) : null)))
    })
    if (s.frqAi && s.frqAi[o.id]) App.AI.showGrade(s, o.id, aiBoxes, function () { changed() })
    sync()
    return card
  }

  // ---------- the top bar and clock ----------
  function makeBar(s, sec, o) {
    var hide = !!App.pref('hideTimer')
    var label = h('span', { class: 'num' })
    var timer = h('button', { type: 'button', class: 'btn btn-ghost timer', title: 'Show or hide the clock', onclick: function () { hide = !hide; App.pref('hideTimer', hide); tick() } }, UI.icon('clock'), label)
    var sect = h('span'), prog = h('i')
    var pauseBtn = o.onPause ? h('button', { type: 'button', class: 'btn btn-ghost', 'aria-pressed': 'false', onclick: o.onPause }) : null
    /** Shows whether the clock is paused: the button reads Resume and is pressed while paused. */
    function setPaused(on) {
      if (!pauseBtn) return
      UI.clear(pauseBtn)
      pauseBtn.appendChild(UI.icon(on ? 'play' : 'pause'))
      pauseBtn.appendChild(h('span', { text: on ? 'Resume' : 'Pause' }))
      pauseBtn.title = on ? 'Start the clock again' : 'Pause the clock'
      pauseBtn.setAttribute('aria-pressed', on ? 'true' : 'false')
    }
    setPaused(false)
    var el = h('div', { class: 'exam-bar' },
      h('div', { class: 'exam-bar-in' },
        h('div', { class: 'exam-id' }, h('b', { text: s.title }), sect),
        h('div', { class: 'exam-tools' }, timer,
          UI.btn('Equations', { kind: 'ghost', icon: 'book', title: 'AP Physics 1 equation sheet', onclick: UI.openReference }),
          UI.btn('Calculator', { kind: 'ghost', icon: 'calc', title: 'Calculator', onclick: UI.openCalculator }),
          pauseBtn,
          UI.btn('', { kind: 'ghost', icon: 'more', aria: 'More options', title: 'Save and exit, or end the test', onclick: o.onMore }))),
      h('div', { class: 'prog', role: 'progressbar', 'aria-label': 'Progress through this section', 'aria-valuemin': '0', 'aria-valuemax': '100' }, prog))
    function tick() {
      var used = s.el[sec] || 0, limit = s.timed ? s.minutes[sec] * 60 : 0, left = limit - used
      timer.classList.toggle('low', !!limit && left < 300 && left >= 0)
      timer.classList.toggle('over', !!limit && left < 0)
      label.textContent = hide ? 'Clock hidden' : limit ? (left >= 0 ? UI.fmtTime(left) + ' left' : UI.fmtTime(-left) + ' over') : UI.fmtTime(used)
    }
    tick()
    return { el: el, tick: tick, setPaused: setPaused, section: function (t) { sect.textContent = t }, progress: function (frac) { var p = Math.round(frac * 100); prog.style.width = p + '%'; prog.parentNode.setAttribute('aria-valuenow', String(p)) } }
  }
  /** Runs the section clock. Returns a stop function. */
  function runClock(s, sec, o) {
    var last = Date.now(), ticks = 0
    var iv = setInterval(function () {
      var now = Date.now(), d = Math.min(2, (now - last) / 1000)
      last = now
      if (o.paused() || document.hidden) return
      s.el[sec] = (s.el[sec] || 0) + d
      if (o.each) o.each(d)
      o.bar.tick()
      if (++ticks % 25 === 0) App.saveSession(0)
      var flag = 'over_' + sec
      if (s.timed && !s[flag] && s.el[sec] >= s.minutes[sec] * 60) {
        s[flag] = true
        UI.dialog({ title: 'Time is up for this section', body: h('p', { class: 'dlg-msg', text: 'On the real exam you would have to stop here. You can submit now, or keep working: the clock will show how far over you go.' }),
          actions: [{ label: 'Keep working', value: false }, { label: 'Submit this section', kind: 'primary', value: true }] }).then(function (v) { if (v && o.onTimeUp) o.onTimeUp() })
      }
    }, 1000)
    return function () { clearInterval(iv) }
  }
  function remap(s, keep) {
    var items = [], ans = {}, times = {}, flags = {}, elim = {}, checked = {}
    keep.forEach(function (old, k) {
      items.push(s.items[old]); ans[k] = s.answers[old]
      if (s.times[old]) times[k] = s.times[old]
      if (s.flags[old]) flags[k] = 1
      if (s.elim[old]) elim[k] = s.elim[old]
      if (s.checked[old]) checked[k] = 1
    })
    s.items = items; s.answers = ans; s.times = times; s.flags = flags; s.elim = elim; s.checked = checked; s.pos = 0
  }
  function discard() { S().session = null; Store.save('session', null); App.go('home') }
  /** Ends the test now. Before multiple choice is submitted, only the answered questions are scored. Once exam-mode
      multiple choice has been submitted, its blanks stay in and count as wrong, as the submit dialog said. */
  function endNow(s) {
    if (s.stage === 'mcq' || s.stage === 'check') {
      var keep = []
      s.items.forEach(function (it, i) { if (given(s.answers[i])) keep.push(i) })
      remap(s, keep)
    }
    s.frqs = s.frqs.filter(function (id) { return frqHasText(s, id) })
    s.endedEarly = true
    if (!s.items.length && !s.frqs.length) { UI.toast('Nothing was answered, so there is nothing to score.'); discard(); return }
    if (s.frqs.length) { s.stage = 'score'; App.saveSession(0); App.rerender() } else App.finish()
  }
  /** Sets the clock of one section back to the start. Answers stay. */
  function restartClock(s, sec) {
    s.el[sec] = 0
    delete s['over_' + sec]
    App.saveSession(0)
    App.rerender()
    UI.toast('The clock is back at the start of this section.')
  }
  /** Clears every answer, flag, cross-out, check, time and free-response answer and score, and goes back to the
      instructions with the same questions. What the student wrote in this test is deleted with its drafts; saved drafts
      of questions not touched here come back, as they would in a new test. */
  function startOver(s) {
    App.clearDrafts(Object.keys(s.frqEdited || {}))
    if (s.items0) { s.items = s.items0; delete s.items0 }
    s.answers = {}; s.times = {}; s.flags = {}; s.elim = {}; s.checked = {}
    s.frqText = {}; s.frqNum = {}; s.frqPads = {}; s.frqScore = {}
    ;['frqAi', 'scoreInit', 'over_mcq', 'over_frq', 'endedEarly', 'frqEdited', 'carried'].forEach(function (k) { delete s[k] })
    s.el = { mcq: 0, frq: 0 }
    s.pos = 0; s.fpos = 0; s.stage = 'intro'
    App.applyDrafts(s)
    App.saveSession(0)
    App.rerender()
    UI.toast('The test is back at the start.')
  }
  function moreMenu(s, sec) {
    var handle = {}, mcqIn = s.stage === 'frq' && s.items.length > 0
    function item(icon, title, text, fn) {
      return h('button', { type: 'button', class: 'btn', style: { 'justify-content': 'flex-start', 'text-align': 'left', width: '100%', padding: '12px 14px' }, onclick: function () { handle.close(); fn() } },
        UI.icon(icon), h('span', null, h('b', { text: title }), h('br'), h('span', { class: 'fine', text: text })))
    }
    var clockText = s.timed ? 'Set the clock for this section back to ' + UI.fmtMins(s.minutes[sec]) + '. Your answers stay.' : 'Set the time for this section back to zero. Your answers stay.'
    UI.dialog({ title: s.title, handle: handle, body: h('div', { class: 'stack' },
      item('home', 'Save and exit', 'Your answers and the clock are kept. Resume from the home screen.', function () { App.saveSession(0); App.go('home') }),
      item('chart', 'End the test and score it', mcqIn ? 'Your multiple-choice answers are scored as submitted. Only the free-response questions you wrote on are scored.' : 'Only the questions you answered are scored.', function () { endNow(s) }),
      item('clock', 'Restart the clock', clockText, function () {
        UI.confirm('Restart the clock?', clockText, 'Restart the clock', false).then(function (yes) { if (yes) restartClock(s, sec) })
      }),
      item('refresh', 'Start this test over', 'Clear every answer and the clock, and go back to the instructions with the same questions.', function () {
        UI.confirm('Start this test over?', 'Your answers, flags and times' + (s.frqs.length ? ', and everything you wrote in the free response,' : '') + ' will be deleted. The questions stay the same.', 'Start over', true).then(function (yes) { if (yes) startOver(s) })
      }),
      item('trash', 'Discard this test', 'Delete the answers and start something else.', function () { UI.confirm('Discard this test?', App.discardText(s), 'Discard', true).then(function (yes) { if (yes) discard() }) })) })
  }

  // ---------- stages ----------
  var MODE_LABEL = { exam: 'Exam mode', study: 'Study mode' }
  function intro(el, s) {
    var B = S().B, nL = 0, nS = 0
    s.frqs.forEach(function (id) { if (B.frq[id].kind === 'long') nL++; else nS++ })
    function row(icon, text) { return h('li', null, UI.icon(icon, 20), h('span', { text: text })) }
    var h1 = h('h1', { text: s.title })
    var page = h('div', { class: 'page page-narrow fade-in' }, h('div', { class: 'sheet' },
      h('p', { class: 'eyebrow', text: MODE_LABEL[s.mode] + (s.timed ? ' · timed' : ' · untimed') }), h1,
      h('ul', { class: 'intro-list' },
        s.items.length ? row('list', s.items.length + ' multiple-choice question' + (s.items.length === 1 ? '' : 's') + (s.timed ? ' in ' + UI.fmtMins(s.minutes.mcq) + ', the pace of the real exam (2 minutes each).' : ', untimed.')) : null,
        s.frqs.length ? row('edit', s.frqs.length + ' free-response question' + (s.frqs.length === 1 ? '' : 's') + ', about ' + UI.fmtMins(s.minutes.frq) + (s.frqs.length === 1 ? '' : ' (25 minutes each)') + '. You score them afterwards against the scoring guide, the way AP readers do.') : null,
        row('calc', 'A calculator and the AP Physics 1 equation sheet are available the whole time from the bar at the top.'),
        s.mode === 'exam' ? row('eye', 'Answers and explanations appear after you submit. There is no penalty for guessing, so answer every question.')
          : row('eye', 'Choose an answer and press Check. You will see why your choice is right or wrong, and why each of the others is wrong, before you move on.'),
        s.branch && s.branch.length ? row('target', 'This quiz also branches into ' + s.branch.map(function (t) { return t + ' ' + (B.topic[t] ? B.topic[t].name : '') }).join(', ') + ', which your weak topics depend on.') : null),
      h('div', { class: 'row' },
        UI.btn('Begin', { kind: 'primary', cls: 'btn-lg', iconEnd: 'right', onclick: function () { s.stage = s.items.length ? 'mcq' : 'frq'; s.started = Date.now(); App.saveSession(0); App.rerender() } }),
        s.config && !s.config.ids ? UI.btn('Different questions', { icon: 'refresh', title: 'Build this test again with other questions', onclick: function () {
          var exam = App.build(s.config)
          if (!exam.items.length && !exam.frqs.length) return
          var ns = S().session = App.newSession(exam, s.config)
          if (s.tab) ns.tab = s.tab
          App.applyDrafts(ns)
          App.saveSession(0); App.rerender(); UI.toast('New questions drawn.')
        } }) : null,
        h('span', { class: 'spacer' }),
        UI.btn('Not now', { kind: 'ghost', onclick: discard }))))
    el.appendChild(page)
    App.focusHead(h1)
  }

  function mcq(el, s) {
    var n = s.items.length, study = s.mode === 'study', paused = false, navOpen = false
    if (!n) { afterMcq(s); return }
    if (!(s.pos >= 0 && s.pos < n)) s.pos = 0
    var bar = makeBar(s, 'mcq', { onPause: function () { paused = !paused; draw(); }, onMore: function () { moreMenu(s, 'mcq') } })
    var body = h('div', { class: 'exam-body' }), foot = h('div', { class: 'exam-foot' })
    el.appendChild(bar.el); el.appendChild(body); el.appendChild(foot)

    function answered() { var c = 0; for (var i = 0; i < n; i++) if (given(s.answers[i])) c++; return c }
    function draw(focusPos) {
      var i = s.pos, it = s.items[i], done = !!s.checked[i]
      UI.clear(body)
      bar.section('Multiple choice · ' + answered() + ' of ' + n + ' answered')
      bar.progress(answered() / n)
      bar.setPaused(paused)
      if (paused) {
        body.appendChild(h('div', { class: 'sheet paused' }, h('h2', { text: 'Paused' }), h('p', { class: 'muted', style: { margin: '8px 0 18px' }, text: 'The clock is stopped and the question is hidden.' }),
          UI.btn('Resume', { kind: 'primary', icon: 'play', onclick: function () { paused = false; draw() } })))
        drawFoot()
        return
      }
      var sheet = h('article', { class: 'sheet' })
      sheet.appendChild(App.renderQuestion({ item: it, items: s.items, index: i, total: n, answer: s.answers[i], reveal: study && done, elim: s.elim[i] || {}, flagged: !!s.flags[i], showMeta: study && done,
        onPick: pick, onElim: cross, onFlag: flag }))
      if (study && done) sheet.appendChild(App.renderExplain({ item: it, answer: s.answers[i] }))
      else if (study) {
        sheet.appendChild(h('div', { class: 'q-actions' },
          UI.btn('Check answer', { kind: 'primary', icon: 'check', disabled: !chose(s.answers[i]), onclick: check }),
          UI.btn('Show me the answer', { kind: 'ghost', onclick: function () { s.answers[i] = -1; check() } }),
          h('span', { class: 'kbd-hint' }, 'Keys: ', h('kbd', { text: 'A' }), '–', h('kbd', { text: 'D' }), ' choose, ', h('kbd', { text: 'Enter' }), ' check, ', h('kbd', { text: '←' }), ' ', h('kbd', { text: '→' }), ' move')))
      }
      body.appendChild(sheet)
      drawFoot()
      if (focusPos !== undefined) { var b = body.querySelector('.choice[data-pos="' + focusPos + '"]'); if (b && !b.disabled) b.focus() }
    }
    function drawFoot() {
      var i = s.pos
      UI.clear(foot)
      if (navOpen) foot.appendChild(h('div', { class: 'navgrid-wrap' }, navGrid(s, function (k) { s.pos = k; navOpen = false; App.saveSession(); draw(); g.scrollTo(0, 0) }), legend(study)))
      foot.appendChild(h('div', { class: 'exam-foot-in' },
        UI.btn('Back', { icon: 'left', disabled: i === 0 || paused, onclick: function () { go(-1) } }),
        UI.btn((i + 1) + ' of ' + n, { icon: 'grid', kind: 'ghost', cls: navOpen ? 'btn-on' : '', title: 'Show all questions', aria: 'Question ' + (i + 1) + ' of ' + n + '. Show all questions', onclick: function () { navOpen = !navOpen; drawFoot() } }),
        h('span', { class: 'spacer' }),
        UI.btn(i === n - 1 ? 'Review' : 'Next', { kind: 'primary', iconEnd: 'right', disabled: paused, onclick: function () { go(1) } })))
    }
    function pick(pos) {
      var i = s.pos, it = s.items[i]
      if (paused || (study && s.checked[i]) || pos < 0 || pos >= it.perm.length) return
      s.answers[i] = App.togglePick(it, s.answers[i], pos)
      if (s.answers[i] === undefined) delete s.answers[i]
      if (s.elim[i]) delete s.elim[i][pos]
      App.saveSession()
      draw(pos)
    }
    function cross(pos) {
      var i = s.pos, e = s.elim[i] = s.elim[i] || {}
      if (e[pos]) delete e[pos]; else { e[pos] = 1; if (picked(s.answers[i], pos)) { s.answers[i] = App.togglePick(s.items[i], s.answers[i], pos); if (s.answers[i] === undefined) delete s.answers[i] } }
      App.saveSession()
      draw()
    }
    function flag() { var i = s.pos; if (s.flags[i]) delete s.flags[i]; else s.flags[i] = 1; App.saveSession(); draw() }
    function check() {
      var i = s.pos
      if (!given(s.answers[i])) { UI.toast('Choose an answer first.'); return }
      s.checked[i] = 1
      App.saveSession(0)
      draw()
      var v = body.querySelector('.verdict')
      if (v && v.scrollIntoView) v.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
    function go(d) {
      if (paused) return
      var k = s.pos + d
      if (k < 0) return
      if (k >= n) { s.stage = 'check'; App.saveSession(0); App.rerender(); return }
      s.pos = k
      App.saveSession()
      draw()
      g.scrollTo(0, 0)
    }
    function onKey(ev) {
      if (UI.layerOpen() || paused || ev.metaKey || ev.ctrlKey || ev.altKey) return
      var t = ev.target, tag = t && t.tagName, k = ev.key
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (k >= '1' && k <= '4') pick(+k - 1)
      else if (/^[a-d]$/i.test(k)) pick('abcd'.indexOf(k.toLowerCase()))
      else if (k === 'ArrowRight') go(1)
      else if (k === 'ArrowLeft') go(-1)
      else if (k === 'f' || k === 'F') flag()
      else if (k === 'Enter' && study && ((tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY') || (t.classList && t.classList.contains('choice')))) { if (s.checked[s.pos]) go(1); else check() }
      else return
      ev.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    var stop = runClock(s, 'mcq', { bar: bar, paused: function () { return paused }, each: function (d) { var i = s.pos; if (!(study && s.checked[i])) s.times[i] = (s.times[i] || 0) + d },
      onTimeUp: function () { s.stage = 'check'; App.saveSession(0); App.rerender() } })
    S().cleanup = function () { stop(); document.removeEventListener('keydown', onKey); if (S().session === s) App.saveSession(0) }
    draw()
  }
  function navGrid(s, onGo) {
    var study = s.mode === 'study'
    return h('div', { class: 'navgrid' }, s.items.map(function (it, i) {
      var a = s.answers[i], done = study && s.checked[i], ok = done && Engine.isRight(it, a)
      var cls = 'nq' + (i === s.pos ? ' cur' : '') + (done ? (ok ? ' ok' : ' no') : given(a) ? ' ans' : '') + (s.flags[i] ? ' flag' : '')
      return h('button', { type: 'button', class: cls, text: String(i + 1), 'aria-label': 'Question ' + (i + 1) + (done ? (ok ? ', correct' : ', missed') : given(a) ? ', answered' : ', not answered') + (s.flags[i] ? ', flagged' : ''), onclick: function () { onGo(i) } })
    }))
  }
  function legend(study) {
    return h('div', { class: 'legend' }, h('span', null, h('i', { class: 'l-ans' }), 'Answered'), h('span', null, h('i'), 'Not answered'), h('span', null, h('i', { class: 'l-flag' }), 'Flagged'),
      study ? h('span', { text: 'Green and red show checked answers.' }) : null)
  }
  function afterMcq(s) {
    if (s.frqs.length) { s.stage = 'frqintro'; App.saveSession(0); App.rerender() } else if (s.items.length) App.finish(); else discard()
  }

  function check(el, s) {
    var n = s.items.length, blank = 0, flagged = 0
    for (var i = 0; i < n; i++) { if (!given(s.answers[i])) blank++; if (s.flags[i]) flagged++ }
    var h1 = h('h1', { text: 'Review your answers' })
    function back(k) { s.pos = k; s.stage = 'mcq'; App.saveSession(0); App.rerender() }
    function submit() {
      function doIt() {
        if (s.mode === 'study' && blank) {
          var keep = []
          s.items.forEach(function (it, k) { if (given(s.answers[k])) keep.push(k) })
          if (s.frqs.length) s.items0 = s.items // "Start this test over" in the free-response section brings these back
          remap(s, keep)
        }
        afterMcq(s)
      }
      if (blank === n) { UI.toast('Answer at least one question first.'); return }
      if (blank) UI.confirm('Submit with ' + blank + ' unanswered?', s.mode === 'exam' ? 'Unanswered questions are scored as wrong, as on the real exam, where a guess can only help.' : 'Unanswered questions are left out of this quiz and stay in the pool for later.', 'Submit', false).then(function (yes) { if (yes) doIt() })
      else doIt()
    }
    el.appendChild(h('div', { class: 'page page-narrow fade-in' }, h('div', { class: 'sheet stack' },
      h('p', { class: 'eyebrow', text: s.title + ' · multiple choice' }), h1,
      h('div', { class: 'row' }, h('span', { class: 'chip chip-accent', text: (n - blank) + ' of ' + n + ' answered' }), blank ? h('span', { class: 'chip chip-warn', text: blank + ' unanswered' }) : null, flagged ? h('span', { class: 'chip', text: flagged + ' flagged' }) : null,
        s.timed ? h('span', { class: 'chip', text: UI.fmtTime(s.el.mcq || 0) + ' used of ' + UI.fmtMins(s.minutes.mcq) }) : null),
      h('p', { class: 'muted', text: 'Choose a number to go back to that question.' }),
      navGrid(s, back), legend(s.mode === 'study'),
      h('div', { class: 'row', style: { 'margin-top': '10px' } },
        UI.btn('Back to the questions', { icon: 'left', onclick: function () { back(Math.min(s.pos, n - 1)) } }), h('span', { class: 'spacer' }),
        UI.btn(s.frqs.length ? 'Submit and go to free response' : 'Submit and see results', { kind: 'primary', cls: 'btn-lg', iconEnd: 'right', onclick: submit })))))
    App.focusHead(h1)
  }

  function frqIntro(el, s) {
    var h1 = h('h1', { text: 'Free response' })
    function row(icon, text) { return h('li', null, UI.icon(icon, 20), h('span', { text: text })) }
    el.appendChild(h('div', { class: 'page page-narrow fade-in' }, h('div', { class: 'sheet' },
      h('p', { class: 'eyebrow', text: s.title + ' · section II' }), h1,
      h('ul', { class: 'intro-list' },
        row('edit', s.frqs.length + ' question' + (s.frqs.length === 1 ? '' : 's') + ', about ' + UI.fmtMins(s.minutes.frq) + (s.timed ? ' on the clock.' : ' at exam pace.')),
        row('list', 'Show your work and give reasons, as you would on paper. Type your reasoning in the boxes. Draw free-body diagrams and graphs on the drawing pads, or on paper.'),
        row('check', 'When you finish, you compare each answer with the scoring guideline and tick the points you earned. That comparison is where most of the learning happens.')),
      h('div', { class: 'row' },
        UI.btn('Begin free response', { kind: 'primary', cls: 'btn-lg', iconEnd: 'right', onclick: function () { s.stage = 'frq'; s.fpos = 0; App.saveSession(0); App.rerender() } }),
        h('span', { class: 'spacer' }),
        UI.btn('Skip free response this time', { kind: 'ghost', onclick: function () { s.frqs = []; s.skippedFrq = true; if (s.items.length) App.finish(); else discard() } })))))
    App.focusHead(h1)
  }

  function frq(el, s) {
    var B = S().B, k = s.frqs.length, paused = false
    if (!k) { App.finish(); return }
    if (!(s.fpos >= 0 && s.fpos < k)) s.fpos = 0
    var bar = makeBar(s, 'frq', { onPause: function () { paused = !paused; draw() }, onMore: function () { moreMenu(s, 'frq') } })
    var body = h('div', { class: 'exam-body' }), foot = h('div', { class: 'exam-foot' })
    el.appendChild(bar.el); el.appendChild(body); el.appendChild(foot)
    function draw() {
      var i = s.fpos, id = s.frqs[i], f = B.frq[id]
      UI.clear(body); UI.clear(foot)
      bar.section('Free response · question ' + (i + 1) + ' of ' + k)
      bar.progress((i + 1) / k)
      bar.setPaused(paused)
      if (paused) {
        body.appendChild(h('div', { class: 'sheet paused' }, h('h2', { text: 'Paused' }), h('p', { class: 'muted', style: { margin: '8px 0 18px' }, text: 'The clock is stopped and the question is hidden.' }),
          UI.btn('Resume', { kind: 'primary', icon: 'play', onclick: function () { paused = false; draw() } })))
      } else {
        body.appendChild(h('article', { class: 'sheet' }, App.renderFrq({ frq: f, n: i + 1, total: k, text: s.frqText[id], num: s.frqNum[id],
          onText: function (label, v) { (s.frqText[id] = s.frqText[id] || {})[label] = v; App.saveDraft(s, id); App.saveSession(1500) },
          onNum: function (label, v) { (s.frqNum[id] = s.frqNum[id] || {})[label] = v; App.saveDraft(s, id); App.saveSession(1500) },
          pads: s.frqPads || {}, onPad: function (pid, st) { (s.frqPads = s.frqPads || {})[pid] = st.map(function (x) { return x.slice() }); App.saveDraft(s, id); App.saveSession(800) } })))
      }
      foot.appendChild(h('div', { class: 'exam-foot-in' },
        UI.btn('Previous question', { icon: 'left', disabled: i === 0 || paused, onclick: function () { move(-1) } }),
        h('span', { class: 'spacer' }),
        i < k - 1 ? UI.btn('Next question', { kind: 'primary', iconEnd: 'right', disabled: paused, onclick: function () { move(1) } })
          : UI.btn('Finish and score', { kind: 'primary', iconEnd: 'right', disabled: paused, onclick: finish })))
    }
    function move(d) { s.fpos = Math.max(0, Math.min(k - 1, s.fpos + d)); App.saveSession(0); draw(); g.scrollTo(0, 0) }
    function finish() { s.stage = 'score'; App.saveSession(0); App.rerender() }
    var stop = runClock(s, 'frq', { bar: bar, paused: function () { return paused }, onTimeUp: finish })
    S().cleanup = function () { stop(); if (S().session === s) App.saveSession(0) }
    draw()
  }

  function score(el, s) {
    var h1 = h('h1', { text: 'Score your free response' }), sum = h('span', { class: 'chip chip-accent' })
    // Questions with something written start out counted; blank ones start out left out.
    if (!s.scoreInit) {
      s.scoreInit = true
      s.frqs.forEach(function (id) { if (frqHasText(s, id) && !s.frqScore[id]) { var sc = s.frqScore[id] = {}; S().B.frq[id].parts.forEach(function (p) { sc[p.label] = p.rubric.map(function () { return false }) }) } })
    }
    function totals() {
      var pts = 0, max = 0, zero = []
      s.frqs.forEach(function (id, i) {
        var sc = s.frqScore[id], f = S().B.frq[id], t = 0
        if (!sc) return
        f.parts.forEach(function (p) { p.rubric.forEach(function (r, k) { if (sc[p.label] && sc[p.label][k]) t += r.pts }) })
        pts += t; max += f.points
        if (!t) zero.push(i + 1)
      })
      return { pts: pts, max: max, zero: zero }
    }
    function refresh() { var t = totals(); sum.textContent = t.max ? t.pts + ' of ' + t.max + ' points so far' : 'No question is being counted'; App.saveSession(1200) }
    var page = h('div', { class: 'page page-narrow fade-in' })
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: s.title + ' · scoring' }), h1,
      h('p', { class: 'lede', text: 'Compare each answer with the scoring guideline and tick every point you earned. Be as strict as an AP reader: a point counts only when your answer shows everything the guideline asks for.' })))
    var list = h('div', { class: 'stack', style: { 'margin-top': '22px' } })
    s.frqs.forEach(function (id, i) { list.appendChild(App.renderFrqScore({ session: s, id: id, n: i + 1, onChange: refresh })) })
    page.appendChild(list)
    page.appendChild(h('div', { class: 'card row', style: { 'margin-top': '18px', position: 'sticky', bottom: '10px' } }, sum, h('span', { class: 'spacer' }),
      !s.endedEarly ? UI.btn('Back to my answers', { icon: 'left', onclick: function () { s.stage = 'frq'; App.saveSession(0); App.rerender() } }) : null,
      UI.btn('See my results', { kind: 'primary', cls: 'btn-lg', iconEnd: 'right', onclick: function () {
        var t = totals()
        if (t.zero.length) UI.confirm('No points ticked on question ' + t.zero.join(', ') + '?', 'A counted question with nothing ticked scores zero. Choose “Leave it out” on a question you did not attempt.', 'Yes, continue', false).then(function (yes) { if (yes) App.finish() })
        else App.finish()
      } })))
    el.appendChild(page)
    refresh()
    App.focusHead(h1)
  }

  var STAGES = { intro: intro, mcq: mcq, check: check, frqintro: frqIntro, frq: frq, score: score }
  App.views.exam = function (el) {
    var s = S().session
    if (!s) { App.go('home'); return }
    ;(STAGES[s.stage] || intro)(el, s)
  }
})(window)
