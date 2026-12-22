# Writing lessons (the Learn tab)

The Learn tab teaches every topic of AP Physics 1 from the beginning, one lesson per topic in `data/topics.json`. A
lesson is the student's textbook chapter, teacher and worked-example sheet in one: someone who has never seen the
topic should be able to learn it from the lesson alone, and someone reviewing should find every detail, including the
small things teachers mention once (units, signs, notation, vocabulary, how answers are written, lab methods).

Each lesson is one file, `data/lessons/<topic>.json` (for example `data/lessons/3.2.json`).
`node tools/check-lessons.js APPDIR` checks every lesson and writes `data/lessons/index.json`, the list the tab reads.

**New lessons are version 3, quick lessons (`"v": 3`). Read "Version 3" next: where it differs from the rest of this
file, it wins.** The rest of the file describes the block formats, the markup rules, and the older, longer version 2.

## Version 3: quick lessons

The student asked for lessons that are quick and efficient to learn from, in words a high school student understands
right away: summarized enough to get the point across, while still explaining exactly how it works, building up from
the foundations, and helping them picture it. So a quick lesson keeps the version 2 idea (picture, idea, where the
equation comes from, how it gets set up, a demonstration, a check) and drops the length.

**The core** is what the page shows: 15–20 minutes, about 1,800–2,300 words in all, 3–6 sections. Only a
topic with three or more equations to derive needs more, and 3,000 is the limit. Shorter is better.
Everything on the topic's "Assessed" line is in the core, once.

**Go deeper** is everything else worth having: mark a block `"more": true` and the page keeps it in a closed box at the
end of its section, listed by title. Use it for extra setups and examples, a second derivation, lab methods, unusual
cases, and anything beyond the exam (say so in its first sentence). The core must make full sense without it. Aim for
at most 1,200 words of it in a new lesson; a lesson shortened from a version 2 one may keep more of the old, already
checked blocks (up to 6,000 words).

### One section

1. One picture (a figure) and one or two sentences that say what is happening in it.
2. The idea in plain words: 2–4 short sentences. One idea per section.
3. The equation, if there is one: a `derive` of 2–5 steps, each step one short move (one sentence and one equation line).
4. One use of it: a short worked example **or** a few setups, not both.
5. A quick check when the idea has a common wrong answer.

### How it reads

- Write the way a good teacher talks to a 15- or 16-year-old. Short sentences (about 12 words), everyday words, "you".
  If a simpler word works, use it. Explain a physics word in the same sentence where it first appears.
- Say each thing once. No "as we saw", no restating the figure in words, no lists of every special case.
- No text block over 90 words, and never two text blocks in a row: put a picture, an equation or a question between.
- Numbers that are easy to follow in your head (g = 10 m/s², masses like 2 kg and 5 kg), so the idea is what stands out.
- `sheet` is true only for what the exam's sheet prints. It does NOT print: v_avg = Δx/Δt, a_avg = Δv/Δt, vector
  components, F_g = mg, g = GM/r², v = 2πr/T, T = 2π/ω, F_c = mv²/r, conservation of energy or momentum, or table values
  of rotational inertia. It does print: the three constant-acceleration equations and their rotational twins, x_cm,
  a_sys = ΣF/m, |F_g| = Gm₁m₂/r², |F_f| ≤ |μF_N|, F_s = −kΔx, a_c = v²/r, K, W = Fd cos θ, ΔK = ΣW, U_s, U_G, ΔU_g = mgΔy,
  P_avg, P_inst, p = mv, F_net = Δp/Δt, J = F_avgΔt = Δp, v_cm, v = rω, a_T = rα, τ, I = Σmr², I′ = I_cm + Md², α = Στ/I,
  K = ½Iω², W = τΔθ, L = Iω, L = rmv sin θ, ΔL = τΔt, Δx_cm = rΔθ, T = 1/f, T_s, T_p, x = A cos(2πft), x = A sin(2πft),
  ρ, P = F/A, P = P₀ + ρgh, P_gauge = ρgh, F_b = ρVg, A₁v₁ = A₂v₂, Bernoulli, and the sines of 0, 30, 37, 45, 53, 60, 90°.
- `"beyond": true` on an equation item or derivation (only under Go deeper, with `sheet: false`) labels it as beyond the exam.
- `"work": true` on an equation item or derivation (with `sheet: false`) marks a special case that students should work out
  from the general rules, not memorize, such as the acceleration of two blocks on a pulley. The label then says "work it
  out" instead of "know it". Every derivation under Go deeper gets that label by itself.
