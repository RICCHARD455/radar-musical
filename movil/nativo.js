// Solo va en la app de iPhone y Android. La pantalla viene adentro de la app; los datos del día se piden a la página pública.
(() => {
  const WEB = 'https://ricchard455.github.io/radar-musical/', C = window.Capacitor, P = n => { try { return C?.registerPlugin?.(n) } catch { return null } };
  const nativa = !!C?.isNativePlatform?.(), pedir = window.fetch.bind(window), DENTRO = ['data/radar.json', 'data/dj.json', 'data/fechas.json'];
  const copia = async f => { try { return await f(await caches.open('radar-datos')) } catch { return null } };
  // Primero internet. Sin señal, la última copia; y si nunca hubo, los datos que trae la app.
  async function datos(ruta, o) {
    const u = WEB + ruta, corta = DENTRO.includes(ruta) ? { signal: AbortSignal.timeout(12000) } : {};
    try { const r = await pedir(u, { ...o, ...corta }); if (r.ok) { const c = r.clone(); copia(x => x.put(u, c)); return r } if (r.status === 404) return r } catch {}
    return await copia(x => x.match(u)) || (DENTRO.includes(ruta) ? pedir(ruta) : Promise.reject(new TypeError('sin conexión')));
  }
  window.fetch = (u, o) => typeof u === 'string' && /^data\//.test(u) ? datos(u, o) : pedir(u, o);
  window.radarMovil = {
    web: WEB,
    // Los archivos (listas, portadas) se ofrecen con el menú de compartir del celular.
    async archivo(d, nombre, tipo) {
      const b = new Blob([d], { type: tipo }), n = nombre.replace(/[\\/:]+/g, ' ');
      if (!nativa) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); return }
      const data = await new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result.split(',')[1]); l.onerror = no; l.readAsDataURL(b) });
      const { uri } = await P('Filesystem').writeFile({ path: n, data, directory: 'CACHE' }); await P('Share').share({ title: n, files: [uri] });
    },
    tema(oscuro) { if (nativa) P('SystemBars')?.setStyle({ style: oscuro ? 'DARK' : 'LIGHT' })?.catch?.(() => {}) }
  };
  if (!nativa) return;
  // El botón Atrás de Android: cierra la mesa de mezcla, vuelve de sección o sale.
  P('App')?.addListener('backButton', ({ canGoBack }) => { const x = document.querySelector('#mesa.con #cerrar'); x ? x.click() : canGoBack ? history.back() : P('App').exitApp() });
})();
