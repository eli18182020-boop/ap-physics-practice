export const meta = {
  name: 'ap-physics-quick-lessons',
  description: 'Write or shorten AP Physics 1 lessons to the quick-lesson format (version 3: 15-20 minutes, plain words, extras under Go deeper), each independently reviewed; optional scope check and unit guides',
  phases: [
    { title: 'Scope', detail: 'compare the topic outline of later units with the official course document' },
    { title: 'Lessons', detail: 'shorten or write, then review, each topic in order, three lanes' },
    { title: 'Guides', detail: 'study-guide section, review cards and formula entries per unit' },
  ],
}

const S = '/tmp/claude-0/s/039514690110/scratchpad'
const P = S + '/phys'
const UNITS = { 1: 'Kinematics', 2: 'Force and Translational Dynamics', 3: 'Work, Energy, and Power', 4: 'Linear Momentum', 5: 'Torque and Rotational Dynamics', 6: 'Energy and Momentum of Rotating Systems', 7: 'Oscillations', 8: 'Fluids' }
const NAMES = {
  '1.1': 'Scalars and Vectors', '1.2': 'Displacement, Velocity, and Acceleration', '1.3': 'Representing Motion', '1.4': 'Reference Frames and Relative Motion', '1.5': 'Vectors and Motion in Two Dimensions',
  '2.1': 'Systems and Center of Mass', '2.2': 'Forces and Free-Body Diagrams', '2.3': "Newton's Third Law", '2.4': "Newton's First Law", '2.5': "Newton's Second Law", '2.6': 'Gravitational Force', '2.7': 'Kinetic and Static Friction', '2.8': 'Spring Forces', '2.9': 'Circular Motion',
  '3.1': 'Translational Kinetic Energy', '3.2': 'Work', '3.3': 'Potential Energy', '3.4': 'Conservation of Energy', '3.5': 'Power',
  '4.1': 'Linear Momentum', '4.2': 'Change in Momentum and Impulse', '4.3': 'Conservation of Linear Momentum', '4.4': 'Elastic and Inelastic Collisions',
  '5.1': 'Rotational Kinematics', '5.2': 'Connecting Linear and Rotational Motion', '5.3': 'Torque', '5.4': 'Rotational Inertia', '5.5': "Rotational Equilibrium and Newton's First Law in Rotational Form", '5.6': "Newton's Second Law in Rotational Form",
  '6.1': 'Rotational Kinetic Energy', '6.2': 'Torque and Work', '6.3': 'Angular Momentum and Angular Impulse', '6.4': 'Conservation of Angular Momentum', '6.5': 'Rolling', '6.6': 'Motion of Orbiting Satellites',
  '7.1': 'Defining Simple Harmonic Motion', '7.2': 'Frequency and Period of SHM', '7.3': 'Representing and Analyzing SHM', '7.4': 'Energy of Simple Harmonic Oscillators',
  '8.1': 'Internal Structure and Density', '8.2': 'Pressure', '8.3': "Fluids and Newton's Laws", '8.4': 'Fluids and Conservation Laws',
}
const A = args || {}
const TOPICS = (A.topics || []).filter(id => NAMES[id])
const LONG = A.long || []       // topics that have a long version 2 lesson in S/t9/long to shorten
const WRITTEN = A.written || [] // topics whose version 3 draft is complete: review only
const GUIDES = A.guides || []   // unit numbers whose guide material to write after their lessons
const SCOPE = A.scope || []     // unit numbers whose TOPICS.md section to check against the official text first
const FEEDBACK = A.feedback || '' // what was learned from the first quick lessons
const unitOf = id => +id.split('.')[0]