- American spelling, as College Board writes it: labeled, gray, meter, center, traveled, modeled.
- Explanations of checks: one sentence on why the answer is right, then a few words for each wrong choice.

### Counts for the core

| Part | How many |
| --- | --- |
| `intro` | at most 90 words: one familiar situation and the question it raises |
| `goals` | 3–5 |
| `derive` | 1–5, one for each equation the exam gives or expects, `when` and `sense` one sentence each |
| `setups` | 1–2 blocks, 3–6 items in each, chosen to be different from each other |
| `example` | 2–3, with 3–5 short steps |
| `demo` | 1–2, each showing one relationship; `notice` has 2–3 points |
| `check` | 3–5, spread through the lesson |
| figures | at least 3, beside the idea they show |
| `trap` | 1–3, two sentences each: the mistake, the fix |
| `detail` | 1–2: units, signs, notation and typical values, as a short list |
| `exam` | exactly 1, at the end: how AP asks it and what earns the points, as 3–5 bullets |
| `summary` | 4–8 bullets, one sentence each |
| `vocab` | 3–10 terms |
| `recall` | 6–10 cards |

`minutes` is honest time for the core only (at most 25). Reviews and the recap page use only the core.

## Format

```json
{
  "topic": "3.2",
  "unit": 3,
  "title": "Work",
  "minutes": 30,
  "intro": "<p>Two or three short paragraphs: what this topic is about, why it matters, where it shows up.</p>",
  "goals": ["Calculate the work done by a constant force at any angle to the motion.", "..."],
  "before": ["2.2", "2.5"],
  "sections": [
    { "title": "What physicists mean by work",
      "blocks": [
        { "kind": "text", "html": "<p>...</p><p>...</p>" },
        { "kind": "figures", "figures": [ { "type": "scene", "alt": "...", "caption": "...", "items": [] } ] },
        { "kind": "key", "title": "The big idea", "html": "<p>...</p>" },
        { "kind": "equation", "items": [ { "eq": "<i>W</i> = <i>F</i><i>d</i> cos <i>θ</i>", "say": "What each symbol means, its units, and when the equation applies.", "sheet": true } ] },
        { "kind": "example", "title": "Pulling a sled", "problem": "<p>...</p>", "figures": [],
          "steps": ["<p>Step 1 ...</p>", "<p>Step 2 ...</p>"], "answer": "<p><i>W</i> = 520 J</p>" },
        { "kind": "check", "q": "<p>...</p>", "choices": ["...", "...", "...", "..."], "answer": 2,
          "explain": "<p>Why the right choice is right, and what each wrong choice gets wrong.</p>" },
        { "kind": "trap", "title": "Mistake: ...", "html": "<p>...</p>" },
        { "kind": "detail", "title": "Units: the joule", "html": "<p>...</p>" },
        { "kind": "exam", "title": "How the AP exam asks this", "html": "<p>...</p>" },
        { "kind": "lab", "title": "In the lab", "html": "<p>...</p>" }
      ] }
  ],
  "summary": ["6–12 bullets: everything to remember, one or two sentences each."],
  "vocab": [ { "term": "work", "def": "Energy transferred to or from a system by a force acting through a displacement." } ]
}
```

| Field | Rules |
| --- | --- |
| `topic`, `unit`, `title` | As in `data/topics.json` (the title may be the topic name). The file name is the topic id. |
| `minutes` | Honest reading-and-doing time, usually 20–45. |
| `intro` | Rich text, 60–200 words. Starts from something familiar. |
| `goals` | 4–8 "you will be able to" lines, matching what AP asks (plain text, inline markup allowed). |
| `before` | Topic ids the student should know first (earlier topics only); may be empty. |
| `sections` | 5–9 sections (version 2: up to 12) in teaching order, each with a short title and 2–14 blocks. |
| `v` | `2` for a version 2 lesson (below); leave it out for a first-version lesson. |
| `summary`, `vocab` | Inline markup only. `vocab` has 5–15 terms, every one used in the lesson. |

### Blocks

