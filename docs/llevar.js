// Lleva las listas a otras apps: texto y CSV para pasar playlists, y carpetas (crates) para Serato. Todo se arma en el dispositivo.
const Llevar = (() => {
  const enc = new TextEncoder(), pl = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const plano = s => pl(s).replace(/['’`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const VERS = ['remix', 'rmx', 'extended', 'mashup', 'edit', 'bootleg', 'karaoke', 'instrumental', 'vivo', 'live', 'acustico', 'acoustic', 'enganchado'];
  const AUDIO = /\.(mp3|m4a|aac|wav|aif|aiff|flac|ogg|alac|mp4)$/i;
  const campo = x => { let s = String(x ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s };
  const csv = l => '\ufeff' + [['Title', 'Artist', 'BPM', 'Genre', 'Year', 'Camelot', 'Intensity', 'Stars', 'Spotify URL'], ...l.map(x => [x.t, x.a, x.b || '', x.g || '', x.f || '', x.cam || '', x.int || '', x.pop || '', x.sp ? 'https://open.spotify.com/track/' + x.sp : ''])].map(f => f.map(campo).join(',')).join('\r\n') + '\r\n';
  const texto = l => l.map(x => x.a + ' - ' + x.t).join('\n');
  const base = t => plano(pl(t).replace(/[([][^)\]]*[)\]]/g, ' ').replace(/\s(feat|ft)\.?\s.*$/, ' ').replace(/\s-\s.*$/, ' ')) || plano(t);
  const marcas = s => { const p = new Set(plano(s).split(' ')); if (p.has('rmx')) p.add('remix'); return VERS.filter(v => v !== 'rmx' && p.has(v)) };
  // Junta cada tema con un archivo: el título completo tiene que estar en el nombre y el artista en el nombre o en la carpeta.
  function juntar(temas, rutas) {
    const A = rutas.filter(r => AUDIO.test(r) && !/(^|\/)\._/.test(r)).map(r => { const n = r.split('/').pop().replace(AUDIO, ''); return { r, n: ' ' + plano(n) + ' ', c: ' ' + plano(r.replace(AUDIO, '')) + ' ', m: marcas(n) } });
    const si = [], no = [];
    for (const t of temas) {
      const q = ' ' + base(t.t) + ' ', ar = t.a.split(/,|&/).map(plano).filter(Boolean), m = marcas(t.t); let mejor = null, pts = Infinity;
      for (const f of A) {
        if (!f.n.includes(q) || !ar.some(a => f.c.includes(' ' + a + ' ')) || !m.every(v => f.m.includes(v))) continue;
        const p = f.m.filter(v => !m.includes(v)).length * 1000 + f.n.length; if (p < pts) { pts = p; mejor = f }
      }
      mejor ? si.push({ t, r: mejor.r }) : no.push(t);
    }
    return { si, no, archivos: A.length };
  }
  // Serato guarda la ruta sin la letra del disco y con barras comunes.
  function rutaSerato(carpeta, rel) {
    const b = carpeta.trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/').replace(/\/+$/, ''), partes = rel.split('/');
    if (!/^([a-z]:\/|\/)/i.test(b + '/')) return null;
    const raiz = b.replace(/^[a-z]:/i, '').replace(/^\/Volumes\/[^/]+/, '').replace(/^\/+/, '');
    const ult = b.replace(/^[a-z]:$/i, '').split('/').pop();
    if (ult && ult.normalize('NFC').toLowerCase() !== partes[0].normalize('NFC').toLowerCase()) return null;
    return [raiz, ...partes.slice(1)].filter(Boolean).join('/');
  }
  const u16 = s => { const o = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); o[2 * i] = c >> 8; o[2 * i + 1] = c & 255 } return o };
  const unir = l => { const o = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length } return o };
  const bloque = (n, d) => { const h = new Uint8Array(8); h.set(enc.encode(n)); new DataView(h.buffer).setUint32(4, d.length); return unir([h, d]) };
  const crate = rutas => unir([bloque('vrsn', u16('1.0/Serato ScratchLive Crate')), ...[...new Set(rutas)].map(r => bloque('otrk', bloque('ptrk', u16(r))))]);
  const nombre = s => String(s).replace(/[<>:"/\\|?*%\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.+$/, '').slice(0, 60) || 'Radar';
  const TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 });
  const crc = d => { let c = ~0; for (const x of d) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 };
  function zip(arch) {
    const partes = [], dir = []; let pos = 0;
    for (const [n, d] of arch) {
      const nb = enc.encode(n), c = crc(d), cab = (firma, extra) => { const h = new Uint8Array(extra ? 46 : 30), v = new DataView(h.buffer), o = extra ? 2 : 0; v.setUint32(0, firma, true); if (extra) v.setUint16(4, 20, true); v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x800, true); v.setUint16(12 + o, 0x5c21, true); v.setUint32(14 + o, c, true); v.setUint32(18 + o, d.length, true); v.setUint32(22 + o, d.length, true); v.setUint16(26 + o, nb.length, true); if (extra) v.setUint32(42, pos, true); return h };
      dir.push(cab(0x02014b50, true), nb); const l = cab(0x04034b50, false); partes.push(l, nb, d); pos += l.length + nb.length + d.length;
    }
    const t = dir.reduce((s, x) => s + x.length, 0), f = new Uint8Array(22), v = new DataView(f.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, arch.length, true); v.setUint16(10, arch.length, true); v.setUint32(12, t, true); v.setUint32(16, pos, true);
    return unir([...partes, ...dir, f]);
  }
  // grupos: [[nombre, [rutas]]]. Sale una carpeta principal y adentro una por grupo ("%%" es el separador de Serato).
  const carpetas = (raiz, grupos) => { const r = nombre(raiz), g = grupos.filter(x => x[1].length); return zip([[r + '.crate', crate(g.flatMap(x => x[1]))], ...g.map(([n, l]) => [r + '%%' + nombre(n) + '.crate', crate(l)])]) };
  return { csv, texto, juntar, rutaSerato, crate, carpetas, zip };
})();
if (typeof module === 'object') module.exports = Llevar;
