// Qué puede abrir la app. Lo de adentro es solo la página de Radar musical; el resto va al navegador o a Spotify.
const INICIO = 'https://ricchard455.github.io/radar-musical/';
const leer = u => { try { return new URL(u) } catch { return null } };
const esPropia = u => { const x = leer(u), i = new URL(INICIO); return !!x && x.origin === i.origin && !x.username && !x.password && x.pathname.startsWith(i.pathname) };
const vaAfuera = u => { const x = leer(u); return !!x && !x.username && !x.password && (x.protocol === 'https:' || /^spotify:(track|search):[^\s"<>]+$/.test(u)) };
const descargaPropia = (u, n) => u.startsWith('blob:' + new URL(INICIO).origin + '/') && /^[^\\/:]+\.(csv|zip)$/i.test(n);
module.exports = { INICIO, esPropia, vaAfuera, descargaPropia };
