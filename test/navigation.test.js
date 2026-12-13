import test from "node:test";
import assert from "node:assert/strict";
import { swipeOffset, wrappedIndex } from "../src/navigation.js";

test("la navigation boucle dans les deux sens et accepte une liste vide", () => {
  assert.equal(wrappedIndex(0, -1, 6), 5);
  assert.equal(wrappedIndex(5, 1, 6), 0);
  assert.equal(wrappedIndex(0, 1, 0), 0);
});

test("seuls les gestes horizontaux suffisamment amples changent de personnage", () => {
  assert.equal(swipeOffset({ x: 200, y: 30 }, { x: 90, y: 40 }), 1);
  assert.equal(swipeOffset({ x: 90, y: 30 }, { x: 200, y: 40 }), -1);
  assert.equal(swipeOffset({ x: 100, y: 30 }, { x: 60, y: 35 }), 0);
  assert.equal(swipeOffset({ x: 100, y: 30 }, { x: 20, y: 130 }), 0);
});
