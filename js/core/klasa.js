/* CappySimCore – tryb klasowy na CappyRoom: nauczyciel wysyła przypadek z zepsutą regułą, klasa bada go na telefonach i głosuje. © 2026 CappySoft.pl, licencja MIT
   Usterka zostaje na komputerze prowadzącego aż do odsłonięcia. Telefony dostają tylko warunki i policzony przebieg (same liczby).
   Adapter aplikacji A:
     app, url                     nazwa pokoju i publiczny adres
     go(widok), lang()            przejście do ekranu 'klasa', 'lab'…
     page(...elementy)            wstawia treść strony
     cases() → [{id,name,c}]      przypadki do wyboru; mine() → c albo null: przypadek z formularza nauczyciela
     random() → c                 losowy przypadek; c = {fault:{rule,mode}, …}
     pub(c) → obiekt              to, co wolno pokazać uczniom przed odsłonięciem (bez usterki, tytułu i numeru przypadku z listy)
     rules(c) → [id]              reguły do wyboru w diagnozie; modes: {id:nazwa}; ruleName(id,pub), ruleWhy(id,pub), group(id,pub) – nazwa narządu
     run(c, prośba) → przebieg    liczone u prowadzącego; prośba od ucznia jest już tylko danymi
     open(pub, tr, {brief, ask})  ekran badania z gotowym przebiegiem; solved(pub, fault, {brief}) – po odsłonięciu
     refresh()                    rysuje ponownie samą kartę zadania
     here()                       czy otwarty jest ekran 'klasa'
     home()                       powrót do zwykłej pracy
     parts: [[nazwa, selektor]]   części ekranu badania; na telefonie w pokoju widać jedną naraz */
