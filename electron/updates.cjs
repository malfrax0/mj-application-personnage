const { createHash } = require("node:crypto");
const { createWriteStream } = require("node:fs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pipeline } = require("node:stream/promises");

const repository = "malfrax0/mj-application-personnage";
const packages = {
  "linux-x64": "linux-x86_64.AppImage",
  "win32-x64": "windows-x64-setup.exe",
  "darwin-arm64": "macos-arm64.dmg",
  "darwin-x64": "macos-x64.dmg"
};

function versionParts(version) {
  if (!/^(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,14})$/.test(version)) {
    throw new Error("Version invalide.");
  }
  return version.split(".").map(Number);
}

function selectUpdate(release, current, target) {
  if (release.draft || release.prerelease) return null;
  if (!release.tag_name?.startsWith("v")) throw new Error("Tag GitHub invalide.");
  const version = release.tag_name.slice(1);
  const installed = versionParts(current);
  const difference = versionParts(version).map((n, i) => n - installed[i]).find(n => n !== 0);
  if (!(difference > 0)) return null;
  const name = `personnages-rpg-${version}-${packages[target]}`;
  const asset = release.assets.find(item => item.name === name);
  if (!asset || !/^sha256:[0-9a-f]{64}$/.test(asset.digest) ||
      !Number.isSafeInteger(asset.size) || asset.size <= 0 || asset.size > 512 * 1024 * 1024) {
    throw new Error("Paquet GitHub absent ou non vérifiable.");
  }
  const url = `https://github.com/${repository}/releases/download/v${version}/${name}`;
  return { version, name, url, size: asset.size, digest: asset.digest };
}

async function download(update, file, request, progress, signal) {
  const options = { signal, redirect: "manual" };
  let response = await request(update.url, options);
  if (response.status === 302) {
    const location = new URL(response.headers.get("location"));
    if (location.origin !== "https://release-assets.githubusercontent.com") {
      throw new Error("Redirection GitHub inattendue.");
    }
    await response.body?.cancel();
    response = await request(location, options);
  }
  if (response.status !== 200) throw new Error(`Téléchargement : HTTP ${response.status}`);
  const hash = createHash("sha256");
  let bytes = 0;
  await pipeline(response.body, async function* (chunks) {
    for await (const chunk of chunks) {
      bytes += chunk.length;
      if (bytes > update.size) throw new Error("Paquet trop volumineux.");
      hash.update(chunk);
      progress(bytes / update.size);
      yield chunk;
    }
  }, createWriteStream(file, { flags: "wx", mode: 0o600 }), { signal });
  if (bytes !== update.size || `sha256:${hash.digest("hex")}` !== update.digest) {
    throw new Error("Échec de la vérification du paquet.");
  }
}

async function checkForUpdates({ app, dialog, shell, window }, {
  platform = process.platform, arch = process.arch, image = process.env.APPIMAGE, request = fetch
} = {}) {
  const target = `${platform}-${arch}`;
  const linux = platform === "linux";
  const windows = platform === "win32";
  if (!packages[target] || (linux && (!image || !path.isAbsolute(image)))) return;
  const response = await request(`https://api.github.com/repos/${repository}/releases/latest`, {
    redirect: "error", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Personnages-RPG" }
  });
  if (!response.ok) throw new Error(`GitHub : HTTP ${response.status}`);
  const current = app.getVersion();
  const update = selectUpdate(await response.json(), current, target);
  if (!update || window.isDestroyed()) return;

  const confirm = async (message, detail, action) => {
    const result = await dialog.showMessageBox(window, {
      type: "question", title: "Mise à jour", message, detail,
      buttons: [action, "Plus tard"], cancelId: 1, defaultId: 1
    });
    return result.response === 0 && !window.isDestroyed();
  };
  const detail = linux ? "L’AppImage sera remplacée. La nouvelle version sera active au prochain lancement."
    : windows ? "L’installateur Windows n’est pas signé. Vous pourrez enregistrer votre travail avant de quitter."
    : "L’image disque s’ouvrira après vérification. Copiez ensuite l’application dans Applications.";
  if (!await confirm(`Version ${update.version} disponible (version installée : ${current})`,
    detail, linux ? "Télécharger et installer" : "Télécharger")) return;

  let directory;
  let handedOff = false;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  window.once("closed", cancel);
  try {
    const original = linux && await fs.lstat(image);
    if (linux && (!original.isFile() || original.uid !== process.getuid() || !(original.mode & 0o100))) {
      throw new Error("AppImage non remplaçable.");
    }
    const base = linux ? path.dirname(image) : app.getPath("temp");
    directory = await fs.mkdtemp(path.join(base, ".personnages-rpg-"));
    const file = path.join(directory, update.name);
    await download(update, file, request, fraction => {
      if (!window.isDestroyed()) window.setProgressBar(fraction);
    }, AbortSignal.any([controller.signal, AbortSignal.timeout(600000)]));
    if (window.isDestroyed()) return;
    window.setProgressBar(-1);
    if (linux) {
      const latest = await fs.lstat(image);
      if (latest.ino !== original.ino || latest.dev !== original.dev || latest.ctimeMs !== original.ctimeMs) {
        throw new Error("L’AppImage a changé pendant le téléchargement.");
      }
      await fs.chmod(file, original.mode & 0o755);
      await fs.rename(file, image);
      if (!window.isDestroyed()) await dialog.showMessageBox(window, {
        message: `Version ${update.version} installée. Relancez l’application pour l’utiliser.`
      });
    } else {
      if (windows && !await confirm("La mise à jour est prête.",
        "Enregistrez vos modifications avant de quitter. Sinon, choisissez « Plus tard » et relancez l’application.",
        "Quitter et installer")) return;
      const error = await shell.openPath(file);
      if (error) throw new Error(error);
      handedOff = true;
      if (windows) app.quit();
    }
  } catch (error) {
    console.warn("Mise à jour interrompue :", error.message);
    if (!window.isDestroyed()) await dialog.showMessageBox(window, {
      type: "error", message: "Impossible de terminer la mise à jour.",
      detail: "Vérifiez votre connexion et les droits d’écriture, ou installez la version depuis GitHub Releases."
    });
  } finally {
    window.removeListener("closed", cancel);
    if (!window.isDestroyed()) window.setProgressBar(-1);
    if (directory && !handedOff) await fs.rm(directory, { recursive: true, force: true });
  }
}

module.exports = { checkForUpdates, selectUpdate };
