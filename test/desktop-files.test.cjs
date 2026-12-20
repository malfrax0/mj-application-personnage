const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");

test("ouvrir puis enregistrer modifie le fichier choisi, et enregistrer sous en crée un autre", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "rpg-file-test-"));
  try {
    const source = path.join(dir, "source.rpg_characters");
    const destination = path.join(dir, "copie.rpg_characters");
    await fs.writeFile(source, "ancien");
    const handlers = {};
    const mockElectron = {
      app: { whenReady: () => new Promise(() => {}), on() {} },
      BrowserWindow: class {},
      dialog: {
        showOpenDialog: async () => ({ canceled: false, filePaths: [source] }),
        showSaveDialog: async () => ({ canceled: false, filePath: destination })
      },
      ipcMain: { handle: (name, callback) => { handlers[name] = callback; }, on() {} }
    };
    const main = require.resolve("../electron/main.cjs");
    const requireMain = require("node:module").createRequire(main);
    const script = await fs.readFile(main, "utf8");
    vm.runInNewContext(script, {
      require: (name) => name === "electron" ? mockElectron : requireMain(name),
      __dirname: path.join(__dirname, "../electron")
    });
    const opened = await handlers["file:open"]();
    assert.equal(opened.content, "ancien");
    assert.throws(() => handlers["file:activate"](null, destination));
    handlers["file:activate"](null, opened.token);
    await handlers["file:save"](null, "modifié", false);
    assert.equal(await fs.readFile(source, "utf8"), "modifié");
    await handlers["file:save"](null, "copie", true);
    assert.equal(await fs.readFile(destination, "utf8"), "copie");
    assert.equal(await fs.readFile(source, "utf8"), "modifié");
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
