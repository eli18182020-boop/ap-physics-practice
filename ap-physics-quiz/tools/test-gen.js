#!/usr/bin/env node
/* Tests question generators. Usage: node tools/test-gen.js [id-filter] [--show N] [--seeds N]
   Loads gen.js and every gen-u*.js next to it, then for each matching generator builds questions for many seeds and
   checks structure, text format, determinism, distinct choices, answer-position spread and variety.
   Prints "ok" or the problems for each generator, then N readable samples per generator. Exit code 1 on any problem. */
'use strict'
const fs = require('fs'), path = require('path')
const root = path.join(__dirname, '..')
require(path.join(root, 'gen.js'))
fs.readdirSync(root).filter(f => /^gen-u\d.*\.js$/.test(f)).sort().forEach(f => require(path.join(root, f)))
const Gen = globalThis.Gen
const args = process.argv.slice(2)
const filter = args.find(a => !a.startsWith('--') && !/^\d+$/.test(a)) || ''
const showN = args.includes('--show') ? +args[args.indexOf('--show') + 1] : 1
const seeds = args.includes('--seeds') ? +args[args.indexOf('--seeds') + 1] : 300
const dump = args.includes('--dump') ? args[args.indexOf('--dump') + 1] : null
const topics = JSON.parse(fs.readFileSync(path.join(root, 'data/topics.json'), 'utf8')).topics.map(t => t.id)
const SKILLS = ['calc', 'concept', 'graph', 'vector', 'forces', 'setup', 'scale']
const BLOCK_TAGS = /<(?!\/?(p|sub|sup|i|b|em|strong|br|ul|ol|li)\b)[^>]*>/
const INLINE_TAGS = /<(?!\/?(sub|sup|i|b|em|strong|br)\b)[^>]*>/
const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const words = s => plain(s).split(' ').filter(Boolean).length
function textProblems(s, where, inline) {
  const out = []
  if (typeof s !== 'string' || !s.trim()) return [where + ' is empty']
  if ((inline ? INLINE_TAGS : BLOCK_TAGS).test(s)) out.push(where + ' has a tag that is not allowed: ' + (s.match(inline ? INLINE_TAGS : BLOCK_TAGS) || [''])[0])
  const p = plain(s)
  if (/NaN|undefined|Infinity|\[object/.test(p)) out.push(where + ' contains NaN/undefined/Infinity: ' + p.slice(0, 80))
  if (/[\^_\\$]/.test(p)) out.push(where + ' contains ^, _, \\ or $ (use <sup>/<sub>): ' + p.slice(0, 80))
  if (/(^|[\s(=,])-\d/.test(p)) out.push(where + ' uses a hyphen as a minus sign: ' + p.slice(0, 80))
  if (/\b(choice|choices|option|options|answer)\s+[A-D]\b|\(\s*[A-D]\s*\)|\b[A-D]\s+(is|and)\s+(correct|wrong)/.test(p)) out.push(where + ' refers to a choice by letter: ' + p.slice(0, 80))
  if (/\d\.\d{5,}/.test(p)) out.push(where + ' shows an unrounded number: ' + p.slice(0, 80))
  if (/\babove\b/i.test(p) && /figure|graph|table|diagram/i.test(p)) out.push(where + ' says "above" for a figure (figures come below the stem)')
  return out
}
let failed = 0
const defs = Gen.list().filter(d => d.id.includes(filter))
if (!defs.length) { console.log('No generators match "' + filter + '".'); process.exit(1) }
const allIds = new Set()
for (const def of defs) {
  const probs = new Set(), pos = [0, 0, 0, 0], stems = new Set(), samples = []
  if (!topics.includes(def.topic)) probs.add('unknown topic ' + def.topic)
  if (!SKILLS.includes(def.skill)) probs.add('skill must be one of ' + SKILLS.join(', '))
  if (![1, 2, 3].includes(def.difficulty)) probs.add('difficulty must be 1, 2 or 3')
  if (!/^u[12]-[a-z0-9-]+$/.test(def.id)) probs.add('id must look like u1-short-name')
  if (!def.title) probs.add('title missing')
  for (let s = 1; s <= seeds; s++) {
    let q
    try { q = Gen.make(def.id, s) } catch (e) { probs.add('seed ' + s + ': ' + e.message); continue }
    if (s <= 20) { const q2 = Gen.make(def.id, s); if (JSON.stringify(q) !== JSON.stringify(q2)) probs.add('not deterministic: the same seed gave a different question (do not use Math.random or Date)') }
    if (!Array.isArray(q.choices) || q.choices.length !== 4) { probs.add('needs exactly 4 choices'); continue }
    if (!(q.answer >= 0 && q.answer < 4)) probs.add('no correct choice')
    pos[q.answer]++
    const pc = q.choices.map(plain)
    if (new Set(pc).size !== 4) probs.add('seed ' + s + ': two choices read the same: ' + pc.join(' | '))
    textProblems(q.stem, 'stem', false).forEach(p => probs.add(p))
    if (q.ask) textProblems(q.ask, 'ask', false).forEach(p => probs.add(p))
    q.choices.forEach((c, i) => textProblems(c, 'choice', true).forEach(p => probs.add(p)))
    if (!Array.isArray(q.rationales) || q.rationales.length !== 4) probs.add('needs 4 rationales')
    else q.rationales.forEach((r, i) => {
      textProblems(r, 'rationale', true).forEach(p => probs.add(p))
      if (i === q.answer && !/^Correct\./.test(r)) probs.add('the correct rationale must start with "Correct."')
      if (i !== q.answer && words(r) < 12) probs.add('a wrong-choice rationale has fewer than 12 words: ' + plain(r))
      if (i !== q.answer && /^\s*correct\b/i.test(r)) probs.add('a wrong choice is explained as correct')
    })
    textProblems(q.solution, 'solution', false).forEach(p => probs.add(p))
    const sw = words(q.solution)
    if (sw < 30 || sw > 180) probs.add('solution should be 40–160 words (seed ' + s + ' has ' + sw + ')')
    textProblems(q.takeaway, 'takeaway', true).forEach(p => probs.add(p))
    if (words(q.takeaway) > 32) probs.add('takeaway longer than 30 words')
    if (q.figures) q.figures.forEach(f => { if (!f || !f.type || !f.alt) probs.add('every figure needs type and alt') })
    if (q.difficulty && ![1, 2, 3].includes(q.difficulty)) probs.add('make() returned a bad difficulty')
    stems.add(plain(q.stem) + '|' + pc.join('|'))
    if (samples.length < showN) samples.push(q)
    allIds.add(q.id)
  }
  const tot = pos.reduce((a, b) => a + b, 0)
  if (tot) {
    const share = pos.map(n => n / tot)
    if (share.some(x => x > 0.45)) probs.add('answer position spread is lopsided: ' + pos.join('/') + ' (no position may hold more than 45%)')
    if (share.some(x => x < 0.08)) probs.add('one answer position is (almost) never used: ' + pos.join('/'))
  }
  if (stems.size < Math.min(40, seeds)) probs.add('only ' + stems.size + ' different questions in ' + seeds + ' seeds (need at least 40)')
  if (dump) {
    fs.mkdirSync(dump, { recursive: true })
    let blind = '', key = ''
    ;[7, 77, 177].forEach((sd, k) => {
      let q; try { q = Gen.make(def.id, sd) } catch (e) { return }
      blind += 'Question ' + (k + 1) + ' (seed ' + sd + '):\n' + plain(q.stem) + (q.ask ? ' ' + plain(q.ask) : '') + '\n' + (q.figures || []).map(f => '[figure ' + f.type + ': ' + f.alt + ']\n').join('') + q.choices.map((c, i) => 'ABCD'[i] + '. ' + plain(c)).join('\n') + '\n\n'
      key += 'Question ' + (k + 1) + ' (seed ' + sd + '): ' + 'ABCD'[q.answer] + '\n' + q.rationales.map((r, i) => '  ' + 'ABCD'[i] + ': ' + plain(r)).join('\n') + '\n  solution: ' + plain(q.solution) + '\n\n'
    })
    fs.writeFileSync(path.join(dump, def.id + '.blind.txt'), blind)
    fs.writeFileSync(path.join(dump, def.id + '.key.txt'), key)
  }
  const list = [...probs]
  if (list.length) failed++
  console.log((list.length ? 'FAIL ' : 'ok   ') + def.id + '  [' + def.topic + ', ' + def.skill + ', d' + def.difficulty + ']  positions ' + pos.join('/') + '  variety ' + stems.size)
  list.slice(0, 12).forEach(p => console.log('       - ' + p))
  samples.forEach((q, k) => {
    console.log('     sample ' + (k + 1) + ': ' + plain(q.stem) + (q.ask ? ' ' + plain(q.ask) : ''))
    if (q.figures) q.figures.forEach(f => console.log('       [figure ' + f.type + ': ' + f.alt + ']'))
    q.choices.forEach((c, i) => console.log('       ' + 'ABCD'[i] + (i === q.answer ? '*' : ' ') + ' ' + plain(c) + '   — ' + plain(q.rationales[i])))
    console.log('       solution: ' + plain(q.solution))
    console.log('       takeaway: ' + plain(q.takeaway))
  })
}
console.log(failed ? '\n' + failed + ' generator(s) FAILED' : '\nall ' + defs.length + ' generators ok')
process.exit(failed ? 1 : 0)
