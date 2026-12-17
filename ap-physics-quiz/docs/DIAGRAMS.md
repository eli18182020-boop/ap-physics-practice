# Diagrams in answer explanations

Every multiple-choice explanation can show a **Picture it** block above **Work it through**. It holds up to three
drawings, listed in the question's `explainFigures`:

- a **scene**: a sketch of what is happening, with the real objects (a box, a cart, a person, a ball);
- for questions about forces, the **forces drawn on the actual object** in that scene (a `forces` item);
- a **free-body diagram** (`fbd`) of the object the question is about, and one more for a second object when the
  question needs both.

Free-response model answers use the same figure types in `modelFigures`. Generated questions return
`explainFigures` from `make()`; it is never saved with a test (it is drawn again from the generator and seed), so a
generator must not call the random helpers while building its figures.

The drawings come from data (diagrams.js), so they all look alike, follow the light and dark themes, fit their own
frame and place labels where they cover nothing. Colors: forces blue, acceleration orange, velocity green. A scene
with more than one kind of arrow gets a small key.

## Conventions

- **Angles** (`dir`, `angle`, `tilt`, `from`, `to` of an arc) are degrees counterclockwise from +x:
  0 = right, 90 = up, 180 = left, 270 = down. Up a ramp that rises to the right at 30° is `dir: 30`; the normal force
  on that ramp is `dir: 120`; friction down that ramp is `dir: 210`.
- **Scene positions** are SVG units with x to the right and **y down**. About 1 unit = 1 pixel; a scene is usually
  200 to 340 units wide. Labels are 12 to 13 units tall.
- **Labels** use the bank's markup: `<i>`, `<sub>`, `<sup>`, `<b>` only. Forces: `<i>F</i><sub>g</sub>`,
  `<i>F</i><sub>N</sub>`, `<i>T</i>`, `<i>f</i><sub>k</sub>`, `<i>f</i><sub>s</sub>`, `<i>F</i><sub>s</sub>` (spring),
  `<i>F</i><sub>app</sub>`. Add a value when the question gives one: `<i>F</i><sub>N</sub> = 42 N`. Minus signs are
  `−` (U+2212). Name who exerts a force in the caption or the text, not in the label.
- **Force sizes** (`size`) are the magnitudes, in newtons when known, otherwise in any consistent unit (for example
  mg = 1). Arrow lengths are drawn in proportion. The checker adds the forces up: they must cancel when `accel` is 0
  and point along `accel` otherwise. So the sizes must be physically right, not just roughly right.
- Never put velocity, "ma", "net force", "centripetal force" or "force of motion" on a free-body diagram. Velocity and
  acceleration arrows belong in the scene (`arrow` with kind `vel` or `acc`), and the acceleration of a free-body
  diagram is shown beside it (`accel`).
- Every figure has an `alt` text (what the drawing shows, for screen readers) and usually a short `caption` that says
  what to notice. Captions are one or two short sentences.

## `fbd`: one object and the forces on it

```json
{ "type": "fbd", "body": "box", "name": "crate", "surface": true, "axes": true,
  "alt": "Free-body diagram of the crate: push right, friction left, normal force up, gravity down; it speeds up to the right.",
  "caption": "The push is larger than friction, so the net force and the acceleration point right.",
  "accel": { "dir": 0 },
  "forces": [ { "label": "<i>F</i><sub>push</sub> = 60 N", "dir": 0, "size": 60 },
              { "label": "<i>f</i><sub>k</sub> = 40 N", "dir": 180, "size": 40 },
              { "label": "<i>F</i><sub>N</sub> = 98 N", "dir": 90, "size": 98 },
              { "label": "<i>F</i><sub>g</sub> = 98 N", "dir": 270, "size": 98 } ] }
```