const STUDENT = `The student, in their own words: "is it in a way a highschooler would understand exactly? Also the topics each covers should be easy to learn quickly and efficiently and should not be extremely long, they should be summarized enough to get the point across and help explain exactly how it works, I enjoy that it builds off the foundations though and helps you visualize so keep it". Earlier they asked to see where equations come from, why they work, and examples of the different ways equations get set up, and to be able to remember it all long term. They take AP Physics 1 (algebra-based) and study alone on a phone or Chromebook.`
const scopeLine = id => unitOf(id) <= 2
  ? 'The student\'s semester final covers Units 1 and 2. Use nothing from later units (no energy, work, power, momentum, impulse, torque, rotation, oscillations or fluids; springs are Hooke\'s law only). Anything marked "Beyond the exam" or "Class: not yet" in TOPICS.md goes under Go deeper, labelled as such.'
  : 'This unit comes after Units 1 and 2 and any earlier units: build on those by name, and use nothing from later units.'

const RIGHT = `Things earlier lessons got wrong, so get them right:
- Never use a method, equation or term before the section that teaches it. Define a term where it first appears.
- Every printed intermediate value must give the next printed value when recomputed from what is printed. Give final answers to the significant figures of the data.
- Limiting cases and claims exactly right. "sheet" is true only if P/ref.js (the app's copy of the AP equation sheet) prints the result in that form.
- Text must match its figures. Dimension labels need a line or bracket.
- In demonstrations prefer axes fixed over the slider's whole range, so the change is visible.
- Free-body diagrams show the forces themselves, starting on the dot, never components.
- g = 10 m/s² throughout (the AP exam and this student's class use it). When you shorten an older lesson that used 9.8, change every number that depends on it, in text, figures and demonstration formulas, and recompute with python3.`

const TOOLS = (id, sub) => `Tools (run them, and fix what they find; run independent ones at the same time):
- node P/tools/check-lessons.js P ${id} --figures S/t9/work/${id}/${sub}figs.json   must end with "0 with problems". It enforces the version 3 limits on the core and reports core words, Go deeper words and reading grade. Follow "note" lines too.
- node S/conv/dgview.js P S/t9/work/${id}/${sub}figs.json S/t9/work/${id}/${sub}view   draws every static figure (add --dark once at the end). Fix every LOOK line; open several PNG files with the Read tool.
- node S/conv/lessonshot.js ${id} S/t9/work/${id}/${sub}shots   opens the lesson in the real app and saves whole.png (the page as the student first sees it, extras closed) and pictures of each derivation, worked example, setups block, demonstration (start, sliders lowest, sliders highest), the recall cards and the recap; it reports page errors and sideways scrolling on a phone (add --dark once at the end). Open whole.png and the others with the Read tool.
- python3 for every number: examples, setups, checks, captions, figure values, and demonstration formulas at a few settings.
If the local server at http://127.0.0.1:8766 does not answer, start it with: nohup setsid python3 -m http.server 8766 --bind 127.0.0.1 --directory P >/dev/null 2>&1 &   (never stop it; others use it).`

const READ = id => `Read first:
- P/docs/LESSONS_GUIDE.md: "Version 3: quick lessons" is the format and wins wherever it differs; then the block formats and markup rules in the rest of the file.
- The ${id} entry in P/docs/TOPICS.md (the scope, as this app uses it) and S/t9/ced/topics/${id}.txt (College Board's own text for the topic, extracted from a PDF, so ignore layout noise and anything after the topic ends). The core must teach every "Assessed" item. Use the official text only to check coverage: write everything in your own words and copy none of its sentences.
- P/docs/DIAGRAMS.md for the figure formats you use.`

