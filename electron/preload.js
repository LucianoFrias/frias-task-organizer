const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tasksAPI', {
  list: () => ipcRenderer.invoke('tasks:list'),
  add: (title, description) => ipcRenderer.invoke('tasks:add', title, description),
  update: (id, changes) => ipcRenderer.invoke('tasks:update', id, changes),
  delete: id => ipcRenderer.invoke('tasks:delete', id),
  delete_all: () => ipcRenderer.invoke('tasks:delete_all')
});