| Field | Meaning |
| --- | --- |
| `body` | `dot` (the AP convention: arrows start on the dot), `box`, `ball` or `cart`. Use the real shape when it helps ("the forces on the actual object"); use `dot` when the question is about drawing the AP dot diagram. |
| `name` | Text written on the object (short: "crate", "2 kg", "A"). Not shown for a dot; say it in the caption. |
| `w`, `h` | Size of a box or cart (default 62 × 40), or a ball's diameter (`w`, default 44). |
| `tilt` | The object rests on a surface tilted this many degrees (a ramp). Draws the surface and turns the box. |
| `surface` | `true` draws the surface under a box or cart on level ground. `"above"`, `"left"` or `"right"` puts it on that side instead (a book pressed against a ceiling or a wall). With `tilt` the ramp surface is drawn by itself, except when a force has `parts` (so the dashed components stay visible); `false` hides it. |
| `axes` | `true` draws small +x and +y axes beside the diagram, turned with `tilt`; or two labels, kept short (`["+<i>x</i>", "+<i>y</i>"]`). |
| `forces` | `[{ label, dir, size, parts?, shift? }]`. `parts: ["<i>F</i> cos 30°", "<i>F</i> sin 30°"]` (or `true`) adds dashed components along the axes (the tilted ones when `tilt` is set). `shift` moves an arrow sideways (units) when two would overlap; forces that point the same way are spread apart automatically. An arrow with `parts` starts a little way out from the object, so its components do not run along the object's side. |
| `accel` | `0` (shows *a* = 0), `{ "dir": 90 }` (an orange arrow labelled *a*), `{ "dir": 270, "label": "<i>a</i><sub>c</sub>" }`, or `"skip"` when the question does not decide it. Required. |
| `long` | Length of the largest arrow (default 78). |
| `note` | A short line under the diagram. |

## `scene`: what is happening

```json
{ "type": "scene", "alt": "A box resting on a ramp that rises to the right, with the forces on it.", "caption": "The box sits still on the ramp.",
  "items": [ { "k": "incline", "id": "r", "x": 0, "y": 140, "w": 230, "angle": 30 },
             { "k": "block", "id": "b", "on": "r", "at": 0.55, "label": "box" },
             { "k": "forces", "on": "b", "accel": 0, "list": [
                 { "label": "<i>F</i><sub>g</sub>", "dir": 270, "size": 1 },
                 { "label": "<i>F</i><sub>N</sub>", "dir": 120, "size": 0.866 },
                 { "label": "<i>f</i><sub>s</sub>", "dir": 30, "size": 0.5 } ] } ] }
```

Items are drawn in order; give an `id` to anything a later item refers to.

