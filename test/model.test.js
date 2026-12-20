import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { archiveSession, catsDefinition, cofDefinition, defaultFile, entriesTotal, experienceTotal, fileFromDefinition, getLayout, newCharacter, newExperience, parseDefinition, parseFile, serialize } from "../src/model.js";

test("les champs de types variés et les personnages survivent à la sauvegarde", () => {
  const data = { version: 1, schema: [
    { id: "bio", label: "Bio", type: "text" },
    { id: "force", label: "Force", type: "number" },
    { id: "etat", label: "État", type: "select", options: ["Actif", "Absent"] }
  ], personnages: [] };
  data.personnages.push(newCharacter(data.schema, "Lina", "Léo"));
  data.personnages[0].valeurs.force = -2;
  assert.deepEqual(parseFile(serialize(data)), data);
});

test("rejette les fichiers invalides sans les corriger silencieusement", () => {
  const data = defaultFile();
  data.personnages.push(newCharacter(data.schema, "Lina", "Léo"));
  assert.throws(() => parseFile("{"));
  data.personnages[0].valeurs.force = "fort";
  assert.throws(() => parseFile(JSON.stringify(data)), /force/);
  data.personnages[0].valeurs.force = 2;
  data.personnages[0].joueur = "";
  assert.throws(() => parseFile(JSON.stringify(data)), /joueur/);
});

test("rejette les champs dupliqués et les valeurs hors liste", () => {
  const data = { version: 1, schema: [{ id: "etat", label: "État", type: "select", options: ["OK"] }], personnages: [] };
  data.personnages.push(newCharacter(data.schema, "A", "B"));
  data.personnages[0].valeurs.etat = "KO";
  assert.throws(() => parseFile(JSON.stringify(data)), /etat/);
  data.personnages[0].valeurs.etat = "OK";
  data.schema.push(data.schema[0]);
  assert.throws(() => parseFile(JSON.stringify(data)), /dupliqués/);
});

test("conserve les dispositions verticales, horizontales et en grille", () => {
  const data = {
    version: 1,
    schema: ["a", "b", "c"].map((id) => ({ id, label: id, type: "number" })),
    layout: [
      { label: "Vertical", direction: "vertical", fields: ["a"] },
      { label: "Horizontal", direction: "horizontal", fields: ["b"] },
      { label: "Grille", direction: "grid", fields: ["c"] }
    ],
    personnages: []
  };
  data.personnages.push(newCharacter(data.schema, "A", "B"));
  const parsed = parseFile(serialize(data));
  assert.deepEqual(parsed, data);
  assert.deepEqual(getLayout(parsed), data.layout);
});

test("rejette les dispositions incomplètes, répétées ou contenant des champs inconnus", () => {
  const data = defaultFile();
  data.layout[0].fields.pop();
  assert.throws(() => parseFile(JSON.stringify(data)), /absent de la disposition/);
  data.layout[0].fields.push("charisme", "force");
  assert.throws(() => parseFile(JSON.stringify(data)), /répété/);
  data.layout[0].fields.pop();
  data.layout[0].fields.push("inconnu");
  assert.throws(() => parseFile(JSON.stringify(data)), /Champ inconnu/);
});

test("COF V2 conserve les sept caractéristiques dans l’ordre de la fiche", () => {
  const data = fileFromDefinition(cofDefinition());
  const character = newCharacter(data.schema, "A", "B");
  data.personnages.push(character);
  Object.assign(character.valeurs, { agilite: 2, perception: 3, volonte: -1 });
  const saved = parseFile(serialize(data));
  const fields = getLayout(saved)[0].fields;
  assert.deepEqual(fields.map(id => saved.schema.find(field => field.id === id).label),
    ["Force", "Agilité", "Constitution", "Intelligence", "Perception", "Volonté", "Charisme"]);
  assert.deepEqual(fields.map(id => saved.personnages[0].valeurs[id]), [0, 2, 0, 0, 3, -1, 0]);
});

