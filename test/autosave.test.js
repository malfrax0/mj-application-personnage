import test from "node:test";
import assert from "node:assert/strict";
import { createAutosave } from "../src/autosave.js";

function fakeTimers() {
  let now = 0;
  let id = 0;
  const jobs = new Map();
  return {
    setTimeout(fn, delay) { const key = ++id; jobs.set(key, { fn, at: now + delay }); return key; },
    clearTimeout(key) { jobs.delete(key); },
    advance(ms) {
      now += ms;
      for (const [key, job] of jobs) {
        if (job.at <= now) { jobs.delete(key); job.fn(); }
      }
    }
  };
}

test("enregistre une seule fois cinq secondes après la dernière modification", async () => {
  const timers = fakeTimers();
  let content = "un";
  const writes = [];
  const saver = createAutosave({
    timers, getContent: () => content, canAutoSave: () => true,
    write: async (value) => { writes.push(value); return { name: "test" }; },
    onSaved() {}, onError(error) { throw error; }
  });
  saver.markChanged();
  timers.advance(4000);
  content = "deux";
  saver.markChanged();
  timers.advance(4999);
  await saver.idle();
  assert.deepEqual(writes, []);
  timers.advance(1);
  await saver.idle();
  assert.deepEqual(writes, ["deux"]);
  assert.equal(saver.dirty, false);
});

test("désactiver annule l'attente, permet l'enregistrement manuel et réactiver programme les modifications", async () => {
  const timers = fakeTimers();
  const writes = [];
  const events = [];
  const saver = createAutosave({
    timers, getContent: () => "contenu", canAutoSave: () => true,
    write: async (value) => { writes.push(value); return { name: "test" }; },
    onSaving() { events.push("start"); }, onSaveEnd() { events.push("end"); },
    onSaved() {}, onError(error) { throw error; }
  });
  saver.markChanged();
  saver.setEnabled(false);
  timers.advance(5000);
  await saver.idle();
  assert.equal(writes.length, 0);
  await saver.save();
  assert.equal(writes.length, 1);
  assert.deepEqual(events, ["start", "end"]);
  saver.markChanged();
  timers.advance(5000);
  await saver.idle();
  assert.equal(writes.length, 1);
  saver.setEnabled(true);
  timers.advance(4999);
  await saver.idle();
  assert.equal(writes.length, 1);
  timers.advance(1);
  await saver.idle();
  assert.equal(writes.length, 2);
});

test("désactiver empêche une écriture automatique déjà en file d'attente", async () => {
  const timers = fakeTimers();
  let writes = 0;
  const saver = createAutosave({
    timers, getContent: () => "contenu", canAutoSave: () => true,
    write: async () => { writes++; return { name: "test" }; },
    onSaved() {}, onError(error) { throw error; }
  });
  saver.markChanged();
  timers.advance(5000);
  saver.setEnabled(false);
  await saver.idle();
  assert.equal(writes, 0);
  assert.equal(saver.dirty, true);
});

test("une modification pendant une écriture reste à enregistrer", async () => {
  const timers = fakeTimers();
  let content = "ancien";
  let finish;
  const writes = [];
  const saver = createAutosave({
    timers, getContent: () => content, canAutoSave: () => true,
    write(value) {
      writes.push(value);
      if (writes.length === 1) return new Promise((resolve) => { finish = resolve; });
      return Promise.resolve({ name: "test" });
    },
    onSaved() {}, onError(error) { throw error; }
  });
  saver.markChanged();
  timers.advance(10000);
  await Promise.resolve();
  content = "nouveau";
  saver.markChanged();
  finish({ name: "test" });
  await saver.idle();
  assert.equal(saver.dirty, true);
  timers.advance(10000);
  await saver.idle();
  assert.deepEqual(writes, ["ancien", "nouveau"]);
  assert.equal(saver.dirty, false);
});

test("pas d'écriture automatique sans destination, pendant une transition ou après une erreur", async () => {
  const timers = fakeTimers();
  let target = false;
  let calls = 0;
  let errors = 0;
  const saver = createAutosave({
    timers, getContent: () => "contenu", canAutoSave: () => target,
    write: async () => { calls++; throw new Error("échec"); },
    onSaved() {}, onError() { errors++; }
  });
  saver.markChanged();
  timers.advance(20000);
  await saver.idle();
  assert.equal(calls, 0);
  target = true;
  saver.pause();
  saver.markChanged();
  timers.advance(20000);
  await saver.idle();
  assert.equal(calls, 0);
  saver.resume();
  timers.advance(10000);
  await saver.idle();
  assert.equal(calls, 1);
  assert.equal(errors, 1);
  assert.equal(saver.dirty, true);
  timers.advance(20000);
  await saver.idle();
  assert.equal(calls, 1);
});

test("l'enregistrement manuel annule le délai et conserve les modifications si annulé", async () => {
  const timers = fakeTimers();
  let cancel = true;
  let calls = 0;
  const saver = createAutosave({
    timers, getContent: () => "contenu", canAutoSave: () => true,
    write: async () => { calls++; return cancel ? null : { name: "test" }; },
    onSaved() {}, onError(error) { throw error; }
  });
  saver.markChanged();
  assert.equal(await saver.save(), undefined);
  assert.equal(saver.dirty, true);
  cancel = false;
  assert.deepEqual(await saver.save(), { name: "test" });
  assert.equal(saver.dirty, false);
  timers.advance(10000);
  await saver.idle();
  assert.equal(calls, 2);
});
