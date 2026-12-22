// Adds finished Unit 3–8 questions to the app's bank.
// Usage: node t6/merge.js [--dry] [--frq] TOPIC... | all
//   TOPIC: merge t6/<id>/mcq.json (checked again with tools/check-questions.js first; nothing is written if any fails)
//   --frq: also merge t6/frq-u3.json … frq-u8.json into data/frq.json (checked here)
const fs = require('fs'), path = require('path'), cp = require('child_process')
const S = path.resolve(__dirname, '..'), P = S + '/phys', T = S + '/t6'
const args = process.argv.slice(2), dry = args.includes('--dry'), withFrq = args.includes('--frq')
let topics = args.filter(a => !a.startsWith('--'))
const tj = JSON.parse(fs.readFileSync(P + '/data/topics.json', 'utf8')), topicIds = tj.topics.map(t => t.id), unitOf = {}
tj.topics.forEach(t => { unitOf[t.id] = t.unit })
if (topics.includes('all')) topics = topicIds.filter(id => unitOf[id] >= 3 && fs.existsSync(T + '/' + id + '/mcq.json'))
const mcqPath = P + '/data/mcq.json', frqPath = P + '/data/frq.json'
const bank = JSON.parse(fs.readFileSync(mcqPath, 'utf8')), have = new Set(bank.map(q => q.id))
let problems = 0
const add = []
for (const id of topics) {
  const f = T + '/' + id + '/mcq.json'
  if (!fs.existsSync(f)) { console.log('MISSING ' + f); problems++; continue }
  const qs = JSON.parse(fs.readFileSync(f, 'utf8'))
  if (qs.every(q => have.has(q.id))) { console.log(id + ': already in the bank, skipped'); continue }
  const r = cp.spawnSync('node', [P + '/tools/check-questions.js', P, f], { encoding: 'utf8' })
  const out = (r.stdout || '') + (r.stderr || '')
  if (r.status !== 0) { console.log(id + ': check-questions failed\n' + out.trim().split('\n').slice(0, 15).join('\n')); problems++; continue }
  if (qs.some(q => q.topic !== id || q.unit !== unitOf[id])) { console.log(id + ': a question has the wrong topic or unit'); problems++; continue }
  add.push(...qs)
  console.log(id + ': ' + qs.length + ' questions ok')
}
// free response
const AP = ['Mathematical Routines', 'Translation Between Representations', 'Experimental Design and Analysis', 'Qualitative/Quantitative Translation']
const frqBank = JSON.parse(fs.readFileSync(frqPath, 'utf8')), frqHave = new Set(frqBank.map(f => f.id)), frqAdd = []
let dg = null
try { dg = require(S + '/conv/dgcheck.js') } catch (e) { dg = null }
function figOk(w, list) {
  ;(list || []).forEach((fg, i) => {
    if (!fg || !['fbd', 'scene', 'bars', 'xy', 'table'].includes(fg.type)) { console.log(w + ' figure ' + (i + 1) + ': type ' + (fg && fg.type) + ' not allowed'); problems++ }
  })
}
if (withFrq) {
  const padIds = new Set()
  frqBank.forEach(f => f.parts.forEach(p => (p.pads || []).forEach(pd => padIds.add(pd.id))))
  for (let u = 3; u <= 8; u++) {
    const f = T + '/frq-u' + u + '.json'
    if (!fs.existsSync(f)) continue
    let list
    try { list = JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { console.log(f + ': not valid JSON'); problems++; continue }
    for (const q of list) {
      const w = 'FRQ ' + q.id
      if (frqHave.has(q.id)) { console.log(w + ': already in the bank, skipped'); continue }
      const bad = m => { console.log(w + ': ' + m); problems++ }
      if (!/^U[3-8][A-Z]$/.test(q.id)) bad('id must look like U3A')
      if (q.kind !== 'long') bad('kind must be long')
      if (!AP.includes(q.type)) bad('type must be one of the four AP types')
      if (q.unit !== u) bad('unit must be ' + u)
      if (!Array.isArray(q.topics) || !q.topics.length || q.topics.some(t => unitOf[t] !== u)) bad('topics must be Unit ' + u + ' topics')
      if (!q.title || !q.intro) bad('needs title and intro')
      figOk(w, q.figures)
      let sum = 0
      ;(q.parts || []).forEach(p => {
        const pw = w + ' ' + p.label
        if (!p.label || !p.prompt || !p.model) bad(p.label + ': needs label, prompt and model')
        if (!q.topics.includes(p.topic)) bad(p.label + ': topic ' + p.topic + ' is not in the question topics')
        const rs = (p.rubric || []).reduce((t, r) => t + (r.pts || 0), 0)
        if (rs !== p.points) bad(p.label + ': rubric adds to ' + rs + ', part is worth ' + p.points)
        if ((p.rubric || []).some(r => r.pts !== 1 || !r.criterion)) bad(p.label + ': each rubric line is worth 1 point and has a criterion')
        sum += p.points || 0
        ;(p.pads || []).forEach(pd => { if (padIds.has(pd.id)) bad('pad id ' + pd.id + ' is used twice'); padIds.add(pd.id); if (!['dot', 'axes', 'grid'].includes(pd.kind)) bad('pad ' + pd.id + ' kind ' + pd.kind) })
        figOk(pw, p.figures); figOk(pw + ' model', p.modelFigures)
      })
      if (!(q.parts || []).length || (q.parts || []).length < 3) bad('needs at least 3 parts')
      if (sum !== q.points) bad('parts add to ' + sum + ', question is worth ' + q.points)
      frqAdd.push(q)
    }
  }
  // the figures, through the diagram checker
  if (dg && frqAdd.length) {
    const o = {}
    frqAdd.forEach(q => { o[q.id] = (q.figures || []).concat(...q.parts.map(p => (p.figures || []).concat(p.modelFigures || []))) })
    const tmp = T + '/frq-figs.json'
    fs.writeFileSync(tmp, JSON.stringify(o))
    const r = cp.spawnSync('node', [S + '/conv/dgcheck.js', tmp], { encoding: 'utf8' })
    const lines = ((r.stdout || '') + (r.stderr || '')).split('\n').filter(l => /PROBLEM/.test(l))
    if (lines.length) { console.log(lines.slice(0, 15).join('\n')); problems += lines.length }
  }
  console.log(frqAdd.length + ' free-response questions ok to add')
}
if (problems) { console.log(problems + ' problem(s): nothing written'); process.exit(1) }
if (dry) { console.log('dry run: would add ' + add.length + ' multiple-choice and ' + frqAdd.length + ' free-response questions'); process.exit(0) }
const order = id => topicIds.indexOf(id)
// (the existing bank keeps its order; new questions go after it in course order)
const pos = new Map(add.map((q, i) => [q.id, i]))
const merged = bank.concat(add.slice().sort((a, b) => order(a.topic) - order(b.topic) || pos.get(a.id) - pos.get(b.id)))
fs.writeFileSync(mcqPath, JSON.stringify(merged, null, 1))
if (frqAdd.length) fs.writeFileSync(frqPath, JSON.stringify(frqBank.concat(frqAdd), null, 1))
console.log('added ' + add.length + ' multiple-choice and ' + frqAdd.length + ' free-response questions')
