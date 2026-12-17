#!/usr/bin/env node
// Checks the Learn tab's lessons (data/lessons/<topic>.json, format in docs/LESSONS_GUIDE.md) and writes
// data/lessons/index.json, the list the tab reads.
// Usage: node tools/check-lessons.js APPDIR [TOPIC ...] [--figures OUT.json] [--no-index] [--quiet]
//   APPDIR   the app folder (holds data/topics.json and data/lessons/)
//   TOPIC    check only these lessons (the index is then not written)
//   --figures OUT.json   also save every figure of the checked lessons as { "<topic> <where>": [figure, ...] },
//                        the input of tools/check-diagrams.js and tools/browser-check-diagrams.js
//   --approved 1.1,1.2   list only these lessons in the index (lessons still being written or reviewed stay out)
// Exit code 1 when any lesson has a problem.
'use strict'
const fs = require('fs'), path = require('path')

const args = process.argv.slice(2)
const flag = n => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v }
const figOut = flag('--figures'), approvedArg = flag('--approved')
const approved = approvedArg ? approvedArg.split(',').filter(Boolean) : null
const noIndex = args.includes('--no-index'), quiet = args.includes('--quiet')
const pos = args.filter(a => !a.startsWith('--'))
const app = pos[0]
if (!app) { console.error('usage: node tools/check-lessons.js APPDIR [TOPIC ...] [--figures OUT.json]'); process.exit(2) }
const only = pos.slice(1)

let checkFigure = null
for (const p of [path.join(__dirname, 'check-diagrams.js'), path.join(__dirname, '../../conv/dgcheck.js')]) {
  if (fs.existsSync(p)) { checkFigure = require(p).checkFigure; break }
}

const BLOCK = { p: 1, br: 1, ul: 1, ol: 1, li: 1, i: 1, b: 1, em: 1, strong: 1, sub: 1, sup: 1 }
const INLINE = { i: 1, b: 1, em: 1, strong: 1, sub: 1, sup: 1, br: 1 }
const KINDS = ['text', 'figures', 'key', 'equation', 'example', 'check', 'trap', 'detail', 'exam', 'lab']
const FIGTYPES = ['fbd', 'scene', 'bars', 'xy', 'table']
const MIN = { sections: 5, maxSections: 10, examples: 3, checks: 4, figures: 4, traps: 2, details: 2, exams: 1, words: 2500, maxWords: 7000, vocab: 5, maxVocab: 18, summary: 6, maxSummary: 14, goals: 3 }

const topicsDoc = JSON.parse(fs.readFileSync(path.join(app, 'data/topics.json'), 'utf8'))
const topics = topicsDoc.topics, byId = {}
topics.forEach((t, i) => { byId[t.id] = Object.assign({ order: i }, t) })
const dir = path.join(app, 'data/lessons')

function plain(s) { return String(s).replace(/<[^>]*>/g, ' ').replace(/&(lt|gt|amp|nbsp);/g, ' ') }
function words(s) { const t = plain(s).trim(); return t ? t.split(/\s+/).length : 0 }

