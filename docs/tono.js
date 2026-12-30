// Calcula la tonalidad de un tema escuchando la muestra de 30 segundos de iTunes. Se hace en el dispositivo y el audio no se guarda.
const Tono = (() => {
  // Perfiles de Temperley: cuánto pesa cada nota en una tonalidad mayor y en una menor. Elegidos y ajustados con 38 canciones reales.
  const MA = [5, 2, 3.5, 2, 4.5, 4, 2, 4.5, 2, 3.5, 1.5, 4], ME = [5, 2, 3.5, 4.5, 2, 4, 2, 4.5, 3.5, 2, 1.5, 4];
  const camelot = (k, mayor) => ((k * 7 + (mayor ? 7 : 4)) % 12 + 1) + (mayor ? 'B' : 'A');
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] } }
    for (let l = 2; l <= n; l <<= 1) {
      const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a), h = l >> 1;
      for (let i = 0; i < n; i += l) for (let k = 0, cr = 1, ci = 0; k < h; k++) { const p = i + k, q = p + h, x = re[q] * cr - im[q] * ci, y = re[q] * ci + im[q] * cr; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t }
    }
  }
  const correl = (a, b) => { const m = x => x.reduce((s, y) => s + y, 0) / 12, p = m(a), q = m(b); let s = 0, x = 0, y = 0; for (let i = 0; i < 12; i++) { const u = a[i] - p, v = b[i] - q; s += u * v; x += u * u; y += v * v } return s / Math.sqrt(x * y || 1) };
  function deMuestras(d, hz) {
    const N = 8192, re = new Float64Array(N), im = new Float64Array(N), cro = new Array(12).fill(0);
    for (let o = 0; o + N <= d.length; o += N / 2) {
      for (let i = 0; i < N; i++) { re[i] = d[o + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0 }
      fft(re, im); const M = i => Math.hypot(re[i], im[i]), c = new Array(12).fill(0), picos = [];
      for (let i = Math.ceil(50 * N / hz); i < Math.min(N / 2 - 1, 5000 * N / hz); i++) { const m = M(i), a = M(i - 1), b = M(i + 1); if (m > a && m >= b) picos.push([(i + (b - a) / (2 * (2 * m - a - b) || 1)) * hz / N, m]) }
      // Solo las 60 notas más fuertes y entre 100 y 1000 Hz, para que no pese el bombo; los graves cuentan doble porque el bajo marca la tonalidad.
      for (const [f, m] of picos.sort((a, b) => b[1] - a[1]).slice(0, 60)) { if (f < 100 || f > 1000) continue; const x = 12 * Math.log2(f / 440) + 69, r = Math.round(x), w = Math.cos(Math.PI * (x - r)); c[(r % 12 + 12) % 12] += m * w * w * (f < 200 ? 2 : 1) }
      const t = Math.max(...c); if (t > 0) for (let i = 0; i < 12; i++) cro[i] += c[i] / t;
    }
    const l = []; for (let k = 0; k < 12; k++) { const g = cro.map((_, i) => cro[(i + k) % 12]); l.push([correl(g, MA), camelot(k, true)], [correl(g, ME), camelot(k, false)]) }
    l.sort((a, b) => b[0] - a[0]); return l[0][0] > .3 ? { c: l[0][1], seguro: l[0][0] - l[1][0] > .06 } : null;
  }
  /* BPM: se marca cada golpe (cuánto sube el volumen por bandas) y se busca cada cuánto se repite. */
  function golpes(d, hz) {
    const N = 512, H = 128, n = Math.max(0, Math.floor((d.length - N) / H)), e = new Float64Array(n), re = new Float64Array(N), im = new Float64Array(N), B = [0, 150, 400, 900, 2000, 5500].map(f => Math.round(f * N / hz)); let an = null;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < N; i++) { re[i] = d[j * H + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0 }
      fft(re, im); const b = []; for (let k = 0; k < 5; k++) { let s = 0; for (let i = B[k]; i < Math.min(B[k + 1], N / 2); i++) s += re[i] * re[i] + im[i] * im[i]; b.push(Math.log(1e-3 + s)) }
      if (an) for (let k = 0; k < 5; k++) e[j] += Math.max(0, b[k] - an[k]) * (k ? 1 : 1.6); an = b;
    }
    const W = Math.round(hz / H * .4), o = new Float64Array(n); let s = 0; for (let i = -W; i < n; i++) { if (i + W < n) s += e[i + W]; if (i - W - 1 >= 0) s -= e[i - W - 1]; if (i >= 0) o[i] = Math.max(0, e[i] - s / (2 * W + 1)) }
    return { o, r: hz / H };
  }
  // centro: el pulso habitual del género, para elegir entre el doble y la mitad.
  function pulso(d, hz, centro = 115) {
    const { o, r } = golpes(d, hz), n = o.length; if (n < r * 8) return null;
    const M = Math.ceil(r * 60 / 50 * 4) + 2, ac = new Float64Array(M); for (let l = 1; l < M; l++) { let s = 0; for (let i = l; i < n; i++) s += o[i] * o[i - l]; ac[l] = s / (n - l) }
    const en = x => { const i = Math.floor(x), f = x - i; return i + 1 < M ? ac[i] * (1 - f) + ac[i + 1] * f : 0 }; let m = 0, mp = -1;
    for (let b = 55; b <= 210; b += .25) { const l = 60 * r / b, p = (en(l) + .8 * en(2 * l) + .4 * en(3 * l) + .8 * en(4 * l)) * Math.exp(-.5 * (Math.log2(b / centro) / .55) ** 2); if (p > mp) { mp = p; m = b } }
    let mejor = m, bp = -1; for (let b = m - 1.5; b <= m + 1.5; b += .05) { const l = 60 * r / b, p = en(l) + en(2 * l) + en(4 * l); if (p > bp) { bp = p; mejor = b } }
    return Math.round(mejor * 10) / 10;
  }
  // Pulso habitual de cada género. Sirve para elegir entre el doble y la mitad: un cuarteto va a 150, no a 75.
  const CEN = [[/Cuarteto/, 145], [/Cumbia|RKT|Regga/, 95], [/Trap y/, 92], [/Cachengue/, 100], [/Hard techno|Psytrance|Hardstyle/, 148], [/Drum and bass/, 174], [/Dubstep/, 140], [/Trance|UK garage/, 134], [/Phonk/, 130], [/Lo-fi/, 82], [/Trip hop/, 92], [/Moombahton/, 105], [/Amapiano/, 112], [/Jungle/, 168], [/Organic/, 112], [/Afro house|Deep house|disco/, 121], [/House|house|Electr|Techno|techno|Minimal|EDM|Eurodance|Italo|Synthpop|Rave|Electro /, 127]], RAPIDOS = /Punk|Metal|Regional|Samba|Merengue/;
  const centro = g => CEN.find(x => x[0].test(g || ''))?.[1];
  function acomodar(b, g) { const c = centro(g); if (!(b > 0)) return 0; if (c) { while (b > c * 1.47) b /= 2; while (b < c * .7) b *= 2 } else if (b >= 176 && !RAPIDOS.test(g || '')) b /= 2; else if (b < 58) b *= 2; return Math.round(b) }
  const medir = (d, hz, g) => { const k = deMuestras(d, hz), b = pulso(d, hz, centro(g) || 112); return k || b ? { c: k?.c, b: b ? Math.round(b) : 0 } : null };
  const pl = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[([].*$/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // La muestra oficial de 30 segundos de esa canción.
  async function muestra(t, pais = 'AR') {
    const ar = t.a.split(/,|&| feat/)[0].trim(), r = await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term: t.t.replace(/[([].*$/, '') + ' ' + ar, country: pais, media: 'music', entity: 'song', limit: 25 }));
    if (!r.ok) throw new Error('red');
    const x = (await r.json()).results.find(x => /^https:\/\/[\w.-]+\.apple\.com\//.test(x.previewUrl) && pl(x.artistName).includes(pl(ar)) && (pl(x.trackName) === pl(t.t) || pl(x.trackName).startsWith(pl(t.t) + ' ')));
    return x?.previewUrl || null;
  }
  async function detectar(t, pais) {
    const u = await muestra(t, pais); if (!u) return null;
    const a = await fetch(u); if (!a.ok) throw new Error('red');
    const b = await new OfflineAudioContext(1, 1, 11025).decodeAudioData(await a.arrayBuffer()), d = new Float32Array(b.length);
    for (let c = 0; c < b.numberOfChannels; c++) { const y = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] += y[i] }
    return medir(d, b.sampleRate, t.g);
  }
  return { muestra, golpes, detectar, medir, deMuestras, pulso, acomodar, centro, pl };
})();
if (typeof module === 'object') module.exports = Tono;
