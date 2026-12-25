/* CappySimCore – silnik reguł dla CappySimBody i CappySimPlant. © 2026 CappySoft.pl, licencja MIT
   Model to zwykłe dane: wielkości, sygnały, części z regułami i zdarzenia. Silnik nie zna biologii i nie używa DOM, więc działa też w Node.

   model = {
     q:       { id: { v, min, max, scale, norm:[lo,hi], loop } }         wielkości; scale to „pełna” wartość używana w mnożnikach (domyślnie 100)
     inputs:  { id: { v, scale, tau } }                                  otoczenie i zachowanie; wracają do v, gdy żadne zdarzenie ich nie trzyma
     signals: { id: { kind:'hormone'|'nerve', delay, half, loop } }      poziom 0–1: opóźniony i wygładzony czasem połowicznego zaniku
     rules:   [ { id, part, loop, when:[{q,op,v,w}], emit, do:[{to,rate,by,lim}|{to,pull,rate,by}] } ]
     events:  { id: { dur, hold:{wejście:wartość}, add:{wielkość:ile}, mul:{wielkość:razy – tylko gdy dur to 0} } }
     derive:  v => {}                                                    wielkości liczone z innych, przed regułami
   }
   Reguła działa z siłą 0–1: warunek rośnie liniowo od progu v do v±w. Kilka warunków się mnoży.
   opt.mul = { reguła: razy } zmienia siłę reguł, np. dla gatunku rośliny.
   by: ['x','!y'] mnoży tempo przez x i przez (1 – y); lim: ['a','b'] mnoży przez najmniejszy z czynników (prawo minimum). */
