/* Unit 1 generators: distance vs. displacement, change in velocity as a vector, stopping distance, signs in vertical
   throws, areas under v–t graphs, linearizing x–t data, river crossings, relative velocity on a line, horizontal and
   angled projectiles (topics 1.1–1.5, two generators each). */
(function (g) {
  'use strict'
  var Gen = g.Gen
  var MS2 = 'm/s<sup>2</sup>'
  var COMPASS = ['north', 'east', 'south', 'west']

  /** g for a stem: 9.8 or 10 m/s², about half each, with the sentence that states it. */
  function grav(h) {
    var ten = h.chance(0.5)
    return { g: ten ? 10 : 9.8, txt: ten ? '10' : '9.8', say: 'Use ' + h.v('g') + ' = ' + (ten ? '10' : '9.8') + ' ' + MS2 + '.' }
  }
  function opp(i) { return (i + 2) % 4 }
  function lineName(i) { return i % 2 === 0 ? 'north–south' : 'east–west' }
  /** "pointing between north and west" for two perpendicular compass directions (indices into COMPASS). */
  function betweenDir(i, j) { var ns = i % 2 === 0 ? i : j, ew = i % 2 === 0 ? j : i; return 'pointing between ' + COMPASS[ns] + ' and ' + COMPASS[ew] }
  function sq(s) { return s + '<sup>2</sup>' }

  /* ---------------------------------------------------------------- 1.1 */

  Gen.define({
    id: 'u1-distance-displacement',
    topic: '1.1',
    skill: 'vector',
    difficulty: 2,
    title: 'Three-leg trip: total distance and magnitude of displacement',
    make: function (h) {
      var who = h.pick([
        { n: 'A delivery robot in a warehouse', verb: 'rolls', u: 'm', lo: 12, hi: 60, st: 1, dp: 0, unitWord: 'metre' },
        { n: 'A hiker', verb: 'walks', u: 'km', lo: 0.6, hi: 4.0, st: 0.1, dp: 1, unitWord: 'kilometre' },
        { n: 'A survey drone flying at constant altitude', verb: 'flies', u: 'm', lo: 120, hi: 800, st: 10, dp: 0, unitWord: 'metre' },
        { n: 'A dog walker in a city with a square street grid', verb: 'walks', u: 'm', lo: 100, hi: 500, st: 20, dp: 0, unitWord: 'metre' },
        { n: 'A sailboat', verb: 'sails', u: 'km', lo: 1.0, hi: 6.0, st: 0.2, dp: 1, unitWord: 'kilometre' },
        { n: 'A student crossing a large campus', verb: 'walks', u: 'm', lo: 40, hi: 300, st: 5, dp: 0, unitWord: 'metre' }
      ])
      var iA = h.int(0, 3), iB = (iA + (h.chance(0.5) ? 1 : 3)) % 4, backA = h.chance(0.5)
      var L1 = h.step(who.lo, who.hi, who.st), L2 = h.step(who.lo, who.hi, who.st), L3 = h.step(who.lo, who.hi, who.st)
      var iR = backA ? iA : iB, Lr = backA ? L1 : L2   // the last leg reverses this direction and this leg
      var iS = backA ? iB : iA, Ls = backA ? L2 : L1   // the leg on the other (perpendicular) line
      var net = h.clean(Lr - L3)
      if (Math.abs(net) < 0.15 * who.hi) return null
      var D = h.clean(L1 + L2 + L3), R = Math.hypot(net, Ls)
      function len(x) { return h.fix(x, who.dp) + ' ' + who.u }
      function pair(d, r) { return 'Distance ' + d + ', displacement ' + r }
      function dsp(x) { return h.sig(x, 3) + ' ' + who.u }   // every displacement in a choice has 3 significant figures, so the format gives nothing away
      var Dt = len(D), Rt = dsp(R)
      var netAbs = Math.abs(net), netDir = COMPASS[net > 0 ? iR : opp(iR)]
      var sumComp = h.clean(netAbs + Ls), same = Math.hypot(Lr + L3, Ls), allSq = Math.sqrt(L1 * L1 + L2 * L2 + L3 * L3)
      var sqrtTxt = '√(' + sq(h.fix(netAbs, who.dp)) + ' + ' + sq(h.fix(Ls, who.dp)) + ')'
      return {
        stem: '<p>' + who.n + ' ' + who.verb + ' ' + len(L1) + ' ' + COMPASS[iA] + ', then ' + len(L2) + ' ' + COMPASS[iB] +
          ', then ' + len(L3) + ' ' + COMPASS[opp(iR)] + '. Each leg is a straight line.</p>' +
          '<p>For the whole trip, what are the total distance traveled and the magnitude of the displacement?</p>',
        correct: { text: pair(Dt, Rt), why: 'Distance adds all three legs, ' + Dt + '. For the displacement, the ' + lineName(iR) + ' legs combine to ' + len(netAbs) + ' ' + netDir + ', the ' + lineName(iS) + ' leg is ' + len(Ls) + ', and ' + sqrtTxt + ' = ' + Rt + '.' },
        wrong: [
          { text: pair(Rt, dsp(D)), why: 'Swaps the two quantities. Distance is the length of the whole path, a scalar (' + Dt + '); displacement is the straight-line change in position from start to finish (' + Rt + ').' },
          { text: pair(Dt, dsp(D)), why: 'Treats the displacement as the length of the path. Displacement depends only on where the trip starts and ends, and the ' + COMPASS[iR] + ' and ' + COMPASS[opp(iR)] + ' legs partly cancel, so it is only ' + Rt + '.' },
          { text: pair(Dt, dsp(sumComp)), why: 'Adds the two perpendicular parts, ' + len(netAbs) + ' + ' + len(Ls) + ', as plain numbers. Perpendicular components combine with the Pythagorean theorem, ' + sqrtTxt + ' = ' + Rt + '.' },
          { text: pair(Dt, h.sig(same, 3) + ' ' + who.u), why: 'Treats the ' + COMPASS[opp(iR)] + ' leg as if it were another leg ' + COMPASS[iR] + '. Legs in opposite directions along one line partly cancel, so ' + len(Lr) + ' and ' + len(L3) + ' must be subtracted before using the Pythagorean theorem.' },
          { text: pair(Dt, h.sig(allSq, 3) + ' ' + who.u), why: 'Applies the Pythagorean theorem to all three legs at once. Only perpendicular parts combine that way; the ' + COMPASS[iR] + ' and ' + COMPASS[opp(iR)] + ' legs lie along one line and must be combined first.' },
          { text: pair(Rt, Rt), why: 'Uses the straight-line distance for both. Distance counts every ' + who.unitWord + ' actually traveled along the path, ' + Dt + ', which is longer than the displacement.' }
        ],
        solution: '<p>Distance is a scalar, so add the lengths of all three legs: ' + h.fix(L1, who.dp) + ' + ' + h.fix(L2, who.dp) + ' + ' + h.fix(L3, who.dp) + ' = ' + Dt + '.</p>' +
          '<p>Displacement is a vector from the start to the finish. First combine the legs that lie along the same line: ' + lineName(iR) + ', ' +
          len(Lr) + ' ' + COMPASS[iR] + ' and ' + len(L3) + ' ' + COMPASS[opp(iR)] + ' give ' + len(netAbs) + ' ' + netDir + '. The ' + lineName(iS) + ' part is ' +
          len(Ls) + ' ' + COMPASS[iS] + '. These two parts are perpendicular, so the magnitude is ' + sqrtTxt + ' = ' + Rt + '.</p>',
        takeaway: 'Distance adds every leg; displacement first combines legs along the same line, then joins perpendicular parts with the Pythagorean theorem.'
      }
    }
  })

  Gen.define({
    id: 'u1-velocity-change',
    topic: '1.1',
    also: ['1.2'],
    skill: 'vector',
    difficulty: 2,
    title: 'Change in velocity as a vector: rebounds and right-angle turns',
    make: function (h) {
      var acc = h.chance(0.45), bounce = h.chance(0.5)
      function spd(x) { return h.fix(x, 1) + ' m/s' }
      var v1, v2, dt, mag, out
      if (bounce) {
        var B = h.pick([
          { obj: 'tennis ball', s: 'A tennis ball moving horizontally at V1 hits a wall head-on and rebounds straight back at V2.', tw: 'toward the wall', aw: 'away from the wall', lo: 15, hi: 35, st: 1, dt: [0.010, 0.030], ev: 'contact with the wall', push: 'the wall' },
          { obj: 'rubber ball', s: 'A rubber ball hits the floor moving straight down at V1 and leaves the floor moving straight up at V2.', tw: 'downward', aw: 'upward', lo: 4, hi: 12, st: 0.5, dt: [0.010, 0.025], ev: 'contact with the floor', push: 'the floor' },
          { obj: 'hockey puck', s: 'A hockey puck slides at V1 straight into the boards at the edge of the rink and bounces straight back at V2.', tw: 'toward the boards', aw: 'away from the boards', lo: 8, hi: 25, st: 1, dt: [0.005, 0.020], ev: 'contact with the boards', push: 'the boards' },
          { obj: 'soccer ball', s: 'A soccer ball rolling toward a player at V1 is kicked straight back the way it came at V2.', tw: 'toward the player', aw: 'away from the player', lo: 4, hi: 12, st: 1, dt: [0.010, 0.030], ev: 'kick', push: 'the player’s foot', faster: true }
        ])
        v1 = h.step(B.lo, B.hi, B.st)
        v2 = B.faster ? h.step(v1 + B.st, 2 * B.hi, B.st) : h.step(Math.max(B.st, Math.round(0.4 * v1 / B.st) * B.st), v1, B.st)
        dt = h.step(B.dt[0], B.dt[1], 0.005)
        mag = function (x) { return acc ? h.sig(x / dt, 3) + ' ' + MS2 : h.sig(x, 3) + ' m/s' }
        var sum = v1 + v2, diff = Math.abs(v1 - v2), zero = acc ? '0 ' + MS2 + ' (no acceleration)' : '0 m/s (no change)'
        var accLine = acc ? ' The average acceleration is ' + h.v('a') + ' = Δ' + h.v('v') + '/Δ' + h.v('t') + ' = ' + h.sig(sum, 3) + ' ÷ ' + h.fix(dt, 3) + ' = ' + mag(sum) + ', in the same direction as Δ' + h.v('v') + '.' : ''
        out = {
          stem: '<p>' + B.s.replace('V1', spd(v1)).replace('V2', spd(v2)) + (acc ? ' The ' + B.ev + ' lasts ' + h.fix(dt, 3) + ' s.' : '') + '</p>' +
            '<p>What is ' + (acc ? 'the average acceleration of the ' + B.obj + ' during the ' + B.ev : 'the change in the ' + B.obj + '’s velocity') + ' (magnitude and direction)?</p>',
          correct: { text: mag(sum) + ', ' + B.aw, why: 'Taking ' + B.aw + ' as positive, Δ' + h.v('v') + ' = (+' + h.fix(v2, 1) + ') − (−' + h.fix(v1, 1) + ') = ' + h.sig(sum, 3) + ' m/s, pointing ' + B.aw + ', the direction of the push from ' + B.push + '.' + (acc ? ' Dividing by ' + h.fix(dt, 3) + ' s gives ' + mag(sum) + '.' : '') },
          wrong: [
            { text: v1 === v2 ? zero : mag(diff) + ', ' + (v2 < v1 ? B.aw : B.tw), why: 'Subtracts the speeds, ' + h.fix(v2, 1) + ' − ' + h.fix(v1, 1) + ', as if the ' + B.obj + ' kept moving the same way. It reverses direction, so the initial velocity is negative and Δ' + h.v('v') + ' = ' + h.fix(v2, 1) + ' − (−' + h.fix(v1, 1) + ').' },
            { text: mag(sum) + ', ' + B.tw, why: 'Has the right size but computes initial minus final. Δ' + h.v('v') + ' = final − initial points ' + B.aw + ', the way ' + B.push + ' pushed the ' + B.obj + '.' },
            { text: mag(Math.hypot(v1, v2)) + ', ' + B.aw, why: 'Uses the Pythagorean theorem, which only applies to perpendicular vectors. These two velocities lie along one line in opposite directions, so their magnitudes add: ' + h.fix(v1, 1) + ' + ' + h.fix(v2, 1) + '.' },
            { text: mag(v2) + ', ' + B.aw, why: 'Takes the final velocity as the change in velocity. The initial velocity, ' + spd(v1) + ' ' + B.tw + ', must still be subtracted, and subtracting it adds ' + h.fix(v1, 1) + ' m/s ' + B.aw + '.' }
          ],
          solution: '<p>Velocity is a vector, so the direction matters. Take ' + B.aw + ' as positive: the initial velocity is −' + spd(v1) + ' and the final velocity is +' + spd(v2) + '.</p>' +
            '<p>Δ' + h.v('v') + ' = ' + h.v('v', 'f') + ' − ' + h.v('v', 'i') + ' = (+' + h.fix(v2, 1) + ') − (−' + h.fix(v1, 1) + ') = +' + h.sig(sum, 3) + ' m/s. The positive sign means Δ' + h.v('v') + ' points ' + B.aw + '.' + accLine + '</p>' +
            '<p>Subtracting the speeds would give only ' + h.fix(diff, 1) + ' m/s; reversing direction is what makes the change so large.</p>',
          takeaway: 'Δv = v<sub>f</sub> − v<sub>i</sub> as vectors: when an object reverses direction, the magnitudes of the two velocities add.'
        }
      } else {
        var T = h.pick([
          { obj: 'car', lo: 8, hi: 20, st: 1, dt: [2.0, 6.0], verb: 'turns a corner' },
          { obj: 'cyclist', lo: 4, hi: 10, st: 0.5, dt: [1.5, 4.0], verb: 'turns at an intersection' },
          { obj: 'runner', lo: 3, hi: 7, st: 0.5, dt: [1.0, 3.0], verb: 'turns a corner of a city block' },
          { obj: 'remote-controlled car', lo: 1, hi: 4, st: 0.5, dt: [0.5, 2.0], verb: 'turns on a gym floor' }
        ])
        var iA = h.int(0, 3), iB = (iA + (h.chance(0.5) ? 1 : 3)) % 4, equal = h.chance(0.45)
        v1 = h.step(T.lo, T.hi, T.st)
        v2 = equal ? v1 : h.step(T.lo, T.hi, T.st)
        if (!equal && v2 === v1) return null
        dt = h.step(T.dt[0], T.dt[1], 0.5)
        mag = function (x) { return acc ? h.sig(x / dt, 3) + ' ' + MS2 : h.sig(x, 3) + ' m/s' }
        var R = Math.hypot(v1, v2), dirOk = betweenDir(iB, opp(iA))
        var zeroT = acc ? '0 ' + MS2 + ' (no acceleration)' : '0 m/s (the velocity does not change)'
        var accLine2 = acc ? ' The average acceleration is Δ' + h.v('v') + '/Δ' + h.v('t') + ' = ' + h.sig(R, 3) + ' ÷ ' + h.fix(dt, 1) + ' = ' + mag(R) + ', in the direction of Δ' + h.v('v') + '.' : ''
        out = {
          stem: '<p>A ' + T.obj + ' traveling ' + spd(v1) + ' ' + COMPASS[iA] + ' ' + T.verb + (equal ? ' without changing speed' : '') + ' and is then traveling ' + spd(v2) + ' ' + COMPASS[iB] + '.' +
            (acc ? ' The turn takes ' + h.fix(dt, 1) + ' s.' : '') + '</p>' +
            '<p>What is ' + (acc ? 'the ' + T.obj + '’s average acceleration during the turn' : 'the change in the ' + T.obj + '’s velocity from before the turn to after it') + ' (magnitude and direction)?</p>',
          correct: { text: mag(R) + ', ' + dirOk, why: 'Δ' + h.v('v') + ' = ' + h.v('v', 'f') + ' + (−' + h.v('v', 'i') + '): ' + spd(v2) + ' ' + COMPASS[iB] + ' plus ' + spd(v1) + ' ' + COMPASS[opp(iA)] + '. These are perpendicular, so the magnitude is √(' + sq(h.fix(v1, 1)) + ' + ' + sq(h.fix(v2, 1)) + ') = ' + h.sig(R, 3) + ' m/s' + (acc ? ', and dividing by ' + h.fix(dt, 1) + ' s gives ' + mag(R) : '') + '.' },
          wrong: [
            { text: mag(v1 + v2) + ', ' + dirOk, why: 'Adds the speeds, ' + h.fix(v1, 1) + ' + ' + h.fix(v2, 1) + ', as if the two vectors lay along one line. Perpendicular vectors combine with the Pythagorean theorem, which gives ' + h.sig(R, 3) + ' m/s.' },
            equal
              ? { text: zeroT, why: 'Assumes nothing changes because the speed stays ' + spd(v1) + '. Velocity includes direction, and turning from ' + COMPASS[iA] + ' to ' + COMPASS[iB] + ' changes it, so the ' + T.obj + ' accelerates during the turn.' }
              : { text: mag(Math.abs(v2 - v1)) + ', pointing ' + COMPASS[iB], why: 'Subtracts the speeds, ' + h.fix(v2, 1) + ' − ' + h.fix(v1, 1) + '. That is only the change in speed; the direction also changes by 90°, so Δ' + h.v('v') + ' must be found by subtracting the vectors.' },
            { text: mag(R) + ', ' + betweenDir(iB, iA), why: 'Adds the initial velocity instead of subtracting it. In Δ' + h.v('v') + ' = ' + h.v('v', 'f') + ' − ' + h.v('v', 'i') + ' the initial ' + COMPASS[iA] + ' velocity is reversed, so it contributes a part pointing ' + COMPASS[opp(iA)] + '.' },
            { text: mag(R) + ', ' + betweenDir(opp(iB), iA), why: 'Computes initial minus final, which reverses the direction. Δ' + h.v('v') + ' = ' + h.v('v', 'f') + ' − ' + h.v('v', 'i') + ' has a part along the new direction (' + COMPASS[iB] + ') and a part opposite the old one (' + COMPASS[opp(iA)] + ').' }
          ],
          solution: '<p>Write Δ' + h.v('v') + ' = ' + h.v('v', 'f') + ' − ' + h.v('v', 'i') + ' = ' + h.v('v', 'f') + ' + (−' + h.v('v', 'i') + '). The final velocity is ' + spd(v2) + ' ' + COMPASS[iB] + '; the reversed initial velocity, −' + h.v('v', 'i') + ', is ' + spd(v1) + ' ' + COMPASS[opp(iA)] + '.</p>' +
            '<p>These two parts are perpendicular, so |Δ' + h.v('v') + '| = √(' + sq(h.fix(v1, 1)) + ' + ' + sq(h.fix(v2, 1)) + ') = ' + h.sig(R, 3) + ' m/s, ' + dirOk + '.' + accLine2 + '</p>' +
            (equal ? '<p>The speed never changed, but the velocity did, because its direction changed.</p>' : '<p>The change in speed alone, ' + h.fix(Math.abs(v2 - v1), 1) + ' m/s, misses the change in direction.</p>'),
          takeaway: 'A change of direction changes velocity even at constant speed; find Δv = v<sub>f</sub> − v<sub>i</sub> by adding the reversed initial velocity.'
        }
        if (equal) out.difficulty = 3
      }
      return out
    }
  })

  /* ---------------------------------------------------------------- 1.2 */

  Gen.define({
    id: 'u1-stopping-distance',
    topic: '1.2',
    skill: 'calc',
    difficulty: 2,
    title: 'Stopping distance: reaction time at constant speed, then braking',
    make: function (h) {
      var sit = h.pick([
        { s: 'sees a deer standing in the road ahead', a: [5.0, 8.0] },
        { s: 'sees a child run into the road ahead', a: [5.0, 8.0] },
        { s: 'sees a stalled truck blocking the lane ahead', a: [5.0, 8.0] },
        { s: 'sees a fallen tree across the wet road ahead', a: [3.5, 5.5], wet: true },
        { s: 'sees the traffic light ahead turn red', a: [4.0, 7.0] }
      ])
      var kmh = h.chance(0.8)
      var V = h.pick([36, 45, 54, 63, 72, 81, 90, 99, 108]), v = h.clean(V / 3.6)
      var tr = h.step(0.6, 1.5, 0.1), a = h.step(sit.a[0], sit.a[1], 0.5)
      var dR = v * tr, dB = v * v / (2 * a), S = dR + dB
      function m(x) { return h.sig(x, 3) + ' m' }
      var v0 = h.v('v', '0')
      var speedTxt = kmh ? h.fix(V, 0) + ' km/h' : h.sig(v, 3) + ' m/s'
      var wrong = [
        { text: m(dB), v: dB, why: 'Leaves out the reaction distance. For the ' + h.sig(tr, 2) + ' s before the brakes are applied the car keeps moving at full speed and covers ' + h.sig(v, 3) + ' × ' + h.sig(tr, 2) + ' = ' + m(dR) + '.' },
        { text: m(dR), v: dR, why: 'Gives only the reaction distance. After the brakes are applied the car still needs ' + sq(v0) + '/(2' + h.v('a') + ') = ' + m(dB) + ' to stop.' },
        { text: m(0.5 * dR + dB), v: 0.5 * dR + dB, why: 'Uses the average speed ' + v0 + '/2 during the reaction time as well. The car does not slow down until the brakes are applied, so it covers ' + v0 + h.v('t') + ' = ' + m(dR) + ' in that time.' },
        { text: m(dR + 2 * dB), v: dR + 2 * dB, why: 'Drops the 2 in ' + sq(h.v('v')) + ' = ' + sq(v0) + ' + 2' + h.v('a') + 'Δ' + h.v('x') + ', so the braking distance comes out as ' + sq(v0) + '/' + h.v('a') + ' = ' + m(2 * dB) + ' instead of ' + m(dB) + '.' },
        { text: m(dR + 3 * dB), v: dR + 3 * dB, why: 'Takes the braking acceleration as positive in Δ' + h.v('x') + ' = ' + v0 + h.v('t') + ' + ½' + h.v('a') + sq(h.v('t')) + ' with ' + h.v('t') + ' = ' + h.sig(v / a, 3) + ' s. The car is slowing down, so ' + h.v('a') + ' is negative and the braking distance is ' + m(dB) + '.' }
      ]
      if (kmh) wrong.push({ text: m(V * tr + V * V / (2 * a)), v: V * tr + V * V / (2 * a), why: 'Uses ' + h.fix(V, 0) + ' km/h as if it were ' + h.fix(V, 0) + ' m/s. With the acceleration in m/s<sup>2</sup> the speed must be in m/s: ' + h.fix(V, 0) + ' ÷ 3.6 = ' + h.sig(v, 3) + ' m/s.' })
      return {
        stem: '<p>A car is traveling at ' + speedTxt + ' on a straight, level road when the driver ' + sit.s + '. The driver’s reaction time is ' + h.sig(tr, 2) + ' s, and only after that are the brakes applied. The brakes then slow the car at a constant ' + h.fix(a, 1) + ' ' + MS2 + ' until it stops.</p>' +
          '<p>How far does the car travel from the moment the driver sees the danger until the car stops?</p>',
        correct: { text: m(S), v: S, why: 'The car covers ' + m(dR) + ' at constant speed during the reaction time and ' + m(dB) + ' while braking, for a total of ' + m(S) + '.' },
        wrong: wrong,
        solution: (kmh ? '<p>Convert the speed: ' + h.fix(V, 0) + ' km/h ÷ 3.6 = ' + h.sig(v, 3) + ' m/s.</p>' : '') +
          '<p>Reaction phase: the brakes are not on yet, so the velocity is constant. Δ' + h.v('x') + '<sub>1</sub> = ' + v0 + h.v('t') + ' = ' + h.sig(v, 3) + ' × ' + h.sig(tr, 2) + ' = ' + m(dR) + '.</p>' +
          '<p>Braking phase: no time is given, so use ' + sq(h.v('v')) + ' = ' + sq(v0) + ' + 2' + h.v('a') + 'Δ' + h.v('x') + ' with ' + h.v('v') + ' = 0 and ' + h.v('a') + ' = −' + h.fix(a, 1) + ' ' + MS2 + ': Δ' + h.v('x') + '<sub>2</sub> = ' + sq(v0) + '/(2|' + h.v('a') + '|) = ' + sq(h.sig(v, 3)) + ' ÷ (2 × ' + h.fix(a, 1) + ') = ' + m(dB) + '.</p>' +
          '<p>Total: ' + h.sig(dR, 3) + ' + ' + h.sig(dB, 3) + ' = ' + m(S) + '.</p>',
        takeaway: 'Split the stop into phases: constant velocity during the reaction time, then v² = v₀² + 2aΔx with a negative while braking.'
      }
    }
  })

  Gen.define({
    id: 'u1-vertical-throw-signs',
    topic: '1.2',
    skill: 'setup',
    difficulty: 2,
    title: 'Ball thrown upward from a height: velocity or position at a given time, with a sign convention',
    make: function (h) {
      var G = grav(h), gv = G.g
      var place = h.pick([
        { s: 'A student on a balcony H above the ground throws a ball straight up', obj: 'ball', gr: 'the ground' },
        { s: 'A hiker standing at the edge of a cliff H above a beach tosses a stone straight up', obj: 'stone', gr: 'the beach' },
        { s: 'A person on a bridge H above a river throws a ball straight up', obj: 'ball', gr: 'the river' },
        { s: 'A worker on a flat roof H above the ground tosses a roll of tape straight up', obj: 'roll of tape', gr: 'the ground' }
      ])
      var H = h.step(15, 45, 1), v0 = h.step(6, 18, 0.5), up = h.chance(0.7), mode = h.chance(0.5) ? 'v' : 'y'
      var tTop = v0 / gv, tLand = (v0 + Math.sqrt(v0 * v0 + 2 * gv * H)) / gv
      var lastT = Math.floor((tLand - 0.3) * 10) / 10, firstAfter = Math.ceil((tTop + 0.2) * 10) / 10, lastBefore = Math.floor((tTop - 0.2) * 10) / 10
      var t
      if (h.chance(0.4) && lastBefore >= 0.3) t = h.step(0.3, lastBefore, 0.1)
      else if (firstAfter <= lastT) t = h.step(firstAfter, lastT, 0.1)
      else return null
      var s = up ? 1 : -1
      var vUp = v0 - gv * t, yUp = v0 * t - 0.5 * gv * t * t
      if (mode === 'y' && Math.abs(yUp) < 0.3) return null
      var unit = mode === 'v' ? ' m/s' : ' m'
      function val(x) { return h.sig(x, 3) + unit }
      function plus(x) { return (x > 0 ? '+' : '') + h.sig(x, 3) }
      var posWord = up ? 'upward' : 'downward', aVal = up ? -gv : gv, v0Val = up ? v0 : -v0
      var aTxt = (up ? '−' : '+') + G.txt, aWrong = (up ? '+' : '−') + G.txt, v0Txt = (up ? '+' : '−') + h.fix(v0, 1)
      var tT = h.fix(t, 1), v0s = h.v('v', '0'), a = h.v('a')
      var stem = '<p>' + place.s.replace('H', h.fix(H, 0) + ' m') + ' with a speed of ' + h.fix(v0, 1) + ' m/s. Air resistance is negligible. Take <b>' + posWord + ' as positive</b>, with ' + h.v('y') + ' = 0 at the launch point. ' + G.say + '</p>' +
        '<p>What is the ' + place.obj + '’s ' + (mode === 'v' ? 'velocity' : 'position ' + h.v('y')) + ' ' + tT + ' s after it is thrown?</p>'
      var gWhy = 'Uses ' + a + ' = ' + aWrong + ' ' + MS2 + '. Gravity points downward, which is the ' + (up ? 'negative' : 'positive') + ' direction in this question, so ' + a + ' = ' + aTxt + ' ' + MS2 + ' for the whole flight, even while the ' + place.obj + ' rises.'
      var v0Why = 'Gives the initial velocity the wrong sign. The ' + place.obj + ' is thrown upward, which is the ' + (up ? 'positive' : 'negative') + ' direction here, so ' + v0s + ' = ' + v0Txt + ' m/s.'
      var correct, wrong, solution
      if (mode === 'v') {
        var cv = s * vUp, moving = vUp > 0 ? 'upward' : 'downward'
        correct = { text: val(cv), v: cv, why: h.v('v') + ' = ' + v0s + ' + ' + a + h.v('t') + ' = (' + v0Txt + ') + (' + aTxt + ')(' + tT + ') = ' + val(cv) + '. The sign says the ' + place.obj + ' is moving ' + moving + ' at this instant.' }
        wrong = [
          { text: val(s * (v0 + gv * t)), v: s * (v0 + gv * t), why: gWhy },
          { text: val(s * (-gv * t)), v: s * (-gv * t), why: 'Leaves out the initial velocity, as if the ' + place.obj + ' were dropped from rest. It was thrown upward, so ' + v0s + ' = ' + v0Txt + ' m/s must be included in ' + h.v('v') + ' = ' + v0s + ' + ' + a + h.v('t') + '.' },
          { text: val(s * (-v0 - gv * t)), v: s * (-v0 - gv * t), why: v0Why },
          { text: val(-cv), v: -cv, why: 'Has the right size but the wrong sign. At ' + tT + ' s the ' + place.obj + ' is moving ' + moving + ' (it reaches the top at ' + h.v('t') + ' = ' + v0s + '/' + h.v('g') + ' = ' + h.sig(tTop, 3) + ' s), and ' + moving + ' is the ' + (cv > 0 ? 'positive' : 'negative') + ' direction in this question.' },
          { text: val(s * (v0 - 0.5 * gv * t)), v: s * (v0 - 0.5 * gv * t), why: 'Uses ½' + h.v('g') + ' in the velocity equation. The ½ belongs in the position equation; the velocity changes by ' + G.txt + ' m/s every second, so ' + h.v('v') + ' = ' + v0s + ' + ' + a + h.v('t') + '.' }
        ]
        solution = '<p>With ' + posWord + ' positive, ' + v0s + ' = ' + v0Txt + ' m/s (thrown upward) and ' + a + ' = ' + aTxt + ' ' + MS2 + ' (gravity points downward, even while the ' + place.obj + ' rises).</p>' +
          '<p>' + h.v('v') + ' = ' + v0s + ' + ' + a + h.v('t') + ' = (' + v0Txt + ') + (' + aTxt + ')(' + tT + ') = ' + plus(cv) + ' m/s.</p>' +
          '<p>The ' + place.obj + ' reaches the top at ' + h.v('t') + ' = ' + v0s + '/' + h.v('g') + ' = ' + h.sig(tTop, 3) + ' s, so at ' + tT + ' s it is ' + (vUp > 0 ? 'still rising' : 'on its way down') + ': moving ' + moving + ', which is the ' + (cv > 0 ? 'positive' : 'negative') + ' direction here.</p>'
      } else {
        var cy = s * yUp, where = yUp > 0 ? 'above' : 'below'
        correct = { text: val(cy), v: cy, why: h.v('y') + ' = ' + v0s + h.v('t') + ' + ½' + a + sq(h.v('t')) + ' = (' + v0Txt + ')(' + tT + ') + ½(' + aTxt + ')(' + tT + ')<sup>2</sup> = ' + val(cy) + ', so the ' + place.obj + ' is ' + h.sig(Math.abs(yUp), 3) + ' m ' + where + ' the launch point.' }
        wrong = [
          { text: val(s * (v0 * t + 0.5 * gv * t * t)), v: s * (v0 * t + 0.5 * gv * t * t), why: gWhy },
          { text: val(s * (v0 * t - gv * t * t)), v: s * (v0 * t - gv * t * t), why: 'Drops the ½ in ' + h.v('y') + ' = ' + v0s + h.v('t') + ' + ½' + a + sq(h.v('t')) + '. With a constant acceleration the displacement from gravity is ½' + h.v('g') + sq(h.v('t')) + ', not ' + h.v('g') + sq(h.v('t')) + '.' },
          { text: val(s * v0 * t), v: s * v0 * t, why: 'Leaves out gravity. ' + v0s + h.v('t') + ' is where the ' + place.obj + ' would be if it kept its launch velocity, but gravity changes the velocity the whole time.' },
          { text: val(s * (-0.5 * gv * t * t)), v: s * (-0.5 * gv * t * t), why: 'Leaves out the initial velocity, as if the ' + place.obj + ' were dropped from rest. It was thrown upward at ' + h.fix(v0, 1) + ' m/s, which adds ' + v0s + h.v('t') + ' = ' + h.sig(v0 * t, 3) + ' m upward.' },
          { text: val(-cy), v: -cy, why: 'Has the right size but the wrong sign. At ' + tT + ' s the ' + place.obj + ' is ' + where + ' the launch point, which is the ' + (cy > 0 ? 'positive' : 'negative') + ' side in this question.' },
          { text: val(s * (-v0 * t - 0.5 * gv * t * t)), v: s * (-v0 * t - 0.5 * gv * t * t), why: v0Why }
        ]
        solution = '<p>With ' + posWord + ' positive, ' + v0s + ' = ' + v0Txt + ' m/s (thrown upward) and ' + a + ' = ' + aTxt + ' ' + MS2 + ' (gravity points downward the whole time).</p>' +
          '<p>' + h.v('y') + ' = ' + v0s + h.v('t') + ' + ½' + a + sq(h.v('t')) + ' = (' + v0Txt + ')(' + tT + ') + ½(' + aTxt + ')(' + tT + ')<sup>2</sup> = ' + plus(cy) + ' m.</p>' +
          '<p>The ' + place.obj + ' is ' + h.sig(Math.abs(yUp), 3) + ' m ' + where + ' the launch point' + (vUp < 0 ? ', on its way down' : ', still rising') + '. It has not reached ' + place.gr + ' yet, which is ' + h.fix(H, 0) + ' m below the launch point.</p>'
      }
      return { stem: stem, correct: correct, wrong: wrong, solution: solution,
        takeaway: 'Pick a positive direction first; then g, v₀, v and y all take signs from it, and a = −g (up positive) even at the top.' }
    }
  })

  /* ---------------------------------------------------------------- 1.3 */

  Gen.define({
    id: 'u1-vt-area',
    topic: '1.3',
    also: ['1.2'],
    skill: 'graph',
    difficulty: 2,
    title: 'Velocity–time graph that crosses zero: displacement, distance or final position from areas',
    make: function (h) {
      // u: length unit (velocities in u/s); sls: possible accelerations in u/s², chosen so speeds and accelerations are realistic
      var obj = h.pick([
        { s: 'A cart moves along a straight track', pos: 'to the right', n: 'cart', u: 'cm', sls: [2, 3, 4] },
        { s: 'A toy robot moves along a straight hallway', pos: 'away from its charging dock', n: 'robot', u: 'cm', sls: [2, 3, 4] },
        { s: 'An elevator moves in a vertical shaft', pos: 'upward', n: 'elevator', u: 'm', sls: [1] },
        { s: 'A remote-controlled car moves along a straight line in an empty parking lot', pos: 'away from the person holding the controller', n: 'car', u: 'm', sls: [2, 3, 4] }
      ])
      var U = obj.u, VU = obj.u + '/s'
      var sl = h.pick(obj.sls), k = h.pick([1, 2, 3]), mm = h.pick([1, 2, 2, 3])
      var vA = sl * k, vB = -sl * mm
      var t1 = h.pick([2, 3, 4]), t2 = t1 + h.pick([1, 2, 3]), tc = t2 + k, t3 = tc + mm
      var v0 = (k > 1 && h.chance(0.45)) ? sl * h.int(1, k - 1) : 0
      var A1 = (v0 + vA) / 2 * t1, A2 = vA * (t2 - t1), A3p = 0.5 * vA * k, A3n = 0.5 * sl * mm * mm
      var D = A1 + A2 + A3p - A3n, S = A1 + A2 + A3p + A3n
      if (Math.abs(D) < 1) return null
      var mode = h.pick(['disp', 'disp', 'dist', 'pos'])
      var x0 = mode === 'pos' ? h.pick([-1, 1]) * h.int(2, 12) : 0
      function m(x) { return h.sig(x, 3) + ' ' + U }
      var yt = [], yv
      for (yv = vB - sl; yv <= vA + sl; yv += sl) yt.push(yv)
      var xt = []
      for (var i = 0; i <= t3; i++) xt.push(i)
      var fig = { type: 'xy', alt: 'Velocity–time graph. The velocity starts at ' + v0 + ' ' + VU + ' at t = 0, rises in a straight line to ' + vA + ' ' + VU + ' at t = ' + t1 + ' s, stays at ' + vA + ' ' + VU + ' until t = ' + t2 + ' s, then decreases in a straight line, passing through 0 at t = ' + tc + ' s and reaching ' + h.fix(vB, 0) + ' ' + VU + ' at t = ' + t3 + ' s.',
        xLabel: 'Time (s)', yLabel: 'Velocity (' + VU + ')', x: { min: 0, max: t3, ticks: xt }, y: { min: vB - sl, max: vA + sl, ticks: yt },
        series: [{ pts: [[0, v0], [t1, vA], [t2, vA], [t3, vB]], mode: 'line' }], grid: true }
      var seg1 = v0 === 0 ? 'triangle ½(' + t1 + ')(' + vA + ') = ' + h.sig(A1, 3) + ' ' + U : 'trapezoid ½(' + v0 + ' + ' + vA + ')(' + t1 + ') = ' + h.sig(A1, 3) + ' ' + U
      var parts = '0 to ' + t1 + ' s, ' + seg1 + '; ' + t1 + ' to ' + t2 + ' s, rectangle ' + vA + ' × ' + (t2 - t1) + ' = ' + h.sig(A2, 3) + ' ' + U + '; ' + t2 + ' to ' + tc + ' s, triangle ½(' + k + ')(' + vA + ') = ' + h.sig(A3p, 3) + ' ' + U + ' (positive); ' + tc + ' to ' + t3 + ' s, triangle ½(' + mm + ')(' + (sl * mm) + ') = ' + h.sig(A3n, 3) + ' ' + U + ', where the velocity is negative.'
      var tN = h.v('t') + ' = ' + t3 + ' s', ask, correct, wrong, solution
      var noHalf = 2 * A1 + A2 + 2 * A3p, posOnly = A1 + A2 + A3p
      if (mode === 'disp') {
        ask = '<p>What is the ' + obj.n + '’s displacement from ' + h.v('t') + ' = 0 to ' + tN + '?</p>'
        correct = { text: m(D), v: D, why: 'Displacement is the signed area: ' + h.sig(A1, 3) + ' + ' + h.sig(A2, 3) + ' + ' + h.sig(A3p, 3) + ' − ' + h.sig(A3n, 3) + ' = ' + m(D) + '.' }
        wrong = [
          { text: m(S), v: S, why: 'Counts the area where the velocity is negative as positive. That gives the distance traveled; for displacement the ' + h.sig(A3n, 3) + ' ' + U + ' covered while moving backward must be subtracted.' },
          { text: m(posOnly), v: posOnly, why: 'Leaves out the last ' + mm + ' s, when the velocity is negative. The ' + obj.n + ' moves back ' + h.sig(A3n, 3) + ' ' + U + ' then, and that part of the area counts as negative.' },
          { text: m(noHalf - 2 * A3n), v: noHalf - 2 * A3n, why: 'Forgets the ½ in the triangle' + (v0 === 0 ? '' : ' and trapezoid') + ' areas, using base × height for the sloped parts of the graph. Only the flat part is a rectangle.' },
          { text: m(vB * t3), v: vB * t3, why: 'Multiplies the final velocity, ' + h.fix(vB, 0) + ' ' + VU + ', by the whole ' + t3 + ' s as if the velocity were constant. Displacement is the area under the whole graph.' },
          { text: m((v0 + vB) / 2 * t3), v: (v0 + vB) / 2 * t3, why: 'Averages the first and last velocities, (' + v0 + ' + (' + h.fix(vB, 0) + '))/2, as if the acceleration were constant the whole time. The graph changes slope, so its area must be found piece by piece.' },
          { text: m(A1 + A2 - A3p - A3n), v: A1 + A2 - A3p - A3n, why: 'Treats the whole last sloping segment as negative area because the line goes down. The velocity stays positive until ' + h.v('t') + ' = ' + tc + ' s, so the ' + h.sig(A3p, 3) + ' ' + U + ' before that adds.' }
        ]
        solution = '<p>Displacement is the area between the graph and the ' + h.v('v') + ' = 0 line, counting area where ' + h.v('v') + ' &lt; 0 as negative.</p><p>' + parts + '</p>' +
          '<p>Displacement = ' + h.sig(A1, 3) + ' + ' + h.sig(A2, 3) + ' + ' + h.sig(A3p, 3) + ' − ' + h.sig(A3n, 3) + ' = ' + m(D) + '.</p>'
      } else if (mode === 'dist') {
        ask = '<p>What total distance does the ' + obj.n + ' travel from ' + h.v('t') + ' = 0 to ' + tN + '?</p>'
        correct = { text: m(S), v: S, why: 'Distance adds the sizes of all the areas, including the part where the velocity is negative: ' + h.sig(A1, 3) + ' + ' + h.sig(A2, 3) + ' + ' + h.sig(A3p, 3) + ' + ' + h.sig(A3n, 3) + ' = ' + m(S) + '.' }
        wrong = [
          { text: m(D), v: D, why: 'Subtracts the area where the velocity is negative. That gives the displacement; distance counts the ' + h.sig(A3n, 3) + ' ' + U + ' traveled backward as distance too.' },
          { text: m(posOnly), v: posOnly, why: 'Leaves out the last ' + mm + ' s. The ' + obj.n + ' is still moving then (backward, at up to ' + (sl * mm) + ' ' + VU + '), so the ' + h.sig(A3n, 3) + ' ' + U + ' it covers must be added.' },
          { text: m(vA * t3), v: vA * t3, why: 'Multiplies the top speed, ' + vA + ' ' + VU + ', by the whole ' + t3 + ' s, as if the ' + obj.n + ' moved at that speed the entire time. It is slower while speeding up and slowing down.' },
          { text: m(noHalf + 2 * A3n), v: noHalf + 2 * A3n, why: 'Forgets the ½ in the triangle' + (v0 === 0 ? '' : ' and trapezoid') + ' areas, using base × height for the sloped parts of the graph. Only the flat part is a rectangle.' },
          { text: m((v0 + vA) / 2 * t3), v: (v0 + vA) / 2 * t3, why: 'Multiplies the average of the starting and top speeds, (' + v0 + ' + ' + vA + ')/2, by the whole ' + t3 + ' s, as if the speed changed steadily the whole time. The graph has several pieces, so add their areas.' }
        ]
        solution = '<p>Distance is the total area between the graph and the ' + h.v('v') + ' = 0 line, with every piece counted as positive (the ' + obj.n + ' covers ground whichever way it moves).</p><p>' + parts + '</p>' +
          '<p>Distance = ' + h.sig(A1, 3) + ' + ' + h.sig(A2, 3) + ' + ' + h.sig(A3p, 3) + ' + ' + h.sig(A3n, 3) + ' = ' + m(S) + '.</p>'
      } else {
        var X = x0 + D
        ask = '<p>At ' + h.v('t') + ' = 0 the ' + obj.n + ' is at ' + h.v('x') + ' = ' + h.fix(x0, 1) + ' ' + U + '. What is its position at ' + tN + '?</p>'
        correct = { text: m(X), v: X, why: 'The signed area gives the displacement, ' + m(D) + '; adding it to the starting position ' + h.fix(x0, 1) + ' ' + U + ' gives ' + m(X) + '.' }
        wrong = [
          { text: m(D), v: D, why: 'Gives the displacement, which is only the change in position. The ' + obj.n + ' started at ' + h.fix(x0, 1) + ' ' + U + ', so the final position is ' + h.fix(x0, 1) + ' + (' + h.sig(D, 3) + ') ' + U + '.' },
          { text: m(x0 + S), v: x0 + S, why: 'Counts the area where the velocity is negative as positive. While ' + h.v('v') + ' &lt; 0 the ' + obj.n + ' moves back ' + h.sig(A3n, 3) + ' ' + U + ', which must be subtracted.' },
          { text: m(x0 - D), v: x0 - D, why: 'Subtracts the displacement from the starting position. Final position = initial position + displacement, and the displacement here is ' + m(D) + '.' },
          { text: m(x0 + posOnly), v: x0 + posOnly, why: 'Leaves out the last ' + mm + ' s, when the velocity is negative. The ' + obj.n + ' moves back ' + h.sig(A3n, 3) + ' ' + U + ' then.' },
          { text: m(x0 + vB * t3), v: x0 + vB * t3, why: 'Uses the final velocity × the whole time for the displacement, as if the velocity were ' + h.fix(vB, 0) + ' ' + VU + ' throughout. Displacement is the area under the whole graph.' }
        ]
        solution = '<p>The displacement is the area between the graph and the ' + h.v('v') + ' = 0 line, counting area where ' + h.v('v') + ' &lt; 0 as negative.</p><p>' + parts + '</p>' +
          '<p>Displacement = ' + h.sig(A1, 3) + ' + ' + h.sig(A2, 3) + ' + ' + h.sig(A3p, 3) + ' − ' + h.sig(A3n, 3) + ' = ' + m(D) + '. Position = ' + h.fix(x0, 1) + ' + (' + h.sig(D, 3) + ') = ' + m(X) + '.</p>'
      }
      return {
        stem: '<p>' + obj.s + '. The ' + obj.n + '’s velocity as a function of time is shown in the graph below. Positive velocity means motion ' + obj.pos + '.</p>',
        figures: [fig], ask: ask, correct: correct, wrong: wrong, solution: solution,
        takeaway: 'Area under a v–t graph is displacement, with area where v &lt; 0 counted negative; distance adds all areas as positive.'
      }
    }
  })

  Gen.define({
    id: 'u1-linearize-xt2',
    topic: '1.3',
    skill: 'setup',
    difficulty: 2,
    title: 'Linearizing position–time data for constant acceleration from rest',
    make: function (h) {
      var ctx = h.pick([
        { s: 'A student releases a cart from rest at the top of a long, straight ramp and measures its distance ' + h.v('x') + ' down the ramp at several times ' + h.v('t') + '.', tau: 0.5, n: 5, c: [0.03, 0.20, 0.01], obj: 'cart' },
        { s: 'A glider is released from rest on a tilted air track. A motion sensor records its distance ' + h.v('x') + ' from the release point at several times ' + h.v('t') + '.', tau: 1.0, n: 4, c: [0.02, 0.12, 0.01], obj: 'glider' },
        { s: 'A toy car is released from rest at the top of a straight ramp, and a video is used to find its distance ' + h.v('x') + ' from the start at several times ' + h.v('t') + '.', tau: 0.5, n: 5, c: [0.04, 0.20, 0.01], obj: 'toy car' },
        { s: 'An elevator starts from rest and speeds up with constant acceleration. A phone app records how far ' + h.v('x') + ' it has risen at several times ' + h.v('t') + '.', tau: 1.0, n: 4, c: [0.25, 0.75, 0.05], obj: 'elevator' },
        { s: 'A steel ball is dropped from rest beside a meter stick, and strobe photographs give its distance ' + h.v('x') + ' below the release point at several times ' + h.v('t') + '.', tau: 0.1, n: 4, drop: true, obj: 'ball' }
      ])
      var tau = ctx.tau, n = ctx.n, c, a, k, cm = !!ctx.drop
      if (cm) { a = h.step(9.6, 9.9, 0.1); c = 100 * 0.5 * a * tau * tau } else { c = h.step(ctx.c[0], ctx.c[1], ctx.c[2]); a = 2 * c / (tau * tau) }
      k = a / 2 // slope of x (in m) versus t² (in s²)
      var rows = [['0', '0']], i, tn = n * tau, xn = c * n * n
      function tf(t) { return h.fix(t, tau < 0.5 ? 2 : 1) }
      function xf(x) { return cm ? h.sig(x, 3) : h.fix(x, 2) }
      for (i = 1; i <= n; i++) rows.push([tf(i * tau), xf(c * i * i)])
      var xnTxt = xf(xn) + (cm ? ' cm' : ' m'), xnM = cm ? xn / 100 : xn
      var fig = { type: 'table', alt: 'Data table of position x against time t for the ' + ctx.obj + ', starting from x = 0 at t = 0 and ending at x = ' + xnTxt + ' at t = ' + tf(tn) + ' s.',
        headers: ['Time ' + h.v('t') + ' (s)', 'Position ' + h.v('x') + (cm ? ' (cm)' : ' (m)')], rows: rows }
      var xt2 = h.v('x') + ' versus ' + h.v('t') + '<sup>2</sup>', xt = h.v('x') + ' versus ' + h.v('t')
      function ch(gr, val) { return 'Graph ' + gr + '; ' + h.v('a') + ' = ' + h.sig(val, 3) + ' ' + MS2 }
      var slopeTxt = 'slope = ' + (cm ? h.fix(xnM, 3) : xnTxt.replace(' m', '')) + ' m ÷ (' + tf(tn) + ' s)<sup>2</sup> = ' + h.sig(k, 3) + ' ' + MS2
      var wrong = [
        { text: ch(xt2, k), why: 'Right graph, but it takes the slope as the acceleration. Since ' + h.v('x') + ' = ½' + h.v('a') + h.v('t') + '<sup>2</sup>, the slope of ' + xt2 + ' is ½' + h.v('a') + ', so ' + h.v('a') + ' = 2 × ' + h.sig(k, 3) + '.' },
        { text: ch(xt2, k / 2), why: 'Right graph, but it halves the slope instead of doubling it. The slope is ½' + h.v('a') + ', so ' + h.v('a') + ' = 2 × slope, not slope ÷ 2.' },
        { text: ch(xt, xnM / tn), why: 'For constant acceleration ' + h.v('x') + ' grows with ' + h.v('t') + '<sup>2</sup>, so ' + xt + ' is a curve, not a line. The slope from the origin to the last point, ' + h.sig(xnM, 3) + ' ÷ ' + tf(tn) + ', is an average velocity in m/s, not an acceleration.' },
        { text: ch(xt2, 2 * xnM / tn), why: 'Divides by ' + h.v('t') + ' instead of ' + h.v('t') + '<sup>2</sup> for the last data point. 2' + h.v('x') + '/' + h.v('t') + ' = ' + h.sig(2 * xnM / tn, 3) + ' is the ' + ctx.obj + '’s final speed in m/s, not its acceleration.' }
      ]
      if (cm) wrong.push({ text: ch(xt2, 2 * k * 100), why: 'Right graph and right factor of 2, but it leaves the positions in centimetres. ' + xnTxt + ' is ' + h.fix(xnM, 3) + ' m, so the acceleration in ' + MS2 + ' is 100 times smaller.' })
      return {
        stem: '<p>' + ctx.s + ' The data are shown in the table below. A student analyzing these data wants a straight-line graph whose slope gives the acceleration.</p>',
        figures: [fig],
        ask: '<p>Which graph should the student make, and what acceleration does its slope give?</p>',
        correct: { text: ch(xt2, a), why: 'From rest, ' + h.v('x') + ' = ½' + h.v('a') + h.v('t') + '<sup>2</sup>, so ' + xt2 + ' is a straight line through the origin with slope ½' + h.v('a') + ' = ' + h.sig(k, 3) + ' ' + MS2 + '. Then ' + h.v('a') + ' = 2 × ' + h.sig(k, 3) + ' = ' + h.sig(a, 3) + ' ' + MS2 + '.' },
        wrong: wrong,
        solution: '<p>For constant acceleration from rest, ' + h.v('x') + ' = ½' + h.v('a') + h.v('t') + '<sup>2</sup>. Position is proportional to ' + h.v('t') + '<sup>2</sup>, so a graph of ' + h.v('x') + ' (vertical) against ' + h.v('t') + '<sup>2</sup> (horizontal) is a straight line through the origin, while ' + xt + ' curves upward.</p>' +
          '<p>The slope of the straight line is ½' + h.v('a') + '. Using the last data point (every point gives the same ratio): ' + slopeTxt + '.</p>' +
          '<p>So ' + h.v('a') + ' = 2 × slope = 2 × ' + h.sig(k, 3) + ' = ' + h.sig(a, 3) + ' ' + MS2 + '.</p>',
        takeaway: 'To linearize x = ½at² from rest, graph x against t²; the slope is ½a, so the acceleration is twice the slope.'
      }
    }
  })

  /* ---------------------------------------------------------------- 1.4 */

  Gen.define({
    id: 'u1-river-crossing',
    topic: '1.4',
    also: ['1.1'],
    skill: 'vector',
    difficulty: 2,
    title: 'Crossing a river: time and drift when pointed straight across, or time when aimed upstream',
    make: function (h) {
      var ctx = h.pick([
        { n: 'motorboat', st: 'The driver keeps the motorboat pointed straight across the river', aim: 'The driver points the motorboat partly upstream', vb: [3.0, 7.0, 0.5], W: [60, 300, 10] },
        { n: 'swimmer', st: 'The swimmer always faces and swims straight across the river', aim: 'The swimmer heads partly upstream', vb: [1.0, 2.0, 0.1], W: [20, 80, 5], self: true },
        { n: 'ferry', st: 'The captain keeps the ferry pointed straight across the river', aim: 'The captain points the ferry partly upstream', vb: [4.0, 8.0, 0.5], W: [200, 800, 50] },
        { n: 'kayak', st: 'The paddler keeps the kayak pointed straight across the river', aim: 'The paddler points the kayak partly upstream', vb: [1.5, 3.0, 0.1], W: [30, 120, 5] }
      ])
      var vb = h.step(ctx.vb[0], ctx.vb[1], ctx.vb[2])
      var vcMax = h.clean(vb - 2 * ctx.vb[2]), vcMin = Math.max(ctx.vb[2], h.clean(Math.round(0.25 * vb / ctx.vb[2]) * ctx.vb[2]))
      if (vcMax < vcMin) return null
      var vc = h.step(vcMin, vcMax, ctx.vb[2]), W = h.step(ctx.W[0], ctx.W[1], ctx.W[2])
      var mode = h.pick(['time', 'time', 'drift', 'drift', 'aim', 'aim', 'aim'])
      function sp(x) { return h.fix(x, 1) + ' m/s' }
      function s(x) { return h.sig(x, 3) + ' s' }
      function m(x) { return h.sig(x, 3) + ' m' }
      var rel = ctx.self ? 'in still water' : 'relative to the water'
      var vbs = h.v('v', 'b'), vcs = h.v('v', 'c')
      var intro = '<p>A ' + ctx.n + ' moves at ' + sp(vb) + ' ' + rel + '. The ' + ctx.n + ' crosses a river ' + h.fix(W, 0) + ' m wide in which the current flows parallel to the banks at ' + sp(vc) + '. '
      var vg = Math.hypot(vb, vc), vAcross = Math.sqrt(vb * vb - vc * vc), tS = W / vb, drift = vc * tS
      var correct, wrong, stem, solution, diff = 2
      if (mode === 'time' || mode === 'drift') {
        stem = intro + ctx.st + ', perpendicular to the banks.</p>' +
          (mode === 'time' ? '<p>How long does the crossing take?</p>' : '<p>How far downstream of the point directly opposite the start does the ' + ctx.n + ' reach the other bank?</p>')
        if (mode === 'time') {
          correct = { text: s(tS), v: tS, why: 'Only the ' + ctx.n + '’s own velocity, ' + sp(vb) + ', points across the river; the current is parallel to the banks. ' + h.fix(W, 0) + ' ÷ ' + h.fix(vb, 1) + ' = ' + s(tS) + '.' }
          wrong = [
            { text: s(W / vg), v: W / vg, why: 'Divides the width by the ground speed √(' + sq(h.fix(vb, 1)) + ' + ' + sq(h.fix(vc, 1)) + ') = ' + h.sig(vg, 3) + ' m/s. That speed is along the diagonal path, which is longer than ' + h.fix(W, 0) + ' m.' },
            { text: s(W / (vb + vc)), v: W / (vb + vc), why: 'Adds the current to the ' + ctx.n + '’s speed. The current flows parallel to the banks, so it carries the ' + ctx.n + ' downstream but does not shorten the crossing.' },
            { text: s(W / (vb - vc)), v: W / (vb - vc), why: 'Subtracts the current from the ' + ctx.n + '’s speed. The current is perpendicular to the heading, so it neither slows nor speeds the crossing.' },
            { text: s(W / vAcross), v: W / vAcross, why: 'Uses √(' + sq(vbs) + ' − ' + sq(vcs) + '), the speed across for a ' + ctx.n + ' aimed upstream so that it lands directly opposite. Here it points straight across, so all ' + sp(vb) + ' is across.' },
            { text: s(W / vc), v: W / vc, why: 'Divides the width by the speed of the current. The current only moves the ' + ctx.n + ' downstream; the speed across the river is the ' + ctx.n + '’s own ' + sp(vb) + '.' }
          ]
          solution = '<p>Treat the motion across the river and the motion along it separately. Across: the only velocity in that direction is the ' + ctx.n + '’s own, ' + vbs + ' = ' + sp(vb) + ', because it is pointed straight across. Along: the current, ' + vcs + ' = ' + sp(vc) + ', which has no part across the river.</p>' +
            '<p>' + h.v('t') + ' = ' + h.v('W') + '/' + vbs + ' = ' + h.fix(W, 0) + ' ÷ ' + h.fix(vb, 1) + ' = ' + s(tS) + '.</p><p>The current changes where the ' + ctx.n + ' lands, not how long the crossing takes.</p>'
        } else {
          correct = { text: m(drift), v: drift, why: 'The crossing takes ' + h.fix(W, 0) + ' ÷ ' + h.fix(vb, 1) + ' = ' + s(tS) + ', and the current carries the ' + ctx.n + ' downstream at ' + sp(vc) + ' the whole time: ' + h.fix(vc, 1) + ' × ' + h.sig(tS, 3) + ' = ' + m(drift) + '.' }
          wrong = [
            { text: m(vb * W / vc), v: vb * W / vc, why: 'Swaps the two speeds, using ' + h.v('W') + '/' + vcs + ' for the time and ' + vbs + ' for the downstream speed. The ' + ctx.n + '’s own speed carries it across; the current carries it downstream.' },
            { text: m(vc * W / vg), v: vc * W / vg, why: 'Finds the crossing time with the ground speed ' + h.sig(vg, 3) + ' m/s. Only the part of the velocity across the river, ' + sp(vb) + ', sets the crossing time.' },
            { text: m(vc * W / (vb + vc)), v: vc * W / (vb + vc), why: 'Finds the crossing time by adding the current to the ' + ctx.n + '’s speed. The current is parallel to the banks and does not shorten the crossing.' },
            { text: m(Math.hypot(W, drift)), v: Math.hypot(W, drift), why: 'Gives the length of the diagonal path from start to landing point, √(' + sq(h.fix(W, 0)) + ' + ' + sq(h.sig(drift, 3)) + '). The question asks only for the downstream part.' },
            { text: m(vc * W / (vb - vc)), v: vc * W / (vb - vc), why: 'Finds the crossing time by subtracting the current from the ' + ctx.n + '’s speed. The current is perpendicular to the heading and does not slow the crossing.' }
          ]
          solution = '<p>Across the river, only the ' + ctx.n + '’s own velocity counts, so the crossing time is ' + h.v('t') + ' = ' + h.v('W') + '/' + vbs + ' = ' + h.fix(W, 0) + ' ÷ ' + h.fix(vb, 1) + ' = ' + s(tS) + '.</p>' +
            '<p>During that time the current carries the ' + ctx.n + ' downstream at a constant ' + sp(vc) + ': ' + h.v('d') + ' = ' + vcs + h.v('t') + ' = ' + h.fix(vc, 1) + ' × ' + h.sig(tS, 3) + ' = ' + m(drift) + '.</p><p>The two motions are independent and share only the time.</p>'
        }
      } else {
        diff = 3
        var tA = W / vAcross
        stem = intro + ctx.aim + ', at just the angle that makes the ' + ctx.n + ' travel straight across and reach the point directly opposite the start.</p><p>How long does the crossing take?</p>'
        correct = { text: s(tA), v: tA, why: 'The velocity relative to the water (' + sp(vb) + ') is the hypotenuse; its upstream part cancels the current, leaving √(' + sq(h.fix(vb, 1)) + ' − ' + sq(h.fix(vc, 1)) + ') = ' + h.sig(vAcross, 3) + ' m/s across. ' + h.fix(W, 0) + ' ÷ ' + h.sig(vAcross, 3) + ' = ' + s(tA) + '.' }
        wrong = [
          { text: s(W / vb), v: W / vb, why: 'Uses the full ' + sp(vb) + ' as the speed across. Aimed upstream, part of the ' + ctx.n + '’s velocity goes into cancelling the current, so less than ' + sp(vb) + ' is left for crossing.' },
          { text: s(W / vg), v: W / vg, why: 'Adds the squares, √(' + sq(h.fix(vb, 1)) + ' + ' + sq(h.fix(vc, 1)) + '). Here the ' + ctx.n + '’s velocity relative to the water is the hypotenuse, so the speed across is √(' + sq(vbs) + ' − ' + sq(vcs) + ').' },
          { text: s(W / (vb + vc)), v: W / (vb + vc), why: 'Adds the current to the ' + ctx.n + '’s speed. Aiming upstream means part of the ' + ctx.n + '’s velocity works against the current, so the speed across is less than ' + sp(vb) + '.' },
          { text: s(W / (vb - vc)), v: W / (vb - vc), why: 'Subtracts the speeds as if both lay along one line. The current and the velocity across are perpendicular legs of a right triangle, so the speed across is √(' + sq(vbs) + ' − ' + sq(vcs) + ').' },
          { text: s(W / vc), v: W / vc, why: 'Divides the width by the speed of the current. The current flows along the banks; the speed across is the part of the ' + ctx.n + '’s velocity left after cancelling it.' }
        ]
        solution = '<p>To land directly opposite, the velocity relative to the ground must point straight across. Velocity relative to ground = velocity relative to water + velocity of water. The ' + ctx.n + '’s velocity relative to the water (' + sp(vb) + ') is the hypotenuse of a right triangle; one leg is the upstream part that cancels the current (' + sp(vc) + '), the other is the speed across.</p>' +
          '<p>Speed across = √(' + sq(h.fix(vb, 1)) + ' − ' + sq(h.fix(vc, 1)) + ') = ' + h.sig(vAcross, 3) + ' m/s, so ' + h.v('t') + ' = ' + h.fix(W, 0) + ' ÷ ' + h.sig(vAcross, 3) + ' = ' + s(tA) + '.</p>'
      }
      return { stem: stem, correct: correct, wrong: wrong, solution: solution, difficulty: diff,
        takeaway: 'Only the velocity component across the river sets the crossing time; the current along the banks only shifts where the ' + ctx.n + ' lands.' }
    }
  })

  Gen.define({
    id: 'u1-relative-line',
    topic: '1.4',
    skill: 'vector',
    difficulty: 2,
    title: 'Relative velocity along one line: one moving object seen from another, or walking on a moving vehicle',
    make: function (h) {
      var axis = h.pick([['east', 'west'], ['north', 'south']]), flip = h.chance(0.3)
      var P = flip ? axis[1] : axis[0], N = flip ? axis[0] : axis[1]  // P is the positive direction
      function dirOf(x) { return x > 0 ? P : N }
      var mode = h.pick(['rel', 'rel', 'walk', 'inv'])
      var stem, correct, wrong, solution, dp, u
      function val(x) { return h.fix(x, dp) + ' ' + u }
      function num(x) { return h.fix(x, dp) }
      function said(x) { return h.fix(Math.abs(x), dp) + ' ' + u + ' ' + dirOf(x) }
      function V(sub) { return h.v('v', sub) }
      var conv = ' Take <b>' + P + ' as positive</b>.'
      if (mode === 'rel' || mode === 'inv') {
        var pr = h.pick([
          { A: 'car', a: 'C', B: 'truck', b: 'T', place: 'On a straight highway', obs: 'a passenger in the car', u: 'km/h', vA: [60, 120], vB: [50, 110], st: 5, dp: 0 },
          { A: 'passenger train', a: 'P', B: 'freight train', b: 'F', place: 'On parallel straight tracks', obs: 'a passenger on the passenger train', u: 'm/s', vA: [10, 35], vB: [10, 30], st: 1, dp: 0 },
          { A: 'cyclist', a: 'C', B: 'runner', b: 'R', place: 'On a straight bike path', obs: 'the cyclist', u: 'm/s', vA: [4, 12], vB: [2, 6], st: 0.5, dp: 1 },
          { A: 'tour boat', a: 'B', B: 'kayak', b: 'K', place: 'On a straight canal', obs: 'a passenger on the tour boat', u: 'm/s', vA: [2, 6], vB: [1, 3], st: 0.5, dp: 1 }
        ])
        u = pr.u; dp = pr.dp
        var a = pr.a, b = pr.b
        var notation = 'Write ' + V(b + a) + ' for the velocity of the ' + pr.B + ' relative to the ' + pr.A + ', and use G for the ground.'
        var vA = (h.chance(0.5) ? 1 : -1) * h.step(pr.vA[0], pr.vA[1], pr.st)
        if (mode === 'rel') {
          var vB = (h.chance(0.5) ? 1 : -1) * h.step(pr.vB[0], pr.vB[1], pr.st)
          var r = h.clean(vB - vA)
          if (r === 0) return null
          stem = '<p>' + pr.place + ', a ' + pr.A + ' moves at ' + said(vA) + ' and a ' + pr.B + ' moves at ' + said(vB) + ', both relative to the ground.' + conv + '</p>' +
            '<p>What is the velocity of the ' + pr.B + ' relative to the ' + pr.A + ', as measured by ' + pr.obs + '?</p>'
          correct = { text: val(r), v: r, why: V(b + a) + ' = ' + V(b + 'G') + ' − ' + V(a + 'G') + ' = (' + num(vB) + ') − (' + num(vA) + ') = ' + val(r) + ': seen from the ' + pr.A + ', the ' + pr.B + ' moves ' + dirOf(r) + '.' }
          wrong = [
            { text: val(-r), v: -r, why: 'Computes ' + V(a + 'G') + ' − ' + V(b + 'G') + ', the velocity of the ' + pr.A + ' as seen from the ' + pr.B + '. The question asks how the ' + pr.B + ' moves as seen from the ' + pr.A + ': ' + V(b + 'G') + ' − ' + V(a + 'G') + '.' },
            { text: val(vB), v: vB, why: 'Gives the ' + pr.B + '’s velocity relative to the ground. The ' + pr.A + ' is moving too, so its velocity (' + val(vA) + ') must be subtracted to see the ' + pr.B + ' from the ' + pr.A + '.' },
            { text: val(h.clean(vA + vB)), v: h.clean(vA + vB), why: 'Adds the ' + pr.A + '’s velocity instead of subtracting it. Switching to the ' + pr.A + '’s frame means removing the ' + pr.A + '’s motion: ' + V(b + a) + ' = ' + V(b + 'G') + ' − ' + V(a + 'G') + '.' },
            { text: val(Math.sign(vB) * h.clean(Math.abs(vB) - Math.abs(vA))), v: Math.sign(vB) * h.clean(Math.abs(vB) - Math.abs(vA)), why: 'Subtracts the speeds as if both moved the same way. They move in opposite directions, so with signs the subtraction (' + num(vB) + ') − (' + num(vA) + ') adds the speeds.' },
            { text: val(-vA), v: -vA, why: 'Gives how the ground moves as seen from the ' + pr.A + ' (' + V('G' + a) + ' = −' + V(a + 'G') + '), leaving out the ' + pr.B + '’s own velocity of ' + val(vB) + '.' }
          ]
          solution = '<p>' + notation + ' With ' + P + ' positive, ' + V(a + 'G') + ' = ' + val(vA) + ' and ' + V(b + 'G') + ' = ' + val(vB) + '.</p>' +
            '<p>To see the ' + pr.B + ' from the ' + pr.A + ', subtract the ' + pr.A + '’s velocity: ' + V(b + a) + ' = ' + V(b + 'G') + ' − ' + V(a + 'G') + ' = (' + num(vB) + ') − (' + num(vA) + ') = ' + val(r) + '.</p>' +
            '<p>So ' + pr.obs + ' sees the ' + pr.B + ' moving ' + dirOf(r) + ' at ' + h.fix(Math.abs(r), dp) + ' ' + u + '.</p>'
        } else {
          var Bg = (h.chance(0.5) ? 1 : -1) * h.step(pr.vB[0], pr.vB[1], pr.st)
          var rr = h.clean(Bg - vA)
          if (rr === 0 || Math.abs(rr) === Math.abs(vA)) return null
          var obsCap = pr.obs.charAt(0).toUpperCase() + pr.obs.slice(1)
          stem = '<p>' + pr.place + ', a ' + pr.A + ' moves at ' + said(vA) + ' relative to the ground. ' + obsCap + ' measures the velocity of a ' + pr.B + ' relative to the ' + pr.A + ' to be ' + said(rr) + '.' + conv + '</p>' +
            '<p>What is the velocity of the ' + pr.B + ' relative to the ground?</p>'
          correct = { text: val(Bg), v: Bg, why: V(b + 'G') + ' = ' + V(b + a) + ' + ' + V(a + 'G') + ' = (' + num(rr) + ') + (' + num(vA) + ') = ' + val(Bg) + ', so relative to the ground the ' + pr.B + ' moves ' + dirOf(Bg) + '.' }
          wrong = [
            { text: val(rr), v: rr, why: 'Gives the measured velocity, which is relative to the ' + pr.A + '. Relative to the ground, the ' + pr.A + '’s own velocity (' + val(vA) + ') must be added to it.' },
            { text: val(h.clean(rr - vA)), v: h.clean(rr - vA), why: 'Subtracts the ' + pr.A + '’s velocity. Going from the ' + pr.A + '’s frame back to the ground frame adds it: ' + V(b + 'G') + ' = ' + V(b + a) + ' + ' + V(a + 'G') + '.' },
            { text: val(h.clean(vA - rr)), v: h.clean(vA - rr), why: 'Subtracts the measured velocity from the ' + pr.A + '’s, as if the measurement were the ' + pr.A + '’s velocity relative to the ' + pr.B + '. It is ' + V(b + a) + ', so it adds: ' + V(b + a) + ' + ' + V(a + 'G') + '.' },
            { text: val(Math.sign(vA) * h.clean(Math.abs(rr) + Math.abs(vA))), v: Math.sign(vA) * h.clean(Math.abs(rr) + Math.abs(vA)), why: 'Adds the two speeds without their signs. The measured velocity points ' + dirOf(rr) + ', so it enters as ' + val(rr) + ', and the ' + pr.A + '’s velocity as ' + val(vA) + '.' }
          ]
          solution = '<p>' + notation + ' Velocities in different frames add: ' + V(b + 'G') + ' = ' + V(b + a) + ' + ' + V(a + 'G') + '.</p>' +
            '<p>With ' + P + ' positive: ' + V(b + 'G') + ' = (' + num(rr) + ') + (' + num(vA) + ') = ' + val(Bg) + '.</p>' +
            '<p>So relative to the ground the ' + pr.B + ' moves ' + dirOf(Bg) + ' at ' + h.fix(Math.abs(Bg), dp) + ' ' + u + (dirOf(Bg) !== dirOf(rr) ? ', even though from the ' + pr.A + ' it appears to move ' + dirOf(rr) : '') + '.</p>'
        }
      } else {
        var wk = h.pick([
          { intro: 'A train', thing: 'train', t: 'T', who: 'A passenger', wS: 'passenger', place: 'down the aisle', vT: [10, 35, 1], vP: [0.8, 2.0, 0.1], fw: 'toward the front of the train', bw: 'toward the back of the train' },
          { intro: 'An airport moving walkway', thing: 'walkway', t: 'W', who: 'A traveler', wS: 'traveler', place: 'on the walkway', vT: [0.5, 1.5, 0.1], vP: [0.6, 2.0, 0.1], fw: 'in the direction the walkway moves', bw: 'against the direction the walkway moves' },
          { intro: 'A ship', thing: 'ship', t: 'S', who: 'A sailor', wS: 'sailor', place: 'along the deck', vT: [3, 10, 0.5], vP: [0.8, 2.0, 0.1], fw: 'toward the bow (front) of the ship', bw: 'toward the stern (back) of the ship' }
        ])
        u = 'm/s'; dp = 1
        var t = wk.t
        var vT = (h.chance(0.5) ? 1 : -1) * h.step(wk.vT[0], wk.vT[1], wk.vT[2])
        var fwd = h.chance(0.45), vPs = h.step(wk.vP[0], wk.vP[1], wk.vP[2]), vP = (fwd ? 1 : -1) * Math.sign(vT) * vPs
        var w = h.clean(vP + vT)
        if (w === 0) return null
        var rule = V('PG') + ' = ' + V('P' + t) + ' + ' + V(t + 'G')
        stem = '<p>' + wk.intro + ' moves at ' + h.fix(Math.abs(vT), 1) + ' m/s ' + dirOf(vT) + ' relative to the ground. ' + wk.who + ' walks ' + wk.place + ' at ' + h.fix(vPs, 1) + ' m/s relative to the ' + wk.thing + ', ' + (fwd ? wk.fw : wk.bw) + '.' + conv + '</p>' +
          '<p>What is the ' + wk.wS + '’s velocity relative to the ground?</p>'
        correct = { text: val(w), v: w, why: rule + ' = (' + num(vP) + ') + (' + num(vT) + ') = ' + val(w) + ', so relative to the ground the ' + wk.wS + ' moves ' + dirOf(w) + '.' }
        wrong = [
          { text: val(vP), v: vP, why: 'Gives the velocity relative to the ' + wk.thing + '. The ' + wk.thing + ' carries the ' + wk.wS + ' along at ' + val(vT) + ' relative to the ground, and that must be added.' },
          { text: val(vT), v: vT, why: 'Gives the ' + wk.thing + '’s velocity and leaves out the walking. The ' + wk.wS + '’s own ' + val(vP) + ' relative to the ' + wk.thing + ' must be added to it.' },
          { text: val(h.clean(vP - vT)), v: h.clean(vP - vT), why: 'Subtracts the ' + wk.thing + '’s velocity. Velocities relative to different frames add: ' + rule + '.' },
          { text: val(h.clean(vT - vP)), v: h.clean(vT - vP), why: 'Uses the walking velocity with the wrong sign. Walking ' + (fwd ? wk.fw : wk.bw) + ' is the ' + (vP > 0 ? 'positive' : 'negative') + ' direction here, so ' + V('P' + t) + ' = ' + val(vP) + '.' }
        ]
        solution = '<p>Write ' + V('P' + t) + ' for the ' + wk.wS + '’s velocity relative to the ' + wk.thing + ', ' + V(t + 'G') + ' for the ' + wk.thing + '’s velocity relative to the ground, and ' + V('PG') + ' for the ' + wk.wS + '’s velocity relative to the ground. Then ' + rule + '.</p>' +
          '<p>With ' + P + ' positive, ' + V(t + 'G') + ' = ' + val(vT) + ' and ' + V('P' + t) + ' = ' + val(vP) + ' for walking ' + (fwd ? wk.fw : wk.bw) + ', so ' + V('PG') + ' = (' + num(vP) + ') + (' + num(vT) + ') = ' + val(w) + '.</p>' +
          '<p>Relative to the ground the ' + wk.wS + ' moves ' + dirOf(w) + ' at ' + h.fix(Math.abs(w), 1) + ' m/s.</p>'
      }
      return { stem: stem, correct: correct, wrong: wrong, solution: solution,
        takeaway: 'Velocities add with signs: v<sub>AC</sub> = v<sub>AB</sub> + v<sub>BC</sub>. To see B from A, subtract A’s velocity: v<sub>BA</sub> = v<sub>BG</sub> − v<sub>AG</sub>.' }
    }
  })

  /* ---------------------------------------------------------------- 1.5 */

  Gen.define({
    id: 'u1-horizontal-launch',
    topic: '1.5',
    also: ['1.2'],
    skill: 'calc',
    difficulty: 2,
    title: 'Horizontal launch: landing distance, landing speed, or how time and distance scale',
    make: function (h) {
      var G = grav(h), gv = G.g
      var ctx = h.pick([
        { s: 'A marble rolls off the edge of a horizontal lab table at U. The tabletop is at a height of H over the level floor.', H: [0.75, 1.20, 0.05], u: [0.8, 3.0, 0.1], base: 'the edge of the table', obj: 'marble', gr: 'the floor', hp: 2 },
        { s: 'A stone is thrown horizontally at U from the top of a vertical cliff. The launch point is at a height of H over the level beach below.', H: [12, 60, 2], u: [5, 20, 0.5], base: 'the base of the cliff', obj: 'stone', gr: 'the beach', hp: 0 },
        { s: 'A ball rolls off the edge of a flat roof at U. The edge of the roof is at a height of H over the level ground.', H: [4.0, 12.0, 0.5], u: [1.5, 6.0, 0.5], base: 'the wall of the building', obj: 'ball', gr: 'the ground', hp: 1 },
        { s: 'A diver runs horizontally off the end of a diving platform at U. The platform is at a height of H over the water.', H: [3.0, 10.0, 0.5], u: [1.5, 4.5, 0.5], base: 'the end of the platform', obj: 'diver', gr: 'the water', hp: 1 },
        { s: 'A drone flying horizontally at U releases a package, which starts out with the drone’s velocity. The release point is at a height of H over level ground.', H: [20, 80, 5], u: [4, 15, 1], base: 'the point directly below the release point', obj: 'package', gr: 'the ground', hp: 0 }
      ])
      var H = h.step(ctx.H[0], ctx.H[1], ctx.H[2]), u = h.step(ctx.u[0], ctx.u[1], ctx.u[2])
      var t = Math.sqrt(2 * H / gv), R = u * t, vy = Math.sqrt(2 * gv * H), vimp = Math.hypot(u, vy)
      function m(x) { return h.sig(x, 3) + ' m' }
      function sp(x) { return h.sig(x, 3) + ' m/s' }
      var Ht = h.fix(H, ctx.hp) + ' m', ut = h.fix(u, 1) + ' m/s', open = ctx.s.replace('U', ut).replace('H', Ht)
      var mode = h.pick(['range', 'range', 'range', 'speed', 'speed', 'scale', 'scale', 'scale'])
      var tLine = 'Vertically the ' + ctx.obj + ' starts with ' + h.v('v', 'y') + ' = 0 and falls ' + Ht + ': ' + h.v('H') + ' = ½' + h.v('g') + sq(h.v('t')) + ', so ' + h.v('t') + ' = √(2' + h.v('H') + '/' + h.v('g') + ') = √(2 × ' + h.fix(H, ctx.hp) + ' ÷ ' + G.txt + ') = ' + h.sig(t, 3) + ' s.'
      var stem, correct, wrong, solution, takeaway
      if (mode === 'range') {
        var t2 = Math.sqrt(H / gv), t3 = Math.sqrt(H / (2 * gv))
        stem = '<p>' + open + ' Air resistance is negligible. ' + G.say + '</p><p>How far from ' + ctx.base + ', measured horizontally, does the ' + ctx.obj + ' land?</p>'
        correct = { text: m(R), v: R, why: 'The fall time is set by the height alone, ' + h.v('t') + ' = √(2' + h.v('H') + '/' + h.v('g') + ') = ' + h.sig(t, 3) + ' s, and the horizontal velocity stays ' + ut + ': ' + h.fix(u, 1) + ' × ' + h.sig(t, 3) + ' = ' + m(R) + '.' }
        wrong = [
          { text: m(u * t2), v: u * t2, why: 'Loses the 2 when solving ' + h.v('H') + ' = ½' + h.v('g') + sq(h.v('t')) + ', using ' + h.v('t') + ' = √(' + h.v('H') + '/' + h.v('g') + ') = ' + h.sig(t2, 3) + ' s. Solving correctly gives ' + h.v('t') + ' = √(2' + h.v('H') + '/' + h.v('g') + ') = ' + h.sig(t, 3) + ' s.' },
          { text: m(u * t3), v: u * t3, why: 'Puts the 2 in the denominator, ' + h.v('t') + ' = √(' + h.v('H') + '/(2' + h.v('g') + ')) = ' + h.sig(t3, 3) + ' s. From ' + h.v('H') + ' = ½' + h.v('g') + sq(h.v('t')) + ', ' + sq(h.v('t')) + ' = 2' + h.v('H') + '/' + h.v('g') + '.' },
          { text: m(vimp * t), v: vimp * t, why: 'Multiplies the landing speed, ' + sp(vimp) + ', by the time. Only the horizontal velocity, which stays ' + ut + ', carries the ' + ctx.obj + ' sideways; the vertical part only makes it fall.' },
          { text: m(Math.hypot(R, H)), v: Math.hypot(R, H), why: 'Gives the straight-line distance from the launch point to the landing point, √(' + sq(h.sig(R, 3)) + ' + ' + sq(h.fix(H, ctx.hp)) + '). The question asks for the horizontal distance along the ground.' },
          { text: m(2 * R), v: 2 * R, why: 'Doubles the time, as if the ' + ctx.obj + ' first rose and then fell. A horizontal launch has no upward part: the time in the air is just the fall time, ' + h.sig(t, 3) + ' s.' },
          { text: m(u * 2 * H / gv), v: u * 2 * H / gv, why: 'Forgets the square root: uses ' + h.v('t') + ' = 2' + h.v('H') + '/' + h.v('g') + ' = ' + h.sig(2 * H / gv, 3) + ' instead of √(2' + h.v('H') + '/' + h.v('g') + ') = ' + h.sig(t, 3) + ' s for the fall time.' }
        ]
        solution = '<p>The horizontal and vertical motions are independent and share the same time.</p><p>' + tLine + '</p>' +
          '<p>Horizontally there is no acceleration, so the velocity stays ' + ut + ': ' + h.v('x') + ' = ' + h.v('u') + h.v('t') + ' = ' + h.fix(u, 1) + ' × ' + h.sig(t, 3) + ' = ' + m(R) + '.</p>'
        takeaway = 'In a horizontal launch the height alone sets the time in the air; the constant horizontal speed times that time gives the landing distance.'
      } else if (mode === 'speed') {
        stem = '<p>' + open + ' Air resistance is negligible. ' + G.say + '</p><p>With what speed does the ' + ctx.obj + ' hit ' + ctx.gr + '?</p>'
        correct = { text: sp(vimp), v: vimp, why: 'At landing the horizontal component is still ' + ut + ' and the vertical component is √(2' + h.v('g') + h.v('H') + ') = ' + sp(vy) + '; together √(' + sq(h.fix(u, 1)) + ' + ' + sq(h.sig(vy, 3)) + ') = ' + sp(vimp) + '.' }
        wrong = [
          { text: sp(u + vy), v: u + vy, why: 'Adds the components as plain numbers, ' + h.fix(u, 1) + ' + ' + h.sig(vy, 3) + '. They are perpendicular, so the speed is √(' + sq(h.v('v', 'x')) + ' + ' + sq(h.v('v', 'y')) + ').' },
          { text: sp(vy), v: vy, why: 'Gives only the vertical component at landing. The horizontal velocity, ' + ut + ', has not gone away, so it must be combined with ' + sp(vy) + '.' },
          { text: sp(u), v: u, why: 'Assumes the speed stays at the launch speed. Only the horizontal component stays constant; the vertical component grows to ' + sp(vy) + ' during the fall.' },
          { text: sp(u * u + 2 * gv * H), v: u * u + 2 * gv * H, why: 'Forgets the final square root: ' + sq(h.fix(u, 1)) + ' + 2 × ' + G.txt + ' × ' + h.fix(H, ctx.hp) + ' is ' + sq(h.v('v')) + ', in m<sup>2</sup>/s<sup>2</sup>. The speed is its square root, ' + sp(vimp) + '.' },
          { text: sp(Math.sqrt(u * u + gv * H)), v: Math.sqrt(u * u + gv * H), why: 'Loses the 2 in ' + sq(h.v('v', 'y')) + ' = 2' + h.v('g') + h.v('H') + ', using ' + h.v('g') + h.v('H') + ' for ' + sq(h.v('v', 'y')) + '. The vertical component at landing is √(2' + h.v('g') + h.v('H') + ') = ' + sp(vy) + '.' }
        ]
        solution = '<p>Find the two velocity components at landing separately.</p><p>Horizontal: no acceleration, so ' + h.v('v', 'x') + ' = ' + ut + ' the whole time.</p>' +
          '<p>Vertical: starts at 0 and falls ' + Ht + ', so ' + sq(h.v('v', 'y')) + ' = 2' + h.v('g') + h.v('H') + ' = 2 × ' + G.txt + ' × ' + h.fix(H, ctx.hp) + ', giving ' + h.v('v', 'y') + ' = ' + sp(vy) + '.</p>' +
          '<p>The components are perpendicular: ' + h.v('v') + ' = √(' + sq(h.fix(u, 1)) + ' + ' + sq(h.sig(vy, 3)) + ') = ' + sp(vimp) + '.</p>'
        takeaway = 'At landing the horizontal velocity is unchanged and the vertical velocity is √(2gH); combine them with the Pythagorean theorem.'
      } else {
        var tA = h.roundSig(t, 3), RA = h.roundSig(R, 3), byHeight = h.chance(0.4)
        function pairT(tt, rr) { return 'In the air ' + h.sig(tt, 3) + ' s; lands ' + h.sig(rr, 3) + ' m away horizontally' }
        var intro = '<p>' + open + ' The ' + ctx.obj + ' is in the air for ' + h.sig(tA, 3) + ' s and lands ' + h.sig(RA, 3) + ' m (horizontally) from ' + ctx.base + '. Air resistance is negligible. ' + G.say + '</p>'
        if (!byHeight) {
          // keep the second launch speed realistic for this object (no diver running off a platform at 13 m/s)
          var kk = h.pick([2, 3, 0.5, 1.5].filter(function (f) { return f * u <= 1.25 * ctx.u[1] })), kTxt = kk === 0.5 ? 'half' : kk === 1.5 ? '1.5 times' : kk === 2 ? 'twice' : 'three times'
          stem = intro + '<p>A second ' + ctx.obj + ' leaves the same point horizontally at ' + kTxt + ' the speed. For the second ' + ctx.obj + ', what are the time in the air and the horizontal distance from ' + ctx.base + ' to the landing point?</p>'
          correct = { text: pairT(tA, kk * RA), why: 'The fall time depends only on the height, so it stays ' + h.sig(tA, 3) + ' s; the horizontal distance is speed × time, so it changes by the same factor as the speed: ' + h.sig(kk * RA, 3) + ' m.' }
          wrong = [
            { text: pairT(kk * tA, kk * RA), why: 'Assumes the faster ' + ctx.obj + ' stays in the air ' + (kk > 1 ? 'longer' : 'for less time') + '. The vertical motion starts the same (zero vertical velocity, same height), so the fall time is the same.' },
            { text: pairT(tA, kk * kk * RA), why: 'Same time is right, but the distance is (horizontal speed) × (time), so it scales with the speed itself, not its square.' },
            { text: pairT(tA / kk, RA), why: 'Assumes a ' + (kk > 1 ? 'faster' : 'slower') + ' launch changes how fast the ' + ctx.obj + ' falls. Horizontal speed has no effect on the vertical motion, so the time is unchanged.' },
            { text: pairT(tA, RA), why: 'Assumes the landing spot depends only on the height. The time is the same, but at a different horizontal speed the ' + ctx.obj + ' covers a different distance each second.' }
          ]
          solution = '<p>Vertically both start with ' + h.v('v', 'y') + ' = 0 from the same height, so their vertical motions are identical: the second is also in the air for ' + h.sig(tA, 3) + ' s. The horizontal speed has no effect on the fall.</p>' +
            '<p>Horizontally, distance = speed × time. The time is the same and the speed changes by a factor of ' + h.sig(kk, 2) + ', so the distance does too: ' + h.sig(kk, 2) + ' × ' + h.sig(RA, 3) + ' = ' + h.sig(kk * RA, 3) + ' m.</p>'
        } else {
          // keep the second launch height realistic for this object (no 90 m diving platform)
          var nn = h.pick([4, 9, 0.25].filter(function (f) { return f * H <= 3 * ctx.H[1] })), rt = Math.sqrt(nn), nTxt = nn === 4 ? '4 times as high' : nn === 9 ? '9 times as high' : 'one-fourth as high'
          stem = intro + '<p>A second ' + ctx.obj + ' leaves horizontally at the same speed from a point ' + nTxt + '. For the second ' + ctx.obj + ', what are the time in the air and the horizontal distance from the point directly below the launch point to the landing point?</p>'
          correct = { text: pairT(rt * tA, rt * RA), why: 'From ' + h.v('H') + ' = ½' + h.v('g') + sq(h.v('t')) + ', ' + h.v('t') + ' ∝ √' + h.v('H') + ', so the time changes by √' + h.sig(nn, 2) + ' = ' + h.sig(rt, 2) + '. The horizontal speed is the same, so the distance changes by the same factor: ' + h.sig(rt * RA, 3) + ' m.' }
          wrong = [
            { text: pairT(nn * tA, nn * RA), why: 'Assumes the time is proportional to the height. From ' + h.v('H') + ' = ½' + h.v('g') + sq(h.v('t')) + ' the height grows with ' + sq(h.v('t')) + ', so the time changes only by √' + h.sig(nn, 2) + ' = ' + h.sig(rt, 2) + '.' },
            { text: pairT(rt * tA, nn * RA), why: 'Time is right, but the distance is (horizontal speed) × (time). With the same speed, the distance changes by the same factor as the time, ' + h.sig(rt, 2) + ', not by ' + h.sig(nn, 2) + '.' },
            { text: pairT(tA, RA), why: 'Assumes the time in the air depends only on the launch speed. Falling from a different height takes a different time, and the ' + ctx.obj + ' moves sideways for that whole time.' },
            { text: pairT(rt * tA, RA), why: 'Time is right, but the landing distance is not the same: moving at the same horizontal speed for a ' + (nn > 1 ? 'longer' : 'shorter') + ' time covers a ' + (nn > 1 ? 'greater' : 'smaller') + ' distance.' }
          ]
          solution = '<p>Vertically, ' + h.v('H') + ' = ½' + h.v('g') + sq(h.v('t')) + ' gives ' + h.v('t') + ' = √(2' + h.v('H') + '/' + h.v('g') + '), so ' + h.v('t') + ' ∝ √' + h.v('H') + '. A height ' + h.sig(nn, 2) + ' times as large changes the time by √' + h.sig(nn, 2) + ' = ' + h.sig(rt, 2) + ': ' + h.sig(rt, 2) + ' × ' + h.sig(tA, 3) + ' = ' + h.sig(rt * tA, 3) + ' s.</p>' +
            '<p>Horizontally the speed is the same, and distance = speed × time, so the distance changes by the same factor: ' + h.sig(rt, 2) + ' × ' + h.sig(RA, 3) + ' = ' + h.sig(rt * RA, 3) + ' m.</p>'
        }
        takeaway = 'Horizontal speed never changes the fall time; height sets the time (t ∝ √H), and distance = horizontal speed × time.'
      }
      return { stem: stem, correct: correct, wrong: wrong, solution: solution, takeaway: takeaway, skill: mode === 'scale' ? 'scale' : undefined }
    }
  })

  Gen.define({
    id: 'u1-angled-launch',
    topic: '1.5',
    also: ['1.1'],
    skill: 'vector',
    difficulty: 2,
    title: 'Projectile launched at an angle on level ground: maximum height, speed at an instant, or range',
    make: function (h) {
      var G = grav(h), gv = G.g
      var ctx = h.pick([
        { s: 'A soccer ball is kicked from the ground', v: [12, 26, 1], obj: 'ball' },
        { s: 'A golf ball is hit from the ground', v: [25, 45, 1], obj: 'ball' },
        { s: 'A small projectile launcher on the floor fires a plastic ball', v: [3.0, 8.0, 0.5], obj: 'ball' },
        { s: 'A stream of water leaves a hose nozzle held at ground level', v: [5, 15, 0.5], obj: 'water', drop: true },
        { s: 'A football is kicked from the ground', v: [15, 28, 1], obj: 'ball' }
      ])
      var mode = h.pick(['H', 'H', 'v', 'v', 'v', 'v', 'R', 'R', 'R', 'R'])
      var v0 = h.step(ctx.v[0], ctx.v[1], ctx.v[2]), th = h.pick(mode === 'H' ? [50, 55, 60, 65, 70] : [20, 25, 30, 35, 40, 50, 55, 60, 65, 70])
      var rad = th * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad)
      var vx = v0 * cs, vy0 = v0 * sn, tTop = vy0 / gv, T = 2 * tTop
      var Hm = vy0 * vy0 / (2 * gv), R = 2 * vx * vy0 / gv
      var who = ctx.drop ? 'a drop of water' : 'the ' + ctx.obj
      var head = '<p>' + ctx.s + ' with a speed of ' + h.fix(v0, 1) + ' m/s at ' + th + '° above the horizontal. The ground is level, and air resistance is negligible. ' + G.say + '</p>'
      function m(x) { return h.sig(x, 3) + ' m' }
      function sp(x) { return h.sig(x, 3) + ' m/s' }
      var comps = 'The launch components are ' + h.v('v', 'x') + ' = ' + h.fix(v0, 1) + ' cos ' + th + '° = ' + sp(vx) + ' and ' + h.v('v', 'y0') + ' = ' + h.fix(v0, 1) + ' sin ' + th + '° = ' + sp(vy0) + '.'
      var stem, correct, wrong, solution, takeaway
      if (mode === 'H') {
        stem = head + '<p>What is the maximum height ' + who + ' reaches?</p>'
        var Hc = vx * vx / (2 * gv)
        correct = { text: m(Hm), v: Hm, why: 'At the top only the vertical velocity is zero: ' + h.v('H') + ' = ' + sq(h.v('v', 'y0')) + '/(2' + h.v('g') + ') = ' + sq(h.sig(vy0, 3)) + ' ÷ (2 × ' + G.txt + ') = ' + m(Hm) + '.' }
        wrong = [
          { text: m(Hc), v: Hc, why: 'Uses cos ' + th + '° for the vertical component. The vertical component is the side opposite the launch angle, ' + h.v('v', '0') + ' sin ' + th + '° = ' + sp(vy0) + '.' },
          { text: m(v0 * v0 / (2 * gv)), v: v0 * v0 / (2 * gv), why: 'Uses the whole launch speed. Only the vertical component is brought to zero at the top; the horizontal component, ' + sp(vx) + ', is still there.' },
          { text: m(2 * Hm), v: 2 * Hm, why: 'Drops the 2 in ' + sq(h.v('v', 'y')) + ' = ' + sq(h.v('v', 'y0')) + ' − 2' + h.v('g') + 'Δ' + h.v('y') + ', so it gets ' + sq(h.v('v', 'y0')) + '/' + h.v('g') + ' instead of ' + sq(h.v('v', 'y0')) + '/(2' + h.v('g') + ').' },
          { text: m(4 * Hm), v: 4 * Hm, why: 'Uses the whole flight time, ' + h.sig(T, 3) + ' s, in ½' + h.v('g') + sq(h.v('t')) + '. The top is reached halfway through the flight, at ' + h.sig(tTop, 3) + ' s.' },
          { text: m(vy0 / (2 * gv)), v: vy0 / (2 * gv), why: 'Forgets to square the vertical component: ' + h.sig(vy0, 3) + ' ÷ (2 × ' + G.txt + '). The equation is ' + h.v('H') + ' = ' + sq(h.v('v', 'y0')) + '/(2' + h.v('g') + '), so ' + h.sig(vy0, 3) + ' must be squared first.' }
        ]
        solution = '<p>' + comps + '</p><p>At the highest point the vertical velocity is zero (the horizontal velocity is not). Vertically: 0 = ' + sq(h.v('v', 'y0')) + ' − 2' + h.v('g') + h.v('H') + '.</p>' +
          '<p>' + h.v('H') + ' = ' + sq(h.v('v', 'y0')) + '/(2' + h.v('g') + ') = ' + sq(h.sig(vy0, 3)) + ' ÷ (2 × ' + G.txt + ') = ' + m(Hm) + '.</p>'
        takeaway = 'Maximum height depends only on the vertical launch component: H = (v₀ sin θ)²/(2g).'
      } else if (mode === 'v') {
        var t = h.step(0.1 * T, 0.9 * T, T > 3 ? 0.2 : 0.1)
        t = h.clean(Math.round(t * 10) / 10)
        if (t <= 0 || t >= T || Math.abs(t - tTop) < 0.12 * T) return null
        var vy = vy0 - gv * t, spd = Math.hypot(vx, vy), tT = h.fix(t, 1)
        stem = head + '<p>What is the speed of ' + who + ' ' + tT + ' s after launch?</p>'
        correct = { text: sp(spd), v: spd, why: 'The horizontal component stays ' + sp(vx) + '; the vertical component is ' + h.sig(vy0, 3) + ' − ' + G.txt + ' × ' + tT + ' = ' + sp(vy) + '. The speed is √(' + sq(h.sig(vx, 3)) + ' + (' + h.sig(vy, 3) + ')<sup>2</sup>) = ' + sp(spd) + '.' }
        wrong = [
          { text: sp(v0), v: v0, why: 'Assumes the speed stays at the launch speed. Only the horizontal component is constant; the vertical component has changed from ' + sp(vy0) + ' to ' + sp(vy) + '.' },
          { text: sp(vx + Math.abs(vy)), v: vx + Math.abs(vy), why: 'Adds the components as plain numbers. The horizontal and vertical components are perpendicular, so the speed is √(' + sq(h.v('v', 'x')) + ' + ' + sq(h.v('v', 'y')) + ').' },
          { text: sp(Math.abs(vy)), v: Math.abs(vy), why: 'Gives only the vertical component, ' + h.v('v', 'y0') + ' − ' + h.v('g') + h.v('t') + '. The horizontal component, ' + sp(vx) + ', is still there and must be combined with it.' },
          { text: sp(vx), v: vx, why: 'Gives only the horizontal component. The vertical component is zero only at the top, at ' + h.sig(tTop, 3) + ' s; at ' + tT + ' s it is ' + sp(vy) + '.' },
          { text: sp(Math.abs(v0 - gv * t)), v: Math.abs(v0 - gv * t), why: 'Subtracts ' + h.v('g') + h.v('t') + ' from the whole launch speed. Gravity is vertical, so it changes only the vertical component, ' + h.v('v', 'y') + ' = ' + h.v('v', 'y0') + ' − ' + h.v('g') + h.v('t') + '.' },
          { text: sp(Math.hypot(vx, vy0 + gv * t)), v: Math.hypot(vx, vy0 + gv * t), why: 'Adds ' + h.v('g') + h.v('t') + ' to the vertical component. With up positive the vertical acceleration is −' + h.v('g') + ', so ' + h.v('v', 'y') + ' = ' + h.sig(vy0, 3) + ' − ' + G.txt + ' × ' + tT + '.' }
        ]
        solution = '<p>' + comps + '</p><p>Horizontal: no acceleration, so ' + h.v('v', 'x') + ' = ' + sp(vx) + ' at every instant. Vertical: ' + h.v('v', 'y') + ' = ' + h.v('v', 'y0') + ' − ' + h.v('g') + h.v('t') + ' = ' + h.sig(vy0, 3) + ' − ' + G.txt + ' × ' + tT + ' = ' + sp(vy) + (vy < 0 ? ' (moving down; it passed the top at ' + h.sig(tTop, 3) + ' s)' : ' (still rising)') + '.</p>' +
          '<p>Speed = √(' + sq(h.sig(vx, 3)) + ' + (' + h.sig(vy, 3) + ')<sup>2</sup>) = ' + sp(spd) + '.</p>'
        takeaway = 'Gravity changes only the vertical component; find v<sub>x</sub> and v<sub>y</sub> at that instant separately, then combine them with the Pythagorean theorem.'
      } else {
        stem = head + '<p>How far from the launch point does ' + who + ' land?</p>'
        var sin2 = 2 * v0 * v0 * sn * sn / gv, cos2 = 2 * v0 * v0 * cs * cs / gv
        correct = { text: m(R), v: R, why: 'Time of flight ' + h.v('T') + ' = 2' + h.v('v', 'y0') + '/' + h.v('g') + ' = ' + h.sig(T, 3) + ' s, and the horizontal velocity stays ' + sp(vx) + ', so the range is ' + h.sig(vx, 3) + ' × ' + h.sig(T, 3) + ' = ' + m(R) + '.' }
        wrong = [
          { text: m(R / 2), v: R / 2, why: 'Uses the time to reach the top, ' + h.sig(tTop, 3) + ' s, as the whole flight time. On level ground the way down takes as long as the way up, so the flight lasts ' + h.sig(T, 3) + ' s.' },
          { text: m(v0 * T), v: v0 * T, why: 'Uses the full launch speed as the horizontal velocity. Only the horizontal component, ' + h.v('v', '0') + ' cos ' + th + '° = ' + sp(vx) + ', carries ' + who + ' sideways.' },
          { text: m(v0 * v0 / gv), v: v0 * v0 / gv, why: 'Uses ' + sq(h.v('v', '0')) + '/' + h.v('g') + ' and ignores the angle. That is the range only for a 45° launch; at ' + th + '° the range is smaller.' },
          { text: m(sin2), v: sin2, why: 'Uses the vertical component, ' + sp(vy0) + ', as the horizontal velocity too. The horizontal velocity is ' + h.v('v', '0') + ' cos ' + th + '° = ' + sp(vx) + '.' },
          { text: m(cos2), v: cos2, why: 'Uses the horizontal component, ' + sp(vx) + ', to find the flight time. The time in the air depends on the vertical component, ' + h.v('v', '0') + ' sin ' + th + '° = ' + sp(vy0) + '.' },
          { text: m(v0 * v0 * sn / gv), v: v0 * v0 * sn / gv, why: 'Uses sin ' + th + '° in place of sin ' + (2 * th) + '° in the range formula ' + h.v('R') + ' = ' + sq(h.v('v', '0')) + ' sin 2' + h.v('θ') + '/' + h.v('g') + '. The 2θ comes from 2 sin θ cos θ: the flight time times the horizontal velocity.' }
        ]
        solution = '<p>' + comps + '</p><p>Vertical motion sets the time: ' + h.v('v', 'y') + ' goes from +' + h.sig(vy0, 3) + ' to −' + h.sig(vy0, 3) + ' m/s on level ground, so ' + h.v('T') + ' = 2' + h.v('v', 'y0') + '/' + h.v('g') + ' = 2 × ' + h.sig(vy0, 3) + ' ÷ ' + G.txt + ' = ' + h.sig(T, 3) + ' s.</p>' +
          '<p>Horizontal motion is at constant velocity: range = ' + h.v('v', 'x') + h.v('T') + ' = ' + h.sig(vx, 3) + ' × ' + h.sig(T, 3) + ' = ' + m(R) + '.</p>'
        takeaway = 'The vertical component sets the time of flight; the constant horizontal component times that time gives the range.'
      }
      return { stem: stem, correct: correct, wrong: wrong, solution: solution, takeaway: takeaway }
    }
  })
})(typeof window !== 'undefined' ? window : globalThis)
