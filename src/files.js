import { Capacitor, registerPlugin } from "@capacitor/core";

const android = registerPlugin("CharacterFiles");
const desktop = window.desktopFiles;
export const supportsDirectSave = Boolean(desktop) || Capacitor.isNativePlatform();

export async function openFile(definition = false) {
  if (desktop) return desktop.open(definition);
  if (Capacitor.isNativePlatform()) return android.open({ definition });
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = definition ? ".rpg_character_def" : ".rpg_characters,application/json";
    input.onchange = async () => resolve(input.files[0] ? { content: await input.files[0].text(), name: input.files[0].name } : null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function activateFile(file) {
  if (desktop) await desktop.activate(file.token);
  else if (Capacitor.isNativePlatform()) await android.activate({ token: file.token });
}

export async function clearFile() {
  if (desktop) await desktop.clear();
  else if (Capacitor.isNativePlatform()) await android.clear();
}

export async function saveFile(content, saveAs) {
  if (desktop) return desktop.save(content, saveAs);
  if (Capacitor.isNativePlatform()) return android.save({ content, saveAs });
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  link.href = url;
  link.download = "personnages.rpg_characters";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { name: "personnages.rpg_characters (export)" };
}
