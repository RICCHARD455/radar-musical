// Cuenta propia con Supabase. La clave de abajo es pública a propósito: quién ve qué lo decide la base (supabase/tabla.sql).
const Cuenta = (() => {
  const B = 'https://gsaendsytnpdippmsgfs.supabase.co', K = 'sb_publishable_JWM1VgpV9MZ1XDjMJuVvMw_wgUe8MTs', G = 'radar-sesion';
  const leer = () => { try { return JSON.parse(localStorage.getItem(G)) } catch { return null } };
  const poner = r => localStorage.setItem(G, JSON.stringify({ a: r.access_token, r: r.refresh_token, x: Date.now() + r.expires_in * 1000, id: r.user.id, mail: r.user.email }));
  const olvidar = () => localStorage.removeItem(G);
  async function pedir(ruta, { m = 'POST', b, t, h } = {}) {
    let r; try { r = await fetch(B + ruta, { method: m, cache: 'no-store', headers: { apikey: K, 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}), ...h }, body: b && JSON.stringify(b) }) } catch { throw { red: true } }
    const x = await r.json().catch(() => null);
    if (!r.ok) throw { e: r.status, c: x?.error_code || x?.code || '' };
    return x;
  }
  // Un solo pedido de renovación por vez, también entre pestañas.
  const turno = f => navigator.locks ? navigator.locks.request(G, f) : f();
  async function llave(forzar) {
    const antes = leer(); if (!antes) throw { sin: true };
    if (!forzar && antes.x - Date.now() > 60000) return antes.a;
    return turno(async () => {
      const s = leer(); if (!s) throw { sin: true };
      if (s.a !== antes.a) return s.a;
      try { const r = await pedir('/auth/v1/token?grant_type=refresh_token', { b: { refresh_token: s.r } }); if (!leer()) throw { sin: true }; poner(r); return r.access_token }
      catch (e) { if (e.e >= 400 && e.e < 500 && e.e !== 429) { olvidar(); throw { sin: true } } throw e }
    });
  }
  async function datos(ruta, o) { try { return await pedir('/rest/v1/' + ruta, { ...o, t: await llave() }) } catch (e) { if (e.e !== 401) throw e; return pedir('/rest/v1/' + ruta, { ...o, t: await llave(true) }) } }
  const vuelta = () => '?redirect_to=' + encodeURIComponent(window.radarMovil?.web || location.origin + location.pathname);
  return {
    sesion: leer,
    avisos: (f, b) => pedir('/rest/v1/rpc/' + f, { b }),
    entrar: async (email, password) => poner(await pedir('/auth/v1/token?grant_type=password', { b: { email, password } })),
    crear: (email, password) => pedir('/auth/v1/signup' + vuelta(), { b: { email, password } }),
    recuperar: email => pedir('/auth/v1/recover' + vuelta(), { b: { email } }),
    cambiar: (password, t) => pedir('/auth/v1/user', { m: 'PUT', b: { password }, t }),
    async salir(todas) { if (todas) { await pedir('/auth/v1/logout?scope=global', { t: await llave() }); olvidar(); return } const s = leer(); olvidar(); if (s) await pedir('/auth/v1/logout?scope=local', { t: s.a }).catch(() => {}) },
    async borrar() { await datos('rpc/borrar_mi_cuenta', { b: {} }); olvidar() },
    // ¿Esa contraseña ya apareció en una filtración? Solo salen 5 letras de su huella, nunca la contraseña (haveibeenpwned.com).
    async filtrada(clave) {
      try {
        const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(clave)))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
        const r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), { headers: { 'Add-Padding': 'true' }, signal: AbortSignal.timeout(5000) }); if (!r.ok) return false;
        return (await r.text()).split('\n').some(l => { const [x, n] = l.trim().split(':'); return x === h.slice(5) && +n > 0 });
      } catch { return false }
    },
    // Misma forma que usa la sincronización: doc(k).set y onSnapshot. Relee al volver a la página y cada minuto.
    coleccion() {
      let esc = 0;
      const fila = clave => ({ set: async ({ v }) => { esc++; try { await datos('datos?on_conflict=user_id,clave', { b: { clave, valor: v, actualizado: new Date().toISOString() }, h: { Prefer: 'resolution=merge-duplicates,return=minimal' } }) } finally { esc++ } } });
      return { doc: fila, onSnapshot(f, mal) {
        let yendo = false;
        const ver = async () => {
          if (yendo || document.hidden) return; yendo = true; const n = esc;
          try { const r = await datos('datos?select=clave,valor', { m: 'GET' }); if (n === esc) f({ metadata: { fromCache: false }, docs: r.map(x => ({ id: x.clave, data: () => ({ v: x.valor }), metadata: { hasPendingWrites: false } })) }) }
          catch (e) { mal(e) } finally { yendo = false }
        };
        ver(); setInterval(ver, 60000); addEventListener('online', ver); document.addEventListener('visibilitychange', ver);
      } };
    },
    // Los enlaces del correo vuelven con datos en la dirección: se leen una vez y se borran. Nunca inician sesión solos.
    enlace() {
      const p = new URLSearchParams(location.hash.slice(1)); if (!p.has('access_token') && !p.has('error')) return null;
      history.replaceState(null, '', location.pathname + '#cuenta');
      return p.has('error') ? { tipo: 'error' } : { tipo: p.get('type'), t: p.get('access_token') };
    },
    texto(e) {
      if (e?.red) return 'No hay conexión con el servidor. Probá de nuevo en un momento.';
      return { filtrada: 'Esa contraseña ya apareció en una filtración de otro sitio. Elegí otra.', invalid_credentials: 'El email o la contraseña no coinciden.', email_not_confirmed: 'Falta confirmar tu email. Abrí el enlace que te llegó por correo.', weak_password: 'Esa contraseña es muy fácil. Usá 10 caracteres o más.', same_password: 'Esa ya es tu contraseña actual. Elegí otra.', email_address_not_authorized: 'Por ahora no podemos mandar correos a esa dirección. Podés usar la app sin cuenta.', over_email_send_rate_limit: 'Ya se mandaron los correos permitidos por ahora. Esperá una hora y probá de nuevo.', over_request_rate_limit: 'Demasiados intentos. Esperá unos minutos.', email_address_invalid: 'Revisá el email: no parece válido.', validation_failed: 'Revisá el email: no parece válido.', signup_disabled: 'No se aceptan cuentas nuevas.', user_already_exists: 'Ya hay una cuenta con ese email. Entrá con tu contraseña.' }[e?.c] || 'No se pudo completar. Probá de nuevo en un momento.';
    }
  };
})();
