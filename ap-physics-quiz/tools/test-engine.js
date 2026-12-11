const dir = require('path').resolve(process.argv[2] || require('path').join(__dirname, '..'))
require(dir + '/rich.js'); require(dir + '/gen.js'); require(dir + '/engine.js')
const E = globalThis.Engine, fs = require('fs')
const rd = f => JSON.parse(fs.readFileSync(dir + '/data/' + f))
E.init({ topics: rd('topics.json'), mcq: rd('mcq.json'), sets: rd('sets.json'), frq: rd('frq.json'), notes: fs.existsSync(dir + '/data/notes.json') ? rd('notes.json') : [] })
const st = E.emptyState()
for (const [k, p] of Object.entries(E.PRESETS)) {
  const cfg = Object.assign({ kind: k, title: p.title, style: k === 'class' ? 'class' : 'mixed' }, p)
  for (const units of [[1, 2], [1], [2]]) {
    if (k !== 'class' && units.length < 2) continue
    const ex = E.buildExam(Object.assign({}, cfg, { units }), st, 42 + units.length)
    const byT = {}; ex.items.forEach(i => byT[i.topic] = (byT[i.topic] || 0) + 1)
    console.log(k, units.join('+'), 'n=' + ex.items.length, 'frq=' + ex.frqs.join(','), 'min', JSON.stringify(ex.minutes), 'class', ex.items.filter(i => (E.question(i).style === 'class')).length, JSON.stringify(byT))
  }
}
const td = E.buildExam({ kind: 'followup', trapDrill: true, nMcq: 10 }, st, 5); console.log('trap', td.items.length, td.items.every(i => E.question(i).trap))
const tr = E.buildExam({ kind: 'custom', nMcq: 12, style: 'trap', units: [1, 2] }, st, 9); console.log('trapstyle', tr.items.length, tr.items.every(i => E.question(i).trap))
// multi scoring
const m = E.bank().q['c11b']; const it = { id: 'c11b', topic: m.topic, unit: 1, perm: [0, 1, 2, 3] }
console.log('multi key', E.keyPos(it), E.isRight(it, [1, 2]), E.isRight(it, [2, 1]), E.isRight(it, [1]), E.isRight(it, [1, 2, 3]))
const sess = { items: [it], frqs: [], answers: { 0: [2, 1] }, times: {} }; console.log('score', JSON.stringify(E.score(sess).mcq), JSON.stringify(E.score(sess).per))
const three = Object.values(E.bank().q).find(q => q.choices.length === 3); const ex3 = E.buildExam({ ids: [three.id] }, st, 3); console.log('3-choice perm', ex3.items[0].perm)
const rec = E.recommend(st, null); console.log(rec.quizzes.map(q => q.key))
