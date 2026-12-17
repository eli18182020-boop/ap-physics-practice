/* Two tabs that involve other people.
   - "Ask a question": Claude explains a question (typed, or photographed) step by step, and the page builds practice
     on its topic for the person who asked. Their questions are kept in their own saved progress.
   - "Teacher format": photos of how a teacher writes questions, sent to the page owner, who approves or rejects each
     one. Approved photos are used, when the owner asks Claude, to write new class-style questions in that format.
   What people send is also stored where only the page owner can read it:
     asks/<id> and formats/<id>        an index entry per person, so the owner can find them (written first)
     asks/<id>/items/<item>            a question: { at, q, topic, a, photos: [asset ids] }
     formats/<id>/items/<item>         photos: { at, unit, topic, kind, note, photos: [asset ids] }
     reviews/<id>/items/<item>         the owner's decision on a format item: { status, at, photos, note }; only the
                                       owner writes it, and it records exactly which photos were approved
   The platform lets only the owner, Editors, and Contributors in the owner's organization write there. Everyone else
   can still ask questions; those are kept in their browser, and the page says so. Text from Claude and from other
   people is shown as text only. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, Engine = g.Engine
  var App = g.App = g.App || {}
  function S() { return App.S }
  function B() { return App.S.B }
  var MAX_PHOTOS = 6, MAX_SIDE = 1600, KEEP_ASKS = 20, MAX_Q = 1000, MAX_A = 3000, KEEP_GONE = 60
  var KINDS = ['Multiple choice', 'Free response', 'Lab or experiment', 'Worksheet or homework', 'Quiz or test']

  // ---------- the shared store: what is sent to the page owner ----------
  var hub = null
  function settle(p, ms) { return new Promise(function (res) { var t = setTimeout(function () { res(null) }, ms); Promise.resolve(p).then(function (v) { clearTimeout(t); res(v) }, function () { clearTimeout(t); res(null) }) }) }
  /** Resolves once per page load: { db, user, assets, uid, owner, readOnly } (db null when there is no shared store;
      offline when the page is not running as a published artifact at all). */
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
        // can() does not know for people outside the owner's organization: try one small write to find out (each
        // visit, so a friend the owner has just given access to can send at once)
        return probe(ctx).then(function (no) { ctx.readOnly = no; return ctx })
      })
    }).catch(function () { return { db: null } })
    return hub
  }
  /** This visitor can write now: drop store.js's note that they could not, so progress saves to the database from the next visit. */
  function forgetReadOnly(uid) {
    try { var m = JSON.parse(g.localStorage.getItem('ap1-final.readonly') || 'null'); if (m && m.uid === uid) g.localStorage.removeItem('ap1-final.readonly') } catch (e) {}
  }
  /** Resolves true when the database refuses this visitor's write to their own index entry. */
  function probe(ctx) {
    return new Promise(function (res) {
      var t = setTimeout(function () { res(false) }, 8000)
      try {
        ctx.db.doc('asks/' + ctx.uid).set({ at: Date.now() }).then(function () { clearTimeout(t); forgetReadOnly(ctx.uid); res(false) }, function (e) { clearTimeout(t); res(!!(e && e.code === 'invalid_argument')) })
      } catch (e) { clearTimeout(t); res(false) }
    })
  }
  /** The database refuses a write it does not allow as invalid_argument: from then on this visitor sends nothing. */
  function refusedBy(ctx, e) { if (e && e.code === 'invalid_argument') { ctx.readOnly = true; return true } return false }
  function canSend(ctx) { return !!(ctx && ctx.db && !ctx.readOnly) }
  function newId() { return Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36) }
  function blobUrl(id) { return '/_blob/' + encodeURIComponent(id) }
  /** Photo ids from a document someone else wrote: only plain id strings. */
  function cleanIds(list) {
    return Array.isArray(list) ? list.filter(function (id) { return typeof id === 'string' && id.length > 0 && id.length < 200 && id !== '.' && id !== '..' && id.indexOf('/') < 0 }).slice(0, 12) : []
  }
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max) : '' }
  function names(ctx, uids) {
    if (!ctx.user || typeof ctx.user.profiles !== 'function' || !uids.length) return Promise.resolve({})
    return settle(ctx.user.profiles(uids), 8000).then(function (m) { return m || {} })
  }
  function who(ctx, map, uid) { return uid === ctx.uid ? 'You' : (map[uid] && map[uid].name) || 'A friend' }
  function uniq(list) { return list.filter(function (u, i, a) { return a.indexOf(u) === i }) }
  function itemsOf(ctx, prefix, uid, n) {
    return ctx.db.collection(prefix + '/' + uid + '/items').orderBy('at', 'desc').limit(n).get().then(function (s) {
      return s.docs.map(function (x) { return { uid: uid, id: x.id, path: prefix + '/' + uid + '/items/' + x.id, data: x.data() || {} } }).filter(function (x) { return x.data.at > 0 })
    })
  }
  /** Every item under prefix/<person>/items, newest first, for the owner. One person's list failing hides only theirs. */
  function listAll(ctx, prefix) {
    return ctx.db.collection(prefix).get().then(function (snap) {
      return Promise.all(snap.docs.map(function (d) { return itemsOf(ctx, prefix, d.id, 100).catch(function () { return [] }) }))
    }).then(function (lists) { return [].concat.apply([], lists).sort(function (a, b) { return (b.data.at || 0) - (a.data.at || 0) }) })
  }
  function listMine(ctx, prefix) { return itemsOf(ctx, prefix, ctx.uid, 50) }
  /** The owner's decisions for these people's format items: { '<uid>/<item>': review }. */
  function reviewsOf(ctx, uids) {
    return Promise.all(uids.map(function (u) {
      return ctx.db.collection('reviews/' + u + '/items').get().then(function (s) { return s.docs.map(function (d) { return [u + '/' + d.id, d.data() || {}] }) }, function () { return [] })
    })).then(function (lists) { var m = {}; lists.forEach(function (l) { l.forEach(function (p) { m[p[0]] = p[1] }) }); return m })
  }
  /** Uploads photos (when this visitor may). Resolves { ids, failed, error }: the ids of the photos that uploaded. */
  function upload(ctx, blobs) {
    if (!ctx.assets || !blobs.length) return Promise.resolve({ ids: [], failed: blobs.length, error: null })
    var error = null
    return Promise.all(blobs.map(function (b) {
      return Promise.resolve().then(function () { return ctx.assets.upload(b) }).then(function (r) { return r && r.id }, function (e) { error = error || e; return null })
    })).then(function (ids) { var ok = ids.filter(Boolean); return { ids: ok, failed: blobs.length - ok.length, error: error } })
  }
  function dropAssets(ctx, ids) { if (ctx.assets && ids && ids.length) ids.forEach(function (id) { try { Promise.resolve(ctx.assets.delete(id)).catch(function () {}) } catch (e) {} }) }
  function sameList(a, b) { return JSON.stringify(cleanIds(a).slice().sort()) === JSON.stringify(cleanIds(b).slice().sort()) }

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
    var blobs = [], urls = [], gone = false
    var input = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr-only', id: 'ph-' + newId(), tabindex: '-1', 'aria-hidden': 'true' })
    var row = h('div', { class: 'ph-row' }), note = h('p', { class: 'fine', 'aria-live': 'polite' })
    var lab = h('label', { class: 'btn btn-plain', for: input.id, tabindex: '0', role: 'button', onkeydown: function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); input.click() } } }, h('span', { text: label }))
    function draw() {
      UI.clear(row)
      blobs.forEach(function (b, i) {
        row.appendChild(h('figure', { class: 'ph' }, h('img', { src: urls[i], alt: 'Photo ' + (i + 1) }),
          h('button', { type: 'button', class: 'ph-x', 'aria-label': 'Remove photo ' + (i + 1), onclick: function () { URL.revokeObjectURL(urls[i]); blobs.splice(i, 1); urls.splice(i, 1); draw(); note.textContent = ''; lab.focus() } }, '×')))
      })
    }
    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || [])
      input.value = ''
      Promise.all(files.map(shrink)).then(function (out) {
        if (gone) return
        var bad = 0, over = 0
        out.forEach(function (b) {
          if (!b) { bad++; return }
          if (blobs.length >= MAX_PHOTOS) { over++; return } // checked here, after reading, so two quick picks cannot pass the limit
          blobs.push(b); urls.push(URL.createObjectURL(b))
        })
        note.textContent = [over ? 'Up to ' + MAX_PHOTOS + ' photos. The rest were left out.' : '', bad ? (bad === 1 ? 'One file' : bad + ' files') + ' could not be opened. Try a JPEG or PNG, or a screenshot of the photo.' : ''].join(' ').trim()
        draw()
      })
    })
    return { el: h('div', { class: 'stack-sm' }, h('div', { class: 'row' }, lab, input), row, note), blobs: function () { return blobs.slice() },
      clear: function () { urls.forEach(function (u) { URL.revokeObjectURL(u) }); blobs = []; urls = []; draw(); note.textContent = '' },
      dispose: function () { gone = true; urls.forEach(function (u) { URL.revokeObjectURL(u) }); blobs = []; urls = [] } }
  }
  /** Thumbnails of stored photos; each opens full size in a dialog. */
  function thumbs(list) {
    var ids = cleanIds(list)
    if (!ids.length) return null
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
  function topicSelect(id, first, all) {
    var sel = h('select', { id: id })
    sel.appendChild(h('option', { value: '', text: first }))
    ;(all ? (B().allUnits || B().units) : B().units).forEach(function (u) {
      var grp = h('optgroup', { label: 'Unit ' + u.unit + ': ' + u.name })
      ;(all ? (B().allTopics || B().topics) : B().topics).filter(function (t) { return t.unit === u.unit }).forEach(function (t) { grp.appendChild(h('option', { value: t.id, text: t.id + ' ' + t.name })) })
      sel.appendChild(grp)
    })
    return sel
  }
  function topicLabel(t) { var x = B().topic[t]; return x ? t + ' ' + x.name : 'Outside AP Physics 1' }
  function when(at) { return typeof at === 'number' && at > 0 ? UI.fmtDate(at) : '' }
  function field(label, ctl, hint) { return h('label', { class: 'field' }, h('span', { class: 'label', text: label }), ctl, hint ? h('span', { class: 'fine', text: hint }) : null) }
  function banner(kind, text) { return h('p', { class: 'note note-' + kind, text: text }) }
  function loading(text) { return h('p', { class: 'fine', text: text || 'Loading…' }) }
  /** Builds one card from someone else's document; a malformed one becomes a short note instead of hiding the list. */
  function safely(build, x) { try { return build(x) } catch (e) { return h('p', { class: 'fine', text: 'One item could not be shown.' }) } }
  function focusSoon(el) { if (el) setTimeout(function () { if (el.isConnected) { if (!el.hasAttribute('tabindex') && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute('tabindex', '-1'); try { el.focus() } catch (e) {} } }, 0) }

  // ---------- practice built on what someone asked ----------
  var DAY = 86400000
  /** Remembers that this person asked about topic t, so their follow-up quizzes lean toward it. */
  function noteAsked(t) {
    var st = S().state
    if (!B().topic[t] || (App.hasPractice && !App.hasPractice(t))) return // only topics practice can lean toward
    st.asked = st.asked || {}
    var a = st.asked[t] || (st.asked[t] = { n: 0 })
    a.n++; a.last = Math.floor(Date.now() / DAY)
  }
  function practiceCard(t) {
    var x = B().topic[t]
    if (!x) return h('section', { class: 'card stack-sm' }, h('h3', { text: 'Practice' }), h('p', { class: 'fine', text: 'This question is outside AP Physics 1, so there is no practice for it here.' }))
    if (App.hasPractice && !App.hasPractice(t)) return h('section', { class: 'card stack-sm ask-practice' },
      h('p', { class: 'eyebrow', text: 'Learn this topic' }), h('h3', { text: topicLabel(t) }),
      h('p', { class: 'fine', text: 'Unit ' + x.unit + ' is not on your final. Its practice questions are on their way; the lesson and review card teach it now.' }),
      h('div', { class: 'row' },
        App.learnReady && App.learnReady(t) ? h('a', { class: 'btn btn-primary', href: '#learn-' + t }, UI.icon('book'), h('span', { text: 'Open the lesson' })) : null,
        B().notes && B().notes[t] ? UI.btn('Review card', { kind: 'plain', icon: 'book', onclick: function () { App.openNote(t) } }) : null))
    var stat = Engine.analyze(S().state, null).topics.filter(function (s) { return s.id === t })[0], lv = stat && App.LEVEL[stat.level]
    return h('section', { class: 'card stack-sm ask-practice' },
      h('p', { class: 'eyebrow', text: 'Practice on this topic' }),
      h('h3', { text: topicLabel(t) }),
      lv ? h('div', { class: 'meta' }, h('span', { class: 'chip ' + lv.cls, text: lv.label })) : null,
      h('p', { class: 'fine', text: 'Checked questions from the question bank, with explanations. Your next follow-up quizzes on the Multiple choice and Results tabs also lean toward this topic.' }),
      h('div', { class: 'row' },
        UI.btn('Practice 6 questions', { kind: 'primary', icon: 'play', onclick: function () { var f = {}; f[t] = 6; App.start({ kind: 'followup', title: 'Practice: ' + x.name, focus: f, branch: [], long: 0, short: 0, mode: 'study', timed: false }) } }),
        UI.btn('Adaptive practice', { kind: 'plain', onclick: function () { S().state.adScope = t; App.saveState(); App.go('adaptive') } }),
        UI.btn('Review card', { kind: 'plain', icon: 'book', onclick: function () { if (B().notes && B().notes[t]) App.openNote(t); else App.go('unit-' + x.unit) } })))
  }

  // ======================================================================
  // Ask a question
  // ======================================================================
  var STYLE = 'Write plain text only: no Markdown, no asterisks, no LaTeX. Write formulas like v = v0 + at, a = F_net/m and 6.67 × 10^-11. Speak to the student as "you".'
  function askPrompt(text, hint, nPhotos) {
    var list = (B().allTopics || B().topics).map(function (t) { return t.id + ' ' + t.name }).join('; ')
    return ['You are a patient AP Physics 1 tutor. A high-school student taking AP Physics 1 (their semester final covers Units 1 and 2) asks for help with a question' + (nPhotos ? ' shown in the ' + (nPhotos === 1 ? 'attached photo' : nPhotos + ' attached photos') : '') + '.',
      App.AI.SCOPE + ' If the question needs ideas outside that scope or outside AP Physics 1, say so in one sentence, explain only the part the scope covers, and do not teach the excluded topic.',
      'Work it step by step, numbering the steps: what the question asks; the physics idea and why it applies (describe the free-body diagram in words when forces matter, and state the sign convention); the working, with equations, numbers and units; the answer; a quick check that it makes sense; and the most common mistake on this kind of question. Keep it under 380 words.',
      'If the photo or text is unreadable or incomplete, say what is missing instead of guessing. If a photo shows names, grades or a school, do not repeat them.',
      STYLE,
      'Topics (id and name): ' + list + '.',
      'After the explanation, write one last line exactly in the form "TOPIC: <id>" with the one id from the list that the question mainly tests, or "TOPIC: none" when none fits.',
      '',
      'The student\'s question: ' + (text || '(in the photos)') + (hint ? '\nThe student thinks it is about topic ' + topicLabel(hint) + '.' : '')].join('\n')
  }
  // a line that holds only the topic marker, maybe with stray Markdown around it: "TOPIC: 2.5", "**TOPIC:** `2.5`"
  var TOPIC_SRC = '^[ \\t>#*_`~-]*TOPIC[ \\t*_`]*:[ \\t*_`]*([0-9]+\\.[0-9]+|none)?[ \\t*_`.]*$'
  /** The answer without its topic line(s). While streaming (partial), a last line that may be the start of one is hidden too. */
  function stripTopic(text, partial) {
    var s = String(text || '').replace(new RegExp(TOPIC_SRC, 'gim'), '')
    if (partial) s = s.replace(/(^|\n)[ \t>#*_`~-]*T(O(P(I(C[^\n]*)?)?)?)?$/, '')
    return s.replace(/\n{3,}/g, '\n\n').trim()
  }
  /** The topic id from the last topic line, when it names a topic of the course. */
  function topicOf(text) {
    var m, last = null, re = new RegExp(TOPIC_SRC, 'gim'), s = String(text || '')
    while ((m = re.exec(s))) { last = m[1] || null; if (m.index === re.lastIndex) re.lastIndex++ }
    return last && B().topic[last] ? last : null
  }
  function answerBox(text) { return h('div', { class: 'ask-answer', text: text }) }
  /** Forget a question: removed from progress by id, and remembered as deleted so another device's copy does not bring it back. */
  function forgetAsk(id) {
    var st = S().state, k = -1
    st.asks = Array.isArray(st.asks) ? st.asks : []
    st.asks.forEach(function (x, i) { if (x && x.id === id) k = i })
    var rec = k >= 0 ? st.asks.splice(k, 1)[0] : null
    st.asksGone = Array.isArray(st.asksGone) ? st.asksGone : []
    if (st.asksGone.indexOf(id) < 0) st.asksGone.push(id)
    if (st.asksGone.length > KEEP_GONE) st.asksGone.splice(0, st.asksGone.length - KEEP_GONE)
    App.saveState()
    return rec
  }
  function findAsk(id) { var list = S().state.asks || []; for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i]; return null }

  App.views.ask = function (el) {
    var st = S().state, sample = S().sample
    if (!Array.isArray(st.asks)) st.asks = []
    var page = h('div', { class: 'page page-narrow fade-in' })
    var hd = hero('Help', 'Ask a question', 'Stuck on a homework or class question? Type it or add a photo. Claude explains it step by step, then you practice that topic with checked questions.')
    page.appendChild(hd.el)
    var status = h('div', { class: 'stack-sm' })
    page.appendChild(status)

    var text = h('textarea', { id: 'ask-text', rows: 5, maxlength: String(MAX_Q), placeholder: 'For example: A ball is thrown straight up at 12 m/s. How long until it comes back down?' })
    var hint = topicSelect('ask-topic', 'Let Claude work it out', true)
    var photos = picker('Add photos')
    var go = UI.btn('Explain step by step', { kind: 'primary' })
    go.type = 'submit'
    var stop = UI.btn('Stop', { kind: 'plain' })
    stop.type = 'button'; stop.hidden = true
    var out = h('div', { class: 'stack' }), live = h('p', { class: 'sr-only', 'aria-live': 'polite' })
    var form = h('form', { class: 'card stack' },
      field('Your question', text),
      photos.el,
      h('p', { class: 'fine', text: 'Crop out names, grades and your school before adding a photo.' }),
      field('Topic (optional)', hint),
      h('div', { class: 'row' }, go, stop),
      h('p', { class: 'fine', text: App.AI.CONSENT }))
    page.appendChild(form)
    page.appendChild(live)
    page.appendChild(out)
    var hist = h('section', { class: 'section' })
    page.appendChild(hist)
    var earlier = h('section', { class: 'section' })
    page.appendChild(earlier)
    var inbox = h('section', { class: 'section' })
    page.appendChild(inbox)
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(hd.h1)

    var ctx = { db: null }, ready = false, busy = false, ctl = null, waiting = !sample
    S().cleanup = function () { photos.dispose(); if (ctl) ctl.abort() }
    function drawStatus() {
      UI.clear(status)
      go.disabled = !sample || busy
      if (!sample && waiting) { status.appendChild(loading('Connecting to Claude…')); return }
      if (!sample) { status.appendChild(banner('warn', 'Claude is not available on this page right now, so questions cannot be answered here. The practice questions in the other tabs still work.')); return }
      if (!ready) status.appendChild(loading('Checking who can see your questions…'))
      else if (ctx.owner) status.appendChild(banner('info', 'Questions you ask are kept in your progress. Your friends\' questions appear below for you to see.'))
      else if (canSend(ctx)) status.appendChild(banner('info', ctx.assets ? 'The page owner can see the questions you ask here, with any photos and Claude\'s answers.' : 'The page owner can see the questions you ask here and Claude\'s answers, but not your photos.'))
      else status.appendChild(banner('info', 'Your questions are kept in this browser only. The page owner cannot see them.'))
    }
    drawStatus()
    connect().then(function (c) { ctx = c; ready = true; if (!page.isConnected) return; drawStatus(); drawEarlier(); drawInbox() })
    if (waiting) { // the page was opened on this tab, before Claude finished connecting
      var c0 = g.claude, asked = c0 && typeof c0.use === 'function' ? Promise.resolve(c0.use('sample')).catch(function () { return null }) : null
      var take = function (fn) {
        if (fn && !S().sample) { S().sample = fn; document.documentElement.classList.add('has-ai') }
        sample = S().sample
        if (page.isConnected) drawStatus()
      }
      settle(asked, 20000).then(function (fn) {
        waiting = false
        take(fn)
        // Claude can take more than 20 s to connect: if it does, the form still lights up when it arrives
        if (!fn && asked) asked.then(function (late) { if (late) take(late) })
      })
    }

    /** Removes a question this person sent to the owner, with its photos. */
    function unsend(id, photoIds) {
      connect().then(function (c) {
        if (!canSend(c) || c.owner) return
        c.db.doc('asks/' + c.uid + '/items/' + id).delete().then(function () { dropAssets(c, photoIds) }, function () {})
      })
    }
    function drawHistory() {
      UI.clear(hist)
      var list0 = S().state.asks || []
      if (!list0.length) return
      hist.appendChild(h('div', { class: 'section-head' }, h('h2', { text: 'Your questions' }), h('p', { text: 'The last ' + KEEP_ASKS + ' are kept here, newest first.' })))
      var list = h('div', { class: 'stack' })
      list0.forEach(function (a) {
        if (!a || !a.id) return
        list.appendChild(h('details', { class: 'card ask-item' },
          h('summary', null, h('span', { class: 'ask-q', text: a.q || '(question in photos)' }), h('span', { class: 'fine', text: ' · ' + topicLabel(a.topic) + ' · ' + when(a.at) })),
          answerBox(a.a || ''),
          h('div', { class: 'row' },
            a.topic && B().topic[a.topic] ? UI.btn('Practice this topic', { kind: 'plain', cls: 'btn-sm', onclick: function () {
              if (busy) { UI.toast('Wait for Claude to finish this explanation first.'); return }
              UI.clear(out); out.appendChild(practiceCard(a.topic)); if (out.scrollIntoView) out.scrollIntoView({ block: 'start' }); focusSoon(out.querySelector('h3'))
            } }) : null,
            UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () {
              var rec = forgetAsk(a.id)
              if (rec && rec.shared) unsend(rec.id, rec.photoIds) // a send still running is undone when it finishes
              drawHistory(); focusSoon(hist.querySelector('h2') || hd.h1)
            } }))))
      })
      hist.appendChild(list)
    }
    drawHistory()

    /** Questions this person sent that are no longer in their last KEEP_ASKS, so they can still delete them. */
    function drawEarlier() {
      UI.clear(earlier)
      if (!canSend(ctx) || ctx.owner) return
      listMine(ctx, 'asks').then(function (items) {
        var mine = {}
        ;(S().state.asks || []).forEach(function (a) { if (a) mine[a.id] = 1 })
        items = items.filter(function (x) { return !mine[x.id] })
        UI.clear(earlier)
        if (!items.length || !page.isConnected) return
        var head = h('h2', { text: 'Sent earlier' })
        earlier.appendChild(h('div', { class: 'section-head' }, head, h('p', { text: 'Older questions the page owner can still see.' })))
        var list = h('div', { class: 'stack' })
        items.forEach(function (x) {
          list.appendChild(safely(function (x) {
            var d = x.data, item = h('details', { class: 'card ask-item' },
              h('summary', null, h('span', { class: 'ask-q', text: str(d.q, MAX_Q) || '(question in photos)' }), h('span', { class: 'fine', text: ' · ' + topicLabel(d.topic) + ' · ' + when(d.at) })),
              answerBox(str(d.a, MAX_A)))
            item.appendChild(h('div', { class: 'row' }, UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () {
              ctx.db.doc(x.path).delete().then(function () { dropAssets(ctx, cleanIds(d.photos)); item.remove(); focusSoon(head) }, function () { UI.toast('That could not be deleted. Try again.') })
            } })))
            return item
          }, x))
        })
        earlier.appendChild(list)
      }, function () {})
    }

    /** Sends a question to the page owner. The index entry goes first, so the owner always finds the question. */
    function share(rec, blobs) {
      var c = ctx, ids = []
      rec.sharing = true
      function done(sent) {
        var cur = findAsk(rec.id)
        if (!cur) { if (sent) unsend(rec.id, ids); else dropAssets(c, ids); return } // deleted while it was being sent
        delete cur.sharing
        if (sent) { cur.shared = true; cur.photoIds = ids }
        App.saveState()
      }
      upload(c, c.assets ? blobs : []).then(function (r) {
        ids = r.ids
        return c.db.doc('asks/' + c.uid).set({ at: rec.at }).then(function () {
          return c.db.doc('asks/' + c.uid + '/items/' + rec.id).set({ at: rec.at, q: rec.q, topic: rec.topic || '', a: rec.a, photos: ids })
        })
      }).then(function () { done(true) }, function (e) {
        dropAssets(c, ids); ids = []
        if (refusedBy(c, e) && page.isConnected) drawStatus()
        done(false)
      })
    }

    stop.addEventListener('click', function () { if (ctl) ctl.abort() })
    form.addEventListener('submit', function (ev) {
      ev.preventDefault()
      if (busy || !sample) return
      var q = String(text.value || '').trim().slice(0, MAX_Q), blobs = photos.blobs()
      if (!q && !blobs.length) { UI.toast('Type your question or add a photo first.'); text.focus(); return }
      var willShare = ready && canSend(ctx) && !ctx.owner // decided now, matching what the banner said when they pressed the button
      busy = true; go.disabled = true; stop.hidden = false
      UI.clear(out)
      var box = answerBox('Thinking…')
      box.setAttribute('aria-busy', 'true')
      out.appendChild(h('section', { class: 'card stack-sm' }, h('p', { class: 'eyebrow', text: 'Claude\'s explanation' }), box,
        h('p', { class: 'fine', text: 'This answer is written by Claude and is not checked like the practice questions, so compare it with your notes.' })))
      live.textContent = 'Claude is writing an explanation.'
      ctl = typeof AbortController !== 'undefined' ? new AbortController() : null
      var canImg = blobs.length && typeof sample.limits === 'function' ? Promise.resolve().then(function () { return sample.limits() }).then(function (l) { return !!(l && l.images) }, function () { return false }) : Promise.resolve(false)
      canImg.then(function (imgOk) {
        if (blobs.length && !imgOk) {
          if (!q) throw { code: 'no_images' }
          UI.toast('Claude cannot read photos on this page, so it answered from your typed question.')
        }
        var useImgs = blobs.length && imgOk ? blobs : []
        var opts = { cache: false, onText: function (p) { box.textContent = stripTopic(p && p.text, true) || 'Thinking…' } }
        if (ctl) opts.signal = ctl.signal
        if (useImgs.length) opts.images = useImgs
        return sample(askPrompt(q, hint.value, useImgs.length), opts)
      }).then(function (r) {
        var full = (r && r.text) || '', ans = stripTopic(full).slice(0, MAX_A), t = topicOf(full) || (hint.value && B().topic[hint.value] ? hint.value : null)
        box.textContent = ans || 'Claude did not answer. Try again in a moment.'
        live.textContent = ans ? 'Claude\'s explanation is ready.' : 'Claude did not answer.'
        if (!ans) return
        var rec = { id: newId(), at: Date.now(), q: q, topic: t || '', a: ans, photos: blobs.length }
        var list = S().state.asks = Array.isArray(S().state.asks) ? S().state.asks : []
        list.unshift(rec)
        if (list.length > KEEP_ASKS) list.length = KEEP_ASKS // ones sent to the owner stay listed under "Sent earlier"
        if (t) noteAsked(t)
        App.saveState()
        out.appendChild(practiceCard(t))
        if (willShare && page.isConnected) share(rec, blobs)
        text.value = ''; photos.clear(); hint.value = ''
        drawHistory()
      }).catch(function (e) {
        // the button stays on: Claude.ai may ask again after a reload, and the message says how
        box.textContent = e && e.code === 'no_images' ? 'Claude cannot read photos on this page. Type the question instead.' : App.AI.failText(e)
        live.textContent = box.textContent
      }).then(function () {
        busy = false; stop.hidden = true; ctl = null; box.removeAttribute('aria-busy')
        if (page.isConnected) drawStatus()
      })
    })

    /** The owner's view: every question friends asked. */
    function drawInbox() {
      UI.clear(inbox)
      if (!ctx.owner || !ctx.db) return
      var head = h('h2', { text: 'Questions your friends asked' })
      inbox.appendChild(h('div', { class: 'section-head' }, head, h('p', { text: 'Only you can see this list. Friends who cannot save to this page (Viewers, and anyone outside your Claude organization) keep their questions in their own browser, so theirs do not appear here.' })))
      var box = h('div', { class: 'stack' }, loading())
      inbox.appendChild(box)
      listAll(ctx, 'asks').then(function (items) {
        items = items.filter(function (x) { return x.uid !== ctx.uid })
        return names(ctx, uniq(items.map(function (x) { return x.uid }))).then(function (nm) {
          UI.clear(box)
          if (!items.length) { box.appendChild(h('p', { class: 'fine', text: 'No questions from friends yet.' })); return }
          items.forEach(function (x) {
            box.appendChild(safely(function (x) {
              var d = x.data, pics = cleanIds(d.photos)
              var item = h('details', { class: 'card ask-item' },
                h('summary', null, h('span', { class: 'ask-q', text: str(d.q, MAX_Q) || '(question in photos)' }), h('span', { class: 'fine', text: ' · ' + who(ctx, nm, x.uid) + ' · ' + topicLabel(d.topic) + ' · ' + when(d.at) })),
                thumbs(pics), answerBox(str(d.a, MAX_A)))
              item.appendChild(h('div', { class: 'row' }, UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () {
                UI.confirm('Delete this question?', 'It is removed for good, with its photos.', 'Delete', true).then(function (yes) {
                  if (!yes) return
                  ctx.db.doc(x.path).delete().then(function () { dropAssets(ctx, pics); item.remove(); focusSoon(head) }, function () { UI.toast('That could not be deleted. Try again.') })
                })
              } })))
              return item
            }, x))
          })
        })
      }).catch(function () { UI.clear(box); box.appendChild(h('p', { class: 'fine', text: 'The questions could not be loaded. Try again later.' })) })
    }
  }

  // ======================================================================
  // Teacher format
  // ======================================================================
  var STATUS = { approved: { label: 'Approved', cls: 'chip-good' }, rejected: { label: 'Not used', cls: 'chip-bad' }, used: { label: 'Used in new questions', cls: 'chip-good' } }
  /** The owner's decision on an item. An approval counts only while the item still has the photos and note that were approved. */
  function statusOf(reviews, x) {
    var r = reviews[x.uid + '/' + x.id]
    if (!r || !STATUS[r.status]) return 'new'
    if (r.status !== 'rejected' && (!sameList(r.photos, x.data.photos) || str(r.note, 2000) !== str(x.data.note, 2000))) return 'changed'
    return r.status
  }
  function statusChip(s) { var m = STATUS[s]; return h('span', { class: 'chip ' + (m ? m.cls : s === 'changed' ? 'chip-warn' : ''), text: m ? m.label : s === 'changed' ? 'Changed since it was approved' : 'Waiting for review' }) }
  function bucket(s) { return s === 'used' ? 'approved' : s === 'changed' ? 'new' : s }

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
    var pickers = []
    S().cleanup = function () { pickers.forEach(function (p) { p.dispose() }) }

    connect().then(function (ctx) {
      if (!page.isConnected) return
      UI.clear(body)
      if (!ctx.db) { body.appendChild(ctx.offline ? banner('warn', 'Sending photos works only on the published page.') : noAccess()); return }
      if (ctx.owner) { body.appendChild(queue(ctx)); body.appendChild(ctx.assets ? form(ctx) : banner('warn', 'Adding photos is not available on this page right now.')); return }
      if (!canSend(ctx)) { body.appendChild(noAccess()); return }
      body.appendChild(ctx.assets ? form(ctx) : banner('warn', 'Sending photos is not available on this page right now. Try again later, or send the photos to the page owner yourself.'))
      body.appendChild(mine(ctx))
    })

    function noAccess() {
      return h('section', { class: 'card stack-sm' },
        h('h3', { text: 'You cannot send photos from here' }),
        h('p', { text: 'Sending photos needs Contributor or Editor access to this page. The page owner can give Contributor access only to people in their own Claude organization.' }),
        h('p', { text: 'You can send the photos to the page owner yourself instead. Everything else on this page works for you.' }))
    }

    function form(ctx) {
      var unit = h('select', { id: 'fmt-unit' }, (B().allUnits || B().units).map(function (u) { return h('option', { value: String(u.unit), text: 'Unit ' + u.unit + ': ' + u.name }) }), h('option', { value: '', text: 'Several units, or not sure' }))
      var topic = topicSelect('fmt-topic', 'Not sure, or several topics')
      var kind = h('select', { id: 'fmt-kind' }, KINDS.map(function (k) { return h('option', { value: k, text: k }) }))
      var note = h('textarea', { id: 'fmt-note', rows: 4, maxlength: '2000', placeholder: 'What stands out about the format? For example: every multiple-choice question has a graph, answers need units and 3 significant figures, free response asks you to justify with a free-body diagram.' })
      var photos = picker('Add photos')
      pickers.push(photos)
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
        send.disabled = true; msg.textContent = 'Sending…'
        var id = newId(), at = Date.now(), ids = [], written = false, doc
        upload(ctx, blobs).then(function (r) {
          ids = r.ids
          if (r.failed) throw r.error || new Error('upload failed')
          doc = { at: at, unit: unit.value ? +unit.value : 0, topic: topic.value || '', kind: kind.value, note: String(note.value || '').trim().slice(0, 2000), photos: ids }
          return ctx.db.doc('formats/' + ctx.uid).set({ at: at })
        }).then(function () {
          return ctx.db.doc('formats/' + ctx.uid + '/items/' + id).set(doc)
        }).then(function () {
          written = true
          if (ctx.owner) return ctx.db.doc('reviews/' + ctx.uid + '/items/' + id).set({ status: 'approved', at: Date.now(), photos: ids, note: doc.note })
        }).then(function () {
          photos.clear(); note.value = ''; topic.value = ''
          msg.textContent = ''
          UI.toast(ctx.owner ? 'Added to the approved photos.' : 'Sent. The page owner will review it.')
          App.rerender(true)
        }, function (e) {
          if (!written) dropAssets(ctx, ids) // once the item is stored, its photos stay with it
          if (refusedBy(ctx, e)) { UI.clear(f); f.appendChild(noAccess()); return }
          if (written) { photos.clear(); App.rerender(true); UI.toast('The photos were added, but approving them did not save. Approve them in the queue.'); return }
          msg.textContent = e && e.code === 'unsupported_type' ? String(e.message || 'That kind of file cannot be uploaded.') : 'That did not send. Try again in a moment.'
        }).then(function () { send.disabled = false })
      })
      return f
    }

    /** This visitor's own photos and what the owner decided. */
    function mine(ctx) {
      var head = h('h2', { text: 'What you sent' })
      var sec = h('section', { class: 'section' }, h('div', { class: 'section-head' }, head))
      var box = h('div', { class: 'stack' }, loading())
      sec.appendChild(box)
      Promise.all([listMine(ctx, 'formats'), reviewsOf(ctx, [ctx.uid])]).then(function (r) {
        UI.clear(box)
        if (!r[0].length) { box.appendChild(h('p', { class: 'fine', text: 'Nothing yet.' })); return }
        r[0].forEach(function (x) { box.appendChild(safely(function (x) { return card(ctx, x, statusOf(r[1], x), {}, false, null, head) }, x)) })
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
      function draw(refocus) {
        UI.clear(tabs); UI.clear(box)
        var counts = { 'new': 0, approved: 0, rejected: 0 }, current = null
        all.forEach(function (x) { counts[bucket(statusOf(reviews, x))]++ })
        ;[['new', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Not used']].forEach(function (o) {
          var b = h('button', { type: 'button', class: 'seg-b', 'aria-pressed': String(show === o[0]), onclick: function () { show = o[0]; draw(true) } }, o[1] + ' (' + counts[o[0]] + ')')
          if (show === o[0]) current = b
          tabs.appendChild(b)
        })
        if (refocus) focusSoon(current)
        var list = all.filter(function (x) { return bucket(statusOf(reviews, x)) === show })
        if (!list.length) { box.appendChild(h('p', { class: 'fine', text: show === 'new' ? 'Nothing is waiting for review.' : 'None yet.' })); return }
        list.forEach(function (x) { box.appendChild(safely(function (x) { return card(ctx, x, statusOf(reviews, x), nm, true, decide) }, x)) })
      }
      function decide(x, status) {
        var key = 'reviews/' + x.uid + '/items/' + x.id, p
        if (status === 'delete') {
          p = ctx.db.doc(x.path).delete().then(function () { dropAssets(ctx, cleanIds(x.data.photos)); all = all.filter(function (y) { return y !== x }); return ctx.db.doc(key).delete().catch(function () {}) })
        } else {
          var rv = { status: status, at: Date.now(), photos: cleanIds(x.data.photos), note: str(x.data.note, 2000) } // exactly what was looked at
          p = ctx.db.doc(key).set(rv).then(function () { reviews[x.uid + '/' + x.id] = rv })
        }
        return p.then(function () { draw(true) }, function () { UI.toast('That did not save. Try again.') })
      }
      listAll(ctx, 'formats').then(function (items) {
        all = items
        var uids = uniq(all.map(function (x) { return x.uid }))
        return Promise.all([reviewsOf(ctx, uids), names(ctx, uids)]).then(function (r) { reviews = r[0]; nm = r[1]; draw(false) })
      }).catch(function () { UI.clear(box); box.appendChild(h('p', { class: 'fine', text: 'The photos could not be loaded. Try again later.' })) })
      return sec
    }

    function card(ctx, x, status, nm, owner, decide, backTo) {
      var d = x.data, bits = [KINDS.indexOf(d.kind) >= 0 ? d.kind : null, d.unit >= 1 && d.unit <= 8 ? 'Unit ' + d.unit : 'Several units', d.topic && B().topic[d.topic] ? topicLabel(d.topic) : null, when(d.at)].filter(Boolean)
      var c = h('article', { class: 'card stack-sm fmt-card' },
        h('div', { class: 'row' }, owner ? h('b', { text: who(ctx, nm, x.uid) }) : null, h('span', { class: 'fine', text: bits.join(' · ') }), h('span', { class: 'spacer' }), statusChip(status)),
        thumbs(d.photos),
        str(d.note, 2000) ? h('p', { class: 'fmt-note', text: str(d.note, 2000) }) : null)
      var row = h('div', { class: 'row' })
      if (owner) {
        if (status !== 'approved' && status !== 'used') row.appendChild(UI.btn('Approve', { kind: 'primary', cls: 'btn-sm', onclick: function () { decide(x, 'approved') } }))
        if (status !== 'rejected') row.appendChild(UI.btn('Don\'t use', { kind: 'plain', cls: 'btn-sm', onclick: function () { decide(x, 'rejected') } }))
        row.appendChild(UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () { UI.confirm('Delete these photos?', 'They are removed for good.', 'Delete', true).then(function (yes) { if (yes) decide(x, 'delete') }) } }))
      } else if (status === 'new') {
        row.appendChild(UI.btn('Delete', { kind: 'ghost', cls: 'btn-sm', onclick: function () {
          UI.confirm('Delete these photos?', 'They are removed before the page owner reviews them.', 'Delete', true).then(function (yes) {
            if (!yes) return
            ctx.db.doc(x.path).delete().then(function () { dropAssets(ctx, cleanIds(d.photos)); c.remove(); focusSoon(backTo) }, function () { UI.toast('That could not be deleted. Try again.') })
          })
        } }))
      }
      if (row.childNodes.length) c.appendChild(row)
      return c
    }
  }

  App.Community = { connect: connect, shrink: shrink, askPrompt: askPrompt, topicOf: topicOf, stripTopic: stripTopic }
})(window)
