// Busca en vivo cualquier género y fecha: iTunes (canciones conocidas, con portada) y MusicBrainz (catálogo abierto, casi todos los géneros).
const Buscador = (() => {
  // Cómo se llama cada género de la lista en esas fuentes. [etiquetas, país opcional]
  const N = { 'Cuarteto': [['cuarteto'], 'AR'], 'Cumbia': [['cumbia', 'cumbia villera', 'cumbia argentina']], 'RKT y turreo': [['rkt', 'turreo', 'cumbia villera'], 'AR'], 'Cachengue': [['cachengue', 'reggaeton'], 'AR'], 'Trap y rap': [['hip hop', 'rap', 'trap']], 'Reggaetón y urbano': [['reggaeton', 'latin urban', 'urbano latino']],
    'Rock nacional': [['rock', 'rock argentino', 'argentine rock', 'rock nacional'], 'AR'], 'Folklore': [['folklore', 'folklore argentino', 'chacarera', 'zamba', 'chamamé', 'nueva canción', 'folk'], 'AR'], 'Tango': [['tango', 'milonga']], 'Electrónica': [['electronic', 'dance', 'edm']], 'Regional mexicano': [['regional mexicano', 'corrido', 'norteño', 'banda', 'mariachi', 'ranchera']],
    'Funk brasileño': [['funk carioca', 'baile funk', 'funk brasileiro']], 'Samba y pagode': [['samba', 'pagode']], 'Brasileña': [['mpb', 'bossa nova', 'forró', 'axé'], 'BR'], 'Afrobeat y africana': [['afrobeats', 'afrobeat', 'amapiano', 'african']], 'Reggae y dancehall': [['reggae', 'dancehall', 'ska']], 'R&B y soul': [['r&b', 'soul', 'contemporary r&b']], 'Funk y disco': [['funk', 'disco']],
    'Drum and bass y dubstep': [['drum and bass', 'dubstep', 'jungle']], 'Indie y alternativo': [['indie rock', 'indie pop', 'alternative rock', 'indie']], 'Clásica': [['classical']], 'Ambient e instrumental': [['ambient', 'new age']], 'Cantautor y folk': [['singer-songwriter', 'folk']], 'Boleros y baladas': [['bolero', 'balada', 'latin ballad']], 'Salsa y tropical': [['salsa', 'tropical', 'son cubano']], 'Bandas sonoras': [['soundtrack']],
    'Infantil': [["children's music"]], 'Cristiana y gospel': [['gospel', 'christian']], 'J-pop y anime': [['j-pop', 'anime']], 'Latina': [['latin', 'latin pop']], 'Pop latino': [['latin pop']], 'Músicas del mundo': [['world', 'world music']], 'Humor y hablado': [['comedy']], 'Árabe, India y Turquía': [['arabic', 'bollywood', 'turkish']] };
  const S = { clasica: 'classical', electronica: 'electronic', instrumental: 'instrumental', 'musica disco': 'disco', cristiana: 'christian', infantil: "children's music", villera: 'cumbia villera', norteno: 'norteño', 'rock and roll': 'rock and roll', 'r&b': 'r&b', rnb: 'r&b', rap: 'hip hop', reggaeton: 'reggaeton', 'jazz latino': 'latin jazz', metalcore: 'metalcore', alternativo: 'alternative rock', anos80: '80s', chamame: 'chamamé' };
  const sinAc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function etiquetas(g) { if (N[g]) return N[g]; const p = sinAc(g), l = [...new Set([S[p] || p, g.toLowerCase().trim()])]; return [l]; }
  const espera = ms => new Promise(r => setTimeout(r, ms)), limpio = s => String(s).replace(/[\\"]/g, ' ');
  let turno = Promise.resolve();
  // MusicBrainz admite una consulta por segundo y a veces contesta "ocupado": se espera y se reintenta.
  const mb = (ruta, sigue) => { const p = turno.then(async () => { for (let i = 0; i < 7; i++) { await espera(i ? 1200 + 900 * i : 1100); if (!sigue()) throw { corte: true }; let r; try { r = await fetch('https://musicbrainz.org/ws/2/' + ruta) } catch { continue } if (r.ok) return r.json(); if (r.status !== 503 && r.status !== 429) break } throw { red: true } }); turno = p.catch(() => {}); return p };
  const memoria = new Map();
  async function artistas(g, pais, sigue) {
    const [et, propio] = etiquetas(g), p = pais || propio, k = g + '|' + (p || '');
    if (!memoria.has(k)) { const r = await mb('artist?fmt=json&limit=90&query=' + encodeURIComponent('(' + et.map(e => `tag:"${limpio(e)}"`).join(' OR ') + ')' + (p ? ` AND country:${p}` : '')), sigue); memoria.set(k, r.artists.map(a => ({ id: a.id, p: a.country }))) }
    return { et, p, l: memoria.get(k) };
  }
  async function musicbrainz({ g, desde, hasta, pais, sigue }) {
    const { et, p, l } = await artistas(g, pais, sigue), ar = new Set(l.filter(a => a.p === 'AR').map(a => a.id)), partes = [];
    if (!p) partes.push(...et.map(e => `tag:"${limpio(e)}"`));
    if (l.length) partes.push('arid:(' + l.map(a => a.id).join(' OR ') + ')');
    if (!partes.length) return [];
    const q = `(${partes.join(' OR ')}) AND firstreleasedate:[${desde} TO ${hasta}] AND NOT secondarytype:compilation`, sal = [];
    for (let o = 0; o < 200; o += 100) { const r = await mb('release-group?fmt=json&limit=100&offset=' + o + '&query=' + encodeURIComponent(q), sigue); sal.push(...r['release-groups']); if (r.count <= o + 100) break }
    let esc = {};
    try { const r = await fetch('https://api.listenbrainz.org/1/popularity/release-group', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ release_group_mbids: sal.map(x => x.id) }) }); if (r.ok) for (const x of await r.json()) esc[x.release_group_mbid] = x.total_listen_count || 0 } catch {}
    return sal.filter(x => x['first-release-date']).map(x => ({ t: x.title, a: x['artist-credit'].map(c => c.name + (c.joinphrase || '')).join(''), f: x['first-release-date'], tipo: x['primary-type'] === 'Single' ? 'tema' : 'disco', c: `https://coverartarchive.org/release-group/${x.id}/front-250`, lb: esc[x.id] || undefined, na: x['artist-credit'].some(c => ar.has(c.artist?.id)) ? 1 : undefined }));
  }
  async function itunes({ g, desde, hasta, pais, sigue }) {
    const [et, propio] = etiquetas(g); if (pais || propio) return []; // iTunes no dice de qué país es el artista
    const sal = [];
    for (const e of et.slice(0, 2)) for (const tienda of ['AR', 'US', 'ES']) {
      if (!sigue()) throw { corte: true };
      const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(e)}&country=${tienda}&media=music&entity=song&attribute=genreIndex&limit=200`); if (!r.ok) continue;
      for (const x of (await r.json()).results) { const f = x.releaseDate?.slice(0, 10); if (x.kind === 'song' && f && (!desde || (f >= desde && f <= hasta))) sal.push({ t: x.trackName, a: x.artistName, f, tipo: 'tema', c: x.artworkUrl100?.replace('100x100', '160x160') }) }
    }
    return sal;
  }
  return { itunes, musicbrainz, etiquetas };
})();
