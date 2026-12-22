export const meta = {
  name: 'ap-physics-practice-by-unit',
  description: 'Write multiple-choice practice (12 per topic, with explanations and diagrams) and free-response questions for the AP Physics 1 units given in args.units, each solved blind by an independent checker',
  phases: [
    { title: 'Questions', detail: 'write, solve blind, settle disagreements, solve the changed ones again, per topic' },
    { title: 'Free response', detail: 'two AP-style free-response questions per unit, checked independently' },
  ],
}

const S = '/tmp/claude-0/s/039514690110/scratchpad'
const P = S + '/phys'
const UNITS = { 3: 'Work, Energy, and Power', 4: 'Linear Momentum', 5: 'Torque and Rotational Dynamics', 6: 'Energy and Momentum of Rotating Systems', 7: 'Oscillations', 8: 'Fluids' }
const TOPICS = [
  ['3.1', 3, 'Translational Kinetic Energy'], ['3.2', 3, 'Work'], ['3.3', 3, 'Potential Energy'], ['3.4', 3, 'Conservation of Energy'], ['3.5', 3, 'Power'],
  ['4.1', 4, 'Linear Momentum'], ['4.2', 4, 'Change in Momentum and Impulse'], ['4.3', 4, 'Conservation of Linear Momentum'], ['4.4', 4, 'Elastic and Inelastic Collisions'],
  ['5.1', 5, 'Rotational Kinematics'], ['5.2', 5, 'Connecting Linear and Rotational Motion'], ['5.3', 5, 'Torque'], ['5.4', 5, 'Rotational Inertia'], ['5.5', 5, "Rotational Equilibrium and Newton's First Law in Rotational Form"], ['5.6', 5, "Newton's Second Law in Rotational Form"],
  ['6.1', 6, 'Rotational Kinetic Energy'], ['6.2', 6, 'Torque and Work'], ['6.3', 6, 'Angular Momentum and Angular Impulse'], ['6.4', 6, 'Conservation of Angular Momentum'], ['6.5', 6, 'Rolling'], ['6.6', 6, 'Motion of Orbiting Satellites'],
  ['7.1', 7, 'Defining Simple Harmonic Motion'], ['7.2', 7, 'Frequency and Period of SHM'], ['7.3', 7, 'Representing and Analyzing SHM'], ['7.4', 7, 'Energy of Simple Harmonic Oscillators'],
  ['8.1', 8, 'Internal Structure and Density'], ['8.2', 8, 'Pressure'], ['8.3', 8, "Fluids and Newton's Laws"], ['8.4', 8, 'Fluids and Conservation Laws'],
]
const N = 12
const NOTES = args && args.notes ? '\nAlso, from earlier runs:\n' + args.notes + '\n' : ''

