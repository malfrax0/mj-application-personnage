import "./style.css";
import { Capacitor } from "@capacitor/core";
import { createAutosave } from "./autosave.js";
import { saveFirstCharacter } from "./first-character.js";
import { swipeOffset, wrappedIndex } from "./navigation.js";
import { archiveSession, catsDefinition, cofDefinition, defaultFile, entriesTotal, experienceTotal, fileFromDefinition, getLayout, newCharacter, newExperience, parseDefinition, parseFile, serialize } from "./model.js";
import { activateFile, clearFile, openFile, saveFile, supportsDirectSave } from "./files.js";

const storageKey = "personnages-rpg-v1";
let data = defaultFile();
let active = 0;
const sheetSectionStates = new WeakMap();
let restoredCopy = false;
let fileName = "";
let message = "";
let error = false;
const autosaveKey = "personnages-rpg-autosave";
let autosaveEnabled = true;
try { autosaveEnabled = localStorage.getItem(autosaveKey) !== "false"; } catch { /* Use the default preference. */ }
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    data = parseFile(saved);
    restoredCopy = true;
  }
} catch {
  message = "Impossible de restaurer la copie locale. Ouvrez votre fichier de sauvegarde.";
  error = true;
}

const app = document.querySelector("#app");
app.dataset.shell = window.desktopFiles ? "desktop" : Capacitor.getPlatform() === "android" ? "android" : "browser";
const fileMenu = `
  <button type="button" data-action="new">Nouveau fichier</button>
  <button type="button" data-action="open">Ouvrir</button>
  <button type="button" data-action="save">Enregistrer</button>
  <button type="button" data-action="save-as">Enregistrer sous</button>
  <button type="button" data-action="autosave" aria-pressed="true">Enregistrement automatique</button>`;
const viewMenu = `<button type="button" data-action="theme" aria-pressed="false">Mode sombre</button>`;
app.innerHTML = `
  <header class="topbar">
    <h1>Personnages <span id="count" class="badge"></span></h1>
    <div id="character-list" aria-label="Personnages"></div>
    <div class="mobile-switch">
      <button id="previous-character" type="button" class="icon-button" aria-label="Personnage précédent">‹</button>
      <button id="next-character" type="button" class="icon-button" aria-label="Personnage suivant">›</button>
    </div>
    <nav class="web-menu" aria-label="Menu principal">
      <details class="menu"><summary>Fichier</summary><div class="menu-items">${fileMenu}</div></details>
      <details class="menu"><summary>Affichage</summary><div class="menu-items">${viewMenu}</div></details>
    </nav>
    <span id="save-indicator" class="save-indicator" role="status"></span>
    <span id="saving-icon" class="saving-icon" role="status" aria-label="Enregistrement en cours" hidden><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h12l4 4v14H3V3zm2 0v7h10V3M7 21v-7h10v7"/></svg></span>
    <button id="add" class="icon-button add" type="button" aria-label="Ajouter un personnage" title="Ajouter un personnage"><span aria-hidden="true">+</span></button>
  </header>
  <main>
    <p id="status" role="alert" hidden></p>
    <div id="sheets" tabindex="0" aria-label="Fiches de personnage"></div>
  </main>
  <nav class="mobile-menu" aria-label="Menu principal">
    <details class="menu"><summary aria-label="Fichier"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h7l2 2h9v10H3z"/></svg><span>Fichier</span></summary><div class="menu-items">${fileMenu}</div></details>
    <details class="menu"><summary aria-label="Affichage"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Affichage</span></summary><div class="menu-items">${viewMenu}</div></details>
  </nav>
  <dialog id="add-dialog">
    <form id="add-form">
      <h2>Nouveau personnage</h2>
      <p id="add-error" role="alert" hidden></p>
      <div id="rpg-choice">
        <label class="field"><span>Jeu de rôle</span><select id="new-rpg"></select></label>
        <button type="button" id="import-rpg" class="outline-button">Importer un .rpg_character_def</button>
      </div>
      <label class="field"><span>Nom du personnage</span><input id="new-name" required></label>
      <label class="field"><span>Nom du joueur</span><input id="new-player" required></label>
      <div class="dialog-actions"><button type="button" id="cancel-add">Annuler</button><button type="submit" class="primary">Ajouter</button></div>
    </form>
  </dialog>`;

