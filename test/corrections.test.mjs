import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseExport } from "../src/parse.mjs";
import { CORRECTIONS, validateCorrections, applyCorrections } from "../src/corrections.mjs";

const load = (n) => JSON.parse(readFileSync(`test/fixtures/ddb/${n}.json`, "utf8"));
const parsed = parseExport(load("bjorn-2026-11-08"));
const { definitions, ddb } = parsed;
const spell = definitions.spells[0];
const feat = definitions.feats[0];
const rule = { source: "test", text: "a test rule" };
const approval = { approvedBy: "Ian", approvedOn: "2026-12-01" };

const atWill = { id: "t-atwill", match: { db: "feats", ddbKey: feat.ddbKey }, effect: { kind: "at-will", spellKey: spell.ddbKey }, rule, ...approval };
const bonus = { id: "t-bonus", match: { db: "feats", ddbKey: feat.ddbKey }, effect: { kind: "bonus", subType: "perception", value: 2 }, rule, ...approval };

test("an at-will correction marks the spell and is reported as applied", () => {
  const out = applyCorrections(ddb, definitions, [atWill]);
  assert.equal(out.ddb.spells.find((s) => s.key === spell.ddbKey).atWill, true);
  assert.deepEqual(out.applied, [{ id: "t-atwill", effect: atWill.effect, rule }]);
});

test("a bonus correction adds one bonus named for the thing it comes from", () => {
  const out = applyCorrections(ddb, definitions, [bonus]);
  assert.equal(out.ddb.bonuses.length, ddb.bonuses.length + 1);
  assert.deepEqual(out.ddb.bonuses.slice(0, -1), ddb.bonuses);
  assert.deepEqual(out.ddb.bonuses.at(-1), { subType: "perception", value: 2, src: feat.name, componentId: null });
});

test("applyCorrections does not change its input", () => {
  const before = JSON.stringify(ddb);
  applyCorrections(ddb, definitions, [atWill, bonus]);
  assert.equal(JSON.stringify(ddb), before);
});

test("a correction for something the character lacks applies nothing", () => {
  const stranger = { ...bonus, id: "t-stranger", match: { db: "feats", ddbKey: "no-such-feat" } };
  const noSpell = { ...atWill, id: "t-nospell", effect: { kind: "at-will", spellKey: "no-such-spell" } };
  const out = applyCorrections(ddb, definitions, [stranger, noSpell]);
  assert.deepEqual(out.applied, []);
  assert.deepEqual(out.ddb, ddb);
});

test("validateCorrections rejects an entry that Ian has not approved, or without its rule", () => {
  assert.throws(() => validateCorrections([{ ...bonus, approvedBy: undefined }]), /approvedBy/);
  assert.throws(() => validateCorrections([{ ...bonus, approvedOn: undefined }]), /approvedOn/);
  assert.throws(() => validateCorrections([{ ...bonus, rule: { source: "x", text: "" } }]), /rule/);
  assert.throws(() => validateCorrections([{ ...bonus, effect: { kind: "mystery" } }]), /kind/);
  assert.doesNotThrow(() => validateCorrections([atWill, bonus]));
});

test("the shipped list passes validation and starts empty", () => {
  assert.doesNotThrow(() => validateCorrections(CORRECTIONS));
  assert.deepEqual(CORRECTIONS, []);
});

test("parseExport reports which corrections applied (none today)", () => {
  assert.deepEqual(parsed.corrections, []);
});
