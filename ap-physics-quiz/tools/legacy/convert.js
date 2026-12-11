// Converts the old single-file page's runtime data (old.json) into the new app's JSON data files.
// node convert.js <old.json> <outDataDir>
'use strict'
const fs = require('fs'), path = require('path')
const [, , SRC, OUT] = process.argv
const d = JSON.parse(fs.readFileSync(SRC, 'utf8'))

const aria = s => ((String(s).match(/aria-label="([^"]*)"/) || [])[1] || 'Figure').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
const svgs = s => String(s).match(/<svg[\s\S]*?<\/svg>/g) || []
const unspan = s => String(s).replace(/<\/?span[^>]*>/g, '')
const p = s => /^\s*<p>/.test(s) ? s : '<p>' + s + '</p>'
const svgFig = (s, cap) => {
  const list = svgs(s)
  if (!list.length) return null
  const f = { type: 'svg', svg: list.join(''), alt: list.map(aria).join(' ') }
  if (list.length > 1) f.pair = true
  if (cap) f.caption = cap
  return f
}
const lettersRef = /\bchoices? [A-D]\b|\b[A-D]–[A-D]\b|\b[A-D] and [A-D]\b|\bboth [A-D]\b/i
const fixedOrder = /cannot (?:be )?determine|none of|all of the|both of the|neither/i

function convQ(q, idx) {
  const out = { id: q.id, topic: q.t, unit: Number(q.t[0]), skill: q.sk, difficulty: q.d }
  if (q.set) out.set = q.set
  out.stem = p(unspan(q.stem))
  if (q.fig) out.figures = [svgFig(q.fig)]
  const figOpts = q.opts.some(o => /<svg/.test(o))
  if (q.cols) {
    out.cols = q.cols.slice()
    out.cells = q.opts.map(o => {
      const cells = []
      String(o).replace(/<span class="cell"><span class="cl">[^<]*<\/span>([\s\S]*?)<\/span>/g, (_, v) => { cells.push(v.trim()); return '' })
      if (cells.length !== q.cols.length) throw new Error(q.id + ': cell parse')
      return cells
    })
    out.choices = out.cells.map(c => c.join(' | '))
  } else if (figOpts) {
    out.choices = q.opts.map(o => /<svg/.test(o) ? '' : unspan(o))
    out.choiceFigures = q.opts.map(o => /<svg/.test(o) ? svgFig(o) : null)
  } else {
    out.choices = q.opts.map(unspan)
  }
  if (q.grid) out.grid = true
  if (q.multi) {
    out.multi = true
    out.answer = q.opts.map((_, i) => i).filter(i => q.ans & (1 << i))
    out.rationales = q.x.map(unspan)
  } else {
    out.answer = q.ans
    out.rationales = q.x.map((x, i) => i === q.ans ? 'Correct. ' + unspan(q.why) : unspan(x))
    if (q.x[q.ans] !== null && q.x[q.ans] !== undefined) throw new Error(q.id + ': x at key')
  }
  out.why = unspan(q.why)
  out.solution = '<ol>' + q.steps.map(s => '<li>' + unspan(s) + '</li>').join('') + '</ol>'
  const all = [q.stem, ...q.opts.filter(o => !/<svg/.test(o))].join(' ')
  if (lettersRef.test(all) || q.opts.some(o => fixedOrder.test(String(o).replace(/<svg[\s\S]*?<\/svg>/g, ''))) || q.multi) out.ordered = true
  else if (!q.cols && !figOpts && q.opts.every(o => /^\s*[−-]?\d/.test(o))) out.ordered = true
  if (q.trap) out.trap = true
  if (q.cls) out.style = 'class'
  if (idx < 43) out.core = true
  for (const k of ['choices', 'rationales']) if (out[k].length !== q.opts.length) throw new Error(q.id + ': length ' + k)
  return out
}

const mcq = d.ALLQ.map(convQ)
const ids = new Set(); mcq.forEach(q => { if (ids.has(q.id)) throw new Error('dup ' + q.id); ids.add(q.id) })

const sets = Object.keys(d.STIMS).map(id => {
  const html = d.STIMS[id]
  const intro = html.replace(/<div class="figwrap">[\s\S]*?<\/div>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').trim()
  return { id, intro, figures: [svgFig(html)] }
})

const PART_TOPIC = {
  A: { a: '2.2', b: '2.5', c: '2.5', d: '2.7', e: '2.7' },
  B: { a: '2.2', b: '2.7', c: '2.7', d: '2.5' },
  C: { a: '1.3', b: '1.3', c: '1.3', d: '2.7', e: '2.7' },
  D: { a: '2.9', b: '2.6', c: '2.9', d: '2.9' },
  K1: { a: '1.2', b: '1.2', c: '1.2', d: '1.3', e: '1.2' },
  K2: { a: '2.1', b: '2.5', c: '2.7', d: '2.5', e: '2.7' }
}
function tableFig(html) {
  const head = [], rows = []
  const th = (html.match(/<thead>([\s\S]*?)<\/thead>/) || [])[1] || ''
  th.replace(/<th[^>]*>([\s\S]*?)<\/th>/g, (_, v) => { head.push(v.trim()); return '' })
  const tb = (html.match(/<tbody>([\s\S]*?)<\/tbody>/) || [])[1] || ''
  tb.replace(/<tr>([\s\S]*?)<\/tr>/g, (_, r) => { const row = []; r.replace(/<td[^>]*>([\s\S]*?)<\/td>/g, (__, v) => { row.push(v.trim()); return '' }); rows.push(row); return '' })
  return { type: 'table', alt: 'Data table. ' + [head, ...rows].map(r => r.join(', ').replace(/<[^>]+>/g, '')).join('. '), headers: head, rows }
}
const frq = d.FRQS.map(f => {
  const parts = f.parts.map(pt => {
    let prompt = pt.prompt, figures = null
    const tm = prompt.match(/<div class="tablewrap">[\s\S]*?<\/table><\/div>/)
    if (tm) { figures = [tableFig(tm[0])]; prompt = prompt.replace(tm[0], '') }
    let model = pt.model, modelFigures = null
    const mt = model.match(/<div class="tablewrap">[\s\S]*?<\/table><\/div>/)
    if (mt) { modelFigures = [tableFig(mt[0])]; model = model.replace(mt[0], '') }
    const im = model.match(/<div class="inline-figs">[\s\S]*?<\/div>/g)
    if (im) {
      modelFigures = modelFigures || []
      im.forEach(block => {
        const figs = block.match(/<figure>[\s\S]*?<\/figure>/g) || [block]
        figs.forEach(fg => { const cap = (fg.match(/<figcaption>([\s\S]*?)<\/figcaption>/) || [])[1]; const sf = svgFig(fg, cap); if (sf) modelFigures.push(sf) })
        model = model.replace(block, '')
      })
    }
    model = model.replace(/<div class="figwrap">([\s\S]*?)<\/div>/g, (_, inner) => { const sf = svgFig(inner); if (sf) (modelFigures = modelFigures || []).push(sf); return '' })
    if (/<svg|<table|<div|<figure/.test(prompt + model)) throw new Error(f.id + pt.id + ': leftover markup')
    const o = { label: '(' + pt.id + ')', prompt: p(prompt.trim()), points: pt.pts, topic: PART_TOPIC[f.id][pt.id],
      rubric: pt.rubric.map(r => ({ pts: 1, criterion: r })), model: p(model.trim()) }
    if (!o.topic) throw new Error('topic ' + f.id + pt.id)
    if (pt.pads && pt.pads.length) o.pads = pt.pads
    if (figures) o.figures = figures
    if (modelFigures && modelFigures.length) o.modelFigures = modelFigures
    if (o.rubric.length !== pt.pts) throw new Error(f.id + pt.id + ': rubric points ' + o.rubric.length + ' vs ' + pt.pts)
    return o
  })
  const topics = [...new Set(parts.map(x => x.topic))].sort()
  const out = { id: f.id, kind: 'long', type: f.type, points: f.pts, title: f.title, topics, unit: topics.every(t => t[0] === '1') ? 1 : topics.every(t => t[0] === '2') ? 2 : 0,
    intro: p(f.intro), figures: f.scene ? [svgFig(f.scene)] : [], parts }
  if (/^K/.test(f.id)) out.style = 'class'
  if (parts.reduce((s, x) => s + x.points, 0) !== f.pts) throw new Error(f.id + ': points')
  return out
})

// one-line "Remember" takeaways, written and checked separately (conv/takeaways.json)
const TAKE_PATH = path.join(__dirname, 'takeaways.json')
if (fs.existsSync(TAKE_PATH)) {
  const take = JSON.parse(fs.readFileSync(TAKE_PATH, 'utf8'))
  mcq.forEach(q => { if (!take[q.id]) throw new Error('no takeaway for ' + q.id); q.takeaway = take[q.id] })
  const extra = Object.keys(take).filter(k => !mcq.some(q => q.id === k))
  if (extra.length) throw new Error('takeaways for unknown ids: ' + extra.join(' '))
}

fs.writeFileSync(path.join(OUT, 'mcq.json'), JSON.stringify(mcq, null, 1))
fs.writeFileSync(path.join(OUT, 'sets.json'), JSON.stringify(sets, null, 1))
fs.writeFileSync(path.join(OUT, 'frq.json'), JSON.stringify(frq, null, 1))
const c = k => mcq.filter(q => q[k]).length
console.log('mcq', mcq.length, 'sets', sets.length, 'frq', frq.length, { multi: c('multi'), cols: c('cols'), figs: c('figures'), choiceFigs: c('choiceFigures'), ordered: c('ordered'), class: c('style'), core: c('core'), trap: c('trap'), takeaway: c('takeaway'), three: mcq.filter(q => q.choices.length === 3).length })
console.log('ordered:', mcq.filter(q => q.ordered).map(q => q.id).join(' '))
