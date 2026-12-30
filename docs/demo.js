// Demostración: hace sonar cómo se mezclan dos o más canciones, con las muestras oficiales de 30 segundos.
// Iguala el tempo sin cambiar el tono, alinea los golpes y aplica el pase. Todo se calcula en el dispositivo y el audio no se guarda.
const Demo = (() => {
  const SR = 44100, TIPOS = { larga: ['Mezcla larga', 'suenan juntas y a la mitad se cambian los graves'], corte: ['Corte con eco', 'la primera se va con eco y la otra entra de golpe'], encima: ['Una encima de la otra', 'como un mashup: la primera sin graves arriba de la segunda'] };
  let ctx = null, suena = null; const memo = new Map();
  // Hay que llamarla dentro del toque: el iPhone no deja sonar nada si no.
  function despertar() { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {} ctx.resume?.(); return ctx }
  async function cargar(t, pais) {
    const k = t.t + '|' + t.a; if (memo.has(k)) return memo.get(k);
    const u = await Tono.muestra(t, pais); if (!u) return null; const r = await fetch(u); if (!r.ok) throw new Error('red');
    const x = medir(await despertar().decodeAudioData(await r.arrayBuffer()), t.b, t.g); memo.set(k, x); if (memo.size > 14) memo.delete(memo.keys().next().value); return x;
  }
  const mono = b => { const d = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const y = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] += y[i] / b.numberOfChannels } return d };
  // BPM medido en la muestra y dónde cae el primer golpe de compás.
  function medir(buf, bpm, g) {
    const m = mono(buf), p = Math.max(1, Math.round(buf.sampleRate / 11025)), hz = buf.sampleRate / p, d = new Float32Array(Math.floor(m.length / p)); let e = 0;
    for (let i = 0; i < d.length; i++) { let s = 0; for (let j = 0; j < p; j++) s += m[i * p + j]; d[i] = s / p; e += d[i] * d[i] }
    let b = Tono.pulso(d, hz, bpm || Tono.centro(g) || 112) || bpm || 100; if (bpm) { while (b > bpm * 1.42) b /= 2; while (b < bpm * .7) b *= 2 }
    const { o, r } = Tono.golpes(d, hz), en = x => { const i = Math.floor(x), f = x - i; return i + 1 < o.length ? o[i] * (1 - f) + o[i + 1] * f : 0 };
    const peine = (f, paso) => { let s = 0, n = 0; for (let x = f; x < o.length - 1; x += paso) { s += en(x); n++ } return s / (n || 1) };
    // Afina el BPM con la muestra entera: un error de 0,2 en 150 ya corre los golpes 20 milésimas en un pase.
    let f = 0, mp = -1, b0 = b; const probar = (B, x) => { const s = peine(x, 60 * r / B); if (s > mp) { mp = s; f = x; b = B } };
    for (let e = -.007; e <= .007; e += .0005) { const B = b0 * (1 + e), q = 60 * r / B; for (let x = 0; x < q; x += .5) probar(B, x) }
    b0 = b; const f0 = f; for (let e = -.0005; e <= .0005; e += .0001) for (let x = f0 - 1; x <= f0 + 1; x += .1) if (x >= 0) probar(b0 * (1 + e), x);
    const P = 60 * r / b;
    let c = 0; mp = -1; for (let i = 0; i < 4; i++) { const s = peine(f + i * P, 4 * P); if (s > mp) { mp = s; c = i } }
    return { buf, b, fase: (f + c * P) / r + 256 / hz, dur: buf.duration, rms: Math.sqrt(e / d.length) || .1 };
  }
  // Cambia la velocidad sin cambiar el tono: pega pedacitos superpuestos donde mejor coinciden (WSOLA).
  function estirar(buf, vel) {
    if (Math.abs(vel - 1) < .002) return buf; const N = Math.round(buf.sampleRate * .08) & ~1, H = N / 2, B = Math.round(buf.sampleRate * .014), m = mono(buf), largo = Math.floor(buf.length / vel), sal = new AudioBuffer({ numberOfChannels: buf.numberOfChannels, length: largo, sampleRate: buf.sampleRate });
    const E = [], S = []; for (let c = 0; c < buf.numberOfChannels; c++) { E.push(buf.getChannelData(c)); S.push(sal.getChannelData(c)) }
    const v = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)); let ant = -1;
    for (let o = 0; o + N < largo; o += H) {
      let q = Math.round(o * vel); if (ant >= 0) { const z = ant + H; let mejor = -Infinity, mq = q; for (let k = -B; k <= B; k += 6) { const x = q + k; if (x < 0 || x + H >= m.length || z + H >= m.length) continue; let s = 0, n = 1e-9; for (let i = 0; i < H; i += 8) { s += m[x + i] * m[z + i]; n += m[x + i] * m[x + i] } s /= Math.sqrt(n); if (s > mejor) { mejor = s; mq = x } } q = mq }
      if (q < 0 || q + N >= m.length) break; for (let c = 0; c < E.length; c++) { const x = E[c], y = S[c]; for (let i = 0; i < N; i++) y[o + i] += x[q + i] * (o === 0 && i < H ? 1 : v[i]) } ant = q;
    }
    return sal;
  }
  /* Arma el guion: cuándo entra cada una, a qué velocidad y con qué pase. l: [{ m (medida), semi, tipo }]. El tipo es el del pase con la anterior. */
  function guion(l) {
    const P = []; let M = l[0].m.b, t = 0;
    l.forEach((x, i) => {
      let vel = 1, tipo = x.tipo || 'larga'; if (i) { const c = [1, 2, .5].map(k => M / (x.m.b * k)).sort((a, b) => Math.abs(a - 1) - Math.abs(b - 1))[0]; if (Math.abs(c - 1) <= .085) vel = c; else { tipo = 'corte'; M = x.m.b } }
      const gol = 60 / M, fase = x.m.fase / vel, dur = x.m.dur / vel - fase, cruce = !i || tipo === 'corte' ? 0 : (g => gol * g > 11 ? 8 : g)(16) * gol;
      if (i) { const a = P[i - 1], g0 = a.gol, cab = Math.floor((Math.min(a.cruce + 11, a.dur - cruce - .4)) / (4 * g0)) * 4 * g0; a.sale = Math.max(4 * g0, cab); t = a.t + a.sale; a.cruceSale = cruce; a.tipoSale = tipo }
      P.push({ x, t, vel, gol, fase, dur, cruce, tipo, sale: 0 });
    });
    const u = P.at(-1); u.sale = Math.min(u.dur - .3, u.cruce + 10); return { P, total: u.t + u.sale + .3 };
  }
  async function armar(l) {
    const { P, total } = guion(l), O = new OfflineAudioContext(2, Math.ceil(total * SR), SR), lim = O.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 12; lim.connect(O.destination);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], r = 2 ** ((p.x.semi || 0) / 12), s = O.createBufferSource(), hp = O.createBiquadFilter(), g = O.createGain(), n = Math.min(2.2, .16 / p.x.m.rms); await new Promise(z => setTimeout(z));
      s.buffer = estirar(p.x.m.buf, p.vel / r); s.playbackRate.value = r; hp.type = 'highpass'; hp.Q.value = .6; s.connect(hp).connect(g).connect(lim); const F = hp.frequency, G = g.gain, fin = p.t + p.sale, cr = p.cruceSale || 0;
      F.setValueAtTime(10, 0);
      if (!i) { G.setValueAtTime(0, 0); G.linearRampToValueAtTime(n, .4) }
      else if (p.tipo === 'corte') { G.setValueAtTime(n, 0) }
      else if (p.tipo === 'encima') { G.setValueAtTime(n * .85, 0); G.setValueAtTime(n * .85, p.t + p.cruce); G.linearRampToValueAtTime(n, p.t + p.cruce + .5) }
      else { const m = p.t + p.cruce / 2; F.setValueAtTime(260, 0); F.setValueAtTime(260, m - .02); F.exponentialRampToValueAtTime(10, m + .06); G.setValueAtTime(0, 0); G.setValueAtTime(0, p.t); G.linearRampToValueAtTime(n * .85, p.t + p.cruce * .35); G.linearRampToValueAtTime(n, m) }
      let para = fin;
      if (i < P.length - 1) {
        G.setValueAtTime(n, Math.max(p.t + p.cruce + .51, fin - .02));
        if (p.tipoSale === 'corte') { // el eco repite la última parte mientras entra la otra
          const e = O.createGain(), d = O.createDelay(2), f = O.createGain(); e.gain.setValueAtTime(0, 0); e.gain.setValueAtTime(.55, fin - p.gol); e.gain.setValueAtTime(0, fin); d.delayTime.value = Math.min(1.9, p.gol * .75); f.gain.value = .5; hp.connect(e).connect(d); d.connect(f).connect(d); const w = O.createGain(); w.gain.value = n; d.connect(w).connect(lim); w.gain.setValueAtTime(n, fin); w.gain.linearRampToValueAtTime(0, fin + p.gol * 6); G.linearRampToValueAtTime(0, fin + .012); para = fin + .05;
        } else if (p.tipoSale === 'encima') { F.setValueAtTime(10, fin - .02); F.exponentialRampToValueAtTime(330, fin + .05); G.setValueAtTime(n * .95, fin + cr * .9); G.linearRampToValueAtTime(0, fin + cr); para = fin + cr }
        else { const m = fin + cr / 2; F.setValueAtTime(10, m - .02); F.exponentialRampToValueAtTime(260, m + .06); G.setValueAtTime(n, m); G.linearRampToValueAtTime(0, fin + cr); para = fin + cr }
      } else { G.setValueAtTime(n, fin - 1.5); G.linearRampToValueAtTime(0, fin) }
      s.start(p.t, p.fase * r); s.stop(Math.min(total, para));
    }
    const audio = await O.startRendering(), C = [0, 1].map(c => audio.getChannelData(c)); let z = 0; for (const c of C) for (let i = 0; i < c.length; i++) z = Math.max(z, Math.abs(c[i]));
    if (z > .95) for (const c of C) for (let i = 0; i < c.length; i++) c[i] *= .95 / z; return { audio, P, total };
  }
  function parar() { if (suena) { const s = suena; suena = null; clearInterval(s.reloj); s.n.onended = null; try { s.n.stop() } catch {} } }
  function tocar(x, paso, fin) { parar(); const c = despertar(), n = c.createBufferSource(); n.buffer = x.audio; n.connect(c.destination); const t0 = c.currentTime + .05; n.start(t0); suena = { n, reloj: setInterval(() => paso(Math.max(0, c.currentTime - t0)), 200) }; n.onended = () => { parar(); fin() } }
  return { TIPOS, despertar, cargar, medir, estirar, guion, armar, tocar, parar };
})();
