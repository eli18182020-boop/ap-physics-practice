# Quiz format for study and exam prep

This is the standing format for every quiz, practice test or review site made in this repository. The reference build is the app in `ap-physics-quiz/` (AP Physics 1: lessons for the whole course, and final exam review for Units 1 and 2): `index.html`, its scripts, `styles.css` and the question data in `data/`. For a new subject or unit, copy the app and replace the data and the subject-specific text. `README.md` in that folder says how to run, test and publish it.

## Purpose

The quizzes are for mastering course units ahead of a final exam. Every feature should help find what is not yet understood and fix it. Do not add pure plug-in arithmetic questions unless the course tests them.

## Scope rules

- Stay inside what the class has covered for anything aimed at a test. For AP Physics 1 the semester final covers Units 1 and 2: questions on those units use no banked curves, work, energy, power, torque, rolling, angular momentum, impulse or momentum; springs are Hooke's law only; center of mass is position only. The owner asked for the whole course as well, so Units 3–8 are in the app (lessons, review cards, formulas, and practice as it is written), kept separate from the final's tests: default tests and presets stay on Units 1 and 2. `docs/TOPICS.md` lists what is assessed in each topic of all eight units.
- Match the course's official outline and question styles (for AP: the Course and Exam Description, released free-response questions, scoring guidelines and Chief Reader Reports).
- If the user has put real tests or quizzes in `ap-physics-quiz/examples/`, read them first and match their style, difficulty and wording. Photos shared in chat are transcribed there as format notes (no names, scores or answers). When the user says to use examples for format only, copy the formats and spread topics evenly; do not aim questions at the topics or scenarios in the examples.
- Never claim to know what will be on the real exam. Say the quiz covers the question types that recur.

## Layout: one tab bar, test options inside the Multiple choice tab