function writePrompt(id, unit, name) {
  const pre = 'p' + id.replace('.', '')
  return `You are writing multiple-choice practice questions for a student's AP Physics 1 study app: topic ${id} "${name}" (Unit ${unit}: ${UNITS[unit]}).
The app folder is P=${P} and the scratch folder is S=${S}; use absolute paths.

Read first: the question format and content rules below; P/docs/TOPICS.md (Unit ${unit} section: test the "Assessed" items of ${id}, and its "Consequences worth teaching"; keep every limit, and nothing it calls not assessed or not on the exam's list; earlier units may be used, nothing from later units); P/docs/DIAGRAMS.md (figure formats and "What to draw in Units 3–8"); the lesson P/data/lessons/${id}.json (match its notation, sign conventions and plain wording, but do not reuse its numbers or its checks); the traps in P/data/guide/u${unit}.json; and about ten questions from P/data/mcq.json to copy the depth and voice of the stems, rationales, solutions and explanation figures (for example ids f19, k1 and any with "explainFigures").

Write exactly ${N} questions for topic ${id} as a JSON array in S/t6/${id}/mcq.json. Each question has:
- id: "${pre}a" to "${pre}${String.fromCharCode(96 + N)}" (in order); topic "${id}"; unit ${unit}
- skill: one of concept, graph, vector, forces, setup, scale, calc (spread them: mostly concept, scale, graph and setup; at most two calc)
- difficulty: 1 (one idea applied directly), 2, or 3 (several steps or a strong trap); about 4 / 5 / 3 of each
- stem (rich text), optional figures (in the stem: xy graphs, tables, scenes, bars; never type "svg"), choices (4, inline markup), answer (position from 0; spread the right answers evenly over 0–3), ordered: true when the choices must keep their order (numeric order, or choices that refer to each other; without it the app mixes the choices, so never write “the first two choices” or “choice B” in the explanation)
- rationales (one per choice: the right one says why it is right; each wrong one names the specific mistake that leads to it), why (the key idea, 1–3 sentences), solution (<ol><li>…</li></ol>, a short ordered method whose first step walks through the Picture it drawing), takeaway (one "Remember" sentence of at most about 28 words), trap: true when a wrong choice is a classic misconception
- explainFigures: the Picture it drawings for the explanation (1–3: a scene of the situation, plus an energy or momentum bar chart, a free-body or force diagram, a graph, as the topic needs), drawn with fbd, scene, bars, xy or table, agreeing with the right answer and its numbers. The student is often on a phone, where about 330 units fit across the screen: keep every drawing at most 340 units wide (the picture viewer's file size and the svg viewBox show it), and give two side-by-side bodies two separate figures when they would be wider.
Text: only p br sub sup i b em strong ul ol li tags; italic variables, real minus sign −, units after a space; no Markdown, LaTeX, ^ or _.

Content rules: conceptual first, the way the AP exam asks: proportional reasoning ("if the mass doubles"), symbolic answers, choosing or reading graphs and bar charts, ranking, experimental design (what to graph for a straight line, what the slope means), claim and reasoning, plus a few calculations with clean numbers that work without a calculator where possible (always g = 10 m/s², and say so in the stem when g is needed for a number). Cover the topic's assessed points broadly, with the classic misconceptions as wrong choices. Every question must have exactly one right answer under AP Physics 1 conventions, with no ambiguity: state what is frictionless, light, rigid, at rest or constant, which way is +, and what the system is whenever it matters.
Wording: a high-school student reads this, sometimes tired. Short sentences, everyday words, American spelling, everyday objects. Explanations build from the basic idea to the answer one step at a time, and say why an equation applies before using it. A result that the exam's equation sheet does not print must be derived or named as one to know.

Then:
1. node P/tools/check-questions.js P S/t6/${id}/mcq.json --figures S/t6/${id}/figs.json   (fix until 0 problems)
2. node S/conv/dgcheck.js S/t6/${id}/figs.json   and   node S/conv/dgview.js P S/t6/${id}/figs.json S/t6/${id}/view   (fix every PROBLEM and LOOK line; open a few PNGs with the Read tool)
3. Solve every question yourself again from scratch with python3 for the numbers, and make sure each answer key is right.
Edit nothing in P.${NOTES} Return the answer key.`
}

function solvePrompt(id, name) {
  return `You are an independent checker for AP Physics 1 practice questions on topic ${id} "${name}". Do not open S/t6/${id}/mcq.json or anything else that holds the answers.
Run: node ${P}/tools/check-questions.js ${P} ${S}/t6/${id}/mcq.json --blind ${S}/t6/${id}/blind.json
then read ONLY ${S}/t6/${id}/blind.json (stems, figures and choices, no answers). The figures are data: read their numbers and labels.
Solve every question independently and carefully, as an expert AP Physics 1 teacher, checking numbers with python3. For each question give the position (from 0) of the choice you think is right, your confidence (high, medium, low), and a one- or two-sentence reason. Flag any question that is ambiguous, has two defensible answers, has no right answer, uses an idea outside AP Physics 1, or has a figure that disagrees with the stem. Return the list.`
}

