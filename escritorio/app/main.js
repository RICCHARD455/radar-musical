// Radar musical para Windows. Muestra la página publicada: cada cambio de la web llega solo, sin reinstalar.
// El programa en sí también se actualiza solo, desde las versiones de GitHub.
const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('node:path');
const { INICIO, esPropia, vaAfuera, descargaPropia } = require('./reglas.js');
const HORA = 36e5;
const PRUEBA = process.argv.includes('--prueba'); // la usa GitHub: instala, abre y comprueba antes de publicar
let win = null, cargada = 0;

const afuera = u => { if (vaAfuera(u)) shell.openExternal(u).catch(() => {}) };
const abrir = () => win.loadURL(INICIO).catch(() => {}); // el fallo se atiende en did-fail-load

function crear() {
  win = new BrowserWindow({
    width: 1200, height: 820, minWidth: 380, minHeight: 500, backgroundColor: '#12141b', title: 'Radar musical', autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, devTools: !app.isPackaged }
  });
  const w = win.webContents;
  w.setUserAgent(w.getUserAgent() + ' RadarMusicalPC/' + app.getVersion());
  w.setWindowOpenHandler(({ url }) => { afuera(url); return { action: 'deny' } });
  const cuidar = (e, url) => { if (!esPropia(url)) { e.preventDefault(); afuera(url) } };
  w.on('will-navigate', cuidar); w.on('will-redirect', cuidar);
  w.on('did-finish-load', () => { if (esPropia(w.getURL())) cargada = Date.now() });
  w.on('did-fail-load', (e, codigo, _d, _u, principal) => { if (principal && codigo !== -3) win.loadFile(path.join(__dirname, 'sin-conexion.html')) });
  // Si quedó abierta muchas horas, al volver a mirarla trae lo último.
  win.on('focus', () => { if (cargada && Date.now() - cargada > 6 * HORA) { cargada = Date.now(); w.reload() } });
  win.on('closed', () => { win = null });
  abrir();
}

function actualizar() {
  if (!app.isPackaged) return;
  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = true; autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('error', () => {}); // sin internet o sin versiones nuevas: se prueba más tarde
  const ver = () => autoUpdater.checkForUpdatesAndNotify({ title: 'Radar musical', body: 'Hay una versión nueva. Se instala sola cuando cierres la app.' }).catch(() => {});
  ver(); setInterval(ver, 6 * HORA);
}

function probar() {
  setTimeout(() => app.exit(4), 60000);
  const w = win.webContents;
  w.on('did-finish-load', async () => {
    if (!esPropia(w.getURL())) return app.exit(3);
    for (let i = 0; i < 25; i++) { await new Promise(r => setTimeout(r, 1000)); if (await w.executeJavaScript("/Datos del/.test(document.getElementById('res')?.textContent || '')").catch(() => false)) return app.exit(0) }
    app.exit(5);
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('io.github.ricchard455.radarmusical');
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } });
  app.on('web-contents-created', (_e, c) => c.on('will-attach-webview', e => e.preventDefault()));
  app.whenReady().then(() => {
    // La página solo puede copiar texto: nada de cámara, micrófono, ubicación ni avisos.
    session.defaultSession.setPermissionRequestHandler((_w, p, ok) => ok(p === 'clipboard-sanitized-write'));
    session.defaultSession.setPermissionCheckHandler((_w, p) => p === 'clipboard-sanitized-write');
    // Solo se bajan los archivos que arma la propia página (listas y carpetas de Serato).
    session.defaultSession.on('will-download', (e, x) => { if (!descargaPropia(x.getURL(), x.getFilename())) e.preventDefault() });
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Radar musical', submenu: [
      { label: 'Volver al inicio', accelerator: 'Alt+Home', click: () => win && abrir() },
      { label: 'Actualizar', accelerator: 'F5', click: () => win && abrir() },
      { role: 'zoomIn', label: 'Agrandar', accelerator: 'CmdOrCtrl+=' }, { role: 'zoomOut', label: 'Achicar' }, { role: 'resetZoom', label: 'Tamaño normal' },
      { role: 'togglefullscreen', label: 'Pantalla completa' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] },
      { label: 'Editar', submenu: [{ role: 'undo', label: 'Deshacer' }, { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] }]));
    crear(); if (PRUEBA) probar(); else actualizar();
  });
  app.on('window-all-closed', () => app.quit());
}
