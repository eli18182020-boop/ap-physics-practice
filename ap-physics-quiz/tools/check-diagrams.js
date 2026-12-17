// Checks explanation diagrams without a browser: the fields each figure type needs, and the physics of every
// free-body diagram (the forces must add up to zero when a = 0, and point along the acceleration otherwise).
// Usage: node dgcheck.js FILE.json [...]   FILE: { "<question id>": [figure, ...] } or { "<id>": { "explainFigures": [...] } }
//        node dgcheck.js --bank DIR        checks explainFigures in DIR/data/mcq.json and modelFigures in DIR/data/frq.json
const fs = require('fs'), path = require('path')
const DEG = Math.PI / 180
const KINDS = ['ground', 'ceiling', 'wall', 'incline', 'block', 'cart', 'ball', 'dot', 'person', 'pulley', 'rope', 'line', 'path', 'spring', 'circle', 'dots', 'arrow', 'forces', 'angle', 'text', 'rect', 'table', 'measure', 'fluid', 'poly', 'pivot', 'turn']
const TAGS = /<\/?([a-zA-Z]+)[^>]*>/g, OKTAGS = { i: 1, sub: 1, sup: 1, b: 1 }
// words that never belong on a free-body diagram as a force
const NOT_FORCES = [/\bm\s*a\b/i, /<i>m<\/i>\s*<i>a<\/i>/i, /centripetal/i, /inertia/i, /momentum/i, /<i>v<\/i>(?!<sub>)/, /\bvelocity\b/i, /\bnet\b/i, /force of motion/i]