function writePrompt(id) {
  const long = LONG.indexOf(id) >= 0, unit = unitOf(id)
  return `You are making one quick lesson for a student's AP Physics 1 study app: topic ${id} "${NAMES[id]}" (Unit ${unit}: ${UNITS[unit]}), in the version 3 format.
P=${P} is the app folder and S=${S} the scratch folder; use absolute paths.

${STUDENT}

${READ(id)}
${long ? `- S/t9/long/${id}.json: the long version 2 lesson for this topic, already checked for physics${id === '2.2' || id === '2.3' ? ' (its review was not finished, so check its numbers and claims yourself)' : ''}. It takes over an hour; that is what the student said is too long.

Make the quick lesson from it and write it to P/data/lessons/${id}.json with "v": 3 (replacing the long one there; the copy in S/t9/long stays). Do not trim it line by line. First decide the 3–6 ideas a student must walk away with and the best single picture, derivation, demonstration and use for each; build the core from those, rewriting the words to be shorter and plainer. Reuse the long lesson's figures, demonstrations and derivations where they are good, simplified if you can. Then keep the most useful of the leftover checked blocks as "more": true in the matching sections (extra setups, examples, derivations, lab), and drop what repeats.` : `
Write P/data/lessons/${id}.json from scratch with "v": 3. First decide the 3–6 ideas a student must walk away with and the best single picture, derivation, demonstration and use for each; build the core from those. Look at a finished version 3 lesson in P/data/lessons/ (${A.model || '1.2 and 2.2'}) for the voice to match. Put a few extras worth having under "more": true.`}

${scopeLine(id)}
${FEEDBACK ? '\nWhat was learned from the first quick lessons:\n' + FEEDBACK + '\n' : ''}
${RIGHT}

${TOOLS(id, '')}

Before you finish, read your core once from top to bottom as a 15-year-old who has never seen the topic: is anything unclear, said twice, or longer than it needs to be? Fix it.
Edit no file in P other than P/data/lessons/${id}.json. Put scratch files only in S/t9/work/${id}/ (if it already holds files, an earlier writer was cut off: use what helps, after checking it). Return the summary.`
}

function reviewPrompt(id) {
  const unit = unitOf(id)
  return `You are the independent reviewer of one quick lesson in a student's AP Physics 1 study app: topic ${id} "${NAMES[id]}" (Unit ${unit}: ${UNITS[unit]}). P=${P} is the app folder and S=${S} the scratch folder; use absolute paths. The lesson is P/data/lessons/${id}.json, written by someone else. If it does not exist or does not have "v": 3, return at once saying so.

${STUDENT}

${READ(id)}

Assume it has mistakes and find them. Check each of these and fix what you find directly in the file, without making the lesson longer:
1. Read it as the student. Go through whole.png and the JSON from the top as a 15-year-old who has never seen the topic. Note every place where you would be lost, bored, or would have to read twice, every word a high school student might not know, every sentence that could go. Fix those first. The core must be possible to learn in 15–20 minutes, and must still explain exactly how things work, from the foundations, with pictures.
2. Physics. Every statement correct and precise for AP Physics 1. Recompute every number with python3 (examples, setups, checks, captions, figure values, forces adding to m·a, slopes and areas). Every check's "answer" index is the right choice and its explanation is right. Units, signs and significant figures consistent.
3. Derivations. Each step valid, one short move with its reason, from a true starting point, with nothing skipped that a beginner needs; result, symbols, units, "when" and "sheet" correct.
4. Coverage. List each "Assessed" item for ${id} and find where the core teaches it. Add what is missing in as few words as possible, and cut something else if it no longer fits. ${scopeLine(id)}
5. Demonstrations. Formulas right at several settings, graphs readable at every slider setting, "notice" points true.
6. Go deeper. Each extra is correct, titled so the student can tell whether they want it, and not needed to follow the core.
7. Recall cards and summary. Each makes sense alone, weeks later, and together they cover the core.
8. How it looks. ${TOOLS(id, 'review/').replace('Tools (run them, and fix what they find; run independent ones at the same time):\n', '')}

${RIGHT}

At the end node P/tools/check-lessons.js P ${id} must report 0 problems. Edit no file in P other than P/data/lessons/${id}.json. Put scratch files only in S/t9/work/${id}/review/. Return what you found and fixed, and your honest answer to: would a high school student understand this quickly?`
}