| `kind` | Fields | Use |
| --- | --- | --- |
| `text` | `html` | The teaching itself: short paragraphs (`<p>`), lists (`<ul><li>`). Most of the lesson. |
| `figures` | `figures` (1–3) | Drawings: `fbd`, `scene`, `bars` (see `docs/DIAGRAMS.md`), `xy` graphs and `table`s (below). Never `svg`. |
| `key` | `title?`, `html` | The one or two ideas everything else rests on. One or two per lesson. |
| `equation` | `items: [{ eq, say, sheet }]` | Each relationship: `eq` (inline markup), `say` (meaning of every symbol, units, when it applies and when it does not), `sheet` (true if it is on the AP Physics 1 equation sheet in that form). |
| `example` | `title`, `problem`, `figures?`, `steps`, `answer`, `answerFigures?` | A worked example (`answerFigures` appear only with the answer: use them for the finished free-body diagram or graph the student is asked to draw): `steps` are 3–8 items, each one move with the reason for it (choose a system, draw the diagram, pick the equation, substitute with units, check the answer makes sense). |
| `check` | `q`, `choices` (4), `answer` (0-based index), `explain`, `figures?` | A quick question the student answers before reading on. `explain` says why the answer is right and what mistake leads to each wrong choice. |
| `trap` | `title?`, `html` | A common mistake: what students do, why it is wrong, how to avoid it. |
| `detail` | `title?`, `html` | The small things: units and conversions, sign conventions, notation, vocabulary, typical sizes, rounding, what the equation sheet calls a symbol. |
| `exam` | `title?`, `html` | How AP questions test this (multiple choice and free response) and how to write a full-credit answer: claim, evidence, reasoning; "derive" means start from a fundamental equation; label diagrams. |
| `lab` | `title?`, `html` | Experiments for this topic: what to measure and with what, controlled variables, which graph to make and how to linearize it, what the slope means, sources of error. |

### Rich text

Only these tags: `<p> <br> <ul> <ol> <li> <i> <b> <em> <strong> <sub> <sup>`. Inline fields (titles, terms, goals,
choices, equation `eq`, summary bullets, vocabulary) use only `<i> <b> <sub> <sup>`. Variables in italics with
subscripts (`<i>v</i><sub>0</sub>`, `<i>F</i><sub>N</sub>`, `<i>ω</i>`). Real minus sign `−` (U+2212), `×`, `·`,
`√`, `Δ`, `θ`, `π`, `ρ`, `τ`, `ω`, `α`, `μ`, `²` or `<sup>2</sup>`. Units after a space (`9.8 m/s<sup>2</sup>`). No
Markdown (`**`, `#`, backticks), no LaTeX (`\frac`, `$`), no `^` or `_` for powers and subscripts, no other HTML.
Fractions inline: `<i>mv</i><sup>2</sup>/<i>r</i>` or "½<i>mv</i><sup>2</sup>".

### Graphs and tables

```json
{ "type": "xy", "alt": "Velocity against time: a straight line from 0 to 12 m/s over 4 s.", "caption": "...",
  "xLabel": "Time (s)", "yLabel": "Velocity (m/s)", "x": { "min": 0, "max": 5 }, "y": { "min": 0, "max": 15 },
  "series": [ { "pts": [[0, 0], [4, 12], [5, 12]], "mode": "line" } ],
  "marks": [ { "x": 4, "y": 12, "text": "A" } ] }
```

A mark's label finds its own free spot. Where lines cross on every side, set it by hand: `"at": [14, 9, "start"]` (pixels right
and down from the point, then `start`, `middle` or `end`).

`mode` is `line` (straight segments), `curve` (smooth through the points: give 13–33 points for a sine curve),
`points`, or `points line`. Several series get `name` (a key) and may be `dash: true`. Axis `ticks: [..]` sets the
tick values, `ticks: "none"` hides numbers (a sketch graph).

```json
{ "type": "table", "alt": "...", "caption": "...", "headers": ["Mass (kg)", "Period (s)"], "rows": [["0.20", "0.89"], ["0.40", "1.26"]] }
```

## What a good lesson does

1. **Teaches, in order.** Start from what the student already knows, build one idea at a time, and explain *why*
   each rule is true (where it comes from, what it means physically), not only what to do. Use "you". Short sentences.
   Define every word the first time it is used.
2. **Covers everything.** Every "Assessed" item for the topic in `docs/TOPICS.md`, each taught in its own words with an
   example, plus the small things: units (and how to check units), sign conventions and choosing positive, scalar or
   vector, notation the AP exam and its equation sheet use, typical values (g, the density of water, atmospheric
   pressure), proportional reasoning ("if the speed doubles, ..."), limiting cases, graphs (slope and area meaning),
   diagrams (free-body, energy bar charts, momentum bar charts) and how to draw them, and the lab methods for the
   topic. Stay inside the course: nothing listed as not assessed, no calculus, and in Units 1–2 nothing from later
   units (no energy, momentum, torque or rotation).
