// Junta lo que trajeron las fuentes, une la misma canción y arma los listados propios.
import { clave, normArtista, primerArtista, limpiar, esNavidad, diasEntre } from './util.mjs';

export function leerArtistas(json) {
  const lista = [];
  for (const [genero, zonas] of Object.entries(json)) if (genero[0] !== '_')
    for (const [zona, nombres] of Object.entries(zonas)) for (const nombre of nombres) lista.push({ nombre, genero, zona });
  return lista;
}

const REGLAS = [[/cuarteto/, 'Cuarteto'], [/rkt|turreo|cachengue/, 'RKT y turreo'], [/cumbia/, 'Cumbia'], [/folklore|chacarera|zamba|chamame|folclor/, 'Folklore'],
  [/corrido|banda|regional mexic|musica mexicana|norteno/, 'Regional mexicano'], [/reggaeton|urbano|urban|dembow/, 'Reggaetón y urbano'], [/hip.?hop|rap|trap/, 'Trap y rap'],
  [/electr|dance|house|techno|trance|dubstep|edm/, 'Electrónica'], [/rock|metal|punk|altern|indie/, 'Rock e indie'], [/pop/, 'Pop'], [/latin/, 'Latina (sin precisar)']];
export const generoDeTexto = s => { const t = limpiar(s); return REGLAS.find(([r]) => r.test(t))?.[1] ?? 'Otros'; };

export const puntos = (p, n) => p ? Math.max(0, 100 * (1 - Math.log(p) / Math.log(n + 1))) : 0;
const mediana = v => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };

/* ¿Volvió? Compara los últimos 7 días con los 56 anteriores. historial: [{dia, puestos:{fuente:{clave:puesto}}}] del más viejo al más nuevo */
export function volvio(k, fuente, total, historial) {
  const con = historial.filter(h => h.puestos[fuente]);
  if (con.length < 63) return null;
  const serie = con.slice(-63).map(h => h.puestos[fuente][k] ?? 0);
  const antes = serie.slice(0, 56), ahora = serie.slice(56);
  const base = mediana(antes.map(p => puntos(p, total))), actual = ahora.reduce((s, p) => s + puntos(p, total), 0) / 7;
  const d7 = ahora.filter(Boolean).length, d56 = antes.filter(Boolean).length;
  if (d56 <= 5 && d7 >= 3) return 'reapareció después de semanas afuera';
  if (base > 0 && actual >= 1.5 * base && actual - base >= 10 && d7 >= 5) return 'creció fuerte frente a sus últimas 8 semanas';
  return null;
}

