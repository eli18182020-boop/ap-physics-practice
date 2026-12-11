/* Reference data: the parts of the AP Physics 1 equation sheet that Units 1 and 2 use, as a student may consult them
   during the exam. Text uses the same small markup as the question bank. */
(function (g) {
  'use strict'
  var sheet = [
    { title: 'Constants', rows: [
      ['Acceleration due to gravity at Earth’s surface', '<i>g</i> = 9.8 m/s<sup>2</sup> (your class often uses 10 m/s<sup>2</sup>; every question says which)'],
      ['Universal gravitational constant', '<i>G</i> = 6.67 × 10<sup>−11</sup> N·m<sup>2</sup>/kg<sup>2</sup>'],
      ['Magnitude of the gravitational field at Earth’s surface', '<i>g</i> = 9.8 N/kg']
    ] },
    { title: 'Kinematics (constant acceleration)', rows: [
      ['<i>v</i><sub>x</sub> = <i>v</i><sub>x0</sub> + <i>a</i><sub>x</sub><i>t</i>', '<i>v</i> = velocity, <i>a</i> = acceleration, <i>t</i> = time'],
      ['<i>x</i> = <i>x</i><sub>0</sub> + <i>v</i><sub>x0</sub><i>t</i> + ½<i>a</i><sub>x</sub><i>t</i><sup>2</sup>', '<i>x</i> = position'],
      ['<i>v</i><sub>x</sub><sup>2</sup> = <i>v</i><sub>x0</sub><sup>2</sup> + 2<i>a</i><sub>x</sub>(<i>x</i> − <i>x</i><sub>0</sub>)', 'no time in this one'],
      ['<i>v</i><sub>avg</sub> = Δ<i>x</i>/Δ<i>t</i>, <i>a</i><sub>avg</sub> = Δ<i>v</i>/Δ<i>t</i>', 'average velocity and average acceleration'],
      ['Projectiles', '<i>a</i><sub>x</sub> = 0 and <i>a</i><sub>y</sub> = −<i>g</i>; the two directions share only the time']
    ] },
    { title: 'Center of mass', rows: [
      ['<i>x</i><sub>cm</sub> = Σ<i>m</i><sub>i</sub><i>x</i><sub>i</sub> ÷ Σ<i>m</i><sub>i</sub>', 'position of the center of mass of a system']
    ] },
    { title: 'Force and translational dynamics', rows: [
      ['<i>a</i><sub>sys</sub> = Σ<i>F</i> ÷ <i>m</i><sub>sys</sub> = <i>F</i><sub>net</sub> ÷ <i>m</i><sub>sys</sub>', 'Newton’s second law, applied along each axis'],
      ['|<i>F</i><sub>f</sub>| ≤ <i>μ</i>|<i>F</i><sub>N</sub>|', 'static friction: up to <i>μ</i><sub>s</sub><i>F</i><sub>N</sub>; kinetic friction: equal to <i>μ</i><sub>k</sub><i>F</i><sub>N</sub>'],
      ['<i>F</i><sub>s</sub> = −<i>k</i>Δ<i>x</i>', 'spring force (Hooke’s law), <i>k</i> = spring constant, Δ<i>x</i> = stretch or compression'],
      ['|<i>F</i><sub>g</sub>| = <i>G</i><i>m</i><sub>1</sub><i>m</i><sub>2</sub> ÷ <i>r</i><sup>2</sup>', 'gravitational force between two objects, <i>r</i> = center-to-center distance'],
      ['<i>F</i><sub>g</sub> = <i>mg</i>', 'weight near a planet’s surface'],
      ['<i>g</i> = <i>G</i><i>M</i> ÷ <i>r</i><sup>2</sup>', 'gravitational field of a planet of mass <i>M</i>']
    ] },
    { title: 'Circular motion', rows: [
      ['<i>a</i><sub>c</sub> = <i>v</i><sup>2</sup> ÷ <i>r</i>', 'centripetal acceleration, toward the center'],
      ['<i>v</i> = 2π<i>r</i> ÷ <i>T</i>', '<i>T</i> = period, the time for one revolution'],
      ['<i>T</i> = 1 ÷ <i>f</i>', '<i>f</i> = frequency (revolutions per second)']
    ] },
    { title: 'Geometry and trigonometry', rows: [
      ['Right triangle', '<i>c</i> = hypotenuse, <i>a</i> = side opposite <i>θ</i>, <i>b</i> = side adjacent to <i>θ</i>: <i>a</i><sup>2</sup> + <i>b</i><sup>2</sup> = <i>c</i><sup>2</sup>, sin <i>θ</i> = <i>a</i>/<i>c</i>, cos <i>θ</i> = <i>b</i>/<i>c</i>, tan <i>θ</i> = <i>a</i>/<i>b</i>'],
      ['Circle', 'circumference = 2π<i>r</i>, area = π<i>r</i><sup>2</sup>'],
      ['Vector components', '<i>A</i><sub>x</sub> = <i>A</i> cos <i>θ</i>, <i>A</i><sub>y</sub> = <i>A</i> sin <i>θ</i> (with <i>θ</i> measured from the +<i>x</i> axis)']
    ] },
    { title: 'Prefixes', rows: [
      ['kilo (k)', '10<sup>3</sup>'], ['centi (c)', '10<sup>−2</sup>'], ['milli (m)', '10<sup>−3</sup>'], ['micro (μ)', '10<sup>−6</sup>']
    ] }
  ]
  g.Ref = { sheet: sheet }
})(typeof window !== 'undefined' ? window : globalThis)
