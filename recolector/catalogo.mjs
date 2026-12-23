// Catálogo de canciones por artista: fecha, género y portada (iTunes) + reproducciones de Spotify y vistas de YouTube (kworb.net).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pedir, esperar, normArtista, normTitulo, clave } from './util.mjs';
import { partirVideo } from './fuentes.mjs';

const txt = s => s.replace(/<[^>]+>/g, '').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const num = s => Number((s || '').replace(/[^\d]/g, '')) || 0;
const filas = html => [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map(m => [...m[1].matchAll(/<td[^>]*>(.*?)(?=<td|<\/td>|$)/gs)].map(c => c[1]));

/* Guarda solo la parte que cambia de la dirección de la portada. */
export const foto = u => !u ? undefined : /\/image\/thumb\/(.+)\/\d+x\d+[a-z-]*\.\w+$/.exec(u)?.[1] ?? u;

export const leerRanking = html => [...html.matchAll(/artist\/([A-Za-z0-9]{22})(?:_songs)?\.html"[^>]*>([^<]+)</g)].map(m => ({ sp: m[1], nombre: txt(m[2]) }));
export function leerCanciones(html) {
  const canciones = [];
  for (const c of filas(html)) {
    const sp = /track\/([A-Za-z0-9]{22})/.exec(c[0] ?? '')?.[1]; if (!sp || c.length < 3) continue;
    canciones.push({ sp, titulo: txt(c[0]).replace(/^\*\s*/, ''), total: num(c[1]), diario: num(c[2]) });
  }
  return { canciones, yt: /youtube\/artist\/([^"\/]+)\.html/.exec(html)?.[1] ?? null };
}
export function leerVideos(html) {
  const l = [];
  for (const c of filas(html)) { const y = /video\/([\w-]{11})\.html/.exec(c[0] ?? '')?.[1]; if (y && c.length >= 3) l.push({ y, titulo: partirVideo(txt(c[0]), '').titulo, vistas: num(c[1]) }); }
  return l;
}

/* Une las canciones de un artista con sus reproducciones. Se queda con las más escuchadas. */
export function armarArtista({ temas, canciones = [], videos = [], max }) {
  const mejor = (l, v) => { const m = new Map(); for (const x of l) { const k = normTitulo(x.titulo); if (!m.has(k) || x[v] > m.get(k)[v]) m.set(k, x); } return m; };
  const S = mejor(canciones, 'total'), V = mejor(videos, 'vistas'), sal = new Map();
  for (const x of temas) {
    const k = clave(x.trackName, x.artistName), f = x.releaseDate?.slice(0, 10), v = sal.get(k);
    if (v) { if (f && f < v.f) v.f = f; continue; }
    const s = S.get(normTitulo(x.trackName)), y = V.get(normTitulo(x.trackName));
    sal.set(k, { t: x.trackName, a: x.artistName, f, g: x.primaryGenreName, c: foto(x.artworkUrl100), sp: s?.sp, r: s?.diario || undefined, rt: s?.total || undefined, vt: y?.vistas, y: y?.y });
  }
  const p = x => (x.rt || 0) + (x.vt || 0);
  return [...sal.values()].filter(x => x.f).map((x, i) => [x, i]).sort((a, b) => p(b[0]) - p(a[0]) || a[1] - b[1]).slice(0, max).map(x => x[0]);
}

const trozo = k => { let h = 0; for (const c of k) h = (h * 31 + c.codePointAt(0)) >>> 0; return (h % 64).toString().padStart(2, '0'); };
export async function abrir(dir) {
  const leer = async (f, d) => { try { return JSON.parse(await readFile(new URL(f, dir), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return d; throw e; } };
  await mkdir(dir, { recursive: true });
  const indice = await leer('indice.json', {}), trozos = {}, tocados = new Set();
  for (let i = 0; i < 64; i++) { const n = String(i).padStart(2, '0'); trozos[n] = await leer(n + '.json', {}); }
  return {
    indice, poner(k, filas) { const n = trozo(k); trozos[n][k] = filas; tocados.add(n); },
    todas: () => Object.values(trozos).flatMap(t => Object.values(t).flat()),
    async guardar() {
      for (const n of tocados) await writeFile(new URL(n + '.json', dir), '{\n' + Object.entries(trozos[n]).map(([k, f]) => JSON.stringify(k) + ':[\n' + f.map(x => JSON.stringify(x)).join(',\n') + ']').join(',\n') + '\n}\n');
      await writeFile(new URL('indice.json', dir), JSON.stringify(indice, null, 1));
    },
  };
}

/* Avanza hasta que se acaba el tiempo: primero artistas nunca vistos (en el orden recibido), después los que hace más de 7 días que no se miran. */
export async function ampliar({ base, propios, seguidos, cache, config, dia, hasta, pausa = 3200 }) {
  const ranking = leerRanking(await pedir('https://kworb.net/spotify/artists.html', 'text'));
  const spDe = new Map(ranking.map(x => [normArtista(x.nombre), x.sp])), lista = new Map();
  for (const a of propios) lista.set(normArtista(a.nombre), { nombre: a.nombre, max: a.zona === 'int' ? 40 : 80 });
  for (const a of [...seguidos, ...ranking]) { const k = normArtista(a.nombre); if (k && !lista.has(k) && lista.size < (config.artistasCatalogo ?? 1200)) lista.set(k, { nombre: a.nombre, max: 30 }); }
  const viejo = new Date(Date.parse(dia) - 7 * 864e5).toISOString().slice(0, 10), I = base.indice;
  const cola = [...lista.keys()].filter(k => !I[k] || I[k] <= viejo).sort((a, b) => (I[a] || '').localeCompare(I[b] || ''));
  cache.itunes ??= {};
  let hechos = 0, fallos = 0;
  for (let i = 0; i < cola.length && Date.now() < hasta && fallos < 5; i += 10) {
    const grupo = cola.slice(i, i + 10);
    try {
      for (const k of grupo) if (!(k in cache.itunes)) {
        const r = await pedir(`https://itunes.apple.com/search?term=${encodeURIComponent(lista.get(k).nombre)}&country=AR&media=music&entity=musicArtist&limit=5`);
        cache.itunes[k] = r.results.find(x => normArtista(x.artistName) === k)?.artistId ?? null; await esperar(pausa);
      }
      const ids = grupo.map(k => cache.itunes[k]).filter(Boolean), por = {};
      if (ids.length) {
        const r = await pedir(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=AR&entity=song&limit=200`); let actual = 0;
        for (const x of r.results) { if (x.wrapperType === 'artist') actual = x.artistId; else if (x.kind === 'song') (por[actual] ??= []).push(x); }
        await esperar(pausa);
      }
      for (const k of grupo) {
        const temas = por[cache.itunes[k]] ?? []; let c = { canciones: [] }, videos = [];
        if (temas.length && spDe.has(k)) {
          c = leerCanciones(await pedir(`https://kworb.net/spotify/artist/${spDe.get(k)}_songs.html`, 'text', 2).catch(() => '')); await esperar(pausa / 4);
          if (c.yt) { videos = leerVideos(await pedir(`https://kworb.net/youtube/artist/${c.yt}.html`, 'text', 1).catch(() => '')); await esperar(pausa / 4); }
        }
        if (temas.length) base.poner(k, armarArtista({ temas, ...c, videos, max: lista.get(k).max }));
        I[k] = dia; hechos++;
      }
      fallos = 0;
    } catch (e) { fallos++; console.log('Catálogo, reintento: ' + e.message); await esperar(pausa * 6); }
  }
  return { hechos, faltan: Math.max(0, [...lista.keys()].filter(k => !I[k]).length), total: lista.size };
}

/* Portada de una canción de Spotify que no tiene otra. */
export async function fotoSpotify(id) { return (await pedir('https://open.spotify.com/oembed?url=' + encodeURIComponent('https://open.spotify.com/track/' + id), 'json', 1)).thumbnail_url ?? null; }