test("les anciens fichiers conservent leurs données et utilisent une disposition adaptée", () => {
  const cof = defaultFile();
  const previous = ["force", "dexterite", "constitution", "intelligence", "sagesse", "charisme"];
  cof.schema = [...previous, ...cof.layout.slice(1).flatMap(section => section.fields)]
    .map(id => ({ id, label: id, type: "number" }));
  delete cof.layout;
  cof.personnages.push(newCharacter(cof.schema, "A", "B"));
  const parsed = parseFile(serialize(cof));
  assert.deepEqual(parsed, cof);
  assert.deepEqual(getLayout(parsed)[0].fields, previous);
  assert.deepEqual(getLayout(parsed).map((section) => section.direction), ["vertical", "horizontal", "vertical", "horizontal"]);
  const other = { version: 1, schema: [{ id: "bio", label: "Bio", type: "text" }], personnages: [] };
  assert.deepEqual(getLayout(parseFile(serialize(other))), [{ label: "Caractéristiques", direction: "grid", fields: ["bio"] }]);
});

test("les sessions et XP facultatifs survivent à la sauvegarde et restent modifiables", () => {
  const data = defaultFile();
  const character = newCharacter(data.schema, "A", "B");
  data.personnages.push(character);
  character.experience.courant.push({ description: "Sauver l'otage", xp: 10 }, { description: "Explorer", xp: null });
  archiveSession(character.experience, new Date("2026-12-13T10:00:00.000Z"));
  character.experience.courant.push({ description: "Combat", xp: 4 });
  const restored = parseFile(serialize(data)).personnages[0].experience;
  assert.equal(restored.historique[0].date, "2026-12-13T10:00:00.000Z");
  assert.equal(restored.historique[0].entrees[1].xp, null);
  assert.equal(experienceTotal(restored), 14);
  restored.historique[0].entrees[1].xp = 3;
  assert.equal(experienceTotal(restored), 17);
  assert.equal(restored.courant.length, 1);
});

test("accepte les anciens personnages et refuse les données d'expérience invalides", () => {
  const data = defaultFile();
  const character = newCharacter(data.schema, "A", "B");
  data.personnages.push(character);
  delete character.experience;
  assert.equal(parseFile(serialize(data)).personnages[0].experience, undefined);
  character.experience = newExperience();
  character.experience.courant.push({ description: "Action", xp: "3" });
  assert.throws(() => parseFile(JSON.stringify(data)), /experience.courant.0.xp/);
  character.experience.courant[0].xp = 3;
  character.experience.historique.push({ date: "incorrect", entrees: [] });
  assert.throws(() => parseFile(JSON.stringify(data)), /experience.historique.0.date/);
});

test("calcule le total de la séance et n'archive pas les anciennes lignes vides", () => {
  const experience = newExperience();
  experience.courant.push(
    { description: "Action", xp: 3 },
    { description: "En attente", xp: null },
    { description: "", xp: null },
    { description: "  ", xp: null },
    { description: "", xp: 0 },
    { description: "", xp: 2 }
  );
  assert.equal(entriesTotal(experience.courant), 5);
  archiveSession(experience, new Date("2026-12-13T10:00:00.000Z"));
  assert.equal(experience.courant.length, 0);
  assert.deepEqual(experience.historique[0].entrees, [
    { description: "Action", xp: 3 },
    { description: "En attente", xp: null },
    { description: "", xp: 0 },
    { description: "", xp: 2 }
  ]);
  assert.equal(experienceTotal(experience), 5);
});

test("les définitions COF et personnalisées créent des fichiers autonomes", () => {
  for (const definition of [cofDefinition(), {
    version: "1.3.2", name: "Mon jeu",
    schema: [
      { id: "bio", label: "Bio", type: "text" },
      { id: "vie", label: "Vie", type: "number" },
      { id: "role", label: "Rôle", type: "select", options: ["Mage", "Guerrier"] }
    ],
    layout: [{ label: "Profil", direction: "vertical", fields: ["bio", "vie", "role"] }]
  }]) {
    const parsed = parseDefinition(JSON.stringify(definition));
    const data = fileFromDefinition(parsed);
    data.personnages.push(newCharacter(data.schema, "Alix", "Camille"));
    const restored = parseFile(serialize(data));
    assert.equal(restored.version, 1);
    assert.equal(restored.rpg, definition.name);
    assert.deepEqual(restored.schema, definition.schema);
    assert.deepEqual(restored.layout, definition.layout);
    assert.equal(restored.personnages.length, 1);
    restored.schema[0].label = "Modifié";
    assert.deepEqual(parsed, definition);
  }
});

