const test = require('node:test'), assert = require('node:assert'), { EventEmitter } = require('node:events');
const crear = require('../app/actualizador.js');
function armar() { const u = new EventEmitter(), h = [], v = []; u.checkForUpdates = async () => { h.push('busca') }; u.downloadUpdate = async () => { h.push('baja') }; u.quitAndInstall = (...a) => h.push(['instala', ...a]); return { u, h, v, a: crear({ updater: u, avisar: x => v.push(x), version: '1.0.2', reloj: () => {} }) } }
test('no baja ni instala nada sin que lo pidan', async () => {
  const { u, h, a } = armar(); a.arrancar(); await 0; assert.equal(u.autoDownload, false); a.descargar(); a.instalar();
  u.emit('update-available', { version: '1.0.3' }); assert.deepEqual(a.estado(), { actual: '1.0.2', v: '1.0.3', paso: 'hay' }); assert.deepEqual(h, ['busca']);
});
test('descargar, progreso, reiniciar', async () => {
  const { u, h, v, a } = armar(); u.emit('update-available', { version: '1.0.3' }); await a.descargar(); a.descargar();
  for (const percent of [10.2, 10.9, 55]) u.emit('download-progress', { percent, total: 113e6 }); a.instalar();
  assert.deepEqual(v.filter(x => x.paso === 'bajando').map(x => x.p), [0, 10, 55]); u.emit('update-downloaded', { version: '1.0.3' }); assert.equal(a.estado().paso, 'lista');
  a.buscar(true); a.instalar(); a.instalar(); assert.equal(a.estado().paso, 'instalando'); await new Promise(r => setTimeout(r, 800)); assert.deepEqual(h, ['baja', ['instala', true, true]]);
});
test('si se corta la descarga se puede reintentar; si falla la búsqueda sola no molesta', async () => {
  const { u, h, a } = armar(); u.emit('update-available', { version: '1.0.3' }); await a.descargar(); u.emit('error', new Error('red')); assert.deepEqual([a.estado().paso, a.estado().de], ['error', 'bajar']); await a.descargar(); assert.equal(a.estado().paso, 'bajando'); assert.equal(h.length, 2);
  const b = armar(); b.a.buscar(false); b.u.emit('error', new Error('red')); assert.equal(b.a.estado().paso, 'nada'); b.a.buscar(true); b.u.emit('error', new Error('red')); assert.equal(b.a.estado().paso, 'error');
});