export function procesar({ lanzamientos, senales, artistas, config, fechas = {}, bpm = {}, historial = [], fuentes = [], dia, generado }) {
  const porArtista = new Map(artistas.map(a => [normArtista(a.nombre), a]));
  const temas = new Map();
  const obtener = x => {
    const k = clave(x.titulo, x.artista) + (x.tipo === 'disco' ? '|disco' : '');
    if (!temas.has(k)) temas.set(k, { id: k, t: x.titulo, a: x.artista, f: null, tipo: x.tipo ?? 'tema', s: [], _g: '', de: [] });
    const o = temas.get(k);
    if (x.artista.length > o.a.length) o.a = x.artista;
    if (x.genero) o._g += ' ' + x.genero;
    return o;
  };
  // Un 1.º de enero casi siempre significa "solo se sabe el año". Entre "2003" y "2003-09-29" gana la completa.
  const fecha = (o, f) => {
    f = f?.replace(/-01-01$/, ''); if (!f) return;
    if (!o.f || (o.f.startsWith(f) ? false : f.startsWith(o.f) || f < o.f)) o.f = f;
  };

  for (const x of lanzamientos) { const o = obtener(x); fecha(o, x.fecha); if (!o.de.includes(x.fuente)) o.de.push(x.fuente); if (x.zona === 'argentina') o.ar = 1; }
  for (const x of senales) {
    const o = obtener(x);
    fecha(o, x.lanzada);
    if (x.video) o.yt = x.video;
    if (o.s.some(s => s.k === x.fuente)) continue;
    o.s.push({ k: x.fuente, n: x.nombre, amb: x.ambito, p: x.puesto, tot: x.total, c: x.cambio ?? null, r: x.reproducciones ?? null, ac: x.acumuladas ?? undefined, v: x.vistas ?? null, d: x.diasEnRanking ?? null, parcial: x.parcial || undefined });
  }

  // Fuentes que cuentan para el índice propio de cada ámbito (Shazam mide búsquedas, no escuchas).
  const enIndice = amb => [...new Set(senales.filter(s => s.ambito === amb && !s.parcial && !s.fuente.startsWith('shazam')).map(s => s.fuente))];
  const base = { argentina: enIndice('argentina'), global: enIndice('global') };

  const salida = [];
  for (const o of temas.values()) {
    const partes = [o.a, ...o.a.split(/\s*(?:,|&| x )\s*/i)].map(normArtista);
    const conocidos = partes.map(p => porArtista.get(p)).filter(Boolean);
    const principal = porArtista.get(normArtista(o.a)) ?? porArtista.get(normArtista(primerArtista(o.a)));
    const texto = limpiar(o.t + ' ' + o._g);
    o.g = /\brkt\b/.test(limpiar(o.t)) ? 'RKT y turreo' : /version cumbia/.test(texto) ? 'Cumbia' : principal?.genero ?? conocidos[0]?.genero ?? generoDeTexto(o._g);
    if (o.g === 'Latina (sin precisar)' && conocidos[0]) o.g = conocidos[0].genero;
    if (conocidos.some(c => c.zona === 'cba')) o.cba = 1;
    if (o.cba || conocidos.some(c => c.zona === 'ar')) o.na = 1; // artista argentino
    if (o.cba || conocidos.some(c => c.zona === 'ar') || o.s.some(s => s.amb === 'argentina')) o.ar = 1;
    if (esNavidad(o.t)) o.nav = 1;

    const extra = fechas[o.id];
    if (extra?.fecha && !(extra.aprox && o.f)) { fecha(o, extra.fecha); if (extra.aprox) o.fa = 1; }
    if (bpm[o.id]) o.b = bpm[o.id];
    if (extra?.antesDe && !(o.f && o.f < extra.antesDe + '-01-01')) { o.f = null; o.antesDe = extra.antesDe; }

    o.i = {};
    for (const amb of ['argentina', 'global']) if (base[amb].length) {
      const v = base[amb].reduce((s, k) => { const x = o.s.find(y => y.k === k); return s + (x ? puntos(x.p, x.tot) : 0); }, 0) / base[amb].length;
      if (v > 0) o.i[amb] = Math.round(v * 10) / 10;
    }

    const edad = o.f ? diasEntre(o.f, dia) / 365.25 : o.antesDe ? +dia.slice(0, 4) - o.antesDe : null;
    if (edad >= config.aniosParaSerClasico && !o.nav && o.s.length) {
      const motivos = o.s.filter(s => !s.parcial).map(s => volvio(o.id, s.k, s.tot, historial)).filter(Boolean);
      const sube = o.s.some(s => s.c > 0), shazam = o.s.some(s => s.k.startsWith('shazam'));
      o.cl = { e: motivos.length ? 'volvio' : sube ? 'sube' : shazam ? 'buscada' : 'suena', m: motivos[0] };
    }
    delete o._g; if (!o.de.length) delete o.de;
    const enPeriodo = o.f && diasEntre(o.f, dia) <= config.aniosDeLanzamientos * 365.25 && diasEntre(o.f, dia) >= 0;
    if (enPeriodo || o.s.length) salida.push(o);
  }
  salida.sort((a, b) => (b.f ?? '').localeCompare(a.f ?? '') || a.t.localeCompare(b.t));
  return { version: 1, generado, dia, diasHistorial: historial.length, fuentes, temas: salida };
}

export function fotoDelDia(dia, senales) {
  const puestos = {};
  for (const s of senales) if (!s.parcial) (puestos[s.fuente] ??= {})[clave(s.titulo, s.artista)] ??= s.puesto;
  return { dia, puestos };
}
export const aTexto = r => JSON.stringify({ ...r, temas: undefined }).slice(0, -1) + ',"temas":[\n' + r.temas.map(t => JSON.stringify(t)).join(',\n') + '\n]}\n';
