import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { characterView } from "../src/index.mjs";

const view = (n) => characterView(JSON.parse(readFileSync(`test/fixtures/ddb/${n}.json`, "utf8")));
const hollenjo = view("hollenjo-2026-11-28"), fryinious = view("fryinious-2026-11-28"), merriweather = view("merriweather-2026-11-28");
const toki = view("toki-2026-11-08"), bob = view("bob-2026-11-08");

test("a view rejects an export from an unknown source", () => {
  assert.throws(() => characterView({ source: "roll20", character: {} }), /roll20/);
});

test("identity and spellcasting numbers (Hollenjo, Druid 5, WIS 16)", () => {
  assert.equal(hollenjo.identity.level, 5);
  assert.deepEqual(hollenjo.stats.casting, [{ class: "Druid", ability: "WIS", saveDC: 14, attack: 6 }]);
  assert.equal(hollenjo.stats.skills.Insight.total, 6);
  assert.equal(hollenjo.stats.passives.Insight, 16);
});

test("prepared flags are reported as given; a caster with none marked says so", () => {
  assert.equal(hollenjo.spells.filter((s) => s.prepared).length, 8);
  assert.equal(hollenjo.preparedNote, null);
  assert.equal(merriweather.spells.filter((s) => s.prepared).length, 0);
  assert.equal(merriweather.preparedNote, "Ranger: not marked");
});

test("Alert adds the proficiency bonus to initiative", () => {
  assert.equal(bob.stats.initiative, 1 + 3);
  assert.equal(merriweather.stats.initiative, 4 + 3);
});

test("Divine Order adds WIS to Fryinious's Arcana and Religion, with its source named in the data", () => {
  assert.equal(fryinious.stats.skills.Religion.total, 3 + 4);
  assert.equal(fryinious.stats.skills.Arcana.total, 3 + 3 + 4);
  assert.equal(fryinious.stats.passives.Investigation, 10 + fryinious.stats.skills.Investigation.total);
});

test("Toki's AC and saves: Plate +1, shield and cloak; Aura of Protection counts", () => {
  assert.equal(toki.stats.ac, 22);
  assert.equal(toki.stats.saves.STR.total, 9);
});

test("passive scores are 10 plus the skill total", () => {
  for (const v of [hollenjo, fryinious, merriweather, toki, bob]) {
    for (const k of ["Perception", "Insight", "Investigation"]) assert.equal(v.stats.passives[k], 10 + v.stats.skills[k].total);
  }
});

test("stats are numbers only, with all 18 skills", () => {
  for (const v of [hollenjo, bob]) {
    assert.equal(Object.keys(v.stats.skills).length, 18);
    for (const s of Object.values(v.stats.skills)) assert.equal(typeof s.total, "number");
    for (const s of Object.values(v.stats.saves)) assert.equal(typeof s.total, "number");
    assert.ok(Object.values(v.stats.passives).every((n) => Number.isFinite(n)));
  }
});

test("a non-caster has no casting entries and nothing is NaN", () => {
  const ddbless = JSON.parse(readFileSync("test/fixtures/ddb/bob-2026-11-08.json", "utf8"));
  ddbless.character.classes = ddbless.character.classes.filter((k) => k.definition.name === "Fighter");
  const v = characterView(ddbless);
  assert.deepEqual(v.stats.casting, []);
  assert.ok(!JSON.stringify(v).includes("NaN") && !JSON.stringify(v).includes("null,null"));
});

test("a view is plain JSON", () => {
  for (const v of [hollenjo, toki]) assert.deepEqual(JSON.parse(JSON.stringify(v)), v);
});

test("lists: spells with detail, items with custom names, locked features", () => {
  const fb = fryinious.spells.find((s) => s.name === "Guiding Bolt");
  assert.ok(fb && fb.level === 1 && fb.detail.attack === true);
  assert.ok(toki.items.some((i) => i.name === "Ironlung Solamnic Armor"));
  assert.ok(hollenjo.locked.length > 0 && fryinious.corrections.length === 0);
});
