/* Shadow Lock — CSP-safe inline-handler runtime.
 *
 * Chrome extension pages forbid inline scripts and inline event attributes
 * (onclick="..."), and forbid eval/new Function. Shadow System was written with
 * ~150 of them, so at build time every `onclick=` / `onchange=` / `oninput=` /
 * `onkeydown=` attribute was renamed to `data-on-click` etc. This file runs
 * those expressions WITHOUT eval: a small tokenizer + parser + interpreter that
 * supports exactly what the app uses (calls, member access, optional chaining,
 * literals, !, ||, &&, ===, ternary, assignment, `if(...){...}`, `;`).
 * Bare names resolve through window.__R (generated, sees top-level const/let).
 */
(function () {
  'use strict';
  const EVENTS = ['click', 'change', 'input', 'keydown'];

  /* ---------------- tokenizer ---------------- */
  const PUNCT = ['===', '!==', '?.', '&&', '||', '==', '!=', '<=', '>=', '(', ')', '{', '}', '[', ']', '.', ',', ';', '?', ':', '!', '=', '<', '>', '-', '+', '*', '/', '%'];
  function tokenize(src) {
    const out = []; let i = 0; const n = src.length;
    while (i < n) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"' || c === "'" || c === '`') {
        let j = i + 1, s = '';
        while (j < n && src[j] !== c) {
          if (src[j] === '\\') {
            const d = src[j + 1];
            if (d === 'u') { s += String.fromCharCode(parseInt(src.substr(j + 2, 4), 16)); j += 6; continue; }
            if (d === 'x') { s += String.fromCharCode(parseInt(src.substr(j + 2, 2), 16)); j += 4; continue; }
            s += ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' })[d] ?? d; j += 2; continue;
          }
          s += src[j++];
        }
        if (j >= n) throw new SyntaxError('Unterminated string');
        out.push({ t: 'str', v: s }); i = j + 1; continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(?:0x[0-9a-f]+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/i.exec(src.slice(i));
        out.push({ t: 'num', v: Number(m[0]) }); i += m[0].length; continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i));
        out.push({ t: 'id', v: m[0] }); i += m[0].length; continue;
      }
      let hit = null;
      for (const p of PUNCT) if (src.startsWith(p, i)) { hit = p; break; }
      if (!hit) throw new SyntaxError('Unexpected character ' + c);
      // "a?.5:1" style ternaries are not used by the app; treat ?. as optional chaining.
      out.push({ t: 'p', v: hit }); i += hit.length;
    }
    return out;
  }

  /* ---------------- parser (AST) ---------------- */
  function parse(src) {
    const toks = tokenize(src); let k = 0;
    const peek = () => toks[k], is = v => toks[k] && toks[k].t === 'p' && toks[k].v === v;
    const isId = v => toks[k] && toks[k].t === 'id' && toks[k].v === v;
    const eat = v => { if (!is(v)) throw new SyntaxError('Expected ' + v); k++; };

    function program(stop) {
      const body = [];
      while (k < toks.length && !(stop && is(stop))) {
        if (is(';')) { k++; continue; }
        body.push(statement());
      }
      return { type: 'seq', body };
    }
    function statement() {
      if (isId('if')) {
        k++; eat('('); const test = expr(); eat(')');
        const yes = is('{') ? block() : statement();
        let no = null;
        if (isId('else')) { k++; no = is('{') ? block() : statement(); }
        return { type: 'if', test, yes, no };
      }
      if (is('{')) return block();
      return expr();
    }
    function block() { eat('{'); const b = program('}'); eat('}'); return b; }
    function expr() { return assign(); }
    function assign() {
      const left = ternary();
      if (is('=')) {
        if (left.type !== 'member' && left.type !== 'id') throw new SyntaxError('Bad assignment target');
        k++; return { type: 'assign', left, right: assign() };
      }
      return left;
    }
    function ternary() {
      const test = or();
      if (is('?')) { k++; const a = assign(); eat(':'); const b = assign(); return { type: 'cond', test, a, b }; }
      return test;
    }
    function or() { let l = and(); while (is('||')) { k++; l = { type: 'bin', op: '||', l, r: and() }; } return l; }
    function and() { let l = eq(); while (is('&&')) { k++; l = { type: 'bin', op: '&&', l, r: eq() }; } return l; }
    function eq() {
      let l = rel();
      while (is('===') || is('!==') || is('==') || is('!=')) { const op = toks[k++].v; l = { type: 'bin', op, l, r: rel() }; }
      return l;
    }
    function rel() {
      let l = unary();
      while (is('<') || is('>') || is('<=') || is('>=')) { const op = toks[k++].v; l = { type: 'bin', op, l, r: unary() }; }
      return l;
    }
    function unary() {
      if (is('!')) { k++; return { type: 'not', e: unary() }; }
      if (is('-')) { k++; return { type: 'neg', e: unary() }; }
      if (isId('typeof')) { k++; return { type: 'typeof', e: unary() }; }
      return postfix();
    }
    function args() {
      const a = []; eat('(');
      while (!is(')')) { a.push(assign()); if (is(',')) k++; else break; }
      eat(')'); return a;
    }
    function postfix() {
      let node = primary();
      for (;;) {
        if (is('.')) { k++; node = { type: 'member', obj: node, prop: { type: 'lit', v: ident() }, opt: false }; }
        else if (is('?.')) {
          k++;
          if (is('(')) node = { type: 'call', callee: node, args: args(), opt: true };
          else if (is('[')) { k++; const p = expr(); eat(']'); node = { type: 'member', obj: node, prop: p, opt: true }; }
          else node = { type: 'member', obj: node, prop: { type: 'lit', v: ident() }, opt: true };
        }
        else if (is('[')) { k++; const p = expr(); eat(']'); node = { type: 'member', obj: node, prop: p, opt: false }; }
        else if (is('(')) node = { type: 'call', callee: node, args: args(), opt: false };
        else break;
      }
      return node;
    }
    function ident() { const t = toks[k++]; if (!t || t.t !== 'id') throw new SyntaxError('Expected identifier'); return t.v; }
    function primary() {
      const t = toks[k++];
      if (!t) throw new SyntaxError('Unexpected end');
      if (t.t === 'str' || t.t === 'num') return { type: 'lit', v: t.v };
      if (t.t === 'id') {
        if (t.v === 'true') return { type: 'lit', v: true };
        if (t.v === 'false') return { type: 'lit', v: false };
        if (t.v === 'null') return { type: 'lit', v: null };
        if (t.v === 'undefined') return { type: 'lit', v: undefined };
        return { type: 'id', name: t.v };
      }
      if (t.t === 'p' && t.v === '(') { const e = expr(); eat(')'); return e; }
      if (t.t === 'p' && t.v === '[') {
        const items = []; while (!is(']')) { items.push(assign()); if (is(',')) k++; else break; } eat(']');
        return { type: 'arr', items };
      }
      throw new SyntaxError('Unexpected token ' + t.v);
    }
    const ast = program();
    if (k < toks.length) throw new SyntaxError('Trailing tokens');
    return ast;
  }

  /* ---------------- interpreter ---------------- */
  const SHORT = { short: true };
  function lookup(name, ctx) {
    if (name === 'this') return ctx.self;
    if (name === 'event') return ctx.event;
    if (name === 'window' || name === 'globalThis') return window;
    if (name === 'document') return document;
    const R = window.__R;
    if (R && Object.prototype.hasOwnProperty.call(R, name)) return R[name]();
    return window[name];
  }
  // returns {val, ths} or SHORT (optional chain hit a null)
  function ref(node, ctx) {
    switch (node.type) {
      case 'id': return { val: lookup(node.name, ctx), ths: undefined };
      case 'member': {
        const o = ref(node.obj, ctx); if (o === SHORT) return SHORT;
        if (node.opt && (o.val === null || o.val === undefined)) return SHORT;
        if (o.val === null || o.val === undefined) throw new TypeError('Cannot read properties of ' + o.val);
        const p = ev(node.prop, ctx);
        return { val: o.val[p], ths: o.val };
      }
      case 'call': {
        const c = ref(node.callee, ctx); if (c === SHORT) return SHORT;
        if (node.opt && (c.val === null || c.val === undefined)) return SHORT;
        if (typeof c.val !== 'function') throw new TypeError('Not a function: ' + describe(node.callee));
        return { val: c.val.apply(c.ths, node.args.map(a => ev(a, ctx))), ths: undefined };
      }
      default: return { val: ev(node, ctx), ths: undefined };
    }
  }
  function describe(n) { return n.type === 'id' ? n.name : n.type === 'member' ? describe(n.obj) + '.' + (n.prop.v ?? '[]') : n.type; }
  function ev(node, ctx) {
    switch (node.type) {
      case 'lit': return node.v;
      case 'arr': return node.items.map(i => ev(i, ctx));
      case 'id': case 'member': case 'call': { const r = ref(node, ctx); return r === SHORT ? undefined : r.val; }
      case 'not': return !ev(node.e, ctx);
      case 'neg': return -ev(node.e, ctx);
      case 'typeof': return node.e.type === 'id' ? typeof lookup(node.e.name, ctx) : typeof ev(node.e, ctx);
      case 'cond': return ev(node.test, ctx) ? ev(node.a, ctx) : ev(node.b, ctx);
      case 'bin': {
        if (node.op === '||') return ev(node.l, ctx) || ev(node.r, ctx);
        if (node.op === '&&') return ev(node.l, ctx) && ev(node.r, ctx);
        const a = ev(node.l, ctx), b = ev(node.r, ctx);
        switch (node.op) {
          case '===': return a === b; case '!==': return a !== b;
          case '==': return a == b; case '!=': return a != b; // eslint-disable-line eqeqeq
          case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b;
        }
        return undefined;
      }
      case 'assign': {
        const v = ev(node.right, ctx);
        if (node.left.type === 'id') { window[node.left.name] = v; return v; }
        const o = ref(node.left.obj, ctx); if (o === SHORT || o.val == null) throw new TypeError('Cannot set property');
        o.val[ev(node.left.prop, ctx)] = v; return v;
      }
      case 'if': {
        if (ev(node.test, ctx)) return ev(node.yes, ctx);
        return node.no ? ev(node.no, ctx) : undefined;
      }
      case 'seq': { let last; for (const s of node.body) last = ev(s, ctx); return last; }
    }
    return undefined;
  }

  /* ---------------- delegated dispatcher ---------------- */
  const cache = new Map();
  function run(code, self, event) {
    let ast = cache.get(code);
    if (!ast) { ast = parse(code); if (cache.size > 800) cache.clear(); cache.set(code, ast); }
    return ev(ast, { self, event });
  }
  function handle(e) {
    const attr = 'data-on-' + e.type;
    let n = e.target;
    if (n && n.nodeType !== 1) n = n.parentElement;
    while (n && n !== document) {
      const code = n.getAttribute && n.getAttribute(attr);
      if (code) {
        try { run(code, n, e); }
        catch (err) { console.error('[shadow-lock] handler failed:', code, err); }
        if (e.cancelBubble) break; // honours event.stopPropagation() like a real inline handler
      }
      n = n.parentElement;
    }
  }
  EVENTS.forEach(t => document.addEventListener(t, handle, false));
  window.__shadowRun = run; // exposed for the self-test
})();