test("les définitions COF V2 et Cats importables correspondent aux fiches intégrées", async () => {
  for (const [file, builtIn] of [
    ["cof-v2.rpg_character_def", cofDefinition()],
    ["cats-la-mascarade.rpg_character_def", catsDefinition()]
  ]) {
    const content = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.equal(JSON.parse(content).version, builtIn.version);
    assert.deepEqual(parseDefinition(content), builtIn);
  }
});

test("migre une définition historique à la lecture sans perdre ses champs ni sa disposition", () => {
  const current = {
    version: "1.0.0",
    name: "Les Veilleurs",
    schema: [
      { id: "poste", label: "Poste", type: "select", options: ["Porte", "Rempart"] },
      { id: "vigilance", label: "Vigilance", type: "number" }
    ],
    layout: [{ label: "Patrouille", direction: "grid", fields: ["poste", "vigilance"] }]
  };
  const legacy = { ...current, version: 1 };
  assert.deepEqual(parseDefinition(JSON.stringify(legacy)), current);
  const data = fileFromDefinition(legacy);
  data.personnages.push(newCharacter(data.schema, "Alix", "Camille"));
  const restored = parseFile(serialize(data));
  assert.equal(legacy.version, 1);
  assert.equal(restored.version, 1);
  assert.equal(restored.rpg, current.name);
  assert.deepEqual(restored.schema, current.schema);
  assert.deepEqual(restored.layout, current.layout);
  assert.throws(() => parseDefinition(JSON.stringify({ ...legacy, layout: [] })), /layout/);
});

test("refuse les versions de définition mal formées ou non prises en charge", () => {
  const definition = { name: "Mon jeu", schema: [] };
  for (const version of [undefined, null, 2, "1", "1.0", "1.01.0", "1.0.0-beta", "1.0.0\n", " 1.0.0"]) {
    assert.throws(() => parseDefinition(JSON.stringify({ ...definition, version })), /version : .*X\.Y\.Z/);
  }
  const future = { ...definition, version: "2.0.0" };
  assert.throws(() => parseDefinition(JSON.stringify(future)), /majeure.*non prise en charge/);
  assert.throws(() => fileFromDefinition(future), /majeure.*non prise en charge/);
});

test("Cats! La Mascarade fournit une définition complète et valide", () => {
  const definition = catsDefinition();
  const parsed = parseDefinition(JSON.stringify(definition));
  const data = fileFromDefinition(parsed);
  data.personnages.push(newCharacter(data.schema, "Minou", "Camille"));
  assert.equal(parseFile(serialize(data)).rpg, "Cats! La Mascarade");
  assert.equal(parsed.layout.find((section) => section.label === "Compétences").direction, "grid");
  assert.equal(parsed.schema.some((field) => field.id === "niveau"), true);
});

test("les définitions sans disposition utilisent la grille et refusent les formats invalides", () => {
  const definition = { version: "1.0.0", name: "Mon jeu", schema: [{ id: "vie", label: "Vie", type: "number" }] };
  assert.equal(getLayout(fileFromDefinition(parseDefinition(JSON.stringify(definition))))[0].direction, "grid");
  for (const invalid of [
    { ...definition, name: " " },
    { ...definition, personnages: [] },
    { ...definition, schema: [...definition.schema, ...definition.schema] },
    { ...definition, schema: [{ id: "role", label: "Rôle", type: "select", options: [] }] },
    { ...definition, layout: [{ label: "Profil", direction: "grid", fields: ["inconnu"] }] },
    { ...definition, layout: [] }
  ]) assert.throws(() => parseDefinition(JSON.stringify(invalid)));
  assert.throws(() => parseDefinition("{"), /JSON/);
});
