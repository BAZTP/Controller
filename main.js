const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow () {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.loadFile('index.html');
  // win.webContents.openDevTools(); // descomenta si quieres la consola
}

// -------- IPC: GUARDAR BACKUP EN CARPETA "backups" --------
ipcMain.handle('save-backup', async (event, data) => {
  try {
    const basePath = app.isPackaged ? process.cwd() : __dirname;
    const backupsDir = path.join(basePath, 'backups');

    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `backup-${ts}.json`;
    const filePath = path.join(backupsDir, fileName);

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');

    return { ok: true, filePath };
  } catch (err) {
    console.error('Error guardando backup:', err);
    return { ok: false, error: err.message };
  }
});

// -------- IPC: RESTAURAR ÚLTIMO BACKUP DE CARPETA --------
ipcMain.handle('restore-latest-backup', async () => {
  try {
    const basePath = app.isPackaged ? process.cwd() : __dirname;
    const backupsDir = path.join(basePath, 'backups');

    if (!fs.existsSync(backupsDir)) {
      return { ok: false, reason: 'no-dir' };
    }

    const files = fs.readdirSync(backupsDir)
      .filter(f => f.endsWith('.json'))
      .sort(); // por nombre, el último suele ser el más nuevo

    if (files.length === 0) {
      return { ok: false, reason: 'no-files' };
    }

    const latestPath = path.join(backupsDir, files[files.length - 1]);
    const content = fs.readFileSync(latestPath, 'utf-8');
    const data = JSON.parse(content);

    return { ok: true, data, filePath: latestPath };
  } catch (err) {
    console.error('Error restaurando backup:', err);
    return { ok: false, error: err.message };
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
