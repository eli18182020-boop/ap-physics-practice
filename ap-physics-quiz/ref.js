/* Reference data: the AP Physics 1 equation sheet, all eight units, as printed for the exam (checked against the
   official pages in December 2026); relationships the exam does not print are in their own section at the end
   (Units 1 and 2 first: they are what the semester final covers). Text uses the same small markup as the question bank. */
(function (g) {
  'use strict'
  var sheet = [
    { title: 'Constants', rows: [
      ['Acceleration due to gravity at Earth’s surface', '<i>g</i> = 9.8 m/s<sup>2</sup> (your class often uses 10 m/s<sup>2</sup>; every question says which)'],
      ['Universal gravitational constant', '<i>G</i> = 6.67 × 10<sup>−11</sup> N·m<sup>2</sup>/kg<sup>2</sup>'],
      ['Magnitude of the gravitational field at Earth’s surface', '<i>g</i> = 9.8 N/kg'],
      ['Atmospheric pressure', '1 atm = 1.0 × 10<sup>5</sup> Pa = 1.0 × 10<sup>5</sup> N/m<sup>2</sup>']
    ] },
    { title: 'Unit 1: Kinematics (constant acceleration)', rows: [
      ['<i>v</i><sub>x</sub> = <i>v</i><sub>x0</sub> + <i>a</i><sub>x</sub><i>t</i>', '<i>v</i> = velocity, <i>a</i> = acceleration, <i>t</i> = time'],
      ['<i>x</i> = <i>x</i><sub>0</sub> + <i>v</i><sub>x0</sub><i>t</i> + ½<i>a</i><sub>x</sub><i>t</i><sup>2</sup>', '<i>x</i> = position'],
      ['<i>v</i><sub>x</sub><sup>2</sup> = <i>v</i><sub>x0</sub><sup>2</sup> + 2<i>a</i><sub>x</sub>(<i>x</i> − <i>x</i><sub>0</sub>)', 'no time in this one']
    ] },
    { title: 'Unit 2: Center of mass', rows: [
      ['<i>x</i><sub>cm</sub> = Σ<i>m</i><sub>i</sub><i>x</i><sub>i</sub> ÷ Σ<i>m</i><sub>i</sub>', 'position of the center of mass of a system']
    ] },
    { title: 'Unit 2: Force and translational dynamics', rows: [
      ['<i>a</i><sub>sys</sub> = Σ<i>F</i> ÷ <i>m</i><sub>sys</sub> = <i>F</i><sub>net</sub> ÷ <i>m</i><sub>sys</sub>', 'Newton’s second law, applied along each axis'],
      ['|<i>F</i><sub>f</sub>| ≤ |<i>μF</i><sub>N</sub>|', 'static friction: up to <i>μ</i><sub>s</sub><i>F</i><sub>N</sub>; kinetic friction: equal to <i>μ</i><sub>k</sub><i>F</i><sub>N</sub>'],
      ['<i>F</i><sub>s</sub> = −<i>k</i>Δ<i>x</i>', 'spring force (Hooke’s law), <i>k</i> = spring constant, Δ<i>x</i> = stretch or compression'],
      ['|<i>F</i><sub>g</sub>| = <i>G</i><i>m</i><sub>1</sub><i>m</i><sub>2</sub> ÷ <i>r</i><sup>2</sup>', 'gravitational force between two objects, <i>r</i> = center-to-center distance']
    ] },
    { title: 'Unit 2: Circular motion', rows: [
      ['<i>a</i><sub>c</sub> = <i>v</i><sup>2</sup> ÷ <i>r</i>', 'centripetal acceleration, toward the center'],
      ['<i>T</i> = 1 ÷ <i>f</i>', '<i>T</i> = period (time for one revolution), <i>f</i> = frequency (revolutions per second)']
    ] },
    { title: 'Unit 3: Work, energy and power', rows: [
      ['<i>K</i> = ½<i>mv</i><sup>2</sup>', 'translational kinetic energy'],
      ['<i>W</i> = <i>F</i><sub>∥</sub><i>d</i> = <i>Fd</i> cos <i>θ</i>', 'work done by a constant force; <i>θ</i> = angle between the force and the displacement'],
      ['Δ<i>K</i> = Σ<i>W</i><sub>i</sub> = Σ<i>F</i><sub>∥,i</sub><i>d</i><sub>i</sub>', 'work–energy theorem: the net work done on an object changes its kinetic energy'],
      ['Δ<i>U</i><sub>g</sub> = <i>mg</i>Δ<i>y</i>', 'gravitational potential energy near a planet’s surface'],
      ['<i>U</i><sub>G</sub> = −<i>G</i><i>m</i><sub>1</sub><i>m</i><sub>2</sub> ÷ <i>r</i>', 'gravitational potential energy of two objects at any distance (zero when far apart)'],
      ['<i>U</i><sub>s</sub> = ½<i>k</i>(Δ<i>x</i>)<sup>2</sup>', 'elastic potential energy of a spring stretched or compressed by Δ<i>x</i>'],
      ['<i>P</i><sub>avg</sub> = <i>W</i> ÷ Δ<i>t</i> = Δ<i>E</i> ÷ Δ<i>t</i>', 'average power'],
      ['<i>P</i><sub>inst</sub> = <i>F</i><sub>∥</sub><i>v</i> = <i>Fv</i> cos <i>θ</i>', 'instantaneous power delivered by a force']
    ] },
    { title: 'Unit 4: Linear momentum', rows: [
      ['<i>p</i> = <i>mv</i>', 'momentum, a vector along the velocity'],
      ['<i>J</i> = <i>F</i><sub>avg</sub>Δ<i>t</i> = Δ<i>p</i>', 'impulse (also the area under a force–time graph) equals the change in momentum'],
      ['<i>F</i><sub>net</sub> = Δ<i>p</i> ÷ Δ<i>t</i> = <i>m</i>Δ<i>v</i> ÷ Δ<i>t</i> = <i>ma</i>', 'Newton’s second law in terms of momentum'],
      ['<i>v</i><sub>cm</sub> = Σ<i>p</i><sub>i</sub> ÷ Σ<i>m</i><sub>i</sub> = Σ<i>m</i><sub>i</sub><i>v</i><sub>i</sub> ÷ Σ<i>m</i><sub>i</sub>', 'velocity of a system’s center of mass']
    ] },
    { title: 'Unit 5: Torque and rotational dynamics', rows: [
      ['<i>θ</i> = <i>θ</i><sub>0</sub> + <i>ω</i><sub>0</sub><i>t</i> + ½<i>αt</i><sup>2</sup>', 'angular position with constant angular acceleration <i>α</i>'],
      ['<i>ω</i> = <i>ω</i><sub>0</sub> + <i>αt</i>', 'angular velocity with constant <i>α</i>'],
      ['<i>ω</i><sup>2</sup> = <i>ω</i><sub>0</sub><sup>2</sup> + 2<i>α</i>(<i>θ</i> − <i>θ</i><sub>0</sub>)', 'no time in this one'],
      ['<i>v</i> = <i>rω</i>, <i>a</i><sub>T</sub> = <i>rα</i>', 'linking a point at distance <i>r</i> from the axis to the rotation (angles in radians)'],
      ['<i>τ</i> = <i>r</i><sub>⊥</sub><i>F</i> = <i>rF</i> sin <i>θ</i>', 'torque about an axis; <i>r</i><sub>⊥</sub> = lever arm'],
      ['<i>I</i> = Σ<i>m</i><sub>i</sub><i>r</i><sub>i</sub><sup>2</sup>', 'rotational inertia of point masses'],
      ['<i>I</i>′ = <i>I</i><sub>cm</sub> + <i>Md</i><sup>2</sup>', 'parallel-axis theorem: axis a distance <i>d</i> from the center of mass'],
      ['<i>α</i><sub>sys</sub> = Σ<i>τ</i> ÷ <i>I</i><sub>sys</sub> = <i>τ</i><sub>net</sub> ÷ <i>I</i><sub>sys</sub>', 'Newton’s second law for rotation']
    ] },
    { title: 'Unit 6: Energy and momentum of rotating systems', rows: [
      ['<i>K</i> = ½<i>Iω</i><sup>2</sup>', 'rotational kinetic energy'],
      ['<i>W</i> = <i>τ</i>Δ<i>θ</i>', 'work done by a constant torque'],
      ['<i>L</i> = <i>Iω</i>', 'angular momentum of a rotating object'],
      ['<i>L</i> = <i>rmv</i> sin <i>θ</i>', 'angular momentum of a point object about an axis'],
      ['Δ<i>L</i> = <i>τ</i>Δ<i>t</i>', 'angular impulse changes angular momentum'],
      ['Δ<i>x</i><sub>cm</sub> = <i>r</i>Δ<i>θ</i>', 'rolling without slipping: how far the center moves']
    ] },
    { title: 'Unit 7: Oscillations', rows: [
      ['<i>T</i> = 1 ÷ <i>f</i>', 'period and frequency'],
      ['<i>T</i><sub>s</sub> = 2π√(<i>m</i> ÷ <i>k</i>)', 'period of a mass on a spring'],
      ['<i>T</i><sub>p</sub> = 2π√(ℓ ÷ <i>g</i>)', 'period of a simple pendulum (small angles)'],
      ['<i>x</i> = <i>A</i> cos(2π<i>ft</i>) or <i>x</i> = <i>A</i> sin(2π<i>ft</i>)', 'position in simple harmonic motion; <i>A</i> = amplitude']
    ] },
    { title: 'Unit 8: Fluids', rows: [
      ['<i>ρ</i> = <i>m</i> ÷ <i>V</i>', 'density'],
      ['<i>P</i> = <i>F</i><sub>⊥</sub> ÷ <i>A</i>', 'pressure'],
      ['<i>P</i> = <i>P</i><sub>0</sub> + <i>ρgh</i>', 'pressure at depth <i>h</i> below a surface at pressure <i>P</i><sub>0</sub>'],
      ['<i>P</i><sub>gauge</sub> = <i>ρgh</i>', 'gauge pressure: the extra pressure due to the fluid above'],
      ['<i>F</i><sub>b</sub> = <i>ρVg</i>', 'buoyant force: <i>ρ</i> of the fluid, <i>V</i> of the fluid displaced'],
      ['<i>A</i><sub>1</sub><i>v</i><sub>1</sub> = <i>A</i><sub>2</sub><i>v</i><sub>2</sub>', 'continuity: the volume flow rate stays the same'],
      ['<i>P</i><sub>1</sub> + <i>ρgy</i><sub>1</sub> + ½<i>ρv</i><sub>1</sub><sup>2</sup> = <i>P</i><sub>2</sub> + <i>ρgy</i><sub>2</sub> + ½<i>ρv</i><sub>2</sub><sup>2</sup>', 'Bernoulli’s equation along a streamline']
    ] },
    { title: 'Geometry and trigonometry', rows: [
      ['Right triangle', '<i>c</i> = hypotenuse, <i>a</i> = side opposite <i>θ</i>, <i>b</i> = side adjacent to <i>θ</i>: <i>a</i><sup>2</sup> + <i>b</i><sup>2</sup> = <i>c</i><sup>2</sup>, sin <i>θ</i> = <i>a</i>/<i>c</i>, cos <i>θ</i> = <i>b</i>/<i>c</i>, tan <i>θ</i> = <i>a</i>/<i>b</i>'],
      ['Circle', 'circumference = 2π<i>r</i>, area = π<i>r</i><sup>2</sup>'],
      ['Solids', 'rectangular solid <i>V</i> = ℓ<i>wh</i>; cylinder <i>V</i> = π<i>r</i><sup>2</sup>ℓ; sphere <i>V</i> = (4/3)π<i>r</i><sup>3</sup>, surface area 4π<i>r</i><sup>2</sup>']
    ] },
    { title: 'Sine, cosine and tangent of common angles', rows: [
      ['30°', 'sin = 1/2, cos = √3/2 ≈ 0.87, tan = √3/3 ≈ 0.58'],
      ['37°', 'sin = 3/5, cos = 4/5, tan = 3/4'],
      ['45°', 'sin = √2/2 ≈ 0.71, cos = √2/2 ≈ 0.71, tan = 1'],
      ['53°', 'sin = 4/5, cos = 3/5, tan = 4/3'],
      ['60°', 'sin = √3/2 ≈ 0.87, cos = 1/2, tan = √3 ≈ 1.7'],
      ['0° and 90°', 'sin 0° = 0, cos 0° = 1; sin 90° = 1, cos 90° = 0']
    ] },
    { title: 'Prefixes', rows: [
      ['kilo (k)', '10<sup>3</sup>'], ['centi (c)', '10<sup>−2</sup>'], ['milli (m)', '10<sup>−3</sup>'], ['micro (μ)', '10<sup>−6</sup>']
    ] },
    { title: 'Taken as given unless a question says otherwise', rows: [
      ['Frame of reference', 'inertial (not accelerating)'], ['Air resistance', 'ignored'],
      ['Springs and strings', 'ideal'], ['Fluids', 'ideal, and they fill their pipes']
    ] },
    { title: 'Not printed on the exam’s sheet: know these', rows: [
      ['<i>v</i><sub>avg</sub> = Δ<i>x</i> ÷ Δ<i>t</i>, <i>a</i><sub>avg</sub> = Δ<i>v</i> ÷ Δ<i>t</i>', 'average velocity and average acceleration'],
      ['<i>A</i><sub>x</sub> = <i>A</i> cos <i>θ</i>, <i>A</i><sub>y</sub> = <i>A</i> sin <i>θ</i>', 'vector components, with <i>θ</i> measured from the +<i>x</i> axis'],
      ['Projectiles', '<i>a</i><sub>x</sub> = 0 and <i>a</i><sub>y</sub> = −<i>g</i>; the two directions share only the time'],
      ['<i>F</i><sub>g</sub> = <i>mg</i>', 'weight near a planet’s surface'],
      ['<i>g</i> = <i>G</i><i>M</i> ÷ <i>r</i><sup>2</sup>', 'gravitational field of a planet of mass <i>M</i>'],
      ['<i>v</i> = 2π<i>r</i> ÷ <i>T</i>', 'speed in a circle: one circumference in each period'],
      ['<i>K</i><sub>1</sub> + <i>U</i><sub>1</sub> = <i>K</i><sub>2</sub> + <i>U</i><sub>2</sub>', 'mechanical energy is constant when no outside force does work on the system and nothing like friction acts inside it'],
      ['Δ<i>E</i><sub>mech</sub> = −<i>f</i><sub>k</sub><i>d</i>', 'mechanical energy that sliding friction takes away; <i>d</i> = length of the path'],
      ['<i>m</i><sub>A</sub><i>v</i><sub>A0</sub> + <i>m</i><sub>B</sub><i>v</i><sub>B0</sub> = <i>m</i><sub>A</sub><i>v</i><sub>A</sub> + <i>m</i><sub>B</sub><i>v</i><sub>B</sub>', 'total momentum before = total after, when no net external force acts on the system'],
      ['Δ<i>s</i> = <i>r</i>Δ<i>θ</i>', 'distance along an arc at distance <i>r</i> from the axis (angle in radians)'],
      ['Total <i>L</i> before = total <i>L</i> after', 'angular momentum of a system about one axis, when no net external torque acts on it; if one object changes shape, <i>I</i><sub>0</sub><i>ω</i><sub>0</sub> = <i>Iω</i>'],
      ['<i>v</i><sub>cm</sub> = <i>rω</i>, <i>a</i><sub>cm</sub> = <i>rα</i>', 'speed and acceleration of the center of something that rolls without slipping'],
      ['<i>K</i><sub>total</sub> = ½<i>Mv</i><sub>cm</sub><sup>2</sup> + ½<i>I</i><sub>cm</sub><i>ω</i><sup>2</sup>', 'kinetic energy of something that moves along and spins'],
      ['<i>v</i><sub>esc</sub> = √(2<i>GM</i> ÷ <i>r</i>)', 'escape velocity, from <i>K</i> + <i>U</i><sub>G</sub> = 0; be ready to derive it'],
      ['<i>ma</i><sub>x</sub> = −<i>k</i>Δ<i>x</i>', 'the rule for simple harmonic motion; Δ<i>x</i> is measured from equilibrium'],
      ['<i>E</i><sub>total</sub> = ½<i>kA</i><sup>2</sup> = ½<i>mv</i><sup>2</sup> + ½<i>kx</i><sup>2</sup>', 'energy of a block oscillating on a spring, with no friction; <i>x</i> is measured from equilibrium'],
      ['<i>V</i><sub>under</sub> ÷ <i>V</i><sub>obj</sub> = <i>ρ</i><sub>obj</sub> ÷ <i>ρ</i><sub>fluid</sub>', 'how much of an object that floats at rest is below the surface; comes from <i>F</i><sub>b</sub> = <i>mg</i>'],
      ['<i>V</i> ÷ <i>t</i> = <i>Av</i>', 'volume of fluid that passes each second; <i>A</i> = cross-sectional area of the flow, <i>v</i> = its speed'],
      ['<i>v</i> = √(2<i>g</i>Δ<i>y</i>)', 'Torricelli’s theorem: speed of a fluid leaving a hole Δ<i>y</i> below the surface of a wide, open tank; be ready to derive it']
    ] }
  ]
  g.Ref = { sheet: sheet }
})(typeof window !== 'undefined' ? window : globalThis)
