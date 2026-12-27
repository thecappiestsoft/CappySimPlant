/* cappy-a11y v1 – wspólna warstwa CappySoft (kopia lokalna, bez zależności z sieci). Nie zmienia zasad działania aplikacji. */
(function () {
'use strict';
const $$ = (q, r = document) => [...r.querySelectorAll(q)], FOK = 'button,a[href],input,select,textarea,summary,[tabindex="0"]';
const box = document.createElement('div'); box.id = 'a11y-polite'; box.className = 'a11y-sr'; box.setAttribute('role', 'status'); document.body.append(box);
/* ogłoszenie dla czytnika ekranu */
window.announce = t => { box.textContent = ''; clearTimeout(announce.t); announce.t = setTimeout(() => { box.textContent = t; }, 60); };

/* Ekrany są rysowane od nowa po każdej zmianie. Fokus klawiatury wraca na ten sam przycisk, a po przejściu na inny ekran trafia na jego nagłówek. */
let last = null, klaw = false; const opis = e => (e.getAttribute('aria-label') || e.textContent || '').trim(), klasa = e => (e.getAttribute('class') || '').split(' ')[0], seen = e => e.getClientRects().length > 0 && !e.disabled;
const lost = () => !document.activeElement || document.activeElement === document.body, naglowek = () => $$('main h1, main h2, h1').find(seen);
const zap = e => { if (!(e instanceof Element) || e === document.body || !e.matches(FOK)) return; let r = e.parentElement; while (r && !r.id) r = r.parentElement; const t = opis(e), g = naglowek(); last = { e, tag: e.tagName, kl: klasa(e), t, r: r ? r.id : '', n: $$(e.tagName).filter(x => opis(x) === t).indexOf(e), i: r ? $$(e.tagName, r).filter(x => klasa(x) === klasa(e)).indexOf(e) : -1, h: g ? g.textContent : '' }; };
document.addEventListener('focusin', e => zap(e.target)); for (const k of ['keydown', 'click']) document.addEventListener(k, e => { if (k === 'keydown') klaw = true; if (klaw) zap(document.activeElement); }, true); document.addEventListener('pointerdown', () => { klaw = false; }, true);
document.addEventListener('focusout', e => { const t = e.target; setTimeout(() => { if (!last || last.e !== t || !t.isConnected || !lost()) return; if (seen(t)) last = null; else wroc(); }); });
const wroc = () => {
  if (!klaw || !last || last.e.isConnected && seen(last.e) || !lost() || document.querySelector('dialog[open]')) return; const l = last, same = $$(l.tag).filter(x => seen(x) && opis(x) === l.t); let z = same[Math.min(l.n, same.length - 1)]; const g = naglowek();
  if (!z && g && g.textContent !== l.h) { g.tabIndex = -1; z = g; } if (!z && l.r && document.getElementById(l.r)) { const p = $$(l.tag, document.getElementById(l.r)).filter(x => seen(x) && klasa(x) === l.kl); z = p[Math.min(Math.max(l.i, 0), p.length - 1)]; } if (!z && g) { g.tabIndex = -1; z = g; } if (z) z.focus({ preventScroll: z !== g });
};
/* „Przejdź do treści” jako pierwszy przystanek klawisza Tab */
const skok = document.createElement('a'); skok.className = 'a11y-skok'; skok.href = '#'; document.body.prepend(skok); skok.addEventListener('click', e => { e.preventDefault(); const m = $$('main, [role=main]').find(x => x.getClientRects().length); if (m) { m.tabIndex = -1; m.focus(); } });
const napis = () => { const t = document.documentElement.lang === 'en' ? 'Skip to content' : 'Przejdź do treści'; if (skok.textContent !== t) skok.textContent = t; const m = $$('main, [role=main]').find(x => x.getClientRects().length); if (m) { if (!m.id) m.id = 'tresc'; const c = '#' + m.id; if (skok.getAttribute('href') !== c) skok.setAttribute('href', c); } };
/* Tytuł karty zaczyna się od nazwy ekranu */
const APKA = (document.title.match(/Cappy\w+/) || [''])[0], tytul = () => { const n = document.querySelector('nav [aria-current=page]'), g = naglowek(), t = n ? n.textContent.trim() : g ? g.textContent.trim() : ''; const chce = t && t !== APKA ? t + ' – ' + APKA : ''; if (chce && document.title !== chce) document.title = chce; };
let cz = 0; new MutationObserver(() => { wroc(); if (!cz) cz = setTimeout(() => { cz = 0; tytul(); napis(); }, 200); }).observe(document.body, { childList: true, subtree: true }); tytul(); napis();
})();
