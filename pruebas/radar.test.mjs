import test from 'node:test';
import assert from 'node:assert/strict';
import { clave, esNavidad } from '../recolector/util.mjs';
import { procesar, volvio, generoDeTexto } from '../recolector/procesar.mjs';
import * as F from '../recolector/fuentes.mjs';

const config = { aniosDeLanzamientos: 30, aniosParaSerClasico: 10, generosDeezer: { 132: 'Pop' }, paisesApple: { ar: 'Argentina' } };
const conRed = async (resp, fn) => { const f = globalThis.fetch; globalThis.fetch = async u => new Response(typeof resp(u) === 'string' ? resp(u) : JSON.stringify(resp(u))); try { return await fn(); } finally { globalThis.fetch = f; } };

test('une la misma canción escrita distinto, pero no sus versiones', () => {
  assert.equal(clave('Sexo Nama (feat. De La Rose)', 'Anuel AA'), clave('Sexo Nama', 'Anuel AA, De La Rose'));
  assert.equal(clave('Cuando No Era Cantante RMX - Remix', 'El Bogueto, Anuel AA'), clave('Cuando No Era Cantante (Remix)', 'El Bogueto & Anuel AA'));
  assert.equal(clave('Iris - 2019 Remaster', 'Goo'), clave('Iris', 'Goo'));
  assert.notEqual(clave('Creo (En Vivo)', 'Callejeros'), clave('Creo', 'Callejeros'));
});
test('navidad y géneros', () => {
  assert.ok(esNavidad('Last Christmas')); assert.ok(!esNavidad('Vuelve'));
  assert.equal(generoDeTexto('Hip-Hop/Rap Music'), 'Trap y rap'); assert.equal(generoDeTexto('cuarteto latin'), 'Cuarteto');
});
test('detecta un regreso solo con historial suficiente', () => {
  const h = (n, p) => Array.from({ length: n }, () => ({ puestos: { x: p ? { k: p } : {} } }));
  assert.equal(volvio('k', 'x', 200, h(20, 5)), null);
  assert.match(volvio('k', 'x', 200, [...h(56, 0), ...h(7, 30)]), /reapareció/);
  assert.match(volvio('k', 'x', 200, [...h(56, 120), ...h(7, 20)]), /creció/);
  assert.equal(volvio('k', 'x', 200, h(63, 20)), null);
});
test('disco y tema con el mismo nombre quedan separados; el tema viejo entra en los 30 años', () => {
  const r = procesar({ config, artistas: [], dia: '2026-12-23', lanzamientos: [{ titulo: 'X', artista: 'A', fecha: '2026-12-20', tipo: 'disco', fuente: 'f' }],
    senales: [{ titulo: 'X', artista: 'A', lanzada: '1999-01-01', fuente: 'apple_ar', nombre: 'n', ambito: 'argentina', puesto: 1, total: 100, cambio: 3 }] });
  assert.equal(r.temas.length, 2);
  assert.equal(r.temas.find(t => t.tipo === 'tema').cl.e, 'sube'); assert.equal(r.temas.find(t => t.tipo === 'tema').f, '1999');
});
test('lee la tabla de kworb', () => {
  const html = `2026/12/21<table><thead><tr><th>Pos</th><th>P+</th><th>Artist and Title</th><th>Days</th><th>Pk</th><th>(x?)</th><th>Streams</th><th>Streams+</th><th>Total</th></tr></thead><tbody>
  <tr><td>1</td><td>=</td><td><div><a href="a">Anuel AA</a> - <a href="b">Neblina</a> (w/ <a href="c">Ovy</a>)</div></td><td>25</td><td>2</td><td></td><td>210,593</td><td>+20</td><td>5,305,686</td></tr>
  <tr><td>2</td><td>+19</td><td><div><a>AC &amp; DC</a> - <a>Creo</a></div></td><td>9</td><td>2</td><td></td><td>82,119</td><td>+5</td><td>1</td></tr></tbody></table>`;
  const s = F.leerKworb(html, 'spotify_ar', 'n', 'argentina');
  assert.deepEqual([s[0].titulo, s[0].artista, s[0].reproducciones, s[0].diasEnRanking, s[0].acumuladas, s[0].dia], ['Neblina', 'Anuel AA, Ovy', 210593, 25, 5305686, '2026-12-21']);
  assert.deepEqual([s[1].artista, s[1].cambio], ['AC & DC', 19]);
});
test('Apple, Deezer y YouTube con respuestas de ejemplo', async () => {
  const a = await conRed(() => ({ feed: { updated: 'Wed, 23 Dec 2026 14:01:57 +0000', results: [{ name: 'V', artistName: 'B', releaseDate: '2026-10-09', genres: [{ name: 'Pop' }] }] } }), () => F.apple({ config }));
  assert.deepEqual([a.senales[0].puesto, a.senales[0].dia, a.senales[0].ambito], [1, '2026-12-23', 'argentina']);
  const d = await conRed(() => ({ data: [{ title: 'N', release_date: '2026-12-18', record_type: 'single', artist: { name: 'Z' } }, { title: 'V', release_date: '2020-01-01' }] }), () => F.deezer({ config, desde: '2026-10-01' }));
  assert.equal(d.lanzamientos.length, 1); assert.equal(d.lanzamientos[0].tipo, 'tema');
  assert.deepEqual(F.partirVideo("Q' Lokura - El Traje (Video Oficial) | Vélez", 'c'), { artista: "Q' Lokura", titulo: 'El Traje' });
});
test('iTunes toma solo estrenos del período', { timeout: 20000 }, async () => {
  const r = await conRed(u => String(u).includes('/search') ? { results: [{ artistName: 'Luck Ra', artistId: 7 }] } : { results: [{ wrapperType: 'artist' }, { wrapperType: 'collection', collectionName: 'Bombón - Single', artistName: 'Luck Ra', releaseDate: '2026-12-17T08:00:00Z', primaryGenreName: 'Latina' }, { wrapperType: 'collection', collectionName: 'Viejo', artistName: 'Luck Ra', releaseDate: '2020-01-01T08:00:00Z' }] },
    () => F.itunes({ artistas: [{ nombre: 'Luck Ra' }], cache: {}, desde: '2026-10-01' }));
  assert.deepEqual(r.lanzamientos.map(x => [x.titulo, x.tipo, x.fecha]), [['Bombón', 'tema', '2026-12-17']]);
});
test('versiones para DJ: clasifica, no repite y guarda BPM', async () => {
  const r = await conRed(u => String(u).includes('/track/') ? { bpm: 100.2, release_date: '2026-12-01', contributors: [{ name: 'DJ Z' }] } : { data: [{ id: 1, title: 'Tema (Remix)', link: 'https://x', artist: { name: 'DJ Z' } }, { id: 2, title: 'Tema', link: 'https://y', artist: { name: 'Q' } }] },
    () => F.versionesDJ({ config: { busquedasDJ: { Cumbia: ['a', 'b'] } }, antes: [] }));
  assert.deepEqual(r, [{ t: 'Tema (Remix)', a: 'DJ Z', y: 'Remix', g: 'Cumbia', b: 100, f: '2026-12-01', u: 'https://x' }]);
});
test('fecha completa gana al año; 1.º de enero cuenta como año', () => {
  const s = (lanzada, extra) => procesar({ config, artistas: [], dia: '2026-12-23', lanzamientos: [], fechas: extra ? { 'x|a': extra } : {}, senales: [{ titulo: 'X', artista: 'A', lanzada, fuente: 'apple_ar', nombre: 'n', ambito: 'argentina', puesto: 1, total: 100 }] }).temas[0];
  assert.equal(s('2003-09-29', { fecha: '2003' }).f, '2003-09-29');
  assert.equal(s('2018-01-01').f, '2018');
  assert.deepEqual([s(undefined, { fecha: '1998', aprox: 1 }).f, s(undefined, { fecha: '1998', aprox: 1 }).fa], ['1998', 1]);
});
test('parte del día: avisa solo lo que no estaba', async () => {
  const { marcarNuevos, armarParte } = await import('../recolector/parte.mjs');
  const x = (id, f, c) => ({ id, t: id, a: 'A', f, cba: 1, g: 'Cuarteto', i: {}, s: c ? [{ k: 'spotify_ar', amb: 'argentina', p: 5, tot: 200, c }] : [] });
  const r = { dia: '2026-12-25', fuentes: [], temas: [x('viejo', '2026-12-20'), x('nuevo', '2026-12-24', 30), x('antiguo', '1999-01-05')] };
  marcarNuevos(r, { version: 1, temas: [{ id: 'viejo' }] });
  const p = armarParte(r);
  assert.deepEqual(p.estrenos.map(t => t.t), ['nuevo']); assert.match(p.destacados[0], /^1 estreno nuevo: nuevo \(A\)/);
  const m = { dia: '2026-12-25', fuentes: [], temas: [x('nuevo', '2026-12-24')] }; marcarNuevos(m, { version: 1, muestra: 1, temas: [] }); assert.equal(m.temas[0].n, undefined);
});

