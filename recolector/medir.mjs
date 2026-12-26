// Calcula tonalidad y BPM escuchando la muestra de 30 segundos de iTunes o Deezer, con el mismo código que usa la página (docs/tono.js).
// El audio pasa por un archivo temporal que se borra enseguida: solo quedan los dos números.
import { readFile, writeFile, unlink, mkdtemp, rmdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { esperar, pedir } from './util.mjs';

const hayFfmpeg = () => spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
function prepararFfmpeg() {
  if (hayFfmpeg()) return true; if (!process.env.GITHUB_ACTIONS) return false;
  spawnSync('sudo', ['apt-get', 'update', '-qq'], { stdio: 'ignore', timeout: 120000 }); spawnSync('sudo', ['apt-get', 'install', '-y', '-qq', '--no-install-recommends', 'ffmpeg'], { stdio: 'ignore', timeout: 300000 });
  return hayFfmpeg();
}
export async function aMuestras(datos, dir) {
  const f = path.join(dir, 'muestra');
  try { await writeFile(f, datos); const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-protocol_whitelist', 'file,pipe', '-i', f, '-vn', '-t', '40', '-ac', '1', '-ar', '11025', '-f', 'f32le', 'pipe:1'], { maxBuffer: 1e7, timeout: 30000 }); if (r.status !== 0 || r.stdout.length < 11025 * 4 * 8) throw new Error('muestra ilegible'); return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length >> 2 << 2))); }
  finally { await unlink(f).catch(() => {}); }
}
export function elegirMuestra(l, t, pl) {
  const ar = pl(t.a.split(/,|&| feat/)[0]), q = pl(t.t); if (!q || !ar) return null;
  return l.find(x => /^https:\/\/([\w-]+\.)*(apple\.com|dzcdn\.net)\//.test(x.u || '') && pl(x.a).includes(ar) && (pl(x.t) === q || pl(x.t).startsWith(q + ' ')))?.u ?? null;
}
const viejo = (dia, visto, d) => Date.parse(dia) - Date.parse(visto) > d * 864e5;
export async function medir({ raiz, temas, medidas, dia, cache, cupo, hasta = Infinity, pausa = 3100, json = u => pedir(u, 'json', 2), bajar = async u => Buffer.from(await pedir(u, 'arrayBuffer', 2)) }) {
  if (!prepararFfmpeg()) throw new Error('no hay con qué leer el audio');
  const Tono = new Function(await readFile(new URL('docs/tono.js', raiz), 'utf8') + ';return Tono')(), sinM = cache.sinMuestra ??= {}, dir = await mkdtemp(path.join(tmpdir(), 'radar-'));
  const puesto = t => Math.min(...t.s.map(s => s.p + (s.amb === 'argentina' ? 0 : 60)));
  const l = temas.filter(t => t.s.length && t.tipo !== 'disco' && !t.nav && !t.q && !medidas[t.id] && !(sinM[t.id] && !viejo(dia, sinM[t.id], 14))).sort((a, b) => puesto(a) - puesto(b)).slice(0, cupo);
  let bien = 0, sin = 0, mal = 0;
  for (const t of l) {
    if (mal > 5 || Date.now() > hasta) break;
    try {
      const ar = t.a.split(/,|&| feat/)[0].trim(), ti = t.t.replace(/[([].*$/, '').trim() || t.t;
      let u = elegirMuestra(((await json('https://itunes.apple.com/search?' + new URLSearchParams({ term: ti + ' ' + ar, country: 'AR', media: 'music', entity: 'song', limit: 25 }))).results ?? []).map(x => ({ t: x.trackName, a: x.artistName, u: x.previewUrl })), t, Tono.pl);
      if (!u) u = elegirMuestra(((await json('https://api.deezer.com/search?limit=25&q=' + encodeURIComponent(ti + ' ' + ar))).data ?? []).map(x => ({ t: x.title, a: x.artist?.name, u: x.preview })), t, Tono.pl);
      const r = u && Tono.medir(await aMuestras(await bajar(u), dir), 11025, t.g);
      if (r) { medidas[t.id] = [r.c ?? null, r.b]; delete sinM[t.id]; bien++; } else { sinM[t.id] = dia; sin++; }
      mal = 0;
    } catch { mal++; }
    await esperar(pausa);
  }
  await rmdir(dir).catch(() => {});
  return { bien, sin };
}