3. **Shows it.** At least 4 figures, each placed where the text needs it. At least 3 worked examples: one about
   reasoning without numbers (compare, rank or predict), one calculation, and one symbolic or graph problem (derive an
   expression, read or sketch a graph), with a figure where there is a situation to draw.
4. **Checks understanding.** At least 4 `check` questions spread through the lesson (not all at the end), each aimed at
   a real misconception, with 4 choices and an explanation of every wrong choice.
5. **Warns.** At least 2 `trap` blocks, 2 `detail` blocks, 1 `exam` block, and a `lab` block where the topic has
   experiments.
6. **Is exact.** Every number worked out and checked (`python3 -c`), with units and sensible significant figures.
   g = 9.8 m/s² unless an example says it uses 10 m/s². Figures agree with the text and their numbers (forces add up,
   bars total correctly, graphs have the right slopes and areas).
7. **Length.** 2,500–6,000 words of lesson text. Long enough to teach from scratch; no filler.

## Version 2: teach from the ground up

The student learns best from the fundamentals: why something works, seeing an equation built from a picture, a graph
or a definition with plain logic, then seeing the many ways it gets set up, then playing with it. They also want to
remember it for years. A version 2 lesson has `"v": 2` and adds three block kinds and a `recall` list.

### Teaching order inside each section

1. **The picture first.** A situation the student can see (a `scene`, a graph, a table of measurements, a motion
   diagram) and a question it raises.
