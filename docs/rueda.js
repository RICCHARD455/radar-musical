// La rueda Camelot. Cada número tiene su color; la letra A (menor) va adentro y la B (mayor) afuera.
const Rueda = (() => {
  const TODAS = Array.from({ length: 12 }, (_, i) => [`${i + 1}A`, `${i + 1}B`]).flat();
  const NOTA = { '1A': 'La♭ menor', '2A': 'Mi♭ menor', '3A': 'Si♭ menor', '4A': 'Fa menor', '5A': 'Do menor', '6A': 'Sol menor', '7A': 'Re menor', '8A': 'La menor', '9A': 'Mi menor', '10A': 'Si menor', '11A': 'Fa♯ menor', '12A': 'Re♭ menor', '1B': 'Si mayor', '2B': 'Fa♯ mayor', '3B': 'Re♭ mayor', '4B': 'La♭ mayor', '5B': 'Mi♭ mayor', '6B': 'Si♭ mayor', '7B': 'Fa mayor', '8B': 'Do mayor', '9B': 'Sol mayor', '10B': 'Re mayor', '11B': 'La mayor', '12B': 'Mi mayor' };
  const ok = c => Object.hasOwn(NOTA, c ?? '');
  const num = c => parseInt(c), mod = n => (n + 11) % 12 + 1;
  const color = c => `oklch(${c.endsWith('A') ? '.7 .15' : '.82 .13'} ${(num(c) - 1) * 30 + 165})`;
  // Con qué se mezcla sin desafinar: la misma, la anterior, la siguiente y el mismo número con la otra letra.
  const combina = c => ok(c) ? [c, mod(num(c) - 1) + c.slice(-1), mod(num(c) + 1) + c.slice(-1), num(c) + (c.endsWith('A') ? 'B' : 'A')] : [];
  const pt = (r, g) => { const a = (g - 90) * Math.PI / 180; return (50 + r * Math.cos(a)).toFixed(2) + ' ' + (50 + r * Math.sin(a)).toFixed(2) };
  const gajo = (c, sale = 0) => { const m = num(c) % 12 * 30, a = m - 13.6, b = m + 13.6, [r, R] = c.endsWith('A') ? [23, 34.5] : [36, 47.5 + sale]; return `M${pt(r, a)}A${r} ${r} 0 0 1 ${pt(r, b)}L${pt(R, b)}A${R} ${R} 0 0 0 ${pt(R, a)}Z` };
  // Fondo gris que comparten todas las ruedas chicas: se dibuja una sola vez.
  const molde = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="rueda0" viewBox="0 0 100 100"><path class="r0" d="${TODAS.map(c => gajo(c)).join('')}"/></symbol></svg>`;
  const chica = c => `<svg class="rue" viewBox="0 0 100 100" aria-hidden="true"><use href="#rueda0"/>${ok(c) ? combina(c).map((x, i) => `<path d="${gajo(x)}" fill="${color(x)}"${i ? ' opacity=".55"' : ''}/>`).reverse().join('') : ''}<text x="50" y="${ok(c) ? 57 : 58}" class="rc">${ok(c) ? c : '?'}</text></svg>`;
  // La grande se toca: cada gajo filtra por lo que combina con esa tonalidad.
  const grande = (c, sel) => { const on = new Set(combina(c)); return `<svg class="rueg" viewBox="0 0 100 100" role="group" aria-label="Rueda Camelot">${TODAS.map(x => { const m = num(x) % 12 * 30, [px, py] = pt(x.endsWith('A') ? 28.7 : 41.7, m).split(' '); return `<g data-tono="${x}" role="button" tabindex="0" aria-pressed="${sel === x}" aria-label="${x}, ${NOTA[x]}" class="${!c || on.has(x) ? 'on' : ''}${x === c ? ' yo' : ''}"><path d="${gajo(x)}" fill="${color(x)}"/><text x="${px}" y="${+py + 1.9}">${x}</text></g>` }).join('')}<text x="50" y="${c ? 52 : 53}" class="cen">${c || 'Tono'}</text>${c ? `<text x="50" y="59" class="cen2">${NOTA[c]}</text>` : ''}</svg>` };
  return { TODAS, NOTA, ok, color, combina, molde, chica, grande };
})();
if (typeof module === 'object') module.exports = Rueda;
