// Rules that need only the export (moved from dnd-sheets src/compile/compile.mjs).
// Every function takes the parsed `ddb` and, where it needs a definition, a lookup:
//   lookup(key) -> { db, name, raw } | null
// dnd-sheets passes its Notion rows (same shape); definitionLookup() builds one from parseExport's definitions.

const STAT = { 1: "STR", 2: "DEX", 3: "CON", 4: "INT", 5: "WIS", 6: "CHA" };
const ARMOR_DEX = { 1: "full", 2: "max2", 3: "none" };
const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function definitionLookup(definitions) {
  const byKey = new Map();
  for (const [db, defs] of Object.entries(definitions || {})) {
    for (const d of defs) byKey.set(d.ddbKey, { db, name: d.name, raw: d.raw });
  }
  return (key) => byKey.get(key) || null;
}

// The spellcasting ability of the first class whose definition names one (null for a non-caster).
export function spellcastingAbility(ddb, lookup) {
  const k = (ddb.classes || []).map((c) => lookup(c.key)).find((r) => r && r.raw.spellCastingAbilityId);
  return k ? STAT[k.raw.spellCastingAbilityId] : null;
}

// Every casting class with its own ability (a multiclass caster has one each).
export function casterClasses(ddb, lookup) {
  return (ddb.classes || []).filter((k) => k.caster).map((k) => {
    const r = lookup(k.key);
    return { class: k.name, kind: k.caster.kind, preparedMax: k.caster.preparedMax ?? null, ability: (r && STAT[r.raw.spellCastingAbilityId]) || null };
  });
}

// Item and feature bonuses DDB gives as modifiers. "spell-attacks" counts for every class; "<class>-spell-attacks"
// only for a class the character has (a Bloodwell Vial on a Wizard adds nothing). With className, only that class's
// own prefixed bonus counts, plus the unprefixed ones.
export function spellBonus(ddb, what, className) {
  const classSlugs = new Set((ddb.classes || []).map((k) => slugify(k.name)));
  const only = className ? slugify(className) : null;
  return (ddb.bonuses || []).filter((b) => {
    const m = new RegExp(`^(?:(.+)-)?${what}$`).exec(b.subType || "");
    return m && (!m[1] || (only ? m[1] === only : classSlugs.has(m[1])));
  }).reduce((t, b) => t + b.value, 0);
}

// The name of the item or feature a bonus comes from (its componentId is the last part of the key).
function sourceName(ddb, lookup, componentId) {
  const k = [...(ddb.items || []), ...(ddb.feats || []), ...(ddb.features || [])].map((x) => x.key).find((key) => key.split(":").pop() === String(componentId));
  const r = k && lookup(k);
  return (r && r.name) || "Bonus";
}

// A bonus to every saving throw (Cloak of Protection), named by its source.
export function saveBonuses(ddb, lookup) {
  return (ddb.bonuses || []).filter((b) => b.subType === "saving-throws").map((b) => ({ src: sourceName(ddb, lookup, b.componentId), v: b.value }));
}
export function initiativeBonuses(ddb) {
  return (ddb.bonuses || []).filter((b) => b.subType === "initiative").map((b) => ({ src: b.src || "Bonus", v: b.value }));
}
export const concentrationAdvantage = (ddb, lookup) => (ddb.concAdvantage ? sourceName(ddb, lookup, ddb.concAdvantage.componentId) : null);

// AC from the equipped armor and the bonus parts. dex: "full" | "max2" | "none".
export function armorClass(ddb, lookup) {
  const known = (ddb.items || []).map((i) => ({ i, r: lookup(i.key) })).filter((x) => x.r);
  const mods = (r) => (r.raw.grantedModifiers || []).filter((m) => m.subType === "armor-class").reduce((t, m) => t + (m.fixedValue || 0), 0);
  const armor = known.find(({ i, r }) => i.equipped && [1, 2, 3].includes(r.raw.armorTypeId));
  const ac = armor
    ? { armor: armor.r.name, armorItem: armor.i.customName || armor.r.name, base: (armor.r.raw.armorClass || 10) + mods(armor.r), dex: ARMOR_DEX[armor.r.raw.armorTypeId], parts: [] }
    : { armor: "Unarmored", armorItem: null, base: 10, dex: "full", parts: [] };
  for (const { i, r } of known) {
    if (!i.equipped || (r.raw.canAttune && !i.attuned) || [1, 2, 3].includes(r.raw.armorTypeId)) continue;
    const v = (r.raw.armorTypeId === 4 ? r.raw.armorClass || 0 : 0) + mods(r);
    if (v) ac.parts.push({ src: i.customName || r.name, v });
  }
  return ac;
}

