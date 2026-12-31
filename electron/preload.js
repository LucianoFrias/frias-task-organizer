const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tasksAPI', {
  list: () => ipcRenderer.invoke('tasks:list'),
  add: (title, description, organization) => ipcRenderer.invoke('tasks:add', title, description, organization),
  update: (id, changes) => ipcRenderer.invoke('tasks:update', id, changes),
  reorder: (taskIds, organization) => ipcRenderer.invoke('tasks:reorder', taskIds, organization),
  delete: id => ipcRenderer.invoke('tasks:delete', id),
  delete_all: () => ipcRenderer.invoke('tasks:delete_all'),
  listOrganizations: () => ipcRenderer.invoke('organizations:list'),
  addOrganization: (name, color) => ipcRenderer.invoke('organizations:add', name, color),
  deleteOrganization: name => ipcRenderer.invoke('organizations:delete', name)
});
