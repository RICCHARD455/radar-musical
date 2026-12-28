// Verifica cuándo salió cada canción. iTunes pone "1 de enero" y un año cualquiera cuando no sabe la fecha, y a veces da la de una reedición.
// MusicBrainz guarda la primera edición de cada grabación. Admite una consulta por segundo.
import { limpiar, primerArtista, normArtista, normTitulo, clave, esperar } from './util.mjs';

const sinVersion = t => limpiar(t).replace(/[([]\s*(single|album|radio|original)\s+(version|edit)\s*[)\]]/g, ' ').replace(/\s-\s(single|album|radio|original)\s+(version|edit)\s*$/, ' ').replace(/[([]\s*(with|con)\s[^)\]]*[)\]]/g, ' ').trim() || limpiar(t);
export const pareja = t => normTitulo(sinVersion(t));
// "Earth, Wind & Fire" o "Jorge & Mateus" son un solo artista: se compara el nombre entero, además del primero.
const na = s => normArtista(s).replace(/ (and|y|e) /g, ' ').replace(/^(the|los|las|la|el) /, ''), entero = a => (a || '').replace(/\s(feat|ft)\.?\s.*$/i, '').trim();
const suyo = (artista, cred) => { const n = [na(primerArtista(artista)), na(entero(artista))]; return n.includes(na((cred || []).map(c => (c.name || '') + (c.joinphrase || '')).join(''))) || !!cred?.some(c => [c.name, c.artist?.name].some(x => x && n.includes(na(x)))); };
/* La más vieja entre las grabaciones del mismo título y artista. Dentro de ese año, la más completa. */
export function primera(grabaciones, titulo, artista, dia = '9999') {
  const q = pareja(titulo);
  const l = (grabaciones || []).filter(x => /^\d{4}/.test(x['first-release-date'] || '') && x['first-release-date'] <= dia && pareja(x.title || '') === q && suyo(artista, x['artist-credit'])).map(x => x['first-release-date']);
  if (!l.length) return null;
  const y = l.map(x => x.slice(0, 4)).sort()[0]; return l.filter(x => x.startsWith(y)).sort((p, r) => r.length - p.length || p.localeCompare(r))[0];
}
/* actual: la de iTunes. mb: la de MusicBrainz. otra: la de Deezer, que se pide solo si hace falta desempatar.
   Un año anterior al que figura se acepta siempre (lo otro era una reedición). Uno posterior, solo si dos fuentes coinciden: MusicBrainz tampoco tiene todo. */
/* ref: [primera semana en el Hot 100, edición más vieja en Spotify]. iTunes también se equivoca con día y mes: si MusicBrainz da un año posterior
   y las referencias lo acompañan (mismo año o el siguiente), se corrige. */
export const chocan = (f, ref) => { const l = (ref || []).filter(Boolean).map(x => +x.slice(0, 4)); return !!f && l.length > 0 && Math.min(...l) !== +f.slice(0, 4); };
export function corregir(actual, mb, otra, ref) {
  if (!mb) return null; const y = +mb.slice(0, 4), a = +(actual || '').slice(0, 4), l = (ref || []).filter(Boolean).map(x => +x.slice(0, 4));
  const firme = mb.length === 10 && !mb.endsWith('-01-01'); // sin día y mes suele ser un demo o un dato flojo: no alcanza para desmentir
  if (y > a && a && l.length && l.every(x => x >= y) && l.some(x => x - y <= 1)) return firme ? mb : null;
  if (actual?.length === 10) return y < a && firme ? mb : null;
  if (!firme && y === a && l.length && l.every(x => x > y)) return null;
  return !actual || y <= a || (otra && Math.abs(+otra.slice(0, 4) - y) <= 1) ? mb : null;
}
const pedirDZ = async (titulo, artista) => {
  const json = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const q = pareja(titulo), a = normArtista(primerArtista(artista)), l = ((await json('https://api.deezer.com/search?limit=25&q=' + encodeURIComponent(q + ' ' + a))).data || []).filter(x => pareja(x.title) === q && suyo(artista, [x.artist || {}])).slice(0, 4), f = [];
  for (const x of l) { const d = (await json('https://api.deezer.com/track/' + Number(x.id))).release_date; if (/^(19|20)\d\d-\d\d-\d\d$/.test(d || '')) f.push(d); }
  return f.sort()[0] || null;
};

const pedirMB = async q => {
  for (let i = 0; ; i++) { // cuando está ocupado contesta 503: se insiste, de a una consulta por segundo
    const r = await fetch('https://musicbrainz.org/ws/2/recording?fmt=json&limit=50&query=' + encodeURIComponent(q), { headers: { 'User-Agent': 'RadarMusical/1.3 (https://github.com/RICCHARD455/radar-musical)', Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    if (r.ok) return (await r.json()).recordings; if (i >= 9 || (r.status !== 503 && r.status !== 429)) throw new Error('HTTP ' + r.status); await esperar(1200 + 200 * i);
  }
};
// Escucha a lo sumo `cupo` canciones por corrida: primero lo que suena, después lo más escuchado; antes las que tienen solo el año.
export async function verificar({ temas, fechas, refs = {}, dia, cupo = 500, hasta = Infinity, pausa = 1100, buscar = pedirMB, desempatar = pedirDZ }) {
  const pop = t => Math.max(t.rt || 0, t.vt || 0) + (t.s.length ? 1e12 : 0), corta = t => !t.f || t.f.length < 10 || !!t.fs;
  const choca = t => chocan(t.f, refs[t.id]), urge = t => (choca(t) ? 2 : 0) + (corta(t) ? 1 : 0);
  const falta = t => t.tipo !== 'disco' && !t.nav && !fechas[t.id]?.mb && !(fechas[t.id]?.sinmb && fechas[t.id].v === 2) && (corta(t) ? pop(t) > 0 : pop(t) > 3e7 || choca(t));
  const l = temas.filter(falta).sort((a, b) => urge(b) - urge(a) || pop(b) - pop(a)).slice(0, cupo); let miradas = 0, cambiadas = 0, mal = 0;
  for (const t of l) {
    if (mal >= 4 || Date.now() > hasta) break;
    try {
      const x = s => s.replace(/["\\]/g, ' '), ti = t.t.replace(/\s*[([](feat|ft|with|con|single|album|radio|remaster)[^)\]]*[)\]]/gi, '').trim() || t.t;
      const m = primera(await buscar(`recording:"${x(ti)}" AND (artist:"${x(primerArtista(t.a))}" OR artist:"${x(entero(t.a))}")`), t.t, t.a, dia); let d = corregir(t.fs ? t.f.slice(0, 4) : t.f, m, null, refs[t.id]);
      if (!d && m && t.f?.length < 10 && Date.parse(dia) - Date.parse(m) > 90 * 864e5) d = corregir(t.f, m, await desempatar(t.t, t.a).catch(() => null)); mal = 0; miradas++;
      if (d && (d !== t.f || d.length === 4)) { if (d !== t.f) cambiadas++; fechas[t.id] = { fecha: d, mb: dia }; t.f = d; if (d.length === 4) t.fv = 1; delete t.fa; delete t.fs; delete t.antesDe; } else fechas[t.id] = { ...fechas[t.id], visto: dia, sinmb: dia, v: 2 };
    } catch { mal++; }
    await esperar(pausa);
  }
  return { miradas, cambiadas, faltan: temas.filter(falta).length };
}
