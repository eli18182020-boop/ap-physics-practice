# Writing lessons (the Learn tab)

The Learn tab teaches every topic of AP Physics 1 from the beginning, one lesson per topic in `data/topics.json`. A
lesson is the student's textbook chapter, teacher and worked-example sheet in one: someone who has never seen the
topic should be able to learn it from the lesson alone, and someone reviewing should find every detail, including the
small things teachers mention once (units, signs, notation, vocabulary, how answers are written, lab methods).

Each lesson is one file, `data/lessons/<topic>.json` (for example `data/lessons/3.2.json`).
`node tools/check-lessons.js APPDIR` checks every lesson and writes `data/lessons/index.json`, the list the tab reads.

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
| `sections` | 5–9 sections in teaching order, each with a short title and 2–12 blocks. |
| `summary`, `vocab` | Inline markup only. `vocab` has 5–15 terms, every one used in the lesson. |

### Blocks

| `kind` | Fields | Use |
| --- | --- | --- |
| `text` | `html` | The teaching itself: short paragraphs (`<p>`), lists (`<ul><li>`). Most of the lesson. |
| `figures` | `figures` (1–3) | Drawings: `fbd`, `scene`, `bars` (see `docs/DIAGRAMS.md`), `xy` graphs and `table`s (below). Never `svg`. |
| `key` | `title?`, `html` | The one or two ideas everything else rests on. One or two per lesson. |
| `equation` | `items: [{ eq, say, sheet }]` | Each relationship: `eq` (inline markup), `say` (meaning of every symbol, units, when it applies and when it does not), `sheet` (true if it is on the AP Physics 1 equation sheet in that form). |
| `example` | `title`, `problem`, `figures?`, `steps`, `answer` | A worked example: `steps` are 3–8 items, each one move with the reason for it (choose a system, draw the diagram, pick the equation, substitute with units, check the answer makes sense). |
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

## Checking

```sh
node tools/check-lessons.js APPDIR            # every lesson: structure, markup, counts; writes data/lessons/index.json
node tools/check-lessons.js APPDIR 3.2        # one lesson
node tools/check-lessons.js APPDIR --figures OUT.json   # all lesson figures, for tools/check-diagrams.js and the browser check
```
