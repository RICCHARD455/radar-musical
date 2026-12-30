import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { palabrasDeLetra } from '../recolector/analisis.mjs';
const M = new Function(await readFile(new URL('../docs/mezclar.js', import.meta.url), 'utf8') + ';return Mezclar')();
const f = (ti, ar, c, b, x = {}) => ({ k: ti + ar, ti, ar, c, b, n: 4, p: 3, h: M.deTitulo(ti), ...x });
test('armonía: lo que combina va directo, y si no, un semitono lo acomoda', () => {
  assert.equal(M.armonia('8A', '9A').semi, 0); assert.equal(M.armonia('12A', '1A').semi, 0); assert.equal(M.armonia('8A', '8B').semi, 0);
  const x = M.armonia('8A', '1A'); assert.equal(x.semi, 1); assert.match(x.txt, /subila.*8A/); assert.equal(M.armonia('8A', '3A').semi, -1); assert.equal(M.armonia('8A', '11A'), null); assert.equal(M.armonia('8A', ''), null);
});
test('tempo: cuánto acelerar, y el doble o la mitad', () => {
  assert.ok(Math.abs(M.tempo(100, 98).x - 2 / 98) < 1e-9); assert.equal(M.tempo(140, 70).k, 2); assert.equal(M.tempo(75, 150).k, .5); assert.equal(M.tempo(0, 90), null);
});
test('mashups: solo lo que se mezcla, sin la misma canción ni repetidas', () => {
  const base = f('Noche loca', 'A', '8A', 100), r = M.mashups(base, [base, f('Noche loca (Remix)', 'B', '8A', 100), f('Otra noche', 'C', '8A', 101), f('Otra noche (Live)', 'C', '8A', 101), f('Lejos', 'D', '8A', 120), f('Desafina', 'E', '11A', 100), f('Vecina', 'F', '9A', 104), f('Sin dato', 'G', '', 100)]);
  assert.deepEqual(r.map(x => x.f.ti), ['Otra noche', 'Vecina']); assert.ok(r[0].por.some(x => x.includes('noche'))); assert.ok(r.every(x => x.p <= 100));
});
test('historia: respeta el orden de las escenas, no repite y prefiere pases suaves', () => {
  const pool = []; for (const h of M.TEMAS) for (let i = 0; i < 40; i++) pool.push(f(`${h} ${i}`, 'Art' + h + i, (i % 12 + 1) + 'A', 95 + i % 8, { h: [h] }));
  const l = M.historia(pool, { arco: 'amor', cuantas: 12, azar: () => .5 }); assert.equal(l.length, 12); assert.equal(new Set(l.map(x => x.f.k)).size, 12);
  assert.deepEqual([...new Set(l.map(x => x.h))], M.ARCOS.amor[1].map(x => x[1])); assert.ok(l.every(x => x.suave));
  const b = f('Mi tema', 'Yo', '5A', 98), c = M.historia(pool, { arco: 'Calle', cuantas: 5, base: b }); assert.equal(c[0].f, b); assert.equal(c.length, 6); assert.ok(c.slice(1).every(x => x.f.h[0] === 'Calle')); assert.deepEqual(M.historia([], { arco: 'amor' }), []);
});
test('palabra clave: título, letra y otros idiomas', () => {
  const r = M.porPalabra('noche', [f('Tonight', 'A', '', 0), f('Anoche', 'B', '', 0), f('La noche', 'C', '', 0), f('Nada', 'D', '', 0, { w: ['noche'] }), f('Sol', 'E', '', 0)]);
  assert.deepEqual(r.map(x => x.f.ti), ['La noche', 'Nada', 'Tonight', 'Anoche']); assert.equal(M.porPalabra(' , ', []).length, 0);
});
test('búsqueda: palabras sueltas, año, BPM, tonalidad, género y errores de tipeo', () => {
  const G = x => ({ cumbia: 'Cumbia' })[x] || null, si = (q, t, a) => M.puntaje(M.leer(q, G), M.texto({ t, a })) > 0;
  assert.ok(si('bunny dtmf', 'DtMF', 'Bad Bunny')); assert.ok(si('badbunny', 'DtMF', 'Bad Bunny')); assert.ok(!si('dua', 'Hola', 'Eduardo')); assert.ok(si('corazon', 'Corazón', 'X'));
  const pu = (q, t, a) => M.puntaje(M.leer(q, G), M.texto({ t, a })); assert.ok(pu('luck ra', 'La Morocha', 'Luck Ra & BM') > pu('luck ra', 'Lucky', 'Radiohead') + 40); assert.ok(pu('bunny dtmf', 'DtMF', 'Bad Bunny') > 90);
  let q = M.leer('cumbia de los 90', G); assert.deepEqual(q.an, [1990, 1999]); assert.equal(q.g, 'Cumbia'); q = M.leer('feid 8a 120 bpm', G); assert.equal(q.cam, '8A'); assert.deepEqual(q.bpm, [118, 122]); assert.deepEqual(q.pal, ['feid']);
  q = M.leer('cumbia 2005 gilda', G); assert.deepEqual([q.an, q.g, q.resto], [[2005, 2005], 'Cumbia', ['gilda']]); assert.deepEqual(M.leer('1979', G).pal, ['1979']); assert.deepEqual(M.leer('100-110 bpm').bpm, [100, 110]);
  const c = M.corrector([' rodrigo ', ' bizarrap ', ' la konga ']); assert.equal(c('rodirgo'), 'rodrigo'); assert.equal(c('bizarap'), 'bizarrap'); assert.equal(c('rodri'), 'rodri');
});
test('de la letra quedan solo palabras sueltas repetidas, sin el orden', () => {
  const p = palabrasDeLetra('Zorro noche zorro que que noche unica luna luna'); assert.deepEqual(p, ['luna', 'noche', 'zorro']); assert.ok(palabrasDeLetra(Array.from({ length: 40 }, (_, i) => ('pal' + String.fromCharCode(97 + i % 26) + 'x ').repeat(2)).join('')).length <= 12);
});
