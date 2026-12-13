const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("desktopFiles", {
  open: (definition = false) => ipcRenderer.invoke("file:open", definition),
  activate: (token) => ipcRenderer.invoke("file:activate", token),
  save: (content, saveAs) => ipcRenderer.invoke("file:save", content, saveAs),
  clear: () => ipcRenderer.invoke("file:clear"),
  onMenuAction: (callback) => ipcRenderer.on("menu:action", (_event, action) => callback(action)),
  setMenuTheme: (dark) => ipcRenderer.send("menu:theme", dark),
  setMenuAutosave: (enabled) => ipcRenderer.send("menu:autosave", enabled)
});
