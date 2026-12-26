const test = require('node:test'), assert = require('node:assert');
const { INICIO, esPropia, vaAfuera } = require('../app/reglas.js');
test('adentro solo se abre la página propia', () => {
  assert.ok(esPropia(INICIO)); assert.ok(esPropia(INICIO + '#dj'));
  for (const u of ['http://ricchard455.github.io/radar-musical/', 'https://ricchard455.github.io/otra/', 'https://ricchard455.github.io.malo.com/radar-musical/', 'https://x@ricchard455.github.io/radar-musical/', 'file:///c:/x', 'javascript:1', '']) assert.ok(!esPropia(u), u);
});
test('afuera solo salen enlaces seguros', () => {
  for (const u of ['https://open.spotify.com/track/1', 'spotify:track:30T1Q5lsYzCEKzifUWwFWM', 'spotify:search:la%20konga']) assert.ok(vaAfuera(u), u);
  for (const u of ['http://x.com', 'file:///c:/windows/system32/calc.exe', 'ms-settings:', 'javascript:1', 'spotify:track:a b', 'https://a:b@x.com']) assert.ok(!vaAfuera(u), u);
});
test('solo se bajan archivos que arma la página', () => {
  const { descargaPropia: d } = require('../app/reglas.js'), b = 'blob:https://ricchard455.github.io/1';
  assert.ok(d(b, 'Radar para Serato.zip')); assert.ok(d(b, 'Radar musical.csv'));
  assert.ok(!d(b, 'x.exe')); assert.ok(!d('blob:https://malo.com/1', 'x.zip')); assert.ok(!d('https://ricchard455.github.io/x.zip', 'x.zip'));
});
