/* A small, safe evaluator for the formulas in lesson demonstrations ("Try it" blocks): numbers, names, + − * / ^,
   brackets, comparisons and a fixed list of functions. It never uses eval or Function, so lesson data can only
   compute numbers. Expr.compile(text, names) returns a function of a scope object, or throws an Error naming the
   problem; names (optional) lists the names the formula may use, so a typo is caught when the lesson is checked.
   Works in the browser (window.Expr) and in Node (module.exports), for tools/check-lessons.js. */
(function (g) {
  'use strict'
  var D = Math.PI / 180
  var FN = {
    sin: [1, Math.sin], cos: [1, Math.cos], tan: [1, Math.tan],
    sind: [1, function (x) { return Math.sin(x * D) }], cosd: [1, function (x) { return Math.cos(x * D) }], tand: [1, function (x) { return Math.tan(x * D) }],
    asin: [1, Math.asin], acos: [1, Math.acos], atan: [1, Math.atan],
    asind: [1, function (x) { return Math.asin(x) / D }], acosd: [1, function (x) { return Math.acos(x) / D }], atand: [1, function (x) { return Math.atan(x) / D }],
    atan2d: [2, function (y, x) { return Math.atan2(y, x) / D }],
    sqrt: [1, Math.sqrt], abs: [1, Math.abs], exp: [1, Math.exp], ln: [1, Math.log], log: [1, function (x) { return Math.log(x) / Math.LN10 }],
    floor: [1, Math.floor], ceil: [1, Math.ceil], round: [1, Math.round], sign: [1, function (x) { return x > 0 ? 1 : x < 0 ? -1 : 0 }],
    min: [-2, Math.min], max: [-2, Math.max], hypot: [-2, function () { var s = 0; for (var i = 0; i < arguments.length; i++) s += arguments[i] * arguments[i]; return Math.sqrt(s) }],
    pow: [2, Math.pow], clamp: [3, function (x, a, b) { return Math.min(Math.max(x, a), b) }],
    'if': [3, null] // if(condition, then, otherwise): only the branch taken is worked out
  }
  var CONST = { pi: Math.PI, e: Math.E }

  function tokens(src) {
    var out = [], i = 0, m, re = /^\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(<=|>=|==|!=|&&|\|\||[-+*/^(),<>!]))/
    src = String(src).replace(/\u2212/g, '-').replace(/\u00d7|\u00b7/g, '*')
    while (i < src.length) {
      if (/^\s*$/.test(src.slice(i))) break
      m = re.exec(src.slice(i))
      if (!m) throw new Error('cannot read "' + src.slice(i).trim().slice(0, 12) + '" in ' + src)
      i += m[0].length
      out.push(m[1] !== undefined ? { t: 'num', v: parseFloat(m[1]) } : m[2] !== undefined ? { t: 'name', v: m[2] } : { t: 'op', v: m[3] })
    }
    return out
  }

  /** Parses into a tree of small closures. */
  function compile(src, names) {
    if (typeof src === 'number') return function () { return src }
    var tk = tokens(src), p = 0, used = {}
    function peek(v) { return tk[p] && tk[p].t === 'op' && tk[p].v === v }
    function take(v) { if (!peek(v)) throw new Error('expected "' + v + '" in ' + src); p++ }
    function expr() { return or() }
    function or() { var a = and(); while (peek('||')) { p++; var b = and(); a = (function (a, b) { return function (s) { return a(s) || b(s) ? 1 : 0 } })(a, b) } return a }
    function and() { var a = cmp(); while (peek('&&')) { p++; var b = cmp(); a = (function (a, b) { return function (s) { return a(s) && b(s) ? 1 : 0 } })(a, b) } return a }
    function cmp() {
      var a = add()
      while (tk[p] && tk[p].t === 'op' && /^(<|>|<=|>=|==|!=)$/.test(tk[p].v)) {
        var op = tk[p++].v, b = add()
        a = (function (a, b, op) { return function (s) { var x = a(s), y = b(s); return (op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : op === '>=' ? x >= y : op === '==' ? Math.abs(x - y) < 1e-9 : Math.abs(x - y) >= 1e-9) ? 1 : 0 } })(a, b, op)
      }
      return a
    }
    function add() {
      var a = mul()
      while (peek('+') || peek('-')) { var op = tk[p++].v, b = mul(); a = (function (a, b, op) { return op === '+' ? function (s) { return a(s) + b(s) } : function (s) { return a(s) - b(s) } })(a, b, op) }
      return a
    }
    function mul() {
      var a = unary()
      while (peek('*') || peek('/')) { var op = tk[p++].v, b = unary(); a = (function (a, b, op) { return op === '*' ? function (s) { return a(s) * b(s) } : function (s) { return a(s) / b(s) } })(a, b, op) }
      return a
    }
    function unary() {
      if (peek('-')) { p++; var a = unary(); return function (s) { return -a(s) } }
      if (peek('+')) { p++; return unary() }
      if (peek('!')) { p++; var n = unary(); return function (s) { return n(s) ? 0 : 1 } }
      return power()
    }
    function power() {
      var a = atom()
      if (peek('^')) { p++; var b = unary(); return function (s) { return Math.pow(a(s), b(s)) } } // right-associative, binds tighter than unary minus on its left
      return a
    }
    function atom() {
      var t = tk[p]
      if (!t) throw new Error('unexpected end of ' + src)
      if (t.t === 'num') { p++; return function () { return t.v } }
      if (t.t === 'op' && t.v === '(') { p++; var e = expr(); take(')'); return e }
      if (t.t === 'name') {
        p++
        if (peek('(')) {
          var f = FN[t.v]
          if (!f) throw new Error('unknown function ' + t.v + ' in ' + src)
          p++
          var args = []
          if (!peek(')')) { args.push(expr()); while (peek(',')) { p++; args.push(expr()) } }
          take(')')
          if (f[0] >= 0 && args.length !== f[0]) throw new Error(t.v + ' takes ' + f[0] + ' value' + (f[0] === 1 ? '' : 's') + ' in ' + src)
          if (f[0] < 0 && args.length < -f[0]) throw new Error(t.v + ' takes at least ' + (-f[0]) + ' values in ' + src)
          if (t.v === 'if') return function (s) { return args[0](s) ? args[1](s) : args[2](s) }
          var fn = f[1]
          if (args.length === 1) return function (s) { return fn(args[0](s)) }
          return function (s) { return fn.apply(null, args.map(function (a) { return a(s) })) }
        }
        var name = t.v
        if (names && names.indexOf(name) < 0 && !(name in CONST)) throw new Error('unknown name ' + name + ' in ' + src)
        used[name] = 1
        return function (s) { return s && Object.prototype.hasOwnProperty.call(s, name) ? s[name] : CONST[name] }
      }
      throw new Error('unexpected "' + t.v + '" in ' + src)
    }
    var fn = expr()
    if (p < tk.length) throw new Error('unexpected "' + tk[p].v + '" in ' + src)
    fn.names = Object.keys(used)
    return fn
  }

  /** A number for display: `digits` decimals if given, else 3 significant figures (no exponent below a million). */
  function fmt(x, digits) {
    if (typeof x !== 'number' || !isFinite(x)) return '—'
    if (Math.abs(x) < 1e-12) x = 0
    var s
    if (digits !== undefined && digits !== null) s = x.toFixed(digits)
    else if (x === 0) s = '0'
    else { var mag = Math.floor(Math.log(Math.abs(x)) / Math.LN10); s = Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3 ? x.toExponential(2) : x.toFixed(Math.max(0, 2 - mag)) }
    if (/^-0(\.0+)?$/.test(s)) s = s.slice(1)
    return s.replace(/^-/, '\u2212')
  }
  /** Replaces {formula} or {formula|decimals} in a label with its value. */
  function fill(text, scope, names) {
    return String(text).replace(/\{([^{}|]+)(?:\|(\d))?\}/g, function (_, e, d) { return fmt(compile(e, names)(scope), d === undefined ? undefined : +d) })
  }
  /** A copy of a figure spec with every "=formula" string worked out and every {formula} in other strings filled in. */
  function live(spec, scope, names) {
    if (typeof spec === 'string') {
      if (spec.charAt(0) === '=') { var v = compile(spec.slice(1), names)(scope); return isFinite(v) ? Math.round(v * 1e6) / 1e6 : 0 }
      return /\{[^{}]+\}/.test(spec) ? fill(spec, scope, names) : spec
    }
    if (Array.isArray(spec)) return spec.map(function (x) { return live(x, scope, names) })
    if (spec && typeof spec === 'object') { var o = {}; Object.keys(spec).forEach(function (k) { o[k] = live(spec[k], scope, names) }); return o }
    return spec
  }
  /** Every formula inside a live figure spec ("=..." strings and {..} parts), for checking. */
  function formulas(spec, out) {
    out = out || []
    if (typeof spec === 'string') {
      if (spec.charAt(0) === '=') out.push(spec.slice(1))
      else spec.replace(/\{([^{}|]+)(?:\|(\d))?\}/g, function (_, e) { out.push(e); return '' })
    } else if (Array.isArray(spec)) spec.forEach(function (x) { formulas(x, out) })
    else if (spec && typeof spec === 'object') Object.keys(spec).forEach(function (k) { formulas(spec[k], out) })
    return out
  }

  var Expr = { compile: compile, fmt: fmt, fill: fill, live: live, formulas: formulas, functions: Object.keys(FN), constants: Object.keys(CONST) }
  if (typeof module === 'object' && module.exports) module.exports = Expr
  else g.Expr = Expr
})(typeof window !== 'undefined' ? window : this)
