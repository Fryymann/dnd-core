import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseExport } from "../src/parse.mjs";
import {
  definitionLookup, spellcastingAbility, casterClasses, spellBonus, saveBonuses, initiativeBonuses, armorClass,
  isPrepared, freeCasts, lockedFeatures, featureKind, trainingSplit, allSaveBonuses, allInitiativeBonuses, skillBonuses,
} from "../src/rules.mjs";

const load = (n) => {
  const p = parseExport(JSON.parse(readFileSync(`test/fixtures/ddb/${n}.json`, "utf8")));
  return { ddb: p.ddb, definitions: p.definitions, lookup: definitionLookup(p.definitions) };
};
const bjorn = load("bjorn-2026-11-08"), toki = load("toki-2026-11-08"), bob = load("bob-2026-11-08"), dyp = load("dyp-2026-11-08");

test("spellcasting ability comes from the class definition", () => {
  assert.equal(spellcastingAbility(bjorn.ddb, bjorn.lookup), "INT");
  assert.equal(spellcastingAbility(toki.ddb, toki.lookup), "CHA");
  assert.equal(spellcastingAbility({ classes: [] }, () => null), null);
});

test("armor class: Toki's Plate +1 with a shield and a cloak; no armor is 10", () => {
  assert.deepEqual(armorClass(toki.ddb, toki.lookup), {
    armor: "Plate, +1", armorItem: "Ironlung Solamnic Armor", base: 19, dex: "none",
    parts: [{ src: "Animated Shield", v: 2 }, { src: "Cloak of Protection", v: 1 }],
  });
  assert.deepEqual(armorClass(bjorn.ddb, bjorn.lookup), { armor: "Unarmored", armorItem: null, base: 10, dex: "full", parts: [] });
  assert.equal(armorClass(bob.ddb, bob.lookup).dex, "none");
});

test("spell bonuses: a bonus for a class the character lacks adds nothing", () => {
  assert.equal(spellBonus(bjorn.ddb, "spell-attacks"), 2);
  assert.equal(spellBonus(bjorn.ddb, "spell-save-dc"), 1);
  const ddb = { classes: [{ name: "Wizard" }], bonuses: [
    { subType: "spell-attacks", value: 1 }, { subType: "sorcerer-spell-attacks", value: 5 }, { subType: "wizard-spell-attacks", value: 2 },
  ] };
  assert.equal(spellBonus(ddb, "spell-attacks"), 3);
  assert.equal(spellBonus(toki.ddb, "spell-attacks"), 0);
});

test("per-class spell bonus: only that class's own bonus plus the unprefixed ones", () => {
  const ddb = { classes: [{ name: "Wizard" }, { name: "Cleric" }], bonuses: [
    { subType: "spell-save-dc", value: 1 }, { subType: "wizard-spell-save-dc", value: 2 }, { subType: "cleric-spell-save-dc", value: 4 },
  ] };
  assert.equal(spellBonus(ddb, "spell-save-dc"), 7);
  assert.equal(spellBonus(ddb, "spell-save-dc", "Wizard"), 3);
  assert.equal(spellBonus(ddb, "spell-save-dc", "Cleric"), 5);
});

test("save and initiative bonuses are named by their source", () => {
  assert.deepEqual(saveBonuses(toki.ddb, toki.lookup).map((b) => b.v), [1]);
  assert.equal(saveBonuses(toki.ddb, toki.lookup)[0].src, "Cloak of Protection");
  assert.deepEqual(initiativeBonuses({ bonuses: [{ subType: "initiative", value: 5, src: "Alert" }, { subType: "speed", value: 10 }] }), [{ src: "Alert", v: 5 }]);
});

test("a multiclass caster has one entry per casting class, each with its own ability", () => {
  const lookup = (k) => ({ w: { raw: { spellCastingAbilityId: 4 } }, c: { raw: { spellCastingAbilityId: 5 } }, f: { raw: {} } })[k] || null;
  const ddb = { classes: [
    { name: "Wizard", key: "w", caster: { kind: "spellbook", preparedMax: 6 } },
    { name: "Cleric", key: "c", caster: { kind: "classList", preparedMax: 3 } },
    { name: "Fighter", key: "f", caster: null },
  ] };
  assert.deepEqual(casterClasses(ddb, lookup), [
    { class: "Wizard", kind: "spellbook", preparedMax: 6, ability: "INT" },
    { class: "Cleric", kind: "classList", preparedMax: 3, ability: "WIS" },
  ]);
  assert.deepEqual(casterClasses({ classes: [{ name: "Fighter", key: "f", caster: null }] }, lookup), []);
});

