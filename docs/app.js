// Nadie puede meter la página pública dentro de otra para robar clics o contraseñas.
if (location.hostname.endsWith('github.io') && top !== self) { document.documentElement.replaceChildren(); throw new Error('Radar musical no se abre dentro de otra página.'); }
{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const guardar = (k, v) => { try { localStorage.setItem('radar-' + k, JSON.stringify(v)) } catch {} if (SINC.includes(k)) subir(k) };
const SINC = ['pref', 'lista', 'listas', 'oidas'];
const traer = (k, d) => { try { return JSON.parse(localStorage.getItem('radar-' + k)) ?? d } catch { return d } };
const E = Object.assign({ z: 'pais', pais: '', prov: '', gen: [], ord: 'z', top: 'top', inte: '', est: '', fix: {}, app: 'sp', apps: null, tema: '', spw: 'app', ini: 'novedades', an: '', me: '', oc: false, pd: 'dia', tv: '', mom: 'toda', cant: '25', conV: true, ta: '', act: '', pr: 'grammy|grabacion', div: '', vid: 66 }, traer('pref', {}));
if (!(E.vid >= 40 && E.vid <= 100)) E.vid = 66;
for (const k of ['an', 'me']) if (!/^(\d{2,4}|antes)?$/.test(E[k])) E[k] = '';
if (!E.v2 || E.ord === 'r') { E.ord = 'z'; E.v2 = 1 } // la zona pasó a ordenar por lo que se escucha, no por origen
/* El lugar lo elige cada persona: nunca se pide la ubicación del dispositivo. */
const PAIS = (() => { const f = new Intl.DisplayNames(['es'], { type: 'region' }); return c => f.of(c) })();
const provs = () => LUGARES[E.pais] || {}, nomProv = () => provs()[E.prov] || '', cc = () => E.pais.toLowerCase();
// La zona sale sola del lugar elegido: provincia, país o todo el mundo.
const zonaSegunLugar = () => { E.z = E.prov ? 'prov' : E.pais ? 'pais' : 'global' };
function revisarLugar() {
  if (E.z === 'argentina') { E.z = 'pais'; E.pais ||= 'AR' }
  if (E.z === 'cordoba') { E.z = 'prov'; E.pais ||= 'AR'; E.prov ||= 'X' }
  delete E.or;
  if (!Object.hasOwn(LUGARES, E.pais)) E.pais = '';
  if (!Object.hasOwn(provs(), E.prov)) E.prov = '';
  zonaSegunLugar();
  if (!E.an || E.an === 'antes') E.me = '';
  if (!/^(top|son|bus|ele|vos|hot|dis|can|alb|pre)$/.test(E.top)) E.top = 'top';
}
revisarLugar();
let oidas = new Set(traer('oidas', []));
// Las listas: cada una es una pestaña con nombre, y “mia” es siempre la que está abierta. Las portadas viajan junto con las listas, en '#tapas'.
let mia = traer('lista', []), { '#tapas': tapas = {}, ...guardadas } = traer('listas', {}) || {};
const libre = n => { n = String(n).replace(/\s+/g, ' ').trim().slice(0, 56) || 'Lista'; if (n[0] === '#') n = n.slice(1) || 'Lista'; let x = n; for (let i = 2; Object.hasOwn(guardadas, x) || x === '__proto__'; i++) x = n + ' ' + i; return x };
function acomodarListas() {
  const N0 = Object.keys(guardadas);
  if (!N0.length) guardadas['Mi lista'] = mia; else if (!E.act && mia.length && !N0.some(k => guardadas[k].map(x => x.k).join() === mia.map(x => x.k).join())) { const k = libre('Mi lista'); guardadas[k] = mia; E.act = k }
  if (!Object.hasOwn(guardadas, E.act)) E.act = Object.keys(guardadas)[0];
  mia = guardadas[E.act]; for (const k of Object.keys(tapas)) if (!Object.hasOwn(guardadas, k)) delete tapas[k];
}
const crearLista = (n, l = []) => { const k = libre(n); guardadas[k] = l; E.act = k; mia = l; return k };
let D = null, DJ = [], n = 100, ancla = null, nuevos = [], filas = [], msj = '';
const N = x => Number(x).toLocaleString('es-AR');
acomodarListas();
const VISTAS = ['lugar', 'descargar', 'cuenta', 'novedades', 'canciones', 'ranking', 'vuelven', 'dj', 'fuentes', 'ajustes'];
const vista = () => VISTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : VISTAS.includes(E.ini) ? E.ini : 'novedades';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dias = f => Math.round((Date.parse(D.dia) - Date.parse(f)) / 864e5);
const dia = t => t.f?.length === 10;
// Año que dio iTunes sin día ni mes y que nadie confirmó: no entra en las listas por año hasta verificarlo.
let verDud = false; const dudosa = t => !t.fv && (t.f?.length === 4 || !!t.fs); // fs: la fecha es de una reedición
const fechaCorta = f => { const [, m, d] = f.split('-'); return [+d, MES[m - 1].slice(0, 3)] };
const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const APPS = { sp: ['Spotify', q => 'https://open.spotify.com/search/' + q], ym: ['YT Music', q => 'https://music.youtube.com/search?q=' + q], yt: ['YouTube', q => 'https://www.youtube.com/results?search_query=' + q], am: ['Apple', q => 'https://music.apple.com/ar/search?term=' + q], dz: ['Deezer', q => 'https://www.deezer.com/search/' + q], sc: ['SoundCloud', q => 'https://soundcloud.com/search?q=' + q], td: ['TIDAL', q => 'https://tidal.com/search?q=' + q], az: ['Amazon Music', q => 'https://music.amazon.com/search/' + q] };
const COD = Object.keys(APPS);
const revisarApps = () => { E.apps = (Array.isArray(E.apps) ? E.apps : [E.app]).filter(x => APPS[x]); if (!E.apps.length) E.apps = ['sp'] };
revisarApps();
const busca = t => encodeURIComponent(t.t.replace(/\s*[([](feat|ft|con|with).*$/i, '') + ' ' + t.a.split(/,|&/)[0].trim());
// En la PC, Spotify se abre en su aplicación; en el celular el enlace común ya abre la app.
const PC = matchMedia('(hover:hover) and (pointer:fine)').matches;
const idSp = t => t.sp || /^https:\/\/open\.spotify\.com\/track\/([A-Za-z0-9]{22})/.exec(t.u || '')?.[1];
const enApp = k => k === 'sp' && PC && E.spw === 'app';
const enlace = (t, k) => enApp(k) ? (idSp(t) ? 'spotify:track:' + idSp(t) : 'spotify:search:' + busca(t)) : k === 'sp' && t.sp ? 'https://open.spotify.com/track/' + t.sp : t.u && k === 'sp' && t.u.startsWith('https://open.spotify.com/') ? t.u : t.yt && k === 'yt' ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(t.yt) : APPS[k][1](busca(t));
const servicios = t => E.apps.length < 2 ? '' : `<div class="sv">${E.apps.map(k => `<a href="${esc(enlace(t, k))}" ${enApp(k) ? '' : 'target="_blank" rel="noopener"'} aria-label="${esc(t.t)} en ${APPS[k][0]}">${APPS[k][0]}</a>`).join('')}</div>`;
// La zona dice dónde se escucha. s.x marca lo que vino del archivo de un país: no cuenta para el ranking global.
let fuera = false; // "Ver afuera": muestra el mundo sin perder el lugar elegido; no se guarda
const zonaMundo = () => E.z === 'global' || !E.pais || fuera, enProv = () => E.z === 'prov' && !fuera;
const deZona = s => zonaMundo() ? !s.x && !(fuera && s.k.endsWith('_' + cc())) : s.k.endsWith('_' + cc());
// Shazam mide lo que la gente busca, no lo que escucha: va en su propio ranking.
const esBusqueda = s => s.k.startsWith('shazam');
const suenaAca = t => t.s.some(s => !s.parcial && !esBusqueda(s) && deZona(s));
const puestoBuscada = t => t.s.find(s => s.k === 'shazam_' + (zonaMundo() ? 'global' : cc()))?.p || 0;
const enMiPais = t => t.s.some(s => !s.parcial && s.k.endsWith('_' + cc()));
const nomPais = () => E.pais ? PAIS(E.pais) : 'tu país';
const LUGAR = () => zonaMundo() ? 'el mundo' : enProv() ? nomProv() : nomPais();
// Artistas de la provincia elegida: la lista propia de Córdoba y los que MusicBrainz ubica ahí.
let locales = new Set();
const nomArt = a => plano(a).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const deAca = t => !!E.prov && ((E.pais === 'AR' && E.prov === 'X' && !!t.cba) || (locales.size > 0 && t.a.split(/,|&/).some(a => locales.has(nomArt(a)))));
const empuje = t => E.z === 'prov' && !zonaMundo() && deAca(t) ? 1.5 : 1;
const esGen = (t, l) => l.includes(t.g) || t.gs?.some(g => l.includes(g)) || (l.includes('Electrónica') && Buscador.ELECTRO.includes(t.g)) || (t.g === 'RKT y turreo' && l.includes('Cachengue'));
const generosDe = t => { const s = new Set([t.g, ...(t.gs || [])]); if (Buscador.ELECTRO.includes(t.g)) s.add('Electrónica'); if (t.g === 'RKT y turreo') s.add('Cachengue'); return s };
// Si lo escrito arriba es un género ("cumbia", "reggaeton 2010"), se busca como género además de como título o artista.
let genQ = null, genQde = ''; const generoQ = () => { const x = $('q').value.trim(); if (x !== genQde) { genQde = x; genQ = x ? Buscador.interpretar(x) : null } return genQ };
// Lo escrito se lee una sola vez: palabras en cualquier orden, y además año, década, BPM, tonalidad y género ("cumbia de los 90", "feid 8a", "120 bpm").
const textos = new WeakMap(), textoDe = t => { let x = textos.get(t); if (!x) textos.set(t, x = Mezclar.texto(t)); return x };
const leerQ = x => Mezclar.leer(x, g => Buscador.canonico(g));
let qLeida = null, qLeidaDe = '', qCorregida = ''; const loEscrito = () => { const x = $('q').value.trim(); if (x !== qLeidaDe) { qLeidaDe = x; qCorregida = ''; qLeida = x ? leerQ(x) : null } return qLeida };
let corrige = null, corrigeN = 0;
// Si nada coincide, se prueba con las palabras más parecidas que existan en el catálogo.
function corregirQ() {
  const q = loEscrito(); if (!q?.pal.length || qCorregida) return false;
  if (!corrige || corrigeN !== D.temas.length) { corrige = Mezclar.corrector(D.temas.map(textoDe)); corrigeN = D.temas.length }
  const p = q.pal.map(corrige); if (p.join(' ') === q.pal.join(' ')) return false; qCorregida = p.join(' '); qLeida = { ...q, pal: p, resto: q.resto.map(corrige) }; return true;
}
function puntosQ(t, q = loEscrito()) {
  if (!q) return 1; const tx = textoDe(t);
  if (q.an) { const y = +t.f?.slice(0, 4); if (!(y >= q.an[0] && y <= q.an[1] && !dudosa(t)) && !(q.anT && Mezclar.tiene(tx, q.anT))) return 0 }
  if (q.cam && conQ(t).q?.[0] !== q.cam && !tx.includes(' ' + q.cam.toLowerCase() + ' ')) return 0;
  if (q.bpm) { const b = bpm(conQ(t)) || bpm(t); if (!(b >= q.bpm[0] && b <= q.bpm[1])) return 0 }
  return Math.max(Mezclar.puntaje(q, tx), q.g && esGen(t, [q.g]) && q.resto.every(p => Mezclar.tiene(tx, p)) ? (q.resto.length ? 55 : 90) : 0);
}
// Primero lo que más se parece a lo escrito; entre parecidas, la más escuchada.
const relevancia = t => puntosQ(t) + 45 * Math.min(1, Math.log10(1 + Math.max(enTotal(t), vistasYT(t), porDia(t) * 300)) / 9.5) + (suenaAca(t) ? 6 : 0);
const pasaBase = t => (!E.gen.length || esGen(t, E.gen)) && !(E.oc && oidas.has(t.id));
const pasaTexto = t => { const q = loEscrito(); return (!t.nav || !!q) && pasaBase(t) && (!q || puntosQ(t, q) > 0) };
let tonoF = ''; // tonalidad elegida en la rueda; no se guarda
const pasa = t => pasaTexto(t) && pasaMedidas(t), pasaMedidas = t => (!tonoF || Rueda.combina(tonoF).includes(conQ(t).q?.[0])) && (!E.inte || intensidad(t)?.n === +E.inte) && (!E.est || popularidad(t) >= +E.est);
// Ninguna provincia tiene ranking público: se estima con el de su país, dándole 50 % más de peso a los artistas de ahí.
const indice = t => (t.i?.[zonaMundo() ? 'global' : E.pais === 'AR' ? 'argentina' : cc()] || 0) * empuje(t);
// Hay temas medidos al doble o a la mitad: se llevan al pulso con el que se mezclan.
const bpm = t => t.bm ? t.b : Tono.acomodar(t.b, t.g); // bm: lo escuchó la app o lo corrigió la persona
const peso = t => t.s ? Math.max(indice(t), ...t.s.filter(s => !s.parcial && !esBusqueda(s) && deZona(s)).map(s => 100 * (1 - Math.log(s.p) / Math.log(s.tot + 1)) / 3)) : 0;

// Reproducciones por día en la zona (ranking de Spotify). En Global sirve también el dato mundial del catálogo.
const porDia = t => (zonaMundo() ? t.s.find(s => s.k === 'spotify_global')?.r || t.r : t.s.find(s => s.k === 'spotify_' + cc())?.r) || 0;
const vistasYT = t => t.vt || 0;
const enTotal = t => Math.max(t.rt || 0, ...t.s.map(s => s.ac || 0));
// Orden de más a menos: reproducciones por día en la zona; después lo que suena sin cifra; después el total histórico.
const cuanto = t => { const d = porDia(t); return d ? 1e14 + d * empuje(t) : suenaAca(t) && peso(t) ? 1e13 + peso(t) : enTotal(t) + vistasYT(t) || (t.lb ? Math.min(t.lb, 1e6) / 1e6 : 0) };
const masAMenos = (l, f = cuanto) => l.map(t => [f(t), t]).sort((a, b) => b[0] - a[0] || (b[1].f || '').localeCompare(a[1].f || '')).map(x => x[1]);
function repro(t) {
  const x = [], aca = E.pais && t.s.find(s => s.k === 'spotify_' + cc())?.r, gl = t.s.find(s => s.k === 'spotify_global')?.r || t.r, tot = enTotal(t), sem = E.pais === 'AR' && t.s.find(s => s.v);
  const local = `▶ <b>${N(aca)}</b> por día en ${esc(nomPais())}`;
  if (aca && !zonaMundo()) x.push(local);
  if (gl) x.push(`▶ <b>${N(gl)}</b> por día en el mundo`); else if (aca && zonaMundo() && !fuera) x.push(local);
  if (tot) x.push(`▶ <b>${N(tot)}</b> en total en Spotify`);
  if (vistasYT(t)) x.push(`👁 <b>${N(t.vt)}</b> vistas en YouTube`);
  if (sem) x.push(`👁 <b>${N(sem.v)}</b> vistas en YouTube Argentina (semana al ${fechaCorta(sem.dd || D.dia).join(' ')})`);
  return x.length ? `<div class="rep">${x.join('<br>')}</div>` : '<div class="rep no">Sin dato de reproducciones</div>';
}
const urlFoto = (t, px = 160) => { const u = t.c ? (/^https:/.test(t.c) ? t.c.replace(/\/160x160bb\./, `/${px}x${px}bb.`) : `https://is1-ssl.mzstatic.com/image/thumb/${t.c}/${px}x${px}bb.jpg`) : t.yt ? 'https://i.ytimg.com/vi/' + encodeURIComponent(t.yt) + '/mqdefault.jpg' : ''; return u };
const foto = (t, px) => { const u = urlFoto(t, px); return `<div class="tapa" aria-hidden="true">♪${u ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" width="64" height="64">` : ''}</div>` };
const senales = t => t.s.filter(deZona).map(s => esc(s.n) + ' <b>n.º ' + s.p + '</b>' + (s.c > 0 ? ' <b>▲' + s.c + '</b>' : s.c < 0 ? ' ▼' + -s.c : '')).join(' · ');
const fechaTexto = t => t.fs && !t.fv ? `Edición de ${t.f.slice(0, 4)}: la canción puede ser anterior` : t.f?.length === 4 && !t.fv ? `${t.f}, año sin confirmar` : !t.f ? (t.antesDe ? 'Anterior a ' + (t.antesDe + 1) : 'Fecha sin confirmar') : dia(t) ? (([d, m]) => `Salió el ${d} ${m} ${t.f.slice(0, 4)}`)(fechaCorta(t.f)) : t.f.length === 7 ? `Salió en ${MES[t.f.slice(5) - 1]} de ${t.f.slice(0, 4)}` : `Salió en ${t.f}${t.fa ? ' (aprox.)' : ''}`;
const acciones = t => { const i = filas.push(t) - 1, o = t.id && oidas.has(t.id), e = mia.some(x => x.k === cl(t)); return `<div class="ac">${E.apps.length > 1 ? '' : `<a href="${esc(enlace(t, E.apps[0]))}" ${enApp(E.apps[0]) ? '' : 'target="_blank" rel="noopener"'} aria-label="Abrir ${esc(t.t)} en ${APPS[E.apps[0]][0]}">${APPS[E.apps[0]][0]}</a>`}<button data-mas="${i}" aria-pressed="${e}" aria-label="${e ? 'Sacar' : 'Sumar'} ${esc(t.t)} ${e ? 'de' : 'a'} ${esc(E.act)}" title="${e ? 'Sacar de' : 'Sumar a'} “${esc(E.act)}”">${e ? '−' : '+'}</button>${t.id ? `<button data-o="${esc(t.id)}" aria-pressed="${!!o}" aria-label="Marcar ${esc(t.t)} como escuchada" title="Ya la escuché">✓</button>` : ''}</div>` };
const cl = t => plano(t.t + '|' + t.a);
const chip = c => `<b class="tn" style="background:${Rueda.color(c)}">${c}</b>`;
const medidas = t => { const b = bpm(conQ(t)) || bpm(t); return `<div class="med">${estrellas(t)}${b ? `<span class="bpm"><b>${b}</b> BPM</span>` : ''}</div>` };
// La rueda de cada canción: su tonalidad y las que se mezclan con ella. Al tocarla se abre la mesa de mezcla.
const botonMix = (t, i) => { const q = conQ(t).q, c = q?.[0]; return t.tipo === 'disco' ? '' : `<button class="mix" data-mix="${i}" aria-label="${c ? `Tonalidad ${c}, ${Rueda.NOTA[c]}. Combina con ${Rueda.combina(c).slice(1).join(', ')}` : 'Tonalidad sin medir'}. Ver mezclas de ${esc(t.t)}">${Rueda.chica(c)}${c ? `<span class="va"><span>${q[4] ? '≈ ' : ''}Va con</span>${Rueda.combina(c).slice(1).map(chip).join('')}</span>` : '<span class="va"><span>Sin medir</span></span>'}</button>` };
// Una sola cifra por renglón, la que más dice; el resto está en la mesa de mezcla.
const cifra = t => { const d = porDia(t), x = enTotal(t); return d ? `<b>${corto(d)}</b> por día` : x ? `<b>${corto(x)}</b> en Spotify` : vistasYT(t) ? `<b>${corto(t.vt)}</b> en YouTube` : '' };
const corto = x => x >= 1e9 ? (x / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' mil M' : x >= 1e6 ? (x / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' M' : x >= 1e4 ? Math.round(x / 1e3) + ' mil' : N(x);
/* Elegir canciones para una playlist: se marcan de a una o todas juntas, y lo marcado se conserva al cambiar de sección o de filtro. */
let eligiendo = false; const marcadas = new Map(), TOPE = 500; // 500: lo que admite cada lista
const temaDeCola = x => x.t0 || x, elegibles = () => { const ya = new Set(); return (cola?.l || []).map(temaDeCola).filter(t => t.tipo !== 'disco' && !ya.has(cl(t)) && ya.add(cl(t))) };
const todasMarcadas = () => { const l = elegibles().slice(0, TOPE); return l.length > 0 && l.every(t => marcadas.has(cl(t))) };
const casilla = (t, i) => !eligiendo ? '' : t.tipo === 'disco' ? '<span class="chk no" title="Los álbumes no se pueden sumar"></span>' : `<button class="chk" role="checkbox" data-ch="${i}" aria-checked="${marcadas.has(cl(t))}" aria-label="Elegir ${esc(t.t)}"></button>`;
function barraElegir(aviso = '') {
  const b = $('barel'); document.body.toggleAttribute('data-ocupado', eligiendo || creando); b.hidden = !eligiendo; if (!eligiendo) return;
  const hay = ['novedades', 'canciones', 'ranking', 'vuelven', 'dj'].includes(vista()) && !!cola && !!$('lista').querySelector('ol.l'), l = hay ? elegibles().length : 0, K = Object.keys(guardadas), d = b.querySelector('select')?.value || '', foco = b.contains(document.activeElement) ? document.activeElement.dataset.el : '';
  b.innerHTML = `<p role="status"><b>${plural(marcadas.size, 'canción elegida', 'canciones elegidas')}</b>${aviso ? `<br>${esc(aviso)}` : ''}</p><div>${l ? `<button class="bt" data-el="todo">${todasMarcadas() ? 'Desmarcar esta lista' : l > TOPE ? `Marcar las primeras ${TOPE}` : `Marcar todo (${N(l)})`}</button>` : ''}${marcadas.size ? '<button class="bt" data-el="nada">Desmarcar todo</button>' : ''}<label>Guardar en <select data-el="donde"><option value="">una playlist nueva</option>${K.map((k, i) => `<option value="${i}" ${d === String(i) ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label><button class="bt p" data-el="crear" ${marcadas.size ? '' : 'disabled'}>${d === '' ? 'Crear playlist' : 'Sumar'}</button><button class="bt" data-el="salir">Cancelar</button></div>`;
  if (foco) b.querySelector(`[data-el="${foco}"]:not(:disabled)`)?.focus();
}
const repasarCasillas = () => $('lista').querySelectorAll('[data-ch]').forEach(b => b.setAttribute('aria-checked', marcadas.has(cl(filas[b.dataset.ch]))));
function marcar(i) {
  const t = filas[i], k = cl(t); let m = ''; if (marcadas.has(k)) marcadas.delete(k); else if (marcadas.size >= TOPE) m = `Hasta ${TOPE} por playlist.`; else marcadas.set(k, item(t));
  repasarCasillas(); barraElegir(m);
}
function accionElegir(q) {
  if (q === 'salir') { eligiendo = false; marcadas.clear(); return pintar() }
  if (q === 'nada') { marcadas.clear(); repasarCasillas(); return barraElegir() }
  if (q === 'todo') {
    const l = elegibles(); let m = '';
    if (todasMarcadas()) l.forEach(t => marcadas.delete(cl(t))); else for (const t of l) { if (marcadas.has(cl(t))) continue; if (marcadas.size >= TOPE) { m = `Marqué hasta ${TOPE}, el máximo por playlist.`; break } marcadas.set(cl(t), item(t)) }
    repasarCasillas(); return barraElegir(m);
  }
  if (q === 'crear' && marcadas.size) {
    const i = $('barel').querySelector('select').value, k = Object.keys(guardadas)[i], l = [...marcadas.values()];
    if (i === '' || k === undefined) { crearLista(vista() === 'ranking' && tituloRanking ? tituloRanking.replace(/ \(estimado\)$/, '') : E.gen.length ? E.gen.join(' y ') + (E.an && E.an !== 'antes' ? ' ' + E.an : '') : 'Playlist nueva', l); msj = `Playlist creada con ${plural(l.length, 'tema', 'temas')}. Cambiale el nombre acá arriba.` }
    else { E.act = k; mia = guardadas[k]; const ya = new Set(mia.map(x => x.k)), v = l.filter(x => !ya.has(x.k)).slice(0, Math.max(0, TOPE - mia.length)); mia.push(...v); msj = `Sumé ${plural(v.length, 'tema', 'temas')} a “${k}”.` + (v.length < l.length ? ` ${N(l.length - v.length)} no: ya estaban o la lista llegó a ${TOPE}.` : '') }
    const m = msj; eligiendo = false; marcadas.clear(); subDJ = 'listas'; if (vista() !== 'dj') history.pushState(null, '', '#dj'); n = 100; temaSel = null; elegido = ''; cambiaLista(m); scrollTo(0, 0);
  }
}
/* En “Mis listas”, qué temas pasan a la playlist: arrancan todos marcados. */
let sinPase = new Set(), paseDe = ''; const paraPasar = () => { if (paseDe !== E.act) { paseDe = E.act; sinPase = new Set() } return sinPase.size ? mia.filter(x => !sinPase.has(x.k)) : mia };
// La tapa del primero de la lista, o de la canción elegida, tiñe el fondo de la pantalla.
let ambU = ''; function ambiente() {
  const t = temaSel || (cola?.l || []).slice(0, 12).map(temaDeCola).find(x => urlFoto(x)), u = t ? urlFoto(t) : ''; if (u === ambU || (!u && ambU)) return;
  ambU = u; $('ambiente').innerHTML = u ? `<img src="${esc(u)}" alt="">` : ''; $('ambiente').firstChild?.addEventListener('error', e => e.target.remove());
}
function fila(t, pos, extra = '', bajo = '', podio = false) {
  const i = filas.length, bot = acciones(t);
  return `<li class="tema ${podio ? 'pod' : ''} ${oidas.has(t.id) ? 'oida' : ''} ${elegido === cl(t) ? 'sel' : ''}"><div class="pos ${pos > 9999 ? 'lar' : ''}">${casilla(t, i)}${N(pos)}${bajo ? `<small>${bajo}</small>` : ''}</div>${foto(t, podio ? 480 : 160)}<div class="t2"><div class="t">${esc(t.t)}</div><div class="a">${esc(t.a)}</div><div class="d">${extra}${enProv() && deAca(t) ? '<mark>De ' + esc(nomProv()) + '</mark> ' : ''}${[t.f || t.antesDe ? `<span data-fe>${fechaTexto(t)}</span>` : '', t.tipo === 'disco' ? 'Álbum' : '', t.g === 'Otros' ? '' : esc(t.g), cifra(t)].filter(Boolean).join(' · ')}</div></div>${medidas(t)}${botonMix(t, i) || '<span></span>'}${bot}${servicios(t)}</li>`;
}
/* Ficha para DJ. q = [Camelot, energía, baile, ánimo], de 0 a 100. La intensidad va de 1 (verde, tranquila) a 6 (roja, muy intensa). */
const CORTES = [40, 52, 62, 71, 80], nivel = p => 1 + CORTES.filter(c => p >= c).length;
let mediaG = null, porSp = null, tonos = {};
function medias() {
  if (mediaG) return mediaG; const o = {}; for (const t of [...D.temas, ...DJ]) if (t.q && !t.q[4] && t.g !== 'Otros') { const x = o[t.g] ||= [0, 0]; x[0] += .6 * t.q[1] + .4 * t.q[2]; x[1]++ }
  return mediaG = Object.fromEntries(Object.entries(o).filter(x => x[1][1] >= 8).map(([g, x]) => [g, x[0] / x[1]]));
}
const conQ = t => { if (t.q) return t; const x = tonos[t.id] || tonos[t.k]; if (x) { t.q = x.slice(0, 4); if (x[5]) t.q[4] = 1; if (!t.b && x[4] > 40) t.b = x[4]; return t } if (!t.sp) return t; porSp ||= new Map([...DJ, ...D.temas].filter(x => x.q && idSp(x)).map(x => [idSp(x), x])); return porSp.get(t.sp) || t };
// Lo que midió la app escuchando la muestra: tonalidad si faltaba, y BPM.
let medidas0 = {}, fechas0 = {};
// Fechas verificadas: reemplazan a las que iTunes da mal.
const ponerFechas = l => { for (const t of l) { const f = fechas0[t.id]; if (f && t.tipo !== 'disco') { t.f = f; t.fv = 1; delete t.fa } } ponerMiradas(l) };
const ponerFix = t => { const x = E.fix[cl(t)]; if (x) { if (x.b) { t.b = x.b; t.bm = 1 } if (x.c) t.q = [x.c, ...(t.q ? t.q.slice(1) : [0, 0, 0, 1])]; if (x.y) { t.f0 ??= t.f; t.f = x.y; t.fv = 1; delete t.fa } } return t };
const ponerMedida = t => { const m = medidas0[t.id]; if (!m) return; if (m[1]) { t.b = m[1]; t.bm = m[0] ? 1 : undefined } if (m[0] && !conQ(t).q) t.q = [m[0], 0, 0, 0, 1] };
const ponerTonos = () => { const f = Object.keys(E.fix).length; for (const t of D.temas) { if (!t.q && tonos[t.id]) conQ(t); if (medidas0[t.id]) ponerMedida(t); if (f) ponerFix(t) } if (f) DJ.forEach(ponerFix); mediaG = porSp = fichasC = null };
// Si no hay medición, la intensidad se estima con el promedio del género y se marca con ≈. La tonalidad nunca se estima.
function intensidad(t) { t = conQ(t); if (t.q && !t.q[4]) return { n: nivel(.6 * t.q[1] + .4 * t.q[2]) }; const m = medias()[t.g]; return m ? { n: nivel(m), e: 1 } : null }
/* Popularidad, de 1 a 6 estrellas: lo que lleva escuchado en total o el puesto que tiene hoy, lo que dé más. */
const TOTAL = [1, 5e6, 3e7, 1e8, 3e8, 1e9], PUESTO = [1e9, 400, 100, 50, 20, 5];
function popularidad(t) {
  if (!t.s) return t.p || 0;
  const x = Math.max(enTotal(t), vistasYT(t)), p = Math.min(Infinity, ...t.s.filter(s => !s.parcial && !esBusqueda(s)).map(s => s.p)), a = x ? TOTAL.filter(y => x >= y).length : 0, b = p < 1e9 ? PUESTO.filter(y => p <= y).length : 0;
  return Math.max(a, b) || t.pb || 0;
}
const NIVEL = ['', 'Muy tranquila', 'Tranquila', 'Media', 'Movida', 'Intensa', 'Muy intensa'];
const animo = q => q[3] >= 60 ? (q[1] >= 65 ? 'Eufórica' : 'Buena onda') : q[3] < 40 ? (q[1] >= 65 ? 'Oscura e intensa' : 'Melancólica') : q[1] >= 65 ? 'Con fuerza' : 'Tranquila';
const momento = (n, q) => n <= 3 && q && q[3] < 40 ? 'Cierre tranquilo' : ['', 'Arranque o cierre', 'Arranque', 'Previa', 'Para levantar la pista', 'Pista llena', 'Pico de la noche'][n];
// Cuántas estrellas: popularidad. De qué color: intensidad.
const estrellas = t => { const p = popularidad(t), i = intensidad(t), c = i ? ' n' + i.n : ''; return (p ? `<span class="est6${c}" role="img" aria-label="Popularidad ${p} de 6">${Array.from({ length: 6 }, (_, k) => `<i${k < p ? ' class="x"' : ''}></i>`).join('')}</span>` : '') + (i ? `<span class="int${c}" title="Intensidad ${i.n} de 6: ${momento(i.n).toLowerCase()}${i.e ? '. Estimada por el género' : ''}">${i.e ? '≈ ' : ''}${NIVEL[i.n]}</span>` : '') };
// Mezcla armónica: misma tonalidad, una vecina en la rueda Camelot, o el mismo número con la otra letra.
function tono(a, b) { if (!a || !b) return null; const n = parseInt(a), m = parseInt(b), l = a.slice(-1) === b.slice(-1), d = Math.min((n - m + 12) % 12, (m - n + 12) % 12); return l && !d ? 'misma tonalidad' : l && d === 1 ? 'tonalidad vecina' : !l && !d ? 'cambia el ánimo, mismo tono' : null }
const saltoBpm = (a, b) => Math.min(...[1, 2, .5].map(k => Math.abs(b * k / a - 1)));
function mezclas(t0, max = 6) {
  const t = conQ(t0), b = bpm(t0) || bpm(t), i = intensidad(t0), sal = [], ya = new Set([cl(t0)]); if (!b) return [];
  for (const x of [...D.temas.filter(x => x.s.length && x.tipo !== 'disco' && !x.nav), ...DJ]) {
    const c = bpm(x), k = cl(x); if (!c || ya.has(k)) continue; const s = saltoBpm(b, c); if (s > .06) continue;
    const to = tono(t.q?.[0], x.q?.[0]); if (t.q?.[0] && x.q?.[0] && !to) continue;
    const j = intensidad(x), h = (t0.h || t.h || []).filter(y => x.h?.includes(y)), por = [`${c} BPM`]; let p = 30 - s * 300;
    if (to) { p += to === 'misma tonalidad' ? 40 : 34; por.unshift(`${x.q[0]}, ${to}`) }
    if (i && j) { const d = Math.abs(i.n - j.n); p += d > 2 ? -10 : 15 - 6 * d; if (!d) por.push('misma intensidad') }
    if (h.length) { p += 12; por.push('también habla de ' + h[0].toLowerCase()) }
    if (x.g === t0.g) { p += 10; por.push('mismo género') }
    p += Math.min(8, peso(x) / 12); ya.add(k); sal.push([p, x, por]);
  }
  return sal.sort((a, b) => b[0] - a[0]).slice(0, max);
}
/* Mesa de mezcla: la rueda grande, cómo es la canción elegida y con cuáles se mezcla. */
let fixAbierto = false, elegido = '', temaSel = null, midiendo = '';
function mesa() {
  const m = $('mesa'), v = vista(), t = temaSel; m.hidden = ['cuenta', 'ajustes', 'lugar', 'descargar', 'fuentes'].includes(v); m.classList.toggle('con', !!t); if (m.hidden) return;
  if (!t) { m.innerHTML = `<h2>Mesa de mezcla</h2><p class="nota">${tonoF ? `Ves solo lo que se mezcla con ${tonoF}.` : 'Tocá una tonalidad y te muestro solo lo que se mezcla con ella. O tocá la rueda de una canción para ver con cuáles va.'}</p>${Rueda.grande(tonoF, tonoF)}${tonoF ? '<button class="bt p" data-m="todas">Ver todas las tonalidades</button>' : ''}${!propia || typeof Tono !== 'object' ? '' : tanda ? '<p class="nota" id="tanda" role="status"></p><button class="bt" data-m="parar">Parar</button>' : faltanMedir().length ? `<p class="nota">En esta lista hay canciones sin tonalidad. Las calculo escuchando su muestra de 30 segundos.</p><button class="bt" data-m="tanda">Detectar ${faltanMedir().length === 30 ? 'las primeras 30' : 'las que faltan'}</button>` : ''}`; avanceTanda(); return }
  const x = conQ(t), q = x.q, c = q?.[0], i = intensidad(t), l = mezclas(t, 8), b0 = bpm(x) || bpm(t), q2 = busca(t), lk = (n, u) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`, med = q && !q[4];
  const bar = (n, p) => `<div class="bar"><span>${n}</span><i style="--v:${p}%"></i><span>${p}</span></div>`;
  const uf = urlFoto(t, 480); m.innerHTML = `${uf ? `<div class="fondo" aria-hidden="true"><img src="${esc(uf)}" alt=""></div>` : ''}<button id="cerrar" data-m="cerrar" aria-label="Cerrar">×</button><h2>${esc(t.t)}</h2><p class="nota">${esc(t.a)}</p>${Rueda.grande(c || '', tonoF)}
  ${c ? `<p class="nota">Se mezcla con ${Rueda.combina(c).map(chip).join(' ')}${q[4] ? '. Calculada con la muestra de 30 segundos: puede errar.' : ''}</p><button class="bt" data-m="${tonoF === c ? 'todas' : 'solo'}" data-c="${c}">${tonoF === c ? 'Ver todas las tonalidades' : 'Filtrar la lista por esto'}</button>` : t.lst && !propia ? '' : `<p class="nota">${midiendo === cl(t) ? 'Escuchando la muestra…' : esc(sinTono[cl(t)] || 'Nadie midió todavía la tonalidad de esta canción.')}</p>`}
  ${!c && propia && typeof Tono === 'object' && !sinTono[cl(t)] ? `<button class="bt p" data-m="medir" ${midiendo ? 'disabled' : ''}>Detectar la tonalidad</button>` : ''}
  <h3>Cómo es</h3>${medidas(t)}<p class="nota" style="margin:6px 0">${popularidad(t) ? `${popularidad(t)} de 6 en popularidad. ` : ''}${i ? `El color marca la intensidad: ${i.n} de 6${i.e ? ', estimada por el género' : ''}.` : ''}</p>
  <details class="ver" id="fix" ${fixAbierto ? 'open' : ''}><summary>¿Está mal el BPM, la tonalidad o el año?</summary><div class="fix"><button class="bt" data-m="mitad" aria-label="Dividir el BPM por dos">÷ 2</button><button class="bt" data-m="doble" aria-label="Multiplicar el BPM por dos">× 2</button><label>BPM <input type="text" inputmode="decimal" id="fb" value="${b0 || ''}"></label><label>Tonalidad <select id="fc"><option value="">–</option>${Rueda.TODAS.map(z => `<option ${z === c ? 'selected' : ''}>${z}</option>`).join('')}</select></label><label>Año <input type="text" inputmode="numeric" maxlength="4" id="fy" value="${esc(t.f?.slice(0, 4) || '')}"></label></div><button class="bt p" data-m="fijar">Guardar corrección</button>${E.fix[cl(t)] ? '<button class="bt" data-m="soltar">Quitar mi corrección</button>' : ''}${propia && c ? `<button class="bt" data-m="medir" ${midiendo ? 'disabled' : ''}>${midiendo ? 'Escuchando la muestra…' : 'Medir el BPM escuchando la muestra'}</button>` : ''}${sinTono[cl(t)] ? `<p class="nota">${esc(sinTono[cl(t)])}</p>` : ''}</details>${i ? `<p class="nota" style="margin:6px 0">${momento(i.n, med ? q : null)}${med ? ' · ' + animo(q) : ''}${x.h?.length ? ' · Habla de ' + x.h.map(esc).join(' y ').toLowerCase() : ''}</p>` : ''}${med ? bar('Energía', q[1]) + bar('Bailable', q[2]) + bar('Alegre', q[3]) : ''}
  ${t.s ? repro(t) + (senales(t) ? `<p class="d">${senales(t)}</p>` : '') : ''}
  <button class="bt" data-m="mash" style="margin-top:14px">Qué combina con esta</button>
  <h3>Va bien con</h3>${l.length ? `<ul class="mez">${l.map(([, y, por]) => `<li><div><b>${esc(y.t)}</b><br>${esc(y.a)}<br><span class="d">${esc(por.join(' · '))}</span></div>${acciones(y)}</li>`).join('')}</ul>` : '<p class="nota">No sé el BPM de esta canción, así que no puedo recomendar mezclas.</p>'}
  <h3>Versiones para DJ</h3><div class="links">${['Remix', 'Extended', 'Mashup'].flatMap(w => [lk(w + ' en SoundCloud', 'https://soundcloud.com/search/sounds?q=' + q2 + '%20' + w.toLowerCase()), lk(w + ' en YouTube', 'https://www.youtube.com/results?search_query=' + q2 + '%20' + w.toLowerCase())]).join('')}</div>`;
}
const sinTono = {}; let tanda = null;
const faltanMedir = () => !cola ? [] : cola.l.map(x => x.t0 || x).filter(t => t.tipo !== 'disco' && t.id && !conQ(t).q && !sinTono[cl(t)]).slice(0, 30);
const avanceTanda = () => document.querySelectorAll('#tanda,.avt').forEach(x => { x.textContent = tanda ? `Escuchando las muestras… ${tanda.i} de ${tanda.n}` : '' });
// iTunes admite unas 20 búsquedas por minuto: se va de a una, con pausa.
async function medirTanda(l = faltanMedir(), fin) {
  if (!l.length || tanda) return; const yo = tanda = { i: 0, n: l.length }; mesa(); let mal = 0;
  for (const t of l) {
    if (tanda !== yo || mal > 2) break; yo.i++; avanceTanda();
    try { const r = await Tono.detectar(t, E.pais || 'AR'); r ? anotarTono(t, r) : sinTono[cl(t)] = 'No encontré una muestra de esta canción para escuchar.'; mal = 0; if (r && tanda === yo) refrescar(t) } catch { mal++ }
    await new Promise(r => setTimeout(r, 3100));
  }
  if (tanda === yo) { tanda = null; avanceTanda(); mesa() }
  fin?.();
}
/* Verifica sola los años dudosos de lo que se está viendo, y corrige el renglón en el momento. */
let vuelta = 0; const miradasF = traer('fechasv', {});
const ponerMiradas = l => { for (const t of l) { const f = miradasF[t.id]; if (typeof f === 'string' && FECHA.test(f) && t.tipo !== 'disco' && !t.fv) { t.f = f; t.fv = 1 } } };
async function verificarVista() {
  const yo = ++vuelta; if (!propia || typeof Fechas !== 'object') return; await Fechas.espera(1500); if (yo !== vuelta || !cola) return;
  for (let v = 0; v < 60; v++) {
    const t = cola?.l.slice(0, n).map(x => x.t0 || x).find(t => dudosa(t) && t.id && t.tipo !== 'disco' && !t.lst && !(miradasF[t.id] > Date.now() - 20 * 864e5)); if (!t) return;
    let d = null, mal = false; try { d = await Fechas.verificar(t) } catch { mal = true } if (mal) { await Fechas.espera(8000); if (yo !== vuelta) return; miradasF[t.id] ??= Date.now() - 19.9 * 864e5; continue }
    miradasF[t.id] = d || Date.now(); if (d) { t.f = d; t.fv = 1; ponerFix(t); document.querySelectorAll('.tema .mix').forEach(b => { const y = filas[b.dataset.mix]; if (y && y.id === t.id) { const e = b.closest('.tema').querySelector('[data-fe]'); if (e) e.textContent = fechaTexto(t) } }) }
    try { localStorage.setItem('radar-fechasv', JSON.stringify(Object.fromEntries(Object.entries(miradasF).slice(-4000)))) } catch {}
    await Fechas.espera(1100); if (yo !== vuelta) return;
  }
}
// Cambia solo la rueda de ese renglón, sin mover la lista.
function refrescar(t) { document.querySelectorAll('.tema .mix').forEach(b => { if (filas[b.dataset.mix] && cl(filas[b.dataset.mix]) === cl(t)) { const m = b.closest('.tema').querySelector('.med'); if (m) m.outerHTML = medidas(t); b.outerHTML = botonMix(t, b.dataset.mix) } }) }
function anotarTono(t, r) { const k = t.id || t.k, g = traer('tonos', {}); if (r.c && !conQ(t).q) t.q = [r.c, 0, 0, 0, 1]; if (r.b) { t.b = r.b; t.bm = 1 } medidas0[k] = [r.c || null, r.b || 0]; delete g[k]; g[k] = medidas0[k]; ponerFix(t); try { localStorage.setItem('radar-tonos', JSON.stringify(Object.fromEntries(Object.entries(g).slice(-3000)))) } catch {} }
async function medir(t) {
  const k = cl(t); midiendo = k; mesa(); let r = null, m = 'No encontré una muestra de esta canción para escuchar.';
  try { r = await Tono.detectar(t, E.pais || 'AR') } catch { m = 'No pude escuchar la muestra. Revisá la conexión y probá más tarde.' }
  midiendo = '';
  if (r) { anotarTono(t, r); fixAbierto = false; refrescar(t); mesa() } else { sinTono[k] = m; mesa() }
}
$('mesa').addEventListener('click', e => {
  const g = e.target.closest('[data-tono]'), b = e.target.closest('button'), d = b?.dataset;
  if (g) return filtrarTono(tonoF === g.dataset.tono ? '' : g.dataset.tono);
  if (!b) return;
  if (d.mas || d.o) return tocarFila(d);
  if (d.m === 'cerrar') { temaSel = null; elegido = ''; document.querySelector('.tema.sel')?.classList.remove('sel'); return mesa() }
  if (d.m === 'medir') return medir(temaSel);
  if (d.m === 'mash') { mz.base = temaSel; mz.modo = 'mash'; subDJ = 'mash'; temaSel = null; elegido = ''; n = 100; if (vista() === 'dj') { pintar(); scrollTo(0, 0) } else location.hash = 'dj'; return }
  if (d.m === 'mitad' || d.m === 'doble') { const v = parseFloat($('fb').value.replace(',', '.')); if (v) $('fb').value = Math.round((d.m === 'doble' ? v * 2 : v / 2) * 10) / 10; return }
  if (d.m === 'fijar') { const v = parseFloat($('fb').value.replace(',', '.')), c = $('fc').value, y = $('fy').value.trim(), x = conQ(temaSel), a = E.fix[cl(temaSel)] || {}; // se guarda solo lo que cambió
    return corregir(temaSel, { b: v >= 40 && v <= 250 && (a.b || v !== (bpm(x) || bpm(temaSel))) ? v : undefined, c: c && (a.c || c !== x.q?.[0]) ? c : undefined, y: /^(19|20)\d\d$/.test(y) && y <= D.dia.slice(0, 4) && (a.y || y !== temaSel.f?.slice(0, 4)) ? y : undefined }) }
  if (d.m === 'soltar') return corregir(temaSel, null);
  if (d.m === 'tanda') return medirTanda();
  if (d.m === 'parar') { tanda = null; return mesa() }
  filtrarTono(d.m === 'solo' ? d.c : '');
});
$('mesa').addEventListener('keydown', e => { const g = e.target.closest?.('[data-tono]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); filtrarTono(tonoF === g.dataset.tono ? '' : g.dataset.tono); $('mesa').querySelector(`[data-tono="${g.dataset.tono}"]`)?.focus() } });
// Lo que corrige la persona manda sobre cualquier medición, y viaja con su cuenta.
function corregir(t, x) {
  const k = cl(t); fixAbierto = false; if (x && (x.b || x.c || x.y)) E.fix = { ...E.fix, [k]: x }; else { const { [k]: _, ...o } = E.fix; E.fix = o; t.bm = undefined }
  if (!x?.y && t.f0 !== undefined) { t.f = t.f0; delete t.f0; delete t.fv }
  ponerFix(t); ponerTonos(); for (const y of mia) if (y.k === k) { y.b = bpm(t) || null; y.q = conQ(t).q; y.f = t.f?.slice(0, 4) } guardar('lista', mia); guardar('listas', local('listas')); guardar('pref', E); pintar();
}
$('mesa').addEventListener('toggle', e => { if (e.target.id === 'fix') fixAbierto = e.target.open }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && temaSel) $('mesa').querySelector('#cerrar')?.click() });
function filtrarTono(c) { tonoF = c; $('ton').value = c; if (matchMedia('(max-width:1179px)').matches) { temaSel = null; elegido = '' } n = 100; pintar() }
// Para vos: parte de lo elegido y de lo marcado como escuchado, y busca parecidos que todavía no tenés.
function paraVos(T) {
  const base = Object.values(guardadas).flat(), ya = new Set(base.map(x => x.k)), G = {}, A = {}, H = {}; if (!base.length) return masAMenos(T.filter(t => suenaAca(t) && !oidas.has(t.id)), peso);
  const m = new Map(D.temas.map(t => [cl(t), t])); let ni = 0, si = 0;
  for (const x of base) { G[x.g] = (G[x.g] || 0) + 1; for (const y of x.a.split(/,|&/).map(nomArt)) A[y] = (A[y] || 0) + 1; for (const y of m.get(x.k)?.h || []) H[y] = (H[y] || 0) + 1; const i = intensidad(m.get(x.k) || x); if (i) { si += i.n; ni++ } }
  const N0 = base.length, med = ni ? si / ni : 0;
  return T.filter(t => t.tipo !== 'disco' && !t.nav && !ya.has(cl(t)) && !oidas.has(t.id) && (t.s.length || (t.f && dia(t) && dias(t.f) <= 60))).map(t => {
    const i = intensidad(t); return [60 * (G[t.g] || 0) / N0 + Math.min(30, 15 * Math.max(0, ...t.a.split(/,|&/).map(y => A[nomArt(y)] || 0))) + (t.h || []).reduce((s, y) => s + 10 * (H[y] || 0) / N0, 0) + (i && med ? 10 - 4 * Math.abs(i.n - med) : 0) + peso(t) / 4 + (dia(t) && dias(t.f) <= 14 ? 8 : 0), t] }).filter(x => x[0] > 12).sort((a, b) => b[0] - a[0]).slice(0, 200).map(x => x[1]);
}
/* Tops de archivo: Billboard de la semana, lo mejor de cada año y los premios. */
let LIS = null, pidiendoL = false, idx = null, falloL = false;
const deListas = () => ['hot', 'dis', 'can', 'alb', 'pre'].includes(E.top);
const NAV = /christmas|xmas|navidad|santa\b|snowman|sleigh|jingle|let it snow|holly jolly|rudolph|holiday|noel|mistletoe|underneath the tree|most wonderful time|deck the hall|carol of|merry|chestnuts/i;
async function traerListas() { if (pidiendoL || LIS) return; pidiendoL = true; falloL = false; try { const x = await bajar('data/listas.json'); if (!x?.hot?.anios || !x.discos?.anios || !Array.isArray(x.premios)) throw 0; LIS = x } catch { falloL = true } pidiendoL = false; if (vista() === 'ranking' && deListas()) pintar() }
function temaDe(x, disco) {
  if (!idx || idx.n !== D.temas.length) { idx = new Map(D.temas.map(t => [t.id, t])); idx.n = D.temas.length }
  const t = idx.get(x.id); return t || (x.o ??= ponerFix({ id: String(x.id), t: String(x.t), a: String(x.a), g: String(x.g || 'Otros'), f: null, s: [], i: {}, tipo: disco ? 'disco' : 'tema', lst: 1, nav: NAV.test(x.t) ? 1 : undefined }));
}
function deArchivo() {
  if (!LIS) { if (!falloL) traerListas(); return [[], falloL ? 'No pude cargar los tops' : 'Cargando los tops…', '', falloL ? 'Revisá la conexión y volvé a tocar el top.' : 'Un momento.', ''] }
  const k = E.top, sem = k === 'hot' || k === 'dis', disco = k === 'dis' || k === 'alb', F = k === 'hot' || k === 'can' ? LIS.hot : LIS.discos, fe = d => { const [x, m, y] = d.split('-').reverse(); return `${+x} de ${MES[m - 1]} de ${y}` };
  const armar1 = (l, dsc, f) => l.map((x, i) => ({ t0: temaDe(x, dsc), ...f(x, i) })), pasan = l => l.filter(x => pasa(x.t0)), nada = 'Nada con estos filtros. Probá con otro género, otra intensidad o cualquier tonalidad.';
  if (sem) {
    const l = armar1(F.semana, disco, x => { const [p, ant, w] = x.r; return { p, m: '', b: ant ? ant > p ? '▲ ' + (ant - p) : ant < p ? '▼ ' + (p - ant) : 'igual' : w > 1 ? 'volvió' : 'nueva' } }), nv = l.filter(x => x.t0.nav).length;
    return [pasan(l), disco ? 'Billboard 200: los álbumes de la semana' : 'Billboard Hot 100: las canciones de la semana', `Semana del ${fe(F.dia)}, en Estados Unidos.${nv && !$('q').value.trim() ? ` Saqué ${nv} navideñas; los puestos son los originales.` : ''}`, nada, ''];
  }
  const pr = k === 'pre' && (LIS.premios.find(p => p.id + '|' + p.cat === E.pr) || LIS.premios[0]), A = pr ? pr.anios : F.anios, dsc = pr ? !!pr.disco : disco, ys = Object.keys(A).sort().reverse(), y = E.ta === 'todos' ? 'todos' : ys.includes(E.ta) ? E.ta : ys[0], i = ys.indexOf(y);
  const de = z => armar1(A[z], dsc, (x, j) => { if (!pr && x.o && !x.o.pb) x.o.pb = j < 10 ? 5 : j < 40 ? 4 : 3; return {} }).length && armar1(A[z], dsc, (x, j) => pr ? { p: j + 1, m: x.r[0] ? '<mark>Ganó</mark> ' : A[z].some(w => w.r[0]) ? 'Nominad' + (dsc ? 'o' : 'a') + ' · ' : 'Nominada, se entrega en ' + z + ' · ', b: y === 'todos' ? z : '' } : { p: j + 1, m: '', b: y === 'todos' ? z : '' });
  const l = pasan(y === 'todos' ? ys.flatMap(de) : de(y));
  const ctl = `${pr ? `<div class="ctl"><label>Premio <select id="pr">${LIS.premios.map(p => `<option value="${esc(p.id + '|' + p.cat)}" ${p === pr ? 'selected' : ''}>${esc(p.n + ': ' + p.nc)}</option>`).join('')}</select></label></div>` : ''}<div class="paso"><button data-ta="${ys[i + 1] ?? ''}" ${y === 'todos' || i >= ys.length - 1 ? 'disabled' : ''} aria-label="Año anterior">‹</button><select id="ta" aria-label="Año"><option value="todos">Todos los años</option>${ys.map(z => `<option ${z === y ? 'selected' : ''}>${z}</option>`).join('')}</select><button data-ta="${ys[i - 1] ?? ''}" ${i <= 0 ? 'disabled' : ''} aria-label="Año siguiente">›</button></div>`;
  const cu = y === 'todos' ? 'todos los años' : y;
  return pr ? [l, `${pr.n}, ${pr.nc.toLowerCase()}: ${cu}`, 'El año es el de la entrega, que premia música del año anterior. El ganador va primero y después los demás nominados.', nada, ctl]
    : [l, `${disco ? 'Álbumes' : 'Canciones'} top ${y === 'todos' ? 'de ' + cu : 'de ' + cu}`, `Cuenta propia con todas las semanas del ${disco ? 'Billboard 200' : 'Billboard Hot 100'} de Estados Unidos, de fines de noviembre a fines de noviembre. No es la lista oficial de fin de año: el orden puede variar.`, nada, ctl];
}
let enRanking = [], tituloRanking = '', cuantas = 25;
const listaTop = (k, T) => k === 'top' ? masAMenos(T.filter(suenaAca), peso) : k === 'son' ? masAMenos(T.filter(suenaAca)) : k === 'bus' ? T.filter(puestoBuscada).sort((x, y) => puestoBuscada(x) - puestoBuscada(y)) : k === 'vos' ? paraVos(T) : elegidas();
// Canciones que la persona eligió: las de su lista y las de sus listas guardadas.
function elegidas() {
  const c = new Map(); for (const l of Object.values(guardadas)) for (const [k, x] of new Map(l.map(x => [x.k, x]))) { const y = c.get(k) || { x, v: 0 }; y.v++; c.set(k, y) }
  if (!c.size) return []; const m = new Map(); for (const t of D.temas) { const k = cl(t); if (c.has(k) && (!m.has(k) || t.s.length > m.get(k).s.length)) m.set(k, t) }
  return [...c].map(([k, { x, v }]) => [v, m.get(k) || { ...x, s: [], i: {}, f: null }]).filter(x => pasa(x[1])).sort((a, b) => b[0] - a[0] || cuanto(b[1]) - cuanto(a[1])).map(x => x[1]);
}
const filaF = (t, i) => fila(t, i + 1, dia(t) && dias(t.f) <= 7 && dias(t.f) >= 0 ? '<mark>Esta semana</mark> ' : '');
const vacio = m => `<p class="vacio">${m}</p>`;
// Las listas van enteras, del puesto 1 al último: al llegar abajo se agregan más renglones.
let cola = null;
// Ventana de la PC con los botones de Windows adentro de la app.
let oscuroPC = null; { const w = navigator.windowControlsOverlay, f = () => document.body.classList.toggle('ventana', !!w?.visible); f(); w?.addEventListener('geometrychange', f); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (D) pintar() }) }
let masAcc = ''; const cortar = (l, f) => { cola = { l, f }; return `<div class="accs">${eligiendo ? '' : '<p class="elg"><button class="bt" data-x="elegir">Elegir canciones</button></p>'}${masAcc}${propia && typeof Tono === 'object' && faltanMedir().length ? '<p class="movil"><button class="bt" data-x="tanda">Detectar tonalidades</button> <span class="d avt" role="status"></span></p>' : ''}</div><ol class="l">${l.slice(0, n).map(f).join('')}</ol><div id="sigue"></div><p class="fin" id="fin">${finLista()}</p>` };
const finLista = () => n >= cola.l.length ? `Fin de la lista: ${N(cola.l.length)}.` : `Del 1 al ${N(n)} de ${N(cola.l.length)}. Seguí bajando.`;
const vigia = new IntersectionObserver(x => { if (!x.some(y => y.isIntersecting) || !cola || n >= cola.l.length) return; const ol = $('sigue').previousElementSibling, d = n; n += 100; ol.insertAdjacentHTML('beforeend', cola.l.slice(d, n).map((t, i) => cola.f(t, d + i)).join('')); $('fin').textContent = finLista(); vigia.unobserve($('sigue')); vigia.observe($('sigue')) }, { rootMargin: '1200px' });
const plural = (c, u, v) => `${N(c)} ${c === 1 ? u : v}`;

/* Períodos: día, semana (lunes a domingo), mes y año */
const iso = d => d.toISOString().slice(0, 10), utc = f => new Date(f + 'T00:00:00Z'), masDias = (f, k) => { const d = utc(f); d.setUTCDate(d.getUTCDate() + k); return iso(d) };
const lunes = f => masDias(f, -((utc(f).getUTCDay() + 6) % 7));
const clavePer = (f, p) => p === 'dia' ? f : p === 'semana' ? lunes(f) : p === 'mes' ? f.slice(0, 7) : f.slice(0, 4);
function titPer(k, p) {
  const x = f => { const [, m, d] = f.split('-'); return +d + ' de ' + MES[m - 1] };
  if (p === 'dia') { const s = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][utc(k).getUTCDay()]; return `${s} ${x(k)} de ${k.slice(0, 4)}` }
  if (p === 'semana') return `Semana del ${x(k)} al ${x(masDias(k, 6))} de ${masDias(k, 6).slice(0, 4)}`;
  if (p === 'mes') return MES[k.slice(5) - 1].replace(/^./, c => c.toUpperCase()) + ' de ' + k.slice(0, 4);
  return 'Año ' + k;
}
function novedades(T) {
  const p = E.pd, F = p === 'todas' ? [] : T.filter(t => t.f && t.f <= D.dia && !t.fa && !dudosa(t) && (dia(t) || p === 'anio')), hoy = p === 'todas' ? '' : clavePer(D.dia, p);
  const per = [...new Set(F.map(t => clavePer(t.f, p)))].sort();
  const hay = q => q === 'todas' ? T.filter(t => t.f && t.f <= D.dia).length : T.filter(t => t.f && !t.fa && !dudosa(t) && t.f <= D.dia && (dia(t) || q === 'anio') && clavePer(t.f, q) === clavePer(D.dia, q)).length;
  let k = ancla && per.includes(ancla) ? ancla : per.at(-1);
  const i = per.indexOf(k), l = masAMenos(F.filter(t => clavePer(t.f, p) === k));
  let h = '';
  if (Array.isArray(D.destacados) && D.destacados.length) h += `<div class="aviso"><b>Lo destacado del ${fechaCorta(D.dia).join(' ')}</b><ul>${D.destacados.map(x => '<li>· ' + esc(x) + '</li>').join('')}</ul></div>`;
  const nz = nuevos.filter(pasa);
  if (nz.length) h += `<div class="aviso"><b>${plural(nz.length, 'lanzamiento nuevo', 'lanzamientos nuevos')}</b> desde tu última visita: ${nz.slice(0, 4).map(t => esc(t.t) + ' (' + esc(t.a.split(/,|&/)[0].trim()) + ')').join(', ')}${nz.length > 4 ? ' y más' : ''}.</div>`;
  h += `<div class="seg" role="group" aria-label="Período">${[['dia', 'Hoy'], ['semana', 'Esta semana'], ['mes', 'Este mes'], ['anio', 'Este año'], ['todas', 'Todas']].map(([q, x]) => `<button data-pd="${q}" aria-pressed="${q === p}">${x}: ${N(hay(q))}</button>`).join('')}</div>`;
  if (p === 'todas') {
    const l = masAMenos(T.filter(t => t.f && t.f <= D.dia), t => enTotal(t) + vistasYT(t));
    return h + `<h2>Todas, de la más escuchada a la menos</h2><p class="nota">Los lanzamientos de todos los años juntos, por reproducciones en total de Spotify y YouTube.${completo ? '' : ' Cargando el resto del catálogo…'}</p>` + (l.length ? cortar(l, filaF) : vacio('Nada con estos filtros.'));
  }
  if (!k) return h + vacio('No hay lanzamientos guardados para estos filtros. Si elegiste un género, los busco en internet y aparecen acá.');
  if (k !== hoy && i === per.length - 1) h += `<p class="nota">${{ dia: 'Hoy todavía no hay lanzamientos registrados', semana: 'Esta semana todavía no hay lanzamientos registrados', mes: 'Este mes todavía no hay lanzamientos', anio: 'Este año todavía no hay lanzamientos' }[p]} con estos filtros. Estos son los últimos.</p>`;
  h += `<div class="paso"><button data-ir="${per[i - 1] ?? ''}" ${i <= 0 ? 'disabled' : ''} aria-label="Anterior">‹</button><h2>${titPer(k, p)}</h2><button data-ir="${per[i + 1] ?? ''}" ${i >= per.length - 1 ? 'disabled' : ''} aria-label="Siguiente">›</button></div>`;
  const sd = l.filter(t => !dia(t)).length;
  return h + `<p class="nota">${plural(l.length, 'lanzamiento', 'lanzamientos')}${sd ? `; de ${N(sd)} se sabe el año, no el día` : ''}, de más a menos reproducido.</p>` + cortar(l, filaF);
}

/* Que nunca parezca que faltan canciones: si la sección o un filtro esconde parte, se dice cuántas hay y se ven con un toque. */
const filtrosPuestos = () => [E.an && (E.an === 'antes' ? 'años anteriores' : (E.me ? MES[E.me - 1] + ' de ' : '') + E.an), E.est && E.est + '★ o más', E.inte && 'intensidad ' + E.inte, tonoF && 'se mezcla con ' + tonoF, E.oc && 'ocultar escuchadas', $('q').value.trim() && E.gen.length && E.gen.join(', ')].filter(Boolean);
function quitarFiltros() { E.an = E.me = E.est = E.inte = ''; E.oc = false; $('oc').checked = false; tonoF = ''; $('ton').value = ''; if ($('q').value.trim()) E.gen = [] }
function avisoOcultas(v, ve) {
  const q = loEscrito(), F = filtrosPuestos(); if (!completo || (!q && !E.gen.length) || (v === 'canciones' && !F.length) || (v !== 'canciones' && q)) return '';
  const tot = D.temas.filter(t => q ? puntosQ(t, q) > 0 : !t.nav && esGen(t, E.gen)).length, que = q ? `“${esc(qCorregida || $('q').value.trim())}”` : esc(E.gen.join(', ')); if (tot <= ve) return '';
  return v === 'canciones' ? `<div class="aviso ocu"><p>Ves <b>${N(ve)}</b> de <b>${N(tot)}</b> de ${que}, por estos filtros: ${esc(F.join(', '))}.</p><button class="bt p" data-x="vertodas">Ver las ${N(tot)}</button></div>`
    : `<div class="aviso ocu"><p>${{ novedades: 'Acá ves solo los lanzamientos del período elegido.', ranking: 'Acá ves solo lo que está hoy en los rankings.', vuelven: 'Acá ves solo clásicos que suenan hoy.' }[v]} En el catálogo hay <b>${N(tot)}</b> de ${que}.</p><button class="bt p" data-x="vertodas">Ver las ${N(tot)}</button></div>`;
}

/* DJ */
const TIPOS = ['Remix', 'Extended', 'Mashup', 'Enganchado', 'Otra versión'];
function armar() {
  const deV = E.conV ? DJ.filter(t => t.b && t.y !== 'Enganchado' && (!E.gen.length || E.gen.includes(t.g) || (t.g === 'Cachengue' && E.gen.includes('RKT y turreo')))) : [];
  const deT = D.temas.filter(t => t.b && t.tipo !== 'disco' && !t.nav && (!E.gen.length || E.gen.includes(t.g)));
  const total = +E.cant, usados = new Set(), porA = {}, sal = [];
  const mitad = l => { if (E.mom === 'toda' || l.length < 4) return l; const o = [...l].sort((a, b) => bpm(a) - bpm(b)), m = o.length >> 1; return E.mom === 'previa' ? o.slice(0, m) : o.slice(m) };
  const sumar = (l, max) => { for (const t of l) { if (sal.length >= max) return; const k = plano(t.t).split(/ - |\(/)[0].trim(), a = plano(t.a.split(/,|&/)[0]); if (usados.has(k) || (porA[a] || 0) >= 2) continue; usados.add(k); porA[a] = (porA[a] || 0) + 1; sal.push(t) } };
  const mez = (l, f) => l.map(t => [f(t) * (.6 + Math.random() * .8), t]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const gana = t => peso(t) + 4 + (empuje(t) > 1 ? 12 : E.z === 'pais' && !fuera && E.pais === 'AR' && t.na ? 4 : 0);
  sumar(mez(mitad(deT), gana), deV.length ? Math.ceil(total * .65) : total);
  sumar(mez(mitad(deV), () => 1), total); sumar(mez(mitad(deT), gana), total);
  return sal.sort((a, b) => bpm(a) - bpm(b)).map(item);
}
const item = t => ({ k: cl(t), t: t.t, a: t.a, b: bpm(t) || null, u: t.u, g: t.g, sp: idSp(t), f: t.f?.slice(0, 4), q: conQ(t).q, n: intensidad(t)?.n, p: popularidad(t) || undefined, yt: t.yt, d: t.tipo === 'disco' ? 1 : undefined });
let subDJ = 'listas', serv = '', borraL = '', destino = '';
// Portada propia: se dibuja con los colores de las tonalidades de la lista. Si la persona sube una foto, va esa.
const autoT = new Map();
function tapaAuto(n, l, px = 300) {
  const cs = l.map(x => conQ(x).q?.[0]).filter(Boolean), k = [n, px, cs.slice(0, 12).join()].join('|'); if (autoT.has(k)) return autoT.get(k);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = px; let h = 0; for (const x of n) h = (h * 31 + x.codePointAt(0)) >>> 0;
  const col = i => Rueda.color(cs.length ? cs[(i * 5) % cs.length] : Rueda.TODAS[(h + i * 7) % 24]); g.fillStyle = '#12141b'; g.fillRect(0, 0, px, px);
  for (let i = 0; i < 5; i++) { g.strokeStyle = col(i); g.lineWidth = px * .062; g.beginPath(); const a = (h % 360 + i * 67) * Math.PI / 180; g.arc(px * .78, px * .2, px * (.2 + i * .115), a, a + 3.4 + (h >> i) % 3 * .7); g.stroke() }
  g.fillStyle = '#eef0f7'; g.textBaseline = 'bottom'; let z = px * .13; const partir = () => { g.font = `600 ${z}px -apple-system, BlinkMacSystemFont, Inter, sans-serif`; const o = []; let r = ''; for (const w of n.split(' ')) { const t = r ? r + ' ' + w : w; if (g.measureText(t).width > px * .86 && r) { o.push(r); r = w } else r = t } o.push(r); return o };
  let L = partir(); while ((L.length > 3 || L.some(x => g.measureText(x).width > px * .86)) && z > px * .05) { z *= .9; L = partir() }
  const alto = z * 1.12 * L.length, gr = g.createLinearGradient(0, px - alto - px * .22, 0, px); gr.addColorStop(0, '#12141b00'); gr.addColorStop(.45, '#12141bee'); gr.addColorStop(1, '#12141b'); g.fillStyle = gr; g.fillRect(0, px - alto - px * .22, px, px); g.fillStyle = '#eef0f7'; L.forEach((x, i) => g.fillText(x, px * .07, px * .94 - (L.length - 1 - i) * z * 1.12));
  const u = c.toDataURL('image/jpeg', .86); if (autoT.size > 80) autoT.clear(); autoT.set(k, u); return u;
}
document.fonts?.load('600 20px Inter').then(() => { autoT.clear(); if (D && vista() === 'dj') pintar() }).catch(() => {});
const tapaDe = (n, px) => tapas[n] || tapaAuto(n, guardadas[n] || [], px);
async function leerFoto(f) {
  if (!f || !/^image\//.test(f.type) || f.size > 3e7) throw 0; const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), m = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 500;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 500, 500); g.drawImage(b, (b.width - m) / 2, (b.height - m) / 2, m, m, 0, 0, 500, 500); b.close(); let q = .85, u; do { u = c.toDataURL('image/jpeg', q); q -= .1 } while (u.length > 65000 && q > .15); if (u.length > 69000) throw 0; return u;
}
/* A dónde se puede pasar una lista. TuneMyMusic recibe el texto y crea la playlist en cualquiera de estos. */
const DEST = { sp: ['Spotify', 'spotify'], ym: ['YouTube Music', 'youtube-music'], yt: ['YouTube', 'youtube'], am: ['Apple Music', 'apple-music'], dz: ['Deezer', 'deezer'], td: ['TIDAL', 'tidal'], az: ['Amazon Music', 'amazon-music'] };
let porCl = null; const conIds = x => { if (x.sp && x.yt) return x; if (!porCl || porCl.n !== D.temas.length) { porCl = new Map(); for (const t of D.temas) if (t.sp || t.yt) porCl.set(cl(t), t); porCl.n = D.temas.length } const t = porCl.get(x.k); return t ? { ...x, sp: x.sp || t.sp, yt: x.yt || t.yt } : x };
const nomG = g => E.act + (g ? ' · ' + g : '');
function pasarA() {
  if (!mia.length) return ''; if (!paraPasar().length) return '<section class="arm"><h2>Pasar esta lista a…</h2><p class="nota">No hay ningún tema marcado. Marcá los que quieras pasar.</p></section>';
  const gs = dividir(paraPasar(), E.div).map(([g, l]) => [g, l.filter(x => !x.d).map(conIds)]), [nom, slug] = DEST[serv] || [];
  const tmm = gs.map(([g, l], i) => `<li><a class="bt" data-copia="${i}" href="https://www.tunemymusic.com/transfer/freetext-to-${slug}" target="_blank" rel="noopener">Copiar y abrir</a><span><b>${esc(nomG(g))}</b><br>${plural(l.length, 'tema', 'temas')}</span></li>`).join('');
  const otro = `<ol class="pasos"><li>Tocá “Copiar y abrir”: copio los temas y se abre TuneMyMusic.</li><li>Pegá la lista ahí y entrá con tu cuenta de ${nom}.</li><li>Ponele el nombre, y listo: aparece en tu ${nom}.</li></ol><ul class="gr">${tmm}</ul><p class="nota">TuneMyMusic es de otra empresa. Su versión gratis puede tener un límite de temas.</p>`;
  let como = '';
  if (serv === 'sp' && !propia) como = `<p class="nota">La creo directo en tu Spotify, con ${E.div ? 'una playlist por grupo' : 'este nombre'}.</p><button class="bt p" data-x="spotify" ${creando ? 'disabled' : ''}>${creando ? 'Creando…' : E.div ? `Crear ${gs.length} playlists` : 'Crear la playlist'}</button>`;
  else if (serv === 'sp' && PC) { const faltan = gs.reduce((s, [, l]) => s + l.filter(x => !idSp(x)).length, 0); como = `<ol class="pasos"><li>Tocá “Copiar” y abrí Spotify en la computadora.</li><li>Creá una playlist nueva, ponele el nombre y la portada.</li><li>Con la playlist abierta, hacé clic en un espacio vacío y apretá <b>Ctrl + V</b>.</li></ol><ul class="gr">${gs.map(([g, l], i) => { const n = l.filter(idSp).length; return `<li><button class="bt p" data-uri="${i}" ${n ? '' : 'disabled'}>Copiar</button><span><b>${esc(nomG(g))}</b><br>${n} de ${plural(l.length, 'tema', 'temas')}</span></li>` }).join('')}</ul>${faltan ? `<p class="nota">De ${plural(faltan, 'tema', 'temas')} no tengo el enlace de Spotify: con el otro camino van todos.</p>` : ''}<details class="ver"><summary>¿Tu Spotify no deja pegar? Hacelo con TuneMyMusic</summary>${otro}</details>`; }
  else if (serv === 'yt' || serv === 'ym') { const v = gs.flatMap(([g, l]) => { const y = [...new Set(l.map(x => x.yt).filter(Boolean))], o = []; for (let i = 0; i < y.length; i += 50) o.push([nomG(g) + (y.length > 50 ? ` (${i / 50 + 1})` : ''), y.slice(i, i + 50)]); return o }), tot = paraPasar().filter(x => !x.d).length, con = v.reduce((s, x) => s + x[1].length, 0);
    como = `${con && serv === 'yt' ? `<p class="nota">Se abre como lista en YouTube y la guardás con “Guardar”. Tengo el video de ${con} de ${plural(tot, 'tema', 'temas')}.</p><ul class="gr">${v.map(([n, y]) => `<li><a class="bt p" href="https://www.youtube.com/watch_videos?video_ids=${y.map(encodeURIComponent).join(',')}" target="_blank" rel="noopener">Abrir</a><span><b>${esc(n)}</b><br>${plural(y.length, 'video', 'videos')}</span></li>`).join('')}</ul><p class="nota">Para pasar todos los temas:</p>` : ''}${otro}`; }
  else if (serv) como = otro;
  return `<section class="arm"><h2>Pasar ${sinPase.size ? plural(paraPasar().length, 'tema marcado', 'temas marcados') : 'esta lista'} a…</h2><div class="serv" role="group" aria-label="Servicio">${Object.entries(DEST).map(([k, [n]]) => `<button data-serv="${k}" aria-pressed="${serv === k}">${n}</button>`).join('')}</div>
  <div class="ctl"><label>Pasarla como <select id="div">${DIV.map(([k, x]) => `<option value="${k}" ${E.div === k ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${E.div ? `<span class="d">Quedan ${plural(gs.length, 'lista', 'listas')}</span>` : ''}</div>${como}
  <div class="seg" style="margin-top:14px"><b>Archivos</b>${propia ? `<button data-x="portada">Portada (.jpg)</button><button data-x="csv">${E.div ? 'Listas (.zip)' : 'Lista (.csv)'}</button>` : ''}<button data-x="texto">Copiar como texto</button></div></section>`;
}
function misListas() {
  const op = (o, v) => o.map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${x}</option>`).join(''), K = Object.keys(guardadas), i0 = K.indexOf(E.act), min = mia.filter(x => x.b).map(x => x.b);
  return `<div class="pest" role="tablist" aria-label="Mis listas">${K.map((k, i) => `<button role="tab" data-lista="${i}" aria-selected="${i === i0}"><img src="${tapaDe(k, 120)}" alt="" width="40" height="40"><span><b>${esc(k)}</b><small>${plural(guardadas[k].length, 'tema', 'temas')}</small></span></button>`).join('')}<button data-x="nueva" class="mas1">+ Nueva</button></div>
  <section class="arm lis"><div class="cabl"><label class="tapl" title="Cambiar la foto"><img src="${tapaDe(E.act, 500)}" alt="Portada de ${esc(E.act)}"><span>Cambiar foto</span><input type="file" id="foto" accept="image/*" aria-label="Elegir foto de portada"></label><div><input type="text" id="nom" maxlength="56" value="${esc(E.act)}" aria-label="Título de la lista"><p class="nota">${plural(mia.length, 'tema', 'temas')}${min.length ? ` · ${Math.min(...min)} a ${Math.max(...min)} BPM` : ''}</p><div class="seg">${mia.length ? '<button data-x="mezcla">Ordenar para mezclar</button><button data-x="orden">Ordenar por BPM</button>' : ''}<button data-x="duplicar">Duplicar</button>${tapas[E.act] ? '<button data-x="sinfoto">Quitar foto</button>' : ''}<button data-x="borrarl" class="peligro">${borraL === E.act ? 'Tocá otra vez para borrarla' : 'Borrar lista'}</button></div></div></div>
  <p class="nota" role="status" id="msj">${esc(msj)}</p>${plUrl ? `<p><a class="bt p" href="${esc(plUrl)}" target="_blank" rel="noopener">Abrir la playlist en Spotify</a></p>` : ''}
  ${mia.length ? `<div class="seg pase"><span>${paraPasar().length === mia.length ? 'Van todos los temas' : `Van ${N(paraPasar().length)} de ${N(mia.length)}`}</span><button data-x="pasetodo" ${sinPase.size ? '' : 'disabled'}>Marcar todo</button><button data-x="pasenada" ${paraPasar().length ? '' : 'disabled'}>Desmarcar todo</button>${sinPase.size && paraPasar().length ? '<button data-x="pasesaca">Sacar los no marcados</button>' : ''}</div><ol class="mia">${mia.map((x, i) => `<li><button class="chk" role="checkbox" data-pase="${i}" aria-checked="${!sinPase.has(x.k)}" aria-label="Pasar ${esc(x.t)}"></button><span>${i + 1}</span><span class="num">${x.b || '–'}</span>${Rueda.chica(conQ(x).q?.[0])}<span><b>${esc(x.t)}</b><br>${esc(x.a)}<span class="med mm">${estrellas(x)}</span></span><span><button data-sube="${i}" aria-label="Subir ${esc(x.t)}" ${i ? '' : 'disabled'}>↑</button><button data-saca="${i}" aria-label="Sacar ${esc(x.t)}">×</button></span></li>`).join('')}</ol>` : '<p class="vacio">Esta lista está vacía. Con esta pestaña abierta, tocá + en cualquier canción de la app y se suma acá.</p>'}</section>${pasarA()}
  <details class="arm" id="auto"><summary>Armar una lista automática</summary><p class="nota">Elegí géneros en Filtros y tu lugar, y armo una pestaña nueva de menor a mayor BPM con lo que más suena.</p><div class="ctl"><label>Momento <select id="mom">${op([['toda', 'Toda la noche'], ['previa', 'Previa, más lentos'], ['pista', 'Pista, más rápidos']], E.mom)}</select></label><label>Temas <select id="cant">${op([['15', '15'], ['25', '25'], ['40', '40']], E.cant)}</select></label><label><input type="checkbox" id="conV" ${E.conV ? 'checked' : ''}> Mezclar con remixes</label></div><button class="bt p" data-x="armar">Armar lista</button></details>${serato()}`;
}
function dj() {
  const sub = `<div class="tops"><button data-sub="listas" aria-pressed="${subDJ === 'listas'}">Mis listas</button><button data-sub="mash" aria-pressed="${subDJ === 'mash'}">Combinar</button><button data-sub="vers" aria-pressed="${subDJ === 'vers'}">Remixes</button></div>`;
  if (subDJ === 'mash') return sub + mashYHistorias();
  if (subDJ === 'listas') return sub + misListas();
  const l = DJ.filter(t => pasa(t) && (!E.tv || t.y === E.tv)).sort((a, b) => (b.rt || 0) - (a.rt || 0) || a.g.localeCompare(b.g) || bpm(a) - bpm(b));
  return `${sub}<h2>Remixes, extended y mashups</h2><p class="nota">${plural(l.length, 'versión', 'versiones')} con enlace directo a Spotify; en los otros servicios abre la búsqueda.</p>
  <div class="seg" role="group" aria-label="Tipo de versión">${[['', 'Todas'], ...TIPOS.map(x => [x, x])].map(([k, x]) => `<button data-tv="${k}" aria-pressed="${E.tv === k}">${x}</button>`).join('')}</div>`
  + (l.length ? cortar(l, (t, i) => fila({ ...t, s: [], i: {}, tipo: 'tema' }, i + 1, `<mark>${esc(t.y)}</mark> `)) : vacio('No hay versiones con estos filtros. Probá con otro género.'));
}
/* Mashups e historias: qué va encima de una canción, una mezcla que cuenta algo, y canciones que comparten una palabra. */
const mz = { modo: 'mash', base: null, pal: '', arco: 'amor', cant: 12, vuelta: 0, todas: false, por: 'todo', pase: '', armo: true };
let fichasC = null, PALA = null, pidioP = false, sugeridas = [], guardaMz = ['', null];
class Ficha {
  constructor(t) { this.x = t; this.k = cl(t); this.ti = t.t; this.ar = t.a; this.g = t.g }
  get c() { return conQ(this.x).q?.[0] || '' } get b() { return bpm(conQ(this.x)) || bpm(this.x) || 0 }
  get n() { return this._n ??= intensidad(this.x)?.n || 0 } get p() { return this._p ??= popularidad(this.x) + (suenaAca(this.x) ? 1 : 0) }
  get hl() { return !!this.x.h?.length } get h() { return this._h ??= this.hl ? this.x.h : Mezclar.deTitulo(this.x.t) } get w() { return PALA?.[this.x.id] }
}
const fichas = () => fichasC ??= [...D.temas, ...DJ].filter(t => t.tipo !== 'disco' && !t.nav && t.y !== 'Enganchado').map(t => new Ficha(t));
// Los filtros de arriba valen para las canciones que se proponen, no para la que elegiste.
const candidatas = () => fichas().filter(f => pasaBase(f.x) && pasaMedidas(f.x));
function traerPalabras() { if (pidioP) return; pidioP = true; bajar('data/palabras.json').then(x => { if (!x || typeof x !== 'object') return; PALA = Object.fromEntries(Object.entries(x).filter(([k, v]) => k !== '__proto__' && Array.isArray(v) && v.every(w => typeof w === 'string' && w.length < 30))); guardaMz = ['', null]; if (vista() === 'dj' && subDJ === 'mash') pintar() }).catch(() => {}) }
function sugerir(x) {
  const q = leerQ(x); if (!x.trim()) return []; const ya = new Set();
  const de = q => { const l = []; for (const f of fichas()) { const p = puntosQ(f.x, q); if (p > 0) l.push([p + 45 * Math.min(1, Math.log10(1 + Math.max(enTotal(f.x), vistasYT(f.x))) / 9.5) + (f.c && f.b ? 8 : 0), f]) } return l };
  let l = de(q); if (!l.length && q.pal.length) { corrige ||= Mezclar.corrector(D.temas.map(textoDe)); l = de({ ...q, pal: q.pal.map(corrige), resto: q.resto.map(corrige) }) }
  return l.sort((a, b) => b[0] - a[0]).map(x => x[1]).filter(f => { const k = Mezclar.nucleo(f.ti) + '|' + nomArt(f.ar.split(/,|&/)[0]); return !ya.has(k) && ya.add(k) }).slice(0, 7);
}
/* Leer letras: una por vez y con pausa, como pide LRCLIB. Nada de la letra se guarda: al cerrar la app se pierde. */
const letras = new Map(); let LEE = null, frenado = 0; const pausaL = ms => new Promise(r => setTimeout(r, ms));
async function letraDe(t) {
  const k = cl(t); if (letras.has(k)) return letras.get(k);
  const ar = t.a.split(/,|&| x | feat/i)[0].trim(), u = 'https://lrclib.net/api/search?' + new URLSearchParams({ track_name: t.t.replace(/\s*[([].*$/, '').slice(0, 100) || t.t, artist_name: ar.slice(0, 80) });
  for (let i = 0; ; i++) {
    let r; try { r = await fetch(u, { headers: { 'Lrclib-Client': 'RadarMusical (https://github.com/RICCHARD455/radar-musical)' } }) } catch { r = await fetch(u) }
    if ((r.status === 429 || r.status === 503) && i < 3) { const s = Math.min(90, +r.headers.get('Retry-After') || 10); frenado = s; avanceL(); await pausaL(s * 1300); frenado = 0; continue }
    if (!r.ok) throw new Error('red');
    const x = await r.json(), l = (Array.isArray(x) ? x : []).filter(y => (y.plainLyrics || y.syncedLyrics) && nomArt(String(y.artistName || '')).includes(nomArt(ar))).sort((a, b) => (Mezclar.nucleo(b.trackName) === Mezclar.nucleo(t.t)) - (Mezclar.nucleo(a.trackName) === Mezclar.nucleo(t.t)) || !!b.syncedLyrics - !!a.syncedLyrics)[0], L = l ? Mezclar.lineas(l) : null;
    letras.set(k, L); return L;
  }
}
const claveL = () => mz.base ? JSON.stringify([cl(mz.base), mz.armo, E.gen, E.inte, E.est, E.oc, tonoF]) : '';
const textoL = () => !LEE ? '' : frenado ? `El sitio de letras pidió esperar ${frenado} segundos. Sigo solo.` : LEE.corre ? `Leyendo letras: ${LEE.i} de ${LEE.hasta}…` : '';
const avanceL = () => { if ($('avl')) $('avl').textContent = textoL() };
const minuto = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
async function leerLetras() {
  const k = claveL(), b = new Ficha(mz.base); if (LEE?.corre) return;
  if (LEE?.k !== k) {
    // Primero las que mejor combinan y son del mismo mundo que tu canción: ahí es donde se repiten frases.
    const l = [];
    for (const f of candidatas()) { if (f.k === b.k || f.x.y || Mezclar.nucleo(f.ti) === Mezclar.nucleo(b.ti)) continue; const j = Mezclar.llevarse(b, f); if (mz.armo && !j.ok) continue; l.push({ f, por: j.por, p: j.p + (f.p || 0) * 6 + Mezclar.afin(b, f) * 2.4 + (b.h.some(h => f.h.includes(h)) ? 12 : 0) }) }
    const ya = new Set(); LEE = { k, i: 0, hasta: 0, sal: [], sin: 0, cand: l.sort((a, b) => b.p - a.p).filter(({ f }) => { const c = Mezclar.nucleo(f.ti) + '|' + nomArt(f.ar.split(/,|&/)[0]); return !ya.has(c) && ya.add(c) }).slice(0, 400) };
  }
  const yo = LEE; yo.corre = true; yo.mal = ''; yo.hasta = Math.min(yo.cand.length, yo.i + 40); pintar();
  const sigue = () => LEE === yo && yo.corre && vista() === 'dj' && subDJ === 'mash' && claveL() === k;
  try {
    const A = await letraDe(mz.base); yo.base = A ? 'si' : 'no'; let v = Date.now();
    while (A && yo.i < yo.hasta && sigue()) {
      const c = yo.cand[yo.i], nueva = !letras.has(c.f.k), B = await letraDe(c.f.x); if (!sigue()) break; yo.i++; if (!B) yo.sin++;
      const F = B ? Mezclar.frases(A, B) : []; if (F.length) yo.sal.push({ t0: c.f.x, F, p: F[0].p * 2 + c.p / 3, por: c.por });
      avanceL(); if (F.length && Date.now() - v > 2500) { v = Date.now(); pintar() } if (nueva) await pausaL(450);
    }
  } catch { yo.mal = 'No pude leer las letras ahora. Revisá la conexión y probá de nuevo.' }
  yo.corre = false; if (LEE === yo && vista() === 'dj' && subDJ === 'mash') pintar();
}
// En qué minutos dice la palabra cada canción de la mezcla.
let pidiendoMin = null, faltaP = [];
async function minutosDe(P, l) {
  if (!propia || l === pidiendoMin || l.every(x => 'min' in x)) return; pidiendoMin = l; let c = 0; const W = P.split(',').map(Mezclar.pl).filter(Boolean), F = new Set(W.flatMap(w => [w, ...Mezclar.familia(w)]));
  try { for (const x of l) { if (pidiendoMin !== l || vista() !== 'dj') break; if ('min' in x) continue; const nueva = !letras.has(cl(x.t0)), L = await letraDe(x.t0); const v = (L || []).filter(y => y.s != null && y.w.some(w => F.has(w) || W.some(z => z.length > 3 && w.startsWith(z)))).map(y => minuto(y.s)); x.min = v.length ? `La dice en ${[...new Set(v)].slice(0, 5).join(', ')}` : ''; if (v.length) c++; if (nueva) await pausaL(450) } } catch {}
  if (pidiendoMin === l) { pidiendoMin = null; if (c && vista() === 'dj' && subDJ === 'mash' && mz.modo === 'pal' && !mz.todas) pintar() }
}
/* Escuchar cómo se mezclan */
let demos = [], dem = null;
function pintarDemo() {
  const d = $('demo'); d.hidden = !dem; if (!dem) return; const dos = dem.l.length === 2;
  d.innerHTML = `<div class="dt"><p><b>${dos ? `${esc(dem.l[0].t)} → ${esc(dem.l[1].t)}` : 'Tu mezcla, resumida'}</b><span id="dem1" role="status">${esc(dem.txt)}</span></p><button data-de="x" aria-label="Cerrar la demostración">×</button></div><div class="dbar"><i id="dem2"></i></div>${dos ? `<div class="seg">${Object.entries(Demo.TIPOS).map(([k, x]) => `<button data-de="${k}" aria-pressed="${dem.tipo === k}">${x[0]}</button>`).join('')}</div>` : ''}<div class="seg"><button data-de="play" ${dem.cargando ? 'disabled' : ''} aria-pressed="true">${dem.sonando ? 'Parar' : dem.cargando ? 'Preparando…' : '▶ Escuchar'}</button></div><p class="d">Usa la muestra oficial de 30 segundos de cada tema, que no siempre incluye el estribillo ni la palabra.</p>`;
}
async function demostrar(l, tipo) {
  if (!propia) { dem = { l, txt: 'Esta copia no puede bajar audio. Escuchala en la página de Radar musical o en la app.', tipo: '' }; return pintarDemo() }
  Demo.despertar(); Demo.parar(); const F = l.map(t => new Ficha(t)), auto = F.map((f, i) => i ? Mezclar.tipoPase(F[i - 1], f) : null);
  const yo = dem = { l, tipo: tipo || (l.length === 2 ? auto[1].tipo : ''), txt: 'Buscando las muestras…', cargando: true }; pintarDemo(); const di = m => { if (dem === yo) { yo.txt = m; if ($('dem1')) $('dem1').textContent = m } };
  try {
    const X = []; for (let i = 0; i < l.length; i++) { const m = await Demo.cargar({ t: l[i].t, a: l[i].a, g: l[i].g, b: F[i].b }, E.pais || 'AR'); if (dem !== yo) return; if (m) X.push({ m, t: l[i], f: F[i] }); di(`Preparando ${i + 1} de ${l.length}…`) }
    if (X.length < 2) { yo.cargando = false; yo.txt = 'No encontré la muestra de ' + (l.length === 2 ? 'una de las dos' : 'estas canciones') + '. Probá con otra.'; return pintarDemo() }
    const r = await Demo.armar(X.map((x, i) => { const p = i ? Mezclar.tipoPase(X[i - 1].f, x.f) : null; return { m: x.m, tipo: i ? (l.length === 2 && tipo) || p.tipo : '', semi: p && l.length === 2 ? p.semi : 0 } })); if (dem !== yo) return;
    yo.cargando = false; yo.sonando = true; yo.txt = 'Suena ' + X[0].t.t; pintarDemo();
    Demo.tocar(r, s => { if (dem !== yo) return; if ($('dem2')) $('dem2').style.width = Math.min(100, 100 * s / r.total) + '%'; const i = r.P.findLastIndex(p => s >= p.t), p = r.P[Math.max(0, i)], x = X[Math.max(0, i)].t.t; di(i > 0 && s < p.t + Math.max(p.cruce, 3) ? `Entra ${x}: ${Demo.TIPOS[p.tipo][1]}` : 'Suena ' + x) }, () => { if (dem === yo) { yo.sonando = false; yo.txt = 'Terminó. Tocá para escucharla otra vez.'; pintarDemo() } });
  } catch { if (dem === yo) { yo.cargando = false; yo.txt = 'No pude bajar las muestras. Revisá la conexión y probá de nuevo.'; pintarDemo() } }
}
$('demo').onclick = e => { const k = e.target.closest('button')?.dataset.de; if (!k || !dem) return; if (k === 'x') { Demo.parar(); dem = null; return pintarDemo() } if (k === 'play') { if (dem.sonando) { Demo.parar(); dem.sonando = false; dem.txt = 'Parada.'; return pintarDemo() } return demostrar(dem.l, dem.l.length === 2 ? dem.tipo : '') } demostrar(dem.l, k) };
const textoFrase = x => `“${esc(x.txt)}”${x.a != null && x.b != null ? `: salís de la tuya en <b>${minuto(x.a)}</b> y entrás a esta en <b>${minuto(x.b)}</b>` : ''}`;
const verSugeridas = () => sugeridas.length ? `<ul class="mez">${sugeridas.map((f, i) => `<li><div><b>${esc(f.ti)}</b><br>${esc(f.ar)}<br><span class="d">${[f.c, f.b ? f.b + ' BPM' : ''].filter(Boolean).join(' · ') || 'Sin medir'}</span></div><button class="bt" data-mzb="${i}" aria-label="Elegir ${esc(f.ti)}, de ${esc(f.ar)}">Elegir</button></li>`).join('')}</ul>` : $('mzq')?.value.trim() ? '<p class="nota">No la encontré. Probá con el título y el artista.</p>' : '';
const memoMz = (k, f) => { k = JSON.stringify([k, D.temas.length, E.gen, E.inte, E.est, E.oc, tonoF, E.pais, Object.keys(E.fix).length]); if (guardaMz[0] !== k) guardaMz = [k, f()]; return guardaMz[1] };
// El género de las canciones que se proponen: se puede elegir más de uno.
function generoMz() {
  const o = $('gen').innerHTML.replace(/^<option value="">.*?<\/option><option value="\*">.*?<\/option>/, '').replace(/ \([\d.]+\)<\/option>/g, '</option>'), g0 = mz.modo !== 'pal' && mz.base?.g !== 'Otros' ? mz.base?.g : '';
  return `<div class="gmz"><label for="mzgen">Género</label><select id="mzgen"><option value="">${E.gen.length ? 'Sumar otro…' : 'Todos los géneros'}</option>${g0 && !E.gen.includes(g0) ? `<option value="${esc(g0)}">El de tu canción: ${esc(g0)}</option>` : ''}${o}</select>${E.gen.map(g => `<button data-mzg="${esc(g)}" aria-label="Quitar ${esc(g)}">${esc(g)} ×</button>`).join('')}</div>`;
}
function mashYHistorias() {
  traerPalabras(); const M = [['mash', 'Con una canción'], ['hist', 'Contar una historia'], ['pal', 'Con una palabra']], t = mz.base, b = t && new Ficha(t), lista = !b || (b.c && b.b);
  const cab = `<div class="seg" role="group" aria-label="Qué buscar">${M.map(([k, x]) => `<button data-mz="${k}" aria-pressed="${mz.modo === k}">${x}</button>`).join('')}</div>${generoMz()}`;
  const elegirBase = (rot, opcional) => t ? `<section class="arm"><div class="tit"><h2>${rot}</h2><button class="lk1" data-x="mzotra">${opcional ? 'Quitarla' : 'Cambiar'}</button></div><ol class="l">${fila(t, 1)}</ol>${lista ? '' : `<p class="nota" style="margin-top:12px">${midiendo === cl(t) ? 'Escuchando la muestra…' : esc(sinTono[cl(t)] || 'A esta canción le falta la tonalidad o el BPM, y sin eso no puedo buscar qué va con ella.')}</p>${propia && typeof Tono === 'object' ? `<button class="bt p" data-x="mzmedir" ${midiendo ? 'disabled' : ''}>Medirla escuchando la muestra</button>` : '<p class="nota">Podés cargarlos a mano: tocá la rueda de la canción.</p>'}`}</section>`
    : `<section class="arm"><h2>${rot}</h2><input type="search" id="mzq" autocomplete="off" enterkeyhint="search" placeholder="Escribí el tema o el artista" aria-label="${rot}"><div id="mzs">${''}</div></section>`;
  const cargando = completo ? '' : '<p class="nota">Cargando el resto del catálogo: van a aparecer más.</p>';
  demos = []; const demo = (a, z) => { if (!a || !z || cl(a) === cl(z)) return ''; const p = Mezclar.tipoPase(new Ficha(a), new Ficha(z)); return `<br><button class="esc" data-demo="${demos.push([a, z]) - 1}" aria-label="Escuchar el pase de ${esc(a.t)} a ${esc(z.t)}">▶ Escuchar cómo se mezclan</button><br><span class="tpa">${esc(p.txt)}</span><br>` };
  const encadenada = mz.modo !== 'mash'; // en una mezcla, cada pase es con la canción de arriba
  const ver = l => cortar(l, (x, i) => fila(x.t0, i + 1, `${x.m ? `<mark>${x.m}</mark> ` : ''}${x.por.map(esc).join(' · ')}${(x.min ? `<br><span class="mnp">${esc(x.min)}</span>` : '')}${demo(encadenada ? l[i - 1]?.t0 : t, x.t0) || '<br>'}`));
  if (mz.modo === 'mash') {
    if (!t || !lista) return cab + elegirBase('¿Con qué canción?') + (t ? '' : '<p class="nota">Elegí una y te muestro cuáles van encima sin desafinar, cuánto hay que acelerarlas o frenarlas, y si hablan de lo mismo.</p>');
    const POR = [['todo', 'Todo'], ['tono', 'Tonalidad'], ['frase', 'Frases'], ['pal', 'Palabras']], elegir = `<div class="seg" role="group" aria-label="Combinar por"><b>Combinar por</b>${POR.map(([k, x]) => `<button data-mzpor="${k}" aria-pressed="${mz.por === k}">${x}</button>`).join('')}</div>`, tit = `<h2>Van con ${esc(t.t)}</h2>`, cabeza = cab + elegirBase('Tu canción') + elegir;
    const soloArmo = `<label class="armo"><input type="checkbox" id="mzarmo" ${mz.armo ? 'checked' : ''}> Solo las que también combinan en tonalidad y BPM</label>`, nadaM = vacio('Nada va con esta canción con los filtros de arriba. Probá sacando alguno.');
    if (mz.por === 'tono') {
      const l = memoMz(['t', b.k, b.c, b.b, mz.pase], () => Mezclar.porTono(b, candidatas(), { tipo: mz.pase }).map(x => ({ t0: x.f.x, m: Mezclar.PASES[x.tipo], por: x.por })));
      return cabeza + `<div class="seg" role="group" aria-label="Tipo de pase">${[['', 'Todos los pases'], ...Object.entries(Mezclar.PASES)].map(([k, x]) => `<button data-mzpase="${k}" aria-pressed="${mz.pase === k}">${x}</button>`).join('')}</div>${tit}<p class="nota">${{ '': 'Tu canción está en ' + b.c + '. Mezcla larga: podés superponerlas. Golpe de energía: sube de golpe, para levantar la pista.', larga: 'Podés tener las dos sonando juntas sin que desafinen.', animo: 'Mismo tono con otro color: sirve para girar la noche sin que se note el corte.', golpe: 'Suben uno o dos semitonos. No las superpongas: cortá justo antes del estribillo y entrá con esta.' }[mz.pase]}</p>${cargando}` + (l.length ? ver(l) : nadaM);
    }
    if (mz.por === 'pal') {
      const l = memoMz(['c', b.k, b.c, b.b, mz.armo, !!PALA], () => Mezclar.porClave(b, candidatas(), { armonica: mz.armo }).map(x => ({ t0: x.f.x, m: esc(x.claves.join(', ')), por: x.por })));
      return cabeza + soloArmo + tit + `<p class="nota">Comparten una palabra importante, o una que quiere decir lo mismo en otro idioma. Miro los títulos y las palabras que más se repiten en las letras que ya leyó el motor.</p>${cargando}` + (l.length ? ver(l) : vacio(mz.armo ? 'Ninguna comparte una palabra y además combina. Probá apagando el interruptor de arriba.' : 'No encontré palabras en común. Probá con “Frases”, que lee la letra entera.'));
    }
    if (mz.por === 'frase') {
      if (!propia) return cabeza + '<p class="vacio">Para comparar las letras hace falta internet, y esta copia no puede salir. Usá esto en <a href="https://ricchard455.github.io/radar-musical/#dj" target="_blank" rel="noopener">la página de Radar musical</a> o en la app.</p>';
      const L = LEE?.k === claveL() ? LEE : null, l = L ? [...L.sal].sort((x, y) => y.p - x.p) : [], quedan = L ? L.cand.length - L.i : 1;
      const bot = L?.corre ? '<button class="bt" data-x="mzparar">Parar</button>' : L?.base === 'no' ? '' : quedan ? `<button class="bt p" data-x="mzleer">${!L ? 'Buscar frases en común' : L.i ? 'Leer 40 más' : 'Probar de nuevo'}</button>` : '';
      return cabeza + soloArmo + tit + `<p class="nota">Leo la letra de tu canción y la de las que mejor van con ella, y busco frases que cantan las dos. Te digo en qué minuto, para cortar ahí y que la frase la termine la otra. Tarda cerca de un minuto cada 40 canciones.</p>${cargando}<div class="seg">${bot}<span class="nota" id="avl" role="status" style="margin:0">${textoL()}</span></div>${L?.mal ? `<p class="nota">${L.mal}</p>` : ''}`
        + (L?.base === 'no' ? vacio('No encontré la letra de esta canción. Probá con “Palabras” o con otra versión del tema.') : l.length ? `<p class="nota">${plural(l.length, 'canción comparte', 'canciones comparten')} una frase, de ${N(L.i)} leídas${L.sin ? ` (${N(L.sin)} sin letra)` : ''}. El minuto es el de la versión original: en un remix cambia.</p>` + cortar(l, (x, i) => fila(x.t0, i + 1, `<span class="fra">${x.F.map(textoFrase).join('<br>')}</span><br>${x.por.map(esc).join(' · ')}${demo(t, x.t0)}`)) : L && !L.corre && L.i ? vacio('Todavía ninguna comparte una frase. Leé más, o apagá el interruptor de tonalidad.') : '');
    }
    const l = memoMz(['m', b.k, b.c, b.b], () => Mezclar.mashups(b, candidatas(), { max: 150 }).map(x => ({ t0: x.f.x, m: x.p + ' %', por: x.por }))), nu = Mezclar.nucleo(t.t);
    const hechos = nu.length > 3 ? DJ.filter(x => x.y === 'Mashup' && (' ' + Mezclar.pl(x.t) + ' ').includes(` ${nu} `)) : [];
    return cabeza + (hechos.length ? `<h2>Mashups que ya existen</h2><ol class="l">${hechos.map((x, i) => fila(x, i + 1)).join('')}</ol>` : '')
      + `<h2>Van con ${esc(t.t)}</h2><p class="nota">El porcentaje junta tonalidad, tempo, intensidad, de qué hablan y popularidad. No sé cuál tiene partes sin voz: eso escuchalo antes de mezclar.</p>${cargando}` + (l.length ? ver(l) : vacio('Nada va con esta canción con los filtros de arriba. Probá sacando alguno.'));
  }
  if (mz.modo === 'hist') {
    const igual = mz.arco === 'igual', h = igual ? b?.h[0] : mz.arco;
    const f = `<section class="arm"><div class="ctl"><label>Historia <select id="mzarco">${t ? `<option value="igual" ${igual ? 'selected' : ''}>Igual a la de mi canción</option>` : ''}<optgroup label="Con principio y final">${op(Object.entries(Mezclar.ARCOS).map(([k, v]) => [k, v[0]]), mz.arco)}</optgroup><optgroup label="Todas hablan de lo mismo">${op(Mezclar.TEMAS.map(k => [k, k]), mz.arco)}</optgroup></select></label><label>Canciones <select id="mzcant">${op([['8', '8'], ['12', '12'], ['18', '18'], ['25', '25'], ['40', '40']], String(mz.cant))}</select></label></div>${Mezclar.ARCOS[mz.arco] ? `<p class="nota" style="margin:6px 0 0">${Mezclar.ARCOS[mz.arco][1].map(x => x[0]).join(' → ')}</p>` : ''}</section>`;
    if (t && !lista) return cab + f + elegirBase('Arrancar con', true);
    if (igual && !h) return cab + f + elegirBase('Arrancar con', true) + vacio('No sé de qué habla tu canción. Elegí una historia de la lista.');
    const l = memoMz(['h', h, mz.cant, mz.vuelta, b?.k, completo], () => Mezclar.historia(candidatas(), { arco: h, cuantas: mz.cant, base: b }).map(x => ({ t0: x.f.x, m: x.esc, por: x.por, suave: x.suave }))), br = l.filter(x => !x.suave).length;
    return cab + f + elegirBase(t ? 'Arranca con' : 'Arrancar con (opcional)', true) + `<h2>${esc(igual ? 'Todas hablan de ' + h.toLowerCase() : Mezclar.ARCOS[h]?.[0] || 'Todas hablan de ' + h.toLowerCase())}</h2><p class="nota">En orden para mezclar: cada una va con la anterior.${br ? ` Hay ${plural(br, 'pase brusco, marcado', 'pases bruscos, marcados')} en su renglón.` : ''} De qué habla sale de la letra y, si no la tengo, del título: puede errar.</p>${cargando}`
      + (l.length > 1 ? `<div class="seg"><button data-x="mzdemo" aria-pressed="true">▶ Escuchar la mezcla</button><button data-x="mzotravez">Armar otra</button><button data-x="mzguardar">Guardar como lista</button></div>` + ver(l) : vacio('No hay suficientes canciones con estos filtros. Probá sacando alguno.'));
  }
  const P = mz.pal, fam = P ? [...new Set(P.split(',').flatMap(x => Mezclar.familia(Mezclar.pl(x))))].slice(0, 8) : [];
  const form = `<form class="arm" id="mzf"><h2>¿Qué palabra?</h2><p class="nota" style="margin:4px 0 0">Escribila y te armo la mezcla con canciones que la dicen.</p><div class="fg"><input type="search" id="mzp" value="${esc(P)}" autocapitalize="none" autocomplete="off" enterkeyhint="go" placeholder="noche, bailar, corazón…" aria-label="Palabra clave"><button>Armar</button></div><div class="seg" style="margin:12px 0 0">${['noche', 'bailar', 'amor', 'beso', 'fuego', 'loca', 'adiós', 'verano'].map(x => `<button type="button" data-mzp="${x}" aria-pressed="${P === x}">${x}</button>`).join('')}</div></form>`;
  if (!P) return cab + form;
  const T0 = memoMz(['p', P, completo, !!PALA], () => ({ l: Mezclar.porPalabra(P, candidatas()).map(x => ({ t0: x.f.x, m: '', por: x.por })), m: new Map() })), kM = mz.cant + '|' + mz.vuelta;
  if (!T0.m.has(kM)) T0.m.set(kM, Mezclar.mezclaPalabra(P, candidatas(), { cuantas: mz.cant }).map((x, i) => ({ t0: x.f.x, m: i ? '' : 'Arranca', por: [x.donde.join(', '), ...(i ? x.por : [x.f.c + ', ' + x.f.b + ' BPM'])] })));
  const M0 = T0.m.get(kM), l = mz.todas ? T0.l : M0; if (!mz.todas) minutosDe(P, M0);
  faltaP = propia ? T0.l.map(x => x.t0).filter(t => { const f = new Ficha(t); return (!f.c || !f.b) && !sinTono[cl(t)] }).slice(0, 30) : [];
  const botM = !mz.todas && l.length < mz.cant && (faltaP.length || tanda) ? `<div class="seg">${tanda ? '<button data-x="mzpararm">Parar</button>' : `<button data-x="mzmedirp">Medir ${faltaP.length === 1 ? 'la que falta' : `${faltaP.length} más`} para la mezcla</button>`}<span class="nota avt" role="status" style="margin:0"></span></div>` : '';
  const pocas = !mz.todas && l.length > 1 && l.length < mz.cant ? `<p class="nota">Salieron ${l.length}: son las que dicen la palabra${E.gen.length ? ', son de ' + esc(E.gen.join(' o ')) : ''} y ya tienen medidos el BPM y la tonalidad. En “Todas” ves las demás.</p>` : '';
  return cab + form + `<div class="seg" role="group" aria-label="Qué ver"><button data-mzv="" aria-pressed="${!mz.todas}">La mezcla</button><button data-mzv="1" aria-pressed="${mz.todas}">Todas (${N(T0.l.length)}${T0.l.length === 300 ? ' o más' : ''})</button></div><h2>${mz.todas ? 'Canciones' : 'Mezcla'} con “${esc(P)}”</h2><p class="nota">${mz.todas ? '' : 'En orden: cada una entra después de la de arriba. '}Busco en los títulos${PALA && Object.keys(PALA).length ? ` y en ${N(Object.keys(PALA).length)} letras que ya leyó el motor` : ''}.${fam.length ? ` También cuentan: ${esc(fam.join(', '))}.` : ''}</p>${cargando}${pocas}${botM}`
    + (l.length > 1 || (mz.todas && l.length) ? `${mz.todas ? '' : `<label class="armo">Canciones <select id="mzcant">${op([['6', '6'], ['8', '8'], ['12', '12'], ['18', '18'], ['25', '25']], String(mz.cant))}</select></label><div class="seg"><button data-x="mzdemo" aria-pressed="true">▶ Escuchar la mezcla</button><button data-x="mzotravez">Armar otra</button><button data-x="mzguardar">Guardar como lista</button></div>`}` + (mz.todas ? cortar(l, (x, i) => fila(x.t0, i + 1, x.por.map(esc).join(' · ') + '<br>')) : ver(l)) : vacio(!mz.todas && T0.l.length ? `Hay ${plural(T0.l.length, 'canción', 'canciones')} con esa palabra, pero menos de dos tienen medidos el BPM y la tonalidad. Tocá “Medir” y las escucho, miralas en “Todas” o sumá otro género.` : 'No encontré canciones con esa palabra y estos filtros. Probá con otra palabra o sumá otro género.'));
}
// Encadena la lista: arranca por la más tranquila y sigue siempre con la que mejor se mezcla.
function paraMezcla(l0) {
  const sin = l0.filter(x => !x.b && !conQ(x).q?.[0]), l = l0.filter(x => !sin.includes(x)); // lo que no tiene BPM ni tonalidad va al final
  const q = l.slice().sort((a, b) => (intensidad(a)?.n || 3) - (intensidad(b)?.n || 3) || (a.b || 999) - (b.b || 999)), sal = q.splice(0, 1);
  while (q.length) {
    const a = sal.at(-1), ca = conQ(a).q?.[0], ia = intensidad(a)?.n || 3; let m = 0, mp = Infinity;
    q.forEach((b, i) => { const cb = conQ(b).q?.[0], p = (ca && cb ? tono(ca, cb) ? 0 : 4 : 2) + (a.b && b.b ? Math.min(6, saltoBpm(a.b, b.b) * 40) : 3) + Math.max(0, (intensidad(b)?.n || 3) - ia) * 1.2 + Math.max(0, ia - (intensidad(b)?.n || 3)) * .8; if (p < mp) { mp = p; m = i } });
    sal.push(...q.splice(m, 1));
  }
  return sal.concat(sin);
}
/* Una lista se puede dividir en varias, para bajarlas al streaming ya ordenadas. */
const DIV = [['', 'Una sola lista'], ['anio', 'Una por año'], ['int', 'Una por intensidad'], ['est', 'Una por estrellas'], ['cam', 'Una por tonalidad'], ['gen', 'Una por género']];
const grupoDe = (x, k) => k === 'anio' ? x.f || 'Sin año' : k === 'est' ? (p => p ? `${p} ${p === 1 ? 'estrella' : 'estrellas'}` : 'Sin dato de popularidad')(popularidad(x)) : k === 'int' ? (i => i ? `Intensidad ${i.n}` : 'Sin intensidad')(intensidad(x)) : k === 'cam' ? (c => c ? c.padStart(3, '0') : 'Sin tonalidad')(conQ(x).q?.[0]) : x.g || 'Otros';
const paraCsv = l => l.map(x => ({ ...x, cam: conQ(x).q?.[0], int: intensidad(x)?.n, pop: popularidad(x) }));
const dividir = (l, k) => { if (!k) return [['', l]]; const o = {}; for (const x of l) (o['g' + grupoDe(x, k)] ??= []).push(x); return Object.entries(o).map(([n, v]) => [n.slice(1), v]).sort((a, b) => a[0].localeCompare(b[0], 'es')) };

/* Pasar las listas a otras apps y a Serato */
let rutas = [], carpeta = '', queSerato = 'lista', faltan = [], msjS = '';
function serato() {
  if (typeof Llevar !== 'object' || !propia || !('webkitdirectory' in document.createElement('input')) || !PC) return '<p class="nota">Las carpetas para Serato se arman desde la PC, en la app de Windows o en la versión pública.</p>';
  return `<details class="arm" ${rutas.length || msjS ? 'open' : ''}><summary>Carpetas para Serato</summary><p class="nota">Busco en tu música los temas de la app y armo las carpetas con los que ya tenés. Solo se leen los nombres de los archivos, y no salen de tu PC. La app no descarga canciones.</p>
  <div class="ctl"><label>Organizar <select id="queS"><option value="lista" ${queSerato === 'lista' ? 'selected' : ''}>Mi lista, por género</option><option value="anio" ${queSerato === 'anio' ? 'selected' : ''}>Mi lista, por año</option><option value="int" ${queSerato === 'int' ? 'selected' : ''}>Mi lista, por intensidad</option><option value="est" ${queSerato === 'est' ? 'selected' : ''}>Mi lista, por estrellas</option><option value="cam" ${queSerato === 'cam' ? 'selected' : ''}>Mi lista, por tonalidad Camelot</option><option value="rank" ${queSerato === 'rank' ? 'selected' : ''}>Los rankings del lugar elegido</option></select></label></div>
  <div class="ctl"><label>1. Tu carpeta de música <input type="file" id="mus" webkitdirectory multiple></label></div>${rutas.length ? `<p class="nota">${plural(rutas.length, 'archivo leído', 'archivos leídos')} de “${esc(rutas[0].split('/')[0])}”.</p>` : ''}
  <div class="ctl"><label>2. Dónde está esa carpeta <input type="text" id="dondeS" value="${esc(carpeta)}" placeholder="C:\\Users\\Mateo\\Music" spellcheck="false" autocomplete="off"></label></div><p class="nota">En el Explorador de Windows, entrá a la carpeta, tocá la barra de dirección y copiá lo que dice.</p>
  <button class="bt p" data-x="serato">Armar carpetas</button><p class="nota" role="status">${esc(msjS)}</p>
  ${faltan.length ? `<details class="ver"><summary>Ver los ${N(faltan.length)} que no encontré en tu música</summary><button class="bt" data-x="faltan">Copiar esta lista</button><ol>${faltan.slice(0, 300).map(x => `<li>${esc(x.a)} - ${esc(x.t)}</li>`).join('')}</ol></details>` : ''}
  <details class="ver"><summary>Cómo pasarlas a Serato</summary><p class="nota">Cerrá Serato y hacé una copia de la carpeta “_Serato_”. Descomprimí el archivo y copiá lo que trae en “_Serato_\\Subcrates”: está en Música si tus temas están en el disco C, o en la raíz del disco si están en otro. Al abrir Serato aparece la carpeta “Radar”.</p></details></details>`;
}
function bajarArchivo(datos, nombre, tipo) { if (MOVIL) return MOVIL.archivo(datos, nombre, tipo).catch(() => {}); const u = URL.createObjectURL(new Blob([datos], { type: tipo })), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000) }
function armarSerato() {
  const fin = m => { msjS = m; pintar() }; faltan = [];
  if (!rutas.length) return fin('Primero elegí tu carpeta de música.');
  if (!Llevar.rutaSerato(carpeta, rutas[0])) return fin(`Escribí la ruta completa de la carpeta “${rutas[0].split('/')[0]}”, por ejemplo C:\\Users\\Mateo\\${rutas[0].split('/')[0]}.`);
  const T = D.temas.filter(t => t.tipo !== 'disco' && !t.nav), grupo = x => grupoDe(x, queSerato),
    gr = queSerato !== 'rank' ? Object.entries(mia.filter(x => !x.d).reduce((o, x) => { (o[grupo(x)] ??= []).push(x); return o }, {})).sort((a, b) => a[0].localeCompare(b[0], 'es'))
    : [['top', '1 Top general'], ['son', '2 Más sonadas'], ['bus', '3 Más buscadas'], ['ele', '4 Elegidas']].map(([k, n]) => [n, listaTop(k, T).filter(t => t.tipo !== 'disco').slice(0, 200).map(item)]);
  const todos = [...new Map(gr.flatMap(g => g[1]).map(x => [x.k, x])).values()];
  if (!todos.length) return fin(queSerato !== 'rank' ? 'Tu lista está vacía. Armala acá arriba o pasá temas desde Tops.' : 'No hay rankings de este lugar todavía.');
  const { si, no, archivos } = Llevar.juntar(todos, rutas), m = new Map(si.map(x => [x.t.k, Llevar.rutaSerato(carpeta, x.r)])); faltan = no;
  if (!si.length) return fin(`Miré ${plural(archivos, 'archivo de música', 'archivos de música')} y no encontré ninguno de estos temas.`);
  bajarArchivo(Llevar.carpetas('Radar', gr.map(([n, l]) => [n, l.map(x => m.get(x.k)).filter(Boolean)])), 'Radar para Serato.zip', 'application/zip');
  fin(`Encontré ${N(si.length)} de ${N(todos.length)} temas en tu música. Se bajó “Radar para Serato.zip”.`);
}

/* Playlist en Spotify: usa el conector de Spotify de quien abre la página. Se crea una vez por toque, sin reintentos. */
let creando = false, plUrl = '';
const avisar = m => { msj = m; if ($('msj')) $('msj').textContent = m };
const limpio = s => plano(s).replace(/\s*[([](feat|ft|con|with)\b.*$/, '').replace(/[^a-z0-9ñ]+/g, ' ').trim();
const artistas = a => a.split(/,|&/).map(limpio).filter(Boolean);
function elegir(x, l) {
  const q = limpio(x.t), A = artistas(x.a);
  const c = (l || []).filter(e => /^spotify:track:[A-Za-z0-9]{22}$/.test(e.uri) && (e.creators || []).some(y => A.includes(limpio(y.name || ''))));
  return (c.find(e => limpio(e.name || '') === q) || c.find(e => limpio(e.name || '').startsWith(q + ' ')))?.uri;
}
const ERR = { needs_reauth: 'Spotify pide que lo conectes de nuevo: hacelo en los conectores de Claude y volvé a probar.', server_not_connected: 'No encuentro tu Spotify conectado a Claude. Revisalo en los conectores de Claude.', approval_required: 'Falta tu permiso para usar Spotify desde esta página.', cancelled: 'No se dio el permiso para usar Spotify.', blocked_by_policy: 'Tu cuenta no permite usar Spotify desde esta página.' };
async function aSpotify(nombre, lista = paraPasar()) {
  const L = lista.map(x => ({ ...x })); let hecha = false;
  creando = true; plUrl = ''; msj = 'Buscando los temas en Spotify…'; pintar();
  try {
    const mcp = await claude.use('mcp');
    if (!mcp) { msj = 'Desde acá no se puede usar Spotify. Abrí Radar musical dentro de Claude con tu cuenta.'; return }
    const uri = L.map(x => { const i = x.d ? '' : idSp(x); return i ? 'spotify:track:' + i : '' });
    const f = L.map((x, i) => i).filter(i => !uri[i] && !L[i].d);
    for (let i = 0; i < f.length; i += 10) {
      const g = f.slice(i, i + 10);
      const r = await mcp.callTool('Spotify', 'query_catalog', { language: 'es-AR', limit: 5, queries: g.map(j => ({ query: L[j].t.replace(/\s*[([](feat|ft|con|with)\b.*$/i, '').slice(0, 150), creator: L[j].a.split(/,|&/)[0].trim().slice(0, 80), entity_types: ['MUSIC'] })) });
      const p = typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload;
      g.forEach((j, k) => { uri[j] = elegir(L[j], p?.results?.[k]?.entities) || '' });
      avisar(`Buscando los temas en Spotify… ${Math.min(i + 10, f.length)} de ${f.length}`);
    }
    const van = [...new Set(uri.filter(Boolean))], no = L.filter((x, i) => !uri[i]);
    if (!van.length) { msj = 'No encontré ninguno de estos temas en Spotify, así que no creé la playlist.'; return }
    avisar('Creando la playlist…');
    const c = await mcp.callTool('Spotify', 'create_playlist', { name: nombre, description: 'Armada con Radar musical' });
    hecha = true;
    const id = /(?:spotify:playlist:|open\.spotify\.com\/playlist\/)([A-Za-z0-9]{22})/.exec(JSON.stringify([c.payload, c.content]))?.[1];
    if (!id) throw 0;
    plUrl = 'https://open.spotify.com/playlist/' + id;
    for (let i = 0; i < van.length; i += 100) await mcp.callTool('Spotify', 'add_playlist_items', { playlist_uri: 'spotify:playlist:' + id, uris: van.slice(i, i + 100) });
    msj = `Playlist “${nombre}” creada con ${plural(van.length, 'tema', 'temas')}.` + (no.length ? ` No sumé ${no.length} (discos enteros o temas que no encontré): ${no.slice(0, 5).map(x => x.t).join(', ')}${no.length > 5 ? ' y más' : ''}.` : '');
  } catch (e) {
    msj = hecha ? 'La playlist se creó, pero puede que falten temas. Mirala en Spotify antes de probar de nuevo.' : ERR[e?.code] || 'Spotify no respondió bien. Fijate si la playlist aparece en tu Spotify antes de probar de nuevo.';
  } finally { creando = false; pintar() }
}

/* País y provincia */
let estPais = '', estLoc = 'Estoy buscando qué artistas son de ahí.', datosPais = null, pedidoP = 0, pedidoL = 0;
const RUTA_PC = 'https://github.com/RICCHARD455/radar-musical/releases/latest/download/Radar-musical-Windows.exe';
const ENPC = /RadarMusicalPC/.test(navigator.userAgent);
const op = (o, v) => o.map(([k, x]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
const porNombre = l => l.sort((a, b) => a[1].localeCompare(b[1], 'es')), PAISES = porNombre(Object.keys(LUGARES).map(c => [c, PAIS(c)])), provincias = () => porNombre(Object.entries(provs()));
// Al pasar por Global y volver al país, se recupera la provincia que estaba elegida.
function elegirLugar(k, v) {
  if (k === 'pais') { if (E.prov) guardar('ultima', { p: E.pais, v: E.prov }); const u = traer('ultima', null); E.pais = v; E.prov = u?.p === v && Object.hasOwn(provs(), u.v) ? u.v : ''; if (!v) guardar('sinlugar', true) }
  else { E.prov = v; if (!v) guardar('ultima', null) }
  fuera = false; zonaSegunLugar(); ancla = null; cambia(); traerLugar() }
let selDe = null;
function pintarSelector(v) {
  $('zona').hidden = v === 'lugar';
  if (selDe === null) $('hp').innerHTML = '<option value="">Global (todo el mundo)</option>' + op(PAISES, '');
  if (selDe !== E.pais) { selDe = E.pais; const V = provincias(); $('hv').innerHTML = '<option value="">Todo el país</option>' + op(V, ''); $('l-hv').hidden = !V.length }
  $('hp').value = E.pais; $('hv').value = E.prov;
  $('fuera').hidden = !E.pais; $('fuera').setAttribute('aria-pressed', fuera); $('fuera').textContent = fuera ? 'Volver a ' + (nomProv() || nomPais()) : 'Ver qué suena afuera';
}
function camposLugar() {
  const P = PAISES, V = provincias();
  return `<label for="pais">País</label><select id="pais"><option value="">Elegí tu país…</option>${op(P, E.pais)}</select>${E.pais && !V.length ? '' : `<label for="prov">Provincia, estado o región</label><select id="prov" ${E.pais ? '' : 'disabled'}><option value="">${E.pais ? 'Todo el país' : 'Primero elegí el país'}</option>${op(V, E.prov)}</select>`}`;
}
const lugar = () => `<div class="cue lug"><h2>¿Dónde vivís?</h2><p class="nota">Así te muestro lo que más se escucha en tu zona. Lo elegís vos: la app no usa tu ubicación.</p>${camposLugar()}<button class="bt p" data-x="lugar">Ver qué suena</button>${E.pais ? '' : '<button class="lk" data-x="sinlugar">Ver las tendencias globales</button>'}</div>`;
// Datos de la última versión, para comprobar que el archivo bajado es el original.
let version = null;
const HUELLA = /^sha256:([0-9a-f]{64})$/;
async function traerVersion() {
  if (version || !propia) return; version = {};
  try { const r = await fetch('https://api.github.com/repos/RICCHARD455/radar-musical/releases/latest'); if (!r.ok) throw 0; const x = await r.json(), a = x.assets.find(a => a.name === 'Radar-musical-Windows.exe'), s = HUELLA.exec(a?.digest || '')?.[1]; if (s) version = { v: String(x.tag_name).slice(0, 20), s, d: String(x.published_at).slice(0, 10) } } catch { version = null; return }
  if (vista() === 'descargar') pintar();
}
const huella = () => { traerVersion(); return version?.s ? `<details class="ver"><summary>Comprobar que el archivo es el original</summary><p class="nota">Versión ${esc(version.v)}. En la carpeta donde lo bajaste, abrí PowerShell y pegá:</p><pre class="hue">Get-FileHash .\\Radar-musical-Windows.exe</pre><p class="nota">Tiene que dar esta huella, sin importar las mayúsculas. Si no coincide, no lo abras:</p><pre class="hue">${esc(version.s)}</pre></details>` : '' };
function descargar() {
  if (!propia) return '<div class="cue"><h2>Descargar la app</h2><p>Se descarga desde la versión pública en internet.</p></div>';
  return `<div class="aju"><section><h2>Windows</h2><p class="nota">Un instalador para Windows 10 y 11 de 64 bits.</p><a class="bt p" href="${RUTA_PC}">Descargar para Windows</a><p class="nota" style="margin-top:12px">Windows puede avisar que no conoce al autor, porque el instalador todavía no tiene firma digital paga. Descargalo solo desde acá.</p>${huella()}</section>
  <section><h2>Android</h2><ol><li>Abrí esta página en Chrome.</li><li>Tocá el menú ⋮ y después “Instalar app” o “Agregar a la pantalla principal”.</li></ol>${instalar ? '<button class="bt p" data-x="instalar">Instalar ahora</button>' : ''}</section>
  <section><h2>iPhone y iPad</h2><ol><li>Abrí esta página en Safari.</li><li>Tocá Compartir y después “Agregar a inicio”.</li></ol></section>
  <section><h2>Mac y Linux</h2><p class="nota">En Chrome o Edge, abrí el menú y elegí “Instalar Radar musical”.</p></section></div>`;
}
let instalar = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (vista() === 'descargar') pintar() });
function sacarPais() { D.temas = D.temas.filter(t => !t.px); for (const t of D.temas) if (t.pm) { t.s = t.s.filter(s => !s.x); delete t.pm } llaves = null }
function ponerPais() {
  sacarPais(); const c = cc(); if (!c) return;
  if (datosPais?.c === c) {
    const m = new Map(D.temas.map(t => [t.id + (t.tipo || 'tema'), t]));
    for (const x of datosPais.l) {
      const t = m.get(x.id + 'tema'), ss = x.s.map(s => ({ ...s, x: 1 }));
      if (!t) { const y = { ...x, s: ss, i: {}, px: 1 }; D.temas.push(y); m.set(y.id + 'tema', y); continue }
      t.s = t.s.concat(ss.filter(s => !t.s.some(z => z.k === s.k))); t.pm = 1; t.cl ??= x.cl; for (const k of ['f', 'c', 'sp']) t[k] ??= x[k];
    }
  }
  if (c === 'ar') return;
  // Índice del país: el puesto en cada plataforma vale lo mismo que en el recolector, y se promedia.
  const F = new Set(); for (const t of D.temas) for (const s of t.s) if (!s.parcial && !esBusqueda(s) && s.k.endsWith('_' + c)) F.add(s.k);
  for (const t of D.temas) { let v = 0; for (const s of t.s) if (F.has(s.k)) v += Math.max(0, 100 * (1 - Math.log(s.p) / Math.log(s.tot + 1))); if (v) t.i[c] = v / F.size }
  estPais = F.size ? '' : `Todavía no tengo el ranking de ${esc(nomPais())}. Se actualiza dos veces por día; mientras tanto, elegí “Global” arriba.`;
}
async function traerLugar() {
  const yo = ++pedidoP, c = cc(); estPais = ''; datosPais = null;
  if (c && c !== 'ar') { try { const d = await bajar('data/paises/' + c + '.json'); if (yo !== pedidoP) return; datosPais = { c, l: normal(d.temas) } } catch { if (yo !== pedidoP) return } }
  ponerPais(); if (vista() !== 'lugar') pintar(); traerLocales();
}
async function traerLocales() {
  const yo = ++pedidoL, k = E.pais + '-' + E.prov; locales = new Set(); if (!E.prov) return;
  const g = traer('locales', null); if (g?.k === k && Array.isArray(g.l) && Date.now() - g.d < 30 * 864e5) { locales = new Set(g.l); return pintarLugar() }
  if (!propia || typeof Buscador !== 'object') { estLoc = E.pais === 'AR' && E.prov === 'X' ? '' : 'Acá todavía no puedo ver qué artistas son de ahí.'; return pintarLugar() }
  estLoc = 'Estoy buscando qué artistas son de ahí.';
  try { const l = [...new Set((await Buscador.locales({ pais: E.pais, prov: nomProv(), sigue: () => yo === pedidoL })).map(nomArt))].filter(x => x.length > 1); if (yo !== pedidoL) return; locales = new Set(l); estLoc = 'No encontré artistas registrados ahí.'; try { localStorage.setItem('radar-locales', JSON.stringify({ k, d: Date.now(), l })) } catch {} }
  catch (e) { if (yo !== pedidoL || e?.corte) return; estLoc = 'Ahora no pude averiguar qué artistas son de ahí.' }
  pintarLugar();
}
const pintarLugar = () => { if (E.z === 'prov' && !['cuenta', 'ajustes', 'fuentes', 'lugar', 'descargar'].includes(vista())) pintar() };

/* Avisos en el celular */
let msjA = '', yendoA = false;
const GEN_A = ['Cuarteto', 'Cumbia', 'RKT y turreo', 'Trap y rap', 'Reggaetón y urbano', 'Rock nacional', 'Folklore', 'Electrónica', 'Pop', 'Rock', 'Regional mexicano', 'Pop latino'];
function seccionAvisos() {
  const e = Avisos.estado(); if (e === 'no') return '';
  const cab = '<section id="avisos"><h2>Avisos de estrenos</h2>', no = { instalar: '<p class="nota">Para recibir avisos en el iPhone, primero instalá la app: en Safari tocá Compartir y “Agregar a inicio”. Después abrila desde ese ícono y volvé acá.</p>', incompatible: '<p class="nota">Este navegador no puede recibir avisos. Probá con Chrome en Android, o con la app agregada a inicio en el iPhone.</p>', cargando: '<p class="nota">Un momento…</p>', falta: '<p class="nota">Los avisos todavía no están disponibles.</p>', bloqueado: '<p class="nota">Bloqueaste los avisos de esta página. Permitilos en los ajustes del celular, en Notificaciones, y volvé a abrir la app.</p>' }[e];
  if (no) return cab + no + '</section>';
  const g = Avisos.gustos(), gen = g.gen || (E.gen.length ? E.gen : ['Cuarteto', 'Cumbia']), art = g.art || [], on = e === 'activo';
  return cab + `<p class="nota">${on ? 'Están activados en este celular.' : 'Te aviso en el celular cuando sale algo de lo que elijas, aunque la app esté cerrada. Entre las 9 y las 22.'}</p><div class="dos">${[...new Set([...GEN_A, ...gen])].map(x => `<label><input type="checkbox" data-ag="${esc(x)}" ${gen.includes(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</div>
  <label for="aart" style="margin-top:8px">Artistas, separados por coma</label><textarea id="aart" placeholder="La K'onga, Luck Ra, Bizarrap">${esc(art.join(', '))}</textarea>${mia.length ? '<button class="bt" data-x="aart">Sumar los de mi lista</button>' : ''}
  <label><input type="checkbox" id="acba" ${g.cba ?? (E.prov === 'X' && E.pais === 'AR') ? 'checked' : ''}> Todo lo de artistas cordobeses</label><label><input type="checkbox" id="acla" ${g.cla ? 'checked' : ''}> Clásicos que vuelven</label>
  <label>Avisarme <select id="acada"><option value="ya">Apenas aparece</option><option value="dia" ${g.cada === 'dia' ? 'selected' : ''}>Una vez por día</option></select></label>
  <button class="bt p" data-x="avisos" ${yendoA ? 'disabled' : ''}>${on ? 'Guardar cambios' : 'Activar avisos'}</button>${on ? ' <button class="bt" data-x="avisos0">Desactivar</button>' : ''}<p class="nota" role="status">${esc(msjA)}</p></section>`;
}
const leerGustos = () => ({ gen: [...document.querySelectorAll('[data-ag]:checked')].map(x => x.dataset.ag), art: $('aart').value.split(/[,\n]/), cba: $('acba').checked, cla: $('acla').checked, cada: $('acada').value });
async function activarAvisos() {
  const g = leerGustos(); if (!g.gen.length && !g.art.some(x => x.trim()) && !g.cba && !g.cla) { msjA = 'Elegí al menos un género o un artista.'; return pintar() }
  yendoA = true; try { await Avisos.activar(g); msjA = 'Listo.' } catch (e) { msjA = e?.message === 'permiso' ? 'No diste el permiso, así que no puedo avisarte.' : 'No se pudo activar. Revisá la conexión y probá de nuevo.' } yendoA = false; pintar();
}
Avisos.alCambiar(() => { if (vista() === 'ajustes') pintar() });

/* El motor: qué hizo cada agente y cuándo */
let MOT = null, pidioM = false;
const hace = f => { const m = Math.max(0, Math.round((Date.now() - Date.parse(f)) / 6e4)); return m < 2 ? 'recién' : m < 60 ? `hace ${m} min` : m < 2880 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días` };
function seccionMotor() {
  if (!MOT) { if (!pidioM) { pidioM = true; bajar('data/motor.json').then(x => { if (x?.agentes && Date.parse(x.generado)) { MOT = x; if (vista() === 'fuentes') pintar() } }).catch(() => {}) } return '' }
  return `<h2>El motor</h2><p class="nota">Varios agentes automáticos trabajan todo el día, cada uno con una tarea. Última vuelta: ${hace(MOT.generado)}.</p><div class="mot">${Object.values(MOT.agentes).map(a => `<div class="${a.ok ? '' : 'mal'}"><b>${esc(a.n)}</b><span>${esc(a.que)}</span><p>${esc(a.nota || '')}</p><small>${a.ok ? hace(a.cuando) : 'con problemas, ' + hace(a.fallo || a.cuando)}</small></div>`).join('')}</div>`;
}

/* Ajustes */
// En la app de las tiendas (carpeta movil/) la página viene adentro: su dirección para compartir es la pública.
const MOVIL = window.radarMovil, DIR = MOVIL ? MOVIL.web : /github\.io$|^localhost$/.test(location.hostname) ? location.origin + location.pathname : 'https://claude.ai/artifact/R3d827odJefRtKYCnMBPfh';
const propia = !!MOVIL || DIR.startsWith(location.origin);
let nube = 'buscando';
function pintarApps() {
  const todos = E.apps.length === COD.length, v = todos ? 'todos' : E.apps.length > 1 ? 'varias' : E.apps[0];
  $('app').innerHTML = `<option value="todos">Todos</option>${v === 'varias' ? `<option value="varias">Mis ${E.apps.length} elegidos</option>` : ''}` + COD.map(k => `<option value="${k}">${APPS[k][0]}</option>`).join('');
  $('app').value = v;
}
function qr(t) { try { const q = qrcode(0, 'M'); q.addData(t); q.make(); return `<div class="qr" role="img" aria-label="Código QR para abrir Radar musical">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div>` } catch { return '' } }
function ajustes() {
  const op = (o, v) => o.map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${x}</option>`).join('');
  const est = { si: 'Conectado: tus listas y ajustes se guardan en tu cuenta.', buscando: 'Conectando con tu cuenta…', no: 'Sin conexión con tu cuenta: por ahora se guarda solo en este dispositivo.' }[nube];
  return `<div class="aju"><section class="lug"><h2>Dónde vivís</h2>${camposLugar()}</section>${propia && !ENPC && !MOVIL ? '<section><h2>Descargar la app</h2><p class="nota">Para Windows, Android y iPhone.</p><a class="bt" href="#descargar">Ver cómo descargarla</a></section>' : ''}${propia ? `<section><h2>Mi cuenta</h2>${ses() ? `<p class="nota">Entraste como ${esc(ses().mail)}.</p><p class="est">${est}</p>` : '<p class="nota">Entrá para tener tus listas, ajustes y canciones escuchadas en la PC y en el celular.</p>'}<a class="bt" href="#cuenta">${ses() ? 'Ver mi cuenta' : 'Entrar o crear cuenta'}</a></section>` : ''}<section><h2>Servicios de música</h2><p class="nota">Elegí dónde querés escuchar. Cada canción muestra un botón por servicio.</p><label><input type="checkbox" data-sv="todos" ${E.apps.length === COD.length ? 'checked' : ''}> Todos</label><div class="dos">${COD.map(k => `<label><input type="checkbox" data-sv="${k}" ${E.apps.includes(k) ? 'checked' : ''}> ${APPS[k][0]}</label>`).join('')}</div>${PC ? `<label>Abrir Spotify en <select id="spw">${op([['app', 'La aplicación de la PC'], ['web', 'El navegador']], E.spw)}</select></label><p class="nota">La primera vez el navegador pregunta si puede abrir Spotify: marcá “Permitir siempre”.</p>` : ''}</section>
  <section><h2>${MOVIL ? 'Compartir la app' : 'Usarla en el celular'}</h2>${qr(DIR)}${propia ? '<ol><li>Apuntá la cámara del celular al código y tocá el enlace.</li><li>En iPhone, desde Safari: Compartir y Agregar a inicio.</li></ol><p class="nota">El código solo abre la página: después entrá con tu email y tu contraseña.</p>' : `<ol><li>Apuntá la cámara del celular al código y tocá el enlace.</li><li>Entrá con tu misma cuenta de Claude.</li><li>Tus listas y ajustes aparecen solos.</li></ol><p class="nota">El código solo abre la página: no contiene tu contraseña ni inicia sesión por vos.</p><p class="est">${est}</p>`}</section>
  ${seccionAvisos()}${Actualizar.propia ? `<section><h2>Actualizaciones</h2><p class="nota">Radar musical ${Actualizar.VERSION}${Actualizar.programa() ? `. Programa para Windows ${esc(Actualizar.programa())}` : ''}.</p><label><input type="checkbox" id="autoact" ${Actualizar.solo() ? 'checked' : ''}> Descargar e instalar solas</label><button class="bt" data-x="actualizar">Buscar actualizaciones</button><p class="nota" id="eact" role="status" style="margin-top:10px">${esc(Actualizar.estado())}</p></section>` : ''}<section><h2>Pantalla</h2><label>Apariencia <select id="tema">${op([['', 'Automática'], ['light', 'Clara'], ['dark', 'Oscura']], E.tema)}</select></label><label for="vid">Transparencia del vidrio</label><input type="range" id="vid" min="40" max="100" step="2" value="${E.vid}"><div class="lado2"><span>Transparente</span><span>Opaco</span></div><label>Empezar en <select id="ini">${op([['novedades', 'Novedades'], ['canciones', 'Canciones'], ['ranking', 'Tops'], ['vuelven', 'Vuelven'], ['dj', 'DJ']], E.ini)}</select></label></section>
  <section><h2>Mis datos</h2><p class="nota">${plural(Object.keys(guardadas).length, 'lista guardada', 'listas guardadas')}, ${plural(mia.length, 'tema', 'temas')} en la lista abierta y ${plural(oidas.size, 'canción escuchada', 'canciones escuchadas')}.</p>${propia ? '<label for="cod">Pasar mis datos a otro dispositivo</label><textarea id="cod" placeholder="Pegá acá lo que copiaste en el otro dispositivo"></textarea><div class="seg"><button data-x="exportar">Copiar mis datos</button><button data-x="importar">Cargar lo pegado</button></div>' : ''}<div class="seg"><button data-x="oidas0">${borrar ? 'Tocá otra vez para confirmar' : 'Desmarcar todas las escuchadas'}</button></div><p class="nota" role="status" id="msj">${esc(msj)}</p></section></div>`;
}
const hayCuenta = propia && typeof Cuenta === 'object', ses = () => hayCuenta ? Cuenta.sesion() : null;
let matar = false, modo = 'entrar', aviso = '', correo = '', permiso = '', ocupado = false, forzar = false;
function cuenta() {
  if (!hayCuenta) return '<div class="cue"><h2>Cuenta</h2><p>Acá ya entrás con tu cuenta de Claude.</p></div>';
  const st = `<p role="status" id="cmsj">${esc(aviso)}</p>`, s = ses();
  if (s && modo !== 'nueva') return `<div class="cue"><h2>Mi cuenta</h2><p>Entraste como <b>${esc(s.mail)}</b>.</p><p class="est">${{ si: 'Tus listas, ajustes y canciones escuchadas están guardados.', buscando: 'Conectando…', no: 'Sin conexión: lo que cambies se guarda acá y sube cuando vuelva.' }[nube]}</p><button class="bt" data-c="salir">${forzar ? 'Salir igual y perder esos cambios' : 'Cerrar sesión'}</button><p class="nota" style="margin-top:12px">Al salir, tus listas se borran de este dispositivo y quedan en tu cuenta.</p>${st}<details class="ver" style="margin-top:12px"><summary>Seguridad y privacidad</summary><p class="nota">Guardamos tu email, tus listas, tus ajustes (con el país y la provincia que elegiste) y las canciones que marcaste. Nada más. <a href="https://ricchard455.github.io/radar-musical/privacidad.html" target="_blank" rel="noopener">Política de privacidad</a></p><button class="bt" data-c="todas">Cerrar sesión en todos los dispositivos</button><button class="bt peligro" data-c="borrar">${matar ? 'Tocá otra vez: borra todo para siempre' : 'Borrar mi cuenta y mis datos'}</button></details></div>`;
  const [t, b] = { entrar: ['Entrar', 'Entrar'], crear: ['Crear cuenta', 'Crear cuenta'], olvido: ['Recuperar contraseña', 'Mandarme el enlace'], nueva: ['Contraseña nueva', 'Guardar contraseña'] }[modo], alta = modo === 'crear' || modo === 'nueva';
  return `<form class="cue" id="fcue"><h2>${t}</h2>${modo === 'entrar' ? '<p class="nota">Para tener tus listas y ajustes en la PC y en el celular.</p>' : ''}${modo === 'nueva' ? '' : `<label for="cmail">Email</label><input id="cmail" type="email" autocomplete="username" autocapitalize="none" required value="${esc(correo)}">`}${modo === 'olvido' ? '' : `<label for="cpas">Contraseña</label><input id="cpas" type="password" autocomplete="${alta ? 'new-password' : 'current-password'}" ${alta ? 'minlength="10" aria-describedby="cay"' : ''} required>${alta ? '<p class="nota" id="cay" style="margin-top:4px">10 caracteres o más. No repitas una que uses en otro lado.</p>' : ''}`}<button class="bt p" id="cok">${b}</button>${st}${modo === 'entrar' ? '<button type="button" class="lk" data-c="crear">No tengo cuenta: crear una</button><button type="button" class="lk" data-c="olvido">Olvidé mi contraseña</button><button type="button" class="lk" data-c="seguir">Seguir sin cuenta</button>' : '<button type="button" class="lk" data-c="entrar">Volver a Entrar</button>'}</form>`;
}
$('lista').addEventListener('submit', async e => {
  if (e.target.id === 'mzf') { e.preventDefault(); mz.pal = $('mzp').value.trim().slice(0, 80); $('mzp').blur(); n = 100; pintar(); return aResultados() }
  if (e.target.id !== 'fcue') return; e.preventDefault(); if (ocupado) return; ocupado = true;
  const pas = $('cpas')?.value; correo = $('cmail')?.value.trim() ?? correo; $('cok').disabled = true; $('cmsj').textContent = 'Un momento…';
  try {
    if (modo === 'entrar') { await Cuenta.entrar(correo, pas); const u = traer('cuenta', ''); if (u && u !== ses().id) limpiar(); location.hash = 'cuenta'; location.reload(); return }
    if ((modo === 'crear' || modo === 'nueva') && await Cuenta.filtrada(pas)) throw { c: 'filtrada' };
    if (modo === 'crear') { await Cuenta.crear(correo, pas); modo = 'entrar'; aviso = 'Te mandamos un correo. Abrí el enlace para confirmar y después entrá acá. Si no llega, mirá en spam.' }
    else if (modo === 'olvido') { await Cuenta.recuperar(correo); modo = 'entrar'; aviso = 'Si ese email tiene cuenta, te llega un enlace para poner una contraseña nueva.' }
    else { await Cuenta.cambiar(pas, permiso); permiso = ''; modo = 'entrar'; aviso = 'Contraseña cambiada. Entrá con la nueva.' }
    pintar();
  } catch (x) { aviso = ''; $('cmsj').textContent = Cuenta.texto(x); $('cok').disabled = false } finally { ocupado = false }
});
async function botonCuenta(c) {
  if (c === 'seguir') { guardar('sincuenta', true); location.hash = E.ini; return }
  if (c === 'borrar' && !matar) { matar = true; pintar(); $('lista').querySelector('details.ver').open = true; return }
  if (c === 'borrar') { matar = false; try { await Cuenta.borrar() } catch (x) { aviso = x?.c === 'PGRST202' ? 'El borrado todavía no está activado en el servidor. Tu cuenta sigue igual.' : Cuenta.texto(x); return pintar() } limpiar(); location.reload(); return }
  if (c === 'todas') { try { await Cuenta.salir(true) } catch (x) { aviso = 'No se pudo cerrar en los otros dispositivos. Probá de nuevo.'; return pintar() } limpiar(); location.reload(); return }
  if (c !== 'salir') { modo = c; aviso = ''; pintar(); return $('lista').querySelector('input')?.focus() }
  if (sucio.size && !forzar) { if (listo) await Promise.all([...sucio].map(enviar)); if (sucio.size) { forzar = true; aviso = 'Hay cambios que todavía no subieron. Esperá a tener conexión o salí igual.'; return pintar() } }
  Object.values(reloj).forEach(clearTimeout); await Cuenta.salir(); limpiar(); location.reload();
}
const limpiar = () => ['lista', 'listas', 'oidas', 'sucio', 'cuenta', 'pref', 'hallados', 'locales'].forEach(k => localStorage.removeItem('radar-' + k));
let borrar = false, calAbierto = true;
/* Lo que llega de la cuenta o se pega a mano se reconstruye campo por campo: nada desconocido pasa. */
const txt = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
const qOk = q => Array.isArray(q) && q.length >= 4 && q.length <= 5 && (q[0] === null || Rueda.ok(q[0])) && q.slice(1).every(x => x >= 0 && x <= 100);
const temaOk = x => x && typeof x === 'object' && txt(x.t, 300) ? { k: txt(x.k, 400) || cl({ t: txt(x.t, 300), a: txt(x.a, 300) }), t: txt(x.t, 300), a: txt(x.a, 300), b: x.b > 0 && x.b < 400 ? Math.round(x.b) : null, u: /^https:\/\//.test(x.u) ? txt(x.u, 300) : undefined, g: txt(x.g, 60), sp: /^[A-Za-z0-9]{22}$/.test(x.sp) ? x.sp : undefined, f: /^\d{4}$/.test(x.f) ? x.f : undefined, q: qOk(x.q) ? x.q : undefined, n: x.n >= 1 && x.n <= 6 ? Math.round(x.n) : undefined, p: x.p >= 1 && x.p <= 6 ? Math.round(x.p) : undefined, yt: /^[\w-]{11}$/.test(x.yt) ? x.yt : undefined, d: x.d ? 1 : undefined } : null;
const TAPA = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
const listaOk = v => Array.isArray(v) ? v.slice(0, 500).map(temaOk).filter(Boolean) : [];
const fixOk = v => Object.fromEntries(Object.entries(v).filter(([k, x]) => k !== '__proto__' && k.length < 400 && x && typeof x === 'object').slice(-400).map(([k, x]) => [k, { b: x.b >= 40 && x.b <= 250 ? Math.round(x.b * 10) / 10 : undefined, c: Rueda.ok(x.c) ? x.c : undefined, y: /^(19|20)\d\d$/.test(x.y) ? x.y : undefined }]));
const PREF = { act: /^[^#].{0,59}$/, z: /^(global|pais|prov|argentina|cordoba)$/, pais: /^([A-Z]{2})?$/, prov: /^[A-Z0-9]{0,4}$/, ord: /^(z|ac|f|r)$/, top: /^(top|son|bus|ele|vos|hot|dis|can|alb|pre)$/, ta: /^(\d{4}|todos)?$/, pr: /^(grammy|latin)\|(grabacion|cancion|album)$/, div: /^(|anio|int|est|cam|gen)$/, est: /^[1-6]?$/, inte: /^[1-6]?$/, app: /^[a-z]{2}$/, tema: /^(light|dark)?$/, spw: /^(app|web)$/, ini: /^(novedades|canciones|ranking|vuelven|dj)$/, an: /^(\d{4}|antes)?$/, me: /^(0[1-9]|1[0-2])?$/, pd: /^(dia|semana|mes|anio|todas)$/, tv: /^(Remix|Extended|Mashup|Enganchado|Otra versión)?$/, mom: /^(toda|previa|pista)$/, cant: /^(15|25|40)$/ };
function prefOk(v) {
  const o = {}; for (const k in PREF) if (typeof v[k] === 'string' && PREF[k].test(v[k])) o[k] = v[k];
  for (const k of ['oc', 'conV']) if (typeof v[k] === 'boolean') o[k] = v[k];
  if (v.fix && typeof v.fix === 'object') o.fix = fixOk(v.fix);
  if (Array.isArray(v.gen)) o.gen = v.gen.filter(x => typeof x === 'string').slice(0, 20).map(x => x.slice(0, 40));
  if (Array.isArray(v.apps)) o.apps = v.apps.filter(x => Object.hasOwn(APPS, x));
  return o;
}
function aplicar(k, v) {
  if (k === 'pref' && v && typeof v === 'object') { const antes = E.pais + E.prov; Object.assign(E, prefOk(v)); if (E.ord === 'r') E.ord = 'z'; revisarApps(); revisarLugar(); if (D && antes !== E.pais + E.prov) traerLugar() }
  if (k === 'lista' && !Object.keys(guardadas).length) mia = listaOk(v);
  if (k === 'listas' && v && typeof v === 'object') { const tp = v['#tapas']; tapas = tp && typeof tp === 'object' ? Object.fromEntries(Object.entries(tp).filter(([n, x]) => n !== '__proto__' && TAPA.test(x) && x.length < 70000)) : {}; guardadas = Object.fromEntries(Object.entries(v).filter(([n]) => n && n !== '__proto__' && n !== '#tapas').slice(0, 200).map(([n, l]) => [n.slice(0, 60), listaOk(l)])); if (Object.keys(guardadas).length > 1 && guardadas['Mi lista'] && !guardadas['Mi lista'].length) delete guardadas['Mi lista']; acomodarListas() }
  if (k === 'oidas' && Array.isArray(v)) oidas = new Set(v.filter(x => typeof x === 'string').slice(0, 20000));
}
const local = k => ({ pref: E, lista: mia, listas: { ...guardadas, '#tapas': tapas }, oidas: [...oidas] })[k];

/* Cuenta: guarda en el espacio privado de quien abre la página. Una escritura por vez y solo si algo cambió. */
let col = null, listo = false; const visto = {}, sucio = new Set(traer('sucio', [])), reloj = {}, enCurso = {};
const anotar = () => { try { localStorage.setItem('radar-sucio', JSON.stringify([...sucio])) } catch {} };
function subir(k) { if (listo && JSON.stringify(local(k)) === visto[k]) return; sucio.add(k); anotar(); if (listo) { clearTimeout(reloj[k]); reloj[k] = setTimeout(() => enviar(k), 900) } }
async function enviar(k) {
  if (enCurso[k]) { reloj[k] = setTimeout(() => enviar(k), 900); return }
  enCurso[k] = true; const v = JSON.stringify(local(k));
  try { await col.doc(k).set({ v }); visto[k] = v; if (JSON.stringify(local(k)) === v) { sucio.delete(k); anotar() } }
  catch { if (nube !== 'no') { nube = 'no'; if (['ajustes', 'cuenta'].includes(vista())) pintar() } }
  enCurso[k] = false;
}
async function conectar() {
  const fin = e => { if (nube !== e) { nube = e; if (['ajustes', 'cuenta'].includes(vista())) pintar() } };
  if (!window.claude?.use && !ses()) return fin('no');
  const t = setTimeout(() => { if (nube === 'buscando') fin('no') }, 12000);
  try {
    let id;
    if (ses()) { id = ses().id; col = Cuenta.coleccion() }
    else {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); id = await user?.id();
      if (!db || !id) { clearTimeout(t); return fin('no') }
      col = db.collection('data/users/' + id);
    }
    col.onSnapshot(s => {
      if (s.metadata.fromCache) return;
      clearTimeout(t);
      const R = {}; s.docs.forEach(d => { try { if (SINC.includes(d.id)) R[d.id] = JSON.parse(d.data().v) } catch {} });
      let cambio = false;
      if (!listo) {
        const primera = traer('cuenta', '') !== id;
        for (const k of SINC) {
          visto[k] = k in R ? JSON.stringify(R[k]) : undefined;
          if (k in R) {
            if (primera) aplicar(k, k === 'oidas' ? [...new Set([...R[k], ...oidas])] : k === 'listas' ? { ...guardadas, ...R[k], '#tapas': { ...tapas, ...R[k]['#tapas'] } } : k === 'lista' && !R[k].length ? mia : R[k]);
            else if (!sucio.has(k)) aplicar(k, R[k]);
          }
        }
        listo = true; cambio = true; try { localStorage.setItem('radar-cuenta', JSON.stringify(id)) } catch {}
        for (const k of SINC) guardar(k, local(k));
      } else for (const d of s.docs) {
        const k = d.id; if (!(k in R) || d.metadata.hasPendingWrites || sucio.has(k) || JSON.stringify(R[k]) === visto[k]) continue;
        visto[k] = JSON.stringify(R[k]); if (k === 'pref') continue; // los filtros del otro dispositivo se toman recién al abrir
        aplicar(k, R[k]); guardar(k, local(k)); cambio = true;
      }
      if (nube === 'no') sucio.forEach(k => subir(k)); fin('si'); if (cambio) { $('oc').checked = E.oc; $('ord').value = E.ord; pintar() }
    }, e => {
      if (!hayCuenta) { listo = false; return fin('no') }
      clearTimeout(t); fin('no'); // sin red: se reintenta solo
      if (e?.sin) { listo = false; aviso = 'La sesión venció. Entrá de nuevo.'; pintar() }
    });
  } catch { fin('no') }
}

function pintar() {
  if (!D) return;
  const v = vista(); let h = ''; filas = []; cola = null; masAcc = ''; 
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelectorAll('#rap button').forEach(b => b.setAttribute('aria-pressed', b.dataset.est ? b.dataset.est === E.est : b.dataset.int === E.inte));
  document.body.dataset.v = v; { const c = [tonoF, E.oc].filter(Boolean).length; $('masf').firstElementChild.textContent = c ? `Filtros (${c})` : 'Filtros' }
  pintarSelector(v); $('pdes').hidden = !propia || ENPC || !!MOVIL;
  $('gel').innerHTML = E.gen.map(g => `<button data-g="${esc(g)}" aria-label="Quitar ${esc(g)}">${esc(g)} ×</button>`).join('') + (E.gen.length > 1 ? '<button data-g="">Quitar todos</button>' : '');
  $('filtros').hidden = ['fuentes', 'ajustes', 'cuenta', 'lugar', 'descargar'].includes(v); v === 'ajustes' ? $('aj').setAttribute('aria-current', 'page') : $('aj').removeAttribute('aria-current'); $('cu').hidden = !hayCuenta; $('cu').textContent = ses() ? 'Cuenta' : 'Entrar';
  if (faltaFondo()) traerFondo();
  document.documentElement.style.colorScheme = E.tema; document.documentElement.style.setProperty('--vid', E.vid);
  { const o = E.tema ? E.tema === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; document.querySelector('meta[name=theme-color]')?.setAttribute('content', o ? '#000000' : '#f2f2f7'); if (o !== oscuroPC) { oscuroPC = o; (window.radarPC || MOVIL)?.tema?.(o) } } pintarApps(); $('l-ord').hidden = v !== 'canciones';
  document.querySelector('.fila1').hidden = $('gel').hidden = v === 'dj' && subDJ === 'mash'; // ahí hay un buscador y un género propios
  let T = D.temas.filter(pasa); if (!T.length && completo && ['canciones', 'novedades', 'ranking', 'vuelven'].includes(v) && !D.temas.some(pasaTexto) && corregirQ()) T = D.temas.filter(pasa);
  if (v === 'novedades') h = novedades(T);
  else if (v === 'canciones') {
    const CORTE = +D.dia.slice(0, 4) - 29, dud = E.an ? T.filter(t => dudosa(t) && (E.an === 'antes' ? +t.f < CORTE : t.f === E.an)).length : 0, B = verDud ? T : T.filter(t => !E.an ? true : !dudosa(t)), cy = {}, cm = {};
    B.forEach(t => { if (t.f && (verDud || !dudosa(t))) { const y = +t.f.slice(0, 4) < CORTE ? 'antes' : t.f.slice(0, 4); cy[y] = (cy[y] || 0) + 1 } });
    const enA = !E.an ? B : B.filter(t => E.an === 'antes' ? t.f && +t.f.slice(0, 4) < CORTE : t.f?.startsWith(E.an));
    if (E.an) enA.forEach(t => { if (t.f?.length > 6) cm[t.f.slice(5, 7)] = (cm[t.f.slice(5, 7)] || 0) + 1 });
    const P = E.an && E.an !== 'antes' && E.me ? enA.filter(t => t.f?.slice(5, 7) === E.me) : enA;
    const bot = (at, on, x, c) => `<button ${at} aria-pressed="${on}" ${c || (propia && E.gen.length) ? '' : 'disabled'}>${x}<small>${c ? N(c) : propia && E.gen.length ? 'buscar' : 0}</small></button>`; // con un género elegido, un año vacío se puede tocar: se busca en internet
    const anios = Array.from({ length: 30 }, (_, i) => String(+D.dia.slice(0, 4) - i));
    const cal = `<details class="cal" id="cal" ${calAbierto ? 'open' : ''}><summary>Calendario: ${!E.an ? 'elegí un año' : E.an === 'antes' ? 'antes de ' + CORTE : (E.me ? MES[E.me - 1] + ' de ' : '') + E.an}</summary><h3>Año</h3><div class="gri">${bot('data-an="" class="anc"', !E.an, 'Todos los años', B.filter(t => t.f).length)}${anios.map(y => bot(`data-an="${y}"`, E.an === y, y, cy[y])).join('')}${bot('data-an="antes" class="anc"', E.an === 'antes', 'Antes de ' + CORTE, cy.antes)}</div>
    ${E.an && E.an !== 'antes' && !Object.keys(cm).length && !(propia && E.gen.length) ? `<p class="nota">De ${E.an} se sabe el año, pero todavía no el mes.</p>` : E.an && E.an !== 'antes' ? `<h3>Mes de ${E.an}</h3><div class="gri m">${bot('data-me="" class="anc"', !E.me, 'Año completo', enA.length)}${MES.map((x, i) => { const k = String(i + 1).padStart(2, '0'); return bot(`data-me="${k}"`, E.me === k, x.slice(0, 3), cm[k]) }).join('')}</div>` : ''}</details>`;
    const cual = (E.gen.length ? E.gen.join(', ') + ' · ' : '') + (!E.an ? ($('q').value.trim() ? 'búsqueda en todo el catálogo' : 'todos los años') : E.an === 'antes' ? 'antes de ' + CORTE : (E.me ? MES[E.me - 1] + ' de ' : '') + E.an);
    const falta = E.me && E.an !== 'antes' ? enA.filter(t => t.f.length < 7).length : 0;
    if (E.ord !== 'f') {
      const tot = E.ord === 'ac', porQ = !tot && !!loEscrito()?.pal.length, l = masAMenos(P, tot ? t => enTotal(t) + vistasYT(t) : porQ ? relevancia : cuanto), c = tot ? 0 : P.filter(suenaAca).length, con = P.filter(t => enTotal(t) || vistasYT(t) || porDia(t)).length;
      h = porQ ? `<h2>${plural(l.length, 'resultado', 'resultados')} para “${esc(qCorregida || $('q').value.trim())}”</h2><p class="nota">${qCorregida ? `No encontré “${esc($('q').value.trim())}”, así que busqué lo más parecido. ` : ''}Primero lo que más coincide y lo más escuchado.</p>` + (l.length ? cortar(l, filaF) : vacio(E.an ? `Nada con ese nombre en esta fecha. <button class="lk1" data-x="sinanio">Buscar en todos los años</button>` : 'No encontré nada con ese nombre y estos filtros.')) : `<h2>${tot ? 'Más reproducidas en total' : 'Más reproducidas en ' + esc(LUGAR())}: ${esc(cual)}</h2><p class="nota">${plural(l.length, 'canción o disco', 'canciones y discos')}, de más a menos.${c ? ` Primero ${plural(c, 'la que suena', 'las que suenan')} hoy en ${enProv() ? `${esc(nomProv())} (estimado con los rankings de ${esc(nomPais())})` : esc(LUGAR())}; después, por reproducciones y vistas en total.` : tot ? ' Suma Spotify y YouTube.' : ' Ninguna está hoy en los rankings: van por reproducciones y vistas en total.'}${con < l.length ? ` Las que no tienen dato van al final (${N(l.length - con)}).` : ''}</p>` + (l.length ? cortar(l, filaF) : vacio(E.gen.length && propia ? 'No tengo canciones guardadas de este género en esta fecha. Arriba ves la búsqueda en internet: lo que encuentre aparece acá solo.' : 'No hay canciones para estos filtros.'));
    } else if (E.ord === 'f') {
      const l = P.filter(t => t.f).sort((a, b) => b.f.localeCompare(a.f) || peso(b) - peso(a)), s = P.filter(t => !t.f).sort((a, b) => peso(b) - peso(a));
      h = `<h2>${esc(cual[0].toUpperCase() + cual.slice(1))}: ${plural(l.length, 'canción o disco', 'canciones y discos')}</h2><p class="nota">Del más nuevo al más viejo. “Aprox.” es un año cargado a mano, sin verificar.${falta ? ` Hay ${N(falta)} más de ${E.an} sin mes confirmado: están en “Año completo”.` : ''}</p>` + (l.length ? cortar(l, filaF) : vacio('No hay canciones con fecha para estos filtros. Probá con el año completo o con más géneros.'));
      if (s.length && l.length <= n) h += `<h2>${N(s.length)} sin fecha exacta</h2><p class="nota">Suenan ahora, pero ninguna fuente informó todavía cuándo salieron.</p><ol class="l">${s.map(filaF).join('')}</ol>`;
      else if (s.length) h += `<p class="nota">Al final de la lista hay ${N(s.length)} más sin fecha exacta.</p>`;
    }
    if (dud) h = `<p class="nota">${verDud ? `Se ven también ${N(dud)} con el año sin confirmar.` : `Hay ${N(dud)} más que podrían ser de esta fecha, pero todavía no pude confirmar el año.`} <button class="lk1" data-x="dudosas">${verDud ? 'Ocultarlas' : 'Verlas y verificarlas'}</button></p>` + h;
    h = cal + (completo ? '' : '<p class="nota">Cargando el resto del catálogo…</p>') + h;
  } else if (v === 'ranking') {
    const donde = fuera ? 'afuera de ' + nomPais() : 'en ' + LUGAR(), est = enProv() ? ' (estimado)' : '', pocos = 'Nada con estos filtros. Probá con otro género o con Global.';
    const prov = `No hay un ranking público por provincia o estado. Es una estimación: toma lo que suena en ${esc(nomPais())}, de artistas de cualquier lugar, y les da 50 % más de peso a los artistas de ${esc(nomProv())}. ${locales.size ? `Conozco ${N(locales.size)} artistas de ahí.` : estLoc}`;
    const R = {
      top: () => [listaTop('top', T), 'Top general ' + donde + est, 'Junta los puestos de todas las plataformas que tengo de ese lugar.' + (enProv() ? ' ' + prov : ''), estPais && !fuera ? estPais : pocos],
      son: () => [listaTop('son', T), 'Lo que más suena ' + donde + est, enProv() ? prov : 'De más a menos reproducciones por día en Spotify. Los que suenan en otra plataforma y no tienen cifra van después, según su puesto.', estPais && !fuera ? estPais : pocos],
      bus: () => [listaTop('bus', T), 'Lo más buscado ' + (zonaMundo() ? 'en el mundo' : 'en ' + nomPais()), 'Son las canciones que la gente más identificó con Shazam en los últimos 7 días.' + (enProv() ? ` Es de todo ${esc(nomPais())}: no hay dato de ${esc(nomProv())}.` : ''), D.temas.some(puestoBuscada) ? pocos : 'Todavía no hay datos de Shazam de este lugar.'],
      vos: () => [listaTop('vos', T), 'Para vos', mia.length || Object.keys(guardadas).length ? 'Parecidas a las que elegiste, por género, artista, intensidad y de qué hablan. No repito las que ya tenés ni las escuchadas.' : 'Todavía no elegiste canciones: te muestro lo que más suena. Tocá + en las que te gusten y esto se va ajustando.', pocos],
      ele: () => [listaTop('ele', T), 'Tus elegidas', 'Las que sumaste con el botón + a tu lista o a tus listas guardadas. Primero las que están en más listas; después, las que más suenan.', 'Todavía no elegiste canciones, o ninguna pasa estos filtros. Tocá + en cualquier tema y aparece acá.']
    };
    const L = deListas() ? deArchivo() : null, [l, tit, nota, nada] = L || R[E.top]();
    enRanking = L ? l.map(x => x.t0) : l; tituloRanking = tit;
    const bt = ([k, x]) => `<button data-top="${k}" aria-pressed="${E.top === k}">${x}</button>`;
    const GT = [['Tu lugar', [['top', 'Top general'], ['son', 'Más escuchadas'], ['bus', 'Más buscadas']]], ['Billboard', [['hot', 'Billboard Hot 100'], ['dis', 'Billboard 200'], ['can', 'Canciones por año'], ['alb', 'Álbumes por año']]], ['Y además', [['pre', 'Premios Grammy'], ['ele', 'Elegidas'], ['vos', 'Para vos']]]];
    h = `<select id="topsel" aria-label="Qué top ver">${GT.map(([g, l]) => `<optgroup label="${g}">${op(l, E.top)}</optgroup>`).join('')}</select><div class="tops">${GT.map(([g, l]) => `<div role="group" aria-label="${g}">${l.map(bt).join('')}</div>`).join('')}</div>${L ? L[4] : ''}<div class="tit"><h2>${esc(tit)}</h2><details class="como"><summary>Cómo se calcula</summary><p class="nota">${nota}</p></details></div>${masAcc = enRanking.some(t => t.tipo !== 'disco') ? `<details class="varias"><summary class="bt">Guardar las primeras…</summary><div class="ctl"><label>Guardar <select id="cuantas">${[10, 25, 50, 100, 200].map(x => `<option ${x === cuantas ? 'selected' : ''} value="${x}">las primeras ${x}</option>`).join('')}</select></label><label>en <select id="dest"><option value="">Una lista nueva</option>${Object.keys(guardadas).map((k, i) => `<option value="${i}" ${destino === String(i) ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label><button class="bt p" data-x="pasar">Guardar</button><a class="bt" href="#dj">Ver mis listas</a></div></details>` : '', msj ? `<p class="nota" role="status">${esc(msj)}</p>` : ''}`
      + (!l.length ? vacio(nada) : L ? cortar(l, (x, i) => fila(x.t0, x.p, x.m, x.b, i < 3 && l.length > 5)) : cortar(l, (t, i) => fila(t, E.top === 'bus' ? puestoBuscada(t) : i + 1, (dia(t) && dias(t.f) <= 30 ? '<mark>Estreno</mark> ' : '') + (fuera && !enMiPais(t) && E.top !== 'ele' ? `<mark>Todavía no suena en ${esc(nomPais())}</mark> ` : ''), '', i < 3 && l.length > 5)));
  } else if (v === 'vuelven') {
    const M = { volvio: 'Volvió', sube: 'Está subiendo', buscada: 'La están buscando', suena: 'Sigue sonando' };
    const l = masAMenos(T.filter(t => t.cl && (suenaAca(t) || puestoBuscada(t))));
    h = `<h2>Canciones de 10 años o más que suenan hoy</h2><p class="nota">${D.diasHistorial >= 63 ? '“Volvió” compara la última semana con las 8 anteriores.' : `Por ahora marca lo que subió de un día al otro o lo que la gente busca en Shazam. Para confirmar que un tema volvió hacen falta 63 días guardados; van ${D.diasHistorial}.`}</p>`
      + (l.length ? cortar(l, (t, i) => fila(t, i + 1, `<mark>${M[t.cl.e]}</mark> ${t.cl.m ? esc(t.cl.m) + ' · ' : ''}`)) : vacio(estPais || 'Ningún clásico con estos filtros.'));
  } else if (v === 'dj') h = dj();
  else if (v === 'ajustes') h = ajustes();
  else if (v === 'cuenta') h = cuenta();
  else if (v === 'lugar') h = lugar();
  else if (v === 'descargar') h = descargar();
  else h = `${seccionMotor()}<h2>De dónde salen los datos</h2><p class="nota">Ninguna playlist entra en los rankings: se leen fechas de lanzamiento, posiciones y reproducciones.</p><table><tr><th>Fuente</th><th>Datos del</th><th>Filas</th></tr>${D.fuentes.map(f => `<tr><td>${esc(f.n)}${f.nota ? `<div class="d">${esc(f.nota)}</div>` : ''}</td><td>${f.ok ? (f.dia ? fechaCorta(f.dia).join(' ') : 'sin fecha') : 'falló'}</td><td>${N(f.filas)}</td></tr>`).join('')}</table>
    <h2>Lo que hay que saber</h2><p class="nota">Las reproducciones son de Spotify: las del último día publicado y el total acumulado mientras el tema estuvo en el ranking de esa zona. Por eso el total puede ser menor al que muestra Spotify.</p><p class="nota">“Año sin confirmar” es el año que da iTunes, que a veces está mal. Las fechas se verifican de a poco con MusicBrainz, que guarda la primera edición; si ves una mal, la corregís en la mesa de mezcla. “Aprox.” es un año cargado a mano, sin verificar. La tonalidad, la energía, el baile y el ánimo salen de ReccoBeats y de archivos públicos con mediciones de Spotify, que no tienen todos los temas. En la app podés pedir que calcule la que falta con la muestra de 30 segundos: lleva ≈ y puede errar. Las estrellas son la popularidad: 1 a 6 según lo escuchado en total (6 es más de 1.000 millones) o el puesto de hoy, lo que dé más. El color es la intensidad. Si falta la medición, la intensidad se estima por el promedio del género y lleva ≈. Billboard sale de un archivo público con todas las semanas (utdata/rwd-billboard-data); el top de cada año es una cuenta propia con esas semanas. Los premios se cargaron desde Wikipedia en diciembre de 2026. “Habla de” sale de contar palabras en la letra, que se lee en LRCLIB: es aproximado. El texto no se guarda; quedan solo hasta 12 palabras sueltas, las que más se repiten, para buscar por palabra clave. “Frases” lee la letra en el momento, en tu dispositivo, y no la guarda. En las historias, si no hay letra, el tema se deduce del título. El BPM sale de ReccoBeats, de Spotify o de escuchar la muestra; si viene al doble o a la mitad, la app lo acomoda según el género. Si algo está mal, lo corregís en la mesa de mezcla.</p><p class="nota">Shazam mide canciones que la gente quiere identificar: tiene su propio ranking, “Más buscadas”, y no suma al top general. TikTok, Amazon Music, TIDAL y SoundCloud no están incluidas como fuente.</p>`;
  if (['novedades', 'vuelven', 'canciones'].includes(v) || (v === 'ranking' && !deListas())) h = avisoOcultas(v, cola?.l.length || 0) + h;
  $('lista').innerHTML = h; for (const x of $('lista').querySelectorAll('.seg>[aria-pressed=true],.tops>[aria-pressed=true]')) { const p = x.parentElement; if (p.scrollWidth > p.clientWidth) p.scrollLeft = x.offsetLeft - p.offsetLeft - 40 } ambiente(); barraElegir(); verificarVista(); vigia.disconnect(); if ($('sigue')) vigia.observe($('sigue')); mesa();
  queueMicrotask(buscarAfuera.bind(null, false));
}
for (const x of ['lista', 'mesa']) $(x).addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove() }, true);
$('lista').addEventListener('toggle', e => { if (e.target.id === 'cal') calAbierto = e.target.open }, true);
function tocarFila(d) {
  if (d.o) { oidas.has(d.o) ? oidas.delete(d.o) : oidas.add(d.o); guardar('oidas', [...oidas]); return pintar() }
  const x = item(filas[d.mas]), j = mia.findIndex(y => y.k === x.k); j < 0 ? mia.push(x) : mia.splice(j, 1); cambiaLista();
}
const cambia = () => { n = 100; guardar('pref', E); pintar() };
const cambiaLista = m => { msj = m || ''; plUrl = ''; guardar('lista', mia); guardadas[E.act] = mia; guardar('listas', local('listas')); guardar('pref', E); pintar(); };
$('fuera').onclick = () => { fuera = !fuera; ancla = null; n = 100; pintar() };
$('zona').onchange = e => elegirLugar(e.target.id === 'hp' ? 'pais' : 'prov', e.target.value);
$('gen').onchange = () => { const g = $('gen').value; $('gen').value = ''; cerrarFiltros(); if (g === '*') E.gen = []; else if (g && !E.gen.includes(g)) E.gen = [...E.gen, g]; ancla = null; if (g && g !== '*' && ['novedades', 'vuelven'].includes(vista())) { E.an = E.me = ''; guardar('pref', E); n = 100; location.hash = 'canciones'; return } cambia() };
$('fg').onsubmit = e => {
  e.preventDefault(); const x = $('otro').value.trim().replace(/\s+/g, ' ').slice(0, 40); if (!x) return;
  if (Buscador.interpretar(x, true)) { $('otro').value = ''; $('otro').blur(); const y = E.gen; elegirGenero(x); E.gen = [...new Set([...y, ...E.gen])]; cerrarFiltros(); return cambia() }
  const g = [...$('gen').options].map(o => o.value).find(v => v && v !== '*' && plano(v) === plano(x)) || x[0].toUpperCase() + x.slice(1);
  $('otro').value = ''; $('otro').blur(); if (!E.gen.includes(g)) E.gen = [...E.gen, g]; ancla = null;
  location.hash = 'canciones'; cerrarFiltros(); cambia();
};
$('gel').onclick = e => { const b = e.target.closest('button'); if (!b) return; E.gen = b.dataset.g ? E.gen.filter(x => x !== b.dataset.g) : []; ancla = null; cambia() };
$('app').onchange = () => { const v = $('app').value; if (v !== 'varias') E.apps = v === 'todos' ? [...COD] : [v]; cambia() };
$('rap').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.est) E.est = E.est === b.dataset.est ? '' : b.dataset.est; else E.inte = E.inte === b.dataset.int ? '' : b.dataset.int; cambia() };
for (const i of ['ord']) { $(i).value = E[i]; $(i).onchange = () => { E[i] = $(i).value; cambia() } }
for (const i of ['oc']) { $(i).checked = E[i]; $(i).onchange = () => { E[i] = $(i).checked; cambia() } }
$('ton').onchange = () => { cerrarFiltros(); filtrarTono($('ton').value) };
let esperaQ = 0; $('q').oninput = () => { clearTimeout(esperaQ); esperaQ = setTimeout(() => { n = 100; pintar() }, 140) };
// Busca lo escrito en todo el catálogo, sin límite de fecha.
// En el celular, el panel de filtros se cierra al elegir y la pantalla va a los resultados.
const CEL = matchMedia('(max-width:900px)'), cerrarFiltros = () => { if (CEL.matches) { $('masf').open = false; calAbierto = false } };
const aResultados = () => { if (CEL.matches) ([...$('lista').querySelectorAll('.arm')].at(-1) || $('lista')).scrollIntoView({ block: 'start' }) };
const buscarEnTodo = () => { cerrarFiltros(); clearTimeout(esperaQ); n = 100; E.an = E.me = ''; guardar('pref', E); vista() === 'canciones' ? pintar() : location.hash = 'canciones' };
// Enter (o la lupa del teclado) con un género escrito: lo elige como filtro y lo busca, con el año si lo tiene.
function elegirGenero(x) {
  const i = Buscador.interpretar(x, true); if (!i) return false;
  E.gen = [i.g]; if (i.an && +i.an >= +D.dia.slice(0, 4) - 29 && i.an <= D.dia.slice(0, 4)) { E.an = i.an; E.me = '' } $('q').value = ''; ancla = null;
  if (vista() !== 'canciones') location.hash = 'canciones'; cambia(); return true;
}
$('q').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if ($('q').value.trim() && !elegirGenero($('q').value)) buscarEnTodo(); $('q').blur() } };
$('lista').onchange = e => { const i = e.target.id, sv = e.target.dataset.sv;
  if (i === 'pais' || i === 'prov') { elegirLugar(i, e.target.value); $(i)?.focus(); return }
  if (sv) { E.apps = sv === 'todos' ? (e.target.checked ? [...COD] : ['sp']) : COD.filter(k => k === sv ? e.target.checked : E.apps.includes(k)); revisarApps(); cambia(); $('lista').querySelector(`[data-sv=${sv}]`)?.focus(); return }
  if (i === 'vid') return guardar('pref', E);
  if (i === 'autoact') return Actualizar.ponerSolo(e.target.checked);
  if (i === 'tema' || i === 'ini' || i === 'spw') { E[i] = e.target.value; cambia(); $(i).focus(); return }
  if (i === 'mus') { rutas = [...e.target.files].map(f => f.webkitRelativePath).filter(Boolean); msjS = ''; faltan = []; return pintar() }
  if (i === 'dondeS') { carpeta = e.target.value.slice(0, 400); return }
  if (i === 'queS') { queSerato = e.target.value; return }
  if (i === 'topsel') { E.top = e.target.value; if (E.top !== 'pre' && E.ta === 'todos') E.ta = ''; cambia(); $('topsel')?.focus(); return }
  if (i === 'foto') { const f = e.target.files[0]; if (f) leerFoto(f).then(u => { tapas[E.act] = u; cambiaLista('Foto cambiada.') }, () => { msj = 'No pude leer esa imagen. Probá con un JPG o PNG.'; pintar() }); return }
  if (i === 'nom') { const v = E.act, k0 = e.target.value.replace(/\s+/g, ' ').trim(); if (!k0 || k0 === v) { e.target.value = v; return } const k = libre(k0), O = Object.entries(guardadas); guardadas = Object.fromEntries(O.map(([a, l]) => [a === v ? k : a, l])); if (tapas[v]) { tapas[k] = tapas[v]; delete tapas[v] } E.act = k; mia = guardadas[k]; return cambiaLista() }
  if (i === 'mzgen') { const g = e.target.value; if (!g) return; if (!E.gen.includes(g)) E.gen = [...E.gen, g]; if (LEE) LEE.corre = false; cambia(); return $(i)?.focus() }
  if (i === 'mzarmo') { mz.armo = e.target.checked; if (LEE) LEE.corre = false; n = 100; pintar(); return $(i)?.focus() }
  if (i === 'mzarco' || i === 'mzcant') { if (i === 'mzarco') mz.arco = e.target.value; else mz.cant = +e.target.value; n = 100; pintar(); return $(i)?.focus() }
  if (i === 'dest') { destino = e.target.value; return }
  if (i === 'ta' || i === 'pr' || i === 'div') { E[i] = e.target.value; cambia(); $(i)?.focus(); return }
  if (i === 'cuantas') { cuantas = +e.target.value; return }
  if (i === 'mom' || i === 'cant') E[i] = e.target.value; else if (i === 'conV') E.conV = e.target.checked; else return; guardar('pref', E) };
$('lista').onclick = async e => {
  const cp = e.target.closest('a[data-copia]'); if (cp) { navigator.clipboard?.writeText(Llevar.texto(dividir(paraPasar(), E.div)[cp.dataset.copia][1].filter(x => !x.d))).then(() => avisar('Lista copiada. Pegala en TuneMyMusic.'), () => avisar('El navegador no dejó copiar: usá “Copiar como texto”.')); return }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.c) return botonCuenta(d.c);
  if (d.mix) { const t = filas[d.mix]; document.querySelector('.tema.sel')?.classList.remove('sel'); temaSel = t; elegido = cl(t); b.closest('.tema').classList.add('sel'); mesa(); ambiente(); $('mesa').scrollTop = 0; return }
  if (d.ta !== undefined) { E.ta = d.ta; return cambia() }
  if (d.an !== undefined) { E.an = d.an; E.me = ''; cambia(); if (d.an && !$('lista').querySelector('[data-me]')) { calAbierto = false; pintar(); $('cal').scrollIntoView({ block: 'center' }) } else $('lista').querySelector(`[data-an="${d.an}"]`)?.focus({ preventScroll: true }); return }
  if (d.me !== undefined) { E.me = d.me; calAbierto = false; cambia(); $('cal').scrollIntoView({ block: 'center' }); return }
  if (d.top) { E.top = d.top; if (d.top !== 'pre' && E.ta === 'todos') E.ta = ''; cambia(); $('lista').querySelector(`[data-top=${d.top}]`)?.focus({ preventScroll: true }); return }
  if (d.pd) { E.pd = d.pd; ancla = null; return cambia() }
  if (d.ir) { ancla = d.ir; n = 100; return pintar() }
  if (d.tv !== undefined) { E.tv = d.tv; return cambia() }
  if (d.ch) return marcar(d.ch);
  if (d.x === 'elegir') { eligiendo = true; pintar(); return }
  if (d.pase) { const k = mia[d.pase].k; paraPasar(); sinPase.has(k) ? sinPase.delete(k) : sinPase.add(k); pintar(); $('lista').querySelector(`[data-pase="${d.pase}"]`)?.focus({ preventScroll: true }); return }
  if (d.x === 'pasetodo' || d.x === 'pasenada') { paraPasar(); sinPase = new Set(d.x === 'pasenada' ? mia.map(x => x.k) : []); return pintar() }
  if (d.x === 'pasesaca') { const c = sinPase.size; mia = mia.filter(x => !sinPase.has(x.k)); sinPase = new Set(); return cambiaLista(`Saqué ${plural(c, 'tema', 'temas')}.`) }
  if (d.o || d.mas) return tocarFila(d);
  if (d.saca) { mia.splice(d.saca, 1); return cambiaLista() }
  if (d.sube) { const i = +d.sube; [mia[i - 1], mia[i]] = [mia[i], mia[i - 1]]; return cambiaLista() }
  if (d.x === 'lugar') { if (!E.pais) { $('pais').focus(); return } return seguirInicio() }
  if (d.x === 'sinlugar') { E.z = 'global'; guardar('sinlugar', true); guardar('pref', E); return seguirInicio() }
  if (d.x === 'pasar') { const k = Object.keys(guardadas)[destino], nueva = destino === '' || k === undefined; if (nueva) crearLista(tituloRanking.replace(/ \(estimado\)$/, '')); else { E.act = k; mia = guardadas[k] } destino = nueva ? '' : destino;
    const ya = new Set(mia.map(x => x.k)), l = enRanking.slice(0, cuantas).filter(t => t.tipo !== 'disco').map(item).filter(x => !ya.has(x.k) && ya.add(x.k)), cabe = Math.max(0, 500 - mia.length); mia.push(...l.slice(0, cabe)); return cambiaLista(l.length ? `Guardé ${plural(Math.min(l.length, cabe), 'tema', 'temas')} en “${E.act}”.` : 'Esos temas ya estaban en esa lista.') }
  if (d.x === 'csv' && E.div) return bajarArchivo(Llevar.zip(dividir(paraPasar(), E.div).map(([n, l]) => [n.replace(/[^\p{L}\p{N} -]+/gu, ' ').trim() + '.csv', new TextEncoder().encode(Llevar.csv(paraCsv(l)))])), 'Listas de Radar.zip', 'application/zip');
  if (d.x === 'csv') return bajarArchivo(Llevar.csv(paraCsv(paraPasar())), E.act.replace(/[^\p{L}\p{N} -]+/gu, ' ').trim() + '.csv', 'text/csv;charset=utf-8');
  if (d.x === 'texto' || d.x === 'faltan') { let ok = true; try { await navigator.clipboard.writeText(d.x === 'texto' ? dividir(paraPasar(), E.div).map(([g, l]) => (g ? g + '\n' : '') + Llevar.texto(l)).join('\n\n') : Llevar.texto(faltan)) } catch { ok = false } const m = ok ? 'Lista copiada.' : 'El navegador no dejó copiar.'; d.x === 'texto' ? msj = m : msjS = m; return pintar() }
  if (d.x === 'serato') { carpeta = $('dondeS').value.slice(0, 400); queSerato = $('queS').value; return armarSerato() }
  if (d.x === 'instalar') { instalar?.prompt(); instalar = null; return }
  if (d.x === 'armar') { const l = armar(); if (l.length) crearLista(`Lista ${E.gen.join(' y ') || 'automática'}`, l); return cambiaLista(l.length ? (l.length < +E.cant ? `Encontré ${l.length} temas con BPM para estos filtros.` : 'Lista armada.') : 'No hay temas con BPM para estos filtros. Probá con más géneros o con “Global”.') }
  if (d.x === 'oidas0') { if (!borrar) { borrar = true; pintar(); return } borrar = false; oidas = new Set(); guardar('oidas', []); msj = 'Listo, no queda ninguna marcada.'; pintar() }
  if (d.x === 'exportar') { const x = JSON.stringify(Object.fromEntries(SINC.map(k => [k, local(k)]))); try { await navigator.clipboard.writeText(x); $('msj').textContent = 'Datos copiados. Pegalos en el otro dispositivo.' } catch { $('cod').value = x; $('cod').select(); $('msj').textContent = 'Copiá el texto del cuadro.' } }
  if (d.x === 'importar') { try { if ($('cod').value.length > 3e6) throw 0; const x = JSON.parse($('cod').value); if (!SINC.some(k => k in x)) throw 0; SINC.forEach(k => { if (k in x) { aplicar(k, x[k]); guardar(k, local(k)) } }); msj = 'Datos cargados.'; pintar() } catch { $('msj').textContent = 'Ese texto no es una copia de Radar musical. Copialo de nuevo desde el otro dispositivo.' } }

  if (d.x === 'dudosas') { verDud = !verDud; n = 100; return pintar() }
  if (d.x === 'tanda') return medirTanda();
  if (d.x === 'actualizar') return Actualizar.buscar();
  if (d.x === 'avisos') return activarAvisos();
  if (d.x === 'avisos0') { msjA = 'Avisos desactivados.'; return Avisos.quitar() }
  if (d.x === 'aart') { const y = $('aart').value.split(',').map(x => x.trim()).filter(Boolean), s = new Set(y.map(nomArt)); for (const x of mia) { const a = x.a.split(/,|&/)[0].trim(); if (!s.has(nomArt(a))) { s.add(nomArt(a)); y.push(a) } } $('aart').value = y.slice(0, 60).join(', '); return }
  if (d.x === 'mezcla') { mia = paraMezcla(mia); return cambiaLista('Ordenada para mezclar: cada tema va con el anterior por tonalidad, BPM e intensidad.') }
  if (d.x === 'orden') { mia.sort((a, b) => (a.b || 999) - (b.b || 999)); cambiaLista() }
  if (d.mz) { mz.modo = d.mz; n = 100; return pintar() }
  if (d.demo) return demostrar(demos[d.demo]);
  if (d.x === 'mzmedirp' || d.x === 'mzpararm') { if (tanda) { tanda = null; return pintar() } const p = medirTanda(faltaP, () => { fichasC = null; guardaMz = ['', null]; if (vista() === 'dj' && subDJ === 'mash' && mz.modo === 'pal') pintar() }); pintar(); return p }
  if (d.x === 'mzdemo') return demostrar(elegibles().slice(0, 6));
  if (d.mzg) { E.gen = E.gen.filter(x => x !== d.mzg); if (LEE) LEE.corre = false; return cambia() }
  if (d.mzv !== undefined) { mz.todas = !!d.mzv; n = 100; return pintar() }
  if (d.mzpor) { mz.por = d.mzpor; n = 100; if (LEE) LEE.corre = false; return pintar() }
  if (d.mzpase !== undefined) { mz.pase = d.mzpase; n = 100; return pintar() }
  if (d.x === 'mzleer') return leerLetras();
  if (d.x === 'mzparar') { if (LEE) LEE.corre = false; return pintar() }
  if (d.mzp) { mz.pal = d.mzp; n = 100; pintar(); return aResultados() }
  if (d.mzb) { mz.base = sugeridas[d.mzb]?.x || null; sugeridas = []; n = 100; pintar(); return aResultados() }
  if (d.x === 'mzotra') { mz.base = null; if (mz.arco === 'igual') mz.arco = 'amor'; pintar(); return $('mzq')?.focus() }
  if (d.x === 'mzmedir') { const p = medir(mz.base); pintar(); await p; fichasC = null; return pintar() }
  if (d.x === 'mzotravez') { mz.vuelta++; n = 100; return pintar() }
  if (d.x === 'mzguardar') { const l = elegibles().slice(0, TOPE); if (!l.length) return; crearLista(mz.modo === 'pal' ? mz.pal : Mezclar.ARCOS[mz.arco]?.[0] || 'Historia', l.map(item)); subDJ = 'listas'; cambiaLista('Lista guardada, en el mismo orden.'); return scrollTo(0, 0) }
  if (d.x === 'vertodas') { cerrarFiltros(); quitarFiltros(); guardar('pref', E); n = 100; scrollTo(0, 0); return vista() === 'canciones' ? pintar() : location.hash = 'canciones' }
  if (d.x === 'sinanio') { E.an = E.me = ''; return cambia() }
  if (d.sub) { subDJ = d.sub; n = 100; msj = ''; return pintar() }
  if (d.lista !== undefined) { E.act = Object.keys(guardadas)[d.lista]; mia = guardadas[E.act]; borraL = ''; return cambiaLista() }
  if (d.serv) { serv = serv === d.serv ? '' : d.serv; return pintar() }
  if (d.x === 'nueva') { crearLista('Lista nueva'); cambiaLista(); $('nom').focus(); $('nom').select(); return }
  if (d.x === 'duplicar') { const v = E.act, k = crearLista(v, mia.map(x => ({ ...x }))); if (tapas[v]) tapas[k] = tapas[v]; return cambiaLista('Lista duplicada.') }
  if (d.x === 'borrarl') { if (borraL !== E.act) { borraL = E.act; return pintar() } borraL = ''; const v = E.act; delete guardadas[v]; delete tapas[v]; mia = []; E.act = ''; acomodarListas(); return cambiaLista(`Borré “${v}”.`) }
  if (d.x === 'sinfoto') { delete tapas[E.act]; return cambiaLista() }
  if (d.x === 'portada') { const j = Uint8Array.from(atob(tapaDe(E.act, 640).split(',')[1]), c => c.charCodeAt(0)), nf = 'Portada ' + (E.act.replace(/[^\p{L}\p{N} -]+/gu, ' ').trim() || 'lista'); return ENPC ? bajarArchivo(Llevar.zip([[nf + '.jpg', j]]), nf + '.zip', 'application/zip') : bajarArchivo(j, nf + '.jpg', 'image/jpeg') }
  if (d.uri !== undefined) { const l = dividir(paraPasar(), E.div)[d.uri][1].map(conIds).filter(x => !x.d && idSp(x)), u = [...new Set(l.map(x => 'spotify:track:' + idSp(x)))]; let ok = true; try { await navigator.clipboard.writeText(u.join('\n')) } catch { ok = false } return avisar(ok ? `Copié ${plural(u.length, 'tema', 'temas')}. Ahora pegalos en Spotify con Ctrl + V.` : 'El navegador no dejó copiar.') }
  if (d.x === 'spotify') { if (creando) return; const k = E.act, gs = dividir(paraPasar(), E.div); if (!E.div) return aSpotify(k); if (gs.length > 12) return avisar(`Quedarían ${gs.length} playlists. Hago hasta 12 por vez: dividila de otra forma o sacá temas.`); const r = []; for (const [g, l] of gs) { await aSpotify(k + ' · ' + g, l.slice()); r.push(msj); if (!/^Playlist/.test(msj)) break } msj = r.join(' '); return pintar() }



};
const suave = f => document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches && !document.hidden ? document.startViewTransition(f) : f();
addEventListener('hashchange', () => suave(() => { n = 100; temaSel = null; elegido = ''; ancla = null; msj = ''; if (dem) { Demo.parar(); dem = null; pintarDemo() } borrar = forzar = matar = false; pintar(); scrollTo(0, 0) }));
const seguirInicio = () => { location.hash = hayCuenta && !ses() && !traer('sincuenta', false) ? 'cuenta' : VISTAS.includes(E.ini) ? E.ini : 'novedades' };
const vistos = traer('vistos', null);
/* Búsqueda en internet: arranca sola al elegir un género, para el año, mes, semana o día que se está mirando. */
const hechas = new Map(), reintentos = new Map(); let ultima = '', pedido = 0, llaves = null, enCursoB = '';
const llaveT = t => plano(t.t).replace(/\s*[([](feat|ft|con|with)\b.*$/, '').trim() + '|' + plano(t.a).split(/\s*(?:,|&| x | feat\.? | y sus )\s*/)[0];
function rango() {
  const fin = m => m + '-' + new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
  if (vista() === 'novedades') {
    const p = E.pd; if (p === 'todas') return ['', '', 'todos los años']; const k = ancla || clavePer(D.dia, p);
    return p === 'dia' ? [k, k, k.split('-').reverse().join('/')] : p === 'semana' ? [k, masDias(k, 6), titPer(k, p).toLowerCase()] : p === 'mes' ? [k + '-01', fin(k), titPer(k, p).toLowerCase()] : [k + '-01-01', k + '-12-31', k];
  }
  if (!E.an) return ['', '', 'todos los años'];
  if (E.an === 'antes') { const c = +D.dia.slice(0, 4) - 30; return ['1900-01-01', c + '-12-31', 'antes de ' + (c + 1)] }
  if (E.me) return [E.an + '-' + E.me + '-01', fin(E.an + '-' + E.me), MES[E.me - 1] + ' de ' + E.an];
  return [E.an + '-01-01', E.an + '-12-31', E.an];
}
// Suma lo encontrado al catálogo. Si el tema ya estaba con un género preciso, ese manda; si era uno vago, le agrega este.
const VAGOS = new Set(['Otros', 'Latina', 'Pop latino', 'Electrónica', 'Músicas del mundo']);
function sumarHallados(l, g) {
  if (!llaves || llaves.n !== D.temas.length) { llaves = new Map(); D.temas.forEach(t => { const k = llaveT(t); if (!llaves.has(k)) llaves.set(k, t) }); llaves.n = D.temas.length }
  let c = 0;
  for (const x of normal(l)) {
    if (!x.t || !x.a || !x.f || x.f > D.dia) continue;
    const k = llaveT(x), v = llaves.get(k);
    if (v) { if (g !== 'Otros' && v.g !== g && !v.gs?.includes(g) && (VAGOS.has(v.g) || !D.temas.some(t => t.g === g))) { (v.gs ??= []).push(g); c++ } if (!v.c && !v.yt && x.c) v.c = x.c; continue }
    if (Buscador.reedicion(x.t, x.f)) continue;
    const t = { ...x, id: k, g, s: [], i: {} }; D.temas.push(t); llaves.set(k, t); c++;
  }
  llaves.n = D.temas.length; return c;
}
const letrero = (h = '') => { $('busq').hidden = !h; if ($('busq').innerHTML !== h) $('busq').innerHTML = h };
const guardarHallados = (k, l) => { try { const m = traer('hallados', []).filter(x => x[0] !== k); m.unshift([k, Date.now(), l.slice(0, 150)]); while (m.length) { try { localStorage.setItem('radar-hallados', JSON.stringify(m.slice(0, 20))); return } catch { m.pop() } } } catch {} };
// Lo escrito también se busca en internet: suma lo que falte en el catálogo.
async function buscarTexto(x, otra) {
  const clv = 'texto|' + plano(x) + '|' + E.pais; ultima = clv; if (enCursoB === clv) return; const yo = ++pedido, sigue = () => yo === pedido;
  if (hechas.has(clv) && !otra) { enCursoB = ''; return letrero(hechas.get(clv)) }
  enCursoB = clv; letrero(); await new Promise(r => setTimeout(r, 1100)); if (!sigue()) return;
  letrero(`🔎 Buscando “${esc(x)}” en internet…`); let fin;
  try {
    const q = leerQ(x), l = (await Buscador.texto(x, E.pais)).filter(y => Mezclar.puntaje(q, Mezclar.texto(y))), G = {}; if (!sigue()) return; for (const y of l) (G[y.g] ??= []).push(y);
    let c = 0; for (const [g, m] of Object.entries(G)) c += sumarHallados(m, g); if (c) { listarGeneros(); corrige = fichasC = null; qLeidaDe = ''; }
    fin = c ? `✓ Sumé ${plural(c, 'canción', 'canciones')} de internet con “${esc(x)}”.` : ''; hechas.set(clv, fin); enCursoB = ''; if (c) pintar();
  } catch { if (!sigue()) return; enCursoB = ''; fin = 'No pude buscar en internet. <button data-x="rebuscar">Probar ahora</button>' }
  letrero(fin);
}
async function buscarAfuera(otra) {
  if (typeof Buscador !== 'object') return;
  const xq = $('q').value.trim(); if (xq && ['novedades', 'ranking', 'vuelven'].includes(vista())) { pedido++; enCursoB = ultima = ''; return letrero(`Acá buscás solo en esta sección. <button data-x="todo">Buscar “${esc(xq)}” en todo el catálogo</button>`) }
  if (propia && completo && vista() === 'canciones' && xq.length > 2 && loEscrito().pal.length && !generoQ()) return buscarTexto(xq, otra);
  if (!propia) return letrero(vista() === 'canciones' && E.gen.length && !$('q').value.trim() ? 'Estás viendo lo que hay en el catálogo. Para buscar más en internet, abrí <a href="https://ricchard455.github.io/radar-musical/#canciones" target="_blank" rel="noopener">la página de Radar musical</a>.' : '');
  if (!completo) return;
  if (!['canciones', 'novedades'].includes(vista()) || !E.gen.length || $('q').value.trim()) { pedido++; enCursoB = ultima = ''; return letrero() }
  const [desde, hasta, cuando] = rango(), pais = '', gs = [...E.gen], clv = JSON.stringify([gs, desde, hasta, pais]);
  ultima = clv; if (enCursoB === clv) return;
  const nombre = `${esc(gs.join(', '))}, ${esc(cuando)}`;
  if (hechas.has(clv) && !otra) { pedido++; enCursoB = ''; return letrero(hechas.get(clv)) }
  const yo = ++pedido, sigue = () => yo === pedido; enCursoB = clv;
  letrero(`🔎 Buscando en internet: ${nombre}…`); await new Promise(r => setTimeout(r, 500)); if (!sigue()) return;
  let total = 0, mal = 0, medio = 0, cortado = false;
  const llego = (l, g) => { const c = sumarHallados(l, g); total += c; if (c && sigue()) { pintar(); letrero(`🔎 Buscando en internet: ${nombre}… Ya sumé ${N(total)}.`) } };
  for (const g of gs) {
    const k = ['3', g, desde, hasta, pais].join('|'), antes = otra ? null : traer('hallados', []).find(x => x[0] === k && Date.now() - x[1] < 7 * 864e5);
    if (antes) { llego(antes[2], g); continue }
    const junto = [], o = { g, desde, hasta, pais, tienda: E.pais, sigue, avance: l => llego(l, g) };
    const fuentes = [Buscador.itunes(o)]; if (desde) fuentes.push(Buscador.musicbrainz(o));
    const r = await Promise.allSettled(fuentes.map(p => p.then(l => { junto.push(...l); llego(l, g) })));
    if (r.some(x => x.status === 'rejected' && x.reason?.corte)) { cortado = true; break }
    if (r[0].status === 'rejected') mal++; else if (r[1]?.status === 'rejected') medio++;
    if (r.every(x => x.status === 'fulfilled')) guardarHallados(k, junto);
  }
  if (cortado || !sigue()) return;
  enCursoB = ''; if (total) listarGeneros();
  const falto = mal || medio, solo = Buscador.etiquetas(gs[0])[1] || pais, quedan = falto && (reintentos.get(clv) || 0) < 4;
  const fin = (total ? `✓ Sumé ${plural(total, 'lanzamiento', 'lanzamientos')} de internet: ${nombre}.` : falto ? `Por ahora no encontré más de ${nombre} en internet.` : `✓ Busqué en internet ${nombre} y no hay más de lo que ves.`)
    + (falto ? ` ${mal || solo ? 'La fuente está ocupada' : 'Una de las dos fuentes está ocupada'}${quedan ? '; sigo probando solo.' : '.'} <button data-x="rebuscar">Probar ahora</button>` : '') + (desde ? '' : ' Elegí un año para buscar a fondo.');
  if (quedan) { reintentos.set(clv, (reintentos.get(clv) || 0) + 1); setTimeout(() => { if (sigue() || ultima === clv) buscarAfuera(true) }, 45000) }
  hechas.set(clv, fin);
  letrero(fin);
}
$('barel').onclick = e => { const b = e.target.closest('button'); if (b) accionElegir(b.dataset.el) };
// Al escribir en el celular, el cuadro sube para que las sugerencias no queden atrás del teclado.
$('lista').addEventListener('focusin', e => { if (e.target.id === 'mzq' && CEL.matches) setTimeout(() => $('mzq')?.closest('.arm').scrollIntoView({ block: 'start', behavior: 'smooth' }), 250) });
let esperaS = 0; $('lista').addEventListener('input', e => { if (e.target.id === 'mzq') { clearTimeout(esperaS); esperaS = setTimeout(() => { if (!$('mzq')) return; sugeridas = sugerir($('mzq').value); $('mzs').innerHTML = verSugeridas() }, 180) } if (e.target.id === 'vid') { E.vid = +e.target.value; document.documentElement.style.setProperty('--vid', E.vid) } });
$('barel').onchange = () => barraElegir();
$('busq').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.x === 'todo' ? buscarEnTodo() : buscarAfuera(true) };
function listarGeneros() {
  // Cuenta igual que filtra Canciones, así el número de la lista es el que después se ve.
  const c = {}; for (const t of D.temas) if (!t.nav) for (const g of generosDe(t)) c[g] = (c[g] || 0) + 1; for (const t of DJ) c[t.g] ??= 0;
  const primero = ['Cuarteto', 'Cumbia', 'RKT y turreo', 'Cachengue', 'Trap y rap', 'Reggaetón y urbano', 'Rock nacional', 'Folklore', 'Tango', 'Pop', 'Rock', 'Electrónica'].filter(g => c[g]);
  const op = g => `<option value="${esc(g)}">${esc(g)}${c[g] ? ` (${N(c[g])})` : ''}</option>`, otros = Object.keys(c).filter(g => !primero.includes(g) && !Buscador.ELECTRO.includes(g) && g !== 'Otros').sort((a, b) => a.localeCompare(b));
  $('gen').innerHTML = `<option value="">Elegir de la lista…</option><option value="*">Todos los géneros</option><optgroup label="Más usados">${primero.map(op).join('')}</optgroup><optgroup label="Electrónica, por subgénero">${Buscador.ELECTRO.map(g => `<option value="${esc(g)}">${esc(g)}${c[g] ? ` (${N(c[g])})` : ''}</option>`).join('')}</optgroup><optgroup label="Todos, de la A a la Z">${otros.map(op).join('')}${c.Otros ? op('Otros') : ''}</optgroup>`;
}
const subgen = new Map(), ponerSub = () => { if (subgen.size) for (const t of D.temas) { const g = subgen.get(nomArt(t.a)) || subgen.get(nomArt(t.a.split(/,|&/)[0])); if (g && (t.g === 'Electrónica' || t.g === 'Otros' || Buscador.ELECTRO.includes(t.g) || Buscador.LIBRES.includes(g))) t.g = g } mediaG = fichasC = null };
let completo = false, fondoPedido = false, traerFondo = () => {};
// En el celular el catálogo de 30 años (varios MB) se baja recién al buscar o entrar en Canciones.
const faltaFondo = () => !fondoPedido && (vista() === 'canciones' || (vista() === 'novedades' && E.pd === 'todas') || (vista() === 'ranking' && deListas()) || (vista() === 'dj' && subDJ === 'mash') || !!$('q').value.trim() || E.gen.length > 0);
// Los datos bajados se revisan uno por uno: lo que no tiene la forma esperada no llega a la pantalla.
const FECHA = /^\d{4}(-\d\d(-\d\d)?)?$/, num = x => x == null || Number.isFinite(x);
const normal = l => (Array.isArray(l) ? l : []).filter(t => {
  if (!t || typeof t.t !== 'string' || typeof t.a !== 'string') return false;
  if (t.f && !FECHA.test(t.f)) t.f = null; if (t.c && typeof t.c !== 'string') delete t.c; if (t.yt && !/^[\w-]{11}$/.test(t.yt)) delete t.yt; if (t.sp && !/^[A-Za-z0-9]{22}$/.test(t.sp)) delete t.sp;
  for (const k of ['b', 'r', 'rt', 'vt', 'antesDe']) if (!num(t[k])) delete t[k];
  if (t.q && !qOk(t.q)) delete t.q;
  if (t.h && !(Array.isArray(t.h) && t.h.every(x => typeof x === 'string' && x.length < 20))) delete t.h;
  t.g = String(t.g ?? 'Otros'); if (t.g === 'Drum and bass y dubstep') t.g = 'Drum and bass'; t.s = (Array.isArray(t.s) ? t.s : []).filter(s => typeof s.k === 'string' && s.p > 0 && s.tot > 0 && ['p', 'tot', 'c', 'r', 'ac', 'v', 'd'].every(k => num(s[k])) && (!s.dd || FECHA.test(s.dd))); t.i ??= {}; t.tipo = t.tipo === 'disco' ? 'disco' : 'tema'; return true;
});
// La pantalla con el logo se va cuando ya hay algo para ver.
const abierta = () => { const a = $('abrir'); if (!a) return; a.classList.add('listo'); setTimeout(() => a.remove(), 450) };
function arrancar() {
  const rec = D.temas.filter(t => t.f && !t.fa && t.f >= String(D.dia.slice(0, 4) - 1));
  if (vistos) { const s = new Set(vistos); nuevos = rec.filter(t => !s.has(t.id)) }
  guardar('vistos', rec.map(t => t.id));
  listarGeneros();
  const u = D.temas.filter(t => dia(t) && dias(t.f) >= 0 && dias(t.f) < 7).length, [dd, mm] = fechaCorta(D.dia);
  const viejo = (Date.now() - Date.parse(D.generado)) / 864e5 > 2;
  $('res').textContent = `${u} estrenos en los últimos 7 días. Datos del ${dd} de ${mm}${viejo ? '; hace más de dos días que no se actualiza' : ''}.`;
  pintar(); abierta();
}
const bajar = f => fetch(f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw r.status; return r.json() });
Promise.all([bajar('data/radar.json'), bajar('data/dj.json').catch(() => []), bajar('data/fechas.json').catch(() => ({}))]).then(([d, v, fe]) => {
  d.temas = normal(d.temas); for (const [k, f] of Object.entries(fe)) if (FECHA.test(f)) fechas0[k] = f; ponerFechas(d.temas); if (!/^\d{4}-\d\d-\d\d$/.test(d.dia)) throw 0; D = d; DJ = normal(v); E.gen = E.gen.map(g => Buscador.canonico(g) || ({ 'Rock e indie': 'Rock', 'Latina (sin precisar)': 'Latina' })[g] || g);
  if (hayCuenta) {
    const l = Cuenta.enlace();
    if (l?.tipo === 'recovery') { modo = 'nueva'; permiso = l.t } else if (l) aviso = l.tipo === 'error' ? 'Ese enlace ya se usó o venció. Pedí otro.' : 'Email confirmado. Ya podés entrar.';
    else if (!ses() && !traer('sincuenta', false) && !location.hash) history.replaceState(null, '', '#cuenta');
    addEventListener('storage', e => { if (e.key === 'radar-sesion' && !!e.oldValue !== !!e.newValue) location.reload() });
  }
  // La primera vez se pregunta dónde vive. Se propone el país del idioma del navegador, sin guardarlo hasta que lo confirme.
  if (!E.pais && !traer('sinlugar', false) && (!location.hash || location.hash === '#cuenta') && modo === 'entrar' && !aviso) { history.replaceState(null, '', '#lugar'); try { const c = new Intl.Locale(navigator.language).region; if (c && Object.hasOwn(LUGARES, c)) { E.pais = c; E.z = 'pais' } } catch {} }
  for (const [k, v] of Object.entries(traer('tonos', {}))) if (Array.isArray(v) && (v[0] === null || Rueda.ok(v[0])) && v[1] >= 0 && v[1] < 260) medidas0[k] = v;
  ponerTonos(); arrancar(); traerLugar(); conectar();
  bajar('data/medidas.json').then(x => { for (const [k, v] of Object.entries(x)) if (Array.isArray(v) && (v[0] === null || Rueda.ok(v[0])) && v[1] >= 0 && v[1] < 260) medidas0[k] = v; ponerTonos(); if (!['cuenta', 'ajustes', 'lugar', 'descargar'].includes(vista())) pintar() }).catch(() => {});
  bajar('data/tonos.json').then(x => { for (const [k, q] of Object.entries(x)) if (Array.isArray(q) && q.length === 5 && Rueda.ok(q[0]) && q.slice(1).every(Number.isFinite)) tonos[k] = q; ponerTonos(); if (!['cuenta', 'ajustes', 'lugar', 'descargar'].includes(vista())) pintar() }).catch(() => {});
  // Los artistas de referencia mandan: lo que ya estaba como “Electrónica” o “House” pasa a su subgénero.
  bajar('data/electronica.json').then(x => { for (const [g, l] of Object.entries(x)) if (Buscador.ELECTRO.includes(g) && Array.isArray(l)) for (const [a] of l) subgen.set(nomArt(String(a)), g); ponerSub(); listarGeneros(); if (!['cuenta', 'ajustes', 'lugar', 'descargar'].includes(vista())) pintar() }).catch(() => {});
  // El resto del catálogo llega después, sin frenar la primera pantalla.
  traerFondo = () => { if (fondoPedido) return; fondoPedido = true; bajar('data/fondo.json').then(f => { sacarPais(); const ya = new Set(D.temas.map(t => t.id + t.tipo)); const nf = normal(f); ponerFechas(nf); D.temas = D.temas.concat(nf.filter(t => !ya.has(t.id + t.tipo))); completo = true; ponerSub(); ponerTonos(); ponerPais(); listarGeneros(); if (!['cuenta', 'ajustes', 'fuentes', 'lugar', 'descargar'].includes(vista())) pintar() }).catch(() => { completo = true; pintar() }); };
  if (PC || faltaFondo()) traerFondo();
}).catch(() => { abierta(); $('res').textContent = 'No se pudieron cargar los datos. Revisá la conexión y volvé a abrir la página.' });
Actualizar.alCambiar(() => { if ($('eact')) $('eact').textContent = Actualizar.estado() });
if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) navigator.serviceWorker.register('sw.js').catch(() => {});
Avisos.empezar();
}
