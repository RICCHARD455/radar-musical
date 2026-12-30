// Uso: node recolector/index.mjs   (completa, dos veces por día)   ·   RONDA=corta: la vuelta del motor, cada 2 horas
import { readFile, writeFile, readdir, mkdir, unlink } from 'node:fs/promises';
import * as F from './fuentes.mjs';
import * as C from './catalogo.mjs';
import { procesar, leerArtistas, fotoDelDia, aTexto, repartir } from './procesar.mjs';
import { marcarNuevos, armarParte } from './parte.mjs';
import { analizar } from './analisis.mjs';
import { crearMotor, turno } from './motor.mjs';
import { anotarVistos, avisar } from './avisos.mjs';
import { verificar } from './fechas.mjs';
import { identificar, LIBRES } from './electronica.mjs';
import { medir } from './medir.mjs';
import { listas } from './listas.mjs';
import { paises, conservar } from './paises.mjs';
import { hoyAR, clave, normArtista, esNavidad, esperar } from './util.mjs';

const raiz = new URL('../', import.meta.url);
// Un cambio que es solo de la página trae este archivo: se publica enseguida, sin volver a leer las fuentes.
if (await unlink(new URL('SOLO_PAGINA', raiz)).then(() => true, () => false)) { console.log(`Solo se publica la página. Países conservados: ${await conservar(raiz, 'https://ricchard455.github.io/radar-musical/')}`); process.exit(0); }
const leer = async (p, def) => { try { return JSON.parse(await readFile(new URL(p, raiz), 'utf8')); } catch (e) { if (def !== undefined && e.code === 'ENOENT') return def; throw e; } };
const corta = process.env.RONDA === 'corta', motor = crearMotor({ previo: await leer('docs/data/motor.json', {}), corta });
const config = await leer('config/config.json'), electro = await leer('docs/data/electronica.json', {});
// Los artistas de cada subgénero electrónico están en docs/data/electronica.json, con su número de iTunes: los usa también la búsqueda de la página.
const deElectro = Object.entries(electro).flatMap(([genero, l]) => l.map(([nombre, id, ar]) => ({ nombre, genero, zona: ar ? 'ar' : 'int', id, electro: LIBRES.includes(genero) ? 0 : 1 }))), yaE = new Set(deElectro.map(a => normArtista(a.nombre)));
const artistas = [...leerArtistas(await leer('config/artistas.json')).filter(a => !yaE.has(normArtista(a.nombre))), ...deElectro];
const cache = await leer('datos/cache.json', {}), fechas = await leer('datos/fechas.json', {}), bpm = await leer('datos/bpm.json', {});
cache.itunes ??= {};
// Se identifica a cada artista en iTunes, hasta 120 por corrida. Con nombres repetidos se elige el que hace electrónica.
await motor.agente('electronica', async () => { const n = await identificar(electro, cache, { cupo: corta ? 40 : 120 }); await writeFile(new URL('docs/data/electronica.json', raiz), '{\n' + Object.entries(electro).map(([g, l]) => JSON.stringify(g) + ':' + JSON.stringify(l)).join(',\n') + '\n}\n'); const v = Object.values(electro).flat(); return { hechas: n, nota: `${v.filter(x => x[1] > 0).length} de ${v.length} artistas identificados` }; });
const listos = new Set(Object.values(electro).flat().filter(x => x[1] > 0).map(x => normArtista(x[0]))), seguir = artistas.filter(a => !yaE.has(normArtista(a.nombre)) || listos.has(normArtista(a.nombre)));
// Fechas ya verificadas a mano contra MusicBrainz (también las usa la página).
for (const [k, f] of Object.entries(await leer('docs/data/fechas.json', {}))) if (!fechas[k]?.mb || fechas[k].fecha.slice(0, 4) !== f.slice(0, 4)) fechas[k] = { fecha: f, mb: hoyAR() };
// Primera semana en el Hot 100 y edición más vieja en Spotify: marcan qué fechas de iTunes hay que revisar primero.
const hasta = await leer('config/hasta.json', {});
const refs = await leer('datos/referencias.json', {});
const empezo = Date.now(), base = await C.abrir(new URL('datos/catalogo/', raiz));
const dia = hoyAR(), desde = hoyAR(new Date(Date.now() - config.aniosDeLanzamientos * 365.25 * 864e5));

