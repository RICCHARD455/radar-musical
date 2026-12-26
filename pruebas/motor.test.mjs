import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, createDecipheriv, hkdfSync, createPublicKey, verify } from 'node:crypto';
import { crearMotor, turno } from '../recolector/motor.mjs';
import { cifrar, claves, firma, permitido } from '../recolector/webpush.mjs';
import { anotarVistos, elegir, avisar } from '../recolector/avisos.mjs';
const de = s => Buffer.from(s, 'base64url');
test('si un agente falla, los demás siguen y queda anotado', async () => {
  const m = crearMotor({ previo: { agentes: { tops: { ok: 1, cuando: 'antes', nota: 'x' } } }, decir: () => {} }); assert.equal(await m.agente('fechas', async () => { throw new Error('red') }), null); await m.agente('oido', async () => ({ hechas: 3, nota: '3' }));
  const a = m.resumen().agentes; assert.deepEqual([a.fechas.ok, a.oido.ok, a.oido.hechas, a.tops.cuando], [0, 1, 3, 'antes']);
});
test('en seis vueltas pasan todos los artistas', () => { const l = [...Array(50).keys()], v = new Set(); for (let i = 0; i < 6; i++) turno(l, 6, i * 72e5).forEach(x => v.add(x)); assert.equal(v.size, 50) });
test('cifrado: da exactamente el ejemplo del estándar RFC 8291', () => {
  const r = cifrar('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { sal: de('DGv6ra1nlYgDCS1FRnbzlw'), propia: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' });
  assert.equal(r.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('la firma se comprueba con la clave pública', () => {
  const k = claves(), [, t, p] = /^vapid t=(.+), k=(.+)$/.exec(firma('https://web.push.apple.com/abc', k, 'https://x.y/')), [a, b, s] = t.split('.'), q = de(p);
  assert.equal(JSON.parse(de(b)).aud, 'https://web.push.apple.com'); assert.ok(verify('sha256', Buffer.from(a + '.' + b), { key: createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: q.subarray(1, 33).toString('base64url'), y: q.subarray(33).toString('base64url') } }), dsaEncoding: 'ieee-p1363' }, de(s)));
});
test('solo se manda a servidores de avisos conocidos', () => { for (const u of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.malo.com/x', 'https://127.0.0.1/x', 'https://web.push.apple.com:8080/x', 'nada']) assert.ok(!permitido(u), u); assert.ok(permitido('https://fcm.googleapis.com/fcm/send/x')) });
const T = (id, a, g, m = {}) => ({ id, t: id, a, g, f: '2026-12-26', s: [], ...m }), AHORA = new Date('2026-12-26T18:00:00Z'), S = (gustos, m = {}) => ({ gustos, zona: 'America/Argentina/Cordoba', ultimo: '2026-12-26T10:00:00Z', ...m });
test('la primera vez no avisa nada; después, solo lo nuevo', () => {
  const v = {}; assert.equal(anotarVistos([T('a', 'A', 'Pop')], v, '2026-12-26', '2026-12-26T12:00:00Z'), true); assert.equal(anotarVistos([T('a', 'A', 'Pop'), T('b', 'B', 'Pop'), T('c', 'C', 'Pop', { f: '2026-11-01' })], v, '2026-12-26', '2026-12-26T14:00:00Z'), false);
  assert.deepEqual(v, { a: '2000', b: '2026-12-26T14:00:00Z' }); assert.deepEqual(elegir(S({ gen: ['Pop'] }), [T('a', 'A', 'Pop'), T('b', 'B', 'Pop')], v, {}, AHORA), { t: 'Estreno de B', b: 'b · Pop', u: './#novedades' });
});
test('respeta gustos, horario y frecuencia', () => {
  const t = [T('q', "La K'onga & Otro", 'Cuarteto', { cba: 1 }), T('w', 'Wade', 'Tech house'), T('z', 'Z', 'Rock')], v = { q: '2026-12-26T15:00:00Z', w: '2026-12-26T15:00:00Z', z: '2026-12-26T15:00:00Z' }, F = { Electrónica: ['Tech house'] };
  assert.equal(elegir(S({ gen: ['Tango'] }), t, v, F, AHORA), null); assert.equal(elegir(S({ art: ['la k’onga'] }), t, v, F, AHORA).t, "Estreno de La K'onga"); assert.equal(elegir(S({ gen: ['Electrónica'], cba: true }), t, v, F, AHORA).t, '2 estrenos para vos');
  assert.equal(elegir(S({ gen: ['Rock'] }), t, v, F, new Date('2026-12-27T03:00:00Z')), null); assert.equal(elegir(S({ gen: ['Rock'], cada: 'dia' }), t, v, F, AHORA), null); assert.ok(elegir(S({ gen: ['Rock'], cada: 'dia' }, { ultimo: '2026-12-25T18:00:00Z' }), t, v, F, AHORA)); assert.equal(elegir(S({ gen: ['Rock'] }, { ultimo: '2026-12-26T16:00:00Z' }), t, v, F, AHORA), null);
});
test('manda de punta a punta: crea la clave, cifra para cada celular y da de baja al que ya no existe', async () => {
  const tel = createECDH('prime256v1'); tel.generateKeys(); const auth = Buffer.alloc(16, 7), sub = (id, e) => ({ id, extremo: 'https://fcm.googleapis.com/' + e, clave: tel.getPublicKey().toString('base64url'), auth: auth.toString('base64url'), ...S({ gen: ['Pop'] }) }), h = []; let llego, pub;
  const pedir = async (u, o = {}) => { const j = (x, status = 200) => ({ ok: status < 300, status, text: async () => x === undefined ? '' : JSON.stringify(x) }); if (u.includes('fcm')) { if (u.endsWith('viejo')) return j(undefined, 410); llego = o.body; return j(undefined, 201) } h.push([o.method || 'GET', u.split('/v1/')[1].split('?')[0]]); return u.includes('claves_push') ? j(o.method ? undefined : []) : o.method ? j(undefined) : j(u.includes('id=gt') ? [] : [sub('1', 'bien'), sub('2', 'viejo')]) };
  const x = await avisar({ llave: 'sb_secret_x', temas: [T('n', 'N', 'Pop')], vistos: { n: '2026-12-26T15:00:00Z' }, familias: {}, guardarPublica: async k => { pub = k }, pedir, ahora: AHORA });
  assert.deepEqual(x, { total: 2, mandados: 1, bajas: 1, fallas: 0 }); assert.equal(pub.length, 87); assert.deepEqual(h.map(y => y[0]), ['GET', 'POST', 'GET', 'PATCH', 'DELETE', 'GET']);
  const sal = llego.subarray(0, 16), suya = llego.subarray(21, 86), hk = (i, s, f, n) => Buffer.from(hkdfSync('sha256', i, s, f, n)), ikm = hk(tel.computeSecret(suya), auth, Buffer.concat([Buffer.from('WebPush: info\0'), tel.getPublicKey(), suya]), 32), d = createDecipheriv('aes-128-gcm', hk(ikm, sal, 'Content-Encoding: aes128gcm\0', 16), hk(ikm, sal, 'Content-Encoding: nonce\0', 12)); d.setAuthTag(llego.subarray(-16));
  assert.equal(JSON.parse(Buffer.concat([d.update(llego.subarray(86, -16)), d.final()]).subarray(0, -1)).t, 'Estreno de N');
});
