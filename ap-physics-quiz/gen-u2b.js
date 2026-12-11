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
        return {
          stem: stem,
          correct: { text: U(Y), v: Y, why: 'At a surface ' + law + ', so ' + what + ' scales by ' + factorTxt + '. ' + cap(what) + ' on the planet is ' + Xt + ' × ' + fT + ' = ' + U(Y) + '.' },
          wrong: wrong.map(function (w) { return { text: U(w.v), v: w.v, why: w.why } }),
          solution: '<p>' + (isG ? 'The free-fall acceleration at a surface is ' + h.v('g') + ' = ' + h.v('G') + h.v('M') + '/' + h.v('R') + '<sup>2</sup>' : 'Weight is the gravitational force at the surface, ' + law) + ', where ' + h.v('M') + ' and ' + h.v('R') + ' are the planet’s mass and radius. ' +
            (isG ? 'It does not depend on the object that falls.' : 'The ' + O.n + '’s own mass ' + h.v('m') + ' is the same on both worlds.') + '</p><p>Compared with Earth, ' + what + ' changes by ' + factorTxt + '.</p><p>On the planet: ' + Xt + ' × ' + fT + ' = ' + U(Y) + '.</p>',
          takeaway: take
        }
      }

      if (mode === 'rev') {
        var O2 = h.pick(PL_OBJ), Wp = h.roundSig(h.int(O2.W[0], O2.W[1]) * f, 3), WE = Wp / f
        return {
          stem: '<p>' + intro + ' On the planet’s surface, a ' + O2.n + ' weighs ' + N(Wp) + '.</p><p>What would the same ' + O2.n + ' weigh on Earth?</p>',
          correct: { text: N(WE), v: WE, why: 'The planet’s surface gravity is ' + factorTxt + ' times Earth’s, so the Earth weight is ' + N(Wp) + ' ÷ ' + fT + ' = ' + N(WE) + '.' },
          wrong: [
            { text: N(Wp * b / a), v: Wp * b / a, why: 'This uses the radius ratio without squaring it. Gravity goes as 1/' + h.v('R') + '<sup>2</sup>, so the planet’s gravity is ' + aT + ' ÷ ' + b2T + ' = ' + fT + ' times Earth’s; divide the planet weight by ' + fT + '.' },
            { text: N(Wp * f), v: Wp * f, why: 'This multiplies by the factor ' + fT + ' instead of dividing. That factor turns an Earth weight into a planet weight; going from the planet back to Earth, divide by it.' },
            { text: N(Wp / a), v: Wp / a, why: 'This divides by the mass ratio only and ignores the radius. Surface gravity also depends on 1/' + h.v('R') + '<sup>2</sup>, so the factor is ' + aT + ' ÷ ' + b2T + ' = ' + fT + '.' },
            { text: N(Wp * b2), v: Wp * b2, why: 'This corrects for the radius only and ignores the planet’s mass. Surface gravity is proportional to the mass too, so the factor is ' + aT + ' ÷ ' + b2T + ' = ' + fT + '.' },
            { text: N(Wp), v: Wp, why: 'This assumes the weight is the same on both worlds because the mass is. Weight is the gravitational pull of the planet, so it changes even though the mass does not.' }
          ],
          solution: '<p>Weight is the gravitational force at the surface, ' + law + '. The ' + O2.n + '’s mass is the same everywhere, so only ' + h.v('M') + '/' + h.v('R') + '<sup>2</sup> changes.</p><p>Planet compared with Earth: ' + factorTxt + '. So (planet weight) = ' + fT + ' × (Earth weight).</p><p>Earth weight = ' + N(Wp) + ' ÷ ' + fT + ' = ' + N(WE) + '.</p>',
          takeaway: take
        }
      }

      // pair: mass and weight on the planet
      var P = h.pick(PL_PAIR), gv2 = gOf(h), m = h.step(P.m[0], P.m[1], P.m[2]), WE2 = m * gv2, Wp2 = WE2 * f
      function MW(mm, ww) { return 'Mass ' + h.sig(mm, 3) + ' kg; weight ' + N(ww) }
      return {
        stem: '<p>' + intro + ' ' + P.full + ' a mass of ' + h.fix(m, 0) + ' kg. ' + 'Use ' + h.v('g') + ' = ' + gStr(gv2) + ' ' + MS2 + ' at Earth’s surface.' + '</p><p>What are the ' + P.n + '’s mass and weight on the surface of the planet?</p>',
        correct: { text: MW(m, Wp2), why: 'Mass does not depend on location, so it stays ' + h.fix(m, 0) + ' kg. The weight scales by ' + factorTxt + ': ' + N(WE2) + ' × ' + fT + ' = ' + N(Wp2) + '.' },
        wrong: [
          { text: MW(m * f, Wp2), why: 'This changes the mass along with the weight. Mass measures how much matter (inertia) the ' + P.n + ' has and is the same everywhere; only the weight, a gravitational force, changes.' },
          { text: MW(m, WE2), why: 'This keeps the Earth weight, ' + h.v('m') + h.v('g') + ' = ' + N(WE2) + '. Weight is the planet’s gravitational pull, which here is ' + fT + ' times as strong as Earth’s.' },
          { text: MW(m, WE2 * a / b), why: 'This divides by the radius ratio, ' + bT + ', without squaring it. Gravity goes as 1/' + h.v('R') + '<sup>2</sup>, so the factor is ' + aT + ' ÷ ' + b2T + ' = ' + fT + '.' },
          { text: MW(m, WE2 * b2 / a), why: 'This inverts the factor, comparing Earth with the planet. The planet’s surface gravity is ' + aT + ' ÷ ' + b2T + ' = ' + fT + ' times Earth’s, so multiply the Earth weight by ' + fT + '.' },
          { text: MW(m * f, WE2), why: 'This applies the gravity factor to the mass and leaves the weight unchanged. It is the other way round: the mass stays ' + h.fix(m, 0) + ' kg and the weight changes by the factor ' + fT + '.' }
        ],
        solution: '<p>Mass is the amount of matter (inertia), so it is ' + h.fix(m, 0) + ' kg everywhere.</p><p>Weight is the gravitational force ' + law + '. On Earth it is ' + h.v('m') + h.v('g') + ' = ' + h.fix(m, 0) + ' kg × ' + gStr(gv2) + ' ' + MS2 + ' = ' + N(WE2) + '. On the planet it changes by ' + factorTxt + '.</p><p>Weight on the planet = ' + N(WE2) + ' × ' + fT + ' = ' + N(Wp2) + '.</p>',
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
        { v: GM * k / (rkm * rkm), why: 'This leaves ' + h.v('r') + ' in kilometres. With ' + h.v('G') + ' in N·m<sup>2</sup>/kg<sup>2</sup>, distances must be in metres: ' + rT + ' = ' + rS + '.' }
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
      return {
        stem: '<p>' + who + ' ' + data + '</p><p>' + (field ? 'What is the magnitude of the gravitational field (the free-fall acceleration) due to ' + B.the + ' at the ' + craft + '’s altitude?'
          : 'What is the magnitude of the gravitational force that ' + B.the + ' exerts on the ' + craft + '?') + '</p>',
        correct: { text: U(Y), v: Y, why: rWhy + ' Then ' + calc + '.' },
        wrong: wrong.map(function (w) { return { text: U(w.v), v: w.v, why: w.why } }),
        solution: '<p>' + rWhy + '</p><p>' + calc + '.</p><p>' + extra + '</p>',
        takeaway: field ? 'The field ' + h.v('g') + ' = ' + h.v('G') + h.v('M') + '/' + h.v('r') + '<sup>2</sup> depends on the planet and the distance from its center, not on the object placed there.'
          : 'In Newton’s law of gravitation r is measured from the center: add the altitude to the radius, convert to metres, then square.'
      }
    }
  })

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
            solution: sol1 + '<p>The push, ' + Pt + ', is less than ' + N(fsM) + ', so the ' + obj + ' does not move. Static friction is only as large as it needs to be: with zero acceleration it exactly balances the push, so friction = ' + Pt + '.' +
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
          solution: sol1 + '<p>The push, ' + Pt + ', is larger than ' + N(fsM) + ', so the ' + obj + ' slides. Friction on a sliding object is kinetic: ' + muK + FN + ' = ' + muT(h, uk) + ' × ' + N(Nf) + ' = ' + N(fk) + '. It is less than the push, so the ' + obj + ' speeds up.</p>',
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
            solution: '<p>' + decide + 'static friction holds and the ' + ob + ' stays at rest.</p><p>With no acceleration, friction balances the along-slope component of gravity: ' + h.v('f') + ' = ' + mgS + ' sin ' + th + ' = ' + mrT + ' × ' + gStr(gv) + ' ' + MS2 + ' × sin ' + deg(h, ang) + ' = ' + N(fh) + '. This is less than the maximum, ' + muS + mgS + ' cos ' + th + ' = ' + N(us2 * Wr * c) + '.</p>',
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
          solution: '<p>' + decide + 'static friction cannot hold the ' + ob + ', and it slides down.</p><p>Friction on a sliding object is kinetic, and the normal force on a slope is ' + mgS + ' cos ' + th + ': ' + h.v('f') + ' = ' + muK + mgS + ' cos ' + th + ' = ' + muT(h, uk2) + ' × ' + mrT + ' × ' + gStr(gv) + ' ' + MS2 + ' × cos ' + deg(h, ang) + ' = ' + N(fs) + '.</p>',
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
      return {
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
        solution: '<p>Vertical forces on the ' + oq + ': gravity ' + mgS + ' = ' + N(Wq) + ' down, the rope’s vertical component ' + h.v('F') + ' sin ' + th + ' = ' + FT + ' × sin ' + deg(h, aq) + ' = ' + N(Fy) + ' up, and the normal force up. There is no vertical acceleration, so ' + FN + ' = ' + N(Wq) + ' − ' + N(Fy) + ' = ' + N(Nq) + '.</p><p>The ' + oq + ' slides, so friction is kinetic: ' + h.v('f') + ' = ' + muK + FN + ' = ' + muT(h, uk3) + ' × ' + N(Nq) + ' = ' + N(fq) + '.</p>',
        takeaway: 'A pull angled upward lifts part of the weight, so ' + FN + ' = ' + mgS + ' − ' + h.v('F') + ' sin θ, and kinetic friction μ<sub>k</sub>' + FN + ' is less than μ<sub>k</sub>' + mgS + '.'
      }
    }
  })

  // ---------------------------------------------------------------------------------------------------------------
  // 2.7  u2-f-direction: which way does friction point? Sliding up or down a ramp, or static friction on a truck bed.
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
        return {
          stem: stem,
          correct: { text: A(Y), v: Y, why: (up ? 'While the ' + ob + ' slides up, gravity’s component ' + mgS + ' sin ' + th + ' and kinetic friction ' + muK + mgS + ' cos ' + th + ' both point down the ramp. '
            : 'Gravity’s component ' + mgS + ' sin ' + th + ' points down the ramp and kinetic friction ' + muK + mgS + ' cos ' + th + ' points up it, against the sliding. ') + h.v('a') + ' = ' + form + ' = ' + num + ' = ' + A(Y) + '.' },
          wrong: pos(wrong).map(function (w) { return { text: A(w.v), v: w.v, why: w.why } }),
          solution: '<p>Friction opposes the sliding. The ' + ob + ' slides ' + (up ? 'up' : 'down') + ' the ramp, so kinetic friction points ' + (up ? 'down the ramp, the same way as' : 'up the ramp, against') + ' the along-ramp component of gravity. Perpendicular to the ramp, ' + h.v('F', 'N') + ' = ' + mgS + ' cos ' + th + ', so friction is ' + muK + mgS + ' cos ' + th + '.</p><p>Along the ramp: ' + h.v('m') + h.v('a') + ' = ' + mgS + ' sin ' + th + (up ? ' + ' : ' − ') + muK + mgS + ' cos ' + th + ', so ' + h.v('a') + ' = ' + form + ' = ' + num + ' = ' + A(Y) + '. The mass cancels.</p>',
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
      var mtT = kgT(h, mt)
      return {
        stem: '<p>' + Art(mtT) + ' ' + mtT + ' ' + T.item + ' sits on the ' + T.place + '. The coefficients of friction between the ' + it + ' and the floor of the ' + T.v + ' are ' + muS + ' = ' + muT(h, us2) + ' and ' + muK + ' = ' + muT(h, uk2) + '. The ' + T.v + ' ' + motion + ' with an acceleration of magnitude ' + A(a) + ', and the ' + it + ' does not slide. ' + G + '</p><p>What are the magnitude and direction of the friction force on the ' + it + '?</p>',
        correct: { text: N(f) + ', ' + good, why: 'The ' + it + ' moves with the ' + T.v + ', so it has the same acceleration, ' + A(a) + (speedUp ? ' forward' : ' backward') + '. Static friction is the only horizontal force on it, so it points ' + good + ' and equals ' + h.v('m') + h.v('a') + ' = ' + mtT + ' × ' + A(a) + ' = ' + N(f) + '.' },
        wrong: [
          { text: N(f) + ', ' + bad, must: true, why: speedUp ? 'This points friction backward, against the motion. Friction opposes slipping: the ' + it + ' tends to slide toward the back, so static friction pushes it forward, and it is the only force that can speed the ' + it + ' up.'
            : 'This points friction forward, along the motion. As the ' + T.v + ' slows, the ' + it + ' tends to keep going and slide forward, so static friction points toward the back; it is the only force that can slow the ' + it + ' down.' },
          { text: N(us2 * mt * gv) + ', ' + good, why: 'This assumes static friction is at its maximum, ' + muS + mgS + ' = ' + N(us2 * mt * gv) + '. Static friction supplies only what the ' + it + ' needs to accelerate with the ' + T.v + ': ' + h.v('m') + h.v('a') + ' = ' + N(f) + '.' },
          { text: N(uk2 * mt * gv) + ', ' + good, why: 'This uses kinetic friction, ' + muK + mgS + ', but the ' + it + ' does not slip on the floor. Static friction supplies exactly ' + h.v('m') + h.v('a') + ' = ' + N(f) + '.' },
          { text: '0 N (no friction acts)', why: 'This assumes there is no friction because the ' + it + ' does not move relative to the ' + T.v + '. The ' + it + ' accelerates along with the ' + T.v + ', so a net horizontal force must act on it, and only friction can supply it.' }
        ],
        solution: '<p>The ' + it + ' does not slide, so it has the ' + T.v + '’s acceleration: ' + A(a) + ' ' + (speedUp ? 'forward' : 'backward') + '. The only horizontal force on it is static friction from the floor, so that friction must point ' + good + '.</p><p>' + h.v('f') + ' = ' + h.v('m') + h.v('a') + ' = ' + mtT + ' × ' + A(a) + ' = ' + N(f) + '.</p><p>Check: the maximum static friction is ' + muS + mgS + ' = ' + N(us2 * mt * gv) + ', which is more than ' + N(f) + ', so the ' + it + ' indeed stays put. Static friction is only as large as needed.</p>',
        takeaway: 'Static friction points whichever way prevents slipping; on a vehicle that speeds up it pushes the cargo forward, and it is only as large as m<i>a</i> requires.'
      }
    }
  })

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
          { v: W / xc, why: 'This leaves the stretch in centimetres, which gives N/cm. Convert first: ' + cm(xc) + ' = ' + xmT + ', then ' + kS + ' = ' + N(W) + ' ÷ ' + xmT + '.' },
          { v: mk / xm, why: 'This divides the mass, ' + h.sig(mk, 3) + ' kg, by the stretch. The spring force balances the weight, ' + mgS + ' = ' + N(W) + ', so use the weight in newtons.' },
          { v: mg * gv / xm, why: 'This uses the mass in grams. Convert first: ' + h.fix(mg, 0) + ' g = ' + h.sig(mk, 3) + ' kg, so the weight is ' + N(W) + '.' },
          { v: W / (xc / 1000), why: 'This converts centimetres to metres by dividing by 1000. There are 100 cm in a metre, so ' + cm(xc) + ' = ' + xmT + '.' },
          { v: W / (L0 / 100), why: 'This divides by the natural length, ' + cm(L0) + '. The spring force depends on how far the spring is stretched beyond its natural length, which is ' + cm(xc) + '.' }
        ]
        return {
          stem: '<p>In a lab, a spring hangs from a stand next to a meter stick. With nothing attached, the spring is ' + cm(L0) + ' long. When ' + art(h.fix(mg, 0)) + ' ' + h.fix(mg, 0) + ' g mass is hung from it and comes to rest, the spring is ' + cm(L) + ' long. ' + G + '</p><p>What is the spring constant of the spring?</p>',
          correct: { text: K(k), v: k, why: 'At rest the spring force balances the weight: ' + kS + xS + ' = ' + mgS + ', with ' + xS + ' = ' + cm(L) + ' − ' + cm(L0) + ' = ' + cm(xc) + ' = ' + xmT + '. So ' + kS + ' = ' + N(W) + ' ÷ ' + xmT + ' = ' + K(k) + '.' },
          wrong: wrong.map(function (w) { return { text: K(w.v), v: w.v, why: w.why } }),
          solution: '<p>The mass hangs at rest, so the spring force balances its weight: ' + kS + xS + ' = ' + mgS + ' = ' + h.sig(mk, 3) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(W) + '.</p><p>' + xS + ' is the stretch beyond the natural length: ' + cm(L) + ' − ' + cm(L0) + ' = ' + cm(xc) + ' = ' + xmT + '.</p><p>' + kS + ' = ' + mgS + ' ÷ ' + xS + ' = ' + N(W) + ' ÷ ' + xmT + ' = ' + K(k) + '.</p>',
          takeaway: 'In Hooke’s law x is the stretch beyond the natural length, in metres; for a mass hanging at rest, kx = mg.'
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
          { v: Wd / dL, why: 'This leaves the change in length in centimetres, which gives N/cm. Convert first: ' + cm(dL) + ' = ' + dLmT + '.' },
          { v: dm * gv / dLm, why: 'This uses the added mass in grams. Convert first: ' + h.fix(dm, 0) + ' g = ' + h.sig(dm / 1000, 3) + ' kg, whose weight is ' + N(Wd) + '.' },
          { v: Wd / (dL / 1000), why: 'This converts centimetres to metres by dividing by 1000. There are 100 cm in a metre, so ' + cm(dL) + ' = ' + dLmT + '.' },
          { v: W1 / (L1 / 100), why: 'This uses only the first measurement and treats ' + cm(L1) + ' as the stretch. That length includes the spring’s natural length, which is not given, so compare the two measurements instead.' }
        ]
        return {
          stem: '<p>A student hangs ' + art(h.fix(m1, 0)) + ' ' + h.fix(m1, 0) + ' g mass from a spring, and at rest the spring is ' + cm(L1) + ' long. She replaces it with ' + art(h.fix(m2, 0)) + ' ' + h.fix(m2, 0) + ' g mass, and at rest the spring is ' + cm(L2) + ' long. ' + G + '</p><p>What is the spring constant of the spring?</p>',
          correct: { text: K(k2), v: k2, why: 'The extra ' + h.fix(dm, 0) + ' g adds a weight of ' + N(Wd) + ' and stretches the spring a further ' + cm(dL) + ' = ' + dLmT + ', so ' + kS + ' = Δ' + h.v('F') + ' ÷ Δ' + xS + ' = ' + N(Wd) + ' ÷ ' + dLmT + ' = ' + K(k2) + '.' },
          wrong: wrong2.map(function (w) { return { text: K(w.v), v: w.v, why: w.why } }),
          solution: '<p>The natural length is not given, so work with changes. Hooke’s law holds for each load, so the change in spring force equals ' + kS + ' times the change in length: Δ' + h.v('F') + ' = ' + kS + 'Δ' + xS + '.</p><p>Δ' + h.v('F') + ' = Δ' + h.v('m') + h.v('g') + ' = ' + h.sig(dm / 1000, 3) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(Wd) + '. Δ' + xS + ' = ' + cm(L2) + ' − ' + cm(L1) + ' = ' + cm(dL) + ' = ' + dLmT + '.</p><p>' + kS + ' = ' + N(Wd) + ' ÷ ' + dLmT + ' = ' + K(k2) + '.</p>',
          takeaway: 'When the natural length is unknown, use changes: k = (change in force) ÷ (change in length), with the length in metres.'
        }
      }

      // graph: force against spring length; the line meets the length axis at the natural length
      var L0g = h.pick([4, 8, 12]), dLg = h.pick([12, 16, 20, 24]), Fe = h.pick([2, 3, 4, 5, 6, 8, 10, 12])
      var Le = L0g + dLg, kg = Fe / (dLg / 100), xmax = Le + 4
      var xt = [], yt = [], ystep = Fe <= 6 ? 1 : 2, ymax = Fe + ystep
      for (var i = 0; i <= xmax; i += 4) xt.push(i)
      for (var j = 0; j <= ymax; j += ystep) yt.push(j)
      var dLgm = dLg / 100, dLgT = h.sig(dLgm, 3) + ' m'
      var fig = { type: 'xy', alt: 'Graph of applied force in newtons against spring length in centimetres. A straight line starts at 0 N at a length of ' + L0g + ' cm and rises steadily to ' + Fe + ' N at a length of ' + Le + ' cm, passing through ' + h.clean(Fe / 2) + ' N at ' + (L0g + dLg / 2) + ' cm.',
        xLabel: 'Spring length (cm)', yLabel: 'Applied force (N)', x: { min: 0, max: xmax, ticks: xt }, y: { min: 0, max: ymax, ticks: yt },
        series: [{ pts: [[L0g, 0], [L0g + dLg / 2, Fe / 2], [Le, Fe]], mode: 'line points' }], grid: true }
      var wrong3 = [
        { v: Fe / (Le / 100), why: 'This divides a force by the whole length read from the axis, as if the line went through the origin. The force is zero at ' + L0g + ' cm, the natural length, so use the slope: Δ' + h.v('F') + ' ÷ Δ' + xS + '.' },
        { v: kg / 100, why: 'This is the slope in newtons per centimetre. Convert the run to metres first: ' + dLg + ' cm = ' + dLgT + ', so ' + kS + ' = ' + Fe + ' N ÷ ' + dLgT + '.' },
        { v: dLgm / Fe, why: 'This is run over rise, Δ' + xS + ' ÷ Δ' + h.v('F') + '. The spring constant is force per unit stretch, so it is rise (force) over run (length).' },
        { v: kg * 10, why: 'This converts centimetres to metres by dividing by 1000. There are 100 cm in a metre, so the ' + dLg + ' cm run is ' + dLgT + '.' },
        { v: Fe / (L0g / 100), why: 'This divides by the natural length, the point where the line meets the length axis. The stretch that needs ' + Fe + ' N is ' + Le + ' cm − ' + L0g + ' cm = ' + dLg + ' cm.' }
      ]
      return {
        skill: 'graph',
        stem: '<p>A student pulls on a spring with different forces and measures the spring’s length for each force. Her results are shown in the graph below.</p>',
        figures: [fig],
        ask: '<p>What is the spring constant of the spring?</p>',
        correct: { text: K(kg), v: kg, why: kS + ' is the slope of the force–length line: Δ' + h.v('F') + ' ÷ Δ' + xS + ' = (' + Fe + ' N − 0 N) ÷ (' + Le + ' cm − ' + L0g + ' cm) = ' + Fe + ' N ÷ ' + dLgT + ' = ' + K(kg) + '.' },
        wrong: wrong3.map(function (w) { return { text: K(w.v), v: w.v, why: w.why } }),
        solution: '<p>Hooke’s law ' + h.v('F') + ' = ' + kS + xS + ' uses the stretch ' + xS + ' beyond the natural length. On a force–length graph the line meets the length axis at the natural length, ' + L0g + ' cm, not at the origin, and its slope is ' + kS + '.</p><p>Slope = Δ' + h.v('F') + ' ÷ Δ(length) = (' + Fe + ' N − 0 N) ÷ (' + Le + ' cm − ' + L0g + ' cm) = ' + Fe + ' N ÷ ' + dLg + ' cm = ' + Fe + ' N ÷ ' + dLgT + ' = ' + K(kg) + '.</p>',
        takeaway: 'The spring constant is the slope of a force–length graph in N/m; the line meets the length axis at the natural length, not at the origin.'
      }
    }
  })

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
          { v: x / 100, why: 'This solves ' + kS + xS + ' = ' + muK + mgS + ' correctly but leaves the answer in metres: ' + h.sig(x, 3) + ' m is ' + C(x) + ', not ' + h.sig(x, 3) + ' cm.' },
          { v: x * 10, why: 'This converts metres to centimetres by multiplying by 1000. There are 100 cm in a metre, so ' + h.sig(x, 3) + ' m = ' + C(x) + '.' }
        ]
        if (!acc) wrong.push({ v: 0, zero: true, why: 'This assumes no force is needed to keep the ' + ob + ' moving at constant velocity. The net force is zero, but friction acts, so the spring must pull with ' + N(fk) + ' to cancel it.' })
        return {
          stem: stem,
          correct: { text: C(x), v: x, why: (acc ? 'Horizontally, ' + kS + xS + ' − ' + muK + mgS + ' = ' + h.v('m') + h.v('a') + ', so ' + kS + xS + ' = ' + N(m * a) + ' + ' + N(fk) + ' = ' + N(Fs) + '.'
            : 'At constant velocity the net force is zero, so the spring force balances kinetic friction: ' + kS + xS + ' = ' + fkTxt + '.') + ' Then ' + xS + ' = ' + N(Fs) + ' ÷ ' + kT + ' = ' + h.sig(x, 3) + ' m = ' + C(x) + '.' },
          wrong: wrong.filter(function (w) { return w.zero || w.v > 0 }).map(function (w) { return { text: C(w.v), v: w.v, why: w.why } }),
          solution: '<p>Horizontal forces on the ' + ob + ': the spring pulls forward with ' + kS + xS + ', and kinetic friction (it slides) pulls backward with ' + fkTxt + '. Vertically, ' + h.v('F', 'N') + ' = ' + mgS + '.</p><p>' +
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
        return {
          stem: '<p>' + Art(mrT) + ' ' + mrT + ' ' + obr + ' is held at rest on a frictionless ramp inclined at ' + aT + ' to the horizontal by a spring (spring constant ' + krT + '). The spring is attached to the top of the ramp and lies parallel to the ramp’s surface. ' + G + '</p>' + stretchQ,
          correct: { text: C(xr), v: xr, why: 'Along the ramp the spring balances the component of gravity down the slope: ' + kS + xS + ' = ' + mgS + ' sin ' + th + ' = ' + N(Wr) + ' × sin ' + aT + ' = ' + N(Wr * s) + ', so ' + xS + ' = ' + N(Wr * s) + ' ÷ ' + krT + ' = ' + C(xr) + '.' },
          wrong: [
            { text: C(Wr / kr), v: Wr / kr, why: 'This makes the spring hold the ' + obr + '’s full weight. The ramp’s normal force supports part of it; the spring balances only the component along the ramp, ' + mgS + ' sin ' + th + '.' },
            { text: C(Wr * c / kr), v: Wr * c / kr, why: 'This uses cos ' + th + ' for the component along the ramp. With ' + th + ' measured from the horizontal, the along-ramp component of gravity is ' + mgS + ' sin ' + th + '; ' + mgS + ' cos ' + th + ' is balanced by the normal force.' },
            { text: C(Wr / (kr * s)), v: Wr / (kr * s), why: 'This divides by sin ' + th + ' instead of multiplying. The along-ramp component of gravity is smaller than the weight: ' + kS + xS + ' = ' + mgS + ' sin ' + th + '.' },
            { text: C(mr * s / kr), v: mr * s / kr, why: 'This uses the mass, ' + mrT + ', in place of the weight. The along-ramp component of gravity is ' + mgS + ' sin ' + th + ' = ' + N(Wr * s) + '.' },
            { text: C(xr / 100), v: xr / 100, why: 'This solves ' + kS + xS + ' = ' + mgS + ' sin ' + th + ' correctly but leaves the answer in metres: ' + h.sig(xr, 3) + ' m is ' + C(xr) + '.' },
            { text: C(xr * 10), v: xr * 10, why: 'This converts metres to centimetres by multiplying by 1000. There are 100 cm in a metre, so ' + h.sig(xr, 3) + ' m = ' + C(xr) + '.' }
          ],
          solution: '<p>Forces on the ' + obr + ': gravity ' + mgS + ' (down), the normal force (perpendicular to the ramp) and the spring force ' + kS + xS + ' (up the ramp). Tilt the axes to match the ramp.</p><p>Along the ramp, gravity’s component is ' + mgS + ' sin ' + th + ' = ' + mrT + ' × ' + gStr(gv) + ' ' + MS2 + ' × sin ' + aT + ' = ' + N(Wr * s) + '. The ' + obr + ' is at rest, so ' + kS + xS + ' = ' + N(Wr * s) + ' and ' + xS + ' = ' + N(Wr * s) + ' ÷ ' + krT + ' = ' + h.sig(xr, 3) + ' m = ' + C(xr) + '.</p>',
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
      return {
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
          { text: C(xp * 10), v: xp * 10, why: 'This converts metres to centimetres by multiplying by 1000. There are 100 cm in a metre, so ' + h.sig(xp, 3) + ' m = ' + C(xp) + '.' }
        ],
        solution: '<p>' + (wall ? 'The hanging mass is at rest, so the tension in the string equals its weight: ' : 'Each hanging mass is at rest, so the tension in its string equals its weight: ') + mgS + ' = ' + h.sig(mk, 3) + ' kg × ' + gStr(gv) + ' ' + MS2 + ' = ' + N(Wp) + '.</p><p>The spring is pulled with ' + N(Wp) + ' at one end and ' + (wall ? 'held by the wall with ' + N(Wp) + ' at the other' : N(Wp) + ' at the other') + '. A spring pulled with ' + h.v('F') + ' at each end has spring force ' + h.v('F') + ' (not 2' + h.v('F') + '), just like a spring scale.</p><p>' + xS + ' = ' + N(Wp) + ' ÷ ' + kpT + ' = ' + h.sig(xp, 3) + ' m = ' + C(xp) + '.</p>',
        takeaway: 'A spring pulled with force F at each end stretches as if one end were tied to a wall: the spring force is F, not 2F or zero.'
      }
    }
  })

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
        return {
          stem: '<p>' + Art(h.fix(m, 0)) + ' ' + h.fix(m, 0) + ' kg car drives around ' + where + '. The coefficients of friction between the tires and the dry road are ' + muS + ' = ' + muT(h, us) + ' and ' + muK + ' = ' + muT(h, uk) + '. ' + G + '</p><p>What is the greatest speed at which the car can go around without skidding?</p>',
          correct: { text: V(v), v: v, why: 'Static friction (the tires do not slide on the road) supplies the centripetal force, up to ' + muS + mS + gS + '. At top speed ' + mS + v2r + ' = ' + muS + mS + gS + ', so ' + calc + '. The mass cancels.' },
          wrong: wrong.map(function (w) { return { text: V(w.v), v: w.v, why: w.why } }),
          solution: '<p>On a flat curve the only horizontal force on the car is friction from the road, pointing toward the center. The tires roll without slipping, so this is static friction, at most ' + muS + h.v('F', 'N') + ' = ' + muS + mS + gS + '.' + (diam ? ' The radius is half the diameter: ' + rT + '.' : '') + '</p><p>At the greatest speed friction is at its maximum: ' + mS + v2r + ' = ' + muS + mS + gS + ', so ' + calc + '.</p><p>The mass cancels, so the ' + h.fix(m, 0) + ' kg is not needed.</p>',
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
          { v: mu * 100, why: 'This leaves ' + rS + ' in centimetres. In SI units ' + rS + ' = ' + rmT + ', which gives ' + vS + ' = ' + vT + ' and a much smaller ' + muS + '.' },
          { v: v2 / (gv * rm), why: 'This uses ' + vS + ' instead of ' + vS + '<sup>2</sup> in the centripetal acceleration. The centripetal acceleration is ' + v2r + ', so ' + muS + ' = ' + vS + '<sup>2</sup>/(' + gS + rS + ').' }
        ]
        return {
          stem: '<p>A ' + OBT[0] + ' sits ' + h.fix(rc, 0) + ' cm from the center of a horizontal turntable. The turntable turns at a steady rate, making ' + Nrev + ' revolutions in ' + tT + '. ' + G + '</p><p>What is the smallest coefficient of static friction between the ' + ob + ' and the turntable that keeps the ' + ob + ' from sliding?</p>',
          correct: { text: M(mu), v: mu, why: 'The period is ' + h.v('T') + ' = ' + tT + ' ÷ ' + Nrev + ' = ' + Tt + ', so ' + vS + ' = 2π' + rS + '/' + h.v('T') + ' = ' + vT + '. Static friction supplies ' + mS + v2r + ' and can be at most ' + muS + mS + gS + ', so ' + muS + ' = ' + vS + '<sup>2</sup>/(' + gS + rS + ') = ' + M(mu) + '.' },
          wrong: wrongT.map(function (w) { return { text: M(w.v), v: w.v, why: w.why } }),
          solution: '<p>Period: ' + h.v('T') + ' = ' + tT + ' ÷ ' + Nrev + ' = ' + Tt + '. Speed: ' + vS + ' = 2π' + rS + '/' + h.v('T') + ' = 2π × ' + rmT + ' ÷ ' + Tt + ' = ' + vT + '.</p><p>Static friction is the only horizontal force on the ' + ob + ', so it supplies the centripetal force ' + mS + v2r + '. To keep the ' + ob + ' in place this must not exceed ' + muS + mS + gS + ', so ' + muS + ' ≥ ' + vS + '<sup>2</sup>/(' + gS + rS + ') = (' + vT + ')<sup>2</sup> ÷ (' + gStr(gv) + ' ' + MS2 + ' × ' + rmT + ') = ' + M(mu) + '.</p>',
          takeaway: 'For an object riding on a turntable, static friction supplies mv<sup>2</sup>/r; find v from 2πr/T with r in metres, and the mass cancels.'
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
      return {
        stem: '<p>' + Art(h.fix(mc, 0)) + ' ' + h.fix(mc, 0) + ' kg car drives ' + whereF + ' at a steady ' + vTxt + '. The coefficient of static friction between the tires and the road is ' + muS + ' = ' + muT(h, us2) + '. ' + G + '</p><p>What is the magnitude of the friction force that the road exerts on the car?</p>',
        correct: { text: N(f), v: f, why: conv + 'Friction is the only horizontal force on the car, so it supplies the centripetal force: ' + calcF + '.' },
        wrong: pos(wrongF).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }),
        solution: '<p>On a flat curve the road’s friction on the tires is the only horizontal force, and it points toward the center of the circle. It is static friction because the tires do not slide.</p><p>' + conv + (dia ? 'The radius is half the diameter, ' + rT2 + '. ' : '') + calcF + '.</p><p>Check: the most the road can supply is ' + muS + mS + gS + ' = ' + N(us2 * mc * gv) + ', so the car does not skid. Static friction supplies only what is needed.</p>',
        takeaway: 'On a flat curve friction supplies exactly mv<sup>2</sup>/r toward the center; μ<sub>s</sub>mg is only the most it can supply.'
      }
    }
  })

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
        return {
          stem: '<p>A roller-coaster car goes around a vertical loop of ' + (diam ? 'diameter ' + h.sig(2 * r, 3) + ' m' : 'radius ' + rT) + '. At the top of the loop the riders are upside down, and the car’s speed there is ' + h.fix(v, 0) + ' m/s. ' + G + '</p><p>What is the magnitude of the force that the seat exerts on ' + art(String(m)) + ' ' + m + ' kg rider at the top of the loop?</p>',
          correct: { text: N(Y), v: Y, why: 'At the top, gravity and the seat’s push both point down, toward the center: ' + NS + ' + ' + mgS + ' = ' + mS + v2r + '. With ' + v2r + ' = ' + A(ac) + ', ' + calc + '.' },
          wrong: pos(wrong.filter(function (w) { return w.v !== 0 })).concat(wrong.filter(function (w) { return w.v === 0 })).map(function (w) { return { text: N(w.v), v: w.v, why: w.why } }),
          solution: '<p>At the top of the loop the center is below the rider. The forces on the rider are gravity ' + mgS + ' (down) and the seat’s push ' + NS + ' (also down, because the rider is upside down). Both point toward the center.</p><p>' + (diam ? 'Radius = half the diameter = ' + rT + '. ' : '') + 'Centripetal acceleration: ' + v2r + ' = (' + h.fix(v, 0) + ' m/s)<sup>2</sup> ÷ ' + rT + ' = ' + A(ac) + '.</p><p>' + NS + ' + ' + mgS + ' = ' + mS + v2r + ', so ' + calc + '.</p>',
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
        return {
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
          solution: '<p>Forces on the ' + (car ? 'car' : 'passenger') + ': gravity ' + mgS + ' down and ' + (car ? 'the normal force from the road' : 'the seat’s push') + ' ' + NS + ' up. The motion follows a circle whose center is below, so the net force points down, toward the center.</p><p>' + v2r + ' = (' + h.fix(vc, 0) + ' m/s)<sup>2</sup> ÷ ' + h.fix(rc, 0) + ' m = ' + A(acc) + '.</p><p>' + mgS + ' − ' + NS + ' = ' + mS + v2r + ', so ' + calcC + ', less than the weight.</p>',
          takeaway: 'Over a hill crest the normal force is less than mg: mg − N = mv<sup>2</sup>/r. It drops to zero only when v<sup>2</sup>/r reaches g.'
        }
      }

      // dip: speed from the apparent weight at the bottom
      var rd = h.step(15, 60, 5), n = h.step(1.20, 1.90, 0.05), vd = Math.sqrt((n - 1) * gv * rd)
      var nT = h.fix(n, 2), n1T = h.fix(n - 1, 2), rdT = h.fix(rd, 0) + ' m'
      var calcD = vS + ' = √(' + n1T + gS + rS + ') = √(' + n1T + ' × ' + gT + ' ' + MS2 + ' × ' + rdT + ') = ' + V(vd)
      return {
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
        solution: '<p>Forces on the passenger: gravity ' + mgS + ' down and the seat’s push ' + NS + ' = ' + nT + mgS + ' up. The center of the arc is above her, so the net force points up: ' + NS + ' − ' + mgS + ' = ' + mS + v2r + '.</p><p>' + nT + mgS + ' − ' + mgS + ' = ' + mS + v2r + ', so ' + v2r + ' = ' + n1T + gS + ' and ' + calcD + '. The passenger’s mass cancels.</p>',
        takeaway: 'At the bottom of a dip the seat must supply mg plus mv<sup>2</sup>/r, so the apparent weight exceeds the true weight by mv<sup>2</sup>/r.'
      }
    }
  })
})(typeof window !== 'undefined' ? window : globalThis)
