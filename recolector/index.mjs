// Uso: node recolector/index.mjs   (corre una vez por día)
import { readFile, writeFile, readdir, mkdir, unlink } from 'node:fs/promises';
import * as F from './fuentes.mjs';
import * as C from './catalogo.mjs';
import { procesar, leerArtistas, fotoDelDia, aTexto, repartir } from './procesar.mjs';
import { marcarNuevos, armarParte } from './parte.mjs';
import { analizar } from './analisis.mjs';
import { identificar, LIBRES } from './electronica.mjs';
import { medir } from './medir.mjs';
import { listas } from './listas.mjs';
import { paises, conservar } from './paises.mjs';
import { hoyAR, clave, normArtista, esNavidad, esperar } from './util.mjs';

const raiz = new URL('../', import.meta.url);
// Un cambio que es solo de la página trae este archivo: se publica enseguida, sin volver a leer las fuentes.
if (await unlink(new URL('SOLO_PAGINA', raiz)).then(() => true, () => false)) { console.log(`Solo se publica la página. Países conservados: ${await conservar(raiz, 'https://ricchard455.github.io/radar-musical/')}`); process.exit(0); }
const leer = async (p, def) => { try { return JSON.parse(await readFile(new URL(p, raiz), 'utf8')); } catch (e) { if (def !== undefined && e.code === 'ENOENT') return def; throw e; } };
const config = await leer('config/config.json'), electro = await leer('docs/data/electronica.json', {});
// Los artistas de cada subgénero electrónico están en docs/data/electronica.json, con su número de iTunes: los usa también la búsqueda de la página.
const deElectro = Object.entries(electro).flatMap(([genero, l]) => l.map(([nombre, id, ar]) => ({ nombre, genero, zona: ar ? 'ar' : 'int', id, electro: LIBRES.includes(genero) ? 0 : 1 }))), yaE = new Set(deElectro.map(a => normArtista(a.nombre)));
const artistas = [...leerArtistas(await leer('config/artistas.json')).filter(a => !yaE.has(normArtista(a.nombre))), ...deElectro];
const cache = await leer('datos/cache.json', {}), fechas = await leer('datos/fechas.json', {}), bpm = await leer('datos/bpm.json', {});
cache.itunes ??= {};
// Se identifica a cada artista en iTunes, hasta 120 por corrida. Con nombres repetidos se elige el que hace electrónica.
try { const n = await identificar(electro, cache); if (n) console.log(`Electrónica: ${n} artistas identificados`); await writeFile(new URL('docs/data/electronica.json', raiz), '{\n' + Object.entries(electro).map(([g, l]) => JSON.stringify(g) + ':' + JSON.stringify(l)).join(',\n') + '\n}\n'); } catch (e) { console.log('FALLA Electrónica: ' + e.message); }
const listos = new Set(Object.values(electro).flat().filter(x => x[1] > 0).map(x => normArtista(x[0]))), seguir = artistas.filter(a => !yaE.has(normArtista(a.nombre)) || listos.has(normArtista(a.nombre)));
const empezo = Date.now(), base = await C.abrir(new URL('datos/catalogo/', raiz));
const dia = hoyAR(), desde = hoyAR(new Date(Date.now() - config.aniosDeLanzamientos * 365.25 * 864e5));

