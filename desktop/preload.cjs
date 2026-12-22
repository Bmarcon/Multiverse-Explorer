// The only things the page may ask of the computer: keep save files, go full screen, and quit.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mvxDesktop', {
  read: (k) => ipcRenderer.sendSync('read', k),
  write: (k, v) => ipcRenderer.sendSync('write', k, v) === true,
  remove: (k) => { ipcRenderer.sendSync('remove', k); },
  quit: () => ipcRenderer.send('quit'),
  fullscreen: (on) => ipcRenderer.send('fullscreen', on),
});
