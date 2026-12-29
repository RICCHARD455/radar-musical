import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const leer = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
async function crear(red) {
  const w = { pedidos: [], AbortSignal, Promise, TypeError, URL, Blob }; w.window = w; const guardado = new Map();
  w.caches = { open: async () => ({ put: async (u, r) => { guardado.set(u, r) }, match: async u => guardado.get(u) }) };
  w.fetch = async u => { w.pedidos.push(u); return red(u) }; vm.runInNewContext(await leer('movil/nativo.js'), w); return w;
}
const ok = x => ({ ok: true, status: 200, x, clone() { return this } });
test('en el celular los datos salen de internet, y sin señal de la última copia o de lo que trae la app', async () => {
  let hay = true; const w = await crear(u => { if (/^https/.test(u) && !hay) throw new TypeError('red'); return ok(u) });
  assert.equal((await w.fetch('data/radar.json')).x, 'https://ricchard455.github.io/radar-musical/data/radar.json');
  hay = false; assert.match((await w.fetch('data/radar.json')).x, /^https/); assert.equal((await w.fetch('data/dj.json')).x, 'data/dj.json'); await assert.rejects(w.fetch('data/fondo.json'));
  hay = true; assert.equal((await w.fetch('https://itunes.apple.com/x')).x, 'https://itunes.apple.com/x');
});
test('la app de las tiendas no avisa de actualizaciones propias y tiene borrado de cuenta y privacidad', async () => {
  assert.match(await leer('docs/actualizar.js'), /propia = !window\.radarMovil/); assert.match(await leer('supabase/borrar.sql'), /borrar_mi_cuenta/); assert.match(await leer('docs/privacidad.html'), /id="borrar"/);
});