2. **The idea in words**, from what they already know. No equation yet.
3. **The equation, derived** (`derive`): each step one move with its reason, from a definition, a graph (slope or
   area), a diagram (components from a right triangle, Newton's second law from a free-body diagram) or a pattern in
   data. Say when it applies and when it does not, what every symbol means with units, and a sense check (units,
   a limiting case, proportional reasoning).
4. **Ways it gets set up** (`setups`): the same equation in 3–8 different situations the exam uses, each showing the
   set-up line(s): which quantity is known, which sign, which form, which is solved for. Include symbolic set-ups and
   one where the equation does *not* apply and why.
5. **Worked examples** (`example`), then a quick `check`.
6. **A demonstration** (`demo`) where moving a slider shows the relationship: a graph that redraws, values that
   update, a table or drawing that changes.

Derive every equation that can be derived at this level (kinematics from the definitions and the area under a
velocity graph; components from trigonometry; Newton's second law set-ups from free-body diagrams; centripetal
acceleration from the geometry of a circle at the level AP uses; work from force and displacement; and so on). If a
relationship is experimental or a definition (Hooke's law, friction, Newton's law of gravitation), say so and show
the evidence instead: the graph of measurements whose slope gives the constant.

### `derive`

```json
{ "kind": "derive", "title": "Where <i>v</i> = <i>v</i><sub>0</sub> + <i>at</i> comes from",
  "start": "<p>What we start from: the definition of acceleration.</p>",
  "steps": [ { "text": "<p>The reason for this move.</p>", "eq": "<i>a</i> = Δ<i>v</i>/Δ<i>t</i>", "figures": [] } ],
  "result": "<i>v</i> = <i>v</i><sub>0</sub> + <i>at</i>", "sheet": true,
  "symbols": [ { "sym": "<i>v</i><sub>0</sub>", "means": "velocity at <i>t</i> = 0", "unit": "m/s" } ],
  "when": "<p>When it applies, and when it does not.</p>",
  "sense": "<p>A units check and a limiting case.</p>" }
```

The student sees `start`, then the steps one at a time ("Next step"), then the result with its symbols. 2–10 steps;
`eq` and `figures` are optional per step (a graph or diagram where the step uses one). `sheet` says whether the
result is on the AP Physics 1 equation sheet in this form. The recap page lists every derived result with its
symbols and `when`, so make them complete.

### `setups`

```json
{ "kind": "setups", "title": "Setting up <i>v</i> = <i>v</i><sub>0</sub> + <i>at</i>", "intro": "<p>...</p>",
  "items": [ { "title": "Ball thrown straight up", "situation": "<p>...</p>", "figures": [],
               "setup": ["0 = 12 m/s + (−9.8 m/s<sup>2</sup>)<i>t</i>", "<i>t</i> = 1.2 s"],
               "note": "<p>Why: at the top the velocity is zero; up is positive so <i>a</i> is negative.</p>" } ] }
```

3–10 items, each hidden until "Show the setup" so the student can try it first. `setup` lines are inline markup
(one equation per line). Cover the variety: from rest, stopping, negative signs, two objects, a graph to read, a
symbolic answer, a units conversion, choosing between equations, a case where the equation does not apply.

### `demo`

```json
{ "kind": "demo", "title": "...", "intro": "<p>Move the sliders, or press Play.</p>",
  "params": [ { "id": "v0", "label": "Initial velocity", "sym": "<i>v</i><sub>0</sub>", "min": -10, "max": 10, "step": 0.5, "value": 6, "unit": "m/s" } ],
  "values": [ { "id": "v", "label": "Velocity now", "sym": "<i>v</i>", "expr": "v0 + a*t", "unit": "m/s", "digits": 1 } ],
  "plots": [ { "alt": "Velocity against time for v0 = {v0} m/s", "xLabel": "Time (s)", "yLabel": "Velocity (m/s)",
               "x": { "min": 0, "max": 6 }, "y": { "min": -40, "max": 40 },
               "curves": [ { "name": "v(t)", "y": "v0 + a*t", "var": "t" } ],
               "points": [ { "x": "t", "y": "v", "text": "now" } ] } ],
  "figures": [ { "type": "table", "alt": "...", "headers": ["t (s)", "v (m/s)"], "rows": [["{t|1}", "{v|1}"]] } ],
  "play": { "param": "t", "seconds": 4 },
  "notice": ["<p>What to notice: the slope of the line is <i>a</i>.</p>"] }
```

- `params` are sliders (1–6): `id` (letters and digits), `label`, optional `sym`, numbers `min` `max` `step`
  `value`, and `unit` as **plain text** (`m/s²`, not markup).
- `values` are worked out from the sliders in order; each `expr` may use the sliders and the values listed above it.
  `digits` is decimal places; `hide: true` keeps a helper value off the readout.
- Formulas (`expr`, curve `y`/`x`/`from`/`to`, point `x`/`y`, "=formula" strings, `{formula}` or `{formula|1}`
  placeholders in text): `+ − * / ^`, parentheses, comparisons, `&& || !`, `pi`, `e`, and `sin cos tan` (radians),
  `sind cosd tand asind acosd atand atan2d` (degrees), `sqrt abs exp ln log floor ceil round sign min max hypot pow
  clamp`, and `if(condition, a, b)`. `0/0` gives "not a number", shown as "—" (use it for "no answer here").
- `plots` are graphs redrawn as the sliders move: each curve sweeps `var` (default `x`, may be a slider's id) across
  the x axis, or from `from` to `to`; `points` mark single points. Axis limits are numbers or "=formula" strings.
  Pick axis ranges that keep the curves on the graph at every slider setting.
- `figures` are ordinary figures (any type in `docs/DIAGRAMS.md`, or `xy`/`table`) where any string may be
  "=formula" (becomes a number) or contain `{formula}` placeholders: a `scene` whose arrow lengths follow the
  sliders, an `fbd` whose force sizes follow the mass, a `bars` chart, a table of values.
- `play` sweeps one slider from its current value to its end over `seconds`. `notice` lists what to look for.

The checker compiles every formula and draws every plot and figure at the start, with each slider at each end, and
with all sliders at their lowest and highest, so a demonstration cannot break while the student plays with it.

### `recall` (Test yourself)

```json
"recall": [ { "q": "<p>Where does <i>v</i> = <i>v</i><sub>0</sub> + <i>at</i> come from?</p>", "a": "<p>...</p>" } ]
```

8–16 short questions answered from memory (top level, after `vocab`). Mix: where an equation comes from, when it
applies, what a graph's slope or area means, a sign rule, a typical value, a quick prediction, a definition, a
common mistake. Answers are one to three sentences. Review sessions show three of them at a time, days and weeks
later, so each card must make sense on its own, without the lesson in front of the student.

### Version 2 minimums

At least 1 `derive` (and one for every derivable equation, usually 2–5), 1 `setups` block with at least 3 items in
all (usually 2–3 blocks with 4–6 items each), 1 `demo` (usually 1–3), and 8–16 `recall` cards; still at least 3
worked examples, 4 checks, 4 figures, 2 traps, 2 details and 1 exam block. Up to 12 sections and about 11,000 words: teach everything the topic needs, but cut anything said twice.

## Checking

```sh
node tools/check-lessons.js APPDIR            # every lesson: structure, markup, counts; writes data/lessons/index.json
node tools/check-lessons.js APPDIR 3.2        # one lesson
node tools/check-lessons.js APPDIR --figures OUT.json   # all lesson figures, for tools/check-diagrams.js and the browser check
```
