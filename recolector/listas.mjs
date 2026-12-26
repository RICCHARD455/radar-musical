// Tops por año y premios. Billboard se lee de un archivo público con todas las semanas (canciones desde 1958, álbumes desde 1967).
// El top de cada año es una cuenta propia, no el oficial: cada semana suma 100 / (puesto + 4), de fines de noviembre a fines de noviembre, como el año de Billboard.
import { readFile } from 'node:fs/promises';
import { limpiar, normTitulo, normArtista, primerArtista, esNavidad } from './util.mjs';

const BASE = 'https://raw.githubusercontent.com/utdata/rwd-billboard-data/main/data-out/';
export const artistaCorto = a => a.replace(/\s*\b(featuring|feat\.|ft\.|with|duet with|starring)\s.*$/i, '').trim() || a;
export const idLista = (t, a, disco) => normTitulo(t) + '|' + normArtista(primerArtista(artistaCorto(a.replace(/^Ke\$ha/i, 'Kesha'))).replace(/^(.*) \/ .*$/, '$1')) + (disco ? '|disco' : '');
const navidad = t => esNavidad(t) || /\b(holiday|navidena|noel|mistletoe|reindeer|feliz navidad)\b/.test(limpiar(t));

export function leerCSV(texto) {
  const filas = []; let f = [], c = '', q = false;
  for (let i = 0; i < texto.length; i++) {
    const x = texto[i];
    if (q) { if (x === '"') { if (texto[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"') q = true; else if (x === ',') { f.push(c); c = ''; }
    else if (x === '\n') { f.push(c.replace(/\r$/, '')); filas.push(f); f = []; c = ''; } else c += x;
  }
  if (c || f.length) { f.push(c); filas.push(f); }
  const cab = filas.shift(); return filas.filter(x => x.length === cab.length).map(x => Object.fromEntries(cab.map((k, i) => [k, x[i]])));
}
const anioDe = d => +d.slice(0, 4) + (d.slice(5) >= '11-20' ? 1 : 0);
/* Devuelve { dia, semana: [[título, artista, puesto, anterior, semanas]], anios: { 2026: [[título, artista]] } } */
export function resumir(filas, { hoy, max = 100, disco = false }) {
  const F = filas.map(x => ({ d: x.chart_week, p: +x.current_week, t: x.title, a: x.performer, l: +x.last_week || 0, w: +x.wks_on_chart || 0 })).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.d) && x.p > 0 && x.t && x.a && x.d <= hoy.slice(0, 8) + '31');
  if (!F.length) throw new Error('vino vacío');
  const dia = F.reduce((m, x) => x.d > m ? x.d : m, ''), suma = {};
  for (const x of F) {
    const y = anioDe(x.d); if (y > +hoy.slice(0, 4) || navidad(x.t)) continue;
    const m = suma[y] ??= new Map(), k = idLista(x.t, x.a, disco), v = m.get(k) ?? { s: 0, t: x.t, a: x.a }; v.s += 100 / (x.p + 4); m.set(k, v);
  }
  const anios = Object.fromEntries(Object.entries(suma).map(([y, m]) => [y, [...m.values()].sort((a, b) => b.s - a.s).slice(0, max).map(x => [x.t, x.a])]));
  return { dia, semana: F.filter(x => x.d === dia).sort((a, b) => a.p - b.p).map(x => [x.t, x.a, x.p, x.l, x.w]), anios };
}
export function leerPremios(texto) {
  const sal = []; let c = null;
  for (const l of texto.split('\n')) {
    if (l.startsWith('## ')) { const [id, cat, n, nc] = l.slice(3).split('|'); sal.push(c = { id, cat, n, nc, disco: cat === 'album' ? 1 : undefined, anios: {} }); continue; }
    const m = /^(\d{4})(\?)?: (.+)$/.exec(l); if (!m || !c) continue;
    c.anios[m[1]] = m[3].split('; ').map((x, i) => { const j = x.lastIndexOf(' - '); return [x.slice(0, j), x.slice(j + 3), i || m[2] ? 0 : 1]; });
  }
  return sal;
}
// Le pone a cada renglón el id, y el género y la foto que ya tiene el catálogo.
function vestir(l, disco, porId, gen) {
  return l.map(([t, a, ...r]) => { const id = idLista(t, a, disco), y = porId.get(id), g = y?.g && y.g !== 'Otros' ? y.g : gen.get(id.split('|')[1]); return { id, t, a: a.replace(/ Featuring /i, ' feat. '), g: g || undefined, r: r.length ? r : undefined }; });
}
export async function listas({ raiz, temas, hoy, bajar = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(180000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); } }) {
  const porId = new Map(temas.map(t => [t.id, t])), cuenta = {};
  for (const t of temas) if (t.g && t.g !== 'Otros') { const c = cuenta[t.id.split('|')[1]] ??= {}; c[t.g] = (c[t.g] || 0) + 1; }
  const gen = new Map(Object.entries(cuenta).map(([a, c]) => [a, Object.entries(c).sort((x, y) => y[1] - x[1])[0][0]]));
  const v = (l, d) => vestir(l, d, porId, gen), todos = (o, d) => Object.fromEntries(Object.entries(o).map(([y, l]) => [y, v(l, d)]));
  const h = resumir(leerCSV(await bajar(BASE + 'hot-100-current.csv')), { hoy }), b = resumir(leerCSV(await bajar(BASE + 'billboard-200-current.csv')), { hoy, disco: true });
  const premios = leerPremios(await readFile(new URL('datos/premios.txt', raiz), 'utf8')).map(p => ({ ...p, anios: todos(p.anios, !!p.disco) }));
  return { version: 1, hot: { dia: h.dia, semana: v(h.semana), anios: todos(h.anios) }, discos: { dia: b.dia, semana: v(b.semana, true), anios: todos(b.anios, true) }, premios };
}