// dnd-sheets' prepared rule (spec 4.2): cantrips, always-prepared and free-cast spells, spells DDB flags, every spell
// of a chosen-at-level-up class, and any spell from a non-class source are prepared. A character with no flag on any
// spell has every spell prepared. characterView does NOT use this: it reports DDB's flags as given.
export function isPrepared(ddb, spell, level) {
  const noFlags = !(ddb.spells || []).some((s) => s.prepared);
  const chosen = new Set((ddb.classes || []).filter((k) => k.caster && k.caster.kind === "chosen").map((k) => k.name));
  const classNames = new Set((ddb.classes || []).map((k) => k.name));
  return noFlags || level === 0 || !!spell.alwaysPrepared || !!spell.free || !!spell.prepared || chosen.has(spell.source) || !classNames.has(spell.source);
}

// Spells a feat, species or background lets the character cast without a slot a counted number of times.
export function freeCasts(ddb, lookup) {
  return (ddb.spells || []).filter((s) => s.free).map((s) => ({ key: s.key, name: (lookup(s.key) || {}).name || null, max: s.free.max, reset: s.free.reset }));
}

// Features above the character's level ("Coming later"), sorted by level then name.
export function lockedFeatures(ddb, lookup) {
  return (ddb.lockedFeatures || []).filter((l) => lookup(l.key))
    .map((l) => ({ key: l.key, name: lookup(l.key).name, unlock: l.unlock, level: l.level }))
    .sort((a, b) => a.level - b.level || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

// "feat", "species" or "class", from a lookup entry.
export const featureKind = (def) => (def.db === "feats" ? "feat" : def.raw.entityRaceId || def.raw.entityRaceTypeId ? "species" : "class");

export function trainingSplit(training) {
  const out = { armor: [], weapons: [], tools: [], languages: [...((training && training.languages) || [])] };
  for (const p of (training && training.proficiencies) || []) {
    if (/armor|shields/i.test(p)) out.armor.push(p); else if (/weapon/i.test(p)) out.weapons.push(p); else out.tools.push(p);
  }
  return out;
}

// ---- Bonuses D&D Beyond gives without a number ----
// The parser keeps these in ddb.scaledBonuses: { subType, of: "PROF" | "STR".."CHA", src, componentId }. "PROF" is a
// bonus equal to the proficiency bonus (Alert's initiative); an ability is a bonus equal to that ability's modifier
// (Aura of Protection's saves, Divine Order: Thaumaturge's Arcana and Religion). D&D Beyond's modifier does not carry
// a rule's "minimum of +1" (Aura of Protection, Thaumaturge); that belongs in a rules correction, not here.
const modOf = (score) => Math.floor((score - 10) / 2);
const scaledValue = (ddb, b) => (b.of === "PROF" ? ddb.prof : modOf((ddb.abilities || {})[b.of] ?? 10));
const scaledParts = (ddb, lookup, subType) => (ddb.scaledBonuses || []).filter((b) => b.subType === subType)
  .map((b) => ({ src: sourceName(ddb, lookup, b.componentId), v: scaledValue(ddb, b) }));

// Numeric and scaled bonuses together, as [{ src, v }] with the scaled ones worked out from the current scores.
export const allSaveBonuses = (ddb, lookup) => [...saveBonuses(ddb, lookup), ...scaledParts(ddb, lookup, "saving-throws")];
export const allInitiativeBonuses = (ddb, lookup) => [...initiativeBonuses(ddb), ...scaledParts(ddb, lookup, "initiative")];
// Bonuses to one skill's checks (and so its passive score): a bonus named for the skill, from an item or feat.
// { scaled: false } leaves out the numberless ones (a proficiency-bonus or ability-modifier bonus).
export const skillBonuses = (ddb, lookup, skillName, { scaled = true } = {}) => {
  const sub = slugify(skillName);
  const fixed = (ddb.bonuses || []).filter((b) => b.subType === sub).map((b) => ({ src: sourceName(ddb, lookup, b.componentId), v: b.value }));
  return scaled ? [...fixed, ...scaledParts(ddb, lookup, sub)] : fixed;
};