| `k` | Fields |
| --- | --- |
| `ground` / `ceiling` | `x1`, `x2`, `y`: a line with hatching below (ground) or above (ceiling). |
| `wall` | `x`, `y1`, `y2`, `side` (`left` or `right`: where the hatching goes). |
| `incline` | `id`, `x`, `y` (bottom-left corner), `w` (base width), `angle`, `dir` (`right`: rises to the right, default; `left`), `label` (angle label, default *θ*; `""` for none). |
| `block` | `id`, `x`, `y` (centre), `w` (44), `h` (30), `rot`, `label`. Or `on` (an incline id) and `at` (0 = bottom, 1 = top of the slope). Or `ground: Y` to stand on the line y = Y. |
| `cart` | Like `block` (60 × 24) with two wheels; `ground: Y` puts the wheels on y = Y. |
| `ball` | `id`, `x`, `y`, `r` (11), `label`. `dot` is a small point object. |
| `person` | `id`, `x`, `ground`, `h` (64): a stick figure standing on y = ground. Forces start at the person's middle. `arms`: `right` or `left` (both arms straight out at shoulder height, hands `reach` from the body, default 0.34 × `h`: someone pushing), `up` (both arms raised, hands `reach` above the shoulders: holding something overhead). |
| `pulley` | `id`, `x`, `y`, `r` (11), `hang: Y` draws a strut up to y = Y. |
| `rope` | `pts: [[x, y], ...]` straight segments. |
| `line` / `path` | `pts` or `from`/`to`; `smooth` (curve through the points), `dash`, `muted`, `arrow` (head at the end). Use for trajectories and reference lines. |
| `spring` | `from`, `to`, `coils` (7), `width` (9). |
| `circle` | `x`, `y`, `r`, `dash` (default dashed), `muted`, `center`. `from`/`to` (degrees) draw only an arc, counterclockwise: a hilltop is `from: 55, to: 125`. |
| `dots` | `pts`, `labels`: a motion diagram (equal times between dots). |
| `arrow` | `from: [x, y]` and `to: [x, y]`, or `dir` and `len`; `kind`: `force`, `vel`, `acc` or `mute`; `label`. |
| `forces` | `on` (an object id), `list` (as in `fbd`), `accel` (as in `fbd`, required; `"skip"` if only some forces are drawn), `long` (56), `axis`, `from` (`edge` or `center`). Draws the forces on the actual object. In a scene a force may have `push: true`: its arrow ends on the object's side where the push lands, tail out in the air, the way a hand or a stick pushes. Put the pusher's hands at that side. |
| `angle` | `x`, `y`, `r`, `from`, `to` (degrees), `label`. |
| `text` | `x`, `y`, `text`, `anchor` (`start`, `middle`, `end`), `size`, `muted`. |
| `rect` | `x`, `y` (top-left), `w`, `h`, `fill: "none"` for an outline (an elevator car), `label`, `id`. |
| `table` | `x`, `y` (top), `w`, `h` (legs included). |
| `measure` | `from`, `to`, `label`: a dimension line ("<i>h</i> = 20 m"). |
| `fluid` | `x`, `y` (top-left of the liquid; its surface), `w`, `h`, `walls: true` (an open-topped container around it, rising `rim` units above the surface, default 16), `surface: false` (no surface line, for a liquid filling a closed pipe), `label` (e.g. "water"), `id`. Draw objects that float or sink after it. |
| `poly` | `pts: [[x, y], ...]` (3 or more): a filled outline. `fill`: `ramp` (grey, default: a curved hill, a wedge), `obj` (an object, drawn with the objects), `fluid` (liquid: a pipe that narrows, a U-tube), `none` (outline only). `label`, `id`. Draw the walls of a pipe as `line`s on top. |
| `pivot` | `x`, `y` (the axis), `size` (12), `label`: a pin on a triangular support, under a seesaw or beam. `style: "pin"` draws the pin alone (a wheel's axle, a hinge, a door's hinge seen from above). |
| `turn` | `x`, `y` (the centre), `r` (26), `from`, `to` (degrees; counterclockwise when `to` > `from`, clockwise when `to` < `from`; at least 30° apart), `kind`: `force` (a torque, blue), `vel` (angular velocity ω, green), `acc` (angular acceleration α, orange) or `mute` (the sense of a rotation), `label`. |

A scene's `accel: { "at": [x, y], "dir": 90 }` draws an acceleration arrow for the whole picture. `legend: false`
hides the key.

## `bars`: energy and momentum bar charts

```json
{ "type": "bars", "blocks": true,
  "alt": "Energy bar charts for a ball dropped from rest: 4 blocks of gravitational potential energy before, 4 blocks of kinetic energy just before it lands.",
  "caption": "Earth–ball system: potential energy becomes kinetic energy; the total stays 4 blocks.",
  "groups": [ { "title": "Initial", "bars": [ { "label": "<i>K</i>", "value": 0 }, { "label": "<i>U</i><sub>g</sub>", "value": 4 }, { "label": "<i>U</i><sub>s</sub>", "value": 0 } ] },
              { "title": "Work", "flow": true, "bars": [ { "label": "<i>W</i>", "value": 0 } ] },
              { "title": "Final", "bars": [ { "label": "<i>K</i>", "value": 4 }, { "label": "<i>U</i><sub>g</sub>", "value": 0 }, { "label": "<i>U</i><sub>s</sub>", "value": 0 }, { "label": "Δ<i>E</i><sub>int</sub>", "value": 0 } ] } ] }
```

