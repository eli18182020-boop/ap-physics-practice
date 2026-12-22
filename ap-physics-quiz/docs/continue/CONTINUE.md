# Where the AP Physics 1 lessons stand (updated December 22, 2026)

## Done and live
- Quick lessons (version 3) 1.1–1.5, 2.1–2.9, 3.1–3.5, 4.1–4.4 and 5.1–5.6 (all of Units 1–5), 6.1–6.3; the study guides, review cards and
  formula entries for Units 1–5; the equation sheet matched to the official
  printed one. The repository holds exactly what is live, plus this folder. Unfinished lessons, when there are any, are
  saved in `drafts/` here.

## Next, in this order (the owner's order: Units 6–8)
1. For each of Units 6–8: check its outline in `docs/TOPICS.md` against College Board's course document (Units 1–6 are
   checked, 7–8 are not), write and review its lessons, then its guide, review cards and formula entries.
2. Practice questions for Units 3–8 (`questions-workflow.js`, then `merge-questions.js`). Use g = 10 m/s².
Publish in small batches as reviews finish. The owner pays in usage: run one workflow at a time.

## How to restart
- Format: `docs/LESSONS_GUIDE.md`, "Version 3". Model lessons: `data/lessons/1.2.json` and `2.2.json`.
- `scripts/quick-lessons-workflow.js` is the writer-and-reviewer workflow. Arguments for the next run:
  `{"topics": ["6.1","6.2","6.3","6.4","6.5","6.6"], "scope": [6], "guides": [6], "written": [], "model": "4.3 and 5.3", "feedback": "..."}`
  (`written`: complete drafts that only need a review), then the same for each later unit.
- The scripts expect the scratch folder of the original session (`S` in each file): `S/phys` is a working copy of this app
  (put the drafts in its `data/lessons/`), `S/conv` the browser tests (they are in `tools/` here as `browser-*.js`),
  `S/t9/ced/topics/X.Y.txt` the official text for each topic. If that folder is gone, copy this app to a new one, change
  the paths, and download the course document again from apcentral.collegeboard.org (never copy its text into this app).
- A local server must serve the working copy at http://127.0.0.1:8766 for the browser tests and lesson pictures.
- Release: `par.sh` (all tests), `release.sh "LESSONS" "UNITS"`, `push.sh "subject"`, `live.py list` (files to publish),
  publish to the existing public artifact, `viewer.sh`, `live.py save`.

## What reviewers kept having to fix (pass on as "feedback")
Symbols used before they are explained; a rule repeated in a text, a caption and a key box; "notice" steps in demonstrations
that are not true in order; "steady speed" where constant velocity is meant; answer drawings beside the question (use
`answerFigures`); Go deeper items without a title of their own; `sheet: true` on something the exam does not print; cores that
fill the word limit (aim for 1,800–2,300, small topics nearer 1,500); British spelling.
