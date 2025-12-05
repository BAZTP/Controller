const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveBackup: (payload) => ipcRenderer.invoke('save-backup', payload),
  restoreLatestBackup: () => ipcRenderer.invoke('restore-latest-backup')
});
