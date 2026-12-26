// Número de iTunes de cada artista de docs/data/electronica.json. Formato: { subgénero: [[nombre, número o 0, 1 si es argentino]] }. -1: no está en iTunes.
import { pedir, esperar, normArtista } from './util.mjs';
const EL = /dance|electr|house|techno|trance|dubstep|jungle|hardcore|garage|ambient|downtempo|breakbeat|idm/i;
// En estos, iTunes suele poner otro género (pop, alternativa, latina): alcanza con el nombre del artista.
export const LIBRES = ['Cumbia electrónica', 'Amapiano y gqom', 'Trip hop y chillout', 'Lo-fi y chillhop', 'Phonk', 'Electro swing', 'Synthpop', 'Italo disco', 'Jersey club y footwork', 'Hyperpop', 'Industrial y EBM', 'Moombahton y global bass'];
export async function identificar(electro, cache, { cupo = 120, pausa = 3100, json = pedir } = {}) {
  let n = 0, mal = 0;
  for (const l of Object.values(electro)) for (const x of l) {
    const k = normArtista(x[0]); if (!x[1] && n < cupo && mal < 4) {
      try {
        const r = (await json(`https://itunes.apple.com/search?term=${encodeURIComponent(x[0])}&country=US&media=music&entity=musicArtist&limit=10`)).results.filter(y => normArtista(y.artistName) === k);
        x[1] = (r.find(y => EL.test(y.primaryGenreName || '')) ?? r[0])?.artistId ?? -1; n++; mal = 0;
      } catch { mal++; }
      await esperar(pausa);
    }
    if (x[1] > 0) cache.itunes[k] = x[1];
  }
  return n;
}
