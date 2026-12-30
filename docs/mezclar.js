// Para el DJ: qué canción va encima de otra (mashup), cómo contar una historia con la mezcla y qué canciones comparten una palabra.
// Trabaja con fichas: { k, ti (título), ar (artista), c (Camelot), b (BPM), n (intensidad 1 a 6), h (de qué habla), w (palabras de la letra), p (popularidad 0 a 6), x (la canción) }.
const Mezclar = (() => {
  const pl = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // Solo el nombre de la canción: sin lo que va entre paréntesis ni "remix", "en vivo" y demás.
  const nucleo = s => pl(String(s || '').replace(/[([].*$/, '').replace(/\s[-–]\s.*$/, '')) || pl(s);

  /* Cuando nadie leyó la letra, el tema se deduce del título. */
  const TITULO = {
    Desamor: /\b(extran\w+|olvid\w+|llor\w+|lagrimas?|dolor|duele|adios|sin ti|sin vos|traicion\w*|mentir\w*|mentiste|engan\w+|heridas?|sufr\w+|despedida|te fuiste|ya no|vete|perdon\w*|ex|goodbye|broken|cry|crying|tears|lonely|heartbreak|sorry|saudade|chor\w+)\b/,
    Amor: /\b(te amo|te quiero|amor|amores|amarte|enamor\w+|mi vida|corazon|para siempre|a tu lado|contigo|carino|love|lover|forever|te adoro|coracao|paixao|novios?|novia)\b/,
    Seducción: /\b(cuerpo|cama|besos?|besarte|besame|piel|boca|labios|desnud\w+|sexo|sexy|calor|deseo|tocar\w*|cintura|caderas?|body|kiss|touch|perre\w+|bellak\w+|provoc\w+|atrevid\w+|sensual)\b/,
    Fiesta: /\b(fiestas?|bail\w+|noche|pista|dj|disco|discoteca|boliche|copas?|cerveza|fernet|ron|botella|joda|rumba|party|danc\w+|club|tonight|festa|verano|cachengue|gozar|descontrol\w*)\b/,
    Calle: /\b(calles?|barrio|plata|billetes?|dinero|cash|money|pistola|glock|gang\w*|bandido|narco|villa|street|hustle|favela|bandolero|maleante)\b/,
    Superación: /\b(suenos?|sonar|luch\w+|fuerza|logr\w+|fe|dios|esperanza|adelante|levant\w+|libre|libertad|dreams?|believe|fighter|rise|vivir|ganar|campeon\w*|champions?)\b/,
    Nostalgia: /\b(recuerd\w+|recordar\w*|memorias?|infancia|ayer|tiempo|viejos?|madre|mama|padre|papa|amigos?|remember|yesterday|memories|volver)\b/
  };
  const deTitulo = t => { const s = pl(t); return Object.keys(TITULO).filter(k => TITULO[k].test(s)).slice(0, 2) };

  /* Tonalidad y tempo. En Camelot, subir un semitono suma 7 al número. */
  const num = c => parseInt(c), mod = n => (n % 12 + 11) % 12 + 1, sube = (c, s) => mod(num(c) + 7 * s) + c.slice(-1);
  function directa(a, b) { const d = Math.min((num(a) - num(b) + 12) % 12, (num(b) - num(a) + 12) % 12), l = a.slice(-1) === b.slice(-1); return l && !d ? [40, 'misma tonalidad'] : l && d === 1 ? [34, 'tonalidad vecina'] : !l && !d ? [31, 'mismo número, cambia el ánimo'] : null }
  // b se adapta a a. semi: cuántos semitonos hay que moverla para que no desafine.
  function armonia(a, b) {
    if (!a || !b) return null; const d = directa(a, b); if (d) return { p: d[0], semi: 0, txt: `${b}, ${d[1]}` };
    for (const s of [1, -1]) { const c = sube(b, s); if (directa(a, c)) return { p: 16, semi: s, txt: `${b}: ${s > 0 ? 'subila' : 'bajala'} un semitono y queda en ${c}` } }
    return null;
  }
  // Cuánto hay que acelerar o frenar b para que vaya con a. k: 2 o 0,5 si se mezcla al doble o a la mitad.
  function tempo(a, b) { if (!(a > 0 && b > 0)) return null; let m = null; for (const k of [1, 2, .5]) { const x = a / (b * k) - 1; if (!m || Math.abs(x) < Math.abs(m.x) - .005) m = { x, k } } return m }
  const textoTempo = (a, b, t) => { const v = Math.round(t.x * 1000) / 10; return (Math.abs(v) < .3 ? `${b} BPM, igual` : `${b} BPM, ${v > 0 ? 'acelerala' : 'frenala'} ${String(Math.abs(v)).replace('.', ',')} %`) + (t.k === 2 ? ', al doble' : t.k === .5 ? ', a la mitad' : '') };

  /* Palabras */
  const VACIAS = new Set('que con por para una uno los las del como pero mas esta este esto eso esa ese todo toda todos cuando donde quien porque sin sobre entre hasta desde muy bien solo nada algo cada otra otro nos les sus mis tus soy eres estoy estas estan tiene tengo tienes hay era fue ser voy vas van dice digo hace hacer haces quiero quieres puedo puede sabes ahora aqui aca alla asi the and you your that this with for from have has are was not but all just can dont like what when they will been get got its out feat remix version vivo live edit extended original mix mashup dj remaster remastered radio session vol part nao uma voce isso pra mas quando meu minha seu sua the a de la el en y o no si me te se lo le un es al mi tu yo it in on my we he she to of is be so do up one make made need want know come take gonna wanna let give keep down here there then than who how why'.split(' '));
  const FAMILIAS = ['noche noches anoche night nights tonight noite madrugada', 'amor amores amar love amore amour', 'corazon corazones heart hearts coracao', 'beso besos besar besarte besame kiss kisses beijo', 'baila bailar bailando baile bailamos bailen dance dancing dancar', 'fiesta fiestas party joda festa rumba farra', 'verano summer verao', 'fuego fire fogo ardiendo candela', 'luna moon lua', 'sol sun sunshine soleil', 'lluvia rain llueve lloviendo chuva', 'cielo heaven sky ceu', 'vida life vidas vivir viver', 'muerte morir muero die dead death morrer', 'llorar lloro llora llorando lagrimas cry crying tears chorar', 'adios goodbye bye chau despedida', 'volver vuelve volve volvere vuelvo back return volta', 'olvidar olvidarte olvido olvidame forget esquecer', 'extrano extranarte extranandote miss saudade', 'loco loca locos locura crazy louco louca', 'solo sola soledad alone lonely sozinho', 'cama bed colchon', 'boca labios mouth lips', 'ojos mirada eyes olhos mirar', 'calle calles street streets rua barrio', 'dinero plata money cash billete billetes grana', 'amigo amigos amiga amigas friend friends', 'mujer mujeres woman women girl girls chica chicas nena mulher', 'reina queen princesa rainha', 'diablo diabla devil demonio diabo', 'angel angeles angels anjo', 'sueno suenos sonar dream dreams sonho', 'tiempo time tempo', 'mundo world', 'agua water mar sea playa beach praia', 'copa copas vino cerveza fernet ron tequila drink drunk botella borracho', 'mentira mentiras mentirosa mentiroso lie lies liar', 'perdon perdona perdoname sorry', 'libre libertad free freedom livre', 'feliz felicidad happy alegria', 'dolor duele pain hurt dor', 'fin final end ultima ultimo last', 'primera primer primero first'].map(x => x.split(' '));
  const familia = p => [...new Set(FAMILIAS.filter(f => f.includes(p)).flat())].filter(x => x !== p);
  const significa = s => pl(s).split(' ').filter(x => x.length > 3 && !VACIAS.has(x));
  const enComun = (a, b) => { const A = new Set([...significa(a.ti), ...(a.w || [])]); return [...new Set([...significa(b.ti), ...(b.w || [])])].filter(x => A.has(x)) };
  // Devuelve [puntos, dónde] según cómo aparece lo buscado en la canción.
  function contiene(f, p) {
    const t = ' ' + pl(f.ti) + ' ';
    if (t.includes(` ${p} `)) return [3, 'en el título'];
    if (p.length > 3 && t.includes(' ' + p)) return [2.6, 'en el título'];
    if (f.w?.some(w => w === p || (p.length > 3 && w.startsWith(p)))) return [2.2, 'en la letra'];
    for (const y of p.includes(' ') ? [] : familia(p)) { if (t.includes(` ${y} `)) return [1.5, `“${y}” en el título`]; if (f.w?.includes(y)) return [1.2, `“${y}” en la letra`] }
    return null;
  }
  // Varias palabras separadas por coma: primero las canciones que tienen más de ellas.
  function porPalabra(texto, pool, { max = 300 } = {}) {
    const P = [...new Set(texto.split(',').map(pl).filter(x => x.length > 1))].slice(0, 6), sal = []; if (!P.length) return [];
    for (const f of pool) { const r = P.map(p => [p, contiene(f, p)]).filter(x => x[1]); if (r.length) sal.push({ f, p: r.reduce((s, x) => s + x[1][0], 0) * 10 + (f.p || 0) * 3, por: r.map(([p, x]) => (P.length > 1 ? `${p}: ` : '') + x[1]) }) }
    return sinRepetir(sal.sort((a, b) => b.p - a.p)).slice(0, max);
  }
  // La misma canción suele estar en varias ediciones: queda la primera.
  const sinRepetir = (l, tope = Infinity) => { const ya = new Set(), A = {}; return l.filter(({ f }) => { const a = pl(f.ar.split(/,|&/)[0]), k = nucleo(f.ti) + '|' + a; if (ya.has(k) || (A[a] || 0) >= tope) return false; ya.add(k); A[a] = (A[a] || 0) + 1; return true }) };

  // Que un cuarteto no traiga primero country: suma si son del mismo género o, al menos, del mismo mundo (latino o no).
  const LATINO = /Cuarteto|Cumbia|RKT|Cachengue|Regga|[Ll]atin|Folklore|Tango|nacional|mexicano|Bachata|Salsa|Merengue|Vallenato|Bolero|Flamenco/;
  const afin = (a, b) => !a.g || !b.g ? 0 : a.g === b.g ? 16 : LATINO.test(a.g) === LATINO.test(b.g) ? 9 : 0;

  /* Mashup: tonalidad y tempo mandan; el resto ordena. */
  function mashups(base, pool, { max = 100, margen = .08 } = {}) {
    if (!base.c || !base.b) return []; const sal = [], yo = nucleo(base.ti);
    for (const f of pool) {
      if (f.k === base.k || !f.c || !f.b) continue; const t = tempo(base.b, f.b); if (Math.abs(t.x) > margen) continue;
      const a = armonia(base.c, f.c); if (!a || nucleo(f.ti) === yo) continue;
      let p = a.p + 27 * (1 - Math.abs(t.x) / margen) - (t.k === 1 ? 0 : 5); const por = [a.txt, textoTempo(base.b, f.b, t)];
      if (base.n && f.n) p += Math.max(0, 9 - 4 * Math.abs(base.n - f.n));
      const h = (base.h || []).filter(x => f.h?.includes(x)), w = enComun(base, f).slice(0, 2);
      if (h.length) { p += 10; por.push(`las dos hablan de ${h.join(' y ').toLowerCase()}`) }
      if (w.length) { p += 8; por.push(`comparten “${w.join('” y “')}”`) }
      p += (f.p || 0) + afin(base, f); sal.push({ f, p: Math.round(Math.min(100, p / 1.12)), por });
    }
    return sinRepetir(sal.sort((a, b) => b.p - a.p || (b.f.p || 0) - (a.f.p || 0)), 3).slice(0, max);
  }

  /* Por tonalidad: cada tipo de pase dice para qué sirve. El golpe de energía sube uno o dos semitonos: no se superpone, se entra de golpe. */
  const PASES = { larga: 'Mezcla larga', animo: 'Cambia el ánimo', golpe: 'Golpe de energía' };
  function pase(a, b) {
    const d = (num(b) - num(a) + 12) % 12; if (a.slice(-1) !== b.slice(-1)) return d ? null : { t: 'animo', p: 33, txt: `${b}: mismo número, ${b.endsWith('B') ? 'se pone más alegre' : 'se pone más oscura'}` };
    return d === 0 ? { t: 'larga', p: 42, txt: `${b}: misma tonalidad, podés superponerlas` } : d === 1 ? { t: 'larga', p: 37, txt: `${b}: vecina, sube apenas` } : d === 11 ? { t: 'larga', p: 35, txt: `${b}: vecina, baja apenas` } : d === 7 ? { t: 'golpe', p: 32, txt: `${b}: sube un semitono, entrá con un corte` } : d === 2 ? { t: 'golpe', p: 31, txt: `${b}: sube un tono, entrá con un corte` } : null;
  }
  function porTono(base, pool, { tipo = '', max = 150, margen = .08 } = {}) {
    if (!base.c || !base.b) return []; const sal = [], yo = nucleo(base.ti);
    for (const f of pool) {
      if (f.k === base.k || !f.c || !f.b) continue; const s = pase(base.c, f.c); if (!s || (tipo && s.t !== tipo)) continue; const t = tempo(base.b, f.b); if (Math.abs(t.x) > margen || nucleo(f.ti) === yo) continue;
      // En el golpe conviene que la que entra sea igual de intensa o más.
      const n = base.n && f.n ? (s.t === 'golpe' ? (f.n >= base.n ? 10 : -8) : Math.max(0, 9 - 4 * Math.abs(base.n - f.n))) : 0;
      sal.push({ f, tipo: s.t, p: s.p + 27 * (1 - Math.abs(t.x) / margen) - (t.k === 1 ? 0 : 5) + n + (f.p || 0) * 2 + afin(base, f) * 1.3, por: [s.txt, textoTempo(base.b, f.b, t)] });
    }
    return sinRepetir(sal.sort((a, b) => b.p - a.p), 3).slice(0, max);
  }
  // Una línea sobre cómo se llevan dos canciones, aunque no combinen.
  function llevarse(a, b) { if (!a.c || !a.b || !b.c || !b.b) return { p: 0, por: ['sin tonalidad o BPM medidos'] }; const h = armonia(a.c, b.c), t = tempo(a.b, b.b), ok = Math.abs(t.x) <= .08; return { p: (h ? h.p : 0) + (ok ? 27 * (1 - Math.abs(t.x) / .08) : 0), ok: !!h && ok, por: [h ? h.txt : `${b.c}: no combina con ${a.c}, usala solo con un corte`, ok ? textoTempo(a.b, b.b, t) : `${b.b} BPM: tempo muy distinto`] } }
  // Por palabra clave: las del título y las de la letra de tu canción, y las que significan lo mismo.
  function porClave(base, pool, { max = 150, armonica = true } = {}) {
    const D = new Map(), yo = nucleo(base.ti), sal = []; for (const [l, p] of [[significa(base.ti), 3], [base.w || [], 1.6]]) for (const w of l) { if (!(D.get(w)?.[1] >= p)) D.set(w, [w, p]); for (const y of familia(w)) if (!D.has(y)) D.set(y, [w, p * .7]) }
    if (!D.size) return [];
    for (const f of pool) {
      if (f.k === base.k) continue; const H = new Map(), ver = (w, x, donde) => { const d = D.get(w); if (d && !(H.get(d[0])?.p >= d[1] * x)) H.set(d[0], { p: d[1] * x, txt: `“${w}” ${donde}` }) };
      for (const w of pl(f.ti).split(' ')) ver(w, 1, 'en el título'); if (f.w) for (const w of f.w) ver(w, .7, 'en la letra');
      if (!H.size) continue; const j = llevarse(base, f); if ((armonica && !j.ok) || nucleo(f.ti) === yo) continue;
      const V = [...H.values()].sort((a, b) => b.p - a.p); sal.push({ f, claves: V.slice(0, 3).map(x => x.txt), p: V.reduce((s, x) => s + x.p, 0) * 12 + j.p * .7 + (f.p || 0) * 2 + afin(base, f), por: j.por });
    }
    return sinRepetir(sal.sort((a, b) => b.p - a.p), 3).slice(0, max);
  }

  /* Por frases: compara dos letras y busca las que cantan igual, con el segundo en que las canta cada una. La letra se usa en el momento y no se guarda. */
  function lineas(r) {
    const partir = (s, x) => { const c = x.replace(/[([][^)\]]*[)\]]/g, ' ').split(/[^\p{L}\p{N}'’]+/u).filter(Boolean); return { s, c, w: c.map(y => pl(y).replace(/ /g, '')) } };
    if (typeof r?.syncedLyrics === 'string' && /\[\d+:\d/.test(r.syncedLyrics)) return r.syncedLyrics.split('\n').map(l => /^\s*\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(l)).filter(m => m && m[3].trim()).map(m => partir(+m[1] * 60 + +m[2], m[3]));
    return String(r?.plainLyrics || '').split('\n').filter(l => l.trim()).map(l => partir(null, l));
  }
  const RELLENO = /^(oh+|ah+|eh+|uh+|yeah|yeh|ye|hey|la|na|ay|uoh|woh|baby|bebe|mami|papi)$/;
  function frases(A, B, tope = 3) {
    const G = L => { const m = new Map(); for (const l of L) for (let n = 1; n <= 5; n++) for (let i = 0; i + n <= l.w.length; i++) { const k = l.w.slice(i, i + n).join(' '), x = m.get(k); if (x) { x.v++; x.ult = l.s } else m.set(k, { n, v: 1, pri: l.s, ult: l.s, txt: l.c.slice(i, i + n).join(' ').toLowerCase() }) } return m };
    const a = G(A), b = G(B), sal = [];
    for (const [k, x] of a) {
      const y = b.get(k); if (!y) continue; const w = k.split(' '), u = w.filter(z => z.length > 3 && !VACIAS.has(z) && !RELLENO.test(z)), h = w.filter(z => !RELLENO.test(z)).length;
      if (!u.length || h < Math.min(2, x.n) || (x.n === 1 && (x.v < 2 || y.v < 2))) continue;
      sal.push({ k, n: x.n, txt: x.txt, a: x.ult, b: y.pri, p: x.n * 10 + u.length * 4 + Math.min(4, x.v) + Math.min(4, y.v) });
    }
    const q = []; for (const x of sal.sort((x, y) => y.p - x.p)) if (!q.some(y => (' ' + y.k + ' ').includes(' ' + x.k + ' '))) q.push(x); return q.slice(0, tope);
  }

  /* Historias: cada arco es una lista de escenas, y cada escena dice de qué tienen que hablar las canciones. */
  const ARCOS = {
    amor: ['Una historia de amor', [['Se conocen', 'Fiesta'], ['Se gustan', 'Seducción'], ['Se enamoran', 'Amor'], ['Se pelean', 'Desamor'], ['Se extrañan', 'Nostalgia'], ['Sale adelante', 'Superación']]],
    despecho: ['Del despecho a la fiesta', [['Estaban bien', 'Amor'], ['Se terminó', 'Desamor'], ['Los recuerdos', 'Nostalgia'], ['Sale a la noche', 'Fiesta'], ['Alguien nuevo', 'Seducción']]],
    noche: ['Una noche completa', [['La salida', 'Calle'], ['Explota la pista', 'Fiesta'], ['Se buscan', 'Seducción'], ['Se enamoran', 'Amor'], ['Vuelve a casa', 'Nostalgia']]],
    barrio: ['Del barrio a la cima', [['El barrio', 'Calle'], ['De dónde viene', 'Nostalgia'], ['La pelea', 'Superación'], ['El festejo', 'Fiesta']]]
  };
  const TEMAS = Object.keys(TITULO);
  // Qué tan bien se pasa de a a b.
  function paso(a, b) {
    const t = tempo(a.b, b.b), d = a.c && b.c ? directa(a.c, b.c) : null; let p = 0; const por = [];
    if (d) { p += d[0]; por.push(`${a.c} a ${b.c}, ${d[1]}`) } else { p -= 30; por.push(`${a.c} a ${b.c}: cambio de tono, cortá o usá un efecto`) }
    const x = Math.abs(t.x); p += x <= .06 ? 25 - x * 250 : -20 - x * 200; por.push(x <= .06 ? `${a.b} a ${b.b} BPM${t.k === 1 ? '' : ', al doble o a la mitad'}` : `${a.b} a ${b.b} BPM: salto de tempo`);
    if (a.n && b.n) p -= 4 * Math.max(0, Math.abs(a.n - b.n) - 1);
    const w = enComun(a, b)[0]; if (w) { p += 7; por.push(`comparten “${w}”`) }
    return { p, por, suave: !!d && x <= .06 };
  }
  function historia(pool, { arco = 'amor', cuantas = 12, base = null, azar = Math.random, cand = null } = {}) {
    const E = cand ? [['', '*']] : ARCOS[arco] ? ARCOS[arco][1] : [[arco, arco]], de = cand ? { '*': cand } : {}, n = Math.max(cuantas, E.length);
    for (const [, h] of E) de[h] ??= sinRepetir(pool.filter(f => f.c && f.b && f.h?.includes(h) && f.k !== base?.k).map(f => ({ f, p: (f.p || 0) * 5 + (f.hl ? 9 : 0) + (f.h[0] === h ? 5 : 0) + azar() * 16 })).sort((a, b) => b.p - a.p)).slice(0, 350);
    // Se siguen a la vez los 14 mejores caminos, para no quedar encerrado en una tonalidad sin salida.
    let H = [{ l: base ? [{ f: base, por: ['tu canción'], esc: 'Arranca con', suave: true }] : [], p: 0, ya: new Set(base ? [nucleo(base.ti)] : []), A: {} }];
    for (let i = 0; i < n; i++) {
      const [esc, h] = E[Math.floor(i * E.length / n)], S = [];
      for (const c of H) { const u = c.l.at(-1)?.f, m = [];
        for (const { f, p } of de[h]) { const a = pl(f.ar.split(/,|&/)[0]); if (c.ya.has(nucleo(f.ti)) || (c.A[a] || 0) >= 2) continue; const s = u ? paso(u, f) : { p: 0, por: [`${f.c}, ${f.b} BPM`], suave: true }; m.push({ f, a, s, p: c.p + p * .6 + s.p }) }
        m.sort((x, y) => y.p - x.p); for (const x of m.slice(0, 6)) S.push([c, x, esc, h]) }
      if (!S.length) continue; // de este tema no hay más canciones
      const nuevo = new Set(); H = S.sort((x, y) => y[1].p - x[1].p).filter(([, x]) => { const k = x.f.k; if (nuevo.has(k)) return false; nuevo.add(k); return true }).slice(0, 14).map(([c, x, esc, h]) => ({ l: [...c.l, { f: x.f, por: x.s.por, suave: x.s.suave, esc, h }], p: x.p, ya: new Set([...c.ya, nucleo(x.f.ti)]), A: { ...c.A, [x.a]: (c.A[x.a] || 0) + 1 } }));
    }
    return H[0].l;
  }

  // Una palabra y sale la mezcla: las canciones que la dicen, en el orden en que mejor se pasa de una a otra.
  function mezclaPalabra(palabra, pool, { cuantas = 10, azar = Math.random } = {}) {
    const l = porPalabra(palabra, pool.filter(f => f.c && f.b), { max: 260 }), de = new Map(l.map(x => [x.f.k, x.por]));
    return historia([], { cand: l.map(x => ({ f: x.f, p: x.p + azar() * 14 })), cuantas }).map(x => ({ ...x, donde: de.get(x.f.k) }));
  }
  // Con qué pase conviene ir de una a otra, y cuántos semitonos mover la segunda.
  function tipoPase(a, b) {
    const t = tempo(a.b, b.b), ok = t && Math.abs(t.x) <= .08, h = armonia(a.c, b.c); if (!ok) return { tipo: 'corte', semi: 0, txt: 'Corte con eco: los tempos son distintos' };
    if (h && !h.semi) return { tipo: 'larga', semi: 0, txt: 'Mezcla larga: 16 golpes juntas, y a la mitad cambiás los graves' };
    const p = a.c && b.c ? pase(a.c, b.c) : null; if (p?.t === 'golpe') return { tipo: 'corte', semi: 0, txt: 'Golpe de energía: cortá con eco y entrá arriba' };
    return h ? { tipo: 'larga', semi: h.semi, txt: `Mezcla larga, con la segunda ${h.semi > 0 ? 'subida' : 'bajada'} un semitono` } : { tipo: 'corte', semi: 0, txt: 'Corte con eco: las tonalidades chocan' };
  }

  /* Búsqueda por texto: entiende palabras en cualquier orden, sin tildes, con errores de tipeo, año, década, BPM, tonalidad y género. */
  const SOBRAN = new Set('de del la el los las y e o en con a un una the and feat ft'.split(' '));
  function leer(texto, genero = () => null) {
    let s = ' ' + String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() + ' '; const q = { bpm: null, cam: '', an: null, g: null, pal: [], resto: [] };
    s = s.replace(/\s(\d{2,3})\s*(?:-|a)\s*(\d{2,3})\s*bpm\s/, (_, a, b) => { q.bpm = [Math.min(+a, +b), Math.max(+a, +b)]; return ' ' }).replace(/\s(?:(\d{2,3})\s*bpm|bpm\s*(\d{2,3}))\s/, (_, a, b) => { const x = +(a || b); q.bpm = [x - 2, x + 2]; return ' ' });
    s = s.replace(/\s((?:19|20)\d\d)\s*(?:-|a)\s*((?:19|20)\d\d)\s/, (_, a, b) => { q.an = [+a, +b].sort(); return ' ' }).replace(/\s(?:de\s+)?(?:los|anos)\s+(?:anos\s+)?([5-9]0|[01]0|2000)s?\s|\s([5-9]0)s\s/, (_, a, b) => { const d = +(a || b) % 100, y = d >= 50 ? 1900 + d : 2000 + d; q.an = [y, y + 9]; return ' ' });
    // El año y la tonalidad sueltos también pueden ser parte del título ("1979"): se aceptan de las dos formas.
    q.pal = pl(s).split(' ').filter(Boolean); const y = q.pal.length > 1 && !q.an && q.pal.find(x => /^(19[5-9]|20[0-3])\d$/.test(x)); if (y) { q.an = [+y, +y]; q.anT = y }
    const c = q.pal.find(x => /^(1[0-2]|[1-9])[ab]$/.test(x)); if (c) q.cam = c.toUpperCase();
    let r = q.pal.filter(x => x !== q.anT && x !== c); const u = r.filter(x => !SOBRAN.has(x)); if (u.length) r = u; q.pal = r;
    if (r.length) { const T = pl(s).split(' ').filter(x => x !== q.anT && x !== c); fuera: for (let k = T.length; k > 0; k--) for (const i of [0, T.length - k]) { const g = genero(T.slice(i, i + k).join(' ')); if (g) { q.g = g; q.resto = [...T.slice(0, i), ...T.slice(i + k)].filter(x => !SOBRAN.has(x)); break fuera } } }
    return q;
  }
  const texto = t => ' ' + pl(t.t) + ' | ' + pl(t.a) + ' ';
  const tiene = (tx, p) => tx.includes(' ' + p) || (p.length > 4 && tx.replace(/ /g, '').includes(p));
  // Vocabulario para corregir: si nadie escribe una palabra así, se busca la más parecida.
  function corrector(textos) {
    const V = new Map(); let todo = ''; const memo = new Map();
    for (const x of textos) for (const w of x.split(' ')) if (w.length > 2) V.set(w, (V.get(w) || 0) + 1);
    todo = ' ' + [...V.keys()].join(' ');
    const lejos = (a, b, m) => { let z = null, f = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; let mi = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(f[j] + 1, n[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, z[j - 2] + 1); n[j] = v; if (v < mi) mi = v } if (mi > m) return 9; z = f; f = n } return f[b.length] };
    return p => {
      if (memo.has(p)) return memo.get(p); let r = p;
      if (p.length > 3 && !/\d/.test(p) && !todo.includes(' ' + p)) { const M = p.length > 6 ? 2 : 1; let mp = 0; for (const [w, c] of V) { if (Math.abs(w.length - p.length) > M || w.length < 4) continue; const d = lejos(p, w, M); if (d > M) continue; const v = (3 - d) * 100 + Math.min(90, 12 * Math.log2(1 + c)) + (w[0] === p[0] ? 60 : 0); if (v > mp) { mp = v; r = w } } }
      memo.set(p, r); return r;
    };
  }
  // 0 si no coincide; si coincide, cuánto se parece a lo escrito.
  function puntaje(q, tx) {
    if (!q.pal.length) return 1; const [t, a] = tx.split('|').map(x => x.trim()), f = q.pal.join(' ');
    if (!q.pal.every(p => tiene(tx, p))) return 0;
    if (t === f) return 100; if (a === f) return 85; const enT = q.pal.every(p => tiene(' ' + t, p)), enA = q.pal.every(p => tiene(' ' + a, p));
    
    // Repartido entre título y artista ("dtmf bunny") vale mucho solo si son palabras enteras: "luck ra" no es "Lucky", de Radiohead.
    if (!enT && !enA) return q.pal.every(p => tx.includes(` ${p} `)) ? 95 : 35;
    return enA && (` ${a} `).includes(` ${f} `) ? 84 : enA && (' ' + a).includes(' ' + f) ? 78 : t.startsWith(f) ? 72 : enT ? 58 : 50;
  }
  return { mezclaPalabra, tipoPase, afin, PASES, porTono, porClave, llevarse, lineas, frases, pl, nucleo, deTitulo, directa, armonia, tempo, familia, porPalabra, mashups, historia, paso, ARCOS, TEMAS, leer, texto, tiene, corrector, puntaje };
})();
if (typeof module === 'object') module.exports = Mezclar;