The tab bar is fixed: **Multiple choice, Adaptive practice, Free-body diagrams (or the subject's diagram tasks), Free response, Study guide, Formula sheet, Ask a question, Teacher format, Results.** The user asked to keep this tab system and to choose from the full set of test options, added the two tabs for friends (items 10 and 11) as two separate tabs, and added the Formula sheet tab (item 12) while keeping the equation-sheet pop-up in the exam player.

1. **Multiple choice tab** (the home page):
   - a "Pick up where you left off" card for an unfinished test
   - an **Exam mode or Study mode** switch. Exam mode is timed and shows answers after submitting. Study mode checks each answer as you go, without a timer.
   - **Full practice final**: 40 multiple-choice and 4 free-response questions (one of each AP type), timed like the real exam
   - **Half-length exam**: 20 multiple-choice and 2 free-response questions
   - **Quick check**: 10 multiple-choice questions
   - **Unit test** (shown once units after 2 have questions): 15 multiple-choice questions spread over every topic of one unit, plus one free-response question on it
   - **Class-style test**: 10 multiple-choice questions in the class quiz formats plus one class-style written question, for both units, Unit 1 or Unit 2
   - **Build your own**: choose units, topics, the number of multiple-choice questions (0 to 40) and free-response questions (0 to 4), timing, and question style (mixed, like my class quizzes, AP exam style only, trick questions only)
   - **Your next quizzes**, built from results: a fix-it quiz on the weakest topics, unit deep dives, a second chance at missed questions, topics not seen yet, and a trap-question drill. They change as the student improves.
   - Every test draws questions the student has not seen first and covers the topics evenly.
2. **The exam player**:
   - question navigator, flag for review, cross out choices, keyboard shortcuts (A–D or 1–4 to choose, arrows to move, F to flag, Enter to check and go on in study mode)
   - a countdown timer (2 minutes per multiple-choice question, 25 minutes per free-response question) with pause, resume and restart
   - an equation sheet and a calculator
   - graphs and diagrams drawn as inline SVG, including questions whose choices are graphs or free-body diagrams, and stimulus sets (several questions on one graph or scenario)
   - free response with answer boxes and drawing pads, then self-scoring against a point-by-point scoring guide and a model answer
3. **After answering** a question, the page shows whether the answer is right, why the chosen answer is wrong (the specific mistake), why the right answer is right, a worked method, why each other choice is wrong, and a one-line **Remember** takeaway.
4. **Adaptive practice** (no timer), for day-to-day study between timed tests:
   - one question at a time: choose, check, read the explanation, next
   - a topic is mastered after three correct answers in a row and once every question missed in it has been answered correctly again; topics take turns, weakest first, and not the same topic twice running while another topic is open
   - difficulty steps up after a correct answer and down after a wrong one
   - a missed question comes back after three more questions and once more after eight; repeats do not count toward the three in a row
   - questions missed in the timed tests join the same repeat list and reopen their topic, so a topic cannot stay mastered while a test says otherwise
   - a mastery board for every topic, a choice of which topics to practice (everything, one unit, weak topics, or a single topic), and a reset. Weak topics are topics with a question whose latest answer is wrong.
   - every answer also feeds Results
5. **Diagram tasks** that are checked automatically (for physics: draw the free-body diagram by dragging force arrows, with decoy forces such as "centripetal force" and "force of motion" in the list).
6. **Free response tab**: a full written section (one question of each official type, timed) and each question on its own, to practice untimed or timed. Drafts are saved.
7. **Study guide**: how to use the site, key ideas and equations per topic, the question types that recur, the common traps, and a review card for each topic, for every unit (`data/guide.json`).
7a. **Learn**: a lesson for every topic of the course that teaches it from the beginning (`docs/LESSONS_GUIDE.md`): explanations in order, every assessed point and the small details (units, signs, notation, vocabulary, lab methods, how to write answers), at least four drawings, at least three worked examples that open one step at a time, at least four quick checks with an explanation of every choice, traps, exam notes, a summary and vocabulary. Each lesson is written, then reviewed by someone else who recomputes every number; progress (opened, finished, first answers to checks, sections read) is saved with the rest.
7b. **Teach from the fundamentals and keep it for the long term** (the owner's request): lessons build each idea from a picture, graph or definition, derive every equation step by step with when it applies and what each symbol means, show the many ways each equation gets set up, include a demonstration with sliders and live graphs, and end with Test yourself cards. Every topic has a one-page recap to come back to. My progress shows which units and topics are learned (lesson finished or strong in practice) and mastered (remembered over several spaced reviews), and Reviews brings each learned topic back on a growing schedule with recall cards, a quick check and a practice question.
8. **Results**:
   - where the student stands by unit and by topic (recent answers count more)
   - "What to work on": weak topics first, with a review card and a practice button for each
   - "Your next quizzes" (the same follow-up quizzes as the Multiple choice tab)
   - every finished test, each with a **full review**: score and a rough AP score estimate, results by topic and skill, timing, every question with the student's answer and its explanation, free-response points by part, and the Remember lines from missed questions
   - the analysis updates after each test so the next quiz branches again
9. **Claude help, when the page has it**: "Ask Claude" about a question, "Check my answers with Claude" for free response, and "Study plan from Claude" on a test review. These need the artifact's `sample` capability and stay hidden without it.
10. **Ask a question** (for the owner and friends): type a question or add photos of it. Claude explains it step by step right away, labelled as not checked. Then a practice card offers checked questions on that topic: a short practice quiz, adaptive practice on the topic, and its review card. The topic also leads the student's next follow-up quizzes for three weeks. Each person's questions are kept in their own progress. The owner sees friends' questions, photos and Claude's answers in a list only they can see, when the platform lets that friend save (Contributors inside the owner's organization, or Editors). Other friends are told their questions stay private.
11. **Teacher format** (photos for the owner to approve): friends who may save send photos of how their teacher writes questions, with the unit, the kind of paper, an optional topic and a note. The owner approves, rejects or deletes each one in a review queue only they see, and can add their own photos, which are approved straight away. Approving changes nothing by itself. Friends who cannot send are told to give the photos to the owner directly. Photos teach format only; their questions are never copied.
12. **Formula sheet**: every formula the units use, grouped by unit and topic (opening on the final's units). Each card says whether the exam's equation sheet gives it (the rest must be memorized or derived), what the symbols mean, when to use it and the usual trap. Filters for unit and on or off the sheet, a search box, a "Quiz yourself" mode that hides each formula until the student tries it, a button that opens the same equation-sheet pop-up as the exam player, and a review card and practice button for each topic. Nothing outside the course. The pop-up in the exam player stays; the tab is an extra place to study the formulas.

## Class quiz formats

Questions should also look like the student's class quizzes and tests, because the class's own tests use these formats. The formats are recorded in `examples/class-quizzes-units-1-2.md` (four quizzes) and `examples/unit-2-test.md` (the Unit 2 test). The app supports all of them:

- three choices when only three outcomes exist (Increases / Decreases / Stays the same)
- table choices: `cols` holds the column headings and `cells` holds each choice's cells (for example signs on the way up, at the top and on the way down)
- select all that apply: `multi: true` and `answer` as an array of the true choices' positions; `rationales` explains why each statement is true or false. Vary which letters are true and how many (two or three), so the pattern gives nothing away
- a "None of the choices B–D …" text choice next to three graph choices. Make "None" the right answer only some of the time; otherwise it can be picked on sight
- "We cannot determine, …" choices with a stated reason, comparison chains, ordered pairs that share one value, multiples of a symbol, and numbers with three significant figures
- written questions with command words in bold (identify, solve, list assumptions, plot, sketch, draw and label, compose second-law equations for each dimension), a stated sign convention (sometimes down or left positive), and a last part asking how a change affects earlier answers
- from the Unit 2 test: skill verbs in the stem (**Predict**, **Identify**, **Rank**); "The procedure is repeated … with the exception that … is doubled" with proportional choices; four single arrows as direction choices; choosing the free-body diagram with the right relative arrow lengths; graphs of three objects or springs A–C with "There is not enough information …" as the last choice (keep `ordered: true`, and make it right only some of the time); inequality chains with grouping such as ΣF<sub>1</sub> &lt; (ΣF<sub>2</sub> = ΣF<sub>3</sub>); "will need to increase proportionally to …" completions
- written parts from the Unit 2 test, as answer forms in place of the text box (part field `form`): **Indicate** the force(s) with tick boxes (`{"kind": "check", "options": ["Friction", "Normal", "Tension", "Gravity"]}`), agree or disagree with a student's claim (`{"kind": "pick", "options": ["Agree", "Disagree"]}`), and **Rank** in a Greatest → Least table **Or** one of three alternatives (`{"kind": "rank", "items": ["A", "B", "C"], "alts": ["All equal to …", "All zero", "Cannot be determined"]}`). Each is followed by its own **Justify** part. Free-body diagrams go on square graph paper (pad `"kind": "grid"`), and **Derive** asks for an expression "in terms of … and physical constants"

Class-style questions carry `style: "class"` (multiple choice in `data/mcq.json`, written questions in `data/frq.json`). Keep adding to both when writing new material.

An existing question can also be rewritten into a class format. Keep its `id`, `topic` and `unit`, so the student's progress on it still counts, and keep the physics idea it tests. Set `style: "class"` and leave each topic at least 10 questions without it, so tests that leave out class formats still have enough. Have a checker who has not seen the key solve each rewrite before it goes in, as for new questions.

### Teacher-format photos

When the owner asks to "use the approved teacher-format photos" (or approves some by name):

1. List them with the artifact's database tools: the index documents in `formats`, then `formats/<person>/items` (fields `at`, `unit`, `topic`, `kind`, `note`, `photos`). The owner's decision for an item is `reviews/<person>/items/<itemId>`, with `status` `approved`, `rejected` or `used` and the `photos` and `note` the owner approved. Use only `approved` items, unless the owner names others.
2. Read only the photos listed in the review document (asset ids), with the artifact asset tools. If the item's photos have changed since, the page shows it as waiting again: use the approved ones or ask the owner.
3. Write down only the format: wording, number and kind of choices, the diagrams or graphs that come with questions, how written questions are laid out, the command words, units and significant figures, and how points are given. Add new formats to `examples/` and to "Class quiz formats" above.
4. Write new class-style questions in that format, within the scope rules, never copying a question from the photos. Check them the same way as every other question (Content rules).
5. Ask the owner before marking items `used`, and before deleting anything. On a public page the database tools cannot delete; the owner deletes on the page.

## Question data (`data/`)

- `topics.json`: units and topics with their codes and names.
- `mcq.json`: hand-written multiple-choice questions. Each has `id`, `topic`, `unit`, `skill`, `difficulty` (1 = one idea applied directly, 3 = several steps or a strong trap), `stem`, `choices`, `answer` (position of the right choice, or an array for select-all), `rationales` (one per choice: the right one says why it is right, each wrong one names the specific student mistake that leads to it), `why` (the key idea), `solution` (a short ordered method), `takeaway` (one general "Remember" sentence of at most about 28 words), and optional `trap`, `style`, `figures`, `choiceFigures`, `cols`/`cells`, `multi`, `set` and `ordered` (keep the choice order fixed, for example when choices refer to each other or run in numeric order). `explainFigures` holds the explanation's diagrams (below).
- `frq.json`: free-response questions with `type`, `points`, `topics`, `intro`, `figures` and `parts`; each part has `prompt`, `points`, `topic`, a `rubric` of one-point criteria, a `model` answer and optional drawing `pads`.
- `sets.json`: shared stimuli for question sets. `notes.json`: one review card per topic (`docs/NOTES_GUIDE.md`).
- Generated questions: `gen-u1.js`, `gen-u2.js` and similar files define generators that write a question with fresh numbers each time, with the answer computed and each wrong choice built from one real mistake (`docs/GEN_GUIDE.md`). List each file in the `<!--GEN-->` block of `index.html`.
- Explanation diagrams: every question with a physical situation gets a **Picture it** block in its explanation, above the worked solution: a sketch of what is happening (`scene`), with the forces drawn on the actual object when forces matter, and a free-body diagram (`fbd`) of the object the question is about, plus one for a second object when the question needs it. Kinematics questions show the motion instead: the path, velocity and acceleration arrows, a motion diagram. The worked solution opens with a step that walks through the picture. Free-response model answers use the same figures (`modelFigures`), and generators return them from `make()`. The format, the rules (force sizes that add up to the acceleration, no velocity or *ma* on a free-body diagram) and the checks are in `docs/DIAGRAMS.md`; run `node tools/check-diagrams.js --bank .` and `node tools/browser-test-diagrams.js` before publishing.
- Text in the data is a small safe subset of HTML: `p br sub sup i b em strong ul ol li`. Use a real minus sign (−), italic variables and `<sub>`/`<sup>`, never `^`, `_` or LaTeX.

## Content rules

- Conceptual first: proportional reasoning, symbolic answers, graph reading and sketching, free-body diagrams, experimental design, and explaining why.
- Keep at least ten questions per topic, spread over the three difficulty levels, so adaptive practice and the follow-up quizzes do not run dry. Spread correct answers evenly over the choice positions (the app also shuffles choices that are not `ordered`).
- Answers, explanations and scoring guides stay hidden until the student has answered.
- Verify the physics or maths of every question before publishing: have every question solved independently by a checker that does not see the answer key, and resolve every disagreement before the question goes in. Before publishing, run `node tools/test-gen.js` for generators, `node tools/test-engine.js`, `node tools/test-store.js`, and the browser checks in `tools/`.

## Delivery

- Publish the app folder as a multi-file artifact (index.html, scripts, styles and `data/`), declare the capabilities it uses, and commit the same files to the repository.
- Progress is saved per student with the artifact's storage (or `localStorage` when that is not available), always inside try/catch. Keep stored keys compatible when updating. The app reads the progress of the earlier single-file page (`ap1-u12-prep-v1`) once and carries it over.
- No `alert`, `confirm` or `prompt`; use the app's own dialogs.
