#!/usr/bin/env node
// Checks a file of new multiple-choice questions (a JSON array in the format of data/mcq.json) before it joins the
// bank, and makes the "blind" copy a checker solves without seeing the key.
// Usage: node tools/check-questions.js APPDIR FILE.json [--blind OUT.json] [--figures OUT.json]
//   --blind OUT.json     write the questions with only id, topic, stem, figures, choices, multi and set (no answers)
//   --figures OUT.json   write { "<id>": [explainFigures + figures] } for tools/check-diagrams.js and the browser check
'use strict'
const fs = require('fs'), path = require('path')
const args = process.argv.slice(2)
const flag = n => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v }
const blindOut = flag('--blind'), figOut = flag('--figures')
const [app, file] = args
if (!app || !file) { console.error('usage: node tools/check-questions.js APPDIR FILE.json [--blind OUT.json] [--figures OUT.json]'); process.exit(2) }
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'))
const topics = read(path.join(app, 'data/topics.json')).topics, byId = {}
topics.forEach(t => { byId[t.id] = t })
const bank = read(path.join(app, 'data/mcq.json')), bankIds = new Set(bank.map(q => q.id))
let checkFigure = null
for (const p of [path.join(__dirname, 'check-diagrams.js'), path.join(__dirname, '../../conv/dgcheck.js')]) if (fs.existsSync(p)) { checkFigure = require(p).checkFigure; break }
const SKILLS = ['concept', 'graph', 'vector', 'forces', 'setup', 'scale', 'calc']
const OK = { p: 1, br: 1, sub: 1, sup: 1, i: 1, b: 1, em: 1, strong: 1, ul: 1, ol: 1, li: 1 }
const FIG = ['fbd', 'scene', 'bars', 'xy', 'table']
let qs
try { qs = read(file) } catch (e) { console.log('PROBLEM not valid JSON: ' + e.message); process.exit(1) }
if (!Array.isArray(qs)) { console.log('PROBLEM the file must hold a JSON array of questions'); process.exit(1) }
const errs = [], seen = new Set()
function markup(w, s) {
  if (typeof s !== 'string' || !s.trim()) { errs.push(w + ': must be non-empty text'); return }
  const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g; let m
  while ((m = re.exec(s))) if (!OK[m[1].toLowerCase()]) errs.push(w + ': <' + m[1] + '> is not allowed')
  const t = s.replace(/<[^>]*>/g, ' ')
  if (/\*\*|`|\\frac|\\cdot|\$[^$]+\$/.test(t)) errs.push(w + ': Markdown or LaTeX')
  if (/[A-Za-z0-9)]\^[-−0-9(A-Za-z]/.test(t)) errs.push(w + ': write powers with <sup>')
  if (/\b[A-Za-z]_[A-Za-z0-9{]/.test(t)) errs.push(w + ': write subscripts with <sub>')
  if (/(^|[\s(=,])-\d/.test(t)) errs.push(w + ': write minus signs as − (U+2212)')
}
function figs(w, list) {
  if (!Array.isArray(list)) { errs.push(w + ': must be a list'); return }
  list.forEach((f, i) => {
    const fw = w + ' ' + (i + 1)
    if (!f || !FIG.includes(f.type)) { errs.push(fw + ': type must be ' + FIG.join(', ')); return }
    if (!f.alt || f.alt.length < 20) errs.push(fw + ': needs an alt text (20+ characters)')
    if (f.type === 'xy' && (!Array.isArray(f.series) || !f.series.every(s => Array.isArray(s.pts) && s.pts.length >= 2))) errs.push(fw + ': xy needs series with pts')
    if (f.type === 'table' && !Array.isArray(f.rows)) errs.push(fw + ': table needs rows')
    if (checkFigure && !['xy', 'table'].includes(f.type)) checkFigure(fw, f, errs)
  })
}
const pos = {}
qs.forEach((q, n) => {
  const w = 'question ' + (n + 1) + (q && q.id ? ' (' + q.id + ')' : '')
  if (!q || typeof q !== 'object') { errs.push(w + ': not an object'); return }
  if (!/^[a-z][a-z0-9]{1,11}$/.test(q.id || '')) errs.push(w + ': id must be short lowercase letters and digits')
  if (seen.has(q.id)) errs.push(w + ': id used twice in this file'); seen.add(q.id)
  if (bankIds.has(q.id)) errs.push(w + ': id already in data/mcq.json')
  const t = byId[q.topic]
  if (!t) errs.push(w + ': unknown topic ' + q.topic); else if (q.unit !== t.unit) errs.push(w + ': unit must be ' + t.unit)
  if (!SKILLS.includes(q.skill)) errs.push(w + ': skill must be one of ' + SKILLS.join(', '))
  if (![1, 2, 3].includes(q.difficulty)) errs.push(w + ': difficulty is 1, 2 or 3')
  markup(w + ' stem', q.stem)
  if (!Array.isArray(q.choices) || q.choices.length < 3 || q.choices.length > 5) { errs.push(w + ': needs 3 to 5 choices'); return }
  q.choices.forEach((c, i) => markup(w + ' choice ' + (i + 1), c))
  const plainC = q.choices.map(c => c.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().toLowerCase())
  if (new Set(plainC).size !== plainC.length) errs.push(w + ': two choices are the same')
  if (q.multi) { if (!Array.isArray(q.answer) || !q.answer.length || q.answer.some(a => !Number.isInteger(a) || a < 0 || a >= q.choices.length)) errs.push(w + ': a select-all answer is a list of choice positions') }
  else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) errs.push(w + ': answer must be the position (from 0) of the right choice')
  else pos[q.answer] = (pos[q.answer] || 0) + 1
  if (!Array.isArray(q.rationales) || q.rationales.length !== q.choices.length) errs.push(w + ': one rationale per choice')
  else q.rationales.forEach((r, i) => markup(w + ' rationale ' + (i + 1), r))
  ;['why', 'solution', 'takeaway'].forEach(k => markup(w + ' ' + k, q[k]))
  if (q.takeaway && q.takeaway.replace(/<[^>]*>/g, '').split(/\s+/).length > 34) errs.push(w + ': takeaway is longer than about 28 words')
  // The app mixes the choices the next time a question comes up, so the text may not name a choice by its place.
  if (!q.ordered) ['why', 'solution', 'takeaway'].map(k => [k, q[k]]).concat((q.rationales || []).map((r, i) => ['rationale ' + (i + 1), r])).forEach(([k, s]) => {
    const m = String(s || '').replace(/<[^>]*>/g, ' ').match(/\b(first|second|third|fourth|last)( two| three)? (choices?|options?|answers?)\b|\b(choices?|options?) [A-D1-4]\b/i)
    if (m) errs.push(w + ' ' + k + ': “' + m[0] + '” depends on the order of the choices, which the app mixes; say what the choice claims, or set ordered: true')
  })
  if (q.figures) figs(w + ' figure', q.figures)
  if (!q.explainFigures || !q.explainFigures.length) errs.push(w + ': needs explainFigures (Picture it)')
  else figs(w + ' explain figure', q.explainFigures)
  if (q.solution && !/<ol>/.test(q.solution)) errs.push(w + ': solution should be an ordered list (<ol><li>…)')
})
const n = qs.length, diff = [1, 2, 3].map(d => qs.filter(q => q.difficulty === d).length)
const byTopic = {}; qs.forEach(q => { byTopic[q.topic] = (byTopic[q.topic] || 0) + 1 })
errs.forEach(e => console.log('PROBLEM ' + e))
console.log(n + ' questions; topics ' + JSON.stringify(byTopic) + '; difficulty 1/2/3: ' + diff.join('/') + '; answer positions ' + JSON.stringify(pos) + '; ' + errs.length + ' problems')
if (blindOut) fs.writeFileSync(blindOut, JSON.stringify(qs.map(q => ({ id: q.id, topic: q.topic, stem: q.stem, figures: q.figures, choices: q.choices, multi: q.multi || undefined })), null, 1))
if (figOut) { const o = {}; qs.forEach(q => { o[q.id] = (q.explainFigures || []).concat(q.figures || []) }); fs.writeFileSync(figOut, JSON.stringify(o)) }
process.exit(errs.length ? 1 : 0)
