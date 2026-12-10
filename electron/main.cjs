// Electron main process: one window, plus a tiny file-based save system.
// Progress lives in %APPDATA%\Automata Gym\progress.json on Windows.
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

app.setName('Automata Gym');

const saveFile = () => path.join(app.getPath('userData'), 'progress.json');

function writeAtomic(data) {
  const file = saveFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, data, 'utf8');
  // keep one backup of the previous save, in case something goes wrong
  if (fs.existsSync(file)) fs.copyFileSync(file, file + '.bak');
  fs.renameSync(tmp, file);
}

ipcMain.on('gym:load', (e) => {
  try {
    e.returnValue = fs.readFileSync(saveFile(), 'utf8');
  } catch {
    try {
      e.returnValue = fs.readFileSync(saveFile() + '.bak', 'utf8');
    } catch {
      e.returnValue = null;
    }
  }
});
ipcMain.on('gym:save', (_e, data) => {
  try { writeAtomic(String(data)); } catch (err) { console.error('save failed', err); }
});
ipcMain.on('gym:saveSync', (e, data) => {
  try { writeAtomic(String(data)); e.returnValue = true; } catch (err) { console.error('save failed', err); e.returnValue = false; }
});
ipcMain.on('gym:path', (e) => { e.returnValue = saveFile(); });
ipcMain.on('gym:openFolder', () => { shell.openPath(path.dirname(saveFile())); });

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#0d1117',
    title: 'Automata Gym',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // links open in the real browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) win.loadURL(devUrl);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