function isNum(v) { return typeof v === 'number' && isFinite(v) }
function checkLabel(where, src, errs) {
  if (src === undefined) return
  if (typeof src !== 'string') { errs.push(where + ': label must be text'); return }
  let m; TAGS.lastIndex = 0
  while ((m = TAGS.exec(src))) if (!OKTAGS[m[1].toLowerCase()]) errs.push(where + ': label uses <' + m[1] + '>, only <i>, <sub>, <sup>, <b> are allowed')
  if (/-\d/.test(src.replace(/<[^>]+>/g, ''))) errs.push(where + ': write minus signs as − (U+2212), not a hyphen')
}
/** The forces must add up to m·a: zero when accel is 0, and along accel otherwise. */
function checkNet(where, forces, accel, errs) {
  if (accel === undefined) { errs.push(where + ': give accel (0 for no acceleration, { dir } otherwise, or "skip" when only some forces are shown)'); return }
  if (accel === 'skip') return
  let nx = 0, ny = 0, big = 0
  forces.forEach(f => { nx += f.size * Math.cos(f.dir * DEG); ny += f.size * Math.sin(f.dir * DEG); big = Math.max(big, f.size) })
  const net = Math.hypot(nx, ny)
  if (accel === 0 || (accel && accel.zero)) {
    if (net > 0.04 * big) errs.push(where + ': a = 0 but the forces add up to ' + net.toFixed(3) + ' toward ' + (Math.atan2(ny, nx) / DEG).toFixed(0) + '°: make the sizes balance')
    return
  }
  if (!accel || !isNum(accel.dir)) { errs.push(where + ': accel needs a dir in degrees'); return }
  if (net < 0.04 * big) { errs.push(where + ': the forces balance, but accel points at ' + accel.dir + '°: make the sizes unbalanced along the acceleration'); return }
  let d = Math.abs(((Math.atan2(ny, nx) / DEG - accel.dir) % 360 + 540) % 360 - 180)
  if (d > 6) errs.push(where + ': the forces add up toward ' + (Math.atan2(ny, nx) / DEG).toFixed(0) + '°, but accel points at ' + accel.dir + '°')
}
function checkForces(where, list, errs) {
  if (!Array.isArray(list) || !list.length) { errs.push(where + ': needs at least one force'); return [] }
  return list.map((f, i) => {
    const w = where + ' force ' + (i + 1) + (f && f.label ? ' (' + f.label + ')' : '')
    if (!f || typeof f !== 'object') { errs.push(w + ': not an object'); return { dir: 0, size: 0 } }
    if (!isNum(f.dir)) errs.push(w + ': dir must be a number of degrees')
    if (!isNum(f.size) || f.size <= 0) errs.push(w + ': size must be a positive number')
    if (!f.label) errs.push(w + ': needs a label')
    checkLabel(w, f.label, errs)
    if (f.label && NOT_FORCES.some(r => r.test(f.label))) errs.push(w + ': "' + f.label + '" is not a force and does not belong on a free-body diagram')
    if (f.parts !== undefined && f.parts !== true && !(Array.isArray(f.parts) && f.parts.length === 2)) errs.push(w + ': parts is true or two labels')
    if (Array.isArray(f.parts)) f.parts.forEach(p => checkLabel(w + ' part', p, errs))
    return { dir: +f.dir || 0, size: +f.size || 0 }
  })
}
function checkFigure(where, f, errs) {
  if (!f || typeof f !== 'object') { errs.push(where + ': not an object'); return }
  if (!f.alt || typeof f.alt !== 'string' || f.alt.length < 20) errs.push(where + ': needs an alt text describing the drawing for screen readers (20+ characters)')
  if (f.caption !== undefined) checkLabel(where + ' caption', f.caption.replace(/<\/?(p|br)\s*\/?>/g, ''), errs)
  if (f.type === 'fbd') {
    if (f.body && !['dot', 'box', 'ball', 'cart'].includes(f.body)) errs.push(where + ': body is dot, box, ball or cart')
    if (f.tilt !== undefined && !isNum(f.tilt)) errs.push(where + ': tilt must be a number')
    const fs2 = checkForces(where, f.forces, errs)
    if (fs2.length) checkNet(where, fs2, f.accel, errs)
    if (f.name) checkLabel(where + ' name', f.name, errs)
  } else if (f.type === 'scene') {
    if (!Array.isArray(f.items) || !f.items.length) { errs.push(where + ': scene needs items'); return }
    const ids = {}
    f.items.forEach((it, i) => {
      const w = where + ' item ' + (i + 1) + ' (' + (it && it.k) + ')'
      if (!it || !KINDS.includes(it.k)) { errs.push(w + ': unknown kind; use one of ' + KINDS.join(', ')); return }
      ;['x', 'y', 'w', 'h', 'r', 'x1', 'x2', 'y1', 'y2', 'angle', 'dir', 'len', 'at', 'ground', 'from', 'to', 'rot', 'size', 'long', 'axis', 'hang'].forEach(k => {
        if (it[k] === undefined) return
        if (k === 'from' || k === 'to') { if (!(Array.isArray(it[k]) && it[k].length === 2 && it[k].every(isNum)) && !((it.k === 'angle' || it.k === 'circle' || it.k === 'turn') && isNum(it[k])) && !(it.k === 'forces' && k === 'from' && (it[k] === 'edge' || it[k] === 'center'))) errs.push(w + ': ' + k + ' must be [x, y]') }
        else if (!isNum(it[k])) errs.push(w + ': ' + k + ' must be a number')
      })
      if (it.pts !== undefined && !(Array.isArray(it.pts) && it.pts.every(p => Array.isArray(p) && p.length === 2 && p.every(isNum)))) errs.push(w + ': pts must be [[x, y], ...]')
      ;['label', 'text'].forEach(k => checkLabel(w, it[k], errs))
      if (it.labels) it.labels.forEach(l => checkLabel(w, l, errs))
      if (it.on !== undefined && it.k !== 'forces' && !ids[it.on]) errs.push(w + ': on names "' + it.on + '", which is not an incline drawn earlier')
      if (it.k === 'incline' && !isNum(it.angle)) errs.push(w + ': incline needs angle')
      if (it.k === 'forces') {
        if (!ids[it.on]) errs.push(w + ': on names "' + it.on + '", which is not an object drawn earlier')
        const fl = checkForces(w, it.list, errs)
        if (fl.length) checkNet(w, fl, it.accel, errs)
      }
      if (it.k === 'arrow' && !['force', 'vel', 'velocity', 'acc', 'acceleration', 'mute'].includes(it.kind)) errs.push(w + ': arrow kind is force, vel, acc or mute')
      if (it.k === 'turn' && it.kind !== undefined && !['force', 'vel', 'velocity', 'acc', 'acceleration', 'mute'].includes(it.kind)) errs.push(w + ': turn kind is force, vel, acc or mute')
      if (it.k === 'turn' && (!isNum(it.from) || !isNum(it.to) || Math.abs(it.to - it.from) < 30)) errs.push(w + ': turn needs from and to (degrees) at least 30° apart')
      if ((it.k === 'poly') && !(Array.isArray(it.pts) && it.pts.length >= 3)) errs.push(w + ': poly needs 3 or more pts')
      if (it.k === 'poly' && it.fill !== undefined && !['ramp', 'obj', 'fluid', 'none'].includes(it.fill)) errs.push(w + ': poly fill is ramp, obj, fluid or none')
      if (it.id) ids[it.id] = it.k
    })
  } else if (f.type === 'bars') {
    if (!Array.isArray(f.groups) || !f.groups.length) { errs.push(where + ': bars needs groups'); return }
    f.groups.forEach((gr, i) => {
      const w = where + ' group ' + (i + 1)
      if (!gr || !Array.isArray(gr.bars) || !gr.bars.length) { errs.push(w + ': needs bars'); return }
      checkLabel(w + ' title', gr.title, errs)
      gr.bars.forEach((b, j) => { if (!b || !isNum(b.value)) errs.push(w + ' bar ' + (j + 1) + ': value must be a number'); if (!b || !b.label) errs.push(w + ' bar ' + (j + 1) + ': needs a label'); else checkLabel(w + ' bar ' + (j + 1), b.label, errs) })
    })
    if (f.blocks) f.groups.forEach((gr, i) => (gr.bars || []).forEach((b, j) => { if (b && isNum(b.value) && Math.abs(b.value - Math.round(b.value)) > 1e-9) errs.push(where + ' group ' + (i + 1) + ' bar ' + (j + 1) + ': with blocks: true each value is a whole number of blocks') }))
  } else if (f.type === 'svg' || f.type === 'xy' || f.type === 'table') {
    // older figure types: drawn by fig.js, checked by the browser pass
  } else errs.push(where + ': type must be fbd, scene, bars, xy or table')
}