(function (root) {
'use strict';
const KS = root.CappyCore = root.CappyCore || {};
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const LN2 = Math.log(2);

/* Usterki: m – co robi z siłą reguły. */
const FAULTS = {
  off: a => 0,
  weak: a => a * 0.3,
  strong: a => Math.min(2.5, a * 2.5),
  stuck: a => Math.max(a, 0.75),
  late: a => a
};

class Sim {
  constructor(model, opt) {
    opt = opt || {}; this.model = model; this.opt = opt; this.t = opt.t0 || 0; this.dt = opt.dt || model.dt || 0.25;
    this.loops = opt.loops ? new Set(opt.loops) : null; this.mul = opt.mul || null; this.faults = {}; (opt.faults || []).forEach(f => { if (FAULTS[f.mode]) this.faults[f.rule] = f; });
    this.rules = model.rules.filter(r => !(opt.drop || []).includes(r.id)).concat(opt.extra || []);
    const v = this.v = Object.create(null); this.scale = Object.create(null); this.live = Object.create(null); this.target = Object.create(null);
    for (const k in model.q) { const d = model.q[k]; v[k] = opt.start && opt.start[k] != null ? opt.start[k] : d.v; this.scale[k] = d.scale || 100; this.live[k] = this.on(d.loop); }
    for (const k in model.inputs) { v[k] = opt.start && opt.start[k] != null ? opt.start[k] : model.inputs[k].v; this.scale[k] = model.inputs[k].scale || 1; }
    this.base = Object.create(null); for (const k in model.inputs) this.base[k] = v[k];
    for (const k in model.signals) { v[k] = this.on(model.signals[k].loop) ? model.signals[k].v0 || 0 : 0; this.scale[k] = 1; this.live[k] = this.on(model.signals[k].loop); }
    this.queue = Object.create(null); this.act = Object.create(null); this.last = Object.create(null); this.log = []; this.active = []; this.plan = []; this.done = []; this.lateQ = Object.create(null);
    this.rules.forEach(r => { this.act[r.id] = 0; }); if (model.derive) model.derive(v, this);
  }
  on(loop) { return !loop || !this.loops || (Array.isArray(loop) ? loop.some(l => this.loops.has(l)) : this.loops.has(loop)); }
  f(name) { const no = name[0] === '!', k = no ? name.slice(1) : name, x = (this.v[k] || 0) / (this.scale[k] || 1); return no ? Math.max(0, 1 - x) : Math.max(0, x); }
  cond(r) {
    let a = 1; for (const c of r.when || []) { const x = this.v[c.q]; if (x == null) return 0; const v = typeof c.v === 'string' ? this.v[c.v] : c.v, d = c.op === '>' ? x - v : v - x; a *= c.w ? clamp(d / c.w, 0, 1) : d > 0 ? 1 : 0; if (!a) return 0; } return a;
  }
  /* siła reguły po uwzględnieniu usterki */
  power(r) {
    if (!this.on(r.loop)) return 0; let a = this.cond(r) * (this.mul && this.mul[r.id] != null ? this.mul[r.id] : 1); const f = this.faults[r.id]; if (!f) return a;
    if (f.mode === 'late') { const q = this.lateQ[r.id] = this.lateQ[r.id] || []; q.push([this.t, a]); const at = this.t - (f.by || r.late || 40); while (q.length > 1 && q[1][0] <= at) q.shift(); return q[0][0] <= at ? q[0][1] : 0; }
    return FAULTS[f.mode](a);
  }
  schedule(list) { this.plan = this.plan.concat(list.map(e => ({ t: e.t, id: e.id, k: e.k || 1, dur: e.dur }))).sort((a, b) => a.t - b.t); return this; }
  fire(id, k, dur) {
    const e = this.model.events[id]; if (!e) return; const x = { id, t: this.t, end: this.t + (dur || e.dur || 0), k: k || 1, dur: dur || e.dur || 0, e };
    this.done.push({ t: x.t, end: x.end, id }); if (!x.dur) { for (const q in e.mul || {}) this.put(q, this.v[q] * e.mul[q]); for (const q in e.add || {}) this.put(q, this.v[q] + e.add[q] * x.k); } else this.active.push(x);
  }
  stop(id) { this.active = this.active.filter(x => { if (x.id !== id) return true; const d = this.done.find(y => y.id === id && y.t === x.t); if (d) d.end = this.t; return false; }); }
  put(q, x) { const d = this.model.q[q]; if (!d || !this.live[q]) return; this.v[q] = clamp(x, d.min == null ? 0 : d.min, d.max == null ? 100 : d.max); }
  set(input, x) { this.base[input] = x; }
  step(dt) {
    dt = dt || this.dt; const m = this.model, v = this.v, t = this.t;
    while (this.plan.length && this.plan[0].t <= t + 1e-9) { const e = this.plan.shift(); this.fire(e.id, e.k, e.dur); }
    if (this.active.length) this.active = this.active.filter(x => x.end > t + 1e-9);
    for (const k in m.inputs) { let g = this.base[k]; for (const x of this.active) if (x.e.hold && x.e.hold[k] != null) g = x.e.hold[k]; const tau = m.inputs[k].tau == null ? 2 : m.inputs[k].tau; v[k] = tau ? g + (v[k] - g) * Math.exp(-dt / tau) : g; }
    const D = Object.create(null); for (const x of this.active) for (const q in x.e.add || {}) D[q] = (D[q] || 0) + x.e.add[q] * x.k / x.dur;
    if (m.derive) m.derive(v, this, dt);
    const S = Object.create(null);
    for (const r of this.rules) {
      const a = this.power(r), was = this.act[r.id]; this.act[r.id] = a;
      if (a >= 0.12 && was < 0.12 && !r.always) { this.last[r.id] = t; this.log.push({ t, id: r.id }); if (this.log.length > 400) this.log.shift(); }
      if (!a) continue; if (r.emit) S[r.emit] = (S[r.emit] || 0) + a * (r.rate || 1);
      for (const e of r.do || []) {
        let g = e.rate * a; if (e.by) for (const n of e.by) g *= this.f(n); if (e.lim) { let lo = 1; for (const n of e.lim) lo = Math.min(lo, this.f(n)); g *= lo; }
        if (e.pull != null) g *= (typeof e.pull === 'string' ? v[e.pull] : e.pull) - v[e.to]; D[e.to] = (D[e.to] || 0) + g;
      }
    }
    for (const k in m.signals) {
      if (!this.live[k]) { v[k] = 0; continue; } const d = m.signals[k], q = this.queue[k] = this.queue[k] || []; q.push([t, Math.max(0, S[k] || 0)]);
      const at = t - d.delay; while (q.length > 1 && q[1][0] <= at) q.shift(); const x = q[0][0] <= at ? q[0][1] : d.v0 || 0; v[k] = clamp(x + (v[k] - x) * Math.exp(-LN2 * dt / d.half), 0, 1.6);
    }
    for (const q in D) this.put(q, v[q] + D[q] * dt);
    this.t = t + dt; return this;
  }
  /* do czasu T; cb(sim) co „every” jednostek */
  runTo(T, cb, every) { let next = this.t; while (this.t < T - 1e-9) { if (cb && this.t >= next - 1e-9) { cb(this); next += every || 1; } this.step(Math.min(this.dt, T - this.t)); } if (cb) cb(this); return this; }
}
KS.Sim = Sim; KS.FAULTS = FAULTS; KS.clamp = clamp;

/* Przebieg całego planu: tablice próbek dla wykresów, zadań i testów. */
KS.trace = (model, opt) => {
  const s = new Sim(model, opt), keys = Object.keys(model.q).concat(Object.keys(model.signals), Object.keys(model.inputs || {})), tr = { t: [], keys, sim: s, act: {} }; keys.forEach(k => { tr[k] = []; });
  s.rules.forEach(r => { tr.act[r.id] = []; }); s.schedule(opt.plan || []); s.runTo(opt.t1, x => { tr.t.push(x.t); keys.forEach(k => tr[k].push(x.v[k])); s.rules.forEach(r => tr.act[r.id].push(x.act[r.id])); }, opt.every || 1); return tr;
};
/* skrót przebiegu: min, max, średnia, koniec, udział czasu w normie w przedziale [a,b] */
KS.stats = (tr, k, a, b, norm) => {
  let lo = Infinity, hi = -Infinity, sum = 0, n = 0, ok = 0, tlo = 0, thi = 0, end = 0;
  for (let i = 0; i < tr.t.length; i++) { const t = tr.t[i]; if (t < a - 1e-9 || t > b + 1e-9) continue; const x = tr[k][i]; if (x < lo) { lo = x; tlo = t; } if (x > hi) { hi = x; thi = t; } sum += x; n++; end = x; if (norm && x >= norm[0] && x <= norm[1]) ok++; }
  return { lo, hi, tlo, thi, mean: n ? sum / n : 0, end, ok: n ? ok / n : 0, n };
};

/* Graf wpływów ze znakami i wszystkie proste pętle: minus to sprzężenie ujemne, plus dodatnie. */
KS.graph = (model, rules) => {
  const E = {}, add = (a, b, s, r) => { if (a === b) return; const k = a + '>' + b + '>' + s; if (!E[k]) E[k] = { a, b, s, rules: [] }; if (!E[k].rules.includes(r)) E[k].rules.push(r); };
  (rules || model.rules).forEach(r => {
    const src = (r.when || []).map(c => [c.q, c.op === '>' ? 1 : -1]); if (r.emit) src.forEach(([q, s]) => add(q, r.emit, s * Math.sign(r.rate || 1), r.id));
    (r.do || []).forEach(e => { if (e.pull != null) { if (typeof e.pull === 'string') add(e.pull, e.to, 1, r.id); return; } const g = Math.sign(e.rate); src.forEach(([q, s]) => add(q, e.to, s * g, r.id)); (e.by || []).concat(e.lim || []).forEach(n => { const no = n[0] === '!'; add(no ? n.slice(1) : n, e.to, no ? -g : g, r.id); }); });
  });
  (model.links || []).forEach(l => add(l[0], l[1], l[2], 'link')); return Object.values(E);
};
KS.cycles = (edges, max) => {
  const out = {}, next = {}; edges.forEach(e => (next[e.a] = next[e.a] || []).push(e)); max = max || 7; const res = [], names = Object.keys(next).sort();
  names.forEach((st, si) => { const path = [], seen = new Set([st]); (function go(n) { for (const e of next[n] || []) { if (e.b === st) { const c = path.concat(e); res.push({ nodes: c.map(x => x.a), sign: c.reduce((s, x) => s * x.s, 1), edges: c }); continue; } if (seen.has(e.b) || path.length >= max - 1 || names.indexOf(e.b) < si) continue; seen.add(e.b); path.push(e); go(e.b); path.pop(); seen.delete(e.b); } })(st); });
  return res.filter(c => { const k = c.nodes.join('>') + c.sign; if (out[k]) return false; out[k] = 1; return true; });
};

/* Sprawdzenie modelu: literówka w nazwie wielkości nie może przejść po cichu. Zwraca listę błędów. */
KS.lint = m => {
  const er = [], all = new Set([...Object.keys(m.q), ...Object.keys(m.signals), ...Object.keys(m.inputs || {})]), need = (n, w) => { if (!all.has(n)) er.push(w + ': ' + n); }, ids = new Set();
  m.rules.forEach(r => { if (ids.has(r.id)) er.push('powtórzona reguła ' + r.id); ids.add(r.id); if (m.parts && !m.parts[r.part]) er.push(r.id + ': część ' + r.part); if (r.emit && !m.signals[r.emit]) er.push(r.id + ': sygnał ' + r.emit); (r.when || []).forEach(c => { need(c.q, r.id); if (typeof c.v === 'string') need(c.v, r.id); }); (r.do || []).forEach(e => { if (!m.q[e.to]) er.push(r.id + ': cel ' + e.to); (e.by || []).concat(e.lim || []).forEach(n => need(n.replace('!', ''), r.id)); if (typeof e.pull === 'string') need(e.pull, r.id); }); });
  for (const e in m.events) { for (const k in m.events[e].hold || {}) if (!m.inputs[k]) er.push(e + ': hold ' + k); for (const k in m.events[e].add || {}) if (!m.q[k]) er.push(e + ': add ' + k); } return er;
};

/* Reguła z edytora albo z linku: bierzemy tylko znane pola i bezpieczne wartości. */
KS.cleanRule = (model, r, i) => {
  if (!r || typeof r !== 'object') return null; const q = String(r.q || ''), to = String(r.to || ''), part = String(r.part || ''); const own = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k);
  if (!own(model.q, q) && !own(model.signals, q) && !own(model.inputs, q)) return null; if (!own(model.signals, to) && !own(model.q, to)) return null; if (!own(model.parts, part)) return null;
  const n = (x, a, b, d) => Number.isFinite(+x) ? clamp(+x, a, b) : d, sc = own(model.q, q) ? model.q[q].scale || 100 : own(model.inputs, q) ? model.inputs[q].scale || 1 : 1, op = r.op === '<' ? '<' : '>', v = n(r.v, -sc, sc, sc / 2), k = n(r.k, 0.1, 1, 0.5), sign = r.sign === -1 ? -1 : 1;
  const out = { id: 'own' + i, part, loop: null, own: { q, op, v, part, to, k, sign }, when: [{ q, op, v, w: sc * 0.08 }] }; if (own(model.signals, to)) { out.emit = to; out.rate = k * sign; } else out.do = [{ to, rate: k * sign * (model.ownRate || 1) }]; return out;
};
if (typeof module !== 'undefined') module.exports = KS;
})(typeof window !== 'undefined' ? window : globalThis);
