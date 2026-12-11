# Writing physics question generators ("fresh numbers" questions)

A generator is a small JavaScript function that writes one multiple-choice question with **new numbers every time**.
It computes its own answer, builds each wrong choice from one specific mistake a student could make, and explains both.
Generated questions sit beside the hand-written bank in the practice tests and feed the follow-up quizzes. The student
is preparing for an AP Physics 1 final on Units 1 and 2; read `docs/TOPICS.md` for the scope (what is assessed and what
is never in scope).

Framework: `gen.js` (read it). Test tool: `node tools/test-gen.js <id-filter> --show 2`.

## File template

```js
/* Unit 2 generators: <one line> */
(function (g) {
  'use strict'
  var Gen = g.Gen

  Gen.define({
    id: 'u2-incline-friction',   // "u<unit>-<short-name>", lowercase and hyphens; unique
    topic: '2.7',                // topic code from data/topics.json (must be in that unit)
    also: ['2.5'],               // optional: up to 3 other topics the question also exercises
    skill: 'calc',               // calc | concept | graph | vector | forces | setup | scale
    difficulty: 2,               // 1 one idea applied directly, 2 typical AP (most), 3 several steps or a strong trap
    title: 'Block sliding down a rough incline: acceleration',
    make: function (h) {
      // ...choose random data with h.*, compute, then:
      return {
        stem: '<p>…</p>',                        // block markup
        figures: [ /* optional, see "Figures" */ ],
        ask: '<p>…</p>',                         // optional, only with figures: the question sentence after the figure
        correct: { text: '2.35 m/s<sup>2</sup>', v: 2.35, why: '…' },   // "Correct. " is added for you
        wrong: [ { text: '…', v: 4.90, why: '…' }, … ],                 // a POOL of 4–7 mistakes (see below)
        solution: '<p>…</p><p>…</p>',            // worked solution with the actual numbers, 40–160 words
        takeaway: '…'                            // one sentence, at most 30 words
      }
    }
  })
})(typeof window !== 'undefined' ? window : globalThis)
```

## The helper object `h`

Randomness (seeded, so the same seed always gives the same question; never use `Math.random` or `Date`):

- `h.int(a, b)` integer from a to b inclusive; `h.pick(array)`; `h.chance(p)`; `h.shuffle(array)`; `h.sample(array, k)`.
- `h.step(a, b, s)` a random multiple of `s` between a and b, e.g. `h.step(0.10, 0.50, 0.05)`.

Number formatting (every number that appears in text must go through one of these):

- `h.sig(x, n)` n significant figures: `h.sig(0.0045, 3)` → `0.00450`, `h.sig(31400, 3)` → `31400`,
  `h.sig(0.0000123, 3)` → `1.23 × 10<sup>−5</sup>`. `h.sig(x, n, 'sci')` forces scientific notation.
- `h.fix(x, d)` d decimal places, with a real minus sign: `h.fix(-2.5, 1)` → `−2.5`.
- `h.roundSig(x, n)` the *number* rounded to n significant figures. Use it when a value is shown in the stem as given
  data and then used in the calculation, so the student's arithmetic with the printed value matches the key.
- `h.clean(x)` removes floating-point noise.
- `h.v('v', '0')` → `<i>v</i><sub>0</sub>`: a variable in italics with an optional subscript. Write every symbol this
  way (`h.v('F', 'N')`, `h.v('μ', 'k')`, `h.v('a')`).

