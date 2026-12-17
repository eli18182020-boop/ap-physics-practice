# Writing review cards (one per topic)

Each topic in `data/topics.json` gets one review card. The student opens it from the Topics page before practising the
topic, so it must be short, exact, and exam-focused. Scope: `docs/TOPICS.md` for the card's unit (a Unit 1 or 2 card uses nothing from later units: no energy,
work, momentum, impulse, torque, rotation, banked curves, simple harmonic motion; a later unit's card may use earlier units).

Format: a JSON array of objects, one per topic:

```json
{
  "topic": "2.7",
  "unit": 2,
  "summary": "2–3 sentences: what the topic is about and how exam questions use it.",
  "mustKnow": ["5–8 bullets: the facts, rules and reasoning moves a student must have, each one or two sentences. Include 1–2 bullets that start with \"Example:\" and work a short case with real numbers."],
  "formulas": ["2–6 relationships, each with a short note on when it applies, e.g. <i>f</i><sub>k</sub> = <i>μ</i><sub>k</sub><i>F</i><sub>N</sub> (sliding surfaces; F_N is not always mg)"],
  "traps": ["4–6 mistakes that cost points, each as: the mistake, then \"Fix:\" and how to avoid it."],
  "tip": "One exam tip, especially for free-response justifications (claim, evidence, reasoning) or graph and diagram questions."
}
```

Text format: inline HTML only: `<sub> <sup> <i> <b>`. Variables in italics with subscripts (`<i>v</i><sub>0</sub>`,
`<i>F</i><sub>N</sub>`, `<i>μ</i><sub>s</sub>`). Real minus sign `−`, `×`, `²` may be written `<sup>2</sup>`. No Markdown, no
LaTeX, no `^` or `_`. Units with a space (`9.8 m/s<sup>2</sup>`).

Content rules: correct physics (check every number with `python3 -c`); match what the class and AP Physics 1 emphasize:
conceptual reasoning, graphs, free-body diagrams, proportional reasoning, and justifications. Mention the classic
misconceptions (e.g. "centripetal force" is not a separate force on a free-body diagram; the normal force is not always
mg; static friction can point in the direction of motion; at the top of a throw the acceleration is still g).
An example of the format from a chemistry version of this app:

{"topic":"1.4","summary":"A mixture has a composition that can vary, unlike a pure substance. Exam questions give elemental-analysis or mass data for a sample and ask you to decide whether it is pure ...","mustKnow":["A pure substance has one fixed composition by mass; ...","Example: pure NaHCO<sub>3</sub> is 27.37% Na by mass. A sample that is 30% Na must contain something richer in sodium ..."],"formulas":["mass percent of a component = (mass of component/total mass of mixture) × 100"],"traps":["Dividing by the mass of one component instead of the total mass of the sample. Fix: the denominator of a mass percent of a mixture is always the mass of the whole sample."],"tip":"To justify a claim about purity or an impurity, give the numbers ...","unit":1}
