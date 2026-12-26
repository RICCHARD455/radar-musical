// Avisos en el celular: pide permiso, guarda qué quiere recibir la persona y se lo pasa al motor.
const Avisos = (() => {
  const G = 'radar-avisos', web = location.hostname.endsWith('github.io'), PC = /RadarMusicalPC/.test(navigator.userAgent);
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const leer = () => { try { return JSON.parse(localStorage.getItem(G)) || {} } catch { return {} } }, guardar = x => { try { localStorage.setItem(G, JSON.stringify(x)) } catch {} };
  let publica = null, sub = null, listo = false, oyente = () => {};
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const reg = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('sw')), 10000))]);
  function estado() {
    if (!web || PC) return 'no'; if (IOS && !instalada) return 'instalar';
    if (!('PushManager' in window) || !('Notification' in window) || !navigator.serviceWorker) return 'incompatible';
    if (!listo) return 'cargando'; if (!publica) return 'falta'; if (Notification.permission === 'denied') return 'bloqueado';
    return sub && leer().si ? 'activo' : 'apagado';
  }
  async function empezar() {
    if (!web || PC) return;
    try { const r = await fetch('data/push.json', { cache: 'no-cache' }); if (r.ok) { const k = (await r.json()).k; if (/^[\w-]{87}$/.test(k)) publica = k } } catch {}
    try { sub = await (await reg()).pushManager.getSubscription() } catch {}
    listo = true; oyente();
    if (publica && sub && leer().si) mandar(leer()).catch(() => {}); // al abrir se renuevan los datos, por si el celular cambió su dirección
  }
  const mandar = p => { const j = sub.toJSON(); return Cuenta.avisos('suscribir_avisos', { p_extremo: j.endpoint, p_clave: j.keys.p256dh, p_auth: j.keys.auth, p_gustos: { gen: p.gen, art: p.art, cba: !!p.cba, cla: !!p.cla, cada: p.cada }, p_zona: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Argentina/Cordoba' }) };
  const limpio = p => ({ gen: (p.gen || []).slice(0, 40).map(x => String(x).slice(0, 60)), art: (p.art || []).map(x => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 60), cba: !!p.cba, cla: !!p.cla, cada: p.cada === 'dia' ? 'dia' : 'ya' });
  // Tiene que llamarse desde un toque: el permiso se pide antes que nada.
  async function activar(p) {
    if (await Notification.requestPermission() !== 'granted') { oyente(); throw new Error('permiso') }
    const r = await reg(); sub = await r.pushManager.getSubscription();
    if (sub && sub.options?.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== publica) { await sub.unsubscribe(); sub = null }
    sub ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publica) });
    const x = limpio(p); await mandar(x); guardar({ ...x, si: 1 });
    await r.showNotification('Avisos activados', { body: 'Te voy a avisar cuando salga algo de lo que elegiste.', icon: 'icono-192.png', tag: 'prueba' }); oyente();
  }
  async function quitar() { const s = sub; sub = null; guardar({ ...leer(), si: 0 }); if (s) { await Cuenta.avisos('quitar_avisos', { p_extremo: s.endpoint }).catch(() => {}); await s.unsubscribe().catch(() => {}) } oyente() }
  return { estado, empezar, activar, quitar, gustos: leer, alCambiar: f => { oyente = f }, limpio };
})();
