// characterView(envelope): "this character, at a glance", as plain JSON-safe data. Numbers only; no formulas.
// Prepared flags are reported as D&D Beyond gives them. A prepared caster with none marked gets a "not marked" note
// instead of a guess (dnd-sheets' own prepared rule, isPrepared, is not used here).
import { parseExport, SKILLS } from "./parse.mjs";
import { spellFromDdb } from "./spells.mjs";
import {
  definitionLookup, spellcastingAbility, casterClasses, spellBonus, allSaveBonuses, allInitiativeBonuses, skillBonuses,
  armorClass as armorParts, lockedFeatures, featureKind,
} from "./rules.mjs";
import { abilityMod, saveTotal, skillTotal, passiveScore, initiativeTotal, spellSaveDC, spellAttack, armorClass } from "./math.mjs";

const ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
const PASSIVES = ["Perception", "Insight", "Investigation"];
const values = (parts) => parts.map((p) => p.v);

// "Ranger: not marked" for each prepared-casting class whose non-cantrip spells have no prepared flag.
function preparedNote(ddb, lookup) {
  const notes = [];
  for (const k of ddb.classes || []) {
    if (!k.caster || k.caster.kind === "chosen") continue;
    const own = (ddb.spells || []).filter((s) => s.source === k.name && ((lookup(s.key) || { raw: {} }).raw.level || 0) > 0);
    if (own.length && !own.some((s) => s.prepared)) notes.push(`${k.name}: not marked`);
  }
  return notes.length ? notes.join("; ") : null;
}

export function characterView(envelope) {
  const { definitions, ddb, checks, corrections } = parseExport(envelope);
  const lookup = definitionLookup(definitions);
  const { abilities, prof } = ddb;

  const saveBon = values(allSaveBonuses(ddb, lookup));
  const saves = Object.fromEntries(ABILITIES.map((a) => {
    const proficient = ddb.saveProf.includes(a);
    return [a, { total: saveTotal({ score: abilities[a], prof, proficient, bonuses: saveBon }), proficient }];
  }));
  const skillInput = (name) => ({ score: abilities[SKILLS[name]], prof, rank: ddb.skills[name] || 0, bonuses: values(skillBonuses(ddb, lookup, name)) });
  const skills = Object.fromEntries(Object.keys(SKILLS).map((n) => [n, { total: skillTotal(skillInput(n)), rank: ddb.skills[n] || 0 }]));
  const passives = Object.fromEntries(PASSIVES.map((n) => [n, passiveScore(skillInput(n))]));

  const ac = armorParts(ddb, lookup);
  const casting = casterClasses(ddb, lookup).filter((c) => c.ability).map((c) => ({
    class: c.class, ability: c.ability,
    saveDC: spellSaveDC({ prof, score: abilities[c.ability], bonus: spellBonus(ddb, "spell-save-dc", c.class) }),
    attack: spellAttack({ prof, score: abilities[c.ability], bonus: spellBonus(ddb, "spell-attacks", c.class) }),
  }));
  const ability = spellcastingAbility(ddb, lookup);

  const spells = (ddb.spells || []).map((s) => ({ s, d: lookup(s.key) })).filter((x) => x.d).map(({ s, d }) => ({
    key: s.key, name: d.name, level: d.raw.level, school: d.raw.school || null, source: s.source,
    prepared: !!s.prepared, alwaysPrepared: !!s.alwaysPrepared, ritual: !!d.raw.ritual, concentration: !!d.raw.concentration,
    free: s.free || null, atWill: !!s.atWill, detail: spellFromDdb(d.raw, { level: ddb.identity.level, ability }),
  }));
  const named = (list, source) => list.map((f) => ({ f, d: lookup(f.key) })).filter((x) => x.d)
    .map(({ f, d }) => ({ name: d.name, source: source || featureKind(d), level: f.level ?? null }));

  return {
    identity: { name: ddb.identity.name, level: ddb.identity.level, species: ddb.identity.species, background: ddb.identity.background,
      classLine: ddb.identity.classLine, characterId: ddb.characterId, exportedAt: ddb.exportedAt },
    stats: {
      abilities: Object.fromEntries(ABILITIES.map((a) => [a, { score: abilities[a], mod: abilityMod(abilities[a]) }])),
      prof, saves, skills, passives,
      initiative: initiativeTotal({ dexScore: abilities.DEX, bonuses: values(allInitiativeBonuses(ddb, lookup)) }),
      ac: armorClass({ armor: ac.armorItem ? { base: ac.base, dex: ac.dex } : null, dexScore: abilities.DEX, parts: values(ac.parts) }),
      speed: ddb.speed.walk, hp: { max: ddb.hp.max, dice: ddb.hp.dice }, casting,
      senses: ddb.senses.map((x) => `${x.type} ${x.ft} ft`), resistances: ddb.defenses.resistances, immunities: ddb.defenses.immunities,
      languages: ddb.training.languages, proficiencies: ddb.training.proficiencies,
    },
    spells, preparedNote: preparedNote(ddb, lookup),
    feats: named(ddb.feats || [], "Feat"), features: named(ddb.features || []),
    locked: lockedFeatures(ddb, lookup).map(({ name, unlock, level }) => ({ name, unlock, level })),
    items: (ddb.items || []).map((i) => ({ i, d: lookup(i.key) })).filter((x) => x.d).map(({ i, d }) => ({
      name: i.customName || d.name, qty: i.qty, equipped: i.equipped, attuned: i.attuned, rarity: d.raw.rarity || null,
      needsAttunement: !!d.raw.canAttune, category: d.raw.filterType || d.raw.type || null, note: i.note || null,
    })),
    currency: ddb.currency, checks, corrections,
  };
}
