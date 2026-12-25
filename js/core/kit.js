/* CappySimCore – wspólne drobiazgi interfejsu: elementy, dwa języki, zapis, linki, CSV i wykres. © 2026 CappySoft.pl, licencja MIT */
(function (root) {
'use strict';
const KS = root.CappyCore, K = KS.kit = {};
K.lang = 'pl';
/* „po polsku|in English” */
K.L = s => { if (s == null) return ''; s = String(s); const i = s.indexOf('|'); return i < 0 ? s : K.lang === 'en' ? s.slice(i + 1) : s.slice(0, i); };
K.$ = id => document.getElementById(id);
K.h = (t, a, ...kids) => { const e = document.createElement(t); K.attr(e, a); e.append(...kids.flat(Infinity).filter(x => x != null && x !== false).map(x => typeof x === 'string' ? K.L(x) : x)); return e; };
K.s = (t, a, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); K.attr(e, a); e.append(...kids.flat(Infinity).filter(x => x != null && x !== false).map(x => typeof x === 'string' ? K.L(x) : x)); return e; };
K.attr = (e, a) => { for (const k in a || {}) { let v = a[k]; if (v != null && k.startsWith('aria-') && typeof v === 'boolean') v = String(v); if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value' && 'value' in e) e.value = v; else e.setAttribute(k, v === true ? '' : ['title', 'aria-label', 'placeholder'].includes(k) ? K.L(v) : v); } return e; };
K.btn = (txt, fn, a) => K.h('button', Object.assign({ type: 'button', onclick: fn }, a), txt);
K.num = (x, d) => { const s = x.toFixed(d || 0); return K.lang === 'en' ? s : s.replace('.', ','); };
let tt; K.toast = m => { const e = K.$('toast'); if (!e) return; e.textContent = K.L(m); e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3600); };

/* Zapis w przeglądarce: uszkodzony albo obcy zapis nie może zatrzymać aplikacji. */
K.store = (key, def) => {
  const s = JSON.parse(JSON.stringify(def)); try { const o = JSON.parse(localStorage.getItem(key)); if (o && typeof o === 'object') for (const k in s) if (o[k] != null && (s[k] === null || (typeof o[k] === typeof s[k] && Array.isArray(o[k]) === Array.isArray(s[k])))) s[k] = o[k]; } catch (e) { /* zaczynamy od nowa */ }
  Object.defineProperty(s, 'save', { value: () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* tryb prywatny */ } } }); return s;
};