Physics constants: `h.G` 6.67 × 10<sup>−11</sup> N·m²/kg², `h.gE` 9.8 m/s², `h.ME` 5.97 × 10<sup>24</sup> kg, `h.RE`
6.37 × 10<sup>6</sup> m. **State the value of g in every stem that needs it** ("Use g = 9.8 m/s²" or "Use g = 10 m/s²";
use both across a generator's variants, about half each). Give G and planet data in the stem when they are needed.

## How choices are assembled

You return one `correct` choice and a **pool** of wrong choices. The framework removes duplicates, picks three wrong
choices, orders the four, and records the answer position.

- Give every numeric choice a `v` (its numeric value). Numeric choices are listed in ascending order, and the framework
  varies how many wrong values fall below the right one. So the pool needs **mistakes on both sides of the correct
  value** (at least two smaller and two larger whenever that is physically reasonable); otherwise the right answer always
  lands in the same position and students learn the pattern instead of the physics.
- Mark a distractor `must: true` only if the question is pointless without it.
- Non-numeric choices (no `v`, e.g. "It doubles", or "2.4 N, to the left") are shuffled. Set `ordered: true` yourself
  only for choices with a natural order (e.g. ratios ¼, ½, 2, 4 given as text with a `v`).
- Signed answers: when direction matters, either ask for a magnitude and state the direction in words in the choice
  text, or make every choice a signed value with the real minus sign (`h.fix`/`h.sig` produce it).
- If fewer than three distinct wrong choices survive, the framework retries with other random data; design the pool so
  that this is rare.

## Rules

1. **Conceptual first, not plug-in.** The class and the AP exam reward reasoning. Prefer questions where the student
   must decide something before computing: which forces act, which direction friction points, whether static friction
   holds, which equation applies, what the sign convention gives, how a quantity scales (if the radius doubles …).
   One-step "substitute into one formula" questions are allowed only at difficulty 1 and should be rare.
2. **One mistake per distractor.** Each wrong value is what a student gets from one named error: forgot the cm → m
   conversion; used weight instead of mass; used mg for the normal force when a pull at an angle changes it; used
   μ_s instead of μ_k for a sliding object; dropped the ½ in ½at²; used v instead of v² in v²/r; measured r from the
   surface instead of the center; added perpendicular speeds; used sin for cos; took g as positive with up positive;
   treated the top of a loop like the bottom; forgot the other mass in an Atwood machine; and so on. Its `why` says what
   was done and why it is wrong, in at least 12 words, and uses the actual numbers where that helps. Never say a
   choice is "too big" without the reason. **Never refer to choices by letter or position** (choices are shuffled).
3. **The `why` must match the arithmetic.** If the text says "used the total mass", the value must be computed exactly
   that way.
4. **Compute, never hard-code.** The correct value and every distractor come from the random data. Carry full
   precision and round only when formatting. If the stem shows rounded given data, compute from the rounded data
   (`h.roundSig`). Answers to three significant figures.
5. **Realistic data.** Physically sensible magnitudes and situations (carts, blocks, crates, elevators, cars on flat
   curves, satellites, springs from a lab kit). Static friction must actually hold when you say it holds; a block on an
   incline must actually slide when you say it slides (check μ against tan θ); a car on a flat curve must not need more
   friction than μ_s mg allows unless that is the point; tensions must be positive; a projectile must land.
6. **Variety.** At least 40 clearly different questions per generator: vary the numbers, the objects and situations,
   and where it fits what is asked (two or three `mode`s inside one generator is good, e.g. find a, find the tension,
   find the force needed). No two generators may ask the same thing.
7. **Scope.** Only what `docs/TOPICS.md` lists as assessed. Never energy, work, power, momentum, impulse, torque,
   rotation, banked curves, simple harmonic motion or elastic potential energy.
8. **Text format** (only these tags render): block fields (`stem`, `ask`, `solution`) use `<p> <br> <sub> <sup> <i> <b>`;
   inline fields (`text`, `why`, `takeaway`) use `<sub> <sup> <i> <b> <br>`. No attributes, no other tags, no Markdown,
   no LaTeX, no `^` or `_`. Type these characters directly: `−` (minus sign U+2212, never a hyphen before a number), `×`,
   `·`, `°`, `Δ`, `θ`, `μ`, `π`, `√`, `≈`, `≤`, `≥`, `∝`, `½`. Write `&lt;` and `&gt;` for < and >. Units: `m/s`,
   `m/s<sup>2</sup>`, `N`, `N/m`, `kg`, `s`; a space between number and unit (`4.0 m/s`), none before `°`. Scientific
   notation `6.67 × 10<sup>−11</sup>`.
9. **Figures** are optional. Allowed types: a `table`
   `{ "type": "table", "alt": "…", "headers": ["Trial", "Mass (kg)", "Acceleration (m/s<sup>2</sup>)"], "rows": [["1", "0.50", "2.0"]] }`
   or an `xy` graph
   `{ "type": "xy", "alt": "…", "xLabel": "Time (s)", "yLabel": "Velocity (m/s)", "x": {"min":0,"max":6,"ticks":[0,2,4,6]}, "y": {"min":0,"max":12,"ticks":[0,4,8,12]}, "series": [{"pts": [[0,0],[2,8],[6,8]], "mode": "line"}], "grid": true }`.
   `alt` describes what the figure shows, including the key values. Say "shown below" or "in the graph"; never "above".

## Testing (required)

```bash
node tools/test-gen.js u2- --show 2
```

runs every generator whose id contains `u2-` for 300 seeds and checks structure, formatting, determinism, distinct
choices, answer-position spread and variety, then prints samples. Every generator must show `ok`. Then **read the
printed samples as a student would** and re-do the arithmetic of at least two samples per generator independently
(with `python3 -c`, not with the generator's own code). A generator that passes the tool but teaches wrong physics is
the worst possible outcome.