(function (root) {
'use strict';
const KS = root.CappyCore;
/* ---------- przebieg w krótkim zapisie: 4096 poziomów, dwa znaki na próbkę ---------- */
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', POS = {}; [...AB].forEach((c, i) => { POS[c] = i; });
KS.packTrace = (tr, keys) => { const n = tr.t.length, o = { n, t0: tr.t[0], t1: tr.t[n - 1], k: {} }; keys.forEach(k => { let lo = Infinity, hi = -Infinity; for (const x of tr[k]) { if (x < lo) lo = x; if (x > hi) hi = x; } const r = x => Math.round(x * 1e4) / 1e4; if (hi - lo < 1e-6) { o.k[k] = [r(lo), r(lo), '']; return; } let s = ''; for (const x of tr[k]) { const q = Math.round((x - lo) / (hi - lo) * 4095); s += AB[q >> 6] + AB[q & 63]; } o.k[k] = [r(lo), r(hi), s]; }); return o; };
KS.unpackTrace = (o, keys) => {
  if (!o || typeof o !== 'object' || !Number.isInteger(o.n) || o.n < 2 || o.n > 5000 || !Number.isFinite(o.t0) || !Number.isFinite(o.t1) || !o.k) return null; const tr = { t: [], keys: [] }; for (let i = 0; i < o.n; i++) tr.t.push(o.t0 + (o.t1 - o.t0) * i / (o.n - 1));
  for (const k of keys) { const x = Object.prototype.hasOwnProperty.call(o.k, k) && o.k[k]; if (!Array.isArray(x) || !Number.isFinite(x[0]) || !Number.isFinite(x[1]) || typeof x[2] !== 'string' || (x[2] && x[2].length !== o.n * 2)) return null; const a = tr[k] = new Array(o.n); for (let i = 0; i < o.n; i++) a[i] = x[2] ? x[0] + (x[1] - x[0]) * ((POS[x[2][2 * i]] || 0) * 64 + (POS[x[2][2 * i + 1]] || 0)) / 4095 : x[0]; tr.keys.push(k); } return tr;
};
/* rozkład głosów: głos to „reguła:usterka”, na ekranie łączymy je według reguły */
KS.tallyRules = (tally, fault) => { const m = {}; let n = 0, exact = 0; for (const id in tally || {}) { const c = tally[id], r = id.split(':')[0]; if (!c) continue; n += c; m[r] = (m[r] || 0) + c; if (fault && id === fault.rule + ':' + fault.mode) exact += c; } const list = Object.keys(m).map(r => ({ r, n: m[r], ok: !!fault && r === fault.rule })).sort((a, b) => b.n - a.n || (a.r < b.r ? -1 : 1)); if (fault && !m[fault.rule]) list.push({ r: fault.rule, n: 0, ok: true }); return { n, exact, rule: fault ? m[fault.rule] || 0 : 0, list }; };
KS.klasaOptions = (rules, modes) => rules.flatMap(r => Object.keys(modes).map(m => ({ id: r + ':' + m, text: '' })));
if (typeof module !== 'undefined') module.exports = KS;
if (typeof document === 'undefined') return;

KS.klasa = A => {
  const K = KS.kit, { h, btn, L, toast } = K, KR = root.CappyRoom, R = { on: !!KR, host: null, guest: null, cur: null, n: 0, err: '', pick: {}, sel: 'rnd', open: false }; if (!KR) return null;
  document.head.append(h('style', null, '.kbar{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:8px 18px;background:#fff;border-bottom:3px solid var(--ink)}.kbar b{font-variant-numeric:tabular-nums}.kbar .sp{flex:1}.kbar button{min-height:44px}.kbars{display:grid;gap:10px;list-style:none;padding:0;margin:0}.kbars li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:end}.kbars i{grid-column:1/-1;display:block;height:16px;border-radius:4px;background:#8a968f;min-width:3px}.kbars .ok i{background:#2b7a35}.kbars .ok span{font-weight:700}.kone{display:grid;gap:16px}.kbig{font-size:2.6em;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums}.kform{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;align-items:end}.kform label{display:grid;gap:4px;min-width:0}.kform select,.kform button{min-height:46px;width:100%;font-size:16px}.kform button:disabled{opacity:.5;cursor:default}.kerr{color:#9b1c1c}@media(max-width:640px){.kbar{padding:6px 10px;gap:6px 8px}.kbar .sp{flex:1 0 0}.kbar button{padding:4px 10px}.kbar span{font-size:.92em}}@media print{.kbar{display:none}}'));
  /* telefon w pokoju: jedna część ekranu naraz, zakładki pod kciukiem */
  const parts = A.parts || [], tabs = h('nav', { class: 'ktabs', 'aria-label': 'Części przypadku|Parts of the case' }); document.body.append(tabs);
  document.head.append(h('style', null, '.ktabs{display:none}@media(max-width:700px){.kph .ktabs{display:flex;position:fixed;inset:auto 0 0 0;z-index:8;background:#fff;border-top:3px solid var(--ink);padding-bottom:env(safe-area-inset-bottom,0px)}.kph .ktabs button{flex:1;min-width:0;min-height:54px;border:0;border-top:4px solid transparent;border-radius:0;background:none;padding:2px;font-size:14px}.kph .ktabs button[aria-pressed=true]{border-color:var(--ink);font-weight:700}.kph{padding-bottom:calc(60px + env(safe-area-inset-bottom,0px))}.kph .top nav,.kph footer,.kph .kbar .kgo{display:none}.kph .top{flex-wrap:nowrap}.kph #tools select{display:none}.kph .kbar{padding:4px 10px;flex-wrap:nowrap}.kph #fab{bottom:calc(72px + env(safe-area-inset-bottom,0px))}.kph #toast{bottom:76px}.kph[data-kt="0"] #fab{display:none!important}' + parts.map((p, i) => `.kph:not([data-kt="${i}"]) :is(${p[1]}){display:none!important}`).join('') + '}'));
  const tab = i => { document.body.dataset.kt = i; tabs.replaceChildren(...parts.map((p, k) => btn(p[0], () => { tab(k); scrollTo(0, 0); dispatchEvent(new Event('scroll')); dispatchEvent(new Event('resize')); }, { 'aria-pressed': k === i }))); };
  const phone = () => { const on = !!R.guest && !A.here() && parts.length > 0; if (on && (!document.body.classList.contains('kph') || tabs._l !== K.lang)) tab(document.body.classList.contains('kph') ? +document.body.dataset.kt : 0); tabs._l = K.lang; document.body.classList.toggle('kph', on); };
  const PUB = A.url, local = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:';
  const cfg = () => { const c = { app: A.app, nicks: 'generated', lang: K.lang }, q = new URLSearchParams(location.search); if (location.protocol === 'file:') c.joinUrl = PUB; if (local() && q.has('local')) c.local = true; if (local() && /^\d+$/.test(q.get('broker') || '')) c.brokers = ['ws://127.0.0.1:' + q.get('broker')]; return c; };
  const errText = e => KR.errorText(e, K.lang), bar = h('div', { class: 'kbar', hidden: true, role: 'region', 'aria-label': 'Pokój klasowy|Class room' }); document.querySelector('.top').after(bar);
  const row = (...x) => h('div', { class: 'row' }, x), dim = t => h('p', { class: 'dim' }, t);

  /* ---------- wynik: ten sam rysunek na rzutniku i na telefonie ---------- */
  const result = (tally, fault, pub) => { const t = KS.tallyRules(tally, fault), top = Math.max(1, ...t.list.map(x => x.n)); return [h('p', null, L('Regułę wskazało |The rule was found by '), h('b', null, `${t.rule} / ${t.n}`), L(', a rodzaj usterki też |, and the kind of fault too by '), h('b', null, `${t.exact} / ${t.n}`), '.'), h('ul', { class: 'kbars' }, t.list.map(x => h('li', { class: x.ok ? 'ok' : '' }, h('span', null, (x.ok ? '✓ ' : '') + L(A.ruleName(x.r, pub))), h('b', null, String(x.n)), h('i', { style: `width:${x.n / top * 100}%` }))))]; };
  const seen = () => A.clean(R.cur.pub), answer = (fault, pub) => [h('p', null, h('b', null, A.ruleName(fault.rule, pub)), ' – ', A.modes[fault.mode], '.'), h('p', null, A.ruleWhy(fault.rule, pub))];

  /* ---------- prowadzący ---------- */
  const keep = () => R.host.setHostData({ cur: R.cur, n: R.n });
  const send = c => {
    const r = R.host, pub = A.pub(c); let tr; try { tr = KS.packTrace(A.run(c, null), A.keys); } catch (e) { toast('Nie udało się policzyć tego przypadku.|This case could not be computed.'); return; }
    if (r.round) r.clearRound(); R.n++; R.sel = 'rnd'; R.cur = { c, pub, phase: 'work' }; keep(); r.setState({ v: 1, phase: 'work', n: R.n, pub, tr }); r.openRound({ question: '', options: KS.klasaOptions(pub.rules.includes(c.fault.rule) ? pub.rules : pub.rules.concat(c.fault.rule), A.modes), allowChange: true }); A.go('klasa');
  };
  const reveal = () => { const r = R.host, f = R.cur.c.fault; if (R.cur.phase !== 'work') return; R.cur.phase = 'reveal'; keep(); r.closeRound(); r.patchState({ phase: 'reveal', fault: { rule: f.rule, mode: f.mode } }); r.showResults({ correct: f.rule + ':' + f.mode }); A.go('klasa'); };
  const count = () => R.host && R.host.round ? R.host.round.count : 0;
  const attach = (r, back) => {
    R.host = r; R.err = ''; R.cur = null; R.n = 0; const d = back && r.hostData; if (d && d.cur && d.cur.c) { R.cur = d.cur; R.n = d.n || 1; } panels();
    r.on('message', m => { if (m.type !== 'proba' || !R.cur || R.cur.phase !== 'work' || !m.data || m.data.n !== R.n) return m.reject('late'); let o = null; try { o = KS.packTrace(A.run(R.cur.c, m.data.q), A.keys); } catch (e) { /* zła prośba */ } if (o) m.reply(o); else m.reject('late'); });
    r.on('people vote round status', live); r.on('end', () => { if (R.host !== r) return; R.host = null; R.cur = null; drawBar(); if (r.status === 'replaced') toast('Pokój przejęła inna karta.|Another tab took over the room.'); if (A.here()) A.go('klasa'); }); drawBar();
  };
  const panels = () => { R.panel = h('div', { class: 'kr' }); R.list = h('div', { class: 'kr' }); KR.ui.host(R.panel, R.host, { lang: K.lang }); KR.ui.people(R.list, R.host, { lang: K.lang }); R.lang = K.lang; };
  const live = () => { drawBar(); const a = document.getElementById('kcount'); if (a) a.textContent = `${count()} / ${R.host ? R.host.online : 0}`; };
  const create = async () => { if (R.busy) return; R.busy = true; R.err = ''; A.go('klasa'); try { attach(await KR.create(cfg())); } catch (e) { R.err = errText(e); } R.busy = false; A.go('klasa'); };
  const wall = () => { const c = R.cur, pub = seen(); if (c.phase === 'work') A.open(pub, A.run(c.c, null), { ask: async q => A.run(c.c, q), brief: () => [h('h2', null, pub.title), h('p', null, pub.story), dim('Na telefonach jest to samo. Usterki nie widać tu przed odsłonięciem.|The phones show the same. The fault is not shown here before the reveal.')] }); else A.solved(pub, c.c.fault, { brief: () => [h('h2', null, 'Rozwiązanie|Solution')].concat(answer(c.c.fault, pub)) }); };
  const picker = next => { const list = A.cases(), mine = A.mine(); return h('section', { class: 'panel' }, h('h3', null, next ? 'Następny przypadek|Next case' : 'Wyślij klasie przypadek|Send the class a case'),
    h('div', { class: 'kform' }, h('label', null, h('span', null, 'Przypadek|Case'), h('select', { onchange: e => { R.sel = e.target.value; } }, h('option', { value: 'rnd', selected: R.sel === 'rnd' }, 'Losowy (niespodzianka)|Random (a surprise)'), mine ? h('option', { value: 'mine', selected: R.sel === 'mine' }, 'Mój, z formularza w panelu nauczyciela|Mine, from the form in the teacher panel') : null, list.map(x => h('option', { value: x.id, selected: R.sel === x.id }, x.name)))),
      btn('Wyślij na telefony|Send to the phones', () => { const x = list.find(y => y.id === R.sel); send(x ? x.c : R.sel === 'mine' && mine ? mine : A.random()); }, { class: 'go' })), dim('Uczniowie nie widzą tytułu ani numeru przypadku z listy, bo mogliby otworzyć go sami i sprawdzić odpowiedź.|Students do not see the title or number of a listed case, because they could open it themselves and check the answer.')); };
  const hostView = () => {
    if (R.lang !== K.lang) panels(); const c = R.cur, pub = c && seen();
    return [h('h2', { class: 'big1' }, 'Pokój klasowy|Class room'), h('div', { class: c ? 'cols' : 'kone' }, h('section', { class: 'panel' }, h('details', { open: !c || R.open, ontoggle: e => { if (R.cur) R.open = e.target.open; } }, h('summary', null, L('Kod pokoju: |Room code: ') + R.host.displayCode), R.panel), h('details', null, h('summary', null, 'Osoby w pokoju|People in the room'), R.list)),
      !c ? picker() : c.phase === 'work' ? h('section', { class: 'panel' }, h('h3', null, L('Runda |Round ') + R.n), h('p', null, pub.title), h('p', { class: 'kbig', id: 'kcount', role: 'status' }, `${count()} / ${R.host.online}`), dim('Tyle diagnoz już przyszło. Rozkład pokaże się dopiero po odsłonięciu.|Diagnoses received so far. The distribution appears only after the reveal.'), row(btn('Zakończ i odsłoń|Finish and reveal', reveal, { class: 'go' }), btn('Pokaż przypadek na rzutniku|Show the case on the projector', wall)))
        : h('section', { class: 'panel', role: 'status' }, h('h3', null, 'Co się zepsuło?|What was broken?'), answer(c.c.fault, pub), result(R.host.round && R.host.round.tally, c.c.fault, pub), row(btn('Pokaż przebieg z regułami|Show the run with the rules', wall)))), c && c.phase === 'reveal' ? picker(true) : null];
  };

  /* ---------- telefon ---------- */
  const enter = g => {
    history.replaceState(null, '', location.pathname + location.search); R.guest = g; R.form = null; R.pick = {}; R.msg = ''; let ph = '', sg = '';
    const upd = () => { if (R.guest !== g) return; const s = g.state, x = s ? s.phase + s.n : ''; drawBar(); if (x !== ph) { ph = x; R.pick = {}; document.body.classList.remove('kph'); const m = g.round && g.round.mine; if (m) take(m); show(); return; } const y = JSON.stringify([K.lang, g.round && [g.round.open, g.round.mine, g.round.result]]); if (y !== sg) { sg = y; A.refresh(); } };
    g.on('state me status round', upd); g.on('end', () => { if (R.guest !== g) return; R.guest = null; R.err = g.status === 'left' ? '' : errText(g.status); drawBar(); if (g.status === 'left') A.home(); else A.go('klasa'); }); ph = '?'; upd();
  };
  const take = m => { const [r, k] = String(Array.isArray(m) ? m[0] : m).split(':'); R.pick = { r, m: k }; };
  const show = () => { open_(); phone(); };
  const open_ = () => {
    const g = R.guest, s = g.state; if (!s || !s.pub || (s.phase !== 'work' && s.phase !== 'reveal')) return A.go('klasa'); const pub = A.clean(s.pub); if (!pub) return A.go('klasa');
    if (s.phase === 'reveal' && s.fault && A.modes[s.fault.mode] && A.known(s.fault.rule)) return A.solved(pub, { rule: s.fault.rule, mode: s.fault.mode }, { brief: () => after(pub, s.fault) });
    const tr = KS.unpackTrace(s.tr, A.keys); if (!tr) { R.err = L('Ten telefon ma inną wersję aplikacji. Odśwież stronę.|This phone has another version of the app. Refresh the page.'); return A.go('klasa'); }
    A.open(pub, tr, { brief: () => diag(pub), ask: async q => { let o; try { o = await g.send('proba', { n: s.n, q }); } catch (e) { throw new Error(e && e.detail === 'late' ? L('Ta runda już się skończyła.|This round is already over.') : errText(e)); } const t = KS.unpackTrace(o, A.keys); if (!t) throw new Error(errText('version')); return t; } });
  };
  const diag = pub => {
    const g = R.guest, r = g && g.round, mine = r && r.mine && String(Array.isArray(r.mine) ? r.mine[0] : r.mine), open = r && r.open, groups = {}; pub.rules.forEach(id => { const n = A.group(id, pub); (groups[n] = groups[n] || []).push(id); });
    const go = btn(mine ? 'Zmień diagnozę|Change the diagnosis' : 'Wyślij diagnozę|Send the diagnosis', async () => { try { await g.vote(R.pick.r + ':' + R.pick.m); toast('Diagnoza wysłana.|Diagnosis sent.'); } catch (e) { toast(errText(e)); } }, { class: 'go' }), upd = () => { go.disabled = !open || !R.pick.r || !R.pick.m || R.pick.r + ':' + R.pick.m === mine; }; upd();
    return [h('h2', null, pub.title), h('p', null, pub.story), h('div', { class: 'kform' }, h('label', null, h('span', null, 'Która reguła się zepsuła?|Which rule is broken?'), h('select', { onchange: e => { R.pick.r = e.target.value; upd(); } }, h('option', { value: '' }, '–'), Object.keys(groups).map(n => h('optgroup', { label: L(n) }, groups[n].map(id => h('option', { value: id, selected: R.pick.r === id }, A.ruleName(id, pub))))))), h('label', null, h('span', null, 'Co jest z nią nie tak?|What is wrong with it?'), h('select', { onchange: e => { R.pick.m = e.target.value; upd(); } }, h('option', { value: '' }, '–'), Object.keys(A.modes).map(m => h('option', { value: m, selected: R.pick.m === m }, A.modes[m])))), go),
      h('p', { class: 'dim', role: 'status' }, !open ? 'Zbieranie odpowiedzi jest zamknięte.|Answers are closed.' : mine ? [L('Wysłano: |Sent: '), L(A.ruleName(mine.split(':')[0], pub)), ' – ', L(A.modes[mine.split(':')[1]]), L('. Do odsłonięcia możesz zmienić zdanie.|. You can change your mind until the reveal.')] : 'Najpierw zbadaj wykresy. Szybkość nie ma znaczenia.|Examine the charts first. Speed does not matter.')];
  };
  const after = (pub, f) => { const g = R.guest, r = g && g.round, m = r && r.mine && String(Array.isArray(r.mine) ? r.mine[0] : r.mine), res = r && r.result, ok = f.rule + ':' + f.mode; return [h('h2', null, !m ? 'Rozwiązanie|Solution' : m === ok ? 'Trafna diagnoza!|Correct diagnosis!' : m.split(':')[0] === f.rule ? 'Dobra reguła, inny rodzaj usterki|Right rule, different kind of fault' : 'Tym razem to inna reguła|This time it was another rule')].concat(answer(f, pub), m && m !== ok ? h('p', { class: 'dim' }, [L('Twoja diagnoza: |Your diagnosis: '), L(A.ruleName(m.split(':')[0], pub)), ' – ', L(A.modes[m.split(':')[1]])]) : null, res && res.tally ? h('details', null, h('summary', null, 'Odpowiedzi klasy|The class’s answers'), result(res.tally, f, pub)) : null, dim('W pozostałych częściach widać teraz wszystkie hormony i działanie reguł.|The other parts now show all the hormones and how the rules work.')).filter(Boolean); };

  /* ---------- pasek pokoju ---------- */
  const drawBar = () => {
    phone();
    const r = R.host, g = R.guest; bar.hidden = !r && !g; if (bar.hidden) { bar.replaceChildren(); return; } const lost = (r || g).status === 'reconnecting', key = JSON.stringify([!!r, K.lang, lost, r ? [r.displayCode, r.online, count(), R.cur && R.cur.phase] : [g.me && g.me.nick]]); if (bar._k === key) return; bar._k = key;
    bar.replaceChildren(...(r ? [h('span', null, L('Pokój |Room '), h('b', null, r.displayCode)), h('span', null, L('osoby: |people: ') + r.online), R.cur && R.cur.phase === 'work' ? h('span', null, L('diagnozy: |diagnoses: ') + count()) : null] : [h('span', null, g.me ? g.me.nick : '')]).concat(lost ? h('b', { class: 'kerr', role: 'status' }, 'Łączę ponownie…|Reconnecting…') : null, h('span', { class: 'sp' }), r ? btn('Ekran klasy|Class screen', () => A.go('klasa')) : [btn('Do przypadku|To the case', show, { class: 'kgo' }), btn('Wyjdź|Leave', e => { const b = e.currentTarget; if (b.dataset.sure) g.leave(); else { b.dataset.sure = 1; b.textContent = L('Na pewno wyjść?|Really leave?'); } })]).flat().filter(Boolean));
  };

  /* ---------- ekran wejścia ---------- */
  const joinBox = () => { if (!R.form || R.formLang !== K.lang) { R.form = h('div', { class: 'kr' }); R.formLang = K.lang; const link = !!KR.parseJoin(location.hash), f = KR.ui.join(R.form, cfg(), { lang: K.lang, nick: false, focus: link, onJoin: enter }); if (link && f && f.submit) setTimeout(f.submit, 0); } return R.form; };
  R.view = () => {
    bar._k = ''; drawBar(); if (R.host) return A.page(...hostView().filter(Boolean)); const err = R.err ? h('p', { class: 'kerr', role: 'alert' }, R.err) : null;
    if (R.guest) return A.page(h('h2', { class: 'big1' }, 'Jesteś w pokoju|You are in the room'), err, h('p', { class: 'lead' }, 'Zaraz przyjdzie przypadek do zbadania.|A case to examine will arrive soon.'));
    const join = h('section', { class: 'panel' }, h('h3', null, 'Mam kod od nauczyciela|I have a code from my teacher'), joinBox()), host = h('section', { class: 'panel' }, h('h3', null, 'Prowadzę lekcję|I am teaching'), h('p', null, 'Klasa bada ten sam przypadek na telefonach i wysyła diagnozy. Jedna osoba albo jedna drużyna na telefon. Odpowiedzi pokażą się razem, gdy je odsłonisz.|The class examines the same case on phones and sends diagnoses. One person or one team per phone. The answers appear together when you reveal them.'), row(btn(R.busy ? 'Łączę…|Connecting…' : 'Załóż pokój|Open a room', create, { class: 'go', disabled: !!R.busy })), dim('Bez kont i nazwisk: pseudonimy są losowane. Potrzebny jest internet i ta otwarta karta. Pośredniczą publiczne serwery: widzą adresy IP, ale nie treść. Szkolny filtr może je blokować.|No accounts or names: nicknames are random. You need the internet and this tab kept open. Public relay servers see IP addresses but not the content. A school filter may block them.'));
    A.page(h('h2', { class: 'big1' }, 'Pokój klasowy|Class room'), err, h('div', { class: 'cols' }, KR.parseJoin(location.hash) ? join : [host, join]));
  };
  R.relang = () => { bar._k = ''; drawBar(); };
  /* wejście z linku albo QR; #k= to zwykły link aplikacji */
  R.route = () => { if (/^#k=/.test(location.hash) || !KR.parseJoin(location.hash)) return false; if (R.host || R.guest) return false; R.form = null; A.go('klasa'); return true; };
  R.start = async () => { if (KR.parseJoin(location.hash) && !/^#k=/.test(location.hash)) return; try { const r = await KR.resumeHost(cfg()); if (r) { attach(r, true); return A.go('klasa'); } const g = await KR.resumeJoin(cfg()); if (g) enter(g); } catch (e) { R.err = errText(e); A.go('klasa'); } };
  R.test = { send, reveal, enter };
  return R;
};
})(typeof window !== 'undefined' ? window : globalThis);
