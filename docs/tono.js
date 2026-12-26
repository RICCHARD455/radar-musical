// Calcula la tonalidad de un tema escuchando la muestra de 30 segundos de iTunes. Se hace en el dispositivo y el audio no se guarda.
const Tono = (() => {
  // Perfiles de Sha’ath (KeyFinder), basados en Krumhansl: cuánto pesa cada nota en una tonalidad mayor y en una menor.
  const MA = [6.6, 2, 3.5, 2.3, 4.6, 4, 2.5, 5.2, 2.4, 3.7, 2.3, 3.4], ME = [6.5, 2.7, 3.5, 5.4, 2.6, 3.5, 2.5, 5.2, 4, 2.7, 4.3, 3.2];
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
      fft(re, im); const M = i => Math.hypot(re[i], im[i]), c = new Array(12).fill(0);
      for (let i = Math.ceil(65 * N / hz); i < Math.min(N / 2 - 1, 2100 * N / hz); i++) {
        const m = M(i), a = M(i - 1), b = M(i + 1); if (m <= a || m < b) continue; // solo los picos: las notas, no la batería
        const f = (i + (b - a) / (2 * (2 * m - a - b) || 1)) * hz / N, s = 12 * Math.log2(f / 440) + 69, r = Math.round(s), w = Math.cos(Math.PI * (s - r)); c[(r % 12 + 12) % 12] += Math.sqrt(m) * w * w;
      }
      const t = Math.max(...c); if (t > 0) for (let i = 0; i < 12; i++) cro[i] += c[i] / t;
    }
    const l = []; for (let k = 0; k < 12; k++) { const g = cro.map((_, i) => cro[(i + k) % 12]); l.push([correl(g, MA), camelot(k, true)], [correl(g, ME), camelot(k, false)]) }
    l.sort((a, b) => b[0] - a[0]); return l[0][0] > .3 ? { c: l[0][1], seguro: l[0][0] - l[1][0] > .06 } : null;
  }
  const pl = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[([].*$/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  async function detectar(t, pais = 'AR') {
    const ar = t.a.split(/,|&| feat/)[0].trim(), r = await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term: t.t.replace(/[([].*$/, '') + ' ' + ar, country: pais, media: 'music', entity: 'song', limit: 15 }));
    if (!r.ok) throw new Error('red');
    const x = (await r.json()).results.find(x => /^https:\/\/[\w.-]+\.apple\.com\//.test(x.previewUrl) && pl(x.artistName).includes(pl(ar)) && (pl(x.trackName) === pl(t.t) || pl(x.trackName).startsWith(pl(t.t) + ' ')));
    if (!x) return null;
    const a = await fetch(x.previewUrl); if (!a.ok) throw new Error('red');
    const b = await new OfflineAudioContext(1, 1, 11025).decodeAudioData(await a.arrayBuffer()), d = new Float32Array(b.length);
    for (let c = 0; c < b.numberOfChannels; c++) { const y = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] += y[i] }
    return deMuestras(d, b.sampleRate);
  }
  return { detectar, deMuestras };
})();
if (typeof module === 'object') module.exports = Tono;
