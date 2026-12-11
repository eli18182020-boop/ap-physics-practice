# AP Physics 1 practice: Units 1 and 2 final exam review

Source for the study site published as the private Claude artifact **"AP Physics 1 Units 1 and 2 exam prep"**. It is for a student preparing for an AP Physics 1 (algebra-based) final on Unit 1 (kinematics) and Unit 2 (force and translational dynamics).

The site has a fixed tab bar: Multiple choice, Adaptive practice, Free-body diagrams, Free response, Study guide, Results.
- **Multiple choice** offers exam or study mode and these tests: full practice final, half-length exam, quick check, class-style test (both units, Unit 1 or Unit 2), build your own, and follow-up quizzes built from results.
- **Results** lists every finished test with a full review.

## Layout

| Path | What it is |
| --- | --- |
| `ap-physics-quiz/` | the app: `index.html`, scripts, `styles.css`, question data in `data/` |
| `ap-physics-quiz/README.md` | every file explained, how to run and test |
| `ap-physics-quiz/QUIZ_FORMAT.md` | the spec: what every quiz site must include, data format, content rules |
| `ap-physics-quiz/examples/` | the class quiz formats the questions copy (formats only, no names or scores) |
| `ap-physics-quiz/docs/` | scope (`TOPICS.md`) and writing guides for generators and review cards |
| `ap-physics-quiz/tools/` | tests, plus the one-time converter from the earlier single-file page |
| `practice-tests/` | an earlier written practice test (Markdown, answer key at the end) |

The questions live in `ap-physics-quiz/data/*.json`, which is the copy to edit.

## Build

There is no build step. The site is plain HTML, CSS and ES5 JavaScript files, and the question data is JSON that the page loads with `fetch`. To change questions, edit `data/*.json` or add generator files (`gen-u*.js`, listed in the `<!--GEN-->` block of `index.html`; see `docs/GEN_GUIDE.md`).

## Run and test

```sh
cd ap-physics-quiz
python3 -m http.server 8766 --bind 127.0.0.1     # then open http://127.0.0.1:8766/index.html
node tools/test-engine.js                         # test building, scoring, follow-up quizzes
node tools/test-gen.js                            # every fresh-number generator
node tools/test-store.js                          # saving, tabs closed mid-save, two devices
node tools/browser-smoke.js                       # needs the server and Playwright with Chromium
node tools/browser-test-flow.js
node tools/browser-test-tabs.js
```

## Publish

The artifact is "AP Physics 1 Units 1 and 2 exam prep" (slug `35cb985f-e569-42d6-bf06-97700fab3e54`). It is private to its owner, who shares it from the artifact page.

1. **Capabilities.** It declares `{"db": {}, "sample": {}, "ui": {"claims": "all"}, "user": {}}`. `db` and `user` save each student's progress, `sample` powers the optional Claude help, and `ui` lets the page's own header carry the Share row. Check with the artifacts tool `read_declaration`. If a new feature needs another capability, declare it before publishing code that uses it.
2. **Files.** Publish the app files with `publish_files`, keeping their paths:
   - `index.html` and `styles.css`
   - every `.js` file in `ap-physics-quiz/` itself
   - `data/*.json`

   Leave out `tools/`, `docs/`, `examples/` and the Markdown files. Call `list_files` first, and use mode `replace` when files were removed. Pass the live version as `base_version`.
3. **Check.** Run the tests above before publishing. Open the published link afterwards.

## History

This project started in the repository `eli18182020-boop/storage`, folder `ap-physics-quiz/`, where the same files are kept. The earlier single-file version of the page is in that repository's history at commit `5386492`. `tools/legacy/` converted it into `data/` once; do not re-run the converter, because it would overwrite later edits.
