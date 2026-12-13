/* Unit 2 generators, part A (ids u2-a-…): systems and center of mass, normal forces and rope tensions in free-body
   diagrams, Newton's third law (contact forces, push-offs), Newton's first law (v–t graphs, coasting once a force
   stops) and Newton's second law (pulley systems, elevators and apparent weight). */
(function (g) {
  'use strict'
  var Gen = g.Gen

  var MS2 = 'm/s<sup>2</sup>'
  function gOf(h) { return h.chance(0.5) ? 9.8 : 10 }
  function gStr(gv) { return gv === 10 ? '10' : '9.8' }
  function useG(h, gv) { return 'Use ' + h.v('g') + ' = ' + gStr(gv) + ' ' + MS2 + '.' }
  function deg(h, a) { return h.fix(a, 0) + '°' }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1) }
  function rad(d) { return d * Math.PI / 180 }
  /** 'a' or 'an' before a number written as text ("an 8.0 kg", "an 11 kg", "a 180 g"). */
  function art(txt) { var ip = String(txt).replace(/<[^>]+>/g, '').split(/[.\s]/)[0]; return /^8/.test(ip) || ((ip.length === 2 || ip.length === 5) && /^1[18]/.test(ip)) ? 'an' : 'a' }
  function Art(txt) { return cap(art(txt)) }
  /** Drops numeric distractors closer than tol to the right value or to a distractor already kept, so no two choices
      differ only by rounding (a student who rounds an intermediate step must not land on a wrong choice). */
  function apart(list, cv, tol) {
    var kept = []
    list.forEach(function (w) {
      if (typeof w.v !== 'number') { kept.push(w); return }
      if (Math.abs(w.v - cv) < tol) return
      if (kept.some(function (k) { return typeof k.v === 'number' && Math.abs(k.v - w.v) < tol })) return
      kept.push(w)
    })
    return kept
  }
  /** A weight m·g written exactly (m is a whole number of kilograms, so 9.8 m gives at most one decimal place). */
  function wN(h, x) { return h.fix(x, Math.abs(x - Math.round(x)) < 1e-9 ? 0 : 1) + ' N' }

  // ---------------------------------------------------------------------------------------------------------------
  // Explanation figures ("Picture it", drawn by diagrams.js; see docs/DIAGRAMS.md): a scene of what happens and the
  // free-body diagrams. They are built only from values make() has already computed and never call a random helper
  // (h.int, h.pick, h.step, h.chance, h.shuffle, h.sample), so a saved seed always draws the same pictures.
  var D2R = Math.PI / 180
  var LG = '<i>F</i><sub>g</sub>', LN = '<i>F</i><sub>N</sub>', LT = '<i>T</i>'
  /** One force for a 'forces' list or an 'fbd': label, direction (degrees from +x), magnitude, extra fields (push, shift, parts). */
  function fc(label, dir, size, more) { var f = { label: label, dir: dir, size: size }; if (more) for (var k in more) f[k] = more[k]; return f }
  /** A label with its value: "F_N = 42 N". */
  function eq(sym, val) { return sym + ' = ' + val }
  /** A drawing coordinate, rounded to 0.1 unit. */
  function q1(x) { return Math.round(x * 10) / 10 }
  /** The 'shift' that moves the arrow of a force pointing at dir by dx to the right and dy down on screen. */
  function across(dir, dx, dy) { return q1(dx * Math.sin(dir * D2R) + dy * Math.cos(dir * D2R)) }
  /** Rough width of a 12-unit label, to size a block so that its name fits inside. */
  function textW(s) { return String(s).replace(/<[^>]+>/g, '').length * 6.9 }
  function scene(alt, caption, items, more) { var f = { type: 'scene', alt: alt, caption: caption, items: items }; if (more) for (var k in more) f[k] = more[k]; return f }
  function fbd(o) { var f = { type: 'fbd' }; for (var k in o) f[k] = o[k]; return f }
  /** Several drawings on one scale: the 'long' (length of the largest arrow) for a drawing whose largest force is big,
      when the largest force of them all is drawn L long. */
  function longOf(big, all, L) { return q1(L * big / all) }
  /** Where a ray from the centre (cx, cy) of a w × h box, at deg degrees from +x, leaves the box (screen y down). */
  function exitPt(cx, cy, w, h, deg) {
    var ux = Math.cos(deg * D2R), uy = -Math.sin(deg * D2R)
    var t = Math.min(Math.abs(ux) > 1e-9 ? w / 2 / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-9 ? h / 2 / Math.abs(uy) : 1e9)
    return [q1(cx + ux * t), q1(cy + uy * t)]
  }
  /** Heights on a stick figure h tall standing on y = ground: its shoulders (where 'arms' are drawn) and its middle
      (where forces on a person start). */
  function shoulder(ground, h) { return q1(ground - 0.68 * h) }
  function middle(ground, h) { return q1(ground - 0.48 * h) }
  /** The opening paragraph of a worked solution that walks through the picture. */
  function look(text) { return '<p>' + text + '</p>' }

  // ---------------------------------------------------------------------------------------------------------------
  // 2.1  u2-a-cm-rod: center of mass of a uniform stick carrying two small objects (find it, or place an object).
  var RODS = [
    { what: 'uniform meter stick', short: 'stick', L: [100, 100, 1], lu: 'cm', grid: 5, M: [100, 200, 10], mu: 'g', m: [50, 400, 25], loads: ['clamp', 'hanging mass', 'lump of clay'] },
    { what: 'uniform wooden plank', short: 'plank', L: [3.0, 5.0, 0.5], lu: 'm', grid: 0.25, M: [8, 24, 1], mu: 'kg', m: [2, 15, 1], loads: ['paint can', 'toolbox', 'bucket of sand'] },
    { what: 'uniform aluminum bar', short: 'bar', L: [1.2, 2.0, 0.2], lu: 'm', grid: 0.1, M: [0.6, 2.0, 0.1], mu: 'kg', m: [0.2, 1.5, 0.1], loads: ['clamp', 'small weight', 'motion sensor'] }
  ]
  /** u2-a-cm-rod picture: the stick drawn to scale from x = 0 at its left end, its own mass as a dot at its center, the
      attached objects as small blocks, the center of mass as a dashed line with a dimension line from the left end, and
      o.marks: more dimension lines from the left end. */
  function rodScene(o) {
    var X0 = 50, W = 280, Y = 70, s = W / o.L, LY = Y - 34
    function px(x) { return q1(X0 + s * x) }
    var items = [{ k: 'block', x: X0 + W / 2, y: Y, w: W, h: 10 }]
    o.objs.forEach(function (b) { items.push({ k: 'block', x: px(b.x), y: Y, w: 16, h: 24 }) })
    items.push({ k: 'dots', pts: [[px(o.half), Y]] })
    // one row of labels above the stick, pushed apart where they would overlap, each joined to its object by a short line
    var labs = o.objs.map(function (b) { return { x: px(b.x), t: b.txt, top: Y - 12 } }).concat([{ x: px(o.half), t: o.stickTxt, top: Y - 5 }])
    labs.sort(function (p, q) { return p.x - q.x })
    labs.forEach(function (l) { l.p = l.x; l.w = textW(l.t) * 0.95 + 10 })
    for (var it = 0; it < 40; it++) for (var i = 0; i + 1 < labs.length; i++) {
      var need = (labs[i].w + labs[i + 1].w) / 2 - (labs[i + 1].p - labs[i].p)
      if (need > 0) { labs[i].p -= need / 2 + 0.01; labs[i + 1].p += need / 2 + 0.01 }
    }
    labs.forEach(function (l) {
      items.push({ k: 'line', pts: [[l.x, l.top - 1], [q1(l.p), LY + 8]], muted: true })
      items.push({ k: 'text', x: q1(l.p), y: LY, text: l.t, size: 12 })
    })
    var xc = px(o.xc), y1 = Y + 40
    items.push({ k: 'line', pts: [[xc, Y + 6], [xc, y1]], dash: true })
    items.push({ k: 'measure', from: [X0, y1], to: [xc, y1], label: o.xcTxt })
    ;(o.marks || []).forEach(function (mk, i) { var y = y1 + 26 * (i + 1); items.push({ k: 'measure', from: [X0, y], to: [px(mk.x), y], label: mk.txt }) })
    items.push({ k: 'text', x: X0 - 14, y: Y, text: '<i>x</i> = 0', anchor: 'end', size: 11, muted: true })
    return scene(o.alt, o.caption, items)
  }
  Gen.define({
    id: 'u2-a-cm-rod', topic: '2.1', skill: 'setup', difficulty: 2,
    title: 'Center of mass of a uniform stick carrying small objects (find it, or place an object)',
    make: function (h) {
      var S = h.pick(RODS)
      var L = h.step(S.L[0], S.L[1], S.L[2]), M = h.step(S.M[0], S.M[1], S.M[2]), n = Math.round(L / S.grid)
      var nm = h.sample(S.loads, 2)
      var m1 = h.step(S.m[0], S.m[1], S.m[2]), m2 = h.step(S.m[0], S.m[1], S.m[2])
      var half = h.clean(L / 2), Mt = h.clean(M + m1 + m2)
      var X = h.v('x'), Xc = h.v('x', 'cm')
      function P(x) { return h.sig(x, 3) + ' ' + S.lu }
      function Ms(x) { return h.sig(x, 3) + ' ' + S.mu }
      var intro = Art(Ms(M)) + ' ' + Ms(M) + ' ' + S.what + ' is ' + P(L) + ' long. Positions are measured from its left end (' + X + ' = 0). '
      var stickWhy = 'A uniform ' + S.short + '’s mass acts at its center, ' + X + ' = ' + P(half) + '.'

      if (h.chance(0.6)) {
        // Find the center of mass.
        var x1 = h.clean(S.grid * h.int(0, n)), x2 = h.clean(S.grid * h.int(0, n))
        if (x1 === x2 || (Math.abs(x1 - half) < S.grid && Math.abs(x2 - half) < S.grid)) return null
        var num = M * half + m1 * x1 + m2 * x2, xc = num / Mt
        var stem = '<p>' + intro + Art(Ms(m1)) + ' ' + Ms(m1) + ' ' + nm[0] + ' is attached at ' + X + ' = ' + P(x1) + ', and ' + art(Ms(m2)) + ' ' + Ms(m2) + ' ' + nm[1] +
          ' is attached at ' + X + ' = ' + P(x2) + '. Treat the two attached objects as point masses.</p><p>Where is the center of mass of the ' + S.short + ' and the two objects together?</p>'
        var wrong = [
          { text: P((m1 * x1 + m2 * x2) / (m1 + m2)), v: (m1 * x1 + m2 * x2) / (m1 + m2), why: 'This leaves out the ' + Ms(M) + ' ' + S.short + ' itself. The ' + S.short + ' is part of the system, and its mass acts at its center, ' + X + ' = ' + P(half) + '.' },
          { text: P((m1 * x1 + m2 * x2) / Mt), v: (m1 * x1 + m2 * x2) / Mt, why: 'This counts the ' + S.short + '’s mass in the total but gives it position zero, as if all of it sat at the left end. ' + stickWhy },
          { text: P((half + x1 + x2) / 3), v: (half + x1 + x2) / 3, why: 'This averages the three positions (' + P(half) + ', ' + P(x1) + ' and ' + P(x2) + ') without weighting them by mass. The center of mass lies closer to the heavier parts of the system.' },
          { text: P((M * L + m1 * x1 + m2 * x2) / Mt), v: (M * L + m1 * x1 + m2 * x2) / Mt, why: 'This places the ' + S.short + '’s mass at its far end, ' + X + ' = ' + P(L) + ', instead of at its midpoint. ' + stickWhy }
        ]
        var dn = num / (m1 + m2)
        if (dn <= L) wrong.push({ text: P(dn), v: dn, why: 'This puts the ' + S.short + '’s term ' + Ms(M) + ' × ' + P(half) + ' in the numerator but leaves its mass out of the total mass in the denominator. Divide by the mass of the whole system, ' + Ms(Mt) + '.' })
        wrong = apart(wrong, xc, 0.015 * L)
        var rodFig = rodScene({ L: L, half: half, stickTxt: S.short + ' ' + Ms(M), objs: [{ x: x1, txt: Ms(m1) }, { x: x2, txt: Ms(m2) }], xc: xc, xcTxt: Xc + ' = ' + P(xc),
          alt: 'The ' + P(L) + ' ' + S.short + ' drawn to scale, with x = 0 at its left end. A dot at its center, ' + P(half) + ', stands for its own ' + Ms(M) + '. The ' + Ms(m1) + ' ' + nm[0] + ' is at ' + P(x1) + ' and the ' + Ms(m2) + ' ' + nm[1] + ' at ' + P(x2) + '. A dashed line marks the center of mass, ' + P(xc) + ' from the left end.',
          caption: 'The dot is the ' + S.short + '’s own ' + Ms(M) + ', acting at its center. The center of mass (dashed) is ' + P(xc) + ' from the left end.' })
        return {
          stem: stem,
          correct: { text: P(xc), v: xc, why: 'The ' + S.short + '’s mass acts at its center, and every mass is weighted by its position: ' + Xc + ' = (' + Ms(M) + ' × ' + P(half) + ' + ' + Ms(m1) + ' × ' + P(x1) + ' + ' + Ms(m2) + ' × ' + P(x2) + ') ÷ ' + Ms(Mt) + ' = ' + P(xc) + '.' },
          wrong: wrong,
          explainFigures: [rodFig],
          solution: look('In the picture, the dot at the ' + S.short + '’s center stands for its own ' + Ms(M) + ', and the ' + nm[0] + ' (' + Ms(m1) + ') and the ' + nm[1] + ' (' + Ms(m2) + ') sit at ' + P(x1) + ' and ' + P(x2) + '. The center of mass (dashed line) is the mass-weighted average of those three positions, so it lies nearer the heavier parts, at ' + P(xc) + '.') +
            '<p>Choose the system: the ' + S.short + ' and both objects. ' + stickWhy + ' Each attached object is a point mass at its own position.</p><p>' + Xc + ' = Σ' + h.v('m') + h.v('x') + ' ÷ Σ' + h.v('m') + ' = (' + Ms(M) + ' × ' + P(half) + ' + ' + Ms(m1) + ' × ' + P(x1) + ' + ' + Ms(m2) + ' × ' + P(x2) + ') ÷ (' + Ms(M) + ' + ' + Ms(m1) + ' + ' + Ms(m2) + ') = ' + P(xc) + '.</p><p>Check: the answer lies between the parts of the system and nearer the heavier ones.</p>',
          takeaway: 'A uniform object’s mass acts at its geometric center; include it in the system and weight every position by its mass.'
        }
      }

      // Place the second object so the center of mass lands on a target point.
      var xa = h.clean(S.grid * h.int(0, n)), xb = h.clean(S.grid * h.int(1, n - 1))
      if (xa === xb) return null
      var xt = (M * half + m1 * xa + m2 * xb) / Mt, xtR = h.roundSig(xt, 3)
      if (Math.abs(xtR - xa) < S.grid || Math.abs(xtR - half) < S.grid / 2) return null
      var x2c = (xtR * Mt - M * half - m1 * xa) / m2
      if (x2c < 0 || x2c > L) return null
      var stem2 = '<p>' + intro + Art(Ms(m1)) + ' ' + Ms(m1) + ' ' + nm[0] + ' is attached at ' + X + ' = ' + P(xa) + '. ' + Art(Ms(m2)) + ' ' + Ms(m2) + ' ' + nm[1] + ' is to be attached so that the center of mass of the whole system (the ' + S.short +
        ' and both objects) is at ' + X + ' = ' + P(xtR) + '. Treat the attached objects as point masses.</p><p>At what position must the ' + nm[1] + ' be attached?</p>'
      var cand = [
        { v: (xtR * (m1 + m2) - m1 * xa) / m2, why: 'This leaves the ' + S.short + ' out of the system. Its ' + Ms(M) + ' acting at its center, ' + X + ' = ' + P(half) + ', also shifts the center of mass.' },
        { v: (xtR * Mt - m1 * xa) / m2, why: 'This counts the ' + S.short + '’s mass in the total but gives it position zero, as if it all sat at the left end. ' + stickWhy },
        { v: 2 * xtR - xa, why: 'This places the ' + nm[1] + ' as far past the target point as the ' + nm[0] + ' is on the other side. That balances only two equal masses, and it ignores the ' + S.short + '.' },
        { v: (xtR * (m1 + m2) - M * half - m1 * xa) / m2, why: 'This keeps the ' + S.short + '’s term ' + Ms(M) + ' × ' + P(half) + ' but leaves its mass out of the total mass that multiplies ' + P(xtR) + '. The total must include every part of the system.' },
        { v: (xtR * Mt - M * L - m1 * xa) / m2, why: 'This places the ' + S.short + '’s mass at its far end, ' + X + ' = ' + P(L) + ', instead of at its midpoint. ' + stickWhy }
      ]
      var wrong2 = apart(cand.filter(function (c) { return c.v >= 0 && c.v <= L }).map(function (c) { return { text: P(c.v), v: c.v, why: c.why } }), x2c, 0.015 * L)
      var rodFig2 = rodScene({ L: L, half: half, stickTxt: S.short + ' ' + Ms(M), objs: [{ x: xa, txt: Ms(m1) }, { x: x2c, txt: Ms(m2) }], xc: xtR, xcTxt: Xc + ' = ' + P(xtR) + ' (target)',
        marks: [{ x: x2c, txt: nm[1] + ' at ' + P(x2c) }],
        alt: 'The ' + P(L) + ' ' + S.short + ' drawn to scale, with x = 0 at its left end. A dot at its center, ' + P(half) + ', stands for its own ' + Ms(M) + '. The ' + Ms(m1) + ' ' + nm[0] + ' is at ' + P(xa) + ' and the ' + Ms(m2) + ' ' + nm[1] + ' is drawn where it must go, ' + P(x2c) + '. A dashed line marks the target center of mass, ' + P(xtR) + ' from the left end.',
        caption: 'With the ' + nm[1] + ' at ' + P(x2c) + ', the center of mass (dashed) lands on the target. The dot is the ' + S.short + '’s own ' + Ms(M) + '.' })
      return {
        stem: stem2,
        correct: { text: P(x2c), v: x2c, why: 'The target position times the total mass must equal Σ' + h.v('m') + h.v('x') + ', with the ' + S.short + '’s mass at its center: ' + P(xtR) + ' × ' + Ms(Mt) + ' = ' + Ms(M) + ' × ' + P(half) + ' + ' + Ms(m1) + ' × ' + P(xa) + ' + ' + Ms(m2) + ' × ' + h.v('x') + ', so ' + h.v('x') + ' = ' + P(x2c) + '.' },
        wrong: wrong2,
        explainFigures: [rodFig2],
        solution: look('The picture shows the finished arrangement: the ' + S.short + '’s own ' + Ms(M) + ' acts at its center (the dot at ' + P(half) + '), the ' + nm[0] + ' is at ' + P(xa) + ', and the ' + nm[1] + ' goes at ' + P(x2c) + ', which puts the center of mass (dashed line) exactly on the target, ' + P(xtR) + '.') +
          '<p>The system is the ' + S.short + ' and both objects. ' + stickWhy + '</p><p>' + Xc + ' × (total mass) = Σ' + h.v('m') + h.v('x') + ', so ' + P(xtR) + ' × ' + Ms(Mt) + ' = ' + Ms(M) + ' × ' + P(half) + ' + ' + Ms(m1) + ' × ' + P(xa) + ' + ' + Ms(m2) + ' × ' + h.v('x') + '.</p><p>' +
          h.v('x') + ' = (' + P(xtR) + ' × ' + Ms(Mt) + ' − ' + Ms(M) + ' × ' + P(half) + ' − ' + Ms(m1) + ' × ' + P(xa) + ') ÷ ' + Ms(m2) + ' = ' + P(x2c) + '.</p>',
        takeaway: 'Work backward from the definition: target position × total mass must equal Σmx, with the uniform stick’s mass at its center.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.1  u2-a-cm-meet: internal forces only, so the center of mass stays at rest (where do two objects meet?).
  var MEET = [
    { pull: true, A: 'skater A', B: 'skater B', both: 'the skaters', m1: [40, 95, 1], m2: [40, 95, 1], d: [4.0, 12.0, 0.5], mf: 0, df: 1, u: 'm',
      stem: function (a, b, d) { return 'Skater A (' + a + ') and skater B (' + b + ') stand at rest on frictionless ice, ' + d + ' apart, each holding one end of a light rope. Skater A pulls the rope in hand over hand, while skater B just holds on.' },
      force: 'the rope' },
    { pull: true, A: 'the astronaut', B: 'the crate', both: 'the astronaut and the crate', m1: [80, 130, 1], m2: [30, 260, 5], d: [5.0, 20.0, 0.5], mf: 0, df: 1, u: 'm',
      stem: function (a, b, d) { return 'An astronaut of mass ' + a + ' (including her suit) floats at rest in deep space, ' + d + ' from ' + art(b) + ' ' + b + ' supply crate that is also at rest. A light tether joins them, and she reels the tether in.' },
      force: 'the tether' },
    { pull: false, A: 'cart A', B: 'cart B', both: 'the carts', m1: [0.25, 1.50, 0.05], m2: [0.25, 1.50, 0.05], d: [30, 90, 5], mf: 2, df: 0, u: 'cm',
      stem: function (a, b, d) { return 'Cart A (' + a + ') and cart B (' + b + ') are held at rest ' + d + ' apart on a level track with negligible friction. Magnets on the carts attract each other, and both carts are released at the same moment.' },
      force: 'the magnetic force' }
  ]
  Gen.define({
    id: 'u2-a-cm-meet', topic: '2.1', also: ['2.3'], skill: 'concept', difficulty: 2,
    title: 'Two objects pull together with internal forces: the center of mass stays put',
    make: function (h) {
      var S = h.pick(MEET)
      var m1 = h.step(S.m1[0], S.m1[1], S.m1[2]), m2 = h.step(S.m2[0], S.m2[1], S.m2[2]), d = h.step(S.d[0], S.d[1], S.d[2])
      if (Math.max(m1, m2) / Math.min(m1, m2) < 1.25) return null
      function kg(x) { return h.fix(x, S.mf) + ' kg' }
      function D(x) { return x === 0 ? '0 ' + S.u : h.sig(x, 3) + ' ' + S.u }
      var dTxt = h.fix(d, S.df) + ' ' + S.u
      var A = S.A, B = S.B, heavyA = m1 > m2
      var base = '<p>' + S.stem(kg(m1), kg(m2), dTxt) + '</p>'
      var cmWhy = 'The only horizontal forces are between ' + S.both + ' (' + S.force + ' pulls on both, equally and oppositely), so they are internal to the system. The system’s center of mass starts at rest and stays at rest.'

      // Picture: both objects where they start, the equal and opposite pulls on them, and the center of mass (dashed line).
      var kind = S.A === 'skater A' ? 'sk' : S.A === 'the astronaut' ? 'as' : 'ca'
      var GY = 120, XA = 60, GAP = 220, XB = XA + GAP, sc = GAP / d, XC = q1(XA + GAP * m2 / (m1 + m2)), PH = 64
      var light = Math.min(m1, m2), heavy = Math.max(m1, m2), pl = kind === 'ca' ? '<i>F</i><sub>mag</sub>' : LT
      var pairTxt = kind === 'sk' ? 'the light rope has the same tension at both ends, so it pulls skater A toward B and skater B toward A with forces of the same size, and on each skater gravity and the normal force cancel'
        : kind === 'as' ? 'the light tether has the same tension at both ends, so it pulls the astronaut toward the crate and the crate toward the astronaut with forces of the same size, and nothing else acts on them in deep space'
          : 'the magnets pull cart A toward B and cart B toward A with forces of the same size (a third-law pair), and on each cart gravity and the normal force cancel'
      var where = kind === 'sk' ? 'Skater A (' + kg(m1) + ', left) and skater B (' + kg(m2) + ', right) stand ' + dTxt + ' apart on ice, holding a rope between them.'
        : kind === 'as' ? 'The astronaut (' + kg(m1) + ', left) floats ' + dTxt + ' from the ' + kg(m2) + ' crate (right), joined to it by a tether.'
          : 'Cart A (' + kg(m1) + ', left) and cart B (' + kg(m2) + ', right) sit ' + dTxt + ' apart on a level track.'
      where += ' Equal arrows: ' + S.force + ' pulls A to the right and B to the left. A dashed line marks the center of mass, ' + D(d * m2 / (m1 + m2)) + ' from A’s start.'
      function meetScene(marks, alt, caption) {
        var it = []
        if (kind !== 'as') it.push({ k: 'ground', x1: XA - 50, x2: XB + 50, y: GY })
        if (kind === 'ca') it.push({ k: 'cart', id: 'a', x: XA, ground: GY, w: 76, label: 'A ' + kg(m1) }, { k: 'cart', id: 'b', x: XB, ground: GY, w: 76, label: 'B ' + kg(m2) })
        else {
          var R = 0.34 * PH, sh = shoulder(GY, PH)
          it.push({ k: 'person', id: 'a', x: XA, ground: GY, h: PH, arms: 'right', label: (kind === 'sk' ? 'A, ' : 'astronaut, ') + kg(m1) })
          if (kind === 'sk') it.push({ k: 'person', id: 'b', x: XB, ground: GY, h: PH, arms: 'left', label: 'B, ' + kg(m2) }, { k: 'rope', pts: [[q1(XA + R), sh], [q1(XB - R), sh]] })
          else it.push({ k: 'block', id: 'b', x: XB, y: middle(GY, PH), w: 60, h: 46, label: kg(m2) }, { k: 'rope', pts: [[q1(XA + R), sh], [XB - 30, sh]] })
        }
        it.push({ k: 'line', pts: [[XC, GY + 3], [XC, GY + 56]], dash: true }, { k: 'text', x: XC, y: GY + 66, text: 'center of mass', size: 11, muted: true })
        it.push({ k: 'forces', on: 'a', accel: { dir: 0 }, list: [fc(pl, 0, 1)] }, { k: 'forces', on: 'b', accel: { dir: 180 }, list: [fc(pl, 180, 1)] })
        return scene(alt, caption, it.concat(marks))
      }
      /** One free-body diagram per object, on one scale. The size of the pull is not given: it is drawn as 0.3 of the
          heavier object's weight, the same on both (weights in units of kg × g). */
      function meetFbds() {
        function aLen(mm) { return q1(Math.max(14, 40 * light / mm)) }
        function less(mm) { return mm === light ? 'Less mass, so the larger acceleration.' : 'More mass, so the smaller acceleration.' }
        if (kind === 'as') return [
          fbd({ body: 'dot', alt: 'Free-body diagram of the astronaut as a dot: one force, the tether’s pull toward the crate. Acceleration toward the crate.', caption: 'The astronaut (the dot): the tether is the only force, toward the crate. ' + less(m1), accel: { dir: 0, len: aLen(m1) }, forces: [fc(LT, 0, 1)] }),
          fbd({ body: 'box', name: 'crate', w: 56, h: 40, alt: 'Free-body diagram of the crate: one force, the tether’s pull toward the astronaut, the same length as on the astronaut. Acceleration toward the astronaut.', caption: 'The crate: the same tether pulls it just as hard, toward her. ' + less(m2), accel: { dir: 180, len: aLen(m2) }, forces: [fc(LT, 180, 1)] })
        ]
        var Tw = 0.3 * heavy, who = kind === 'sk' ? ['Skater A (the dot)', 'Skater B (the dot)'] : ['Cart A', 'Cart B']
        return [[m1, 0, who[0], 'B'], [m2, 180, who[1], 'A']].map(function (o) {
          var f = { alt: 'Free-body diagram of ' + o[2].replace(' (the dot)', '').toLowerCase() + ': the normal force up and gravity down, equal, and the ' + (kind === 'sk' ? 'rope’s' : 'magnetic') + ' pull toward ' + o[3] + ', the same size as on the other ' + (kind === 'sk' ? 'skater' : 'cart') + '. Acceleration toward ' + o[3] + '.',
            caption: o[2] + ': the pull toward ' + o[3] + ' is the only unbalanced force. ' + less(o[0]),
            accel: { dir: o[1], len: aLen(o[0]) }, long: longOf(Math.max(o[0], Tw), heavy, 78), forces: [fc(LN, 90, o[0]), fc(LG, 270, o[0]), fc(pl, o[1], Tw)] }
          if (kind === 'ca') { f.body = 'cart'; f.name = o[3] === 'B' ? 'A' : 'B'; f.surface = true } else f.body = 'dot'
          return fbd(f)
        })
      }

      if (h.chance(0.6)) {
        var dA = d * m2 / (m1 + m2)
        var wrong = [
          { text: D(d / 2), v: d / 2, why: 'This assumes both move the same distance and meet at the midpoint. The forces on them are equal, but the lighter one gets the larger acceleration and covers more of the gap.' },
          { text: D(d * m1 / (m1 + m2)), v: d * m1 / (m1 + m2), why: 'This gives the heavier one the larger share of the distance. Equal forces give the lighter one the larger acceleration, so they meet closer to the heavier one’s starting point.' }
        ]
        if (S.pull) {
          wrong.push({ text: D(0), v: 0, why: 'This assumes ' + A + ', who does the pulling, stays put while only ' + B + ' moves. ' + cap(S.force) + ' is light, so it has the same tension at both ends: it pulls on ' + A + ' just as hard as on ' + B + ', so both move.' })
          wrong.push({ text: D(d), v: d, why: 'This assumes only ' + A + ' moves, as if hauling herself along a fixed line. ' + cap(S.force) + ' also pulls ' + B + ' toward ' + A + ', so ' + B + ' moves too.' })
        } else {
          wrong.push({ text: D(heavyA ? 0 : d), v: heavyA ? 0 : d, why: 'This assumes the heavier cart stays still while the lighter one does all the moving. The magnetic forces on the two carts are equal and opposite, so both carts accelerate.' })
        }
        var meetFig = meetScene([{ k: 'measure', from: [XA, GY + 30], to: [XC, GY + 30], label: D(dA) }], where + ' They meet there.',
          'The pulls are equal, opposite and internal, so the center of mass (dashed) stays put: ' + S.both + ' meet ' + D(dA) + ' from ' + A + '’s start.')
        return {
          stem: base + '<p>Where do ' + S.both + ' meet? Give the distance from ' + A + '’s starting position.</p>',
          correct: { text: D(dA), v: dA, why: cmWhy + ' They meet at the center of mass, ' + dTxt + ' × ' + kg(m2) + ' ÷ (' + kg(m1) + ' + ' + kg(m2) + ') = ' + D(dA) + ' from ' + A + '’s start.' },
          wrong: wrong,
          explainFigures: [meetFig].concat(meetFbds()),
          solution: look('In the picture, ' + pairTxt + '. These pulls are internal to the system, so its center of mass (dashed line) never moves; ' + S.both + ' meet there, ' + D(dA) + ' from ' + A + '’s start, closer to the heavier one.') +
            '<p>Take ' + S.both + ' as the system. ' + cmWhy + '</p><p>Put ' + A + ' at ' + h.v('x') + ' = 0 and ' + B + ' at ' + h.v('x') + ' = ' + dTxt + ': ' + h.v('x', 'cm') + ' = (' + kg(m1) + ' × 0 + ' + kg(m2) + ' × ' + dTxt + ') ÷ (' + kg(m1) + ' + ' + kg(m2) + ') = ' + D(dA) + '.</p><p>They meet there, nearer the heavier one, because the lighter one has the larger acceleration.</p>',
          takeaway: 'Internal forces cannot move a system’s center of mass; objects that pull on each other meet at their original center of mass.'
        }
      }

      // How far has B moved when A has moved s?
      var s = h.roundSig(h.step(0.2, 0.7, 0.05) * d * m2 / (m1 + m2), 2)
      var sB = s * m1 / m2
      if (s <= 0 || s + sB >= 0.9 * d) return null
      if (s < 0.08 * d) return null
      var sT = h.sig(s, 2) + ' ' + S.u
      var wrong2 = [
        { text: D(s), v: s, why: 'This assumes they move equal distances. The forces are equal, but the accelerations are not: the distances moved are inversely proportional to the masses.' },
        { text: D(s * m2 / m1), v: s * m2 / m1, why: 'This inverts the mass ratio, giving the heavier one the larger distance. The center of mass stays fixed, so ' + kg(m1) + ' × ' + sT + ' = ' + kg(m2) + ' × (distance ' + B + ' moves).' },
        { text: D(d - s), v: d - s, why: 'This assumes they have already met, so that ' + B + ' covered the rest of the gap. When ' + A + ' has moved only ' + sT + ', they are still apart.' },
        { text: D(s * m1 / (m1 + m2)), v: s * m1 / (m1 + m2), why: 'This multiplies by ' + kg(m1) + ' ÷ ' + kg(m1 + m2) + ', the mass fraction used to locate a center of mass, instead of by the mass ratio ' + kg(m1) + ' ÷ ' + kg(m2) + '.' }
      ]
      if (S.pull) wrong2.push({ text: D(0), v: 0, why: 'This assumes ' + B + ' does not move because only ' + A + ' is pulling. ' + cap(S.force) + ' pulls on ' + B + ' as hard as on ' + A + ', so ' + B + ' moves too.' })
      else if (!heavyA) wrong2.push({ text: D(0), v: 0, why: 'This assumes the heavier cart stays still. The magnetic forces on the two carts are equal and opposite, so the heavier cart moves too, only less.' })
      var meetFig2 = meetScene([{ k: 'arrow', from: [XA, GY + 30], to: [q1(XA + s * sc), GY + 30], kind: 'mute', label: sT }, { k: 'arrow', from: [XB, GY + 48], to: [q1(XB - sB * sc), GY + 48], kind: 'mute', label: D(sB) }],
        where + ' Arrows below show how far each has moved at that moment: A ' + sT + ', B ' + D(sB) + '.',
        'The center of mass (dashed) stays put, so the lighter one moves farther: ' + A + ' ' + sT + ', ' + B + ' ' + D(sB) + '.')
      return {
        stem: base + '<p>At the moment ' + A + ' has moved ' + sT + ' toward ' + B + ', how far has ' + B + ' moved?</p>',
        correct: { text: D(sB), v: sB, why: cmWhy + ' So ' + kg(m1) + ' × ' + sT + ' = ' + kg(m2) + ' × (distance ' + B + ' moves), which gives ' + D(sB) + '.' },
        wrong: wrong2,
        explainFigures: [meetFig2].concat(meetFbds()),
        solution: look('In the picture, ' + pairTxt + '. These pulls are internal to the system, so its center of mass (dashed line) stays put: while ' + A + ' moves ' + sT + ', ' + B + ', with ' + (m2 > m1 ? 'more' : 'less') + ' mass, moves ' + D(sB) + ' (the arrows below them).') +
          '<p>' + cmWhy + '</p><p>For the center of mass not to move, the mass-weighted displacements must cancel: (mass of ' + A + ') × (distance ' + A + ' moves) = (mass of ' + B + ') × (distance ' + B + ' moves).</p><p>' + kg(m1) + ' × ' + sT + ' = ' + kg(m2) + ' × ' + h.v('d') + ', so ' + h.v('d') + ' = ' + D(sB) + '.</p>',
        takeaway: 'With only internal forces the center of mass stays put, so each object’s mass times its distance moved is the same: the lighter one moves farther.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.2  u2-a-fbd-normal: the normal force is not always mg (angled pull or push, incline, stacked boxes with a push).
  Gen.define({
    id: 'u2-a-fbd-normal', topic: '2.2', skill: 'forces', difficulty: 2,
    title: 'Normal force when it does not equal the weight',
    make: function (h) {
      var gv = gOf(h), mode = h.pick(['pull', 'pull', 'push', 'push', 'incline', 'stack', 'stack'])
      var FN = h.v('F', 'N'), th = h.v('θ'), mgS = h.v('m') + h.v('g')
      function N(x) { return h.sig(x, 3) + ' N' }
      var G = useG(h, gv)

      if (mode === 'pull' || mode === 'push') {
        var up = mode === 'pull'
        var OB = up ? h.pick([['crate', 'crate'], ['suitcase', 'suitcase'], ['box of books', 'box'], ['sled loaded with firewood', 'sled']]) : h.pick([['box', 'box'], ['crate', 'crate'], ['loaded cart', 'cart'], ['carton of tiles', 'carton']])
        var obj = OB[1]
        var m = h.int(10, 40), ang = h.int(15, 70)
        if (ang >= 42 && ang <= 48) return null
        var W = m * gv, F = h.roundSig(h.step(0.2, 0.7, 0.05) * W, 2)
        var s = Math.sin(rad(ang)), c = Math.cos(rad(ang))
        var Nc = up ? W - F * s : W + F * s
        if (Nc < 0.2 * W) return null
        var place = obj === 'sled' ? 'across level snow' : 'along a level floor', Ft = h.sig(F, 2) + ' N', mT = h.fix(m, 0) + ' kg'
        var stem = up
          ? '<p>' + Art(mT) + ' ' + mT + ' ' + OB[0] + ' is pulled ' + place + ' by a rope that pulls with a force of ' + Ft + ', angled upward at ' + deg(h, ang) + ' from the horizontal. The ' + obj + ' stays in contact with the ground. ' + G + '</p><p>What is the magnitude of the normal force on the ' + obj + ' from the ground?</p>'
          : '<p>A student pushes ' + art(mT) + ' ' + mT + ' ' + OB[0] + ' along a level floor with a force of ' + Ft + ' directed downward at ' + deg(h, ang) + ' below the horizontal. ' + G + '</p><p>What is the magnitude of the normal force on the ' + obj + ' from the floor?</p>'
        var Fy = F * s, sgn = up ? '−' : '+'
        var wrong = [
          { text: N(W), v: W, why: 'This assumes the normal force always equals the weight, ' + mgS + ' = ' + N(W) + '. The ' + (up ? 'rope' : 'push') + ' has a vertical component of ' + N(Fy) + ' that ' + (up ? 'carries part of the weight' : 'presses the ' + obj + ' into the floor') + ', so the normal force changes.' },
          { text: N(up ? W + Fy : W - Fy), v: up ? W + Fy : W - Fy, why: (up ? 'This adds the rope’s vertical component. The rope pulls up, so the ground needs to push up less, not more: ' : 'This subtracts the push’s vertical component. The push points down into the floor, so the floor must push up more: ') + FN + ' = ' + mgS + ' ' + sgn + ' ' + h.v('F') + ' sin ' + th + '.' },
          { text: N(up ? W - F * c : W + F * c), v: up ? W - F * c : W + F * c, why: 'This uses ' + h.v('F') + ' cos ' + th + ' = ' + N(F * c) + ' as the vertical component. With ' + th + ' measured from the horizontal, cos gives the horizontal part; the vertical part is ' + h.v('F') + ' sin ' + th + ' = ' + N(Fy) + '.' },
          { text: N(up ? W - F : W + F), v: up ? W - F : W + F, why: 'This ' + (up ? 'subtracts' : 'adds') + ' the whole ' + Ft + ' force, as if it were vertical. Only its vertical component, ' + h.v('F') + ' sin ' + th + ' = ' + N(Fy) + ', affects the normal force.' },
          { text: N(up ? m - Fy : m + Fy), v: up ? m - Fy : m + Fy, why: 'This uses the mass, ' + h.fix(m, 0) + ' kg, as if it were the weight in newtons. The weight is ' + mgS + ' = ' + h.fix(m, 0) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(W) + '.' }
        ].filter(function (w) { return w.v > 0 })
        // Picture: the forces on the object, with the rope (pull) or the student (push) that exerts F; whether it speeds up
        // along the floor is not given, so the acceleration is left out ('skip').
        var dF = up ? ang : 360 - ang, GY = 120, isCart = obj === 'cart', bw = 64, bh = up ? 40 : (isCart ? 30 : 44), bx = up ? 80 : 170
        var by = GY - bh / 2 - (isCart ? 12 : 0), angT = deg(h, ang)
        var Fl = eq('<i>F</i>', Ft), nl = eq(LN, N(Nc)), gl = eq(LG, wN(h, W))
        var mxF = up ? W : Nc, Lf = Math.min(150, Math.max(96, Math.ceil(24 * mxF / (F * s))))
        var Lpx = Math.max(18, Lf * F / mxF), split = Lpx * s >= 30 && Lpx * c >= 26   // the dashed parts fit on the diagram itself
        var its = [{ k: 'ground', x1: 0, x2: up ? 300 : 280, y: GY }, { k: isCart ? 'cart' : 'block', id: 'o', x: bx, ground: GY, w: bw, h: bh, label: obj }]
        if (up) {
          var E = exitPt(bx, by, bw, bh, ang)
          its.push({ k: 'rope', pts: [E, [q1(E[0] + 110 * c), q1(E[1] - 110 * s)]] }, { k: 'line', pts: [E, [q1(E[0] + 50), E[1]]], dash: true, muted: true },
            { k: 'angle', x: E[0], y: E[1], r: 34, from: 0, to: ang, label: angT })
        } else its.push({ k: 'person', x: q1(bx - bw / 2 - 1 - 0.34 * 68), ground: GY, h: 68, arms: 'right' })
        // the normal force starts off-centre, away from the angled pull (right) or the student's push (left), so the two
        // arrows and their labels stay apart even at steep angles
        // (a steep pull's short arrow runs along the rope, between the normal force and the angle: there only F fits,
        // and its value is in the free-body diagram)
        its.push({ k: 'forces', on: 'o', accel: 'skip', list: [fc(gl, 270, W), fc(nl, 90, Nc, { shift: up ? -16 : 16 }), fc(up && ang > 50 ? '<i>F</i>' : Fl, dF, F, up ? null : { push: true })] })
        var sinT = '<i>F</i> sin ' + angT, cosT = '<i>F</i> cos ' + angT, vy = up ? -1 : 1
        var nFigs = [
          scene((up ? Art(mT) + ' ' + mT + ' ' + OB[0] + ' on level ground, pulled by a rope angled ' + angT + ' above the horizontal.' : 'A student pushes ' + art(mT) + ' ' + mT + ' ' + OB[0] + ' along a level floor, forward and down at ' + angT + ' below the horizontal.') +
            ' On the ' + obj + ': gravity ' + wN(h, W) + ' down, the normal force ' + N(Nc) + ' up, and the ' + Ft + ' ' + (up ? 'pull along the rope' : 'push, ending where the student’s hands press') + '.',
          up ? 'The rope pulls up and forward at ' + angT + ', so it holds up part of the ' + obj + '’s weight.' : 'The student pushes forward and down at ' + angT + ', pressing the ' + obj + ' into the floor.', its),
          fbd({ body: isCart ? 'cart' : 'box', name: obj, w: bw, h: isCart ? 30 : 40, surface: up, long: Lf, accel: 'skip',
            alt: 'Free-body diagram of the ' + obj + ': gravity ' + wN(h, W) + ' down, the normal force ' + N(Nc) + ' up, and the ' + Ft + ' ' + (up ? 'pull' : 'push') + ' at ' + angT + (up ? ' above' : ' below') + ' the horizontal' + (split ? ', split into dashed horizontal and vertical parts' : '') + '. The vertical part of the ' + (up ? 'pull' : 'push') + ', ' + N(Fy) + ', points ' + (up ? 'up' : 'down') + '.',
            caption: 'The vertical part of the ' + (up ? 'pull' : 'push') + ' is ' + sinT + ' = ' + N(Fy) + '. ' + (up ? LN + ' + ' + sinT + ' = ' + LG : LN + ' = ' + LG + ' + ' + sinT) + ', so ' + LN + ' = ' + N(Nc) + '. Any friction would be horizontal and would not change ' + LN + '.',
            forces: [fc(nl, 90, Nc), fc(gl, 270, W, up ? null : { shift: 16 }), fc(Fl, dF, F, split ? { parts: [cosT, sinT] } : null)] })
        ]
        if (!split) {
          // the parts are too short to see at the diagram's scale, so the force is drawn again on its own, larger
          var ZL = 110, zx = q1(ZL * c), zy = q1(vy * ZL * s)
          nFigs.push(scene('The ' + Ft + ' ' + (up ? 'pull' : 'push') + ' drawn on its own, larger, with dashed parts: ' + N(F * c) + ' forward and ' + N(Fy) + ' ' + (up ? 'up' : 'down') + '.',
            'The ' + (up ? 'pull' : 'push') + ' alone, drawn larger: ' + cosT + ' = ' + N(F * c) + ' forward and ' + sinT + ' = ' + N(Fy) + ' ' + (up ? 'up' : 'down') + '.',
            [{ k: 'line', pts: [[0, 0], [zx, 0]], dash: true, arrow: true }, { k: 'line', pts: [[0, 0], [0, zy]], dash: true, arrow: true },
              { k: 'arrow', from: [0, 0], to: [zx, zy], kind: 'force', label: Fl },
              { k: 'angle', x: 0, y: 0, r: 22, from: 0, to: up ? ang : -ang, label: angT },
              { k: 'text', x: q1(zx / 2), y: up ? 16 : -10, text: cosT + ' = ' + N(F * c) },
              { k: 'text', x: -8, y: q1(zy / 2), text: sinT + ' = ' + N(Fy), anchor: 'end' }]))
        }
        return {
          stem: stem,
          correct: { text: N(Nc), v: Nc, why: 'The ' + obj + ' does not accelerate vertically, so the vertical forces balance: ' + FN + ' = ' + mgS + ' ' + sgn + ' ' + h.v('F') + ' sin ' + th + ' = ' + wN(h, W) + ' ' + sgn + ' ' + N(Fy) + ' = ' + N(Nc) + '.' },
          wrong: wrong,
          explainFigures: nFigs,
          solution: look('In the free-body diagram, gravity (' + wN(h, W) + ') points down, the normal force points up, and the ' + (up ? 'rope’s ' + Ft + ' pull points up and forward' : 'student’s ' + Ft + ' push points forward and down') + ' at ' + angT + '. ' + (split ? 'Its dashed vertical part, ' : 'In the drawing of the ' + (up ? 'pull' : 'push') + ' on its own, its dashed vertical part, ') + N(Fy) + ', ' +
            (up ? 'helps hold the ' + obj + ' up' : 'presses the ' + obj + ' into the floor') + ', so ' + (split ? '' : 'in the free-body diagram ') + 'the ' + FN + ' arrow is ' + (up ? 'shorter' : 'longer') + ' than the ' + LG + ' arrow by exactly that much.') +
            '<p>Free-body diagram: gravity ' + mgS + ' (down, from Earth), the normal force ' + FN + ' (up, from the ground) and the ' + (up ? 'rope’s pull, angled up' : 'push, angled down') + '. Any friction acts along the floor and does not enter the vertical balance.</p><p>Vertical component of the ' + (up ? 'pull' : 'push') + ': ' + Ft + ' × sin ' + deg(h, ang) + ' = ' + N(Fy) + ', ' + (up ? 'upward' : 'downward') + '.</p><p>No vertical acceleration: ' + FN + ' = ' + wN(h, W) + ' ' + sgn + ' ' + N(Fy) + ' = ' + N(Nc) + '.</p>',
          takeaway: 'The normal force is whatever balances the other perpendicular forces: an upward pull reduces it, a downward push increases it.'
        }
      }

      if (mode === 'incline') {
        var mi = h.step(2.0, 20.0, 0.5), ai = h.int(15, 65)
        if (ai >= 42 && ai <= 48) return null
        var Wi = mi * gv, si = Math.sin(rad(ai)), ci = Math.cos(rad(ai)), Ni = Wi * ci
        // Picture: the block on the ramp, held by a cord tied to a post at the top; tilted axes in the free-body diagram.
        var aiT = deg(h, ai), kgT = h.sig(mi, 3) + ' kg', RL = 210, RW = q1(RL * ci), RY = q1(22 + RL * si), at = 0.45, BW = 56, BH = 30
        var bc = [q1(10 + at * RL * ci - BH / 2 * si), q1(RY - at * RL * si - BH / 2 * ci)]        // the block's centre
        var c0 = [q1(bc[0] + BW / 2 * ci), q1(bc[1] - BW / 2 * si)], tk = (10 + RW - c0[0]) / ci    // the cord leaves the block's upper face
        var c1 = [q1(10 + RW), q1(c0[1] - tk * si)]
        var iFigs = [
          scene('A ' + kgT + ' block on a smooth ramp inclined at ' + aiT + ', held at rest by a cord parallel to the ramp that is tied to a post at the top. On the block: gravity ' + N(Wi) + ' straight down, the normal force ' + N(Ni) + ' perpendicular to the ramp, and the cord’s tension up the ramp.',
            'The cord holds the block still. The normal force is perpendicular to the ramp and shorter than gravity.',
            [{ k: 'incline', id: 'r', x: 10, y: RY, w: RW, angle: ai, label: aiT },
              { k: 'line', pts: [[c1[0], RY - RL * si], [c1[0], q1(c1[1] - 12)]] }, { k: 'rope', pts: [c0, c1] },
              { k: 'block', id: 'b', on: 'r', at: at, w: BW, h: BH, label: kgT },
              { k: 'forces', on: 'b', accel: 0, list: [fc(eq(LG, N(Wi)), 270, Wi), fc(eq(LN, N(Ni)), 90 + ai, Ni), fc(LT, ai, Wi * si)] }]),
          fbd({ body: 'box', name: kgT, w: BW, h: BH, tilt: ai, axes: true, long: 96, accel: 0,
            alt: 'Free-body diagram of the block with axes tilted to match the ramp: gravity ' + N(Wi) + ' straight down, split into dashed parts mg sin ' + aiT + ' down the ramp and mg cos ' + aiT + ' into the ramp; the normal force ' + N(Ni) + ', as long as mg cos ' + aiT + '; and the tension up the ramp, as long as mg sin ' + aiT + '. Acceleration zero.',
            caption: 'Tilted axes: ' + LN + ' balances the dashed ' + mgS + ' cos ' + aiT + ', and the cord’s ' + LT + ' balances ' + mgS + ' sin ' + aiT + '.',
            forces: [fc(eq(LG, N(Wi)), 270, Wi, { parts: [mgS + ' sin ' + aiT, mgS + ' cos ' + aiT] }), fc(eq(LN, N(Ni)), 90 + ai, Ni), fc(LT, ai, Wi * si)] })
        ]
        return {
          explainFigures: iFigs,
          stem: '<p>' + Art(h.sig(mi, 3)) + ' ' + h.sig(mi, 3) + ' kg block is held at rest on a smooth ramp inclined at ' + deg(h, ai) + ' to the horizontal by a cord parallel to the ramp. ' + G + '</p><p>What is the magnitude of the normal force on the block from the ramp?</p>',
          correct: { text: N(Ni), v: Ni, why: 'Perpendicular to the ramp, only the normal force and the perpendicular component of gravity act (the cord is parallel to the ramp), so ' + FN + ' = ' + mgS + ' cos ' + th + ' = ' + N(Wi) + ' × cos ' + deg(h, ai) + ' = ' + N(Ni) + '.' },
          wrong: [
            { text: N(Wi), v: Wi, why: 'This assumes the normal force equals the weight. On a ramp the normal force balances only the part of gravity perpendicular to the surface, ' + mgS + ' cos ' + th + '.' },
            { text: N(Wi * si), v: Wi * si, why: 'This is ' + mgS + ' sin ' + th + ', the component of gravity along the ramp (balanced here by the cord). The component into the ramp is ' + mgS + ' cos ' + th + '.' },
            { text: N(Wi / ci), v: Wi / ci, why: 'This divides the weight by cos ' + th + ', which treats the weight as a component of the normal force. The normal force is the component of the weight: ' + mgS + ' cos ' + th + '.' },
            { text: N(mi * ci), v: mi * ci, why: 'This multiplies the mass by cos ' + th + ' and forgets g. The weight is ' + mgS + ' = ' + N(Wi) + ', and the normal force is ' + N(Wi) + ' × cos ' + deg(h, ai) + '.' }
          ],
          solution: look('In the free-body diagram the axes are tilted to match the ramp, and the dashed arrows split gravity (' + N(Wi) + ') into ' + mgS + ' sin ' + aiT + ' down the ramp, balanced by the cord’s tension, and ' + mgS + ' cos ' + aiT + ' into the ramp, balanced by the normal force. That is why the ' + FN + ' arrow is shorter than the ' + LG + ' arrow.') +
            '<p>Forces on the block: gravity ' + mgS + ' straight down, the normal force perpendicular to the ramp, and the cord’s tension along the ramp.</p><p>Tilt the axes to match the ramp. Gravity splits into ' + mgS + ' sin ' + th + ' along the ramp and ' + mgS + ' cos ' + th + ' into the ramp. The block does not accelerate perpendicular to the ramp, so ' + FN + ' = ' + mgS + ' cos ' + th + ' = ' + h.sig(mi, 3) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' × cos ' + deg(h, ai) + ' = ' + N(Ni) + '.</p>',
          takeaway: 'On an incline the normal force balances only the perpendicular component of gravity, mg cos θ, which is less than the weight.'
        }
      }

      // stack: box B on box A on the floor, with a downward push P on B
      var mA = h.int(5, 30), mB = h.int(2, 20), Pp = h.step(10, 80, 5)
      var WA = mA * gv, WB = mB * gv
      var baseS = '<p>' + Art(h.fix(mB, 0)) + ' ' + h.fix(mB, 0) + ' kg box B rests on top of ' + art(h.fix(mA, 0)) + ' ' + h.fix(mA, 0) + ' kg box A, which rests on a level floor. A student presses straight down on box B with a force of ' + h.fix(Pp, 0) + ' N. Nothing moves. ' + G + '</p>'
      var Pt = h.fix(Pp, 0) + ' N'
      // Picture: box B on box A, the student pressing down on B (hands where the push lands), then the forces on the system
      // of both boxes (floor question) or on box B alone.
      var GY = 170, CX = 170, AW = 60, AH = 44, BW = 96, BH = 30, BT = GY - AH - BH, PHs = q1((GY - BT + 3) / 0.68), HX = CX - 38, pushL = '<i>F</i><sub>push</sub>'
      var stackIts = [{ k: 'ground', x1: 10, x2: 260, y: GY }, { k: 'block', id: 'A', x: CX, ground: GY, w: AW, h: AH, label: 'A' },
        { k: 'block', id: 'B', x: CX, ground: GY - AH, w: BW, h: BH, label: 'B' }, { k: 'person', x: HX - 80, ground: GY, h: PHs, arms: 'right', reach: 80 }]
      var stackWhere = Art(h.fix(mB, 0)) + ' ' + h.fix(mB, 0) + ' kg box B rests on ' + art(h.fix(mA, 0)) + ' ' + h.fix(mA, 0) + ' kg box A on the floor, and a student standing beside them presses straight down on top of B. '
      if (h.chance(0.55)) {
        var Nf = WA + WB + Pp
        var sFigs = [
          scene(stackWhere + 'An outline around both boxes marks the system. On it: the ' + Pt + ' push and gravity ' + wN(h, WA + WB) + ' down, and the floor’s normal force ' + N(Nf) + ' up.',
            'The outline is the system: both boxes. Only the ' + Pt + ' push, gravity and the floor act on it from outside.',
            stackIts.concat([{ k: 'rect', id: 'sys', x: CX - BW / 2 - 6, y: BT - 6, w: BW + 12, h: GY - BT + 6, fill: 'none' },
              { k: 'forces', on: 'sys', accel: 0, list: [fc(pushL, 270, Pp, { push: true, shift: across(270, HX - CX, 0) }), fc(eq(LN, N(Nf)), 90, Nf, { shift: across(90, 34, 0) }), fc(eq(LG, wN(h, WA + WB)), 270, WA + WB, { shift: 0 })] }])),
          fbd({ body: 'box', name: 'A + B', w: 90, h: 50, surface: true, long: 100, accel: 0,
            alt: 'Free-body diagram of boxes A and B together: two forces down, gravity on both boxes, ' + wN(h, WA + WB) + ' (A’s ' + wN(h, WA) + ' plus B’s ' + wN(h, WB) + '), and the ' + Pt + ' push, and the floor’s normal force ' + N(Nf) + ' up, as long as the two together. Acceleration zero.',
            caption: 'Both boxes as one object: gravity on both, ' + wN(h, WA) + ' + ' + wN(h, WB) + ' = ' + wN(h, WA + WB) + ', and the push are balanced by the floor’s ' + LN + '. The force between the boxes is internal.',
            forces: [fc(eq(LN, N(Nf)), 90, Nf), fc(eq(LG, wN(h, WA + WB)), 270, WA + WB, { shift: 24 }), fc(eq(pushL, Pt), 270, Pp, { shift: -24 })] })
        ]
        return {
          explainFigures: sFigs,
          stem: baseS + '<p>What is the magnitude of the normal force exerted by the floor on box A?</p>',
          correct: { text: N(Nf), v: Nf, why: 'Take boxes A and B together as the system. The floor must hold up both weights and the push: ' + FN + ' = ' + wN(h, WA) + ' + ' + wN(h, WB) + ' + ' + Pt + ' = ' + N(Nf) + '.' },
          wrong: [
            { text: N(WA), v: WA, why: 'This counts only box A’s own weight. Box B presses down on A with a force equal to B’s weight plus the push, so the floor must push up on A harder than A’s weight.' },
            { text: N(WA + WB), v: WA + WB, why: 'This includes both weights but leaves out the student’s ' + Pt + ' push, which is passed down through B and A to the floor.' },
            { text: N(WA + Pp), v: WA + Pp, why: 'This adds the push to A’s weight but leaves out box B’s weight. B presses on A with its own weight plus the push, ' + wN(h, WB) + ' + ' + Pt + '.' },
            { text: N(WA + 2 * WB + Pp), v: WA + 2 * WB + Pp, why: 'This counts box B’s weight twice, once as B’s weight and again as the force B exerts on A. For the A + B system the force between the boxes is internal and drops out.' },
            { text: N(WA + WB + 2 * Pp), v: WA + WB + 2 * Pp, why: 'This counts the push twice, once on B and again on A. The student pushes only on B; the push reaches A as part of the force B exerts on A.' }
          ],
          solution: look('In the picture, the outline treats both boxes as one system. The student’s ' + Pt + ' push and gravity on both boxes, ' + wN(h, WA) + ' + ' + wN(h, WB) + ' = ' + wN(h, WA + WB) + ', point down, and only the floor pushes up, so in the free-body diagram its ' + FN + ' arrow is as long as the two downward arrows together. The force between the boxes is inside the outline, so it is not drawn.') +
            '<p>Choose boxes A and B together as the system. External vertical forces: the weights ' + wN(h, WA) + ' and ' + wN(h, WB) + ' and the ' + Pt + ' push (all down), and the floor’s normal force (up). The force between the boxes is internal.</p><p>Nothing accelerates, so ' + FN + ' = ' + wN(h, WA) + ' + ' + wN(h, WB) + ' + ' + Pt + ' = ' + N(Nf) + '.</p>',
          takeaway: 'Choosing the right system makes internal forces drop out; the floor supports everything above it plus any extra downward push.'
        }
      }
      var Nab = WB + Pp
      var bFigs = [
        scene(stackWhere + 'On box B: the ' + Pt + ' push and gravity ' + wN(h, WB) + ' down, and the normal force ' + N(Nab) + ' from box A up.',
          'Box B is pressed down by the student’s ' + Pt + ' push and by its own weight; box A pushes it up.',
          stackIts.concat([{ k: 'forces', on: 'B', accel: 0, list: [fc(pushL, 270, Pp, { push: true, shift: across(270, HX - CX, 0) }), fc(eq(LN, N(Nab)), 90, Nab, { shift: across(90, 38, 0) }), fc(eq(LG, wN(h, WB)), 270, WB, { shift: across(270, 39, 0) })] }])),
        fbd({ body: 'box', name: 'B', w: 56, h: 36, surface: true, long: 96, accel: 0,
          alt: 'Free-body diagram of box B alone: its weight ' + wN(h, WB) + ' and the ' + Pt + ' push down, and the normal force from box A, ' + N(Nab) + ', up, as long as the two together. Acceleration zero.',
          caption: 'Box B alone: the push from A, ' + LN + ', balances B’s weight and the student’s push. Box A’s weight is not a force on B.',
          forces: [fc(eq(LN, N(Nab)), 90, Nab), fc(eq(LG, wN(h, WB)), 270, WB, { shift: 16 }), fc(eq(pushL, Pt), 270, Pp, { shift: -16 })] })
      ]
      return {
        explainFigures: bFigs,
        stem: baseS + '<p>What is the magnitude of the normal force exerted by box A on box B?</p>',
        correct: { text: N(Nab), v: Nab, why: 'Forces on box B alone: its weight ' + wN(h, WB) + ' and the ' + Pt + ' push (down), and the normal force from A (up). B does not accelerate, so the force from A is ' + wN(h, WB) + ' + ' + Pt + ' = ' + N(Nab) + '.' },
        wrong: [
          { text: N(WB), v: WB, why: 'This balances only box B’s weight. The student’s ' + Pt + ' push also presses B down onto A, so A must push up harder.' },
          { text: N(Pp), v: Pp, why: 'This balances only the push. Box B’s own weight, ' + wN(h, WB) + ', also presses it down onto box A.' },
          { text: N(WA + WB + Pp), v: WA + WB + Pp, why: 'This is the force the floor exerts on box A. Box A pushes up on B only enough to balance what acts on B: B’s weight and the push.' },
          { text: N(WA + Pp), v: WA + Pp, why: 'This uses box A’s weight instead of box B’s. The normal force from A on B must balance the forces on B: B’s weight and the push.' },
          { text: N(WA + WB), v: WA + WB, why: 'This adds the weights of both boxes and leaves out the push. Box A’s weight acts on A, not on B; the forces pressing B onto A are B’s weight and the ' + Pt + ' push.' }
        ],
        solution: look('In the free-body diagram of box B alone, its weight (' + wN(h, WB) + ') and the student’s ' + Pt + ' push point down and box A pushes up. B stays at rest, so the upward arrow is as long as the two downward arrows together. Box A’s weight acts on A, so it is not in B’s diagram.') +
          '<p>Draw the free-body diagram of box B alone: weight ' + wN(h, WB) + ' (down, from Earth), the push ' + Pt + ' (down, from the student) and the normal force from A (up).</p><p>B is at rest, so the upward force equals the total downward force: ' + FN + ' = ' + wN(h, WB) + ' + ' + Pt + ' = ' + N(Nab) + '. Box A’s weight acts on A, not on B, so it does not appear.</p>',
        takeaway: 'A normal force balances whatever presses the two surfaces together; draw the free-body diagram of one object and include only forces acting on it.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.2  u2-a-fbd-cables: tensions in angled cables holding a hanging object (angle from horizontal or from vertical).
  var HANG = [
    { n: 'traffic light', m: [12, 30, 1] }, { n: 'sign', m: [4, 20, 1] }, { n: 'lantern', m: [1.5, 6.0, 0.5] },
    { n: 'bird feeder', m: [1.0, 4.0, 0.5] }, { n: 'flower basket', m: [3, 12, 1] }
  ]
  Gen.define({
    id: 'u2-a-fbd-cables', topic: '2.2', also: ['1.1'], skill: 'vector', difficulty: 2,
    title: 'Tension in angled cables holding up a hanging object',
    make: function (h) {
      var gv = gOf(h), O = h.pick(HANG), m = h.step(O.m[0], O.m[1], O.m[2])
      var thH = h.int(20, 70)
      if (thH >= 40 && thH <= 50) return null
      var fromH = h.chance(0.5), phi = fromH ? thH : 90 - thH, ref = fromH ? 'horizontal' : 'vertical'
      var c = Math.sin(rad(thH)), cc = Math.cos(rad(thH))          // vertical and horizontal fractions of a cable's tension
      var vf = fromH ? 'sin' : 'cos', hf = fromH ? 'cos' : 'sin'
      var W = m * gv, mgS = h.v('m') + h.v('g'), T = h.v('T'), ph = h.v('φ')
      function N(x) { return h.sig(x, 3) + ' N' }
      var mTxt = h.sig(m, 2) + ' kg', G = useG(h, gv)
      var phTxt = deg(h, phi)
      // Pictures: the object hanging from the ceiling with each tension along its own line and the angle marked where
      // the cable meets the ceiling; the free-body diagram splits the angled tension(s) into dashed parts.
      var OBW = Math.max(60, q1(textW(O.n) + 16)), OBH = 30, CY = q1(30 + 100 * c), phL = ph + ' = ' + phTxt
      var vLab = T + ' ' + vf + ' ' + phTxt, hLab = T + ' ' + hf + ' ' + phTxt, gl = eq(LG, N(W))
      function upper(E) { var L = E[1] / c; return [q1(E[0] + L * cc), 0] }      // where a cable from E up to the right meets the ceiling
      function mark(P) {                                                          // the angle phi at the ceiling end of that cable
        return fromH ? [{ k: 'angle', x: P[0], y: 0, r: 30, from: 180, to: 180 + thH, label: phTxt }]
          : [{ k: 'line', pts: [P, [P[0], 56]], dash: true, muted: true }, { k: 'angle', x: P[0], y: 0, r: 30, from: 180 + thH, to: 270, label: phTxt }]
      }

      if (h.chance(0.45)) {
        var Ts = W / (2 * c)
        var CXs = 200, ER = exitPt(CXs, CY, OBW, OBH, thH), EL = exitPt(CXs, CY, OBW, OBH, 180 - thH), PR = upper(ER), PL = [q1(2 * CXs - PR[0]), 0], tl = eq(T, N(Ts))
        var symFigs = [
          scene(Art(mTxt) + ' ' + mTxt + ' ' + O.n + ' hanging from a ceiling by two cables of equal length, one up to the left and one up to the right, each at ' + phTxt + ' from the ' + ref + '. On it: gravity ' + N(W) + ' down and a tension of ' + N(Ts) + ' along each cable.',
            'Each cable pulls the ' + O.n + ' along its own line, up and outward, with ' + LT + ' = ' + N(Ts) + '. The angle ' + phL + ' is measured from the ' + ref + '.',
            [{ k: 'ceiling', x1: q1(PL[0] - 30), x2: q1(PR[0] + 30), y: 0 }, { k: 'rope', pts: [EL, PL] }, { k: 'rope', pts: [ER, PR] },
              { k: 'block', id: 'o', x: CXs, y: CY, w: OBW, h: OBH, label: O.n }].concat(mark(PR),
              [{ k: 'forces', on: 'o', accel: 0, long: 46, list: [fc(LT, 180 - thH, Ts), fc(LT, thH, Ts), fc(gl, 270, W)] }])),
          fbd({ body: 'box', name: O.n, w: OBW, h: OBH, long: Math.min(160, Math.max(110, Math.ceil(30 * Math.max(W, Ts) / (Ts * cc)))), accel: 0,
            alt: 'Free-body diagram of the ' + O.n + ': two tensions of ' + N(Ts) + ', one up and to the left and one up and to the right along the cables, each split into dashed horizontal and vertical parts, and gravity ' + N(W) + ' down. The vertical parts are ' + N(W / 2) + ' each. Acceleration zero.',
            caption: 'The dashed horizontal parts cancel. The two dashed vertical parts, ' + vLab + ' each, add up to ' + LG + ' = ' + N(W) + '.',
            forces: [fc(tl, 180 - thH, Ts, { parts: true }), fc(tl, thH, Ts, { parts: [hLab, vLab] }), fc(gl, 270, W)] })
        ]
        return {
          explainFigures: symFigs,
          stem: '<p>' + Art(mTxt) + ' ' + mTxt + ' ' + O.n + ' hangs at rest from two cables of equal length, attached symmetrically. Each cable makes an angle ' + ph + ' = ' + phTxt + ' with the ' + ref + '. ' + G + '</p><p>What is the tension in each cable?</p>',
          correct: { text: N(Ts), v: Ts, why: 'Only the vertical components hold up the weight. With ' + ph + ' measured from the ' + ref + ', each vertical component is ' + T + ' ' + vf + ' ' + ph + ', so 2' + T + ' ' + vf + ' ' + ph + ' = ' + mgS + ' and ' + T + ' = ' + N(W) + ' ÷ (2 × ' + vf + ' ' + phTxt + ') = ' + N(Ts) + '.' },
          wrong: [
            { text: N(W / 2), v: W / 2, why: 'This shares the weight equally but ignores the angle. Only the vertical component of each tension, ' + T + ' ' + vf + ' ' + ph + ', holds up the weight, so each tension is more than ' + mgS + '/2.' },
            { text: N(W / (2 * cc)), v: W / (2 * cc), why: 'This uses ' + hf + ' ' + ph + ' for the vertical component. With the angle measured from the ' + ref + ', the vertical component of each tension is ' + T + ' ' + vf + ' ' + ph + '.' },
            { text: N(W / c), v: W / c, why: 'This lets one cable hold the whole weight. The two cables share it: 2' + T + ' ' + vf + ' ' + ph + ' = ' + mgS + '.' },
            { text: N(W * c / 2), v: W * c / 2, why: 'This multiplies by ' + vf + ' ' + ph + ' instead of dividing. The condition is 2' + T + ' ' + vf + ' ' + ph + ' = ' + mgS + ', so ' + T + ' = ' + mgS + ' ÷ (2 ' + vf + ' ' + ph + ').' },
            { text: N(W), v: W, why: 'This assumes each cable’s tension equals the weight of the ' + O.n + '. The tension depends on the angle: 2' + T + ' ' + vf + ' ' + ph + ' = ' + mgS + '.' }
          ],
          solution: look('In the free-body diagram each cable’s tension points along the cable, up and outward. The dashed horizontal parts point opposite ways and cancel. The two dashed vertical parts, ' + T + ' ' + vf + ' ' + ph + ' each, together balance the ' + N(W) + ' weight, so each tension arrow (' + N(Ts) + ') is longer than its own vertical part.') +
            '<p>Forces on the ' + O.n + ': its weight ' + mgS + ' = ' + N(W) + ' (down) and two equal tensions along the cables. The horizontal components cancel by symmetry.</p><p>With ' + ph + ' measured from the ' + ref + ', the vertical component of each tension is ' + T + ' ' + vf + ' ' + ph + '. Vertical balance: 2' + T + ' ' + vf + ' ' + phTxt + ' = ' + N(W) + ', so ' + T + ' = ' + N(Ts) + '.</p>',
          takeaway: 'Only vertical components hold up a weight; check whether the angle is measured from the horizontal or the vertical before choosing sin or cos.'
        }
      }

      // One horizontal rope and one angled cable.
      var Tc = W / c, Tr = W * cc / c
      var CXr = 170, ELr = [q1(CXr - OBW / 2), CY], WX = q1(ELr[0] - 150), ERr = exitPt(CXr, CY, OBW, OBH, thH), PRr = upper(ERr)
      var tcl = eq(LT + '<sub>cable</sub>', N(Tc)), trl = eq(LT + '<sub>rope</sub>', N(Tr))
      var ropeFigs = [
        scene(Art(mTxt) + ' ' + mTxt + ' ' + O.n + ' hanging from a horizontal rope tied to a wall on the left and from a cable that runs up to the right to the ceiling at ' + phTxt + ' from the ' + ref + '. On it: gravity ' + N(W) + ' down, the rope’s tension ' + N(Tr) + ' toward the wall and the cable’s tension ' + N(Tc) + ' along the cable.',
          'The rope pulls straight toward the wall; the cable pulls up and to the right, at ' + phL + ' from the ' + ref + '.',
          [{ k: 'ceiling', x1: WX, x2: q1(PRr[0] + 30), y: 0 }, { k: 'wall', x: WX, y1: 0, y2: q1(CY + 40), side: 'left' },
            { k: 'rope', pts: [ELr, [WX, CY]] }, { k: 'rope', pts: [ERr, PRr] }, { k: 'block', id: 'o', x: CXr, y: CY, w: OBW, h: OBH, label: O.n }].concat(mark(PRr),
            [{ k: 'forces', on: 'o', accel: 0, long: 46, list: [fc(tcl, thH, Tc), fc(trl, 180, Tr), fc(gl, 270, W)] }])),
        fbd({ body: 'box', name: O.n, w: OBW, h: OBH, long: 100, accel: 0,
          alt: 'Free-body diagram of the ' + O.n + ': the cable’s tension ' + N(Tc) + ' up and to the right, split into a dashed vertical part of ' + N(W) + ' and a dashed horizontal part of ' + N(Tr) + '; the rope’s tension ' + N(Tr) + ' to the left; gravity ' + N(W) + ' down. Acceleration zero.',
          caption: 'The cable’s dashed vertical part, ' + vLab + ', balances ' + LG + ' = ' + N(W) + '. Its dashed horizontal part, ' + hLab + ', balances the rope’s ' + N(Tr) + '.',
          forces: [fc(tcl, thH, Tc, { parts: [hLab, vLab] }), fc(trl, 180, Tr), fc(gl, 270, W)] })
      ]
      var stem = '<p>' + Art(mTxt) + ' ' + mTxt + ' ' + O.n + ' hangs at rest from two lines tied to the same point on it: a horizontal rope that runs to a wall, and a cable that runs up to the ceiling at an angle ' + ph + ' = ' + phTxt + ' from the ' + ref + '. ' + G + '</p>'
      if (h.chance(0.5)) {
        return {
          explainFigures: ropeFigs,
          stem: stem + '<p>What is the tension in the angled cable?</p>',
          correct: { text: N(Tc), v: Tc, why: 'The horizontal rope has no vertical component, so the cable’s vertical component alone holds up the weight: ' + T + ' ' + vf + ' ' + ph + ' = ' + mgS + ', giving ' + T + ' = ' + N(W) + ' ÷ ' + vf + ' ' + phTxt + ' = ' + N(Tc) + '.' },
          wrong: [
            { text: N(W), v: W, why: 'This assumes the cable’s tension equals the weight. Only its vertical component, ' + T + ' ' + vf + ' ' + ph + ', holds up the weight, so the tension must be larger than ' + N(W) + '.' },
            { text: N(W / cc), v: W / cc, why: 'This uses ' + hf + ' ' + ph + ' for the vertical component. With the angle measured from the ' + ref + ', the vertical component is ' + T + ' ' + vf + ' ' + ph + '.' },
            { text: N(W * c), v: W * c, why: 'This multiplies the weight by ' + vf + ' ' + ph + ' instead of dividing. The condition is ' + T + ' ' + vf + ' ' + ph + ' = ' + mgS + ', so ' + T + ' = ' + mgS + ' ÷ ' + vf + ' ' + ph + '.' },
            { text: N(Tr), v: Tr, why: 'This is the tension in the horizontal rope, which balances the horizontal component of the cable’s pull. The question asks for the cable’s tension.' },
            { text: N(W / (2 * c)), v: W / (2 * c), why: 'This shares the weight between the two lines. The horizontal rope has no vertical component, so the cable alone holds up the weight.' }
          ],
          solution: look('In the free-body diagram the rope pulls straight toward the wall, so it holds up none of the weight. The cable’s dashed vertical part, ' + T + ' ' + vf + ' ' + ph + ', must balance the whole ' + N(W) + ' weight, so the cable’s arrow is longer than the ' + LG + ' arrow. Its dashed horizontal part balances the rope.') +
            '<p>Forces on the ' + O.n + ': weight ' + N(W) + ' down, the rope’s tension horizontally, and the cable’s tension ' + T + ' along the cable.</p><p>Vertical balance involves only the cable. With ' + ph + ' measured from the ' + ref + ', its vertical component is ' + T + ' ' + vf + ' ' + ph + ', so ' + T + ' = ' + N(W) + ' ÷ ' + vf + ' ' + phTxt + ' = ' + N(Tc) + '.</p><p>(Horizontal balance then gives the rope’s tension, ' + T + ' ' + hf + ' ' + ph + ' = ' + N(Tr) + '.)</p>',
          takeaway: 'A horizontal line cannot hold up any weight, so the angled cable’s vertical component must equal the whole weight.'
        }
      }
      return {
        explainFigures: ropeFigs,
        stem: stem + '<p>What is the tension in the horizontal rope?</p>',
        correct: { text: N(Tr), v: Tr, why: 'The cable’s tension follows from vertical balance, ' + T + ' = ' + mgS + ' ÷ ' + vf + ' ' + ph + ' = ' + N(Tc) + '. The rope balances the cable’s horizontal component: ' + N(Tc) + ' × ' + hf + ' ' + phTxt + ' = ' + N(Tr) + '.' },
        wrong: [
          { text: '0 N', v: 0, why: 'This assumes a horizontal rope carries no force because it cannot hold up any weight. It holds none of the weight, but it must balance the cable’s horizontal pull, ' + T + ' ' + hf + ' ' + ph + '.' },
          { text: N(W), v: W, why: 'This sets the rope’s tension equal to the weight. The rope is horizontal, so it balances the horizontal component of the cable’s tension, not the weight.' },
          { text: N(Tc), v: Tc, why: 'This is the tension in the angled cable. The horizontal rope balances only the cable’s horizontal component, ' + T + ' ' + hf + ' ' + ph + '.' },
          { text: N(W * c / cc), v: W * c / cc, why: 'This inverts the ratio of components. Vertical balance gives ' + T + ' ' + vf + ' ' + ph + ' = ' + mgS + ', and the rope balances ' + T + ' ' + hf + ' ' + ph + ', so the rope’s tension is ' + mgS + ' × ' + hf + ' ' + ph + ' ÷ ' + vf + ' ' + ph + '.' },
          { text: N(W * cc), v: W * cc, why: 'This takes the cable’s tension to be ' + mgS + ' and then finds its horizontal component. The cable’s tension is larger than ' + mgS + ', because only its vertical component holds up the weight.' }
        ],
        solution: look('In the free-body diagram the cable’s dashed vertical part balances the ' + N(W) + ' weight, and its dashed horizontal part, ' + T + ' ' + hf + ' ' + ph + ', points away from the wall. The rope’s arrow points toward the wall and is exactly as long as that horizontal part.') +
          '<p>Forces on the ' + O.n + ': weight ' + N(W) + ' down, the rope’s tension horizontally, and the cable’s tension along the cable at ' + phTxt + ' from the ' + ref + '.</p><p>Vertical: ' + T + ' ' + vf + ' ' + phTxt + ' = ' + N(W) + ', so the cable’s tension is ' + N(Tc) + '.</p><p>Horizontal: rope tension = ' + T + ' ' + hf + ' ' + phTxt + ' = ' + N(Tc) + ' × ' + hf + ' ' + phTxt + ' = ' + N(Tr) + '.</p>',
        takeaway: 'Use vertical balance to find the angled tension first, then horizontal balance gives the horizontal rope’s tension.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.3  u2-a-n3-contact: blocks pushed in a row; the force each exerts on its neighbour (third-law pairs).
  Gen.define({
    id: 'u2-a-n3-contact', topic: '2.3', also: ['2.5'], skill: 'forces', difficulty: 2,
    title: 'Contact forces between blocks pushed in a row',
    make: function (h) {
      var surf = h.pick(['a level, frictionless floor', 'a level floor with negligible friction', 'smooth, level ice (friction negligible)'])
      var thing = h.pick(['block', 'crate'])
      function N(x) { return h.sig(x, 3) + ' N' }
      function kg(x) { return h.fix(x, 1) + ' kg' }   // masses are multiples of 0.5 kg: show them (and their sums) exactly
      var aS = h.v('a')
      // Pictures: the blocks in a row with the push on A and the shared acceleration; free-body diagrams of the horizontal
      // forces, all on one scale, show the third-law pair at the contact the question is about (the vertical forces
      // balance and are not drawn).
      var NOTE = 'The vertical forces balance and are not drawn.', LF = '<i>F</i>'
      function on(x, y) { return '<i>F</i><sub>' + x + ' on ' + y + '</sub>' }
      function rowScene(ms, F, Ft, aV) {
        var GY = 120, x = 70, its = [], ids = ['A', 'B', 'C'], ws = ms.map(function (m) { return q1(62 + 1.5 * m) }), aT = h.sig(aV, 3) + ' m/s²'
        ms.forEach(function (m, i) { its.push({ k: 'block', id: ids[i], x: q1(x + ws[i] / 2), ground: GY, w: ws[i], h: 44, label: ids[i] + ' ' + kg(m) }); x += ws[i] })
        its.unshift({ k: 'ground', x1: 0, x2: q1(x + 30), y: GY })
        its.push({ k: 'forces', on: 'A', long: 56, accel: { dir: 0 }, list: [fc(eq(LF, Ft), 0, F, { push: true })] })
        return scene((ms.length === 2 ? 'Two ' : 'Three ') + thing + 's touching in a row on a frictionless level surface: ' + ms.map(function (m, i) { return ids[i] + ' (' + kg(m) + ')' }).join(', ') + ', from left to right. A horizontal ' + Ft + ' push acts on the left side of A. All of them accelerate to the right at ' + aT + '.',
          'The ' + Ft + ' push acts only on A. The ' + thing + 's move together, so they share one acceleration, ' + aT + '.', its,
          { accel: { at: [q1((70 + x) / 2), 56], dir: 0, label: eq('<i>a</i>', h.sig(aV, 3) + ' ' + MS2) } })
      }
      function rowFbd(name, w, long, forces, alt, caption) {
        return fbd({ body: 'box', name: name, w: w, h: 44, surface: true, long: long, accel: { dir: 0 }, note: NOTE, alt: alt, caption: caption, forces: forces })
      }

      if (h.chance(0.55)) {
        var m1 = h.step(1.0, 12.0, 0.5), m2 = h.step(1.0, 12.0, 0.5)
        if (Math.abs(m1 - m2) < 1) return null
        var F = h.step(6, 60, 2), M = m1 + m2, a = F / M, C = m2 * a, Ft = h.fix(F, 0) + ' N'
        var bOnA = h.chance(0.5)
        var ask = bOnA ? thing + ' B exerts on ' + thing + ' A' : thing + ' A exerts on ' + thing + ' B'
        var wrong = [
          { text: N(F), v: F, why: 'This assumes the whole ' + Ft + ' push is passed on. Part of the push accelerates ' + thing + ' A itself; only m<sub>B</sub>' + aS + ' is needed to accelerate ' + thing + ' B.' },
          { text: N(m1 * a), v: m1 * a, why: 'This applies ' + h.v('F') + ' = ' + h.v('m') + aS + ' to ' + thing + ' A. The force between the ' + thing + 's is what accelerates ' + thing + ' B, so it is ' + kg(m2) + ' × ' + h.sig(a, 3) + ' ' + MS2 + '.' },
          { text: N(F / 2), v: F / 2, why: 'This splits the push equally between the two ' + thing + 's, ignoring their masses. The contact force must give ' + thing + ' B (' + kg(m2) + ') the shared acceleration, m<sub>B</sub>' + aS + '.' },
          { text: N(m2 * F / m1), v: m2 * F / m1, why: 'This finds the acceleration from ' + thing + ' A’s mass alone (' + Ft + ' ÷ ' + kg(m1) + ') and multiplies it by ' + thing + ' B’s mass. The push accelerates both ' + thing + 's, so ' + aS + ' = ' + h.v('F') + ' ÷ (m<sub>A</sub> + m<sub>B</sub>).' }
        ]
        if (bOnA) wrong.push({ text: '0 N', v: 0, why: 'This assumes ' + thing + ' B, which is being pushed, exerts no force back. By Newton’s third law B pushes on A exactly as hard as A pushes on B.' })
        var Cl = N(C), two = [
          rowScene([m1, m2], F, Ft, a),
          rowFbd('A', 70, 78, [fc(eq(LF, Ft), 0, F), fc(eq(on('B', 'A'), Cl), 180, C)],
            'Horizontal forces on ' + thing + ' A: the ' + Ft + ' push forward and the push from B, ' + Cl + ', backward. Acceleration forward.',
            cap(thing) + ' A: ' + Ft + ' forward and ' + Cl + ' back. Net force ' + N(F - C) + ' = m<sub>A</sub>' + aS + '.'),
          rowFbd('B', 70, q1(78 * C / F), [fc(eq(on('A', 'B'), Cl), 0, C)],
            'Horizontal forces on ' + thing + ' B, drawn to the same scale: only the push from A, ' + Cl + ', forward, as long as the backward arrow on A. Acceleration forward.',
            cap(thing) + ' B, same scale: A’s push, ' + Cl + ', is its only horizontal force. It is the third-law partner of the backward ' + Cl + ' on A.')
        ]
        return {
          explainFigures: two,
          stem: '<p>Two ' + thing + 's sit side by side, touching, on ' + surf + '. ' + cap(thing) + ' A has mass ' + kg(m1) + ' and ' + thing + ' B has mass ' + kg(m2) + '. A horizontal force of ' + h.fix(F, 0) + ' N pushes on ' + thing + ' A toward ' + thing + ' B, and the two accelerate together.</p><p>What is the magnitude of the force that ' + ask + '?</p>',
          correct: { text: N(C), v: C, why: 'Both share ' + aS + ' = ' + Ft + ' ÷ ' + kg(M) + ' = ' + h.sig(a, 3) + ' ' + MS2 + '. The only horizontal force on B is the push from A, so A pushes B with m<sub>B</sub>' + aS + ' = ' + N(C) + (bOnA ? ', and by Newton’s third law B pushes back on A with the same magnitude.' : '.') },
          wrong: wrong,
          solution: look('In the picture, the ' + Ft + ' push acts only on ' + thing + ' A. At the contact, A pushes B forward and B pushes A back: a third-law pair, ' + Cl + ' each, on different ' + thing + 's. In the free-body diagrams (horizontal forces, one scale), A’s forward arrow is longer than its backward one, so A’s net force points along ' + aS + '; B’s only horizontal force is the forward ' + Cl + '.') +
            '<p>Whole system (both ' + thing + 's): ' + aS + ' = ' + h.v('F') + ' ÷ (m<sub>A</sub> + m<sub>B</sub>) = ' + Ft + ' ÷ ' + kg(M) + ' = ' + h.sig(a, 3) + ' ' + MS2 + '.</p><p>' + cap(thing) + ' B alone: the only horizontal force on it is the push from A, so that force is m<sub>B</sub>' + aS + ' = ' + kg(m2) + ' × ' + h.sig(a, 3) + ' ' + MS2 + ' = ' + N(C) + '.</p><p>' + (bOnA ? 'Newton’s third law: B pushes on A with the same ' + N(C) + ', backward. That is why A’s net force is ' + Ft + ' − ' + N(C) + ' = ' + N(F - C) + ' = m<sub>A</sub>' + aS + '.' : 'Check with A: ' + Ft + ' − ' + N(C) + ' = ' + N(F - C) + ' = m<sub>A</sub>' + aS + '.') + '</p>',
          takeaway: 'Find the shared acceleration from the whole system, then the contact force is the mass behind the contact times a; the pair forces are equal.'
        }
      }

      // Three blocks in a row.
      var ms = [h.step(1.0, 8.0, 0.5), h.step(1.0, 8.0, 0.5), h.step(1.0, 8.0, 0.5)]
      if (ms[0] === ms[1] && ms[1] === ms[2]) return null
      var F3 = h.step(12, 90, 3), M3 = ms[0] + ms[1] + ms[2], a3 = F3 / M3, F3t = h.fix(F3, 0) + ' N'
      var askAB = h.chance(0.5), rev = h.chance(0.5)
      var mbS = 'm<sub>B</sub>', mcS = 'm<sub>C</sub>'
      var st = '<p>Three ' + thing + 's, A, B and C, sit in a row, touching, on ' + surf + '. Their masses are ' + kg(ms[0]) + ', ' + kg(ms[1]) + ' and ' + kg(ms[2]) + ', respectively. A horizontal force of ' + h.fix(F3, 0) + ' N pushes on ' + thing + ' A, so that A pushes B and B pushes C, and all three accelerate together.</p>'
      var aTxt = h.sig(a3, 3) + ' ' + MS2
      if (askAB) {
        var C12 = (ms[1] + ms[2]) * a3
        var w12 = [
          { text: N(ms[1] * a3), v: ms[1] * a3, why: 'This counts only ' + thing + ' B’s mass. The force from A must accelerate both B and C, because B in turn pushes C: (' + mbS + ' + ' + mcS + ')' + aS + '.' },
          { text: N(F3), v: F3, why: 'This assumes the whole push is passed on to B. Part of the ' + h.fix(F3, 0) + ' N accelerates ' + thing + ' A itself.' },
          { text: N(2 * F3 / 3), v: 2 * F3 / 3, why: 'This gives each ' + thing + ' an equal third of the push, ignoring the masses. The force on B and C together is their combined mass times the shared acceleration.' },
          { text: N(ms[0] * a3), v: ms[0] * a3, why: 'This applies ' + h.v('m') + aS + ' to ' + thing + ' A. The contact force between A and B must accelerate everything ahead of the contact, B and C.' },
          { text: N(ms[2] * a3), v: ms[2] * a3, why: 'This is the force between B and C, which accelerates only C. The force between A and B must accelerate both B and C.' }
        ]
        var C12l = N(C12), ab = [
          rowScene(ms, F3, F3t, a3),
          rowFbd('A', 70, 78, [fc(eq(LF, F3t), 0, F3), fc(eq(on('B', 'A'), C12l), 180, C12)],
            'Horizontal forces on ' + thing + ' A: the ' + F3t + ' push forward and the push from B, ' + C12l + ', backward. Acceleration forward.',
            cap(thing) + ' A: ' + F3t + ' forward and ' + C12l + ' back from B.'),
          rowFbd('B + C', 84, q1(78 * C12 / F3), [fc(eq(on('A', 'B'), C12l), 0, C12)],
            'Horizontal forces on ' + thing + 's B and C together, drawn to the same scale: only the push from A, ' + C12l + ', forward. The push between B and C is inside this system. Acceleration forward.',
            'B and C as one system, same scale: A’s push, ' + C12l + ', is the only horizontal force from outside. It is the third-law partner of the backward ' + C12l + ' on A.')
        ]
        if (rev) w12.push({ text: '0 N', v: 0, why: 'This assumes B, which is being pushed, exerts no force back on A. By Newton’s third law B pushes on A exactly as hard as A pushes on B.' })
        return {
          explainFigures: ab,
          difficulty: 3,
          stem: st + '<p>What is the magnitude of the force that ' + (rev ? thing + ' B exerts on ' + thing + ' A' : thing + ' A exerts on ' + thing + ' B') + '?</p>',
          correct: { text: N(C12), v: C12, why: aS + ' = ' + F3t + ' ÷ ' + kg(M3) + ' = ' + aTxt + '. The force from A pushes B and, through B, C: (' + kg(ms[1]) + ' + ' + kg(ms[2]) + ') × ' + aTxt + ' = ' + N(C12) + (rev ? '. By the third law, B pushes back on A with the same magnitude.' : '.') },
          wrong: w12,
          solution: look('In the picture, the ' + F3t + ' push acts only on A. The free-body diagrams (horizontal forces, one scale) show A with the push forward and B’s push back, and B and C together with only A’s push forward, ' + C12l + '. Those two contact arrows are a third-law pair: the same length, on different objects.') +
            '<p>All three together: ' + aS + ' = ' + F3t + ' ÷ ' + kg(M3) + ' = ' + aTxt + '.</p><p>Take B and C together as the system. The only external horizontal force on it is the push from A, so that force equals (' + mbS + ' + ' + mcS + ')' + aS + ' = ' + kg(ms[1] + ms[2]) + ' × ' + aTxt + ' = ' + N(C12) + '.</p><p>' + (rev ? 'By Newton’s third law, B pushes on A with the same magnitude, in the opposite direction.' : 'The force between B and C is internal to that system, so it drops out.') + '</p>',
          takeaway: 'A contact force must accelerate everything beyond the contact; choose that group as the system, and remember the pair forces are equal in size.'
        }
      }
      var C23 = ms[2] * a3
      var w23 = [
        { text: N((ms[1] + ms[2]) * a3), v: (ms[1] + ms[2]) * a3, why: 'This uses the mass of B and C together, which is the force between A and B. Only ' + thing + ' C lies beyond the B–C contact.' },
        { text: N(F3), v: F3, why: 'This assumes the whole push is passed along to C. Part of it accelerates A and part accelerates B.' },
        { text: N(F3 / 3), v: F3 / 3, why: 'This gives each ' + thing + ' an equal third of the push, ignoring the masses. The force on C is ' + mcS + ' times the shared acceleration.' },
        { text: N((ms[0] + ms[1]) * a3), v: (ms[0] + ms[1]) * a3, why: 'This uses the masses of A and B, the ' + thing + 's that do the pushing. The force at the B–C contact accelerates the ' + thing + ' being pushed, C.' },
        { text: N(ms[1] * a3), v: ms[1] * a3, why: 'This uses ' + thing + ' B’s mass. The force B exerts on C is what accelerates C, so it is ' + mcS + aS + '.' }
      ]
      var C23l = N(C23), bc = [
        rowScene(ms, F3, F3t, a3),
        rowFbd('B', 70, q1(78 * (ms[1] + ms[2]) / M3), [fc(on('A', 'B'), 0, (ms[1] + ms[2]) * a3), fc(eq(on('C', 'B'), C23l), 180, C23)],
          'Horizontal forces on ' + thing + ' B: the push from A forward and the push from C, ' + C23l + ', backward, shorter. Acceleration forward.',
          cap(thing) + ' B: A pushes it forward and C pushes it back with ' + C23l + '.'),
        rowFbd('C', 70, q1(78 * ms[2] / M3), [fc(eq(on('B', 'C'), C23l), 0, C23)],
          'Horizontal forces on ' + thing + ' C, drawn to the same scale: only the push from B, ' + C23l + ', forward, as long as the backward arrow on B. Acceleration forward.',
          cap(thing) + ' C, same scale: B’s push, ' + C23l + ', is its only horizontal force. It is the third-law partner of the backward ' + C23l + ' on B.')
      ]
      if (rev) w23.push({ text: '0 N', v: 0, why: 'This assumes C, the ' + thing + ' at the front, exerts no force back on B. By Newton’s third law C pushes on B exactly as hard as B pushes on C.' })
      return {
        explainFigures: bc,
        stem: st + '<p>What is the magnitude of the force that ' + (rev ? thing + ' C exerts on ' + thing + ' B' : thing + ' B exerts on ' + thing + ' C') + '?</p>',
        correct: { text: N(C23), v: C23, why: aS + ' = ' + F3t + ' ÷ ' + kg(M3) + ' = ' + aTxt + '. The only horizontal force on C is the push from B: ' + kg(ms[2]) + ' × ' + aTxt + ' = ' + N(C23) + (rev ? ', and C pushes back on B with the same magnitude.' : '.') },
        wrong: w23,
        solution: look('In the picture, the ' + F3t + ' push acts only on A. The free-body diagrams (horizontal forces, one scale) show B pushed forward by A and back by C, and C pushed forward by B with ' + C23l + '. The backward arrow on B and the forward arrow on C are a third-law pair: the same length, on different ' + thing + 's.') +
          '<p>All three together: ' + aS + ' = ' + F3t + ' ÷ ' + kg(M3) + ' = ' + aTxt + '.</p><p>' + cap(thing) + ' C alone: the only horizontal force on it is the push from B, so that force is ' + mcS + aS + ' = ' + kg(ms[2]) + ' × ' + aTxt + ' = ' + N(C23) + '.</p><p>' + (rev ? 'Newton’s third law: C pushes on B with the same magnitude, backward.' : 'The front ' + thing + ' needs the smallest push, because nothing beyond it has to be accelerated.') + '</p>',
        takeaway: 'Each contact force accelerates only the objects beyond that contact, and the force each object exerts on the other is equal in size.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.3  u2-a-n3-pushoff: two objects push apart; equal forces, accelerations inversely proportional to mass.
  var PUSH = [
    { A: 'skater A', B: 'skater B', mA: [35, 95, 1], mB: [35, 95, 1], mf: 0, a: [0.4, 3.0, 0.1],
      text: 'Skater A (MA) and skater B (MB) stand at rest on frictionless ice, facing each other, and push off each other’s hands.' },
    { A: 'the astronaut', B: 'the satellite', mA: [75, 110, 1], mB: [150, 450, 10], mf: 0, a: [0.2, 2.0, 0.1],
      text: 'An astronaut of mass MA (with her suit) floats at rest beside ART MB satellite in deep space, and she pushes off the satellite.' },
    { A: 'cart A', B: 'cart B', mA: [0.25, 2.00, 0.05], mB: [0.25, 2.00, 0.05], mf: 2, a: [0.5, 6.0, 0.5],
      text: 'Cart A (MA) and cart B (MB) rest against each other on a level, frictionless track. A spring-loaded plunger on cart A is released and pushes the carts apart.' },
    { A: 'the student', B: 'the cart', mA: [45, 80, 1], mB: [20, 150, 5], mf: 0, a: [0.3, 2.5, 0.1],
      text: 'A student (MA, including her skateboard) stands at rest on a skateboard next to ART MB loaded cart. She pushes off the cart, and both roll apart on a level floor with negligible friction.' }
  ]
  Gen.define({
    id: 'u2-a-n3-pushoff', topic: '2.3', also: ['2.5'], skill: 'scale', difficulty: 2,
    title: 'Two objects push off each other: equal forces, unequal accelerations',
    make: function (h) {
      var S = h.pick(PUSH)
      var mA = h.step(S.mA[0], S.mA[1], S.mA[2]), mB = h.step(S.mB[0], S.mB[1], S.mB[2])
      var r = Math.max(mA, mB) / Math.min(mA, mB)
      if (r < 1.25 || r > 6) return null
      function kg(x) { return h.fix(x, S.mf) + ' kg' }
      var giveA = h.chance(0.5)
      var X = giveA ? S.A : S.B, Y = giveA ? S.B : S.A, mX = giveA ? mA : mB, mY = giveA ? mB : mA
      var aX = h.step(S.a[0], S.a[1], S.a[2])
      var aTxt = h.sig(aX, 2) + ' ' + MS2
      var stem0 = '<p>' + S.text.replace('MA', kg(mA)).replace('ART MB', art(kg(mB)) + ' MB').replace('MB', kg(mB)) + ' At one instant during the push, ' + X + ' has an acceleration of magnitude ' + aTxt + '.</p>'
      function A(x) { return h.sig(x, 3) + ' ' + MS2 }
      function N(x) { return h.sig(x, 3) + ' N' }
      var Fp = mX * aX
      // Pictures: the two objects at the moment of the push, with the push on each (a third-law pair, the same size) and
      // acceleration arrows in proportion to each acceleration; then a free-body diagram of each, on one scale.
      var kind = S.A === 'skater A' ? 'sk' : S.A === 'the astronaut' ? 'as' : S.A === 'cart A' ? 'ca' : 'st'
      var aA = giveA ? aX : aX * mX / mY, aB = giveA ? aX * mX / mY : aX, aMax = Math.max(aA, aB)
      var La = q1(Math.max(14, 56 * aA / aMax)), Lb = q1(Math.max(14, 56 * aB / aMax))
      var tg = { sk: ['A', 'B'], as: ['astronaut', 'satellite'], ca: ['A', 'B'], st: ['student', 'cart'] }[kind]
      function onL(i) { return '<i>F</i><sub>on ' + tg[i] + '</sub> = ' + N(Fp) }
      function pushFigs(showY) {
        var GY = 130, its = [], xA, xB, yAcc, grounded = kind !== 'as'
        if (grounded) its.push({ k: 'ground', x1: 0, x2: 320, y: GY })
        if (kind === 'sk') {
          xA = 120; xB = 200; yAcc = GY - 110
          its.push({ k: 'person', id: 'pa', x: xA, ground: GY, h: 66, arms: 'right', reach: 40 }, { k: 'person', id: 'pb', x: xB, ground: GY, h: 66, arms: 'left', reach: 40 },
            { k: 'text', x: xA, y: GY - 80, text: 'A, ' + kg(mA) }, { k: 'text', x: xB, y: GY - 80, text: 'B, ' + kg(mB) })
        } else if (kind === 'as') {
          xA = 100; xB = 175; yAcc = GY - 112
          var shY = shoulder(GY, 60)
          its.push({ k: 'person', id: 'pa', x: xA, ground: GY, h: 60, arms: 'right', reach: 30 }, { k: 'block', id: 'pb', x: xB, y: shY, w: 90, h: 50, label: 'satellite' },
            { k: 'text', x: xA, y: GY - 74, text: kg(mA) }, { k: 'text', x: xB, y: q1(shY - 36), text: kg(mB) })
        } else if (kind === 'ca') {
          xA = 122; xB = 198; yAcc = GY - 72
          its.push({ k: 'cart', id: 'pa', x: xA, ground: GY, w: 76, h: 28, label: 'A ' + kg(mA) }, { k: 'cart', id: 'pb', x: xB, ground: GY, w: 76, h: 28, label: 'B ' + kg(mB) })
        } else {
          xA = 100; xB = 175; yAcc = GY - 104
          its.push({ k: 'block', x: xA, ground: GY, w: 44, h: 5 }, { k: 'person', id: 'pa', x: xA, ground: GY - 5, h: 64, arms: 'right', reach: 30 },
            { k: 'cart', id: 'pb', x: xB, ground: GY, w: 90, h: 40, label: 'cart' }, { k: 'text', x: xA, y: GY - 82, text: kg(mA) }, { k: 'text', x: xB, y: GY - 66, text: kg(mB) })
        }
        var showA = giveA || showY, showB = !giveA || showY
        its.push({ k: 'forces', on: 'pa', long: 50, accel: { dir: 180 }, list: [fc(onL(0), 180, Fp)] }, { k: 'forces', on: 'pb', long: 50, accel: { dir: 0 }, list: [fc(onL(1), 0, Fp)] },
          { k: 'arrow', from: [xA, yAcc], dir: 180, len: La, kind: 'acc', label: '<i>a</i><sub>' + tg[0] + '</sub>' + (showA ? ' = ' + A(aA) : '') },
          { k: 'arrow', from: [xB, yAcc], dir: 0, len: Lb, kind: 'acc', label: '<i>a</i><sub>' + tg[1] + '</sub>' + (showB ? ' = ' + A(aB) : '') })
        var light = mA < mB ? 0 : 1, nm = [S.A, S.B]
        var sc = scene(cap(S.text.replace('MA', kg(mA)).replace('ART MB', art(kg(mB)) + ' MB').replace('MB', kg(mB))) + ' During the push, the force on each is ' + N(Fp) + ', pointing away from the other, and the acceleration arrows are in proportion: ' + nm[light] + ', the lighter one, has the longer one.',
          'One interaction, two forces: each object is pushed away from the other with ' + N(Fp) + '. The lighter ' + (kind === 'as' ? 'one' : 'object') + ' gets the larger acceleration.' + (grounded ? ' Only horizontal forces are drawn.' : ''), its)
        function one(i) {
          var body = kind === 'ca' || (kind === 'st' && i === 1) ? 'cart' : kind === 'as' && i === 1 ? 'box' : 'dot', mm = i ? mB : mA, aa = i ? aB : aA, sh = i ? showB : showA
          var o = { body: body, name: kind === 'sk' ? 'skater ' + tg[i] : kind === 'ca' ? 'cart ' + tg[i] : tg[i], long: 70, accel: { dir: i ? 0 : 180, len: i ? Lb : La },
            alt: 'Free-body diagram of ' + nm[i] + ' (' + kg(mm) + ')' + (grounded ? ', horizontal forces only' : '') + ': the push from ' + nm[1 - i] + ', ' + N(Fp) + ', pointing ' + (i ? 'right' : 'left') + '. Its acceleration points the same way' + (sh ? ', ' + h.sig(aa, 3) + ' m/s²' : '') + '.',
            caption: cap(nm[i]) + ', ' + kg(mm) + ': the ' + N(Fp) + ' push from ' + nm[1 - i] + ' is ' + (grounded ? 'its only horizontal force' : 'the only force on it') + (sh ? ', so ' + h.v('a') + ' = ' + N(Fp) + ' ÷ ' + kg(mm) + ' = ' + A(aa) : '') + '.',
            forces: [fc(onL(i), i ? 0 : 180, Fp)] }
          if (body === 'box') { o.w = 90; o.h = 50 }
          if (body === 'cart') { o.w = 76; o.h = 30 }
          if (grounded) o.note = 'The vertical forces balance and are not drawn.'
          return fbd(o)
        }
        return [sc, one(0), one(1)]
      }

      if (h.chance(0.6)) {
        var aY = aX * mX / mY
        var wrong = [
          { text: A(aX), v: aX, why: 'This assumes the two accelerations are equal. The forces are equal in size (Newton’s third law), but the same force gives the smaller mass the larger acceleration.' },
          { text: A(aX * mY / mX), v: aX * mY / mX, why: 'This inverts the mass ratio, giving the heavier object the larger acceleration. With equal forces, acceleration is inversely proportional to mass: ' + aTxt + ' × ' + kg(mX) + ' ÷ ' + kg(mY) + '.' },
          { text: A(aX * mX / (mX + mY)), v: aX * mX / (mX + mY), why: 'This divides the force by the combined mass, as if one force accelerated both objects together. The force on ' + Y + ' acts on ' + Y + ' alone, so divide by ' + Y + '’s mass only.' },
          { text: A(aX + aY), v: aX + aY, why: 'This adds the two accelerations, which describes how fast the objects speed apart relative to each other. The question asks for ' + Y + '’s own acceleration.' }
        ]
        if (mY > mX) wrong.push({ text: '0 ' + MS2, v: 0, why: 'This assumes the heavier object does not move. By the third law it is pushed exactly as hard as the lighter one, so it accelerates too, only less.' })
        return {
          explainFigures: pushFigs(true),
          stem: stem0 + '<p>What is the magnitude of the acceleration of ' + Y + ' at that instant?</p>',
          correct: { text: A(aY), v: aY, why: 'The force on ' + X + ' is ' + kg(mX) + ' × ' + aTxt + ' = ' + N(Fp) + '. By Newton’s third law ' + Y + ' feels a force of the same size, so the acceleration of ' + Y + ' is ' + N(Fp) + ' ÷ ' + kg(mY) + ' = ' + A(aY) + '.' },
          wrong: wrong,
          solution: look('In the picture the two push forces, one on each object, are the same size, ' + N(Fp) + ', and point in opposite directions. The acceleration arrows differ: ' + Y + '’s is ' + (mY < mX ? 'longer' : 'shorter') + ' than ' + X + '’s, because ' + Y + ' has ' + (mY < mX ? 'less' : 'more') + ' mass.') +
            '<p>The push is an interaction: the force on ' + X + ' and the force on ' + Y + ' are a third-law pair, equal in magnitude and opposite in direction.</p><p>Force on ' + X + ': ' + h.v('F') + ' = ' + h.v('m') + h.v('a') + ' = ' + kg(mX) + ' × ' + aTxt + ' = ' + N(Fp) + '.</p><p>Acceleration of ' + Y + ': ' + h.v('a') + ' = ' + h.v('F') + '/' + h.v('m') + ' = ' + N(Fp) + ' ÷ ' + kg(mY) + ' = ' + A(aY) + '. Equivalently, the accelerations are in the inverse ratio of the masses: ' + aTxt + ' × ' + kg(mX) + ' ÷ ' + kg(mY) + '.</p>',
          takeaway: 'Third-law forces are equal, but accelerations are not: each acceleration is inversely proportional to its mass, so the lighter object accelerates more.'
        }
      }
      return {
        explainFigures: pushFigs(false),
        stem: stem0 + '<p>What is the magnitude of the force that ' + X + ' exerts on ' + Y + ' at that instant?</p>',
        correct: { text: N(Fp), v: Fp, why: 'The force ' + Y + ' exerts on ' + X + ' is ' + kg(mX) + ' × ' + aTxt + ' = ' + N(Fp) + ' (it is the only horizontal force on ' + X + '). By Newton’s third law, ' + X + ' pushes on ' + Y + ' with the same magnitude.' },
        wrong: [
          { text: N(mY * aX), v: mY * aX, why: 'This multiplies ' + Y + '’s mass by ' + X + '’s acceleration. Each mass goes with its own acceleration; the force on ' + X + ' is ' + kg(mX) + ' × ' + aTxt + ', and the force on ' + Y + ' has the same size.' },
          { text: N((mX + mY) * aX), v: (mX + mY) * aX, why: 'This uses the combined mass, as if the push accelerated both objects together at ' + aTxt + '. Each object feels only the force from the other; the force on ' + X + ' is ' + h.v('m') + h.v('a') + ' for ' + X + ' alone.' },
          { text: N(Fp / 2), v: Fp / 2, why: 'This splits the push between the two objects. A third-law pair is not shared out: each object receives a full-size force, equal in magnitude and opposite in direction.' },
          { text: N(2 * Fp), v: 2 * Fp, why: 'This adds the two forces of the pair, as if both acted on ' + Y + '. Only the push from ' + X + ' acts on ' + Y + '; the other force of the pair acts on ' + X + '.' }
        ],
        solution: look('In the picture the two push forces, one on each object, are the same size and point in opposite directions: a third-law pair. Only the acceleration arrows differ, because the masses differ. ' + cap(X) + '’s mass and acceleration, ' + aTxt + ', give the size of the force on it.') +
          '<p>The only horizontal force on ' + X + ' is the push from ' + Y + ', so its size is ' + h.v('m') + h.v('a') + ' = ' + kg(mX) + ' × ' + aTxt + ' = ' + N(Fp) + '.</p><p>The force ' + X + ' exerts on ' + Y + ' is the third-law partner of that force: same type (contact), same magnitude, opposite direction, acting on the other object. So it is also ' + N(Fp) + ', whatever the masses.</p>',
        takeaway: 'The two forces of an interaction pair are always equal in size, even when the masses differ; find one with F = ma on the object you know.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.4  u2-a-n1-graph: net force at an instant from a v–t graph (flat section means zero net force).
  var VT = [
    { obj: 'cart', what: 'a cart on a straight, level track', m: [0.50, 2.00, 0.25], mf: 2, vs: 0.5, kmax: 6, tu: 1 },
    { obj: 'skater', what: 'an ice skater moving along a straight line', m: [40, 80, 5], mf: 0, vs: 0.5, kmax: 8, tu: 1 },
    { obj: 'cyclist', what: 'a cyclist (rider and bicycle together) on a straight, level road', m: [60, 95, 5], mf: 0, vs: 1, kmax: 9, tu: 2 },   // tu 2: at most 9 m/s in 4 s, a realistic 2.25 m/s²
    { obj: 'car', what: 'a car on a straight, level road', m: [900, 1600, 50], mf: 0, vs: 2, kmax: 12, tu: 2 }
  ]
  Gen.define({
    id: 'u2-a-n1-graph', topic: '2.4', also: ['2.5', '1.3'], skill: 'graph', difficulty: 2,
    title: 'Net force at an instant from a velocity–time graph',
    make: function (h) {
      var S = h.pick(VT), m = h.step(S.m[0], S.m[1], S.m[2]), dir = h.chance(0.5) ? 1 : -1
      var k0 = h.int(0, S.kmax - 2), k1 = h.int(k0 + 2, S.kmax), k3 = h.int(0, k1 - 2)
      var n1 = h.int(2, 4), n2 = h.int(2, 4), n3 = h.int(2, 4), tu = S.tu
      var t1 = n1 * tu, t2 = t1 + n2 * tu, t3 = t2 + n3 * tu
      var V0 = h.clean(dir * k0 * S.vs), V1 = h.clean(dir * k1 * S.vs), V3 = h.clean(dir * k3 * S.vs)
      var seg = h.pick([1, 1, 2, 2, 2, 3, 3])
      var tq = seg === 1 ? tu * h.int(1, n1 - 1) : seg === 2 ? t1 + tu * h.int(1, n2 - 1) : t2 + tu * h.int(1, n3 - 1)
      var s1 = (V1 - V0) / t1, s3 = (V3 - V1) / (t3 - t2)
      function vel(t) { return t <= t1 ? V0 + s1 * t : t <= t2 ? V1 : V1 + s3 * (t - t2) }
      var vq = vel(tq), sl = seg === 1 ? s1 : seg === 2 ? 0 : s3, F = m * sl
      var dv = S.vs < 1 ? 1 : 0
      function fv(x) { return h.fix(x, dv) }
      function par(x) { return x < 0 ? '(' + fv(x) + ')' : fv(x) }
      function fvq(x) { return Math.abs(parseFloat(fv(x).replace('−', '-')) - x) < 1e-9 ? fv(x) : h.sig(x, 3) }
      function sp(x) { return x < 0 ? '(' + h.sig(x, 3) + ' ' + MS2 + ')' : h.sig(x, 3) + ' ' + MS2 }
      function ts(t) { return h.fix(t, 0) + ' s' }
      function N(x) { return x === 0 ? '0 N' : h.sig(x, 3) + ' N' }
      var mTxt = h.fix(m, S.mf) + ' kg', obj = S.obj

      // figure
      var top = k1 + 1, step = top > 10 ? 2 : 1, yt = []
      for (var k = 0; k <= top; k += step) yt.push(h.clean(dir * k * S.vs))
      if (yt[yt.length - 1] !== h.clean(dir * top * S.vs)) yt.push(h.clean(dir * (yt.length * step) * S.vs))
      yt.sort(function (p, q) { return p - q })
      var xt = []
      for (var t = 0; t <= t3 + tu + 1e-9; t += tu) xt.push(h.clean(t))
      var fig = { type: 'xy', alt: 'Velocity–time graph. The velocity changes steadily from ' + fv(V0) + ' m/s at t = 0 to ' + fv(V1) + ' m/s at t = ' + ts(t1) + ', stays at ' + fv(V1) + ' m/s until t = ' + ts(t2) + ', then changes steadily to ' + fv(V3) + ' m/s at t = ' + ts(t3) + ', where the graph ends.',
        xLabel: 'Time (s)', yLabel: 'Velocity (m/s)', x: { min: 0, max: xt[xt.length - 1], ticks: xt }, y: { min: yt[0], max: yt[yt.length - 1], ticks: yt },
        series: [{ pts: [[0, V0], [t1, V1], [t2, V1], [t3, V3]], mode: 'line' }], grid: true }
      var stem = '<p>The graph shows the velocity of ' + S.what + '. The ' + obj + ' has a mass of ' + mTxt + '. Positive is to the right' + (dir > 0 ? ', and the ' + obj + ' moves to the right the whole time.' : '; the ' + obj + ' moves to the left the whole time, so the velocity is negative.') + '</p>'
      var ask = '<p>What is the net force on the ' + obj + ' at ' + h.v('t') + ' = ' + ts(tq) + '? A positive answer means the net force points to the right; a negative answer means it points to the left.</p>'

      var wrong = []
      function add(v, why) { wrong.push({ text: N(v), v: v, why: why }) }
      var dirWord = dir > 0 ? 'positive' : 'negative', oppWord = dir > 0 ? 'negative' : 'positive'
      if (seg === 1) add(-F, 'This has the right size but the wrong sign. While the ' + obj + ' speeds up, the acceleration (and so the net force) points the same way as the velocity, which is ' + dirWord + ' here.')
      if (seg === 3) {
        add(-F, 'This has the right size but the wrong sign. While the ' + obj + ' slows down, the acceleration (and so the net force) points opposite to the velocity, so it is ' + oppWord + ' here.')
        add(0, 'This assumes no net force acts once nothing pushes the ' + obj + ' along. Its velocity is changing (it is slowing down), and any change in velocity needs a net force.')
        add(m * (V3 - V1) / t3, 'This divides the change in velocity of the last section by the clock time at its end (' + ts(t3) + ') instead of by how long that section lasts (' + ts(t3 - t2) + ').')
      }
      add(m * vq / tq, 'This divides the velocity at that instant (' + fvq(vq) + ' m/s) by the clock reading (' + ts(tq) + '), as if the ' + obj + ' had sped up steadily from rest since t = 0. The acceleration at an instant is the slope of the graph there' + (seg === 2 ? ', which is zero.' : '.'))
      add(m * vq, 'This multiplies the mass by the velocity (' + fvq(vq) + ' m/s). The net force sets the acceleration, the slope of the v–t graph, not the velocity itself.' + (seg === 2 ? ' Moving at constant velocity needs no net force.' : ''))
      if (seg !== 1) add(m * s1, 'This uses the slope of the first section (0 to ' + ts(t1) + '), as if the force that changed the velocity then were still acting at t = ' + ts(tq) + '. The net force at that time depends on the slope at that time.')
      if (seg !== 3) add(m * s3, 'This uses the slope of the last section (' + ts(t2) + ' to ' + ts(t3) + '), where the velocity changes toward ' + fv(V3) + ' m/s, instead of the slope at t = ' + ts(tq) + '.')
      add(m * (V3 - V0) / t3, 'This uses the average acceleration over the whole graph, (' + fv(V3) + ' − ' + par(V0) + ') m/s ÷ ' + ts(t3) + '. The net force at one instant depends on the slope at that instant.')

      // Picture: a motion diagram (a dot every tu, positions from the graph), with the velocity and acceleration at tq.
      function xAt(t) {
        if (t <= t1) return V0 * t + s1 * t * t / 2
        var x1 = V0 * t1 + s1 * t1 * t1 / 2
        if (t <= t2) return x1 + V1 * (t - t1)
        return x1 + V1 * (t2 - t1) + V1 * (t - t2) + s3 * (t - t2) * (t - t2) / 2
      }
      var MY = 90, MX0 = 20, MW = 300, xEnd = xAt(t3), mPts = [], mLabs = [], nq = Math.round(tq / tu), nEnd = Math.round(t3 / tu)
      function mpx(t) { var f = xAt(t) / xEnd; return q1(dir > 0 ? MX0 + f * MW : MX0 + MW - f * MW) }
      var xq = mpx(tq)
      for (var n = 0; n <= nEnd; n++) {   // the first and last dots are labelled only where their labels clear the one at tq
        var far = Math.abs(mpx(n * tu) - xq) >= 48
        mPts.push([mpx(n * tu), MY]); mLabs.push(n === nq ? 't = ' + ts(tq) : n === 0 && far ? 't = 0' : n === nEnd && far ? 't = ' + ts(t3) : '')
      }
      var vDir = dir > 0 ? 0 : 180, Lv = q1(Math.max(16, 60 * Math.abs(vq) / Math.abs(V1))), aTxtQ = h.sig(sl, 3) + ' ' + MS2
      var mIts = [{ k: 'line', pts: [[MX0 - 12, MY], [MX0 + MW + 12, MY]], muted: true }, { k: 'dots', pts: mPts, labels: mLabs }, { k: 'dots', pts: [[xq, MY]], r: 7 },
        { k: 'arrow', from: [xq, MY - 24], dir: vDir, len: Lv, kind: 'vel', label: eq('<i>v</i>', fvq(vq) + ' m/s') },
        { k: 'arrow', from: [MX0, MY + 44], dir: 0, len: 30, kind: 'mute', label: 'positive' }]
      if (seg !== 2) mIts.push({ k: 'arrow', from: [xq, MY - 54], dir: sl > 0 ? 0 : 180, len: 40, kind: 'acc', label: eq('<i>a</i>', aTxtQ) })
      var how = seg === 1 ? 'speeding up, so the dots around it spread out and ' + h.v('a') + ' points the same way as ' + h.v('v') : seg === 2 ? 'moving at constant velocity, so the dots around it are evenly spaced and ' + h.v('a') + ' = 0' : 'slowing down, so the dots around it bunch up and ' + h.v('a') + ' points opposite to ' + h.v('v')
      var mFig = scene('Motion diagram of the ' + obj + ' moving to the ' + (dir > 0 ? 'right' : 'left') + ', a dot every ' + ts(tu) + ' from t = 0 to t = ' + ts(t3) + '. The dots spread out while it speeds up (0 to ' + ts(t1) + '), are evenly spaced while its velocity is constant (' + ts(t1) + ' to ' + ts(t2) + ') and bunch up while it slows down (' + ts(t2) + ' to ' + ts(t3) + '). At t = ' + ts(tq) + ', the large dot, its velocity is ' + fvq(vq) + ' m/s' + (seg === 2 ? ' and its acceleration is zero.' : ' and its acceleration, ' + h.sig(sl, 3) + ' m/s², points ' + (sl > 0 ? 'right' : 'left') + '.'),
        'A dot every ' + ts(tu) + '. At ' + h.v('t') + ' = ' + ts(tq) + ' (large dot) the ' + obj + ' is ' + how + '.', mIts, seg === 2 ? { accel: { at: [xq, MY - 54], zero: true } } : null)

      var why, sol
      if (seg === 2) {
        why = 'From ' + ts(t1) + ' to ' + ts(t2) + ' the graph is flat: the velocity is constant at ' + fv(V1) + ' m/s, so the acceleration is zero. By Newton’s first law the net force is zero, even though the ' + obj + ' is moving.'
        sol = '<p>At t = ' + ts(tq) + ' the graph is in its flat section (' + ts(t1) + ' to ' + ts(t2) + '), so the slope, which is the acceleration, is zero.</p><p>Newton’s first law: constant velocity (here ' + fv(V1) + ' m/s) means the forces on the ' + obj + ' are balanced, so the net force is 0 N. Forces still act on it, but they cancel. A net force would be needed only to change the velocity.</p>'
      } else {
        var ta = seg === 1 ? 0 : t2, tb = seg === 1 ? t1 : t3, va = seg === 1 ? V0 : V1, vb = seg === 1 ? V1 : V3
        var slT = 'slope = (' + fv(vb) + ' − ' + par(va) + ') m/s ÷ ' + ts(tb - ta) + ' = ' + h.sig(sl, 3) + ' ' + MS2
        why = 'The net force is mass times the slope of the v–t graph at that time: ' + slT + ', so ' + h.v('F', 'net') + ' = ' + mTxt + ' × ' + sp(sl) + ' = ' + N(F) + '.'
        sol = '<p>At t = ' + ts(tq) + ' the ' + obj + ' is in the section from ' + ts(ta) + ' to ' + ts(tb) + ', where the ' + obj + ' is ' + (seg === 1 ? 'speeding up' : 'slowing down') + '. The acceleration is the slope of that straight section: ' + slT + '.</p><p>Newton’s second law: ' + h.v('F', 'net') + ' = ' + h.v('m') + h.v('a') + ' = ' + mTxt + ' × ' + sp(sl) + ' = ' + N(F) + '. The sign is ' + (F > 0 ? 'positive (to the right)' : 'negative (to the left)') + ' because the ' + obj + ' is ' + (seg === 1 ? 'speeding up, so the net force points along the velocity.' : 'slowing down, so the net force points opposite to the velocity.') + '</p>'
      }
      return {
        explainFigures: [mFig],
        stem: stem, figures: [fig], ask: ask,
        correct: { text: N(F), v: F, why: why },
        wrong: wrong,
        solution: look('In the motion diagram the dots around ' + h.v('t') + ' = ' + ts(tq) + (seg === 1 ? ' spread farther apart from one dot to the next, because the ' + obj + ' is speeding up: the acceleration arrow points the same way as the velocity arrow, and so does the net force.' : seg === 2 ? ' are evenly spaced, because the velocity is constant: the picture shows ' + h.v('a') + ' = 0 instead of an acceleration arrow, and the net force is zero.' : ' get closer together from one dot to the next, because the ' + obj + ' is slowing down: the acceleration arrow points opposite to the velocity arrow, and so does the net force.')) + sol,
        takeaway: 'Net force is mass times the slope of the v–t graph: a flat section means zero net force, however fast the object is moving.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.4  u2-a-n1-coast: a force acts for a while and then stops; with no net force the velocity stays constant.
  var COAST = [
    { obj: 'probe', her: 'its', it: 'it', m: [400, 1200, 50], mf: 0, F: [100, 600, 25], Ff: 0, v0: [5, 40, 0.5], vf: 1, t1: [2, 10, 1], tf: 1,
      text: function (m, v0, F, d, t1) { return Art(m) + ' ' + m + ' space probe drifts through deep space at a constant ' + v0 + '. Its thruster then pushes it with a constant force of ' + F + ' ' + d + ' for ' + t1 + ' and then shuts off.' } },
    { obj: 'glider', her: 'its', it: 'it', m: [0.20, 0.60, 0.05], mf: 2, F: [0.05, 0.30, 0.01], Ff: 3, v0: [0.10, 0.60, 0.05], vf: 2, t1: [1, 4, 0.5], tf: 1,
      text: function (m, v0, F, d, t1) { return Art(m) + ' ' + m + ' glider moves along a level air track (friction negligible) at ' + v0 + '. A small fan mounted on the glider then pushes it with a constant force of ' + F + ' ' + d + ' for ' + t1 + ' and is then switched off.' } },
    { obj: 'skater', her: 'her', it: 'her', m: [40, 75, 1], mf: 0, F: [20, 60, 5], Ff: 0, v0: [1.0, 3.0, 0.1], vf: 1, t1: [1, 2.5, 0.5], tf: 1,
      text: function (m, v0, F, d, t1) { return Art(m) + ' ' + m + ' skater glides in a straight line across smooth ice (friction negligible) at ' + v0 + '. A friend then pushes her with a steady horizontal force of ' + F + ' ' + d + ' for ' + t1 + ' and then lets go.' } }
  ]
  Gen.define({
    id: 'u2-a-n1-coast', topic: '2.4', also: ['2.5', '1.2'], skill: 'concept', difficulty: 2,
    title: 'Speed after a force stops acting (no net force, constant velocity)',
    make: function (h) {
      var S = h.pick(COAST), push = h.chance(0.6)
      var m = h.step(S.m[0], S.m[1], S.m[2]), v0 = h.step(S.v0[0], S.v0[1], S.v0[2]), t1 = h.step(S.t1[0], S.t1[1], S.t1[2])
      var F, Ftxt
      if (push) { F = h.step(S.F[0], S.F[1], S.F[2]); Ftxt = h.fix(F, S.Ff) + ' N' } else {
        F = h.roundSig(m * h.step(0.5, 0.8, 0.05) * v0 / t1, 2); Ftxt = h.sig(F, 2) + ' N'
      }
      var a = F / m, dv = a * t1, v1 = push ? v0 + dv : v0 - dv
      if (!push && v1 < 0.15 * v0) return null
      if (!push && F > 4 * S.F[1]) return null   // keep the braking force realistic for the object (thruster, fan, friend)
      if (push && (dv < 0.2 * v0 || dv > 4 * v0)) return null
      var t2 = h.clean(t1 * h.pick([0.5, 1.5, 2, 2, 3]))
      if (Math.abs(Math.round(t2 * 10) - t2 * 10) > 1e-6) t2 = h.clean(2 * t1)
      var tTxt = function (t) { return h.fix(t, S.tf) + ' s' }
      var vT = function (v) { return h.fix(v, S.vf) + ' m/s' }
      var d = push ? 'in ' + S.her + ' direction of motion' : 'opposite to ' + S.her + ' direction of motion'
      var stem = '<p>' + S.text(h.fix(m, S.mf) + ' kg', vT(v0), Ftxt, d, tTxt(t1)) + '</p>'
      var useClock = h.chance(0.5)
      var ask = useClock ? '<p>Take ' + h.v('t') + ' = 0 at the moment the force begins. What is the ' + S.obj + '’s speed at ' + h.v('t') + ' = ' + tTxt(t1 + t2) + '?</p>'
        : '<p>What is the ' + S.obj + '’s speed ' + tTxt(t2) + ' after the force stops?</p>'
      function V(x) { return x === 0 ? '0 m/s' : h.sig(x, 3) + ' m/s' }
      var aTxt = h.sig(a, 3) + ' ' + MS2, sg = push ? 1 : -1
      var after = 'After the force stops, no net force acts, so by Newton’s first law the velocity stays at ' + V(v1) + '.'
      var wrong = [
        { v: v0 + sg * a * (t1 + t2), why: 'This keeps the acceleration going for the whole ' + tTxt(t1 + t2) + ', as if the ' + S.obj + ' kept ' + (push ? 'speeding up' : 'slowing down') + ' after the force stopped. With no net force the velocity no longer changes.' },
        { v: v0, why: 'This ignores the push. While the ' + Ftxt + ' force acted for ' + tTxt(t1) + ', it changed the speed by ' + h.v('a') + h.v('t') + ' = ' + V(dv) + '; the ' + S.obj + ' keeps that new speed afterward.' },
        { v: 0, why: 'This assumes the ' + S.obj + ' stops once the force stops, as if motion needed a force to keep going. With friction negligible, nothing slows ' + S.it + ', so the ' + S.obj + ' keeps moving at ' + V(v1) + '.' },
        { v: dv, why: 'This gives only the change in speed, ' + h.v('a') + h.v('t', '1') + ' = ' + aTxt + ' × ' + tTxt(t1) + ', and forgets that the ' + S.obj + ' was already moving at ' + vT(v0) + '.' }
      ]
      if (t2 !== t1) wrong.push({ v: v0 + sg * a * t2, why: 'This uses the coasting time, ' + tTxt(t2) + ', in ' + h.v('v') + ' = ' + h.v('v', '0') + ' + ' + h.v('a') + h.v('t') + '. The speed changes only while the force acts, which is for ' + tTxt(t1) + '.' })
      if (push) wrong.push({ v: v1 - a * t2, why: 'This assumes the ' + S.obj + ' slows down at the same rate once the force stops, as if it needed the force to keep its speed. With no net force its speed stays constant.' })
      else wrong.push({ v: v0 + dv, why: 'This adds the change in speed. The force points opposite to the motion, so it reduces the speed: ' + vT(v0) + ' − ' + V(dv) + '.' })
      // Pictures: two snapshots, moving to the right. Top: while the force acts (the thruster, fan or friend that exerts
      // it, the velocity at the start and the acceleration). Bottom: after it stops (the new velocity, a = 0). Then the
      // free-body diagram while the force acts.
      var space = S.obj === 'probe', fDir = push ? 0 : 180, objT = S.obj === 'skater' ? 60 : space ? 28 : 32
      var GY1 = objT + 70, GY2 = GY1 + objT + 110, X1 = 120, X2 = 230, vMax = Math.max(v0, v1), cIts = []
      function snap(GY, X, id, on) {
        if (!space) cIts.push({ k: 'ground', x1: 0, x2: 330, y: GY })
        if (S.obj === 'probe') {
          cIts.push({ k: 'block', id: id, x: X, y: GY - 14, w: 60, h: 28, label: 'probe' })
          if (on) { var bx = push ? X - 30 : X + 30, sx = push ? -1 : 1; cIts.push({ k: 'path', pts: [[bx, GY - 22], [bx + sx * 20, GY - 14], [bx, GY - 6]], muted: true, dash: true }) }
        } else if (S.obj === 'glider') {
          cIts.push({ k: 'block', id: id, x: X, ground: GY, w: 64, h: 20, label: 'glider' }, { k: 'block', x: X, ground: GY - 20, w: 14, h: 12 })
          // 'fan' sits left of the fan: on its right it would crowd the label of a short velocity arrow
          if (on) cIts.push({ k: 'text', x: X - 12, y: GY - 34, text: 'fan', anchor: 'end', size: 11, muted: true })
        } else {
          cIts.push({ k: 'person', id: id, x: X, ground: GY, h: 60 })
          if (on) cIts.push({ k: 'person', x: push ? X - 58 : X + 58, ground: GY, h: 60, arms: push ? 'right' : 'left', reach: 50 }, { k: 'text', x: push ? X - 58 : X + 58, y: GY + 16, text: 'friend', size: 11, muted: true })
        }
      }
      var vy1 = GY1 - objT - 16, vy2 = GY2 - objT - 16
      snap(GY1, X1, 'o1', true)
      cIts.push({ k: 'forces', on: 'o1', long: 50, accel: { dir: fDir }, list: [fc(eq('<i>F</i>', Ftxt), fDir, F)] },
        { k: 'arrow', from: [X1, vy1], dir: 0, len: q1(Math.max(16, 70 * v0 / vMax)), kind: 'vel', label: eq('<i>v</i><sub>0</sub>', vT(v0)) },
        { k: 'arrow', from: [X1, vy1 - 24], dir: fDir, len: 40, kind: 'acc', label: eq('<i>a</i>', aTxt) },
        { k: 'text', x: 0, y: vy1 - 50, text: 'while the force acts (' + tTxt(t1) + ')', anchor: 'start', size: 11, muted: true })
      snap(GY2, X2, 'o2', false)
      cIts.push({ k: 'arrow', from: [X2, vy2], dir: 0, len: q1(Math.max(16, 70 * v1 / vMax)), kind: 'vel', label: eq('<i>v</i>', V(v1)) },
        { k: 'text', x: 0, y: vy2 - 50, text: 'after the force stops', anchor: 'start', size: 11, muted: true })
      var agent = space ? 'thruster' : S.obj === 'glider' ? 'fan' : 'friend', onlyF = space ? 'the only force' : 'the only horizontal force'
      var cFigs = [
        scene('Two snapshots of the ' + S.obj + ' moving to the right. Top, while the ' + agent + ' acts for ' + tTxt(t1) + ': the ' + Ftxt + ' force points ' + (push ? 'right, along' : 'left, opposite to') + ' the motion, the velocity at the start is ' + vT(v0) + ' and the acceleration, ' + h.sig(a, 3) + ' m/s², points ' + (push ? 'right' : 'left') + '. Bottom, after the force stops: the velocity is ' + V(v1) + ', ' + (push ? 'longer' : 'shorter') + ' than at the start, and the acceleration is zero.',
          'While the force acts, the velocity changes; after it stops, ' + h.v('a') + ' = 0 and the velocity stays at ' + V(v1) + '.' + (space ? '' : ' Only horizontal forces are drawn.'), cIts, { accel: { at: [X2, vy2 - 24], zero: true } }),
        fbd({ body: space || S.obj === 'glider' ? 'box' : 'dot', name: S.obj, w: space ? 60 : 64, h: space ? 28 : 22, long: 60, accel: { dir: fDir },
          alt: 'Free-body diagram of the ' + S.obj + ' while the force acts' + (space ? '' : ', horizontal forces only') + ': the ' + Ftxt + ' force pointing ' + (push ? 'forward' : 'backward') + '. The acceleration points the same way.',
          caption: 'While the force acts, the ' + Ftxt + ' force is ' + onlyF + ', so ' + h.v('a') + ' = ' + h.v('F') + '/' + h.v('m') + ' = ' + aTxt + ', ' + (push ? 'along' : 'opposite to') + ' the motion. Afterward there is no ' + (space ? '' : 'horizontal ') + 'force at all.',
          note: space ? undefined : 'The vertical forces balance and are not drawn.',
          forces: [fc(eq('<i>F</i>', Ftxt), fDir, F)] })
      ]
      if (space) delete cFigs[1].note
      return {
        explainFigures: cFigs,
        stem: stem + ask,
        correct: { text: V(v1), v: v1, why: 'While the force acts, ' + h.v('a') + ' = ' + h.v('F') + '/' + h.v('m') + ' = ' + aTxt + ', so the speed changes by ' + aTxt + ' × ' + tTxt(t1) + ' = ' + V(dv) + ', to ' + V(v1) + '. ' + after },
        wrong: apart(wrong.filter(function (w) { return w.v === 0 || w.v >= 0.05 * v0 }).map(function (w) { return { text: V(w.v), v: w.v, why: w.why } }), v1, 0.03 * v0),
        solution: look('The picture shows two stages. While the ' + Ftxt + ' force acts, it is ' + onlyF + ' on the ' + S.obj + ', so the acceleration arrow points ' + (push ? 'along' : 'opposite to') + ' the velocity. After the force stops, nothing ' + (space ? '' : 'horizontal ') + 'acts: ' + h.v('a') + ' = 0, and the velocity arrow keeps its new length, ' + V(v1) + '.') +
          '<p>While the force acts: ' + h.v('a') + ' = ' + h.v('F') + '/' + h.v('m') + ' = ' + Ftxt + ' ÷ ' + h.fix(m, S.mf) + ' kg = ' + aTxt + ', ' + (push ? 'along' : 'opposite to') + ' the motion. After ' + tTxt(t1) + ' the speed is ' + vT(v0) + ' ' + (push ? '+' : '−') + ' ' + aTxt + ' × ' + tTxt(t1) + ' = ' + V(v1) + '.</p><p>Once the force stops, the net force is zero (friction is negligible). By Newton’s first law the ' + S.obj + ' keeps a constant velocity, so ' + S.her + ' speed is still ' + V(v1) + ' at the time asked.</p>',
        takeaway: 'A force changes velocity only while it acts; once the net force is zero, the object keeps whatever velocity it has.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.5  u2-a-n2-pulley: cart and hanging mass, Atwood machine, and how a changes when one mass is doubled.
  Gen.define({
    id: 'u2-a-n2-pulley', topic: '2.5', skill: 'setup', difficulty: 2,
    title: 'Connected objects over a pulley: acceleration, tension and scaling',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), mode = h.pick(['ta', 'tt', 'aa', 'at', 'sc'])
      function A(x) { return x === 0 ? '0 ' + MS2 : h.sig(x, 3) + ' ' + MS2 }
      function N(x) { return x === 0 ? '0 N' : h.sig(x, 3) + ' N' }
      function kg(x) { return h.sig(x, 3) + ' kg' }
      var gS = h.v('g'), aS = h.v('a'), TS = h.v('T')
      // Pictures: the setup with the forces on each object, all on one scale (newtons), and an acceleration arrow for
      // each object; free-body diagrams of the two objects on the same scale.
      var LTv = function (x) { return eq(LT, N(x)) }, LGv = function (x) { return eq(LG, N(x)) }
      function tableScene(isCart, name, mcv, mhv, av, Tv, gmax, alt, caption) {
        var TY = 110, Wc = 104, Yc = isCart ? 86 : 90, R = 10, PX = 232, PY = Yc + R, HX = PX + R, HW = 66, HH = 36, HY = 168, cx = 95
        var its = [{ k: 'table', x: 0, y: TY, w: 200, h: 170 }, { k: 'ground', x1: -10, x2: 320, y: TY + 170 }, { k: 'line', pts: [[PX, PY], [200, TY]] },
          { k: 'pulley', x: PX, y: PY, r: R }, { k: 'rope', pts: [[cx + Wc / 2, Yc], [PX, Yc]] }, { k: 'rope', pts: [[HX, PY], [HX, HY - HH / 2]] },
          isCart ? { k: 'cart', id: 'c', x: cx, ground: TY, w: Wc, h: 24, label: name + ' ' + kg(mcv) } : { k: 'block', id: 'c', x: cx, ground: TY, w: Wc, h: 40, label: name + ' ' + kg(mcv) },
          { k: 'block', id: 'hm', x: HX, y: HY, w: HW, h: HH, label: kg(mhv) },
          { k: 'forces', on: 'c', accel: { dir: 0 }, long: longOf(mcv * gv, gmax, 50), list: [fc(LTv(Tv), 0, Tv), fc(eq(LN, N(mcv * gv)), 90, mcv * gv), fc(LGv(mcv * gv), 270, mcv * gv)] },
          { k: 'forces', on: 'hm', accel: { dir: 270 }, long: longOf(mhv * gv, gmax, 50), list: [fc(LT, 90, Tv), fc(LGv(mhv * gv), 270, mhv * gv)] },
          { k: 'arrow', from: [140, 30], dir: 0, len: q1(Math.max(14, 80 * av / gv)), kind: 'acc', label: eq('<i>a</i>', A(av)) },
          { k: 'arrow', from: [HX + 52, HY - 20], dir: 270, len: q1(Math.max(14, 80 * av / gv)), kind: 'acc', label: '<i>a</i>' }]
        return scene(alt, caption, its)
      }
      function hangFbds(name, isCart, mcv, mhv, Tv, gmax) {
        return [fbd({ body: isCart ? 'cart' : 'box', name: name, w: 70, h: isCart ? 26 : 34, surface: true, long: longOf(mcv * gv, gmax, 96), accel: { dir: 0 },
          alt: 'Free-body diagram of the ' + name + ': the normal force ' + N(mcv * gv) + ' up and gravity ' + N(mcv * gv) + ' down, the same length, and the tension ' + N(Tv) + ' forward. Acceleration forward.',
          caption: 'The ' + name + ': ' + LN + ' and ' + LG + ' cancel, so the tension, ' + N(Tv) + ', is the only horizontal force: ' + TS + ' = ' + h.v('m', 'c') + aS + '.',
          forces: [fc(LTv(Tv), 0, Tv), fc(eq(LN, N(mcv * gv)), 90, mcv * gv), fc(LGv(mcv * gv), 270, mcv * gv)] }),
        fbd({ body: 'box', name: kg(mhv), w: 66, h: 36, long: longOf(mhv * gv, gmax, 96), accel: { dir: 270 },
          alt: 'Free-body diagram of the hanging mass, same scale: the tension ' + N(Tv) + ' up and gravity ' + N(mhv * gv) + ' down, longer. Acceleration down.',
          caption: 'The hanging mass, same scale: the tension, ' + N(Tv) + ', is less than its ' + N(mhv * gv) + ' weight, so it speeds up downward.',
          forces: [fc(LTv(Tv), 90, Tv), fc(LGv(mhv * gv), 270, mhv * gv)] })]
      }

      if (mode === 'ta' || mode === 'tt' || mode === 'sc') {
        var cart = h.chance(0.5), obj = cart ? 'cart' : 'block'
        var mc = cart ? h.step(0.40, 2.00, 0.10) : h.step(1.0, 8.0, 0.5), mh = cart ? h.step(0.10, 1.00, 0.05) : h.step(0.5, 6.0, 0.5)
        if (Math.abs(mc - mh) < 0.1) return null
        var mcS = h.v('m', 'c'), mhS = h.v('m', 'h')
        var stem = '<p>' + Art(kg(mc)) + ' ' + kg(mc) + ' ' + obj + ' (' + mcS + ') on a ' + (cart ? 'level, frictionless track' : 'level, frictionless table') + ' is tied to a light string that passes over a light, frictionless pulley at the edge and holds ' + art(kg(mh)) + ' ' + kg(mh) + ' hanging mass (' + mhS + '). The system is released from rest. ' + G + '</p>'
        var Mt = mc + mh, a = mh * gv / Mt, T = mc * a
        var gm = Math.max(mc, mh) * gv, tWhere = Art(kg(mc)) + ' ' + kg(mc) + ' ' + obj + ' on a level, frictionless ' + (cart ? 'track' : 'table') + ', tied by a string over a pulley at the edge to ' + art(kg(mh)) + ' ' + kg(mh) + ' hanging mass. '
        var tFigs = [tableScene(cart, obj, mc, mh, a, T, gm, tWhere + 'On the ' + obj + ': the tension ' + N(T) + ' toward the pulley, and the normal force and gravity, ' + N(mc * gv) + ' each. On the hanging mass: the tension ' + N(T) + ' up and gravity ' + N(mh * gv) + ' down. Both accelerate at ' + h.sig(a, 3) + ' m/s², the ' + obj + ' toward the pulley and the hanging mass down.',
          'The string pulls both objects with the same tension, ' + N(T) + '. The hanging weight, ' + N(mh * gv) + ', is larger than that, so the hanging mass speeds up downward and drags the ' + obj + ' along.')].concat(hangFbds(obj, cart, mc, mh, T, gm))
        var aW = 'The hanging weight ' + mhS + gS + ' is the only force pulling the system along the string, and it must accelerate both masses: ' + aS + ' = ' + mhS + gS + ' ÷ (' + mcS + ' + ' + mhS + ')'
        if (mode === 'ta') {
          return {
            explainFigures: tFigs,
            stem: stem + '<p>What is the magnitude of the acceleration of the ' + obj + '?</p>',
            correct: { text: A(a), v: a, why: aW + ' = ' + N(mh * gv) + ' ÷ ' + kg(Mt) + ' = ' + A(a) + '.' },
            wrong: apart([
              { text: A(gv), v: gv, why: 'This treats the hanging mass as falling freely. The string pulls up on it, because it has to drag the ' + obj + ' along, so its acceleration is less than ' + gS + '.' },
              { text: A(mh * gv / mc), v: mh * gv / mc, why: 'This divides the hanging weight by the ' + obj + '’s mass alone. The same pull must accelerate both the ' + obj + ' and the hanging mass, so divide by the total mass.' },
              { text: A((mh - mc) * gv / Mt), v: (mh - mc) * gv / Mt, why: 'This subtracts the ' + obj + '’s weight, as in an Atwood machine. The ' + obj + '’s weight is vertical and balanced by the normal force, so it does not oppose the motion.' },
              { text: A(mc * gv / Mt), v: mc * gv / Mt, why: 'This uses the ' + obj + '’s weight as the driving force. Only the hanging mass’s weight acts along the string; the ' + obj + '’s weight is balanced by the normal force.' },
              { text: A(0), v: 0, why: 'This assumes the string tension equals the hanging weight, which would make the net force zero. Tension equals the hanging weight only when nothing accelerates; here the system speeds up.' }
            ].filter(function (w) { return w.v >= 0 }), a, 0.015 * a),
            solution: look('In the picture the ' + obj + '’s weight and the normal force cancel, so the hanging weight, ' + N(mh * gv) + ', is the only force pulling the system along the string. The string pulls both objects with the same tension, ' + N(T) + ', less than the hanging weight, so the hanging mass speeds up downward and the ' + obj + ' speeds up toward the pulley.') +
              '<p>Forces along the string: the hanging weight ' + mhS + gS + ' = ' + N(mh * gv) + ' pulls the system; the tension is internal to the system. The ' + obj + '’s weight is balanced by the normal force.</p><p>' + aS + ' = ' + mhS + gS + ' ÷ (' + mcS + ' + ' + mhS + ') = ' + N(mh * gv) + ' ÷ ' + kg(Mt) + ' = ' + A(a) + '. Both objects have this acceleration because the string does not stretch.</p>',
            takeaway: 'For connected objects, divide the net force along the string by the total mass; weights balanced by normal forces do not count.'
          }
        }
        if (mode === 'tt') {
          return {
            explainFigures: tFigs,
            stem: stem + '<p>What is the tension in the string while the objects move?</p>',
            correct: { text: N(T), v: T, why: 'First ' + aS + ' = ' + mhS + gS + ' ÷ (' + mcS + ' + ' + mhS + ') = ' + A(a) + '. The string is the only horizontal force on the ' + obj + ', so ' + TS + ' = ' + mcS + aS + ' = ' + kg(mc) + ' × ' + A(a) + ' = ' + N(T) + '.' },
            wrong: apart([
              { text: N(mh * gv), v: mh * gv, why: 'This takes the tension to be the hanging weight. The hanging mass accelerates downward, so the string must pull up on it with less than its weight.' },
              { text: N(mc * gv), v: mc * gv, why: 'This uses the ' + obj + '’s weight. That weight is balanced by the normal force; the string only has to accelerate the ' + obj + ' horizontally, ' + TS + ' = ' + mcS + aS + '.' },
              { text: N(mh * a), v: mh * a, why: 'This applies ' + TS + ' = ' + h.v('m') + aS + ' to the hanging mass but leaves out its weight. For the hanging mass, ' + mhS + gS + ' − ' + TS + ' = ' + mhS + aS + '.' },
              { text: N(mh * (gv + a)), v: mh * (gv + a), why: 'This adds ' + mhS + aS + ' to the hanging weight. The hanging mass accelerates downward, so the tension is less than its weight: ' + TS + ' = ' + mhS + '(' + gS + ' − ' + aS + ').' },
              { text: N(0), v: 0, why: 'This assumes the hanging mass falls freely, which would leave the string slack. The string has to drag the ' + obj + ' along, so it stays taut.' }
            ], T, 0.015 * T),
            solution: look('In the free-body diagrams the string pulls the ' + obj + ' forward and the hanging mass up with the same tension. On the ' + obj + ' it is the only horizontal force; on the hanging mass the tension arrow is shorter than the ' + N(mh * gv) + ' weight arrow, because that mass speeds up downward.') +
              '<p>System (both objects): ' + aS + ' = ' + mhS + gS + ' ÷ (' + mcS + ' + ' + mhS + ') = ' + N(mh * gv) + ' ÷ ' + kg(Mt) + ' = ' + A(a) + '.</p><p>' + cap(obj) + ' alone: the tension is the only horizontal force, so ' + TS + ' = ' + mcS + aS + ' = ' + kg(mc) + ' × ' + A(a) + ' = ' + N(T) + '.</p><p>Check with the hanging mass: ' + mhS + '(' + gS + ' − ' + aS + ') = ' + N(mh * (gv - a)) + ', less than its weight, as it must be.</p>',
            takeaway: 'String tension is less than the hanging weight whenever the hanging object accelerates downward; find a first, then use one object.'
          }
        }
        // scaling: double one mass
        var dblH = h.chance(0.5), f = dblH ? 2 * Mt / (mc + 2 * mh) : Mt / (2 * mc + mh)
        var invWhy = 'This divides the old acceleration by the new one (' + A(a) + ' ÷ ' + A(a * f) + '), which turns the ratio upside down. The comparison asked for is new ÷ old: ' + A(a * f) + ' ÷ ' + A(a) + '.'
        function fText(x) { return x === 1 ? 'It stays the same' : x === 2 ? 'It doubles' : x === 0.5 ? 'It is halved' : 'It becomes ' + h.sig(x, 3) + ' times as large' }
        var wr = dblH ? [
          { v: 2, why: 'This assumes the acceleration is proportional to the hanging mass. Doubling it doubles the pulling force, but it also increases the total mass to be accelerated, so the factor is less than 2.' },
          { v: 1, why: 'This assumes mass cancels, as in free fall. Here the extra hanging mass adds pulling force but the ' + obj + '’s mass does not change, so the acceleration does change.' },
          { v: 0.5, why: 'This treats more mass as meaning less acceleration. The added mass hangs, so it adds to the pulling force as well as to the mass being accelerated.' },
          { v: Mt / (mc + 2 * mh), why: 'This accounts for the larger total mass but not for the larger pulling force. The hanging weight doubles too: ' + aS + '′ = 2' + mhS + gS + ' ÷ (' + mcS + ' + 2' + mhS + ').' },
          { v: 1 / f, why: invWhy }
        ] : [
          { v: 0.5, why: 'This treats ' + aS + ' as inversely proportional to the ' + obj + '’s mass alone. The hanging mass is accelerated too, so the total mass grows by less than a factor of 2.' },
          { v: 1, why: 'This assumes the acceleration stays the same because the hanging weight is unchanged. The same pulling force must now accelerate more mass, so the acceleration decreases.' },
          { v: 2, why: 'This assumes a heavier ' + obj + ' means more driving force. The ' + obj + '’s weight is balanced by the normal force and does not pull along the string.' },
          { v: 2 * Mt / (2 * mc + mh), why: 'This uses the ' + obj + '’s weight, ' + mcS + gS + ', as the force that drives the system, so a heavier ' + obj + ' seems to pull harder. That weight is balanced by the normal force; only the hanging weight ' + mhS + gS + ' pulls along the string.' },
          { v: 1 / f, why: invWhy }
        ]
        var mc2 = dblH ? mc : 2 * mc, mh2 = dblH ? 2 * mh : mh, a2 = a * f, T2 = mc2 * a2, gm2 = Math.max(mc, mh, mc2, mh2) * gv
        var sFigs = [
          tableScene(cart, obj, mc, mh, a, T, gm2, 'Before: ' + tWhere + 'The hanging weight, ' + N(mh * gv) + ', pulls the system; the tension is ' + N(T) + ' and the acceleration ' + h.sig(a, 3) + ' m/s².',
            'Before: the ' + N(mh * gv) + ' hanging weight accelerates ' + kg(Mt) + ' in all, so ' + aS + ' = ' + A(a) + '.'),
          tableScene(cart, obj, mc2, mh2, a2, T2, gm2, 'After, drawn to the same scale: ' + art(kg(mc2)) + ' ' + kg(mc2) + ' ' + obj + ' and ' + art(kg(mh2)) + ' ' + kg(mh2) + ' hanging mass. The hanging weight, ' + N(mh2 * gv) + ', pulls the system; the tension is ' + N(T2) + ' and the acceleration ' + h.sig(a2, 3) + ' m/s².',
            'After, same scale: the ' + N(mh2 * gv) + ' hanging weight accelerates ' + kg(mc2 + mh2) + ' in all, so ' + aS + ' = ' + A(a2) + '.')
        ]
        return {
          explainFigures: sFigs,
          difficulty: 3, skill: 'scale', ordered: true,
          stem: stem + '<p>The ' + (dblH ? 'hanging mass is replaced by one of ' + kg(2 * mh) : obj + ' is replaced by one of ' + kg(2 * mc)) + ', and everything else stays the same. How does the magnitude of the acceleration compare with its value before?</p>',
          correct: { text: fText(f), v: f, why: 'Before: ' + aS + ' = ' + mhS + gS + ' ÷ (' + mcS + ' + ' + mhS + ') = ' + A(a) + '. After: ' + (dblH ? '2' + mhS + gS + ' ÷ (' + mcS + ' + 2' + mhS + ')' : mhS + gS + ' ÷ (2' + mcS + ' + ' + mhS + ')') + ' = ' + A(a * f) + '. Ratio: ' + h.sig(f, 3) + '.' },
          wrong: apart(wr, f, 0.03).map(function (w) { return { text: fText(w.v), v: w.v, why: w.why } }),
          solution: look('The two pictures compare the setups on one scale. ' + (dblH ? 'Doubling the hanging mass doubles the weight that pulls along the string, from ' + N(mh * gv) + ' to ' + N(2 * mh * gv) + ', but the total mass also grows, from ' + kg(Mt) + ' to ' + kg(mc + 2 * mh) + ', so the acceleration grows by less than a factor of 2.' : 'Doubling the ' + obj + ' leaves the pulling weight at ' + N(mh * gv) + ' but raises the total mass from ' + kg(Mt) + ' to ' + kg(2 * mc + mh) + ', so the acceleration gets smaller, but stays more than half as large.')) +
            '<p>' + aS + ' = (net force along the string) ÷ (total mass) = ' + mhS + gS + ' ÷ (' + mcS + ' + ' + mhS + ').</p><p>Before: ' + N(mh * gv) + ' ÷ ' + kg(Mt) + ' = ' + A(a) + '. After: ' + (dblH ? N(2 * mh * gv) + ' ÷ ' + kg(mc + 2 * mh) : N(mh * gv) + ' ÷ ' + kg(2 * mc + mh)) + ' = ' + A(a * f) + '.</p><p>Ratio: ' + A(a * f) + ' ÷ ' + A(a) + ' = ' + h.sig(f, 3) + '. ' + (dblH ? 'The force doubles but the total mass grows too, so the factor is less than 2.' : 'The force is unchanged but the total mass grows by less than a factor of 2, so the factor is more than ½.') + '</p>',
          takeaway: 'Before scaling, write a = (net force) ÷ (total mass) and ask what each change does to the top and the bottom.'
        }
      }

      // Atwood machine
      var m1 = h.step(0.5, 6.0, 0.5), m2 = h.clean(m1 + h.step(0.5, 3.0, 0.5))
      var m1S = h.v('m', '1'), m2S = h.v('m', '2'), M2 = m1 + m2
      var aa = (m2 - m1) * gv / M2, Ta = 2 * m1 * m2 * gv / M2
      var g2 = m2 * gv, PXa = 110, PR = 34, B1Y = 120, B2Y = 178, B1H = 30, B2H = 38, LAc = q1(Math.max(14, 80 * aa / gv))
      var aWhere = 'Two blocks hang from a string over a pulley fixed to the ceiling: ' + kg(m1) + ' on the left and ' + kg(m2) + ' on the right. '
      var atFigs = [
        scene(aWhere + 'On each block: the tension ' + N(Ta) + ' up and its weight down, ' + N(m1 * gv) + ' on the lighter block and ' + N(m2 * gv) + ' on the heavier one. The lighter block accelerates up and the heavier one down, at ' + h.sig(aa, 3) + ' m/s².',
          'The same tension, ' + N(Ta) + ', pulls up on both blocks. It is more than the lighter block’s weight and less than the heavier block’s weight.',
          [{ k: 'ceiling', x1: 50, x2: 170, y: 0 }, { k: 'pulley', x: PXa, y: 44, r: PR, hang: 0 },
            { k: 'rope', pts: [[PXa - PR, 44], [PXa - PR, B1Y - B1H / 2]] }, { k: 'rope', pts: [[PXa + PR, 44], [PXa + PR, B2Y - B2H / 2]] },
            { k: 'block', id: 'b1', x: PXa - PR, y: B1Y, w: 56, h: B1H, label: kg(m1) }, { k: 'block', id: 'b2', x: PXa + PR, y: B2Y, w: 60, h: B2H, label: kg(m2) },
            { k: 'forces', on: 'b1', accel: { dir: 90 }, long: longOf(Ta, g2, 56), list: [fc(LTv(Ta), 90, Ta), fc(LGv(m1 * gv), 270, m1 * gv)] },
            { k: 'forces', on: 'b2', accel: { dir: 270 }, long: 56, list: [fc(LTv(Ta), 90, Ta), fc(LGv(m2 * gv), 270, m2 * gv)] },
            { k: 'arrow', from: [PXa - PR - 70, B1Y + 20], dir: 90, len: LAc, kind: 'acc', label: eq('<i>a</i>', A(aa)) },
            { k: 'arrow', from: [PXa + PR + 70, B2Y - 20], dir: 270, len: LAc, kind: 'acc', label: '<i>a</i>' }]),
        fbd({ body: 'box', name: kg(m1), w: 60, h: B1H, long: longOf(Ta, g2, 96), accel: { dir: 90 },
          alt: 'Free-body diagram of the lighter block: the tension ' + N(Ta) + ' up, longer than its weight ' + N(m1 * gv) + ' down. Acceleration up.',
          caption: 'Lighter block: ' + TS + ' = ' + N(Ta) + ' is more than its ' + N(m1 * gv) + ' weight, so it speeds up upward.',
          forces: [fc(LTv(Ta), 90, Ta), fc(LGv(m1 * gv), 270, m1 * gv)] }),
        fbd({ body: 'box', name: kg(m2), w: 64, h: B2H, long: 96, accel: { dir: 270 },
          alt: 'Free-body diagram of the heavier block, same scale: the tension ' + N(Ta) + ' up, shorter than its weight ' + N(m2 * gv) + ' down. Acceleration down.',
          caption: 'Heavier block, same scale: the same ' + N(Ta) + ' is less than its ' + N(m2 * gv) + ' weight, so it speeds up downward.',
          forces: [fc(LTv(Ta), 90, Ta), fc(LGv(m2 * gv), 270, m2 * gv)] })
      ]
      var atLook = look('In the picture the string pulls up on both blocks with the same tension, ' + N(Ta) + '. It is more than the lighter block’s ' + N(m1 * gv) + ' weight, so that block speeds up upward, and less than the heavier block’s ' + N(m2 * gv) + ' weight, so that block speeds up downward. Along the string, the difference of the weights drives both blocks.')
      var st2 = '<p>Two blocks hang from the ends of a light string that passes over a light, frictionless pulley: ' + m1S + ' = ' + kg(m1) + ' on one side and ' + m2S + ' = ' + kg(m2) + ' on the other. The blocks are released from rest. ' + G + '</p>'
      if (mode === 'aa') {
        return {
          explainFigures: atFigs,
          stem: st2 + '<p>What is the magnitude of the acceleration of each block?</p>',
          correct: { text: A(aa), v: aa, why: 'Along the string, the net force is ' + m2S + gS + ' − ' + m1S + gS + ' = ' + N((m2 - m1) * gv) + ', and it accelerates both blocks: ' + aS + ' = ' + N((m2 - m1) * gv) + ' ÷ ' + kg(M2) + ' = ' + A(aa) + '.' },
          wrong: apart([
            { text: A(gv), v: gv, why: 'This treats the heavier block as falling freely. The string pulls up on it, because the lighter block on the other side holds it back.' },
            { text: A(m2 * gv / M2), v: m2 * gv / M2, why: 'This forgets to subtract the lighter block’s weight, which pulls the other way along the string. The net force is ' + m2S + gS + ' − ' + m1S + gS + '.' },
            { text: A((m2 - m1) * gv / m2), v: (m2 - m1) * gv / m2, why: 'This divides the net force by the heavier block’s mass alone. The net force must accelerate both blocks, so divide by ' + m1S + ' + ' + m2S + '.' },
            { text: A((m2 - m1) * gv / m1), v: (m2 - m1) * gv / m1, why: 'This divides the net force by the lighter block’s mass alone. Both blocks move together, so divide by ' + m1S + ' + ' + m2S + ' = ' + kg(M2) + '.' },
            { text: A(0), v: 0, why: 'This assumes the equal tension on both sides balances the system. The tension is the same on both blocks, but their weights differ, so the system accelerates.' }
          ], aa, 0.015 * aa),
          solution: atLook + '<p>Treat both blocks as one system moving along the string. The heavier weight pulls one way and the lighter weight the other; the tension is internal.</p><p>Net force: (' + kg(m2) + ' − ' + kg(m1) + ') × ' + gStr(gv) + ' ' + MS2 + ' = ' + N((m2 - m1) * gv) + '. Total mass: ' + kg(M2) + '.</p><p>' + aS + ' = ' + N((m2 - m1) * gv) + ' ÷ ' + kg(M2) + ' = ' + A(aa) + '.</p>',
          takeaway: 'In an Atwood machine the net force is the difference of the weights, and it accelerates the sum of the masses.'
        }
      }
      return {
        explainFigures: atFigs,
        stem: st2 + '<p>What is the tension in the string while the blocks move?</p>',
        correct: { text: N(Ta), v: Ta, why: 'First ' + aS + ' = (' + m2S + ' − ' + m1S + ')' + gS + ' ÷ (' + m1S + ' + ' + m2S + ') = ' + A(aa) + '. For the lighter block, ' + TS + ' − ' + m1S + gS + ' = ' + m1S + aS + ', so ' + TS + ' = ' + kg(m1) + ' × (' + gStr(gv) + ' + ' + h.sig(aa, 3) + ') ' + MS2 + ' = ' + N(Ta) + '.' },
        wrong: apart([
          { text: N(m2 * gv), v: m2 * gv, why: 'This sets the tension equal to the heavier block’s weight. That block accelerates downward, so the string must pull up on it with less than its weight.' },
          { text: N(m1 * gv), v: m1 * gv, why: 'This sets the tension equal to the lighter block’s weight. That block accelerates upward, so the string must pull up on it with more than its weight.' },
          { text: N(M2 * gv / 2), v: M2 * gv / 2, why: 'This averages the two weights. The tension does lie between them, but it is 2' + m1S + m2S + gS + ' ÷ (' + m1S + ' + ' + m2S + '), which is a little less than the average.' },
          { text: N(M2 * gv), v: M2 * gv, why: 'This adds the two weights, as if the string held both blocks at once. Each block hangs from its own end, and the tension is less than the heavier block’s weight.' },
          { text: N((m2 - m1) * gv), v: (m2 - m1) * gv, why: 'This uses the net force on the system as the tension. The tension is the pull of the string on each block, which must hold up most of each weight.' },
          { text: N(m1 * aa), v: m1 * aa, why: 'This leaves out the lighter block’s weight. For that block, ' + TS + ' − ' + m1S + gS + ' = ' + m1S + aS + ', so ' + TS + ' = ' + m1S + '(' + gS + ' + ' + aS + ').' }
        ], Ta, 0.015 * Ta),
        solution: atLook + '<p>System: ' + aS + ' = (' + kg(m2) + ' − ' + kg(m1) + ') × ' + gStr(gv) + ' ' + MS2 + ' ÷ ' + kg(M2) + ' = ' + A(aa) + '.</p><p>Lighter block alone (accelerating upward): ' + TS + ' − ' + m1S + gS + ' = ' + m1S + aS + ', so ' + TS + ' = ' + m1S + '(' + gS + ' + ' + aS + ') = ' + N(Ta) + '.</p><p>Check with the heavier block: ' + m2S + '(' + gS + ' − ' + aS + ') = ' + N(m2 * (gv - aa)) + '. The tension lies between the two weights, ' + N(m1 * gv) + ' and ' + N(m2 * gv) + '.</p>',
        takeaway: 'Atwood tension lies between the two weights: more than the lighter one (it speeds up upward), less than the heavier one.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.5  u2-a-n2-elevator: apparent weight in an accelerating elevator (reading from motion, motion from reading).
  Gen.define({
    id: 'u2-a-n2-elevator', topic: '2.5', also: ['1.2'], skill: 'forces', difficulty: 2,
    title: 'Apparent weight on a scale in an accelerating elevator',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), m = h.int(45, 90), W = m * gv
      function N(x) { return h.sig(x, 3) + ' N' }
      function A(x) { return h.sig(x, 3) + ' ' + MS2 }
      var FN = h.v('F', 'N'), mg = h.v('m') + h.v('g'), aS = h.v('a')
      var person = h.pick(['student', 'passenger', 'technician'])
      var base = Art(h.fix(m, 0)) + ' ' + h.fix(m, 0) + ' kg ' + person + ' stands on a bathroom scale (which reads in newtons) in an elevator. '
      // Pictures: the person on the scale inside the elevator, with the scale's push and gravity drawn on the person, and
      // the elevator's velocity and acceleration beside it; then the person's free-body diagram.
      function elevFigs(Rv, aU, vU, aMag, alt, caption) {
        var vy = function (u) { return u ? [228, 120] : [228, 80] }, ay = function (u) { return u ? [268, 120] : [268, 80] }
        var nl = eq(FN, N(Rv)), gl = eq(LG, N(W))
        return [scene(alt, caption, [
          { k: 'ceiling', x1: 80, x2: 130, y: -24 }, { k: 'rope', pts: [[105, -24], [105, 10]] }, { k: 'rect', x: 40, y: 10, w: 130, h: 190, fill: 'none' },
          { k: 'block', x: 105, ground: 200, w: 56, h: 10 }, { k: 'text', x: 140, y: 192, text: 'scale', anchor: 'start', size: 11, muted: true },
          { k: 'person', id: 'p', x: 105, ground: 190, h: 84 },
          { k: 'forces', on: 'p', accel: { dir: aU ? 90 : 270 }, long: 60, list: [fc(nl, 90, Rv), fc(gl, 270, W)] },
          { k: 'arrow', from: vy(vU), dir: vU ? 90 : 270, len: 40, kind: 'vel', label: '<i>v</i>' },
          { k: 'arrow', from: ay(aU), dir: aU ? 90 : 270, len: 40, kind: 'acc', label: eq('<i>a</i>', A(aMag)) }]),
        fbd({ body: 'dot', name: person, long: 96, accel: { dir: aU ? 90 : 270 },
          alt: 'Free-body diagram of the ' + person + ': the scale’s normal force ' + N(Rv) + ' up, ' + (aU ? 'longer' : 'shorter') + ' than gravity ' + N(W) + ' down. Acceleration ' + (aU ? 'up' : 'down') + '.',
          caption: 'The ' + person + ': ' + FN + ' = ' + N(Rv) + ' up and ' + LG + ' = ' + N(W) + ' down. The net force, ' + N(Math.abs(Rv - W)) + ', points ' + (aU ? 'up' : 'down') + ', along ' + aS + '.',
          forces: [fc(nl, 90, Rv), fc(gl, 270, W)] })]
      }

      if (h.chance(0.55)) {
        var upV = h.chance(0.5), speed = h.chance(0.5)
        var vs = h.pick([0, 0, 0.5, 1.0]), Dv = h.step(1.0, 6.0, 0.5), Dt = h.pick([1.5, 2.0, 2.5, 3.0, 4.0])
        var a = Dv / Dt
        if (a < 0.4 || a > 3.0) return null
        var vi = speed ? vs : vs + Dv, vf = speed ? vs + Dv : vs, vb = vs + Dv
        var up = (upV && speed) || (!upV && !speed), sg = up ? 1 : -1, aUp = sg * a
        var dw = upV ? 'upward' : 'downward'
        function sp(v) { return h.fix(v, 1) + ' m/s' }
        var mo
        if (speed && vs === 0) mo = 'The elevator starts from rest and moves ' + dw + ', speeding up steadily to ' + sp(vf) + ' in ' + h.fix(Dt, 1) + ' s.'
        else if (!speed && vs === 0) mo = 'The elevator is moving ' + dw + ' at ' + sp(vi) + ' and slows steadily to a stop in ' + h.fix(Dt, 1) + ' s.'
        else mo = 'The elevator is moving ' + dw + ' and ' + (speed ? 'speeds up' : 'slows down') + ' steadily from ' + sp(vi) + ' to ' + sp(vf) + ' in ' + h.fix(Dt, 1) + ' s.'
        var R = m * (gv + aUp)
        var dirWhy = (speed ? 'Speeding up' : 'Slowing down') + ' while moving ' + dw + ' means the acceleration points ' + (up ? 'up' : 'down')
        var cand = [
          { v: W, why: 'This ignores the acceleration. The scale reads the weight, ' + mg + ' = ' + N(W) + ', only when the acceleration is zero; here it is ' + A(a) + ' ' + (up ? 'upward' : 'downward') + '.' },
          { v: m * (gv - aUp), why: speed ? 'This reverses the direction of the acceleration. ' + dirWhy + ', so the scale must push ' + (up ? 'harder' : 'less hard') + ' than the weight: ' + FN + ' = ' + h.v('m') + '(' + h.v('g') + (up ? ' + ' : ' − ') + aS + ').'
            : 'This takes the acceleration in the direction of the velocity. ' + dirWhy + ', so the reading is ' + (up ? 'more' : 'less') + ' than the weight: ' + FN + ' = ' + h.v('m') + '(' + h.v('g') + (up ? ' + ' : ' − ') + aS + ').' },
          { v: m * (gv + sg * vb), why: 'This uses the speed, ' + sp(vb) + ', in place of the acceleration. The acceleration is the change in speed divided by the time: ' + sp(Dv) + ' ÷ ' + h.fix(Dt, 1) + ' s = ' + A(a) + '.' },
          { v: m * (gv + sg * Dv * Dt), why: 'This multiplies the change in speed by the time (' + sp(Dv) + ' × ' + h.fix(Dt, 1) + ' s) instead of dividing. The acceleration is ' + sp(Dv) + ' ÷ ' + h.fix(Dt, 1) + ' s = ' + A(a) + '.' },
          { v: m * a, why: 'This is only the net force, ' + h.v('m') + aS + '. The scale must also support the weight: ' + FN + ' − ' + mg + ' = ' + (up ? '' : '−') + h.v('m') + aS + ', so ' + FN + ' = ' + h.v('m') + '(' + h.v('g') + (up ? ' + ' : ' − ') + aS + ').' },
        ]
        // Elevators that do not start or end at rest: a common slip is dividing the larger speed (not the change) by the time.
        if (vs > 0) cand.push({ v: m * (gv + sg * vb / Dt), why: (speed ? 'This divides the final speed, ' + sp(vb) + ', by the time, as if the elevator had started from rest.' : 'This divides the starting speed, ' + sp(vb) + ', by the time, as if the elevator had come to a stop.') + ' It ' + (speed ? 'started' : 'ends') + ' at ' + sp(vs) + ', so the acceleration is the change in speed over the time: ' + sp(Dv) + ' ÷ ' + h.fix(Dt, 1) + ' s = ' + A(a) + '.' })
        var eFigs = elevFigs(R, up, upV, a, 'A ' + person + ' standing on a scale inside an elevator that moves ' + dw + ' and ' + (speed ? 'speeds up' : 'slows down') + '. On the ' + person + ': the scale’s normal force ' + N(R) + ' up and gravity ' + N(W) + ' down. Beside the elevator, its velocity points ' + (upV ? 'up' : 'down') + ' and its acceleration, ' + h.sig(a, 3) + ' m/s², points ' + (up ? 'up' : 'down') + '.',
          'The scale reads the push it gives the ' + person + ', ' + N(R) + '. The acceleration points ' + (up ? 'up' : 'down') + ', so that push is ' + (up ? 'more' : 'less') + ' than the ' + N(W) + ' weight.')
        return {
          explainFigures: eFigs,
          stem: '<p>' + base + mo + ' ' + G + '</p><p>What does the scale read during this time?</p>',
          correct: { text: N(R), v: R, why: dirWhy + ', with ' + aS + ' = ' + sp(Dv) + ' ÷ ' + h.fix(Dt, 1) + ' s = ' + A(a) + '. Then ' + FN + ' − ' + mg + ' = ' + (up ? '' : '−') + h.v('m') + aS + ', so ' + FN + ' = ' + h.fix(m, 0) + ' kg × (' + gStr(gv) + (up ? ' + ' : ' − ') + h.sig(a, 3) + ') ' + MS2 + ' = ' + N(R) + '.' },
          wrong: apart(cand.filter(function (w) { return w.v > 0 }), R, 0.015 * R).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }),
          solution: look('In the picture the elevator moves ' + dw + ' and ' + (speed ? 'speeds up' : 'slows down') + ', so its acceleration arrow points ' + (up ? 'up' : 'down') + ', ' + (speed ? 'the same way as' : 'opposite to') + ' the velocity arrow. On the ' + person + ', the scale’s push ' + FN + ' points up and gravity, ' + N(W) + ', points down; the ' + FN + ' arrow is ' + (up ? 'longer' : 'shorter') + ' than the gravity arrow, so the net force points along the acceleration.') +
            '<p>Direction first: ' + dirWhy.charAt(0).toLowerCase() + dirWhy.slice(1) + '. Size: ' + aS + ' = Δ' + h.v('v') + '/Δ' + h.v('t') + ' = ' + sp(Dv) + ' ÷ ' + h.fix(Dt, 1) + ' s = ' + A(a) + '.</p><p>Forces on the ' + person + ': the scale’s normal force ' + FN + ' (up) and gravity ' + mg + ' = ' + N(W) + ' (down). Taking up as positive, ' + FN + ' − ' + mg + ' = ' + h.fix(m, 0) + ' kg × ' + (up ? '' : '(') + h.sig(aUp, 3) + ' ' + MS2 + (up ? '' : ')') + '.</p><p>' + FN + ' = ' + h.fix(m, 0) + ' kg × (' + gStr(gv) + (up ? ' + ' : ' − ') + h.sig(a, 3) + ') ' + MS2 + ' = ' + N(R) + '. The scale reads ' + FN + '.</p>',
          takeaway: 'The scale reads the normal force: more than mg when the acceleration is upward, less when it is downward, whatever the direction of motion.'
        }
      }

      // From a scale reading, decide which motions are possible.
      var aMag = h.step(0.5, 3.0, 0.1), upA = h.chance(0.5)
      var R2 = h.roundSig(m * (gv + (upA ? aMag : -aMag)), 3), a2 = (R2 - W) / m, am = Math.abs(a2)
      if (am < 0.3) return null
      var good = upA ? ['up-speed', 'down-slow'] : ['down-speed', 'up-slow'], bad = upA ? ['up-slow', 'down-speed'] : ['up-speed', 'down-slow']
      var pick = h.shuffle(good), corr = pick[0], other = pick[1]
      function mot(k, mag) {
        var p = k.split('-'), dw2 = p[0] === 'up' ? 'upward' : 'downward'
        if (p[1] === 'const') return 'Moving ' + dw2 + ' at a constant speed'
        return 'Moving ' + dw2 + ' and ' + (p[1] === 'speed' ? 'speeding up' : 'slowing down') + ' at ' + A(mag)
      }
      function accDir(k) { return (k === 'up-speed' || k === 'down-slow') ? 'upward' : 'downward' }
      var cmp = upA ? 'more' : 'less'
      var wrong2 = bad.map(function (k) {
        return { text: mot(k, am), why: mot(k, am).replace('Moving', 'Moving') + ' means an acceleration that points ' + accDir(k) + ', which would make the scale read ' + (upA ? 'less' : 'more') + ' than the weight (' + N(W) + '). A reading of ' + N(R2) + ' is ' + cmp + ' than the weight, so the acceleration must be ' + (upA ? 'upward' : 'downward') + '.' }
      })
      var cdir = h.pick(['up', 'down'])
      wrong2.push({ text: mot(cdir + '-const'), why: 'At constant speed the acceleration is zero, so the scale would read the weight, ' + mg + ' = ' + N(W) + ', not ' + N(R2) + '. The reading depends on the acceleration, not on the direction of motion.' })
      wrong2.push({ text: mot(other, R2 / m), why: 'This kind of motion is possible, but its acceleration was found as the reading divided by the mass, which ignores gravity. The net force is ' + N(R2) + ' − ' + N(W) + ', so ' + aS + ' = ' + A(am) + '.' })
      var cUp = corr.split('-')[0] === 'up', cMot = mot(corr, am)
      var eFigs2 = elevFigs(R2, upA, cUp, am, 'A ' + person + ' standing on a scale inside an elevator. On the ' + person + ': the scale’s normal force ' + N(R2) + ' up and gravity ' + N(W) + ' down. Beside the elevator, one motion that fits: velocity ' + (cUp ? 'up' : 'down') + ' and acceleration ' + h.sig(am, 3) + ' m/s² ' + (upA ? 'up' : 'down') + '.',
        'The scale’s push, ' + N(R2) + ', is ' + cmp + ' than the ' + N(W) + ' weight, so ' + aS + ' points ' + (upA ? 'up' : 'down') + '. ' + cMot + ' fits.')
      return {
        explainFigures: eFigs2,
        stem: '<p>' + base + 'For a few seconds the scale reads a steady ' + N(R2) + '. ' + G + '</p><p>Which of the following could describe the elevator’s motion during those seconds?</p>',
        correct: { text: mot(corr, am), why: 'The weight is ' + N(W) + '. The reading is ' + cmp + ' than that, so the net force and the acceleration point ' + (upA ? 'up' : 'down') + ': ' + aS + ' = |' + N(R2) + ' − ' + N(W) + '| ÷ ' + h.fix(m, 0) + ' kg = ' + A(am) + '. ' + mot(corr, am) + ' has exactly that acceleration.' },
        wrong: wrong2,
        solution: look('In the picture the arrow for the scale’s push on the ' + person + ' (' + N(R2) + ') is ' + (upA ? 'longer' : 'shorter') + ' than the gravity arrow (' + N(W) + '), so the net force and the acceleration point ' + (upA ? 'up' : 'down') + '. The velocity arrow shows one motion with that acceleration: ' + cMot.charAt(0).toLowerCase() + cMot.slice(1) + '.') +
          '<p>Weight: ' + mg + ' = ' + h.fix(m, 0) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(W) + '. The scale reads the normal force, ' + N(R2) + ', which is ' + cmp + ' than the weight.</p><p>Net force: ' + N(R2) + ' − ' + N(W) + ' = ' + N(R2 - W) + ', so the acceleration is ' + A(am) + ' ' + (upA ? 'upward' : 'downward') + '.</p><p>' + (upA ? 'An upward' : 'A downward') + ' acceleration fits two motions: moving ' + (upA ? 'up' : 'down') + ' and speeding up, or moving ' + (upA ? 'down' : 'up') + ' and slowing down. The direction of travel alone does not decide the reading.</p>',
        takeaway: 'A scale reading tells you the direction of the acceleration, not the direction of motion: up-and-speeding-up and down-and-slowing-down feel the same.'
      }
    }
  })
})(typeof window !== 'undefined' ? window : globalThis)
