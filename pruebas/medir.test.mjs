import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { medir, elegirMuestra } from '../recolector/medir.mjs';
const T = new Function(await readFile(new URL('../docs/tono.js', import.meta.url), 'utf8') + ';return Tono')();
const HZ = 11025, base = (b, ac) => { const d = new Float32Array(HZ * 20), p = 60 / b; for (let i = 0; i < d.length; i++) for (const n of ac) d[i] += .05 * Math.sin(2 * Math.PI * 440 * 2 ** ((n - 69) / 12) * i / HZ); for (let k = 0; k * p < 19.5; k++) for (let i = 0, o = Math.round(k * p * HZ); i < 700 && o + i < d.length; i++) d[o + i] += (k % 2 ? .5 : 1) * Math.sin(2 * Math.PI * (k % 2 ? 1900 : 60) * i / HZ) * Math.exp(-i / 150); return d };
test('BPM: escucha el pulso y elige bien entre el doble y la mitad según el género', () => {
  for (const [b, g] of [[92, 'Cumbia'], [148, 'Cuarteto'], [100, 'Reggaetón y urbano'], [126, 'House'], [138, 'Trance'], [110, 'Pop']]) assert.ok(Math.abs(T.pulso(base(b, [57, 60, 64]), HZ, T.centro(g) || 112) - b) < 1, g);
  assert.deepEqual([[75, 'Cuarteto'], [180, 'Cumbia'], [188, 'Rock'], [136, 'Reggaetón y urbano'], [171, 'Pop'], [174, 'Drum and bass'], [0, 'Pop']].map(x => T.acomodar(...x)), [150, 90, 94, 136, 171, 174, 0]);
});
test('solo se baja la muestra del mismo tema y artista, y de Apple o Deezer', () => {
  const t = { t: 'Vuelve (En Vivo)', a: 'Anuel AA & Otro' }, u = 'https://audio-ssl.itunes.apple.com/a.m4a';
  assert.equal(elegirMuestra([{ t: 'Vuelve', a: 'Ricky Martin', u }, { t: 'Vuelve', a: 'Anuel AA', u: 'https://malo.com/apple.com/' }, { t: 'Vuelve', a: 'Anuel AA', u }], t, T.pl), u);
  assert.equal(elegirMuestra([{ t: 'Vuelvete', a: 'Anuel AA', u }], t, T.pl), null);
});
test('mide de punta a punta y no repite', { skip: spawnSync('ffmpeg', ['-version']).status !== 0 && 'sin ffmpeg' }, async () => {
  const d = base(150, [57, 60, 64]), w = spawnSync('ffmpeg', ['-v', 'error', '-f', 'f32le', '-ar', '11025', '-ac', '1', '-i', 'pipe:0', '-f', 'mp3', 'pipe:1'], { input: Buffer.from(d.buffer), maxBuffer: 1e7 }).stdout;
  const temas = [{ id: 'x|a', t: 'X', a: 'A', g: 'Cuarteto', s: [{ p: 1 }] }, { id: 'y|b', t: 'Y', a: 'B', g: 'Pop', s: [{ p: 2 }] }], medidas = {}, cache = {}, o = { raiz: new URL('../', import.meta.url), temas, medidas, cache, dia: '2026-12-26', cupo: 9, pausa: 0, bajar: async () => w, json: async u => /deezer/.test(u) && /X/.test(u) ? { data: [{ title: 'X', artist: { name: 'A' }, preview: 'https://cdnt-preview.dzcdn.net/x.mp3' }] } : {} };
  assert.deepEqual(await medir(o), { bien: 1, sin: 1 }); assert.equal(medidas['x|a'][1], 150); assert.match(medidas['x|a'][0], /^\d+[AB]$/); assert.equal(medidas['y|b'], undefined); assert.deepEqual(await medir(o), { bien: 0, sin: 0 });
});
