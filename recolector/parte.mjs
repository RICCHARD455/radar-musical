// Resumen del día: qué estrenos aparecieron desde la corrida anterior, qué sube y qué clásicos vuelven.
import { diasEntre } from './util.mjs';
const maxCambio = t => Math.max(0, ...t.s.filter(s => s.amb === 'argentina').map(s => s.c || 0));
const mejor = t => Math.min(999, ...t.s.map(s => s.p));
const nombre = t => `${t.t} (${t.a.split(/,|&/)[0].trim()})`;

/* Marca la fecha en que cada tema se vio por primera vez. Con datos de muestra o sin datos previos no marca nada. */
export function marcarNuevos(r, previo) {
  const antes = new Map((previo?.temas ?? []).map(t => [t.id, t])), base = !previo || previo.muestra || !previo.version;
  for (const t of r.temas) { const p = antes.get(t.id); if (p) { if (p.n) t.n = p.n; } else if (!base && t.f && !t.fs && diasEntre(t.f, r.dia) <= 14) t.n = r.dia; }
}
export function armarParte(r) {
  const est = r.temas.filter(t => t.n && diasEntre(t.n, r.dia) <= 1 && t.f?.length === 10 && !t.nav && !t.fs && diasEntre(t.f, r.dia) >= 0 && diasEntre(t.f, r.dia) <= 14)
    .sort((a, b) => mejor(a) - mejor(b) || (b.cba || 0) - (a.cba || 0) || (b.ar || 0) - (a.ar || 0) || b.f.localeCompare(a.f));
  const orden = r.temas.filter(t => t.i?.argentina && !t.nav).sort((a, b) => b.i.argentina - a.i.argentina);
  const suben = r.temas.filter(t => maxCambio(t) >= 10 && !t.cl && !t.nav).sort((a, b) => maxCambio(b) - maxCambio(a));
  const cla = r.temas.filter(t => t.cl?.e === 'volvio' || (t.cl?.e === 'sube' && maxCambio(t) >= 10)).sort((a, b) => (b.cl.e === 'volvio') - (a.cl.e === 'volvio') || maxCambio(b) - maxCambio(a));
  const d = [];
  if (est.length) d.push(`${est.length} ${est.length === 1 ? 'estreno nuevo' : 'estrenos nuevos'}: ${est.slice(0, 4).map(nombre).join(', ')}${est.length > 4 ? ' y más' : ''}.`);
  if (orden[0]) d.push(`Lo que más suena en Argentina: ${orden.slice(0, 3).map(nombre).join(', ')}.`);
  if (suben.length) d.push(`Los que más subieron: ${suben.slice(0, 3).map(t => `${nombre(t)} +${maxCambio(t)}`).join(', ')}.`);
  if (cla.length) d.push(`Clásicos que ${cla[0].cl.e === 'volvio' ? 'volvieron' : 'suben'}: ${cla.slice(0, 3).map(nombre).join(', ')}.`);
  const corto = t => ({ t: t.t, a: t.a, g: t.g, f: t.f, ar: t.ar, cba: t.cba, sube: maxCambio(t) || undefined });
  return { dia: r.dia, destacados: d, fallas: r.fuentes.filter(f => !f.ok).map(f => f.n), estrenos: est.slice(0, 40).map(corto), top: orden.slice(0, 10).map(corto), suben: suben.slice(0, 10).map(corto), clasicos: cla.slice(0, 10).map(corto) };
}
