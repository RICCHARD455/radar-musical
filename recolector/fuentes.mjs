// Cada fuente devuelve { lanzamientos: [...], senales: [...] }. Si una falla, las demás siguen.
import { pedir, esperar, normArtista, normTitulo, clave, limpiar, primerArtista, esNavidad } from './util.mjs';
import { foto } from './catalogo.mjs';

/* Artistas que están en algún ranking y no figuran en config/artistas.json: se siguen solos, sin importar de dónde sean. */
export function sumarDeRankings({ senales, artistas, cache, cupo = 120 }) {
  cache.seguidos ??= {};
  const fijos = new Set(artistas.map(a => normArtista(a.nombre)));
  for (const s of [...senales].sort((a, b) => a.puesto - b.puesto)) {
    const nombre = primerArtista(s.artista), k = normArtista(nombre);
    if (!k || fijos.has(k) || cache.seguidos[k] || esNavidad(s.titulo) || s.fuente.startsWith('youtube')) continue;
    if (cupo-- <= 0) break;
    cache.seguidos[k] = nombre;
  }
  return Object.entries(cache.seguidos).filter(([k]) => !fijos.has(k)).map(([, nombre]) => ({ nombre }));
}

/* iTunes: los estrenos de cada artista de config/artistas.json, con fecha exacta. Sin clave. */
export async function itunes({ artistas, cache, desde }) {
  cache.itunes ??= {};
  const lanzamientos = [];
  let fallos = 0, ultimo;
  const seguir = e => { ultimo = e; if (++fallos >= 6) throw e; };
  for (const a of artistas) {
    const k = normArtista(a.nombre);
    if (k in cache.itunes) continue;
    let r; try { r = await pedir(`https://itunes.apple.com/search?term=${encodeURIComponent(a.nombre)}&country=AR&media=music&entity=musicArtist&limit=5`); fallos = 0; } catch (e) { seguir(e); await esperar(20000); continue; }
    cache.itunes[k] = r.results.find(x => normArtista(x.artistName) === k)?.artistId ?? null;
    await esperar(3200); // iTunes admite unas 20 consultas por minuto
  }
  const ids = artistas.map(a => cache.itunes[normArtista(a.nombre)]).filter(Boolean);
  const cortos = new Set(artistas.filter(a => a.corto).map(a => cache.itunes[normArtista(a.nombre)])), hace400 = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
  let actual = 0;
  for (let i = 0; i < ids.length; i += 10) {
    let r; try { r = await pedir(`https://itunes.apple.com/lookup?id=${ids.slice(i, i + 10).join(',')}&country=AR&entity=album&limit=200&sort=recent`); fallos = 0; } catch (e) { seguir(e); await esperar(20000); continue; }
    for (const x of r.results) {
      if (x.wrapperType === 'artist') actual = x.artistId;
      if (x.wrapperType === 'collection' && cortos.has(actual) && x.releaseDate < hace400) continue;
      if (x.wrapperType !== 'collection' || x.releaseDate.slice(0, 10) < desde) continue;
      const simple = / - (Single|EP)$/.exec(x.collectionName);
      lanzamientos.push({ titulo: x.collectionName.replace(/ - (Single|EP)$/, ''), artista: x.artistName, fecha: x.releaseDate.slice(0, 10),
        tipo: simple?.[1] === 'Single' ? 'tema' : 'disco', genero: x.primaryGenreName, fuente: 'iTunes', foto: foto(x.artworkUrl100) });
    }
    await esperar(3200);
  }
  if (!lanzamientos.length && ultimo) throw ultimo;
  return { lanzamientos, senales: [] };
}

/* iTunes: fecha de primera edición de una canción (la más vieja que aparezca). */
export async function fechaOriginal(titulo, artista) {
  const r = await pedir(`https://itunes.apple.com/search?term=${encodeURIComponent(normTitulo(titulo) + ' ' + primerArtista(artista))}&country=AR&media=music&entity=song&limit=25`);
  const k = clave(titulo, artista);
  return r.results.filter(x => clave(x.trackName, x.artistName) === k).map(x => x.releaseDate.slice(0, 10)).sort()[0] ?? null;
}

/* Deezer: estrenos por género. Sin clave. */
export async function deezer({ config, desde }) {
  const lanzamientos = [];
  for (const [id, genero] of Object.entries(config.generosDeezer)) {
    const r = await pedir(`https://api.deezer.com/editorial/${id}/releases?limit=50`);
    if (r.error) throw new Error(r.error.message);
    for (const x of r.data ?? []) if (x.release_date >= desde)
      lanzamientos.push({ titulo: x.title, artista: x.artist?.name ?? '', fecha: x.release_date, tipo: x.record_type === 'single' ? 'tema' : 'disco', genero, fuente: 'Deezer' });
    await esperar(300);
  }
  return { lanzamientos, senales: [] };
}

