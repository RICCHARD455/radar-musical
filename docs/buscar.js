// Busca en vivo cualquier género y fecha: iTunes (canciones conocidas, con portada) y MusicBrainz (catálogo abierto, casi todos los géneros).
const Buscador = (() => {
  // Cómo se llama cada género de la lista en esas fuentes. [etiquetas, país opcional]
  const N = { 'Cuarteto': [['cuarteto'], 'AR'], 'Cumbia': [['cumbia', 'cumbia villera', 'cumbia argentina']], 'RKT y turreo': [['rkt', 'turreo', 'cumbia villera'], 'AR'], 'Cachengue': [['cachengue', 'reggaeton'], 'AR'], 'Trap y rap': [['hip hop', 'rap', 'trap']], 'Reggaetón y urbano': [['reggaeton', 'latin urban', 'urbano latino']],
    'Rock nacional': [['rock', 'rock argentino', 'argentine rock', 'rock nacional'], 'AR'], 'Folklore': [['folklore', 'folklore argentino', 'chacarera', 'zamba', 'chamamé', 'nueva canción', 'folk'], 'AR'], 'Tango': [['tango', 'milonga']], 'Electrónica': [['electronic', 'dance', 'edm']], 'Regional mexicano': [['regional mexicano', 'corrido', 'norteño', 'banda', 'mariachi', 'ranchera']],
    'Funk brasileño': [['funk carioca', 'baile funk', 'funk brasileiro']], 'Samba y pagode': [['samba', 'pagode']], 'Brasileña': [['mpb', 'bossa nova', 'forró', 'axé'], 'BR'], 'Afrobeat y africana': [['afrobeats', 'afrobeat', 'amapiano', 'african']], 'Reggae y dancehall': [['reggae', 'dancehall', 'ska']], 'R&B y soul': [['r&b', 'soul', 'contemporary r&b']], 'Funk y disco': [['funk', 'disco']],
    'Drum and bass': [['drum and bass', 'liquid funk', 'neurofunk']], 'Dubstep y bass': [['dubstep', 'brostep', 'bass music', 'future bass']], 'Tech house': [['tech house']], 'Bass house': [['bass house', 'g-house']], 'Future rave y future house': [['future house', 'future rave', 'future bounce']], 'Slap house y brazilian bass': [['slap house', 'brazilian bass']], 'Tropical house': [['tropical house']], 'Moombahton y global bass': [['moombahton', 'global bass', 'tropical bass']], 'Cumbia electrónica': [['digital cumbia', 'cumbia digital', 'electrocumbia', 'nu cumbia']], 'Amapiano y gqom': [['amapiano', 'gqom']], 'IDM y ambient': [['idm', 'ambient', 'ambient techno', 'glitch']], 'Trip hop y chillout': [['trip hop', 'chillout', 'downtempo']], 'Lo-fi y chillhop': [['lo-fi hip hop', 'chillhop']], 'Phonk': [['phonk', 'drift phonk']], 'Electro swing': [['electro swing']], 'Synthpop': [['synth-pop', 'synthpop', 'new wave']], 'Italo disco': [['italo-disco', 'hi-nrg']], 'Rave y acid house': [['acid house', 'rave', 'hardcore breaks']], 'Jungle y breakcore': [['jungle', 'breakcore', 'ragga jungle']], 'Jersey club y footwork': [['jersey club', 'footwork', 'juke', 'baltimore club']], 'Hyperpop': [['hyperpop', 'bubblegum bass', 'digicore']], 'Industrial y EBM': [['ebm', 'industrial', 'electro-industrial', 'futurepop']], 'Deep house': [['deep house']], 'Afro house': [['afro house']], 'Melodic techno': [['melodic techno', 'melodic house']], 'Hard techno': [['hard techno', 'schranz', 'industrial techno']], 'Minimal': [['minimal techno', 'microhouse', 'minimal house']], 'Progressive house': [['progressive house']], 'Psytrance': [['psytrance', 'goa trance', 'psychedelic trance', 'progressive psytrance']], 'EDM y big room': [['edm', 'big room house', 'electro house', 'progressive electro house']], 'Hardstyle y hardcore': [['hardstyle', 'gabber', 'happy hardcore', 'hardcore techno', 'rawstyle']], 'UK garage': [['uk garage', '2-step', 'speed garage', 'future garage']], 'Electro y breakbeat': [['electro', 'breakbeat', 'big beat', 'electroclash']], 'Nu disco y french house': [['nu disco', 'french house']], 'Latin house y guaracha': [['guaracha', 'latin house', 'tribal house']], 'Organic house y downtempo': [['organic house', 'downtempo', 'folktronica']], 'Eurodance': [['eurodance', 'italo dance', 'hands up']], 'Synthwave': [['synthwave', 'darksynth', 'outrun']], 'House': [['house', 'chicago house', 'garage house']], 'Techno': [['techno', 'detroit techno', 'acid techno', 'dub techno']], 'Trance': [['trance', 'uplifting trance', 'vocal trance', 'progressive trance']], 'Indie y alternativo': [['indie rock', 'indie pop', 'alternative rock', 'indie']], 'Clásica': [['classical']], 'Ambient e instrumental': [['ambient', 'new age']], 'Cantautor y folk': [['singer-songwriter', 'folk']], 'Boleros y baladas': [['bolero', 'balada', 'latin ballad']], 'Salsa y tropical': [['salsa', 'tropical', 'son cubano']], 'Bandas sonoras': [['soundtrack']],
    'Infantil': [["children's music"]], 'Cristiana y gospel': [['gospel', 'christian']], 'J-pop y anime': [['j-pop', 'anime']], 'Latina': [['latin', 'latin pop']], 'Pop latino': [['latin pop']], 'Músicas del mundo': [['world', 'world music']], 'Humor y hablado': [['comedy']], 'Árabe, India y Turquía': [['arabic', 'bollywood', 'turkish']] };
  const S = { clasica: 'classical', electronica: 'electronic', instrumental: 'instrumental', 'musica disco': 'disco', cristiana: 'christian', infantil: "children's music", villera: 'cumbia villera', norteno: 'norteño', 'rock and roll': 'rock and roll', 'r&b': 'r&b', rnb: 'r&b', rap: 'hip hop', reggaeton: 'reggaeton', 'jazz latino': 'latin jazz', metalcore: 'metalcore', alternativo: 'alternative rock', anos80: '80s', chamame: 'chamamé' };
  // Cómo suele escribirse cada subgénero electrónico. Va de lo más específico a lo más general.
  const ALIAS = [[/^(hard ?techno|schranz|techno duro|techno industrial|industrial techno|peak ?time)$/, 'Hard techno'], [/^(melodic|techno melodico|melodic ?techno|melodic house.*)$/, 'Melodic techno'], [/^(minimal.*|micro ?house|rominimal)$/, 'Minimal'], [/^(tech ?house|tekhouse)$/, 'Tech house'], [/^(techno|tecno|techno music|acid techno|acid|detroit techno|dub techno)$/, 'Techno'], [/^(progressive|progre|progresivo|prog house|progressive ?house|house progresivo)$/, 'Progressive house'], [/^(deep|deep ?house)$/, 'Deep house'], [/^(tropical|tropical ?house)$/, 'Tropical house'], [/^(slap ?house|brazilian ?bass|bass brasile.*)$/, 'Slap house y brazilian bass'], [/^(bass ?house|g ?house|uk ?bass)$/, 'Bass house'], [/^(future ?(house|rave|bounce))$/, 'Future rave y future house'], [/^(moombah.*|global ?bass|tropical ?bass)$/, 'Moombahton y global bass'], [/^((cumbia|folklore) (electronica|digital)|electro ?cumbia|digital cumbia)$/, 'Cumbia electrónica'], [/^(amapiano|gqom|piano sudafricano)$/, 'Amapiano y gqom'], [/^(idm|ambient techno|glitch|experimental)$/, 'IDM y ambient'], [/^(trip ?hop|chill ?out|lounge|chill)$/, 'Trip hop y chillout'], [/^(lo ?fi.*|chill ?hop)$/, 'Lo-fi y chillhop'], [/^(phonk|drift ?phonk|phonk .*)$/, 'Phonk'], [/^electro ?swing$/, 'Electro swing'], [/^(synth ?pop|techno ?pop|electro ?pop)$/, 'Synthpop'], [/^(italo|italo ?disco|hi ?nrg)$/, 'Italo disco'], [/^(rave|acid ?house|old ?school rave)$/, 'Rave y acid house'], [/^(jungle|breakcore|ragga jungle)$/, 'Jungle y breakcore'], [/^(jersey.*|footwork|juke|club)$/, 'Jersey club y footwork'], [/^(hyper ?pop|pc music|digicore)$/, 'Hyperpop'], [/^(industrial|ebm|dark ?electro)$/, 'Industrial y EBM'], [/^(afro ?house|afro ?tech|afro)$/, 'Afro house'], [/^(psy.*|goa.*|full ?on|dark ?psy)$/, 'Psytrance'], [/^(trance|uplifting.*|vocal trance)$/, 'Trance'], [/^(edm|big ?room|electro ?house|festival.*|mainstage)$/, 'EDM y big room'], [/^(hardstyle|hardcore techno|gabber|gabba|raw ?style|happy hardcore|frenchcore|hard ?dance)$/, 'Hardstyle y hardcore'], [/^(d ?n ?b|dnb|d&b|drum.*bass|neurofunk|liquid.*)$/, 'Drum and bass'], [/^(dub ?step|brostep|riddim|future ?bass|bass ?music|bass|trap edm)$/, 'Dubstep y bass'], [/^(uk ?garage|ukg|garage|2 ?step|speed garage)$/, 'UK garage'], [/^(electro|break ?beats?|breaks|big ?beat|electroclash)$/, 'Electro y breakbeat'], [/^(nu ?disco|french ?house|disco ?house|funky ?house)$/, 'Nu disco y french house'], [/^(guaracha|aleteo|zapateo|latin ?house|latin ?tech|tribal|tribal house)$/, 'Latin house y guaracha'], [/^(organic.*|down ?tempo)$/, 'Organic house y downtempo'], [/^(euro ?dance|dance (de los )?90s?|italo ?dance|dance 90)$/, 'Eurodance'], [/^(synth ?wave|retro ?wave|outrun|dark ?synth)$/, 'Synthwave'], [/^(house|house music|chicago house|classic house)$/, 'House'], [/^(electronica|electronic|musica electronica|dance)$/, 'Electrónica']];
  const ELECTRO = ['House', 'Tech house', 'Deep house', 'Afro house', 'Bass house', 'Progressive house', 'Tropical house', 'Future rave y future house', 'Slap house y brazilian bass', 'Latin house y guaracha', 'Organic house y downtempo', 'Nu disco y french house', 'Techno', 'Melodic techno', 'Hard techno', 'Minimal', 'Trance', 'Psytrance', 'EDM y big room', 'Hardstyle y hardcore', 'Drum and bass', 'Jungle y breakcore', 'Dubstep y bass', 'UK garage', 'Jersey club y footwork', 'Electro y breakbeat', 'Rave y acid house', 'Eurodance', 'Italo disco', 'Synthpop', 'Synthwave', 'Hyperpop', 'Industrial y EBM', 'Moombahton y global bass', 'Cumbia electrónica', 'Amapiano y gqom', 'Phonk', 'Electro swing', 'IDM y ambient', 'Trip hop y chillout', 'Lo-fi y chillhop'];
  // En estos el nombre que les pone iTunes no dice “electrónica”: alcanza con que sea el artista de referencia.
  const LIBRES = ['Cumbia electrónica', 'Amapiano y gqom', 'Trip hop y chillout', 'Lo-fi y chillhop', 'Phonk', 'Electro swing', 'Synthpop', 'Italo disco', 'Jersey club y footwork', 'Hyperpop', 'Industrial y EBM', 'Moombahton y global bass'];
  const canonico = g => { const p = sinAc(g).replace(/[-_.\/]+/g, ' ').replace(/\s+/g, ' ').trim(); return ALIAS.find(([r]) => r.test(p))?.[1] || null };
  const EL = /dance|electr|house|techno|trance|dubstep|jungle|hardcore|garage|ambient|downtempo|breakbeat|idm/i;
  // Artistas de referencia de cada subgénero, con su número de iTunes.
  let refs = null; const referencias = async () => refs ??= await fetch('data/electronica.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  // Una etiqueta suelta no alcanza: el género tiene que estar entre los principales del artista (así un grupo de pop no aparece en techno).
  const principal = (x, et) => { const T = x.tags || []; if (!T.length) return false; const m = Math.max(...T.map(t => t.count || 0)), e = et.map(sinAc); return T.some(t => e.includes(sinAc(t.name)) && (t.count || 0) >= Math.max(1, m * .5)) };
  const sinAc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function etiquetas(g) { if (N[g]) return N[g]; const p = sinAc(g), l = [...new Set([S[p] || p, g.toLowerCase().trim()])]; return [l]; }
  const espera = ms => new Promise(r => setTimeout(r, ms)), limpio = s => String(s).replace(/[\\"]/g, ' ');
  let turno = Promise.resolve();
  // MusicBrainz admite una consulta por segundo y a veces contesta "ocupado": se espera y se reintenta.
  const mb = (ruta, sigue) => { const p = turno.then(async () => { for (let i = 0; i < 7; i++) { await espera(i ? 1200 + 900 * i : 1100); if (!sigue()) throw { corte: true }; let r; try { r = await fetch('https://musicbrainz.org/ws/2/' + ruta) } catch { continue } if (r.ok) return r.json(); if (r.status !== 503 && r.status !== 429) break } throw { red: true } }); turno = p.catch(() => {}); return p };
  const memoria = new Map();
  async function artistas(g, pais, sigue) {
    const [et, propio] = etiquetas(g), p = pais || propio, k = g + '|' + (p || '');
    if (!memoria.has(k)) { const r = await mb('artist?fmt=json&limit=100&query=' + encodeURIComponent('(' + et.map(e => `tag:"${limpio(e)}"`).join(' OR ') + ')' + (p ? ` AND country:${p}` : '')), sigue); memoria.set(k, r.artists.filter(a => principal(a, et)).map(a => ({ id: a.id, p: a.country }))) }
    return { et, p, l: memoria.get(k) };
  }
  async function musicbrainz({ g, desde, hasta, pais, sigue }) {
    const { et, p, l } = await artistas(g, pais, sigue), ar = new Set(l.filter(a => a.p === 'AR').map(a => a.id)), partes = [];
    const suyos = new Set(l.map(a => a.id)); if (!p) partes.push(...et.map(e => `tag:"${limpio(e)}"`));
    if (l.length) partes.push('arid:(' + l.map(a => a.id).join(' OR ') + ')');
    if (!partes.length) return [];
    const q = `(${partes.join(' OR ')}) AND firstreleasedate:[${desde} TO ${hasta}] AND NOT secondarytype:compilation`, sal = [];
    for (let o = 0; o < 200; o += 100) { const r = await mb('release-group?fmt=json&limit=100&offset=' + o + '&query=' + encodeURIComponent(q), sigue); sal.push(...r['release-groups']); if (r.count <= o + 100) break }
    let esc = {};
    try { const r = await fetch('https://api.listenbrainz.org/1/popularity/release-group', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ release_group_mbids: sal.map(x => x.id) }) }); if (r.ok) for (const x of await r.json()) esc[x.release_group_mbid] = x.total_listen_count || 0 } catch {}
    return sal.filter(x => x['first-release-date'] && (x['artist-credit'].some(c => suyos.has(c.artist?.id)) || principal(x, et))).map(x => ({ t: x.title, a: x['artist-credit'].map(c => c.name + (c.joinphrase || '')).join(''), f: x['first-release-date'], tipo: x['primary-type'] === 'Single' ? 'tema' : 'disco', c: `https://coverartarchive.org/release-group/${x.id}/front-250`, lb: esc[x.id] || undefined, na: x['artist-credit'].some(c => ar.has(c.artist?.id)) ? 1 : undefined }));
  }
  /* iTunes: 1) canciones más conocidas del género; 2) toda la discografía de esos artistas en la fecha pedida. Avisa a medida que encuentra. */
  const semillas = new Map(), pedirI = async u => { for (let i = 0; i < 3; i++) { const r = await fetch('https://itunes.apple.com/' + u); if (r.ok) return (await r.json()).results; await espera(4000 * (i + 1)) } throw { red: true } };
  const tapa = u => u?.replace(/\/\d+x\d+[a-z]*\./, '/160x160bb.');
  async function itunes({ g, desde, hasta, pais, tienda, sigue, avance = () => {} }) {
    const [et, propio] = etiquetas(g); if (pais || propio) return []; // iTunes no dice de qué país es el artista
    if (g === 'Electrónica' || ELECTRO.includes(g)) return electro({ g, desde, hasta, sigue, avance });
    if (!semillas.has(g)) {
      const r = await Promise.allSettled(['US', tienda || 'AR', 'ES'].map((t, i) => pedirI(`search?term=${encodeURIComponent(et[i === 2 && et[1] ? 1 : 0])}&country=${t}&media=music&entity=song&attribute=genreIndex&limit=200`)));
      const l = r.flatMap(x => x.value ?? []).filter(x => x.kind === 'song' && x.releaseDate); if (!l.length && r.some(x => x.status === 'rejected')) throw { red: true };
      semillas.set(g, l);
    }
    // Si iTunes usa ese mismo nombre de género, se descarta lo que figura con otro (por ejemplo, rock dentro de jazz).
    const l = semillas.get(g), es = x => et.some(e => sinAc(x.primaryGenreName || '').includes(sinAc(e))), estricto = l.filter(es).length > l.length * .1, AJENO = /k-?pop|j-?pop|anime|soundtrack|children|holiday|karaoke|comedy|spoken|fitness/i, ok = x => estricto ? es(x) : es(x) || !AJENO.test(x.primaryGenreName || '');
    const en = f => !desde || (f >= desde && f <= hasta), sal = [];
    const sumar = m => { if (m.length) { sal.push(...m); avance(m) } };
    sumar(l.filter(x => ok(x) && en(x.releaseDate.slice(0, 10))).map(x => ({ t: x.trackName, a: x.artistName, f: x.releaseDate.slice(0, 10), tipo: 'tema', c: tapa(x.artworkUrl100) })));
    if (!desde) return sal;
    const veces = new Map(); for (const x of l) if (ok(x)) veces.set(x.artistId, (veces.get(x.artistId) || 0) + 1);
    const ids = [...veces].sort((a, b) => b[1] - a[1]).slice(0, 100).map(x => x[0]), grupos = []; for (let i = 0; i < ids.length; i += 20) grupos.push(ids.slice(i, i + 20));
    let mal = 0;
    for (let i = 0; i < grupos.length; i += 3) {
      if (!sigue()) throw { corte: true };
      await Promise.all(grupos.slice(i, i + 3).map(async q => { try {
        const r = await pedirI('lookup?id=' + q.join(',') + '&country=US&entity=album&limit=200');
        sumar(r.filter(x => x.wrapperType === 'collection' && x.releaseDate && en(x.releaseDate.slice(0, 10)) && ok(x)).map(x => ({ t: x.collectionName.replace(/ - (Single|EP)$/, ''), a: x.artistName, f: x.releaseDate.slice(0, 10), tipo: / - Single$/.test(x.collectionName) ? 'tema' : 'disco', c: tapa(x.artworkUrl100) })));
      } catch { mal++ } }));
    }
    if (mal === grupos.length && mal) throw { red: true };
    return sal;
  }
  /* Electrónica: se recorre la discografía de los artistas de referencia del subgénero. Nada entra solo por el nombre. */
  async function electro({ g, desde, hasta, sigue, avance }) {
    const R = await referencias(), L = g === 'Electrónica' ? ELECTRO.flatMap(x => (R[x] || []).slice(0, 2)) : R[g] || [], libre = LIBRES.includes(g), sal = []; let mal = 0, van = 0;
    if (!L.length) throw { red: true };
    const nom = s => sinAc(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const sumar = l => { const m = []; for (const y of l) {
      const f = y.releaseDate?.slice(0, 10), alb = y.wrapperType === 'collection'; if (!f || (!alb && y.kind !== 'song') || (desde && (f < desde || f > hasta)) || !(libre || EL.test(y.primaryGenreName || ''))) continue;
      m.push({ t: alb ? y.collectionName.replace(/ - (Single|EP)$/, '') : y.trackName, a: y.artistName, f, tipo: alb && !/ - Single$/.test(y.collectionName) ? 'disco' : 'tema', c: tapa(y.artworkUrl100) }) } if (m.length) { sal.push(...m); avance(m) } };
    const con = L.filter(x => x[1] > 0).map(x => x[1]), sin = L.filter(x => !x[1]).map(x => x[0]);
    for (let i = 0; i < con.length; i += 10) {
      if (!sigue()) throw { corte: true };
      const q = con.slice(i, i + 10).join(','); van += 2;
      for (const x of await Promise.allSettled([pedirI(`lookup?id=${q}&country=US&entity=album&limit=200&sort=recent`), pedirI(`lookup?id=${q}&country=US&entity=song&limit=100`)])) x.status === 'rejected' ? mal++ : sumar(x.value);
      await espera(1500);
    }
    // Los que todavía no tienen número se buscan por nombre exacto, de a uno: iTunes admite unas 20 consultas por minuto.
    for (const a of sin) {
      if (!sigue()) throw { corte: true }; van++;
      try { const k = nom(a); sumar((await pedirI(`search?term=${encodeURIComponent(a)}&country=US&media=music&entity=song&attribute=artistTerm&limit=200`)).filter(x => nom(x.artistName.split(/,|&| feat/)[0]) === k || nom(x.artistName) === k)) } catch { mal++ }
      await espera(2600);
    }
    if (mal === van) throw { red: true };
    return sal;
  }
  /* Artistas que MusicBrainz ubica en una provincia o estado (dónde se formaron o dónde trabajan). */
  const EN = { Inglaterra: 'England', Escocia: 'Scotland', Gales: 'Wales', 'Irlanda del Norte': 'Northern Ireland' };
  async function locales({ pais, prov, sigue }) {
    const z = limpio(EN[prov] || prov.replace(/^(Comunidad Foral de|Comunidad de|Comunidad|Principado de|Región Metropolitana de|Región de|Ciudad Autónoma de|Distrito Capital de) /, '')), l = [];
    for (let o = 0; o < 400; o += 100) { const r = await mb(`artist?fmt=json&limit=100&offset=${o}&query=` + encodeURIComponent(`(area:"${z}" OR beginarea:"${z}") AND country:${pais}`), sigue); l.push(...r.artists.map(a => String(a.name))); if (r.count <= o + 100) break }
    return l;
  }
  return { itunes, musicbrainz, etiquetas, locales, canonico, ELECTRO, LIBRES };
})();
