/* The Formula sheet tab: every formula of AP Physics 1, grouped by unit and topic (Units 1 and 2, the semester final,
   shown first by default). Each one says whether the exam's equation
   sheet (ref.js, the sheet shown during tests) gives it, what the symbols mean, when to use it, and the usual trap.
   Text uses the same small markup as the question bank (static, written here, never from users).
   The data loads in Node too (g.Formulas), so tools/test-engine.js can check it. */
(function (g) {
  'use strict'
  // t: topic id; sheet: given on the equation sheet; f: the formula; sym: what the symbols mean; use: when to use it; trap: a common mistake
  var LIST = [
    // ---------- Unit 1 ----------
    { t: '1.1', name: 'Components of a vector', sheet: false, f: '<i>A</i><sub>x</sub> = <i>A</i> cos <i>θ</i>, <i>A</i><sub>y</sub> = <i>A</i> sin <i>θ</i>',
      sym: '<i>A</i> = magnitude, <i>θ</i> = angle measured from the +<i>x</i> axis', use: 'Splitting a velocity, displacement or force into perpendicular parts.',
      trap: 'The part next to the angle gets cos. If the angle is measured from the vertical, or on an incline from the line perpendicular to the slope (as for the weight), sine and cosine swap. Draw the triangle first.' },
    { t: '1.1', name: 'Magnitude and direction from components', sheet: false, f: '<i>A</i> = √(<i>A</i><sub>x</sub><sup>2</sup> + <i>A</i><sub>y</sub><sup>2</sup>), tan <i>θ</i> = <i>A</i><sub>y</sub> / <i>A</i><sub>x</sub>',
      sym: 'From the right-triangle rules on the sheet', use: 'Putting parts back together into one vector: a resultant velocity or a net force.',
      trap: 'A calculator’s tan⁻¹ cannot tell which way the vector points when a component is negative. Check the angle against your sketch.' },
    { t: '1.1', name: 'Adding vectors', sheet: false, f: '<i>R</i><sub>x</sub> = <i>A</i><sub>x</sub> + <i>B</i><sub>x</sub>, <i>R</i><sub>y</sub> = <i>A</i><sub>y</sub> + <i>B</i><sub>y</sub>',
      sym: '<i>R</i> = resultant (sum) of vectors <i>A</i> and <i>B</i>', use: 'Any sum of vectors that do not point the same way: add the parts, then find the magnitude.',
      trap: 'Never add the magnitudes of vectors that point in different directions: 3 m east plus 4 m north is 5 m, not 7 m.' },

    { t: '1.2', name: 'Displacement', sheet: false, f: 'Δ<i>x</i> = <i>x</i><sub>f</sub> − <i>x</i><sub>i</sub>',
      sym: 'final position minus starting position; a vector with a sign', use: 'Whenever a question asks how far from the start, or for average velocity.',
      trap: 'Distance (total path length) is a scalar and never negative. A round trip has zero displacement but not zero distance.' },
    { t: '1.2', name: 'Average velocity and average acceleration', sheet: false, f: '<i>v</i><sub>avg</sub> = Δ<i>x</i> / Δ<i>t</i>, <i>a</i><sub>avg</sub> = Δ<i>v</i> / Δ<i>t</i>',
      sym: 'Δ means final minus initial', use: 'Over any time interval, even when the acceleration is not constant.',
      trap: 'Average speed is total distance ÷ time. It equals the size of the average velocity only if the object moves one way along a straight line; a round trip or a curved path makes the distance larger.' },
    { t: '1.2', name: 'Velocity and time', sheet: true, f: '<i>v</i><sub>x</sub> = <i>v</i><sub>x0</sub> + <i>a</i><sub>x</sub><i>t</i>',
      sym: '<i>v</i><sub>x0</sub> = starting velocity, <i>a</i><sub>x</sub> = constant acceleration', use: 'Constant acceleration, when the displacement is neither given nor asked for.',
      trap: 'Only for constant acceleration. Pick a positive direction and give every velocity and acceleration its sign.' },
    { t: '1.2', name: 'Position and time', sheet: true, f: '<i>x</i> = <i>x</i><sub>0</sub> + <i>v</i><sub>x0</sub><i>t</i> + ½<i>a</i><sub>x</sub><i>t</i><sup>2</sup>',
      sym: '<i>x</i><sub>0</sub> = starting position', use: 'Constant acceleration, when the final velocity is neither given nor asked for.',
      trap: 'Forgetting the ½, or squaring the whole of <i>a</i><sub>x</sub><i>t</i>.' },
    { t: '1.2', name: 'Velocity and displacement (no time)', sheet: true, f: '<i>v</i><sub>x</sub><sup>2</sup> = <i>v</i><sub>x0</sub><sup>2</sup> + 2<i>a</i><sub>x</sub>(<i>x</i> − <i>x</i><sub>0</sub>)',
      sym: '<i>x</i> − <i>x</i><sub>0</sub> = displacement', use: 'Constant acceleration, when the time is neither given nor asked for (stopping distances).',
      trap: 'Taking the square root gives a size only: decide the direction of the velocity yourself.' },
    { t: '1.2', name: 'Displacement from average velocity', sheet: false, f: 'Δ<i>x</i> = ½(<i>v</i><sub>x0</sub> + <i>v</i><sub>x</sub>)<i>t</i>',
      sym: 'the average of the starting and final velocities, times the time', use: 'Constant acceleration, when the acceleration is not given.',
      trap: 'Averaging the two velocities like this works only when the acceleration is constant.' },
    { t: '1.2', name: 'Thrown straight up', sheet: false, f: '<i>t</i><sub>top</sub> = <i>v</i><sub>0</sub> / <i>g</i>, <i>h</i><sub>max</sub> = <i>v</i><sub>0</sub><sup>2</sup> / (2<i>g</i>)',
      sym: '<i>v</i><sub>0</sub> = launch speed; <i>a</i> = −<i>g</i> the whole time (up positive)', use: 'Free fall with no air resistance. Back at the launch height, the total time is 2<i>v</i><sub>0</sub>/<i>g</i> and the speed is <i>v</i><sub>0</sub> again.',
      trap: 'At the top the velocity is zero but the acceleration is still <i>g</i> downward.' },

    { t: '1.3', name: 'Slope of a position–time graph', sheet: false, f: 'slope of <i>x</i>–<i>t</i> = velocity',
      sym: 'steeper means faster; the sign of the slope gives the direction', use: 'Reading velocity from a position graph; a curve means the velocity is changing.',
      trap: 'Reading the height of the graph (position) when the question asks for velocity.' },
    { t: '1.3', name: 'Velocity–time graph', sheet: false, f: 'slope of <i>v</i>–<i>t</i> = acceleration; area under <i>v</i>–<i>t</i> = displacement',
      sym: 'area below the time axis counts as negative displacement', use: 'Finding acceleration or how far an object went from a velocity graph.',
      trap: 'Where the graph crosses zero the object turns around; its acceleration is not zero there unless the slope is zero.' },
    { t: '1.3', name: 'Area under an acceleration–time graph', sheet: false, f: 'area under <i>a</i>–<i>t</i> = change in velocity Δ<i>v</i>',
      sym: 'add the starting velocity to get the final velocity', use: 'Acceleration graphs, including ones where the acceleration changes.',
      trap: 'The area gives Δ<i>v</i>, not the velocity itself.' },

    { t: '1.4', name: 'Relative velocity', sheet: false, f: '<i>v</i><sub>A rel C</sub> = <i>v</i><sub>A rel B</sub> + <i>v</i><sub>B rel C</sub>',
      sym: 'for example, a boat’s velocity relative to the ground = its velocity relative to the water + the water’s velocity relative to the ground', use: 'Boats in rivers, planes in wind, walking on a moving train or walkway.',
      trap: 'Add these as vectors (perpendicular ones with the Pythagorean theorem), and remember <i>v</i><sub>A rel B</sub> = −<i>v</i><sub>B rel A</sub>.' },

    { t: '1.5', name: 'Projectile motion', sheet: false, f: '<i>a</i><sub>x</sub> = 0, <i>a</i><sub>y</sub> = −<i>g</i>; <i>v</i><sub>x0</sub> = <i>v</i><sub>0</sub> cos <i>θ</i>, <i>v</i><sub>y0</sub> = <i>v</i><sub>0</sub> sin <i>θ</i>',
      sym: 'up positive; <i>θ</i> = launch angle above the horizontal', use: 'Every projectile: horizontal motion at constant velocity, vertical motion in free fall, joined by the same time.',
      trap: 'Never put the horizontal and vertical numbers into one kinematics equation. The only thing they share is <i>t</i>.' },
    { t: '1.5', name: 'Launched horizontally from a height', sheet: false, f: '<i>t</i> = √(2<i>h</i> / <i>g</i>), horizontal distance = <i>v</i><sub>0</sub><i>t</i>',
      sym: '<i>h</i> = drop height, <i>v</i><sub>0</sub> = horizontal launch speed', use: 'A ball rolling off a table or a package dropped from a moving plane.',
      trap: 'The time to fall depends only on the height, not on how fast it was launched sideways.' },
    { t: '1.5', name: 'Time in the air and range on level ground', sheet: false, f: '<i>t</i> = 2<i>v</i><sub>0</sub> sin <i>θ</i> / <i>g</i>, <i>R</i> = <i>v</i><sub>0</sub><sup>2</sup> sin 2<i>θ</i> / <i>g</i>',
      sym: 'landing at the launch height; the range is largest at 45°, and angles that add to 90° give the same range', use: 'Quick checks and comparison questions. You can always rebuild these from the projectile rules.',
      trap: 'Only when the projectile lands at the height it was launched from.' },
    { t: '1.5', name: 'Speed at any moment', sheet: false, f: '<i>v</i> = √(<i>v</i><sub>x</sub><sup>2</sup> + <i>v</i><sub>y</sub><sup>2</sup>)',
      sym: '<i>v</i><sub>x</sub> stays the same; <i>v</i><sub>y</sub> changes by −<i>g</i> each second', use: 'Impact speed, or speed at a given time.',
      trap: 'At the top of the path the speed is <i>v</i><sub>x</sub>, not zero. Only the vertical velocity is zero there.' },

    // ---------- Unit 2 ----------
    { t: '2.1', name: 'Center of mass', sheet: true, f: '<i>x</i><sub>cm</sub> = Σ<i>m</i><sub>i</sub><i>x</i><sub>i</sub> / Σ<i>m</i><sub>i</sub>',
      sym: '<i>m</i><sub>i</sub>, <i>x</i><sub>i</sub> = the mass and position of each object', use: 'Where the center of mass of a system is. Choose the origin to make the numbers easy.',
      trap: 'It sits closer to the heavier object, and it can be in empty space between objects.' },
    { t: '2.1', name: 'A system as one object', sheet: true, f: '<i>a</i><sub>sys</sub> = <i>F</i><sub>net, external</sub> / <i>m</i><sub>total</sub>',
      sym: 'the sheet’s <i>a</i><sub>sys</sub> = Σ<i>F</i> / <i>m</i><sub>sys</sub> applied to the whole system; forces between objects inside it cancel in pairs, so only outside forces count', use: 'Several objects moving together: find their shared acceleration first, then look at one object.',
      trap: 'Leaving an internal force (such as tension between two carts) in the system’s net force.' },

    { t: '2.2', name: 'Weight', sheet: false, f: '<i>F</i><sub>g</sub> = <i>mg</i>',
      sym: '<i>g</i> = 9.8 m/s<sup>2</sup> (or 10 m/s<sup>2</sup> when the question says so), always straight down', use: 'The gravitational force on any object near a planet’s surface.',
      trap: 'Mass (kg) is not weight (N). An object’s weight does not change because it is moving or on a slope.' },
    { t: '2.2', name: 'Weight on an incline', sheet: false, f: 'along the slope: <i>mg</i> sin <i>θ</i>; into the slope: <i>mg</i> cos <i>θ</i>',
      sym: '<i>θ</i> = angle of the incline above the horizontal', use: 'Every incline: tilt the axes so that one runs along the slope.',
      trap: 'Check the limits: at <i>θ</i> = 0 the part along the slope must be zero. If it is not, sine and cosine are swapped.' },
    { t: '2.2', name: 'Normal force', sheet: false, f: 'flat floor: <i>F</i><sub>N</sub> = <i>mg</i>; incline: <i>F</i><sub>N</sub> = <i>mg</i> cos <i>θ</i>; push at angle <i>φ</i> below horizontal: <i>F</i><sub>N</sub> = <i>mg</i> + <i>F</i> sin <i>φ</i>',
      sym: 'from balancing the forces perpendicular to the surface (no acceleration that way)', use: 'Before finding friction. A pull at angle <i>φ</i> above the horizontal gives <i>F</i><sub>N</sub> = <i>mg</i> − <i>F</i> sin <i>φ</i>.',
      trap: 'The normal force is whatever the surface must push. It equals <i>mg</i> only on a flat surface with no other vertical forces and no vertical acceleration.' },
    { t: '2.2', name: 'Tension in an ideal rope', sheet: false, f: 'same tension <i>T</i> all along a light rope, even over an ideal pulley',
      sym: 'light = massless; ideal pulley = massless and frictionless', use: 'Pulleys and connected objects: the same <i>T</i> acts on each object at either end.',
      trap: 'A rope can only pull, along its own length.' },

    { t: '2.3', name: 'Newton’s third law', sheet: false, f: '<i>F</i><sub>A on B</sub> = −<i>F</i><sub>B on A</sub>',
      sym: 'the same size, opposite directions, the same type of force, acting on different objects', use: 'Collisions, pushes between objects, a truck and a car: the forces are always equal in size.',
      trap: 'Weight and the normal force on the same object are not a third-law pair. The pair for Earth’s pull on you is your pull on Earth.' },

    { t: '2.4', name: 'Newton’s first law', sheet: false, f: 'Σ<i>F</i> = 0 ⇔ constant velocity (<i>a</i> = 0)',
      sym: 'at rest is constant velocity too', use: 'Equilibrium questions: anything at rest or moving at a steady speed in a straight line.',
      trap: 'Motion does not need a force. An object moving at constant velocity has balanced forces, not a forward “force of motion”.' },

    { t: '2.5', name: 'Newton’s second law', sheet: true, f: '<i>a</i><sub>sys</sub> = Σ<i>F</i> / <i>m</i><sub>sys</sub> = <i>F</i><sub>net</sub> / <i>m</i><sub>sys</sub>',
      sym: 'apply along each axis: Σ<i>F</i><sub>x</sub> = <i>ma</i><sub>x</sub>, Σ<i>F</i><sub>y</sub> = <i>ma</i><sub>y</sub>', use: 'Whenever forces and acceleration are connected. Draw the free-body diagram first.',
      trap: '<i>ma</i> is not a force on the diagram. The acceleration points the same way as the net force, not necessarily the way the object moves.' },
    { t: '2.5', name: 'Apparent weight in an elevator', sheet: false, f: '<i>F</i><sub>N</sub> = <i>m</i>(<i>g</i> + <i>a</i>)',
      sym: '<i>a</i> = acceleration, positive upward; a scale reads <i>F</i><sub>N</sub>', use: 'Elevators and anything accelerating vertically.',
      trap: 'It depends on the direction of the acceleration, not the velocity: slowing down on the way up reads less than <i>mg</i>. In free fall the scale reads zero.' },
    { t: '2.5', name: 'Two masses over a pulley (Atwood machine)', sheet: false, f: '<i>a</i> = (<i>m</i><sub>1</sub> − <i>m</i><sub>2</sub>)<i>g</i> / (<i>m</i><sub>1</sub> + <i>m</i><sub>2</sub>), <i>T</i> = 2<i>m</i><sub>1</sub><i>m</i><sub>2</sub><i>g</i> / (<i>m</i><sub>1</sub> + <i>m</i><sub>2</sub>)',
      sym: '<i>m</i><sub>1</sub> is the heavier mass; light rope, ideal pulley', use: 'Checking an answer. On the exam, write Newton’s second law for each mass and solve them together.',
      trap: 'The tension is between the two weights: more than <i>m</i><sub>2</sub><i>g</i> and less than <i>m</i><sub>1</sub><i>g</i>, not equal to either.' },
    { t: '2.5', name: 'Block on a table pulled by a hanging mass', sheet: false, f: '<i>a</i> = (<i>m</i><sub>h</sub> − <i>μ</i><sub>k</sub><i>m</i><sub>t</sub>)<i>g</i> / (<i>m</i><sub>h</sub> + <i>m</i><sub>t</sub>)',
      sym: '<i>m</i><sub>h</sub> = hanging mass, <i>m</i><sub>t</sub> = mass on the table; light rope, ideal pulley; only while the block slides (from rest it starts only if <i>m</i><sub>h</sub> > <i>μ</i><sub>s</sub><i>m</i><sub>t</sub>, otherwise <i>a</i> = 0); use <i>μ</i><sub>k</sub> = 0 for a frictionless table', use: 'Checking an answer for the classic table-and-pulley setup.',
      trap: 'The tension is less than <i>m</i><sub>h</sub><i>g</i> while the hanging mass accelerates downward.' },
    { t: '2.5', name: 'Blocks pushed together', sheet: false, f: '<i>a</i> = <i>F</i> / (<i>m</i><sub>1</sub> + <i>m</i><sub>2</sub>), force between them = <i>m</i><sub>2</sub><i>F</i> / (<i>m</i><sub>1</sub> + <i>m</i><sub>2</sub>)',
      sym: 'force <i>F</i> pushes <i>m</i><sub>1</sub>, which pushes <i>m</i><sub>2</sub>; frictionless surface', use: 'Contact-force questions: the force between blocks pushes only the block in front.',
      trap: 'The force between the blocks is less than <i>F</i>, and the two blocks push on each other equally (third law).' },
    { t: '2.5', name: 'Sliding on an incline', sheet: false, f: 'frictionless: <i>a</i> = <i>g</i> sin <i>θ</i>; sliding down with friction: <i>a</i> = <i>g</i>(sin <i>θ</i> − <i>μ</i><sub>k</sub> cos <i>θ</i>)',
      sym: 'acceleration along the slope, down the slope positive', use: 'Blocks on ramps. Sliding up the slope, friction also points down the slope, so the block slows at <i>g</i>(sin <i>θ</i> + <i>μ</i><sub>k</sub> cos <i>θ</i>).',
      trap: 'The mass cancels: a heavy and a light block slide down a frictionless ramp with the same acceleration.' },

    { t: '2.6', name: 'Universal gravitation', sheet: true, f: '|<i>F</i><sub>g</sub>| = <i>G</i><i>m</i><sub>1</sub><i>m</i><sub>2</sub> / <i>r</i><sup>2</sup>',
      sym: '<i>G</i> = 6.67 × 10<sup>−11</sup> N·m<sup>2</sup>/kg<sup>2</sup>, <i>r</i> = distance between the centers', use: 'Gravity between planets, moons and satellites, and scaling questions.',
      trap: 'Inverse square: doubling <i>r</i> makes the force ¼ as large. Measure <i>r</i> from the planet’s center, not its surface.' },
    { t: '2.6', name: 'Gravitational field', sheet: false, f: '<i>g</i> = <i>G</i><i>M</i> / <i>r</i><sup>2</sup>',
      sym: '<i>M</i> = the planet’s mass, <i>r</i> = distance from its center', use: 'The value of <i>g</i> on another planet or at a height above Earth.',
      trap: 'At the surface <i>r</i> is the planet’s radius. Twice the radius with the same mass gives ¼ the surface <i>g</i>.' },

    { t: '2.7', name: 'Kinetic friction', sheet: true, f: '<i>F</i><sub>f</sub> = <i>μ</i><sub>k</sub><i>F</i><sub>N</sub>',
      sym: '<i>μ</i><sub>k</sub> = coefficient of kinetic friction; from |<i>F</i><sub>f</sub>| ≤ |<i>μF</i><sub>N</sub>| on the sheet', use: 'Whenever surfaces slide over each other. It points against the sliding.',
      trap: 'Use the normal force, which is not always <i>mg</i>. Kinetic friction does not depend on speed or contact area.' },
    { t: '2.7', name: 'Static friction', sheet: true, f: '<i>F</i><sub>f</sub> ≤ <i>μ</i><sub>s</sub><i>F</i><sub>N</sub>',
      sym: '<i>μ</i><sub>s</sub> = coefficient of static friction, usually larger than <i>μ</i><sub>k</sub>', use: 'Objects that are not slipping. It is only as large as needed to stop slipping, up to <i>μ</i><sub>s</sub><i>F</i><sub>N</sub>.',
      trap: 'Use <i>μ</i><sub>s</sub><i>F</i><sub>N</sub> only when the object is just about to slip. Otherwise find static friction from the other forces.' },
    { t: '2.7', name: 'Sliding to a stop on a flat surface', sheet: false, f: '<i>a</i> = <i>μ</i><sub>k</sub><i>g</i> (slowing), stopping distance <i>d</i> = <i>v</i><sub>0</sub><sup>2</sup> / (2<i>μ</i><sub>k</sub><i>g</i>)',
      sym: 'friction is the only horizontal force', use: 'Skidding cars and sliding pucks.',
      trap: 'The mass cancels: a heavy and a light box with the same <i>μ</i><sub>k</sub> skid the same distance from the same speed.' },
    { t: '2.7', name: 'Steepest incline before slipping', sheet: false, f: '<i>μ</i><sub>s</sub> = tan <i>θ</i><sub>max</sub>',
      sym: 'from <i>mg</i> sin <i>θ</i> = <i>μ</i><sub>s</sub><i>mg</i> cos <i>θ</i>', use: 'Measuring <i>μ</i><sub>s</sub> by tilting a ramp until the block starts to slide.',
      trap: 'Below that angle, static friction equals <i>mg</i> sin <i>θ</i>, not <i>μ</i><sub>s</sub><i>mg</i> cos <i>θ</i>.' },

    { t: '2.8', name: 'Hooke’s law', sheet: true, f: '<i>F</i><sub>s</sub> = −<i>k</i>Δ<i>x</i>',
      sym: '<i>k</i> = spring constant (N/m), Δ<i>x</i> = stretch or compression from the spring’s natural length', use: 'Any ideal spring. The minus sign means the force points back toward the natural length.',
      trap: 'Δ<i>x</i> is measured from the natural length, not from the spring’s full length or from where it was let go.' },
    { t: '2.8', name: 'Mass hanging at rest on a spring', sheet: false, f: '<i>k</i>Δ<i>x</i> = <i>mg</i>, so Δ<i>x</i> = <i>mg</i> / <i>k</i>',
      sym: 'the spring force balances the weight', use: 'Finding <i>k</i> from a stretch, or reading <i>k</i> as the slope of a force–stretch graph.',
      trap: 'On a graph of force against stretch, the slope is <i>k</i>; on a graph of stretch against force, the slope is 1/<i>k</i>.' },

    { t: '2.9', name: 'Centripetal acceleration', sheet: true, f: '<i>a</i><sub>c</sub> = <i>v</i><sup>2</sup> / <i>r</i>',
      sym: 'points toward the center of the circle', use: 'Anything moving in a circle, even at constant speed.',
      trap: 'Constant speed does not mean zero acceleration: the direction of the velocity keeps changing.' },
    { t: '2.9', name: 'Speed, period and frequency', sheet: false, f: '<i>v</i> = 2π<i>r</i> / <i>T</i>, <i>T</i> = 1 / <i>f</i>',
      sym: '<i>T</i> = time for one revolution, <i>f</i> = revolutions per second (the sheet prints only <i>T</i> = 1/<i>f</i>)', use: 'When a question gives the time for a lap or revolutions per minute.',
      trap: 'Convert revolutions per minute to per second (÷ 60) before using <i>f</i>.' },
    { t: '2.9', name: 'Net force in circular motion', sheet: false, f: 'Σ<i>F</i><sub>toward center</sub> = <i>m</i><i>v</i><sup>2</sup> / <i>r</i>',
      sym: 'Newton’s second law with <i>a</i><sub>c</sub>; inward forces positive', use: 'Every circular-motion problem: add the real forces toward the center.',
      trap: '“Centripetal force” is not a separate force on the free-body diagram. It is the net inward force from tension, gravity, normal force or friction.' },
    { t: '2.9', name: 'Top of a vertical circle', sheet: false, f: '<i>F</i><sub>N</sub> (or <i>T</i>) + <i>mg</i> = <i>m</i><i>v</i><sup>2</sup> / <i>r</i>; slowest speed that keeps the circle: <i>v</i> = √(<i>gr</i>)',
      sym: 'inside a loop, or a ball on a string; both forces point down, toward the center', use: 'Roller-coaster loops and a bucket swung overhead.',
      trap: 'At the slowest possible speed the normal force (or tension) is zero and gravity alone provides the inward force.' },
    { t: '2.9', name: 'Bottom of a vertical circle', sheet: false, f: '<i>F</i><sub>N</sub> (or <i>T</i>) − <i>mg</i> = <i>m</i><i>v</i><sup>2</sup> / <i>r</i>',
      sym: 'the normal force (or tension) points up, toward the center', use: 'The bottom of a loop or swing, where a rider feels heaviest.',
      trap: 'Here the normal force (or tension) is larger than <i>mg</i>, so a string is most likely to break at the bottom.' },
    { t: '2.9', name: 'Over the top of a hill', sheet: false, f: '<i>mg</i> − <i>F</i><sub>N</sub> = <i>m</i><i>v</i><sup>2</sup> / <i>r</i>; leaves the road when <i>v</i> > √(<i>gr</i>)',
      sym: 'the center of the circle is below the car', use: 'Cars over a rounded hilltop, where a rider feels lighter.',
      trap: 'The normal force is less than <i>mg</i> at the top of a hill, not equal to it.' },
    { t: '2.9', name: 'Flat curve held by friction', sheet: false, f: '<i>v</i><sub>max</sub> = √(<i>μ</i><sub>s</sub><i>gr</i>)',
      sym: 'static friction provides the inward force: <i>μ</i><sub>s</sub><i>mg</i> ≥ <i>m</i><i>v</i><sup>2</sup>/<i>r</i>', use: 'A car turning on a flat road, or a coin on a turntable.',
      trap: 'The friction points toward the center of the curve, not backward. The mass cancels.' },
    { t: '2.9', name: 'Speed in a circular orbit', sheet: false, f: '<i>v</i> = √(<i>G</i><i>M</i> / <i>r</i>)',
      sym: '<i>M</i> = the planet’s mass, <i>r</i> = orbit radius from the planet’s center (planet’s radius + altitude); from <i>G</i><i>M</i><i>m</i>/<i>r</i><sup>2</sup> = <i>m</i><i>v</i><sup>2</sup>/<i>r</i>, with gravity the only force; the period is <i>T</i> = 2π<i>r</i>/<i>v</i>', use: 'Satellites and moons in circular orbits.',
      trap: 'The satellite’s own mass cancels. Astronauts in orbit feel weightless because they are in free fall, not because gravity is gone.' },
    { t: '2.9', name: 'Conical pendulum', sheet: false, f: '<i>F</i><sub>T</sub> cos <i>θ</i> = <i>mg</i>, <i>F</i><sub>T</sub> sin <i>θ</i> = <i>m</i><i>v</i><sup>2</sup> / <i>r</i>, so tan <i>θ</i> = <i>v</i><sup>2</sup> / (<i>g</i><i>r</i>)',
      sym: '<i>F</i><sub>T</sub> = tension, <i>θ</i> = angle of the string from the vertical, <i>r</i> = radius of the horizontal circle (<i>r</i> = <i>L</i> sin <i>θ</i> for a string of length <i>L</i>)', use: 'A ball on a string swung in a horizontal circle, or a swing ride.',
      trap: 'The tension is always larger than <i>mg</i>, because only its vertical part holds the ball up. The radius is not the string length.' },
    // ---------- Units 3–8 (from data/formulas-u*.json, written by tools/build-content.js) ----------
    {"t":"3.1","name":"Translational kinetic energy","sheet":true,"f":"<i>K</i> = ½<i>mv</i><sup>2</sup>","sym":"<i>K</i> = kinetic energy (J), <i>m</i> = mass (kg), <i>v</i> = speed (m/s); 1 J = 1 N·m = 1 kg·m<sup>2</sup>/s<sup>2</sup>","use":"Any object that moves from place to place. Twice the mass gives 2 times <i>K</i>; twice the speed gives 4 times.","trap":"Only <i>v</i> is squared. <i>K</i> has no direction and is never negative."},
    {"t":"3.1","name":"Change in kinetic energy","sheet":false,"f":"Δ<i>K</i> = ½<i>mv</i><sup>2</sup> − ½<i>m</i><i>v</i><sub>0</sub><sup>2</sup>","sym":"<i>v</i> = final speed, <i>v</i><sub>0</sub> = starting speed (m/s); Δ<i>K</i> is negative when the object slows down (J)","use":"Speeding up or slowing down, often together with Δ<i>K</i> = Σ<i>W</i>.","trap":"Do not square the change in speed. Find <i>K</i> at each speed, then subtract."},
    {"t":"3.1","name":"Speed from kinetic energy","sheet":false,"f":"<i>v</i> = √(2<i>K</i> / <i>m</i>)","sym":"<i>K</i> in J and <i>m</i> in kg give <i>v</i> in m/s","use":"The last step of many energy problems: you know <i>K</i> and want the speed.","trap":"To double <i>K</i>, multiply the speed by √2, not by 2."},
    {"t":"3.2","name":"Work done by a constant force","sheet":true,"f":"<i>W</i> = <i>F</i><sub>∥</sub><i>d</i> = <i>Fd</i> cos <i>θ</i>","sym":"<i>W</i> = work (J), <i>F</i><sub>∥</sub> = part of the force along the displacement (N), <i>d</i> = size of the displacement of the point where the force acts (m), <i>θ</i> = angle between the force and the displacement","use":"A force that stays the same while the object moves in a straight line. Positive work adds energy; negative work takes it out; at 90° the work is zero.","trap":"<i>θ</i> is not always the angle in the picture. For gravity on a block sliding down a 30° ramp, <i>θ</i> = 60°."},
    {"t":"3.2","name":"Work–energy theorem","sheet":true,"f":"Δ<i>K</i> = Σ<i>W</i><sub>i</sub> = Σ<i>F</i><sub>∥,i</sub><i>d</i><sub>i</sub>","sym":"Σ<i>W</i><sub>i</sub> = net work: the work of every force on the object, added with signs (J)","use":"Finding a speed, a distance or a force without the time, for one object that moves as a whole.","trap":"Use every force, not just the one you are asked about. At constant speed the net work is zero, even if each force does work."},
    {"t":"3.2","name":"Work from a force graph","sheet":false,"f":"<i>W</i> = area under a graph of <i>F</i><sub>∥</sub> against displacement","sym":"force in N × displacement in m = J; area below the axis is negative","use":"Any force that changes, such as a spring’s. Split the area into rectangles and triangles.","trap":"If the graph shows the net force, the area is Δ<i>K</i>, not <i>K</i>. Add the starting <i>K</i>."},
    {"t":"3.2","name":"Work done by gravity","sheet":false,"f":"<i>W</i><sub>g</sub> = −<i>mg</i>Δ<i>y</i>","sym":"Δ<i>y</i> = change in height (m), + going up and − going down; <i>mg</i> = weight (N)","use":"Near a planet’s surface, along any path: gravity is conservative, so only the change in height counts.","trap":"Going up, gravity’s work is negative. Do not use the length of a ramp in place of the height."},
    {"t":"3.2","name":"Mechanical energy dissipated by friction","sheet":false,"f":"Δ<i>E</i><sub>mech</sub> = −<i>F</i><sub>f</sub><i>d</i>","sym":"<i>F</i><sub>f</sub> = kinetic friction force (N), called <i>f</i><sub>k</sub> in the lessons; <i>d</i> = length of the path (m), straight or curved; the − comes from cos 180°","use":"Sliding with friction. The mechanical energy becomes thermal energy and sound.","trap":"Use the whole path length, not the straight-line displacement: friction takes energy out on the way back too."},
    {"t":"3.2","name":"Distance to stop","sheet":false,"f":"<i>d</i> = ½<i>m</i><i>v</i><sub>0</sub><sup>2</sup> / <i>F</i>","sym":"<i>v</i><sub>0</sub> = starting speed (m/s), <i>F</i> = size of the constant net force against the motion (N)","use":"Braking cars, sliding boxes and catching a ball: the force must take out all of the <i>K</i>.","trap":"Twice the speed needs 4 times the distance, not 2 times."},
    {"t":"3.3","name":"Gravitational potential energy near a surface","sheet":true,"f":"Δ<i>U</i><sub>g</sub> = <i>mg</i>Δ<i>y</i>","sym":"Δ<i>U</i><sub>g</sub> = change in potential energy of the object–Earth system (J), <i>m</i> = mass (kg), <i>g</i> = 10 N/kg, Δ<i>y</i> = change in height (m)","use":"Going up or down near a planet’s surface, where <i>g</i> hardly changes. If you choose a zero height, <i>U</i><sub>g</sub> = <i>mgy</i> with <i>y</i> measured from it.","trap":"Δ<i>y</i> is vertical, not the distance along a ramp. Only the change matters, so <i>U</i><sub>g</sub> itself can be negative."},
    {"t":"3.3","name":"Elastic potential energy of a spring","sheet":true,"f":"<i>U</i><sub>s</sub> = ½<i>k</i>(Δ<i>x</i>)<sup>2</sup>","sym":"<i>k</i> = spring constant (N/m), Δ<i>x</i> = stretch or squeeze from the relaxed length (m)","use":"Any ideal spring. The same stretch or squeeze stores the same energy.","trap":"Twice the stretch stores 4 times the energy. For a change between two stretches, find <i>U</i><sub>s</sub> at each one and subtract."},
    {"t":"3.3","name":"Gravitational potential energy at any distance","sheet":true,"f":"<i>U</i><sub>G</sub> = −<i>G</i><i>m</i><sub>1</sub><i>m</i><sub>2</sub> / <i>r</i>","sym":"<i>G</i> = 6.67 × 10<sup>−11</sup> N·m<sup>2</sup>/kg<sup>2</sup>, <i>r</i> = distance between the centers (m); zero when they are infinitely far apart","use":"Planets, moons and stars, or an object far above a planet, where <i>g</i> is not constant.","trap":"It has <i>r</i>, not <i>r</i><sup>2</sup>: that is the force. Moving apart makes <i>U</i><sub>G</sub> less negative, which is an increase."},
    {"t":"3.3","name":"Potential energy and work","sheet":false,"f":"Δ<i>U</i> = −<i>W</i>","sym":"<i>W</i> = work done by the conservative force itself, gravity or an ideal spring (J)","use":"Deciding whether <i>U</i> goes up or down: if the force pulls or pushes the way the object moves, <i>U</i> drops.","trap":"<i>W</i> here is not your work. Lifting a book, you do + work, gravity does − work, and <i>U</i> rises."},
    {"t":"3.3","name":"Three or more objects","sheet":false,"f":"<i>U</i><sub>total</sub> = <i>U</i><sub>12</sub> + <i>U</i><sub>13</sub> + <i>U</i><sub>23</sub>","sym":"one term for each pair of objects that interact; for equal masses <i>m</i> all <i>d</i> apart, <i>U</i><sub>total</sub> = −3<i>G</i><i>m</i><sup>2</sup> / <i>d</i>","use":"Groups of stars or planets, or a block on a hanging spring (<i>U</i><sub>g</sub> for block and Earth, plus <i>U</i><sub>s</sub> for block and spring).","trap":"Count pairs, not objects: 3 objects make 3 pairs, but 4 objects make 6."},
    {"t":"3.3","name":"Height of a swing or pendulum","sheet":false,"f":"<i>h</i> = <i>L</i> − <i>L</i> cos <i>θ</i>","sym":"<i>h</i> = height above the lowest point (m), <i>L</i> = length of the string (m), <i>θ</i> = angle of the string from the vertical","use":"Swings and pendulums: find <i>h</i> first, then use <i>mgh</i>.","trap":"<i>L</i> cos <i>θ</i> is how far the ball is below the support, not how far it has risen."},
    {"t":"3.4","name":"Mechanical energy","sheet":false,"f":"<i>E</i><sub>mech</sub> = <i>K</i> + <i>U</i>","sym":"<i>U</i> = <i>U</i><sub>g</sub> + <i>U</i><sub>s</sub>, for whichever of Earth and a spring are in the system (J)","use":"Adding up the energy of a system at one moment.","trap":"One object alone has no <i>U</i>. Put Earth or the spring in the system before you use <i>U</i><sub>g</sub> or <i>U</i><sub>s</sub>."},
    {"t":"3.4","name":"Conservation of mechanical energy","sheet":false,"f":"<i>K</i><sub>1</sub> + <i>U</i><sub>1</sub> = <i>K</i><sub>2</sub> + <i>U</i><sub>2</sub>","sym":"1 = start, 2 = end (J)","use":"When outside forces do no net work on the system and nothing inside it, such as friction, dissipates energy: falls, smooth ramps, swings, spring launches.","trap":"Check both conditions first. Do not also add gravity’s work: <i>U</i><sub>g</sub> already counts it."},
    {"t":"3.4","name":"Energy of a system and outside work","sheet":false,"f":"Δ<i>E</i><sub>system</sub> = <i>W</i>","sym":"Δ<i>E</i><sub>system</sub> = change in all of the system’s energy, thermal energy included (J); <i>W</i> = work done on it by outside forces (J)","use":"Pushes, pulls and motors from outside the system. If <i>W</i> = 0, the total energy is constant.","trap":"Only outside forces count in <i>W</i>. If Earth is in the system, gravity is inside."},
    {"t":"3.4","name":"Energy with friction","sheet":false,"f":"<i>K</i><sub>1</sub> + <i>U</i><sub>1</sub> = <i>K</i><sub>2</sub> + <i>U</i><sub>2</sub> + <i>F</i><sub>f</sub><i>d</i>","sym":"<i>F</i><sub>f</sub> = kinetic friction force (N), called <i>f</i><sub>k</sub> in the lessons; <i>d</i> = length of the path (m); add <i>W</i> on the left if outside forces also do work","use":"Rough ramps and floors, with both sliding surfaces inside the system.","trap":"Friction uses the length of the path; <i>mg</i>Δ<i>y</i> uses the change in height."},
    {"t":"3.4","name":"Speed after going down a height","sheet":false,"f":"<i>v</i> = √(<i>v</i><sub>0</sub><sup>2</sup> + 2<i>gh</i>)","sym":"<i>v</i><sub>0</sub> = starting speed (m/s), <i>h</i> = drop in height (m); from rest, <i>v</i> = √(2<i>gh</i>)","use":"Falls, projectiles, frictionless ramps and swings: any path where only gravity does work.","trap":"The mass and the shape of the path do not change the speed, but the shape does change the time."},
    {"t":"3.4","name":"Spring launch","sheet":false,"f":"½<i>k</i>(Δ<i>x</i>)<sup>2</sup> = ½<i>mv</i><sup>2</sup>, so <i>v</i> = Δ<i>x</i>√(<i>k</i> / <i>m</i>)","sym":"Δ<i>x</i> = squeeze before release (m), <i>v</i> = speed when the spring reaches its relaxed length (m/s)","use":"A block pushed from rest by a spring on a level, frictionless surface.","trap":"If the launch goes upward or up a ramp, some energy becomes <i>U</i><sub>g</sub>, so include <i>mg</i>Δ<i>y</i>."},
    {"t":"3.5","name":"Average power","sheet":true,"f":"<i>P</i><sub>avg</sub> = <i>W</i> / Δ<i>t</i> = Δ<i>E</i> / Δ<i>t</i>","sym":"<i>P</i><sub>avg</sub> = average power (W), <i>W</i> = work (J), Δ<i>E</i> = energy transferred or changed in type (J), Δ<i>t</i> = time (s); 1 W = 1 J/s","use":"Over any time interval: climbing stairs, a car speeding up, a motor lifting a load.","trap":"Less time means more power, not more work. Change minutes to seconds."},
    {"t":"3.5","name":"Instantaneous power","sheet":true,"f":"<i>P</i><sub>inst</sub> = <i>F</i><sub>∥</sub><i>v</i> = <i>Fv</i> cos <i>θ</i>","sym":"<i>F</i><sub>∥</sub> = part of the force along the velocity (N), <i>v</i> = speed at that moment (m/s), <i>θ</i> = angle between the force and the velocity","use":"The power of one force at one moment, or all the time if the force and the speed are constant.","trap":"Do not use the final speed to find the average power. A force at 90° to the velocity has zero power."},
    {"t":"3.5","name":"Lifting at constant speed","sheet":false,"f":"<i>P</i> = <i>mgv</i>","sym":"<i>m</i> = mass of the load (kg), <i>v</i> = its constant upward speed (m/s)","use":"Motors, cranes and elevators lifting straight up: at constant speed the upward force equals <i>mg</i>.","trap":"If the load speeds up, the force is more than <i>mg</i>. Find it with Newton’s second law first."},
    {"t":"3.5","name":"Power on a graph","sheet":false,"f":"slope of <i>W</i>–<i>t</i> = power; area under <i>P</i>–<i>t</i> = work","sym":"work in J against time in s: J/s = W; power in W × time in s = J","use":"Reading power from a graph of work (or energy transferred) against time, or energy from a graph of power.","trap":"A high point on a work–time graph is a lot of work, not a lot of power. Look for the steepest part."},
    {"t":"4.1","name":"Momentum","sheet":true,"f":"<i>p</i> = <i>mv</i>","sym":"<i>p</i> = momentum (kg·m/s), <i>m</i> = mass (kg), <i>v</i> = velocity (m/s)","use":"One object, or a system that moves together (then <i>m</i> is the total mass).","trap":"It is a vector: it points the way the velocity points. Along a line, give it a sign."},
    {"t":"4.1","name":"Kinetic energy from momentum","sheet":false,"f":"<i>K</i> = <i>p</i><sup>2</sup> / (2<i>m</i>)","sym":"<i>K</i> = kinetic energy (J), <i>p</i> = size of the momentum (kg·m/s), <i>m</i> = mass (kg)","use":"Comparing two objects with the same momentum, or going from <i>p</i> to <i>K</i> without finding <i>v</i>.","trap":"Equal momentum does not mean equal <i>K</i>: half the mass has twice the <i>K</i>."},
    {"t":"4.1","name":"Momentum from kinetic energy","sheet":false,"f":"<i>p</i> = √(2<i>mK</i>)","sym":"<i>m</i> in kg and <i>K</i> in J give the size of <i>p</i> in kg·m/s","use":"Comparing two objects with the same <i>K</i>, such as two blocks launched by the same spring.","trap":"It gives only the size; decide the direction yourself. With equal <i>K</i>, 4 times the mass has only 2 times the momentum."},
    {"t":"4.1","name":"Momentum at an angle","sheet":false,"f":"<i>p</i><sub>x</sub> = <i>mv</i> cos <i>θ</i>, <i>p</i><sub>y</sub> = <i>mv</i> sin <i>θ</i>","sym":"<i>p</i><sub>x</sub>, <i>p</i><sub>y</sub> = parts of the momentum (kg·m/s), <i>θ</i> = angle of the velocity from the +<i>x</i> axis","use":"Thrown balls and collisions in two directions.","trap":"At the top of a slanted throw, <i>p</i><sub>y</sub> = 0 but <i>p</i><sub>x</sub> is not."},
    {"t":"4.2","name":"Change in momentum","sheet":false,"f":"Δ<i>p</i> = <i>p</i> − <i>p</i><sub>0</sub> = <i>m</i>(<i>v</i> − <i>v</i><sub>0</sub>)","sym":"<i>p</i><sub>0</sub>, <i>v</i><sub>0</sub> = before; <i>p</i>, <i>v</i> = after; Δ<i>p</i> in kg·m/s","use":"Any hit, stop or bounce, for an object of constant mass.","trap":"Final minus starting, with signs. In a bounce the velocity changes sign, so the sizes add."},
    {"t":"4.2","name":"Newton’s second law with momentum","sheet":true,"f":"<i>F</i><sub>net</sub> = Δ<i>p</i> / Δ<i>t</i> = <i>m</i>Δ<i>v</i> / Δ<i>t</i> = <i>ma</i>","sym":"<i>F</i><sub>net</sub> = net external force (N), Δ<i>p</i> = change in momentum (kg·m/s), Δ<i>t</i> = time it takes (s)","use":"Finding the net force from how fast the momentum changes. If the force changes, this is its average.","trap":"The <i>m</i>Δ<i>v</i>/Δ<i>t</i> and <i>ma</i> parts need a constant mass. If mass is added or lost, use Δ<i>p</i>/Δ<i>t</i> and reason in words."},
    {"t":"4.2","name":"Impulse–momentum theorem","sheet":true,"f":"<i>J</i> = <i>F</i><sub>avg</sub>Δ<i>t</i> = Δ<i>p</i>","sym":"<i>J</i> = impulse (N·s = kg·m/s), <i>F</i><sub>avg</sub> = average net external force (N), Δ<i>t</i> = time the force acts (s)","use":"Hits, kicks, catches and stops. For the same Δ<i>p</i>, a longer time means a smaller force.","trap":"<i>F</i><sub>avg</sub> is the net force, not one force. Padding makes the force smaller, not the impulse."},
    {"t":"4.2","name":"Impulse from a force–time graph","sheet":false,"f":"<i>J</i> = area under a graph of <i>F</i><sub>net</sub> against time","sym":"force in N × time in s = N·s; area below the time axis is negative","use":"A force that changes during a hit. Split the area into rectangles and triangles.","trap":"The area is the change Δ<i>p</i>, not the final momentum. A force–distance graph gives work instead."},
    {"t":"4.2","name":"Net force from a momentum–time graph","sheet":false,"f":"slope of <i>p</i>–<i>t</i> = <i>F</i><sub>net</sub>","sym":"momentum in kg·m/s ÷ time in s = N","use":"Finding when the net force is largest (steepest part) or zero (flat part).","trap":"A high point on the graph is a lot of momentum, not a large force."},
    {"t":"4.2","name":"Velocity after an impulse","sheet":false,"f":"<i>v</i> = <i>v</i><sub>0</sub> + <i>J</i> / <i>m</i>","sym":"<i>v</i><sub>0</sub> = starting velocity (m/s), <i>J</i> = impulse with its sign (N·s), <i>m</i> = constant mass (kg)","use":"The last step after you find an area or <i>F</i><sub>avg</sub>Δ<i>t</i>.","trap":"Do not forget <i>v</i><sub>0</sub>. A push against the motion has a negative <i>J</i>."},
    {"t":"4.2","name":"Push of the floor in a landing","sheet":false,"f":"<i>F</i><sub>N</sub> = <i>mg</i> + <i>m</i><i>v</i><sub>0</sub> / Δ<i>t</i>","sym":"<i>F</i><sub>N</sub> = average push of the floor (N), <i>v</i><sub>0</sub> = speed just before landing (m/s), Δ<i>t</i> = time to stop (s); from <i>F</i><sub>N</sub> − <i>mg</i> = Δ<i>p</i>/Δ<i>t</i> with up positive","use":"Someone or something that falls straight down and comes to rest without a bounce.","trap":"<i>m</i><i>v</i><sub>0</sub>/Δ<i>t</i> is only the net force. The floor must also hold up the weight."},
    {"t":"4.2","name":"Time to stop","sheet":false,"f":"Δ<i>t</i> = <i>m</i><i>v</i><sub>0</sub> / <i>F</i>","sym":"<i>v</i><sub>0</sub> = starting speed (m/s), <i>F</i> = size of the constant net force against the motion (N)","use":"Braking and sliding. If friction on a level floor is the only horizontal force, Δ<i>t</i> = <i>v</i><sub>0</sub>/(<i>μ</i><sub>k</sub><i>g</i>).","trap":"Twice the speed takes twice the time but 4 times the distance."},
    {"t":"4.3","name":"Equal and opposite changes","sheet":false,"f":"Δ<i>p</i><sub>A</sub> = −Δ<i>p</i><sub>B</sub>","sym":"Δ<i>p</i><sub>A</sub>, Δ<i>p</i><sub>B</sub> = changes in momentum of two objects that push only on each other (kg·m/s)","use":"Comparing what happens to each object in a crash or a push-off.","trap":"The changes in velocity are not equal in size: the lighter object’s is bigger."},
    {"t":"4.3","name":"Total momentum of a system","sheet":false,"f":"<i>p</i><sub>total</sub> = Σ<i>mv</i> = <i>m</i><sub>A</sub><i>v</i><sub>A</sub> + <i>m</i><sub>B</sub><i>v</i><sub>B</sub> + …","sym":"add every object’s <i>mv</i> with its sign (kg·m/s)","use":"The first step in every collision or explosion problem.","trap":"Objects moving opposite ways have opposite signs, so their momenta can cancel."},
    {"t":"4.3","name":"Conservation of momentum","sheet":false,"f":"<i>m</i><sub>A</sub><i>v</i><sub>A0</sub> + <i>m</i><sub>B</sub><i>v</i><sub>B0</sub> = <i>m</i><sub>A</sub><i>v</i><sub>A</sub> + <i>m</i><sub>B</sub><i>v</i><sub>B</sub>","sym":"<i>v</i><sub>A0</sub>, <i>v</i><sub>B0</sub> = velocities just before; <i>v</i><sub>A</sub>, <i>v</i><sub>B</sub> = just after, all with signs (m/s)","use":"Any collision or explosion in which the net external force on the system is zero or too small to matter.","trap":"Not on the sheet, so learn it. Check the system first: if an outside force matters, the total changes."},
    {"t":"4.3","name":"Explosion from rest","sheet":false,"f":"0 = <i>m</i><sub>A</sub><i>v</i><sub>A</sub> + <i>m</i><sub>B</sub><i>v</i><sub>B</sub>, so <i>v</i><sub>A</sub> = −<i>m</i><sub>B</sub><i>v</i><sub>B</sub> / <i>m</i><sub>A</sub>","sym":"<i>v</i><sub>A</sub>, <i>v</i><sub>B</sub> = velocities just after the parts separate (m/s); the minus sign means opposite directions","use":"Push-offs, recoil, throwing a ball from a skateboard, a spring between two carts at rest.","trap":"The momenta are equal in size, not the speeds or the kinetic energies. If the system was moving, the left side is not 0."},
    {"t":"4.3","name":"Impulse on a system","sheet":false,"f":"<i>J</i><sub>outside</sub> = Δ<i>p</i><sub>total</sub>","sym":"<i>J</i><sub>outside</sub> = net impulse from outside forces (N·s), Δ<i>p</i><sub>total</sub> = change in the system’s total momentum (kg·m/s)","use":"When a system’s total momentum changes, such as a crash on a rough patch or a ball hitting a wall.","trap":"Forces between parts of the system never change the total. Only outside forces do."},
    {"t":"4.3","name":"Velocity of the center of mass","sheet":true,"f":"<i>v</i><sub>cm</sub> = Σ<i>p</i><sub>i</sub> / Σ<i>m</i><sub>i</sub> = Σ<i>m</i><sub>i</sub><i>v</i><sub>i</sub> / Σ<i>m</i><sub>i</sub>","sym":"Σ<i>p</i><sub>i</sub> = total momentum with signs (kg·m/s), Σ<i>m</i><sub>i</sub> = total mass (kg)","use":"How a system moves as a whole. With no net external force it is constant, even through a collision or an explosion.","trap":"It is not the plain average of the velocities unless the masses are equal."},
    {"t":"4.3","name":"Momentum in two directions","sheet":false,"f":"Σ<i>p</i><sub>x</sub> before = Σ<i>p</i><sub>x</sub> after, Σ<i>p</i><sub>y</sub> before = Σ<i>p</i><sub>y</sub> after","sym":"split each velocity first: <i>v</i> cos <i>θ</i> along <i>x</i> and <i>v</i> sin <i>θ</i> along <i>y</i>, with <i>θ</i> measured from the <i>x</i> axis","use":"Glancing collisions: write both equations, then say what a change in a mass, speed or angle does.","trap":"Do not add the speeds. On the exam you set these up; you do not solve them together."},
    {"t":"4.4","name":"Elastic collision","sheet":false,"f":"½<i>m</i><sub>A</sub><i>v</i><sub>A0</sub><sup>2</sup> + ½<i>m</i><sub>B</sub><i>v</i><sub>B0</sub><sup>2</sup> = ½<i>m</i><sub>A</sub><i>v</i><sub>A</sub><sup>2</sup> + ½<i>m</i><sub>B</sub><i>v</i><sub>B</sub><sup>2</sup>","sym":"total kinetic energy before = total kinetic energy after (J)","use":"Checking whether a collision is elastic. Momentum is constant as well.","trap":"Only the total stays the same; each object’s own <i>K</i> can change. Bouncing apart does not prove a collision is elastic."},
    {"t":"4.4","name":"Kinetic energy lost in a collision","sheet":false,"f":"<i>K</i><sub>lost</sub> = <i>K</i><sub>before</sub> − <i>K</i><sub>after</sub>","sym":"both are totals for the whole system (J); zero if elastic, positive if inelastic","use":"Finding how much energy became thermal energy, sound or other forms.","trap":"Find each ½<i>mv</i><sup>2</sup> separately and add; do not use signs for direction. The momentum is not lost."},
    {"t":"4.4","name":"Objects that stick (perfectly inelastic)","sheet":false,"f":"<i>v</i> = (<i>m</i><sub>A</sub><i>v</i><sub>A0</sub> + <i>m</i><sub>B</sub><i>v</i><sub>B0</sub>) / (<i>m</i><sub>A</sub> + <i>m</i><sub>B</sub>)","sym":"<i>v</i> = one common velocity after (m/s); if B starts at rest, <i>v</i> = <i>m</i><sub>A</sub><i>v</i><sub>A0</sub>/(<i>m</i><sub>A</sub> + <i>m</i><sub>B</sub>)","use":"Clay, coupling train cars, a box dropped onto a cart, a tackle.","trap":"Sticking loses the most <i>K</i> that constant momentum allows, but not all of it unless the total momentum is zero."},
    {"t":"4.4","name":"Kinetic energy left after sticking","sheet":false,"f":"<i>K</i><sub>after</sub> / <i>K</i><sub>before</sub> = <i>m</i> / (<i>m</i> + <i>M</i>)","sym":"<i>m</i> = mass of the moving object (kg), <i>M</i> = mass of the object at rest (kg)","use":"Quick comparisons: hitting something much heavier loses almost all of the <i>K</i>.","trap":"Only when <i>M</i> starts at rest and they stick. It comes from <i>K</i> = <i>p</i><sup>2</sup>/(2<i>m</i>) with the same <i>p</i>."},
    {"t":"4.4","name":"Ballistic pendulum","sheet":false,"f":"<i>m</i><i>v</i><sub>0</sub> = (<i>m</i> + <i>M</i>)<i>v</i>, then ½(<i>m</i> + <i>M</i>)<i>v</i><sup>2</sup> = (<i>m</i> + <i>M</i>)<i>gh</i>","sym":"<i>v</i><sub>0</sub> = speed of the small object (m/s), <i>v</i> = speed just after it sticks (m/s), <i>h</i> = rise of the block (m); together, <i>v</i><sub>0</sub> = ((<i>m</i> + <i>M</i>)/<i>m</i>)√(2<i>gh</i>)","use":"Something sticks in a hanging block, and they swing up together.","trap":"Two parts, two rules: momentum for the hit, energy for the swing. <i>K</i> is not constant in the hit."},
    {"t":"4.4","name":"Shortcuts for elastic collisions (optional)","sheet":false,"f":"<i>v</i><sub>A0</sub> − <i>v</i><sub>B0</sub> = <i>v</i><sub>B</sub> − <i>v</i><sub>A</sub>; equal masses swap velocities: <i>v</i><sub>A</sub> = <i>v</i><sub>B0</sub>, <i>v</i><sub>B</sub> = <i>v</i><sub>A0</sub>","sym":"velocities along one line, with signs (m/s); the objects separate as fast as they came together","use":"A quick check on an answer. The exam does not ask you to know these.","trap":"Only for elastic collisions along one line. Swapping needs equal masses."},
    // ---------- end of Units 3–8 ----------
  ]
  var GENERAL = [
    { name: 'Units', rows: ['1 N = 1 kg·m/s<sup>2</sup>', 'km/h ÷ 3.6 = m/s', '1 min = 60 s, 1 h = 3600 s', '1 J = 1 N·m = 1 kg·m<sup>2</sup>/s<sup>2</sup>; 1 W = 1 J/s (Unit 3)', 'momentum and impulse: 1 kg·m/s = 1 N·s (Unit 4)', '1 rev = 2π rad = 360°; rpm ÷ 60 × 2π = rad/s (Units 5–6)', '1 Hz = 1 per second (Unit 7)', '1 Pa = 1 N/m<sup>2</sup>; 1 g/cm<sup>3</sup> = 1000 kg/m<sup>3</sup> (Unit 8)'] },
    { name: 'Constants on the sheet', rows: ['<i>g</i> = 9.8 m/s<sup>2</sup> = 9.8 N/kg at Earth’s surface (10 m/s<sup>2</sup> when your class or the question says so)', '<i>G</i> = 6.67 × 10<sup>−11</sup> N·m<sup>2</sup>/kg<sup>2</sup>', '1 atm = 1.0 × 10<sup>5</sup> Pa (Unit 8)'] },
    { name: 'Worth knowing (not on the sheet)', rows: ['density of water: 1000 kg/m<sup>3</sup> = 1.00 g/cm<sup>3</sup>', 'rotational inertias are given in questions when you need them: hoop <i>MR</i><sup>2</sup>, disk ½<i>MR</i><sup>2</sup>, solid sphere (2/5)<i>MR</i><sup>2</sup>, rod about its center (1/12)<i>ML</i><sup>2</sup>, rod about one end (1/3)<i>ML</i><sup>2</sup>'] },
    { name: 'Math on the sheet', rows: ['right triangle with hypotenuse <i>c</i>, side <i>a</i> opposite <i>θ</i> and side <i>b</i> next to it: <i>a</i><sup>2</sup> + <i>b</i><sup>2</sup> = <i>c</i><sup>2</sup>, sin <i>θ</i> = <i>a</i>/<i>c</i>, cos <i>θ</i> = <i>b</i>/<i>c</i>, tan <i>θ</i> = <i>a</i>/<i>b</i>', 'circumference = 2π<i>r</i>, area = π<i>r</i><sup>2</sup>', 'kilo 10<sup>3</sup>, centi 10<sup>−2</sup>, milli 10<sup>−3</sup>, micro 10<sup>−6</sup>', 'sin 30° = cos 60° = 1/2, sin 37° = cos 53° = 3/5, sin 53° = cos 37° = 4/5, sin 45° = cos 45° = √2/2, sin 60° = cos 30° = √3/2'] }
  ]
  g.Formulas = { list: LIST, general: GENERAL }

  if (!g.UI || !g.App) return
  var UI = g.UI, h = UI.h, App = g.App
  function S() { return App.S }
  function B() { return App.S.B }
  var view = { unit: 'final', show: 'all', q: '', quiz: false, open: {} } // kept while the page is open
  var FINAL = [1, 2]
  function unitsOnSheet() { var u = {}; LIST.forEach(function (x) { var t = B().topic[x.t]; if (t) u[t.unit] = 1 }); return Object.keys(u).map(Number).sort() }
  function inView(unit) { return view.unit === 'all' || (view.unit === 'final' ? FINAL.indexOf(unit) >= 0 : String(unit) === view.unit) }

  function plain(src) { return g.Rich ? g.Rich.plain(src) : String(src) }
  function matches(x, q) {
    if (!q) return true
    var t = B().topic[x.t]
    return [x.name, plain(x.f), plain(x.sym || ''), plain(x.use || ''), t ? t.id + ' ' + t.name : ''].join(' ').toLowerCase().indexOf(q) >= 0
  }
  function seg(label, value, options, onPick) {
    return h('div', { class: 'seg', role: 'group', 'aria-label': label }, options.map(function (o) {
      return h('button', { type: 'button', class: 'seg-b', 'aria-pressed': String(value === o[0]), onclick: function () { onPick(o[0]) } }, o[1])
    }))
  }
  function practice(t) {
    var x = B().topic[t], f = {}
    f[t] = 6
    App.start({ kind: 'followup', title: 'Practice: ' + x.name, focus: f, branch: [], long: 0, short: 0, mode: 'study', timed: false })
  }

  App.views.formulas = function (el) {
    var page = h('div', { class: 'page fade-in' })
    var h1 = h('h1', { text: 'Formula sheet' })
    var many = unitsOnSheet().length > 2
    if (!many && view.unit !== 'all' && view.unit !== '1' && view.unit !== '2') view.unit = 'all'
    page.appendChild(h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: many ? 'All units' : 'Units 1 and 2' }), h1,
      h('p', { class: 'lede', text: many ? 'Every formula of AP Physics 1: the ones the exam’s equation sheet gives you, and the ones it does not, with what each symbol means, when to use it and the usual trap. It opens on Units 1 and 2, your final.' : 'Every formula for the final: the ones the exam’s equation sheet gives you, and the ones it does not, with what each symbol means, when to use it and the usual trap.' })))
    var search = h('input', { type: 'search', id: 'fx-search', placeholder: 'Search, for example friction or projectile', value: view.q, 'aria-label': 'Search formulas' })
    var controls = h('div', { class: 'fx-controls' })
    var counts = h('p', { class: 'fine', 'aria-live': 'polite' })
    var body = h('div', { class: 'stack' })
    page.appendChild(h('section', { class: 'card stack-sm fx-bar' }, controls, counts))
    page.appendChild(body)
    var gen = h('section', { class: 'section' })
    page.appendChild(gen)
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(h1)

    function drawControls() {
      UI.clear(controls)
      controls.appendChild(h('div', { class: 'fx-search' }, search))
      if (many) {
        var sel = h('select', { id: 'fx-unit', 'aria-label': 'Unit', onchange: function () { view.unit = sel.value; redraw('unit') } })
        ;[['final', 'Units 1 and 2 (your final)'], ['all', 'All units']].concat(unitsOnSheet().map(function (u) { var x = (B().allUnits || B().units).filter(function (y) { return y.unit === u })[0]; return [String(u), 'Unit ' + u + (x ? ': ' + x.name : '')] }))
          .forEach(function (o) { sel.appendChild(h('option', { value: o[0], text: o[1] })) })
        sel.value = view.unit
        controls.appendChild(h('label', { class: 'field fx-unit' }, h('span', { class: 'sr-only', text: 'Unit' }), sel))
      } else controls.appendChild(seg('Unit', view.unit, [['all', 'Both units'], ['1', 'Unit 1'], ['2', 'Unit 2']], function (v) { view.unit = v; redraw('unit') }))
      controls.appendChild(seg('Which formulas', view.show, [['all', 'All'], ['sheet', 'On the sheet'], ['learn', 'Not on the sheet']], function (v) { view.show = v; redraw('show') }))
      controls.appendChild(h('div', { class: 'row' },
        UI.btn(view.quiz ? 'Show all formulas' : 'Quiz yourself', { kind: view.quiz ? 'primary' : 'plain', icon: view.quiz ? 'eye' : 'target', onclick: function () { view.quiz = !view.quiz; view.open = {}; redraw('quiz') } }),
        UI.btn('The exam’s equation sheet', { kind: 'ghost', icon: 'book', onclick: UI.openReference })))
    }
    function list() {
      var q = view.q.trim().toLowerCase()
      return LIST.filter(function (x) {
        var t = B().topic[x.t]
        return t && inView(t.unit) && (view.show === 'all' || (view.show === 'sheet') === !!x.sheet) && matches(x, q)
      })
    }
    function entry(x, i) {
      var key = x.t + ':' + x.name, hidden = view.quiz && !view.open[key]
      var fx = h('div', { class: 'fx-f', rich: x.f })
      var card = h('article', { class: 'fx-card' + (hidden ? ' fx-hidden' : '') },
        h('div', { class: 'fx-head' }, h('h4', { text: x.name }), h('span', { class: 'chip ' + (x.sheet ? 'chip-good' : 'chip-warn'), text: x.sheet ? 'On the sheet' : 'Not on the sheet' })))
      if (hidden) {
        card.appendChild(UI.btn('Show the formula', { kind: 'plain', cls: 'btn-sm', onclick: function () { view.open[key] = 1; var n = entry(x, i); card.parentNode.replaceChild(n, card); var b = n.querySelector('.fx-f'); if (b) { b.setAttribute('tabindex', '-1'); b.focus() } } }))
        card.appendChild(h('p', { class: 'fine', text: 'Say or write it first, then check.' }))
        return card
      }
      card.appendChild(fx)
      var dl = h('dl', { class: 'fx-dl' })
      if (x.sym) { dl.appendChild(h('dt', { text: 'Symbols' })); dl.appendChild(h('dd', { rich: x.sym })) }
      if (x.use) { dl.appendChild(h('dt', { text: 'Use it when' })); dl.appendChild(h('dd', { rich: x.use })) }
      if (x.trap) { dl.appendChild(h('dt', { text: 'Watch out' })); dl.appendChild(h('dd', { rich: x.trap })) }
      card.appendChild(dl)
      return card
    }
    function draw() {
      UI.clear(body)
      var items = list(), byT = {}, order = []
      items.forEach(function (x) { if (!byT[x.t]) { byT[x.t] = []; order.push(x.t) } byT[x.t].push(x) })
      var onSheet = items.filter(function (x) { return x.sheet }).length
      counts.textContent = items.length ? items.length + (items.length === 1 ? ' formula' : ' formulas') + ': ' + onSheet + ' on the sheet, ' + (items.length - onSheet) + ' not on the sheet.' + (view.quiz ? ' Formulas are hidden: try each one before you show it.' : '') : ''
      if (!items.length) { body.appendChild(h('p', { class: 'fine', text: 'No formulas match. Try another word, or show all units.' })); return }
      order.forEach(function (tid) {
        var t = B().topic[tid]
        var head = h('div', { class: 'section-head fx-topic' }, h('h2', { text: t.id + ' ' + t.name }),
          h('div', { class: 'row' },
            B().notes && B().notes[tid] ? UI.btn('Review card', { kind: 'ghost', cls: 'btn-sm', icon: 'book', onclick: function () { App.openNote(tid) } }) : null,
            App.learnReady && App.learnReady(tid) ? h('a', { class: 'btn btn-ghost btn-sm', href: '#learn-' + tid }, UI.icon('book'), h('span', { text: 'Lesson' })) : null,
            !App.hasPractice || App.hasPractice(tid) ? UI.btn('Practice', { kind: 'ghost', cls: 'btn-sm', icon: 'play', onclick: function () { practice(tid) } }) : null))
        var grid = h('div', { class: 'fx-grid' })
        byT[tid].forEach(function (x, i) { grid.appendChild(entry(x, i)) })
        body.appendChild(h('section', { class: 'section fx-sec' }, head, grid))
      })
    }
    function drawGeneral() {
      UI.clear(gen)
      if ((view.unit !== 'all' && view.unit !== 'final') || view.q.trim() || view.show === 'learn') return
      gen.appendChild(h('div', { class: 'section-head' }, h('h2', { text: 'Units, constants and math' })))
      var grid = h('div', { class: 'fx-grid' })
      GENERAL.forEach(function (sec) {
        grid.appendChild(h('article', { class: 'fx-card' }, h('div', { class: 'fx-head' }, h('h4', { text: sec.name })),
          h('ul', { class: 'tight' }, sec.rows.map(function (r) { return h('li', { rich: r }) }))))
      })
      gen.appendChild(grid)
    }
    function redraw(what) {
      var focusSel = what === 'unit' ? (many ? '#fx-unit' : '[aria-label="Unit"] [aria-pressed="true"]') : what === 'show' ? '[aria-label="Which formulas"] [aria-pressed="true"]' : what === 'quiz' ? '.fx-controls .row .btn' : null
      drawControls(); draw(); drawGeneral()
      if (focusSel) { var b = controls.querySelector(focusSel); if (b) b.focus() }
    }
    var timer = null
    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { view.q = search.value; draw(); drawGeneral() }, 150) })
    drawControls(); draw(); drawGeneral()
  }
})(typeof window !== 'undefined' ? window : globalThis)