function fixPrompt(id, name, disputes) {
  return `You settle disagreements on AP Physics 1 practice questions for topic ${id} "${name}" in ${S}/t6/${id}/mcq.json (format checked by node ${P}/tools/check-questions.js ${P} FILE).
An independent checker solved the questions without the key. These questions need a decision:
${disputes}
For each one, work out the physics carefully (python3 for numbers). Then either confirm the key (if the checker is wrong, make the stem clearer so the same misreading cannot happen), or fix the key, choices, rationales, solution and figures, or rewrite the question so it has exactly one right answer. Keep the id, topic and format. Re-run check-questions.js and S/conv/dgcheck.js on the figures afterwards until there are 0 problems. Edit only that file. For each question return what you decided and the position (from 0) of the right choice as the file has it now.`
}

function frqPrompt(unit) {
  const ids = TOPICS.filter(t => t[1] === unit).map(t => t[0]).join(', ')
  return `You are writing two AP Physics 1 free-response questions for Unit ${unit}: ${UNITS[unit]} (topics ${ids}) for a student's study app.
The app folder is P=${P}, scratch S=${S}; use absolute paths. Read P/data/frq.json (the format and the four AP-style questions with ids A–D: copy their structure, rubric style and model answers), P/docs/TOPICS.md (Unit ${unit}), P/docs/DIAGRAMS.md (figures; use fbd, scene, bars, xy or table, never svg), and the Unit ${unit} lessons in P/data/lessons/ if they exist.
Write S/t6/frq-u${unit}.json: a JSON array of 2 questions in the format of frq.json, ids "U${unit}A" and "U${unit}B", "kind": "long", "unit": ${unit}, "topics" listing only topics from ${ids} (ideas from earlier units may be used, but list only Unit ${unit} topics), in the lessons' plain wording and with g = 10 m/s², each part with label, prompt, points, topic (one of the question's topics), rubric (one line per point: {"pts": 1, "criterion": ...}), model, optional figures and modelFigures, and optional pads. Use two different official types from: Mathematical Routines, Translation Between Representations, Experimental Design and Analysis, Qualitative/Quantitative Translation (unit 3: MR and TBR; unit 4: QQT and EDA; unit 5: TBR and MR; unit 6: QQT and MR; unit 7: EDA and TBR; unit 8: MR and QQT). Use the real exam's point totals: Mathematical Routines 10, Translation Between Representations 12, Experimental Design and Analysis 10, Qualitative/Quantitative Translation 8. 3–5 parts, one-point rubric criteria, a model answer per part, modelFigures where a drawing helps, and drawing pads ("pads", ids like "U${unit}A-a1", unique) where the student must draw: kind "dot" for force diagrams, "axes" with "xl" and "yl" axis labels for graphs, "grid" for bar charts and free sketches. Derive / justify / sketch parts like the real exam. Check every number with python3 and check the figures with node S/conv/dgcheck.js on a file {"id": [figures]}.
Then run node S/t6/merge.js --dry --frq (it checks every free-response file in S/t6) and fix until it reports no problems for your file.
Edit nothing in P.${NOTES} Return a short summary.`
}

function frqCheckPrompt(unit) {
  return `You independently check two AP Physics 1 free-response questions in ${S}/t6/frq-u${unit}.json (format of ${P}/data/frq.json). First answer every part yourself from the prompts alone, without reading the model answers or rubrics. Then compare with the models and rubrics: fix any physics error, any ambiguous prompt, any rubric point that a correct answer could miss or a wrong answer could earn, any number that does not check out (python3), and any figure that disagrees with the text (check figures with node ${S}/conv/dgcheck.js). Edit only that file, keep it valid JSON, and return what you found and fixed.`
}