const scopePrompt = u => `Correct one section of the topic outline of a student's AP Physics 1 study app: "Unit ${u}" (${UNITS[u]}) in ${P}/docs/TOPICS.md. The outline decides what lessons and questions teach, and parts of it were written from memory. College Board's own text for each topic is in ${S}/t9/ced/topics/${u}.N.txt (extracted from a PDF: ignore layout noise and anything after a topic ends; equations may be garbled, so check them against ${P}/ref.js and physics). Look at the Unit 1 and 2 sections, which are already corrected, for the style.
For each topic of Unit ${u}: make sure "Assessed" lists every essential-knowledge point (in your own words, compactly, copying no sentences) and nothing that is not there; put boundary statements into "Not assessed" or as limits; correct any wrong equation, sign, limit or exam weight. Edit only the Unit ${u} section of that file. Return what was wrong.`

function guidePrompt(unit) {
  const early = unit <= 2
  const ids = Object.keys(NAMES).filter(id => unitOf(id) === unit).join(', ')
  const fmt = `{"unit": ${unit}, "title": "${UNITS[unit]}", "weight": "share of the AP exam, e.g. 18–23%",
 "overview": "<p>2–3 sentences: what the unit is about and how its ideas connect.</p>",
 "topics": [{"id": "${ids.split(', ')[0]}", "name": "topic name", "points": ["4–6 exact, compact bullets per topic"]}],
 "examTypes": ["5–8 kinds of question that keep coming up for this unit"],
 "traps": ["5–7 traps, each one or two short sentences: the mistake, then the fix"]}`
  const common = `Write for a high school student: short, plain sentences. Text rules (as in P/docs/NOTES_GUIDE.md): inline markup only (<i> <b> <sub> <sup>), variables in italics with subscripts, real minus sign −, units after a space; no Markdown, LaTeX, ^ or _. g = 10 m/s². Every number checked with python3; every statement correct for AP Physics 1. Check that each file parses with: node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" FILE`
  if (early) return `You are improving the study guide of a student's AP Physics 1 app for Unit ${unit}: ${UNITS[unit]} (topics ${ids}). The student's semester final covers Units 1 and 2.
P=${P}; use absolute paths. The current guide is static HTML in P/tabs.js (const STUDY, the section headed "Unit ${unit}"); P/data/guide/u1.json is the finished Unit 1 guide, for style. The scope is the Unit ${unit} section of P/docs/TOPICS.md (nothing from later units). Lessons are in P/data/lessons/ and review cards in P/data/notes.json; stay consistent with them.
Write P/data/guide/u${unit}.json in this format:
${fmt}
Keep what is right in the current section, fix what is wrong or vague, and add what is missing. This is the one-page review, not the lesson, so stay concise.
${common}
Edit no other file. Return a short summary.`
  return `You are writing the review material of a student's AP Physics 1 app for Unit ${unit}: ${UNITS[unit]} (topics ${ids}).
P=${P}; use absolute paths. The scope is the Unit ${unit} section of P/docs/TOPICS.md. Lessons for these topics are in P/data/lessons/; stay consistent with them. Look at P/data/guide/u1.json, the cards in P/data/notes.json and LIST in P/formulas.js for depth and voice.
Write three files:
1. P/data/guide/u${unit}.json, in this format:
${fmt}
2. P/data/notes-u${unit}.json: one review card per topic (${ids}), a JSON array in the format of P/docs/NOTES_GUIDE.md (ignore its scope sentence: the scope is TOPICS.md Unit ${unit}). Set "unit": ${unit}.
3. P/data/formulas-u${unit}.json: a JSON array with an entry for every relationship in Unit ${unit}, in the format of LIST in P/formulas.js: {"t": topic id, "name", "sheet": true only if P/ref.js (the AP equation sheet) gives it in this form, "f": the formula, "sym": what the symbols mean (with units), "use": when to use it, "trap": the usual mistake}.
${common}
Edit no other file. Return a short summary.`
}

