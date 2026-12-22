// is anything missing? every topic: lesson, practice, review cards, guide, formulas; every unit: 2 free response; what an all-units test draws. node t8/complete.js BASE
const { chromium } = require('playwright')
;(async () => { const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(process.argv[2]); await p.waitForFunction(() => window.App && App.S && App.S.state)
  const r = await p.evaluate(async () => { const B = Engine.bank(), T = await (await fetch('data/topics.json')).json(), L = await (await fetch('data/lessons/index.json')).json(), G = await (await fetch('data/guide.json')).json(), N = await (await fetch('data/notes.json')).json(), F = await (await fetch('data/frq.json')).json()
    const all = []; JSON.stringify(T, (k, v) => { if (v && typeof v === 'object' && /^\d\.\d+$/.test(v.id || '')) all.push(v.id); return v }); const ts = [...new Set(all)], q = {}; Object.values(B.q).forEach(x => { q[x.topic] = (q[x.topic] || 0) + 1 })
    const fr = {}; (F.questions || F).forEach(x => { fr[x.unit] = (fr[x.unit] || []).concat(x.id + ':' + x.points) })
    const gs = JSON.stringify(G), ns = JSON.stringify(N), fx = Object.keys(window).filter(k => /form/i.test(k))
    return { topics: ts.length, few: ts.filter(t => (q[t] || 0) < 12).map(t => t + ':' + q[t]), noLesson: ts.filter(t => !L.lessons.some(l => l.topic === t)), noGuide: ts.filter(t => !gs.includes('"' + t + '"')), noNotes: ts.filter(t => !ns.includes('"' + t + '"')), fr, total: Object.keys(B.q).length, units: B.units, engine: Object.keys(Engine), fx } })
  console.log(JSON.stringify(r)); console.log('errors', errs.length); await b.close() })()
