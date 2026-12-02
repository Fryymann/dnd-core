import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  abilityMod, halfProf, profPart, saveTotal, skillTotal, passiveScore, initiativeTotal, spellSaveDC, spellAttack, armorClass,
} from "../src/math.mjs";

test("abilityMod rounds down", () => {
  assert.equal(abilityMod(8), -1);
  assert.equal(abilityMod(10), 0);
  assert.equal(abilityMod(19), 4);
});

test("half proficiency rounds down", () => {
  assert.equal(halfProf(3), 1);
  assert.equal(profPart(3, 0.5), 1);
  assert.equal(profPart(5, 0.5), 2);
  assert.equal(profPart(4, 1), 4);
  assert.equal(profPart(4, 2), 8);
  assert.equal(profPart(4, 0), 0);
});

test("saves, skills and passives", () => {
  assert.equal(saveTotal({ score: 14, prof: 3, proficient: true, bonuses: [1] }), 2 + 3 + 1);
  assert.equal(saveTotal({ score: 14, prof: 3, proficient: false, bonuses: [] }), 2);
  assert.equal(skillTotal({ score: 14, prof: 3, rank: 2, bonuses: [1] }), 2 + 6 + 1);
  assert.equal(skillTotal({ score: 10, prof: 3, rank: 0.5, bonuses: [] }), 1);
  assert.equal(passiveScore({ score: 14, prof: 3, rank: 2, bonuses: [1] }), 19);
});

test("initiative, spell save DC and spell attack", () => {
  assert.equal(initiativeTotal({ dexScore: 14, bonuses: [1] }), 3);
  assert.equal(spellSaveDC({ prof: 4, score: 18, bonus: 1 }), 8 + 4 + 4 + 1);
  assert.equal(spellAttack({ prof: 4, score: 18, bonus: 1 }), 4 + 4 + 1);
});

test("armor class: armor with its DEX rule, or none", () => {
  assert.equal(armorClass({ armor: { base: 14, dex: "max2" }, dexScore: 18, parts: [1] }), 14 + 2 + 1);
  assert.equal(armorClass({ armor: { base: 14, dex: "max2" }, dexScore: 12, parts: [] }), 15);
  assert.equal(armorClass({ armor: { base: 16, dex: "none" }, dexScore: 18, parts: [] }), 16);
  assert.equal(armorClass({ armor: { base: 11, dex: "full" }, dexScore: 18, parts: [] }), 15);
  assert.equal(armorClass({ armor: null, dexScore: 14, parts: [] }), 12);
});

test("math.mjs has no import and no top-level side effects", () => {
  const text = readFileSync(new URL("../src/math.mjs", import.meta.url), "utf8");
  assert.equal((text.match(/^\s*import\s/gm) || []).length, 0);
  assert.equal((text.match(/^(?!export |const |\/\/|\s|$|\})/gm) || []).length, 0, "only exports, helper consts and comments at top level");
});
