// Elige qué avisarle a cada persona según sus gustos y se lo manda al celular. Las suscripciones están en Supabase (supabase/avisos.sql).
import { diasEntre, normArtista } from './util.mjs';
import { claves, mandar } from './webpush.mjs';

const URL_BASE = 'https://gsaendsytnpdippmsgfs.supabase.co/rest/v1/', CONTACTO = 'https://ricchard455.github.io/radar-musical/';
/* vistos: { id: cuándo se vio por primera vez }. La primera vez se anota todo sin avisar. */
export function anotarVistos(temas, vistos, dia, ahora = new Date().toISOString()) {
  const primera = !Object.keys(vistos).length;
  for (const t of temas) { if (t.nav || !t.f || t.f.length !== 10) continue; const n = diasEntre(t.f, dia); if (n >= 0 && n <= 5) vistos[t.id] ??= primera ? '2000' : ahora; }
  for (const t of temas) if (t.cl?.e === 'volvio') vistos['cl:' + t.id] ??= primera ? '2000' : ahora;
  const viejo = new Date(Date.parse(ahora) - 45 * 864e5).toISOString(); for (const [k, v] of Object.entries(vistos)) if (v !== '2000' && v < viejo) delete vistos[k];
  // Lo anotado al principio se suelta cuando ya no puede volver a aparecer como estreno.
  const vivos = new Set(temas.filter(t => t.f?.length === 10 && diasEntre(t.f, dia) <= 6).map(t => t.id)); for (const [k, v] of Object.entries(vistos)) if (v === '2000' && !k.startsWith('cl:') && !vivos.has(k)) delete vistos[k];
  return primera;
}
export const horaDe = (zona, d = new Date()) => { try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).formatToParts(d).map(x => [x.type, x.value])); return { h: +p.hour, dia: `${p.year}-${p.month}-${p.day}` }; } catch { return horaDe('America/Argentina/Cordoba', d); } };
const corto = a => a.split(/,|&/)[0].trim(), nom = t => `${t.t.replace(/\s*[([](feat|ft|with|con)\b[^)\]]*[)\]]/i, '')}, de ${corto(t.a)}`;
export function elegir(sub, temas, vistos, familias = {}, ahora = new Date()) {
  const g = sub.gustos ?? {}, { h, dia } = horaDe(sub.zona, ahora); if (h < 9 || h >= 22) return null;
  if (g.cada === 'dia' && (h < 10 || horaDe(sub.zona, new Date(sub.ultimo)).dia === dia)) return null;
  const desde = new Date(Math.max(Date.parse(sub.ultimo), ahora - 3 * 864e5)).toISOString(), gen = new Set((g.gen ?? []).flatMap(x => [x, ...(familias[x] ?? [])])), art = new Set((g.art ?? []).map(normArtista));
  const est = temas.filter(t => vistos[t.id] > desde && !t.nav && t.f?.length === 10).map(t => [t.a.split(/,|&| feat/).some(a => art.has(normArtista(a))) ? 3 : g.cba && t.cba ? 2 : gen.has(t.g) ? 1 : 0, t]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || (b[1].cba || 0) - (a[1].cba || 0) || (b[1].na || 0) - (a[1].na || 0) || (b[1].s?.length || 0) - (a[1].s?.length || 0) || b[1].f.localeCompare(a[1].f)).map(x => x[1]);
  const cla = g.cla ? temas.filter(t => vistos['cl:' + t.id] > desde) : [];
  if (!est.length && !cla.length) return null;
  const u = './#' + (est.length ? 'novedades' : 'vuelven');
  if (est.length === 1) return { t: `Estreno de ${corto(est[0].a)}`, b: `${est[0].t} · ${est[0].g}`, u };
  if (est.length) return { t: `${est.length} estrenos para vos`, b: est.slice(0, 3).map(nom).join(' · ') + (est.length > 3 ? ` y ${est.length - 3} más` : ''), u };
  return { t: cla.length === 1 ? 'Volvió un clásico' : `Volvieron ${cla.length} clásicos`, b: cla.slice(0, 3).map(nom).join(' · '), u };
}
export function base(llave, pedir = fetch) {
  const cab = { apikey: llave, 'Content-Type': 'application/json', ...(llave.startsWith('eyJ') && { Authorization: 'Bearer ' + llave }) };
  return async (ruta, o = {}) => { const r = await pedir(URL_BASE + ruta, { ...o, headers: { ...cab, ...o.headers }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('Supabase contestó ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null; };
}
export async function avisar({ llave, temas, vistos, familias, guardarPublica, pedir = fetch, ahora = new Date() }) {
  const db = base(llave, pedir); let k = (await db('claves_push?select=publica,privada&id=eq.1'))[0];
  if (!k) { k = claves(); await db('claves_push', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id: 1, ...k }) }); }
  await guardarPublica(k.publica);
  let mandados = 0, bajas = 0, fallas = 0, total = 0;
  for (let desde = ''; ;) {
    const l = await db(`avisos?select=id,extremo,clave,auth,gustos,zona,ultimo&order=id&limit=500${desde && '&id=gt.' + desde}`); if (!l.length) break; total += l.length; desde = l.at(-1).id;
    for (const s of l) {
      const m = elegir(s, temas, vistos, familias, ahora); if (!m) continue;
      let r; try { r = await mandar(s, m, k, CONTACTO, pedir); } catch { r = 'falla'; }
      if (r === 'ok') { mandados++; await db('avisos?id=eq.' + s.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ultimo: ahora.toISOString() }) }); }
      else if (r === 'borrar') { bajas++; await db('avisos?id=eq.' + s.id, { method: 'DELETE' }); } else fallas++;
    }
  }
  return { total, mandados, bajas, fallas };
}
