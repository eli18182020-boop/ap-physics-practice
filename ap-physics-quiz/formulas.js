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
      sym: '<i>μ</i><sub>k</sub> = coefficient of kinetic friction; from |<i>F</i><sub>f</sub>| ≤ <i>μ</i>|<i>F</i><sub>N</sub>| on the sheet', use: 'Whenever surfaces slide over each other. It points against the sliding.',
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