function load(arg) {
  const out = {}
  if (arg.bank) {
    const mcq = JSON.parse(fs.readFileSync(path.join(arg.bank, 'data/mcq.json')))
    mcq.forEach(q => { if (q.explainFigures) out[q.id] = q.explainFigures })
    const frq = JSON.parse(fs.readFileSync(path.join(arg.bank, 'data/frq.json')))
    frq.forEach(f => f.parts.forEach(p => { if (p.modelFigures) out[f.id + ' ' + p.label] = p.modelFigures.filter(x => x.type === 'fbd' || x.type === 'scene') }))
    return out
  }
  const d = JSON.parse(fs.readFileSync(arg.file))
  Object.keys(d).forEach(k => { const v = d[k]; out[k] = Array.isArray(v) ? v : v && v.explainFigures ? v.explainFigures : [] })
  return out
}
function run(arg) {
  const figs = load(arg), report = {}
  Object.keys(figs).forEach(id => {
    const errs = []
    if (!Array.isArray(figs[id])) errs.push('figures must be a list')
    else figs[id].forEach((f, i) => checkFigure(id + ' figure ' + (i + 1), f, errs))
    if (errs.length) report[id] = errs
  })
  return { checked: Object.keys(figs).length, problems: report }
}
module.exports = { run, checkFigure }
if (require.main === module) {
  const a = process.argv.slice(2), res = a[0] === '--bank' ? run({ bank: a[1] }) : a.map(f => run({ file: f })).reduce((x, y) => ({ checked: x.checked + y.checked, problems: Object.assign(x.problems, y.problems) }), { checked: 0, problems: {} })
  const bad = Object.keys(res.problems)
  bad.forEach(id => res.problems[id].forEach(e => console.log('PROBLEM ' + e)))
  console.log(res.checked + ' questions checked, ' + bad.length + ' with problems')
  process.exit(bad.length ? 1 : 0)
}