const el = (selector) => document.querySelector(selector);
let savingStarted = 0;
let savingTimer;
const saver = createAutosave({
  enabled: autosaveEnabled,
  write: saveFile,
  onSaving() {
    clearTimeout(savingTimer);
    savingStarted = performance.now();
    el("#saving-icon").hidden = false;
  },
  onSaveEnd() {
    savingTimer = setTimeout(() => { el("#saving-icon").hidden = true; }, Math.max(0, 1000 - (performance.now() - savingStarted)));
  },
  getContent() {
    if (el("#sheets").querySelector(":invalid")) throw new Error("Corrigez les champs invalides avant d'enregistrer.");
    return serialize(data);
  },
  canAutoSave: () => supportsDirectSave && Boolean(fileName) && !el("#sheets").querySelector(":invalid"),
  onSaved(result, dirty, automatic) {
    fileName = result.name;
    updateFilebar();
    setMessage(dirty ? "Enregistrement terminé ; des modifications restent en attente." :
      automatic ? "Fichier enregistré automatiquement." : "Fichier enregistré.");
  },
  onError(e) {
    updateFilebar();
    setMessage(`Enregistrement impossible : ${e.message}`, true);
  }
});
if (restoredCopy) saver.markChanged();
function updateAutosaveMenu() {
  document.querySelectorAll('[data-action="autosave"]').forEach((item) => item.setAttribute("aria-pressed", String(autosaveEnabled)));
  window.desktopFiles?.setMenuAutosave(autosaveEnabled);
}
function toggleAutosave() {
  autosaveEnabled = !autosaveEnabled;
  saver.setEnabled(autosaveEnabled);
  try { localStorage.setItem(autosaveKey, String(autosaveEnabled)); } catch { /* Keep the choice for this session. */ }
  updateAutosaveMenu();
}
updateAutosaveMenu();
const themeKey = "personnages-rpg-theme";
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let themePreference = null;
try {
  const savedTheme = localStorage.getItem(themeKey);
  if (savedTheme === "light" || savedTheme === "dark") themePreference = savedTheme;
} catch { /* The system preference remains available if storage is blocked. */ }
function applyTheme() {
  const dark = themePreference ? themePreference === "dark" : systemTheme.matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelectorAll('[data-action="theme"]').forEach((item) => item.setAttribute("aria-pressed", String(dark)));
  window.desktopFiles?.setMenuTheme(dark);
}
function toggleTheme() {
  themePreference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem(themeKey, themePreference); } catch { /* Keep the choice for this session. */ }
  applyTheme();
}
systemTheme.addEventListener("change", () => { if (!themePreference) applyTheme(); });
applyTheme();

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}
function setMessage(text, isError = false) {
  message = text;
  error = isError;
  const status = el("#status");
  status.textContent = isError ? text : "";
  status.hidden = !isError;
}
function updateFilebar() {
  const indicator = el("#save-indicator");
  const label = saver.dirty ? "Modifications non enregistrées" : fileName ? "Enregistré" : "Aucune modification";
  indicator.classList.toggle("unsaved", saver.dirty);
  indicator.classList.toggle("empty", !fileName && !saver.dirty);
  indicator.title = label;
  indicator.setAttribute("aria-label", label);
}
function persist() {
  saver.markChanged();
  updateFilebar();
  try {
    localStorage.setItem(storageKey, serialize(data));
    setMessage(supportsDirectSave && fileName && autosaveEnabled
      ? "Copie locale mise à jour. Enregistrement automatique dans 5 secondes."
      : "Copie locale mise à jour. Choisissez un fichier avec Enregistrer.");
  } catch (e) {
    setMessage(`Copie locale impossible : ${e.message}`, true);
  }
}
function inputsValid() {
  const invalid = el("#sheets").querySelector(":invalid");
  if (invalid) {
    const sheet = invalid.closest(".character-sheet");
    if (sheet && Number(sheet.dataset.index) !== active) showActive(Number(sheet.dataset.index));
    for (let parent = invalid.parentElement; parent && parent !== sheet; parent = parent.parentElement) {
      if (parent.matches("details")) parent.open = true;
    }
    invalid.reportValidity();
    setMessage("Corrigez les champs invalides avant de continuer.", true);
    return false;
  }
  return true;
}
function markInvalid(label) {
  saver.markChanged();
  updateFilebar();
  setMessage(`Valeur invalide : ${label}.`, true);
}
function field(label, value, options, onChange) {
  const wrapper = node("label", "field");
  wrapper.append(node("span", "", label));
  let input;
  if (options.type === "select") {
    input = document.createElement("select");
    for (const option of options.options) {
      const item = node("option", "", option);
      item.value = option;
      input.append(item);
    }
  } else {
    input = document.createElement("input");
    input.type = options.type === "number" ? "number" : "text";
    if (options.type === "number") input.step = "any";
  }
  input.value = value;
  input.required = options.type === "number";
  input.addEventListener("input", () => {
    if (!input.checkValidity()) {
      markInvalid(label);
      return;
    }
    const result = options.type === "number" ? Number(input.value) : input.value;
    if (typeof result === "number" && !Number.isFinite(result)) return;
    onChange(result);
    persist();
  });
  wrapper.append(input);
  return wrapper;
}
function showActive(index) {
  active = index;
  document.querySelectorAll(".character-card").forEach((card, i) => {
    card.classList.toggle("selected", i === active);
    const button = card.querySelector(".character");
    button.classList.toggle("selected", i === active);
    button.setAttribute("aria-pressed", String(i === active));
  });
  document.querySelectorAll(".character-sheet").forEach((sheet, i) => {
    sheet.classList.toggle("active", i === active);
  });
}
function setActive(index) {
  if (!data.personnages.length || !inputsValid()) return;
  showActive(wrappedIndex(index, 0, data.personnages.length));
  const card = el("#character-list").children[active];
  if (card) card.scrollIntoView({ block: "nearest", inline: "nearest" });
  const sheets = el("#sheets");
  const sheet = sheets.querySelector(`.character-sheet[data-index="${active}"]`);
  if (sheet) {
    const view = sheets.getBoundingClientRect();
    const bounds = sheet.getBoundingClientRect();
    if (bounds.left < view.left) sheets.scrollLeft += bounds.left - view.left;
    else if (bounds.right > view.right) sheets.scrollLeft += bounds.right - view.right;
  }
}
function render() {
  active = Math.max(0, Math.min(active, data.personnages.length - 1));
  el("#count").textContent = String(data.personnages.length);
  el("#previous-character").disabled = data.personnages.length < 2;
  el("#next-character").disabled = data.personnages.length < 2;
  const sheets = el("#sheets");
  const { scrollLeft, scrollTop } = sheets;
  const columns = Math.min(6, Math.max(1, data.personnages.length));
  sheets.style.setProperty("--columns", String(columns));
  sheets.style.setProperty("--column-gaps", `${(columns - 1) * 8}px`);
  const list = el("#character-list");
  list.replaceChildren();
  sheets.replaceChildren();
  data.personnages.forEach((character, index) => {
    const card = node("div", `character-card${index === active ? " selected" : ""}`);
    const button = node("button", `character ${index === active ? "selected" : ""}`);
    button.type = "button";
    button.setAttribute("aria-pressed", String(index === active));
    button.append(node("strong", "", character.nom), node("span", "", character.joueur));
    button.addEventListener("click", () => setActive(index));
    const remove = node("button", "icon-button trash");
    remove.type = "button";
    remove.title = `Supprimer ${character.nom}`;
    remove.setAttribute("aria-label", remove.title);
    remove.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';
    remove.addEventListener("click", () => {
      if (!inputsValid() || !confirm(`Supprimer ${character.nom} ?`)) return;
      data.personnages.splice(index, 1);
      if (index < active) active--;
      else if (index === active) active = Math.min(active, data.personnages.length - 1);
      persist();
      render();
    });
    card.append(button, remove);
    list.append(card);
    const sheet = renderSheet(character, index);
    sheets.append(sheet);
  });
  if (!data.personnages.length) {
    const details = node("section", "panel details empty-sheet");
    const empty = node("div", "empty");
    empty.append(node("div", "empty-icon", "✦"), node("h2", "", "Vos aventures commencent ici"), node("p", "", "Ouvrez un fichier ou ajoutez votre premier personnage."));
    details.append(empty);
    sheets.append(details);
  }
  sheets.scrollLeft = scrollLeft;
  sheets.scrollTop = scrollTop;
}
function sheetSection(character, key, title, initiallyOpen = true) {
  let states = sheetSectionStates.get(character);
  if (!states) {
    states = new Map();
    sheetSectionStates.set(character, states);
  }
  const disclosure = node("details", "sheet-section");
  disclosure.open = states.get(key) ?? initiallyOpen;
  disclosure.addEventListener("toggle", () => {
    if (disclosure.isConnected) states.set(key, disclosure.open);
  });
  disclosure.append(node("summary", "", title));
  return disclosure;
}

