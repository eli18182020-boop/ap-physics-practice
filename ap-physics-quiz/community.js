/* Two tabs that involve other people.
   - "Ask a question": Claude explains a question (typed, or photographed) step by step, and the page builds practice
     on its topic for the person who asked. Their questions are kept in their own saved progress.
   - "Teacher format": photos of how a teacher writes questions, sent to the page owner, who approves or rejects each
     one. Approved photos are used, when the owner asks Claude, to write new class-style questions in that format.
   What people send is also stored where only the page owner can read it (db paths asks/<id>/… and formats/<id>/…,
   with the owner's decisions under reviews/, which only the owner can change). The platform lets only the owner,
   Editors, and Contributors in the owner's organization write there. Everyone else can still ask questions; those
   stay in their own progress, and the page says so. Text from Claude and from other people is shown as text only. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, Engine = g.Engine
  var App = g.App = g.App || {}
  function S() { return App.S }
  function B() { return App.S.B }
  var MAX_PHOTOS = 6, MAX_SIDE = 1600, KEEP_ASKS = 25
  var KINDS = ['Multiple choice', 'Free response', 'Lab or experiment', 'Worksheet or homework', 'Quiz or test']

  // ---------- the shared store: what is sent to the page owner ----------
  var hub = null
  function settle(p, ms) { return new Promise(function (res) { var t = setTimeout(function () { res(null) }, ms); Promise.resolve(p).then(function (v) { clearTimeout(t); res(v) }, function () { clearTimeout(t); res(null) }) }) }
  /** Resolves once per page load: { db, user, assets, uid, owner, readOnly } (db null when there is no shared store). */
  function connect() {
    if (hub) return hub
    var c = g.claude
    if (!c || typeof c.use !== 'function') return (hub = Promise.resolve({ db: null, offline: true }))
    hub = Promise.all([settle(c.use('db'), 12000), settle(c.use('user'), 12000), settle(c.use('assets'), 12000)]).then(function (r) {
      var db = r[0], user = r[1], assets = r[2]
      if (!db || !user) return { db: null }
      function ask(name, arg) { try { return typeof user[name] === 'function' ? settle(user[name](arg), 8000) : null } catch (e) { return null } }
      return Promise.all([ask('id'), ask('isOwner'), ask('can', 'data.write')]).then(function (x) {
        if (!x[0]) return { db: null }
        var ctx = { db: db, user: user, assets: assets, uid: x[0], owner: !!x[1], readOnly: x[2] === false }
        if (ctx.owner || x[2] !== null) return ctx
        if (knownReadOnly(ctx.uid)) { ctx.readOnly = true; return ctx }
        // can() does not know for people outside the owner's organization: try one small write to find out
        return probe(ctx).then(function (no) { ctx.readOnly = no; return ctx })
      })
    }).catch(function () { return { db: null } })
    return hub
  }
  /** The saved progress already found this visitor cannot write (store.js keeps that note for a few days). */
  function knownReadOnly(uid) {
    try { var m = JSON.parse(g.localStorage.getItem('ap1-final.readonly') || 'null'); return !!(m && m.uid === uid && Date.now() - (m.at || 0) < 3 * 86400000) } catch (e) { return false }
  }
  /** Resolves true when the database refuses this visitor's write to their own index entry. */
  function probe(ctx) {
    return new Promise(function (res) {
      var t = setTimeout(function () { res(false) }, 8000)
      try {
        ctx.db.doc('asks/' + ctx.uid).set({ at: Date.now() }).then(function () { clearTimeout(t); res(false) }, function (e) { clearTimeout(t); res(!!(e && e.code === 'invalid_argument')) })
      } catch (e) { clearTimeout(t); res(false) }
    })
  }
  /** The database refuses a write it does not allow as invalid_argument: from then on this visitor sends nothing. */
  function refusedBy(ctx, e) { if (e && e.code === 'invalid_argument') { ctx.readOnly = true; return true } return false }
  function canSend(ctx) { return !!(ctx && ctx.db && !ctx.readOnly) }
  function newId() { return Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36) }
  function blobUrl(id) { return '/_blob/' + encodeURIComponent(id) }
  function names(ctx, uids) {
    if (!ctx.user || typeof ctx.user.profiles !== 'function' || !uids.length) return Promise.resolve({})
    return settle(ctx.user.profiles(uids), 8000).then(function (m) { return m || {} })
  }
  function who(ctx, map, uid) { return uid === ctx.uid ? 'You' : (map[uid] && map[uid].name) || 'A friend' }
  /** Every item under prefix/<person>/items, newest first, for the owner. */
  function listAll(ctx, prefix) {
    return ctx.db.collection(prefix).get().then(function (snap) {
      return Promise.all(snap.docs.map(function (d) {
        return ctx.db.collection(prefix + '/' + d.id + '/items').orderBy('at', 'desc').limit(100).get().then(function (s) {
          return s.docs.map(function (x) { return { uid: d.id, id: x.id, path: prefix + '/' + d.id + '/items/' + x.id, data: x.data() || {} } }).filter(function (x) { return x.data.at > 0 })
        }, function () { return [] })
      }))
    }).then(function (lists) { return [].concat.apply([], lists).sort(function (a, b) { return (b.data.at || 0) - (a.data.at || 0) }) })
  }
  function listMine(ctx, prefix) {
    return ctx.db.collection(prefix + '/' + ctx.uid + '/items').orderBy('at', 'desc').limit(50).get().then(function (s) {
      return s.docs.map(function (x) { return { uid: ctx.uid, id: x.id, path: prefix + '/' + ctx.uid + '/items/' + x.id, data: x.data() || {} } }).filter(function (x) { return x.data.at > 0 })
    })
  }
  function reviewsOf(ctx) {
    return ctx.db.collection('reviews').get().then(function (s) { var m = {}; s.docs.forEach(function (d) { m[d.id] = d.data() || {} }); return m }, function () { return {} })
  }
  /** Uploads photos (when this visitor may) and resolves their ids; resolves [] when uploads are not available. */
  function upload(ctx, blobs) {
    if (!ctx.assets || !blobs.length) return Promise.resolve([])
    return Promise.all(blobs.map(function (b) { return ctx.assets.upload(b).then(function (r) { return r && r.id }) })).then(function (ids) { return ids.filter(Boolean) })
  }
  function dropAssets(ctx, ids) { if (ctx.assets && ids && ids.length) ids.forEach(function (id) { try { Promise.resolve(ctx.assets.delete(id)).catch(function () {}) } catch (e) {} }) }

  // ---------- photos ----------
  /** Reads an image file into a JPEG no larger than MAX_SIDE on a side. Resolves null for a file it cannot read. */
  function shrink(file) {
    return new Promise(function (res) {
      if (!file || !/^image\//.test(file.type || '')) { res(null); return }
      var url = URL.createObjectURL(file), img = new Image()
      img.onload = function () {
        var w0 = img.naturalWidth, h0 = img.naturalHeight, k = Math.min(1, MAX_SIDE / Math.max(w0, h0, 1))
        var cv = document.createElement('canvas')
        cv.width = Math.max(1, Math.round(w0 * k)); cv.height = Math.max(1, Math.round(h0 * k))
        var cx = cv.getContext('2d')
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height)
        cx.drawImage(img, 0, 0, cv.width, cv.height)
        URL.revokeObjectURL(url)
        if (cv.toBlob) cv.toBlob(function (b) { res(b || null) }, 'image/jpeg', 0.85); else res(null)
      }
      img.onerror = function () { URL.revokeObjectURL(url); res(null) }
      img.src = url
    })
  }
  /** A photo picker: a button, previews with a remove button each, and the chosen photos as JPEG blobs. */
  function picker(label) {
    var blobs = [], urls = []
    var input = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr-only', id: 'ph-' + newId() })
    var row = h('div', { class: 'ph-row' }), note = h('p', { class: 'fine', 'aria-live': 'polite' })
    var lab = h('label', { class: 'btn btn-plain', for: input.id, tabindex: '0', role: 'button', onkeydown: function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); input.click() } } }, h('span', { text: label }))
    function draw() {
      UI.clear(row)
      blobs.forEach(function (b, i) {
        row.appendChild(h('figure', { class: 'ph' }, h('img', { src: urls[i], alt: 'Photo ' + (i + 1) }),
          h('button', { type: 'button', class: 'ph-x', 'aria-label': 'Remove photo ' + (i + 1), onclick: function () { URL.revokeObjectURL(urls[i]); blobs.splice(i, 1); urls.splice(i, 1); draw(); note.textContent = '' } }, '×')))
      })
    }
    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || [])
      input.value = ''
      var room = MAX_PHOTOS - blobs.length
      if (files.length > room) note.textContent = 'Up to ' + MAX_PHOTOS + ' photos. The rest were left out.'
      Promise.all(files.slice(0, Math.max(0, room)).map(shrink)).then(function (out) {
        var bad = 0
        out.forEach(function (b) { if (b) { blobs.push(b); urls.push(URL.createObjectURL(b)) } else bad++ })
        if (bad) note.textContent = (bad === 1 ? 'One file' : bad + ' files') + ' could not be opened. Try a JPEG or PNG, or a screenshot of the photo.'
        draw()
      })
    })
    return { el: h('div', { class: 'stack-sm' }, h('div', { class: 'row' }, lab, input), row, note), blobs: function () { return blobs.slice() },
      clear: function () { urls.forEach(function (u) { URL.revokeObjectURL(u) }); blobs = []; urls = []; draw(); note.textContent = '' } }
  }
  /** Thumbnails of stored photos; each opens full size in a dialog. */
  function thumbs(ids) {
    if (!ids || !ids.length) return null
    return h('div', { class: 'ph-row' }, ids.map(function (id, i) {
      return h('button', { type: 'button', class: 'ph ph-btn', 'aria-label': 'Open photo ' + (i + 1), onclick: function () {
        UI.dialog({ title: 'Photo ' + (i + 1), wide: true, body: h('img', { src: blobUrl(id), alt: 'Photo ' + (i + 1), class: 'ph-full' }) })
      } }, h('img', { src: blobUrl(id), alt: '', loading: 'lazy' }))
    }))
  }

  // ---------- shared pieces ----------
  function hero(eyebrow, title, lede) {
    var h1 = h('h1', { text: title })
    return { el: h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: eyebrow }), h1, lede ? h('p', { class: 'lede', text: lede }) : null), h1: h1 }
  }
  function topicSelect(id, first) {
    var sel = h('select', { id: id })
    sel.appendChild(h('option', { value: '', text: first }))
    B().units.forEach(function (u) {
      var grp = h('optgroup', { label: 'Unit ' + u.unit + ': ' + u.name })
      B().topics.filter(function (t) { return t.unit === u.unit }).forEach(function (t) { grp.appendChild(h('option', { value: t.id, text: t.id + ' ' + t.name })) })
      sel.appendChild(grp)
    })
    return sel
  }
  function topicLabel(t) { var x = B().topic[t]; return x ? t + ' ' + x.name : 'Outside Units 1 and 2' }
  function when(at) { return at ? UI.fmtDate(at) : '' }
  function field(label, ctl, hint) { return h('label', { class: 'field' }, h('span', { class: 'label', text: label }), ctl, hint ? h('span', { class: 'fine', text: hint }) : null) }
  function banner(kind, text) { return h('p', { class: 'note note-' + kind, text: text }) }
  function loading(text) { return h('p', { class: 'fine', text: text || 'Loading…' }) }

  // ---------- practice built on what someone asked ----------
  var DAY = 86400000
  /** Remembers that this person asked about topic t, so their follow-up quizzes lean toward it. */
  function noteAsked(t) {
    var st = S().state
    if (!B().topic[t]) return
    st.asked = st.asked || {}
    var a = st.asked[t] || (st.asked[t] = { n: 0 })
    a.n++; a.last = Math.floor(Date.now() / DAY)
  }
  function practiceCard(t) {
    var x = B().topic[t]
    if (!x) return h('section', { class: 'card stack-sm' }, h('h3', { text: 'Practice' }), h('p', { class: 'fine', text: 'This question is outside Units 1 and 2, so there is no practice for it here.' }))
    var stat = Engine.analyze(S().state, null).topics.filter(function (s) { return s.id === t })[0], lv = stat && App.LEVEL[stat.level]
    return h('section', { class: 'card stack-sm ask-practice' },
      h('p', { class: 'eyebrow', text: 'Practice on this topic' }),
      h('h3', { text: topicLabel(t) }),
      lv ? h('div', { class: 'meta' }, h('span', { class: 'chip ' + lv.cls, text: lv.label })) : null,
      h('p', { class: 'fine', text: 'Checked questions from the question bank, with explanations. Your next follow-up quizzes on the Multiple choice and Results tabs also lean toward this topic.' }),
      h('div', { class: 'row' },
        UI.btn('Practice 6 questions', { kind: 'primary', icon: 'play', onclick: function () { App.start({ kind: 'followup', title: 'Practice: ' + x.name, focus: (function () { var f = {}; f[t] = 6; return f })(), branch: [], long: 0, short: 0, mode: 'study', timed: false }) } }),
        UI.btn('Adaptive practice', { kind: 'plain', onclick: function () { S().state.adScope = t; App.saveState(); App.go('adaptive') } }),
        UI.btn('Review card', { kind: 'plain', onclick: function () { App.go('unit-' + x.unit) } })))
  }

  // ======================================================================
  // Ask a question
  // ======================================================================
  var STYLE = 'Write plain text only: no Markdown, no asterisks, no LaTeX. Write formulas like v = v0 + at, a = F_net/m and 6.67 × 10^-11. Speak to the student as "you".'
  function askPrompt(text, hint, nPhotos) {
    var list = B().topics.map(function (t) { return t.id + ' ' + t.name }).join('; ')
    return ['You are a patient AP Physics 1 tutor. A high-school student preparing for a final exam on Units 1 and 2 asks for help with a question' + (nPhotos ? ' shown in the ' + (nPhotos === 1 ? 'attached photo' : nPhotos + ' attached photos') : '') + '.',
      App.AI.SCOPE + ' If the question needs ideas outside that scope, say so in one sentence, explain only the part Units 1 and 2 cover, and do not teach the excluded topic.',
      'Work it step by step, numbering the steps: what the question asks; the physics idea and why it applies (describe the free-body diagram in words when forces matter, and state the sign convention); the working, with equations, numbers and units; the answer; a quick check that it makes sense; and the most common mistake on this kind of question. Keep it under 380 words.',
      'If the photo or text is unreadable or incomplete, say what is missing instead of guessing. If a photo shows names, grades or a school, do not repeat them.',
      STYLE,
      'Topics (id and name): ' + list + '.',
      'After the explanation, write one last line exactly in the form "TOPIC: <id>" with the one id from the list that the question mainly tests, or "TOPIC: none" when none fits.',
      '',
      'The student\'s question: ' + (text || '(in the photos)') + (hint ? '\nThe student thinks it is about topic ' + topicLabel(hint) + '.' : '')].join('\n')
  }
  function stripTopic(text) { return String(text || '').replace(/\n?[ \t]*TOPIC:[^\n]*\s*$/i, '').replace(/\n?[ \t]*TOPIC:[^\n]*$/i, '').trim() }
  function topicOf(text) { var m = /TOPIC:\s*([0-9]+\.[0-9]+|none)/i.exec(String(text || '')); return m && B().topic[m[1]] ? m[1] : null }
  function answerBox(text) { return h('div', { class: 'ask-answer', text: text }) }

  App.views.ask = function (el) {
    var st = S().state, sample = S().sample
    st.asks = Array.isArray(st.asks) ? st.asks : []
    var page = h('div', { class: 'page page-narrow fade-in' })
    var hd = hero('Help', 'Ask a question', 'Stuck on a homework or class question? Type it or add a photo. Claude explains it step by step, then you practice that topic with checked questions.')
    page.appendChild(hd.el)
    var status = h('div', { class: 'stack-sm' })
    page.appendChild(status)

    var text = h('textarea', { id: 'ask-text', rows: 5, placeholder: 'For example: A ball is thrown straight up at 12 m/s. How long until it comes back down?' })
    var hint = topicSelect('ask-topic', 'Let Claude work it out')
    var photos = picker('Add photos')
    var go = UI.btn('Explain step by step', { kind: 'primary' })
    go.type = 'submit'
    var stop = UI.btn('Stop', { kind: 'plain' })
    stop.type = 'button'; stop.hidden = true
    var out = h('div', { class: 'stack', 'aria-live': 'polite' })
    var form = h('form', { class: 'card stack' },
      field('Your question', text),
      photos.el,
      h('p', { class: 'fine', text: 'Crop out names, grades and your school before adding a photo.' }),
      field('Topic (optional)', hint),
      h('div', { class: 'row' }, go, stop))
    page.appendChild(form)
    page.appendChild(out)
    var hist = h('section', { class: 'section' })
    page.appendChild(hist)
    var inbox = h('section', { class: 'section' })
    page.appendChild(inbox)
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(hd.h1)

    var ctx = { db: null }, busy = false, ctl = null, waiting = !sample
    function drawStatus() {
      UI.clear(status)
      go.disabled = !sample || busy
      if (!sample && waiting) { status.appendChild(loading('Connecting to Claude…')); return }
      if (!sample) { status.appendChild(banner('warn', 'Claude is not available on this page right now, so questions cannot be answered here. The practice questions in the other tabs still work.')); return }
      if (ctx.owner) status.appendChild(banner('info', 'Questions you ask are kept in your progress. Your friends\' questions appear below for you to see.'))
      else if (canSend(ctx)) status.appendChild(banner('info', 'The page owner can see the questions you ask here, with any photos and Claude\'s answers.'))
      else status.appendChild(banner('info', 'Your questions stay in your own progress. The page owner cannot see them.'))
    }
    drawStatus()
    connect().then(function (c) { ctx = c; drawStatus(); drawInbox() })
    if (waiting) { // the page was opened on this tab, before Claude finished connecting
      var c0 = g.claude
      settle(c0 && typeof c0.use === 'function' ? c0.use('sample') : null, 20000).then(function (fn) {
        waiting = false
        if (fn && !S().sample) { S().sample = fn; document.documentElement.classList.add('has-ai') }
        sample = S().sample
        if (page.isConnected) drawStatus()
      })
    }

    function drawHistory() {
      UI.clear(hist)
      if (!st.asks.length) return
      hist.appendChild(h('div', { class: 'section-head' }, h('h2', { text: 'Your questions' }), h('p', { text: 'The last ' + KEEP_ASKS + ' are kept, newest first.' })))
      var list = h('div', { class: 'stack' })
      st.asks.forEach(function (a, i) {
        list.appendChild(h('details', { class: 'card ask-item' },
          h('summary', null, h('span', { class: 'ask-q', text: a.q || '(question in photos)' }), h('span', { class: 'fine', text: ' · ' + topicLabel(a.topic) + ' · ' + when(a.at) })),
          answerBox(a.a || ''),
          h('div', { class: 'row' },
            a.topic && B().topic[a.topic] ? UI.btn('Practice this topic', { kind: 'plain', cls: 'btn-sm', onclick: function () { out.scrollIntoView && out.scrollIntoView({ block: 'start' }); UI.clear(out); out.appendChild(practiceCard(a.topic)) } }) : null,
            UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () {
              st.asks.splice(i, 1); App.saveState(); drawHistory()
              if (a.shared && canSend(ctx)) ctx.db.doc('asks/' + ctx.uid + '/items/' + a.id).delete().catch(function () {})
            } }))))
      })
      hist.appendChild(list)
    }
    drawHistory()

    function share(rec, blobs) {
      if (!canSend(ctx) || ctx.owner) return // the owner's own questions stay in their progress
      upload(ctx, blobs).catch(function () { return [] }).then(function (ids) {
        var doc = { at: rec.at, q: rec.q, topic: rec.topic || '', a: rec.a, photos: ids }
        return ctx.db.doc('asks/' + ctx.uid + '/items/' + rec.id).set(doc).then(function () {
          rec.shared = true; App.saveState()
          return ctx.db.doc('asks/' + ctx.uid).set({ at: rec.at })
        }, function (e) { dropAssets(ctx, ids); if (refusedBy(ctx, e)) drawStatus() })
      }).catch(function () {})
    }

    stop.addEventListener('click', function () { if (ctl) ctl.abort() })
    form.addEventListener('submit', function (ev) {
      ev.preventDefault()
      if (busy || !sample) return
      var q = String(text.value || '').trim(), blobs = photos.blobs()
      if (!q && !blobs.length) { UI.toast('Type your question or add a photo first.'); text.focus(); return }
      busy = true; go.disabled = true; stop.hidden = false
      UI.clear(out)
      var box = answerBox('Thinking…'), card = h('section', { class: 'card stack-sm' }, h('p', { class: 'eyebrow', text: 'Claude\'s explanation' }), box,
        h('p', { class: 'fine', text: 'This answer is written by Claude and is not checked like the practice questions, so compare it with your notes.' }))
      out.appendChild(card)
      ctl = typeof AbortController !== 'undefined' ? new AbortController() : null
      var canImg = blobs.length && typeof sample.limits === 'function' ? Promise.resolve(sample.limits()).then(function (l) { return !!(l && l.images) }, function () { return false }) : Promise.resolve(false)
      canImg.then(function (imgOk) {
        if (blobs.length && !imgOk) {
          if (!q) throw { code: 'no_images' }
          UI.toast('Claude cannot read photos on this page, so only your typed question was sent.')
        }
        var useImgs = blobs.length && imgOk ? blobs : []
        var opts = { cache: false, onText: function (p) { box.textContent = stripTopic(p.text) || 'Thinking…' } }
        if (ctl) opts.signal = ctl.signal
        if (useImgs.length) opts.images = useImgs
        return sample(askPrompt(q, hint.value, useImgs.length), opts)
      }).then(function (r) {
        var full = (r && r.text) || '', ans = stripTopic(full), t = topicOf(full) || (hint.value && B().topic[hint.value] ? hint.value : null)
        box.textContent = ans || 'Claude did not answer. Try again in a moment.'
        if (!ans) return
        var rec = { id: newId(), at: Date.now(), q: q.slice(0, 1500), topic: t || '', a: ans.slice(0, 6000), photos: blobs.length }
        st.asks.unshift(rec)
        if (st.asks.length > KEEP_ASKS) st.asks.length = KEEP_ASKS
        if (t) noteAsked(t)
        App.saveState()
        out.appendChild(practiceCard(t))
        share(rec, blobs)
        text.value = ''; photos.clear(); hint.value = ''
        drawHistory()
      }).catch(function (e) {
        var code = e && e.code
        box.textContent = code === 'no_images' ? 'Claude cannot read photos on this page. Type the question instead.'
          : code === 'not_granted' ? 'Claude is not available on this page right now.'
          : code === 'rate_limited' ? 'Claude is busy right now. Wait a minute and try again.'
          : e && e.name === 'AbortError' ? 'Stopped.' : 'That did not work. Try again in a moment.'
        if (code === 'not_granted') { S().sample = null; sample = null; document.documentElement.classList.remove('has-ai'); drawStatus() }
      }).then(function () { busy = false; go.disabled = !sample; stop.hidden = true; ctl = null })
    })

    /** The owner's view: every question friends asked. */
    function drawInbox() {
      UI.clear(inbox)
      if (!ctx.owner || !ctx.db) return
      inbox.appendChild(h('div', { class: 'section-head' }, h('h2', { text: 'Questions your friends asked' }), h('p', { text: 'Only you can see this list. Questions from people who cannot save to this page do not appear here.' })))
      var box = h('div', { class: 'stack' }, loading())
      inbox.appendChild(box)
      listAll(ctx, 'asks').then(function (items) {
        items = items.filter(function (x) { return x.uid !== ctx.uid })
        return names(ctx, items.map(function (x) { return x.uid }).filter(function (u, i, a) { return a.indexOf(u) === i })).then(function (nm) {
          UI.clear(box)
          if (!items.length) { box.appendChild(h('p', { class: 'fine', text: 'No questions from friends yet.' })); return }
          items.forEach(function (x) {
            var d = x.data
            var item = h('details', { class: 'card ask-item' },
              h('summary', null, h('span', { class: 'ask-q', text: d.q || '(question in photos)' }), h('span', { class: 'fine', text: ' · ' + who(ctx, nm, x.uid) + ' · ' + topicLabel(d.topic) + ' · ' + when(d.at) })),
              thumbs(d.photos), answerBox(d.a || ''),
              h('div', { class: 'row' }, UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () {
                UI.confirm('Delete this question?', 'It is removed for good, with its photos.', 'Delete', true).then(function (yes) {
                  if (!yes) return
                  ctx.db.doc(x.path).delete().then(function () { dropAssets(ctx, d.photos); item.remove() }, function () { UI.toast('That could not be deleted. Try again.') })
                })
              } })))
            box.appendChild(item)
          })
        })
      }).catch(function () { UI.clear(box); box.appendChild(h('p', { class: 'fine', text: 'The questions could not be loaded. Try again later.' })) })
    }
  }

  // ======================================================================
  // Teacher format
  // ======================================================================
  var STATUS = { approved: { label: 'Approved', cls: 'chip-good' }, rejected: { label: 'Not used', cls: 'chip-bad' }, used: { label: 'Used in new questions', cls: 'chip-good' } }
  function statusOf(reviews, x) { var r = reviews[x.uid + '~' + x.id]; return (r && STATUS[r.status]) ? r.status : 'new' }
  function statusChip(s) { var m = STATUS[s]; return h('span', { class: 'chip ' + (m ? m.cls : ''), text: m ? m.label : 'Waiting for review' }) }

  App.views.format = function (el) {
    var page = h('div', { class: 'page page-narrow fade-in' })
    var hd = hero('Teacher format', 'How your teacher writes questions', 'Send photos of a worksheet, quiz or test so new class-style practice can match how your teacher asks questions. The page owner reviews every photo first.')
    page.appendChild(hd.el)
    page.appendChild(h('section', { class: 'card stack-sm' },
      h('h3', { text: 'Before you send' }),
      h('ul', { class: 'tight' },
        h('li', { text: 'Crop out names, grades, your school and your teacher\'s name.' }),
        h('li', { text: 'Do not send a test that other students still have to take.' }),
        h('li', { text: 'Photos teach the format only: how questions are worded, how many choices there are, what diagrams or graphs come with them, and how free response is laid out and graded. Questions in the photos are never copied.' }))))
    var body = h('div', { class: 'stack' }, loading('Checking what this page lets you do…'))
    page.appendChild(body)
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(hd.h1)

    connect().then(function (ctx) {
      UI.clear(body)
      if (!ctx.db) { body.appendChild(ctx.offline ? banner('warn', 'Sending photos works only on the published page.') : noAccess()); return }
      if (ctx.owner) { body.appendChild(queue(ctx)); body.appendChild(form(ctx)); return }
      if (!canSend(ctx) || !ctx.assets) { body.appendChild(noAccess()); return }
      body.appendChild(form(ctx))
      body.appendChild(mine(ctx))
    })

    function noAccess() {
      return h('section', { class: 'card stack-sm' },
        h('h3', { text: 'You cannot send photos from here' }),
        h('p', { text: 'Sending photos needs Contributor or Editor access to this page. The page owner can give Contributor access only to people in their own Claude organization.' }),
        h('p', { text: 'You can send the photos to the page owner yourself instead. Everything else on this page works for you.' }))
    }

    function form(ctx) {
      var unit = h('select', { id: 'fmt-unit' }, h('option', { value: '1', text: 'Unit 1: Kinematics' }), h('option', { value: '2', text: 'Unit 2: Force and translational dynamics' }), h('option', { value: '', text: 'Both, or not sure' }))
      var topic = topicSelect('fmt-topic', 'Not sure, or several topics')
      var kind = h('select', { id: 'fmt-kind' }, KINDS.map(function (k) { return h('option', { value: k, text: k }) }))
      var note = h('textarea', { id: 'fmt-note', rows: 4, placeholder: 'What stands out about the format? For example: every multiple-choice question has a graph, answers need units and 3 significant figures, free response asks you to justify with a free-body diagram.' })
      var photos = picker('Add photos')
      var send = UI.btn(ctx.owner ? 'Add to the approved list' : 'Send for review', { kind: 'primary' })
      send.type = 'submit'
      var msg = h('p', { class: 'fine', 'aria-live': 'polite' })
      var f = h('form', { class: 'card stack' },
        h('h3', { text: ctx.owner ? 'Add photos yourself' : 'Send photos' }),
        ctx.owner ? null : h('p', { class: 'fine', text: 'Only the page owner sees what you send, with your name. You can delete it while it is waiting for review.' }),
        photos.el,
        h('div', { class: 'grid grid-2' }, field('Unit', unit), field('What it shows', kind)),
        field('Topic (optional)', topic),
        field('About the format (optional)', note),
        h('div', { class: 'row' }, send), msg)
      f.addEventListener('submit', function (ev) {
        ev.preventDefault()
        var blobs = photos.blobs()
        if (!blobs.length) { UI.toast('Add at least one photo.'); return }
        if (!ctx.assets) { msg.textContent = 'Photos cannot be uploaded from here.'; return }
        send.disabled = true; msg.textContent = 'Sending…'
        var id = newId(), at = Date.now(), ids = []
        upload(ctx, blobs).then(function (r) {
          ids = r
          if (!ids.length) throw new Error('no photos')
          var doc = { at: at, unit: unit.value ? +unit.value : 0, topic: topic.value || '', kind: kind.value, note: String(note.value || '').trim().slice(0, 2000), photos: ids }
          return ctx.db.doc('formats/' + ctx.uid + '/items/' + id).set(doc)
        }).then(function () {
          ctx.db.doc('formats/' + ctx.uid).set({ at: at }).catch(function () {})
          if (ctx.owner) return ctx.db.doc('reviews/' + ctx.uid + '~' + id).set({ status: 'approved', at: Date.now() })
        }).then(function () {
          photos.clear(); note.value = ''; topic.value = ''
          msg.textContent = ''
          UI.toast(ctx.owner ? 'Added to the approved photos.' : 'Sent. The page owner will review it.')
          App.rerender(true)
        }, function (e) {
          dropAssets(ctx, ids)
          if (refusedBy(ctx, e)) { UI.clear(f); f.appendChild(noAccess()); return }
          msg.textContent = e && e.code === 'unsupported_type' ? String(e.message || 'That kind of file cannot be uploaded.') : 'That did not send. Try again in a moment.'
        }).then(function () { send.disabled = false })
      })
      return f
    }

    /** This visitor's own photos and what the owner decided. */
    function mine(ctx) {
      var sec = h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'What you sent' })))
      var box = h('div', { class: 'stack' }, loading())
      sec.appendChild(box)
      Promise.all([listMine(ctx, 'formats'), reviewsOf(ctx)]).then(function (r) {
        UI.clear(box)
        if (!r[0].length) { box.appendChild(h('p', { class: 'fine', text: 'Nothing yet.' })); return }
        r[0].forEach(function (x) { box.appendChild(card(ctx, x, statusOf(r[1], x), {}, false)) })
      }, function () { UI.clear(box); box.appendChild(h('p', { class: 'fine', text: 'Your photos could not be loaded.' })) })
      return sec
    }

    /** The owner's review queue: new photos first, then the approved and the rejected ones. */
    function queue(ctx) {
      var sec = h('section', { class: 'section' })
      var head = h('div', { class: 'section-head' }, h('h2', { text: 'Review queue' }), h('p', { text: 'Only you can see this. Approve the photos that show your teacher\'s format. When you want new questions in that format, ask Claude to "use the approved teacher-format photos".' }))
      var tabs = h('div', { class: 'seg', role: 'group', 'aria-label': 'Show' }), box = h('div', { class: 'stack' }, loading())
      sec.appendChild(head); sec.appendChild(tabs); sec.appendChild(box)
      var all = [], reviews = {}, nm = {}, show = 'new'
      function draw() {
        UI.clear(tabs); UI.clear(box)
        var counts = { 'new': 0, approved: 0, rejected: 0 }
        all.forEach(function (x) { var s = statusOf(reviews, x); counts[s === 'used' ? 'approved' : s]++ })
        ;[['new', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Not used']].forEach(function (o) {
          tabs.appendChild(h('button', { type: 'button', class: 'seg-b', 'aria-pressed': String(show === o[0]), onclick: function () { show = o[0]; draw() } }, o[1] + ' (' + counts[o[0]] + ')'))
        })
        var list = all.filter(function (x) { var s = statusOf(reviews, x); return (s === 'used' ? 'approved' : s) === show })
        if (!list.length) { box.appendChild(h('p', { class: 'fine', text: show === 'new' ? 'Nothing is waiting for review.' : 'None yet.' })); return }
        list.forEach(function (x) { box.appendChild(card(ctx, x, statusOf(reviews, x), nm, true, decide)) })
      }
      function decide(x, status) {
        var key = 'reviews/' + x.uid + '~' + x.id
        var p = status === 'delete'
          ? ctx.db.doc(x.path).delete().then(function () { dropAssets(ctx, x.data.photos); all = all.filter(function (y) { return y !== x }); return ctx.db.doc(key).delete().catch(function () {}) })
          : ctx.db.doc(key).set({ status: status, at: Date.now() }).then(function () { reviews[x.uid + '~' + x.id] = { status: status } })
        return p.then(draw, function () { UI.toast('That did not save. Try again.') })
      }
      Promise.all([listAll(ctx, 'formats'), reviewsOf(ctx)]).then(function (r) {
        all = r[0]; reviews = r[1]
        return names(ctx, all.map(function (x) { return x.uid }).filter(function (u, i, a) { return a.indexOf(u) === i })).then(function (m) { nm = m; draw() })
      }).catch(function () { UI.clear(box); box.appendChild(h('p', { class: 'fine', text: 'The photos could not be loaded. Try again later.' })) })
      return sec
    }

    function card(ctx, x, status, nm, owner, decide) {
      var d = x.data, bits = [d.kind, d.unit ? 'Unit ' + d.unit : 'Both units', d.topic ? topicLabel(d.topic) : null, when(d.at)].filter(Boolean)
      var c = h('article', { class: 'card stack-sm fmt-card' },
        h('div', { class: 'row' }, owner ? h('b', { text: who(ctx, nm, x.uid) }) : null, h('span', { class: 'fine', text: bits.join(' · ') }), h('span', { class: 'spacer' }), statusChip(status)),
        thumbs(d.photos),
        d.note ? h('p', { class: 'fmt-note', text: d.note }) : null)
      var row = h('div', { class: 'row' })
      if (owner) {
        if (status !== 'approved' && status !== 'used') row.appendChild(UI.btn('Approve', { kind: 'primary', cls: 'btn-sm', onclick: function () { decide(x, 'approved') } }))
        if (status !== 'rejected') row.appendChild(UI.btn('Don\'t use', { kind: 'plain', cls: 'btn-sm', onclick: function () { decide(x, 'rejected') } }))
        row.appendChild(UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () { UI.confirm('Delete these photos?', 'They are removed for good.', 'Delete', true).then(function (yes) { if (yes) decide(x, 'delete') }) } }))
      } else if (status === 'new') {
        row.appendChild(UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () {
          UI.confirm('Delete these photos?', 'They are removed before the page owner reviews them.', 'Delete', true).then(function (yes) {
            if (!yes) return
            ctx.db.doc(x.path).delete().then(function () { dropAssets(ctx, d.photos); c.remove() }, function () { UI.toast('That could not be deleted. Try again.') })
          })
        } }))
      }
      if (row.childNodes.length) c.appendChild(row)
      return c
    }
  }

  App.Community = { connect: connect, shrink: shrink, askPrompt: askPrompt, topicOf: topicOf, stripTopic: stripTopic }
})(window)
