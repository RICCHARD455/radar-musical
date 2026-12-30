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
test('por tonalidad: tipos de pase y golpe de energía', () => {
  const base = f('Base', 'A', '8A', 100), r = M.porTono(base, ['8A', '9A', '7A', '8B', '10A', '3A', '1A', '12B'].map(c => f('T' + c, 'Art' + c, c, 100)));
  assert.deepEqual(Object.fromEntries(r.map(x => [x.f.c, x.tipo])), { '8A': 'larga', '9A': 'larga', '7A': 'larga', '8B': 'animo', '10A': 'golpe', '3A': 'golpe' });
  assert.ok(M.porTono(base, r.map(x => x.f), { tipo: 'golpe' }).every(x => x.tipo === 'golpe')); assert.match(r.find(x => x.f.c === '3A').por[0], /semitono/);
});
test('a igual tonalidad y tempo, primero lo del mismo mundo', () => {
  const g = (t, g) => f(t, t, '8A', 100, { g }), r = M.mashups(g('Base', 'Cuarteto'), [g('Uno', 'Country'), g('Dos', 'Cumbia'), g('Tres', 'Cuarteto')]); assert.deepEqual(r.map(x => x.f.ti), ['Tres', 'Dos', 'Uno']);
});
test('por palabra clave: título, letra y sinónimos, con o sin tonalidad', () => {
  const b = f('Noche', 'A', '8A', 100, { w: ['fuego'] }), P = [f('Tonight', 'B', '8A', 100), f('Otra', 'C', '9A', 101, { w: ['fuego'] }), f('Noche larga', 'D', '2B', 140), f('Nada', 'E', '8A', 100)];
  assert.deepEqual(M.porClave(b, P).map(x => x.f.ti).sort(), ['Otra', 'Tonight']); assert.equal(M.porClave(b, P, { armonica: false }).length, 3);
});
test('frases en común, con el minuto de cada una', () => {
  const A = M.lineas({ syncedLyrics: '[00:10.00] zapallo verde\n[01:05.50] Hoy cruzo el puente rojo\n[02:41.00] cruzo el puente rojo\n[02:50.00]' }), B = M.lineas({ syncedLyrics: '[00:38.20] y cruzo el puente rojo otra vez\n[01:00.00] oh oh oh' });
  const r = M.frases(A, B); assert.equal(r.length, 1); assert.deepEqual([r[0].txt, r[0].a, r[0].b], ['cruzo el puente rojo', 161, 38.2]);
  assert.equal(M.frases(M.lineas({ plainLyrics: 'oh oh la la\nque no' }), M.lineas({ plainLyrics: 'oh oh la la\nque no' })).length, 0); assert.equal(M.frases(M.lineas({ plainLyrics: 'mesa azul' }), M.lineas({ plainLyrics: 'la mesa azul' }))[0].a, null); assert.deepEqual(M.lineas(null), []);
});
test('una palabra arma la mezcla en orden, y cada pase tiene su tipo', () => {
  const P = Array.from({ length: 30 }, (_, i) => f(`Noche ${'abcdefghijklmnopqrstuvwxyzABCD'[i]}${i}`, 'Z' + i, (i % 12 + 1) + 'A', 96 + i % 6)); P.push(f('Sin medir noche', 'Q', '', 0), f('Otra cosa', 'R', '8A', 98));
  const l = M.mezclaPalabra('noche', P, { cuantas: 8, azar: () => .5 }); assert.equal(l.length, 8); assert.ok(l.every(x => x.suave && /noche/i.test(x.f.ti) && x.donde[0] === 'en el título')); assert.deepEqual(M.mezclaPalabra('zzz', P), []);
  const t = (c, b) => M.tipoPase(f('A', 'A', '8A', 100), f('B', 'B', c, b)); assert.equal(t('9A', 101).tipo, 'larga'); assert.equal(t('10A', 100).tipo, 'corte'); assert.equal(t('1A', 100).semi, 1); assert.equal(t('8A', 128).tipo, 'corte');
});
