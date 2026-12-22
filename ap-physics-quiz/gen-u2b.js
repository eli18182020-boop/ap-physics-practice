/* Unit 2 generators, part B (ids u2-g-…, u2-f-…, u2-s-…, u2-c-…): gravitation (scaling between planets, force and
   field at an altitude), friction (static or kinetic, which way friction points), springs (spring constant from lab
   data, stretch when the spring is one force among several) and circular motion (flat curves and turntables,
   vertical circles). */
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
  /** Keeps only distractors with a finite, positive value. */
  function pos(list) { return list.filter(function (w) { return typeof w.v === 'number' && isFinite(w.v) && w.v > 0 }) }
  /** Mass in kg as text: whole numbers of 10 kg or more without decimals, otherwise two significant figures. */
  function kgT(h, m) { return (m >= 10 && m % 1 === 0 ? h.fix(m, 0) : h.sig(m, 2)) + ' kg' }
  function muT(h, m) { return h.fix(m, 2) }
  /** Drops numeric distractors within 3% of the correct value or of a distractor kept earlier, so that no two choices
      differ only in the last digit (for example g sin θ and μ<sub>k</sub>g cos θ at a small angle). */
  function distinct(list, cv) {
    var out = []
    list.forEach(function (w) {
      if (typeof w.v !== 'number') { out.push(w); return }
      function near(a, b) { return Math.abs(a - b) <= 0.03 * Math.max(Math.abs(a), Math.abs(b)) }
      if (near(w.v, cv) && w.v !== 0) return
      if (out.some(function (o) { return typeof o.v === 'number' && near(o.v, w.v) })) return
      out.push(w)
    })
    return out
  }
  /** Gen.define with the near-duplicate filter applied to every numeric question. */
  function define(spec) {
    var mk = spec.make
    spec.make = function (h) { var q = mk(h); if (q && q.correct && typeof q.correct.v === 'number') q.wrong = distinct(q.wrong, q.correct.v); return q }
    Gen.define(spec)
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Explanation figures ("Picture it", drawn by diagrams.js; see docs/DIAGRAMS.md): a scene of what happens, with the
  // forces drawn on the actual object, and a free-body diagram. They are built only from values make() has already
  // computed and never call a random helper (h.int, h.pick, h.step, h.chance, h.shuffle, h.sample), so a saved seed
  // always draws the same pictures.
  var D2R = Math.PI / 180
  var LG = '<i>F</i><sub>g</sub>', LN = '<i>F</i><sub>N</sub>', LT = '<i>T</i>', LFS = '<i>f</i><sub>s</sub>', LFK = '<i>f</i><sub>k</sub>'
  var LSP = '<i>F</i><sub>s</sub>', LPUSH = '<i>F</i><sub>push</sub>', LAC = '<i>a</i><sub>c</sub>', LA = '<i>a</i>', LV = '<i>v</i>'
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
  /** Plain text for an alt text (no markup). */
  function plainT(s) { return String(s).replace(/<[^>]+>/g, '') }
  function scene(alt, caption, items, more) { var f = { type: 'scene', alt: alt, caption: caption, items: items }; if (more) for (var k in more) f[k] = more[k]; return f }
  function fbd(o) { var f = { type: 'fbd' }; for (var k in o) f[k] = o[k]; return f }
  /** Where a ray from the centre (cx, cy) of a w × h box, at deg degrees from +x, leaves the box (screen y down). */
  function exitPt(cx, cy, w, h, deg) {
    var ux = Math.cos(deg * D2R), uy = -Math.sin(deg * D2R)
    var t = Math.min(Math.abs(ux) > 1e-9 ? w / 2 / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-9 ? h / 2 / Math.abs(uy) : 1e9)
    return [q1(cx + ux * t), q1(cy + uy * t)]
  }
  /** The length of an arrow for a force of size `size` when the largest force in its list (size `max`) is drawn L long
      (diagrams.js never draws an arrow shorter than 18). */
  function arrowLen(size, max, L) { return Math.max(18, L * size / max) }
  /** A ramp rising to the right at ang degrees with a slope RL units long, its low corner at (10, 22 + RL sin ang).
      pt(along, off): the point `along` units up the slope from the low corner and `off` units out from the surface.
      items: the incline, plus (for a thin wedge, where the angle label would sit across the sloped edge) the angle label
      written just below the base, past the end of the angle's arc. */
  var THIN = 20
  function ramp(ang, RL, label) {
    var s = Math.sin(ang * D2R), c = Math.cos(ang * D2R), X0 = 10, RY = q1(22 + RL * s), w = q1(RL * c), thin = ang < THIN && label
    var item = { k: 'incline', id: 'r', x: X0, y: RY, w: w, angle: ang, label: thin ? '' : label }, items = [item]
    if (thin) items.push({ k: 'text', x: q1(X0 + Math.min(34, w * 0.22) + 3), y: q1(RY + 11), text: label, anchor: 'start', size: 12 })
    return { s: s, c: c, RL: RL, top: [q1(X0 + RL * c), q1(RY - RL * s)], item: item, items: items,
      pt: function (along, off) { return [q1(X0 + along * c - off * s), q1(RY - along * s - off * c)] } }
  }
  /** Points along a circular arc around (cx, cy) of radius r from angle a0 to a1 (degrees, counterclockwise), for a 'path'
      item: drawn as a path, the arc also keeps labels off it (a 'circle' arc does not). */
  function arcPts(cx, cy, r, a0, a1) {
    var out = [], n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 4))
    for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * D2R; out.push([q1(cx + r * Math.cos(a)), q1(cy - r * Math.sin(a))]) }
    return out
  }
  /** The opening paragraph of a worked solution that walks through the picture. */
  function look(text) { return '<p>' + text + '</p>' }

  // ===============================================================================================================
  // 2.6  u2-g-planet-scale: weight, surface g, or mass and weight on another planet from its mass and radius ratios.
  var MASSR = [0.10, 0.20, 0.30, 0.40, 0.50, 0.60, 0.80, 1.5, 2.0, 3.0, 4.0, 5.0, 6.0, 8.0, 10]
  var RADR = [0.50, 0.60, 0.70, 0.80, 1.2, 1.5, 2.0, 2.5, 3.0]
  var PL_OBJ = [
    { n: 'rover', W: [1500, 9500] }, { n: 'lander', W: [4000, 20000] }, { n: 'drilling rig', W: [800, 5000] },
    { n: 'science instrument', W: [60, 500] }, { n: 'toolkit', W: [40, 250] }
  ]
  var PL_PAIR = [
    { n: 'astronaut', full: 'An astronaut in her spacesuit has', m: [100, 160, 5], her: 'her' },
    { n: 'rover', full: 'A rover has', m: [150, 900, 10], her: 'its' },
    { n: 'lander', full: 'A lander has', m: [400, 1500, 50], her: 'its' }
  ]
  /** u2-g-planet-scale pictures: Earth and the planet drawn to scale, the same object on the ground of each (or, for the
      free-fall question, dropped near each surface) with its forces on one scale, and a free-body diagram.
      o: { aT, bT, b, fT, E, P (Earth and planet values), val(x) (value as text), kind: 'rest' | 'fall', name (short
      name of the object), tag (text written on it), person (an astronaut), fbdOn: 'P' | 'E', what (the object, for alt texts) } */
  function planetFigs(o) {
    var RM = 86, k = Math.max(1, o.b), rE = q1(RM / k), rP = q1(RM * o.b / k), BY = 186, xE = q1(14 + rE), xP = q1(xE + rE + 74 + rP)
    var fig1 = scene('Earth and the planet side by side, drawn to scale with their centers marked. Earth has radius R and mass M. The planet has radius ' + plainT(o.bT) + 'R and mass ' + plainT(o.aT) + 'M.',
      'Drawn to scale. The planet has ' + o.aT + ' times Earth’s mass, and its surface is ' + o.bT + ' times as far from its center.',
      [{ k: 'circle', x: xE, y: q1(BY - rE), r: rE, dash: false, muted: false, center: true },
        { k: 'measure', from: [xE, q1(BY - rE)], to: [q1(xE + rE), q1(BY - rE)] },
        { k: 'text', x: xE, y: BY + 18, text: 'Earth: mass <i>M</i>' },
        { k: 'text', x: xE, y: BY + 34, text: 'radius <i>R</i>', muted: true, size: 11 },
        { k: 'circle', x: xP, y: q1(BY - rP), r: rP, dash: false, muted: false, center: true },
        { k: 'measure', from: [xP, q1(BY - rP)], to: [q1(xP + rP), q1(BY - rP)] },
        { k: 'text', x: xP, y: BY + 18, text: 'planet: mass ' + o.aT + '<i>M</i>' },
        { k: 'text', x: xP, y: BY + 34, text: 'radius ' + o.bT + '<i>R</i>', muted: true, size: 11 }])
    var fall = o.kind === 'fall', big = Math.max(o.E, o.P), L = 66, GY = fall ? 130 : 96, XS = [72, 262], its = [], vals = [o.E, o.P]
    function vt(i) { return i === 0 && o.valE ? o.valE : o.val(vals[i]) }
    ;[0, 1].forEach(function (i) {
      var x = XS[i], id = i ? 'p' : 'e', v = vals[i], lg = q1(L * v / big)
      its.push({ k: 'ground', x1: x - 66, x2: x + 66, y: GY })
      if (fall) {
        var by = GY - 112
        its.push({ k: 'ball', id: id, x: x, y: by, r: 10 })
        its.push({ k: 'forces', on: id, accel: { dir: 270 }, long: lg, list: [fc(LG, 270, v)] })
        its.push({ k: 'arrow', from: [x + 30, q1(by - 4)], dir: 270, len: q1(Math.max(14, 44 * v / big)), kind: 'acc', label: eq(LA, vt(i)) })
      } else {
        if (o.person) its.push({ k: 'person', id: id, x: x, ground: GY, h: 58 })
        else its.push({ k: 'block', id: id, x: x, ground: GY, w: Math.max(52, q1(textW(o.tag) + 14)), h: 30, label: o.tag })
        its.push({ k: 'forces', on: id, accel: 0, long: lg, list: [fc(eq(LN, vt(i)), 90, v), fc(eq(LG, vt(i)), 270, v)] })
      }
      its.push({ k: 'text', x: x, y: fall ? GY + 18 : GY + L + 44, text: i ? 'on the planet' : 'on Earth', muted: true, size: 11 })
    })
    var fig2 = fall
      ? scene('An object dropped near the surface of Earth (left) and of the planet (right), drawn to one scale. The only force on each is gravity, straight down, and each accelerates straight down: ' + plainT(vt(0)) + ' on Earth and ' + plainT(o.val(o.P)) + ' on the planet.',
        'Dropped near each surface: gravity is the only force, so the acceleration is the free-fall acceleration, ' + o.fT + ' times as large on the planet.', its)
      : scene('The ' + o.what + ' at rest on the ground on Earth (left) and on the planet (right), drawn to one scale. On Earth, gravity ' + plainT(o.val(o.E)) + ' down and the normal force ' + plainT(o.val(o.E)) + ' up. On the planet, gravity and the normal force are both ' + plainT(o.val(o.P)) + '.',
        'The same ' + o.name + ' in both places. Only the forces change: on the planet both arrows are ' + o.fT + ' times as long.', its)
    var onP = o.fbdOn === 'P', V = onP ? o.P : o.E, where = onP ? 'on the planet' : 'on Earth'
    var fig3 = fall
      ? fbd({ body: 'ball', w: 30, name: '<i>m</i>', long: 60, accel: { dir: 270, label: eq(LA, o.val(o.P)) },
        alt: 'Free-body diagram of an object falling near the planet’s surface: one arrow, gravity, straight down. Its acceleration is ' + plainT(o.val(o.P)) + ', downward, for any mass.',
        caption: 'Falling on the planet: gravity <i>m</i><i>g</i> is the only force, so <i>a</i> = <i>g</i> = ' + o.val(o.P) + ' for any mass.',
        forces: [fc(eq(LG, '<i>m</i><i>g</i>'), 270, 1)] })
      : fbd({ body: o.person ? 'dot' : 'box', name: o.person ? undefined : o.tag, w: Math.max(56, q1(textW(o.tag) + 14)), h: 34, surface: !o.person, long: 80, accel: 0,
        alt: 'Free-body diagram of the ' + o.what + ' at rest ' + where + ': gravity ' + plainT(o.val(V)) + ' down and the normal force ' + plainT(o.val(V)) + ' up, the same length. The acceleration is zero.',
        caption: (o.person ? 'The astronaut (the dot) ' : 'The ' + o.name + ' ') + 'at rest ' + where + ': ' + LG + ' = ' + o.val(V) + ', and the ground pushes up just as hard.',
        forces: [fc(eq(LN, o.val(V)), 90, V), fc(eq(LG, o.val(V)), 270, V)] })
    return [fig1, fig2, fig3]
  }
  define({
    id: 'u2-g-planet-scale', topic: '2.6', skill: 'scale', difficulty: 2,
    title: 'Weight and surface gravity on another planet from its mass and radius ratios',
    make: function (h) {
      var a = h.pick(MASSR), b = h.pick(RADR), dens = a / (b * b * b), f = a / (b * b)
      if (dens < 0.35 || dens > 2.6 || Math.abs(f - 1) < 0.15) return null
      var aT = h.sig(a, 2), bT = h.sig(b, 2), b2 = b * b, b2T = h.sig(b2, 3), fT = h.sig(f, 3)
      var mode = h.pick(['w', 'w', 'w', 'g', 'g', 'rev', 'rev', 'pair', 'pair'])
      function N(x) { return h.sig(x, 3) + ' N' }
      var intro = h.pick([
        'Astronomers discover a rocky planet whose mass is ' + aT + ' times Earth’s mass and whose radius is ' + bT + ' times Earth’s radius.',
        'Planet X has ' + aT + ' times the mass of Earth and ' + bT + ' times the radius of Earth.',
        'A space agency is planning a mission to an exoplanet with ' + aT + ' times Earth’s mass and ' + bT + ' times Earth’s radius.'
      ])
      var Fg = h.v('F', 'g'), law = Fg + ' = ' + h.v('G') + h.v('M') + h.v('m') + '/' + h.v('R') + '<sup>2</sup>'
      var factorTxt = '(mass ratio) ÷ (radius ratio)<sup>2</sup> = ' + aT + ' ÷ ' + bT + '<sup>2</sup> = ' + aT + ' ÷ ' + b2T + ' = ' + fT
      var take = 'Surface gravity scales as ' + h.v('M') + '/' + h.v('R') + '<sup>2</sup>: multiply by the mass ratio, divide by the square of the radius ratio; the mass of the object never changes.'

      if (mode === 'w' || mode === 'g') {
        var isG = mode === 'g', gv = gOf(h), O = h.pick(PL_OBJ)
        var X = isG ? gv : h.roundSig(h.int(O.W[0], O.W[1]), 3)
        var U = isG ? function (x) { return h.sig(x, 3) + ' ' + MS2 } : N
        var Xt = isG ? gStr(gv) + ' ' + MS2 : N(X), Y = X * f
        var what = isG ? 'the free-fall acceleration' : 'the weight'
        var stem = isG
          ? '<p>' + intro + ' The free-fall acceleration at Earth’s surface is ' + Xt + '.</p><p>What is the free-fall acceleration at the surface of the planet?</p>'
          : '<p>' + intro + ' On Earth, the mission’s ' + O.n + ' weighs ' + Xt + '.</p><p>What will the ' + O.n + ' weigh on the surface of the planet?</p>'
        var wrong = [
          { v: X * a / b, why: 'This divides by the radius ratio, ' + bT + ', without squaring it. Gravity weakens as 1/' + h.v('r') + '<sup>2</sup>, so divide by ' + bT + '<sup>2</sup> = ' + b2T + '.' },
          { v: X * a * b2, why: 'This multiplies by the square of the radius ratio instead of dividing by it. The surface is a distance ' + h.v('R') + ' from the center and gravity goes as 1/' + h.v('R') + '<sup>2</sup>, so ' + b2T + ' belongs in the denominator.' },
          { v: X * a, why: 'This uses only the mass ratio, ' + aT + ', and ignores the radius. A different radius puts the surface at a different distance from the center, so you must also divide by ' + b2T + '.' },
          { v: X / b2, why: 'This allows for the radius but ignores the planet’s mass. Surface gravity is proportional to the planet’s mass, so you must also multiply by ' + aT + '.' },
          { v: X, why: isG ? 'This assumes ' + h.v('g') + ' is the same on every planet. The free-fall acceleration at a surface is ' + h.v('G') + h.v('M') + '/' + h.v('R') + '<sup>2</sup>, which depends on the planet’s mass and radius.'
            : 'This assumes the weight stays the same because the mass does. The mass is unchanged, but weight is the planet’s gravitational pull, which depends on the planet’s mass and radius.' },
          { v: X * b2 / a, why: 'This inverts the factor, comparing Earth with the planet instead of the planet with Earth. The planet’s surface gravity is ' + aT + ' ÷ ' + b2T + ' = ' + fT + ' times Earth’s.' }
        ]
        var tagW = O.n.length > 12 ? O.n.split(' ').pop() : O.n
        var figsW = planetFigs({ aT: aT, bT: bT, b: b, fT: fT, E: X, P: Y, val: U, valE: Xt, kind: isG ? 'fall' : 'rest', name: O.n, tag: tagW, what: O.n, fbdOn: 'P' })
        var lookW = isG
          ? 'In the pictures, the planet is drawn to scale beside Earth: ' + aT + ' times the mass, with its surface ' + bT + ' times as far from its center. An object dropped near either surface feels only gravity, so it falls with the free-fall acceleration; on the planet that arrow is ' + fT + ' times as long as on Earth.'
          : 'In the pictures, the planet is drawn to scale beside Earth: ' + aT + ' times the mass, with its surface ' + bT + ' times as far from its center. The ' + O.n + ' rests on the ground in both places, so the normal force balances gravity, and on the planet both arrows are ' + fT + ' times as long as on Earth.'
        return {
          stem: stem,
          correct: { text: U(Y), v: Y, why: 'At a surface ' + law + ', so ' + what + ' scales by ' + factorTxt + '. ' + cap(what) + ' on the planet is ' + Xt + ' × ' + fT + ' = ' + U(Y) + '.' },
          wrong: wrong.map(function (w) { return { text: U(w.v), v: w.v, why: w.why } }),
          explainFigures: figsW,
          solution: look(lookW) + '<p>' + (isG ? 'The free-fall acceleration at a surface is ' + h.v('g') + ' = ' + h.v('G') + h.v('M') + '/' + h.v('R') + '<sup>2</sup>' : 'Weight is the gravitational force at the surface, ' + law) + ', where ' + h.v('M') + ' and ' + h.v('R') + ' are the planet’s mass and radius. ' +
            (isG ? 'It does not depend on the object that falls.' : 'The ' + O.n + '’s own mass ' + h.v('m') + ' is the same on both worlds.') + '</p><p>Compared with Earth, ' + what + ' changes by ' + factorTxt + '.</p><p>On the planet: ' + Xt + ' × ' + fT + ' = ' + U(Y) + '.</p>',
          takeaway: take
        }
      }

      if (mode === 'rev') {
        var O2 = h.pick(PL_OBJ), Wp = h.roundSig(h.int(O2.W[0], O2.W[1]) * f, 3), WE = Wp / f
        var tagR = O2.n.length > 12 ? O2.n.split(' ').pop() : O2.n
        var figsR = planetFigs({ aT: aT, bT: bT, b: b, fT: fT, E: WE, P: Wp, val: N, kind: 'rest', name: O2.n, tag: tagR, what: O2.n, fbdOn: 'E' })
        return {
          explainFigures: figsR,
          stem: '<p>' + intro + ' On the planet’s surface, a ' + O2.n + ' weighs ' + N(Wp) + '.</p><p>What would the same ' + O2.n + ' weigh on Earth?</p>',
          correct: { text: N(WE), v: WE, why: 'The planet’s surface gravity is ' + factorTxt + ' times Earth’s, so the Earth weight is ' + N(Wp) + ' ÷ ' + fT + ' = ' + N(WE) + '.' },
          wrong: [
            { text: N(Wp * b / a), v: Wp * b / a, why: 'This uses the radius ratio without squaring it. Gravity goes as 1/' + h.v('R') + '<sup>2</sup>, so the planet’s gravity is ' + aT + ' ÷ ' + b2T + ' = ' + fT + ' times Earth’s; divide the planet weight by ' + fT + '.' },
            { text: N(Wp * f), v: Wp * f, why: 'This multiplies by the factor ' + fT + ' instead of dividing. That factor turns an Earth weight into a planet weight; going from the planet back to Earth, divide by it.' },
            { text: N(Wp / a), v: Wp / a, why: 'This divides by the mass ratio only and ignores the radius. Surface gravity also depends on 1/' + h.v('R') + '<sup>2</sup>, so the factor is ' + aT + ' ÷ ' + b2T + ' = ' + fT + '.' },
            { text: N(Wp * b2), v: Wp * b2, why: 'This corrects for the radius only and ignores the planet’s mass. Surface gravity is proportional to the mass too, so the factor is ' + aT + ' ÷ ' + b2T + ' = ' + fT + '.' },
            { text: N(Wp), v: Wp, why: 'This assumes the weight is the same on both worlds because the mass is. Weight is the gravitational pull of the planet, so it changes even though the mass does not.' }
          ],
          solution: look('In the pictures, the planet is drawn to scale beside Earth: ' + aT + ' times the mass, with its surface ' + bT + ' times as far from its center. The ' + O2.n + ' rests on the ground in both places, so the normal force balances gravity; the arrows on the planet are ' + fT + ' times as long as on Earth, so going back to Earth means dividing by ' + fT + '.') +
            '<p>Weight is the gravitational force at the surface, ' + law + '. The ' + O2.n + '’s mass is the same everywhere, so only ' + h.v('M') + '/' + h.v('R') + '<sup>2</sup> changes.</p><p>Planet compared with Earth: ' + factorTxt + '. So (planet weight) = ' + fT + ' × (Earth weight).</p><p>Earth weight = ' + N(Wp) + ' ÷ ' + fT + ' = ' + N(WE) + '.</p>',
          takeaway: take
        }
      }

      // pair: mass and weight on the planet
      var P = h.pick(PL_PAIR), gv2 = gOf(h), m = h.step(P.m[0], P.m[1], P.m[2]), WE2 = m * gv2, Wp2 = WE2 * f
      function MW(mm, ww) { return 'Mass ' + h.sig(mm, 3) + ' kg; weight ' + N(ww) }
      var mTag = h.fix(m, 0) + ' kg'
      var figsP = planetFigs({ aT: aT, bT: bT, b: b, fT: fT, E: WE2, P: Wp2, val: N, kind: 'rest', name: P.n, tag: mTag, person: P.n === 'astronaut', what: (P.n === 'astronaut' ? mTag + ' astronaut' : mTag + ' ' + P.n), fbdOn: 'P' })
      return {
        explainFigures: figsP,
        stem: '<p>' + intro + ' ' + P.full + ' a mass of ' + h.fix(m, 0) + ' kg. ' + 'Use ' + h.v('g') + ' = ' + gStr(gv2) + ' ' + MS2 + ' at Earth’s surface.' + '</p><p>What are the ' + P.n + '’s mass and weight on the surface of the planet?</p>',
        correct: { text: MW(m, Wp2), why: 'Mass does not depend on location, so it stays ' + h.fix(m, 0) + ' kg. The weight scales by ' + factorTxt + ': ' + N(WE2) + ' × ' + fT + ' = ' + N(Wp2) + '.' },
        wrong: [
          { text: MW(m * f, Wp2), why: 'This changes the mass along with the weight. Mass measures how much matter (inertia) the ' + P.n + ' has and is the same everywhere; only the weight, a gravitational force, changes.' },
          { text: MW(m, WE2), why: 'This keeps the Earth weight, ' + h.v('m') + h.v('g') + ' = ' + N(WE2) + '. Weight is the planet’s gravitational pull, which here is ' + fT + ' times as strong as Earth’s.' },
          { text: MW(m, WE2 * a / b), why: 'This divides by the radius ratio, ' + bT + ', without squaring it. Gravity goes as 1/' + h.v('R') + '<sup>2</sup>, so the factor is ' + aT + ' ÷ ' + b2T + ' = ' + fT + '.' },
          { text: MW(m, WE2 * b2 / a), why: 'This inverts the factor, comparing Earth with the planet. The planet’s surface gravity is ' + aT + ' ÷ ' + b2T + ' = ' + fT + ' times Earth’s, so multiply the Earth weight by ' + fT + '.' },
          { text: MW(m * f, WE2), why: 'This applies the gravity factor to the mass and leaves the weight unchanged. It is the other way round: the mass stays ' + h.fix(m, 0) + ' kg and the weight changes by the factor ' + fT + '.' }
        ],
        solution: look('In the pictures, the planet is drawn to scale beside Earth: ' + aT + ' times the mass, with its surface ' + bT + ' times as far from its center. The ' + P.n + ' ' + (P.n === 'astronaut' ? 'stands' : 'rests') + ' on the ground in both places and is ' + mTag + ' in both; only the force arrows change, and on the planet they are ' + fT + ' times as long as on Earth.') +
          '<p>Mass is the amount of matter (inertia), so it is ' + h.fix(m, 0) + ' kg everywhere.</p><p>Weight is the gravitational force ' + law + '. On Earth it is ' + h.v('m') + h.v('g') + ' = ' + h.fix(m, 0) + ' kg × ' + gStr(gv2) + ' ' + MS2 + ' = ' + N(WE2) + '. On the planet it changes by ' + factorTxt + '.</p><p>Weight on the planet = ' + N(WE2) + ' × ' + fT + ' = ' + N(Wp2) + '.</p>',
        takeaway: take
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.6  u2-g-orbit-force: gravitational force on, or field at, a spacecraft at an altitude (r measured from the center).
  var BODIES = [
    { the: 'Earth', M: 5.97e24, Rkm: 6370, low: [300, 2000, 50], high: [8000, 36000, 200], craft: ['satellite', 'weather satellite', 'communications satellite'], station: true },
    { the: 'Mars', M: 6.42e23, Rkm: 3390, low: [200, 1500, 50], high: [4000, 20000, 200], craft: ['orbiter', 'space probe'] },
    { the: 'the Moon', M: 7.35e22, Rkm: 1740, low: [50, 500, 10], high: [2000, 8000, 100], craft: ['lunar orbiter', 'space probe'] }
  ]
  /** u2-g-orbit-force pictures: the planet (or Moon) and the dashed orbit drawn to scale from the center, the craft at the
      top of the orbit with gravity toward the center, and a free-body diagram with that one force.
      o: { the, name, RT, rT, hT, Rkm, rkm, craft, astro, field, mT, Y, U } */
  function orbitFigs(o) {
    var Ro = 186, Rp = q1(Ro * o.Rkm / o.rkm), cx = 200, cy = 206, small = Rp <= 70, top = cy - Ro
    var its = [{ k: 'path', pts: arcPts(cx, cy, Ro, 22, 158), dash: true, muted: true }]
    if (small) its.push({ k: 'circle', x: cx, y: cy, r: Rp, dash: false, muted: false, center: true }, { k: 'text', x: cx, y: q1(cy + Rp + 14), text: o.name + ', ' + eq('<i>R</i>', o.RT), muted: true, size: 11 })
    else its.push({ k: 'path', pts: arcPts(cx, cy, Rp, 18, 162) }, { k: 'circle', x: cx, y: cy, r: 0.1, dash: false, center: true },
      { k: 'text', x: cx + 9, y: cy + 1, text: 'center', anchor: 'start', size: 11, muted: true }, { k: 'text', x: cx, y: cy - 34, text: o.name, muted: true, size: 12 })
    its.push({ k: 'measure', from: [cx, cy], to: [q1(cx + Rp * Math.cos(152 * D2R)), q1(cy - Rp * Math.sin(152 * D2R))], label: small ? undefined : eq('<i>R</i>', o.RT) },
      { k: 'measure', from: [cx, cy], to: [q1(cx + Ro * Math.cos(28 * D2R)), q1(cy - Ro * Math.sin(28 * D2R))], label: '<i>r</i> = <i>R</i> + <i>h</i> = ' + o.rT })
    if (o.astro) its.push({ k: 'rect', x: cx - 22, y: top - 7, w: 44, h: 14, fill: 'none' }, { k: 'ball', id: 'c', x: cx, y: top, r: 4 },
      { k: 'text', x: cx, y: top - 20, text: 'space station, with the astronaut inside', muted: true, size: 11 })
    else its.push({ k: 'block', id: 'c', x: cx, y: top, w: 26, h: 12 }, { k: 'text', x: cx, y: top - 18, text: o.craft, muted: true, size: 11 })
    its.push({ k: 'arrow', from: [cx + 26, top], dir: 0, len: 36, kind: 'vel', label: LV },
      { k: 'forces', on: 'c', accel: { dir: 270 }, long: 46, list: [fc(o.field ? LG : eq(LG, o.U(o.Y)), 270, o.field ? 1 : o.Y)] })
    if (o.field) its.push({ k: 'arrow', from: [cx + 66, top + 30], dir: 270, len: 34, kind: 'acc', label: eq('<i>g</i>', o.U(o.Y)) })
    var who = o.astro ? 'astronaut' : o.craft
    var fig1 = scene(cap(o.the) + ' drawn to scale with its center marked, and the ' + (o.astro ? 'space station with the astronaut' : o.craft) + ' at the top of a dashed circular orbit ' + o.hT + ' above the surface, ' + o.rT + ' from the center. ' +
        (o.field ? 'Gravity on the ' + who + ' and its acceleration, ' + plainT(o.U(o.Y)) + ', point toward the center.' : 'Gravity on the ' + who + ', ' + plainT(o.U(o.Y)) + ', points toward the center.') + (o.astro ? ' Her' : ' Its') + ' velocity points along the orbit.',
      'Drawn to scale: the ' + who + ' is ' + o.hT + ' up, but ' + o.rT + ' from the center of ' + o.the + '. Gravity points toward the center.', its)
    var fig2 = fbd({ body: o.astro ? 'ball' : 'box', name: o.mT, w: o.astro ? 44 : Math.max(62, q1(textW(o.mT) + 14)), h: o.astro ? 44 : 30, long: 70,
      accel: { dir: 270, label: o.field ? '<i>a</i> = <i>g</i> = ' + o.U(o.Y) : LA }, note: 'toward the center of ' + o.the + ': down',
      alt: 'Free-body diagram of the ' + who + ': one arrow, the gravitational pull of ' + o.the + (o.field ? '' : ', ' + plainT(o.U(o.Y))) + ', toward its center. Nothing else pushes or pulls. The acceleration points toward the center' + (o.field ? ' and equals the field, ' + plainT(o.U(o.Y)) : '') + '.',
      caption: o.field ? 'Any object at that altitude: gravity <i>m</i><i>g</i> is the only force, so its acceleration is the field, ' + o.U(o.Y) + ', whatever its mass.'
        : 'The ' + who + ': the only force is gravity, ' + o.U(o.Y) + ', toward the center of ' + o.the + '.' + (o.astro ? ' Nothing holds her up; she and the station fall around Earth together.' : ''),
      forces: [fc(o.field ? eq(LG, '<i>m</i><i>g</i>') : eq(LG, o.U(o.Y)), 270, 1)] })
    return [fig1, fig2]
  }
  define({
    id: 'u2-g-orbit-force', topic: '2.6', skill: 'calc', difficulty: 2,
    title: 'Gravitational force or field at an altitude above a planet (r from the center)',
    make: function (h) {
      var B = h.pick(BODIES), field = h.chance(0.4), high = field || h.chance(0.6), diam = h.chance(0.5)
      var astro = !field && B.station && !high && h.chance(0.45)
      var rng = astro ? [300, 600, 10] : high ? B.high : B.low, hkm = h.step(rng[0], rng[1], rng[2])
      var Gc = 6.67e-11, M = B.M, R = B.Rkm * 1000, hm = hkm * 1000, r = R + hm, rkm = B.Rkm + hkm
      var m = astro ? h.int(55, 100) : h.step(200, 3000, 50), craft = astro ? 'astronaut' : h.pick(B.craft)
      var BodyT = cap(B.the), hT = h.fix(hkm, 0) + ' km', rT = h.fix(rkm, 0) + ' km', rS = h.sig(r, 4, 'sci') + ' m'
      var Gtxt = h.v('G') + ' = 6.67 × 10<sup>−11</sup> N·m<sup>2</sup>/kg<sup>2</sup>'
      var data = BodyT + ' has mass ' + h.sig(M, 3, 'sci') + ' kg and ' + (diam ? 'diameter ' + h.fix(2 * B.Rkm, 0) + ' km' : 'radius ' + h.fix(B.Rkm, 0) + ' km') + '. Use ' + Gtxt + '.'
      var who = astro ? Art(String(m)) + ' ' + m + ' kg astronaut floats inside a space station that orbits Earth at an altitude of ' + hT + '.'
        : Art(h.fix(m, 0)) + ' ' + h.fix(m, 0) + ' kg ' + craft + ' orbits ' + B.the + ' at an altitude of ' + hT + ' above the surface.'
      var pct = 100 * (R / r) * (R / r), pctT = h.sig(pct, 2) + '%'
      var rWhy = 'The distance in Newton’s law of gravitation is measured from the center' + (diam ? ', and the radius is half the diameter, ' + h.fix(B.Rkm, 0) + ' km' : '') + ': ' + h.v('r') + ' = ' + h.v('R') + ' + ' + h.v('h') + ' = ' + h.fix(B.Rkm, 0) + ' km + ' + hT + ' = ' + rT + ' = ' + rS + '.'
      var GM = Gc * M, k = field ? 1 : m
      var U = field ? function (x) { return x === 0 ? '0 ' + MS2 : h.sig(x, 3) + ' ' + MS2 } : function (x) { return x === 0 ? '0 N' : h.sig(x, 3) + ' N' }
      var Y = GM * k / (r * r)
      var noun = field ? 'field' : 'force'
      var wrong = [
        { v: GM * k / (hm * hm), why: 'This uses the altitude, ' + hT + ', as ' + h.v('r') + '. The distance in Newton’s law of gravitation is between centers, so add the radius: ' + h.v('r') + ' = ' + rT + '.' },
        { v: GM * k / (R * R), why: 'This uses the radius alone as ' + h.v('r') + ', which gives the surface value. At an altitude of ' + hT + ' the distance from the center is ' + rT + ', so the ' + noun + ' is weaker.' },
        { v: GM * k / (R * R + hm * hm), why: 'This squares the radius and the altitude separately and adds them. Add the distances first, then square: ' + h.v('r') + '<sup>2</sup> = (' + h.v('R') + ' + ' + h.v('h') + ')<sup>2</sup> = (' + rS + ')<sup>2</sup>.' },
        { v: GM * k / (rkm * rkm), why: 'This leaves ' + h.v('r') + ' in kilometers. With ' + h.v('G') + ' in N·m<sup>2</sup>/kg<sup>2</sup>, distances must be in meters: ' + rT + ' = ' + rS + '.' }
      ]
      if (diam) wrong.push({ v: GM * k / Math.pow(2 * R + hm, 2), why: 'This adds the altitude to the diameter. The distance from the center is the radius plus the altitude: ' + h.fix(B.Rkm, 0) + ' km + ' + hT + ' = ' + rT + '.' })
      if (field) {
        wrong.push({ v: 0, why: 'This assumes there is no gravity out in space. Gravity weakens with distance but never switches off; at this altitude the field is still ' + pctT + ' of its surface value.' })
        wrong.push({ v: GM * m / (r * r), why: 'This multiplies by the ' + craft + '’s mass, which gives the force on it. The field (free-fall acceleration) at a point is the same for any object there: ' + h.v('g') + ' = ' + h.v('G') + h.v('M') + '/' + h.v('r') + '<sup>2</sup>.' })
        wrong.push({ v: Gc * m / (r * r), why: 'This puts the ' + craft + '’s own mass, ' + h.fix(m, 0) + ' kg, in place of the mass of ' + B.the + '. The field at the ' + craft + '’s position is produced by ' + B.the + ', so ' + h.v('M') + ' in ' + h.v('G') + h.v('M') + '/' + h.v('r') + '<sup>2</sup> is ' + h.sig(M, 3, 'sci') + ' kg.' })
      } else {
        wrong.push({ v: 0, why: astro ? 'This assumes she floats because there is no gravity. She and the station are both in free fall around Earth, so nothing has to hold her up; gravity on her is still ' + pctT + ' of its surface value.'
          : 'This assumes there is no gravity in orbit. Gravity at this altitude is still ' + pctT + ' of its surface value; objects in orbit seem weightless because they are in free fall, not because gravity is absent.' })
        wrong.push({ v: GM / (r * r), why: 'This is ' + h.v('G') + h.v('M') + '/' + h.v('r') + '<sup>2</sup>, the gravitational field in N/kg. The force on the ' + craft + ' is that field times ' + (astro ? 'her' : 'its') + ' mass, ' + h.fix(m, 0) + ' kg.' })
      }
      var calc = (field ? h.v('g') + ' = ' + h.v('G') + h.v('M') + '/' + h.v('r') + '<sup>2</sup> = (6.67 × 10<sup>−11</sup>)(' + h.sig(M, 3, 'sci') + ') ÷ (' + rS + ')<sup>2</sup>'
        : h.v('F') + ' = ' + h.v('G') + h.v('M') + h.v('m') + '/' + h.v('r') + '<sup>2</sup> = (6.67 × 10<sup>−11</sup>)(' + h.sig(M, 3, 'sci') + ')(' + h.fix(m, 0) + ') ÷ (' + rS + ')<sup>2</sup>') + ' = ' + U(Y)
      var extra = field ? 'The ' + craft + '’s mass does not matter: every object at that point has the same free-fall acceleration.'
        : astro ? 'She floats because she and the station fall around Earth together, not because gravity is missing.' : 'That is ' + pctT + ' of the force at the surface.'
      var figsO = orbitFigs({ the: B.the, name: B.the === 'the Moon' ? 'Moon' : B.the, RT: h.fix(B.Rkm, 0) + ' km', rT: rT, hT: hT, Rkm: B.Rkm, rkm: rkm, craft: craft, astro: astro, field: field, mT: h.fix(m, 0) + ' kg', Y: Y, U: U })
      var lookO = 'The picture is drawn to scale: the ' + craft + ' is at an altitude of ' + hT + ', so ' + (astro ? 'she' : 'it') + ' is ' + rT + ' from the center of ' + B.the + ', ' + h.sig(r / R, 3) + ' times the radius. ' +
        (field ? 'Any object there falls toward the center with the same acceleration, the field, shown by the acceleration arrow.' : astro ? 'She floats, yet her free-body diagram still has one arrow: gravity, toward Earth’s center.' : 'Its free-body diagram has one arrow: gravity, toward the center.') +
        ' Gravity weakens with the square of the distance from the center, not from the surface.'
      return {
        explainFigures: figsO,
        stem: '<p>' + who + ' ' + data + '</p><p>' + (field ? 'What is the magnitude of the gravitational field (the free-fall acceleration) due to ' + B.the + ' at the ' + craft + '’s altitude?'
          : 'What is the magnitude of the gravitational force that ' + B.the + ' exerts on the ' + craft + '?') + '</p>',
        correct: { text: U(Y), v: Y, why: rWhy + ' Then ' + calc + '.' },
        wrong: wrong.map(function (w) { return { text: U(w.v), v: w.v, why: w.why } }),
        solution: look(lookO) + '<p>' + rWhy + '</p><p>' + calc + '.</p><p>' + extra + '</p>',
        takeaway: field ? 'The field ' + h.v('g') + ' = ' + h.v('G') + h.v('M') + '/' + h.v('r') + '<sup>2</sup> depends on the planet and the distance from its center, not on the object placed there.'
          : 'In Newton’s law of gravitation r is measured from the center: add the altitude to the radius, convert to meters, then square.'
      }
    }
  })

  // ===============================================================================================================
  // Pictures shared by the friction and spring generators.
  /** An object on a ramp rising to the right at o.ang degrees: the scene, with the forces on the object (plus the spring
      tied to a post at the top, or the velocity and acceleration arrows of a sliding object), and a free-body diagram
      with tilted axes and gravity split into dashed parts along and into the surface.
      o: { ang, angT, tag (text on the object), cart, W, N, gl, nl (labels with values), more: [forces besides gravity and
      the normal force: { sym, lab, dir, size }], accel (0 or a direction), motion: 'up' | 'down' (velocity along the
      slope), spring, sceneAlt, sceneCap, fbdAlt, fbdCap } */
  function rampFigs(o) {
    var RL = 236, R = ramp(o.ang, RL, o.angT), BW = Math.max(50, q1(textW(o.tag) + 14)), BH = o.cart ? 24 : 30, at = o.ang > 50 ? 0.62 : o.ang > 40 ? 0.56 : 0.42
    var off = BH / 2 + (o.cart ? 12 : 0), its = R.items.slice(), acc = o.accel === 0 ? 0 : { dir: o.accel }
    if (o.cart) {
      // a cart sits higher, so its gravity arrow (56 units, the largest force) can end just above the base, where its
      // label would sit on the base line: move the cart up the slope until the tip is 28 units clear, when that fits
      var eg = Math.min(BW / 2 / R.s, BH / 2 / R.c), need = (28 + 56 + eg - off * R.c) / (RL * R.s)
      if (need > at && need <= 0.62) at = Math.ceil(need * 100) / 100
    }
    var al = at * RL
    if (o.spring) {
      // the spring runs parallel to the slope from the object's uphill face to a post at the top of the ramp
      var px = R.top[0] + 2, s0 = R.pt(al + BW / 2, off), tEnd = (px - 10 + off * R.s) / R.c, s1 = R.pt(tEnd, off)
      its.push({ k: 'rect', x: px, y: q1(s1[1] - 18), w: 7, h: q1(R.top[1] + 8 - (s1[1] - 18)) }, { k: 'spring', from: s0, to: [px, s1[1]], coils: 7, width: 6 })
    }
    its.push({ k: o.cart ? 'cart' : 'block', id: 'b', on: 'r', at: at, w: BW, h: BH, label: o.tag })
    var list = [fc(LG, 270, o.W), fc(LN, 90 + o.ang, o.N)]
    o.more.forEach(function (m) { list.push(fc(m.sym, m.dir, m.size, o.spring && m.dir === o.ang ? { shift: -(BH / 2 + 5) } : null)) })
    its.push({ k: 'forces', on: 'b', accel: acc, list: list })
    if (o.motion) {
      var down = 180 + o.ang, vd = o.motion === 'up' ? o.ang : down
      var a0 = o.motion === 'up' ? al + 44 : al + 82
      its.push({ k: 'arrow', from: R.pt(a0, off + 44), dir: vd, len: 38, kind: 'vel', label: LV },
        { k: 'arrow', from: R.pt(al + 82, off + 72), dir: o.accel, len: 38, kind: 'acc', label: LA })
    }
    var fl = [fc(o.gl, 270, o.W, { parts: ['<i>m</i><i>g</i> sin ' + o.angT, '<i>m</i><i>g</i> cos ' + o.angT] }), fc(o.nl, 90 + o.ang, o.N)]
    o.more.forEach(function (m) { fl.push(fc(m.lab, m.dir, m.size)) })
    return [scene(o.sceneAlt, o.sceneCap, its),
      // a cart is drawn as a plain box here: its wheels would sit on the gravity arrow and its dashed parts
      fbd({ body: 'box', name: o.tag, w: BW, h: 30, tilt: o.ang, axes: true, long: o.ang < 16 ? 120 : 96, accel: acc, alt: o.fbdAlt, caption: o.fbdCap, forces: fl })]
  }
  /** A worker pushing an object to the right along a level floor (the stick figure's hands where the push lands), the
      forces on the object, and its free-body diagram. o: { tag, P, f, Nf, fsym, val, slides, sceneAlt, sceneCap, fbdAlt, fbdCap } */
  function pushFigs(o) {
    // the push and friction only, as in the reviewed example: the vertical forces balance and are in the free-body diagram
    var GY = 130, ph = 58, bh = ph + 8, bw = Math.max(72, q1(textW(o.tag) + 16)), bx = 200, L = 34, reach = 48
    var left = bx - bw / 2, px = q1(left - 1 - reach), dy = q1(bh / 2 - ph + 3)   // the push arrow runs just under the top of the head
    var its = [{ k: 'ground', x1: q1(px - 30), x2: q1(bx + bw / 2 + 80), y: GY }, { k: 'person', x: px, ground: GY, h: ph, arms: 'right', reach: reach },
      { k: 'block', id: 'o', x: bx, ground: GY, w: bw, h: bh, label: o.tag },
      { k: 'forces', on: 'o', accel: o.slides ? { dir: 0 } : 0, long: L, list: [fc(LPUSH, 0, o.P, { push: true, shift: across(0, 0, dy) }),
        fc(o.fsym, 180, o.f, { shift: across(180, 0, bh / 2 - 5) })] }]
    if (o.slides) its.push({ k: 'arrow', from: [q1(bx + bw / 2 + 16), q1(GY - bh / 2)], dir: 0, len: 38, kind: 'acc', label: LA })
    else its.push({ k: 'text', x: q1(bx + bw / 2 + 12), y: GY - 12, text: 'at rest', anchor: 'start', muted: true, size: 11 })
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.tag, w: bw, h: 40, surface: true, long: 96, accel: o.slides ? { dir: 0 } : 0, alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LPUSH, o.val(o.P)), 0, o.P), fc(eq(o.fsym, o.val(o.f)), 180, o.f), fc(eq(LN, o.val(o.Nf)), 90, o.Nf), fc(eq(LG, o.val(o.Nf)), 270, o.Nf)] })]
  }
  /** An object on level ground pulled to the right by a rope at o.ang degrees above the horizontal while it slides: the scene
      with the rope, the forces on the object, and its free-body diagram with the pull split into dashed parts (drawn again
      on its own, larger, when the parts would be too short to see at the diagram's scale). Returns { figs, split }.
      o: { tag, F, ang, angT, W, Nq, fq, val, FT, sceneAlt, sceneCap } */
  function pullFigs(o) {
    var s = Math.sin(o.ang * D2R), c = Math.cos(o.ang * D2R), GY = 130, bw = Math.max(64, q1(textW(o.tag) + 16)), bh = 34, bx = 96, by = GY - bh / 2
    var E = exitPt(bx, by, bw, bh, o.ang)
    var its = [{ k: 'ground', x1: 0, x2: 330, y: GY }, { k: 'block', id: 'o', x: bx, ground: GY, w: bw, h: bh, label: o.tag },
      { k: 'rope', pts: [E, [q1(E[0] + 150 * c), q1(E[1] - 150 * s)]] }, { k: 'line', pts: [E, [q1(E[0] + 56), E[1]]], dash: true, muted: true },
      { k: 'angle', x: E[0], y: E[1], r: 36, from: 0, to: o.ang, label: o.angT },
      { k: 'forces', on: 'o', accel: { dir: 0 }, list: [fc(LG, 270, o.W), fc(LN, 90, o.Nq), fc('<i>F</i>', o.ang, o.F), fc(LFK, 180, o.fq, { shift: across(180, 0, bh / 2 - 5) })] },
      { k: 'arrow', from: [q1(bx - bw / 2 - 56), q1(GY - bh - 22)], dir: 0, len: 36, kind: 'vel', label: LV }]
    var Lf = Math.min(150, Math.max(96, Math.ceil(24 * o.W / (o.F * s)))), Lpx = Math.max(18, Lf * o.F / o.W), split = Lpx * s >= 22 && Lpx * c >= 22
    var sinT = '<i>F</i> sin ' + o.angT, cosT = '<i>F</i> cos ' + o.angT, Fl = eq('<i>F</i>', o.FT)
    var figs = [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.tag, w: bw, h: 36, surface: true, long: Lf, accel: { dir: 0 },
        alt: 'Free-body diagram of the ' + o.tag + ': gravity ' + plainT(o.val(o.W)) + ' down, the normal force ' + plainT(o.val(o.Nq)) + ' up, the ' + o.FT + ' pull at ' + o.angT + ' above the horizontal' + (split ? ', split into dashed horizontal and vertical parts' : '') + ', and kinetic friction ' + plainT(o.val(o.fq)) + ' backward. The acceleration points forward.',
        caption: 'The vertical part of the pull, ' + sinT + ' = ' + o.val(o.F * s) + ', holds up part of the weight, so ' + LN + ' = ' + o.val(o.Nq) + ' is less than ' + LG + '.',
        forces: [fc(eq(LN, o.val(o.Nq)), 90, o.Nq), fc(eq(LG, o.val(o.W)), 270, o.W), fc(Fl, o.ang, o.F, split ? { parts: [cosT, sinT] } : null), fc(eq(LFK, o.val(o.fq)), 180, o.fq)] })]
    if (!split) {
      // the parts are too short to see at the diagram's scale, so the pull is drawn again on its own, larger
      var ZL = 120, zx = q1(ZL * c), zy = q1(-ZL * s)
      figs.push(scene('The ' + o.FT + ' pull drawn on its own, larger, with dashed parts: ' + plainT(o.val(o.F * c)) + ' forward and ' + plainT(o.val(o.F * s)) + ' up.',
        'The pull alone, drawn larger: ' + cosT + ' = ' + o.val(o.F * c) + ' forward and ' + sinT + ' = ' + o.val(o.F * s) + ' up.',
        [{ k: 'line', pts: [[0, 0], [zx, 0]], dash: true, arrow: true }, { k: 'line', pts: [[0, 0], [0, zy]], dash: true, arrow: true },
          { k: 'arrow', from: [0, 0], to: [zx, zy], kind: 'force', label: Fl },
          { k: 'angle', x: 0, y: 0, r: 26, from: 0, to: o.ang, label: o.angT },
          { k: 'text', x: q1(zx / 2), y: 16, text: cosT + ' = ' + o.val(o.F * c) },
          { k: 'text', x: -8, y: q1(zy / 2), text: sinT + ' = ' + o.val(o.F * s), anchor: 'end' }]))
    }
    return { figs: figs, split: split }
  }

  // ===============================================================================================================
  // 2.7  u2-f-static-kinetic: what friction force acts? Decide first whether static friction holds.
  var PUSH_OBJ = [['crate', 'crate'], ['filing cabinet', 'cabinet'], ['box of books', 'box'], ['wooden chest', 'chest'], ['washing machine', 'machine']]
  var RAMP_OBJ = [['wooden block', 'block', 'a board'], ['box', 'box', 'a ramp'], ['textbook', 'book', 'a hinged board'], ['brick', 'brick', 'a plank']]
  var PULL_OBJ = [['sled loaded with firewood', 'sled', 'level snow'], ['crate', 'crate', 'a level floor'], ['duffel bag', 'bag', 'a level floor'], ['box of tiles', 'box', 'a level floor']]
  define({
    id: 'u2-f-static-kinetic', topic: '2.7', also: ['2.2'], skill: 'forces', difficulty: 2,
    title: 'Friction force: does static friction hold, or is the object sliding?',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), mode = h.pick(['push', 'push', 'push', 'ramp', 'ramp', 'ramp', 'pull', 'pull'])
      var FN = h.v('F', 'N'), muS = h.v('μ', 's'), muK = h.v('μ', 'k'), mgS = h.v('m') + h.v('g'), th = h.v('θ')
      function N(x) { return x === 0 ? '0 N' : h.sig(x, 3) + ' N' }

      if (mode === 'push') {
        var O = h.pick(PUSH_OBJ), obj = O[1], m = h.int(20, 90)
        var us = h.step(0.30, 0.80, 0.05), uk = h.clean(us - h.step(0.05, 0.25, 0.05))
        if (uk < 0.10) return null
        var Nf = m * gv, fsM = us * Nf, fk = uk * Nf, holds = h.chance(0.55), trap = h.chance(0.6), P
        if (holds) {
          P = trap ? h.roundSig(fk + h.step(0.2, 0.8, 0.1) * (fsM - fk), 2) : h.roundSig(h.step(0.3, 0.8, 0.05) * fk, 2)
          if (trap && !(P > fk * 1.03 && P < fsM * 0.97)) return null
          if (!trap && P > fk * 0.95) return null
        } else P = h.roundSig(h.step(1.15, 1.8, 0.05) * fsM, 2)
        var Pt = N(P), mT = h.fix(m, 0) + ' kg'
        function rest(x) { return 'It stays at rest; friction on it is ' + N(x) + '.' }
        function slide(x) { return 'It slides; friction on it is ' + N(x) + '.' }
        var maxTxt = muS + FN + ' = ' + muT(h, us) + ' × ' + N(Nf) + ' = ' + N(fsM)
        var stem = '<p>' + Art(mT) + ' ' + mT + ' ' + O[0] + ' rests on a level floor. The coefficients of friction between the ' + obj + ' and the floor are ' + muS + ' = ' + muT(h, us) + ' and ' + muK + ' = ' + muT(h, uk) + '. A worker pushes horizontally on the ' + obj + ' with a force of ' + Pt + '. ' + G + '</p><p>Which statement correctly describes the motion of the ' + obj + ' and the friction force on it?</p>'
        function pushPics(f, sym, slides) {
          return pushFigs({ tag: obj, P: P, f: f, Nf: Nf, fsym: sym, val: N, slides: slides,
            sceneAlt: 'A worker pushes ' + art(mT) + ' ' + mT + ' ' + O[0] + ' to the right on a level floor, hands on its left side. On the ' + obj + ': the ' + Pt + ' push to the right, ' + (slides ? 'kinetic' : 'static') + ' friction ' + plainT(N(f)) + ' to the left along the floor.' + (slides ? ' It speeds up to the right.' : ' It stays at rest.') + ' The vertical forces balance and are drawn in the free-body diagram.',
            sceneCap: (slides ? 'The push is larger than the most static friction can give, so the ' + obj + ' slides and friction drops to kinetic.' : 'The push is less than the most static friction can give, so the ' + obj + ' stays put and static friction matches the push.') + ' The vertical forces balance and are drawn in the free-body diagram.',
            fbdAlt: 'Free-body diagram of the ' + obj + ': the push ' + Pt + ' to the right, ' + (slides ? 'kinetic' : 'static') + ' friction ' + plainT(N(f)) + ' to the left, the normal force ' + plainT(N(Nf)) + ' up and gravity ' + plainT(N(Nf)) + ' down. ' + (slides ? 'The acceleration points right.' : 'The acceleration is zero.'),
            fbdCap: slides ? 'Sliding: ' + LFK + ' = ' + muK + FN + ' = ' + N(f) + ', shorter than the push, so the net force points right.' : 'At rest: ' + LFS + ' is exactly as long as the push, ' + Pt + ', less than its maximum, ' + N(fsM) + '.' })
        }
        var sol1 = '<p>First decide whether the ' + obj + ' slides. With a horizontal push on a level floor, ' + FN + ' = ' + mgS + ' = ' + N(Nf) + ', so the most static friction can supply is ' + maxTxt + '.</p>'
        if (holds) {
          return {
            stem: stem,
            correct: { text: rest(P), why: 'The most static friction can supply is ' + maxTxt + '. The push, ' + Pt + ', is less than that, so the ' + obj + ' stays at rest, and static friction just balances the push: ' + Pt + '.' },
            wrong: [
              { text: rest(fsM), must: true, why: 'Static friction is not automatically at its maximum. ' + N(fsM) + ' is the most it can supply; here it only needs to cancel the ' + Pt + ' push to keep the ' + obj + ' at rest.' },
              { text: rest(0), why: 'This assumes friction acts only when the ' + obj + ' moves. Something must cancel the ' + Pt + ' push for the ' + obj + ' to stay at rest, and that force is static friction.' },
              { text: rest(fk), why: 'This uses the kinetic coefficient for a ' + obj + ' that is not sliding. Static friction simply matches the push, ' + Pt + '; ' + muK + ' applies only once the surfaces slide.' },
              { text: slide(fk), why: trap ? 'This compares the push with kinetic friction, ' + N(fk) + '. A ' + obj + ' at rest must first overcome maximum static friction, ' + N(fsM) + ', and ' + Pt + ' is less than that, so it never starts to slide.'
                : 'This assumes any push makes the ' + obj + ' slide. The push, ' + Pt + ', is less than the maximum static friction, ' + N(fsM) + ', so static friction holds the ' + obj + ' in place.' }
            ],
            explainFigures: pushPics(P, LFS, false),
            solution: look('In the sketch, the worker’s push points right and static friction from the floor points left, against the way the ' + obj + ' would slide. The ' + obj + ' stays at rest, so the two horizontal arrows are the same length (' + Pt + ' each), and in the free-body diagram the normal force balances gravity (' + N(Nf) + ' each).') +
              sol1 + '<p>The push, ' + Pt + ', is less than ' + N(fsM) + ', so the ' + obj + ' does not move. Static friction is only as large as it needs to be: with zero acceleration it exactly balances the push, so friction = ' + Pt + '.' +
              (trap ? ' (The push is larger than kinetic friction, ' + N(fk) + ', but that does not matter for an object at rest.)' : '') + '</p>',
            takeaway: 'Compare the push with μ<sub>s</sub>' + FN + ' first: if it is smaller, static friction just matches it; if larger, the object slides and friction is μ<sub>k</sub>' + FN + '.'
          }
        }
        return {
          stem: stem,
          correct: { text: slide(fk), why: 'The push, ' + Pt + ', exceeds the maximum static friction, ' + maxTxt + ', so the ' + obj + ' slides. Friction is then kinetic: ' + muK + FN + ' = ' + muT(h, uk) + ' × ' + N(Nf) + ' = ' + N(fk) + '.' },
          wrong: [
            { text: slide(P), must: true, why: 'This assumes friction always equals the push. Once the ' + obj + ' slides, friction is kinetic, ' + N(fk) + ', which is less than the push, so the ' + obj + ' speeds up.' },
            { text: slide(fsM), why: 'This uses the static coefficient for a sliding ' + obj + '. ' + N(fsM) + ' is the most static friction can supply before sliding starts; once it slides, friction is ' + muK + FN + ' = ' + N(fk) + '.' },
            { text: rest(P), why: 'This assumes static friction can grow to match any push. Its maximum is ' + maxTxt + ', and the ' + Pt + ' push is larger, so the ' + obj + ' starts to slide.' },
            { text: rest(fsM), why: 'This takes static friction at its maximum, ' + N(fsM) + ', and concludes that it holds. But the push, ' + Pt + ', is larger than that maximum, so the ' + obj + ' slides.' },
            { text: slide(P - fk), why: 'This is the net force on the ' + obj + ', ' + Pt + ' − ' + N(fk) + ', not the friction force. Friction on a sliding ' + obj + ' is ' + muK + FN + ' = ' + N(fk) + '.' }
          ],
          explainFigures: pushPics(fk, LFK, true),
          solution: look('In the sketch, the worker’s push (' + Pt + ') points right and kinetic friction (' + N(fk) + ') points left, against the sliding; in the free-body diagram the normal force balances gravity (' + N(Nf) + ' each). The push arrow is longer than the friction arrow, so the net force and the acceleration point right.') +
            sol1 + '<p>The push, ' + Pt + ', is larger than ' + N(fsM) + ', so the ' + obj + ' slides. Friction on a sliding object is kinetic: ' + muK + FN + ' = ' + muT(h, uk) + ' × ' + N(Nf) + ' = ' + N(fk) + '. It is less than the push, so the ' + obj + ' speeds up.</p>',
          takeaway: 'Compare the push with μ<sub>s</sub>' + FN + ' first: if it is smaller, static friction just matches it; if larger, the object slides and friction is μ<sub>k</sub>' + FN + '.'
        }
      }

      if (mode === 'ramp') {
        var R = h.pick(RAMP_OBJ), ob = R[1], mr = h.step(0.5, 8.0, 0.5), hold = h.chance(0.5), ang, us2, uk2, t, tries
        // Draw the angle and coefficients until static friction clearly holds (or clearly fails), instead of
        // rejecting the whole question: rejection made this mode rare.
        for (tries = 0; tries < 40; tries++) {
          ang = h.int(10, 40); us2 = h.step(0.30, 0.90, 0.05); uk2 = h.clean(us2 - h.step(0.10, 0.30, 0.05)); t = Math.tan(rad(ang))
          if (uk2 >= 0.10 && (hold ? t > uk2 + 0.04 && t < us2 - 0.04 : t > us2 + 0.05)) break
        }
        if (tries === 40) return null
        var s = Math.sin(rad(ang)), c = Math.cos(rad(ang)), Wr = mr * gv
        var tT = h.fix(t, 2), mrT = kgT(h, mr)
        var stemR = '<p>' + Art(mrT) + ' ' + mrT + ' ' + R[0] + ' is placed at rest on ' + R[2] + ' tilted at ' + deg(h, ang) + ' to the horizontal and then let go. The coefficients of friction between the ' + ob + ' and the surface are ' + muS + ' = ' + muT(h, us2) + ' and ' + muK + ' = ' + muT(h, uk2) + '. ' + G + '</p><p>What is the magnitude of the friction force on the ' + ob + '?</p>'
        var decide = 'Static friction can hold the ' + ob + ' only if ' + mgS + ' sin ' + th + ' ≤ ' + muS + mgS + ' cos ' + th + ', that is, if tan ' + th + ' ≤ ' + muS + '. Here tan ' + deg(h, ang) + ' = ' + tT + ' and ' + muS + ' = ' + muT(h, us2) + ', so '
        function rampPics(f, slides) {
          var fsym = slides ? LFK : LFS
          return rampFigs({ ang: ang, angT: deg(h, ang), tag: ob, W: Wr, N: Wr * c, gl: eq(LG, N(Wr)), nl: eq(LN, N(Wr * c)), accel: slides ? 180 + ang : 0, motion: slides ? 'down' : null,
            more: [{ sym: fsym, lab: eq(fsym, N(f)), dir: ang, size: f }],
            sceneAlt: Art(mrT) + ' ' + mrT + ' ' + R[0] + ' on ' + R[2] + ' tilted at ' + deg(h, ang) + '. On it: gravity straight down, the normal force perpendicular to the surface, and ' + (slides ? 'kinetic' : 'static') + ' friction up the slope.' + (slides ? ' It slides down, with its velocity and acceleration down the slope.' : ' It stays at rest.'),
            sceneCap: slides ? 'tan ' + th + ' is larger than ' + muS + ', so the ' + ob + ' slides down; friction points up the slope, against the sliding.' : 'tan ' + th + ' is less than ' + muS + ', so static friction holds the ' + ob + ' still. It points up the slope, against the way the ' + ob + ' would slide.',
            fbdAlt: 'Free-body diagram of the ' + ob + ' with axes along and perpendicular to the surface: gravity ' + plainT(N(Wr)) + ' straight down, split into dashed parts mg sin ' + deg(h, ang) + ' down the slope and mg cos ' + deg(h, ang) + ' into the surface; the normal force ' + plainT(N(Wr * c)) + '; and ' + (slides ? 'kinetic' : 'static') + ' friction ' + plainT(N(f)) + ' up the slope. ' + (slides ? 'The acceleration points down the slope.' : 'The acceleration is zero.'),
            fbdCap: slides ? 'Tilted axes: ' + LFK + ' = ' + N(f) + ' is shorter than the dashed ' + mgS + ' sin ' + th + ' = ' + N(Wr * s) + ', so the net force points down the slope.' : 'Tilted axes: ' + LFS + ' = ' + N(f) + ' balances the dashed ' + mgS + ' sin ' + th + ', and ' + LN + ' balances ' + mgS + ' cos ' + th + '.' })
        }
        var take2 = 'On a ramp compare tan θ with μ<sub>s</sub>: if tan θ ≤ μ<sub>s</sub>, static friction equals ' + mgS + ' sin θ; otherwise the object slides and friction is μ<sub>k</sub>' + mgS + ' cos θ.'
        if (hold) {
          var fh = Wr * s
          return {
            stem: stemR,
            correct: { text: N(fh), v: fh, why: 'tan ' + th + ' = ' + tT + ' is less than ' + muS + ' = ' + muT(h, us2) + ', so the ' + ob + ' stays put. Static friction then balances the component of gravity along the surface: ' + mgS + ' sin ' + th + ' = ' + N(Wr) + ' × sin ' + deg(h, ang) + ' = ' + N(fh) + '.' },
            wrong: pos([
              { v: us2 * Wr * c, why: 'This is the maximum static friction, ' + muS + mgS + ' cos ' + th + '. Static friction supplies only what is needed to hold the ' + ob + ': ' + mgS + ' sin ' + th + '.' },
              { v: Wr * c, why: 'This uses cos ' + th + ' for the component of gravity along the surface. With ' + th + ' measured from the horizontal, the along-slope component is ' + mgS + ' sin ' + th + '; ' + mgS + ' cos ' + th + ' presses into the surface.' },
              { v: uk2 * Wr * c, why: 'This uses kinetic friction, but the ' + ob + ' does not slide: tan ' + th + ' = ' + tT + ' is less than ' + muS + ' = ' + muT(h, us2) + ', so static friction holds it and equals ' + mgS + ' sin ' + th + '.' },
              { v: Wr * s - uk2 * Wr * c, why: 'This is the net force a sliding ' + ob + ' would have. The ' + ob + ' stays at rest (tan ' + th + ' &lt; ' + muS + '), so friction exactly cancels ' + mgS + ' sin ' + th + ' and the net force is zero.' }
            ]).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }).concat([
              { text: N(0), v: 0, why: 'This assumes friction needs a push or motion to act. Gravity’s component along the surface, ' + mgS + ' sin ' + th + ' = ' + N(fh) + ', pulls the ' + ob + ' downhill, so static friction must act uphill to hold it.' }
            ]),
            explainFigures: rampPics(fh, false),
            solution: look('In the free-body diagram the axes are tilted to match the surface, and gravity (' + N(Wr) + ') is split into dashed parts. Static friction points up the slope, against the way the ' + ob + ' would slide, and it is exactly as long as the dashed ' + mgS + ' sin ' + th + ' part, ' + N(fh) + ', so the ' + ob + ' stays at rest.') +
              '<p>' + decide + 'static friction holds and the ' + ob + ' stays at rest.</p><p>With no acceleration, friction balances the along-slope component of gravity: ' + h.v('f') + ' = ' + mgS + ' sin ' + th + ' = ' + mrT + ' × ' + gStr(gv) + ' ' + MS2 + ' × sin ' + deg(h, ang) + ' = ' + N(fh) + '. This is less than the maximum, ' + muS + mgS + ' cos ' + th + ' = ' + N(us2 * Wr * c) + '.</p>',
            takeaway: take2
          }
        }
        var fs = uk2 * Wr * c
        return {
          stem: stemR,
          correct: { text: N(fs), v: fs, why: 'tan ' + th + ' = ' + tT + ' exceeds ' + muS + ' = ' + muT(h, us2) + ', so the ' + ob + ' slides and friction is kinetic: ' + muK + mgS + ' cos ' + th + ' = ' + muT(h, uk2) + ' × ' + N(Wr) + ' × cos ' + deg(h, ang) + ' = ' + N(fs) + '.' },
          wrong: pos([
            { v: Wr * s, why: 'This assumes friction balances the component of gravity along the slope, as it would if the ' + ob + ' stayed put. But tan ' + th + ' = ' + tT + ' exceeds ' + muS + ' = ' + muT(h, us2) + ', so the ' + ob + ' slides and friction is kinetic.' },
            { v: us2 * Wr * c, why: 'This uses the static coefficient. The ' + ob + ' slides (tan ' + th + ' &gt; ' + muS + '), so friction is kinetic: ' + muK + mgS + ' cos ' + th + '.' },
            { v: uk2 * Wr, why: 'This takes the normal force to be ' + mgS + '. On a slope the normal force balances only the perpendicular component of gravity: ' + mgS + ' cos ' + th + ' = ' + N(Wr * c) + '.' },
            { v: uk2 * Wr * s, why: 'This uses ' + mgS + ' sin ' + th + ' as the normal force. The normal force balances the component of gravity perpendicular to the surface, ' + mgS + ' cos ' + th + '.' },
            { v: uk2 * mr * c, why: 'This uses the mass, ' + mrT + ', in place of the weight in the normal force. The normal force is ' + mgS + ' cos ' + th + ' = ' + N(Wr * c) + ', so friction is ' + muT(h, uk2) + ' × ' + N(Wr * c) + '.' },
            { v: Wr * s - fs, why: 'This is the net force along the slope, ' + mgS + ' sin ' + th + ' − ' + muK + mgS + ' cos ' + th + ', not the friction force. Friction on the sliding ' + ob + ' is ' + muK + mgS + ' cos ' + th + '.' }
          ]).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }),
          explainFigures: rampPics(fs, true),
          solution: look('In the free-body diagram the axes are tilted to match the surface, and gravity (' + N(Wr) + ') is split into dashed parts. The ' + ob + ' slides down, so kinetic friction (' + N(fs) + ') points up the slope; it is shorter than the dashed ' + mgS + ' sin ' + th + ' part, so the net force and the acceleration point down the slope.') +
            '<p>' + decide + 'static friction cannot hold the ' + ob + ', and it slides down.</p><p>Friction on a sliding object is kinetic, and the normal force on a slope is ' + mgS + ' cos ' + th + ': ' + h.v('f') + ' = ' + muK + mgS + ' cos ' + th + ' = ' + muT(h, uk2) + ' × ' + mrT + ' × ' + gStr(gv) + ' ' + MS2 + ' × cos ' + deg(h, ang) + ' = ' + N(fs) + '.</p>',
          takeaway: take2
        }
      }

      // pull: object dragged by a rope angled upward, sliding; kinetic friction with a reduced normal force
      var Q = h.pick(PULL_OBJ), oq = Q[1], mq = h.int(10, 50), aq = h.int(15, 40)
      var uk3 = h.step(0.10, 0.50, 0.05), us3 = h.clean(uk3 + h.step(0.05, 0.20, 0.05))
      var sq = Math.sin(rad(aq)), cq = Math.cos(rad(aq)), Wq = mq * gv
      var Fmin = us3 * Wq / (cq + us3 * sq), F = h.roundSig(h.step(1.15, 1.8, 0.05) * Fmin, 2)
      if (F > 0.85 * Wq) return null
      var Nq = Wq - F * sq, fq = uk3 * Nq, FT = h.sig(F, 2) + ' N', Fy = F * sq
      var PL = pullFigs({ tag: oq, F: F, ang: aq, angT: deg(h, aq), W: Wq, Nq: Nq, fq: fq, val: N, FT: FT,
        sceneAlt: Art(h.fix(mq, 0)) + ' ' + h.fix(mq, 0) + ' kg ' + Q[0] + ' pulled to the right by a rope at ' + deg(h, aq) + ' above the horizontal. On it: gravity down, the normal force up (shorter than gravity), the ' + FT + ' pull along the rope, and kinetic friction backward. It slides to the right.',
        sceneCap: 'The rope pulls up and forward, so it holds up part of the ' + oq + '’s weight. Friction points backward, against the sliding.' })
      return {
        explainFigures: PL.figs,
        stem: '<p>' + Art(h.fix(mq, 0)) + ' ' + h.fix(mq, 0) + ' kg ' + Q[0] + ' is pulled across ' + Q[2] + ' by a rope that pulls with a force of ' + FT + ' at ' + deg(h, aq) + ' above the horizontal. The ' + oq + ' slides along the ' + (oq === 'sled' ? 'snow' : 'floor') + '. The coefficients of friction are ' + muS + ' = ' + muT(h, us3) + ' and ' + muK + ' = ' + muT(h, uk3) + '. ' + G + '</p><p>What is the magnitude of the friction force on the ' + oq + '?</p>',
        correct: { text: N(fq), v: fq, why: 'The rope’s upward component, ' + h.v('F') + ' sin ' + th + ' = ' + N(Fy) + ', carries part of the weight, so ' + FN + ' = ' + mgS + ' − ' + h.v('F') + ' sin ' + th + ' = ' + N(Wq) + ' − ' + N(Fy) + ' = ' + N(Nq) + '. The ' + oq + ' slides, so ' + h.v('f') + ' = ' + muK + FN + ' = ' + N(fq) + '.' },
        wrong: pos([
          { v: uk3 * Wq, why: 'This takes the normal force to be ' + mgS + ' = ' + N(Wq) + '. The rope pulls partly upward, lifting ' + N(Fy) + ' of the weight, so ' + FN + ' = ' + mgS + ' − ' + h.v('F') + ' sin ' + th + ' = ' + N(Nq) + '.' },
          { v: uk3 * (Wq + Fy), why: 'This adds the rope’s vertical component to the weight. The rope pulls upward, so it reduces the normal force: ' + FN + ' = ' + mgS + ' − ' + h.v('F') + ' sin ' + th + '.' },
          { v: us3 * Nq, why: 'This uses the static coefficient. The ' + oq + ' is sliding, so friction is kinetic: ' + muK + FN + ' with ' + muK + ' = ' + muT(h, uk3) + '.' },
          { v: uk3 * (Wq - F * cq), why: 'This uses ' + h.v('F') + ' cos ' + th + ' as the vertical component. With ' + th + ' measured from the horizontal, the vertical component of the pull is ' + h.v('F') + ' sin ' + th + ' = ' + N(Fy) + '.' },
          { v: uk3 * (Wq - F), why: 'This subtracts the whole ' + FT + ' pull, as if the rope were vertical. Only its vertical component, ' + h.v('F') + ' sin ' + th + ' = ' + N(Fy) + ', reduces the normal force.' },
          { v: F * cq, why: 'This assumes friction balances the horizontal pull, ' + h.v('F') + ' cos ' + th + '. That holds only at constant velocity, which is not given. Kinetic friction is ' + muK + FN + ', whatever the pull.' },
          { v: F * cq - fq, why: 'This is the net horizontal force, ' + h.v('F') + ' cos ' + th + ' − ' + muK + FN + ' = ' + N(F * cq) + ' − ' + N(fq) + ', not the friction force. Friction on the sliding ' + oq + ' is ' + muK + FN + ' = ' + N(fq) + '.' }
        ]).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }),
        solution: look('In the free-body diagram, the rope’s ' + FT + ' pull points up and forward at ' + deg(h, aq) + '. Its vertical part, ' + h.v('F') + ' sin ' + th + ' = ' + N(Fy) + (PL.split ? ' (dashed)' : ' (dashed in the larger drawing of the pull alone)') + ', holds up part of the weight, so the ' + FN + ' arrow is shorter than the ' + LG + ' arrow by that much. Kinetic friction points backward, against the sliding.') +
          '<p>Vertical forces on the ' + oq + ': gravity ' + mgS + ' = ' + N(Wq) + ' down, the rope’s vertical component ' + h.v('F') + ' sin ' + th + ' = ' + FT + ' × sin ' + deg(h, aq) + ' = ' + N(Fy) + ' up, and the normal force up. There is no vertical acceleration, so ' + FN + ' = ' + N(Wq) + ' − ' + N(Fy) + ' = ' + N(Nq) + '.</p><p>The ' + oq + ' slides, so friction is kinetic: ' + h.v('f') + ' = ' + muK + FN + ' = ' + muT(h, uk3) + ' × ' + N(Nq) + ' = ' + N(fq) + '.</p>',
        takeaway: 'A pull angled upward lifts part of the weight, so ' + FN + ' = ' + mgS + ' − ' + h.v('F') + ' sin θ, and kinetic friction μ<sub>k</sub>' + FN + ' is less than μ<sub>k</sub>' + mgS + '.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.7  u2-f-direction: which way does friction point? Sliding up or down a ramp, or static friction on a truck bed.
  /** Cargo riding on the floor of a vehicle that moves forward (to the right) while it speeds up or slows down: the vehicle,
      the forces on the cargo, its velocity and acceleration, and the cargo's free-body diagram.
      o: { vname, cab, v, tag, W, f, fwd, val, sceneAlt, sceneCap, fbdAlt, fbdCap } */
  function truckFigs(o) {
    var GY = 150, cx = 170, cw = 240, ch = 22, top = GY - 12 - ch, cL = cx - cw / 2, cR = cx + cw / 2
    var bw = Math.max(48, q1(textW(o.tag) + 14)), bh = 30, bx = cx - 56, fd = o.fwd ? 0 : 180
    var its = [{ k: 'ground', x1: cL - 20, x2: cR + 30, y: GY }]
    if (o.cab) its.push({ k: 'rect', x: cR - 50, y: top - 40, w: 50, h: 40 })
    its.push({ k: 'cart', id: 'v', x: cx, ground: GY, w: cw, h: ch, label: o.vname },
      { k: 'block', id: 'c', x: bx, ground: top, w: bw, h: bh, label: o.tag },
      { k: 'forces', on: 'c', accel: { dir: fd }, list: [fc(LN, 90, o.W), fc(LG, 270, o.W), fc(LFS, fd, o.f, { shift: across(fd, 0, bh / 2 - 5) })] },
      { k: 'arrow', from: [cR - 96, top - 80], dir: 0, len: 40, kind: 'vel', label: LV },
      { k: 'arrow', from: [o.fwd ? cR - 96 : cR - 56, top - 56], dir: fd, len: 40, kind: 'acc', label: LA },
      { k: 'text', x: cL, y: GY + 22, text: 'back', anchor: 'start', muted: true, size: 11 },
      { k: 'text', x: cR, y: GY + 22, text: 'front', anchor: 'end', muted: true, size: 11 })
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.tag, w: bw, h: 36, surface: true, long: 96, accel: { dir: fd }, note: 'front of the ' + o.v + ': to the right', alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LN, o.val(o.W)), 90, o.W), fc(eq(LG, o.val(o.W)), 270, o.W), fc(eq(LFS, o.val(o.f)), fd, o.f)] })]
  }
  var UP_OBJ = [['box', 'box', 'a loading ramp', 'A worker gives'], ['block', 'block', 'a wooden ramp', 'A student gives'], ['suitcase', 'suitcase', 'a ramp', 'A traveler gives']]
  var DOWN_OBJ = [['block', 'block', 'a wooden ramp'], ['crate', 'crate', 'a metal ramp'], ['box', 'box', 'a loading ramp'], ['toy sled', 'sled', 'a snowy slope']]
  var TRUCKS = [
    { veh: 'pickup truck', v: 'truck', place: 'bed of a pickup truck', item: 'crate', m: [20, 80, 1] },
    { veh: 'flatbed truck', v: 'truck', place: 'back of a flatbed truck', item: 'wooden pallet of bricks', short: 'pallet', m: [100, 400, 10] },
    { veh: 'delivery van', v: 'van', place: 'floor of a delivery van', item: 'box of groceries', short: 'box', m: [5, 25, 1] },
    { veh: 'train car', v: 'train', place: 'floor of a train car', item: 'suitcase', m: [10, 30, 1] }
  ]
  define({
    id: 'u2-f-direction', topic: '2.7', also: ['2.5'], skill: 'setup', difficulty: 2,
    title: 'Which way does friction point? Sliding up or down a ramp, or riding on an accelerating truck',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), mode = h.pick(['up', 'up', 'down', 'down', 'truck', 'truck'])
      var muS = h.v('μ', 's'), muK = h.v('μ', 'k'), th = h.v('θ'), gS = h.v('g'), mgS = h.v('m') + h.v('g')
      function A(x) { return h.sig(x, 3) + ' ' + MS2 }
      function N(x) { return x === 0 ? '0 N' : h.sig(x, 3) + ' N' }

      if (mode === 'up' || mode === 'down') {
        var up = mode === 'up', O = up ? h.pick(UP_OBJ) : h.pick(DOWN_OBJ), ob = O[1], m = h.step(0.5, 5.0, 0.5)
        var ang = up ? h.int(12, 40) : h.int(25, 60)
        if (!up && ang >= 42 && ang <= 48) return null
        var uk = h.step(0.10, 0.50, 0.05), us = h.clean(uk + h.step(0.05, 0.20, 0.05))
        var s = Math.sin(rad(ang)), c = Math.cos(rad(ang))
        if (!up && !(Math.tan(rad(ang)) > us + 0.05)) return null
        var mT = kgT(h, m), aT = deg(h, ang), gT = gStr(gv)
        var Y = up ? gv * (s + uk * c) : gv * (s - uk * c)
        var form = gS + '(sin ' + th + (up ? ' + ' : ' − ') + muK + ' cos ' + th + ')'
        var num = gT + ' ' + MS2 + ' × (sin ' + aT + (up ? ' + ' : ' − ') + muT(h, uk) + ' × cos ' + aT + ')'
        var ctx = ' The coefficients of friction between the ' + ob + ' and the ' + (ob === 'sled' ? 'snow' : 'ramp') + ' are ' + muS + ' = ' + muT(h, us) + ' and ' + muK + ' = ' + muT(h, uk) + '. ' + G + '</p>'
        var stem = up
          ? '<p>' + O[3] + ' ' + art(mT) + ' ' + mT + ' ' + O[0] + ' a quick shove up ' + O[2] + ' inclined at ' + aT + ' to the horizontal.' + ctx + '<p>After the shove, while the ' + ob + ' is still sliding up the ramp, what is the magnitude of its acceleration?</p>'
          : '<p>' + Art(mT) + ' ' + mT + ' ' + O[0] + ' is released from rest on ' + O[2] + ' inclined at ' + aT + ' to the horizontal, and it slides down.' + ctx + '<p>What is the magnitude of the ' + ob + '’s acceleration as it slides down?</p>'
        var wrong = up ? [
          { v: gv * (s - uk * c), why: 'This points friction up the ramp. Friction opposes the sliding, and the ' + ob + ' slides up, so friction points down the ramp and adds to the pull of gravity.' },
          { v: gv * s, why: 'This leaves out friction. While the ' + ob + ' slides, kinetic friction ' + muK + mgS + ' cos ' + th + ' also acts down the ramp, so the ' + ob + ' slows faster than ' + gS + ' sin ' + th + '.' },
          { v: uk * gv * c, why: 'This includes friction but leaves out the component of gravity along the ramp, ' + gS + ' sin ' + th + ', which also points down the ramp while the ' + ob + ' moves up.' },
          { v: gv * (s + us * c), why: 'This uses the static coefficient. The ' + ob + ' is sliding over the ramp, so friction is kinetic: ' + muK + mgS + ' cos ' + th + ' with ' + muK + ' = ' + muT(h, uk) + '.' },
          { v: gv * (s + uk), why: 'This takes the normal force to be ' + mgS + '. On a ramp the normal force balances only the perpendicular part of gravity, ' + mgS + ' cos ' + th + ', so friction is ' + muK + mgS + ' cos ' + th + '.' },
          { v: gv * (c + uk * s), why: 'This swaps sine and cosine. With ' + th + ' measured from the horizontal, gravity’s component along the ramp is ' + mgS + ' sin ' + th + ' and the normal force is ' + mgS + ' cos ' + th + '.' }
        ] : [
          { v: gv * (s + uk * c), why: 'This points friction down the ramp, along the motion. Kinetic friction opposes the sliding, so it points up the ramp and subtracts from ' + gS + ' sin ' + th + '.' },
          { v: gv * s, why: 'This leaves out friction. Kinetic friction ' + muK + mgS + ' cos ' + th + ' acts up the ramp on the sliding ' + ob + ', so its acceleration is less than ' + gS + ' sin ' + th + '.' },
          { v: gv * (s - us * c), why: 'This uses the static coefficient. Once the ' + ob + ' slides, friction is kinetic: ' + muK + mgS + ' cos ' + th + ' with ' + muK + ' = ' + muT(h, uk) + '.' },
          { v: gv * (s - uk), why: 'This takes the normal force to be ' + mgS + '. On a ramp the normal force is ' + mgS + ' cos ' + th + ', so friction is ' + muK + mgS + ' cos ' + th + '.' },
          { v: gv * (c - uk * s), why: 'This swaps sine and cosine. With ' + th + ' measured from the horizontal, gravity’s component along the ramp is ' + mgS + ' sin ' + th + ' and the normal force is ' + mgS + ' cos ' + th + '.' },
          { v: uk * gv * c, why: 'This is the deceleration friction alone would cause. Gravity’s component ' + gS + ' sin ' + th + ' pulls the ' + ob + ' down the ramp, and friction only subtracts from it.' }
        ]
        var W = m * gv, fkv = uk * W * c, along = W * s
        var figs = rampFigs({ ang: ang, angT: aT, tag: ob, W: W, N: W * c, gl: eq(LG, N(W)), nl: eq(LN, N(W * c)), accel: 180 + ang, motion: up ? 'up' : 'down',
          more: [{ sym: LFK, lab: eq(LFK, N(fkv)), dir: up ? 180 + ang : ang, size: fkv }],
          sceneAlt: up ? Art(mT) + ' ' + mT + ' ' + O[0] + ' sliding up ' + O[2] + ' inclined at ' + aT + ' after the shove; nothing pushes it now. On it: gravity straight down, the normal force perpendicular to the ramp, and kinetic friction down the slope. Its velocity points up the slope and its acceleration down the slope.'
            : Art(mT) + ' ' + mT + ' ' + O[0] + ' sliding down ' + O[2] + ' inclined at ' + aT + '. On it: gravity straight down, the normal force perpendicular to the ramp, and kinetic friction up the slope. Its velocity and its acceleration point down the slope.',
          sceneCap: up ? 'After the shove only gravity, the normal force and friction act. The ' + ob + ' slides up, so kinetic friction points down the slope.'
            : 'The ' + ob + ' slides down, so kinetic friction points up the slope, against the sliding.',
          fbdAlt: 'Free-body diagram of the ' + ob + ' with axes along and perpendicular to the ramp: gravity ' + plainT(N(W)) + ' straight down, split into dashed parts mg sin ' + aT + ' down the slope and mg cos ' + aT + ' into the surface; the normal force ' + plainT(N(W * c)) + '; and kinetic friction ' + plainT(N(fkv)) + (up ? ' down' : ' up') + ' the slope. The acceleration points down the slope.',
          fbdCap: up ? 'Tilted axes: ' + LFK + ' = ' + N(fkv) + ' and the dashed ' + mgS + ' sin ' + th + ' = ' + N(along) + ' both point down the slope, so the net force, ' + N(along + fkv) + ', points down the slope.'
            : 'Tilted axes: ' + LFK + ' = ' + N(fkv) + ' up the slope is shorter than the dashed ' + mgS + ' sin ' + th + ' = ' + N(along) + ', so the net force, ' + N(along - fkv) + ', points down the slope.' })
        var lookD = up ? look('In the sketch, the ' + ob + ' is sliding up the ramp (velocity up the slope), so kinetic friction points down the slope. In the free-body diagram it points the same way as the dashed ' + mgS + ' sin ' + th + ' (' + N(fkv) + ' and ' + N(along) + ' for this ' + mT + ' ' + ob + '), so the acceleration points down the slope.')
          : look('In the sketch, the ' + ob + ' slides down the ramp, so kinetic friction points up the slope. In the free-body diagram it is shorter than the dashed ' + mgS + ' sin ' + th + ' (' + N(fkv) + ' versus ' + N(along) + ' for this ' + mT + ' ' + ob + '), so the acceleration points down the slope.')
        return {
          stem: stem,
          explainFigures: figs,
          correct: { text: A(Y), v: Y, why: (up ? 'While the ' + ob + ' slides up, gravity’s component ' + mgS + ' sin ' + th + ' and kinetic friction ' + muK + mgS + ' cos ' + th + ' both point down the ramp. '
            : 'Gravity’s component ' + mgS + ' sin ' + th + ' points down the ramp and kinetic friction ' + muK + mgS + ' cos ' + th + ' points up it, against the sliding. ') + h.v('a') + ' = ' + form + ' = ' + num + ' = ' + A(Y) + '.' },
          wrong: pos(wrong).map(function (w) { return { text: A(w.v), v: w.v, why: w.why } }),
          solution: lookD + '<p>Friction opposes the sliding. The ' + ob + ' slides ' + (up ? 'up' : 'down') + ' the ramp, so kinetic friction points ' + (up ? 'down the ramp, the same way as' : 'up the ramp, against') + ' the along-ramp component of gravity. Perpendicular to the ramp, ' + h.v('F', 'N') + ' = ' + mgS + ' cos ' + th + ', so friction is ' + muK + mgS + ' cos ' + th + '.</p><p>Along the ramp: ' + h.v('m') + h.v('a') + ' = ' + mgS + ' sin ' + th + (up ? ' + ' : ' − ') + muK + mgS + ' cos ' + th + ', so ' + h.v('a') + ' = ' + form + ' = ' + num + ' = ' + A(Y) + '. The mass cancels.</p>',
          takeaway: 'Kinetic friction points opposite the sliding: on the way up a ramp it adds to ' + gS + ' sin θ, on the way down it subtracts.'
        }
      }

      // truck: static friction accelerates the cargo with the vehicle
      var T = h.pick(TRUCKS), it = T.short || T.item, mt = h.step(T.m[0], T.m[1], T.m[2])
      var a = h.step(0.5, 3.0, 0.1), us2 = h.step(0.30, 0.70, 0.05), uk2 = h.clean(us2 - h.step(0.05, 0.20, 0.05))
      if (a > 0.75 * us2 * gv || uk2 < 0.10) return null
      var speedUp = h.chance(0.5), f = mt * a
      var front = 'toward the front of the ' + T.v, back = 'toward the back of the ' + T.v
      var good = speedUp ? front : back, bad = speedUp ? back : front
      var motion = speedUp ? h.pick(['pulls away from a stop sign, speeding up', 'speeds up as it leaves a station', 'speeds up along a straight, level road'])
        : h.pick(['slows down as it approaches a red light', 'brakes to a stop along a straight, level road', 'slows down as it approaches a station'])
      if (T.v === 'train') motion = speedUp ? 'speeds up as it leaves a station' : 'slows down as it approaches a station'
      else if (/station/.test(motion)) motion = speedUp ? 'pulls away from a stop sign, speeding up' : 'slows down as it approaches a red light'
      var mtT = kgT(h, mt), Wt = mt * gv, side = speedUp ? 'front' : 'back'
      var figsT = truckFigs({ vname: T.v === 'train' ? 'train car' : T.v, cab: T.v !== 'train', v: T.v, tag: it, W: Wt, f: f, fwd: speedUp, val: N,
        sceneAlt: Art(mtT) + ' ' + mtT + ' ' + T.item + ' on the ' + T.place + ', which moves to the right and ' + (speedUp ? 'speeds up' : 'slows down') + '. On the ' + it + ': the normal force up and gravity down, ' + plainT(N(Wt)) + ' each, and static friction ' + plainT(N(f)) + ' toward the ' + side + '. Its velocity points forward and its acceleration ' + (speedUp ? 'forward' : 'backward') + '.',
        sceneCap: 'The ' + it + ' ' + (speedUp ? 'speeds up' : 'slows down') + ' with the ' + T.v + ', so static friction from the floor pushes it toward the ' + side + ', the way it accelerates.',
        fbdAlt: 'Free-body diagram of the ' + it + ': the normal force ' + plainT(N(Wt)) + ' up, gravity ' + plainT(N(Wt)) + ' down, and static friction ' + plainT(N(f)) + ' toward the ' + side + ' of the ' + T.v + '. The acceleration points the same way as the friction.',
        fbdCap: LFS + ' = ' + h.v('m') + h.v('a') + ' = ' + N(f) + ' is the only horizontal force, so it points the way the ' + it + ' accelerates. It is less than its maximum, ' + N(us2 * Wt) + '.' })
      return {
        explainFigures: figsT,
        stem: '<p>' + Art(mtT) + ' ' + mtT + ' ' + T.item + ' sits on the ' + T.place + '. The coefficients of friction between the ' + it + ' and the floor of the ' + T.v + ' are ' + muS + ' = ' + muT(h, us2) + ' and ' + muK + ' = ' + muT(h, uk2) + '. The ' + T.v + ' ' + motion + ' with an acceleration of magnitude ' + A(a) + ', and the ' + it + ' does not slide. ' + G + '</p><p>What are the magnitude and direction of the friction force on the ' + it + '?</p>',
        correct: { text: N(f) + ', ' + good, why: 'The ' + it + ' moves with the ' + T.v + ', so it has the same acceleration, ' + A(a) + (speedUp ? ' forward' : ' backward') + '. Static friction is the only horizontal force on it, so it points ' + good + ' and equals ' + h.v('m') + h.v('a') + ' = ' + mtT + ' × ' + A(a) + ' = ' + N(f) + '.' },
        wrong: [
          { text: N(f) + ', ' + bad, must: true, why: speedUp ? 'This points friction backward, against the motion. Friction opposes slipping: the ' + it + ' tends to slide toward the back, so static friction pushes it forward, and it is the only force that can speed the ' + it + ' up.'
            : 'This points friction forward, along the motion. As the ' + T.v + ' slows, the ' + it + ' tends to keep going and slide forward, so static friction points toward the back; it is the only force that can slow the ' + it + ' down.' },
          { text: N(us2 * mt * gv) + ', ' + good, why: 'This assumes static friction is at its maximum, ' + muS + mgS + ' = ' + N(us2 * mt * gv) + '. Static friction supplies only what the ' + it + ' needs to accelerate with the ' + T.v + ': ' + h.v('m') + h.v('a') + ' = ' + N(f) + '.' },
          { text: N(uk2 * mt * gv) + ', ' + good, why: 'This uses kinetic friction, ' + muK + mgS + ', but the ' + it + ' does not slip on the floor. Static friction supplies exactly ' + h.v('m') + h.v('a') + ' = ' + N(f) + '.' },
          { text: '0 N (no friction acts)', why: 'This assumes there is no friction because the ' + it + ' does not move relative to the ' + T.v + '. The ' + it + ' accelerates along with the ' + T.v + ', so a net horizontal force must act on it, and only friction can supply it.' }
        ],
        solution: look('In the sketch, the ' + T.v + ' moves forward (to the right) ' + (speedUp ? 'and speeds up' : 'but slows down') + ', so the ' + it + '’s acceleration points toward the ' + side + '. Static friction from the floor is the only horizontal force on the ' + it + ', so in the free-body diagram it points toward the ' + side + ' too, and ' + LN + ' balances ' + LG + ' (' + N(Wt) + ' each).') +
          '<p>The ' + it + ' does not slide, so it has the ' + T.v + '’s acceleration: ' + A(a) + ' ' + (speedUp ? 'forward' : 'backward') + '. The only horizontal force on it is static friction from the floor, so that friction must point ' + good + '.</p><p>' + h.v('f') + ' = ' + h.v('m') + h.v('a') + ' = ' + mtT + ' × ' + A(a) + ' = ' + N(f) + '.</p><p>Check: the maximum static friction is ' + muS + mgS + ' = ' + N(us2 * mt * gv) + ', which is more than ' + N(f) + ', so the ' + it + ' indeed stays put. Static friction is only as large as needed.</p>',
        takeaway: 'Static friction points whichever way prevents slipping; on a vehicle that speeds up it pushes the cargo forward, and it is only as large as m<i>a</i> requires.'
      }
    }
  })

  // ===============================================================================================================
  // Figures for the spring lab questions. Lengths are drawn to scale, PX pixels per centimeter.
  var LXS = '<i>x</i>'
  /** One spring drawn twice from the same ceiling: with nothing attached and with a mass hanging at rest. A dashed line marks
      where the end sat with nothing attached, and the stretch x is measured from it. o: { L0, L, x, W, mTag, L0T, xT, val, ... } */
  function hangOneFigs(o) {
    var PX = Math.max(Math.min(6, 150 / o.L), 16 / o.x, 30 / o.L0), yA = q1(o.L0 * PX), yB = q1(o.L * PX), xa = 70, xb = 240, mx = xb - 36
    var bw = Math.max(52, q1(textW(o.mTag) + 14)), Ls = Math.max(26, Math.min(44, yB - 26))
    var its = [{ k: 'ceiling', x1: 20, x2: 290, y: 0 },
      { k: 'spring', from: [xa, 0], to: [xa, yA], coils: 7, width: 7 },
      { k: 'measure', from: [xa - 36, yA], to: [xa - 36, 0], label: o.L0T },
      { k: 'text', x: xa, y: q1(yA + 14), text: 'nothing attached', muted: true, size: 11 },
      { k: 'spring', from: [xb, 0], to: [xb, yB], coils: 7, width: 7 },
      { k: 'line', pts: [[mx, yA], [xb - 8, yA]], dash: true, muted: true },
      { k: 'measure', from: [mx, yB], to: [mx, yA], label: eq(LXS, o.xT) },
      { k: 'block', id: 'm', x: xb, y: q1(yB + 15), w: bw, h: 30, label: o.mTag },
      { k: 'forces', on: 'm', accel: 0, long: Ls, list: [fc(LSP, 90, o.W, { shift: 22 }), fc(LG, 270, o.W)] }]
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.mTag, w: bw, h: 34, long: 70, accel: 0, alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LSP, o.val(o.W)), 90, o.W), fc(eq(LG, o.val(o.W)), 270, o.W)] })]
  }
  /** One spring drawn twice, holding a lighter and then a heavier mass at rest, to one scale for lengths and one for forces.
      A dashed line marks where the end sat with the lighter mass. o: { L1, L2, dL, W1, W2, t1, t2, L1T, dLT, val, ... } */
  function hangTwoFigs(o) {
    var PX = Math.max(Math.min(5, 160 / o.L2), 16 / o.dL, 30 / o.L1), y1 = q1(o.L1 * PX), y2 = q1(o.L2 * PX), xa = 80, xb = 236, mx = xb - 36
    var bw1 = Math.max(52, q1(textW(o.t1) + 14)), bw2 = Math.max(52, q1(textW(o.t2) + 14)), L2 = Math.max(30, Math.min(50, y2 - 26))
    var its = [{ k: 'ceiling', x1: 20, x2: 300, y: 0 },
      { k: 'spring', from: [xa, 0], to: [xa, y1], coils: 7, width: 7 },
      { k: 'measure', from: [xa - 36, y1], to: [xa - 36, 0], label: o.L1T },
      { k: 'block', id: 'a', x: xa, y: q1(y1 + 15), w: bw1, h: 30, label: o.t1 },
      { k: 'forces', on: 'a', accel: 0, long: q1(L2 * o.W1 / o.W2), list: [fc(LSP, 90, o.W1, { shift: 22 }), fc(LG, 270, o.W1)] },
      { k: 'spring', from: [xb, 0], to: [xb, y2], coils: 7, width: 7 },
      { k: 'line', pts: [[mx, y1], [xb - 8, y1]], dash: true, muted: true },
      { k: 'measure', from: [mx, y2], to: [mx, y1], label: 'Δ' + eq(LXS, o.dLT) },
      { k: 'block', id: 'b', x: xb, y: q1(y2 + 15), w: bw2, h: 30, label: o.t2 },
      { k: 'forces', on: 'b', accel: 0, long: L2, list: [fc(LSP, 90, o.W2, { shift: 22 }), fc(LG, 270, o.W2)] }]
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.t2, w: bw2, h: 34, long: 70, accel: 0, alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LSP, o.val(o.W2)), 90, o.W2), fc(eq(LG, o.val(o.W2)), 270, o.W2)] })]
  }
  /** A spring fixed to a wall, drawn with no pull (natural length) and pulled by a student through a short rope, with the
      stretch measured from a dashed line at the natural length; and the free-body diagram of the light spring.
      o: { L0, Le, dL, Fe, sceneAlt, sceneCap, fbdAlt, fbdCap } */
  function pullSpringFigs(o) {
    var PX = 200 / o.Le, xw = 20, y1 = 30, y2 = 100, eA = q1(xw + o.L0 * PX), eB = q1(xw + o.Le * PX), ph = 64, GY = q1(y2 + 0.68 * ph), R = 24, rope = 70
    var px = q1(eB + rope + R), FeT = o.Fe + ' N', L0T = o.L0 + ' cm', short = eA - xw < textW(L0T) + 26
    // a short unstretched spring has no room for its length between the wall and the dashed line: the label goes just
    // past the end of the dimension line instead
    var its = [{ k: 'wall', x: xw, y1: y1 - 20, y2: GY, side: 'left' }, { k: 'ground', x1: xw, x2: q1(px + 30), y: GY },
      { k: 'spring', from: [xw, y1], to: [eA, y1], coils: 6, width: 6 },
      { k: 'text', x: eA + 10, y: y1, text: 'no pull', anchor: 'start', muted: true, size: 11 },
      { k: 'measure', from: [eA, y1 + 16], to: [xw, y1 + 16], label: short ? undefined : L0T }]
    if (short) its.push({ k: 'text', x: eA + 10, y: y1 + 17, text: L0T, anchor: 'start', size: 12 })
    its.push(
      { k: 'line', pts: [[eA, y1 + 8], [eA, y2 + 26]], dash: true, muted: true },
      { k: 'spring', from: [xw, y2], to: [eB, y2], coils: 9, width: 6 },
      { k: 'measure', from: [eB, y2 + 18], to: [eA, y2 + 18], label: eq(LXS, o.dL + ' cm') },
      { k: 'rope', pts: [[eB, y2], [eB + rope, y2]] },
      { k: 'person', x: px, ground: GY, h: ph, arms: 'left', reach: R },
      { k: 'arrow', from: [eB, y2 - 12], dir: 0, len: 40, kind: 'force', label: eq('<i>F</i>', FeT) })
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'dot', long: 70, accel: 0, note: 'the dot stands for the spring', alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq('<i>F</i>', FeT), 0, o.Fe), fc(eq('<i>F</i><sub>wall</sub>', FeT), 180, o.Fe)] })]
  }

  // ===============================================================================================================
  // 2.8  u2-s-k-lab: spring constant from lab measurements (stretch from the natural length, unit conversions, graph slope).
  define({
    id: 'u2-s-k-lab', topic: '2.8', skill: 'setup', difficulty: 2,
    title: 'Spring constant from lab measurements: stretch from the natural length, units and graph slope',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), mode = h.pick(['one', 'one', 'two', 'two', 'graph', 'graph'])
      var kS = h.v('k'), xS = h.v('x'), mgS = h.v('m') + h.v('g')
      function K(x) { return h.sig(x, 3) + ' N/m' }
      function N(x) { return h.sig(x, 3) + ' N' }
      function cm(x) { return h.fix(x, 1) + ' cm' }
      function r1(x) { return h.clean(Math.round(x * 10) / 10) }

      if (mode === 'one') {
        var L0 = h.step(6.0, 20.0, 0.5), mg = h.step(50, 500, 50), kT = h.step(10, 80, 5)
        var mk = mg / 1000, W = mk * gv, x0 = 100 * W / kT
        if (x0 < 2 || x0 > 30) return null
        var L = r1(L0 + x0), xc = h.clean(L - L0), xm = xc / 100, k = W / xm
        var xmT = h.sig(xm, 3) + ' m'
        var wrong = [
          { v: W / (L / 100), why: 'This divides the weight by the spring’s whole length, ' + cm(L) + '. Hooke’s law uses the stretch beyond the natural length: ' + xS + ' = ' + cm(L) + ' − ' + cm(L0) + ' = ' + cm(xc) + '.' },
          { v: W / xc, why: 'This leaves the stretch in centimeters, which gives N/cm. Convert first: ' + cm(xc) + ' = ' + xmT + ', then ' + kS + ' = ' + N(W) + ' ÷ ' + xmT + '.' },
          { v: mk / xm, why: 'This divides the mass, ' + h.sig(mk, 3) + ' kg, by the stretch. The spring force balances the weight, ' + mgS + ' = ' + N(W) + ', so use the weight in newtons.' },
          { v: mg * gv / xm, why: 'This uses the mass in grams. Convert first: ' + h.fix(mg, 0) + ' g = ' + h.sig(mk, 3) + ' kg, so the weight is ' + N(W) + '.' },
          { v: W / (xc / 1000), why: 'This converts centimeters to meters by dividing by 1000. There are 100 cm in a meter, so ' + cm(xc) + ' = ' + xmT + '.' },
          { v: W / (L0 / 100), why: 'This divides by the natural length, ' + cm(L0) + '. The spring force depends on how far the spring is stretched beyond its natural length, which is ' + cm(xc) + '.' }
        ]
        var mgT = h.fix(mg, 0) + ' g'
        var figs1 = hangOneFigs({ L0: L0, L: L, x: xc, W: W, mTag: mgT, L0T: cm(L0), xT: cm(xc), val: N,
          sceneAlt: 'The same spring drawn twice from the ceiling, to scale. Left: nothing attached, ' + cm(L0) + ' long. Right: the ' + mgT + ' mass hangs at rest and the spring is ' + cm(L) + ' long; a dashed line marks where the end sat with nothing attached, and the stretch x = ' + cm(xc) + ' is measured from it. On the mass: the spring force up and gravity down, the same length.',
          sceneCap: 'The stretch is measured from the natural length (dashed), not from the ceiling: ' + cm(L) + ' − ' + cm(L0) + ' = ' + cm(xc) + '.',
          fbdAlt: 'Free-body diagram of the ' + mgT + ' mass: the spring force ' + plainT(N(W)) + ' up and gravity ' + plainT(N(W)) + ' down, the same length. The acceleration is zero.',
          fbdCap: 'At rest: ' + kS + xS + ' = ' + mgS + ' = ' + N(W) + '.' })
        return {
          explainFigures: figs1,
          stem: '<p>In a lab, a spring hangs from a stand next to a meter stick. With nothing attached, the spring is ' + cm(L0) + ' long. When ' + art(h.fix(mg, 0)) + ' ' + h.fix(mg, 0) + ' g mass is hung from it and comes to rest, the spring is ' + cm(L) + ' long. ' + G + '</p><p>What is the spring constant of the spring?</p>',
          correct: { text: K(k), v: k, why: 'At rest the spring force balances the weight: ' + kS + xS + ' = ' + mgS + ', with ' + xS + ' = ' + cm(L) + ' − ' + cm(L0) + ' = ' + cm(xc) + ' = ' + xmT + '. So ' + kS + ' = ' + N(W) + ' ÷ ' + xmT + ' = ' + K(k) + '.' },
          wrong: wrong.map(function (w) { return { text: K(w.v), v: w.v, why: w.why } }),
          solution: look('In the sketch, the same spring is drawn with nothing attached and with the ' + mgT + ' mass hanging at rest, to one scale. The stretch ' + xS + ' runs from the dashed line, where the end sat with nothing attached, to the end of the loaded spring; it is not the whole length. In the free-body diagram the spring force balances gravity, ' + N(W) + ' each.') +
            '<p>The mass hangs at rest, so the spring force balances its weight: ' + kS + xS + ' = ' + mgS + ' = ' + h.sig(mk, 3) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(W) + '.</p><p>' + xS + ' is the stretch beyond the natural length: ' + cm(L) + ' − ' + cm(L0) + ' = ' + cm(xc) + ' = ' + xmT + '.</p><p>' + kS + ' = ' + mgS + ' ÷ ' + xS + ' = ' + N(W) + ' ÷ ' + xmT + ' = ' + K(k) + '.</p>',
          takeaway: 'In Hooke’s law x is the stretch beyond the natural length, in meters; for a mass hanging at rest, kx = mg.'
        }
      }

      if (mode === 'two') {
        var L0b = h.step(5.0, 15.0, 0.5), kT2 = h.step(10, 60, 5), m1 = h.step(50, 300, 50), m2 = m1 + h.step(100, 400, 50)
        var L1 = r1(L0b + 100 * m1 / 1000 * gv / kT2), L2 = r1(L0b + 100 * m2 / 1000 * gv / kT2)
        if (L2 - L0b > 40) return null
        var dL = h.clean(L2 - L1), dm = m2 - m1
        if (dL < 2) return null
        var dLm = dL / 100, W1 = m1 / 1000 * gv, W2 = m2 / 1000 * gv, Wd = dm / 1000 * gv, k2 = Wd / dLm
        var dLmT = h.sig(dLm, 3) + ' m'
        var wrong2 = [
          { v: W2 / (L2 / 100), why: 'This treats the whole length, ' + cm(L2) + ', as the stretch caused by the whole ' + h.fix(m2, 0) + ' g mass. The natural length is not given, so use only the changes between the two measurements.' },
          { v: W2 / dLm, why: 'This pairs the whole weight of the ' + h.fix(m2, 0) + ' g mass with the change in length. The extra ' + cm(dL) + ' was caused only by the added ' + h.fix(dm, 0) + ' g, whose weight is ' + N(Wd) + '.' },
          { v: Wd / (L2 / 100), why: 'This uses the added weight but divides by the whole length, ' + cm(L2) + '. The added mass stretched the spring by only ' + cm(L2) + ' − ' + cm(L1) + ' = ' + cm(dL) + '.' },
          { v: Wd / dL, why: 'This leaves the change in length in centimeters, which gives N/cm. Convert first: ' + cm(dL) + ' = ' + dLmT + '.' },
          { v: dm * gv / dLm, why: 'This uses the added mass in grams. Convert first: ' + h.fix(dm, 0) + ' g = ' + h.sig(dm / 1000, 3) + ' kg, whose weight is ' + N(Wd) + '.' },
          { v: Wd / (dL / 1000), why: 'This converts centimeters to meters by dividing by 1000. There are 100 cm in a meter, so ' + cm(dL) + ' = ' + dLmT + '.' },
          { v: W1 / (L1 / 100), why: 'This uses only the first measurement and treats ' + cm(L1) + ' as the stretch. That length includes the spring’s natural length, which is not given, so compare the two measurements instead.' }
        ]
        var t1 = h.fix(m1, 0) + ' g', t2 = h.fix(m2, 0) + ' g'
        var figs2 = hangTwoFigs({ L1: L1, L2: L2, dL: dL, W1: W1, W2: W2, t1: t1, t2: t2, L1T: cm(L1), dLT: cm(dL), val: N,
          sceneAlt: 'The same spring drawn twice from the ceiling, to scale. Left: the ' + t1 + ' mass hangs at rest and the spring is ' + cm(L1) + ' long. Right: the ' + t2 + ' mass hangs at rest and the spring is ' + cm(L2) + ' long; a dashed line marks where the end sat with the ' + t1 + ' mass, and the extra stretch Δx = ' + cm(dL) + ' is measured from it. On each mass the spring force up balances gravity down: ' + plainT(N(W1)) + ' and ' + plainT(N(W2)) + '.',
          sceneCap: 'The natural length is not known, so compare the two loads: the extra ' + h.fix(dm, 0) + ' g stretches the spring a further ' + cm(dL) + '.',
          fbdAlt: 'Free-body diagram of the ' + t2 + ' mass: the spring force ' + plainT(N(W2)) + ' up and gravity ' + plainT(N(W2)) + ' down, the same length. The acceleration is zero.',
          fbdCap: 'With the ' + t2 + ' mass the spring pulls up with ' + N(W2) + '; with the ' + t1 + ' mass it pulled up with ' + N(W1) + '. The difference, ' + N(Wd) + ', goes with the extra ' + cm(dL) + ' of stretch.' })
        return {
          explainFigures: figs2,
          stem: '<p>A student hangs ' + art(h.fix(m1, 0)) + ' ' + h.fix(m1, 0) + ' g mass from a spring, and at rest the spring is ' + cm(L1) + ' long. She replaces it with ' + art(h.fix(m2, 0)) + ' ' + h.fix(m2, 0) + ' g mass, and at rest the spring is ' + cm(L2) + ' long. ' + G + '</p><p>What is the spring constant of the spring?</p>',
          correct: { text: K(k2), v: k2, why: 'The extra ' + h.fix(dm, 0) + ' g adds a weight of ' + N(Wd) + ' and stretches the spring a further ' + cm(dL) + ' = ' + dLmT + ', so ' + kS + ' = Δ' + h.v('F') + ' ÷ Δ' + xS + ' = ' + N(Wd) + ' ÷ ' + dLmT + ' = ' + K(k2) + '.' },
          wrong: wrong2.map(function (w) { return { text: K(w.v), v: w.v, why: w.why } }),
          solution: look('In the sketch, the spring holds each mass at rest, drawn to one scale. The ' + t2 + ' mass hangs ' + cm(dL) + ' lower than the ' + t1 + ' mass (Δ' + xS + ', measured from the dashed line). In the free-body diagram of the ' + t2 + ' mass the spring force balances its weight, ' + N(W2) + '; for the ' + t1 + ' mass both forces are ' + N(W1) + '.') +
            '<p>The natural length is not given, so work with changes. Hooke’s law holds for each load, so the change in spring force equals ' + kS + ' times the change in length: Δ' + h.v('F') + ' = ' + kS + 'Δ' + xS + '.</p><p>Δ' + h.v('F') + ' = Δ' + h.v('m') + h.v('g') + ' = ' + h.sig(dm / 1000, 3) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(Wd) + '. Δ' + xS + ' = ' + cm(L2) + ' − ' + cm(L1) + ' = ' + cm(dL) + ' = ' + dLmT + '.</p><p>' + kS + ' = ' + N(Wd) + ' ÷ ' + dLmT + ' = ' + K(k2) + '.</p>',
          takeaway: 'When the natural length is unknown, use changes: k = (change in force) ÷ (change in length), with the length in meters.'
        }
      }

      // graph: force against spring length; the line meets the length axis at the natural length
      var L0g = h.pick([4, 8, 12]), dLg = h.pick([12, 16, 20, 24]), Fe = h.pick([2, 3, 4, 5, 6, 8, 10, 12])
      var Le = L0g + dLg, kg = Fe / (dLg / 100), xmax = Le + 4
      var xt = [], yt = [], ystep = Fe <= 6 ? 1 : 2, ymax = Fe + ystep
      for (var i = 0; i <= xmax; i += 4) xt.push(i)
      for (var j = 0; j <= ymax; j += ystep) yt.push(j)
      var dLgm = dLg / 100, dLgT = h.sig(dLgm, 3) + ' m'
      var fig = { type: 'xy', alt: 'Graph of applied force in newtons against spring length in centimeters. A straight line starts at 0 N at a length of ' + L0g + ' cm and rises steadily to ' + Fe + ' N at a length of ' + Le + ' cm, passing through ' + h.clean(Fe / 2) + ' N at ' + (L0g + dLg / 2) + ' cm.',
        xLabel: 'Spring length (cm)', yLabel: 'Applied force (N)', x: { min: 0, max: xmax, ticks: xt }, y: { min: 0, max: ymax, ticks: yt },
        series: [{ pts: [[L0g, 0], [L0g + dLg / 2, Fe / 2], [Le, Fe]], mode: 'line points' }], grid: true }
      var wrong3 = [
        { v: Fe / (Le / 100), why: 'This divides a force by the whole length read from the axis, as if the line went through the origin. The force is zero at ' + L0g + ' cm, the natural length, so use the slope: Δ' + h.v('F') + ' ÷ Δ' + xS + '.' },
        { v: kg / 100, why: 'This is the slope in newtons per centimeter. Convert the run to meters first: ' + dLg + ' cm = ' + dLgT + ', so ' + kS + ' = ' + Fe + ' N ÷ ' + dLgT + '.' },
        { v: dLgm / Fe, why: 'This is run over rise, Δ' + xS + ' ÷ Δ' + h.v('F') + '. The spring constant is force per unit stretch, so it is rise (force) over run (length).' },
        { v: kg * 10, why: 'This converts centimeters to meters by dividing by 1000. There are 100 cm in a meter, so the ' + dLg + ' cm run is ' + dLgT + '.' },
        { v: Fe / (L0g / 100), why: 'This divides by the natural length, the point where the line meets the length axis. The stretch that needs ' + Fe + ' N is ' + Le + ' cm − ' + L0g + ' cm = ' + dLg + ' cm.' }
      ]
      var figs3 = pullSpringFigs({ L0: L0g, Le: Le, dL: dLg, Fe: Fe,
        sceneAlt: 'A spring fixed to a wall, drawn twice to scale. Top: no pull, ' + L0g + ' cm long, its natural length. Bottom: a student pulls it through a short rope with ' + Fe + ' N and it is ' + Le + ' cm long; a dashed line marks the natural length, and the stretch x = ' + dLg + ' cm is measured from it.',
        sceneCap: 'The ' + Fe + ' N pull stretches the spring ' + dLg + ' cm beyond its natural length, ' + L0g + ' cm.',
        fbdAlt: 'Free-body diagram of the spring, whose own weight is negligible: the rope pulls it to the right with ' + Fe + ' N and the wall pulls it to the left with ' + Fe + ' N. The acceleration is zero.',
        fbdCap: 'The spring is at rest, so the wall pulls back just as hard as the rope: ' + Fe + ' N each. Hooke’s law pairs that ' + Fe + ' N with the ' + dLg + ' cm stretch.' })
      return {
        explainFigures: figs3,
        skill: 'graph',
        stem: '<p>A student pulls on a spring with different forces and measures the spring’s length for each force. Her results are shown in the graph below.</p>',
        figures: [fig],
        ask: '<p>What is the spring constant of the spring?</p>',
        correct: { text: K(kg), v: kg, why: kS + ' is the slope of the force–length line: Δ' + h.v('F') + ' ÷ Δ' + xS + ' = (' + Fe + ' N − 0 N) ÷ (' + Le + ' cm − ' + L0g + ' cm) = ' + Fe + ' N ÷ ' + dLgT + ' = ' + K(kg) + '.' },
        wrong: wrong3.map(function (w) { return { text: K(w.v), v: w.v, why: w.why } }),
        solution: look('In the sketch, the spring is drawn with no pull, at its natural length of ' + L0g + ' cm, where the graph’s line meets the length axis, and again pulled with ' + Fe + ' N, when it is ' + Le + ' cm long. The stretch ' + xS + ' is measured from the dashed line at the natural length: ' + dLg + ' cm.') +
          '<p>Hooke’s law ' + h.v('F') + ' = ' + kS + xS + ' uses the stretch ' + xS + ' beyond the natural length. On a force–length graph the line meets the length axis at the natural length, ' + L0g + ' cm, not at the origin, and its slope is ' + kS + '.</p><p>Slope = Δ' + h.v('F') + ' ÷ Δ(length) = (' + Fe + ' N − 0 N) ÷ (' + Le + ' cm − ' + L0g + ' cm) = ' + Fe + ' N ÷ ' + dLg + ' cm = ' + Fe + ' N ÷ ' + dLgT + ' = ' + K(kg) + '.</p>',
        takeaway: 'The spring constant is the slope of a force–length graph in N/m; the line meets the length axis at the natural length, not at the origin.'
      }
    }
  })

  /** A student drags an object to the right with a horizontal spring: on a table or bench the student stands on the floor
      beside it holding the spring (as in the reviewed example); on the floor the spring's far end is marked as held by the
      student. The forces on the object, its velocity (and acceleration), and its free-body diagram.
      o: { tag, onTable, Fs, fk, W, acc, val, sceneAlt, sceneCap, fbdAlt, fbdCap } */
  function dragFigs(o) {
    var GY = 190, top = o.onTable ? 110 : 150, bw = Math.max(70, q1(textW(o.tag) + 16)), bh = 36, bx = 75, sy = top - 9, xe = 180
    var its = [{ k: 'ground', x1: -10, x2: 290, y: o.onTable ? GY : top }]
    if (o.onTable) its.push({ k: 'table', x: 0, y: top, w: 170, h: GY - top })
    its.push({ k: 'block', id: 'b', x: bx, ground: top, w: bw, h: bh, label: o.tag }, { k: 'spring', from: [q1(bx + bw / 2), sy], to: [xe, sy], coils: 5, width: 5 })
    if (o.onTable) its.push({ k: 'person', id: 'p', x: q1(xe + 0.34 * (GY - sy) / 0.68), ground: GY, h: q1((GY - sy) / 0.68), arms: 'left' })
    else its.push({ k: 'text', x: xe + 6, y: sy, text: 'held by the student', anchor: 'start', muted: true, size: 11 })
    its.push({ k: 'forces', on: 'b', accel: o.acc ? { dir: 0 } : 0, long: 56, list: [fc(LSP, 0, o.Fs, { shift: -10 }), fc(LFK, 180, o.fk, o.onTable ? null : { shift: across(180, 0, bh / 2 - 5) }), fc(LN, 90, o.W), fc(LG, 270, o.W)] },
      { k: 'arrow', from: [120, top - 82], dir: 0, len: 40, kind: 'vel', label: LV })
    if (o.acc) its.push({ k: 'arrow', from: [120, top - 58], dir: 0, len: 40, kind: 'acc', label: LA })
    else its.push({ k: 'text', x: 140, y: top - 66, text: 'constant', muted: true, size: 11 })
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.tag, w: bw, h: 36, surface: true, long: 96, accel: o.acc ? { dir: 0 } : 0, alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LSP, o.val(o.Fs)), 0, o.Fs), fc(eq(LFK, o.val(o.fk)), 180, o.fk), fc(eq(LN, o.val(o.W)), 90, o.W), fc(eq(LG, o.val(o.W)), 270, o.W)] })]
  }
  /** A light spring held level over a table by strings that run over pulleys to hanging masses (or tied to a wall at its left
      end), as in the reviewed example; the free-body diagrams of one hanging mass and of the light spring.
      o: { wall, W, mTag, val, sceneAlt, sceneCap, fbdAlt1, fbdCap1, fbdAlt2, fbdCap2 } */
  function pairFigs(o) {
    var GY = 200, y = 54, sL = o.wall ? 70 : 130, sR = o.wall ? 150 : 200, Tl = eq(LT, o.val(o.W)), bw = Math.max(44, q1(textW(o.mTag) + 12))
    var its = [{ k: 'ground', x1: 0, x2: 330, y: GY }, { k: 'table', x: 70, y: 76, w: 190, h: GY - 76 }, { k: 'pulley', x: 272, y: 64, r: 10 },
      { k: 'spring', from: [sL, y], to: [sR, y], coils: 6, width: 6 }, { k: 'rope', pts: [[sR, y], [272, y]] }, { k: 'rope', pts: [[282, 64], [282, 110]] },
      { k: 'block', id: 'r', x: 282, y: 125, w: bw, h: 30, label: o.mTag },
      { k: 'forces', on: 'r', accel: 0, long: 32, list: [fc(LT, 90, o.W, { shift: 11 }), fc(LG, 270, o.W)] },
      { k: 'arrow', from: [sR, y - 12], dir: 0, len: 34, kind: 'force', label: Tl }]
    if (o.wall) its.push({ k: 'wall', x: 70, y1: 20, y2: GY, side: 'left' })
    else its.push({ k: 'pulley', x: 58, y: 64, r: 10 }, { k: 'rope', pts: [[58, y], [sL, y]] }, { k: 'rope', pts: [[48, 64], [48, 110]] },
      { k: 'block', id: 'l', x: 48, y: 125, w: bw, h: 30, label: o.mTag },
      { k: 'forces', on: 'l', accel: 0, long: 32, list: [fc(LT, 90, o.W, { shift: -11 }), fc(LG, 270, o.W)] },
      { k: 'arrow', from: [sL, y - 12], dir: 180, len: 34, kind: 'force', label: Tl })
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.mTag, w: Math.max(56, bw), accel: 0, long: 70, alt: o.fbdAlt1, caption: o.fbdCap1,
        forces: [fc(Tl, 90, o.W), fc(eq(LG, o.val(o.W)), 270, o.W)] }),
      fbd({ body: 'dot', long: 70, accel: 0, note: 'the dot stands for the spring', alt: o.fbdAlt2, caption: o.fbdCap2,
        forces: [fc(o.wall ? eq('<i>F</i><sub>wall</sub>', o.val(o.W)) : Tl, 180, o.W), fc(Tl, 0, o.W)] })]
  }

  // ---------------------------------------------------------------------------------------------------------------
  // 2.8  u2-s-stretch: how far a spring stretches when it is one force among several (friction, ramps, two-end pulls).
  var DRAG_OBJ = [['wooden block', 'block', 'table'], ['box of books', 'box', 'floor'], ['brick', 'brick', 'lab bench'], ['plastic tub of sand', 'tub', 'floor']]
  define({
    id: 'u2-s-stretch', topic: '2.8', also: ['2.7', '2.5'], skill: 'forces', difficulty: 2,
    title: 'Spring stretch when the spring is one force among several (friction, a ramp, pulls at both ends)',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), mode = h.pick(['const', 'accel', 'ramp', 'pair'])
      var kS = h.v('k'), xS = h.v('x'), mgS = h.v('m') + h.v('g'), muS = h.v('μ', 's'), muK = h.v('μ', 'k'), th = h.v('θ')
      function C(xm) { return xm === 0 ? '0 cm' : h.sig(100 * xm, 3) + ' cm' }
      function N(x) { return h.sig(x, 3) + ' N' }
      var stretchQ = '<p>How far is the spring stretched?</p>'

      if (mode === 'const' || mode === 'accel') {
        var acc = mode === 'accel', O = h.pick(DRAG_OBJ), ob = O[1], m = h.step(0.5, 5.0, 0.5), k = h.step(40, 400, 10)
        var uk = h.step(0.15, 0.50, 0.05), us = h.clean(uk + h.step(0.05, 0.20, 0.05)), a = acc ? h.step(0.5, 3.0, 0.5) : 0
        var W = m * gv, fk = uk * W, Fs = m * a + fk, x = Fs / k
        if (x < 0.01 || x > 0.40) return null
        var mT = kgT(h, m), kT = h.fix(k, 0) + ' N/m'
        var stem = '<p>A student drags ' + art(mT) + ' ' + mT + ' ' + O[0] + ' across a level ' + O[2] + ' by pulling on a horizontal spring (spring constant ' + kT + ') attached to it. ' +
          (acc ? 'The ' + ob + ' slides and speeds up with an acceleration of ' + h.fix(a, 1) + ' ' + MS2 + '.' : 'The ' + ob + ' slides at a constant velocity.') + ' The coefficients of friction between the ' + ob + ' and the ' + O[2] + ' are ' + muS + ' = ' + muT(h, us) + ' and ' + muK + ' = ' + muT(h, uk) + '. ' + G + '</p>' + stretchQ
        var fkTxt = muK + mgS + ' = ' + muT(h, uk) + ' × ' + N(W) + ' = ' + N(fk)
        var wrong = acc ? [
          { v: m * a / k, why: 'This leaves out friction. The spring must both overcome kinetic friction and provide the net force: ' + kS + xS + ' − ' + muK + mgS + ' = ' + h.v('m') + h.v('a') + '.' },
          { v: fk / k, why: 'This balances friction only, which would give a constant velocity. To speed the ' + ob + ' up, the spring must pull harder by ' + h.v('m') + h.v('a') + ' = ' + N(m * a) + '.' },
          { v: (m * a - fk) / k, why: 'This points friction forward, helping the spring. Kinetic friction opposes the sliding, so it points backward: ' + kS + xS + ' − ' + muK + mgS + ' = ' + h.v('m') + h.v('a') + '.' },
          { v: (m * a + us * W) / k, why: 'This uses the static coefficient. The ' + ob + ' is sliding, so friction is kinetic: ' + fkTxt + '.' },
          { v: m * (a + gv) / k, why: 'This adds the weight, ' + mgS + ', where the friction force belongs. The weight is vertical and balanced by the normal force; only friction, ' + N(fk) + ', acts horizontally against the spring.' },
          { v: (W * a + fk) / k, why: 'This uses the weight, ' + N(W) + ', in place of the mass in ' + h.v('m') + h.v('a') + '. Newton’s second law needs the mass in kilograms: ' + h.v('m') + h.v('a') + ' = ' + mT + ' × ' + h.fix(a, 1) + ' ' + MS2 + ' = ' + N(m * a) + '.' }
        ] : [
          { v: us * W / k, why: 'This uses the static coefficient. The ' + ob + ' is already sliding, so the friction the spring must balance is kinetic: ' + fkTxt + '.' },
          { v: W / k, why: 'This sets the spring force equal to the ' + ob + '’s weight. The spring pulls horizontally, so it balances the horizontal force, kinetic friction, not the weight.' },
          { v: uk * m / k, why: 'This uses the mass, ' + mT + ', in place of the weight. The normal force is ' + mgS + ' = ' + N(W) + ', so friction is ' + N(fk) + '.' },
          { v: x / 100, why: 'This solves ' + kS + xS + ' = ' + muK + mgS + ' correctly but leaves the answer in meters: ' + h.sig(x, 3) + ' m is ' + C(x) + ', not ' + h.sig(x, 3) + ' cm.' },
          { v: x * 10, why: 'This converts meters to centimeters by multiplying by 1000. There are 100 cm in a meter, so ' + h.sig(x, 3) + ' m = ' + C(x) + '.' }
        ]
        var figsD = dragFigs({ tag: ob, onTable: O[2] !== 'floor', Fs: Fs, fk: fk, W: W, acc: acc, val: N,
          sceneAlt: 'A student drags ' + art(mT) + ' ' + mT + ' ' + O[0] + ' to the right across a level ' + O[2] + ' with a horizontal spring. On the ' + ob + ': the spring force forward, kinetic friction backward along the surface, the normal force up and gravity down. ' + (acc ? 'Its velocity and acceleration point forward.' : 'Its velocity points forward and is constant.'),
          sceneCap: acc ? 'The ' + ob + ' speeds up, so the spring pulls harder than friction pulls back.' : 'The ' + ob + ' slides at constant velocity, so the spring’s pull balances kinetic friction.',
          fbdAlt: 'Free-body diagram of the ' + ob + ': the spring force ' + plainT(N(Fs)) + ' forward, kinetic friction ' + plainT(N(fk)) + ' backward, the normal force ' + plainT(N(W)) + ' up and gravity ' + plainT(N(W)) + ' down. ' + (acc ? 'The acceleration points forward.' : 'The acceleration is zero.'),
          fbdCap: acc ? 'Speeding up: ' + LSP + ' = ' + kS + xS + ' = ' + N(Fs) + ' is larger than ' + LFK + ' = ' + N(fk) + ' by ' + h.v('m') + h.v('a') + ' = ' + N(m * a) + '.' : 'Constant velocity: ' + LSP + ' = ' + kS + xS + ' balances ' + LFK + ' = ' + N(fk) + '.' })
        if (!acc) wrong.push({ v: 0, zero: true, why: 'This assumes no force is needed to keep the ' + ob + ' moving at constant velocity. The net force is zero, but friction acts, so the spring must pull with ' + N(fk) + ' to cancel it.' })
        return {
          stem: stem,
          explainFigures: figsD,
          correct: { text: C(x), v: x, why: (acc ? 'Horizontally, ' + kS + xS + ' − ' + muK + mgS + ' = ' + h.v('m') + h.v('a') + ', so ' + kS + xS + ' = ' + N(m * a) + ' + ' + N(fk) + ' = ' + N(Fs) + '.'
            : 'At constant velocity the net force is zero, so the spring force balances kinetic friction: ' + kS + xS + ' = ' + fkTxt + '.') + ' Then ' + xS + ' = ' + N(Fs) + ' ÷ ' + kT + ' = ' + h.sig(x, 3) + ' m = ' + C(x) + '.' },
          wrong: wrong.filter(function (w) { return w.zero || w.v > 0 }).map(function (w) { return { text: C(w.v), v: w.v, why: w.why } }),
          solution: look('In the sketch, the spring pulls the ' + ob + ' forward and kinetic friction pulls it back' + (acc ? '. It speeds up, so in the free-body diagram the spring force, ' + N(Fs) + ', is larger than friction, ' + N(fk) + '.' : '. Its velocity is constant, so in the free-body diagram the two horizontal forces are equal, ' + N(fk) + ' each.') + ' The normal force balances gravity, ' + N(W) + ' each.') +
            '<p>Horizontal forces on the ' + ob + ': the spring pulls forward with ' + kS + xS + ', and kinetic friction (it slides) pulls backward with ' + fkTxt + '. Vertically, ' + h.v('F', 'N') + ' = ' + mgS + '.</p><p>' +
            (acc ? 'Newton’s second law: ' + kS + xS + ' − ' + N(fk) + ' = ' + mT + ' × ' + h.fix(a, 1) + ' ' + MS2 + ', so ' + kS + xS + ' = ' + N(Fs) + '.' : 'Constant velocity means zero net force, so ' + kS + xS + ' = ' + N(fk) + '.') +
            '</p><p>' + xS + ' = ' + N(Fs) + ' ÷ ' + kT + ' = ' + h.sig(x, 3) + ' m = ' + C(x) + '.</p>',
          takeaway: 'Treat the spring force like any other force: write ΣF = m<i>a</i> along the spring, then use F = kx to get the stretch.'
        }
      }

      if (mode === 'ramp') {
        var mr = h.step(0.5, 5.0, 0.5), kr = h.step(50, 500, 10), ang = h.int(15, 65)
        if (ang >= 40 && ang <= 50) return null
        var s = Math.sin(rad(ang)), c = Math.cos(rad(ang)), Wr = mr * gv, xr = Wr * s / kr
        if (xr < 0.01 || xr > 0.40) return null
        var mrT = kgT(h, mr), krT = h.fix(kr, 0) + ' N/m', obr = h.pick(['cart', 'block']), aT = deg(h, ang)
        var figsR = rampFigs({ ang: ang, angT: aT, tag: obr, cart: obr === 'cart', spring: true, W: Wr, N: Wr * c, gl: eq(LG, N(Wr)), nl: eq(LN, N(Wr * c)), accel: 0,
          more: [{ sym: LSP, lab: eq(LSP, N(Wr * s)), dir: ang, size: Wr * s }],
          sceneAlt: Art(mrT) + ' ' + mrT + ' ' + obr + ' held at rest on a frictionless ramp inclined at ' + aT + ' by a spring that runs up the slope to a post at the top. On it: gravity straight down, the normal force perpendicular to the ramp, and the spring force up the slope.',
          sceneCap: 'No friction: the spring alone keeps the ' + obr + ' from sliding down the slope.',
          fbdAlt: 'Free-body diagram of the ' + obr + ' with axes along and perpendicular to the ramp: gravity ' + plainT(N(Wr)) + ' straight down, split into dashed parts mg sin ' + aT + ' down the slope and mg cos ' + aT + ' into the surface; the normal force ' + plainT(N(Wr * c)) + '; and the spring force ' + plainT(N(Wr * s)) + ' up the slope. The acceleration is zero.',
          fbdCap: 'Tilted axes: ' + LSP + ' = ' + kS + xS + ' = ' + N(Wr * s) + ' balances the dashed ' + mgS + ' sin ' + th + ', and ' + LN + ' = ' + N(Wr * c) + ' balances ' + mgS + ' cos ' + th + '.' })
        return {
          explainFigures: figsR,
          stem: '<p>' + Art(mrT) + ' ' + mrT + ' ' + obr + ' is held at rest on a frictionless ramp inclined at ' + aT + ' to the horizontal by a spring (spring constant ' + krT + '). The spring is attached to the top of the ramp and lies parallel to the ramp’s surface. ' + G + '</p>' + stretchQ,
          correct: { text: C(xr), v: xr, why: 'Along the ramp the spring balances the component of gravity down the slope: ' + kS + xS + ' = ' + mgS + ' sin ' + th + ' = ' + N(Wr) + ' × sin ' + aT + ' = ' + N(Wr * s) + ', so ' + xS + ' = ' + N(Wr * s) + ' ÷ ' + krT + ' = ' + C(xr) + '.' },
          wrong: [
            { text: C(Wr / kr), v: Wr / kr, why: 'This makes the spring hold the ' + obr + '’s full weight. The ramp’s normal force supports part of it; the spring balances only the component along the ramp, ' + mgS + ' sin ' + th + '.' },
            { text: C(Wr * c / kr), v: Wr * c / kr, why: 'This uses cos ' + th + ' for the component along the ramp. With ' + th + ' measured from the horizontal, the along-ramp component of gravity is ' + mgS + ' sin ' + th + '; ' + mgS + ' cos ' + th + ' is balanced by the normal force.' },
            { text: C(Wr / (kr * s)), v: Wr / (kr * s), why: 'This divides by sin ' + th + ' instead of multiplying. The along-ramp component of gravity is smaller than the weight: ' + kS + xS + ' = ' + mgS + ' sin ' + th + '.' },
            { text: C(mr * s / kr), v: mr * s / kr, why: 'This uses the mass, ' + mrT + ', in place of the weight. The along-ramp component of gravity is ' + mgS + ' sin ' + th + ' = ' + N(Wr * s) + '.' },
            { text: C(xr / 100), v: xr / 100, why: 'This solves ' + kS + xS + ' = ' + mgS + ' sin ' + th + ' correctly but leaves the answer in meters: ' + h.sig(xr, 3) + ' m is ' + C(xr) + '.' },
            { text: C(xr * 10), v: xr * 10, why: 'This converts meters to centimeters by multiplying by 1000. There are 100 cm in a meter, so ' + h.sig(xr, 3) + ' m = ' + C(xr) + '.' }
          ],
          solution: look('In the sketch, the spring pulls the ' + obr + ' up the slope and the ramp pushes perpendicular to its surface; there is no friction. In the free-body diagram the spring force, ' + N(Wr * s) + ', balances the dashed ' + mgS + ' sin ' + th + ' along the slope, and the normal force, ' + N(Wr * c) + ', balances ' + mgS + ' cos ' + th + '.') +
            '<p>Forces on the ' + obr + ': gravity ' + mgS + ' (down), the normal force (perpendicular to the ramp) and the spring force ' + kS + xS + ' (up the ramp). Tilt the axes to match the ramp.</p><p>Along the ramp, gravity’s component is ' + mgS + ' sin ' + th + ' = ' + mrT + ' × ' + gStr(gv) + ' ' + MS2 + ' × sin ' + aT + ' = ' + N(Wr * s) + '. The ' + obr + ' is at rest, so ' + kS + xS + ' = ' + N(Wr * s) + ' and ' + xS + ' = ' + N(Wr * s) + ' ÷ ' + krT + ' = ' + h.sig(xr, 3) + ' m = ' + C(xr) + '.</p>',
          takeaway: 'A spring along a ramp balances only the along-ramp part of gravity, mg sin θ; the normal force takes care of mg cos θ.'
        }
      }

      // pair: a spring pulled at both ends by equal hanging masses (or by one mass and a wall)
      var mg = h.step(100, 1000, 50), kp = h.step(20, 200, 5), mk = mg / 1000, Wp = mk * gv, xp = Wp / kp
      if (xp < 0.01 || xp > 0.30) return null
      var wall = h.chance(0.4), kpT = h.fix(kp, 0) + ' N/m', mgT = h.fix(mg, 0) + ' g'
      var setup = wall
        ? '<p>One end of a light spring (spring constant ' + kpT + ') is tied to a wall. The other end is tied to a light string that runs horizontally over a frictionless pulley and holds ' + art(mgT) + ' ' + mgT + ' mass hanging at rest. ' + G + '</p>'
        : '<p>A light spring (spring constant ' + kpT + ') is tied between two light strings. Each string runs over a frictionless pulley, one at each end of a table, and holds ' + art(mgT) + ' ' + mgT + ' mass hanging at rest. ' + G + '</p>'
      var figsP = pairFigs({ wall: wall, W: Wp, mTag: mgT, val: N,
        sceneAlt: wall ? 'A light spring held level over a table. Its left end is tied to a wall; its right end is tied to a string that runs over a pulley at the table’s edge and holds the ' + mgT + ' mass. The string pulls the spring to the right with T = ' + plainT(N(Wp)) + '. On the hanging mass: the string’s tension ' + plainT(N(Wp)) + ' up and gravity ' + plainT(N(Wp)) + ' down.'
          : 'A light spring held level over a table between two strings. Each string runs over a pulley at an edge of the table and holds a ' + mgT + ' mass. On the spring: a pull T = ' + plainT(N(Wp)) + ' to the left and a pull T = ' + plainT(N(Wp)) + ' to the right. On each mass: the string’s tension ' + plainT(N(Wp)) + ' up and gravity ' + plainT(N(Wp)) + ' down.',
        sceneCap: (wall ? 'The string pulls on the spring with the tension that holds up the mass; the wall holds the other end.' : 'Each string pulls on the spring with the tension that holds up one mass.') + ' On a hanging mass, ' + LT + ' = ' + LG + ' = ' + N(Wp) + '.',
        fbdAlt1: 'Free-body diagram of the ' + mgT + ' hanging mass: the string’s tension ' + plainT(N(Wp)) + ' up and gravity ' + plainT(N(Wp)) + ' down, the same length. The acceleration is zero.',
        fbdCap1: 'The hanging mass is at rest, so the tension in its string equals its weight, ' + N(Wp) + '.',
        fbdAlt2: 'Free-body diagram of the light spring: ' + (wall ? 'the wall pulls it left' : 'the left string pulls it left') + ' with ' + plainT(N(Wp)) + ' and the right string pulls it right with ' + plainT(N(Wp)) + ', the same length. No gravity arrow, because the spring is light. The acceleration is zero.',
        fbdCap2: 'The light spring is pulled with ' + N(Wp) + ' at each end. The net force on it is zero, but the spring force, the pull at either end, is ' + N(Wp) + '.' })
      return {
        explainFigures: figsP,
        stem: setup + stretchQ,
        correct: { text: C(xp), v: xp, why: (wall ? 'The hanging mass is at rest, so the string pulls on the spring with ' + mgS + ' = ' + N(Wp) + ', and the wall pulls back with the same force.'
          : 'Each hanging mass is at rest, so each string pulls on the spring with ' + mgS + ' = ' + N(Wp) + '.') + ' A spring pulled with ' + N(Wp) + ' at each end has spring force ' + N(Wp) + ', so ' + xS + ' = ' + N(Wp) + ' ÷ ' + kpT + ' = ' + C(xp) + '.' },
        wrong: [
          { text: C(2 * Wp / kp), v: 2 * Wp / kp, why: wall ? 'This adds the wall’s pull to the hanging weight. The wall pulls back with the same ' + N(Wp) + ' that the string pulls with, and a spring pulled with ' + h.v('F') + ' at each end has spring force ' + h.v('F') + ', not 2' + h.v('F') + '.'
            : 'This adds the two hanging weights. The spring is pulled with ' + N(Wp) + ' at each end, exactly as if one end were tied to a wall and the other pulled with ' + N(Wp) + '; the two pulls balance each other rather than add.' },
          { text: C(0), v: 0, why: 'This assumes the two equal pulls cancel and leave the spring unstretched. They cancel as the net force on the spring, but each one stretches it: the spring force all along it is ' + N(Wp) + '.' },
          { text: C(Wp / (2 * kp)), v: Wp / (2 * kp), why: 'This splits the weight between the two ends of the spring. Each end is pulled with the full ' + mgS + ' = ' + N(Wp) + ', and that is the spring force.' },
          { text: C(mk / kp), v: mk / kp, why: 'This uses the mass, ' + h.sig(mk, 3) + ' kg, in place of the weight. The string pulls with ' + mgS + ' = ' + N(Wp) + '.' },
          { text: C(mg * gv / kp), v: mg * gv / kp, why: 'This uses the mass in grams. Convert first: ' + mgT + ' = ' + h.sig(mk, 3) + ' kg, so the weight is ' + N(Wp) + '.' },
          { text: C(xp * 10), v: xp * 10, why: 'This converts meters to centimeters by multiplying by 1000. There are 100 cm in a meter, so ' + h.sig(xp, 3) + ' m = ' + C(xp) + '.' }
        ],
        solution: look('In the sketch, ' + (wall ? 'the string pulls the spring with the tension that holds up the ' + mgT + ' mass, ' + N(Wp) + ', and the wall holds the other end.' : 'each string pulls the spring with the tension that holds up one ' + mgT + ' mass, ' + N(Wp) + '.') + ' The free-body diagrams show a hanging mass (tension up, gravity down, equal) and the light spring, pulled with ' + N(Wp) + ' at each end.') +
          '<p>' + (wall ? 'The hanging mass is at rest, so the tension in the string equals its weight: ' : 'Each hanging mass is at rest, so the tension in its string equals its weight: ') + mgS + ' = ' + h.sig(mk, 3) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(Wp) + '.</p><p>The spring is pulled with ' + N(Wp) + ' at one end and ' + (wall ? 'held by the wall with ' + N(Wp) + ' at the other' : N(Wp) + ' at the other') + '. A spring pulled with ' + h.v('F') + ' at each end has spring force ' + h.v('F') + ' (not 2' + h.v('F') + '), just like a spring scale.</p><p>' + xS + ' = ' + N(Wp) + ' ÷ ' + kpT + ' = ' + h.sig(xp, 3) + ' m = ' + C(xp) + '.</p>',
        takeaway: 'A spring pulled with force F at each end stretches as if one end were tied to a wall: the spring force is F, not 2F or zero.'
      }
    }
  })

  // ===============================================================================================================
  // Figures for circular motion on level ground: a top view (as in the reviewed flat-turn example) and a side or rear view
  // free-body diagram with the center of the circle to the left.
  /** A car at the top of a flat curve, seen from above, moving left; friction and the acceleration point toward the center.
      o: { m, f, W, vL, aL, rL, val, sceneAlt, sceneCap, fbdAlt, fbdCap } */
  function curveFigs(o) {
    var cx = 180, cy = 190
    var its = [{ k: 'path', pts: arcPts(cx, cy, 118, 25, 155) }, { k: 'path', pts: arcPts(cx, cy, 142, 25, 155) },
      { k: 'path', pts: arcPts(cx, cy, 130, 25, 155), dash: true, muted: true },
      { k: 'dot', x: cx, y: cy }, { k: 'text', x: cx - 9, y: cy + 1, text: 'center', anchor: 'end', size: 11, muted: true },
      { k: 'measure', from: [q1(cx + 130 * Math.cos(30 * D2R)), q1(cy - 130 * Math.sin(30 * D2R))], to: [cx, cy], label: o.rL },
      { k: 'block', id: 'k', x: cx, y: 60, w: 40, h: 18, label: 'car' },
      { k: 'arrow', from: [cx + 16, 84], dir: 270, len: 42, kind: 'acc', label: o.aL },
      { k: 'forces', on: 'k', accel: { dir: 270 }, long: 56, list: [fc(eq(LFS, o.val(o.f)), 270, o.f)] },
      { k: 'arrow', from: [cx - 24, 60], dir: 180, len: 50, kind: 'vel', label: o.vL },
      { k: 'text', x: 322, y: 46, text: 'top view', anchor: 'end', size: 11, muted: true }]
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'cart', name: 'car', surface: true, w: 58, h: 26, accel: { dir: 180, label: LAC }, note: 'center of the curve: to the left', alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LN, o.val(o.W)), 90, o.W), fc(eq(LG, o.val(o.W)), 270, o.W), fc(eq(LFS, o.val(o.f)), 180, o.f)] })]
  }
  /** An object riding on a turntable, seen from above at the top of its circle as the turntable turns counterclockwise; and
      its free-body diagram seen from the side, center to the left, in units of mg (the mass is not given).
      o: { tag, rc, mu, vL, rL, sceneAlt, sceneCap, fbdAlt, fbdCap } */
  function turnFigs(o) {
    var cx = 170, cy = 160, rp = q1(50 + o.rc * 4), re = rp + 20, y0 = cy - rp
    var its = [{ k: 'path', pts: arcPts(cx, cy, rp, 0, 360), dash: true, muted: true },
      { k: 'path', pts: arcPts(cx, cy, re, 16, 64), arrow: true, muted: true },
      { k: 'text', x: q1(cx + (re + 8) * Math.cos(40 * D2R)), y: q1(cy - (re + 8) * Math.sin(40 * D2R)), text: 'turntable turns', anchor: 'start', size: 11, muted: true },
      { k: 'dot', x: cx, y: cy }, { k: 'text', x: cx - 9, y: cy + 1, text: 'center', anchor: 'end', size: 11, muted: true },
      { k: 'measure', from: [q1(cx + rp * Math.cos(-30 * D2R)), q1(cy - rp * Math.sin(-30 * D2R))], to: [cx, cy], label: o.rL },
      { k: 'ball', id: 'c', x: cx, y: y0, r: 8 },
      { k: 'forces', on: 'c', accel: { dir: 270 }, long: Math.min(44, rp - 36), list: [fc(LFS, 270, o.mu)] },
      { k: 'arrow', from: [cx + 16, y0 + 12], dir: 270, len: Math.min(34, rp - 40), kind: 'acc', label: LAC },
      { k: 'arrow', from: [cx - 12, y0], dir: 180, len: 44, kind: 'vel', label: o.vL },
      { k: 'text', x: cx + 12, y: y0 - 14, text: o.tag, anchor: 'start', size: 11, muted: true },
      { k: 'text', x: q1(cx + re + 10), y: q1(cy - re - 6), text: 'top view', anchor: 'start', size: 11, muted: true }]
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: o.tag, surface: true, w: 56, h: 20, accel: { dir: 180, label: LAC }, note: 'center of the turntable: to the left', alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LN, '<i>m</i><i>g</i>'), 90, 1), fc(eq(LG, '<i>m</i><i>g</i>'), 270, 1), fc(LFS, 180, o.mu)] })]
  }

  // ===============================================================================================================
  // 2.9  u2-c-flat-curve: friction supplies the centripetal force (top speed on a flat curve, coin on a turntable, friction needed).
  var TURN_OBJ = [['coin', 'coin'], ['small rubber eraser', 'eraser'], ['plastic toy figure', 'toy'], ['small wooden cube', 'cube']]
  define({
    id: 'u2-c-flat-curve', topic: '2.9', also: ['2.7'], skill: 'calc', difficulty: 2,
    title: 'Friction supplies the centripetal force: flat curves and turntables',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), mode = h.pick(['vmax', 'vmax', 'turn', 'turn', 'force', 'force'])
      var muS = h.v('μ', 's'), muK = h.v('μ', 'k'), vS = h.v('v'), rS = h.v('r'), mS = h.v('m'), gS = h.v('g')
      function V(x) { return h.sig(x, 3) + ' m/s' }
      function N(x) { return h.sig(x, 3) + ' N' }
      var v2r = vS + '<sup>2</sup>/' + rS

      if (mode === 'vmax') {
        var r = h.step(20, 200, 5), us = h.step(0.40, 0.90, 0.05), uk = h.clean(us - h.step(0.10, 0.30, 0.05)), m = h.step(900, 2000, 50)
        if (uk < 0.20) return null
        var diam = h.chance(0.35), v = Math.sqrt(us * gv * r), rT = h.fix(r, 0) + ' m'
        var where = diam ? 'a flat circular test track of diameter ' + h.fix(2 * r, 0) + ' m' : 'a flat (unbanked) curve of radius ' + rT
        var wrong = [
          { v: Math.sqrt(uk * gv * r), why: 'This uses the kinetic coefficient. Tires that roll without skidding do not slide on the road, so the friction holding the car on the curve is static, up to ' + muS + mS + gS + '.' },
          { v: Math.sqrt(us * r), why: 'This leaves out ' + gS + '. The maximum friction is ' + muS + mS + gS + ', so ' + mS + v2r + ' = ' + muS + mS + gS + ' gives ' + vS + '<sup>2</sup> = ' + muS + gS + rS + '.' },
          { v: us * gv * r, why: 'This is ' + vS + '<sup>2</sup>, not ' + vS + '. From ' + mS + v2r + ' = ' + muS + mS + gS + ', ' + vS + '<sup>2</sup> = ' + muS + gS + rS + ' = ' + h.sig(us * gv * r, 3) + ' m<sup>2</sup>/s<sup>2</sup>; take the square root.' },
          { v: Math.sqrt(gv * r), why: 'This sets the centripetal acceleration equal to ' + gS + ' and leaves out ' + muS + '. Friction supplies the centripetal force, and its maximum is ' + muS + mS + gS + ', so ' + v2r + ' = ' + muS + gS + '.' },
          { v: Math.sqrt(us * gv / r), why: 'This divides by ' + rS + ' instead of multiplying. From ' + v2r + ' = ' + muS + gS + ', multiply both sides by ' + rS + ': ' + vS + '<sup>2</sup> = ' + muS + gS + rS + '.' }
        ]
        if (diam) wrong.push({ v: Math.sqrt(us * gv * 2 * r), why: 'This uses the diameter, ' + h.fix(2 * r, 0) + ' m, as the radius. The radius of the track is half the diameter: ' + rT + '.' })
        var calc = vS + ' = √(' + muS + gS + rS + ') = √(' + muT(h, us) + ' × ' + gStr(gv) + ' ' + MS2 + ' × ' + rT + ') = ' + V(v)
        var Wc = m * gv, fmax = us * Wc
        var figsV = curveFigs({ W: Wc, f: fmax, val: N, vL: eq(LV, V(v)), aL: eq(LAC, h.sig(us * gv, 3) + ' ' + MS2), rL: eq('<i>r</i>', rT),
          sceneAlt: 'Top view of the flat curve of radius ' + rT + ' with its center marked. The car is at the top of the curve, moving to the left at its top speed, ' + plainT(V(v)) + '. Static friction from the road, ' + plainT(N(fmax)) + ', points down the page toward the center, and so does the acceleration.',
          sceneCap: 'Seen from above, at top speed. The velocity is along the curve, but friction from the road and the acceleration point toward the center.',
          fbdAlt: 'Free-body diagram of the car seen from behind, with the center of the curve to the left: the normal force ' + plainT(N(Wc)) + ' up and gravity ' + plainT(N(Wc)) + ' down, the same length, and static friction ' + plainT(N(fmax)) + ' to the left, toward the center. The acceleration points left.',
          fbdCap: 'The car seen from behind, center to the left. ' + LN + ' and ' + LG + ' cancel, so friction, at its maximum ' + muS + mS + gS + ' = ' + N(fmax) + ', is the whole net force.' })
        return {
          explainFigures: figsV,
          stem: '<p>' + Art(h.fix(m, 0)) + ' ' + h.fix(m, 0) + ' kg car drives around ' + where + '. The coefficients of friction between the tires and the dry road are ' + muS + ' = ' + muT(h, us) + ' and ' + muK + ' = ' + muT(h, uk) + '. ' + G + '</p><p>What is the greatest speed at which the car can go around without skidding?</p>',
          correct: { text: V(v), v: v, why: 'Static friction (the tires do not slide on the road) supplies the centripetal force, up to ' + muS + mS + gS + '. At top speed ' + mS + v2r + ' = ' + muS + mS + gS + ', so ' + calc + '. The mass cancels.' },
          wrong: wrong.map(function (w) { return { text: V(w.v), v: w.v, why: w.why } }),
          solution: look('In the top view, the car’s velocity is along the curve, but static friction from the road and the acceleration point toward the center. In the free-body diagram, seen from behind, ' + LN + ' and ' + LG + ' cancel, so friction is the whole net force; at top speed it is at its maximum, ' + muS + mS + gS + ' = ' + N(fmax) + ' for this car.') +
            '<p>On a flat curve the only horizontal force on the car is friction from the road, pointing toward the center. The tires roll without slipping, so this is static friction, at most ' + muS + h.v('F', 'N') + ' = ' + muS + mS + gS + '.' + (diam ? ' The radius is half the diameter: ' + rT + '.' : '') + '</p><p>At the greatest speed friction is at its maximum: ' + mS + v2r + ' = ' + muS + mS + gS + ', so ' + calc + '.</p><p>The mass cancels, so the ' + h.fix(m, 0) + ' kg is not needed.</p>',
          takeaway: 'On a flat curve static friction supplies the centripetal force; at the limit μ<sub>s</sub>mg = mv<sup>2</sup>/r, so the top speed √(μ<sub>s</sub>gr) does not depend on mass.'
        }
      }

      if (mode === 'turn') {
        var OBT = h.pick(TURN_OBJ), ob = OBT[1], rc = h.step(5, 15, 1), Nrev = h.pick([5, 10, 15, 20]), t = h.step(Nrev * 1.2, Nrev * 3.0, 0.5)
        var rm = rc / 100, T = t / Nrev, v2 = 2 * Math.PI * rm / T, mu = v2 * v2 / (gv * rm)
        if (mu < 0.05 || mu > 1.0) return null
        var Tt = h.sig(T, 3) + ' s', vT = V(v2), tT = h.fix(t, 1) + ' s', rmT = h.sig(rm, 2) + ' m'
        function M(x) { return x < 0.01 ? h.sig(x, 3, 'sci') : h.sig(x, 3) }
        var wrongT = [
          { v: mu / (4 * Math.PI * Math.PI), why: 'This uses ' + vS + ' = ' + rS + '/' + h.v('T') + '. In one period the ' + ob + ' travels the whole circumference, 2π' + rS + ', so ' + vS + ' = 2π' + rS + '/' + h.v('T') + ' = ' + vT + '.' },
          { v: mu / 4, why: 'This uses π' + rS + ' for the distance around the circle. The circumference is 2π' + rS + ' (or π times the diameter), so ' + vS + ' = 2π' + rS + '/' + h.v('T') + ' = ' + vT + '.' },
          { v: mu / (Nrev * Nrev), why: 'This uses the total time, ' + tT + ', as the period. The period is the time for one revolution: ' + h.v('T') + ' = ' + tT + ' ÷ ' + Nrev + ' = ' + Tt + '.' },
          { v: mu * gv, why: 'This sets ' + muS + ' equal to ' + v2r + ', the centripetal acceleration. Friction ' + muS + mS + gS + ' must supply ' + mS + v2r + ', so ' + muS + ' = ' + vS + '<sup>2</sup>/(' + gS + rS + ').' },
          { v: mu * 100, why: 'This leaves ' + rS + ' in centimeters. In SI units ' + rS + ' = ' + rmT + ', which gives ' + vS + ' = ' + vT + ' and a much smaller ' + muS + '.' },
          { v: v2 / (gv * rm), why: 'This uses ' + vS + ' instead of ' + vS + '<sup>2</sup> in the centripetal acceleration. The centripetal acceleration is ' + v2r + ', so ' + muS + ' = ' + vS + '<sup>2</sup>/(' + gS + rS + ').' }
        ]
        var figsT = turnFigs({ tag: ob, rc: rc, mu: mu, vL: eq(LV, vT), rL: eq('<i>r</i>', h.fix(rc, 0) + ' cm'),
          sceneAlt: 'Top view of the turntable turning counterclockwise (a curved arrow), with its center marked. The ' + ob + ' rides on a dashed circle of radius ' + h.fix(rc, 0) + ' cm and is shown at the top of it, moving to the left at ' + plainT(vT) + '. Static friction from the turntable points down the page toward the center, and so does the acceleration.',
          sceneCap: 'Seen from above. The ' + ob + ' moves along its circle, but friction from the turntable and the acceleration point toward the center.',
          fbdAlt: 'Free-body diagram of the ' + ob + ' seen from the side, with the center of the turntable to the left: the normal force mg up and gravity mg down, the same length, and static friction to the left, toward the center, of size mv²/r = ' + plainT(M(mu)) + ' mg' + (mu < 0.9 ? ' (a shorter arrow than gravity)' : '') + '. The acceleration points left.',
          fbdCap: 'The ' + ob + ' seen from the side, center to the left. ' + LN + ' and ' + LG + ' cancel, so static friction, ' + mS + v2r + ', is the whole net force; it can be at most ' + muS + mS + gS + '.' })
        return {
          explainFigures: figsT,
          stem: '<p>A ' + OBT[0] + ' sits ' + h.fix(rc, 0) + ' cm from the center of a horizontal turntable. The turntable turns at a steady rate, making ' + Nrev + ' revolutions in ' + tT + '. ' + G + '</p><p>What is the smallest coefficient of static friction between the ' + ob + ' and the turntable that keeps the ' + ob + ' from sliding?</p>',
          correct: { text: M(mu), v: mu, why: 'The period is ' + h.v('T') + ' = ' + tT + ' ÷ ' + Nrev + ' = ' + Tt + ', so ' + vS + ' = 2π' + rS + '/' + h.v('T') + ' = ' + vT + '. Static friction supplies ' + mS + v2r + ' and can be at most ' + muS + mS + gS + ', so ' + muS + ' = ' + vS + '<sup>2</sup>/(' + gS + rS + ') = ' + M(mu) + '.' },
          wrong: wrongT.map(function (w) { return { text: M(w.v), v: w.v, why: w.why } }),
          solution: look('In the top view, the ' + ob + ' rides around the dashed circle; its velocity is along the circle, but static friction from the turntable and the acceleration point toward the center. In the side-view free-body diagram ' + LN + ' and ' + LG + ' cancel, so friction is the whole net force, ' + mS + v2r + '.') +
            '<p>Period: ' + h.v('T') + ' = ' + tT + ' ÷ ' + Nrev + ' = ' + Tt + '. Speed: ' + vS + ' = 2π' + rS + '/' + h.v('T') + ' = 2π × ' + rmT + ' ÷ ' + Tt + ' = ' + vT + '.</p><p>Static friction is the only horizontal force on the ' + ob + ', so it supplies the centripetal force ' + mS + v2r + '. To keep the ' + ob + ' in place this must not exceed ' + muS + mS + gS + ', so ' + muS + ' ≥ ' + vS + '<sup>2</sup>/(' + gS + rS + ') = (' + vT + ')<sup>2</sup> ÷ (' + gStr(gv) + ' ' + MS2 + ' × ' + rmT + ') = ' + M(mu) + '.</p>',
          takeaway: 'For an object riding on a turntable, static friction supplies mv<sup>2</sup>/r; find v from 2πr/T with r in meters, and the mass cancels.'
        }
      }

      // force: friction needed on a flat curve at a given speed
      var mc = h.step(800, 2000, 50), kmh = h.chance(0.35), vv = kmh ? h.step(30, 90, 5) / 3.6 : h.step(8, 25, 1), vk = Math.round(vv * 3.6)
      var rc2 = h.step(30, 150, 5), dia = h.chance(0.4), us2 = h.step(0.50, 0.90, 0.05)
      var f = mc * vv * vv / rc2
      if (f > 0.85 * us2 * mc * gv || f < 0.15 * mc * gv) return null
      var vTxt = kmh ? h.fix(vk, 0) + ' km/h' : h.fix(vv, 0) + ' m/s', rT2 = h.fix(rc2, 0) + ' m'
      var whereF = dia ? 'around a flat circular track of diameter ' + h.fix(2 * rc2, 0) + ' m' : 'around a flat curve of radius ' + rT2
      var conv = kmh ? vS + ' = ' + vTxt + ' ÷ 3.6 = ' + V(vv) + '. ' : ''
      var wrongF = [
        { v: us2 * mc * gv, why: 'This is the maximum static friction the road could supply, ' + muS + mS + gS + '. Static friction is only as large as needed: here ' + mS + v2r + ' = ' + N(f) + '.' },
        { v: mc * gv, why: 'This sets friction equal to the car’s weight. The weight is vertical and balanced by the normal force; friction is horizontal and supplies the centripetal force, ' + mS + v2r + '.' },
        { v: mc * vv / rc2, why: 'This uses ' + vS + ' instead of ' + vS + '<sup>2</sup>. The centripetal acceleration is ' + v2r + ' = ' + h.sig(vv * vv / rc2, 3) + ' ' + MS2 + '.' },
        { v: vv * vv / rc2, why: 'This is the centripetal acceleration, ' + v2r + ', in ' + MS2 + ', not a force. Multiply by the car’s mass: ' + h.v('f') + ' = ' + mS + v2r + '.' },
        { v: mc * gv * vv * vv / rc2, why: 'This uses the car’s weight, ' + N(mc * gv) + ', in place of its mass. Newton’s second law needs the mass in kilograms: ' + h.v('f') + ' = ' + mS + v2r + '.' }
      ]
      if (dia) wrongF.push({ v: mc * vv * vv / (2 * rc2), why: 'This uses the diameter, ' + h.fix(2 * rc2, 0) + ' m, as the radius. The radius is half the diameter, ' + rT2 + '.' })
      if (kmh) wrongF.push({ v: mc * vk * vk / rc2, why: 'This uses the speed in km/h. Convert to SI first: ' + vTxt + ' ÷ 3.6 = ' + V(vv) + '.' })
      var calcF = h.v('f') + ' = ' + mS + v2r + ' = ' + h.fix(mc, 0) + ' kg × (' + V(vv) + ')<sup>2</sup> ÷ ' + rT2 + ' = ' + N(f)
      var Wf = mc * gv
      var figsF = curveFigs({ W: Wf, f: f, val: N, vL: eq(LV, V(vv)), aL: eq(LAC, h.sig(vv * vv / rc2, 3) + ' ' + MS2), rL: eq('<i>r</i>', rT2),
        sceneAlt: 'Top view of the flat curve of radius ' + rT2 + ' with its center marked. The car is at the top of the curve, moving to the left at ' + plainT(V(vv)) + '. Static friction from the road, ' + plainT(N(f)) + ', points down the page toward the center, and so does the acceleration.',
        sceneCap: 'Seen from above. The velocity is along the curve, but friction from the road and the acceleration point toward the center.',
        fbdAlt: 'Free-body diagram of the car seen from behind, with the center of the curve to the left: the normal force ' + plainT(N(Wf)) + ' up and gravity ' + plainT(N(Wf)) + ' down, the same length, and static friction ' + plainT(N(f)) + ' to the left, toward the center. The acceleration points left.',
        fbdCap: 'The car seen from behind, center to the left. ' + LN + ' and ' + LG + ' cancel, so friction, ' + N(f) + ', is the whole net force. It is less than the most the road can supply, ' + N(us2 * Wf) + '.' })
      return {
        explainFigures: figsF,
        stem: '<p>' + Art(h.fix(mc, 0)) + ' ' + h.fix(mc, 0) + ' kg car drives ' + whereF + ' at a steady ' + vTxt + '. The coefficient of static friction between the tires and the road is ' + muS + ' = ' + muT(h, us2) + '. ' + G + '</p><p>What is the magnitude of the friction force that the road exerts on the car?</p>',
        correct: { text: N(f), v: f, why: conv + 'Friction is the only horizontal force on the car, so it supplies the centripetal force: ' + calcF + '.' },
        wrong: pos(wrongF).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }),
        solution: look('In the top view, the car’s velocity is along the curve, but static friction from the road and the acceleration point toward the center. In the free-body diagram, seen from behind, ' + LN + ' and ' + LG + ' cancel (' + N(Wf) + ' each), so friction, ' + N(f) + ', is the whole net force.') +
          '<p>On a flat curve the road’s friction on the tires is the only horizontal force, and it points toward the center of the circle. It is static friction because the tires do not slide.</p><p>' + conv + (dia ? 'The radius is half the diameter, ' + rT2 + '. ' : '') + calcF + '.</p><p>Check: the most the road can supply is ' + muS + mS + gS + ' = ' + N(us2 * mc * gv) + ', so the car does not skid. Static friction supplies only what is needed.</p>',
        takeaway: 'On a flat curve friction supplies exactly mv<sup>2</sup>/r toward the center; μ<sub>s</sub>mg is only the most it can supply.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // Figures for vertical circles, after the reviewed examples: the arc with its center marked, the object, the forces on
  // it, its velocity and acceleration; and its free-body diagram.
  /** The rider upside down at the top of a loop, the seat over the rider. o: { Ns, Ws, rL, val, ... } */
  function loopTopFigs(o) {
    var cx = 150, cy = 175, R = 112
    var its = [{ k: 'path', pts: arcPts(cx, cy, R, 20, 160), dash: true, muted: true }, { k: 'dot', x: cx, y: cy },
      { k: 'text', x: cx + 9, y: cy + 1, text: 'center', anchor: 'start', size: 11, muted: true },
      { k: 'measure', from: [cx, cy], to: [q1(cx + R * Math.cos(150 * D2R)), q1(cy - R * Math.sin(150 * D2R))], label: o.rL },
      { k: 'ceiling', x1: 120, x2: 180, y: 50 }, { k: 'text', x: 188, y: 43, text: 'seat', anchor: 'start', size: 11, muted: true },
      { k: 'block', id: 'p', x: cx, y: 63, w: 50, h: 26, label: 'rider' },
      { k: 'forces', on: 'p', accel: { dir: 270 }, long: 50, list: [fc(LN, 270, o.Ns), fc(LG, 270, o.Ws)] },
      { k: 'arrow', from: [182, 63], dir: 0, len: 40, kind: 'vel', label: LV },
      { k: 'arrow', from: [226, 100], dir: 270, len: 32, kind: 'acc', label: LAC }]
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: 'rider', surface: 'above', accel: { dir: 270, label: LAC }, note: 'center of the loop: below', alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LN, o.val(o.Ns)), 270, o.Ns), fc(eq(LG, o.val(o.Ws)), 270, o.Ws)] })]
  }
  /** A car (or a passenger in it) at the crest of a hill whose arc has its center below. o: { car, Ns, Ws, rL, val, ... } */
  function crestFigs(o) {
    var cx = 170, cy = 236, R = 150, top = cy - R, its = [{ k: 'path', pts: arcPts(cx, cy, R, 50, 130) }, { k: 'dot', x: cx, y: cy },
      { k: 'text', x: cx + 9, y: cy + 1, text: 'center', anchor: 'start', size: 11, muted: true },
      { k: 'measure', from: [cx, cy], to: [q1(cx + R * Math.cos(58 * D2R)), q1(cy - R * Math.sin(58 * D2R))], label: o.rL },
      { k: 'cart', id: 'car', x: cx, ground: top, w: 72, h: 26, label: 'car' }]
    if (o.car) its.push({ k: 'forces', on: 'car', accel: { dir: 270 }, long: 44, list: [fc(LN, 90, o.Ns), fc(LG, 270, o.Ws)] },
      { k: 'arrow', from: [cx + 48, top - 25], dir: 0, len: 34, kind: 'vel', label: LV }, { k: 'arrow', from: [cx - 80, top - 44], dir: 270, len: 32, kind: 'acc', label: LAC })
    else its.push({ k: 'block', id: 'rd', x: cx, ground: top - 38, w: 50, h: 66 },
      { k: 'text', x: cx - 31, y: top - 71, text: 'passenger', anchor: 'end', size: 11, muted: true },
      { k: 'forces', on: 'rd', accel: { dir: 270 }, long: 24, from: 'center', list: [fc(LN, 90, o.Ns, { shift: -5 }), fc(LG, 270, o.Ws, { shift: -5 })] },
      { k: 'arrow', from: [cx + 34, top - 60], dir: 0, len: 30, kind: 'vel', label: LV }, { k: 'arrow', from: [cx - 100, top - 72], dir: 270, len: 32, kind: 'acc', label: LAC })
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd(o.car ? { body: 'cart', name: 'car', surface: true, w: 62, h: 26, accel: { dir: 270, label: LAC }, note: 'center of the hill’s arc: below', alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LN, o.val(o.Ns)), 90, o.Ns), fc(eq(LG, o.val(o.Ws)), 270, o.Ws)] }
        : { body: 'box', name: 'passenger', surface: true, w: 76, accel: { dir: 270, label: LAC }, note: 'center of the hill’s arc: below', alt: o.fbdAlt, caption: o.fbdCap,
          forces: [fc(eq(LN, o.val(o.Ns)), 90, o.Ns), fc(eq(LG, o.val(o.Ws)), 270, o.Ws)] })]
  }
  /** A passenger in a car at the bottom of a dip whose arc has its center overhead; forces in units of mg (n mg up, mg down).
      o: { n, nT, rL, ... } */
  function dipFigs(o) {
    var cx = 170, cy = 20, R = 150
    var its = [{ k: 'path', pts: arcPts(cx, cy, R, 222, 318) }, { k: 'dot', x: cx, y: cy },
      { k: 'text', x: cx + 9, y: cy + 1, text: 'center', anchor: 'start', size: 11, muted: true },
      { k: 'measure', from: [cx, cy], to: [q1(cx + R * Math.cos(314 * D2R)), q1(cy - R * Math.sin(314 * D2R))], label: o.rL },
      { k: 'cart', id: 'car', x: cx, ground: cy + R, w: 72, h: 26, label: 'car' },
      { k: 'block', id: 'rd', x: cx, ground: cy + R - 38, w: 50, h: 66 },
      { k: 'text', x: cx - 31, y: cy + R - 71, text: 'passenger', anchor: 'end', size: 11, muted: true },
      { k: 'forces', on: 'rd', accel: { dir: 90 }, long: 30, from: 'center', list: [fc(LN, 90, o.n, { shift: -5 }), fc(LG, 270, 1, { shift: -5 })] },
      { k: 'arrow', from: [cx + 34, cy + R - 60], dir: 0, len: 30, kind: 'vel', label: LV },
      { k: 'arrow', from: [cx - 100, cy + R - 50], dir: 90, len: 32, kind: 'acc', label: LAC }]
    return [scene(o.sceneAlt, o.sceneCap, its),
      fbd({ body: 'box', name: 'passenger', surface: true, w: 76, accel: { dir: 90, label: LAC }, note: 'center of the dip’s arc: straight up', alt: o.fbdAlt, caption: o.fbdCap,
        forces: [fc(eq(LN, o.nT + '<i>m</i><i>g</i>'), 90, o.n), fc(eq(LG, '<i>m</i><i>g</i>'), 270, 1)] })]
  }

  // ---------------------------------------------------------------------------------------------------------------
  // 2.9  u2-c-vertical: vertical circles (top of a loop, crest of a hill, bottom of a dip).
  define({
    id: 'u2-c-vertical', topic: '2.9', also: ['2.5', '2.2'], skill: 'forces', difficulty: 2,
    title: 'Vertical circles: top of a loop, crest of a hill, bottom of a dip',
    make: function (h) {
      var gv = gOf(h), G = useG(h, gv), mode = h.pick(['top', 'top', 'crest', 'crest', 'dip', 'dip'])
      var vS = h.v('v'), rS = h.v('r'), mS = h.v('m'), gS = h.v('g'), NS = h.v('F', 'N'), mgS = mS + gS
      var v2r = vS + '<sup>2</sup>/' + rS, gT = gStr(gv)
      function N(x) { return x === 0 ? '0 N' : h.sig(x, 3) + ' N' }
      function V(x) { return h.sig(x, 3) + ' m/s' }
      function A(x) { return h.sig(x, 3) + ' ' + MS2 }

      if (mode === 'top') {
        // Redraw speed and radius until v²/r is 2.1g to 3.3g (rejecting the whole question made this mode rare).
        var v, r, ac, tries
        for (tries = 0; tries < 40; tries++) { v = h.step(10, 22, 1); r = h.step(4, 16, 0.5); ac = v * v / r; if (ac >= 2.1 * gv && ac <= 3.3 * gv) break }
        if (tries === 40) return null
        var m = h.int(45, 95), diam = h.chance(0.4), Y = m * (ac - gv), rT = h.sig(r, 3) + ' m'
        var wrong = [
          { v: ac - gv, why: 'This is ' + v2r + ' − ' + gS + ' = ' + A(ac - gv) + ', an acceleration, not a force. Multiply by the rider’s mass: ' + NS + ' = ' + mS + '(' + v2r + ' − ' + gS + ').' },
          { v: m * gv * (ac - gv), why: 'This multiplies by the rider’s weight, ' + N(m * gv) + ', instead of the mass. Newton’s second law uses the mass in kilograms: ' + NS + ' = ' + mS + '(' + v2r + ' − ' + gS + ').' },
          { v: m * (ac + gv), why: 'This treats the top like the bottom of the loop. At the top, gravity points down toward the center and helps: ' + NS + ' + ' + mgS + ' = ' + mS + v2r + ', so ' + NS + ' = ' + mS + v2r + ' − ' + mgS + '.' },
          { v: m * ac, why: 'This leaves out gravity. At the top, gravity also points toward the center, so the seat only has to supply ' + mS + v2r + ' − ' + mgS + '.' },
          { v: m * gv, why: 'This assumes the seat pushes with the rider’s weight. At the top the seat force and gravity together provide the centripetal force: ' + NS + ' = ' + mS + '(' + v2r + ' − ' + gS + ').' },
          { v: 0, why: 'This assumes riders are weightless at the top of a loop. That is true only at the minimum speed, where ' + v2r + ' = ' + gS + '; here ' + v2r + ' = ' + A(ac) + ', more than ' + gS + '.' }
        ]
        if (diam) wrong.push({ v: m * (ac / 2 - gv), why: 'This uses the diameter, ' + h.sig(2 * r, 3) + ' m, as the radius. The radius of the loop is half the diameter, ' + rT + '.' })
        var calc = NS + ' = ' + mS + '(' + v2r + ' − ' + gS + ') = ' + m + ' kg × (' + h.sig(ac, 3) + ' − ' + gT + ') ' + MS2 + ' = ' + N(Y)
        var Wm = m * gv
        var figsTop = loopTopFigs({ Ns: Y, Ws: Wm, rL: eq('<i>r</i>', rT), val: N,
          sceneAlt: 'The top of the vertical loop of radius ' + rT + ', with the center of the loop below. The ' + m + ' kg rider is upside down with the seat over the rider, moving to the right at ' + h.fix(v, 0) + ' m/s. On the rider: the seat’s push ' + plainT(N(Y)) + ' down and gravity ' + plainT(N(Wm)) + ' down. The acceleration points down, toward the center.',
          sceneCap: 'At the top the riders are upside down: the seat is over them and the center of the loop is below, so the seat pushes down.',
          fbdAlt: 'Free-body diagram of the rider at the top of the loop, with the seat drawn on top: the seat’s push ' + plainT(N(Y)) + ' down and gravity ' + plainT(N(Wm)) + ' down, side by side. The acceleration points down, toward the center.',
          fbdCap: 'Both forces point down, toward the center: ' + NS + ' + ' + mgS + ' = ' + N(Y) + ' + ' + N(Wm) + ' = ' + mS + v2r + '.' })
        return {
          explainFigures: figsTop,
          stem: '<p>A roller-coaster car goes around a vertical loop of ' + (diam ? 'diameter ' + h.sig(2 * r, 3) + ' m' : 'radius ' + rT) + '. At the top of the loop the riders are upside down, and the car’s speed there is ' + h.fix(v, 0) + ' m/s. ' + G + '</p><p>What is the magnitude of the force that the seat exerts on ' + art(String(m)) + ' ' + m + ' kg rider at the top of the loop?</p>',
          correct: { text: N(Y), v: Y, why: 'At the top, gravity and the seat’s push both point down, toward the center: ' + NS + ' + ' + mgS + ' = ' + mS + v2r + '. With ' + v2r + ' = ' + A(ac) + ', ' + calc + '.' },
          wrong: pos(wrong.filter(function (w) { return w.v !== 0 })).concat(wrong.filter(function (w) { return w.v === 0 })).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }),
          solution: look('In the sketch, the rider is upside down at the top of the loop: the seat is over the rider’s head and the center of the loop is below. In the free-body diagram both forces point down, toward the center: the seat’s push, ' + N(Y) + ', and gravity, ' + N(Wm) + '. Together they supply ' + mS + v2r + '.') +
            '<p>At the top of the loop the center is below the rider. The forces on the rider are gravity ' + mgS + ' (down) and the seat’s push ' + NS + ' (also down, because the rider is upside down). Both point toward the center.</p><p>' + (diam ? 'Radius = half the diameter = ' + rT + '. ' : '') + 'Centripetal acceleration: ' + v2r + ' = (' + h.fix(v, 0) + ' m/s)<sup>2</sup> ÷ ' + rT + ' = ' + A(ac) + '.</p><p>' + NS + ' + ' + mgS + ' = ' + mS + v2r + ', so ' + calc + '.</p>',
          takeaway: 'At the top of a loop gravity and the seat force both point toward the center, so N = m(v<sup>2</sup>/r − g); at the bottom they oppose, N = m(v<sup>2</sup>/r + g).'
        }
      }

      if (mode === 'crest') {
        // Redraw speed and radius until v²/r is 0.2g to 0.45g (rejecting the whole question made this mode rare).
        var vc, rc, acc, triesC
        for (triesC = 0; triesC < 40; triesC++) { vc = h.step(5, 20, 1); rc = h.step(20, 80, 5); acc = vc * vc / rc; if (acc >= 0.2 * gv && acc <= 0.45 * gv) break }
        if (triesC === 40) return null
        var car = h.chance(0.5), mc = car ? h.step(900, 1800, 50) : h.int(50, 90), Yc = mc * (gv - acc)
        var whom = car ? 'the normal force that the road exerts on the car' : 'the force that the seat exerts on ' + art(String(mc)) + ' ' + mc + ' kg passenger'
        var calcC = NS + ' = ' + mS + '(' + gS + ' − ' + v2r + ') = ' + mc + ' kg × (' + gT + ' − ' + h.sig(acc, 3) + ') ' + MS2 + ' = ' + N(Yc)
        var Wcr = mc * gv, who = car ? 'car' : 'passenger', upF = car ? 'the normal force from the road' : 'the seat’s push'
        var figsC = crestFigs({ car: car, Ns: Yc, Ws: Wcr, rL: eq('<i>r</i>', h.fix(rc, 0) + ' m'), val: N,
          sceneAlt: (car ? 'The ' + mc + ' kg car' : 'A car with a ' + mc + ' kg passenger') + ' at the crest of the hill, moving to the right at ' + h.fix(vc, 0) + ' m/s. The road follows an arc of radius ' + h.fix(rc, 0) + ' m whose center is below. On the ' + who + ': ' + plainT(upF) + ' up, ' + plainT(N(Yc)) + ', shorter than gravity down, ' + plainT(N(Wcr)) + '. The acceleration points down, toward the center.',
          sceneCap: 'At the crest the center of the arc is below, so the acceleration points down and the upward force is less than the weight.',
          fbdAlt: 'Free-body diagram of the ' + who + ' at the crest: ' + plainT(upF) + ' ' + plainT(N(Yc)) + ' up, shorter than gravity ' + plainT(N(Wcr)) + ' down. The acceleration points down, toward the center.',
          fbdCap: LN + ' = ' + N(Yc) + ' is shorter than ' + LG + ' = ' + N(Wcr) + '; the difference, ' + mS + v2r + ', is the net force, down toward the center.' })
        return {
          explainFigures: figsC,
          stem: '<p>' + (car ? Art(String(mc)) + ' ' + mc + ' kg car' : 'A car') + ' drives over the top of a hill at a steady ' + h.fix(vc, 0) + ' m/s. Near the top, the road follows a circular arc of radius ' + h.fix(rc, 0) + ' m in a vertical plane. ' + G + '</p><p>What is the magnitude of ' + whom + ' at the top of the hill?</p>',
          correct: { text: N(Yc), v: Yc, why: 'At the crest the center of the arc is below, so the net force points down: ' + mgS + ' − ' + NS + ' = ' + mS + v2r + '. With ' + v2r + ' = ' + A(acc) + ', ' + calcC + '.' },
          wrong: [
            { text: N(mc * (gv + acc)), v: mc * (gv + acc), why: 'This treats the crest like the bottom of a dip. At the crest the center of the arc is below, so the net force points down and the upward force is less than ' + mgS + ': ' + mgS + ' − ' + NS + ' = ' + mS + v2r + '.' },
            { text: N(mc * gv), v: mc * gv, why: 'This ignores the circular motion. The ' + (car ? 'car' : 'passenger') + ' accelerates toward the center (down) at ' + v2r + ' = ' + A(acc) + ', so the upward force must be less than ' + mgS + '.' },
            { text: N(mc * (gv - vc / rc)), v: mc * (gv - vc / rc), why: 'This uses ' + vS + ' instead of ' + vS + '<sup>2</sup> in the centripetal acceleration. The centripetal acceleration is ' + v2r + ' = ' + A(acc) + '.' },
            { text: N(mc * acc), v: mc * acc, why: 'This sets the upward force equal to ' + mS + v2r + ', the net (centripetal) force. The net force is the difference between gravity and the upward force: ' + mgS + ' − ' + NS + ' = ' + mS + v2r + '.' },
            { text: N(gv - acc), v: gv - acc, why: 'This is ' + gS + ' − ' + v2r + ' = ' + A(gv - acc) + ', an acceleration, not a force. Multiply by the ' + (car ? 'car' : 'passenger') + '’s mass: ' + NS + ' = ' + mS + '(' + gS + ' − ' + v2r + ').' },
            { text: N(mc * gv * (gv - acc)), v: mc * gv * (gv - acc), why: 'This multiplies by the weight, ' + N(mc * gv) + ', instead of the mass. Newton’s second law uses the mass in kilograms: ' + NS + ' = ' + mS + '(' + gS + ' − ' + v2r + ').' },
            { text: N(0), v: 0, why: 'This assumes the ' + (car ? 'car' : 'passenger') + ' is weightless at the crest. That happens only if ' + v2r + ' reaches ' + gS + '; here ' + v2r + ' = ' + A(acc) + ', less than ' + gS + '.' }
          ],
          solution: look('In the sketch, the ' + who + ' is at the crest and the center of the arc is below, so the acceleration points down. In the free-body diagram the upward force, ' + upF + ', ' + N(Yc) + ', is shorter than gravity, ' + N(Wcr) + '; the difference is the net force toward the center.') +
            '<p>Forces on the ' + (car ? 'car' : 'passenger') + ': gravity ' + mgS + ' down and ' + (car ? 'the normal force from the road' : 'the seat’s push') + ' ' + NS + ' up. The motion follows a circle whose center is below, so the net force points down, toward the center.</p><p>' + v2r + ' = (' + h.fix(vc, 0) + ' m/s)<sup>2</sup> ÷ ' + h.fix(rc, 0) + ' m = ' + A(acc) + '.</p><p>' + mgS + ' − ' + NS + ' = ' + mS + v2r + ', so ' + calcC + ', less than the weight.</p>',
          takeaway: 'Over a hill crest the normal force is less than mg: mg − N = mv<sup>2</sup>/r. It drops to zero only when v<sup>2</sup>/r reaches g.'
        }
      }

      // dip: speed from the apparent weight at the bottom
      var rd = h.step(15, 60, 5), n = h.step(1.20, 1.90, 0.05), vd = Math.sqrt((n - 1) * gv * rd)
      var nT = h.fix(n, 2), n1T = h.fix(n - 1, 2), rdT = h.fix(rd, 0) + ' m'
      var calcD = vS + ' = √(' + n1T + gS + rS + ') = √(' + n1T + ' × ' + gT + ' ' + MS2 + ' × ' + rdT + ') = ' + V(vd)
      var figsDip = dipFigs({ n: n, nT: nT, rL: eq('<i>r</i>', rdT),
        sceneAlt: 'A car with a passenger at the lowest point of a dip whose arc, of radius ' + rdT + ', has its center straight up. The car moves to the right. On the passenger, drawn from her center: the seat’s push ' + nT + ' mg up, longer than gravity mg down. The acceleration points up, toward the center.',
        sceneCap: 'At the bottom of the dip the center is overhead, so the acceleration points up. The seat pushes up harder than gravity pulls down.',
        fbdAlt: 'Free-body diagram of the passenger at the bottom of the dip: the seat’s push ' + nT + ' mg straight up, longer than gravity mg straight down. The acceleration points up, toward the center of the arc.',
        fbdCap: LN + ' = ' + nT + mgS + ' is longer than ' + LG + ' = ' + mgS + '; the difference, ' + n1T + mgS + ' = ' + mS + v2r + ', is the net force, up toward the center.' })
      return {
        explainFigures: figsDip,
        stem: '<p>A car drives through a dip in the road at a steady speed. At the bottom, the road follows a circular arc of radius ' + rdT + ' in a vertical plane. At that point a passenger’s apparent weight (the force the seat exerts on her) is ' + nT + ' times her true weight. ' + G + '</p><p>How fast is the car moving at the bottom of the dip?</p>',
        correct: { text: V(vd), v: vd, why: 'At the bottom the center is above, so the net force points up: ' + NS + ' − ' + mgS + ' = ' + mS + v2r + '. With ' + NS + ' = ' + nT + mgS + ', ' + v2r + ' = ' + n1T + gS + ', so ' + calcD + '.' },
        wrong: [
          { text: V(Math.sqrt(n * gv * rd)), v: Math.sqrt(n * gv * rd), why: 'This sets ' + mS + v2r + ' equal to the whole seat force, ' + nT + mgS + '. Part of the seat force only cancels gravity; the net force is ' + NS + ' − ' + mgS + ' = ' + n1T + mgS + '.' },
          { text: V(Math.sqrt((n + 1) * gv * rd)), v: Math.sqrt((n + 1) * gv * rd), why: 'This adds gravity to the seat force, as at the top of a loop where both point toward the center. At the bottom gravity points away from the center: ' + NS + ' − ' + mgS + ' = ' + mS + v2r + '.' },
          { text: V((n - 1) * gv * rd), v: (n - 1) * gv * rd, why: 'This is ' + vS + '<sup>2</sup>, not ' + vS + '. From ' + v2r + ' = ' + n1T + gS + ', ' + vS + '<sup>2</sup> = ' + h.sig((n - 1) * gv * rd, 3) + ' m<sup>2</sup>/s<sup>2</sup>; take the square root.' },
          { text: V(Math.sqrt((n - 1) * rd)), v: Math.sqrt((n - 1) * rd), why: 'This leaves out ' + gS + '. The net force is (' + nT + ' − 1)' + mgS + ', so ' + v2r + ' = ' + n1T + ' × ' + gT + ' ' + MS2 + '.' },
          { text: V(Math.sqrt((n - 1) * gv / rd)), v: Math.sqrt((n - 1) * gv / rd), why: 'This divides by ' + rS + ' instead of multiplying. From ' + v2r + ' = ' + n1T + gS + ', ' + vS + '<sup>2</sup> = ' + n1T + gS + rS + '.' },
          { text: V((n - 1) * Math.sqrt(gv * rd)), v: (n - 1) * Math.sqrt(gv * rd), why: 'This takes the factor ' + n1T + ' outside the square root without taking its root. ' + vS + ' = √(' + n1T + ' × ' + gS + rS + '), and the whole product goes under the root.' }
        ],
        solution: look('In the sketch, the car is at the bottom of the dip and the center of the arc is straight up from the passenger, so her acceleration points up, toward the center. The seat pushes up with ' + nT + mgS + ' and gravity pulls down with ' + mgS + '; the difference, ' + n1T + mgS + ', is the net force.') +
          '<p>Forces on the passenger: gravity ' + mgS + ' down and the seat’s push ' + NS + ' = ' + nT + mgS + ' up. The center of the arc is above her, so the net force points up: ' + NS + ' − ' + mgS + ' = ' + mS + v2r + '.</p><p>' + nT + mgS + ' − ' + mgS + ' = ' + mS + v2r + ', so ' + v2r + ' = ' + n1T + gS + ' and ' + calcD + '. The passenger’s mass cancels.</p>',
        takeaway: 'At the bottom of a dip the seat must supply mg plus mv<sup>2</sup>/r, so the apparent weight exceeds the true weight by mv<sup>2</sup>/r.'
      }
    }
  })
})(typeof window !== 'undefined' ? window : globalThis)