| Field | Meaning |
| --- | --- |
| `groups` | Side by side, each with a `title` ("Initial", "Final", "Before", "After") and `bars: [{ label, value, text?, show? }]`. A group with `flow: true` is what crosses the system boundary between two others (work done on the system, energy that leaves). |
| `blocks` | `true`: values are whole numbers of blocks and each block is drawn (the usual energy "bar chart" of AP Physics). |
| `values` | `true`: writes each value above (or below) its bar; `text` replaces the number, `show: false` hides it. Use for momentum charts with signs (+8, −2). |
| `barWidth`, `note` | Bar width (24) and a short line under the chart. |

Values may be negative (momentum to the left, or a negative gravitational potential energy when the zero is above).
The totals must be right: in an energy chart, initial total + work in = final total; in a momentum chart of an
isolated system, the totals before and after are equal.

## What to draw in Units 3–8

- **Energy (Unit 3, 6.1, 7.4)**: a scene of the start and end positions (heights with `measure`, speeds with `vel`
  arrows, a spring's compression), and energy bar charts (`bars` with `blocks`) for the chosen system. Name the system
  in the caption ("Earth–ball system").
- **Work**: a scene with the force and the displacement (a `mute` arrow labelled Δ<i>x</i>, or a `measure`), the angle
  between them, and an `xy` force–position graph with the area that equals the work.
- **Momentum (Unit 4)**: before and after scenes (velocity arrows on each object, with values), momentum bar charts
  (`bars` with `values`), and `xy` force–time graphs whose area is the impulse.
- **Rotation (Units 5–6)**: the object with its `pivot`, the forces where they act (scene `arrow`s of kind `force`
  starting at the point of application, so the lever arm shows), a `measure` for each lever arm, `turn` arrows for
  torques, ω and α, and `xy` graphs of θ, ω or α against time. A beam in equilibrium: the clockwise and
  counterclockwise torques in the caption.
- **Oscillations (Unit 7)**: the mass on its spring (or pendulum) at the turning points and at equilibrium, with `vel`
  and `acc` arrows, and `xy` graphs of x, v and a against time (one period or two, `mode: "curve"`, points every
  1/16 period).
- **Fluids (Unit 8)**: a `fluid` container, the object in it with its forces (`forces` with F<sub>b</sub>,
  F<sub>g</sub>, T or F<sub>N</sub>), `measure` lines for depths, and pipes drawn with `poly` (fill `fluid`) and
  velocity arrows longer where the pipe is narrower.

## What to draw (Units 1–2)

- **Forces** (Unit 2): a scene with the forces on the actual object, and a free-body diagram of the object the
  question asks about. Two objects that interact (pushing, a rope between them, stacked): one free-body diagram
  each, with matching third-law pairs equal and opposite. A system treated as one object: one diagram of the
  system with only external forces.
- **Motion** (Unit 1): a scene of the motion: the path, velocity arrows (green) and acceleration arrows (orange) at
  the moments that matter, a motion diagram (`dots`) for speeding up or slowing down, a dimension line for heights
  and ranges. Projectiles in flight: a free-body diagram with gravity alone makes the point that nothing pushes them
  forward.
- **Graphs**: a scene of the motion the graph describes (where the object is and which way v and a point).
- Skip the picture only when the question has no physical situation to draw (a definition or a unit question).
- The drawing must agree with the correct answer, the worked solution and its numbers. It must not show anything
  a wrong choice claims.

## Checking

```sh
node tools/check-diagrams.js FILE.json           # fields, labels, and whether the forces add up to the acceleration
node tools/browser-check-diagrams.js . FILE.json OUTDIR   # draws each question, reports overlapping labels, saves pictures
node tools/check-diagrams.js --bank .         # everything in data/mcq.json and data/frq.json
```

(In the repository these are `tools/check-diagrams.js` and `tools/browser-check-diagrams.js`.)