function renderSheet(character, index) {
  const details = node("section", `panel details character-sheet${index === active ? " active" : ""}`);
  details.dataset.index = String(index);
  details.setAttribute("aria-label", `Fiche de ${character.nom}`);
  const heading = node("header", "sheet-heading");
  heading.append(node("h2", "", character.nom), node("p", "sheet-player", `Joueur : ${character.joueur}`));
  details.append(heading);
  const fields = new Map(data.schema.map((definition) => [definition.id, definition]));
  for (const [sectionIndex, section] of getLayout(data).entries()) {
    const sectionFields = section.fields.filter((id) => id !== "niveau");
    if (!sectionFields.length) continue;
    const group = node("div", `fields-${section.direction}`);
    for (const id of sectionFields) {
      const definition = fields.get(id);
      group.append(field(definition.label, character.valeurs[id], definition, (value) => { character.valeurs[id] = value; }));
    }
    const isSkillsGrid = section.direction === "grid" && section.label.trim() === "Compétences";
    const disclosure = sheetSection(character, sectionIndex, section.label, !isSkillsGrid);
    disclosure.append(group);
    details.append(disclosure);
  }
  const experience = sheetSection(character, "experience", "Expérience");
  renderExperience(experience, character, fields.get("niveau"));
  details.append(experience);
  return details;
}

