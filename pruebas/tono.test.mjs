import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resumir, leerCSV, leerPremios, idLista } from '../recolector/listas.mjs';
const de = async (f, n) => new Function(await readFile(new URL('../docs/' + f, import.meta.url), 'utf8') + ';return ' + n)();
const T = await de('tono.js', 'Tono'), R = await de('rueda.js', 'Rueda');
const HZ = 11025, tocar = acordes => { const d = new Float32Array(HZ * 2 * acordes.length); let s = 7; acordes.forEach((ac, j) => { for (let i = 0; i < HZ * 2; i++) { let v = 0; for (const n of ac) for (let h = 1; h < 5; h++) v += Math.sin(2 * Math.PI * 440 * 2 ** ((n - 69) / 12) * h * i / HZ) / h; s = s * 16807 % 2147483647; d[j * HZ * 2 + i] = v * .1 + (s / 2147483647 - .5) * .15 } }); return d };
test('la tonalidad detectada es la real o una que se mezcla con ella, en las 24', () => {
  let justas = 0;
  for (let k = 0; k < 12; k++) {
    const M = r => [r, r + 4, r + 7], m = r => [r, r + 3, r + 7], b = 48 + k;
    const si = (r, e) => { assert.ok(R.combina(e).includes(r.c), r.c + ' por ' + e); justas += r.c === e };
    si(T.deMuestras(tocar([M(b), M(b + 5), M(b + 7), M(b)]), HZ), ((k * 7 + 7) % 12 + 1) + 'B');
    si(T.deMuestras(tocar([m(b), m(b + 5), M(b + 7), m(b)]), HZ), ((k * 7 + 4) % 12 + 1) + 'A');
  }
  assert.ok(justas >= 18, 'exactas: ' + justas);
});
test('la rueda da la vuelta', () => { assert.deepEqual(R.combina('12A'), ['12A', '11A', '1A', '12B']); assert.deepEqual(R.combina('1B'), ['1B', '12B', '2B', '1A']); assert.deepEqual(R.combina('13A'), []) });
test('tops por año: junta semanas, corta el año a fines de noviembre y saca lo navideño', () => {
  const f = leerCSV('chart_week,current_week,title,performer,last_week,peak_pos,wks_on_chart,wks_at_no1\n2025-11-15,1,"A, uno",X Featuring Y,1,1,2,NA\n2025-11-22,1,Dos,Z,NA,1,1,NA\n2025-11-22,2,"A, uno",X,1,1,3,NA\n2025-12-06,1,Jingle Bell Rock,W,1,1,9,NA\n');
  const r = resumir(f, { hoy: '2026-01-02' });
  assert.deepEqual(r.anios, { 2025: [['A, uno', 'X Featuring Y']], 2026: [['Dos', 'Z'], ['A, uno', 'X']] }); assert.equal(r.dia, '2025-12-06'); assert.equal(r.semana.length, 1);
  assert.throws(() => resumir([], { hoy: '2026-01-02' }));
});
test('premios: ganador primero, y sin ganador si falta la entrega', async () => {
  const p = leerPremios(await readFile(new URL('../datos/premios.txt', import.meta.url), 'utf8')); assert.equal(p.length, 6);
  for (const c of p) for (const [y, l] of Object.entries(c.anios)) { assert.ok(l.length >= 4 && l.every(x => x[0] && x[1]), c.nc + y); assert.equal(l.filter(x => x[2]).length, y === '2027' ? 0 : 1) }
  assert.equal(idLista('Old Town Road', 'Lil Nas X Featuring Billy Ray Cyrus'), 'old town road|lil nas x');
});
