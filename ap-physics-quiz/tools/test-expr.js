// Tests expr.js, the formula reader for the Learn tab's demonstrations. Usage: node tools/test-expr.js
const E = require(['../expr.js', '../phys/expr.js'].map(f => require('path').join(__dirname, f)).find(f => require('fs').existsSync(f))); let f = 0, n = 0
const eq = (src, scope, want) => { n++; let got; try { got = E.compile(src, scope ? Object.keys(scope) : null)(scope || {}) } catch (e) { got = 'ERR ' + e.message }
  if (typeof want === 'number' ? Math.abs(got - want) > 1e-9 : got !== want) { f++; console.log('FAIL', src, got, want) } }
const bad = (src, names) => { n++; try { E.compile(src, names); f++; console.log('FAIL should reject', src) } catch (e) {} }
eq('1+2*3', null, 7); eq('(1+2)*3', null, 9); eq('-2^2', null, -4); eq('2^-1', null, 0.5); eq('2^3^2', null, 512)
eq('v0 + a*t', { v0: 3, a: 2, t: 4 }, 11); eq('0.5*m*v^2', { m: 2, v: 3 }, 9); eq('sind(30)', null, 0.5); eq('cosd(60)', null, 0.5)
eq('atand(1)', null, 45); eq('sqrt(2*9.8*h)', { h: 5 }, Math.sqrt(98)); eq('if(t<T, 1, 0)', { t: 1, T: 2 }, 1); eq('if(t<T, 1, 0)', { t: 3, T: 2 }, 0)
eq('max(1, 5, 3)', null, 5); eq('clamp(7, 0, 5)', null, 5); eq('2\u22121', null, 1); eq('2\u00d73', null, 6); eq('pi', null, Math.PI); eq('1e3/2', null, 500)
eq('a>0 && b>0', { a: 1, b: 2 }, 1); eq('!(a>0)', { a: 1 }, 0); eq('.5*4', null, 2); eq('hypot(3,4)', null, 5)
bad('v0 + q', ['v0']); bad('2+'); bad('foo(2)'); bad('sin(1,2)'); bad('(1+2'); bad('1 2'); bad('a$b')
n++; if (E.fmt(0.000123) !== '1.23e-4' || E.fmt(12.345) !== '12.3' || E.fmt(-3.21) !== '\u22123.21' || E.fmt(2.5, 1) !== '2.5' || E.fmt(-0.0001, 1) !== '0.0' || E.fmt(NaN) !== '—') { f++; console.log('FAIL fmt', E.fmt(0.000123), E.fmt(12.345), E.fmt(-3.21), E.fmt(-0.0001, 1)) }
n++; const L = E.live({ type: 'bars', values: ['=0.5*m*v^2', 3], label: 'K = {0.5*m*v^2|1} J' }, { m: 2, v: 3 }, ['m', 'v'])
if (L.values[0] !== 9 || L.values[1] !== 3 || L.label !== 'K = 9.0 J') { f++; console.log('FAIL live', JSON.stringify(L)) }
n++; if (E.formulas({ a: '=x+1', b: ['{y|2} m', 'plain'] }).join() !== 'x+1,y') { f++; console.log('FAIL formulas') }
console.log(n - f + ' passed, ' + f + ' failed'); process.exit(f ? 1 : 0)
