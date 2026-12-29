// node preparar.mjs web        arma www/ con la página
// node preparar.mjs proyectos  pone ícono, versión y datos propios en los proyectos de Android y iPhone (después de "cap add")
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const aca = f => new URL(f, import.meta.url), docs = f => aca('../docs/' + f), leer = f => readFile(f, 'utf8');
const FUERA = new Set(['sw.js', 'manifest.webmanifest', 'data', 'icono-512.png', 'letras']);
const ADENTRO = ['radar.json', 'dj.json', 'fechas.json']; // para que abra aunque la primera vez no haya señal
async function web() {
  await rm(aca('www'), { recursive: true, force: true }); await mkdir(aca('www/data/'), { recursive: true }); await mkdir(aca('www/letras/'), { recursive: true });
  const base = docs('').pathname; await cp(docs(''), aca('www/'), { recursive: true, filter: s => !FUERA.has(s.slice(base.length).split('/')[0]) || s === base });
  for (const f of ADENTRO) await cp(docs('data/' + f), aca('www/data/' + f));
  for (const f of ['inter-latin-wght-normal.woff2', 'inter-latin-ext-wght-normal.woff2', 'LICENCIA-Inter.txt']) await cp(docs('letras/' + f), aca('www/letras/' + f));
  await cp(aca('nativo.js'), aca('www/nativo.js')); await cp(aca('node_modules/@capacitor/core/dist/capacitor.js'), aca('www/capacitor.js'));
  const h = await leer(aca('www/index.html')), n = h.replace('<script src="rueda.js">', '<script src="capacitor.js"></script><script src="nativo.js"></script><script src="rueda.js">').replace(/<link rel="manifest"[^>]*>/, '');
  if (n.length < h.length || !n.includes('nativo.js')) throw new Error('index.html cambió de forma: revisá preparar.mjs'); await writeFile(aca('www/index.html'), n);
}
const cambiar = async (f, ...pares) => { let s = await leer(aca(f)); for (const [a, b] of pares) { const n = s.replace(a, b); if (n === s) throw new Error(`${f}: no encontré ${a}`); s = n } await writeFile(aca(f), s) };
async function proyectos() {
  const v = JSON.parse(await leer(docs('version.json'))).v, num = String(Number(process.env.NUMERO) || 1);
  if (existsSync(aca('android'))) {
    await cp(aca('recursos/android/'), aca('android/app/src/main/res/'), { recursive: true }); await rm(aca('android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml'), { force: true });
    for (const d of await readdir(aca('android/app/src/main/res/'))) if (d.startsWith('drawable')) await rm(aca(`android/app/src/main/res/${d}/splash.png`), { force: true }); // la de fábrica; la nuestra es recursos/android/drawable/splash.xml
    await cambiar('android/app/build.gradle', [/versionCode 1\b/, 'versionCode ' + num], [/versionName "1.0"/, `versionName "${v}"`],
      // Se firma solo si están las llaves cargadas en GitHub.
      [/ {4}buildTypes \{\n {8}release \{/, `    signingConfigs {\n        release {\n            if (System.getenv('ANDROID_LLAVE_ARCHIVO')) {\n                storeFile file(System.getenv('ANDROID_LLAVE_ARCHIVO'))\n                storePassword System.getenv('ANDROID_CLAVE')\n                keyAlias 'radar'\n                keyPassword System.getenv('ANDROID_CLAVE')\n            }\n        }\n    }\n    buildTypes {\n        release {\n            if (System.getenv('ANDROID_LLAVE_ARCHIVO')) { signingConfig signingConfigs.release }`]);
  }
  if (existsSync(aca('ios'))) {
    await cp(aca('recursos/ios-1024.png'), aca('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'));
    for (const n of ['', '-1', '-2']) await cp(aca('recursos/ios-inicio.png'), aca(`ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${n}.png`));
    await cambiar('ios/App/App/Info.plist', [/(<key>CFBundleDevelopmentRegion<\/key>\s*<string>)en/, '$1es'], [/<string>armv7<\/string>/, '<string>arm64</string>'], [/<key>LSRequiresIPhoneOS<\/key>/, '<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n\t<key>LSRequiresIPhoneOS</key>']);
    await cambiar('ios/App/App.xcodeproj/project.pbxproj', [/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${v};`], [/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${num};`]);
  }
}
await ({ web, proyectos }[process.argv[2]] ?? (() => { throw new Error('Decime qué preparar: web o proyectos') }))();
