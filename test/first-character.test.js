import test from "node:test";
import assert from "node:assert/strict";
import { saveFirstCharacter } from "../src/first-character.js";

test("le premier personnage est conservé seulement après un enregistrement réussi", async () => {
  const characters = [];
  const character = { nom: "Alix", joueur: "Camille" };
  const saver = {
    dirty: false,
    markChanged() { this.dirty = true; },
    markClean() { this.dirty = false; },
    async save() { assert.deepEqual(characters, [character]); this.dirty = false; return { name: "test.rpg_characters" }; }
  };
  assert.equal(await saveFirstCharacter(characters, character, saver), true);
  assert.deepEqual(characters, [character]);
  assert.equal(saver.dirty, false);
});

test("l'annulation ou l'échec retire le personnage et préserve l'état précédent", async () => {
  for (const wasDirty of [true, false]) {
    const characters = [];
    const saver = {
      dirty: wasDirty,
      markChanged() { this.dirty = true; },
      markClean() { this.dirty = false; },
      async save() { return undefined; }
    };
    assert.equal(await saveFirstCharacter(characters, { nom: "Alix" }, saver), false);
    assert.deepEqual(characters, []);
    assert.equal(saver.dirty, wasDirty);
  }
});
