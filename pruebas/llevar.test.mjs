import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const L = new Function(await readFile(new URL('../docs/llevar.js', import.meta.url), 'utf8') + ';return Llevar')();
const x = (t, a, g) => ({ k: t, t, a, g });
test('encuentra el archivo correcto y no confunde versiones ni artistas', () => {
  const R = ['Música/Cuarteto/03 - La K\'onga - No Podrás.mp3', 'Música/La Konga - No Podras (Remix).mp3', 'Música/Otro - No podrás.mp3', 'Música/Anuel AA/Vuelve.flac', 'Música/Anuel AA/Vuelve portada.jpg'];
  const r = L.juntar([x('No Podrás (Arena Buenos Aires 2026)', "La K'onga & Valentino Merlo"), x('No Podrás (Remix)', "La K'onga"), x('Vuelve', 'Anuel AA'), x('KOKO', 'Omar Courtz')], R);
  assert.deepEqual(r.si.map(s => R.indexOf(s.r)), [0, 1, 3]); assert.deepEqual(r.no.map(t => t.t), ['KOKO']); assert.equal(r.archivos, 4);
});
test('ruta para Serato', () => {
  assert.equal(L.rutaSerato('C:\\Users\\Mateo\\Música\\', 'Música/a/b.mp3'), 'Users/Mateo/Música/a/b.mp3');
  assert.equal(L.rutaSerato('D:\\', 'D/b.mp3'), 'b.mp3'); assert.equal(L.rutaSerato('C:\\Otra', 'Música/b.mp3'), null); assert.equal(L.rutaSerato('Música', 'Música/b.mp3'), null);
});
test('carpeta de Serato: cabecera y temas en UTF-16', () => {
  const b = Buffer.from(L.crate(['ñ/a.mp3', 'ñ/a.mp3'])), n = b.readUInt32BE(4);
  assert.equal(b.toString('latin1', 0, 4), 'vrsn'); const o = 8 + n; assert.equal(b.toString('latin1', o, o + 4), 'otrk'); assert.equal(b.toString('latin1', o + 8, o + 12), 'ptrk');
  assert.equal(Buffer.from(b.subarray(o + 16)).swap16().toString('utf16le'), 'ñ/a.mp3'); assert.equal(b.readUInt32BE(o + 12), 14); assert.equal(b.length, o + 30);
});
test('CSV sin fórmulas y con comillas', () => { const c = L.csv([x('=1+1', 'A, "B"', 'Pop')]); assert.match(c, /\r\n'=1\+1,"A, ""B""",,Pop,,,,,\r\n$/); });
test('Shazam: lee el archivo y arma la dirección', async () => {
  const F = await import('../recolector/fuentes.mjs');
  const l = F.leerShazam('Shazam Top 200\n"Saturday, 26 December 2026 (performance over the past 7 days)"\nRank,Artist,Title\n1,"SIENNA SPIRO","The End (From ""Avengers"")"\r\n2,Almafuerte,Patria al Hombro\n', 'shazam_ar', 'Shazam Argentina', 'argentina');
  assert.deepEqual(l.map(x => [x.puesto, x.artista, x.titulo, x.dia]), [[1, 'SIENNA SPIRO', 'The End (From "Avengers")', '2026-12-26'], [2, 'Almafuerte', 'Patria al Hombro', '2026-12-26']]);
  assert.match(F.lugarShazam('us'), /\/united-states$/); assert.match(F.lugarShazam('global'), /\/world$/);
});
test('países: junta fuentes, y Shazam no suma al índice', async () => {
  const { codigos, leerPais } = await import('../recolector/paises.mjs'); const c = await codigos(new URL('../', import.meta.url)); assert.ok(c.length > 100 && c.includes('uy') && !c.includes('ar'));
  const f = globalThis.fetch; globalThis.fetch = async u => String(u).includes('shazam') ? new Response('x\n1,A,B\n') : new Response('', { status: 404 });
  try { assert.deepEqual((await leerPais('uy')).map(s => [s.fuente, s.puesto]), [['shazam_uy', 1]]) } finally { globalThis.fetch = f }
});