// Versiones para DJ: se suman a las ya guardadas.
try {
  const antes = await leer('docs/data/dj.json', []), djs = await F.versionesDJ({ config, antes });
  await writeFile(new URL('docs/data/dj.json', raiz), '[\n' + djs.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  console.log(`OK    Versiones para DJ: ${djs.length - antes.length} nuevas`);
} catch (e) { console.log('FALLA Versiones para DJ: ' + e.message); }

// Del catálogo grande se miran solo los estrenos del último año.
const deCatalogo = extra => { const ya = new Set([...artistas, ...extra].map(a => normArtista(a.nombre))); return Object.keys(base.indice).filter(k => !ya.has(k) && cache.itunes?.[k]).slice(0, 700).map(nombre => ({ nombre, corto: true })); };
const lanzamientos = [], senales = [], fuentes = [];
const NOMBRES = { itunes: 'iTunes (estrenos por artista)', deezer: 'Deezer (estrenos por género)', listenbrainz: 'ListenBrainz (estrenos del mundo)', apple: 'Apple Music (qué suena)', kworb: 'Spotify (reproducciones, vía kworb)', shazam: 'Shazam (lo más buscado)', youtube: 'YouTube (vistas)' };
for (const [id, activa] of Object.entries(config.fuentes).sort(([a], [b]) => (a === 'itunes') - (b === 'itunes'))) { // iTunes al final: sigue también a quienes aparecieron en los rankings
  if (!activa || (id === 'youtube' && !process.env.YOUTUBE_API_KEY)) continue; // YouTube es opcional
  try {
    const extra = id === 'itunes' ? F.sumarDeRankings({ senales, artistas, cache }) : [];
    if (extra.length) console.log(`Se siguen ${extra.length} artistas más por estar en los rankings`);
    const r = await F[id]({ config, artistas: [...seguir, ...extra, ...deCatalogo(extra)], cache, desde, dia });
    lanzamientos.push(...r.lanzamientos); senales.push(...r.senales);
    const filas = r.lanzamientos.length + r.senales.length;
    fuentes.push({ n: NOMBRES[id], ok: filas > 0, filas, dia: r.senales.find(s => !s.parcial)?.dia ?? dia });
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

// Catálogo por artista. A la mañana se le da menos tiempo para que el aviso del día salga a horario.
try {
  const min = Number(process.env.MINUTOS_CATALOGO) || (!Object.keys(base.indice).length ? 12 : new Date().getUTCHours() < 15 ? 15 : 50);
  const x = await C.ampliar({ base, propios: seguir, seguidos: Object.values(cache.seguidos ?? {}).map(nombre => ({ nombre })), cache, config, dia, hasta: Math.min(Date.now() + min * 6e4, empezo + 62 * 6e4) });
  await base.guardar();
  console.log(`Catálogo: ${x.hechos} artistas leídos, faltan ${x.faltan} de ${x.total}`);
} catch (e) { console.log('FALLA Catálogo: ' + e.message); }
const catalogo = base.todas();
if (catalogo.length) fuentes.push({ n: 'Catálogo de canciones (iTunes y kworb)', ok: true, filas: catalogo.length, dia });
for (const x of catalogo) lanzamientos.push({ titulo: x.t, artista: x.a, fecha: x.f, genero: x.g, foto: x.c, sp: x.sp, y: x.y, r: x.r, rt: x.rt, vt: x.vt, tipo: 'tema', fuente: 'iTunes', cat: 1 });

const r = procesar({ lanzamientos, senales, artistas, config, fechas, bpm, historial, fuentes, dia, generado: new Date().toISOString() });
marcarNuevos(r, await leer('docs/data/radar.json', null));
const parte = armarParte(r); r.destacados = parte.destacados;

// Portadas que faltan, de a poco: primero lo que suena, después las versiones para DJ.
cache.fotos ??= {};
const djs = await leer('docs/data/dj.json', []), idSp = u => /track\/([A-Za-z0-9]{22})/.exec(u || '')?.[1];
let fotos = 250, malas = 0;
for (const [x, id] of [...r.temas.filter(t => t.s.length && !t.c && t.sp).map(t => [t, t.sp]), ...djs.filter(t => !t.c && idSp(t.u)).map(t => [t, idSp(t.u)])]) {
  if (cache.fotos[id] === undefined && fotos > 0 && malas < 5) { fotos--; try { cache.fotos[id] = await C.fotoSpotify(id); malas = 0; } catch { malas++; } await esperar(300); }
  if (cache.fotos[id]) x.c = cache.fotos[id];
}
const porSp = new Map(r.temas.filter(t => t.sp).map(t => [t.sp, t]));
for (const x of djs) { const t = porSp.get(idSp(x.u)); if (t?.rt) { x.rt = t.rt; x.r = t.r; } }
const analisis = await leer('datos/analisis.json', {});
try { const x = await analizar({ temas: r.temas, dj: djs, datos: analisis, dia }); console.log(`Análisis: ${x.audio} canciones con tonalidad y energía, ${x.letras} letras miradas`); } catch (e) { console.log('FALLA Análisis: ' + e.message); }
// Lo que suena y nadie midió: se escucha la muestra de 30 segundos y se calculan tonalidad y BPM.
try { const m = await leer('docs/data/medidas.json', {}), x = await medir({ raiz, temas: r.temas, medidas: m, dia, cache, cupo: 400, hasta: Math.min(Date.now() + (new Date().getUTCHours() < 15 ? 8 : 30) * 6e4, empezo + 74 * 6e4) }); await writeFile(new URL('docs/data/medidas.json', raiz), '{\n' + Object.entries(m).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n'); console.log(`OK    BPM y tonalidad: ${x.bien} canciones escuchadas, ${x.sin} sin muestra`); } catch (e) { console.log('FALLA BPM y tonalidad: ' + e.message); }
await writeFile(new URL('datos/analisis.json', raiz), JSON.stringify(analisis));
await writeFile(new URL('docs/data/dj.json', raiz), '[\n' + djs.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
await writeFile(new URL('docs/data/parte.json', raiz), JSON.stringify(parte, null, 1));
// Billboard, lo mejor de cada año y premios. Si falla, queda publicado lo anterior.
try { const x = await listas({ raiz, temas: r.temas, hoy: dia }); await writeFile(new URL('docs/data/listas.json', raiz), JSON.stringify(x)); console.log(`OK    Tops: Billboard del ${x.hot.dia} y ${x.premios.length} premios`); } catch (e) { console.log('FALLA Tops: ' + e.message); }
const { hoy, fondo } = repartir(r.temas, dia);
await writeFile(new URL('docs/data/radar.json', raiz), aTexto({ ...r, total: r.temas.length, temas: hoy }));
await writeFile(new URL('docs/data/fondo.json', raiz), '[\n' + fondo.map(t => JSON.stringify(t)).join(',\n') + '\n]\n');
try { console.log(`Países: ${await paises({ raiz, artistas, config, fechas, bpm, dia, generado: r.generado, analisis })} con ranking`); } catch (e) { console.log('FALLA Países: ' + e.message); }
await writeFile(new URL('datos/cache.json', raiz), JSON.stringify(cache, null, 1));
await writeFile(new URL('datos/fechas.json', raiz), JSON.stringify(fechas, null, 1));
console.log(`Listo: ${r.temas.length} canciones y discos, ${r.temas.filter(t => t.f).length} con fecha de lanzamiento, ${r.temas.filter(t => t.c).length} con portada, ${r.temas.filter(t => t.rt || t.vt).length} con reproducciones. ${Math.round((Date.now() - empezo) / 6e4)} minutos.`);
