// runs practice-workflow.js with stand-in agents to check its flow
const fs = require('fs')
const src = fs.readFileSync(__dirname + '/practice-workflow.js', 'utf8').replace('export const meta', 'const meta')
const AF = Object.getPrototypeOf(async function () {}).constructor
const calls = []
async function agent(p, o) {
  calls.push(o.label); if (/undefined|\[object/.test(p)) console.log('BAD PROMPT', o.label)
  const m = /topic (\d\.\d)/.exec(p), pre = m ? 'p' + m[1].replace('.', '') : ''
  if (o.label.startsWith('write')) return { key: [{ id: pre + 'a', answer: 1 }, { id: pre + 'b', answer: 2 }] }
  if (o.label.startsWith('solve again')) return { answers: [{ id: pre + 'b', answer: m[1] === '3.2' ? 0 : 3, confidence: 'high', reason: '' }] }
  if (o.label.startsWith('solve')) return { answers: [{ id: pre + 'a', answer: 1, confidence: 'high', reason: '' }, { id: pre + 'b', answer: 3, confidence: 'high', reason: 'x' }] }
  if (o.label.startsWith('settle')) return { decisions: [{ id: pre + 'b', answer: 3, decision: 'key fixed' }] }
  return { notes: 'ok' }
}
const run = args => new AF('agent', 'parallel', 'pipeline', 'log', 'phase', 'args', 'budget', src)(agent, a => Promise.all(a.map(f => f())), null, () => {}, () => {}, args, {})
;(async () => {
  let r = await run({ topics: ['3.1', '3.2', '3.3'], notes: '- a note' })
  console.log(calls.join(' | ')); console.log(r.map(x => (x.id || 'frq' + x.unit) + ' still ' + JSON.stringify(x.still)).join('\n'))
  calls.length = 0; r = await run({ units: [3] }); console.log(calls.length, r.map(x => x.id || 'frq' + x.unit).join(' '))
})()
