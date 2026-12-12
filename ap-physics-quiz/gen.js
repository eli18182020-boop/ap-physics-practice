/* Parameterized questions ("generators"): the same skills as the hand-written bank, with new numbers every time.
   A generator computes its own answer, builds every wrong choice from one specific mistake, and explains both.
   See docs/GEN_GUIDE.md for the contract. Physics version: no chemistry helpers; constants G, gE, ME, RE. Works in the browser (window.Gen) and in Node tests (globalThis.Gen). */
(function (g) {
  'use strict'
  var defs = [], byId = {}

  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
  function mulberry(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  function minus(s) { return String(s).replace(/-/g, '−') }
  function clean(x) { return +(+x).toPrecision(12) }
  function zeros(n) { return n > 0 ? new Array(n + 1).join('0') : '' }

  /** The n significant digits of a > 0 and its power of ten: 0.004567 (n = 3) -> { d: "457", e: -3 }. Halves round up. */
  function digitsOf(a, n) {
    var e = Math.floor(Math.log10(a)), m = a / Math.pow(10, e)
    if (m >= 10) { m /= 10; e += 1 } else if (m < 1) { m *= 10; e -= 1 }
    var d = String(Math.round(Number(m.toPrecision(12) + 'e' + (n - 1))))
    if (d.length > n) { d = '1' + zeros(n - 1); e += 1 }
    return { d: d, e: e }
  }
  /** x written with n significant figures. style: undefined (plain unless awkward) | 'sci' | 'plain'. */
  function sig(x, n, style) {
    n = n || 3
    if (typeof x !== 'number' || !isFinite(x)) throw new Error('sig(): not a finite number: ' + x)
    if (x === 0) return '0'
    var q = digitsOf(Math.abs(x), n), d = q.d, e = q.e, out
    var useSci = style === 'sci' || (style !== 'plain' && (e < -3 || e >= 6 || e - (n - 1) > 2))
    if (useSci) out = d.charAt(0) + (n > 1 ? '.' + d.slice(1) : '') + ' × 10<sup>' + minus(e) + '</sup>'
    else if (e >= n - 1) out = d + zeros(e - (n - 1))
    else if (e >= 0) out = d.slice(0, e + 1) + '.' + d.slice(e + 1)
    else out = '0.' + zeros(-e - 1) + d
    return (x < 0 ? '−' : '') + out
  }
  function sci(x, n) { return sig(x, n, 'sci') }
  /** x with d decimal places (halves round up), with a real minus sign. */
  function fix(x, d) {
    if (typeof x !== 'number' || !isFinite(x)) throw new Error('fix(): not a finite number: ' + x)
    d = d || 0
    var a = Math.abs(x), s
    if (a !== 0 && (a < 1e-6 || a >= 1e15)) s = a.toFixed(d)
    else s = (Math.round(Number(a.toPrecision(12) + 'e' + d)) / Math.pow(10, d)).toFixed(d)
    return (x < 0 && parseFloat(s) !== 0 ? '−' : '') + s
  }
  /** The number a student gets after rounding x to n significant figures (for chained work with rounded data). */
  function roundSig(x, n) { if (x === 0) return 0; var q = digitsOf(Math.abs(x), n); return (x < 0 ? -1 : 1) * Number(q.d + 'e' + (q.e - (n - 1))) }

  function helpers(r) {
    var h = { r: r, sig: sig, sci: sci, fix: fix, minus: minus, clean: clean, roundSig: roundSig,
      G: 6.67e-11, gE: 9.8, ME: 5.97e24, RE: 6.37e6 }
    /** A variable in italics with an optional subscript: h.v('v', '0') -> <i>v</i><sub>0</sub>. */
    h.v = function (name, sub) { return '<i>' + name + '</i>' + (sub !== undefined && sub !== '' ? '<sub>' + sub + '</sub>' : '') }
    h.int = function (a, b) { return a + Math.floor(r() * (b - a + 1)) }
    h.pick = function (arr) { return arr[Math.floor(r() * arr.length)] }
    h.chance = function (p) { return r() < p }
    /** A random multiple of s between a and b (inclusive), free of floating-point noise. */
    h.step = function (a, b, s) { return clean(a + h.int(0, Math.round((b - a) / s)) * s) }
    h.shuffle = function (arr) { var c = arr.slice(); for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = c[i]; c[i] = c[j]; c[j] = t } return c }
    h.sample = function (arr, k) { return h.shuffle(arr).slice(0, k) }
    return h
  }

  function plain(s) { return String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase() }
  function assemble(def, raw, r) {
    if (!raw || !raw.correct || !Array.isArray(raw.wrong)) throw new Error(def.id + ': make() must return { stem, correct, wrong[], solution, takeaway }')
    var cv = raw.correct.v, seen = {}, pool = [], i, j
    seen[plain(raw.correct.text)] = 1
    raw.wrong.forEach(function (w) {
      if (!w || w.text === undefined || w.text === null) return
      var k = plain(w.text)
      if (seen[k]) return
      if (typeof w.v === 'number' && (w.v === cv || pool.some(function (p) { return p.v === w.v }))) return
      seen[k] = 1
      pool.push(w)
    })
    if (pool.length < 3) return null
    var numeric = typeof cv === 'number' && isFinite(cv) && pool.every(function (c) { return typeof c.v === 'number' && isFinite(c.v) })
    var ordered = raw.ordered !== undefined ? !!raw.ordered : numeric
    function mix(list) { var c = list.slice(); for (var a = c.length - 1; a > 0; a--) { var b = Math.floor(r() * (a + 1)), t = c[a]; c[a] = c[b]; c[b] = t } return c }
    // "must" distractors are kept first; the rest are drawn at random so the same generator does not always show the same set.
    function take(list, k) { return list.filter(function (w) { return w.must }).concat(mix(list.filter(function (w) { return !w.must }))).slice(0, k) }
    var chosen
    if (numeric && ordered) {
      // Numeric choices are listed in ascending order, so vary how many wrong values sit below the right one.
      var lows = pool.filter(function (w) { return w.v < cv }), highs = pool.filter(function (w) { return w.v > cv })
      var feasible = [0, 1, 2, 3].filter(function (t) { return lows.length >= t && highs.length >= 3 - t })
      if (!feasible.length) return null
      var below = feasible[Math.floor(r() * feasible.length)]
      chosen = take(lows, below).concat(take(highs, 3 - below))
    } else chosen = take(pool, 3)
    var all = [{ text: raw.correct.text, why: raw.correct.why, v: cv, ok: true }].concat(chosen.map(function (w) { return { text: w.text, why: w.why, v: w.v } }))
    if (ordered && numeric) all.sort(function (a, b) { return a.v - b.v })
    else if (!ordered) all = mix(all)
    var q = { topic: raw.topic || def.topic, skill: raw.skill || def.skill, difficulty: raw.difficulty || def.difficulty, stem: raw.stem }
    if (def.also) q.also = def.also
    if (raw.figures) q.figures = raw.figures
    if (raw.ask) q.ask = raw.ask
    q.choices = all.map(function (c) { return String(c.text) })
    if (ordered) q.ordered = true
    q.answer = -1
    all.forEach(function (c, k) { if (c.ok) q.answer = k })
    q.solution = raw.solution
    q.rationales = all.map(function (c) {
      if (!c.why) throw new Error(def.id + ': every choice needs a "why"')
      return c.ok && !/^\s*correct\b/i.test(c.why) ? 'Correct. ' + c.why : c.why
    })
    q.takeaway = raw.takeaway
    // the explanation's diagrams stay off saved tests (exam.js draws them again from the generator and seed)
    if (raw.explainFigures) Object.defineProperty(q, 'explainFigures', { value: raw.explainFigures, enumerable: false, configurable: true, writable: true })
    return q
  }

  var Gen = {
    /** def: { id, topic, also?, skill, difficulty, title, conv?, make(h) } */
    define: function (def) {
      if (!def || !def.id || byId[def.id]) throw new Error('generator id missing or duplicated: ' + (def && def.id))
      if (typeof def.make !== 'function') throw new Error(def.id + ': make() is missing')
      defs.push(def); byId[def.id] = def
    },
    list: function () { return defs.slice() },
    get: function (id) { return byId[id] || null },
    forTopic: function (topic) { return defs.filter(function (d) { return d.topic === topic }) },
    /** Builds the question for (generator id, seed). The same pair always gives the same question. */
    make: function (id, seed) {
      var def = byId[id]
      if (!def) throw new Error('unknown generator: ' + id)
      for (var attempt = 0; attempt < 40; attempt++) {
        var r = mulberry(hash(id + '|' + seed + '|' + attempt)), raw = def.make(helpers(r))
        var q = raw ? assemble(def, raw, r) : null
        if (q) { q.id = 'g.' + id + '.' + seed; q.gen = id; q.seed = seed; return q }
      }
      throw new Error('generator ' + id + ' could not build four distinct choices for seed ' + seed)
    },
    util: { sig: sig, sci: sci, fix: fix, minus: minus, clean: clean, roundSig: roundSig, hash: hash, rng: mulberry }
  }
  g.Gen = Gen
})(typeof window !== 'undefined' ? window : globalThis)
