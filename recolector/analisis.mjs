// Cómo es cada canción: tonalidad (Camelot), energía, baile y ánimo (ReccoBeats), y de qué habla (se cuentan palabras de la letra en LRCLIB).
// De la letra se guardan la etiqueta y hasta 12 palabras sueltas, en orden alfabético. El texto no se guarda ni se muestra nunca.
import { limpiar, primerArtista, normArtista, normTitulo, esperar } from './util.mjs';

export const camelot = (k, m) => k >= 0 && k < 12 ? ((k * 7 + (m ? 7 : 4)) % 12 + 1) + (m ? 'B' : 'A') : null;
const TEMAS = {
  Desamor: /\b(extran\w+|olvid\w+|llor\w+|lagrimas?|dolor|duele\w*|volver\w*|vuelve|vuelvas|perdi|perderte|perdon\w*|adios|ausencia|sin ti|sin vos|traicion\w*|mentir\w*|mentiste|engan\w+|heridas?|sufr\w+|despedida|te fuiste|miss you|goodbye|broken|cry\w*|tears|lonely|heartbreak|saudade|chor\w+|esquec\w+)\b/g,
  Amor: /\b(te amo|te quiero|amor|enamor\w+|mi vida|corazon|abraz\w+|para siempre|a tu lado|contigo|carino|i love|love you|my love|forever|amo voce|te adoro|coracao|paixao)\b/g,
  Seducción: /\b(cuerpo|cama|bes\w+|piel|boca|labios|desnud\w+|sexo|sexy|calor|deseo|tocar\w*|cintura|caderas?|body|kiss\w*|touch\w*|bed|beij\w+|provoc\w+|perre\w+|nalg\w+|culo)\b/g,
  Fiesta: /\b(fiesta|bail\w+|noche|pista|dj|disco|boliche|trag\w+|toma\w*|vino|cerveza|fernet|ron|botella|copa|joda|rumba|party|danc\w+|club|drink\w*|tonight|festa|danca\w*|balada|manos arriba|palmas|cumbia|cuarteto)\b/g,
  Calle: /\b(calle|barrio|plata|billetes?|dinero|cash|money|flow|pistola|glock|gang\w*|bandido|narco|policia|yuta|villa|street|hustle|droga|kilo|enemigos|favela)\b/g,
  Superación: /\b(suen\w+|luch\w+|fuerza|logr\w+|camino|fe|dios|esperanza|seguir|adelante|levant\w+|libre|libertad|dream\w*|believe|fight|rise|god|sonho\w*|deus)\b/g,
  Nostalgia: /\b(recuerd\w+|memoria|infancia|ayer|tiempo|anos|vieja|madre|mama|padre|papa|amigos?|remember|yesterday|childhood|lembr\w+)\b/g
};
export function temaDeLetra(letra) {
  const t = limpiar(letra), n = t.split(/\s+/).length; if (n < 25) return [];
  const p = Object.entries(TEMAS).map(([k, r]) => { const l = t.match(r) || []; return [k, l.length * 0.5 + new Set(l).size]; }).filter(x => x[1] >= 2.5).sort((a, b) => b[1] - a[1]);
  return p.slice(0, 2).filter(x => x[1] >= p[0][1] * 0.6).map(x => x[0]);
}
// Las palabras que más se repiten, para que el DJ pueda buscar canciones que comparten una.
const VACIAS = new Set('que con por para una uno los las del como pero mas esta este esto eso esa ese todo toda todos cuando donde quien porque sin sobre entre hasta desde muy bien nada algo cada otra otro nos les sus mis tus soy eres estoy estas estan tiene tengo tienes hay era fue ser voy vas van dice digo hace hacer haces quiero quieres puedo puede sabes ahora aqui aca alla asi vos sos aunque tanto tan solo the and you your that this with for from have has are was not but all just can don\'t dont like what when they will been get got its it\'s i\'m i\'ll you\'re out now one know there then than she her his him who how gonna wanna yeah yeh nah ooh ohh oh ah eh hey uoh uh la na nao uma voce isso pra quando meu minha seu sua tem'.split(' '));
export function palabrasDeLetra(letra) {
  const c = new Map(); for (const w of limpiar(letra).split(/[^\p{L}']+/u)) if (w.length > 2 && w.length < 20 && !VACIAS.has(w)) c.set(w, (c.get(w) || 0) + 1);
  return [...c].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]).sort();
}
async function bajar(u) {
  const r = await fetch(u, { headers: { 'User-Agent': 'RadarMusical v1.1 (https://github.com/RICCHARD455/radar-musical)', Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  if (r.status === 429) throw Object.assign(new Error('pide esperar'), { alto: true });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const viejo = (dia, visto, d) => !visto || Date.parse(dia) - Date.parse(visto) > d * 864e5;

/* datos: { sp: { id: [camelot, energía, baile, ánimo, bpm] | 'fecha en que no estaba' }, le: { id de tema: [etiquetas] | 'fecha' } } */
export async function analizar({ temas, dj = [], datos, dia, lotes = 120, letras = 500, pausa = 700, hasta = Infinity }) {
  datos.sp ??= {}; datos.le ??= {}; datos.pa ??= {};
  const idDj = x => /track\/([A-Za-z0-9]{22})/.exec(x.u || '')?.[1];
  const orden = temas.filter(t => t.tipo !== 'disco' && !t.nav).map(t => [(t.s.length ? 1e15 - Math.min(...t.s.map(s => s.p)) * 1e12 : 0) + (t.rt || t.vt || 0), t]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const falta = id => id && (datos.sp[id] === undefined || (typeof datos.sp[id] === 'string' && viejo(dia, datos.sp[id], 14)));
  const suenan = orden.filter(t => t.s.length).map(t => t.sp), ids = [...new Set([...suenan, ...dj.map(idDj), ...orden.map(t => t.sp)].filter(falta))].slice(0, lotes * 40);
  let a = 0, l = 0, malas = 0;
  for (let i = 0; i < ids.length && malas < 4; i += 40) {
    const g = ids.slice(i, i + 40);
    try {
      const r = await bajar('https://api.reccobeats.com/v1/audio-features?ids=' + g.join(',')); if (!Array.isArray(r.content)) throw new Error('cambió de formato'); malas = 0;
      const v = new Map(r.content.map(x => [/track\/([A-Za-z0-9]{22})/.exec(x.href || '')?.[1], x])), p = x => Math.round(Math.max(0, Math.min(1, +x || 0)) * 100);
      for (const id of g) { const x = v.get(id); if (x) { datos.sp[id] = [camelot(x.key, x.mode), p(x.energy), p(x.danceability), p(x.valence), Math.round(x.tempo) || 0]; a++; } else datos.sp[id] = dia; }
    } catch (e) { malas++; if (e.alto) await esperar(pausa * 20); }
    await esperar(pausa / 2);
  }
  malas = 0;
  for (const t of orden) {
    if (l >= letras || malas >= 4 || Date.now() > hasta) break;
    const v = datos.le[t.id]; if ((Array.isArray(v) && datos.pa[t.id]) || (typeof v === 'string' && !viejo(dia, v, 30))) continue;
    try {
      const q = new URLSearchParams({ track_name: normTitulo(t.t).slice(0, 100), artist_name: primerArtista(t.a).slice(0, 80) }), r = await bajar('https://lrclib.net/api/search?' + q); malas = 0;
      const x = Array.isArray(r) && r.find(y => y.plainLyrics && normArtista(y.artistName || '').includes(normArtista(primerArtista(t.a)))); if (x) { datos.le[t.id] = temaDeLetra(x.plainLyrics); datos.pa[t.id] = palabrasDeLetra(x.plainLyrics); } else if (Array.isArray(v)) datos.pa[t.id] = []; else datos.le[t.id] = dia; l++;
    } catch (e) { malas++; if (e.alto) await esperar(pausa * 40); }
    await esperar(pausa);
  }
  const poner = (x, id) => { const v = datos.sp[id]; if (Array.isArray(v)) { x.q = v.slice(0, 4); if (v[4] > 40) x.b = v[4]; } };
  for (const t of temas) { poner(t, t.sp); const h = datos.le[t.id]; if (Array.isArray(h) && h.length) t.h = h; }
  for (const x of dj) poner(x, idDj(x));
  return { audio: a, letras: l };
}