// Versiones para DJ: se suman a las ya guardadas.
if (!corta) await motor.agente('dj', async () => {
  const antes = await leer('docs/data/dj.json', []), djs = await F.versionesDJ({ config, antes });
  await writeFile(new URL('docs/data/dj.json', raiz), '[\n' + djs.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  return { hechas: djs.length - antes.length, nota: `${djs.length - antes.length} versiones nuevas, ${djs.length} en total` };
});

// Del catálogo grande se miran solo los estrenos del último año.
const deCatalogo = extra => { const ya = new Set([...artistas, ...extra].map(a => normArtista(a.nombre))); return Object.keys(base.indice).filter(k => !ya.has(k) && cache.itunes?.[k]).slice(0, 700).map(nombre => ({ nombre, corto: true })); };
const lanzamientos = [], senales = [], fuentes = [];
const NOMBRES = { itunes: 'iTunes (estrenos por artista)', deezer: 'Deezer (estrenos por género)', listenbrainz: 'ListenBrainz (estrenos del mundo)', apple: 'Apple Music (qué suena)', kworb: 'Spotify (reproducciones, vía kworb)', shazam: 'Shazam (lo más buscado)', youtube: 'YouTube (vistas)' };
for (const [id, activa] of Object.entries(config.fuentes).sort(([a], [b]) => (a === 'itunes') - (b === 'itunes'))) { // iTunes al final: sigue también a quienes aparecieron en los rankings
  if (!activa || (id === 'youtube' && !process.env.YOUTUBE_API_KEY)) continue; // YouTube es opcional
  try {
    const extra = id === 'itunes' ? F.sumarDeRankings({ senales, artistas, cache }) : [];
    if (extra.length) console.log(`Se siguen ${extra.length} artistas más por estar en los rankings`);
    const r = await F[id]({ config, artistas: corta && id === 'itunes' ? turno([...seguir, ...extra, ...deCatalogo(extra)]) : [...seguir, ...extra, ...deCatalogo(extra)], cache, desde, dia });
    lanzamientos.push(...r.lanzamientos); senales.push(...r.senales);
    const filas = r.lanzamientos.length + r.senales.length;
    fuentes.push({ n: NOMBRES[id], ok: filas > 0, filas, dia: r.senales.find(s => !s.parcial)?.dia ?? dia });
    console.log(`OK    ${NOMBRES[id]}: ${filas}`);
  } catch (e) {
    fuentes.push({ n: NOMBRES[id], ok: false, filas: 0, nota: e.message });
    console.log(`FALLA ${NOMBRES[id]}: ${e.message}`);
  }
}
{ const it = fuentes.find(f => f.n === NOMBRES.itunes), ra = fuentes.filter(f => f !== it), bien = ra.filter(f => f.ok).length;
  motor.anotar('estrenos', { ok: it?.ok ? 1 : 0, hechas: it?.filas ?? 0, nota: `${it?.filas ?? 0} lanzamientos revisados` }); motor.anotar('rankings', { ok: bien ? 1 : 0, hechas: senales.length, nota: `${senales.length} puestos leídos de ${bien} de ${ra.length} fuentes` }); }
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
  if (!cupo || fechas[k]?.visto || fechas[k]?.mb || fechas[k]?.fecha?.length === 10 || esNavidad(s.titulo) || s.fuente.startsWith('youtube') || (s.lanzada && s.lanzada > hace90)) continue;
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
if (!corta) await motor.agente('catalogo', async () => {
  const min = Number(process.env.MINUTOS_CATALOGO) || (!Object.keys(base.indice).length ? 12 : new Date().getUTCHours() < 15 ? 15 : 50);
  const x = await C.ampliar({ base, propios: seguir, seguidos: Object.values(cache.seguidos ?? {}).map(nombre => ({ nombre })), cache, config, dia, hasta: Math.min(Date.now() + min * 6e4, empezo + 62 * 6e4) });
  await base.guardar(); return { hechas: x.hechos, nota: `${x.hechos} artistas leídos, faltan ${x.faltan} de ${x.total}` };
});
const catalogo = base.todas();
if (catalogo.length) fuentes.push({ n: 'Catálogo de canciones (iTunes y kworb)', ok: true, filas: catalogo.length, dia });
for (const x of catalogo) lanzamientos.push({ titulo: x.t, artista: x.a, fecha: x.f, genero: x.g, foto: x.c, sp: x.sp, y: x.y, r: x.r, rt: x.rt, vt: x.vt, tipo: 'tema', fuente: 'iTunes', cat: 1 });

const r = procesar({ lanzamientos, senales, artistas, config, hasta, fechas, bpm, historial, fuentes, dia, generado: new Date().toISOString() });
await motor.agente('fechas', async () => { const x = await verificar({ temas: r.temas, fechas, refs, dia, cupo: 700, hasta: Math.min(Date.now() + (corta ? 10 : new Date().getUTCHours() < 15 ? 5 : 12) * 6e4, empezo + 66 * 6e4) }); return { hechas: x.miradas, nota: `${x.miradas} fechas verificadas, ${x.cambiadas} corregidas; faltan ${x.faltan}` }; });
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
await motor.agente('perfil', async () => { const x = await analizar({ temas: r.temas, dj: djs, datos: analisis, dia, hasta: empezo + 76 * 6e4, ...(corta && { lotes: 40, letras: 80 }) }); return { hechas: x.audio + x.letras, nota: `${x.audio} canciones medidas y ${x.letras} letras miradas` }; });
// Lo que suena y nadie midió: se escucha la muestra de 30 segundos y se calculan tonalidad y BPM.
await motor.agente('oido', async () => { const m = await leer('docs/data/medidas.json', {}), x = await medir({ raiz, temas: r.temas, medidas: m, dia, cache, cupo: 400, hasta: Math.min(Date.now() + (corta ? 12 : new Date().getUTCHours() < 15 ? 8 : 30) * 6e4, empezo + 74 * 6e4) }); await writeFile(new URL('docs/data/medidas.json', raiz), '{\n' + Object.entries(m).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n'); return { hechas: x.bien, nota: `${x.bien} canciones escuchadas, ${x.sin} sin muestra` }; });
await writeFile(new URL('datos/analisis.json', raiz), JSON.stringify(analisis));
// Palabras sueltas de cada letra, para "Palabra clave" en Mis listas.
await writeFile(new URL('docs/data/palabras.json', raiz), '{\n' + Object.entries(analisis.pa ?? {}).filter(x => x[1].length).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
await writeFile(new URL('docs/data/dj.json', raiz), '[\n' + djs.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
await writeFile(new URL('docs/data/parte.json', raiz), JSON.stringify(parte, null, 1));
// Billboard, lo mejor de cada año y premios. Si falla, queda publicado lo anterior.
if (!corta) await motor.agente('tops', async () => { const x = await listas({ raiz, temas: r.temas, hoy: dia }); await writeFile(new URL('docs/data/listas.json', raiz), JSON.stringify(x)); return { hechas: x.hot.semana.length + x.discos.semana.length, nota: `Billboard del ${x.hot.dia.split('-').reverse().join('/')}` }; });
const { hoy, fondo } = repartir(r.temas, dia);
await writeFile(new URL('docs/data/radar.json', raiz), aTexto({ ...r, total: r.temas.length, temas: hoy }));
await writeFile(new URL('docs/data/fondo.json', raiz), '[\n' + fondo.map(t => JSON.stringify(t)).join(',\n') + '\n]\n');
if (corta) console.log(`Países conservados: ${await conservar(raiz, 'https://ricchard455.github.io/radar-musical/')}`);
else await motor.agente('paises', async () => { const n = await paises({ raiz, artistas, config, fechas, bpm, dia, generado: r.generado, analisis }); return { hechas: n, nota: `${n} países con ranking` }; });
// Avisos al celular: solo en las vueltas del motor y si está cargada la llave de Supabase.
if (corta) {
  const vistos = await leer('datos/vistos.json', {}); anotarVistos(r.temas, vistos, dia); await writeFile(new URL('datos/vistos.json', raiz), JSON.stringify(vistos, null, 0).replace(/","/g, '",\n"') + '\n');
  if (process.env.SUPABASE_SECRETA) await motor.agente('avisos', async () => { const x = await avisar({ llave: process.env.SUPABASE_SECRETA.trim(), temas: r.temas, vistos, familias: { 'Electrónica': Object.keys(electro) }, guardarPublica: k => writeFile(new URL('docs/data/push.json', raiz), JSON.stringify({ k }) + '\n') }); return { hechas: x.mandados, nota: `${x.mandados} avisos mandados a ${x.total} celulares${x.fallas ? `, ${x.fallas} no llegaron` : ''}` }; });
}
await writeFile(new URL('docs/data/motor.json', raiz), JSON.stringify(motor.resumen(), null, 1));
await writeFile(new URL('datos/cache.json', raiz), JSON.stringify(cache, null, 1));
await writeFile(new URL('datos/fechas.json', raiz), JSON.stringify(fechas, null, 1));
console.log(`Listo: ${r.temas.length} canciones y discos, ${r.temas.filter(t => t.f).length} con fecha de lanzamiento, ${r.temas.filter(t => t.c).length} con portada, ${r.temas.filter(t => t.rt || t.vt).length} con reproducciones. ${Math.round((Date.now() - empezo) / 6e4)} minutos.`);
