// En la Windows de GitHub: instala el programa de verdad, lo abre y comprueba que cargue. Si algo falla, no se publica.
const { spawnSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
if (process.platform !== 'win32') process.exit(0);
const fin = m => { console.error('NO SE PUBLICA: ' + m); process.exit(1) };
const i = spawnSync(path.resolve('dist/Radar-musical-Windows.exe'), ['/S'], { timeout: 180000 });
if (i.status !== 0) fin('el instalador terminó con ' + i.status);
const dir = path.join(process.env.LOCALAPPDATA, 'Programs'), exe = fs.readdirSync(dir).map(d => path.join(dir, d, 'Radar musical.exe')).find(f => fs.existsSync(f));
if (!exe) fin('no encontré el programa instalado');
const a = spawnSync(exe, ['--prueba'], { timeout: 120000, stdio: 'inherit' });
if (a.status !== 0) fin('el programa instalado terminó con ' + a.status);
console.log('Instalado y abierto bien: ' + exe);
