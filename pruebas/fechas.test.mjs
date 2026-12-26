import test from 'node:test';
import assert from 'node:assert/strict';
import { primera, corregir, verificar } from '../recolector/fechas.mjs';
import { procesar } from '../recolector/procesar.mjs';
const g = (title, f, ...a) => ({ title, 'first-release-date': f, 'artist-credit': a.map(name => ({ name })) });
test('toma la primera edición del mismo título y artista', () => {
  const l = [g('Limbo', '2013-02-16', 'Daddy Yankee'), g('Limbo', '2012', 'Daddy Yankee'), g('Limbo', '2012-10-19', 'Daddy Yankee'), g('Limbo (remix)', '2001', 'Daddy Yankee'), g('Limbo', '1999', 'Otro'), g('Limbo', undefined, 'Daddy Yankee')];
  assert.equal(primera(l, 'Limbo', 'Daddy Yankee & Otro'), '2012-10-19'); assert.equal(primera(l, 'Nada', 'Daddy Yankee'), null);
  assert.equal(primera([g('Billie Jean', '1983-01-02', 'Michael Jackson')], 'Billie Jean (Single Version)', 'Michael Jackson'), '1983-01-02');
  assert.equal(primera([g('X', '2030', 'A')], 'X', 'A', '2026-12-26'), null);
});
test('cuándo se cambia la fecha', () => { assert.deepEqual([['2005', '2012-10-19'], ['2005', '2012-10-19', '2012-11-06'], ['1978', '1990', '1978-05-01'], ['1966', '1960'], ['2025-09-19', '2020-08-07'], ['2016-09-16', '2019-01-01'], ['2020-05-01', '2020-01-02'], ['2005', null]].map(x => corregir(...x)), [null, '2012-10-19', null, '1960', '2020-08-07', null, null, null]) });
test('verifica una vez, y lo verificado manda en la corrida siguiente', async () => {
  const fechas = {}, t = { id: 'limbo|daddy yankee', t: 'Limbo', a: 'Daddy Yankee', f: '2005', rt: 9e8, s: [] }, u = { id: 'z|a', t: 'Z', a: 'A', f: '2001', rt: 5, s: [] }, o = { temas: [t, u], fechas, dia: '2026-12-26', pausa: 0, desempatar: async () => '2012-11-06', buscar: async q => /Limbo/.test(q) ? [g('Limbo', '2012-10-19', 'Daddy Yankee')] : [] };
  assert.deepEqual(await verificar(o), { miradas: 2, cambiadas: 1, faltan: 0 }); assert.equal(t.f, '2012-10-19'); assert.equal((await verificar(o)).miradas, 0);
  const r = procesar({ config: { aniosDeLanzamientos: 30, aniosParaSerClasico: 10 }, artistas: [], dia: '2026-12-27', senales: [], fechas, lanzamientos: [{ titulo: 'Limbo', artista: 'Daddy Yankee', fecha: '2005-01-01', tipo: 'tema', fuente: 'iTunes', cat: 1 }] });
  assert.equal(r.temas[0].f, '2012-10-19');
});

test('un dúo o una banda con coma en el nombre es un solo artista', () => {
  const c = (n, j = '') => ({ name: n, joinphrase: j }), g = (title, d, cr) => ({ title, 'first-release-date': d, 'artist-credit': cr });
  assert.equal(primera([g("Let's Groove", '1981-09-30', [c('Earth, Wind & Fire')]), g("Let's Groove", '1970', [c('Otra banda')])], "Let's Groove", 'Earth, Wind & Fire'), '1981-09-30');
  assert.equal(primera([g('Os Anjos Cantam', '2015-03-16', [c('Jorge e Mateus')])], 'Os Anjos Cantam', 'Jorge & Mateus'), '2015-03-16');
  assert.equal(primera([g('Tu', '2010', [c('Wisin', ' & '), c('Yandel')])], 'Tu', 'Wisin & Yandel'), '2010');
});

test('una fecha completa pero equivocada también se corrige si las referencias acompañan', () => {
  assert.equal(corregir('2005-09-15', '2023-06-23', null, ['2023-08-26']), '2023-06-23');
  assert.equal(corregir('2013-03-22', '2014-09-09', null, []), null);
  assert.equal(corregir('2008-08-30', '2009-01-01', null, ['2016-02-06']), null); // llegó tarde al ranking: no prueba nada
});

test('un año suelto de MusicBrainz no desmiente una fecha completa', () => {
  assert.equal(corregir('2003-09-23', '2001', null, ['2005-02-12']), null); // demo de Mr. Brightside
  assert.equal(corregir('2012-10-08', '2013-01-01', null, ['2014-03-29']), null);
  assert.equal(corregir('2017-08-25', '2016-06-06'), '2016-06-06');
});
