# Where the AP Physics 1 lessons stand (saved December 22, 2026, 04:20 UTC)

Work was paused on purpose because the owner was about to run out of usage. Nothing is half-published.

## Done and live
- Live site version `1797912668-9b50`: quick lessons (version 3) 1.1–1.5, 2.1, 2.2, 2.3; Unit 1 study guide; the
  equation sheet matched to the official printed one. The repository holds exactly what is live, plus this folder.

## Drafts in `drafts/` (not live)
| Lesson | State |
| --- | --- |
| 2.4 | complete, passes the checker; its independent review was nearly done (most fixes are in) but not signed off |
| 2.5 | complete, passes the checker; not reviewed |
| 2.6 | complete, passes the checker; not reviewed; at 2,811 words the core should lose about 400 |

## Next, in this order (the owner's order: finish Unit 2, then Unit 3, then 4–8)
1. Review 2.4, 2.5 and 2.6, then publish them.
2. Write and review 2.7, 2.8, 2.9, then the Unit 2 study guide.
3. For each of Units 3–8: check its outline in `docs/TOPICS.md` against College Board's course document (Units 1–2 are
   checked, 3–8 are not), write and review its lessons, then its guide, review cards and formula entries.
4. Practice questions for Units 3–8 (`questions-workflow.js`, then `merge-questions.js`). Use g = 10 m/s².
Publish in small batches as reviews finish. The owner pays in usage: run one workflow at a time.

## How to restart
- Format: `docs/LESSONS_GUIDE.md`, "Version 3". Model lessons: `data/lessons/1.2.json` and `2.2.json`.
- `scripts/quick-lessons-workflow.js` is the writer-and-reviewer workflow. Arguments for the next run:
  `{"topics": ["2.4","2.5","2.6","2.7","2.8","2.9"], "written": ["2.4","2.5","2.6"], "guides": [2], "feedback": "..."}`,
  then the same per unit with `"scope": [3]`, `"guides": [3]` and so on.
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
