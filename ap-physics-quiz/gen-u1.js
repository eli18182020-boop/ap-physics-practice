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

  // ---------------------------------------------------------------------------------------------------------------
  // Explanation figures ("Picture it", drawn by diagrams.js; see docs/DIAGRAMS.md): a sketch of the motion (the path,
  // green velocity and orange acceleration arrows, dimension lines) and, for anything in free flight, a free-body
  // diagram with gravity alone. They are built only from values make() has already computed and never call a random
  // helper (h.int, h.pick, h.step, h.chance, h.shuffle, h.sample), so a saved seed always draws the same pictures.
  var D2R = Math.PI / 180
  var CVEC = [[0, 1], [1, 0], [0, -1], [-1, 0]]   // compass index (COMPASS order) -> [east, north] unit step
  /** A drawing coordinate, rounded to 0.1 unit, and a point made of two. */
  function q1(x) { return Math.round(x * 10) / 10 }
  function qp(p) { return [q1(p[0]), q1(p[1])] }
  /** The on-screen step for a compass direction: north up, east right (screen y points down). */
  function cscr(i) { return [CVEC[i][0], -CVEC[i][1]] }
  function add(p, v, k) { return [p[0] + v[0] * k, p[1] + v[1] * k] }
  function mid(p, r) { return [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2] }
  function unitv(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / L, dy / L] }
  /** The unit normal of the segment a–b that points away from the point c. */
  function awayFrom(a, b, c) { var u = unitv(a, b), n = [-u[1], u[0]], m = mid(a, b); return (c[0] - m[0]) * n[0] + (c[1] - m[1]) * n[1] > 0 ? [-n[0], -n[1]] : n }
  /** Text without markup (alt texts), and the rough width of a label of the given size. */
  function bare(s) { return String(s).replace(/<[^>]+>/g, '') }
  function textW(s, size) { return bare(s).length * (size || 12) * 0.57 }
  function figScene(alt, caption, items, more) { var f = { type: 'scene', alt: alt, caption: caption, items: items }; if (more) for (var k in more) f[k] = more[k]; return f }
  /** The opening paragraph of a worked solution that walks through the picture. */
  function look(text) { return '<p>' + text + '</p>' }
  function tText(p, text, o) { o = o || {}; var it = { k: 'text', x: q1(p[0]), y: q1(p[1]), text: text, anchor: o.anchor || 'middle', size: o.size || 12 }; if (o.muted) it.muted = true; return it }
  function tArrow(a, b, kind, label) { var it = { k: 'arrow', from: qp(a), to: qp(b), kind: kind }; if (label) it.label = label; return it }
  function tPath(pts, o) { var it = { k: 'path', pts: pts.map(qp) }; if (o) for (var k in o) it[k] = o[k]; return it }
  function tMeasure(a, b, label) { var it = { k: 'measure', from: qp(a), to: qp(b) }; if (label) it.label = label; return it }
  var DASH = { dash: true, muted: true }, DASHA = { dash: true, muted: true, arrow: true }
  /** How far beyond a point a label must sit, on the side n (a unit vector), to clear it. */
  function sideOff(n, text, size, gap) { return Math.abs(n[0]) * textW(text, size) / 2 + Math.abs(n[1]) * (size || 12) * 0.6 + (gap === undefined ? 5 : gap) }
  /** A text centred beside the point p on the side n, clear of the line through p that it labels. */
  function sideText(p, n, text, o) { o = o || {}; var d = sideOff(n, text, o.size, o.gap); return tText(add(p, n, d), text, { size: o.size, muted: o.muted }) }
  function northArrow(x, y) { return tArrow([x, y + 28], [x, y], 'mute', 'N') }
  /** Free-body diagram of an object in flight: gravity is the only force, so a = g downward. */
  function flightFbd(name, gTxt, caption) {
    return { type: 'fbd', body: 'ball', name: name, accel: { dir: 270, label: '<i>a</i> = <i>g</i>' }, caption: caption,
      alt: 'Free-body diagram of the ' + name + ' in flight: one force, gravity, pointing straight down. The acceleration, g = ' + gTxt + ' m/s², points down too.',
      forces: [{ label: '<i>F</i><sub>g</sub> = <i>mg</i>', dir: 270, size: 1 }] }
  }
  /** Places text items clear of what is already drawn: it keeps the lines (as segments) and boxes it has been told
      about and puts each text at the first candidate spot whose box touches none of them. */
  function Avoid() { this.segs = []; this.rects = [] }
  Avoid.prototype.line = function (pts) { for (var i = 1; i < pts.length; i++) this.segs.push([pts[i - 1], pts[i]]); return this }
  Avoid.prototype.box = function (p, rx, ry) { this.rects.push([p[0] - rx, p[1] - ry, p[0] + rx, p[1] + ry]); return this }
  /** How much the box r runs into what is kept: overlapping area with the boxes, plus points of the lines inside it. */
  Avoid.prototype.cost = function (r) {
    var i, j, c = 0
    for (i = 0; i < this.rects.length; i++) {
      var q = this.rects[i], ox = Math.min(r[2], q[2]) - Math.max(r[0], q[0]), oy = Math.min(r[3], q[3]) - Math.max(r[1], q[1])
      if (ox > 0 && oy > 0) c += 40 + ox * oy   // any overlap with a kept box counts for more than a line running through
    }
    for (i = 0; i < this.segs.length; i++) {
      var a = this.segs[i][0], b = this.segs[i][1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) || 1
      for (j = 0; j <= n; j++) { var x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; if (x > r[0] && x < r[2] && y > r[1] && y < r[3]) c += 20 }
    }
    return c
  }
  /** A text item at the first clear spot of cands (else the one that runs into the least); its box is then kept too.
      A candidate [x, y, anchor] carries its own anchor; otherwise o.anchor (default middle) is used. */
  Avoid.prototype.text = function (cands, text, o) {
    o = o || {}
    var w = textW(text, o.size), hh = (o.size || 12) * 0.6 + 2, best = cands[0], bc = Infinity, k
    function anc(p) { return p[2] || o.anchor || 'middle' }
    function rectAt(p) { var x0 = anc(p) === 'start' ? p[0] : anc(p) === 'end' ? p[0] - w : p[0] - w / 2; return [x0 - 3, p[1] - hh, x0 + w + 3, p[1] + hh] }
    for (k = 0; k < cands.length; k++) { var c = this.cost(rectAt(cands[k])); if (c < bc) { bc = c; best = cands[k] } if (c === 0) break }
    this.rects.push(rectAt(best))
    return tText(best, text, { size: o.size, muted: o.muted, anchor: anc(best) })
  }
  /** The first candidate centre whose box (half-sizes rx, ry) is clear (else the one that runs into the least); the box
      is then kept. For a small mark such as the north arrow. */
  Avoid.prototype.spot = function (cands, rx, ry) {
    var best = cands[0], bc = Infinity, k
    for (k = 0; k < cands.length; k++) { var p = cands[k], c = this.cost([p[0] - rx, p[1] - ry, p[0] + rx, p[1] + ry]); if (c < bc) { bc = c; best = p } if (c === 0) break }
    this.box(best, rx, ry)
    return best
  }
  /** Keeps an arrow from a to b: its shaft and a box round its head. */
  Avoid.prototype.arrow = function (a, b) { return this.line([a, b]).box(b, 6, 6) }
  /** Spots for a centred text beside the segment a–b: on each side in sides (unit normals) in turn, at its middle and then
      nearer either end, a little farther out each round; then just past b, in line with the segment or beside that. */
  function segSpots(a, b, sides, text, size) {
    var out = [], u = unitv(a, b), w = textW(text, size) / 2, hh = (size || 12) * 0.6
    ;[0, 10, 22, 36].forEach(function (extra) {
      sides.forEach(function (side) {
        var d = sideOff(side, text, size) + extra
        ;[0.5, 0.35, 0.65, 0.2, 0.8, 0.08, 0.92].forEach(function (f) { out.push(add([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], side, d)) })
      })
    })
    var past = add(b, u, Math.abs(u[0]) * w + Math.abs(u[1]) * hh + 12)
    out.push(past)
    sides.forEach(function (side) { out.push(add(past, side, Math.abs(side[0]) * w + Math.abs(side[1]) * hh + 6)) })
    return out
  }
  /** Spots beside the segment a–b for a centred text: at its middle, then nearer either end, on the side n first, then
      the same a little farther out. */
  function besideSpots(a, b, n, text, size) {
    var out = [], m = [-n[0], -n[1]]
    ;[0, 14].forEach(function (extra) {
      ;[n, m].forEach(function (side) {
        var d = sideOff(side, text, size) + extra
        ;[0.5, 0.32, 0.68, 0.2, 0.8].forEach(function (f) { out.push(add([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], side, d)) })
      })
    })
    return out
  }
  /** Spots for the label of an arrow whose tip is p, pointing along the unit vector u: just past the tip, then beside
      it on either side, nearer the tail, and farther out. */
  function tipCands(p, u, text, size) {
    var w = textW(text, size) / 2, hh = (size || 12) * 0.6, ext = Math.abs(u[0]) * w + Math.abs(u[1]) * hh + 6, n = [-u[1], u[0]]
    var side = Math.abs(n[0]) * w + Math.abs(n[1]) * hh + 6, out = [add(p, u, ext)]
    ;[8, 22, 0, -ext].forEach(function (back) { [1, -1].forEach(function (sg) { out.push(add(add(p, u, -back), n, sg * side)) }) })
    out.push(add(p, u, ext + 14))
    ;[1, -1].forEach(function (sg) { out.push(add(add(p, u, -8), n, sg * (side + 14))) })
    return out
  }
  /** Spots around a point for a centred text of the given size: below, above, right, left, then the corners. */
  function roundSpots(p, r, text, size) {
    var w = textW(text, size) / 2, hh = (size || 12) * 0.6
    return [[p[0], p[1] + r + hh + 3], [p[0], p[1] - r - hh - 3], [p[0] + r + w + 5, p[1]], [p[0] - r - w - 5, p[1]],
      [p[0] + r + w + 2, p[1] + r + hh], [p[0] - r - w - 2, p[1] + r + hh], [p[0] + r + w + 2, p[1] - r - hh], [p[0] - r - w - 2, p[1] - r - hh]]
  }

  /** u1-distance-displacement: the trip seen from above, to scale (dashed legs, the solid displacement), and the right
      triangle of the displacement's two perpendicular parts. o: legs [[compass index, length] × 3], backA, iA, netIdx,
      netAbs, iS, Ls, len (writes a length), Rt, Dt, lineR, sqrtTxt. */
  function tripFigs(o) {
    var P = [[0, 0]], i
    o.legs.forEach(function (lg) { P.push(add(P[P.length - 1], CVEC[lg[0]], lg[1])) })
    var xs = P.map(function (p) { return p[0] }), ys = P.map(function (p) { return p[1] })
    var lx = Math.min.apply(null, xs), hx = Math.max.apply(null, xs), ly = Math.min.apply(null, ys), hy = Math.max.apply(null, ys)
    var s = Math.min(230 / (hx - lx), 210 / (hy - ly))
    function S(p) { return [30 + (p[0] - lx) * s, 30 + (hy - p[1]) * s] }
    var Q = P.map(S), C = [0, 0]
    for (i = 0; i < 4; i++) { C[0] += Q[i][0] / 4; C[1] += Q[i][1] / 4 }
    function legTxt(k) { return o.len(o.legs[k][1]) + ' ' + COMPASS[o.legs[k][0]] }
    var outA = cscr(o.iA), av = new Avoid(), items = [tPath([Q[0], Q[1]], DASHA), tPath([Q[1], Q[2]], DASHA)], leg3, n2, n3
    av.line([Q[0], Q[1], Q[2]])
    if (o.backA) {
      leg3 = [Q[2], Q[3]]; items.push(tPath(leg3, DASHA)); av.line(leg3)
      n2 = awayFrom(Q[1], Q[2], C); n3 = awayFrom(Q[2], Q[3], C)
    } else {
      // the last leg runs back along the second one: draw it just beside it, on the side away from the start
      var along = unitv(Q[2], Q[3]), d = Math.min(9, o.legs[2][1] * s / 3)
      var br = [Q[2], add(add(Q[2], outA, d), along, d), add(add(Q[3], outA, d), along, -d), Q[3]]
      items.push(tPath(br, DASHA)); av.line(br)
      leg3 = [br[1], br[2]]; n3 = outA; n2 = [-outA[0], -outA[1]]
    }
    items.push(tPath([Q[0], Q[3]], { arrow: true }), { k: 'ball', x: q1(Q[0][0]), y: q1(Q[0][1]), r: 4 }, { k: 'ball', x: q1(Q[3][0]), y: q1(Q[3][1]), r: 4 })
    av.line([Q[0], Q[3]]).box(Q[0], 6, 6).box(Q[3], 6, 6).box(Q[1], 6, 6).box(Q[2], 6, 6)
    var NX = q1(30 + (hx - lx) * s + 50)
    items.push(northArrow(NX, 4)); av.box([NX, 12], 9, 22)
    // Leg labels, each beside its own leg and clear of every line (the displacement too) and of the labels already
    // placed. When the last leg runs back along the second, its label goes on the outer side of its lane, where nothing
    // else is drawn, and is placed first; then the shorter of the other two (it has the fewest clear spots), and the
    // second leg's label takes the inner side if it is clear there. In a U-shaped trip each label goes outside the U
    // first, the shortest leg's first.
    function neg(n) { return [-n[0], -n[1]] }
    var segs = [[Q[0], Q[1]], [Q[1], Q[2]], leg3], sides, order
    if (o.backA) {
      sides = [awayFrom(Q[0], Q[1], Q[2]), awayFrom(Q[1], Q[2], Q[0]), awayFrom(Q[2], Q[3], Q[1])].map(function (n) { return [n, neg(n)] })
      order = [0, 1, 2].sort(function (a, b) { return o.legs[a][1] - o.legs[b][1] })
    } else {
      sides = [[awayFrom(Q[0], Q[1], Q[3]), neg(awayFrom(Q[0], Q[1], Q[3]))], [n2, n3], [n3, n2]]
      order = [2].concat(o.legs[0][1] < o.legs[1][1] ? [0, 1] : [1, 0])
    }
    var legLab = []
    // (the second leg's label tries the inner side and then just past its tip before it would stack beside the lane's)
    order.forEach(function (k) {
      var c = o.backA || k !== 1 ? segSpots(segs[k][0], segs[k][1], sides[k], legTxt(k)) : segSpots(segs[k][0], segs[k][1], [n2], legTxt(k)).concat(segSpots(segs[k][0], segs[k][1], [n3], legTxt(k)))
      legLab[k] = av.text(c, legTxt(k))
    })
    var dl = 'displacement ' + o.Rt, nd = awayFrom(Q[0], Q[3], Q[1])
    items.push(legLab[0], legLab[1], legLab[2], av.text(segSpots(Q[0], Q[3], [nd, neg(nd)], dl), dl),
      av.text(roundSpots(Q[0], 4, 'start', 11).concat(roundSpots(Q[0], 14, 'start', 11)), 'start', { size: 11, muted: true }),
      av.text(roundSpots(Q[3], 4, 'end', 11).concat(roundSpots(Q[3], 14, 'end', 11)), 'end', { size: 11, muted: true }))
    var legList = legTxt(0) + ', then ' + legTxt(1) + ', then ' + legTxt(2)
    var f1 = figScene('Map of the trip seen from above, north up, to scale. Dashed arrows from the start: ' + legList + '. A solid arrow from the start to the end is the displacement, ' + o.Rt + '.',
      'Seen from above, to scale' + (o.backA ? '' : ' (the last leg runs back along the second and is drawn just beside it)') + '. The dashed legs add up to the distance, ' + o.Dt + '; the solid arrow from start to end is the displacement.', items)
    // the two perpendicular parts
    var T = [[0, 0]]
    T.push(add(T[0], CVEC[o.netIdx], o.netAbs)); T.push(add(T[1], CVEC[o.iS], o.Ls))
    var tx = T.map(function (p) { return p[0] }), ty = T.map(function (p) { return p[1] })
    var ux = Math.min.apply(null, tx), uy = Math.max.apply(null, ty)
    var U = T.map(function (p) { return [30 + (p[0] - ux) * s, 30 + (uy - p[1]) * s] })
    var b1 = unitv(U[1], U[0]), b2 = unitv(U[1], U[2]), sq8 = Math.min(8, o.netAbs * s / 3, o.Ls * s / 3)
    var p1 = o.len(o.netAbs) + ' ' + COMPASS[o.netIdx], p2 = o.len(o.Ls) + ' ' + COMPASS[o.iS], av2 = new Avoid()
    var NX2 = q1(Math.max(U[0][0], U[1][0], U[2][0]) + 60)
    av2.line([U[0], U[1], U[2], U[0]]).box([NX2, 12], 9, 22)
    var items2 = [tPath([U[0], U[1]], DASHA), tPath([U[1], U[2]], DASHA), tPath([U[0], U[2]], { arrow: true }),
      tPath([add(U[1], b1, sq8), add(add(U[1], b1, sq8), b2, sq8), add(U[1], b2, sq8)], { muted: true }), northArrow(NX2, 4),
      av2.text(besideSpots(U[0], U[1], awayFrom(U[0], U[1], U[2]), p1), p1), av2.text(besideSpots(U[1], U[2], awayFrom(U[1], U[2], U[0]), p2), p2),
      av2.text(besideSpots(U[0], U[2], awayFrom(U[0], U[2], U[1]), o.Rt), o.Rt)]
    var f2 = figScene('Right triangle, same scale: a dashed arrow ' + p1 + ', then a dashed arrow ' + p2 + '. The solid arrow from the start of the first to the tip of the second is the displacement, ' + o.Rt + '.',
      'First combine the ' + o.lineR + ' legs into ' + p1 + '. That part and the ' + p2 + ' are perpendicular, so the displacement is ' + o.sqrtTxt + ' = ' + o.Rt + '.', items2)
    return { figs: [f1, f2], look: 'The first sketch in Picture it shows the trip from above: the dashed legs, ' + legTxt(0) + ', ' + legTxt(1) + ' and ' + legTxt(2) + ', add up to the distance, and the solid arrow from start to end is the displacement. The second sketch shows that arrow as the long side of a right triangle.' }
  }

  /** u1-velocity-change, rebound: the object before and after (velocity arrows, away from the surface positive), and
      the change in velocity on a number line. o: B (the context), v1, v2, sum, acc, dt. */
  function bounceFigs(h, o) {
    var B = o.B, v1 = o.v1, v2 = o.v2, f1 = h.fix(v1, 1), f2 = h.fix(v2, 1), vI = '<i>v</i><sub>i</sub>', vF = '<i>v</i><sub>f</sub>'
    var labI = vI + ' = −' + f1 + ' m/s', labF = vF + ' = +' + f2 + ' m/s', dv = '+' + h.sig(o.sum, 3) + ' m/s'
    var k = 110 / Math.max(v1, v2), L1 = Math.max(16, v1 * k), L2 = Math.max(16, v2 * k), items
    var floor = B.obj === 'rubber ball', kick = B.obj === 'soccer ball', puck = B.obj === 'hockey puck'
    if (floor) {
      var Y = 160, y1 = Y - 30 - L1, y2 = Y - 12
      items = [{ k: 'ground', x1: 30, x2: 270, y: Y },
        { k: 'ball', x: 80, y: q1(y1), r: 10 }, tArrow([80, y1 + 11], [80, y1 + 11 + L1], 'vel', labI),
        tText([80, y1 - 24], 'before it hits the floor', { size: 11, muted: true }),
        { k: 'ball', x: 200, y: y2, r: 10 }, tArrow([200, y2 - 11], [200, y2 - 11 - L2], 'vel', labF),
        tText([200, y2 - 11 - L2 - 34], 'after it bounces', { size: 11, muted: true }),
        tArrow([300, Y - 20], [300, Y - 64], 'mute', '+')]
    } else {
      var what = kick ? 'the player' : puck ? 'the boards' : 'the wall'
      items = []
      ;[60, 134].forEach(function (g, r) {
        items.push({ k: 'ground', x1: kick ? 10 : 30, x2: 330, y: g })
        if (kick) items.push({ k: 'person', x: 46, ground: g, h: 50 })
        var hw = puck ? 14 : 10, cy = puck ? g - 4 : g - 10
        items.push(puck ? { k: 'block', x: 210, y: cy, w: 28, h: 8 } : { k: 'ball', x: 210, y: cy, r: 10 })
        var ay = puck ? g - 18 : cy
        var a0 = r === 0 ? 210 - hw - 2 : 210 + hw + 2, a1 = r === 0 ? a0 - L1 : a0 + L2
        // the value sits above the arrow, starting at the object's side and running the way the arrow points, so a short
        // arrow's label never reaches back over the ball or the puck
        items.push(tArrow([a0, ay], [a1, ay], 'vel'), tText([r === 0 ? a0 - 1 : a0 + 1, ay - 13], r === 0 ? labI : labF, { anchor: r === 0 ? 'end' : 'start' }))
        items.push(tText([kick ? 76 : 42, g - 46], r === 0 ? (kick ? 'rolling toward the player' : 'before it hits ' + what) : (kick ? 'after the kick' : 'after it bounces back'), { anchor: 'start', size: 11, muted: true }))
      })
      if (!kick) items.unshift({ k: 'wall', x: 30, y1: 6, y2: 140, side: 'left' })
      items.push(tArrow([210, 162], [260, 162], 'mute', '+'))
    }
    var cap1 = 'Taking ' + B.aw + ' as positive, the velocity reverses: −' + f1 + ' m/s before, +' + f2 + ' m/s after.'
    var f1g = figScene('The ' + B.obj + ' before and after. Before, its velocity arrow points ' + B.tw + ': minus ' + f1 + ' m/s. After, it points ' + B.aw + ': plus ' + f2 + ' m/s. The plus direction is ' + B.aw + '.', cap1, items)
    var aLab2 = '<i>a</i> = ' + h.sig(o.sum / o.dt, 3) + ' ' + MS2
    if (floor) {
      // a vertical bounce: the number line stands upright, up positive, with +v_f at the top and −v_i at the bottom
      var kv = 180 / (v1 + v2), YF = 50, Z = YF + v2 * kv, YI = Z + v1 * kv, xa = 40, xi = 80, xf = 120, xd = 250
      var it3 = [tText([xa, YF - 40], 'positive: upward', { size: 11, muted: true }), tText([xa, YF - 26], '<i>v</i> (m/s)'),
        tPath([[xa, YI + 14], [xa, YF - 16]], { arrow: true, muted: true }), tPath([[xa - 4, Z], [xa + 4, Z]], { muted: true }),
        tText([xa - 8, Z], '0', { anchor: 'end', size: 11, muted: true }), tPath([[xa + 6, Z], [xd - 10, Z]], DASH),
        tArrow([xi, Z], [xi, YI], 'vel'), tText([xi + 8, (Z + YI) / 2], labI, { anchor: 'start' }),
        tArrow([xf, Z], [xf, YF], 'vel'), tText([xf + 8, (Z + YF) / 2], labF, { anchor: 'start' }),
        tPath([[xi + 4, YI], [xd - 4, YI]], DASH), tPath([[xf + 4, YF], [xd - 4, YF]], DASH),
        tPath([[xd, YI], [xd, YF]], { arrow: true }), tPath([[xd - 5, Z], [xd + 5, Z]], { muted: true }), tText([xd, YF - 14], 'Δ<i>v</i> = ' + dv, { size: 13 }),
        tText([xd + 10, (Z + YI) / 2], f1 + ' m/s', { anchor: 'start', size: 11, muted: true }), tText([xd + 10, (Z + YF) / 2], f2 + ' m/s', { anchor: 'start', size: 11, muted: true })]
      if (o.acc) it3.push(tArrow([xd + 92, Z + 30], [xd + 92, Z - 30], 'acc'), tText([xd + 102, Z], aLab2, { anchor: 'start' }))
      var f3g = figScene('An upright velocity number line, upward positive. Green arrows from zero: the initial velocity, ' + f1 + ' m/s pointing down (minus ' + f1 + '), and the final velocity, ' + f2 + ' m/s pointing up (plus ' + f2 + '). Beside them the change in velocity runs from minus ' + f1 + ' up to plus ' + f2 + ': ' + f1 + ' m/s up to zero and ' + f2 + ' m/s more, ' + bare(dv) + '.' + (o.acc ? ' An orange arrow shows the average acceleration pointing up, the same way.' : ''),
        'Up is positive. Δ<i>v</i> runs from the tip of ' + vI + ' up to the tip of ' + vF + ': ' + f1 + ' m/s up to zero, then ' + f2 + ' m/s more, so ' + dv + '.' + (o.acc ? ' The average acceleration points the same way: upward.' : ''), it3)
      return { figs: [f1g, f3g], look: 'The first sketch in Picture it shows the ' + B.obj + ' before and after: with upward positive, its green velocity arrow points down (−' + f1 + ' m/s) and then up (+' + f2 + ' m/s). On the upright number line in the second sketch, Δ<i>v</i> runs from −' + f1 + ' up to +' + f2 + ' m/s: ' + f1 + ' m/s up to zero and ' + f2 + ' m/s more' + (o.acc ? ', so the average acceleration points up' : '') + '.' }
    }
    // the change in velocity on a number line
    var k2 = 220 / (v1 + v2), X0 = 40 + v1 * k2, XI = 40, XF = 260, mx = 150
    var it2 = [tText([150, 0], 'positive: ' + B.aw, { size: 11, muted: true }),
      tArrow([X0, 22], [XI, 22], 'vel', labI), tArrow([X0, 46], [XF, 46], 'vel', labF),
      tPath([[X0, 12], [X0, 74]], DASH), tPath([[20, 80], [284, 80]], { arrow: true, muted: true }),
      tPath([[X0, 76], [X0, 84]], { muted: true }), tText([X0, 95], '0', { size: 11, muted: true }), tText([292, 80], '<i>v</i> (m/s)', { anchor: 'start' }),
      tPath([[XI, 28], [XI, 110]], DASH), tPath([[XF, 52], [XF, 110]], DASH),
      tPath([[XI, 114], [XF, 114]], { arrow: true }), tText([mx, 130], 'Δ<i>v</i> = ' + dv, { size: 13 }),
      tMeasure([XI, 150], [X0, 150], f1 + ' m/s'), tMeasure([X0, 150], [XF, 150], f2 + ' m/s')]
    if (o.acc) it2.push(tArrow([mx - 30, 184], [mx + 30, 184], 'acc', aLab2))
    var f2g = figScene('A velocity number line with ' + B.aw + ' positive. Green arrows from zero: the initial velocity, minus ' + f1 + ' m/s, and the final velocity, plus ' + f2 + ' m/s. Below, the change in velocity runs from minus ' + f1 + ' to plus ' + f2 + ': ' + f1 + ' m/s back to zero and ' + f2 + ' m/s more, ' + bare(dv) + '.' + (o.acc ? ' An orange arrow shows the average acceleration pointing the same way.' : ''),
      'Δ<i>v</i> runs from the tip of ' + vI + ' to the tip of ' + vF + ': ' + f1 + ' m/s back to zero, then ' + f2 + ' m/s more, so ' + dv + '.' + (o.acc ? ' The average acceleration points the same way: ' + B.aw + '.' : ''), it2)
    return { figs: [f1g, f2g], look: 'The first sketch in Picture it shows the ' + B.obj + ' before and after: with ' + B.aw + ' positive, its green velocity arrow points ' + B.tw + ' (−' + f1 + ' m/s) and then ' + B.aw + ' (+' + f2 + ' m/s). On the number line in the second sketch, Δ<i>v</i> runs from −' + f1 + ' to +' + f2 + ' m/s: ' + f1 + ' m/s back to zero and ' + f2 + ' m/s more.' }
  }

  /** u1-velocity-change, right-angle turn: the turn seen from above, and Δv = v_f + (−v_i) tip to tail, to scale.
      o: T (the context), iA, iB, v1, v2, R, dirOk, acc, dt, equal. */
  function turnFigs(h, o) {
    function spd(x) { return h.fix(x, 1) + ' m/s' }
    var vI = '<i>v</i><sub>i</sub>', vF = '<i>v</i><sub>f</sub>', uA = cscr(o.iA), uB = cscr(o.iB), C = [150, 150]
    var k = 60 / Math.max(o.v1, o.v2), L1 = o.v1 * k, L2 = o.v2 * k
    var B1 = add(C, uA, -95), B2 = add(C, uB, 62)
    function car(p, u, lab) { var along = Math.abs(u[0]) > 0; return { k: 'block', x: q1(p[0]), y: q1(p[1]), w: along ? 24 : 12, h: along ? 12 : 24, label: lab } }
    var pts = [add(C, uA, -140), add(C, uA, -28), C, add(C, uB, 28), add(C, uB, 140)]
    var xsT = pts.map(function (p) { return p[0] }), ysT = pts.map(function (p) { return p[1] })
    var items = [tPath(pts, { smooth: true, dash: true, muted: true }),
      car(B1, uA, 'before'), tArrow(add(B1, uA, 15), add(B1, uA, 15 + L1), 'vel', vI + ' = ' + spd(o.v1)),
      car(B2, uB, 'after'), tArrow(add(B2, uB, 15), add(B2, uB, 15 + L2), 'vel', vF + ' = ' + spd(o.v2)),
      northArrow(q1(Math.max.apply(null, xsT) + 40), q1(Math.min.apply(null, ysT)))]
    var f1 = figScene('The ' + o.T.obj + '’s path seen from above, north up. Before the turn its velocity arrow points ' + COMPASS[o.iA] + ', ' + spd(o.v1) + '; after the turn it points ' + COMPASS[o.iB] + ', ' + spd(o.v2) + '.',
      'Seen from above. Before the turn the ' + o.T.obj + ' moves ' + COMPASS[o.iA] + ' at ' + spd(o.v1) + '; after it, ' + COMPASS[o.iB] + ' at ' + spd(o.v2) + '.' + (o.equal ? ' Same speed, different direction.' : ''), items)
    var k2 = 120 / Math.max(o.v1, o.v2), O = [40, 40], F = add(O, uB, o.v2 * k2), E = add(F, cscr(opp(o.iA)), o.v1 * k2)
    var n = awayFrom(O, E, F), dTxt = 'Δ<i>v</i> = ' + h.sig(o.R, 3) + ' m/s', b1 = unitv(F, O), b2 = unitv(F, E)
    var lF = vF + ' = ' + spd(o.v2), lI = '−' + vI + ' = ' + spd(o.v1), av = new Avoid()
    av.arrow(O, F).arrow(F, E).arrow(O, E)
    var items2 = [tArrow(O, F, 'vel'), tArrow(F, E, 'vel'), tPath([O, E], { arrow: true }),
      tPath([add(F, b1, 8), add(add(F, b1, 8), b2, 8), add(F, b2, 8)], { muted: true })]
    // every label is placed beside its own arrow, outside the triangle first, clear of the arrows and of each other;
    // then the north mark goes in a corner that none of them uses
    var nF = awayFrom(O, F, E), nI = awayFrom(F, E, O)
    items2.push(av.text(segSpots(O, F, [nF, [-nF[0], -nF[1]]], lF, 13), lF, { size: 13 }), av.text(segSpots(F, E, [nI, [-nI[0], -nI[1]]], lI, 13), lI, { size: 13 }),
      av.text(segSpots(O, E, [n, [-n[0], -n[1]]], dTxt, 13), dTxt, { size: 13 }))
    if (o.acc) {
      var c = add(mid(O, E), n, 2 * sideOff(n, dTxt, 13) + 14), u = unitv(O, E), aT = '<i>a</i> = ' + h.sig(o.R / o.dt, 3) + ' ' + MS2
      var c0 = add(c, u, -26), c1 = add(c, u, 26)
      av.arrow(c0, c1)
      items2.push(tArrow(c0, c1, 'acc'), av.text(segSpots(c0, c1, [n, [-n[0], -n[1]]], aT, 13), aT, { size: 13 }))
    }
    var xs2 = [O[0], F[0], E[0]], ys2 = [O[1], F[1], E[1]], R2 = Math.max.apply(null, xs2) + 40, L2x = Math.min.apply(null, xs2) - 40
    var T2 = Math.min.apply(null, ys2), B2y = Math.max.apply(null, ys2)
    var np = av.spot([[R2 + 20, T2 + 14], [R2 + 60, T2 + 14], [L2x - 20, T2 + 14], [R2 + 20, B2y - 14], [L2x - 20, B2y - 14], [R2 + 110, T2 + 14], [L2x - 70, T2 + 14]], 10, 28)
    items2.push(northArrow(q1(np[0]), q1(np[1] - 10)))
    var f2 = figScene('Vector subtraction to scale, north up: the final velocity, ' + spd(o.v2) + ' ' + COMPASS[o.iB] + ', then from its tip the reversed initial velocity, ' + spd(o.v1) + ' ' + COMPASS[opp(o.iA)] + '. The arrow from the start of the first to the tip of the second is the change in velocity, ' + h.sig(o.R, 3) + ' m/s, ' + o.dirOk + '.' + (o.acc ? ' An orange arrow beside it shows the average acceleration pointing the same way.' : ''),
      'Tip to tail, to scale: ' + vF + ' (' + spd(o.v2) + ' ' + COMPASS[o.iB] + ') plus −' + vI + ' (' + spd(o.v1) + ' ' + COMPASS[opp(o.iA)] + '). They are perpendicular, so Δ<i>v</i> is the hypotenuse, ' + h.sig(o.R, 3) + ' m/s, ' + o.dirOk + '.' + (o.acc ? ' The average acceleration points the same way.' : ''), items2)
    return { figs: [f1, f2], look: 'In the first sketch in Picture it the ' + o.T.obj + '’s velocity arrow points ' + COMPASS[o.iA] + ' before the turn and ' + COMPASS[o.iB] + ' after it' + (o.equal ? '; the two arrows have the same length but point different ways' : '') + '. The second sketch adds ' + vF + ' and the reversed initial velocity, −' + vI + ', tip to tail; Δ<i>v</i> is the arrow from the start of the first to the tip of the second.' }
  }

  /** u1-stopping-distance: the two stretches of the stop, to scale. o: v, tr, a, dR, dB, S. */
  function stopFigs(h, o) {
    function m(x) { return h.sig(x, 3) + ' m' }
    var x0 = 70, W = 250, k = W / o.S, xb = x0 + o.dR * k, xs = x0 + W, Y = 80, vT = h.sig(o.v, 3) + ' m/s', aT = h.fix(o.a, 1) + ' ' + MS2
    var items = [{ k: 'ground', x1: 0, x2: xs + 30, y: Y }, { k: 'cart', x: x0 - 28, ground: Y, w: 54, label: 'car' },
      tArrow([x0 - 50, 30], [x0 - 6, 30], 'vel'), tText([x0 - 56, 30], '<i>v</i><sub>0</sub> = ' + vT, { anchor: 'end' }),
      tPath([[xb, 26], [xb, Y]], DASH), tText([xb, 14], 'brakes on', { size: 11, muted: true }),
      tPath([[xs, 26], [xs, Y]], DASH), tText([xs, 14], 'stops', { size: 11, muted: true }),
      tArrow([(xb + xs) / 2 + 20, 48], [(xb + xs) / 2 - 20, 48], 'acc')]
    // The acceleration and its label stay between the two dashed lines, where the car brakes: on one line above the
    // arrow when it fits there, otherwise a above the arrow and its value below it.
    var aLab = '<i>a</i> = ' + aT, cx = (xb + xs) / 2
    if (textW(aLab, 13) + 12 <= xs - xb) items.push(tText([cx, 34], aLab, { size: 13 }))
    else items.push(tText([cx, 34], '<i>a</i>', { size: 13 }), tText([cx, 63], aT))
    items.push(tMeasure([x0, 100], [xb, 100]), tText([(x0 + xb) / 2, 113], m(o.dR)), tMeasure([xb, 100], [xs, 100]), tText([(xb + xs) / 2, 113], m(o.dB)),
      tMeasure([x0, 136], [xs, 136]), tText([(x0 + xs) / 2, 149], m(o.S) + ' in all'))
    var f = figScene('A car on a level road, to scale. Moving at ' + vT + ', it travels ' + m(o.dR) + ' before the brakes go on (a dashed line), then ' + m(o.dB) + ' while braking, with an acceleration of ' + bare(aT) + ' pointing backward, until it stops: ' + m(o.S) + ' in all.',
      'To scale. For the ' + h.sig(o.tr, 2) + ' s reaction time the car keeps ' + vT + ', with no acceleration, and covers ' + m(o.dR) + '. Then the acceleration, ' + aT + ', points backward, against the velocity, and the car covers ' + m(o.dB) + ' more before it stops.', items)
    return { figs: [f], look: 'The sketch in Picture it shows the two stretches to scale. Until the brakes go on nothing slows the car, so its velocity stays ' + vT + '; after that the orange acceleration arrow points backward, opposite the green velocity, so the car slows down until it stops.' }
  }

  /** u1-vertical-throw-signs: the trip up and the trip down side by side, to scale, with the object at the asked instant,
      and its free-body diagram. o: place, H, v0, gv, gTxt, up, mode, t, tT, vUp, yUp, tTop, cv, cy, aTxt. */
  function throwFigs(h, o) {
    function plus(x) { return (x > 0 ? '+' : '') + h.sig(x, 3) }
    var obj = o.place.obj, yTop = o.v0 * o.v0 / (2 * o.gv), s = 250 / (yTop + o.H)
    function Y(y) { return 30 + (yTop - y) * s }
    var Y0 = Y(0), Yt = Y(yTop), Yg = Y(-o.H), xu = 95, xd = 235, xm = 165, XR = 330, c = Math.min(10, (Y0 - Yt) / 2)
    // up one column and down the other, joined over the top (the apex is at the true height)
    var pts = [[xu, Y0], [xu, Yt + c], [xu, Yt], [xm, Yt], [xd, Yt], [xd, Yt + c], [xd, Yg]]
    var Yb = Y(o.yUp), rising = o.vUp > 0, xb = rising ? xu : xd, inner = rising ? 1 : -1
    var bridge = o.place.gr === 'the river', items = [{ k: 'ground', x1: 0, x2: XR + 20, y: q1(Yg) }]
    if (bridge) items.push({ k: 'rect', x: 10, y: q1(Y0), w: 72, h: 7 }, { k: 'rect', x: 40, y: q1(Y0 + 7), w: 12, h: q1(Yg - Y0 - 7) })
    else items.push({ k: 'rect', x: 20, y: q1(Y0), w: 62, h: q1(Yg - Y0) })
    var vmax = Math.sqrt(o.v0 * o.v0 + 2 * o.gv * o.H), Lv = Math.max(14, Math.abs(o.vUp) * 60 / vmax)
    if (!rising) Lv = Math.max(14, Math.min(Lv, Yg - Yb - 14))
    var vLab = o.mode === 'v' ? '<i>v</i> = ' + plus(o.cv) + ' m/s' : '<i>v</i>', aLab = '<i>a</i> = ' + o.aTxt + ' ' + MS2
    var tLab = '<i>t</i> = ' + o.tT + ' s', tw = textW(tLab, 12)
    // a falling ball’s velocity value sits just past the arrow tip (or a little lower), in a gap left in the dashed path
    var gapV = !rising && o.mode === 'v', tyV = Yb + 9 + Lv, gapEnd = tyV + (Yb - Yt < 24 ? 42 : 28)   // lower when its acceleration label is pushed down by the top of the path
    if (gapV) pts[pts.length - 1] = [xd, tyV]
    // the launch level and the ball's level, labelled at the right; kept at least 15 apart
    var yL = Y0, yB = Yb
    if (o.mode === 'y' && Math.abs(yB - yL) < 15) { var mid2 = (yL + yB) / 2, sg = yB > yL ? 1 : -1; yL = mid2 - sg * 7.5; yB = mid2 + sg * 7.5 }
    // the launch level is marked to the right of the down column; a falling ball's time label sits just above it
    // when the ball is near that level
    var xL = xd + 12, tY = !rising && Math.abs(Yb - Y0) < 14 ? Math.min(Yb, Y0) - 12 : Yb
    if (gapV && Y0 > tyV - 4 && Y0 < gapEnd + 4) xL = Math.max(xL, xb + textW(vLab, 13) / 2 + 10)
    if (gapV && gapEnd < Yg - 4) items.push(tPath([[xd, gapEnd], [xd, Yg]], DASH))
    // The acceleration arrow stands beside the ball on the side toward the middle; near the top of the flight it starts
    // just under the path over the top, so it never crosses it. Its label is placed on the open side, clear of the
    // roof, cliff or bridge, the dashed lines and the other labels.
    var ax = xb + inner * 18, aTop = Math.max(Yb - 14, Yt + 5), aBot = aTop + 28
    // y mode: the ball's level, dashed to its label at the right; for a rising ball right under the top it would run
    // along the path over the top, so only the part right of the trip down is drawn
    var lvl = o.mode === 'y' && Math.abs(Yb - Y0) >= 8 ? [[rising ? (Yb - Yt < 8 ? xd + 12 : xb + 26) : tY !== Yb ? xb + 12 : xb + 16 + tw, Yb], [XR, Yb]] : null
    var tItem = rising ? tText([xb - 12, Math.min(Yb, Y0 - 9)], tLab, { anchor: 'end' }) : tText([xb + 12, tY], tLab, { anchor: 'start' })
    var vA = rising ? [[xb, Yb - 9], [xb, Yb - 9 - Lv]] : [[xb, Yb + 9], [xb, Yb + 9 + Lv]], av = new Avoid()
    av.line(pts).line([[xL, Y0], [XR, Y0]]).line([[0, Yg], [XR + 20, Yg]]).box([xb, Yb], 8, 8).box([xm, Yt - 10], textW('top, 0.000 s', 11) / 2 + 3, 9)
      .box([tItem.anchor === 'end' ? tItem.x - tw / 2 : tItem.x + tw / 2, tItem.y], tw / 2 + 3, 9).arrow(vA[0], vA[1]).line([[ax, aTop], [ax, aBot]])
    if (bridge) av.box([46, Y0 + 3.5], 36, 3.5).box([46, (Y0 + Yg) / 2], 6, (Yg - Y0) / 2)
    else av.box([51, (Y0 + Yg) / 2], 31, (Yg - Y0) / 2)
    if (lvl) av.line(lvl)
    var am = aTop + 14, as = inner > 0 ? 'start' : 'end', ox = ax + inner * 8
    var aItem = av.text([[ox, am, as], [ox, am + 12, as], [ox, am - 12, as], [ox, aBot - 2, as], [ox, aTop + 2, as], [ox, aBot + 12, as], [ox, aTop - 10, as],
      [ax, aBot + 12], [ax + inner * 20, aBot + 14, as], [ox, am + 24, as], [ox, am - 24, as]], aLab, { size: 13 })
    items.push(tPath([[xL, Y0], [XR, Y0]], DASH), tText([XR + 6, yL], '<i>y</i> = 0 (launch)', { anchor: 'start', size: 11 }),
      tPath(pts, { smooth: true, dash: true, muted: true }), tText([xm, Yt - 10], 'top, ' + h.sig(o.tTop, 3) + ' s', { size: 11, muted: true }),
      { k: 'ball', x: xb, y: q1(Yb), r: 7 }, tItem, tArrow([ax, aTop], [ax, aBot], 'acc'), aItem,
      tArrow(vA[0], vA[1], 'vel', vLab),
      tMeasure([8, Yg], [8, Y0], '<i>H</i> = ' + h.fix(o.H, 0) + ' m'),
      tText([XR - 20, Yg + 18], o.place.gr, { size: 11, muted: true }),
      tArrow([XR + 100, Yg - (o.up ? 20 : 56)], [XR + 100, Yg - (o.up ? 56 : 20)], 'mute', '+'))
    if (o.mode === 'y') {
      if (lvl) items.push(tPath(lvl, DASH))
      items.push(tText([XR + 6, yB], '<i>y</i> = ' + plus(o.cy) + ' m', { anchor: 'start' }))
    }
    var posWord = o.up ? 'upward' : 'downward', where = o.yUp > 0 ? 'above' : 'below'
    var f1 = figScene('The ' + obj + '’s trip up and trip down drawn side by side, to scale, from a launch point ' + h.fix(o.H, 0) + ' m over ' + o.place.gr + '. The plus direction is ' + posWord + '. At ' + o.tT + ' s the ' + obj + ' is ' + h.sig(Math.abs(o.yUp), 3) + ' m ' + where + ' the launch point, moving ' + (rising ? 'up' : 'down') + '; its acceleration arrow points down, a = ' + bare(o.aTxt) + ' m/s².',
      'The trip up and the trip down are drawn side by side; the ' + obj + ' really moves along one vertical line. With ' + posWord + ' positive, <i>a</i> = ' + o.aTxt + ' ' + MS2 + ' everywhere. At ' + o.tT + ' s it is ' + (rising ? 'still rising' : 'on its way down') + (o.mode === 'y' ? ', ' + h.sig(Math.abs(o.yUp), 3) + ' m ' + where + ' the launch point' : '') + '.', items)
    var f2 = flightFbd(obj, o.gTxt, 'Once it leaves the hand, gravity is the only force on the ' + obj + ', so its acceleration is <i>g</i> downward the whole flight, even at the top.')
    return { figs: [f1, f2], look: 'In the sketch in Picture it, ' + posWord + ' is positive and <i>y</i> = 0 at the launch point. Once the ' + obj + ' leaves the hand, gravity is the only force on it, so the orange acceleration arrow points down everywhere, even at the top. At ' + o.tT + ' s it has ' + (rising ? 'not yet reached' : 'already passed') + ' the top (' + h.sig(o.tTop, 3) + ' s), so its green velocity arrow points ' + (rising ? 'up' : 'down') + '.' }
  }

  /** u1-vt-area: the trip the graph describes, to scale: the leg out while v > 0, the leg back while v < 0, and the
      displacement from start to end. Drawn upright for the elevator. o: obj, A1, A2, A3p, A3n, D, S, tc, t3, mode, x0. */
  function vtFigs(h, o) {
    var U = o.obj.u, n = o.obj.n, Aout = o.A1 + o.A2 + o.A3p, p0 = o.x0, pT = p0 + Aout, pE = p0 + o.D
    function m(x) { return h.sig(x, 3) + ' ' + U }
    var lo = Math.min(p0, pE), hi = pT, vert = n === 'elevator', items = []
    var outTxt = '0 to ' + o.tc + ' s: ' + m(Aout), backTxt = o.tc + ' to ' + o.t3 + ' s: ' + m(o.A3n) + ' back'
    var dTxt = 'displacement ' + (o.D > 0 ? '+' : '') + m(o.D), vPos = '<i>v</i> positive', vNeg = '<i>v</i> negative'
    var startTxt = o.mode === 'pos' ? 'start, <i>x</i> = ' + h.fix(o.x0, 1) + ' ' + U : 'start, 0 s'
    var endTxt = o.mode === 'pos' ? o.t3 + ' s, <i>x</i> = ' + m(o.x0 + o.D) : 'end, ' + o.t3 + ' s'
    if (!vert) {
      var k = 240 / (hi - lo), y1 = 46, y2 = 104, y3 = 144
      var X = function (p) { return 40 + (p - lo) * k }
      // the leg-back text sits over its leg if it fits there (clear of the turn and of the line dropped from the start),
      // otherwise beside the turn
      var bw = Math.max(textW(backTxt, 12), textW(vNeg, 11)) / 2 + 4, bx = Math.min((X(pT) + X(pE)) / 2, X(pT) - 6 - bw), over = Math.abs(bx - X(p0)) > bw + 4
      items.push(tText([(X(p0) + X(pT)) / 2, y1 - 28], outTxt), tText([(X(p0) + X(pT)) / 2, y1 - 14], vPos, { size: 11, muted: true }),
        tPath([[X(p0), y1], [X(pT), y1]], DASHA),
        tPath([[X(pT) + 3, y1 + 2], [X(pT) + 22, (y1 + y2) / 2], [X(pT) + 3, y2 - 2]], { smooth: true, muted: true }),
        tText([X(pT) + 28, (y1 + y2) / 2], 'turns at ' + o.tc + ' s', { anchor: 'start', size: 11, muted: true }),
        over ? tText([bx, y2 - 30], backTxt) : tText([X(pT) + 14, y2 + 16], backTxt, { anchor: 'start' }),
        over ? tText([bx, y2 - 16], vNeg, { size: 11, muted: true }) : tText([X(pT) + 14, y2 + 30], vNeg, { anchor: 'start', size: 11, muted: true }),
        tPath([[X(pT), y2], [X(pE), y2]], DASHA),
        tPath([[X(p0), y3], [X(pE), y3]], { arrow: true }), tText([(X(p0) + X(pE)) / 2, y3 + 16], dTxt),
        tPath([[X(p0), y1 + 4], [X(p0), y3]], DASH), tPath([[X(pE), y2 + 4], [X(pE), y3]], DASH),
        tText([X(p0) - 8, y1], startTxt, { anchor: 'end', size: 11, muted: true }),
        // the end label sits left of the leg back's tip; when the line dropped from the start would run through it (a
        // small displacement to the right), it goes just below the leg back, starting right of the tip, instead
        X(p0) < X(pE) + 2 && X(p0) > X(pE) - 12 - textW(endTxt, 11) ? tText([X(pE) + 6, y2 + 16], endTxt, { anchor: 'start', size: 11, muted: true })
          : tText([X(pE) - 8, y2], endTxt, { anchor: 'end', size: 11, muted: true }))
    } else {
      var kv = 180 / (hi - lo), c1 = 60, c2 = 200, c3 = Math.max(330, c2 + 34 + textW(backTxt, 12))
      var Y = function (p) { return 40 + (hi - p) * kv }, ym = Math.min((Y(pT) + Y(pE)) / 2, Y(pE) - 8)   // clear of the end label below the tip
      items.push(tPath([[c1, Y(p0)], [c1, Y(pT)]], DASHA), tText([c1 + 10, (Y(p0) + Y(pT)) / 2 - 8], outTxt, { anchor: 'start' }),
        tText([c1 + 10, (Y(p0) + Y(pT)) / 2 + 8], vPos, { anchor: 'start', size: 11, muted: true }),
        tPath([[c1 + 2, Y(pT) - 4], [(c1 + c2) / 2, Y(pT) - 30], [c2 - 2, Y(pT) - 4]], { smooth: true, muted: true }),
        tText([(c1 + c2) / 2, Y(pT) - 32], 'turns at ' + o.tc + ' s', { size: 11, muted: true }),
        tPath([[c2, Y(pT)], [c2, Y(pE)]], DASHA), tText([c2 + 10, ym - 8], backTxt, { anchor: 'start' }),
        tText([c2 + 10, ym + 8], vNeg, { anchor: 'start', size: 11, muted: true }),
        tPath([[c3, Y(p0)], [c3, Y(pE)]], { arrow: true }), tText([c3 + 10, (Y(p0) + Y(pE)) / 2], dTxt, { anchor: 'start' }),
        tText([c1, Y(p0) + 15], startTxt, { size: 11, muted: true }), tText([c2, Y(pE) + 15], endTxt, { size: 11, muted: true }),
        tText([c3, Y(p0) + (o.D > 0 ? 15 : -12)], 'start', { size: 11, muted: true }), tText([c3, Y(pE) + (o.D > 0 ? -12 : 15)], 'end', { size: 11, muted: true }))
    }
    var cap = 'While the velocity is positive the ' + n + ' moves ' + m(Aout) + ' (all the area on the positive side); while it is negative it comes ' + m(o.A3n) + ' back. '
    cap += o.mode === 'dist' ? 'Distance counts both dashed legs: ' + h.sig(Aout, 3) + ' + ' + h.sig(o.A3n, 3) + ' = ' + m(o.S) + '.'
      : o.mode === 'pos' ? 'Starting at <i>x</i> = ' + h.fix(o.x0, 1) + ' ' + U + ', the displacement of ' + m(o.D) + ' brings it to <i>x</i> = ' + m(o.x0 + o.D) + '.'
        : 'The solid arrow from start to end is the displacement, ' + m(o.D) + '.'
    var f = figScene('The ' + n + '’s trip drawn from the graph' + (vert ? ', upward positive' : '') + '. A dashed arrow out: ' + bare(outTxt) + ', with positive velocity. It turns at ' + o.tc + ' s, and a dashed arrow back: ' + bare(backTxt) + ', with negative velocity. A solid arrow from the start to the end: ' + bare(dTxt) + '.', cap, items)
    return { figs: [f], look: 'The sketch in Picture it turns the graph into the ' + n + '’s trip: from 0 to ' + o.tc + ' s the velocity is positive and the ' + n + ' moves ' + m(Aout) + ' ' + o.obj.pos + '; from ' + o.tc + ' to ' + o.t3 + ' s it is negative and the ' + n + ' comes ' + m(o.A3n) + ' back. The solid arrow from start to end is the displacement.' }
  }

  /** Time labels beside a row or column of dots, leaving out any that would crowd the next one (the last is always kept).
      at(i) is the dot's screen position; side 'below' (a row) or 'left' (a column). */
  function dotLabels(labels, at, side) {
    var out = [], edge = Infinity, i
    for (i = labels.length - 1; i >= 0; i--) {
      var p = at(i), w = textW(labels[i], 11)
      if (side === 'below') {
        if (p[0] + w / 2 + 4 > edge) continue
        out.push(tText([p[0], p[1] + 16], labels[i], { size: 11, muted: true })); edge = p[0] - w / 2
      } else {
        var d = Math.abs(edge - p[1])
        if (edge !== Infinity && d < 15) continue
        out.push(tText([p[0] - 12, p[1]], labels[i], { anchor: 'end', size: 11, muted: true })); edge = p[1]
      }
    }
    return out
  }

  /** u1-linearize-xt2: the data as a motion diagram, and x plotted against t² with its slope.
      o: ctx, tau, n, c, cm, a, k, tf (writes a time), xnTxt, xLab (the last position in m, as text), tn. */
  function linFigs(h, o) {
    var n = o.n, pos = [], labels = [], i, obj = o.ctx.obj
    for (i = 0; i <= n; i++) { pos.push(o.c * i * i * (o.cm ? 0.01 : 1)); labels.push(o.tf(i * o.tau) + ' s') }
    var pn = pos[n], dir = o.ctx.drop ? 'down' : obj === 'elevator' ? 'up' : 'right', items
    if (dir === 'right') {
      var k = 250 / pn, Yr = 50
      var at = function (j) { return [40 + pos[j] * k, Yr] }
      items = [{ k: 'dots', pts: pos.map(function (p, j) { return qp(at(j)) }) }].concat(dotLabels(labels, at, 'below'))
      items.push(tArrow([40, 20], [96, 20], 'acc', '<i>a</i>'), tMeasure([40, 84], [40 + pn * k, 84], o.xnTxt + ' in ' + o.tf(o.tn) + ' s'),
        tText([30, Yr], 'from rest', { anchor: 'end', size: 11, muted: true }))
    } else {
      var kv = 190 / pn
      var atv = function (j) { return [70, dir === 'down' ? 30 + pos[j] * kv : 30 + (pn - pos[j]) * kv] }
      items = [{ k: 'dots', pts: pos.map(function (p, j) { return qp(atv(j)) }) }].concat(dotLabels(labels, atv, 'left'))
      var ym = 30 + 95
      items.push(tArrow([110, dir === 'down' ? ym - 28 : ym + 28], [110, dir === 'down' ? ym + 28 : ym - 28], 'acc', '<i>a</i>'),
        tMeasure([150, atv(0)[1]], [150, atv(n)[1]], o.xnTxt + ' in ' + o.tf(o.tn) + ' s'))
    }
    var f1 = figScene('Motion diagram of the ' + obj + ': one dot for each time in the table, ' + o.tf(o.tau) + ' s apart, starting from rest' + (dir === 'right' ? '' : dir === 'down' ? ', moving down' : ', moving up') + '. Each gap is longer than the one before. An orange arrow shows the constant acceleration in the direction of motion. The ' + obj + ' covers ' + bare(o.xnTxt) + ' in ' + o.tf(o.tn) + ' s.',
      'Equal times between dots, ' + o.tf(o.tau) + ' s apart, and each gap is longer than the one before: the ' + obj + ' speeds up from rest with a constant acceleration (orange).' + (dir === 'down' ? ' Here <i>x</i> is measured downward from the release point.' : ''), items)
    // x against t²: a straight line through the origin
    var t2n = o.tn * o.tn, GX = 220, GY = 130, O = [60, 170]
    var GP = function (t2, x) { return [O[0] + t2 / t2n * GX, O[1] - x / pn * GY] }
    var last = GP(t2n, pn), M = GP(t2n / 2, pn / 2), pts = []
    for (i = 0; i <= n; i++) pts.push(qp(GP(i * o.tau * i * o.tau, pos[i])))
    var items2 = [tPath([[O[0], O[1] + 8], [O[0], O[1] - GY - 26]], { arrow: true, muted: true }), tPath([[O[0] - 8, O[1]], [O[0] + GX + 30, O[1]]], { arrow: true, muted: true }),
      tText([O[0] + 8, O[1] - GY - 30], '<i>x</i> (m)', { anchor: 'start' }), tText([O[0] + GX + 36, O[1]], '<i>t</i><sup>2</sup> (s<sup>2</sup>)', { anchor: 'start' }),
      tPath([O, GP(1.08 * t2n, 1.08 * pn)]), { k: 'dots', r: 3.5, pts: pts },
      tPath([last, [last[0], O[1]]], DASH), tPath([last, [O[0], last[1]]], DASH),
      tPath([[last[0], O[1] - 3], [last[0], O[1] + 3]], { muted: true }), tText([last[0], O[1] + 14], h.sig(t2n, 3), { size: 11, muted: true }),
      tText([O[0] - 6, last[1]], o.xLab, { anchor: 'end', size: 11, muted: true }),
      tText([M[0] + 16, M[1] + 16], 'slope = ½<i>a</i>', { anchor: 'start' }), tText([M[0] + 16, M[1] + 31], '= ' + h.sig(o.k, 3) + ' ' + MS2, { anchor: 'start' })]
    var f2 = figScene('Graph of position x in metres against time squared. The ' + (n + 1) + ' data points lie on a straight line through the origin, ending at ' + bare(o.xLab) + ' m at ' + h.sig(t2n, 3) + ' s². The slope is one half of a: ' + h.sig(o.k, 3) + ' m/s².',
      'Plotted against <i>t</i><sup>2</sup>, the data lie on a straight line through the origin. Its slope, ' + h.sig(o.k, 3) + ' ' + MS2 + ', is ½<i>a</i>, so <i>a</i> = ' + h.sig(o.a, 3) + ' ' + MS2 + '.', items2, { legend: false })
    return { figs: [f1, f2], look: 'The first sketch in Picture it shows the data as a motion diagram: equal times between dots, with gaps that keep growing, so the ' + obj + ' speeds up from rest with a constant acceleration. The second sketch plots <i>x</i> against <i>t</i><sup>2</sup>: the points lie on a straight line through the origin, and its slope is ½<i>a</i>.' }
  }

  /** u1-river-crossing: the crossing seen from above. o: ctx, vb, vc, W, mode, drift, vAcross. */
  function riverFigs(h, o) {
    function sp(x) { return h.fix(x, 1) + ' m/s' }
    var n = o.ctx.n, top = 30, bot = 170, vbL = '<i>v</i><sub>b</sub> = ' + sp(o.vb), vcL = '<i>v</i><sub>c</sub> = ' + sp(o.vc)
    var items = [{ k: 'ceiling', x1: 0, x2: 330, y: top }, { k: 'ground', x1: 0, x2: 330, y: bot },
      tArrow([236, 62], [282, 62], 'mute'), tText([259, 50], 'current', { size: 11, muted: true }), tArrow([236, 140], [282, 140], 'mute'),
      tMeasure([318, bot], [318, top]), tText([326, 100], '<i>W</i> = ' + h.fix(o.W, 0) + ' m', { anchor: 'start' }),
      tText([160, bot + 22], 'view from above', { size: 11, muted: true })]
    function boat(x, y, rot) { return o.ctx.self ? { k: 'ball', x: x, y: y, r: 7 } : { k: 'block', x: x, y: y, w: 14, h: 26, rot: q1(rot || 0) } }
    var f
    if (o.mode !== 'aim') {
      var x0 = 90, y0 = bot - 18, xl = x0 + (bot - top) * o.vc / o.vb, Lc = 50 * o.vc / o.vb
      items.push(tPath([[x0, y0 - 70], [x0, top]], DASH), tPath([[x0, y0], [xl, top]], DASH), boat(x0, y0), tText([x0 - 14, y0], n, { anchor: 'end' }),
        { k: 'dot', x: q1(xl), y: top },
        tArrow([x0, y0 - 15], [x0, y0 - 65], 'vel'), tText([x0 - 8, y0 - 42], vbL, { anchor: 'end' }),
        tArrow([x0 + 9, y0], [x0 + 9 + Lc, y0], 'vel'), tText([x0 + 15 + Lc, y0 + 1], vcL, { anchor: 'start' }),
        tMeasure([x0, 12], [xl, 12]), tText([(x0 + xl) / 2, 0], o.mode === 'drift' ? h.sig(o.drift, 3) + ' m' : 'downstream', o.mode === 'drift' ? {} : { size: 11, muted: true }),
        tText([(x0 + xl) / 2 + 12, (y0 + top) / 2 + 2], 'path over the ground', { anchor: 'start', size: 11, muted: true }))
      f = figScene('View from above of a river ' + h.fix(o.W, 0) + ' m wide. The ' + n + ' starts at the near bank pointed straight across. Its velocity relative to the water, ' + sp(o.vb) + ', points straight across; the current adds ' + sp(o.vc) + ' along the banks. Its path over the ground is a dashed diagonal that reaches the far bank downstream' + (o.mode === 'drift' ? ', ' + h.sig(o.drift, 3) + ' m from the point straight across' : ' of the point straight across') + '.',
        'Seen from above. The ' + n + ' points straight across at ' + sp(o.vb) + '; the current adds ' + sp(o.vc) + ' along the banks. It lands downstream' + (o.mode === 'drift' ? ', ' + h.sig(o.drift, 3) + ' m from the point opposite the start' : '') + ', but it still moves across at ' + sp(o.vb) + '.', items)
      return { figs: [f], look: 'The sketch in Picture it, seen from above, shows the ' + n + '’s own velocity, ' + sp(o.vb) + ', pointing straight across and the current’s ' + sp(o.vc) + ' pointing along the banks. The two arrows are perpendicular, so the current never brings the ' + n + ' closer to the far bank; it only carries it downstream along the dashed path.' }
    }
    var phi = Math.asin(o.vc / o.vb), xa = 150, ya = bot - 18, L = 92, P = [xa, ya - 14]
    var T1 = [xa - L * Math.sin(phi), P[1] - L * Math.cos(phi)], T2 = [xa, T1[1]], across = h.sig(o.vAcross, 3) + ' m/s', acL = across + ' across'
    items.push(tPath([[xa, T2[1] - 4], [xa, top]], DASH), boat(xa, ya, phi / D2R), tText([xa + 14, ya + 4], n, { anchor: 'start' }), { k: 'dot', x: xa, y: top },
      tArrow(P, T1, 'mute'), tArrow(T1, T2, 'mute'), tArrow(P, T2, 'vel'),
      sideText(mid(P, T1), awayFrom(P, T1, T2), vbL), tText([T1[0] - 6, T1[1]], vcL, { anchor: 'end' }), tText([xa + 8, (P[1] + T2[1]) / 2], acL, { anchor: 'start' }))
    f = figScene('View from above of a river ' + h.fix(o.W, 0) + ' m wide. The ' + n + ' is aimed partly upstream. Tip to tail: a grey arrow for its velocity relative to the water, ' + sp(o.vb) + ', up and upstream; from its tip a grey arrow for the current, ' + sp(o.vc) + ', downstream, ending straight across from the start. The green arrow, the velocity relative to the ground, points straight across: ' + across + '.',
      'Seen from above. Tip to tail, the ' + n + '’s ' + sp(o.vb) + ' relative to the water (grey, aimed upstream) plus the current’s ' + sp(o.vc) + ' (grey) gives ' + across + ' straight across (green).', items)
    return { figs: [f], look: 'The sketch in Picture it adds the two velocities tip to tail, as seen from above: the ' + n + '’s ' + sp(o.vb) + ' relative to the water is the long side of a right triangle, the current’s ' + sp(o.vc) + ' is one short side, and the green velocity relative to the ground, straight across the river, is the other short side.' }
  }

  /** u1-relative-line, one moving object seen from another: two lanes, seen from the ground and from the first object,
      the plus direction to the right. o: pr, P, vA, vB (ground) or rr (relative), mode, u, dp, V (writes v with a subscript). */
  function laneFigs(h, o) {
    var pr = o.pr, a = pr.a, b = pr.b, V = o.V
    function pl(x) { return (x > 0 ? '+' : '') + h.fix(x, o.dp) + ' ' + o.u }
    function body(name, g) {
      if (/car|truck|train/.test(name)) return { k: 'cart', id: name, x: 150, ground: g, w: /train/.test(name) ? 112 : 64, label: name }
      if (/boat|kayak/.test(name)) return { k: 'block', id: name, x: 150, ground: g, w: 72, h: 18, label: name }
      return { k: 'person', id: name, x: 150, ground: g, h: 44, label: name }
    }
    var vB = o.mode === 'rel' ? o.vB : o.Bg, r = o.mode === 'rel' ? o.r : o.rr
    var k = 90 / Math.max(Math.abs(o.vA), Math.abs(vB), Math.abs(r))
    function lanes(title, va, vb, la, lb) {
      var items = [tText([150, -14], title, { muted: true }), { k: 'ground', x1: 0, x2: 300, y: 64 }, { k: 'ground', x1: 0, x2: 300, y: 144 }, body(pr.A, 64), body(pr.B, 144)]
      ;[[va, 64, la], [vb, 144, lb]].forEach(function (q) {
        var y = q[1] - 50
        items.push(q[0] === 0 ? tText([150, y], q[2]) : tArrow([150, y], [150 + (q[0] > 0 ? 1 : -1) * Math.max(14, Math.abs(q[0]) * k), y], 'vel', q[2]))
      })
      items.push(tArrow([10, 168], [44, 168], 'mute', '+ ' + o.P))
      return items
    }
    var ground = lanes('seen from the ground', o.vA, vB, V(a + 'G') + ' = ' + pl(o.vA), V(b + 'G') + ' = ' + pl(vB))
    var fromA = lanes('seen from the ' + pr.A, 0, r, '<i>v</i> = 0', V(b + a) + ' = ' + pl(r))
    var gAlt = 'Seen from the ground, ' + o.P + ' positive (to the right): the ' + pr.A + ' moves at ' + pl(o.vA) + ' and the ' + pr.B + ' at ' + pl(vB) + '.'
    var aAlt = 'Seen from the ' + pr.A + ', which is at rest in its own frame: the ' + pr.B + ' moves at ' + pl(r) + '.'
    if (o.mode === 'rel') {
      return { figs: [figScene(gAlt, 'Seen from the ground, ' + o.P + ' positive: the ' + pr.A + ' moves at ' + pl(o.vA) + ' and the ' + pr.B + ' at ' + pl(vB) + '.', ground),
        figScene(aAlt, 'Seen from the ' + pr.A + ', the ' + pr.A + ' is at rest: take its ' + pl(o.vA) + ' away from every velocity, so the ' + pr.B + ' moves at ' + pl(r) + '.', fromA)],
        look: 'The first sketch in Picture it shows both velocities relative to the ground, with ' + o.P + ' positive. The second shows the same moment as seen from the ' + pr.A + ', which is at rest in its own frame: every velocity loses the ' + pr.A + '’s ' + pl(o.vA) + ', so the ' + pr.B + '’s arrow becomes ' + pl(r) + '.' }
    }
    return { figs: [figScene(aAlt, 'Seen from the ' + pr.A + ': the ' + pr.A + ' is at rest and the ' + pr.B + ' moves at ' + pl(r) + ' (' + o.P + ' positive).', fromA),
      figScene(gAlt, 'Seen from the ground: add the ' + pr.A + '’s ' + pl(o.vA) + ' to every velocity, so the ' + pr.B + ' moves at ' + pl(vB) + '.', ground)],
      look: 'The first sketch in Picture it shows what ' + pr.obs + ' sees: the ' + pr.A + ' at rest and the ' + pr.B + ' moving at ' + pl(r) + '. The second shows the ground’s view: every velocity gains the ' + pr.A + '’s ' + pl(o.vA) + ', so the ' + pr.B + ' moves at ' + pl(vB) + '.' }
  }

  /** u1-relative-line, walking on a moving vehicle: the vehicle and the walker, and the two velocities added tip to tail.
      o: wk, vT, vP, vPs, w, fwd, P, V, dirOf. */
  function walkFigs(h, o) {
    var wk = o.wk, t = wk.t, V = o.V
    function pl(x) { return (x > 0 ? '+' : '') + h.fix(x, 1) + ' m/s' }
    var thing = wk.thing, who = wk.wS, k = 100 / Math.max(Math.abs(o.vT), Math.abs(o.vP)), short = false
    function len(v) { var L = Math.abs(v) * k; if (L < 16) { short = true; L = 16 } return L * (v > 0 ? 1 : -1) }
    var items, floor, carY, cx = 140
    if (thing === 'train') {
      floor = 112; carY = 22
      items = [{ k: 'rect', x: 0, y: 40, w: 280, h: 72, fill: 'none' }, { k: 'ball', x: 40, y: 118, r: 6 }, { k: 'ball', x: 240, y: 118, r: 6 },
        { k: 'ground', x1: -10, x2: 290, y: 124 }, tText([10, 54], 'train', { anchor: 'start', size: 11, muted: true })]
    } else if (thing === 'walkway') {
      floor = 100; carY = 130
      items = [{ k: 'rect', x: 0, y: 100, w: 280, h: 12, fill: 'none' }, tText([10, 148], 'moving walkway', { anchor: 'start', size: 11, muted: true })]
    } else {
      floor = 90; carY = 142
      items = [{ k: 'rect', x: 0, y: 90, w: 280, h: 34, label: 'ship' }]
    }
    items.push({ k: 'person', x: cx, ground: floor, h: 56 })
    var sh = floor - 56 * 0.62
    items.push(tArrow([cx, carY], [cx + len(o.vT), carY], 'vel', V(t + 'G') + ' = ' + pl(o.vT)),
      tArrow([cx + (o.vP > 0 ? 12 : -12), sh], [cx + (o.vP > 0 ? 12 : -12) + len(o.vP), sh], 'vel', V('P' + t) + ' = ' + pl(o.vP)),
      tArrow([216, carY === 22 ? 148 : carY + 30], [250, carY === 22 ? 148 : carY + 30], 'mute', '+ ' + o.P))
    var dirW = o.fwd ? wk.fw : wk.bw
    var f1 = figScene('The ' + thing + ' moves ' + o.dirOf(o.vT) + ' at ' + h.fix(Math.abs(o.vT), 1) + ' m/s relative to the ground. On it the ' + who + ' walks ' + dirW + ' at ' + h.fix(o.vPs, 1) + ' m/s relative to the ' + thing + '. ' + o.P + ' is positive, to the right.',
      (short ? 'Not to scale. ' : '') + 'The ' + thing + ' moves ' + o.dirOf(o.vT) + ' at ' + h.fix(Math.abs(o.vT), 1) + ' m/s over the ground; on it the ' + who + ' walks ' + dirW + ' at ' + h.fix(o.vPs, 1) + ' m/s relative to the ' + thing + '.', items)
    // tip to tail, in screen units: the vehicle's arrow, then the walker's from its tip, then their sum
    var kk = 220 / Math.max(Math.abs(o.vT), Math.abs(o.w), Math.abs(o.vP)), short2 = false
    var LT = o.vT * kk, LP = o.vP * kk
    if (Math.abs(LP) < 16) { short2 = true; LP = 16 * (o.vP > 0 ? 1 : -1) }
    var lo = Math.min(0, LT, LT + LP), p0 = 20 - lo, p1 = p0 + LT, p2 = p1 + LP
    var items2 = [tText([(p0 + p1) / 2, 8], 'the ' + thing + ' relative to the ground: ' + pl(o.vT), { size: 11 }),
      tArrow([p0, 24], [p1, 24], 'vel'), tPath([[p1, 28], [p1, 54]], DASH),
      tText([p1 + (o.vP > 0 ? 8 : -8), 44], 'the ' + who + ' relative to the ' + thing + ': ' + pl(o.vP), { anchor: o.vP > 0 ? 'start' : 'end', size: 11 }),
      tArrow([p1, 58], [p2, 58], 'vel'), tPath([[p2, 62], [p2, 88]], DASH), tArrow([p0, 92], [p2, 92], 'vel'),
      tText([(p0 + p2) / 2, 108], 'the ' + who + ' relative to the ground: ' + pl(o.w), { size: 11 })]
    var f2 = figScene('The two velocities added tip to tail' + (short2 ? '' : ', to scale') + ', ' + o.P + ' positive. An arrow of ' + pl(o.vT) + ' for the ' + thing + ' relative to the ground; from its tip an arrow of ' + pl(o.vP) + ' for the ' + who + ' relative to the ' + thing + '. Their sum, drawn below from the same start, is ' + pl(o.w) + ', pointing ' + o.dirOf(o.w) + '.',
      (short2 ? 'Not to scale' : 'To scale') + ', ' + o.P + ' positive. Tip to tail, ' + pl(o.vT) + ' and ' + pl(o.vP) + ' make ' + pl(o.w) + ': ' + o.dirOf(o.w) + '.', items2, { legend: false })
    return { figs: [f1, f2], look: 'In the first sketch in Picture it the ' + thing + ' carries the ' + who + ' ' + o.dirOf(o.vT) + ' at ' + h.fix(Math.abs(o.vT), 1) + ' m/s while the ' + who + ' walks ' + dirW + ' at ' + h.fix(o.vPs, 1) + ' m/s relative to it. The second sketch adds the two velocities tip to tail; the bottom arrow, ' + pl(o.w) + ', is the ' + who + '’s velocity relative to the ground.' }
  }

  /** The support a horizontal launch leaves from, its edge at x = xe and top at y = yt, over the ground at y = yg.
      Returns [items, x of its left side]. */
  function launchSite(kind, xe, yt, yg) {
    if (kind === 'table') return [[{ k: 'table', x: q1(xe - 46), y: q1(yt), w: 46, h: q1(yg - yt) }], xe - 46]
    if (kind === 'platform') return [[{ k: 'rect', x: q1(xe - 40), y: q1(yt), w: 40, h: 5 }, { k: 'rect', x: q1(xe - 34), y: q1(yt + 5), w: 7, h: q1(yg - yt - 5) }], xe - 40]
    if (kind === 'drone') return [[{ k: 'rect', x: q1(xe - 16), y: q1(yt - 19), w: 32, h: 7 }, tPath([[xe, yt + 8], [xe, yg]], DASH)], xe - 16]
    return [[{ k: 'rect', x: q1(xe - 52), y: q1(yt), w: 52, h: q1(yg - yt) }], xe - 52]
  }
  var SITE = { marble: 'table', stone: 'cliff', ball: 'roof', diver: 'platform', package: 'drone' }

  /** u1-horizontal-launch: the path (to scale), the landing velocity (speed mode), two launches side by side (scale
      mode), and the free-body diagram in flight. o: ctx, gv, gTxt, H, u, t, R, vy, vimp, Ht, ut, mode, and for the
      scale mode byHeight, kk, kTxt, nn, rt, tA, RA. */
  function hLaunchFigs(h, o) {
    function m(x) { return h.sig(x, 3) + ' m' }
    function sp(x) { return h.sig(x, 3) + ' m/s' }
    var obj = o.ctx.obj, kind = SITE[obj], Yg = 200, figs = [], look
    function path(xe, yt, u, T, s) { var pts = [], j; for (j = 0; j <= 12; j++) { var tt = T * j / 12; pts.push([xe + u * tt * s, yt + 0.5 * o.gv * tt * tt * s]) } return pts }
    var fbdCap = 'In flight gravity is the only force on the ' + obj + ', and it points straight down. Nothing pushes the ' + obj + ' forward, so its horizontal velocity never changes.'
    if (o.mode !== 'scale') {
      var s = Math.min(230 / o.R, 160 / o.H), xe = 90, yt = Yg - o.H * s, st = launchSite(kind, xe, yt, Yg), pts = path(xe, yt, o.u, o.t, s), mt = pts[6]
      var items = [{ k: 'ground', x1: q1(st[1] - 40), x2: q1(xe + o.R * s + 40), y: Yg }].concat(st[0])
      items.push(tPath(pts, { smooth: true, dash: true, muted: true }), { k: 'ball', x: xe, y: q1(yt), r: 6 })
      if (o.mode === 'range') items.push({ k: 'dots', r: 3.5, pts: [pts[3], pts[6], pts[9], pts[12]].map(qp) })
      items.push(tArrow([xe + (kind === 'drone' ? 20 : 9), yt - 12], [xe + (kind === 'drone' ? 62 : 51), yt - 12], 'vel', '<i>u</i> = ' + o.ut),
        tArrow([mt[0] + 22, mt[1] - 40], [mt[0] + 22, mt[1] - 12], 'acc', '<i>g</i>'),
        tMeasure([st[1] - 14, Yg], [st[1] - 14, yt], '<i>H</i> = ' + o.Ht))
      if (o.mode === 'range') items.push(tMeasure([xe, Yg + 18], [xe + o.R * s, Yg + 18], m(o.R)))
      figs.push(figScene('The ' + obj + ' leaves its launch point ' + bare(o.Ht) + ' up moving horizontally at ' + bare(o.ut) + ' and follows a dashed curved path down to ' + o.ctx.gr + (o.mode === 'range' ? ', landing ' + m(o.R) + ' away. Dots mark equal times: equal sideways steps, growing drops' : '') + '. An orange arrow shows its acceleration g pointing down.',
        o.mode === 'range' ? 'Dots at equal times: the same sideways step each time, while the drops grow. ' + o.ut + ' for ' + h.sig(o.t, 3) + ' s carries the ' + obj + ' ' + m(o.R) + '.'
          : 'Launched horizontally at ' + o.ut + '. The acceleration <i>g</i> (orange) points only downward, so the horizontal velocity stays ' + o.ut + ' all the way down.', items))
      look = 'The sketch in Picture it shows the ' + obj + ' launched horizontally at ' + o.ut + ' from ' + o.Ht + ' up. In flight gravity is the only force on it (free-body diagram), and it points straight down, so it changes only the vertical motion' + (o.mode === 'range' ? ': the dots, at equal times, are equally spaced sideways while the drops between them grow.' : '.')
      if (o.mode === 'speed') {
        var kv = 130 / Math.max(o.u, o.vy), A = [30 + o.u * kv, 20], B = [A[0], 20 + o.vy * kv]
        figs.push(figScene('The velocity just before landing, to scale: a grey arrow ' + bare(o.ut) + ' horizontally, then from its tip a grey arrow ' + sp(o.vy) + ' straight down. The green arrow from the start of the first to the tip of the second is the velocity, ' + sp(o.vimp) + '.',
          'Just before landing, to scale: <i>v</i><sub><i>x</i></sub> is still ' + o.ut + ' and <i>v</i><sub><i>y</i></sub> has grown to ' + sp(o.vy) + '. They are perpendicular, so the speed is the long side: ' + sp(o.vimp) + '.',
          [tArrow([30, 20], A, 'mute'), tArrow(A, B, 'mute'), tArrow([30, 20], B, 'vel'),
            sideText(mid([30, 20], A), [0, -1], '<i>v</i><sub><i>x</i></sub> = ' + o.ut, { gap: 9 }), sideText(mid(A, B), [1, 0], '<i>v</i><sub><i>y</i></sub> = ' + sp(o.vy)),
            sideText(mid([30, 20], B), awayFrom([30, 20], B, A), '<i>v</i> = ' + sp(o.vimp))], { legend: false }))
        look += ' The second sketch shows the velocity just before landing: the horizontal part is still ' + o.ut + ', the vertical part has grown to ' + sp(o.vy) + ', and the speed is the long side of that right triangle.'
      }
    } else {
      var H2 = o.byHeight ? o.nn * o.H : o.H, u2 = o.byHeight ? o.u : o.kk * o.u, T2 = o.byHeight ? o.rt * o.tA : o.tA, R2 = o.byHeight ? o.rt * o.RA : o.kk * o.RA
      var s2 = Math.min(190 / (o.RA + R2), 160 / Math.max(o.H, H2)), xe1 = 80, yt1 = Yg - o.H * s2, yt2 = Yg - H2 * s2, um = Math.max(o.u, u2)
      // the second site starts right of everything the first launch puts there (its path and the label of its velocity
      // arrow), leaving room for its own height line and that line's label on its left
      var off = kind === 'drone' ? 20 : 9, Lu1 = Math.max(14, 44 * o.u / um), H2t = o.byHeight ? m(H2) : o.Ht
      var right1 = Math.max(xe1 + o.RA * s2, xe1 + off + Lu1 + 6 + textW(o.ut, 13)) + 10
      var siteW = { table: 46, platform: 40, drone: 16 }[kind] || 52
      var xe2 = Math.max(xe1 + o.RA * s2 + 112, right1 + textW(H2t, 12) + 10 + 12 + siteW)
      var st1 = launchSite(kind, xe1, yt1, Yg), st2 = launchSite(kind, xe2, yt2, Yg)
      var it = [{ k: 'ground', x1: q1(st1[1] - 40), x2: q1(xe2 + R2 * s2 + 30), y: Yg }].concat(st1[0], st2[0])
      it.push(tPath(path(xe1, yt1, o.u, o.tA, s2), { smooth: true, dash: true, muted: true }), tPath(path(xe2, yt2, u2, T2, s2), { smooth: true, dash: true, muted: true }),
        { k: 'ball', x: xe1, y: q1(yt1), r: 6 }, { k: 'ball', x: xe2, y: q1(yt2), r: 6 },
        tArrow([xe1 + off, yt1 - 12], [xe1 + off + Lu1, yt1 - 12], 'vel', o.ut),
        tArrow([xe2 + (kind === 'drone' ? 20 : 9), yt2 - 12], [xe2 + (kind === 'drone' ? 20 : 9) + Math.max(14, 44 * u2 / um), yt2 - 12], 'vel', h.fix(u2, 1) + ' m/s'),
        tMeasure([st1[1] - 12, Yg], [st1[1] - 12, yt1], o.Ht), tMeasure([st2[1] - 12, Yg], [st2[1] - 12, yt2], H2t),
        tMeasure([xe1, Yg + 18], [xe1 + o.RA * s2, Yg + 18], h.sig(o.RA, 3) + ' m, ' + h.sig(o.tA, 3) + ' s'),
        tMeasure([xe2, Yg + 18], [xe2 + R2 * s2, Yg + 18], h.sig(R2, 3) + ' m, ' + h.sig(T2, 3) + ' s'))
      var cap = o.byHeight
        ? 'Same scale. ' + (o.nn === 0.25 ? 'One-fourth' : o.nn === 4 ? '4 times' : '9 times') + ' the height changes the fall time by √' + h.sig(o.nn, 2) + ' = ' + h.sig(o.rt, 2) + ': ' + h.sig(T2, 3) + ' s. At the same speed for that time, the second ' + obj + ' lands ' + m(R2) + ' away.'
        : 'Same scale. Same height, so the same ' + h.sig(o.tA, 3) + ' s in the air; at ' + o.kTxt + ' the speed the second ' + obj + ' lands ' + (o.kk === 0.5 ? 'half' : o.kTxt) + ' as far, ' + m(R2) + '.'
      figs.push(figScene('Two launches drawn side by side to the same scale. The first: from ' + bare(o.Ht) + ' at ' + bare(o.ut) + ', in the air ' + h.sig(o.tA, 3) + ' s, landing ' + m(o.RA) + ' away. The second: from ' + (o.byHeight ? m(H2) : bare(o.Ht)) + ' at ' + h.fix(u2, 1) + ' m/s, in the air ' + h.sig(T2, 3) + ' s, landing ' + m(R2) + ' away.', cap, it))
      look = 'The sketch in Picture it draws both launches to the same scale. In flight gravity is the only force (free-body diagram), and it is vertical, so the horizontal speed cannot change how long the fall takes; only the height can. The distance is then the horizontal speed times that time.'
    }
    figs.push(flightFbd(obj, o.gTxt, fbdCap))
    return { figs: figs, look: look }
  }

  /** A velocity split into its parts, to scale (k px per m/s), with its corner at O: grey v_x, then grey v_y from its
      tip, and the green velocity from O. Labels sit outside the triangle. */
  function velTriangle(O, k, vx, vy, labX, labY, labV, items) {
    var A = [O[0] + vx * k, O[1]], B = [A[0], O[1] - vy * k]
    items.push(tArrow(O, A, 'mute'), tArrow(A, B, 'mute'), tArrow(O, B, 'vel'),
      sideText(mid(O, A), awayFrom(O, A, B), labX, { size: 11, gap: 9 }),
      sideText(mid(A, B), [1, 0], labY, { size: 11 }), sideText(mid(O, B), awayFrom(O, B, A), labV, { size: 11 }))
    return B
  }

  /** u1-angled-launch: the path on level ground (to scale) with the velocity at the top or at the asked instant, the
      launch velocity split into its parts (to scale), and the free-body diagram in flight. o: who, obj, gv, gTxt, v0,
      th, vx, vy0, tTop, T, Hm, R, mode, and for the v mode t, tT, vy, spd. */
  function aLaunchFigs(h, o) {
    function m(x) { return h.sig(x, 3) + ' m' }
    function sp(x) { return h.sig(x, 3) + ' m/s' }
    var s = Math.min(280 / o.R, 150 / o.Hm), Xl = 40, Yg = 190, figs = [], look
    if (o.mode === 'v' && o.vy < 0) {
      // close to landing the ball is near the ground: the whole scene is drawn larger (still to scale), up to 1.8 times,
      // so its velocity arrow fits above the ground
      var yb = o.vy0 * o.t - 0.5 * o.gv * o.t * o.t, phi = Math.atan2(-o.vy, o.vx)
      s *= Math.min(1.8, Math.max(1, (26 * Math.sin(phi) + 5 + 4.2 * Math.cos(phi)) / Math.max(yb * s, 0.01)))
    }
    function at(tt) { return [Xl + o.vx * tt * s, Yg - (o.vy0 * tt - 0.5 * o.gv * tt * tt) * s] }
    var pts = [], j
    for (j = 0; j <= 20; j++) pts.push(at(o.T * j / 20))
    var top = at(o.tTop), right = Xl + o.R * s, rad = o.th * D2R
    var vxL = '<i>v</i><sub><i>x</i></sub> = ' + sp(o.vx), vy0L = '<i>v</i><sub><i>y</i>0</sub> = ' + sp(o.vy0), v0L = '<i>v</i><sub>0</sub> = ' + h.fix(o.v0, 1) + ' m/s'
    var items = [{ k: 'ground', x1: 10, x2: q1(right + 40), y: Yg }, tPath(pts, { smooth: true, dash: true, muted: true }),
      tArrow([Xl, Yg], [Xl + 46 * Math.cos(rad), Yg - 46 * Math.sin(rad)], 'vel', '<i>v</i><sub>0</sub>')]
    // the launch velocity and its parts, to scale
    var kv = Math.min(150 / o.vy0, Math.max(110 / o.v0, 64 / o.vx)), base = 16 + o.vy0 * kv, tri = []
    velTriangle([30, base], kv, o.vx, o.vy0, vxL, vy0L, v0L, tri)
    tri.push({ k: 'angle', x: 30, y: q1(base), r: 24, from: 0, to: o.th, label: o.th + '°' })
    if (o.mode !== 'v') {
      // g below the ball when the arch leaves room, otherwise above and to the left of it
      var roomy = Yg - top[1] > 54
      items.push({ k: 'ball', x: q1(top[0]), y: q1(top[1]), r: 6 }, tArrow([top[0] + 8, top[1]], [top[0] + 38, top[1]], 'vel', '<i>v</i><sub><i>x</i></sub>'),
        roomy ? tArrow([top[0], top[1] + 8], [top[0], top[1] + 36], 'acc', '<i>g</i>') : tArrow([top[0] - 24, top[1] - 38], [top[0] - 24, top[1] - 10], 'acc', '<i>g</i>'),
        roomy ? tText([top[0], top[1] - 15], '<i>v</i><sub><i>y</i></sub> = 0', { size: 11 }) : tText([top[0] + 14, top[1] - 16], '<i>v</i><sub><i>y</i></sub> = 0', { anchor: 'start', size: 11 }))
      if (o.mode === 'H') items.push(tPath([[top[0] + 66, top[1]], [right + 24, top[1]]], DASH), tMeasure([right + 18, Yg], [right + 18, top[1]], '<i>H</i> = ' + m(o.Hm)))
      else items.push(tMeasure([Xl, Yg + 20], [right, Yg + 20], m(o.R) + ' in ' + h.sig(o.T, 3) + ' s'))
      if (o.mode === 'H') {
        figs.push(figScene('The path of ' + o.who + ' over level ground, to scale, launched at ' + h.fix(o.v0, 1) + ' m/s and ' + o.th + '°. At the top the velocity is horizontal, ' + sp(o.vx) + ', the vertical part is zero, and the acceleration g still points down. The top is ' + m(o.Hm) + ' above the ground.',
          'At the top the velocity is horizontal: <i>v</i><sub><i>y</i></sub> = 0, but <i>v</i><sub><i>x</i></sub> = ' + sp(o.vx) + ' remains. The acceleration <i>g</i> (orange) points down the whole time.', items))
        look = 'The second sketch in Picture it splits the launch velocity into its parts, ' + sp(o.vy0) + ' up and ' + sp(o.vx) + ' sideways. Gravity, the only force in flight (free-body diagram), points straight down, so it changes only the vertical part: at the top (first sketch) <i>v</i><sub><i>y</i></sub> = 0 while <i>v</i><sub><i>x</i></sub> is unchanged.'
      } else {
        figs.push(figScene('The path of ' + o.who + ' over level ground, to scale, launched at ' + h.fix(o.v0, 1) + ' m/s and ' + o.th + '°. At the top the velocity is horizontal, ' + sp(o.vx) + ', and the acceleration g points down. It lands ' + m(o.R) + ' from the launch point after ' + h.sig(o.T, 3) + ' s.',
          'The horizontal velocity stays ' + sp(o.vx) + ' all the way, so in ' + h.sig(o.T, 3) + ' s ' + o.who + ' goes ' + m(o.R) + '. The acceleration <i>g</i> (orange) points down the whole time.', items))
        look = 'The second sketch in Picture it splits the launch velocity into its parts, ' + sp(o.vy0) + ' up and ' + sp(o.vx) + ' sideways. Gravity, the only force in flight (free-body diagram), points straight down, so the vertical part alone sets how long ' + o.who + ' stays in the air, and the unchanging horizontal part sets how far it goes in that time.'
      }
      figs.push(figScene('The launch velocity split into its parts, to scale: a grey arrow ' + sp(o.vx) + ' sideways, then from its tip a grey arrow ' + sp(o.vy0) + ' up. The green arrow from the start of the first to the tip of the second is the launch velocity, ' + h.fix(o.v0, 1) + ' m/s at ' + o.th + '° above the horizontal.',
        'To scale: <i>v</i><sub><i>x</i></sub> = ' + h.fix(o.v0, 1) + ' cos ' + o.th + '° = ' + sp(o.vx) + ' and <i>v</i><sub><i>y</i>0</sub> = ' + h.fix(o.v0, 1) + ' sin ' + o.th + '° = ' + sp(o.vy0) + '.', tri, { legend: false }))
    } else {
      // the velocity arrow is drawn to the same scale as the launch arrow (46 units for v0), so near landing it is
      // nearly as long as v0; when that runs it past the ground line, the caption says why
      var b = at(o.t), sp1 = Math.sqrt(o.vx * o.vx + o.vy * o.vy), un = [o.vx / sp1, -o.vy / sp1], Lb = Math.max(16, 46 * sp1 / o.v0)
      var landing = un[1] > 0 && b[1] + un[1] * (8 + Lb) + 4.2 * un[0] > Yg - 3
      // g hangs right above a falling ball (the path ahead runs below it, the path behind comes in from the left) and
      // behind a rising one
      var gx = b[0] + (o.vy < 0 ? 0 : -16), nearStart = Math.sqrt((b[0] - Xl) * (b[0] - Xl) + (b[1] - Yg) * (b[1] - Yg)) < 70
      items.splice(2, 1)   // the launch arrow is drawn again below with its label placed clear of the rest
      var L0 = [Xl + 46 * Math.cos(rad), Yg - 46 * Math.sin(rad)], v1 = add(b, un, 8), v2 = add(b, un, 8 + Lb)
      var g1 = o.vy < 0 ? [gx, b[1] - 40] : [gx, b[1] - 34], g2 = o.vy < 0 ? [gx, b[1] - 12] : [gx, b[1] - 6]
      var av = new Avoid(), tl = '<i>t</i> = ' + o.tT + ' s', tp = 'top, ' + h.sig(o.tTop, 3) + ' s'
      av.line(pts).arrow(v1, v2).arrow(g1, g2).box(b, 8, 8)
      if (!nearStart) av.arrow([Xl, Yg], L0)   // just after launch the short launch arrow would sit under the ball's own arrows
      av.box([(right + 50) / 2, Yg + 4], (right + 30) / 2, 6)   // the ground and its hatching
      function above(c) { return c[1] < Yg - 12 }
      // labels: the time beside the ball, v past its arrow's tip or beside it, g likewise, then the top and v0
      // (behind the ball first: its velocity arrow and that label take the side ahead)
      var ordr = o.vy < 0 ? [3, 7, 1, 2, 6, 5, 0, 4] : [3, 7, 5, 1, 0, 6, 2, 4]
      function behind(r) { var c = roundSpots(b, r, tl, 12); return ordr.map(function (i) { return c[i] }) }
      var tItem = av.text(behind(6).concat(behind(24), behind(42)).filter(above), tl)
      // past the tip if that is above the ground, else beside the part of the arrow above it, else around the ball
      var vTop = landing ? add(b, un, Math.max(8, (Yg - 12 - b[1]) / un[1])) : v2
      var vC = tipCands(v2, un, '<i>v</i>', 13).concat(besideSpots(v1, vTop, [un[1], -un[0]], '<i>v</i>', 13), roundSpots(b, 16, '<i>v</i>', 13)).filter(above)
      var vItem = av.text(vC.length ? vC : tipCands(v2, un, '<i>v</i>', 13), '<i>v</i>', { size: 13 })
      var gItem = av.text(tipCands(g2, [0, 1], '<i>g</i>', 13).filter(above), '<i>g</i>', { size: 13 })
      var pItem = av.text([[top[0], top[1] - 12], [top[0], top[1] - 26], [top[0] - 48, top[1] - 14], [top[0] + 48, top[1] - 14], [top[0], top[1] - 40],
        [top[0] - 70, top[1] - 12], [top[0] + 70, top[1] - 12], [top[0] - 48, top[1] - 30], [top[0] + 48, top[1] - 30], [top[0], top[1] + 16], [top[0], top[1] - 54]], tp, { size: 11, muted: true })
      items.push({ k: 'ball', x: q1(b[0]), y: q1(b[1]), r: 6 }, tArrow(v1, v2, 'vel'), tArrow(g1, g2, 'acc'), tItem, vItem, gItem, pItem)
      if (!nearStart) items.push(tArrow([Xl, Yg], L0, 'vel'), av.text(tipCands(L0, [Math.cos(rad), -Math.sin(rad)], '<i>v</i><sub>0</sub>', 13).filter(above), '<i>v</i><sub>0</sub>', { size: 13 }))
      figs.push(figScene('The path of ' + o.who + ' over level ground, to scale, launched at ' + h.fix(o.v0, 1) + ' m/s and ' + o.th + '°. At ' + o.tT + ' s it is ' + (o.vy < 0 ? 'past the top, moving down and forward' : 'still rising') + '; a green arrow shows its velocity along the path and an orange arrow its acceleration g, straight down.',
        'At ' + o.tT + ' s ' + o.who + ' is ' + (o.vy < 0 ? 'past the top (' + h.sig(o.tTop, 3) + ' s), on its way down' : 'still rising; it reaches the top at ' + h.sig(o.tTop, 3) + ' s') + '.' + (landing ? ' It is moving at ' + sp(sp1) + ' (it was launched at ' + h.fix(o.v0, 1) + ' m/s), so its velocity arrow, drawn to the same scale as <i>v</i><sub>0</sub>, runs past the ground line; it lands at ' + h.sig(o.T, 3) + ' s.' : '') + ' The acceleration <i>g</i> (orange) points down the whole time.', items))
      // the velocity at launch and at the instant, to one scale, side by side
      var O2 = [30 + o.vx * kv + 100, base], vyL = '<i>v</i><sub><i>y</i></sub> = ' + h.sig(o.vy, 3) + ' m/s', vL = '<i>v</i> = ' + sp(sp1)
      // move the second triangle right if its speed label would run into the first triangle's vy0 label
      var probe = [], tv, ty0
      velTriangle(O2, kv, o.vx, o.vy, vxL, vyL, vL, probe)
      tv = probe[probe.length - 1]; ty0 = tri.filter(function (it) { return it.text === vy0L })[0]
      if (Math.abs(tv.y - ty0.y) < 16) O2[0] += Math.max(0, ty0.x + textW(vy0L, 11) / 2 + 12 - (tv.x - textW(vL, 11) / 2))
      velTriangle(O2, kv, o.vx, o.vy, vxL, vyL, vL, tri)
      tri.push(tText([22, base], 'at launch', { anchor: 'end', size: 11, muted: true }), tText([O2[0] - 8, base], 'at ' + o.tT + ' s', { anchor: 'end', size: 11, muted: true }))
      figs.push(figScene('Two velocity triangles to the same scale. At launch: a grey arrow ' + sp(o.vx) + ' sideways, a grey arrow ' + sp(o.vy0) + ' up, and the green velocity ' + h.fix(o.v0, 1) + ' m/s. At ' + o.tT + ' s: the same ' + sp(o.vx) + ' sideways, a grey arrow ' + sp(Math.abs(o.vy)) + ' ' + (o.vy < 0 ? 'down' : 'up') + ', and the green velocity ' + sp(sp1) + '.',
        'Same scale. <i>v</i><sub><i>x</i></sub> is ' + sp(o.vx) + ' in both; only <i>v</i><sub><i>y</i></sub> changes, from ' + sp(o.vy0) + ' to ' + h.sig(o.vy, 3) + ' m/s. The speed is the long side: ' + sp(sp1) + ' at ' + o.tT + ' s.', tri, { legend: false }))
      look = 'The first sketch in Picture it shows ' + o.who + ' at ' + o.tT + ' s. Gravity, the only force in flight (free-body diagram), points straight down, so it changes only the vertical part of the velocity; the second sketch draws both parts at launch and at ' + o.tT + ' s to the same scale.'
    }
    figs.push(flightFbd(o.obj, o.gTxt, 'In flight gravity is the only force, so the acceleration is <i>g</i> downward and nothing changes <i>v</i><sub><i>x</i></sub>.'))
    return { figs: figs, look: look }
  }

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
      var X = tripFigs({ legs: [[iA, L1], [iB, L2], [opp(iR), L3]], backA: backA, iA: iA, netIdx: net > 0 ? iR : opp(iR), netAbs: netAbs,
        iS: iS, Ls: Ls, len: len, Rt: Rt, Dt: Dt, lineR: lineName(iR), sqrtTxt: sqrtTxt })
      return {
        explainFigures: X.figs,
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
        solution: look(X.look) + '<p>Distance is a scalar, so add the lengths of all three legs: ' + h.fix(L1, who.dp) + ' + ' + h.fix(L2, who.dp) + ' + ' + h.fix(L3, who.dp) + ' = ' + Dt + '.</p>' +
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
      var X = bounce ? bounceFigs(h, { B: B, v1: v1, v2: v2, sum: sum, acc: acc, dt: dt })
        : turnFigs(h, { T: T, iA: iA, iB: iB, v1: v1, v2: v2, R: R, dirOk: dirOk, acc: acc, dt: dt, equal: equal })
      out.explainFigures = X.figs
      out.solution = look(X.look) + out.solution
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
      var X = stopFigs(h, { v: v, tr: tr, a: a, dR: dR, dB: dB, S: S })
      return {
        explainFigures: X.figs,
        stem: '<p>A car is traveling at ' + speedTxt + ' on a straight, level road when the driver ' + sit.s + '. The driver’s reaction time is ' + h.sig(tr, 2) + ' s, and only after that are the brakes applied. The brakes then slow the car at a constant ' + h.fix(a, 1) + ' ' + MS2 + ' until it stops.</p>' +
          '<p>How far does the car travel from the moment the driver sees the danger until the car stops?</p>',
        correct: { text: m(S), v: S, why: 'The car covers ' + m(dR) + ' at constant speed during the reaction time and ' + m(dB) + ' while braking, for a total of ' + m(S) + '.' },
        wrong: wrong,
        solution: look(X.look) + (kmh ? '<p>Convert the speed: ' + h.fix(V, 0) + ' km/h ÷ 3.6 = ' + h.sig(v, 3) + ' m/s.</p>' : '') +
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
      var X = throwFigs(h, { place: place, H: H, v0: v0, gv: gv, gTxt: G.txt, up: up, mode: mode, t: t, tT: tT, vUp: vUp, yUp: yUp, tTop: tTop, cv: cv, cy: cy, aTxt: aTxt })
      return { stem: stem, correct: correct, wrong: wrong, solution: look(X.look) + solution, explainFigures: X.figs,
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
      var XF = vtFigs(h, { obj: obj, A1: A1, A2: A2, A3p: A3p, A3n: A3n, D: D, S: S, tc: tc, t3: t3, mode: mode, x0: x0 })
      return {
        stem: '<p>' + obj.s + '. The ' + obj.n + '’s velocity as a function of time is shown in the graph below. Positive velocity means motion ' + obj.pos + '.</p>',
        figures: [fig], ask: ask, correct: correct, wrong: wrong, solution: look(XF.look) + solution, explainFigures: XF.figs,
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
      var X = linFigs(h, { ctx: ctx, tau: tau, n: n, c: c, cm: cm, a: a, k: k, tf: tf, xnTxt: xnTxt, xLab: cm ? h.fix(xnM, 3) : xf(xn), tn: tn })
      return {
        explainFigures: X.figs,
        stem: '<p>' + ctx.s + ' The data are shown in the table below. A student analyzing these data wants a straight-line graph whose slope gives the acceleration.</p>',
        figures: [fig],
        ask: '<p>Which graph should the student make, and what acceleration does its slope give?</p>',
        correct: { text: ch(xt2, a), why: 'From rest, ' + h.v('x') + ' = ½' + h.v('a') + h.v('t') + '<sup>2</sup>, so ' + xt2 + ' is a straight line through the origin with slope ½' + h.v('a') + ' = ' + h.sig(k, 3) + ' ' + MS2 + '. Then ' + h.v('a') + ' = 2 × ' + h.sig(k, 3) + ' = ' + h.sig(a, 3) + ' ' + MS2 + '.' },
        wrong: wrong,
        solution: look(X.look) + '<p>For constant acceleration from rest, ' + h.v('x') + ' = ½' + h.v('a') + h.v('t') + '<sup>2</sup>. Position is proportional to ' + h.v('t') + '<sup>2</sup>, so a graph of ' + h.v('x') + ' (vertical) against ' + h.v('t') + '<sup>2</sup> (horizontal) is a straight line through the origin, while ' + xt + ' curves upward.</p>' +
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
      var X = riverFigs(h, { ctx: ctx, vb: vb, vc: vc, W: W, mode: mode, drift: drift, vAcross: vAcross })
      return { stem: stem, correct: correct, wrong: wrong, solution: look(X.look) + solution, difficulty: diff, explainFigures: X.figs,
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
      var X = mode === 'walk' ? walkFigs(h, { wk: wk, vT: vT, vP: vP, vPs: vPs, w: w, fwd: fwd, P: P, V: V, dirOf: dirOf })
        : laneFigs(h, { pr: pr, P: P, vA: vA, vB: vB, r: r, Bg: Bg, rr: rr, mode: mode, u: u, dp: dp, V: V })
      return { stem: stem, correct: correct, wrong: wrong, solution: look(X.look) + solution, explainFigures: X.figs,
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
      var X = hLaunchFigs(h, { ctx: ctx, gv: gv, gTxt: G.txt, H: H, u: u, t: t, R: R, vy: vy, vimp: vimp, Ht: Ht, ut: ut, mode: mode,
        byHeight: byHeight, kk: kk, kTxt: kTxt, nn: nn, rt: rt, tA: tA, RA: RA })
      return { stem: stem, correct: correct, wrong: wrong, solution: look(X.look) + solution, takeaway: takeaway, skill: mode === 'scale' ? 'scale' : undefined, explainFigures: X.figs }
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
      var X = aLaunchFigs(h, { who: who, obj: ctx.drop ? 'drop' : ctx.obj, gv: gv, gTxt: G.txt, v0: v0, th: th, vx: vx, vy0: vy0, tTop: tTop, T: T, Hm: Hm, R: R,
        mode: mode, t: t, tT: tT, vy: vy, spd: spd })
      return { stem: stem, correct: correct, wrong: wrong, solution: look(X.look) + solution, takeaway: takeaway, explainFigures: X.figs }
    }
  })
})(typeof window !== 'undefined' ? window : globalThis)
