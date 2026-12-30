// Aviso de actualización. En la app de Windows maneja la descarga y el reinicio; en el navegador y el celular, la versión nueva de la página.
const Actualizar = (() => {
  const VERSION = '1.10.1', PC = window.radarPC, propia = !window.radarMovil && /github\.io$|^localhost$/.test(location.hostname); // en el celular actualiza la tienda
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let pc = null, web = null, tarde = '', oyente = () => {}, recargando = false, cuenta = 0, reloj = 0;
  // “pedida”: ya dijo que sí, así que sigue sola hasta el final, aunque la página se recargue en el medio. “solo”: que lo haga siempre sin preguntar.
  const leer = (d, k) => { try { return d.getItem(k) || '' } catch { return '' } }, poner = (d, k, v) => { try { v ? d.setItem(k, v) : d.removeItem(k) } catch {} };
  const pedida = () => leer(sessionStorage, 'radar-pedida') === '1', solo = () => leer(localStorage, 'radar-autoact') === '1', ocupado = () => document.body.hasAttribute('data-ocupado');
  const caja = document.createElement('section'); caja.id = 'act'; caja.hidden = true; caja.setAttribute('role', 'status'); caja.setAttribute('aria-label', 'Actualización'); document.body.append(caja);
  const mayor = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false };
  // Primero lo de la página, que es un toque; después el programa de Windows.
  const siempre = () => `<label><input type="checkbox" data-solo ${solo() ? 'checked' : ''}> Instalar siempre sin preguntar</label>`;
  function vista() {
    const b = (k, t, p) => `<button data-act="${k}" class="bt ${p ? 'p' : ''}">${t}</button>`;
    if (pc?.paso === 'bajando') return { id: 'pc', h: `<h2>Descargando la actualización</h2><p>${pc.p} %${pc.mb ? ` de ${pc.mb} MB` : ''}. Podés seguir usando la app.</p><progress max="100" value="${+pc.p || 0}" aria-label="Descarga"></progress>` };
    if (pc?.paso === 'instalando') return { id: 'pc', h: '<h2>Reiniciando…</h2><p>La app se cierra, se actualiza y vuelve a abrirse sola.</p>' };
    if (pc?.paso === 'lista') return { id: 'lista' + pc.v, h: `<h2>La actualización está lista</h2><p>${cuenta ? `La app se reinicia sola en ${cuenta} segundos.` : `Versión ${esc(pc.v)}. La app se cierra y vuelve a abrirse sola.`}</p><div>${b('instalar', cuenta ? 'Reiniciar ahora' : 'Reiniciar e instalar', 1)}${b('tarde', 'Al cerrar la app')}</div>` };
    if (web) return { id: 'w' + web.v, h: recargando ? '<h2>Actualizando…</h2>' : `<h2>Hay una versión nueva</h2><p>Radar musical ${esc(web.v)}</p>${web.n.length ? `<ul>${web.n.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<div>${b('recargar', cuenta ? `Instalar ahora (${cuenta})` : 'Descargar e instalar', 1)}${b('tarde', 'Más tarde')}</div>${siempre()}` };
    if (pc?.paso === 'error' && pc.de === 'bajar') return { id: 'err', h: `<h2>No se pudo descargar</h2><p>Revisá la conexión y probá de nuevo.</p><div>${b('descargar', 'Probar de nuevo', 1)}${b('tarde', 'Más tarde')}</div>` };
    if (pc?.paso === 'hay') return { id: 'h' + pc.v, h: `<h2>Hay una actualización</h2><p>Programa para Windows ${esc(pc.v)}. Tenés la ${esc(pc.actual)}.</p><div>${b('descargar', 'Descargar e instalar', 1)}${b('tarde', 'Más tarde')}</div>${siempre()}` };
    return null;
  }
  function pintar() { const x = vista(), foco = caja.contains(document.activeElement); caja.hidden = !x || x.id === tarde; if (x && caja.dataset.h !== x.h) { caja.dataset.h = x.h; caja.innerHTML = x.h; if (foco) caja.querySelector('button')?.focus() } oyente() }
  // Lo que sigue solo: bajar, y reiniciar con unos segundos de aviso. Espera si está eligiendo canciones o creando una playlist.
  function parar() { clearInterval(reloj); reloj = 0; cuenta = 0 }
  function contar(hacer) { if (reloj) return; cuenta = 8; reloj = setInterval(() => { if (ocupado()) return; if (--cuenta > 0) return pintar(); parar(); hacer() }, 1000); pintar() }
  function seguir() {
    const x = vista(); if (!x || x.id === tarde || recargando) return;
    if (web) { if (solo() && leer(sessionStorage, 'radar-recargue') !== web.v) contar(recargar); return } // una sola vez por versión: si no cambió, queda el botón
    if (pc?.paso === 'hay' && (solo() || pedida())) return PC.descargar();
    if (pc?.paso === 'lista' && (solo() || pedida())) contar(instalar);
  }
  function instalar() { parar(); poner(sessionStorage, 'radar-pedida', ''); PC?.instalar() }
  async function recargar() {
    parar(); if (web) poner(sessionStorage, 'radar-recargue', web.v); recargando = true; pintar(); try { const r = await navigator.serviceWorker?.getRegistration(); await Promise.race([r?.update(), new Promise(r => setTimeout(r, 4000))]) } catch {}
    location.reload();
  }
  caja.addEventListener('click', e => {
    const k = e.target.closest('[data-act]')?.dataset.act; if (!k) return;
    if (k === 'tarde') { parar(); poner(sessionStorage, 'radar-pedida', ''); tarde = vista()?.id || ''; return pintar() }
    if (k === 'recargar') { if (pc?.paso === 'hay') poner(sessionStorage, 'radar-pedida', '1'); return recargar() }
    if (k === 'instalar') return instalar(); poner(sessionStorage, 'radar-pedida', '1'); PC?.[k]?.();
  });
  const ponerSolo = v => { poner(localStorage, 'radar-autoact', v ? '1' : ''); if (!v) parar(); pintar(); seguir(); oyente() };
  caja.addEventListener('change', e => { if (e.target.matches('[data-solo]')) ponerSolo(e.target.checked) });
  async function mirar() {
    if (!propia) return false;
    try { const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return false; const x = await r.json(); if (/^\d+\.\d+\.\d+$/.test(x.v) && mayor(x.v, VERSION)) web = { v: x.v, n: (Array.isArray(x.novedades) ? x.novedades : []).filter(y => typeof y === 'string').slice(0, 4).map(y => y.slice(0, 120)) }; pintar(); seguir(); return true } catch { return false }
  }
  let ultima = Date.now(), ultimaPC = Date.now(); const siToca = () => { if (!document.hidden && Date.now() - ultima > 15 * 6e4) { ultima = Date.now(); mirar(); if (Date.now() - ultimaPC > 36e5 && ['nada', 'aldia'].includes(pc?.paso)) { ultimaPC = Date.now(); PC?.buscar() } } };
  document.addEventListener('visibilitychange', siToca); addEventListener('focus', siToca); setInterval(siToca, 6e4); setTimeout(mirar, 5000);
  if (PC) { const llega = x => { if (x && typeof x === 'object') { pc = x; pintar(); seguir() } }; PC.alCambiar(llega); PC.estado().then(llega).catch(() => {}) }
  // Para Ajustes: qué versión hay y buscar a mano.
  let texto = '';
  async function buscar() { tarde = ''; texto = 'Buscando…'; oyente(); const ok = await mirar(); PC?.buscar(); texto = web ? 'Hay una versión nueva.' : ok ? (PC ? '' : 'Tenés la última versión.') : 'No pude buscar. Revisá la conexión.'; oyente() }
  const estado = () => web || ['hay', 'bajando', 'lista'].includes(pc?.paso) ? 'Hay una versión nueva: mirá el aviso.' : pc?.paso === 'buscando' ? 'Buscando…' : pc?.paso === 'error' ? 'No pude buscar. Revisá la conexión.' : pc?.paso === 'aldia' && texto !== 'Buscando…' ? 'Tenés la última versión.' : texto;
  return { VERSION, propia, solo, ponerSolo, buscar, estado, programa: () => pc?.actual || '', alCambiar: f => { oyente = f } };
})();
