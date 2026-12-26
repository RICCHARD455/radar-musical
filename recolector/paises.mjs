// Qué suena y qué se busca en cada país: Apple Music, Spotify (vía kworb) y Shazam. Un archivo por país, que no se guarda en el historial de Git.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pedir } from './util.mjs';
import { leerKworb, leerShazam, lugarShazam } from './fuentes.mjs';
import { foto } from './catalogo.mjs';
import { analizar } from './analisis.mjs';
import { procesar, repartir } from './procesar.mjs';

const ES = new Intl.DisplayNames(['es'], { type: 'region' });
export async function codigos(raiz) { return Object.keys(JSON.parse(/const LUGARES = (\{.*\});/s.exec(await readFile(new URL('docs/lugares.js', raiz), 'utf8'))[1])).map(c => c.toLowerCase()).filter(c => c !== 'ar') }

export async function leerPais(c) {
  const n = ES.of(c.toUpperCase()), una = (u, t) => pedir(u, t, 1), S = [];
  const r = await Promise.allSettled([
    una(`https://rss.marketingtools.apple.com/api/v2/${c}/music/most-played/100/songs.json`).then(({ feed }) => feed.results.map((x, i) => ({ titulo: x.name, artista: x.artistName, lanzada: x.releaseDate, foto: foto(x.artworkUrl100), genero: x.genres?.map(g => g.name).join(' '), fuente: 'apple_' + c, nombre: 'Apple Music ' + n, ambito: 'pais', puesto: i + 1, total: 100 }))),
    una(`https://kworb.net/spotify/country/${c}_daily.html`, 'text').then(h => leerKworb(h, 'spotify_' + c, 'Spotify ' + n, 'pais')),
    una(lugarShazam(c), 'text').then(t => leerShazam(t, 'shazam_' + c, 'Shazam ' + n, 'pais'))]);
  for (const x of r) if (x.status === 'fulfilled') S.push(...x.value);
  return S;
}
export async function paises({ raiz, artistas, config, fechas, bpm, dia, generado, analisis = {}, minutos = 15 }) {
  const lista = await codigos(raiz), hasta = Date.now() + minutos * 6e4; let hechos = 0;
  await mkdir(new URL('docs/data/paises/', raiz), { recursive: true });
  const turno = async () => { for (let c; (c = lista.shift()) && Date.now() < hasta;) {
    const senales = await leerPais(c); if (!senales.length) continue;
    const { temas } = procesar({ lanzamientos: [], senales, artistas, config, fechas, bpm, dia, generado }); await analizar({ temas, datos: analisis, dia, lotes: 0, letras: 0 });
    const { hoy } = repartir(temas, dia);
    await writeFile(new URL(`docs/data/paises/${c}.json`, raiz), JSON.stringify({ dia, temas: hoy })); hechos++;
  } };
  await Promise.all([turno(), turno(), turno(), turno()]);
  return hechos;
}
/* Cuando solo se publica la página no se releen las fuentes: se traen los archivos que ya estaban en internet. */
export async function conservar(raiz, sitio) {
  const lista = await codigos(raiz); let n = 0; await mkdir(new URL('docs/data/paises/', raiz), { recursive: true });
  const turno = async () => { for (let c; (c = lista.shift());) try { const t = await pedir(sitio + 'data/paises/' + c + '.json', 'text', 1); JSON.parse(t); await writeFile(new URL(`docs/data/paises/${c}.json`, raiz), t); n++ } catch {} };
  await Promise.all(Array.from({ length: 8 }, turno)); return n;
}