/** Markup rules for one rich-text field. */
function markup(where, s, inline, errs) {
  if (typeof s !== 'string' || !s.trim()) { errs.push(where + ': must be non-empty text'); return }
  const ok = inline ? INLINE : BLOCK, re = /<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, stack = []
  let m
  while ((m = re.exec(s))) {
    const n = m[1].toLowerCase()
    if (!ok[n]) { errs.push(where + ': <' + n + '> is not allowed here (' + (inline ? 'inline fields take <i> <b> <sub> <sup>' : 'allowed: p br ul ol li i b em strong sub sup') + ')'); continue }
    if (m[2].trim() && m[2].trim() !== '/') errs.push(where + ': <' + n + '> must not have attributes')
    if (n === 'br') continue
    if (m[0][1] === '/') {
      if (stack[stack.length - 1] === n) stack.pop()
      else errs.push(where + ': </' + n + '> does not close the open <' + (stack[stack.length - 1] || 'nothing') + '>')
    } else stack.push(n)
  }
  if (stack.length) errs.push(where + ': unclosed <' + stack.join('>, <') + '>')
  const t = plain(s)
  if (/\*\*|(^|\s)#{1,6}\s|`/.test(t)) errs.push(where + ': looks like Markdown (**, #, backticks)')
  if (/\\(frac|cdot|times|sqrt|theta|omega|tau|alpha|Delta|rho|pi|mu)|\$[^$]+\$/.test(t)) errs.push(where + ': looks like LaTeX')
  if (/[A-Za-z0-9)]\^[-−0-9({A-Za-z]/.test(t)) errs.push(where + ': write powers with <sup>, not ^')
  if (/\b[A-Za-z]_[A-Za-z0-9{]/.test(t)) errs.push(where + ': write subscripts with <sub>, not _')
  if (/(^|[\s(=,])-\d/.test(t)) errs.push(where + ': write minus signs as − (U+2212), not a hyphen')
  if (/<\s*[^a-zA-Z/]/.test(s.replace(/<\/?[a-zA-Z][^>]*>/g, ''))) errs.push(where + ': a bare "<" (write "less than" or &lt;)')
}

function lessonCheck(file, topicId) {
  const errs = [], warns = [], figs = {}
  let L
  try { L = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { return { errs: ['not valid JSON: ' + e.message], warns, figs, L: null } }
  const t = byId[topicId]
  if (!t) errs.push('no topic ' + topicId + ' in data/topics.json')
  if (L.topic !== topicId) errs.push('topic is "' + L.topic + '" but the file is ' + topicId + '.json')
  if (t && L.unit !== t.unit) errs.push('unit must be ' + (t && t.unit))
  if (!L.title || typeof L.title !== 'string') errs.push('needs a title'); else markup('title', L.title, true, errs)
  if (!(L.minutes >= 5 && L.minutes <= 90)) errs.push('minutes must be a number from 5 to 90')
  markup('intro', L.intro, false, errs)
  let wc = words(L.intro || '')
  if (!Array.isArray(L.goals) || L.goals.length < MIN.goals) errs.push('needs at least ' + MIN.goals + ' goals')
  else L.goals.forEach((g, i) => markup('goal ' + (i + 1), g, true, errs))
  if (!Array.isArray(L.before)) errs.push('before must be a list of topic ids (may be empty)')
  else L.before.forEach(b => { if (!byId[b]) errs.push('before: unknown topic ' + b); else if (t && byId[b].order >= t.order) errs.push('before: ' + b + ' is not an earlier topic') })
  const n = { examples: 0, checks: 0, figures: 0, traps: 0, details: 0, exams: 0, labs: 0, keys: 0 }
  const addFigs = (where, list) => {
    if (!Array.isArray(list) || !list.length) { errs.push(where + ': figures must be a non-empty list'); return }
    if (list.length > 3) warns.push(where + ': more than 3 figures in one place')
    list.forEach((f, i) => {
      const w = where + ' figure ' + (i + 1)
      if (!f || !FIGTYPES.includes(f.type)) { errs.push(w + ': type must be ' + FIGTYPES.join(', ')); return }
      if (f.type === 'xy') {
        if (!Array.isArray(f.series) || !f.series.length) errs.push(w + ': xy needs series')
        else f.series.forEach((s, j) => { if (!Array.isArray(s.pts) || s.pts.length < 2 || s.pts.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(v => typeof v === 'number' && isFinite(v)))) errs.push(w + ' series ' + (j + 1) + ': pts must be [[x, y], ...] numbers, 2 or more'); if (s.mode && !/^(line|curve|points|points line|line points|points curve|curve points)$/.test(s.mode)) errs.push(w + ' series ' + (j + 1) + ': mode is line, curve, points or "points line"') })
        if (!f.alt || f.alt.length < 20) errs.push(w + ': needs an alt text (20+ characters)')
        ;['xLabel', 'yLabel'].forEach(k => { if (!f[k]) warns.push(w + ': no ' + k) })
        ;(f.marks || []).forEach((m, j) => { if (typeof m.x !== 'number' || typeof m.y !== 'number' || !m.text) errs.push(w + ' mark ' + (j + 1) + ': needs x, y, text') })
      } else if (f.type === 'table') {
        if (!Array.isArray(f.rows) || !f.rows.length) errs.push(w + ': table needs rows')
        if (!f.alt || f.alt.length < 20) errs.push(w + ': needs an alt text (20+ characters)')
        ;(f.headers || []).forEach((h, j) => markup(w + ' header ' + (j + 1), String(h), true, errs))
        ;(f.rows || []).forEach((r, j) => { if (!Array.isArray(r)) errs.push(w + ' row ' + (j + 1) + ': must be a list'); else if (f.headers && r.length !== f.headers.length) errs.push(w + ' row ' + (j + 1) + ': ' + r.length + ' cells but ' + f.headers.length + ' headers') })
      } else if (checkFigure) checkFigure(w, f, errs)
      if (f.caption) markup(w + ' caption', f.caption, true, errs)
      n.figures++
    })
    figs[topicId + ' ' + where] = list
  }
  if (!Array.isArray(L.sections) || L.sections.length < MIN.sections || L.sections.length > MIN.maxSections) errs.push('needs ' + MIN.sections + '–' + MIN.maxSections + ' sections (has ' + (L.sections ? L.sections.length : 0) + ')')
  ;(L.sections || []).forEach((s, si) => {
    const sw = 'section ' + (si + 1)
    if (!s || !s.title) errs.push(sw + ': needs a title'); else markup(sw + ' title', s.title, true, errs)
    wc += words(s && s.title || '')
    if (!Array.isArray(s.blocks) || !s.blocks.length) { errs.push(sw + ': needs blocks'); return }
    s.blocks.forEach((b, bi) => {
      const w = sw + ' block ' + (bi + 1) + (b && b.kind ? ' (' + b.kind + ')' : '')
      if (!b || !KINDS.includes(b.kind)) { errs.push(w + ': kind must be ' + KINDS.join(', ')); return }
      if (b.title !== undefined) { markup(w + ' title', b.title, true, errs); wc += words(b.title) }
      switch (b.kind) {
        case 'text': case 'key': case 'trap': case 'detail': case 'exam': case 'lab':
          markup(w, b.html, false, errs); wc += words(b.html || '')
          if (b.kind === 'trap') n.traps++; if (b.kind === 'detail') n.details++; if (b.kind === 'exam') n.exams++; if (b.kind === 'lab') n.labs++; if (b.kind === 'key') n.keys++
          break
        case 'figures': addFigs(w, b.figures); break
        case 'equation':
          if (!Array.isArray(b.items) || !b.items.length) { errs.push(w + ': needs items'); break }
          b.items.forEach((it, k) => {
            markup(w + ' item ' + (k + 1) + ' eq', it.eq, true, errs); markup(w + ' item ' + (k + 1) + ' say', it.say, false, errs)
            if (typeof it.sheet !== 'boolean') errs.push(w + ' item ' + (k + 1) + ': sheet must be true or false')
            wc += words(it.eq || '') + words(it.say || '')
          })
          break
        case 'example':
          n.examples++
          if (!b.title) errs.push(w + ': needs a title')
          markup(w + ' problem', b.problem, false, errs); wc += words(b.problem || '')
          if (!Array.isArray(b.steps) || b.steps.length < 2) errs.push(w + ': needs 2 or more steps')
          else b.steps.forEach((st, k) => { markup(w + ' step ' + (k + 1), st, false, errs); wc += words(st) })
          markup(w + ' answer', b.answer, false, errs); wc += words(b.answer || '')
          if (b.figures) addFigs(w, b.figures)
          break
        case 'check':
          n.checks++
          markup(w + ' q', b.q, false, errs); wc += words(b.q || '')
          if (!Array.isArray(b.choices) || b.choices.length < 3 || b.choices.length > 5) errs.push(w + ': needs 3–5 choices (4 is usual)')
          else {
            b.choices.forEach((c, k) => { markup(w + ' choice ' + (k + 1), c, true, errs); wc += words(c) })
            const seen = new Set(b.choices.map(c => plain(c).replace(/\s+/g, ' ').trim().toLowerCase()))
            if (seen.size !== b.choices.length) errs.push(w + ': two choices are the same')
            if (!Number.isInteger(b.answer) || b.answer < 0 || b.answer >= b.choices.length) errs.push(w + ': answer must be the index (from 0) of the right choice')
          }
          markup(w + ' explain', b.explain, false, errs); wc += words(b.explain || '')
          if (b.figures) addFigs(w, b.figures)
          break
      }
    })
  })
  if (!Array.isArray(L.summary) || L.summary.length < MIN.summary || L.summary.length > MIN.maxSummary) errs.push('summary needs ' + MIN.summary + '–' + MIN.maxSummary + ' bullets')
  else L.summary.forEach((x, i) => { markup('summary ' + (i + 1), x, true, errs); wc += words(x) })
  if (!Array.isArray(L.vocab) || L.vocab.length < MIN.vocab || L.vocab.length > MIN.maxVocab) errs.push('vocab needs ' + MIN.vocab + '–' + MIN.maxVocab + ' terms')
  else L.vocab.forEach((v, i) => { if (!v || !v.term || !v.def) errs.push('vocab ' + (i + 1) + ': needs term and def'); else { markup('vocab ' + (i + 1) + ' term', v.term, true, errs); markup('vocab ' + (i + 1) + ' def', v.def, true, errs); wc += words(v.def) } })
  const need = [['examples', 'worked examples'], ['checks', 'check questions'], ['figures', 'figures'], ['traps', 'trap blocks'], ['details', 'detail blocks'], ['exams', 'exam blocks']]
  need.forEach(([k, name]) => { if (n[k] < MIN[k]) errs.push('needs at least ' + MIN[k] + ' ' + name + ' (has ' + n[k] + ')') })
  if (wc < MIN.words) errs.push('too short: ' + wc + ' words (at least ' + MIN.words + ')')
  if (wc > MIN.maxWords) warns.push('long: ' + wc + ' words (aim for at most ' + MIN.maxWords + ')')
  // checks should not all sit in the last section
  const checkSecs = (L.sections || []).map((s, i) => (s.blocks || []).some(b => b && b.kind === 'check') ? i : -1).filter(i => i >= 0)
  if (checkSecs.length && new Set(checkSecs).size < 2) warns.push('all check questions are in one section: spread them through the lesson')
  // answers should not all be the same letter
  const ans = []; (L.sections || []).forEach(s => (s.blocks || []).forEach(b => { if (b && b.kind === 'check') ans.push(b.answer) }))
  if (ans.length >= 4 && new Set(ans).size === 1) warns.push('every check has the same answer position')
  return { errs, warns, figs, L, wc, n }
}

const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^\d+\.\d+\.json$/.test(f)) : []
const want = only.length ? only : files.map(f => f.replace(/\.json$/, ''))
let bad = 0
const allFigs = {}, index = []
want.forEach(id => {
  const file = path.join(dir, id + '.json')
  if (!fs.existsSync(file)) { console.log('PROBLEM ' + id + ': no file ' + file); bad++; return }
  const r = lessonCheck(file, id)
  Object.assign(allFigs, r.figs)
  r.errs.forEach(e => console.log('PROBLEM ' + id + ' ' + e))
  if (!quiet) r.warns.forEach(e => console.log('note ' + id + ' ' + e))
  if (r.errs.length) bad++
  else if (!quiet) console.log('ok ' + id + ': ' + r.wc + ' words, ' + r.L.sections.length + ' sections, ' + r.n.examples + ' examples, ' + r.n.checks + ' checks, ' + r.n.figures + ' figures')
  if (r.L && !r.errs.length && (!approved || approved.includes(id))) index.push({ topic: id, unit: r.L.unit, title: r.L.title, minutes: r.L.minutes, words: r.wc, sections: r.L.sections.map(s => s.title), checks: r.n.checks, examples: r.n.examples })
})
if (figOut) fs.writeFileSync(figOut, JSON.stringify(allFigs))
if (!only.length && !noIndex && fs.existsSync(dir)) {
  index.sort((a, b) => byId[a.topic].order - byId[b.topic].order)
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ lessons: index }) + '\n')
}
const missing = topics.filter(t => !files.includes(t.id + '.json')).map(t => t.id)
console.log(want.length + ' lessons checked, ' + bad + ' with problems' + (only.length ? '' : '; ' + (topics.length - missing.length) + ' of ' + topics.length + ' topics have a lesson' + (missing.length ? ' (missing: ' + missing.join(' ') + ')' : '')))
process.exit(bad ? 1 : 0)
