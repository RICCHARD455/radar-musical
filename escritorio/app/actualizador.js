// Actualizaciones del programa. No baja ni instala nada por su cuenta: avisa a la página y espera a que la persona lo pida.
// Estados: nada, buscando, aldia, hay, bajando, lista, instalando, error.
module.exports = function crearActualizador({ updater, avisar, version, cada = 6 * 36e5, reloj = setInterval }) {
  let e = { paso: 'nada', actual: version }, pedido = false;
  const poner = x => { e = { actual: version, v: e.v, ...x }; avisar(e) };
  const falla = () => { if (e.paso === 'instalando') return; poner({ paso: ['bajando', 'hay'].includes(e.paso) ? 'error' : pedido ? 'error' : 'nada', de: e.paso === 'bajando' ? 'bajar' : 'buscar' }) };
  updater.autoDownload = false; updater.autoInstallOnAppQuit = true; // si bajó y eligió “más tarde”, se instala al cerrar
  updater.on('update-available', i => poner({ paso: 'hay', v: String(i?.version ?? '').slice(0, 20) }));
  updater.on('update-not-available', () => poner({ paso: 'aldia' }));
  updater.on('download-progress', p => { const n = Math.max(0, Math.min(100, Math.floor(p?.percent || 0))); if (e.paso === 'bajando' && n !== e.p) poner({ paso: 'bajando', p: n, mb: Math.round((p.total || 0) / 1e6) }) });
  updater.on('update-downloaded', i => poner({ paso: 'lista', v: String(i?.version ?? e.v ?? '').slice(0, 20) }));
  updater.on('error', falla);
  const buscar = manual => { if (['buscando', 'bajando', 'lista', 'instalando'].includes(e.paso)) return; pedido = !!manual; poner({ paso: 'buscando' }); return Promise.resolve().then(() => updater.checkForUpdates()).catch(falla) };
  return {
    estado: () => e, buscar,
    descargar() { if (e.paso !== 'hay' && !(e.paso === 'error' && e.de === 'bajar')) return; poner({ paso: 'bajando', p: 0 }); return Promise.resolve().then(() => updater.downloadUpdate()).catch(falla) },
    // Se cierra, instala sin preguntar y vuelve a abrirse.
    instalar() { if (e.paso !== 'lista') return; poner({ paso: 'instalando' }); setTimeout(() => updater.quitAndInstall(true, true), 700) },
    arrancar() { buscar(false); reloj(() => buscar(false), cada) }
  };
};
