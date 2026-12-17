#!/usr/bin/env node
// Folds the per-unit content files into the files the app loads:
//   data/guide/u<N>.json      -> data/guide.json        (study-guide sections, one per unit)
//   data/notes-u<N>.json      -> data/notes.json        (review cards; a card replaces the one for the same topic)
//   data/formulas-u<N>.json   -> formulas.js            (the block between the UNITS 3-8 markers is rewritten)
// and writes data/lessons/index.json through tools/check-lessons.js.
// Usage: node tools/build-content.js APPDIR [--approved 1.1,1.2,...]   (--approved: lessons to list; default all that pass)
'use strict'
const fs = require('fs'), path = require('path'), cp = require('child_process')
const args = process.argv.slice(2), app = args[0]
if (!app) { console.error('usage: node tools/build-content.js APPDIR [--approved LIST]'); process.exit(2) }
const ai = args.indexOf('--approved'), approved = ai > 0 ? args[ai + 1] : null
const D = p => path.join(app, p)
const read = p => JSON.parse(fs.readFileSync(D(p), 'utf8'))
const topics = read('data/topics.json').topics, topicIds = new Set(topics.map(t => t.id))
const problems = []
const TAGS = /<\/?([a-zA-Z]+)[^>]*>/g, INLINE = { i: 1, b: 1, sub: 1, sup: 1, em: 1, strong: 1, br: 1, p: 1 }
function markup(where, s) {
  if (typeof s !== 'string' || !s.trim()) { problems.push(where + ': empty'); return }
  let m; TAGS.lastIndex = 0
  while ((m = TAGS.exec(s))) if (!INLINE[m[1].toLowerCase()]) problems.push(where + ': <' + m[1] + '> not allowed')
  const t = s.replace(/<[^>]+>/g, '')
  if (/\*\*|\\frac|\$|\^[0-9-]|\b[a-zA-Z]_[a-zA-Z0-9]/.test(t)) problems.push(where + ': Markdown, LaTeX, ^ or _')
}

// ---------- study guide ----------
const gdir = D('data/guide')
const guides = fs.existsSync(gdir) ? fs.readdirSync(gdir).filter(f => /^u\d\.json$/.test(f)).sort().map(f => {
  const g = JSON.parse(fs.readFileSync(path.join(gdir, f), 'utf8'))
  const w = 'guide ' + f
  if (!g.unit || !g.title || !Array.isArray(g.topics)) problems.push(w + ': needs unit, title, topics')
  if (g.overview) markup(w + ' overview', g.overview)
  ;(g.topics || []).forEach((t, i) => { if (!topicIds.has(t.id)) problems.push(w + ' topic ' + (i + 1) + ': unknown id ' + t.id); (t.points || []).forEach((p, j) => markup(w + ' ' + t.id + ' point ' + (j + 1), p)) })
  ;(g.examTypes || []).forEach((p, j) => markup(w + ' examType ' + (j + 1), p))
  ;(g.traps || []).forEach((p, j) => markup(w + ' trap ' + (j + 1), p))
  return g
}) : []
fs.writeFileSync(D('data/guide.json'), JSON.stringify({ units: guides }) + '\n')
console.log('guide.json: units ' + guides.map(g => g.unit).join(', '))

// ---------- review cards ----------
const notes = read('data/notes.json'), byTopic = {}
notes.forEach(n => { byTopic[n.topic] = n })
let added = 0
fs.readdirSync(D('data')).filter(f => /^notes-u\d\.json$/.test(f)).sort().forEach(f => {
  read('data/' + f).forEach(n => {
    const w = f + ' ' + n.topic
    if (!topicIds.has(n.topic)) { problems.push(w + ': unknown topic'); return }
    if (!n.summary || !Array.isArray(n.mustKnow) || !Array.isArray(n.formulas) || !Array.isArray(n.traps)) problems.push(w + ': needs summary, mustKnow, formulas, traps')
    markup(w + ' summary', n.summary); (n.mustKnow || []).concat(n.formulas || [], n.traps || []).forEach((x, i) => markup(w + ' item ' + (i + 1), x)); if (n.tip) markup(w + ' tip', n.tip)
    n.unit = +n.topic.split('.')[0]
    byTopic[n.topic] = n; added++
  })
})
const order = topics.map(t => t.id)
const merged = Object.keys(byTopic).sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(k => byTopic[k])
fs.writeFileSync(D('data/notes.json'), JSON.stringify(merged, null, 1) + '\n')
console.log('notes.json: ' + merged.length + ' cards (' + added + ' from per-unit files)')

// ---------- formulas ----------
const START = '    // ---------- Units 3–8 (from data/formulas-u*.json, written by tools/build-content.js) ----------', END = '    // ---------- end of Units 3–8 ----------'
const fjs = fs.readFileSync(D('formulas.js'), 'utf8')
const entries = []
fs.readdirSync(D('data')).filter(f => /^formulas-u\d\.json$/.test(f)).sort().forEach(f => {
  read('data/' + f).forEach((x, i) => {
    const w = f + ' ' + (i + 1) + ' ' + (x.name || '')
    if (!topicIds.has(x.t)) problems.push(w + ': unknown topic ' + x.t)
    if (typeof x.sheet !== 'boolean') problems.push(w + ': sheet must be true or false')
    ;['name', 'f', 'sym', 'use', 'trap'].forEach(k => { if (typeof x[k] !== 'string' || !x[k].trim()) problems.push(w + ': needs ' + k); else if (k !== 'name') markup(w + ' ' + k, x[k]) })
    entries.push({ t: x.t, name: x.name, sheet: x.sheet, f: x.f, sym: x.sym, use: x.use, trap: x.trap })
  })
})
const block = START + '\n' + entries.map(e => '    ' + JSON.stringify(e) + ',').join('\n') + (entries.length ? '\n' : '') + END
let out
if (fjs.includes(START)) out = fjs.slice(0, fjs.indexOf(START)) + block + fjs.slice(fjs.indexOf(END) + END.length)
else {
  const close = fjs.indexOf('\n  ]\n  var GENERAL')
  if (close < 0) { console.error('formulas.js: cannot find the end of LIST'); process.exit(1) }
  // the last Unit 2 entry needs a comma before the new block
  const before = fjs.slice(0, close).replace(/\}\s*$/, m => m.replace('}', '},'))
  out = before + '\n' + block + fjs.slice(close)
}
fs.writeFileSync(D('formulas.js'), out)
console.log('formulas.js: ' + entries.length + ' entries for Units 3–8')

// ---------- lessons index ----------
const cl = path.join(__dirname, 'check-lessons.js')
const r = cp.spawnSync(process.execPath, [cl, app, '--quiet'].concat(approved ? ['--approved', approved] : []), { encoding: 'utf8' })
process.stdout.write(r.stdout.split('\n').filter(l => /^PROBLEM|checked/.test(l)).join('\n') + '\n')
const idx = read('data/lessons/index.json').lessons
console.log('lessons/index.json: ' + idx.length + ' lessons listed (' + idx.map(l => l.topic).join(' ') + ')')

problems.forEach(p => console.log('PROBLEM ' + p))
process.exit(problems.length ? 1 : 0)
