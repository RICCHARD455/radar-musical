import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { procesar, generoDeTexto } from '../recolector/procesar.mjs';
import { reedicion, clave } from '../recolector/util.mjs';
const B = new Function(await readFile(new URL('../docs/buscar.js', import.meta.url), 'utf8') + ';return Buscador')();
test('lo que la gente escribe cae en un género de la lista', () => {
  for (const [x, g] of [['reggaeton', 'Reggaetón y urbano'], ['Reguetón', 'Reggaetón y urbano'], ['regaeton', 'Reggaetón y urbano'], ['trap', 'Trap y rap'], ['rap', 'Trap y rap'], ['hip-hop', 'Trap y rap'], ['rkt', 'RKT y turreo'], ['cumbia villera', 'Cumbia'], ['cuartetos', 'Cuarteto'], ['folclore', 'Folklore'], ['rock argentino', 'Rock nacional'], ['salsa', 'Salsa y tropical'], ['R&B', 'R&B y soul'], ['disco', 'Funk y disco'], ['reggae', 'Reggae y dancehall'], ['tecno', 'Techno'], ['kpop', 'K-pop'], ['jazz', 'Jazz'], ['tech house', 'Tech house'], ['Afrobeat y africana', 'Afrobeat y africana'], ['cuartteo', 'Cuarteto']]) assert.equal(B.canonico(x, true), g, x);
  assert.deepEqual(B.interpretar('cumbia 2005'), { g: 'Cumbia', an: '2005' }); assert.deepEqual(B.interpretar('cuarteto del 2010'), { g: 'Cuarteto', an: '2010' });
  for (const x of ['La Mona Jimenez', 'cuarteto de nos', 'Rodrigo', 'Luck Ra', 'Karina', 'Queen']) assert.equal(B.interpretar(x, true), null, x);
});
test('una reedición no cuenta como del año en que se reeditó', () => {
  assert.equal(reedicion({ t: 'Barro Tal Vez (Remasterizado 2025)', f: '2025-05-30' }), true); assert.equal(reedicion({ t: 'Every Breath You Take (Remastered 2003)', f: '1983-01-06' }), false);
  assert.equal(reedicion({ t: 'Cuando el amor termina', f: '2025-04-14' }, 1996), true); assert.equal(reedicion({ t: 'Grandes Éxitos', f: '2026-08-20', tipo: 'disco' }), true);
  assert.equal(reedicion({ t: '1989', f: '2014-10-27', tipo: 'disco' }), false); assert.equal(reedicion({ t: 'Él anda diciendo', f: '2026-12-18' }), false);
  assert.equal(clave('Fuji (Remasterizado 2020)', 'X'), clave('Fuji', 'X'));
});
test('géneros de iTunes que quedaban mal', () => {
  for (const [x, g] of [['Pop indio', 'Árabe, India y Turquía'], ['Bandas sonoras', 'Bandas sonoras'], ['Afro-house', 'Afro house'], ['Blues eléctricos', 'Blues'], ['Urban cowboy', 'Otros'], ['Tamil', 'Árabe, India y Turquía'], ['Rock indie', 'Indie y alternativo'], ['Hip hop coreano', 'K-pop'], ['Urbano latino', 'Reggaetón y urbano']]) assert.equal(generoDeTexto(x), g, x);
});
const base = { config: { aniosDeLanzamientos: 30, aniosParaSerClasico: 10 }, dia: '2026-12-28', senales: [] }, L = (titulo, artista, genero, fecha = '2020-02-02') => ({ titulo, artista, genero, fecha, tipo: 'tema', fuente: 'iTunes', cat: 1 });
test('dos artistas con el mismo nombre no se mezclan, y un invitado no cambia el género', () => {
  const artistas = [{ nombre: 'Massacre', genero: 'Rock nacional', zona: 'ar' }, { nombre: 'Luck Ra', genero: 'Cuarteto', zona: 'cba' }];
  const r = procesar({ ...base, artistas, lanzamientos: [...Array.from({ length: 8 }, (_, i) => L('M' + i, 'Massacre', 'Metal')), L('Tanto Amor', 'Massacre', 'Alternativa y rock en español'), L('X', 'Otra & Luck Ra', 'Hip-Hop/Rap'), L('Y', 'Otra & Luck Ra', 'Música latina'), L('Z', 'Luck Ra', 'Pop en español')] }).temas, g = t => r.find(x => x.t === t);
  assert.equal(g('M1').g, 'Metal'); assert.equal(g('M1').na, undefined); assert.equal(g('Tanto Amor').g, 'Rock nacional'); assert.equal(g('X').g, 'Trap y rap'); assert.equal(g('Y').g, 'Cuarteto'); assert.equal(g('Z').g, 'Cuarteto');
});
test('la reedición queda marcada hasta que se verifica', () => {
  const x = { ...base, artistas: [], hasta: { gilda: 1996 }, lanzamientos: [L('Fuiste', 'Gilda', 'Pop en español', '2015-01-01'), L('Fuiste', 'Gilda', '', '2015-03-04')] };
  assert.equal(procesar(x).temas[0].fs, 1); const v = procesar({ ...x, fechas: { 'fuiste|gilda': { fecha: '1993-05-01', mb: '2026-12-28' } } }).temas[0]; assert.equal(v.fs, undefined); assert.equal(v.f, '1993-05-01');
});
