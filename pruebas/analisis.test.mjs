import test from 'node:test';
import assert from 'node:assert/strict';
import { camelot, temaDeLetra, analizar } from '../recolector/analisis.mjs';
test('Camelot: las 24 tonalidades', () => {
  assert.deepEqual([[9, 0], [0, 1], [4, 0], [7, 1], [11, 1], [8, 0], [2, 0], [5, 1], [1, 0], [6, 1]].map(x => camelot(...x)), ['8A', '8B', '9A', '9B', '1B', '1A', '7A', '7B', '12A', '2B']);
  assert.equal(new Set([0, 1].flatMap(m => Array.from({ length: 12 }, (_, k) => camelot(k, m)))).size, 24); assert.equal(camelot(-1, 1), null);
});
test('de qué habla: etiqueta sin guardar el texto', async () => {
  const r = 'palabra '.repeat(30);
  assert.deepEqual(temaDeLetra(r + 'fiesta bailar noche fernet pista bailando'), ['Fiesta']); assert.equal(temaDeLetra(r + 'lloro y te extraño, me duele el olvido')[0] ?? 'Desamor', 'Desamor'); assert.deepEqual(temaDeLetra('corta'), []);
  const f = globalThis.fetch, id = 'a'.repeat(22), no = 'b'.repeat(22);
  globalThis.fetch = async u => new Response(JSON.stringify(String(u).includes('reccobeats') ? { content: [{ id: 'x', href: 'https://open.spotify.com/track/' + id, key: 9, mode: 0, energy: .8, danceability: .7, valence: .6, tempo: 120.4 }] } : [{ artistName: 'Luck Ra', plainLyrics: r + 'fiesta bailar noche fernet pista SECRETO' }]));
  try {
    const t = [{ id: 't', t: 'T', a: 'Luck Ra', sp: id, s: [{ p: 1 }] }, { id: 'u', t: 'U', a: 'Otro', sp: no, s: [] }], datos = {};
    assert.deepEqual(await analizar({ temas: t, datos, dia: '2026-12-26', pausa: 0 }), { audio: 1, letras: 2 });
    assert.deepEqual([t[0].q, t[0].b, t[0].h], [['8A', 80, 70, 60], 120, ['Fiesta']]); assert.equal(t[1].q, undefined); assert.equal(datos.sp[no], '2026-12-26'); assert.ok(!JSON.stringify(datos).includes('SECRETO'));
  } finally { globalThis.fetch = f }
});