/* Deezer: remixes, extended y mashups para DJ, con BPM y fecha cuando los informa. */
export function tipoVersion(t) {
  const l = limpiar(t);
  if (/mash ?up| vs\.? /.test(l)) return 'Mashup';
  if (/enganchad|^mix /.test(l)) return 'Enganchado';
  if (/extended|club mix/.test(l)) return 'Extended';
  if (/version (cuarteto|cumbia)/.test(l)) return 'Otra versión';
  if (/remix|\brmx\b|\bedit\b/.test(l)) return 'Remix';
  return null;
}
export async function versionesDJ({ config, antes }) {
  const lista = [...antes], ya = new Set(antes.map(x => clave(x.t, x.a)));
  let cupo = 80;
  for (const [genero, busquedas] of Object.entries(config.busquedasDJ)) for (const q of busquedas) {
    const r = await pedir('https://api.deezer.com/search?limit=40&q=' + encodeURIComponent(q));
    if (r.error) throw new Error(r.error.message);
    for (const x of r.data ?? []) {
      const y = tipoVersion(x.title), k = clave(x.title, x.artist.name);
      if (!y || ya.has(k) || cupo <= 0) continue;
      ya.add(k); cupo--;
      const d = await pedir('https://api.deezer.com/track/' + x.id);
      lista.push({ t: x.title, a: d.contributors?.map(c => c.name).join(', ') || x.artist.name, ...((x.album?.cover_medium) && { c: x.album.cover_medium }), y, g: genero, b: Math.round(d.bpm) || null, f: d.release_date, u: x.link });
      await esperar(150);
    }
  }
  return lista;
}

/* ListenBrainz: estrenos de todo el mundo. Solo los que traen etiqueta de género o son de un artista seguido. */
export async function listenbrainz({ artistas }) {
  const r = await pedir('https://api.listenbrainz.org/1/explore/fresh-releases/?days=14&past=true&future=false&sort=release_date');
  const seguidos = new Set(artistas.map(a => normArtista(a.nombre)));
  const lanzamientos = r.payload.releases
    .filter(x => (x.release_tags?.length && x.listen_count > 0) || seguidos.has(normArtista(primerArtista(x.artist_credit_name))))
    .map(x => ({ titulo: x.release_name, artista: x.artist_credit_name, fecha: x.release_date,
      tipo: x.release_group_primary_type === 'Single' ? 'tema' : 'disco', genero: (x.release_tags ?? []).join(' '), fuente: 'ListenBrainz' }));
  return { lanzamientos, senales: [] };
}

/* Apple Music: qué suena en cada país, con fecha de lanzamiento. Sin clave. */
export async function apple({ config, desde = '' }) {
  const senales = [], lanzamientos = [];
  for (const [pais, nombre] of Object.entries(config.paisesApple)) {
    const { feed } = await pedir(`https://rss.marketingtools.apple.com/api/v2/${pais}/music/most-played/100/songs.json`);
    feed.results.forEach((x, i) => senales.push({ titulo: x.name, artista: x.artistName, lanzada: x.releaseDate, foto: foto(x.artworkUrl100), genero: x.genres?.map(g => g.name).join(' '),
      fuente: 'apple_' + pais, nombre: 'Apple Music ' + nombre, ambito: pais === 'ar' ? 'argentina' : 'global', puesto: i + 1, total: 100, dia: new Date(feed.updated).toISOString().slice(0, 10) }));
  }
  // Discos nuevos que se escuchan en Argentina.
  const d = await pedir('https://rss.marketingtools.apple.com/api/v2/ar/music/most-played/100/albums.json');
  for (const x of d.feed.results) if (x.releaseDate >= desde)
    lanzamientos.push({ titulo: x.name.replace(/ - (Single|EP)$/, ''), artista: x.artistName, fecha: x.releaseDate, tipo: 'disco', zona: 'argentina', foto: foto(x.artworkUrl100), genero: x.genres?.map(g => g.name).join(' '), fuente: 'Apple Music' });
  return { lanzamientos, senales };
}

