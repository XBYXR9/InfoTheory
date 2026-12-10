const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gymStorage', {
  load: () => ipcRenderer.sendSync('gym:load'),
  save: (data) => ipcRenderer.send('gym:save', data),
  saveSync: (data) => ipcRenderer.sendSync('gym:saveSync', data),
  path: ipcRenderer.sendSync('gym:path'),
  openFolder: () => ipcRenderer.send('gym:openFolder'),
});
