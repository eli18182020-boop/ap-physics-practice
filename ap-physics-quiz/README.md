# AP Physics 1 final review: Units 1 and 2

A study site for an AP Physics 1 final on Units 1 (kinematics) and 2 (forces and translational dynamics). It is published as a private Claude artifact and kept here as source. `QUIZ_FORMAT.md` describes what the site must include; `examples/` holds the class quiz and Unit 2 test formats it copies.

Tabs: Multiple choice (exam or study mode; full practice final, half-length exam, quick check, class-style test, build your own, follow-up quizzes), Adaptive practice, Free-body diagrams, Free response (AP-style and class-style written questions; the class ones follow the teacher's Unit 2 test, with graph paper for free-body diagrams and tick-box, agree-or-disagree and Greatest-to-Least ranking answers), Study guide, Formula sheet (every Unit 1 and 2 formula by topic, marked as on or off the exam's equation sheet, with a quiz-yourself mode; the equation-sheet pop-up in tests stays as it is), Ask a question (Claude explains a typed or photographed question step by step, then practice on its topic), Teacher format (photos of how a teacher writes questions, for the owner to approve), Results (past tests with full reviews).

## Files

| Path | What it is |
| --- | --- |
| `index.html` | page shell, tab bar, script list (generator files go in the `<!--GEN-->` block) |
| `styles.css` | all styles, light and dark |
| `rich.js` | safe rendering of the small HTML subset used in the data |
| `fig.js` | figures: inline SVG, tables, graphs |
| `diagrams.js` | free-body diagrams and sketches of each situation for the answer explanations, drawn from data (`docs/DIAGRAMS.md`) |
| `ref.js` | the equation sheet (the pop-up shown in tests) |
| `gen.js`, `gen-u*.js` | framework and generators for fresh-number questions (`docs/GEN_GUIDE.md`) |
| `engine.js` | test building, scoring, analysis and follow-up quizzes (no page code) |
| `store.js` | saving progress: artifact storage (a copy stays on the device until each save is confirmed; each save first merges in what another open device or tab saved since, and the page catches up when it comes back into view), or `localStorage` as a fallback |
| `ui.js` | buttons, dialogs, toasts, icons, calculator and equation sheet dialogs |
| `app.js` | start-up, routing, the Multiple choice tab, test builder, Results tab, carry-over of old progress |
| `exam.js` | the exam player (multiple choice and free response) |
| `results.js` | the full review of one finished test |
| `tabs.js` | Adaptive practice, Free-body diagrams, Free response gallery, Study guide |
| `ai.js` | optional Claude help (needs the artifact's `sample` capability) |
| `formulas.js` | the Formula sheet tab: every formula with what the symbols mean, when to use it and the usual trap (data checked by `tools/test-engine.js`) |
| `community.js` | the Ask a question and Teacher format tabs: questions and photos friends send to the owner (database paths `asks/`, `formats/`, `reviews/`, described at the top of the file; photos as artifact assets) |
| `data/` | `topics.json`, `mcq.json`, `frq.json`, `sets.json`, `notes.json` |
| `docs/` | scope (`TOPICS.md`) and writing guides for generators and review cards |
| `tools/` | tests (below); `tools/legacy/` converted the earlier single-file page into `data/` once |

`data/*.json` is the source of truth for the questions. Edit it directly. The legacy converter would overwrite it, so do not re-run it.

## Run locally

```sh
cd ap-physics-quiz
python3 -m http.server 8766 --bind 127.0.0.1
# open http://127.0.0.1:8766/index.html
```

The data is loaded with `fetch`, so opening `index.html` as a file does not work.

## Test

```sh
node tools/test-engine.js            # test building, unit filters, class tests, scoring, follow-ups
node tools/test-gen.js               # every generator: structure, text, determinism, variety (add an id prefix to filter)
node tools/check-diagrams.js --bank . # explanation diagrams: fields, labels, and forces that add up to the acceleration
node tools/test-store.js             # saving: tabs closed mid-save, two devices open at once, visitors who may not save, two accounts on one browser, merging Ask-tab questions (about 30 s)
# with the local server running (Playwright and Chromium installed):
node tools/browser-smoke.js          # every tab loads with the right heading and no console errors
node tools/browser-test-flow.js      # a full class-style test in study mode, through free response and the review
node tools/browser-test-tabs.js      # adaptive practice, free-body checking, free response gallery, builder, results, phone width
node tools/browser-test-no-write.js  # a visitor who may not save to the database: no warning, saved in their browser
node tools/browser-test-two-devices.js # two devices open at once: neither overwrites the other, a test finished on one closes on the other
node tools/browser-test-community.js # Ask a question and Teacher format as the owner, a friend who may save and a friend who may not
node tools/browser-test-formulas.js  # Formula sheet: filters, search, quiz yourself, practice links, tab bar at every width; side panels (equation sheet, review cards) fit the screen and scroll
node tools/browser-test-forms.js     # written answers on forms (tick boxes, agree or disagree, ranking table or one of the Or boxes) and graph paper: saved as text, back after a reload, fit a phone
node tools/browser-test-diagrams.js  # every explanation diagram draws (light and dark, phone width), generated questions draw theirs again after a reload
node tools/browser-check-diagrams.js . FILE.json OUTDIR # draws diagrams from a file, reports overlapping labels, saves a picture of each
```

Set `BASE` to test another address and `SHOTS` for the screenshot folder.

## Publish

The site is the artifact "AP Physics 1 Units 1 and 2 exam prep". It needs these capabilities:

- `db` (saving progress per student, and what friends send), with these rules so only the owner reads what friends send and each friend writes only their own:
  `{"path":"asks","read":"owner","write":"owner"}`, `{"path":"asks/{self}","read":"interact","write":"interact"}`, the same two for `formats`, then `{"path":"reviews","read":"owner","write":"owner"}` and `{"path":"reviews/{self}","read":"interact","write":"owner"}` (each friend reads only the owner's decisions on their own photos)
- `user` with `scopes: ["profile"]` (names in the owner's lists; only ids are stored)
- `sample` with `images: true` (Claude help, and reading photos on the Ask tab)
- `assets` with `upload: "interact"` (photos from Contributors)
- `ui` with `claims: "all"`

Only the owner, Editors and Contributors inside the organization can save to the database; Viewers, Commenters and everyone from outside the organization save in their own browser (the page switches by itself, with no warning). The same limit applies to sending questions and photos to the owner: the page tells other visitors their questions stay private and that photos go to the owner directly. Declare capabilities before publishing code that uses them, then publish every file above except `tools/`, `docs/`, the Markdown files and `examples/`, keeping their paths (`data/mcq.json` and so on).
