// Uso: node recolector/index.mjs   (corre una vez por día)
import { readFile, writeFile, readdir, mkdir, unlink } from 'node:fs/promises';
import * as F from './fuentes.mjs';
import { procesar, leerArtistas, fotoDelDia, aTexto } from './procesar.mjs';
import { marcarNuevos, armarParte } from './parte.mjs';
import { hoyAR, clave, esNavidad, esperar } from './util.mjs';

const raiz = new URL('../', import.meta.url);
const leer = async (p, def) => { try { return JSON.parse(await readFile(new URL(p, raiz), 'utf8')); } catch (e) { if (def !== undefined && e.code === 'ENOENT') return def; throw e; } };
const config = await leer('config/config.json'), artistas = leerArtistas(await leer('config/artistas.json'));
const cache = await leer('datos/cache.json', {}), fechas = await leer('datos/fechas.json', {}), bpm = await leer('datos/bpm.json', {});
const dia = hoyAR(), desde = hoyAR(new Date(Date.now() - config.aniosDeLanzamientos * 365.25 * 864e5));

// Versiones para DJ: se suman a las ya guardadas.
try {
  const antes = await leer('docs/data/dj.json', []), djs = await F.versionesDJ({ config, antes });
  await writeFile(new URL('docs/data/dj.json', raiz), '[\n' + djs.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  console.log(`OK    Versiones para DJ: ${djs.length - antes.length} nuevas`);
} catch (e) { console.log('FALLA Versiones para DJ: ' + e.message); }

const lanzamientos = [], senales = [], fuentes = [];
const NOMBRES = { itunes: 'iTunes (estrenos por artista)', deezer: 'Deezer (estrenos por género)', listenbrainz: 'ListenBrainz (estrenos del mundo)', apple: 'Apple Music (qué suena)', kworb: 'Spotify (reproducciones, vía kworb)', youtube: 'YouTube (vistas)' };
for (const [id, activa] of Object.entries(config.fuentes).sort(([a], [b]) => (a === 'itunes') - (b === 'itunes'))) { // iTunes al final: sigue también a quienes aparecieron en los rankings
  if (!activa || (id === 'youtube' && !process.env.YOUTUBE_API_KEY)) continue; // YouTube es opcional
  try {
    const extra = id === 'itunes' ? F.sumarDeRankings({ senales, artistas, cache }) : [];
    if (extra.length) console.log(`Se siguen ${extra.length} artistas más por estar en los rankings`);
    const r = await F[id]({ config, artistas: [...artistas, ...extra], cache, desde, dia });
    lanzamientos.push(...r.lanzamientos); senales.push(...r.senales);
    const filas = r.lanzamientos.length + r.senales.length;
    fuentes.push({ n: NOMBRES[id], ok: filas > 0, filas, dia: r.senales[0]?.dia ?? dia });
    console.log(`OK    ${NOMBRES[id]}: ${filas}`);
  } catch (e) {
    fuentes.push({ n: NOMBRES[id], ok: false, filas: 0, nota: e.message });
    console.log(`FALLA ${NOMBRES[id]}: ${e.message}`);
  }
}
if (!lanzamientos.length && !senales.length) { console.error('Ninguna fuente respondió. No se toca lo publicado.'); process.exit(1); }

// Archivo propio: todo lanzamiento visto alguna vez se conserva, aunque la fuente deje de mostrarlo.
const archivo = new Map((await leer('datos/lanzamientos.json', [])).map(x => [clave(x.titulo, x.artista) + '|' + x.tipo, x]));
const nuevosHoy = lanzamientos.length;
for (const l of (await readFile(new URL('datos/catalogo.txt', raiz), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean)) {
  const [titulo, artista, fecha] = l.split('|'), k = clave(titulo, artista) + '|tema';
  if (!archivo.has(k)) archivo.set(k, { titulo, artista, fecha, tipo: 'tema', fuente: 'Spotify' });
}
for (const x of lanzamientos) {
  const k = clave(x.titulo, x.artista) + '|' + x.tipo, v = archivo.get(k);
  if (!v || (x.fecha.startsWith(v.fecha) || (x.fecha < v.fecha && !v.fecha.startsWith(x.fecha)))) archivo.set(k, { ...v, ...x });
}
lanzamientos.length = 0; for (const x of archivo.values()) lanzamientos.push(x);
await writeFile(new URL('datos/lanzamientos.json', raiz), '[\n' + lanzamientos.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log(`Archivo: ${lanzamientos.length} lanzamientos (${nuevosHoy} leídos hoy)`);

// Averigua de a poco la fecha original de lo que suena y no la trae.
let cupo = 80;
const hace90 = hoyAR(new Date(Date.now() - 90 * 864e5));
for (const s of senales) {
  const k = clave(s.titulo, s.artista);
  if (!cupo || fechas[k]?.visto || fechas[k]?.fecha?.length === 10 || esNavidad(s.titulo) || s.fuente.startsWith('youtube') || (s.lanzada && s.lanzada > hace90)) continue;
  try { const f = await F.fechaOriginal(s.titulo, s.artista); fechas[k] = f ? { fecha: f, visto: dia } : { ...fechas[k], visto: dia }; } catch { break; }
  cupo--; await esperar(3200);
}

await mkdir(new URL('datos/historial/', raiz), { recursive: true });
await writeFile(new URL(`datos/historial/${dia}.json`, raiz), JSON.stringify(fotoDelDia(dia, senales)));
const archivos = (await readdir(new URL('datos/historial/', raiz))).filter(f => f.endsWith('.json')).sort();
for (const f of archivos.splice(0, Math.max(0, archivos.length - 400))) await unlink(new URL('datos/historial/' + f, raiz));
const historial = [];
for (const f of archivos.slice(-90)) historial.push(await leer('datos/historial/' + f));

const r = procesar({ lanzamientos, senales, artistas, config, fechas, bpm, historial, fuentes, dia, generado: new Date().toISOString() });
marcarNuevos(r, await leer('docs/data/radar.json', null));
const parte = armarParte(r); r.destacados = parte.destacados;
await writeFile(new URL('docs/data/parte.json', raiz), JSON.stringify(parte, null, 1));
await writeFile(new URL('docs/data/radar.json', raiz), aTexto(r));
await writeFile(new URL('datos/cache.json', raiz), JSON.stringify(cache, null, 1));
await writeFile(new URL('datos/fechas.json', raiz), JSON.stringify(fechas, null, 1));
console.log(`Listo: ${r.temas.length} canciones y discos, ${r.temas.filter(t => t.f).length} con fecha de lanzamiento.`);
