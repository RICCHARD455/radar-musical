// Radar musical para Windows. Muestra la página publicada: cada cambio de la web llega solo, sin reinstalar.
// El programa en sí se actualiza desde las versiones de GitHub: avisa, y la persona decide cuándo descargar y reiniciar.
const { app, BrowserWindow, Menu, ipcMain, nativeTheme, session, shell } = require('electron');
const path = require('node:path'), fs = require('node:fs');
const { INICIO, esPropia, vaAfuera, descargaPropia } = require('./reglas.js');
const crearActualizador = require('./actualizador.js');
const HORA = 36e5;
const PRUEBA = process.argv.includes('--prueba'); // la usa GitHub: instala, abre y comprueba antes de publicar
let win = null, cargada = 0;

const afuera = u => { if (vaAfuera(u)) shell.openExternal(u).catch(() => {}) };
const abrir = () => win.loadURL(INICIO).catch(() => {}); // el fallo se atiende en did-fail-load

// La app ocupa toda la ventana: los botones de minimizar, agrandar y cerrar son los de Windows, dibujados sobre la app.
const ALTO = 44, botones = oscuro => ({ color: '#00000000', symbolColor: oscuro ? '#ffffff' : '#1c1c1e', height: ALTO });

// Se recuerda si la app quedó en claro o en oscuro, para abrir ya con ese color.
const notaTema = () => path.join(app.getPath('userData'), 'tema.txt');
const ultimoTema = () => { try { return fs.readFileSync(notaTema(), 'utf8') === 'oscuro' } catch { return nativeTheme.shouldUseDarkColors } };

function crear() {
  const oscuro = ultimoTema(); nativeTheme.themeSource = oscuro ? 'dark' : 'light'; // solo mientras se ve el logo
  win = new BrowserWindow({
    width: 1200, height: 820, minWidth: 380, minHeight: 500, backgroundColor: oscuro ? '#000000' : '#f2f2f7', title: 'Radar musical', autoHideMenuBar: true,
    titleBarStyle: 'hidden', titleBarOverlay: botones(oscuro),
    webPreferences: { preload: path.join(__dirname, 'puente.js'), nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, devTools: !app.isPackaged }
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
  // Primero el logo, que está en el programa y aparece al instante; la página lo sigue mostrando hasta tener los datos.
  win.loadFile(path.join(__dirname, 'inicio.html')).catch(() => {}).then(() => { if (win) abrir() });
  w.on('did-navigate', (_e, u) => { if (!u.endsWith('/inicio.html')) nativeTheme.themeSource = 'system' });
}

let act = null;
function actualizar() {
  if (!app.isPackaged) return;
  const { autoUpdater } = require('electron-updater');
  act = crearActualizador({ updater: autoUpdater, version: app.getVersion(), avisar: e => { if (win && esPropia(win.webContents.getURL())) win.webContents.send('act:cambio', e) } });
  act.arrancar();
}
// Solo responde a la página propia, y solo a su marco principal.
const permitido = e => !!win && e.senderFrame === win.webContents.mainFrame && esPropia(e.senderFrame.url);
ipcMain.handle('act:estado', e => permitido(e) ? act?.estado() ?? null : null);
for (const k of ['buscar', 'descargar', 'instalar']) ipcMain.handle('act:' + k, e => { if (permitido(e)) act?.[k](true) });

// La página avisa si está en claro o en oscuro, para que los botones se lean.
ipcMain.on('ventana:tema', (e, oscuro) => { if (!permitido(e) || typeof oscuro !== 'boolean') return; try { win.setTitleBarOverlay(botones(oscuro)); win.setBackgroundColor(oscuro ? '#000000' : '#f2f2f7'); fs.writeFile(notaTema(), oscuro ? 'oscuro' : 'claro', () => {}) } catch {} });

function probar() {
  setTimeout(() => app.exit(4), 60000);
  const w = win.webContents;
  w.on('did-finish-load', async () => {
    if (w.getURL().endsWith('/inicio.html')) return;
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
      { label: 'Buscar actualizaciones', click: () => act?.buscar(true) },
      { role: 'zoomIn', label: 'Agrandar', accelerator: 'CmdOrCtrl+=' }, { role: 'zoomOut', label: 'Achicar' }, { role: 'resetZoom', label: 'Tamaño normal' },
      { role: 'togglefullscreen', label: 'Pantalla completa' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] },
      { label: 'Editar', submenu: [{ role: 'undo', label: 'Deshacer' }, { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] }]));
    crear(); if (PRUEBA) probar(); else actualizar();
  });
  app.on('window-all-closed', () => app.quit());
}
