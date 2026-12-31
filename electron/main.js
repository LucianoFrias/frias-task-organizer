const { app, BrowserWindow, ipcMain } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const readline = require('node:readline');
const path = require('node:path');

let pythonProcess;
let requestId = 0;
const pending = new Map();

function startPython() {
  const root = path.join(__dirname, '..');
  const script = path.join(root, 'src', 'task-organizer', 'main.py');
  const windows = process.platform === 'win32';
  const venvPython = path.join(root, '.venv', windows ? 'Scripts' : 'bin', windows ? 'python.exe' : 'python');
  const executable = process.env.PYTHON || (fs.existsSync(venvPython) ? venvPython : (windows ? 'py' : 'python3'));
  const args = executable === 'py' ? ['-3', script] : [script];
  pythonProcess = spawn(executable, args, {
    cwd: root,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true
  });

  const lines = readline.createInterface({ input: pythonProcess.stdout });
  lines.on('line', line => {
    let response;
    try { response = JSON.parse(line); } catch { return; }
    const request = pending.get(response.id);
    if (!request) return;
    pending.delete(response.id);
    if (response.error) request.reject(new Error(response.error));
    else request.resolve(response.result);
  });
  pythonProcess.stderr.on('data', data => console.error(`[Python] ${data}`));
  pythonProcess.on('error', error => {
    console.error(`[Python] Could not start ${executable}: ${error.message}`);
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  });
  pythonProcess.on('exit', code => {
    console.error(`[Python] Service exited with code ${code}.`);
    const error = new Error(`El proceso Python terminó (código ${code}).`);
    for (const request of pending.values()) request.reject(error);
    pending.clear();
    pythonProcess = null;
  });
}

function callPython(action, payload = {}) {
  if (!pythonProcess || pythonProcess.killed || pythonProcess.stdin.destroyed) {
    return Promise.reject(new Error('El servicio Python no está disponible. Revisa que Python 3 esté instalado y accesible desde PATH.'));
  }
  const id = ++requestId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    try {
      pythonProcess.stdin.write(`${JSON.stringify({ id, action, ...payload })}\n`, error => {
        if (error) {
          pending.delete(id);
          reject(new Error(`No se pudo enviar la solicitud a Python: ${error.message}`));
        }
      });
    } catch (error) {
      pending.delete(id);
      reject(new Error(`No se pudo enviar la solicitud a Python: ${error.message}`));
    }
  });
}

ipcMain.handle('tasks:list', () => callPython('list'));
ipcMain.handle('tasks:add', (_event, title, description, organization) => callPython('add', { title, description, organization }));
ipcMain.handle('tasks:update', (_event, id, changes) => callPython('update', { taskId: id, changes }));
ipcMain.handle('tasks:reorder', (_event, taskIds, organization) => callPython('reorder', { taskIds, organization }));
ipcMain.handle('tasks:delete', (_event, id) => callPython('delete', { taskId: id }));
ipcMain.handle('tasks:delete_all', (_event) => callPython('delete_all'));
ipcMain.handle('organizations:list', () => callPython('list_organizations'));
ipcMain.handle('organizations:add', (_event, name, color) => callPython('add_organization', { name, color }));
ipcMain.handle('organizations:delete', (_event, name) => callPython('delete_organization', { name }));

function createWindow() {
  const window = new BrowserWindow({
    width: 760,
    height: 620,
    minWidth: 480,
    minHeight: 420,
    title: 'Mis tareas',
    backgroundColor: '#f3f5f9',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  window.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  startPython();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('before-quit', () => { if (pythonProcess && !pythonProcess.killed) pythonProcess.kill(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