const expandedSessions = new WeakSet();
function renderExperience(parent, character, levelField) {
  const experience = character.experience ?? newExperience();
  const attach = () => { character.experience ??= experience; };
  const overview = node("div", "experience-overview");
  if (levelField) {
    overview.append(field(levelField.label, character.valeurs.niveau, levelField, (value) => { character.valeurs.niveau = value; }));
  }
  const totalBox = node("div", "xp-total");
  totalBox.append(node("span", "", "XP total"));
  const total = node("output", "xp-value");
  totalBox.append(total);
  overview.append(totalBox);
  parent.append(overview);

  const currentHeader = node("div", "experience-header");
  currentHeader.append(node("h4", "", "Séance en cours"));
  const sessionTotal = node("output", "current-session-total");
  sessionTotal.setAttribute("aria-label", "Total d'XP de la séance en cours");
  currentHeader.append(sessionTotal);
  const newSession = node("button", "outline-button", "Nouvelle session");
  newSession.type = "button";
  newSession.addEventListener("click", () => {
    if (!inputsValid()) return;
    attach();
    archiveSession(experience);
    persist();
    render();
  });
  currentHeader.append(newSession);
  parent.append(currentHeader);
  const summaries = [];
  function updateTotals() {
    const format = (value) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 20 }).format(value);
    total.textContent = format(experienceTotal(experience));
    sessionTotal.textContent = `${format(entriesTotal(experience.courant))} XP`;
    for (const { output, session } of summaries) {
      output.textContent = `${format(entriesTotal(session.entrees))} XP`;
    }
  }
  function changed() {
    attach();
    persist();
    updateTotals();
  }
  function entriesList(entries, container) {
    const list = node("div", "experience-entries");
    function entryRow(entry, draft = false) {
      let committed = !draft;
      const row = node("div", `experience-entry${draft ? " entry-draft" : ""}`);
      const descriptionLabel = node("label", "field");
      descriptionLabel.append(node("span", "", "Action ou accomplissement"));
      const descriptionInput = document.createElement("input");
      descriptionInput.type = "text";
      descriptionInput.placeholder = "Ex. : sauver un village";
      descriptionInput.value = entry.description;
      descriptionLabel.append(descriptionInput);
      row.append(descriptionLabel);
      const xpLabel = node("label", "field xp-entry");
      xpLabel.append(node("span", "", "XP (facultatif)"));
      const xp = document.createElement("input");
      xp.type = "number";
      xp.step = "any";
      xp.placeholder = "—";
      xp.value = entry.xp ?? "";
      xp.disabled = draft;
      if (draft) xp.title = "Saisissez d'abord une action.";
      xp.addEventListener("input", () => {
        xp.setCustomValidity("");
        const value = xp.value === "" ? null : Number(xp.value);
        if (!xp.checkValidity() || (value !== null && !Number.isFinite(value))) {
          markInvalid("XP");
          return;
        }
        entry.xp = value;
        changed();
      });
      xpLabel.append(xp);
      row.append(xpLabel);
      const remove = node("button", "icon-button entry-remove");
      remove.type = "button";
      remove.title = "Supprimer cette entrée";
      remove.setAttribute("aria-label", remove.title);
      remove.hidden = draft;
      remove.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';
      remove.addEventListener("click", () => {
        if (!inputsValid() || !confirm("Supprimer cette entrée d'expérience ?")) return;
        attach();
        const index = entries.indexOf(entry);
        if (index !== -1) entries.splice(index, 1);
        persist();
        render();
      });
      descriptionInput.addEventListener("input", () => {
        entry.description = descriptionInput.value;
        if (!committed) {
          if (!entry.description.trim()) return;
          attach();
          entries.push(entry);
          committed = true;
          row.classList.remove("entry-draft");
          xp.disabled = false;
          xp.removeAttribute("title");
          remove.hidden = false;
          list.append(entryRow({ description: "", xp: null }, true));
        }
        changed();
      });
      row.append(remove);
      return row;
    }
    for (const entry of entries) {
      if (entry.description.trim() || entry.xp !== null) list.append(entryRow(entry));
    }
    list.append(entryRow({ description: "", xp: null }, true));
    container.append(list);
  }
  const current = node("div", "experience-current");
  entriesList(experience.courant, current);
  parent.append(current);
  const historyHeader = node("h4", "history-title", "Historique des séances");
  parent.append(historyHeader);
  if (!experience.historique.length) parent.append(node("p", "hint", "Aucune séance enregistrée."));
  for (const [index, session] of experience.historique.entries()) {
    const history = document.createElement("details");
    history.className = "session-history";
    history.open = expandedSessions.has(session);
    history.addEventListener("toggle", () => {
      if (history.open) expandedSessions.add(session);
      else expandedSessions.delete(session);
    });
    const summary = document.createElement("summary");
    const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.date));
    summary.append(node("span", "", `Séance ${index + 1} · ${date}`));
    const subtotal = node("span", "session-total");
    summaries.push({ output: subtotal, session });
    summary.append(subtotal);
    history.append(summary);
    const content = node("div", "session-content");
    entriesList(session.entrees, content);
    history.append(content);
    parent.append(history);
  }
  updateTotals();
}
function confirmReplace() {
  return !saver.dirty || confirm("Les modifications sont conservées localement, mais ne sont peut-être pas dans votre fichier. Continuer et remplacer la copie locale ?");
}
let transitioning = false;
let importedDefinition = null;
async function transition(action) {
  if (transitioning) return;
  transitioning = true;
  saver.pause();
  app.inert = true;
  try {
    await saver.idle();
    await action();
  } finally {
    app.inert = false;
    transitioning = false;
    saver.resume();
  }
}
el("#add").addEventListener("click", () => {
  if (!inputsValid()) return;
  el("#add-form").reset();
  importedDefinition = null;
  const choice = el("#new-rpg");
  choice.replaceChildren(new Option("COF V2", "cof"), new Option("Cats! La Mascarade", "cats"));
  const existing = JSON.stringify(data.schema) !== JSON.stringify(cofDefinition().schema) ||
    JSON.stringify(getLayout(data)) !== JSON.stringify(cofDefinition().layout);
  if (existing) {
    choice.add(new Option("Schéma du fichier actuel", "existing"));
    choice.value = "existing";
  }
  el("#rpg-choice").hidden = Boolean(data.personnages.length || data.rpg);
  el("#add-error").hidden = true;
  el("#add-dialog").showModal();
});
el("#import-rpg").addEventListener("click", async () => {
  const button = el("#import-rpg");
  button.disabled = true;
  el("#add-error").hidden = true;
  try {
    const file = await openFile(true);
    if (typeof file?.content !== "string") return;
    if (!file.name.toLowerCase().endsWith(".rpg_character_def")) throw new Error("Choisissez un fichier .rpg_character_def.");
    const definition = parseDefinition(file.content);
    importedDefinition = definition;
    el("#new-rpg").querySelector('option[value="custom"]')?.remove();
    el("#new-rpg").add(new Option(definition.name, "custom"));
    el("#new-rpg").value = "custom";
  } catch (e) {
    el("#add-error").textContent = `Définition invalide : ${e.message}`;
    el("#add-error").hidden = false;
  } finally {
    button.disabled = false;
  }
});
el("#cancel-add").addEventListener("click", () => el("#add-dialog").close());
el("#add-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (el("#import-rpg").disabled) return;
  const nom = el("#new-name").value;
  const joueur = el("#new-player").value;
  if (!nom.trim() || !joueur.trim()) {
    el("#add-error").textContent = "Le nom du personnage et celui du joueur sont obligatoires.";
    el("#add-error").hidden = false;
    return;
  }
  el("#add-dialog").close();
  if (!data.personnages.length) {
    let failed = false;
    await transition(async () => {
      setMessage("");
      const previousData = data;
      if (!data.rpg) {
        const selected = el("#new-rpg").value;
        data = selected === "existing" ? { ...data, rpg: "Jeu personnalisé" } :
          fileFromDefinition(selected === "custom" ? importedDefinition : selected === "cats" ? catsDefinition() : cofDefinition());
      }
      const saved = await saveFirstCharacter(data.personnages, newCharacter(data.schema, nom.trim(), joueur.trim()), saver);
      if (!saved) {
        data = previousData;
        updateFilebar();
        if (!error) setMessage("L'enregistrement est nécessaire pour créer le premier personnage.", true);
        failed = true;
        return;
      }
      active = 0;
      try {
        localStorage.setItem(storageKey, serialize(data));
      } catch (e) {
        setMessage(`Personnage enregistré, mais copie locale impossible : ${e.message}`, true);
      }
      render();
    });
    if (failed) {
      el("#add-error").textContent = message;
      el("#add-error").hidden = false;
      el("#add-dialog").showModal();
    }
    return;
  }
  data.personnages.push(newCharacter(data.schema, nom.trim(), joueur.trim()));
  active = data.personnages.length - 1;
  persist();
  render();
});
function open() {
  if (!inputsValid()) return;
  void transition(async () => {
    if (!confirmReplace()) return;
    try {
      const file = await openFile();
      if (typeof file?.content !== "string") return;
      const parsed = parseFile(file.content);
      await activateFile(file);
      data = parsed;
      active = 0;
      fileName = file.name;
      saver.markClean();
      updateFilebar();
      render();
      try {
        localStorage.setItem(storageKey, serialize(data));
        setMessage("Fichier ouvert. Les modifications sont aussi conservées localement.");
      } catch (e) {
        setMessage(`Fichier ouvert, mais copie locale impossible : ${e.message}`, true);
      }
    } catch (e) { setMessage(`Ouverture impossible : ${e.message}`, true); }
  });
}
function save(saveAs) {
  if (!inputsValid()) return;
  void transition(() => saver.save({ saveAs }));
}
function newFile() {
  if (!inputsValid()) return;
  void transition(async () => {
    if (!confirmReplace()) return;
    try {
      await clearFile();
      data = defaultFile();
      fileName = "";
      active = 0;
      persist();
      render();
    } catch (e) { setMessage(`Création impossible : ${e.message}`, true); }
  });
}
function menuAction(action) {
  if (transitioning || el("#add-dialog").open) return;
  if (action === "new") newFile();
  else if (action === "open") open();
  else if (action === "save") save(false);
  else if (action === "save-as") save(true);
  else if (action === "theme") toggleTheme();
  else if (action === "autosave") toggleAutosave();
}
el("#previous-character").addEventListener("click", () => setActive(wrappedIndex(active, -1, data.personnages.length)));
el("#next-character").addEventListener("click", () => setActive(wrappedIndex(active, 1, data.personnages.length)));
let touchStart = null;
el("#sheets").addEventListener("touchstart", (event) => {
  const mobile = app.dataset.shell === "android" || (app.dataset.shell === "browser" && matchMedia("(max-width: 680px)").matches);
  if (!mobile || event.touches.length !== 1 || event.target.closest("input, select, textarea, button, a, summary")) {
    touchStart = null;
    return;
  }
  touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
}, { passive: true });
el("#sheets").addEventListener("touchend", (event) => {
  const touch = event.changedTouches[0];
  const offset = touch && swipeOffset(touchStart, { x: touch.clientX, y: touch.clientY });
  touchStart = null;
  if (offset) setActive(wrappedIndex(active, offset, data.personnages.length));
}, { passive: true });
el("#sheets").addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });
app.addEventListener("click", (event) => {
  const item = event.target.closest("[data-action]");
  if (!item) return;
  item.closest("details")?.removeAttribute("open");
  menuAction(item.dataset.action);
});
document.querySelectorAll("details.menu").forEach((menu) => {
  menu.addEventListener("toggle", () => {
    if (menu.open) document.querySelectorAll("details.menu").forEach((other) => { if (other !== menu) other.open = false; });
  });
});
document.addEventListener("click", (event) => {
  if (!event.target.closest("details.menu")) document.querySelectorAll("details.menu").forEach((menu) => { menu.open = false; });
});
window.desktopFiles?.onMenuAction(menuAction);
updateFilebar();
setMessage(message, error);
render();
