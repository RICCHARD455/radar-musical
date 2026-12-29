// Lo único que la página puede pedirle al programa: avisar si está en claro u oscuro, ver el estado de la actualización, buscarla, bajarla e instalarla.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('radarPC', {
  estado: () => ipcRenderer.invoke('act:estado'),
  buscar: () => ipcRenderer.invoke('act:buscar'),
  descargar: () => ipcRenderer.invoke('act:descargar'),
  instalar: () => ipcRenderer.invoke('act:instalar'),
  tema: oscuro => ipcRenderer.send('ventana:tema', !!oscuro),
  alCambiar: f => { ipcRenderer.on('act:cambio', (_e, x) => f(x)) }
});