/* Dane w adresie po #. Lekko zamieszane, żeby usterka nie była widoczna gołym okiem; to nie jest szyfrowanie. */
const mix = u => u.map((c, i) => c ^ ((i * 31 + 87) & 255));
K.pack = o => { const u = mix(new TextEncoder().encode(JSON.stringify(o))); let s = ''; u.forEach(c => { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
K.unpack = s => { if (typeof s !== 'string' || s.length > 12000 || !/^[\w-]+$/.test(s)) return null; try { const o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(mix(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
K.copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = K.h('textarea', { style: 'position:fixed;opacity:0' }); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* brak schowka */ } a.remove(); return ok; } };
K.download = (name, text, type) => { const a = K.h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/csv;charset=utf-8' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
/* CSV dla polskiego arkusza: średnik i przecinek dziesiętny; po angielsku przecinek i kropka. Znak = + - @ na początku tekstu dostaje apostrof. */
K.csv = rows => { const en = K.lang === 'en', sep = en ? ',' : ';'; return '\ufeff' + rows.map(r => r.map(x => { if (typeof x === 'number') return en ? String(x) : String(x).replace('.', ','); x = String(x); if (/^[=+\-@]/.test(x)) x = "'" + x; return /[";,\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(sep)).join('\r\n'); };

/* Wykres. o = { t0,t1,y0,y1, band:[a,b], series:[{t:[],y:[],color,w,dash,fill}], marks:[{t,end,color}], now, cross, tick, fmtT, ink, grid, bandColor, font } */
K.chart = (cv, o) => {
  const r = cv.getBoundingClientRect(), dpr = Math.min(3, root.devicePixelRatio || 1), W = Math.max(60, r.width), H = Math.max(40, r.height); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const L = o.left == null ? 8 : o.left, B = o.axis === false ? 4 : 18, T = 4, pw = W - L - 8, ph = H - B - T, X = t => L + (t - o.t0) / (o.t1 - o.t0) * pw, Y = y => T + (1 - (y - o.y0) / (o.y1 - o.y0)) * ph;
  if (o.band) { c.fillStyle = o.bandColor; c.fillRect(L, Y(o.band[1]), pw, Y(o.band[0]) - Y(o.band[1])); }
  for (const m of o.marks || []) { const a = Math.max(L, X(m.t)), b = Math.min(L + pw, X(Math.max(m.end, m.t))); if (b < L || a > L + pw) continue; c.globalAlpha = 0.16; c.fillStyle = m.color; c.fillRect(a, T, Math.max(2, b - a), ph); c.globalAlpha = 1; c.fillRect(a, T + ph - 3, Math.max(2, b - a), 3); }
  c.strokeStyle = o.grid; c.lineWidth = 1; c.beginPath(); c.moveTo(L, T + ph + 0.5); c.lineTo(L + pw, T + ph + 0.5); c.stroke();
  if (o.axis !== false) { c.fillStyle = o.ink; c.font = o.font || '11px system-ui'; c.textBaseline = 'top'; const n = Math.max(2, Math.floor(pw / (o.gap || 58))), span = o.t1 - o.t0, st = (o.steps || [1, 2, 5, 10, 30, 60, 120, 180, 240, 360]).find(x => span / x <= n) || span / n; for (let t = Math.ceil(o.t0 / st - 1e-6) * st; t <= o.t1 + 1e-9; t += st) { const x = X(t), s = o.fmtT(t), w = c.measureText(s).width; c.fillText(s, clampX(x - w / 2, 1, W - w - 1), T + ph + 5); c.fillRect(x, T + ph, 1, 3); } }
  c.save(); c.beginPath(); c.rect(L, 0, pw, T + ph); c.clip(); c.lineJoin = 'round';
  for (const s of o.series) { const n = s.t.length; if (n < 2) continue; let i = lower(s.t, o.t0) - 1; if (i < 0) i = 0; let e = Math.min(n - 1, lower(s.t, o.t1) + 1); const step = Math.max(1, Math.floor((e - i) / (pw * 1.5))); c.beginPath(); const x0 = X(s.t[i]); c.moveTo(x0, Y(s.y[i])); let xl = x0; for (let j = i + step; j <= e; j += step) { xl = X(s.t[j]); c.lineTo(xl, Y(s.y[j])); } if ((e - i) % step) { xl = X(s.t[e]); c.lineTo(xl, Y(s.y[e])); } if (s.fill) { c.lineTo(xl, Y(o.y0)); c.lineTo(x0, Y(o.y0)); c.globalAlpha = 0.22; c.fillStyle = s.color; c.fill(); c.globalAlpha = 1; } else { c.strokeStyle = s.color; c.lineWidth = s.w || 2.5; c.setLineDash(s.dash || []); c.stroke(); c.setLineDash([]); } }
  const line = (t, col, d) => { if (t == null || t < o.t0 || t > o.t1) return; c.strokeStyle = col; c.lineWidth = 1.5; c.setLineDash(d); c.beginPath(); c.moveTo(X(t), T); c.lineTo(X(t), T + ph); c.stroke(); c.setLineDash([]); }; line(o.now, o.ink, [3, 3]); line(o.cross, o.ink, []);
  if (o.cross != null) for (const s of o.series) { const y = K.at(s, o.cross); if (y == null || s.fill) continue; c.fillStyle = s.color; c.beginPath(); c.arc(X(o.cross), Y(y), 4, 0, 7); c.fill(); }
  c.restore(); cv._inv = px => o.t0 + (px - L) / pw * (o.t1 - o.t0);
};
const clampX = (x, a, b) => Math.max(a, Math.min(b, x));
const lower = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; };
K.at = (s, t) => { const n = s.t.length; if (!n || t < s.t[0] - 1 || t > s.t[n - 1] + 1) return null; const i = Math.min(n - 1, lower(s.t, t)); return s.y[i]; };
if (typeof module !== 'undefined') module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