const W_SCHEMA = { type: 'object', properties: { topic: { type: 'string' }, written: { type: 'boolean' }, coreWords: { type: 'number' }, moreWords: { type: 'number' }, minutes: { type: 'number' }, readingGrade: { type: 'number' }, ideas: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' } }, required: ['topic', 'written', 'notes'] }
const R_SCHEMA = { type: 'object', properties: { topic: { type: 'string' }, found: { type: 'array', items: { type: 'string' } }, fixed: { type: 'array', items: { type: 'string' } }, remaining: { type: 'array', items: { type: 'string' } }, coreWords: { type: 'number' }, checkerProblems: { type: 'number' }, understandable: { type: 'string' } }, required: ['topic', 'found', 'fixed', 'remaining', 'understandable'] }
const G_SCHEMA = { type: 'object', properties: { unit: { type: 'number' }, files: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' } }, required: ['unit', 'files', 'notes'] }
const S_SCHEMA = { type: 'object', properties: { unit: { type: 'number' }, corrected: { type: 'array', items: { type: 'string' } } }, required: ['unit', 'corrected'] }

const tasks = []
const scoped = {}
const addScope = u => { if (SCOPE.indexOf(u) >= 0 && !scoped[u]) { scoped[u] = true; tasks.push({ kind: 'scope', unit: u }) } }
TOPICS.forEach((id, i) => {
  const u = unitOf(id)
  addScope(u)
  tasks.push({ kind: 'lesson', id })
  if (!TOPICS.slice(i + 1).some(x => unitOf(x) === u) && GUIDES.indexOf(u) >= 0) tasks.push({ kind: 'guide', unit: u })
})
SCOPE.forEach(addScope)
GUIDES.forEach(u => { if (!tasks.some(t => t.kind === 'guide' && t.unit === u)) tasks.push({ kind: 'guide', unit: u }) })

const results = [], scopeRuns = {}
let next = 0, halted = false
async function lane() {
  while (!halted && next < tasks.length) {
    const t = tasks[next++]
    if (t.kind === 'scope') {
      scopeRuns[t.unit] = agent(scopePrompt(t.unit), { label: 'scope u' + t.unit, phase: 'Scope', schema: S_SCHEMA })
      const s = await scopeRuns[t.unit]
      results.push({ kind: 'scope', unit: t.unit, result: s })
      if (!s) { halted = true; log('scope u' + t.unit + ' did not finish: stopping new work'); break }
      log('unit ' + t.unit + ' outline checked: ' + s.corrected.length + ' corrections')
    } else if (t.kind === 'lesson') {
      if (scopeRuns[unitOf(t.id)]) await scopeRuns[unitOf(t.id)] // the outline of its unit comes first
      const w = WRITTEN.indexOf(t.id) >= 0 ? { topic: t.id, written: true, notes: 'draft finished in an earlier run' } : await agent(writePrompt(t.id), { label: 'write ' + t.id, phase: 'Lessons', schema: W_SCHEMA })
      if (!w) { results.push({ kind: 'lesson', id: t.id, stopped: 'write' }); halted = true; log('write ' + t.id + ' did not finish: stopping new work'); break }
      const r = await agent(reviewPrompt(t.id), { label: 'review ' + t.id, phase: 'Lessons', schema: R_SCHEMA })
      results.push({ kind: 'lesson', id: t.id, write: w, review: r, stopped: r ? null : 'review' })
      if (!r) { halted = true; log('review ' + t.id + ' did not finish: stopping new work'); break }
      log('lesson ' + t.id + ' done' + (r.remaining.length ? ' (' + r.remaining.length + ' open points)' : ''))
    } else {
      const g = await agent(guidePrompt(t.unit), { label: 'guide u' + t.unit, phase: 'Guides', schema: G_SCHEMA })
      results.push({ kind: 'guide', unit: t.unit, result: g })
      if (!g) { halted = true; log('guide u' + t.unit + ' did not finish: stopping new work'); break }
      log('unit ' + t.unit + ' guide done')
    }
  }
}
await parallel([() => lane(), () => lane(), () => lane()])
const notDone = tasks.slice(next).map(t => t.kind === 'lesson' ? t.id : t.kind + ' u' + t.unit)
if (notDone.length) log('not started: ' + notDone.join(' '))
return { results, notStarted: notDone }