test("prepared rule: every spell is prepared when none is flagged; otherwise only the usual ones", () => {
  const toki0813 = parseExport(JSON.parse(readFileSync("test/fixtures/ddb/toki-2026-08-13.json", "utf8"))).ddb;
  assert.ok(toki0813.spells.every((s) => isPrepared(toki0813, s, 1)));
  const ddb = { classes: [{ name: "Cleric", caster: { kind: "classList" } }, { name: "Bard", caster: { kind: "chosen" } }], spells: [
    { source: "Cleric", prepared: true }, { source: "Cleric", prepared: false }, { source: "Bard", prepared: false }, { source: "Feat: Fey Touched" },
  ] };
  assert.equal(isPrepared(ddb, ddb.spells[0], 1), true);
  assert.equal(isPrepared(ddb, ddb.spells[1], 1), false);
  assert.equal(isPrepared(ddb, ddb.spells[1], 0), true);
  assert.equal(isPrepared(ddb, ddb.spells[2], 1), true);
  assert.equal(isPrepared(ddb, ddb.spells[3], 1), true);
});

test("free casts and locked features are read through the lookup", () => {
  assert.deepEqual(freeCasts({ spells: [{ key: "s", free: { max: 1, reset: "LR" } }, { key: "t" }] }, () => ({ name: "Misty Step" })), [{ key: "s", name: "Misty Step", max: 1, reset: "LR" }]);
  const lk = lockedFeatures(dyp.ddb, dyp.lookup);
  assert.ok(lk.length > 0);
  assert.deepEqual(lk.map((l) => l.level), [...lk.map((l) => l.level)].sort((a, b) => a - b));
});

test("feature kind and training split", () => {
  assert.equal(featureKind({ db: "feats", raw: {} }), "feat");
  assert.equal(featureKind({ db: "features", raw: { entityRaceId: 9 } }), "species");
  assert.equal(featureKind({ db: "features", raw: {} }), "class");
  assert.deepEqual(trainingSplit({ proficiencies: ["Light Armor", "Shields", "Simple Weapons", "Thieves' Tools"], languages: ["Common"] }),
    { armor: ["Light Armor", "Shields"], weapons: ["Simple Weapons"], tools: ["Thieves' Tools"], languages: ["Common"] });
});

test("bonuses without a number: proficiency-bonus and ability-modifier bonuses are worked out from the character", () => {
  const ddb = {
    prof: 3, abilities: { CHA: 16, WIS: 14 },
    feats: [{ key: "feat:1" }, { key: "feat:2" }],
    bonuses: [], scaledBonuses: [
      { subType: "initiative", of: "PROF", componentId: 1 },
      { subType: "saving-throws", of: "CHA", componentId: 9 },
      { subType: "arcana", of: "WIS", componentId: 2 },
    ],
  };
  const lk = (k) => ({ "feat:1": { name: "Alert" }, "feat:2": { name: "Divine Order" } })[k] || null;
  assert.deepEqual(allInitiativeBonuses(ddb, lk), [{ src: "Alert", v: 3 }]);
  assert.deepEqual(allSaveBonuses(ddb, lk), [{ src: "Bonus", v: 3 }]);
  assert.deepEqual(skillBonuses(ddb, lk, "Arcana"), [{ src: "Divine Order", v: 2 }]);
  assert.deepEqual(skillBonuses(ddb, lk, "Religion"), []);
  const fixed = { bonuses: [{ subType: "sleight-of-hand", value: 2, componentId: 1 }], feats: [{ key: "feat:1" }] };
  assert.deepEqual(skillBonuses(fixed, lk, "Sleight of Hand"), [{ src: "Alert", v: 2 }]);
});

test("skillBonuses can leave out the numberless ones", () => {
  const ddb = { prof: 3, abilities: { WIS: 14 }, feats: [], bonuses: [{ subType: "arcana", value: 1, componentId: 1 }], scaledBonuses: [{ subType: "arcana", of: "WIS", componentId: 2 }] };
  assert.equal(skillBonuses(ddb, () => null, "Arcana").length, 2);
  assert.deepEqual(skillBonuses(ddb, () => null, "Arcana", { scaled: false }), [{ src: "Bonus", v: 1 }]);
});
