#!/usr/bin/env node
// Checks the Learn tab's lessons (data/lessons/<topic>.json, format in docs/LESSONS_GUIDE.md) and writes
// data/lessons/index.json, the list the tab reads.
// Usage: node tools/check-lessons.js APPDIR [TOPIC ...] [--figures OUT.json] [--no-index] [--quiet]
//   APPDIR   the app folder (holds data/topics.json and data/lessons/)
//   TOPIC    check only these lessons (the index is then not written)
//   --figures OUT.json   also save every figure of the checked lessons as { "<topic> <where>": [figure, ...] },
//                        the input of tools/check-diagrams.js and tools/browser-check-diagrams.js
//   --approved 1.1,1.2   list only these lessons in the index (lessons still being written or reviewed stay out)
// Lessons with "v": 2 must also have derivations, setups, a demonstration and Test yourself cards; every formula in a
// demonstration is compiled with expr.js and its graphs and figures are drawn at the start and at the slider ends.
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
const KINDS = ['text', 'figures', 'key', 'equation', 'example', 'check', 'trap', 'detail', 'exam', 'lab', 'derive', 'setups', 'demo']
const FIGTYPES = ['fbd', 'scene', 'bars', 'xy', 'table']
const MIN = { sections: 5, maxSections: 10, examples: 3, checks: 4, figures: 4, traps: 2, details: 2, exams: 1, words: 2500, maxWords: 7000, vocab: 5, maxVocab: 18, summary: 6, maxSummary: 14, goals: 3 }
// version 2 lessons teach from the ground up: where each equation comes from, how it gets set up, a demonstration to play with
const MIN2 = { maxSections: 12, maxWords: 11000, derives: 1, setups: 1, setupItems: 3, demos: 1, recall: 8, maxRecall: 16 }
// version 3 lessons are quick lessons: a short core (one idea, one picture, one short derivation at a time), with anything
// extra marked "more": true, which the page keeps closed under "Go deeper". Counts and limits are for the core.
const MIN3 = { sections: 3, maxSections: 6, words: 1200, aim: 2400, maxWords: 3000, maxMore: 6000, minutes: 25, intro: 90, text: 90, steps: 5, stepWords: 45, setupItems: 3, maxSetupItems: 6, maxGrade: 9, maxSentence: 17,
  min: { examples: 2, checks: 3, figures: 3, traps: 1, details: 1, exams: 1, derives: 1, setups: 1, demos: 1 }, max: { examples: 3, checks: 5, traps: 3, details: 2, exams: 1, derives: 5, setups: 2, demos: 2 },
  summary: [4, 8], vocab: [3, 10], recall: [6, 10], goals: [3, 5] }
let Expr = null
for (const p of [path.join(__dirname, '../expr.js'), path.join(__dirname, '../../phys/expr.js')]) { if (fs.existsSync(p)) { Expr = require(p); break } }
const RESERVED = new Set(['pi', 'e', 'if'].concat(Expr ? Expr.functions : []))

const topicsDoc = JSON.parse(fs.readFileSync(path.join(app, 'data/topics.json'), 'utf8'))
const topics = topicsDoc.topics, byId = {}
topics.forEach((t, i) => { byId[t.id] = Object.assign({ order: i }, t) })
const dir = path.join(app, 'data/lessons')

function plain(s) { return String(s).replace(/<[^>]*>/g, ' ').replace(/&(lt|gt|amp|nbsp);/g, ' ') }
function words(s) { const t = plain(s).trim(); return t ? t.split(/\s+/).length : 0 }