/* Reproducciones diarias de Spotify, publicadas por kworb.net. */
export function leerKworb(html, fuente, nombre, ambito) {
  const dia = /(\d{4})\/(\d{2})\/(\d{2})/.exec(html)?.slice(1).join('-') ?? null;
  const txt = s => s.replace(/<[^>]+>/g, '').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  const cab = [...html.matchAll(/<th[^>]*>(.*?)<\/th>/gs)].map(m => txt(m[1]));
  const col = n => cab.indexOf(n);
  const num = s => s ? Number(s.replace(/[,+]/g, '')) : null;
  const senales = [];
  for (const [, fila] of html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)) {
    const c = [...fila.matchAll(/<td[^>]*>(.*?)(?=<td|<\/td>|$)/gs)].map(m => txt(m[1]));
    if (c.length < 5 || !/^\d+$/.test(c[0])) continue;
    const m = /^(.*?) - (.*)$/.exec(c[col('Artist and Title')] ?? c[2]);
    if (!m) continue;
    const sp = /track\/([A-Za-z0-9]{22})/.exec(fila)?.[1], video = /video\/([\w-]{11})/.exec(fila)?.[1];
    const con = /\s*\(w\/ (.*)\)$/.exec(m[2]);
    senales.push({ titulo: con ? m[2].slice(0, con.index) : m[2], artista: m[1] + (con ? ', ' + con[1] : ''), fuente, nombre, ambito, dia, total: 200, ...(sp && { sp }), ...(video && { video }),
      puesto: +c[0], cambio: /^[+-]\d+$/.test(c[1]) ? +c[1] : 0, reproducciones: num(c[col('Streams')]), diasEnRanking: num(c[col('Days')]), acumuladas: num(c[col('Total')]) });
  }
  return senales;
}
/* Vistas semanales en YouTube Argentina. Si la tabla quedó vieja se muestra con su fecha, pero no cuenta para el orden. */
export function deYouTube(filas, hoy) {
  return filas.map(({ reproducciones, diasEnRanking, acumuladas, ...s }) => ({ ...s, ...partirVideo(s.artista + ' - ' + s.titulo, ''), total: 100, vistas: reproducciones, parcial: !s.dia || Date.parse(hoy) - Date.parse(s.dia) > 14 * 864e5 }));
}
export async function kworb({ dia }) {
  const senales = [];
  try { senales.push(...deYouTube(leerKworb(await pedir('https://kworb.net/youtube/insights/ar.html', 'text'), 'youtube_ar', 'YouTube Argentina', 'argentina'), dia)); } catch (e) { console.log('FALLA YouTube Argentina: ' + e.message); }
  for (const [p, n, a] of [['ar', 'Spotify Argentina', 'argentina'], ['global', 'Spotify global', 'global']])
    senales.push(...leerKworb(await pedir(`https://kworb.net/spotify/country/${p}_daily.html`, 'text'), 'spotify_' + p, n, a));
  if (!senales.some(s => s.fuente.startsWith('spotify'))) throw new Error('la tabla cambió de formato');
  return { lanzamientos: [], senales };
}

/* YouTube: videos musicales del momento en Argentina, con vistas. Requiere la clave gratuita YOUTUBE_API_KEY. */
export function partirVideo(titulo, canal) {
  const t = titulo.replace(/[([][^)\]]*(oficial|official|video|lyric|letra|audio|visualizer)[^)\]]*[)\]]/gi, '').replace(/\s*[|].*$/, '').replace(/\s{2,}/g, ' ').trim();
  const m = /^(.+?)\s+[-–/]\s+(.+)$/.exec(t);
  return m ? { artista: m[1], titulo: m[2] } : { artista: canal.replace(/ - Topic$|VEVO$/i, '').trim(), titulo: t };
}
export async function youtube({ dia }) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error('falta la clave YOUTUBE_API_KEY (opcional)');
  const r = await pedir(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&regionCode=AR&videoCategoryId=10&maxResults=50&key=${key}`);
  return { lanzamientos: [], senales: r.items.map((v, i) => ({ ...partirVideo(v.snippet.title, v.snippet.channelTitle), lanzada: v.snippet.publishedAt.slice(0, 10), video: v.id,
    fuente: 'youtube_ar', nombre: 'YouTube Argentina', ambito: 'argentina', dia, puesto: i + 1, total: 50, vistas: Number(v.statistics.viewCount ?? 0) })) };
}

/* Shazam: las 200 canciones más identificadas de los últimos 7 días, del archivo que ofrece para descargar en su página. */
const LUGAR_SHAZAM = { cz: 'czech-republic', tr: 'turkey' };
export const lugarShazam = c => 'https://www.shazam.com/services/charts/csv/top-200/' + (c === 'global' ? 'world' : LUGAR_SHAZAM[c] ?? limpiar(new Intl.DisplayNames(['en'], { type: 'region' }).of(c.toUpperCase())).replace(/&/g, 'and').replace(/[^a-z]+/g, '-'));
export function leerShazam(csv, fuente, nombre, ambito) {
  const f = new Date(/"\w+, (\d+ \w+ \d{4})/.exec(csv)?.[1] + ' UTC'), dia = isNaN(f) ? null : f.toISOString().slice(0, 10), senales = [];
  for (const l of csv.split(/\r?\n/)) {
    const c = [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim());
    if (/^\d+$/.test(c[0]) && c[1] && c[2]) senales.push({ titulo: c[2], artista: c[1], fuente, nombre, ambito, dia, puesto: +c[0], total: 200 });
  }
  return senales;
}
export async function shazam() {
  const senales = [];
  for (const [c, n, a] of [['ar', 'Shazam Argentina', 'argentina'], ['global', 'Shazam global', 'global']]) senales.push(...leerShazam(await pedir(lugarShazam(c), 'text'), 'shazam_' + c, n, a));
  if (!senales.length) throw new Error('la tabla cambió de formato');
  return { lanzamientos: [], senales };
}
