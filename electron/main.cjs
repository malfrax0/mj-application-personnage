const { app, BrowserWindow, dialog, ipcMain, Menu, shell } = require("electron");
const { checkForUpdates } = require("./updates.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");

let selectedPath = null;
let pendingPath = null;
let window;

function sendAction(action) {
  if (window && !window.isDestroyed()) window.webContents.send("menu:action", action);
}

app.whenReady().then(() => {
  window = new BrowserWindow({
    width: 1100, height: 800, minWidth: 340, minHeight: 450,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: "Fichier", submenu: [
        { label: "Nouveau fichier", accelerator: "CmdOrCtrl+N", click: () => sendAction("new") },
        { label: "Ouvrir", accelerator: "CmdOrCtrl+O", click: () => sendAction("open") },
        { label: "Enregistrer", accelerator: "CmdOrCtrl+S", click: () => sendAction("save") },
        { label: "Enregistrer sous", accelerator: "CmdOrCtrl+Shift+S", click: () => sendAction("save-as") },
        { type: "separator" },
        { id: "autosave", label: "Enregistrement automatique", type: "checkbox", checked: true, click: () => sendAction("autosave") }
      ]
    },
    {
      label: "Affichage", submenu: [
        { id: "dark-mode", label: "Mode sombre", type: "checkbox", click: () => sendAction("theme") }
      ]
    }
  ]));
  window.loadFile(path.join(__dirname, "../dist/index.html"));
  if (app.isPackaged) {
    checkForUpdates({ app, dialog, shell, window }).catch(error =>
      console.warn("Vérification des mises à jour impossible :", error.message));
  }
});

ipcMain.handle("file:open", async (_event, definition = false) => {
  const result = await dialog.showOpenDialog(window, { properties: ["openFile"], filters: [{
    name: definition ? "Définition RPG" : "Personnages RPG",
    extensions: [definition ? "rpg_character_def" : "rpg_characters"]
  }] });
  if (result.canceled) return null;
  const content = await fs.readFile(result.filePaths[0], "utf8");
  if (!definition) pendingPath = result.filePaths[0];
  return { content, name: path.basename(result.filePaths[0]), token: result.filePaths[0] };
});

ipcMain.handle("file:activate", (_event, token) => {
  if (!pendingPath || token !== pendingPath) throw new Error("Fichier invalide.");
  selectedPath = token;
  pendingPath = null;
});

ipcMain.handle("file:save", async (_event, content, saveAs) => {
  let target = selectedPath;
  if (saveAs || !target) {
    const result = await dialog.showSaveDialog(window, {
      defaultPath: "personnages.rpg_characters",
      filters: [{ name: "Personnages RPG", extensions: ["rpg_characters"] }]
    });
    if (result.canceled) return null;
    target = result.filePath.endsWith(".rpg_characters") ? result.filePath : `${result.filePath}.rpg_characters`;
  }
  await fs.writeFile(target, content, "utf8");
  selectedPath = target;
  return { name: path.basename(target) };
});

ipcMain.handle("file:clear", () => { selectedPath = null; pendingPath = null; });
ipcMain.on("menu:theme", (_event, dark) => {
  const item = Menu.getApplicationMenu()?.getMenuItemById("dark-mode");
  if (item) item.checked = dark === true;
});
ipcMain.on("menu:autosave", (_event, enabled) => {
  const item = Menu.getApplicationMenu()?.getMenuItemById("autosave");
  if (item) item.checked = enabled === true;
});
app.on("window-all-closed", () => app.quit());
