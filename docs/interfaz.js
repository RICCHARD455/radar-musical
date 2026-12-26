// Toda la pantalla se arma acá, en JavaScript: los estilos y la estructura. El archivo .html solo carga los programas.
{
const estilos = `
@font-face{font-family:Unbounded;font-weight:200 900;src:url(letras/unbounded-latin-wght-normal.woff2) format("woff2");font-display:swap}
@font-face{font-family:Onest;font-weight:100 900;src:url(letras/onest-latin-ext-wght-normal.woff2) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F;font-display:swap}
@font-face{font-family:Onest;font-weight:100 900;src:url(letras/onest-latin-wght-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122;font-display:swap}
:root{color-scheme:light dark;--bg:light-dark(#e9ebf0,#12141b);--sup:light-dark(#fff,#1c1f29);--ink:light-dark(#14161f,#eef0f7);--mut:light-dark(#555b6e,#a0a6ba);--line:light-dark(#d3d7e1,#2f3442);--gris:light-dark(#dfe2ea,#2a2e3b);--n1:oklch(.78 .14 150);--n2:oklch(.85 .16 122);--n3:oklch(.89 .16 98);--n4:oklch(.82 .15 72);--n5:oklch(.74 .17 47);--n6:oklch(.62 .22 25)}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 Onest,system-ui,sans-serif;overflow-x:clip;-webkit-tap-highlight-color:transparent}
h1,h2,h3{font-family:Unbounded,system-ui,sans-serif;font-weight:600;line-height:1.15;margin:0;letter-spacing:-.02em;text-wrap:balance}
button,select,input,textarea{font:inherit;color:inherit}button{cursor:pointer}ol,ul{list-style:none;margin:0;padding:0}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}

#marco{display:grid;grid-template-columns:232px minmax(0,1fr);max-width:1560px;margin:auto}
#lado{position:sticky;top:0;height:100dvh;overflow:auto;padding:24px 20px;display:flex;flex-direction:column;gap:22px}
.marca{display:flex;align-items:center;gap:12px}.marca svg{width:46px;height:46px;flex:none}.marca h1{font-size:18px}
nav{display:grid;gap:2px}nav a{color:var(--mut);text-decoration:none;font-weight:600;padding:11px 14px;border-radius:12px;min-height:44px}
nav a:hover{color:var(--ink)}nav a[aria-current]{background:var(--ink);color:var(--bg)}
.zona{display:grid;gap:12px}.zona label{font-size:14px;font-weight:600;color:var(--mut)}
select,input[type=search],input[type=text],input[type=email],input[type=password],textarea{min-height:44px;border:1px solid var(--line);border-radius:12px;background:var(--sup);padding:8px 12px;font-size:16px;max-width:100%}
.zona select{display:block;width:100%;margin-top:4px;color:var(--ink);font-weight:600}
.zona button{min-height:44px;border:1px solid var(--line);border-radius:12px;background:none;font-weight:600;padding:8px 12px}.zona button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
.pie{margin-top:auto;display:grid;gap:8px}.bots{display:flex;gap:8px}.bots a{flex:1;text-align:center;color:inherit;text-decoration:none;font-weight:600;border:1px solid var(--line);border-radius:12px;padding:10px;min-height:44px}.bots a[aria-current]{background:var(--ink);color:var(--bg)}
.res{margin:0;font-size:14px;color:var(--mut)}
#cuerpo{display:grid;grid-template-columns:minmax(0,1fr);gap:24px;padding:24px 24px 60px 4px}
@media(min-width:1180px){#cuerpo:has(#mesa:not([hidden])){grid-template-columns:minmax(0,1fr) 330px}}

.fil{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;margin-bottom:14px}.fil>*{grid-column:1/-1}.fil>.fila1{grid-column:1}.fil>details:not([open]){grid-column:2;grid-row:1}#topsel{display:none}.fila1{display:flex;gap:10px}.fila1 #q{flex:1}.fil details>summary{list-style:none;cursor:pointer;font-weight:600;min-height:44px;padding:10px 16px;border:1px solid var(--line);border-radius:12px;background:var(--sup)}.fil details>summary::-webkit-details-marker{display:none}
.ctl{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;padding:6px 0}.ctl label{display:flex;gap:8px;align-items:center;font-size:15px;min-height:44px}
input[type=checkbox]{width:21px;height:21px;accent-color:var(--ink);flex:none}
.fg{display:flex;gap:8px;flex:1 1 240px;max-width:380px}.fg input{flex:1}.fg button,.gel button{border:0;background:var(--ink);color:var(--bg);border-radius:12px;min-height:44px;padding:6px 14px;font-weight:600}.gel{display:flex;flex-wrap:wrap;gap:8px}.gel:empty{display:none}.fil details[open]>summary{margin-bottom:6px}.fil summary{width:max-content}
#busq{background:var(--sup);border-radius:12px;padding:10px 14px;margin:0 0 12px;font-weight:500}#busq button{border:0;background:none;text-decoration:underline;font-weight:600;min-height:32px}

h2{font-size:clamp(21px,2.4vw,28px);margin:16px 0 6px}.nota{color:var(--mut);margin:0 0 12px;max-width:68ch;font-size:15px}
.seg{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px;align-items:center}.seg b{font-size:14px;color:var(--mut);font-weight:600;flex:0 0 78px}
.seg button,.bt{border:1px solid var(--line);background:var(--sup);border-radius:12px;min-height:44px;padding:8px 15px;font-weight:600;color:inherit;text-decoration:none;display:inline-block}
.seg button:hover,.bt:hover{border-color:var(--ink)}.seg button[aria-pressed=true],.bt.p{background:var(--ink);color:var(--bg);border-color:var(--ink)}button:disabled{opacity:.4;cursor:default}
@media(max-width:700px){.seg.tops{display:none}#topsel{display:block;width:100%;font-weight:600}}

#lista ol.l{background:var(--sup);border-radius:18px;overflow:hidden}
.tema{display:grid;grid-template-columns:52px 60px minmax(0,1fr) 122px 186px auto;gap:4px 14px;align-items:center;padding:10px 16px 10px 8px;border-top:1px solid var(--line);content-visibility:auto;contain-intrinsic-size:auto 86px}
.tema:first-child{border-top:0}.tema.sel{background:var(--gris)}
.pos{font:600 19px/1 Unbounded,sans-serif;text-align:center;font-variant-numeric:tabular-nums;letter-spacing:-.04em}.pos.lar{font-size:14px}.pos small{display:block;font:500 12px/1.2 Onest,sans-serif;letter-spacing:0;color:var(--mut);margin-top:4px}
.tapa{position:relative;display:grid;place-items:center;width:60px;height:60px;border-radius:10px;overflow:hidden;background:var(--gris);color:var(--mut);font-size:22px}.tapa img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.t{font-weight:700;font-size:17px;line-height:1.25;overflow-wrap:anywhere}.a{overflow-wrap:anywhere;font-size:15px}.d{font-size:14px;color:var(--mut);overflow-wrap:anywhere}.d b{color:var(--ink);font-weight:600}
mark{background:var(--ink);color:var(--bg);padding:1px 7px;border-radius:6px;font-weight:600;font-size:13px}
.med{display:grid;gap:5px;justify-items:start;font-size:14px}.bpm b{font:600 15px Unbounded,sans-serif;font-variant-numeric:tabular-nums}
.est6{display:inline-flex;gap:2px;align-items:center;color:var(--mut)}.est6 i{width:15px;height:15px;background:var(--gris);clip-path:polygon(50% 0,62% 35%,98% 35%,69% 57%,79% 91%,50% 70%,21% 91%,31% 57%,2% 35%,38% 35%)}
.n1{--c:var(--n1)}.n2{--c:var(--n2)}.n3{--c:var(--n3)}.n4{--c:var(--n4)}.n5{--c:var(--n5)}.n6{--c:var(--n6)}.est6 i.x{background:var(--c,var(--mut))}.int{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:500}.int::before{content:"";width:11px;height:11px;border-radius:50%;background:var(--c)}.mm{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px}
.mix{display:flex;align-items:center;gap:8px;border:0;background:none;padding:2px;border-radius:12px;text-align:left;min-height:56px}.rue{width:66px;height:66px;flex:none}.r0{fill:var(--r,var(--gris))}.tema.sel{--r:var(--line)}.sel .tapa,.sel .est6 i:not(.x){background:var(--line)}.sel .ac>*{border-color:var(--mut)}.rc{font:700 21px Onest,sans-serif;text-anchor:middle;fill:var(--ink)}
.va{display:grid;grid-template-columns:repeat(3,auto);justify-content:start;gap:3px;font-size:13px}.va span{grid-column:1/-1;color:var(--mut);line-height:1.2}.va b,.tn{color:#14161f;border-radius:6px;padding:1px 6px;font-size:13px;font-weight:700;text-align:center}
.ac{display:flex;gap:6px}.ac a,.ac button{display:grid;place-items:center;height:44px;border-radius:12px;font-weight:600;text-decoration:none;border:1px solid var(--line);background:none;color:inherit}.ac a{padding:0 13px}.ac button{width:44px}.ac a:hover,.ac button:hover{border-color:var(--ink)}.ac button[aria-pressed=true]{background:var(--ink);color:var(--bg)}.oida .t,.oida .a,.oida .tapa{opacity:.5}
.sv{grid-column:3/-1;font-size:14px;display:flex;flex-wrap:wrap;gap:6px}.sv a{border:1px solid var(--line);border-radius:10px;padding:8px 11px;color:inherit;text-decoration:none;min-height:38px;font-weight:500}
@media(max-width:1500px){.tema{grid-template-columns:48px 60px minmax(0,1fr) 122px 178px}.tema .med{grid-column:4}.tema .mix{grid-column:5}.tema>.ac{grid-column:4/-1;justify-content:end}.tema .t2{grid-row:1/3;grid-column:3}.tema .pos{grid-row:1/3}.tema .tapa{grid-row:1/3}}
@media(max-width:700px){.tema{grid-template-columns:58px minmax(0,1fr) auto;padding:12px 12px 12px 8px;gap:6px 10px;contain-intrinsic-size:auto 150px}.tema .pos{grid-column:1;grid-row:2}.tema .tapa{grid-column:1;grid-row:1;width:54px;height:54px;justify-self:center}.tema .t2{grid-column:2;grid-row:1}.tema .mix{grid-column:3;grid-row:1/3;align-self:start}.tema .med{grid-column:2;grid-row:2;display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}.tema .mix{flex-direction:column;gap:4px;padding:0}.tema .va{gap:2px;justify-items:center}.tema .va span{display:none}.tema .va b{font-size:12px;padding:0 4px}.tema>.ac{grid-column:2/-1;grid-row:3;justify-content:start}.sv{grid-column:1/-1}.pos{font-size:17px}}
#rap{display:flex;flex-wrap:wrap;gap:8px 28px}#rap>div{display:flex;align-items:center;gap:5px}#rap b{font-size:14px;color:var(--mut);font-weight:600;margin-right:6px}#rap button{min-width:44px;min-height:44px;border:1px solid var(--line);background:var(--sup);border-radius:12px;font-weight:600;padding:4px 8px}#rap button[aria-pressed=true]{background:var(--ink);color:var(--bg)}#rap .ci{border:3px solid transparent;color:#14161f;background:var(--c)}#rap .ci[aria-pressed=true]{background:var(--c);color:#14161f;border-color:var(--ink)}#rap .n6{color:#fff!important}@media(max-width:700px){#rap>div{width:100%}#rap b{flex:1;margin:0;font-size:13px}#rap button{min-width:0;width:40px;padding:4px 0;font-size:14px}}
.fix{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:8px}#mesa .fix .bt{width:auto}.fix label{font-weight:600}.fix input,.fix select{display:block;width:92px;background:var(--bg)}#mesa details .bt{margin-top:6px}
.movil{display:none;margin:0 0 12px}@media(max-width:1179px){.movil{display:block}}#sigue{height:1px}.fin{text-align:center;color:var(--mut);padding:18px;font-size:14px}.vacio{background:var(--sup);padding:22px;border-radius:18px;margin:14px 0}

#mesa{position:sticky;top:24px;align-self:start;max-height:calc(100dvh - 48px);overflow:auto;background:var(--sup);border-radius:22px;padding:18px}
#mesa h2{font-size:18px;margin:0 0 2px;overflow-wrap:anywhere}#mesa h3{font-size:14px;margin:18px 0 6px}.rueg{width:100%;max-width:300px;display:block;margin:4px auto 12px}
.rueg g{cursor:pointer;outline:0}.rueg g path{opacity:.16;transition:opacity .2s}.rueg g.on path{opacity:1}.rueg g:hover path{opacity:.8}.rueg g:focus-visible path,.rueg g[aria-pressed=true] path{stroke:var(--ink);stroke-width:1.4}.rueg g text{font:700 5px Onest,sans-serif;text-anchor:middle;fill:var(--mut);pointer-events:none}.rueg g.on text{fill:#14161f}.rueg .yo path{stroke:var(--ink);stroke-width:1.6}
.cen{font:700 9px Unbounded,sans-serif;text-anchor:middle;fill:var(--ink)}.cen2{font:500 4.4px Onest,sans-serif;text-anchor:middle;fill:var(--mut)}
.bar{display:grid;grid-template-columns:78px 1fr 34px;gap:8px;align-items:center;font-size:14px;margin:4px 0}.bar i{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--ink) var(--v),var(--gris) var(--v))}.bar span:last-child{text-align:right;font-variant-numeric:tabular-nums}
.mez li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;border-top:1px solid var(--line);padding:9px 0;font-size:15px}.mez .ac a{padding:0 9px;font-size:14px}.links{display:flex;flex-wrap:wrap;gap:6px}.links a{border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:14px;color:inherit;text-decoration:none;min-height:38px}
#cerrar{display:none;float:right;width:44px;height:44px;border:0;background:var(--gris);border-radius:12px;font-size:20px}#mesa.con #cerrar{display:block}#mesa .bt{width:100%}
@media(max-width:1179px){#mesa{display:none}#mesa.con{display:block;position:fixed;z-index:20;inset:auto 0 0 0;max-height:86dvh;border-radius:22px 22px 0 0;padding-bottom:calc(20px + env(safe-area-inset-bottom));box-shadow:0 0 0 100vmax #0009;max-width:560px;margin:auto}#mesa .rueg{max-width:250px}}

.aviso{background:var(--sup);border-radius:18px;padding:16px 20px;margin:0 0 14px;font-size:15px}.aviso b{font-size:16px}.aviso li{padding:2px 0}
.paso{display:flex;gap:10px;align-items:center;margin:10px 0}.paso h2{flex:1;margin:0}.paso button{width:46px;height:46px;border-radius:12px;border:1px solid var(--line);background:var(--sup);font-size:22px}.paso select{font-weight:600}
.ver{font-size:14px}.ver summary{cursor:pointer;color:var(--mut);padding:8px 0;font-weight:600}
.arm{background:var(--sup);border-radius:18px;padding:18px 20px;margin:0 0 14px}.arm h2{margin:0 0 4px;font-size:20px}.arm select,.arm input[type=text],.cue input,.aju select,.aju textarea,.lug select{background:var(--bg)}
.mia li{display:grid;grid-template-columns:28px 48px 56px minmax(0,1fr) auto;gap:10px;align-items:center;border-top:1px solid var(--line);padding:6px 0}.mia .num{font:600 15px Unbounded,sans-serif}.mia .rue{width:52px;height:52px}.mia button{width:42px;height:44px;border:0;background:none;font-size:18px}@media(max-width:600px){.mia li{grid-template-columns:22px 48px minmax(0,1fr) auto;gap:8px}.mia .num{display:none}.mia button{width:34px}}
.aju{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}.aju section{background:var(--sup);border-radius:18px;padding:20px}.aju h2,.cue h2{margin:0 0 8px;font-size:19px}.aju label{display:flex;gap:10px;align-items:center;min-height:44px;font-weight:500}.aju textarea{width:100%;height:80px}.aju ol{padding-left:20px;list-style:decimal;margin:8px 0}.aju .lug label,.lug label{display:block;font-weight:600;margin:14px 0 4px}.lug select{width:100%}
.dos{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0 12px}.qr{background:#fff;border-radius:12px;padding:10px;width:min(100%,240px);margin:10px 0}.qr svg{display:block;width:100%;height:auto}.est{font-weight:600}.peligro{color:var(--n6)}
.hue{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--bg);border-radius:10px;padding:10px;font-size:14px;user-select:all}
.cue{max-width:460px;margin:20px auto;background:var(--sup);border-radius:18px;padding:22px}.cue label{display:block;font-weight:600;margin:12px 0 4px}.cue input{width:100%}.cue .bt{width:100%;margin-top:14px;text-align:center}.cue .lk{display:block;width:100%;border:0;background:none;text-decoration:underline;min-height:44px}.cue [role=status]{font-weight:600;margin:12px 0 0}
.cal{background:var(--sup);border-radius:18px;padding:14px 18px;margin:0 0 14px}.cal summary{font-weight:600;min-height:32px;cursor:pointer}.cal h3{margin:12px 0 6px;font-size:14px}.gri{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:5px}.gri.m{grid-template-columns:repeat(6,minmax(0,1fr))}.gri button{border:1px solid var(--line);background:none;border-radius:10px;min-height:50px;padding:4px 2px;font-weight:600;line-height:1.2}.gri small{display:block;font-weight:400;font-size:13px;color:var(--mut)}.gri button[aria-pressed=true],.gri button[aria-pressed=true] small{background:var(--ink);color:var(--bg)}.cal .anc{width:100%;grid-column:1/-1}
@media(max-width:900px){.gri{grid-template-columns:repeat(5,minmax(0,1fr))}.gri.m{grid-template-columns:repeat(4,minmax(0,1fr))}}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px 8px 10px 0;border-top:1px solid var(--line);vertical-align:top}th{font-size:14px;color:var(--mut)}
footer{padding:24px 0;color:var(--mut);font-size:15px}footer a{color:inherit;display:inline-block;padding:10px 0}

@media(max-width:900px){#marco{display:block}#lado{position:static;height:auto;padding:14px 16px 0;gap:12px}.marca svg{width:38px;height:38px}.pie{position:absolute;top:12px;right:16px;margin:0}.res{display:none}.bots a{padding:9px 12px;font-size:14px}.zona{grid-template-columns:1fr 1fr;gap:8px}.zona:has(#l-hv[hidden]){grid-template-columns:1fr}.zona label{font-size:0}.zona select{margin:0;font-size:16px}.marca h1{font-size:15px}.zona button{grid-column:1/-1}body:not([data-v=ranking]) .zona button{display:none}#cuerpo{padding:14px 16px 96px}
nav{position:fixed;z-index:10;bottom:0;inset-inline:0;display:flex;gap:0;background:var(--sup);border-top:1px solid var(--line);padding:6px 6px calc(6px + env(safe-area-inset-bottom))}nav a{flex:1 1 auto;text-align:center;padding:12px 2px;font-size:13.5px}}
`;
document.head.append(Object.assign(document.createElement('style'), { textContent: estilos }));
const opc = l => l.map(([v, x]) => `<option value="${v}">${x}</option>`).join('');
const niveles = ['Muy tranquila', 'Tranquila', 'Media', 'Movida', 'Intensa', 'Muy intensa'];
document.body.insertAdjacentHTML('afterbegin', `${Rueda.molde()}<div id="marco">
<header id="lado"><div class="marca"><svg viewBox="0 0 100 100" aria-hidden="true">${Rueda.grande('').replace(/^<svg[^>]*>|<text.*?<\/text>|<\/svg>$/g, '').replace(/ (role|tabindex|aria-\w+|data-tono)="[^"]*"/g, '')}</svg><h1>Radar musical</h1></div>
<nav aria-label="Secciones">${[['novedades', 'Novedades'], ['ranking', 'Tops'], ['canciones', 'Canciones'], ['vuelven', 'Vuelven'], ['dj', 'Mi lista']].map(([h, x]) => `<a href="#${h}">${x}</a>`).join('')}</nav>
<div class="zona" id="zona" role="group" aria-label="De dónde sos"><label for="hp">¿De dónde sos?<select id="hp"></select></label><label for="hv" id="l-hv">Provincia o estado<select id="hv"></select></label><button id="fuera" type="button" aria-pressed="false" hidden>Ver qué suena afuera</button></div>
<div class="pie"><p class="res" id="res">Cargando los datos…</p><div class="bots"><a href="#cuenta" id="cu" hidden>Entrar</a><a href="#ajustes" id="aj">Ajustes</a></div></div></header>
<div id="cuerpo"><main>
<div id="filtros" class="fil"><div class="fila1"><input type="search" id="q" placeholder="Buscar tema o artista" aria-label="Buscar tema o artista"></div><div id="gel" class="gel"></div>
<div id="rap"><div role="group" aria-label="Popularidad mínima"><b>Popularidad</b>${niveles.map((_, i) => `<button data-est="${i + 1}" aria-pressed="false" aria-label="${i + 1} ${i ? 'estrellas' : 'estrella'} o más">${i + 1}★${i < 5 ? '+' : ''}</button>`).join('')}</div><div role="group" aria-label="Intensidad"><b>Intensidad</b>${niveles.map((x, i) => `<button data-int="${i + 1}" class="ci n${i + 1}" aria-pressed="false" aria-label="${x}" title="${x}">${i + 1}</button>`).join('')}</div></div>
<details id="masf"><summary>Filtros</summary><div class="ctl"><label for="gen">Género <select id="gen"></select></label><form id="fg" class="fg"><input id="otro" type="search" enterkeyhint="search" autocapitalize="none" placeholder="O escribí cualquier género" aria-label="Escribir cualquier género"><button>Buscar</button></form></div>
<div class="ctl"><label>Se mezcla con <select id="ton">${opc([['', 'Cualquier tonalidad'], ...Rueda.TODAS.map(c => [c, `${c}, ${Rueda.NOTA[c]}`])])}</select></label><label id="l-ord">Ordenar <select id="ord">${opc([['z', 'Más escuchadas acá'], ['ac', 'Más escuchadas en total'], ['f', 'Más nuevas']])}</select></label><label>Escuchar en <select id="app"></select></label><label><input type="checkbox" id="oc"> Ocultar escuchadas</label></div></details></div>
<p id="busq" role="status" hidden></p><div id="lista"></div>
<footer><a href="#descargar" id="pdes">Descargar la app</a> · <a href="#fuentes">De dónde salen los datos</a></footer></main>
<aside id="mesa" aria-label="Mesa de mezcla"></aside></div></div>`);
}
