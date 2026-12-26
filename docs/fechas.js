// Verifica en el momento el año de las canciones que se están viendo: MusicBrainz (primera edición) y, para desempatar, las otras ediciones de iTunes.
const Fechas = (() => {
  const nz = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[([]\s*(feat|ft|with|con|w\/)[^)\]]*[)\]]/g, ' ').replace(/\s(feat|ft)\.?\s.*$/, ' ').replace(/[-–([]\s*(\d{4}\s*)?(re)?master(ed|izado)?(\s*\d{4})?( version)?\s*[)\]]?/g, ' ').replace(/[([](single|album|radio|original) (version|edit)[)\]]/g, ' ').replace(/[^\p{L}\p{N}#*]+/gu, ' ').trim();
  const ar = t => t.a.split(/\s*(?:,|&| x | feat\.? )\s*/i)[0].trim(), ti = t => t.t.replace(/\s*[([](feat|ft|with|con|single|album|radio|remaster)[^)\]]*[)\]]/gi, '').trim() || t.t;
  const en = t => t.a.replace(/\s(feat|ft)\.?\s.*$/i, '').trim(), na = s => nz(s).replace(/ (and|y|e) /g, ' ').replace(/^(the|los|las|la|el) /, '');
  const suyo = (t, cred) => { const n = [na(ar(t)), na(en(t))]; return n.includes(na((cred || []).map(c => (c.name || '') + (c.joinphrase || '')).join(''))) || !!cred?.some(c => n.includes(na(c.name)) || n.includes(na(c.artist?.name))) }; // "Earth, Wind & Fire" es un solo artista
  const primera = l => { if (!l.length) return null; const y = l.map(x => x.slice(0, 4)).sort()[0]; return l.filter(x => x.startsWith(y)).sort((p, q) => q.length - p.length || p.localeCompare(q))[0] };
  const pedir = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.json() }, espera = ms => new Promise(r => setTimeout(r, ms));
  async function mb(t) {
    const q = `recording:"${ti(t).replace(/["\\]/g, ' ')}" AND (artist:"${ar(t).replace(/["\\]/g, ' ')}" OR artist:"${en(t).replace(/["\\]/g, ' ')}")`, n = nz(ti(t));
    for (let i = 0; ; i++) try { return primera((await pedir('https://musicbrainz.org/ws/2/recording?fmt=json&limit=50&query=' + encodeURIComponent(q))).recordings.filter(x => /^\d{4}(-\d\d){0,2}$/.test(x['first-release-date'] || '') && nz(x.title) === n && suyo(t, x['artist-credit'])).map(x => x['first-release-date'])) } catch (e) { if (i > 7) throw e; await espera(1200 + 200 * i) }
  }
  const itunes = async t => { const n = nz(ti(t)), a = na(ar(t)); return primera((await pedir('https://itunes.apple.com/search?' + new URLSearchParams({ term: ti(t) + ' ' + ar(t), country: 'US', media: 'music', entity: 'song', limit: 50 }))).results.filter(x => x.releaseDate && !/-01-01T/.test(x.releaseDate) && nz(x.trackName) === n && na(x.artistName).includes(a)).map(x => x.releaseDate.slice(0, 10))) };
  // Un año anterior se acepta; uno posterior, solo si dos fuentes coinciden. Si no hay certeza devuelve null.
  async function verificar(t) {
    const d = await mb(t); if (!d) return null; const y = +d.slice(0, 4), a = +t.f.slice(0, 4);
    if (y <= a) return d; if (Date.now() - Date.parse(d) < 90 * 864e5) return null; // una reedición recién salida
    const o = await itunes(t).catch(() => null); return o && Math.abs(+o.slice(0, 4) - y) <= 1 ? (o < d ? o : d) : null;
  }
  return { verificar, espera };
})();
