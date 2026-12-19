// Verifica locale (non in CI) di cip/snapshot.js e cip/actions.js con jsdom.
// Uso: NODE_PATH=<dir con jsdom> node jstest/run.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { JSDOM } = require('jsdom');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src/main/assets/cip', f), 'utf8').trim();
const compose = (asset, args) => '(' + asset + ')(' + JSON.stringify(args) + ')';

function load() {
  const dom = new JSDOM(fs.readFileSync(path.join(__dirname, 'testpage.html'), 'utf8'), { runScripts: 'outside-only', url: 'https://example.test/', pretendToBeVisual: true });
  const w = dom.window;
  // jsdom non fa layout: si assegna a ogni elemento un rettangolo deterministico in base all'ordine nel documento.
  w.Element.prototype.getBoundingClientRect = function () {
    const all = Array.from(w.document.querySelectorAll('*'));
    const i = all.indexOf(this);
    return { left: 10, top: 20 * i, right: 110, bottom: 20 * i + 18, width: 100, height: 18 };
  };
  w.devicePixelRatio = 2;
  w.Element.prototype.scrollIntoView = function () {}; // jsdom non lo implementa
  return w;
}
const snap = (w, id, maxNodes = 1500) => JSON.parse(w.eval(compose(read('snapshot.js'), { snapshotId: id, maxNodes })));
const act = (w, id, o) => JSON.parse(w.eval(compose(read('actions.js'), Object.assign({ snapshotId: id }, o))));

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok -', name); };

test('observe: ruoli, label, bounds, flag', () => {
  const w = load();
  const s = snap(w, 's1');
  const byLabel = (l) => s.root.c.find((x) => x.l === l);
  assert.strictEqual(byLabel('Titolo').role, 'heading');
  assert.strictEqual(byLabel('Vai avanti').role, 'link');
  assert.strictEqual(byLabel('Acquista').role, 'button');
  assert.strictEqual(byLabel('Cerca').role, 'textbox');
  assert.strictEqual(byLabel('Accetto').role, 'checkbox');
  assert.strictEqual(byLabel('Note').role, 'textbox');
  assert.ok(!s.root.c.some((x) => x.l === 'Nascosto'), 'elementi nascosti esclusi');
  const btn = byLabel('Acquista');
  assert.deepStrictEqual(btn.b.map((v) => v % 2), [0, 0, 0, 0]);
  assert.strictEqual(btn.b[0], 20); // 10 css px * dpr 2
  assert.ok(btn.f.includes('CLICKABLE'));
  const pw = s.root.c.find((x) => x.f.includes('PASSWORD'));
  assert.ok(pw && pw.v === null, 'la password non esce dalla pagina');
  assert.ok(!JSON.stringify(s).includes('segreto123'));
  assert.strictEqual(s.truncated, false);
});

test('ref stabili tra due osservazioni senza cambi del DOM', () => {
  const w = load();
  const a = snap(w, 's1'), b = snap(w, 's2');
  assert.deepStrictEqual(a.root.c.map((x) => x.r), b.root.c.map((x) => x.r));
});

test('oltre maxNodes: truncated, nessun crash', () => {
  const w = load();
  const s = snap(w, 's1', 3);
  assert.strictEqual(s.root.c.length, 3);
  assert.strictEqual(s.truncated, true);
});

test('SetText scatena input e change e il valore resta', () => {
  const w = load();
  const s = snap(w, 's1');
  const q = s.root.c.find((x) => x.l === 'Cerca');
  const el = w.document.getElementById('q');
  const events = [];
  // Simula il value tracker di React: se si imposta .value direttamente l'evento input verrebbe ignorato.
  let tracked = '';
  el.addEventListener('input', () => { events.push('input'); tracked = el.value; });
  el.addEventListener('change', () => events.push('change'));
  const r = act(w, 's1', { op: 'setText', ref: q.r, text: 'ciao', clear: true, submit: false });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(events, ['input', 'change']);
  assert.strictEqual(tracked, 'ciao');
  assert.strictEqual(el.value, 'ciao');
});

test('SetText con submit invia il form', () => {
  const w = load();
  w.document.body.innerHTML = '<form id="f"><input id="q" type="text"></form>';
  const s = snap(w, 's1');
  let submitted = false;
  w.document.getElementById('f').addEventListener('submit', (e) => { e.preventDefault(); submitted = true; });
  w.HTMLFormElement.prototype.requestSubmit = function () { this.dispatchEvent(new w.Event('submit', { cancelable: true })); };
  assert.strictEqual(act(w, 's1', { op: 'setText', ref: s.root.c[0].r, text: 'x', clear: true, submit: true }).ok, true);
  assert.ok(submitted);
});

test('tap: click sul bottone', () => {
  const w = load();
  const s = snap(w, 's1');
  let clicked = 0;
  w.document.getElementById('buy').addEventListener('click', () => clicked++);
  const r = act(w, 's1', { op: 'tap', ref: s.root.c.find((x) => x.l === 'Acquista').r });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(clicked, 1);
});

test('snapshot superato → stale; ref ignoto → ref_not_found', () => {
  const w = load();
  const s = snap(w, 's1');
  snap(w, 's2');
  assert.deepStrictEqual(act(w, 's1', { op: 'tap', ref: s.root.c[0].r }), { ok: false, error: 'stale' });
  assert.strictEqual(act(w, 's2', { op: 'tap', ref: 'e9999' }).error, 'ref_not_found');
});

test('elemento rimosso dal DOM → ref_not_found', () => {
  const w = load();
  const s = snap(w, 's1');
  const ref = s.root.c.find((x) => x.l === 'Acquista').r;
  w.document.getElementById('buy').remove();
  assert.strictEqual(act(w, 's1', { op: 'tap', ref }).error, 'ref_not_found');
});

test('window.__cip non sostituibile dalla pagina', () => {
  const w = load();
  snap(w, 's1');
  assert.throws(() => w.eval("'use strict'; window.__cip = {}"));
});

test('tentativo di iniezione: il testo resta dato', () => {
  const w = load();
  const s = snap(w, 's1');
  w.globalThis.pwned = false;
  const evil = "'); window.pwned = true; ('\u2028</script>";
  const q = s.root.c.find((x) => x.l === 'Cerca');
  const r = JSON.parse(w.eval(compose(read('actions.js'), { snapshotId: 's1', op: 'setText', ref: q.r, text: evil, clear: true, submit: false })));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(w.pwned, false);
  assert.strictEqual(w.document.getElementById('q').value, evil);
});

console.log(n + ' test JS ok');
