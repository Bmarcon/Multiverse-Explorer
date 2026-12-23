// The only things the page may ask of the computer: keep save files, go full screen, and quit.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mvxDesktop', {
  read: (k) => ipcRenderer.sendSync('read', k),
  // Whether a file is there at all, so that one that cannot be read is not taken for an empty slot.
  has: (k) => ipcRenderer.sendSync('has', k) !== false,
  write: (k, v) => ipcRenderer.sendSync('write', k, v) === true,
  // The same file under another name, without having to read it.
  move: (a, b) => ipcRenderer.sendSync('move', a, b) === true,
  remove: (k) => ipcRenderer.sendSync('remove', k) === true,
  quit: () => ipcRenderer.send('quit'),
  fullscreen: (on) => ipcRenderer.send('fullscreen', on),
});