const KEY = { type: 'object', properties: { key: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, answer: { type: 'number' } }, required: ['id', 'answer'] } }, problems: { type: 'number' } }, required: ['key'] }
const SOLVE = { type: 'object', properties: { answers: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, answer: { type: 'number' }, confidence: { type: 'string' }, reason: { type: 'string' }, flag: { type: 'string' } }, required: ['id', 'answer', 'confidence', 'reason'] } } }, required: ['answers'] }
const FIX = { type: 'object', properties: { decisions: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, answer: { type: 'number' }, decision: { type: 'string' } }, required: ['id', 'answer', 'decision'] } } }, required: ['decisions'] }
const NOTE = { type: 'object', properties: { notes: { type: 'string' } }, required: ['notes'] }

const A = typeof args === 'string' ? JSON.parse(args) : (args || {})
// {"units": [3]} does a whole unit; {"topics": ["3.1", "3.2"], "frq": [3]} does part of one; "notes" adds what earlier runs taught
const units = A.units || [], some = A.topics || [], frqs = units.concat(A.frq || [])
if (!units.length && !some.length && !frqs.length) throw new Error('give args.units, args.topics or args.frq')
const tasks = []
TOPICS.filter(t => units.indexOf(t[1]) >= 0 || some.indexOf(t[0]) >= 0).forEach(t => tasks.push({ kind: 'mcq', id: t[0], unit: t[1], name: t[2] }))
frqs.forEach(u => tasks.push({ kind: 'frq', unit: u }))
const results = []
let next = 0
async function lane() {
  while (next < tasks.length) {
    const t = tasks[next++]
    if (t.kind === 'mcq') {
      const w = await agent(writePrompt(t.id, t.unit, t.name), { label: 'write ' + t.id, phase: 'Questions', schema: KEY })
      const s = await agent(solvePrompt(t.id, t.name), { label: 'solve ' + t.id, phase: 'Questions', schema: SOLVE })
      const key = {}; ((w && w.key) || []).forEach(k => { key[k.id] = k.answer })
      const disputes = ((s && s.answers) || []).filter(a => key[a.id] !== a.answer || a.confidence === 'low' || (a.flag && a.flag.trim()))
      const missing = Object.keys(key).filter(id => !((s && s.answers) || []).some(a => a.id === id))
      let f = null
      if (disputes.length || missing.length) {
        const text = disputes.map(a => '- ' + a.id + ': key says ' + key[a.id] + ', checker chose ' + a.answer + ' (' + a.confidence + '): ' + a.reason + (a.flag ? ' FLAG: ' + a.flag : '')).concat(missing.map(id => '- ' + id + ': the checker gave no answer; solve it yourself')).join('\n')
        f = await agent(fixPrompt(t.id, t.name, text), { label: 'settle ' + t.id, phase: 'Questions', schema: FIX })
      }
      // whatever was in dispute is solved blind once more, as it now stands
      let still = null
      if (f) {
        const ids = disputes.map(a => a.id).concat(missing)
        const s2 = await agent(solvePrompt(t.id, t.name) + ' Solve only these questions: ' + ids.join(', ') + '.', { label: 'solve again ' + t.id, phase: 'Questions', schema: SOLVE })
        const now = {}; f.decisions.forEach(k => { now[k.id] = k.answer })
        still = ids.filter(id => { const a = ((s2 && s2.answers) || []).find(x => x.id === id); return !a || a.answer !== now[id] || (a.flag && a.flag.trim()) }).map(id => ({ id, key: now[id], checker: ((s2 && s2.answers) || []).find(x => x.id === id) || null }))
      }
      results.push({ kind: 'mcq', id: t.id, key: w && w.key, disputes: disputes.length, missing: missing.length, fix: f, still })
      log(t.id + ': ' + ((w && w.key) || []).length + ' questions, ' + disputes.length + ' disputed')
    } else {
      const w = await agent(frqPrompt(t.unit), { label: 'frq u' + t.unit, phase: 'Free response', schema: NOTE })
      const c = await agent(frqCheckPrompt(t.unit), { label: 'check frq u' + t.unit, phase: 'Free response', schema: NOTE })
      results.push({ kind: 'frq', unit: t.unit, write: w, check: c })
    }
  }
}
await parallel([() => lane(), () => lane(), () => lane()])
return results
