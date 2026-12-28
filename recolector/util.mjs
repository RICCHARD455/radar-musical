export const limpiar = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`´]/g, "'");

// Quita lo que no cambia la canción (feat., remaster). Conserva remix, vivo, etc.
export function normTitulo(t) {
  let s = limpiar(t)
    .replace(/[([]\s*(feat|ft|with|con|w\/)[^)\]]*[)\]]/g, ' ')
    .replace(/\s(feat|ft)\.?\s.*$/, ' ')
    .replace(/[([]?\bfrom (["“]|gta)[^)\]]*[)\]]?/g, ' ')
    .replace(/[-–([]\s*(\d{4}\s*)?(re)?master(ed|ing|izad[oa]|izacion)?(( en)?\s*\d{4})?( version)?\s*[)\]]?/g, ' ')
    .replace(/\(single version\)/g, ' ')
    .replace(/\brmx\b/g, 'remix')
    .replace(/[^\p{L}\p{N}#*]+/gu, ' ').trim();
  return s.replace(/\bremix( remix)+\b/g, 'remix') || limpiar(t).trim();
}
export const primerArtista = a => (a || '').split(/\s*(?:,|&| x | feat\.? | ft\.? | y sus )\s*/i)[0].trim() || a;
export const normArtista = a => limpiar(a).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const clave = (t, a) => normTitulo(t) + '|' + normArtista(primerArtista(a));

const NAVIDAD = /christmas|xmas|navidad|santa\b|snowman|mistletoe|sleigh ride|jingle bell|let it snow|underneath the tree|most wonderful time|holly jolly|rudolph|carol of the bells|deck the hall|wonderful christmastime|happy xmas/;
export const esNavidad = t => NAVIDAD.test(limpiar(t));

/* ¿La fecha es la de una reedición y no la de la canción? Remasterizados, grabaciones viejas editadas ahora, recopilaciones,
   y lo que figura después de la última grabación del artista (config/hasta.json). */
const RECOPILA = /grandes exitos|greatest hits|\bbest of\b|lo mejor de|obras cumbres|\b\d+ (grandes )?(exitos|mejores)|mejores canciones|exitos inolvidables|antologia|anthology|esencial(es)?\b|essentials?\b|aniversario|anniversary|remaster|restaura/;
export function reedicion({ t, f, tipo }, hasta) {
  const y = +(f || '').slice(0, 4), s = limpiar(t); if (!y) return false;
  if (hasta && y > hasta + 1) return true;
  if (/remaster|restaura/.test(s)) { const a = (s.match(/\b(19|20)\d\d\b/g) || []).map(Number); return a.length ? y >= Math.min(...a) : y >= 2005; }
  const v = /[([][^)\]]*\b((?:19|20)\d\d)\b/.exec(s) || /(?:en vivo|\blive\b).*\b((?:19|20)\d\d)\b/.exec(s); if (v && +v[1] <= y - 2) return true;
  return tipo === 'disco' && RECOPILA.test(s);
}

export const hoyAR = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(d);
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const esperar = ms => new Promise(r => setTimeout(r, ms));

export async function pedir(url, tipo = 'json', intentos = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'RadarMusical/1.0 (uso personal)' }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r[tipo]();
    } catch (e) {
      if (i >= intentos) throw e;
      await esperar(1500 * i);
    }
  }
}
