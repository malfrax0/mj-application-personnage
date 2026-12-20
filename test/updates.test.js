import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkForUpdates, selectUpdate } from "../electron/updates.cjs";

const payload = "new";
const release = {
  tag_name: "v1.10.0",
  assets: ["linux-x86_64.AppImage", "windows-x64-setup.exe", "macos-arm64.dmg", "macos-x64.dmg"]
    .map(suffix => ({
      name: `personnages-rpg-1.10.0-${suffix}`, size: payload.length,
      digest: `sha256:${createHash("sha256").update(payload).digest("hex")}`
    }))
};

test("sélectionne uniquement une version stable plus récente et vérifiable", () => {
  const select = (data, version = "1.9.0") => selectUpdate(data, version, "darwin-arm64");
  assert.equal(select(release).name, release.assets[2].name);
  assert.equal(select(release, "1.10.0"), null);
  assert.equal(select(release, "2.0.0"), null);
  assert.equal(select({ ...release, prerelease: true }), null);
  assert.equal(select({ ...release, draft: true }), null);
  assert.throws(() => select({ ...release, tag_name: "v1.10.0-beta" }));
  assert.throws(() => select({ ...release, assets: [{ ...release.assets[2], digest: null }] }));
});

async function simulate(t, platform, choices, content = payload) {
  const root = await mkdtemp(path.join(tmpdir(), "rpg-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const image = path.join(root, "test.AppImage");
  await writeFile(image, "old", { mode: 0o700 });
  const events = [];
  const window = Object.assign(new EventEmitter(), { isDestroyed: () => false, setProgressBar() {} });
  const app = { getVersion: () => "1.9.0", getPath: () => root, quit: () => events.push("quit") };
  const dialog = { showMessageBox(_, options) {
    events.push(options.type ?? "info");
    return { response: choices.shift() };
  } };
  const shell = { async openPath(file) {
    events.push(path.basename(file), await readFile(file, "utf8"));
    return "";
  } };
  const request = async url => {
    if (String(url).endsWith("/latest")) return Response.json(release);
    if (String(url).startsWith("https://github.com/")) {
      events.push("download");
      return Response.redirect("https://release-assets.githubusercontent.com/package");
    }
    return new Response(content);
  };
  await checkForUpdates({ app, dialog, shell, window }, { platform, arch: "x64", image, request });
  return { events, image: await readFile(image, "utf8"), files: await readdir(root) };
}

test("refuser ne déclenche aucun téléchargement", async t => {
  assert.deepEqual((await simulate(t, "win32", [1])).events, ["question"]);
});

test("seule une AppImage vérifiée remplace le fichier d’origine", { skip: process.platform !== "linux" }, async t => {
  const bad = await simulate(t, "linux", [0], "bad");
  assert.equal(bad.image, "old");
  assert.deepEqual(bad.files, ["test.AppImage"]);
  assert.equal(bad.events.at(-1), "error");
  const good = await simulate(t, "linux", [0]);
  assert.equal(good.image, payload);
  assert.deepEqual(good.files, ["test.AppImage"]);
});

test("Windows attend la confirmation de sortie ; macOS ouvre le DMG sans quitter", async t => {
  const later = await simulate(t, "win32", [0, 1]);
  assert.deepEqual(later.events, ["question", "download", "question"]);
  assert.deepEqual(later.files, ["test.AppImage"]);
  assert.deepEqual((await simulate(t, "win32", [0, 0])).events,
    ["question", "download", "question", release.assets[1].name, payload, "quit"]);
  assert.deepEqual((await simulate(t, "darwin", [0])).events,
    ["question", "download", release.assets[3].name, payload]);
});