test('sigue solo a artistas de los rankings, de cualquier país, con cupo', () => {
  const cache = {}, s = (artista, puesto, titulo = 'x') => ({ titulo, artista, puesto, fuente: 'spotify_ar' });
  const senales = [s('Nuevo Uno, Otro', 2), s('Luck Ra', 1), s('Dos', 5), s('Wham!', 3, 'Last Christmas'), s('Tres', 9)];
  assert.deepEqual(F.sumarDeRankings({ senales, artistas: [{ nombre: 'Luck Ra' }], cache, cupo: 2 }).map(a => a.nombre), ['Nuevo Uno', 'Dos']);
  assert.equal(F.sumarDeRankings({ senales, artistas: [], cache, cupo: 9 }).length, 4);
});

test('catálogo: lee tablas, une reproducciones, vistas y portada, y reparte', async () => {
  const C = await import('../recolector/catalogo.mjs'), id = 'a'.repeat(22);
  const html = `<a href="/youtube/artist/luckra.html">YouTube</a><table><tr><th>Song Title</th><th>Streams</th><th>Daily</th></tr><tr><td class="text"><div>* <a href="https://open.spotify.com/track/${id}" target="_blank">Te Mentiria (w/ La K&#039;onga)</a></div></td><td>1,234,567</td><td>8,900</td></tr></table>`;
  const c = C.leerCanciones(html);
  assert.deepEqual([c.yt, c.canciones[0].total, c.canciones[0].diario, c.canciones[0].sp], ['luckra', 1234567, 8900, id]);
  const v = C.leerVideos('<table><tr><td class="text"><div><a href="../video/Mroued07Z2U.html">Luck Ra - TE MENTIRIA (Video Oficial)</a></div></td><td>206,307,126</td><td>15,552</td><td>2021/09</td></tr></table>');
  const x = (n, f) => ({ trackName: n, artistName: 'Luck Ra', releaseDate: f + 'T00:00:00Z', primaryGenreName: 'Música latina', artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/M/a/b.jpg/100x100bb.jpg' });
  const l = C.armarArtista({ temas: [x('Otra', '2020-02-02'), x('Te Mentiría', '2021-09-03'), x('Te Mentiría (feat. La K\'onga)', '2021-09-01')], ...c, videos: v, max: 9 });
  assert.equal(l.length, 2); assert.deepEqual([l[0].t, l[0].f, l[0].vt, l[0].y, l[0].c], ['Te Mentiría', '2021-09-01', 206307126, 'Mroued07Z2U', 'M/a/b.jpg']);
  const { repartir } = await import('../recolector/procesar.mjs');
  const r = procesar({ config, artistas: [], dia: '2026-12-23', senales: [], lanzamientos: l.map(y => ({ titulo: y.t, artista: y.a, fecha: y.f, genero: y.g, foto: y.c, rt: y.rt, vt: y.vt, sp: y.sp, tipo: 'tema', fuente: 'iTunes', cat: 1 })) });
  const p = repartir(r.temas, '2026-12-23'); assert.equal(p.fondo.length, 2); assert.equal(p.fondo[0].s, undefined);
  assert.ok(p.fondo.some(t => t.c === 'M/a/b.jpg' && t.vt === 206307126));
});
test('géneros amplios y vistas de YouTube viejas', () => {
  for (const [t, g] of [['Tango', 'Tango'], ['Salsa y tropical', 'Salsa y tropical'], ['Banda sonora', 'Bandas sonoras'], ['Regional mexicana', 'Regional mexicano'], ['R&B/Soul', 'R&B y soul'], ['Pop en español', 'Pop latino'], ['Clásica', 'Clásica'], ['Rock y alternativo latino', 'Indie y alternativo'], ['Jazz', 'Jazz'], ['K-Pop', 'K-pop'], ['Música latina', 'Latina']]) assert.equal(generoDeTexto(t), g, t);
  const f = F.deYouTube([{ titulo: 'No Podrás (En Vivo) (Video Oficial)', artista: 'Eugenia Quevedo', dia: '2026-11-12', puesto: 2, reproducciones: 5 }], '2026-12-23')[0];
  assert.deepEqual([f.titulo, f.artista, f.vistas, f.parcial], ['No Podrás (En Vivo)', 'Eugenia Quevedo', 5, true]);
});
