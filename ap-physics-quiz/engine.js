/* Exam assembly, scoring and analysis. Pure logic with no DOM, so it can be tested in Node.
   An exam is a list of blocks; a block is one question or a set of 2–3 questions that share a stimulus. */
(function (g) {
  'use strict'
  var B = null
  var DAY = 86400000
  var ASK_DAYS = 21 // a topic someone asked about on the Ask tab counts as a focus for this many days
  var UNITS = [1, 2]
  var HIGH_YIELD = ['1.2', '1.3', '1.5', '2.2', '2.5', '2.7', '2.9']
  var SKILLS = { concept: 'Core ideas and definitions', graph: 'Reading and matching graphs', vector: 'Components and two-dimensional reasoning', forces: 'Identifying forces and their directions',
    setup: 'Setting up Newton’s second law in symbols', scale: 'Proportional reasoning', calc: 'Calculation' }
  var PRESETS = {
    full: { title: 'Full practice final', nMcq: 40, long: 4, short: 0, blurb: 'Forty questions covering every Unit 1 and 2 topic, plus the four kinds of AP free-response question. Timed like the real exam.' },
    half: { title: 'Half-length exam', nMcq: 20, long: 2, short: 0, blurb: 'Twenty questions weighted toward your weaker topics, plus two free-response questions.' },
    quick: { title: 'Quick check', nMcq: 10, long: 0, short: 0, blurb: 'Ten mixed questions when you only have twenty minutes.' },
    'class': { title: 'Class-style test', nMcq: 10, long: 1, short: 0, blurb: 'Ten questions written the way your class quizzes are, plus one written problem in the class format.' }
  }
  var MIN_PER_MCQ = 2, MIN_PER_FRQ = 25

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  function shuffle(arr, r) { var c = arr.slice(); for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = c[i]; c[i] = c[j]; c[j] = t } return c }
  function weighted(list, w, r) { var tot = 0, i; for (i = 0; i < list.length; i++) tot += w(list[i]); var x = r() * tot; for (i = 0; i < list.length; i++) { x -= w(list[i]); if (x <= 0) return list[i] } return list[list.length - 1] }
  function unitOf(topic) { return +String(topic).split('.')[0] }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a }
  function frqUnits(f) { return uniq(f.topics.map(unitOf)) }

  /** data: { topics: {units, topics}, mcq, sets, frq, notes } */
  function init(data) {
    // allUnits/allTopics: the whole course (the Learn tab, the study guide). units/topics: only those with practice
    // questions (written or generated), so tests, adaptive practice and results never meet a topic they cannot ask about
    var has = {}
    data.mcq.forEach(function (q) { has[q.topic] = 1 })
    B = { allUnits: data.topics.units, allTopics: data.topics.topics, units: null, topics: null, topic: {}, q: {}, byTopic: {}, also: {}, sets: {}, setQs: {}, frq: {}, frqByUnit: {}, notes: {}, mcqCount: data.mcq.length }
    B.topics = B.allTopics.filter(function (t) { return has[t.id] || gens(t.id).length })
    B.units = B.allUnits.filter(function (u) { return B.topics.some(function (t) { return t.unit === u.unit }) })
    B.allTopics.forEach(function (t) { B.topic[t.id] = t; B.byTopic[t.id] = []; B.also[t.id] = [] })
    data.sets.forEach(function (s) { B.sets[s.id] = s; B.setQs[s.id] = [] })
    data.mcq.forEach(function (q) {
      B.q[q.id] = q
      if (B.byTopic[q.topic]) B.byTopic[q.topic].push(q)
      ;(q.also || []).forEach(function (t) { if (B.also[t]) B.also[t].push(q) })
      if (q.set && B.setQs[q.set]) B.setQs[q.set].push(q.id)
    })
    B.units.forEach(function (u) { B.frqByUnit[u.unit] = [] })
    B.frqList = data.frq
    data.frq.forEach(function (f) { B.frq[f.id] = f; frqUnits(f).forEach(function (u) { if (B.frqByUnit[u]) B.frqByUnit[u].push(f) }) })
    data.notes.forEach(function (n) { B.notes[n.topic] = n })
    return B
  }
  function gens(topic) { return g.Gen ? g.Gen.forTopic(topic) : [] }

  // ---------- what the student has done so far ----------
  function emptyState() { return { v: 1, seen: {}, frqSeen: {}, topics: {}, history: [], seq: 1, prefs: {}, ad: null, fbd: {}, frqWork: {} } }
  /** Recent-weighted mastery of a topic, 0–1, or null when it has never been attempted. */
  function mastery(ts) {
    if (!ts || !ts.recent || !ts.recent.length) return null
    var s = 0
    for (var i = 0; i < ts.recent.length; i++) s += ts.recent[i]
    return (s + 1) / (ts.recent.length + 2)
  }
  function level(m, n) { return m === null ? 'new' : m < 0.5 ? 'weak' : (m < 0.75 || n < 2) ? 'shaky' : 'strong' }
  function topicStats(state) {
    return B.topics.map(function (t) {
      var ts = state.topics[t.id] || {}, m = mastery(ts), n = (ts.recent || []).length
      return { id: t.id, unit: t.unit, name: t.name, related: t.related || [], a: ts.a || 0, c: ts.c || 0, m: m, level: level(m, n), fa: ts.fa || 0, fc: ts.fc || 0, lastMiss: ts.lastMiss || 0, last: ts.last || 0 }
    })
  }
  /** The units the follow-up quizzes draw on: the final's units, plus any later unit the student has practiced or
      finished a lesson in (so the coach never pushes topics that have not been taught yet). */
  function activeUnits(state) {
    var on = UNITS.slice(), tp = (state && state.topics) || {}, lr = (state && state.learn) || {}
    B.topics.forEach(function (t) {
      var ts = tp[t.id], ls = lr[t.id]
      if (on.indexOf(t.unit) < 0 && ((ts && (ts.a || ts.fa)) || (ls && ls.d))) on.push(t.unit)
    })
    return on.sort(function (a, b) { return a - b })
  }
  /** Midpoint of a unit's exam weight ("18–23%" → 20.5), or null. */
  function unitWeight(u) {
    var x = B.allUnits.filter(function (y) { return y.unit === +u })[0], m = x && /(\d+)\s*[–-]\s*(\d+)/.exec(x.weight || '')
    return m ? (+m[1] + +m[2]) / 2 : null
  }
  /** How much a topic needs practice, 0–1 (never attempted counts as high). */
  function need(st) { return st.m === null ? 0.8 : 1 - st.m }

  // ---------- choosing questions ----------
  var DIFF = { standard: { 1: 1, 2: 1.3, 3: 1 }, easier: { 1: 2, 2: 1.2, 3: 0.35 }, harder: { 1: 0.35, 2: 1.2, 3: 2 } }

  function makeCtx(state, config, r) {
    return { state: state, r: r, used: {}, usedGen: {}, diff: DIFF[config.difficulty] || DIFF.standard, genShare: config.genShare === undefined ? 0.18 : config.genShare, blocks: [], count: 0, n: config.nMcq, perTopic: {}, seq: state.seq || 1,
      units: config.units || null, quota: null, style: config.style || 'mixed' }
  }
  function tier(ctx, q) { var s = ctx.state.seen[q.id]; return !s || !s.n ? 0 : s.lastOk === false ? 1 : 2 }
  function addBlock(ctx, block) {
    ctx.blocks.push(block)
    block.items.forEach(function (it) { ctx.count++; ctx.perTopic[it.topic] = (ctx.perTopic[it.topic] || 0) + 1; if (!it.gen) ctx.used[it.id] = 1 })
  }
  function bankItem(ctx, q) {
    var s = ctx.state.seen[q.id], perm = range(q.choices.length)
    if (s && s.n && !q.ordered) perm = shuffle(perm, ctx.r)
    return { id: q.id, topic: q.topic, unit: q.unit, perm: perm }
  }
  function genItem(ctx, def) {
    var seed = (ctx.seq++) * 7919 + Math.floor(ctx.r() * 7919), q = g.Gen.make(def.id, seed)
    ctx.usedGen[def.id] = (ctx.usedGen[def.id] || 0) + 1
    return { id: q.id, gen: def.id, seed: seed, topic: q.topic, unit: unitOf(q.topic), perm: range(q.choices.length), q: q }
  }
  /** Whether a bank question fits a style filter: 'ap' leaves out the class-format questions, 'trap' keeps only the
      trick questions. 'class' and 'mixed' filter nothing ('class' only changes the order). */
  function styleOk(style, q) { return style === 'ap' ? q.style !== 'class' : style === 'trap' ? !!q.trap : true }
  /** The questions of a set that a test can still take: unused, and fitting the test's style filter. */
  function setMembers(ctx, setId) { return B.setQs[setId].filter(function (id) { return !ctx.used[id] && styleOk(ctx.style, B.q[id]) }) }
  /** A set brings 2–3 questions at once. It fits when the questions that do not fill a still-needed topic can use spare slots. */
  function setFits(ctx, setId) {
    var ids = setMembers(ctx, setId), gain = 0, tmp = {}, demand = 0, t
    if (ctx.units && ids.some(function (id) { return ctx.units.indexOf(B.q[id].unit) < 0 })) return false
    if (!ctx.quota) return ids.length <= ctx.n - ctx.count
    ids.forEach(function (id) { var tp = B.q[id].topic; if ((ctx.perTopic[tp] || 0) + (tmp[tp] || 0) < (ctx.quota[tp] || 0)) gain++; tmp[tp] = (tmp[tp] || 0) + 1 })
    for (t in ctx.quota) demand += Math.max(0, ctx.quota[t] - (ctx.perTopic[t] || 0))
    return ids.length - gain <= ctx.n - ctx.count - demand
  }
  /** One more block for a topic, or null. opts: { conv, noSet, noGen, preferGen, onlyGen, noAlso } */
  function pickBlock(ctx, topic, opts) {
    opts = opts || {}
    var r = ctx.r, pool = (B.byTopic[topic] || []).filter(function (q) { return !ctx.used[q.id] && (!opts.conv || q.conv) && styleOk(ctx.style, q) })
    if (opts.noSet) pool = pool.filter(function (q) { return !q.set })
    else pool = pool.filter(function (q) { return !q.set || setFits(ctx, q.set) })
    var gl = gens(topic).filter(function (d) { return !opts.conv || d.conv })
    var freshGen = gl.filter(function (d) { return !ctx.usedGen[d.id] })
    // Freshness tiers: unseen, missed last time, seen and right.
    var tiers = [[], [], []], cls = [[], [], []]
    pool.forEach(function (q) { (ctx.style === 'class' && q.style === 'class' ? cls : tiers)[tier(ctx, q)].push(q) })
    // A class-style test takes the questions written in the class format first (unseen, then missed, then the ones
    // seen longest ago), and other questions only when none of those are left.
    var order = ctx.style === 'class' ? cls.concat(tiers) : tiers
    var hasClass = cls[0].length + cls[1].length + cls[2].length > 0
    var useGen = false
    if (gl.length && !opts.noGen && ctx.style !== 'trap') {
      if (opts.onlyGen || !pool.length) useGen = true
      else if (opts.preferGen) useGen = r() < 0.75
      else if (hasClass) useGen = r() < ctx.genShare
      else if (!tiers[0].length) useGen = r() < 0.6
      else useGen = r() < ctx.genShare
    }
    if (useGen) { var d = (freshGen.length ? freshGen : gl)[Math.floor(r() * (freshGen.length ? freshGen.length : gl.length))]; return { items: [genItem(ctx, d)] } }
    if (opts.onlyGen) return null
    for (var t = 0; t < order.length; t++) {
      if (!order[t].length) continue
      var list = order[t], tt = t % 3
      if (tt > 0) { // seen before: prefer the ones seen longest ago
        list = list.slice().sort(function (a, b) { return (ctx.state.seen[a.id].last || 0) - (ctx.state.seen[b.id].last || 0) }).slice(0, Math.max(tt === 1 ? 1 : 2, Math.ceil(list.length / 2)))
      }
      var q = weighted(list, function (x) { return ctx.diff[x.difficulty] || 1 }, r)
      if (q.set) return { set: q.set, items: setMembers(ctx, q.set).map(function (id) { return bankItem(ctx, B.q[id]) }) }
      return { items: [bankItem(ctx, q)] }
    }
    if (!opts.conv && !opts.noAlso) { // nothing left under this topic: a question from another topic that also exercises it
      var alt = (B.also[topic] || []).filter(function (q) { return !ctx.used[q.id] && !q.set && styleOk(ctx.style, q) && (!ctx.units || ctx.units.indexOf(q.unit) >= 0) })
      if (alt.length) return { items: [bankItem(ctx, alt[Math.floor(r() * alt.length)])] }
    }
    return null
  }

  /** How many questions each topic gets. Returns { topic: count }. */
  function quotas(config, state, r) {
    var allowed = B.topics.filter(function (t) { return config.units.indexOf(t.unit) >= 0 && (!config.topics || config.topics.indexOf(t.id) >= 0) })
    var stats = {}, q = {}, n = config.nMcq
    if (!allowed.length || !(n > 0)) return q
    topicStats(state).forEach(function (s) { stats[s.id] = s })
    function score(t) { return need(stats[t.id]) + (HIGH_YIELD.indexOf(t.id) >= 0 ? 0.15 : 0) + r() * 0.25 }
    if (n >= allowed.length) {
      allowed.forEach(function (t) { q[t.id] = 1 })
      var extra = n - allowed.length
      var order = allowed.slice().sort(function (a, b) { return score(b) - score(a) })
      for (var i = 0; extra > 0; i++, extra--) q[order[i % order.length].id]++
      return q
    }
    // Fewer questions than topics: share them among the units by size (every unit gets one when there are enough
    // questions to go round), then take the neediest topics of each unit.
    var byUnit = {}
    allowed.forEach(function (t) { (byUnit[t.unit] = byUnit[t.unit] || []).push(t) })
    var us = Object.keys(byUnit), share = {}, given = 0, least = n >= us.length ? 1 : 0
    // by number of topics, or (a whole-course exam) by each unit's weight on the AP exam
    var size = {}, total = 0
    us.forEach(function (u) { var w = config.byWeight ? unitWeight(u) : null; size[u] = w === null ? byUnit[u].length : w; total += size[u] })
    if (config.byWeight && us.some(function (u) { return unitWeight(u) === null })) { total = 0; us.forEach(function (u) { size[u] = byUnit[u].length; total += size[u] }) }
    us.forEach(function (u) { share[u] = Math.max(least, Math.floor(n * size[u] / total)); given += share[u] })
    var rest = us.slice().sort(function (a, b) { return (n * size[b] / total) % 1 - (n * size[a] / total) % 1 })
    for (var k = 0; given < n; k++, given++) share[rest[k % rest.length]]++
    for (k = 0; given > n; k++) { var u = rest[rest.length - 1 - (k % rest.length)]; if (share[u] > least) { share[u]--; given-- } if (k > 50) break }
    us.forEach(function (u2) {
      var list = byUnit[u2].slice().sort(function (a, b) { return score(b) - score(a) })
      for (var j = 0; j < share[u2]; j++) { var t = list[j % list.length]; q[t.id] = (q[t.id] || 0) + 1 }
    })
    return q
  }

  function fillTopics(ctx, quota, config) {
    var topics = shuffle(Object.keys(quota), ctx.r), t
    ctx.quota = quota
    topics.forEach(function (tp) {
      var guard = 0
      while ((ctx.perTopic[tp] || 0) < quota[tp] && guard++ < 6) {
        var b = pickBlock(ctx, tp)
        if (!b) break
        addBlock(ctx, b)
      }
    })
    // Top up (a topic ran out) or trim (more questions than asked for).
    var stats = {}, guard2 = 0
    topicStats(ctx.state).forEach(function (st) { stats[st.id] = st })
    while (ctx.count < ctx.n && guard2++ < 400) {
      var cand = shuffle(Object.keys(quota), ctx.r).sort(function (x, y) { return (ctx.perTopic[x] || 0) - (ctx.perTopic[y] || 0) || need(stats[y]) - need(stats[x]) })
      var added = false
      for (var i = 0; i < cand.length && !added; i++) { var blk = pickBlock(ctx, cand[i]); if (blk && blk.items.length <= ctx.n - ctx.count) { addBlock(ctx, blk); added = true } }
      if (!added) break
    }
    guard2 = 0
    while (ctx.count > ctx.n && guard2++ < 100) {
      var over = [], spare = []
      ctx.blocks.forEach(function (b, k) {
        if (b.set || b.keep || b.items.length !== 1) return
        t = b.items[0].topic
        if ((ctx.perTopic[t] || 0) > (quota[t] || 0)) over.push(k); else if ((ctx.perTopic[t] || 0) > 1) spare.push(k)
      })
      var from = over.length ? over : spare
      if (!from.length) break
      var gone = ctx.blocks.splice(from[Math.floor(ctx.r() * from.length)], 1)[0].items[0]
      ctx.count--; ctx.perTopic[gone.topic]--
    }
  }

  /** The free-response questions a test may use, after the style filter ('ap' leaves out the class-format ones):
      strict = every topic inside the chosen units, loose = touches the chosen units and also another one. */
  function frqTiers(config) {
    var units = config.frqUnits || config.units || UNITS, style = config.style || 'mixed'
    function inUnits(u) { return units.indexOf(u) >= 0 }
    var ok = B.frqList.filter(function (f) { return style !== 'ap' || f.style !== 'class' })
    return { strict: ok.filter(function (f) { return frqUnits(f).every(inUnits) }), loose: ok.filter(function (f) { var us = frqUnits(f); return !us.every(inUnits) && us.some(inUnits) }) }
  }
  /** Every free-response question a test with this config can draw (config: units or frqUnits, style). The builder
      offers at most this many, so it never promises more than buildExam delivers. */
  function frqPool(config) { var t = frqTiers(config || {}); return t.strict.concat(t.loose) }
  /** The distinct AP free-response types in a list (default: the whole bank). Class-format questions are not one. */
  function apTypes(list) { return uniq((list || B.frqList).filter(function (f) { return f.style !== 'class' }).map(function (f) { return f.type })) }

  /** Free-response questions for an exam. Rules, in order:
      - Inside the chosen units first; FRQs that also touch another unit only top up a short pool.
      - Four or more (a full final) without style 'class': exactly one of each AP type, least practised first.
      - Style 'class': the class-format questions first; others only when none are left.
      - Otherwise the ones closest to the wanted topics and least practised, a different AP type each time. */
  function pickFrqs(config, state, r) {
    var n = (config.long || 0) + (config.short || 0), out = [], types = {}
    if (!n) return out
    var want = config.frqTopics || config.topics || null, style = config.style || 'mixed', ft = frqTiers(config)
    function seenN(f) { var s = state.frqSeen[f.id]; return s ? s.n : 0 }
    function hits(f) { return want ? f.topics.filter(function (t) { return want.indexOf(t) >= 0 }).length : 0 }
    function isClass(f) { return f.style === 'class' }
    function notClass(f) { return !isClass(f) }
    function fresh(f) { return out.indexOf(f.id) < 0 }
    function take(f) { out.push(f.id); types[f.type] = 1 }
    // The pools, in the order they are drawn from.
    var groups = style === 'class' ? [ft.strict.filter(isClass), ft.strict.filter(notClass), ft.loose.filter(isClass), ft.loose.filter(notClass)] : [ft.strict, ft.loose]
    var gi
    if (n >= 4 && style !== 'class') {
      apTypes().forEach(function (tp) {
        for (gi = 0; gi < groups.length; gi++) {
          var c = groups[gi].filter(function (f) { return f.type === tp && notClass(f) && fresh(f) })
          if (c.length) { take(shuffle(c, r).sort(function (x, y) { return seenN(x) - seenN(y) || hits(y) - hits(x) })[0]); return }
        }
      })
    }
    function key(f) { return -3 * hits(f) + (types[f.type] ? 3 : 0) + (n >= 3 && isClass(f) ? 2 : 0) + seenN(f) }
    for (gi = 0; gi < groups.length && out.length < n; gi++) {
      while (out.length < n) {
        var left = groups[gi].filter(fresh)
        if (!left.length) break
        take(shuffle(left, r).sort(function (x, y) { return key(x) - key(y) })[0])
      }
    }
    var order = B.frqList.map(function (f) { return f.id })
    return out.sort(function (x, y) { return order.indexOf(x) - order.indexOf(y) })
  }
  /** How many multiple-choice questions a test with this config can hold (config: units, topics, style): the bank
      questions that fit, or Infinity when generated questions can fill any gap. */
  function mcqPool(config) {
    config = config || {}
    var units = config.units || UNITS, style = config.style || 'mixed', ids = {}, n = 0, gen = false
    B.topics.forEach(function (t) {
      if (units.indexOf(t.unit) < 0 || (config.topics && config.topics.indexOf(t.id) < 0)) return
      if (style !== 'trap' && gens(t.id).length) gen = true
      B.byTopic[t.id].forEach(function (q) { if (styleOk(style, q)) ids[q.id] = 1 })
      B.also[t.id].forEach(function (q) { if (!q.set && units.indexOf(q.unit) >= 0 && styleOk(style, q)) ids[q.id] = 1 })
    })
    for (var k in ids) n++
    return gen ? Infinity : n
  }
  /** Puts the questions of a stimulus set next to each other (where the first of them stands), so they keep their
      shared stimulus and the "Questions x–y refer to" label. */
  function groupSets(ids) {
    var out = [], done = {}
    ids.forEach(function (id) {
      var q = B.q[id]
      if (!q || !q.set || !B.setQs[q.set]) { out.push(id); return }
      if (done[q.set]) return
      done[q.set] = 1
      B.setQs[q.set].forEach(function (m) { if (ids.indexOf(m) >= 0) out.push(m) })
    })
    return out
  }

  /** Builds an exam. config: { kind, title, units, topics?, nMcq, long, short, difficulty, order, mode, timed, focus?, ids?, trapDrill?, classUnits?, style? } */
  function buildExam(config, state, seed) {
    var r = rng(seed === undefined ? Date.now() : seed), ctx = makeCtx(state, config, r), quota
    config = Object.assign({ units: UNITS.slice(), difficulty: 'standard', order: 'mixed', mode: 'exam', timed: true, long: 0, short: 0 }, config)
    if (config.ids) { // retry: these exact questions, with choices re-shuffled
      var retryItem = function (q) { var it = bankItem(ctx, q); if (!q.ordered) it.perm = shuffle(range(q.choices.length), r); return it }
      var setDone = {}
      config.ids.forEach(function (id) {
        var q = B.q[id]
        if (q && q.set && B.sets[q.set]) { // questions that share a stimulus come back together, with it
          if (setDone[q.set]) return
          setDone[q.set] = 1
          addBlock(ctx, { set: q.set, items: B.setQs[q.set].filter(function (m) { return config.ids.indexOf(m) >= 0 }).map(function (m) { return retryItem(B.q[m]) }) })
        } else if (q) addBlock(ctx, { items: [retryItem(q)] })
        else if (/^g\./.test(id) && g.Gen) { var def = g.Gen.get(id.split('.')[1]); if (def) addBlock(ctx, { items: [genItem(ctx, def)] }) } // a generated question comes back with new numbers
      })
      ctx.n = ctx.count
    } else if (config.trapDrill) {
      // Trap questions, weakest topics first: the ones that test a common misconception.
      ctx.style = 'trap'
      var st = {}
      topicStats(state).forEach(function (x) { st[x.id] = x })
      var tlist = B.topics.filter(function (t) { return config.units.indexOf(t.unit) >= 0 }).map(function (t) { return t.id })
      var guard = 0
      while (ctx.count < config.nMcq && guard++ < 80) {
        var tp = weighted(tlist, function (t) { return 0.2 + need(st[t]) + ((ctx.perTopic[t] || 0) ? 0 : 0.5) }, r)
        var b = pickBlock(ctx, tp, { noSet: true, noAlso: true })
        if (b) addBlock(ctx, b)
      }
    } else if (config.focus) {
      quota = config.focus
      ctx.n = config.nMcq = Object.keys(quota).reduce(function (t, key) { return t + quota[key] }, 0)
      ctx.genShare = 0.35
      fillTopics(ctx, quota, { conv: false })
    } else if (config.nMcq > 0) {
      // Inside the chosen units and topics. A class-style test orders its picks by format (see pickBlock).
      quota = quotas(config, state, r)
      fillTopics(ctx, quota, config)
    } // nMcq 0: a free-response-only test, with no multiple-choice questions at all
    var blocks = ctx.blocks
    if (config.order === 'unit') blocks = blocks.slice().sort(function (a, b) { return a.items[0].unit - b.items[0].unit || parseFloat(a.items[0].topic.split('.')[1]) - parseFloat(b.items[0].topic.split('.')[1]) })
    else if (!config.ids) blocks = shuffle(blocks, r)
    var items = []
    blocks.forEach(function (b) { b.items.forEach(function (it) { if (b.set) it.set = b.set; items.push(it) }) })
    var frqs = config.frqIds ? config.frqIds.filter(function (id) { return B.frq[id] }) : pickFrqs(config, state, r), nLong = 0, nShort = 0
    frqs.forEach(function (id) { if (B.frq[id].kind === 'long') nLong++; else nShort++ })
    return {
      kind: config.kind || 'custom', title: config.title || 'Practice exam', mode: config.mode, timed: !!config.timed, order: config.order,
      items: items, frqs: frqs, seq: ctx.seq,
      minutes: { mcq: Math.ceil(items.length * MIN_PER_MCQ), frq: (nLong + nShort) * MIN_PER_FRQ },
      branch: config.branch || null
    }
  }

  // ---------- scoring ----------
  function question(item) { return item.q || B.q[item.id] || null }
  /** The 0-based displayed position of the correct choice for an exam item. */
  function keyPos(item) { var q = question(item); return q.multi ? q.answer.map(function (x) { return item.perm.indexOf(x) }).sort() : item.perm.indexOf(q.answer) }
  function isMulti(item) { var q = question(item); return !!(q && q.multi) }
  /** Whether a displayed answer (a position, or a list of positions for a select-all question) is fully right. */
  function isRight(item, a) {
    var q = question(item)
    if (a === undefined || a === null) return false
    if (q.multi) {
      if (!Array.isArray(a) || a.length !== q.answer.length) return false
      var orig = a.map(function (p) { return item.perm[p] })
      return q.answer.every(function (x) { return orig.indexOf(x) >= 0 })
    }
    return a >= 0 && item.perm[a] === q.answer
  }
  function isBlank(a) { return a === undefined || a === null || (Array.isArray(a) && !a.length) }
  function tally(map, key, ok) { var e = map[key] || (map[key] = { n: 0, c: 0 }); e.n++; if (ok) e.c++ }
  function frqMax(f) { return f.points }
  /** session: { items, frqs, answers:{i: pos}, times:{i: secs}, frqScore:{id:{label:[bool…]}} } */
  function score(session) {
    var res = { mcq: { n: session.items.length, correct: 0, blank: 0 }, per: [], byUnit: {}, byTopic: {}, bySkill: {}, byDiff: {}, frq: { max: 0, pts: 0, scored: 0, n: session.frqs.length, per: {} }, secs: 0 }
    session.items.forEach(function (it, i) {
      var q = question(it), a = session.answers[i], blank = isBlank(a), ok = !blank && isRight(it, a), secs = (session.times && session.times[i]) || 0
      res.per.push({ ok: ok, blank: blank, chosen: blank ? null : Array.isArray(a) ? a.map(function (p) { return it.perm[p] }) : a < 0 ? null : it.perm[a], secs: secs })
      if (ok) res.mcq.correct++
      if (blank) res.mcq.blank++
      res.secs += secs
      tally(res.byUnit, it.unit, ok); tally(res.byTopic, it.topic, ok); tally(res.bySkill, q.skill, ok); tally(res.byDiff, q.difficulty, ok)
    })
    session.frqs.forEach(function (id) {
      var f = B.frq[id], sc = (session.frqScore || {})[id], pts = 0, done = !!sc && f.parts.every(function (p) { return Array.isArray(sc[p.label]) }), parts = {}
      f.parts.forEach(function (p) {
        var marks = (sc && sc[p.label]) || [], got = 0
        p.rubric.forEach(function (rb, k) { if (marks[k]) got += rb.pts })
        parts[p.label] = { pts: got, max: p.points, topic: p.topic }
        pts += got
      })
      res.frq.per[id] = { pts: pts, max: frqMax(f), scored: done, parts: parts, unit: f.unit }
      res.frq.max += frqMax(f)
      if (done) { res.frq.pts += pts; res.frq.scored++ }
    })
    res.mcq.pct = res.mcq.n ? res.mcq.correct / res.mcq.n : null
    var scoredMax = 0
    session.frqs.forEach(function (id) { if (res.frq.per[id].scored) scoredMax += res.frq.per[id].max })
    res.frq.scoredMax = scoredMax
    res.frq.pct = scoredMax ? res.frq.pts / scoredMax : null
    // The AP exam weights the two sections equally.
    res.pct = res.mcq.pct !== null && res.frq.pct !== null ? (res.mcq.pct + res.frq.pct) / 2 : res.mcq.pct !== null ? res.mcq.pct : res.frq.pct
    res.ap = apBand(res.pct)
    return res
  }
  /** A rough AP-scale reading of a composite percentage (cut scores differ every year). */
  function apBand(p) { if (p === null || p === undefined) return null; return p >= 0.70 ? 5 : p >= 0.55 ? 4 : p >= 0.40 ? 3 : p >= 0.25 ? 2 : 1 }

  /** Folds a finished session into the long-term record. Returns the history entry. */
  function record(state, session, res, now) {
    now = now || Date.now()
    var day = Math.floor(now / DAY)
    session.items.forEach(function (it, i) {
      var p = res.per[i]
      if (p.blank && session.mode !== 'exam') return // an unanswered study question was simply not attempted
      var key = it.gen ? 'g.' + it.gen : it.id, s = state.seen[key] || (state.seen[key] = { n: 0, c: 0 })
      s.n++; if (p.ok) s.c++; s.last = day; s.lastOk = p.ok
      var ts = state.topics[it.topic] || (state.topics[it.topic] = { a: 0, c: 0, recent: [] })
      ts.a++; if (p.ok) ts.c++; else ts.lastMiss = day
      ts.last = day
      ts.recent.push(p.ok ? 1 : 0); if (ts.recent.length > 8) ts.recent.shift()
    })
    session.frqs.forEach(function (id) { var s = state.frqSeen[id] || (state.frqSeen[id] = { n: 0 }); s.n++; s.last = day })
    foldFrq(state, session, res, now)
    state.seq = Math.max(state.seq || 1, session.seq || 1) + 1
    var entry = { id: session.id, at: now, kind: session.kind, title: session.title, mode: session.mode, n: res.mcq.n, c: res.mcq.correct, fp: res.frq.pts, fm: res.frq.scoredMax, fn: res.frq.n, pct: res.pct, ap: res.ap, secs: res.secs,
      units: Object.keys(res.byUnit).map(function (u) { return [+u, res.byUnit[u].c, res.byUnit[u].n] }) }
    state.history.push(entry)
    if (state.history.length > 150) state.history.splice(0, state.history.length - 150)
    return entry
  }

  /** Adds the free-response points that have been scored since the last call (scores can be entered later from the
      results page) and refreshes the history entry of this attempt. */
  function foldFrq(state, session, res, now) {
    var day = Math.floor((now || Date.now()) / DAY)
    session.frqFolded = session.frqFolded || {}
    session.frqs.forEach(function (id) {
      var fr = res.frq.per[id], s = state.frqSeen[id] || (state.frqSeen[id] = { n: 1 })
      if (!fr.scored || session.frqFolded[id]) return
      session.frqFolded[id] = true
      s.pts = fr.pts; s.max = fr.max; s.att = session.id
      Object.keys(fr.parts).forEach(function (label) {
        var p = fr.parts[label], ts = state.topics[p.topic] || (state.topics[p.topic] = { a: 0, c: 0, recent: [] })
        ts.fa = (ts.fa || 0) + p.max; ts.fc = (ts.fc || 0) + p.pts
        // A free-response part counts toward mastery like one question: right when it earned every point.
        ts.recent.push(p.pts === p.max ? 1 : p.pts > 0 ? 0.5 : 0); if (ts.recent.length > 8) ts.recent.shift()
        if (p.pts < p.max) ts.lastMiss = day
        ts.last = day
      })
    })
    state.history.forEach(function (e) { if (e.id === session.id) { e.fp = res.frq.pts; e.fm = res.frq.scoredMax; e.pct = res.pct; e.ap = res.ap } })
  }

  // ---------- analysis and follow-up quizzes ----------
  function analyze(state, res) {
    var stats = topicStats(state), missedNow = {}
    if (res) Object.keys(res.byTopic).forEach(function (t) { var e = res.byTopic[t]; if (e.c < e.n) missedNow[t] = e.n - e.c })
    if (res) Object.keys(res.frq.per).forEach(function (id) { var fr = res.frq.per[id]; if (fr.scored) Object.keys(fr.parts).forEach(function (l) { var p = fr.parts[l]; if (p.pts < p.max) missedNow[p.topic] = (missedNow[p.topic] || 0) + 0.5 }) })
    var today = Math.floor(Date.now() / DAY), asked = state.asked || {}
    stats.forEach(function (s) { var q = asked[s.id]; s.asked = q && today - (q.last || 0) <= ASK_DAYS ? q.n || 1 : 0 })
    stats.forEach(function (s) { s.missedNow = missedNow[s.id] || 0; s.priority = need(s) + (s.missedNow ? 0.35 + 0.1 * Math.min(2, s.missedNow) : 0) + (s.asked ? 0.15 : 0) + (HIGH_YIELD.indexOf(s.id) >= 0 ? 0.05 : 0) })
    var weak = stats.filter(function (s) { return s.missedNow > 0 || s.level === 'weak' || (s.level === 'shaky' && s.a > 0) }).sort(function (a, b) { return b.priority - a.priority })
    var units = B.units.map(function (u) {
      var list = stats.filter(function (s) { return s.unit === u.unit }), tried = list.filter(function (s) { return s.m !== null }), a = 0, c = 0
      list.forEach(function (s) { a += s.a; c += s.c })
      return { unit: u.unit, name: u.name, a: a, c: c, pct: a ? c / a : null, mastery: tried.length ? tried.reduce(function (t, s) { return t + s.m }, 0) / tried.length : null, covered: tried.length, topics: list.length, weak: list.filter(function (s) { return weak.indexOf(s) >= 0 }).length }
    })
    var act = activeUnits(state)
    return { topics: stats, weak: weak, units: units, active: act, untried: stats.filter(function (s) { return s.m === null && act.indexOf(s.unit) >= 0 }) }
  }
  function names(list, k) { return list.slice(0, k).map(function (s) { return s.name }).join(', ') + (list.length > k ? ', and more' : '') }
  /** Follow-up quizzes that branch out from the weak topics into the topics connected to them. */
  function recommend(state, res) {
    var an = analyze(state, res), out = [], byId = {}
    an.topics.forEach(function (s) { byId[s.id] = s })
    function focusFor(list, perTopic, branchMax) {
      var focus = {}, branch = []
      list.forEach(function (s, i) { focus[s.id] = perTopic + (i < 2 && (s.missedNow >= 2 || s.level === 'weak') ? 1 : 0) })
      // Branch out: the topics each weak topic builds on or feeds into, weakest first.
      var rel = {}
      list.forEach(function (s) { s.related.forEach(function (t) { if (!focus[t] && byId[t]) rel[t] = (rel[t] || 0) + 1 }) })
      Object.keys(rel).sort(function (a, b) { return rel[b] - rel[a] || need(byId[b]) - need(byId[a]) }).slice(0, branchMax).forEach(function (t) { focus[t] = 1; branch.push(t) })
      return { focus: focus, branch: branch }
    }
    function frqTopicsOf(list) { return list.map(function (s) { return s.id }) }
    // the topics of questions asked on the Ask tab in the last ASK_DAYS days
    var askedTop = an.topics.filter(function (s) { return s.asked }).sort(function (a, b) { return b.asked - a.asked || need(b) - need(a) }).slice(0, 4), askedCard = null
    if (askedTop.length) {
      var fa = focusFor(askedTop, 3, 2)
      askedCard = { key: 'asked', title: 'Your questions quiz', detail: names(askedTop, 3), why: 'Checked questions on the topics you asked Claude about on the Ask a question tab, plus the topics they connect to.',
        config: { kind: 'followup', title: 'Your questions quiz', focus: fa.focus, branch: fa.branch, long: 0, short: 0, mode: 'study', timed: false } }
    }
    if (an.weak.length) {
      var top = an.weak.slice(0, 4), f = focusFor(top, 2, 3)
      out.push({ key: 'fix', title: 'Fix-it quiz', detail: names(top, 3), why: 'New questions on the ' + (top.length === 1 ? 'topic' : top.length + ' topics') + ' that cost you the most points, plus the topics they connect to.',
        config: { kind: 'followup', title: 'Fix-it quiz', focus: f.focus, branch: f.branch, long: 0, short: 0, mode: 'study', timed: false } })
      var perUnit = {}
      an.weak.forEach(function (s) { (perUnit[s.unit] = perUnit[s.unit] || []).push(s) })
      Object.keys(perUnit).sort(function (a, b) { return perUnit[b].length - perUnit[a].length || sum(perUnit[b]) - sum(perUnit[a]) }).slice(0, 3).forEach(function (u) {
        var list = perUnit[u].slice(0, 4)
        if (list.length < 2 && an.weak.length > 3) return
        var f2 = focusFor(list, 2, 3), unit = B.units.filter(function (x) { return x.unit === +u })[0]
        out.push({ key: 'unit' + u, title: 'Unit ' + u + ' deep dive', detail: names(list, 3), why: unit.name + ': the weak spots in this unit and the ideas they depend on, with one free-response question.',
          config: { kind: 'followup', title: 'Unit ' + u + ' deep dive', focus: f2.focus, branch: f2.branch, long: 1, short: 0, frqTopics: frqTopicsOf(list), frqUnits: [+u], mode: 'study', timed: false } })
      })
    }
    // after the fix-it quiz (which stays the main card), unless the fix-it quiz already covers every topic asked about
    if (askedCard && !(an.weak.length && askedTop.every(function (s) { return an.weak.slice(0, 4).indexOf(s) >= 0 }))) out.splice(out.length && out[0].key === 'fix' ? 1 : 0, 0, askedCard)
    var missedIds = Object.keys(state.seen).filter(function (id) { return state.seen[id].lastOk === false && (B.q[id] || /^g\./.test(id)) })
    if (missedIds.length >= 3) out.push({ key: 'retry', title: 'Second chance', detail: missedIds.length + ' questions you missed', why: 'The questions you got wrong, with the choices in a new order (and new numbers where the question is generated). Getting them right now is what makes the fix stick.',
      config: { kind: 'retry', title: 'Second chance', ids: groupSets(shuffle(missedIds, rng(missedIds.length * 31 + (state.seq || 1))).slice(0, 20)), mode: 'study', timed: false } })
    var activeTopics = B.topics.filter(function (t) { return an.active.indexOf(t.unit) >= 0 }).length
    if (an.untried.length && an.untried.length < activeTopics) {
      var un = an.untried.slice(0, 12), fq = {}
      un.forEach(function (s) { fq[s.id] = 1 })
      out.push({ key: 'gaps', title: 'Topics you have not seen yet', detail: names(un, 3), why: 'One question on each topic that has not come up in your practice so far.', config: { kind: 'followup', title: 'Untested topics', focus: fq, mode: 'study', timed: false } })
    }
    var later = an.active.length > UNITS.length
    out.push({ key: 'traps', title: 'Trap-question drill', detail: later ? 'Classic misconceptions from every unit you have studied' : 'Zero velocity at the top, third-law pairs, normal force ≠ weight, and more', why: 'Ten questions built around the misconceptions that cost the most points in ' + unitList(an.active) + ', weighted toward your weaker topics.',
      config: { kind: 'followup', title: 'Trap-question drill', trapDrill: true, nMcq: 10, units: an.active.slice(), mode: 'study', timed: false } })
    return { analysis: an, quizzes: out }
  }
  /** "Unit 4", "Units 1 and 2", "Units 1–5", "Units 1–4 and 8": three or more in a row are written as a range */
  function unitList(us) {
    var parts = [], i, j
    if (us.length === 1) return 'Unit ' + us[0]
    for (i = 0; i < us.length; i = j + 1) {
      j = i
      while (j + 1 < us.length && us[j + 1] === us[j] + 1) j++
      if (j - i > 1) parts.push(us[i] + '\u2013' + us[j])
      else for (; i <= j; i++) parts.push('' + us[i])
    }
    return 'Units ' + (parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1])
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i }) }
  function sum(list) { return list.reduce(function (t, s) { return t + s.priority }, 0) }

  g.Engine = { init: init, bank: function () { return B }, PRESETS: PRESETS, SKILLS: SKILLS, UNITS: UNITS, activeUnits: activeUnits, unitList: unitList, unitWeight: unitWeight, MIN_PER_MCQ: MIN_PER_MCQ, MIN_PER_FRQ: MIN_PER_FRQ, emptyState: emptyState, buildExam: buildExam, frqPool: frqPool, apTypes: apTypes, mcqPool: mcqPool, groupSets: groupSets, question: question, keyPos: keyPos, isMulti: isMulti, isRight: isRight, isBlank: isBlank, score: score, record: record, foldFrq: foldFrq, need: need, level: level, weighted: weighted,
    analyze: analyze, recommend: recommend, topicStats: topicStats, mastery: mastery, apBand: apBand, rng: rng, shuffle: shuffle }
})(typeof window !== 'undefined' ? window : globalThis)
