import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const leer = f => readFile(new URL('../docs/' + f, import.meta.url), 'utf8');
test('la versión anunciada es la misma que trae la página (si no, avisaría para siempre)', async () => {
  const v = JSON.parse(await leer('version.json')); assert.match(v.v, /^\d+\.\d+\.\d+$/); assert.ok((await leer('actualizar.js')).includes(`VERSION = '${v.v}'`)); assert.ok(v.novedades.every(x => x.length <= 120));
});
