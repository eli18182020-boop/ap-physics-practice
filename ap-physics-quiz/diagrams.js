/* Free-body diagrams and sketches of what is happening, drawn from data for the answer explanations (figure types
   'fbd' and 'scene', added to Fig). Angles are degrees counterclockwise from +x (0 = right, 90 = up), the way physics
   problems state them. Scene positions are SVG units with x to the right and y DOWN. docs/DIAGRAMS.md lists every field.
   Every drawing fits its own frame (the view box grows to hold all of it), and labels are placed where they do not
   cover an arrow, an object or another label. */
(function (g) {
  'use strict'
  var NS = 'http://www.w3.org/2000/svg', Rich = g.Rich, DEG = Math.PI / 180

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name)
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k])
    if (parent) parent.appendChild(e)
    return e
  }
  function r1(v) { return Math.round(v * 10) / 10 }
  function num(v, d) { v = +v; return isFinite(v) ? v : d }
  function unit(deg) { return [Math.cos(deg * DEG), -Math.sin(deg * DEG)] } // SVG y points down
  /** Estimated size of a label: plain characters, with subscripts and superscripts narrower. */
  function measure(src, size) {
    var w = 0
    Rich.tokens(src).forEach(function (k) { w += k.t.length * size * (k.sub || k.sup ? 0.42 : 0.57) })
    return { w: Math.max(w, size * 0.6), h: size * 1.2 }
  }
  /** SVG text from label markup (sub/sup/i/b become tspans), centred on (cx, cy). */
  function label(parent, src, cx, cy, o) {
    o = o || {}
    var fs = o.size || 13, t = el('text', { x: r1(cx), y: r1(cy + fs * 0.35), 'text-anchor': o.anchor || 'middle', 'font-size': fs, class: 'dg-t' + (o.cls ? ' ' + o.cls : '') }, parent), shift = 0
    Rich.tokens(src).forEach(function (k) {
      var ts = el('tspan', null, t), want = k.sub ? fs * 0.28 : k.sup ? -fs * 0.4 : 0
      ts.textContent = k.t
      if (want !== shift) { ts.setAttribute('dy', r1(want - shift)); shift = want }
      if (k.sub || k.sup) ts.setAttribute('font-size', r1(fs * 0.72))
      if (k.i) ts.setAttribute('font-style', 'italic')
      if (k.b) ts.setAttribute('font-weight', 600)
    })
    // The white outline of each part would cover the part before it: the raised 2 of d² hid the top of the d. So a label
    // with several parts gets one outline under all of them.
    if (t.childNodes.length > 1 && o.cls !== 'dg-tn') {
      var halo = t.cloneNode(true)
      halo.setAttribute('class', 'dg-halo'); halo.setAttribute('aria-hidden', 'true')
      parent.insertBefore(halo, t); t.setAttribute('class', t.getAttribute('class') + ' dg-over')
    }
    return t
  }

  /* ---------- the drawing area: keeps track of everything drawn, for labels and the view box ---------- */
  function Board() {
    this.svg = el('svg', { class: 'fg dg' })
    this.under = el('g', null, this.svg) // ground, ramps, ropes
    this.mid = el('g', null, this.svg)   // objects
    this.top = el('g', null, this.svg)   // arrows and labels
    this.box = [Infinity, Infinity, -Infinity, -Infinity]
    this.segs = []  // arrow, rope and path segments labels should not cover: [x0, y0, x1, y1, weight]
    this.rects = [] // objects and placed labels
    this.queue = [] // labels wait until every arrow is drawn, so none lands on a later arrow
    this.kinds = {}
  }
  Board.prototype.grow = function (x0, y0, x1, y1) {
    var b = this.box
    b[0] = Math.min(b[0], x0, x1); b[1] = Math.min(b[1], y0, y1); b[2] = Math.max(b[2], x0, x1); b[3] = Math.max(b[3], y0, y1)
  }
  Board.prototype.rect = function (r, solid) { this.grow(r[0], r[1], r[2], r[3]); if (solid !== false) this.rects.push(r) }
  Board.prototype.seg = function (x0, y0, x1, y1, w) { this.segs.push([x0, y0, x1, y1, w || 2]); this.grow(x0, y0, x1, y1) }
  /** An arrow from (x0, y0) to (x1, y1). kind: force | acc | vel | comp | mute */
  Board.prototype.arrow = function (x0, y0, x1, y1, kind, o) {
    o = o || {}
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy)
    if (L < 2) return
    var w = o.w || (kind === 'comp' ? 1.6 : kind === 'mute' ? 1.6 : 2.5), head = Math.min(L * 0.6, o.head || (kind === 'comp' ? 7 : 10))
    var ux = dx / L, uy = dy / L, bx = x1 - ux * head, by = y1 - uy * head, px = -uy * head * 0.42, py = ux * head * 0.42
    var parent = o.parent || this.top
    el('line', { x1: r1(x0), y1: r1(y0), x2: r1(bx), y2: r1(by), class: 'dg-l dg-' + kind, 'stroke-width': w, 'stroke-dasharray': o.dash || kind === 'comp' ? '5 4' : null }, parent)
    el('polygon', { points: [x1, y1, bx + px, by + py, bx - px, by - py].map(r1).join(' '), class: 'dg-h dg-' + kind }, parent)
    this.seg(x0, y0, x1, y1)
    if (kind !== 'comp' && kind !== 'mute') this.kinds[kind] = 1
  }
  function hits(r, s) { return r[0] < s[2] && s[0] < r[2] && r[1] < s[3] && s[1] < r[3] }
  function segHits(r, s) {
    var dx = s[2] - s[0], dy = s[3] - s[1], n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 3))
    for (var i = 0; i <= n; i++) { var x = s[0] + dx * i / n, y = s[1] + dy * i / n; if (x > r[0] && x < r[2] && y > r[1] && y < r[3]) return true }
    return false
  }
  Board.prototype.cost = function (r) {
    var c = 0, self = this
    this.rects.forEach(function (s) { if (hits(r, s)) c += 3 })
    this.segs.forEach(function (s) { if (segHits(r, s)) c += s[4] })
    return c
  }
  /** Queues a label for the first free spot among the candidate centres; flush() writes the queued labels. */
  Board.prototype.place = function (src, cands, o) { this.queue.push([src, cands, o]) }
  Board.prototype.flush = function () { var q = this.queue; this.queue = []; for (var i = 0; i < q.length; i++) this.placeNow(q[i][0], q[i][1], q[i][2]) }
  Board.prototype.placeNow = function (src, cands, o) {
    o = o || {}
    var size = o.size || 13, m = measure(src, size), best = null, bestC = Infinity, pad = 2
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i], r = [c[0] - m.w / 2 - pad, c[1] - m.h / 2 - pad, c[0] + m.w / 2 + pad, c[1] + m.h / 2 + pad], k = this.cost(r) + i * 0.01
      if (k < bestC) { best = c; bestC = k }
      if (k < 1) break
    }
    label(this.top, src, best[0], best[1], { size: size, cls: o.cls })
    this.rect([best[0] - m.w / 2 - pad, best[1] - m.h / 2 - pad, best[0] + m.w / 2 + pad, best[1] + m.h / 2 + pad])
  }
  /** Spots for the label of an arrow ending at (x, y) pointing along (ux, uy): past the tip, then beside it. */
  function tipSpots(x, y, ux, uy, src, size) {
    var m = measure(src, size || 13), ext = Math.abs(ux) * m.w / 2 + Math.abs(uy) * m.h / 2 + 5, px = -uy, py = ux
    var side = Math.abs(px) * m.w / 2 + Math.abs(py) * m.h / 2 + 6, out = []
    out.push([x + ux * ext, y + uy * ext])
    ;[1, -1].forEach(function (s) { out.push([x - ux * 8 + px * side * s, y - uy * 8 + py * side * s]) })
    ;[1, -1].forEach(function (s) { out.push([x - ux * 22 + px * side * s, y - uy * 22 + py * side * s]) })
    ;[1, -1].forEach(function (s) { out.push([x + ux * ext + px * side * s, y + uy * ext + py * side * s]) })
    out.push([x + ux * (ext + 14), y + uy * (ext + 14)])
    return out
  }
  Board.prototype.legend = function () {
    this.flush()
    var names = { force: 'force', vel: 'velocity', acc: 'acceleration' }, used = ['force', 'vel', 'acc'].filter(function (k) { return this.kinds[k] }, this)
    if (used.length < 2 && !(used.length === 1 && used[0] !== 'force')) return
    var b = this.box, y = b[3] + 20, x = b[0], self = this
    used.forEach(function (k) {
      self.arrow(x, y, x + 24, y, k, { w: 2, head: 7 })
      var t = label(self.top, names[k], x + 30, y, { size: 11, anchor: 'start', cls: 'dg-tm' })
      x += 30 + measure(names[k], 11).w + 16
      self.grow(x, y - 7, x, y + 7)
    })
  }
  Board.prototype.done = function (spec) {
    this.flush()
    var b = this.box, pad = 8
    if (!isFinite(b[0])) b = [0, 0, 10, 10]
    var w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2
    this.svg.setAttribute('viewBox', [b[0] - pad, b[1] - pad, w, h].map(r1).join(' '))
    var f = document.createElement('figure')
    f.className = 'fig fig-dg fig-' + spec.type
    f.setAttribute('role', 'img')
    f.setAttribute('aria-label', spec.alt || (spec.type === 'fbd' ? 'Free-body diagram' : 'Sketch of the situation'))
    this.svg.setAttribute('aria-hidden', 'true')
    var scale = num(spec.scale, 1)
    this.svg.style.maxWidth = Math.round(w * scale) + 'px'
    var natural = Math.round(Math.max(w * scale, spec.caption ? 300 : 0))
    f.style.maxWidth = natural + 'px'
    // start from the natural width, so figures side by side wrap onto new lines before either one is shrunk:
    // diagrams meant to be compared keep the same scale whenever the screen has room
    f.style.flexBasis = natural + 'px'
    f.appendChild(this.svg)
    if (spec.caption) { var fc = document.createElement('figcaption'); Rich.fill(fc, spec.caption); f.appendChild(fc) }
    return f
  }

  /* ---------- objects ---------- */
  /** An object's outline, centred at (x, y), turned by rot degrees: a box, a dot, a ball or a cart. */
  function Shape(kind, x, y, w, h, rot) { this.kind = kind; this.x = x; this.y = y; this.w = w; this.h = h; this.rot = rot || 0 }
  /** Distance from the centre to the outline along the unit direction (ux, uy). */
  Shape.prototype.edge = function (ux, uy) {
    if (this.kind === 'dot') return 0
    if (this.kind === 'ball') return this.w / 2
    var c = Math.cos(this.rot * DEG), s = Math.sin(this.rot * DEG)
    // into the object's own frame (rot is counterclockwise on screen)
    var lx = ux * c - uy * s, ly = ux * s + uy * c, hw = this.w / 2, hh = this.h / 2
    return Math.min(Math.abs(lx) > 1e-9 ? hw / Math.abs(lx) : Infinity, Math.abs(ly) > 1e-9 ? hh / Math.abs(ly) : Infinity)
  }
  Shape.prototype.bounds = function () {
    var c = Math.abs(Math.cos(this.rot * DEG)), s = Math.abs(Math.sin(this.rot * DEG)), hw = (this.w * c + this.h * s) / 2, hh = (this.w * s + this.h * c) / 2
    if (this.kind === 'dot') hw = hh = 5
    return [this.x - hw, this.y - hh, this.x + hw, this.y + hh]
  }
  Shape.prototype.draw = function (bd, name, o) {
    o = o || {}
    var x = this.x, y = this.y, rot = this.rot, gp = el('g', { transform: rot ? 'rotate(' + r1(-rot) + ' ' + r1(x) + ' ' + r1(y) + ')' : null }, bd.mid)
    if (this.kind === 'dot') el('circle', { cx: r1(x), cy: r1(y), r: 5, class: 'dg-dot' }, gp)
    else if (this.kind === 'ball') el('circle', { cx: r1(x), cy: r1(y), r: r1(this.w / 2), class: 'dg-obj' }, gp)
    else {
      el('rect', { x: r1(x - this.w / 2), y: r1(y - this.h / 2), width: r1(this.w), height: r1(this.h), rx: this.kind === 'cart' ? 4 : 2, class: 'dg-obj' }, gp)
      if (this.kind === 'cart') [-0.3, 0.3].forEach(function (f) { el('circle', { cx: r1(x + f * this.w), cy: r1(y + this.h / 2 + 6), r: 6, class: 'dg-wheel' }, gp) }, this)
    }
    var bb = this.bounds()
    if (this.kind === 'cart') bb[3] += 12
    bd.rect(bb)
    if (name && this.kind !== 'dot') {
      var m = measure(name, 12)
      if (m.w < this.w - 6 && m.h < this.h - 2) label(gp, name, x, y, { size: 12, cls: 'dg-tn' })
      else bd.place(name, [[x, bb[3] + 10], [x, bb[1] - 10], [bb[2] + m.w / 2 + 6, y], [bb[0] - m.w / 2 - 6, y]], { size: 12, cls: 'dg-tn' })
    }
  }
  function stick(bd, x, ground, h, arms, reach) { // a person standing on the ground at x, h tall
    var gp = el('g', { class: 'dg-person' }, bd.mid), head = h * 0.13, neck = ground - h + head * 2, hip = ground - h * 0.45, sh = neck + h * 0.06
    el('circle', { cx: r1(x), cy: r1(ground - h + head), r: r1(head) }, gp)
    var d = 'M' + r1(x) + ' ' + r1(neck) + 'L' + r1(x) + ' ' + r1(hip) + 'M' + r1(x - h * 0.2) + ' ' + r1(ground) + 'L' + r1(x) + ' ' + r1(hip) + 'L' + r1(x + h * 0.2) + ' ' + r1(ground)
    var R = reach || h * 0.34, lo = x - h * 0.22, hi = x + h * 0.22, top = ground - h
    if (arms === 'right' || arms === 'left') { // both arms straight out, hands at (x ± reach, shoulder height)
      var sg = arms === 'right' ? 1 : -1
      d += 'M' + r1(x) + ' ' + r1(sh) + 'L' + r1(x + sg * R) + ' ' + r1(sh) + 'M' + r1(x) + ' ' + r1(sh + 3) + 'L' + r1(x + sg * R) + ' ' + r1(sh + 1)
      if (sg > 0) hi = Math.max(hi, x + R); else lo = Math.min(lo, x - R)
    } else if (arms === 'up') { // both arms raised, hands at (x ± 0.12 h, shoulder − reach), moved out if they would sit on the head
      var hx = h * 0.12, dy = sh - R - (ground - h + head), clear = head + 3
      if (hx * hx + dy * dy < clear * clear) hx = Math.sqrt(clear * clear - dy * dy)
      d += 'M' + r1(x - hx) + ' ' + r1(sh - R) + 'L' + r1(x) + ' ' + r1(sh) + 'L' + r1(x + hx) + ' ' + r1(sh - R)
      top = Math.min(top, sh - R); lo = Math.min(lo, x - hx); hi = Math.max(hi, x + hx)
    } else d += 'M' + r1(x - h * 0.22) + ' ' + r1(neck + h * 0.2) + 'L' + r1(x) + ' ' + r1(sh) + 'L' + r1(x + h * 0.22) + ' ' + r1(neck + h * 0.2)
    el('path', { d: d }, gp)
    bd.rect([lo, top, hi, ground])
    var sh = new Shape('box', x, ground - h * 0.48, h * 0.44, h, 0)
    sh.person = true
    return sh
  }

  /* ---------- force arrows on an object (used by both figure types) ---------- */
  /** forces: [{ label, dir, size, shift?, parts? }]. long: length in units of the largest force. */
  function drawForces(bd, shape, forces, o) {
    o = o || {}
    var LMAX = num(o.long, 78), LMIN = 18, max = 0
    forces.forEach(function (f) { max = Math.max(max, Math.abs(num(f.size, 1))) })
    if (!max) max = 1
    // forces that point the same way are drawn side by side instead of on top of each other
    var groups = {}
    forces.forEach(function (f, i) { var k = Math.round(num(f.dir, 0) / 4) * 4 % 360; (groups[k] = groups[k] || []).push(i) })
    var offs = forces.map(function () { return 0 })
    Object.keys(groups).forEach(function (k) { var ids = groups[k]; if (ids.length > 1) ids.forEach(function (i, j) { offs[i] = (j - (ids.length - 1) / 2) * 12 }) })
    var tips = forces.map(function (f, i) {
      var d = num(f.dir, 0), u = unit(d), px = -u[1], py = u[0], sh = num(f.shift, offs[i])
      var L = Math.max(LMIN, LMAX * Math.abs(num(f.size, 1)) / max), x0, y0, x1, y1
      if (f.push && o.scene) {
        // a push drawn the way it is felt: the arrow ends where the pusher touches the object
        var eb = o.from === 'center' ? 0 : shape.edge(-u[0], -u[1])
        x1 = shape.x - u[0] * eb + px * sh; y1 = shape.y - u[1] * eb + py * sh; x0 = x1 - u[0] * L; y0 = y1 - u[1] * L
        bd.arrow(x0, y0, x1, y1, o.kind || 'force')
        return { x: x0, y: y0, u: [-u[0], -u[1]], f: f }
      }
      // components would run along the object's own side, so an arrow with components starts a little way out
      var e = o.from === 'center' ? 0 : shape.edge(u[0], u[1]) + (f.parts && shape.kind !== 'dot' ? 7 : 0)
      x0 = shape.x + u[0] * e + px * sh; y0 = shape.y + u[1] * e + py * sh
      x1 = x0 + u[0] * L; y1 = y0 + u[1] * L
      bd.arrow(x0, y0, x1, y1, o.kind || 'force')
      if (f.parts) {
        var ax = num(o.axis, 0), parts = Array.isArray(f.parts) ? f.parts : []
        ;[ax, ax + 90].forEach(function (a, k) {
          var v = unit(a), dot = u[0] * v[0] + u[1] * v[1]
          if (Math.abs(dot) < 0.05) return
          var cx = x0 + v[0] * L * dot, cy = y0 + v[1] * L * dot
          bd.arrow(x0, y0, cx, cy, 'comp')
          if (parts[k]) bd.place(parts[k], tipSpots(cx, cy, v[0] * Math.sign(dot), v[1] * Math.sign(dot), parts[k], 11), { size: 11, cls: 'dg-tc' })
        })
      }
      return { x: x1, y: y1, u: u, f: f, x0: x0 }
    })
    tips.forEach(function (t) {
      if (!t.f.label) return
      var spots = tipSpots(t.x, t.y, t.u[0], t.u[1], t.f.label), m = measure(t.f.label, o.size || 13)
      if (o.over && Math.abs(t.u[1]) < 0.02 && m.w > 50) [-1, 1].forEach(function (up) { spots.unshift([t.x0 + t.u[0] * (m.w / 2 + 8), t.y - up * (m.h / 2 + 9)]) })
      bd.place(t.f.label, spots, { size: o.size || 13 })
    })
  }
  /** The acceleration, drawn apart from the forces: an arrow labeled a, or "a = 0". */
  function drawAccel(bd, acc, x, y) {
    if (acc === undefined || acc === null || acc === 'skip') return
    if (acc === 0 || acc.zero) { bd.place(acc.label || '<i>a</i> = 0', [[x + 26, y]], { size: 13, cls: 'dg-ta' }); return }
    var u = unit(num(acc.dir, 0)), L = num(acc.len, 40), cx = x + 30, cy = y
    bd.arrow(cx - u[0] * L / 2, cy - u[1] * L / 2, cx + u[0] * L / 2, cy + u[1] * L / 2, 'acc')
    var lab = acc.label || '<i>a</i>'
    bd.place(lab, tipSpots(cx + u[0] * L / 2, cy + u[1] * L / 2, u[0], u[1], lab, 13), { size: 13, cls: 'dg-ta' })
  }
  function axes(bd, x, y, tilt, names) {
    names = names || ['+<i>x</i>', '+<i>y</i>']
    ;[tilt, tilt + 90].forEach(function (a, k) {
      var u = unit(a)
      bd.arrow(x, y, x + u[0] * 26, y + u[1] * 26, 'mute', { w: 1.4, head: 6 })
      bd.place(names[k], tipSpots(x + u[0] * 26, y + u[1] * 26, u[0], u[1], names[k], 11), { size: 11, cls: 'dg-tm' })
    })
  }

  /* ---------- 'fbd': one object and the forces on it ---------- */
  function fbd(s) {
    var bd = fbdBoard(s, false), wide = bd.box[2] - bd.box[0]
    // long labels past the tips of level arrows make a drawing too wide for a phone (its words shrink), so they go above the arrows
    if (wide > 380) { var b2 = fbdBoard(s, true); if (b2.box[2] - b2.box[0] < wide - 20) bd = b2 }
    return bd.done(s)
  }
  function fbdBoard(s, over) {
    var bd = new Board(), body = s.body || 'dot', tilt = num(s.tilt, 0)
    var W = num(s.w, body === 'ball' ? 44 : 62), H = num(s.h, body === 'ball' ? 44 : 40)
    var shape = new Shape(body === 'box' || body === 'ball' || body === 'cart' ? body : 'dot', 0, 0, W, H, tilt)
    var hasParts = (s.forces || []).some(function (f) { return f.parts })
    if (s.surface || (tilt && body !== 'dot' && !hasParts && s.surface !== false)) { // the surface the object touches (below unless named)
      var side = { above: 90, left: 180, right: 0 }[s.surface] // the direction from the object to the surface; below by default
      var sa = side === undefined ? tilt - 90 : tilt + side, half = side === 0 || side === 180 ? W / 2 : H / 2
      var u = unit(sa + 90), n = unit(sa), bx = n[0] * half, by = n[1] * half, L = (side === 0 || side === 180 ? H : W) / 2 + 34
      if (body === 'cart' && side === undefined) { bx += n[0] * 12; by += n[1] * 12 }
      el('line', { x1: r1(bx - u[0] * L), y1: r1(by - u[1] * L), x2: r1(bx + u[0] * L), y2: r1(by + u[1] * L), class: 'dg-ground' }, bd.under)
      for (var t = -L + 6; t < L; t += 9) el('line', { x1: r1(bx + u[0] * t), y1: r1(by + u[1] * t), x2: r1(bx + u[0] * (t - 6) + n[0] * 6), y2: r1(by + u[1] * (t - 6) + n[1] * 6), class: 'dg-hatch' }, bd.under)
      bd.grow(bx - u[0] * L, by - u[1] * L, bx + u[0] * L, by + u[1] * L)
    }
    shape.draw(bd, s.name)
    drawForces(bd, shape, s.forces || [], { long: s.long, axis: tilt, over: over })
    bd.flush()
    var b = bd.box
    if (s.axes) {
      var ex = [0, unit(tilt)[0] * 26, unit(tilt + 90)[0] * 26], ey = [0, unit(tilt)[1] * 26, unit(tilt + 90)[1] * 26]
      axes(bd, b[0] - 22 - Math.max.apply(null, ex), (b[1] + b[3]) / 2 - (Math.min.apply(null, ey) + Math.max.apply(null, ey)) / 2, tilt, s.axes === true ? null : s.axes)
    }
    bd.flush()
    b = bd.box
    drawAccel(bd, s.accel, b[2] + 8, 0)
    bd.flush()
    if (s.note) bd.place(s.note, [[(bd.box[0] + bd.box[2]) / 2, bd.box[3] + 14]], { size: 11, cls: 'dg-tm' })
    bd.flush()
    return bd
  }

  /* ---------- 'scene': a sketch of what is happening ---------- */
  function pt(p, d) { return Array.isArray(p) && p.length === 2 ? [num(p[0], 0), num(p[1], 0)] : d || [0, 0] }
  function scene(s) {
    var bd = new Board(), ids = {}, ramps = {}
    ;(s.items || []).forEach(function (it) {
      var k = it.k, x = num(it.x, 0), y = num(it.y, 0)
      if (k === 'ground' || k === 'ceiling') {
        var x1 = num(it.x1, 0), x2 = num(it.x2, 100), up = k === 'ceiling' ? -1 : 1
        el('line', { x1: r1(x1), y1: r1(y), x2: r1(x2), y2: r1(y), class: 'dg-ground' }, bd.under)
        for (var hx = x1 + 6; hx <= x2; hx += 9) el('line', { x1: r1(hx), y1: r1(y), x2: r1(hx - 6), y2: r1(y + 6 * up), class: 'dg-hatch' }, bd.under)
        bd.seg(x1, y, x2, y, 1); bd.grow(x1, y, x2, y + 7 * up)
      } else if (k === 'wall') {
        var y1 = num(it.y1, 0), y2 = num(it.y2, 100), sd = it.side === 'right' ? 1 : -1
        el('line', { x1: r1(x), y1: r1(y1), x2: r1(x), y2: r1(y2), class: 'dg-ground' }, bd.under)
        for (var hy = y1 + 6; hy <= y2; hy += 9) el('line', { x1: r1(x), y1: r1(hy), x2: r1(x + 6 * sd), y2: r1(hy - 6), class: 'dg-hatch' }, bd.under)
        bd.seg(x, y1, x, y2, 1); bd.grow(x, y1, x + 7 * sd, y2)
      } else if (k === 'incline') {
        var w = num(it.w, 200), a = num(it.angle, 30), hgt = w * Math.tan(a * DEG), right = it.dir !== 'left'
        var low = right ? [x, y] : [x + w, y], high = right ? [x + w, y - hgt] : [x, y - hgt], corner = right ? [x + w, y] : [x, y]
        el('polygon', { points: [low, high, corner].map(function (p) { return r1(p[0]) + ',' + r1(p[1]) }).join(' '), class: 'dg-ramp' }, bd.under)
        var sl = right ? a : 180 - a, arcR = Math.min(34, w * 0.22), su = unit(sl)
        var ax0 = low[0] + (right ? arcR : -arcR), ax1 = low[0] + su[0] * arcR, ay1 = low[1] + su[1] * arcR
        el('path', { d: 'M' + r1(ax0) + ' ' + r1(low[1]) + 'A' + r1(arcR) + ' ' + r1(arcR) + ' 0 0 ' + (right ? 0 : 1) + ' ' + r1(ax1) + ' ' + r1(ay1), class: 'dg-arc' }, bd.under)
        var mid = unit(right ? a / 2 : 180 - a / 2), al = it.label === undefined ? '<i>θ</i>' : it.label
        if (al) bd.place(al, [13, 22, 32, 44, -arcR * 0.42].map(function (d) { return [low[0] + mid[0] * (arcR + d), low[1] + mid[1] * (arcR + d) - 1] }).concat([[low[0] + mid[0] * (arcR + 13) + (right ? 16 : -16), low[1] - 9]]), { size: 12 })
        bd.grow(Math.min(low[0], high[0]), high[1], Math.max(low[0], high[0]), y)
        bd.seg(low[0], low[1], high[0], high[1], 1)
        if (it.id) ramps[it.id] = { low: low, u: su, n: unit(sl + 90), rot: right ? a : -a, len: w / Math.cos(a * DEG) }
      } else if (k === 'block' || k === 'cart' || k === 'ball' || k === 'dot') {
        var bw = num(it.w, k === 'ball' ? 2 * num(it.r, 11) : k === 'cart' ? 60 : 44), bh = num(it.h, k === 'ball' ? bw : k === 'cart' ? 24 : 30), rot = num(it.rot, 0)
        if (k === 'ball') bh = bw
        var cx = x, cy = y, extra = k === 'cart' ? 12 : 0
        if (it.on && ramps[it.on]) {
          var rp = ramps[it.on], along = num(it.at, 0.5) * rp.len, off = bh / 2 + extra
          cx = rp.low[0] + rp.u[0] * along + rp.n[0] * off; cy = rp.low[1] + rp.u[1] * along + rp.n[1] * off; rot = rp.rot
        } else if (it.ground !== undefined) cy = num(it.ground, 0) - bh / 2 - extra
        var sh = new Shape(k === 'block' ? 'box' : k, cx, cy, bw, bh, rot)
        sh.draw(bd, it.label)
        if (it.id) ids[it.id] = sh
      } else if (k === 'person') {
        var p = stick(bd, x, num(it.ground, y), num(it.h, 64), it.arms, it.reach === undefined ? null : num(it.reach, 20))
        if (it.id) ids[it.id] = p
        if (it.label) bd.place(it.label, [[x, num(it.ground, y) + 12], [x + 30, num(it.ground, y) - num(it.h, 64) / 2]], { size: 12, cls: 'dg-tn' })
      } else if (k === 'pulley') {
        var pr = num(it.r, 11)
        if (it.hang !== undefined) { el('line', { x1: r1(x), y1: r1(y), x2: r1(x), y2: r1(num(it.hang, y - 20)), class: 'dg-rope' }, bd.under); bd.grow(x, y, x, num(it.hang, y - 20)) }
        el('circle', { cx: r1(x), cy: r1(y), r: r1(pr), class: 'dg-obj' }, bd.mid)
        el('circle', { cx: r1(x), cy: r1(y), r: 2, class: 'dg-dot' }, bd.mid)
        bd.rect([x - pr, y - pr, x + pr, y + pr])
        if (it.id) ids[it.id] = new Shape('ball', x, y, 2 * pr, 2 * pr, 0)
      } else if (k === 'rope' || k === 'line' || k === 'path') {
        var pts = (it.pts || (it.from && it.to ? [it.from, it.to] : [])).map(function (q) { return pt(q) })
        if (pts.length < 2) return
        var d = 'M' + r1(pts[0][0]) + ' ' + r1(pts[0][1])
        if (it.smooth && pts.length > 2) {
          for (var i = 1; i < pts.length - 1; i++) { var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += 'Q' + r1(pts[i][0]) + ' ' + r1(pts[i][1]) + ' ' + r1(i === pts.length - 2 ? pts[i + 1][0] : mx) + ' ' + r1(i === pts.length - 2 ? pts[i + 1][1] : my) }
        } else for (var j = 1; j < pts.length; j++) d += 'L' + r1(pts[j][0]) + ' ' + r1(pts[j][1])
        el('path', { d: d, class: k === 'rope' ? 'dg-rope' : 'dg-path' + (it.muted ? ' dg-pm' : ''), 'stroke-dasharray': it.dash ? '5 4' : null }, k === 'rope' ? bd.under : bd.under)
        pts.forEach(function (q, n) { if (n) bd.seg(pts[n - 1][0], pts[n - 1][1], q[0], q[1], k === 'rope' ? 1.5 : 1) })
        if (it.arrow) { var a1 = pts[pts.length - 2], a2 = pts[pts.length - 1], dl = Math.hypot(a2[0] - a1[0], a2[1] - a1[1]) || 1; bd.arrow(a2[0] - (a2[0] - a1[0]) / dl * 10, a2[1] - (a2[1] - a1[1]) / dl * 10, a2[0], a2[1], 'mute', { head: 9 }) }
      } else if (k === 'spring') {
        var f0 = pt(it.from), f1 = pt(it.to), dxs = f1[0] - f0[0], dys = f1[1] - f0[1], Ls = Math.hypot(dxs, dys) || 1, ux = dxs / Ls, uy = dys / Ls, nc = num(it.coils, 7), ww = num(it.width, 9)
        var dd = 'M' + r1(f0[0]) + ' ' + r1(f0[1]), lead = Math.min(10, Ls * 0.15)
        dd += 'L' + r1(f0[0] + ux * lead) + ' ' + r1(f0[1] + uy * lead)
        for (var c = 0; c < nc * 2; c++) { var tt = lead + (Ls - 2 * lead) * (c + 0.5) / (nc * 2), sg = c % 2 ? -1 : 1; dd += 'L' + r1(f0[0] + ux * tt - uy * ww * sg) + ' ' + r1(f0[1] + uy * tt + ux * ww * sg) }
        dd += 'L' + r1(f1[0] - ux * lead) + ' ' + r1(f1[1] - uy * lead) + 'L' + r1(f1[0]) + ' ' + r1(f1[1])
        el('path', { d: dd, class: 'dg-rope' }, bd.under)
        bd.grow(f0[0] - ww, f0[1] - ww, f1[0] + ww, f1[1] + ww)
      } else if (k === 'circle') {
        var cr = num(it.r, 50), ccls = 'dg-path' + (it.muted === false ? '' : ' dg-pm'), cdash = it.dash === false ? null : '5 4'
        if (it.from !== undefined && it.to !== undefined) { // an arc from one angle to another, counterclockwise
          var c0 = num(it.from, 0), c1 = num(it.to, 180), q0 = unit(c0), q1 = unit(c1), span = ((c1 - c0) % 360 + 360) % 360
          el('path', { d: 'M' + r1(x + q0[0] * cr) + ' ' + r1(y + q0[1] * cr) + 'A' + r1(cr) + ' ' + r1(cr) + ' 0 ' + (span > 180 ? 1 : 0) + ' 0 ' + r1(x + q1[0] * cr) + ' ' + r1(y + q1[1] * cr), class: ccls, 'stroke-dasharray': cdash }, bd.under)
          for (var ca = 0; ca <= span; ca += 5) { var qa = unit(c0 + ca); bd.grow(x + qa[0] * cr, y + qa[1] * cr, x + qa[0] * cr, y + qa[1] * cr) }
        } else {
          el('circle', { cx: r1(x), cy: r1(y), r: r1(cr), class: ccls, 'stroke-dasharray': cdash }, bd.under)
          bd.grow(x - cr, y - cr, x + cr, y + cr)
        }
        if (it.center) { el('circle', { cx: r1(x), cy: r1(y), r: 2.5, class: 'dg-dot' }, bd.under); bd.grow(x, y, x, y) }
      } else if (k === 'dots') {
        var dp = (it.pts || []).map(function (q) { return pt(q) }), labs = it.labels || []
        dp.forEach(function (q, n) {
          el('circle', { cx: r1(q[0]), cy: r1(q[1]), r: num(it.r, 4.5), class: 'dg-dot' }, bd.mid)
          bd.rect([q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5])
        })
        dp.forEach(function (q, n) { if (labs[n]) bd.place(labs[n], [[q[0], q[1] + 15], [q[0], q[1] - 15]], { size: 11, cls: 'dg-tm' }) })
      } else if (k === 'arrow') {
        var a0 = pt(it.from), a3 = it.to ? pt(it.to) : (function () { var u = unit(num(it.dir, 0)); return [a0[0] + u[0] * num(it.len, 40), a0[1] + u[1] * num(it.len, 40)] })()
        var kind = { force: 'force', vel: 'vel', velocity: 'vel', acc: 'acc', acceleration: 'acc' }[it.kind] || 'mute'
        bd.arrow(a0[0], a0[1], a3[0], a3[1], kind)
        if (it.label) { var dl2 = Math.hypot(a3[0] - a0[0], a3[1] - a0[1]) || 1; bd.place(it.label, tipSpots(a3[0], a3[1], (a3[0] - a0[0]) / dl2, (a3[1] - a0[1]) / dl2, it.label), { size: 13, cls: kind === 'acc' ? 'dg-ta' : kind === 'vel' ? 'dg-tv' : null }) }
      } else if (k === 'forces') {
        var on = ids[it.on]
        if (!on) throw new Error('forces: unknown object ' + it.on)
        drawForces(bd, on, it.list || [], { long: num(it.long, 56), axis: num(it.axis, 0), size: 12, from: it.from || (on.person ? 'center' : 'edge'), scene: true })
      } else if (k === 'angle') {
        var ar = num(it.r, 22), fa = num(it.from, 0), ta = num(it.to, 30), p0 = unit(fa), p1 = unit(ta), big = Math.abs(ta - fa) > 180 ? 1 : 0
        el('path', { d: 'M' + r1(x + p0[0] * ar) + ' ' + r1(y + p0[1] * ar) + 'A' + ar + ' ' + ar + ' 0 ' + big + ' ' + (ta > fa ? 0 : 1) + ' ' + r1(x + p1[0] * ar) + ' ' + r1(y + p1[1] * ar), class: 'dg-arc' }, bd.under)
        if (it.label) {
          var mu = unit((fa + ta) / 2), lm2 = measure(it.label, 12), ext2 = Math.abs(mu[0]) * lm2.w / 2 + Math.abs(mu[1]) * lm2.h / 2
          var spots = [ar + 4 + ext2, ar + 12 + ext2, ar + 22 + ext2, ar + 34 + ext2].map(function (d) { return [x + mu[0] * d, y + mu[1] * d] })
          if (ar > ext2 * 2 + 6) spots.push([x + mu[0] * (ar - ext2 - 4), y + mu[1] * (ar - ext2 - 4)])
          ;[ta + 12, fa - 12].forEach(function (a2) { var u2 = unit(a2); spots.push([x + u2[0] * (ar + 4 + ext2), y + u2[1] * (ar + 4 + ext2)]) })
          bd.place(it.label, spots, { size: 12 })
        }
        bd.grow(x - ar, y - ar, x + ar, y + ar)
      } else if (k === 'text') {
        var m = measure(it.text, num(it.size, 12)), anc = it.anchor || 'middle', lx = anc === 'start' ? x : anc === 'end' ? x - m.w : x - m.w / 2
        label(bd.top, it.text, x, y, { size: num(it.size, 12), anchor: anc, cls: it.muted ? 'dg-tm' : null })
        bd.rect([lx - 2, y - m.h / 2, lx + m.w + 2, y + m.h / 2])
      } else if (k === 'rect' || k === 'table') {
        var rw = num(it.w, 80), rh = num(it.h, 50)
        if (k === 'table') {
          el('rect', { x: r1(x), y: r1(y), width: r1(rw), height: 6, class: 'dg-ramp' }, bd.under)
          ;[x + 8, x + rw - 12].forEach(function (lx2) { el('rect', { x: r1(lx2), y: r1(y + 6), width: 4, height: r1(rh - 6), class: 'dg-ramp' }, bd.under) })
        } else el('rect', { x: r1(x), y: r1(y), width: r1(rw), height: r1(rh), class: it.fill === 'none' ? 'dg-outline' : 'dg-ramp' }, bd.under)
        bd.grow(x, y, x + rw, y + rh)
        if (it.label) label(bd.under, it.label, x + rw / 2, k === 'table' ? y + rh / 2 : y + rh / 2, { size: 12, cls: 'dg-tm' })
        if (it.id) ids[it.id] = new Shape('box', x + rw / 2, y + rh / 2, rw, rh, 0)
      } else if (k === 'measure') {
        var m0 = pt(it.from), m1 = pt(it.to), ml = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) || 1, mux = (m1[0] - m0[0]) / ml, muy = (m1[1] - m0[1]) / ml
        el('line', { x1: r1(m0[0]), y1: r1(m0[1]), x2: r1(m1[0]), y2: r1(m1[1]), class: 'dg-meas' }, bd.under)
        ;[m0, m1].forEach(function (q) { el('line', { x1: r1(q[0] + muy * 5), y1: r1(q[1] - mux * 5), x2: r1(q[0] - muy * 5), y2: r1(q[1] + mux * 5), class: 'dg-meas' }, bd.under) })
        bd.grow(m0[0], m0[1], m1[0], m1[1])
        if (it.label) { var mm = [(m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2], lm = measure(it.label, 12), side2 = Math.abs(muy) * lm.w / 2 + Math.abs(mux) * lm.h / 2 + 5; bd.place(it.label, [[mm[0] + muy * side2, mm[1] - mux * side2], [mm[0] - muy * side2, mm[1] + mux * side2]], { size: 12 }) }
      } else if (k === 'fluid') {
        // a liquid: a tinted region with its surface line; walls: true draws an open-topped container around it,
        // rising rim units above the surface
        var fw = num(it.w, 120), fh = num(it.h, 60), rim = num(it.rim, 16)
        el('rect', { x: r1(x), y: r1(y), width: r1(fw), height: r1(fh), class: 'dg-fluid' }, bd.under)
        if (it.surface !== false) el('line', { x1: r1(x), y1: r1(y), x2: r1(x + fw), y2: r1(y), class: 'dg-surf' }, bd.under)
        if (it.walls) {
          el('path', { d: 'M' + r1(x) + ' ' + r1(y - rim) + 'L' + r1(x) + ' ' + r1(y + fh) + 'L' + r1(x + fw) + ' ' + r1(y + fh) + 'L' + r1(x + fw) + ' ' + r1(y - rim), class: 'dg-vessel' }, bd.under)
          bd.seg(x, y - rim, x, y + fh, 1); bd.seg(x, y + fh, x + fw, y + fh, 1); bd.seg(x + fw, y + fh, x + fw, y - rim, 1)
          bd.grow(x, y - rim, x + fw, y + fh)
        }
        bd.grow(x, y, x + fw, y + fh)
        if (it.label) { var fm = measure(it.label, 11); bd.place(it.label, [[x + fw - fm.w / 2 - 6, y + fh - 10], [x + fm.w / 2 + 6, y + fh - 10], [x + fw / 2, y + fh - 10]], { size: 11, cls: 'dg-tm' }) }
        if (it.id) ids[it.id] = new Shape('box', x + fw / 2, y + fh / 2, fw, fh, 0)
      } else if (k === 'poly') {
        // a filled outline through pts: fill 'ramp' (default), 'obj' (an object, drawn with the objects), 'fluid' or 'none'
        var pp = (it.pts || []).map(function (q) { return pt(q) })
        if (pp.length < 3) return
        var pcls = { fluid: 'dg-fluid dg-fluid-edge', none: 'dg-outline', obj: 'dg-obj' }[it.fill] || 'dg-ramp'
        el('polygon', { points: pp.map(function (q) { return r1(q[0]) + ',' + r1(q[1]) }).join(' '), class: pcls }, it.fill === 'obj' ? bd.mid : bd.under)
        var px0 = Infinity, py0 = Infinity, px1 = -Infinity, py1 = -Infinity, pcx = 0, pcy = 0
        pp.forEach(function (q, n) { var q2 = pp[(n + 1) % pp.length]; bd.seg(q[0], q[1], q2[0], q2[1], 1); px0 = Math.min(px0, q[0]); py0 = Math.min(py0, q[1]); px1 = Math.max(px1, q[0]); py1 = Math.max(py1, q[1]); pcx += q[0] / pp.length; pcy += q[1] / pp.length })
        if (it.fill === 'obj') bd.rect([px0, py0, px1, py1])
        if (it.label) label(it.fill === 'obj' ? bd.mid : bd.under, it.label, pcx, pcy, { size: 12, cls: it.fill === 'obj' ? 'dg-tn' : 'dg-tm' })
        if (it.id) ids[it.id] = new Shape('box', (px0 + px1) / 2, (py0 + py1) / 2, px1 - px0, py1 - py0, 0)
      } else if (k === 'pivot') {
        // the axis an object turns about: a pin (a small circle) on a triangular support below it, or style 'pin' alone
        var ps = num(it.size, 12)
        if (it.style !== 'pin') {
          el('polygon', { points: [[x, y], [x - ps * 0.8, y + ps * 1.3], [x + ps * 0.8, y + ps * 1.3]].map(function (q) { return r1(q[0]) + ',' + r1(q[1]) }).join(' '), class: 'dg-ramp' }, bd.under)
          bd.rect([x - ps * 0.8, y + 4, x + ps * 0.8, y + ps * 1.3])
        }
        el('circle', { cx: r1(x), cy: r1(y), r: 3.4, class: 'dg-pin' }, bd.top)
        bd.grow(x - 4, y - 4, x + 4, y + 4)
        if (it.label) bd.place(it.label, [[x, y + ps * 1.3 + 10], [x - ps - 12, y + ps * 0.6], [x + ps + 12, y + ps * 0.6]], { size: 11, cls: 'dg-tm' })
      } else if (k === 'turn') {
        // a curved arrow around (x, y): the sense of a rotation (kind mute), an angular velocity (vel), an angular
        // acceleration (acc) or a torque (force); counterclockwise when to > from
        var tr = num(it.r, 26), t0 = num(it.from, 30), t1 = num(it.to, 300), tk = { force: 'force', vel: 'vel', velocity: 'vel', acc: 'acc', acceleration: 'acc' }[it.kind] || 'mute'
        var sgn = t1 >= t0 ? 1 : -1, hd = (18 / tr) / DEG * sgn, tb = Math.abs(t1 - t0) > Math.abs(hd) * 1.2 ? t1 - hd : t0
        var at = function (a) { var u = unit(a); return [x + u[0] * tr, y + u[1] * tr] }, nseg = Math.max(4, Math.ceil(Math.abs(tb - t0) / 6)), TP = []
        for (var ti = 0; ti <= nseg; ti++) TP.push(at(t0 + (tb - t0) * ti / nseg))
        el('path', { d: TP.map(function (q, n) { return (n ? 'L' : 'M') + r1(q[0]) + ' ' + r1(q[1]) }).join(''), class: 'dg-l dg-' + tk, 'stroke-width': 2 }, bd.top)
        TP.forEach(function (q, n) { if (n) bd.seg(TP[n - 1][0], TP[n - 1][1], q[0], q[1], 2) })
        var pb = at(tb), pe = at(t1)
        bd.arrow(pb[0], pb[1], pe[0], pe[1], tk, { w: 2, head: 9 })
        if (tk === 'mute') bd.kinds.mute = 0
        if (it.label) {
          var tm2 = (t0 + t1) / 2, lw2 = measure(it.label, 13), cands2 = []
          ;[12, 20, 30].forEach(function (d) { [tm2, (t0 + tm2) / 2, (tm2 + t1) / 2].forEach(function (a) { var u = unit(a), e = Math.abs(u[0]) * lw2.w / 2 + Math.abs(u[1]) * lw2.h / 2; cands2.push([x + u[0] * (tr + d + e), y + u[1] * (tr + d + e)]) }) })
          bd.place(it.label, cands2, { size: 13, cls: tk === 'acc' ? 'dg-ta' : tk === 'vel' ? 'dg-tv' : tk === 'force' ? 'dg-tc' : null })
        }
      } else throw new Error('unknown scene item ' + k)
    })
    if (s.accel && s.accel.at) { var ap = pt(s.accel.at); drawAccel(bd, s.accel, ap[0] - 30, ap[1]) }
    if (s.legend !== false) bd.legend()
    return bd.done(s)
  }

  /* ---------- 'bars': an energy (or momentum) bar chart ----------
     groups: [{ title, bars: [{ label, value }] }]; a group with flow: true is drawn between two others as what crosses
     the system's boundary (work done on it, energy dissipated). blocks: true draws each whole unit as one block. */
  function bars(s) {
    var bd = new Board(), groups = s.groups || [], all = []
    groups.forEach(function (gr) { (gr.bars || []).forEach(function (b) { all.push(num(b.value, 0)) }) })
    var top = Math.max.apply(null, all.concat([0])), bot = Math.min.apply(null, all.concat([0])), range = Math.max(top - bot, 1e-9)
    var px = s.blocks ? Math.min(16, 150 / range) : 140 / range, BW = num(s.barWidth, 24), GAP = 9, vpad = s.values ? 14 : 0, baseY = top * px + 30 + vpad, x = 0
    var maxLab = 0
    groups.forEach(function (gr) { (gr.bars || []).forEach(function (b) { maxLab = Math.max(maxLab, measure(b.label || '', 12).w) }) })
    var slot = Math.max(BW + GAP, maxLab + 8)
    groups.forEach(function (gr, gi) {
      var n = (gr.bars || []).length, gw = Math.max(n * slot, measure(gr.title || '', 12).w + 10), x0 = x, xb = x0 + (gw - n * slot) / 2
      if (gi) { el('line', { x1: r1(x0 - 9), y1: r1(baseY - top * px - 18 - vpad), x2: r1(x0 - 9), y2: r1(baseY - bot * px + 30 + vpad), class: 'dg-sep' }, bd.under); bd.grow(x0 - 9, baseY - top * px - 18 - vpad, x0 - 9, baseY - bot * px + 30 + vpad) }
      if (gr.title) { label(bd.top, gr.title, x0 + gw / 2, baseY - top * px - 18 - vpad, { size: 12, cls: gr.flow ? 'dg-tm' : 'dg-tn' }); bd.grow(x0, baseY - top * px - 26 - vpad, x0 + gw, baseY - top * px - 10) }
      el('line', { x1: r1(x0), y1: r1(baseY), x2: r1(x0 + gw), y2: r1(baseY), class: 'dg-base' }, bd.under)
      ;(gr.bars || []).forEach(function (b, bi) {
        var v = num(b.value, 0), cx = xb + bi * slot + slot / 2, y0 = Math.min(baseY, baseY - v * px), hgt = Math.abs(v) * px
        if (hgt > 0.5) {
          el('rect', { x: r1(cx - BW / 2), y: r1(y0), width: r1(BW), height: r1(hgt), class: 'dg-bar' + (gr.flow ? ' dg-bar-flow' : '') }, bd.mid)
          if (s.blocks) for (var u = 1; u < Math.round(Math.abs(v)); u++) { var yy = baseY - Math.sign(v) * u * px; el('line', { x1: r1(cx - BW / 2), y1: r1(yy), x2: r1(cx + BW / 2), y2: r1(yy), class: 'dg-bar-line' }, bd.mid) }
        }
        var ly = baseY - bot * px + 16 + (s.values && bot < 0 ? 14 : 0)
        label(bd.top, b.label || '', cx, ly, { size: 12, cls: 'dg-tn' })
        if (s.values && b.show !== false) label(bd.top, b.text || String(v).replace('-', '−'), cx, v >= 0 ? y0 - 9 : y0 + hgt + 10, { size: 11, cls: 'dg-tm' })
        bd.grow(cx - slot / 2, Math.min(y0, baseY) - (s.values ? 18 : 0), cx + slot / 2, ly + 8)
      })
      x = x0 + gw + 18
    })
    if (s.note) { var b3 = bd.box; label(bd.top, s.note, (b3[0] + b3[2]) / 2, b3[3] + 14, { size: 11, cls: 'dg-tm' }); bd.grow(b3[0], b3[3], b3[2], b3[3] + 22) }
    return bd.done(s)
  }

  if (g.Fig && g.Fig.register) { g.Fig.register('fbd', fbd); g.Fig.register('scene', scene); g.Fig.register('bars', bars) }
  g.Diagrams = { fbd: fbd, scene: scene, bars: bars }
})(typeof window !== 'undefined' ? window : globalThis)
