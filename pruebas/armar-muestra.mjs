// Arma docs/data/radar.json con los datos reales leídos a mano el 23/12/2026, pasando por el mismo procesador.
import { readFile, writeFile } from 'node:fs/promises';
import { procesar, leerArtistas, aTexto } from '../recolector/procesar.mjs';
const u = p => new URL(p, import.meta.url);
const filas = async f => (await readFile(u('muestra/' + f), 'utf8')).trim().split('\n').map(l => l.split('|'));
const json = async p => JSON.parse(await readFile(u(p), 'utf8'));
const S = [], L = [];
for (const [f, nombre, ambito] of [['spotify_ar', 'Spotify Argentina', 'argentina'], ['spotify_global', 'Spotify global', 'global']])
  for (const [p, c, titulo, artista, d, r, ac] of await filas(f + '.txt')) S.push({ titulo, artista, fuente: f, nombre, ambito, puesto: +p, cambio: c === '' ? null : +c, total: 200, diasEnRanking: d === '' ? null : +d, reproducciones: +r, acumuladas: +ac });
for (const [p, titulo, artista, lanzada] of await filas('apple_ar.txt')) S.push({ titulo, artista, lanzada, fuente: 'apple_ar', nombre: 'Apple Music Argentina', ambito: 'argentina', puesto: +p, total: 100 });
const P = { us: 'Estados Unidos', es: 'España', mx: 'México' };
for (const [pais, p, titulo, artista, lanzada, genero] of await filas('apple_otros.txt')) S.push({ titulo, artista, lanzada, genero, fuente: 'apple_' + pais, nombre: 'Apple Music ' + P[pais], ambito: 'global', puesto: +p, total: 100, parcial: true });
for (const [p, titulo, artista, c] of await filas('youtube_ar.txt')) S.push({ titulo, artista, fuente: 'youtube_ar', nombre: 'YouTube Argentina', ambito: 'argentina', puesto: +p, cambio: c === '' ? null : +c, total: 30 });
for (const [p, titulo, artista] of await filas('shazam_ar.txt')) S.push({ titulo, artista, fuente: 'shazam_ar', nombre: 'Shazam Argentina', ambito: 'argentina', puesto: +p, total: 200 });
for (const [titulo, artista, fecha, genero] of await filas('discos_ar.txt')) L.push({ titulo, artista, fecha, genero, tipo: 'disco', zona: 'argentina', fuente: 'Apple Music' });
for (const [titulo, artista, fecha] of await filas('fechas_apple.txt')) L.push({ titulo, artista, fecha, tipo: 'tema', fuente: 'Apple Music' });
// Año de edición verificado en el catálogo de Spotify (búsqueda por artista y año).
for (const [titulo, artista, fecha] of await filas('por_anio.txt')) L.push({ titulo, artista, fecha, tipo: 'tema', fuente: 'Spotify' });
const fuentes = [
  { n: 'Spotify (año de edición, BPM y versiones para DJ)', ok: true, filas: L.length - 64, dia: '2026-12-23' },
  { n: 'Spotify Argentina (reproducciones, vía kworb)', ok: true, filas: 200, dia: '2026-12-21' }, { n: 'Spotify global (reproducciones, vía kworb)', ok: true, filas: 100, dia: '2026-12-21' },
  { n: 'Apple Music (Argentina y fechas de Uruguay, Paraguay, EE.UU. y Reino Unido)', ok: true, filas: 519, dia: '2026-12-23' }, { n: 'Apple Music EE.UU., España y México (solo estrenos)', ok: true, filas: 44, dia: '2026-12-23' },
  { n: 'YouTube Argentina (vía kworb)', ok: true, filas: 23, dia: '2026-12-22' }, { n: 'Shazam Argentina', ok: true, filas: 50, nota: 'la página no publica la fecha' }];
const r = procesar({ lanzamientos: L, senales: S, artistas: leerArtistas(await json('../config/artistas.json')), config: await json('../config/config.json'), fechas: await json('../datos/fechas.json'), bpm: await json('../datos/bpm.json'), fuentes, dia: '2026-12-23', generado: '2026-12-23T14:30:00Z' });
r.muestra = 1;
await writeFile(u('../docs/data/radar.json'), aTexto(r));
const c = (f) => r.temas.filter(f).length;
console.log({ total: r.temas.length, conFecha: c(t => t.f), conReproducciones: c(t => t.s.some(s => s.r)), fechaMasVieja: r.temas.map(t => t.f).filter(Boolean).sort()[0], cba: c(t => t.cba), clasicos: c(t => t.cl), nav: c(t => t.nav) });
const g = {}; r.temas.forEach(t => g[t.g] = (g[t.g] || 0) + 1); console.log(g);
console.log(r.temas.filter(t => t.g === 'Otros' || t.g.startsWith('Latina')).map(t => t.t + ' — ' + t.a).join('\n'));
console.log('CLASICOS', r.temas.filter(t => t.cl).map(t => `${t.t} — ${t.a} ${t.f ?? '<=' + t.antesDe} ${t.cl.e}`));
console.log('CBA', r.temas.filter(t => t.cba).map(t => `${t.t} — ${t.a} ${t.f}`));
console.log('TOP AR', r.temas.filter(t => t.i.argentina).sort((a, b) => b.i.argentina - a.i.argentina).slice(0, 12).map(t => `${t.i.argentina} ${t.t} [${t.s.map(s => s.k + s.p)}]`));
