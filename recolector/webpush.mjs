// Avisos al celular (Web Push) sin librerías: cifrado aes128gcm (RFC 8291) y firma VAPID (RFC 8292).
import { createECDH, createCipheriv, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from 'node:crypto';
const b64 = b => Buffer.from(b).toString('base64url'), de = s => Buffer.from(s, 'base64url');
const hk = (ikm, sal, info, n) => Buffer.from(hkdfSync('sha256', ikm, sal, info, n));
export function claves() { const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), j = privateKey.export({ format: 'jwk' }); return { publica: b64(Buffer.concat([Buffer.from([4]), de(j.x), de(j.y)])), privada: j.d }; }
export function cifrar(texto, { p256dh, auth }, { sal = randomBytes(16), propia } = {}) {
  const e = createECDH('prime256v1'); propia ? e.setPrivateKey(de(propia)) : e.generateKeys();
  const suya = de(p256dh), mia = e.getPublicKey(); if (suya.length !== 65 || de(auth).length !== 16) throw new Error('suscripción inválida');
  const ikm = hk(e.computeSecret(suya), de(auth), Buffer.concat([Buffer.from('WebPush: info\0'), suya, mia]), 32);
  const c = createCipheriv('aes-128-gcm', hk(ikm, sal, 'Content-Encoding: aes128gcm\0', 16), hk(ikm, sal, 'Content-Encoding: nonce\0', 12));
  const cab = Buffer.alloc(5); cab.writeUInt32BE(4096); cab[4] = 65;
  return Buffer.concat([sal, cab, mia, c.update(Buffer.concat([Buffer.from(texto), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}
export function firma(destino, { publica, privada }, contacto, ahora = Date.now()) {
  const p = de(publica), key = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)), d: privada } });
  const t = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(destino).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: contacto }].map(x => b64(JSON.stringify(x))).join('.');
  return `vapid t=${t}.${b64(sign('sha256', Buffer.from(t), { key, dsaEncoding: 'ieee-p1363' }))}, k=${publica}`;
}
// Solo a los servidores de avisos de Google, Apple, Mozilla y Microsoft.
export const permitido = u => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && /^(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com)$/.test(x.hostname); } catch { return false; } };
export async function mandar(sub, dato, llaves, contacto, pedir = fetch) {
  if (!permitido(sub.extremo)) return 'borrar';
  const r = await pedir(sub.extremo, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Authorization: firma(sub.extremo, llaves, contacto), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'normal' }, body: cifrar(JSON.stringify(dato), { p256dh: sub.clave, auth: sub.auth }) });
  return r.ok ? 'ok' : r.status === 404 || r.status === 410 ? 'borrar' : 'falla';
}