/** Reading level of plain teaching text: average sentence length and Flesch-Kincaid grade (equations and numbers left out). */
function reading(parts) {
  const txt = parts.map(s => String(s).replace(/<(sub|sup)>.*?<\/\1>/g, '').replace(/<\/(p|li)>|<br>/g, '. ').replace(/<[^>]*>/g, '')).join(' ')
  const sents = txt.split(/[.!?]+(?:\s|$)/).map(x => x.match(/[A-Za-z][A-Za-z'’-]+/g) || []).filter(x => x.length > 2), ws = [].concat(...sents)
  if (!ws.length) return null
  const syl = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); let k = (w.match(/[aeiouy]+/g) || []).length; if (/[^l]e$/.test(w) && k > 1) k--; return Math.max(1, k) }
  const per = ws.length / sents.length
  return { sentence: per, grade: 0.39 * per + 11.8 * ws.reduce((a, w) => a + syl(w), 0) / ws.length - 15.59 }
}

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
  const n = { examples: 0, checks: 0, figures: 0, traps: 0, details: 0, exams: 0, labs: 0, keys: 0, derives: 0, setups: 0, setupItems: 0, demos: 0 }
  const v3 = L.v === 3, v2 = L.v === 2 || v3
  if (L.v !== undefined && !v2) errs.push('v must be 3 (a quick lesson), 2 (or left out for a first-version lesson)')
  let wcMore = 0
  const teach = [L.intro || ''] // teaching text of the core, for the reading level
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
      else if (f.type === 'svg') errs.push(w + ': svg figures are not allowed')
      if (f.caption) markup(w + ' caption', f.caption, true, errs)
      n.figures++
    })
    figs[topicId + ' ' + where] = list
  }
  const maxSec = v3 ? MIN3.maxSections : v2 ? MIN2.maxSections : MIN.maxSections, minSec = v3 ? MIN3.sections : MIN.sections
  if (!Array.isArray(L.sections) || L.sections.length < minSec || L.sections.length > maxSec) errs.push('needs ' + minSec + '–' + maxSec + ' sections (has ' + (L.sections ? L.sections.length : 0) + ')')
  const opt = (where, v, inline) => { if (v !== undefined && v !== null) { markup(where, v, inline, errs); wc += words(v) } }
  ;(L.sections || []).forEach((s, si) => {
    const sw = 'section ' + (si + 1)
    if (!s || !s.title) errs.push(sw + ': needs a title'); else markup(sw + ' title', s.title, true, errs)
    wc += words(s && s.title || '')
    if (!Array.isArray(s.blocks) || !s.blocks.length) { errs.push(sw + ': needs blocks'); return }
    s.blocks.forEach((b, bi) => {
      const w = sw + ' block ' + (bi + 1) + (b && b.kind ? ' (' + b.kind + ')' : '')
      if (!b || !KINDS.includes(b.kind)) { errs.push(w + ': kind must be ' + KINDS.join(', ')); return }
      if (b.more !== undefined && (typeof b.more !== 'boolean' || !v3)) errs.push(w + ': more is true or left out, in version 3 lessons only')
      const wc0 = wc, n0 = Object.assign({}, n)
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
            if (it.beyond && (it.sheet || !b.more)) errs.push(w + ' item ' + (k + 1) + ': beyond is for optional results that are not on the sheet')
            if (it.work && (it.sheet || it.beyond)) errs.push(w + ' item ' + (k + 1) + ': work is for special cases that are not on the sheet')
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
          if (b.answerFigures) addFigs(w + ' answer', b.answerFigures)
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
        case 'derive':
          n.derives++
          if (b.title === undefined) errs.push(w + ': needs a title (for example "Where v = v0 + at comes from")')
          markup(w + ' start', b.start, false, errs); wc += words(b.start || '')
          if (!Array.isArray(b.steps) || b.steps.length < 2 || b.steps.length > 10) errs.push(w + ': needs 2–10 steps')
          else b.steps.forEach((st, k) => {
            const sw2 = w + ' step ' + (k + 1)
            if (!st || typeof st !== 'object') { errs.push(sw2 + ': must be { text, eq?, figures? }'); return }
            markup(sw2 + ' text', st.text, false, errs); wc += words(st.text || '')
            opt(sw2 + ' eq', st.eq, true)
            if (st.figures) addFigs(sw2, st.figures)
          })
          markup(w + ' result', b.result, true, errs); wc += words(b.result || '')
          if (typeof b.sheet !== 'boolean') errs.push(w + ': sheet must be true or false (is the result on the AP equation sheet in this form?)')
          if (b.beyond && (b.sheet || !b.more)) errs.push(w + ': beyond is for optional results that are not on the sheet')
          if (b.work && (b.sheet || b.beyond)) errs.push(w + ': work is for special cases that are not on the sheet')
          if (!Array.isArray(b.symbols) || !b.symbols.length) errs.push(w + ': symbols must list what each symbol in the result means')
          else b.symbols.forEach((x, k) => { if (!x || !x.sym || !x.means) errs.push(w + ' symbol ' + (k + 1) + ': needs sym and means'); else { markup(w + ' symbol ' + (k + 1) + ' sym', x.sym, true, errs); markup(w + ' symbol ' + (k + 1) + ' means', x.means, true, errs); if (x.unit !== undefined) markup(w + ' symbol ' + (k + 1) + ' unit', x.unit, true, errs); wc += words(x.means) } })
          markup(w + ' when', b.when, false, errs); wc += words(b.when || '')
          opt(w + ' sense', b.sense, false)
          break
        case 'setups':
          n.setups++
          opt(w + ' intro', b.intro, false)
          if (!Array.isArray(b.items) || b.items.length < 3 || b.items.length > 10) errs.push(w + ': needs 3–10 items')
          else b.items.forEach((it, k) => {
            const iw = w + ' item ' + (k + 1)
            if (!it || typeof it !== 'object') { errs.push(iw + ': must be { title, situation, setup, note? }'); return }
            n.setupItems++
            markup(iw + ' title', it.title, true, errs)
            markup(iw + ' situation', it.situation, false, errs); wc += words(it.situation || '')
            if (!Array.isArray(it.setup) || !it.setup.length) errs.push(iw + ': setup must be a list of equation lines')
            else it.setup.forEach((x, j) => { markup(iw + ' setup ' + (j + 1), x, true, errs); wc += words(x) })
            opt(iw + ' note', it.note, false)
            if (it.figures) addFigs(iw, it.figures)
          })
          break
        case 'demo':
          n.demos++
          if (b.title === undefined) errs.push(w + ': needs a title')
          opt(w + ' intro', b.intro, false)
          demoCheck(w, b)
          break
      }
      if (b.more) { wcMore += wc - wc0; wc = wc0; Object.assign(n, n0) } // extras do not count toward the core
      else if (v3) {
        if (b.kind === 'text' && words(b.html || '') > MIN3.text) errs.push(w + ': ' + words(b.html) + ' words in one text block (at most ' + MIN3.text + ': split it with a picture, or cut it)')
        if (b.kind === 'derive' && (b.steps || []).length > MIN3.steps) errs.push(w + ': ' + b.steps.length + ' steps (at most ' + MIN3.steps + ' in the core)')
        if (b.kind === 'derive') (b.steps || []).forEach((st, k) => { if (st && words(st.text || '') > MIN3.stepWords) warns.push(w + ' step ' + (k + 1) + ': ' + words(st.text) + ' words (aim for one short move, at most ' + MIN3.stepWords + ')') })
        if (b.kind === 'setups' && (b.items || []).length > MIN3.maxSetupItems) errs.push(w + ': ' + b.items.length + ' items (at most ' + MIN3.maxSetupItems + ' in the core)')
        ;[b.html, b.problem, b.explain, b.start, b.when].concat(b.steps ? b.steps.map(x => x && (x.text || x)) : [], (b.items || []).map(x => x && (x.note || x.say))).forEach(x => { if (typeof x === 'string') teach.push(x) })
      }
    })
  })
  function demoCheck(w, b) {
    if (!Expr) { warns.push(w + ': expr.js not found, formulas not checked'); return }
    const params = Array.isArray(b.params) ? b.params : [], vals = Array.isArray(b.values) ? b.values : []
    if (!params.length || params.length > 6) errs.push(w + ': needs 1–6 params (sliders)')
    const ids = new Set(), names = []
    const idOk = (x, kind) => {
      if (!x || typeof x.id !== 'string' || !/^[A-Za-z][A-Za-z0-9]*$/.test(x.id)) { errs.push(w + ' ' + kind + ': id must be letters and digits, starting with a letter'); return false }
      if (RESERVED.has(x.id)) { errs.push(w + ' ' + kind + ' ' + x.id + ': id is the name of a constant or function'); return false }
      if (ids.has(x.id)) { errs.push(w + ' ' + kind + ' ' + x.id + ': id used twice'); return false }
      ids.add(x.id); names.push(x.id); return true
    }
    const plainUnit = (where, u) => { if (u !== undefined && (typeof u !== 'string' || /[<>]/.test(u))) errs.push(where + ': unit is plain text (write m/s², not markup)') }
    params.forEach((p, k) => {
      const pw = w + ' param ' + (k + 1)
      if (!idOk(p, 'param ' + (k + 1))) return
      markup(pw + ' label', p.label, true, errs)
      if (p.sym !== undefined) markup(pw + ' sym', p.sym, true, errs)
      if (![p.min, p.max, p.value].every(v => typeof v === 'number' && isFinite(v)) || !(p.min < p.max)) errs.push(pw + ': min, max and value must be numbers with min below max')
      else if (p.value < p.min || p.value > p.max) errs.push(pw + ': value must be between min and max')
      if (p.step !== undefined && !(typeof p.step === 'number' && p.step > 0)) errs.push(pw + ': step must be a positive number')
      plainUnit(pw, p.unit)
    })
    const pnames = names.slice(), vf = []
    vals.forEach((v, k) => {
      const vw = w + ' value ' + (k + 1)
      if (!v || typeof v.expr !== 'string') { errs.push(vw + ': needs id, label and expr'); vf.push(null); return }
      const known = names.slice() // a value may use the params and the values above it
      if (!idOk(v, 'value ' + (k + 1))) { vf.push(null); return }
      if (!v.hide) markup(vw + ' label', v.label, true, errs)
      if (v.sym !== undefined) markup(vw + ' sym', v.sym, true, errs)
      if (v.digits !== undefined && !(Number.isInteger(v.digits) && v.digits >= 0 && v.digits <= 4)) errs.push(vw + ': digits is 0–4 (decimal places)')
      plainUnit(vw, v.unit)
      try { vf.push(Expr.compile(v.expr, known)) } catch (e) { errs.push(vw + ': ' + e.message + (names.indexOf(v.id) >= 0 ? '' : '') + ' (a value may use the sliders and the values listed above it)'); vf.push(null) }
    })
    const comp = (where, src, nm) => { try { return Expr.compile(String(src), nm) } catch (e) { errs.push(where + ': ' + e.message); return null } }
    const fillOk = (where, str) => { if (typeof str !== 'string') return; Expr.formulas(str).forEach(f => comp(where, f, names)) }
    const plots = Array.isArray(b.plots) ? b.plots : []
    const figsLive = Array.isArray(b.figures) ? b.figures : []
    if (!plots.length && !figsLive.length) errs.push(w + ': needs plots or figures that follow the sliders')
    if (plots.length > 3 || figsLive.length > 3) warns.push(w + ': more than 3 plots or figures')
    const P = plots.map((pl, k) => {
      const lw = w + ' plot ' + (k + 1)
      if (!pl || typeof pl !== 'object') { errs.push(lw + ': must be an object'); return null }
      if (!pl.alt || String(pl.alt).length < 20) errs.push(lw + ': needs an alt text (20+ characters, may use {formula} placeholders)')
      fillOk(lw + ' alt', pl.alt); fillOk(lw + ' caption', pl.caption)
      if (pl.caption) markup(lw + ' caption', String(pl.caption).replace(/\{[^{}]+\}/g, '0'), true, errs)
      ;['xLabel', 'yLabel'].forEach(q => { if (!pl[q]) warns.push(lw + ': no ' + q) })
      ;['x', 'y'].forEach(q => { const a = pl[q] || {}; ['min', 'max'].forEach(m => { if (a[m] === undefined) errs.push(lw + ': needs ' + q + '.' + m); else if (typeof a[m] === 'string') { if (a[m][0] !== '=') errs.push(lw + ' ' + q + '.' + m + ': a number, or "=formula"'); else comp(lw + ' ' + q + '.' + m, a[m].slice(1), names) } }) })
      if (!Array.isArray(pl.curves) || !pl.curves.length) { errs.push(lw + ': needs curves'); return null }
      const curves = pl.curves.map((c, j) => {
        const cw = lw + ' curve ' + (j + 1), nm = names.concat([c && c['var'] || 'x'])
        if (!c || c.y === undefined) { errs.push(cw + ': needs y (a formula in the sweep variable, "var", default x)'); return null }
        return { y: comp(cw + ' y', c.y, nm), x: c.x !== undefined ? comp(cw + ' x', c.x, nm) : null, v: c['var'] || 'x',
          from: c.from !== undefined ? comp(cw + ' from', c.from, names) : null, to: c.to !== undefined ? comp(cw + ' to', c.to, names) : null }
      })
      const pts = (pl.points || []).map((pt, j) => { const qw = lw + ' point ' + (j + 1); if (!pt || pt.x === undefined || pt.y === undefined) { errs.push(qw + ': needs x and y'); return null } if (pt.text) fillOk(qw + ' text', pt.text); return { x: comp(qw + ' x', pt.x, names), y: comp(qw + ' y', pt.y, names) } })
      return { pl, curves, pts }
    })
    figsLive.forEach((f, k) => Expr.formulas(f).forEach(x => comp(w + ' figure ' + (k + 1), x, names)))
    if (b.play !== undefined && (!b.play || !params.some(p => p.id === b.play.param) || !(b.play.seconds > 0))) errs.push(w + ': play must be { param: a slider id, seconds: a positive number }')
    if (b.notice !== undefined) { if (!Array.isArray(b.notice)) errs.push(w + ': notice must be a list'); else b.notice.forEach((x, k) => { markup(w + ' notice ' + (k + 1), x, false, errs); wc += words(x) }) }
    if (errs.some(e => e.indexOf(w) === 0)) return // formulas must compile before the settings are tried
    // try the start, every slider at each end, and all sliders at each end together
    const goodParams = params.filter(p => typeof p.min === 'number' && typeof p.max === 'number')
    const settings = [{ name: 'at the start', s: {} }], seenFig = new Set()
    goodParams.forEach(p => { settings.push({ name: p.id + ' = ' + p.min, s: { [p.id]: p.min } }); settings.push({ name: p.id + ' = ' + p.max, s: { [p.id]: p.max } }) })
    settings.push({ name: 'every slider at its lowest', s: Object.fromEntries(goodParams.map(p => [p.id, p.min])) }, { name: 'every slider at its highest', s: Object.fromEntries(goodParams.map(p => [p.id, p.max])) })
    settings.forEach((st, si) => {
      const scope = {}
      params.forEach(p => { scope[p.id] = p.id in st.s ? st.s[p.id] : p.value })
      vals.forEach((v, k) => { scope[v.id] = vf[k] ? vf[k](scope) : NaN })
      if (si === 0) vals.forEach(v => { if (!v.hide && !isFinite(scope[v.id])) warns.push(w + ' value ' + v.id + ': shows "—" at the start (not a number)') })
      P.forEach((Q, k) => {
        if (!Q) return
        const lw = w + ' plot ' + (k + 1) + ' (' + st.name + ')'
        let ax
        try { ax = Expr.live({ x: Q.pl.x, y: Q.pl.y }, scope, names) } catch (e) { errs.push(lw + ': ' + e.message); return }
        if (!(ax.x.min < ax.x.max && ax.y.min < ax.y.max)) { errs.push(lw + ': axis min must be below max'); return }
        let inside = 0, total = 0
        Q.curves.forEach(C => {
          if (!C || !C.y) return
          const lo = C.from ? C.from(scope) : ax.x.min, hi = C.to ? C.to(scope) : ax.x.max
          if (!(isFinite(lo) && isFinite(hi))) return
          for (let i = 0; i <= 40; i++) {
            const s2 = Object.assign({}, scope); s2[C.v] = lo + (hi - lo) * i / 40
            const X = C.x ? C.x(s2) : s2[C.v], Y = C.y(s2)
            if (isFinite(X) && isFinite(Y)) { total++; if (X >= ax.x.min - 1e-9 && X <= ax.x.max + 1e-9 && Y >= ax.y.min - 1e-9 && Y <= ax.y.max + 1e-9) inside++ }
          }
        })
        if (si === 0 && inside < 2) errs.push(lw + ': the curves are off the graph at the start (check the axis ranges)')
        else if (si > 0 && total && inside === 0) warns.push(lw + ': every curve leaves the graph (widen the axes, or use "=formula" ranges)')
      })
      figsLive.forEach((f, k) => {
        let live
        try { live = Expr.live(f, scope, names) } catch (e) { errs.push(w + ' figure ' + (k + 1) + ' (' + st.name + '): ' + e.message); return }
        const fe = []
        if (!live || !FIGTYPES.includes(live.type)) fe.push('type must be ' + FIGTYPES.join(', '))
        else if (live.type === 'table') { if (!Array.isArray(live.rows) || !live.rows.length) fe.push('table needs rows') }
        else if (live.type === 'xy') { if (!Array.isArray(live.series) || !live.series.length) fe.push('xy needs series') }
        else if (checkFigure) checkFigure('', live, fe)
        if (!live || !live.alt || String(live.alt).length < 20) fe.push('needs an alt text (20+ characters)')
        fe.forEach(e => { const msg = e.replace(/^\s*:?\s*/, ''), key = k + ' ' + msg; if (!seenFig.has(key)) { seenFig.add(key); errs.push(w + ' figure ' + (k + 1) + ' (' + st.name + '): ' + msg) } })
      })
    })
    if (figsLive.length) figs[topicId + ' ' + w + ' (at the start)'] = figsLive.map(f => { const sc = {}; params.forEach(p => { sc[p.id] = p.value }); vals.forEach((v, k) => { sc[v.id] = vf[k] ? vf[k](sc) : NaN }); try { return Expr.live(f, sc, names) } catch (e) { return f } })
  }
  // Test yourself: short questions to answer from memory (the review sessions use them too)
  if (L.recall !== undefined || v2) {
    const rr = v3 ? MIN3.recall : [v2 ? MIN2.recall : 1, MIN2.maxRecall]
    if (!Array.isArray(L.recall) || L.recall.length < rr[0] || L.recall.length > rr[1]) errs.push('recall needs ' + rr[0] + '–' + rr[1] + ' cards { q, a }')
    else L.recall.forEach((c, i) => { if (!c || !c.q || !c.a) errs.push('recall ' + (i + 1) + ': needs q and a'); else { markup('recall ' + (i + 1) + ' q', c.q, false, errs); markup('recall ' + (i + 1) + ' a', c.a, false, errs); wc += words(c.q) + words(c.a) } })
  }
  const sr = v3 ? MIN3.summary : [MIN.summary, MIN.maxSummary], vr = v3 ? MIN3.vocab : [MIN.vocab, MIN.maxVocab]
  if (!Array.isArray(L.summary) || L.summary.length < sr[0] || L.summary.length > sr[1]) errs.push('summary needs ' + sr[0] + '–' + sr[1] + ' bullets')
  else L.summary.forEach((x, i) => { markup('summary ' + (i + 1), x, true, errs); wc += words(x) })
  if (!Array.isArray(L.vocab) || L.vocab.length < vr[0] || L.vocab.length > vr[1]) errs.push('vocab needs ' + vr[0] + '–' + vr[1] + ' terms')
  else L.vocab.forEach((v, i) => { if (!v || !v.term || !v.def) errs.push('vocab ' + (i + 1) + ': needs term and def'); else { markup('vocab ' + (i + 1) + ' term', v.term, true, errs); markup('vocab ' + (i + 1) + ' def', v.def, true, errs); wc += words(v.def) } })
  const need = [['examples', 'worked examples'], ['checks', 'check questions'], ['figures', 'figures'], ['traps', 'trap blocks'], ['details', 'detail blocks'], ['exams', 'exam blocks']]
  if (v3) return finish3()
  need.forEach(([k, name]) => { if (n[k] < MIN[k]) errs.push('needs at least ' + MIN[k] + ' ' + name + ' (has ' + n[k] + ')') })
  if (wc < MIN.words) errs.push('too short: ' + wc + ' words (at least ' + MIN.words + ')')
  if (wc > (v2 ? MIN2.maxWords : MIN.maxWords)) warns.push('long: ' + wc + ' words (aim for at most ' + (v2 ? MIN2.maxWords : MIN.maxWords) + ')')
  if (v2) {
    const need2 = [['derives', 'derivations ("Where it comes from")'], ['setups', 'setups blocks ("Ways it gets set up")'], ['demos', 'demonstrations ("Try it")']]
    need2.forEach(([k, name]) => { if (n[k] < MIN2[k]) errs.push('a version 2 lesson needs at least ' + MIN2[k] + ' ' + name + ' (has ' + n[k] + ')') })
    if (n.setupItems < MIN2.setupItems) errs.push('the setups blocks need at least ' + MIN2.setupItems + ' items in all (has ' + n.setupItems + ')')
    const eqs = (L.sections || []).reduce((a, s) => a + (s.blocks || []).filter(b => b && b.kind === 'equation').reduce((c, b) => c + (b.items || []).length, 0), 0)
    if (n.derives < 2 && eqs >= 3) warns.push('only ' + n.derives + ' derivation for ' + eqs + ' equations: derive every equation that can be derived')
  } else if (!quiet) warns.push('first-version lesson: no derivations, setups, demonstration or Test yourself cards required')
  // checks should not all sit in the last section
  const checkSecs = (L.sections || []).map((s, i) => (s.blocks || []).some(b => b && b.kind === 'check') ? i : -1).filter(i => i >= 0)
  if (checkSecs.length && new Set(checkSecs).size < 2) warns.push('all check questions are in one section: spread them through the lesson')
  // answers should not all be the same letter
  const ans = []; (L.sections || []).forEach(s => (s.blocks || []).forEach(b => { if (b && b.kind === 'check') ans.push(b.answer) }))
  if (ans.length >= 4 && new Set(ans).size === 1) warns.push('every check has the same answer position')
  return { errs, warns, figs, L, wc, n }

  /** The limits of a quick lesson (its core, without the "more" blocks). */
  function finish3() {
    const all = need.concat([['derives', 'derivations'], ['setups', 'setups blocks'], ['demos', 'demonstrations']])
    all.forEach(([k, name]) => {
      if (n[k] < MIN3.min[k]) errs.push('the core needs at least ' + MIN3.min[k] + ' ' + name + ' (has ' + n[k] + ')')
      if (MIN3.max[k] && n[k] > MIN3.max[k]) errs.push('the core has ' + n[k] + ' ' + name + ' (at most ' + MIN3.max[k] + ': keep the best and mark the rest "more": true)')
    })
    if (n.setupItems < MIN3.setupItems) errs.push('the core needs at least ' + MIN3.setupItems + ' setups (has ' + n.setupItems + ')')
    if (L.goals && L.goals.length > MIN3.goals[1]) errs.push('at most ' + MIN3.goals[1] + ' goals')
    if (words(L.intro || '') > MIN3.intro) errs.push('intro: ' + words(L.intro) + ' words (at most ' + MIN3.intro + ')')
    if (L.minutes > MIN3.minutes) errs.push('minutes: ' + L.minutes + ' (a quick lesson takes at most ' + MIN3.minutes + ')')
    if (wc < MIN3.words) errs.push('too short: ' + wc + ' words in the core (at least ' + MIN3.words + ')')
    if (wc > MIN3.maxWords) errs.push('too long: ' + wc + ' words in the core (at most ' + MIN3.maxWords + ', aim for ' + MIN3.aim + ')')
    else if (wc > MIN3.aim) warns.push('core is ' + wc + ' words (aim for ' + MIN3.aim + ' or fewer)')
    if (wcMore > MIN3.maxMore) errs.push('too much under Go deeper: ' + wcMore + ' words (at most ' + MIN3.maxMore + ')')
    const rd = reading(teach)
    if (rd && (rd.grade > MIN3.maxGrade || rd.sentence > MIN3.maxSentence)) warns.push('hard to read: grade ' + rd.grade.toFixed(1) + ', ' + rd.sentence.toFixed(1) + ' words a sentence (aim for grade ' + MIN3.maxGrade + ' and ' + MIN3.maxSentence + ' words or fewer)')
    ;(L.sections || []).forEach((s, i) => { if ((s.blocks || []).length && s.blocks.every(b => b && b.more)) errs.push('section ' + (i + 1) + ': every block is "more"; move them into another section') })
    const as = []; (L.sections || []).forEach(s => (s.blocks || []).forEach(b => { if (b && b.kind === 'check') as.push(b.answer) }))
    if (as.length >= 3 && new Set(as).size === 1) warns.push('every check has the same answer position')
    return { errs, warns, figs, L, wc, n, wcMore, reading: rd }
  }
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
  else if (!quiet) console.log('ok ' + id + (r.L.v ? ' (v' + r.L.v + ')' : '') + ': ' + r.wc + ' words' + (r.wcMore ? ' (+' + r.wcMore + ' under Go deeper)' : '') + (r.reading ? ', reading grade ' + r.reading.grade.toFixed(1) : '') + ', ' + r.L.sections.length + ' sections, ' + r.n.examples + ' examples, ' + r.n.checks + ' checks, ' + r.n.figures + ' figures' + (r.L.v >= 2 ? ', ' + r.n.derives + ' derivations, ' + r.n.setupItems + ' setups, ' + r.n.demos + ' demonstrations, ' + r.L.recall.length + ' recall cards' : ''))
  if (r.L && !r.errs.length && (!approved || approved.includes(id))) index.push(Object.assign({ topic: id, unit: r.L.unit, title: r.L.title, minutes: r.L.minutes, words: r.wc, sections: r.L.sections.map(s => s.title), checks: r.n.checks, examples: r.n.examples }, r.L.v >= 2 ? { v: r.L.v, derives: r.n.derives, demos: r.n.demos } : {}))
})
if (figOut) fs.writeFileSync(figOut, JSON.stringify(allFigs))
if (!only.length && !noIndex && fs.existsSync(dir)) {
  index.sort((a, b) => byId[a.topic].order - byId[b.topic].order)
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ lessons: index }) + '\n')
}
const missing = topics.filter(t => !files.includes(t.id + '.json')).map(t => t.id)
console.log(want.length + ' lessons checked, ' + bad + ' with problems' + (only.length ? '' : '; ' + (topics.length - missing.length) + ' of ' + topics.length + ' topics have a lesson' + (missing.length ? ' (missing: ' + missing.join(' ') + ')' : '')))
process.exit(bad ? 1 : 0)
