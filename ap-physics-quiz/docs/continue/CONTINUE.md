# Where the AP Physics 1 lessons stand (updated December 22, 2026)

## Done and live
Everything the owner asked for is finished: all of AP Physics 1, Units 1–8. The repository holds exactly what is live, plus
this folder.
- Quick lessons (version 3) for all 43 topics; the study guide, review cards and formula entries for all eight units; the
  equation sheet matched to the official printed one; graphs that are drawn at phone size.
- Practice for all eight units: 609 multiple-choice questions (261 for Units 1 and 2, then 12 for each later topic) and 21
  free-response questions (2 for each unit from 3 to 8, the rest for Units 1 and 2). The tests page has a Unit test card.
  The full tests stay on Units 1 and 2 unless switched to all units; then they follow each unit's weight on the AP exam.
- `scripts/complete.js BASE` lists anything missing (lesson, 12 questions, guide, review cards, free response);
  `scripts/allunits.js BASE` shows how whole-course tests share out their questions.

## Optional, only if asked
- About 20 wide diagrams still have small words on a phone (sketches in 1.3, 1.4, 1.5; a demonstration in 6.2);
  `tools/browser-phone-text-size.js` lists them.
- More free-response questions for Units 3–8, so that two whole-course tests in a row share fewer of them.
Publish in small batches. The owner pays in usage: run one workflow at a time.

## How to restart
- Format: `docs/LESSONS_GUIDE.md`, "Version 3". Model lessons: `data/lessons/1.2.json` and `2.2.json`.
- `scripts/quick-lessons-workflow.js` is the writer-and-reviewer workflow for lessons (finished; use it to redo one). Arguments:
  `{"topics": ["8.4"], "scope": [], "guides": [], "written": [], "model": "2.8 and 7.1", "feedback": "..."}`
  (`written`: complete drafts that only need a review).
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

## Practice questions for Units 3–8 (finished; use this to add more)
Use `docs/continue/scripts/practice-workflow.js` (it replaces the older plan), one unit at a time in two halves, for example
`{"topics": ["3.1", "3.2", "3.3"]}` and then `{"topics": ["3.4", "3.5"], "frq": [3]}` (`{"units": [3]}` does both at once;
`"notes"` passes on what earlier runs taught). It writes 12 multiple-choice questions per topic and 2 free-response
questions per unit, with g = 10 m/s², solves them without the answers, settles what differs and solves those again.
Read `still` in its result: questions the second solver still disagrees with need a decision before they are merged with
`merge.js`. The questions are written to `S/t6/TOPIC/mcq.json` and `S/t6/frq-uN.json` until then.

Before merging a unit: read every question (`readq.py 4.1` or `frq-u4` prints them as text) and look at every drawing
(`contact.py 4.1` makes one picture sheet). Then `merge.js 4.1 4.2 … --frq`, `par.sh`, and `qphone.js BASE 4.1,4.2`, which
takes every new question at phone size. `tools/browser-question-label-overlap.js BASE 316 dg` finds words that run into
each other in every question's graphs and drawings.
