import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { identificar } from '../recolector/electronica.mjs';
const src = await readFile(new URL('../docs/buscar.js', import.meta.url), 'utf8'), lista = JSON.parse(await readFile(new URL('../docs/data/electronica.json', import.meta.url), 'utf8'));
const crear = f => new Function('fetch', 'setTimeout', src + ';return Buscador')(f, r => r());
test('cada subgénero tiene artistas y etiquetas propias', () => {
  const B = crear(); assert.deepEqual([...B.ELECTRO].sort(), Object.keys(lista).sort());
  for (const g of B.ELECTRO) { assert.ok(lista[g].length >= 5, g); assert.notEqual(B.etiquetas(g)[0][0], g.toLowerCase() + ' '); assert.equal(B.canonico(g) ?? g, g, g); }
});
test('se escriben de cualquier manera', () => {
  const B = crear(); for (const [x, y] of [['tecno', 'Techno'], ['Techno', 'Techno'], ['hard-techno', 'Hard techno'], ['DNB', 'Drum and bass'], ['drum & bass', 'Drum and bass'], ['tech-house', 'Tech house'], ['progre', 'Progressive house'], ['psy trance', 'Psytrance'], ['aleteo', 'Latin house y guaracha'], ['música electrónica', 'Electrónica'], ['lofi', 'Lo-fi y chillhop'], ['cumbia', 'Cumbia'], ['trap', 'Trap y rap'], ['rock', 'Rock'], ['cuarteto de nos', null]]) assert.equal(B.canonico(x), y, x);
});
test('techno no trae grupos de pop, aunque alguien les haya puesto la etiqueta', async () => {
  const canc = (artistName, primaryGenreName, trackName) => ({ kind: 'song', wrapperType: 'track', artistName, primaryGenreName, trackName, releaseDate: '2025-03-01T00:00:00Z' });
  const B = crear(async u => { u = decodeURIComponent(u); const j = x => ({ ok: true, json: async () => x });
    if (u.includes('electronica.json')) return j({ Techno: [['Charlotte de Witte', 0], ['Adam Beyer', 7]] });
    if (u.includes('lookup')) return j({ results: [canc('Adam Beyer', 'Techno', 'Uno')] });
    if (u.includes('itunes')) return j({ results: [canc('Charlotte de Witte', 'Techno', 'Dos'), canc('BTS', 'K-Pop', 'No'), canc('Charlotte de Witte', 'K-Pop', 'No')] });
    if (u.includes('ws/2/artist')) return j({ artists: [{ id: 'bts', tags: [{ name: 'k-pop', count: 30 }, { name: 'techno', count: 1 }] }, { id: 'jm', tags: [{ name: 'techno', count: 9 }, { name: 'electronic', count: 10 }] }] });
    if (u.includes('release-group?')) return j({ count: 2, 'release-groups': [['bts', 'No'], ['jm', 'Tres']].map(([id, title]) => ({ id: title, title, 'first-release-date': '2025', 'primary-type': 'Album', 'artist-credit': [{ name: id, artist: { id } }] })) });
    return { ok: false }; });
  const o = { g: 'Techno', desde: '2025-01-01', hasta: '2025-12-31', pais: '', sigue: () => true };
  assert.deepEqual([...new Set((await B.itunes(o)).map(x => x.t))], ['Uno', 'Dos']); assert.deepEqual((await B.musicbrainz(o)).map(x => x.t), ['Tres']);
});
test('entre artistas con el mismo nombre elige al de electrónica', async () => {
  const e = { Techno: [['ANNA', 0], ['Nadie', 0], ['Ya', 5, 1]] }, c = { itunes: {} };
  assert.equal(await identificar(e, c, { pausa: 0, json: async u => ({ results: /ANNA/.test(u) ? [{ artistName: 'Anna', artistId: 1, primaryGenreName: 'Pop' }, { artistName: 'ANNA', artistId: 2, primaryGenreName: 'Techno' }] : [] }) }), 2);
  assert.deepEqual(e.Techno, [['ANNA', 2], ['Nadie', -1], ['Ya', 5, 1]]); assert.deepEqual(c.itunes, { anna: 2, ya: 5 });
});
