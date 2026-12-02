// Rules corrections: the known places where D&D Beyond's export leaves out what the rules say.
// Each entry is a reading of the rules and lands only with Ian's approval. This is a written list of known gaps,
// not a rules engine: nothing here reads rules text and works out effects on its own.
//
// A correction: { id, match: { db, ddbKey }, effect, rule: { source, text }, approvedBy: "Ian", approvedOn: "YYYY-MM-DD" }
// effect: { kind: "bonus", subType, value }   adds a bonus to ddb.bonuses, named for the matched definition
//         { kind: "at-will", spellKey }       marks that spell in ddb.spells as castable at will (no slot)
// It applies only when the character has the matched definition (definitions[db] holds ddbKey).

export const CORRECTIONS = [];

const KINDS = ["bonus", "at-will"];

export function validateCorrections(list) {
  const ids = new Set();
  for (const c of list) {
    const where = `correction ${c && c.id}`;
    if (!c || !c.id) throw new Error("correction has no id");
    if (ids.has(c.id)) throw new Error(`${where}: duplicate id`);
    ids.add(c.id);
    if (!c.match || !c.match.db || !c.match.ddbKey) throw new Error(`${where}: needs match.db and match.ddbKey`);
    if (!c.effect || !KINDS.includes(c.effect.kind)) throw new Error(`${where}: unknown effect kind "${c.effect && c.effect.kind}"`);
    if (c.effect.kind === "bonus" && !(c.effect.subType && typeof c.effect.value === "number")) throw new Error(`${where}: a bonus needs subType and a numeric value`);
    if (c.effect.kind === "at-will" && !c.effect.spellKey) throw new Error(`${where}: at-will needs spellKey`);
    if (!c.rule || !c.rule.source || !c.rule.text) throw new Error(`${where}: needs the rule (rule.source and rule.text)`);
    if (c.approvedBy !== "Ian") throw new Error(`${where}: not approved (approvedBy must be "Ian")`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.approvedOn || "")) throw new Error(`${where}: approvedOn must be YYYY-MM-DD`);
  }
}

// Returns a corrected copy of ddb, plus which corrections applied. Never changes its input.
export function applyCorrections(ddb, definitions, list = CORRECTIONS) {
  const out = structuredClone(ddb);
  const applied = [];
  for (const c of list) {
    const def = (definitions[c.match.db] || []).find((d) => d.ddbKey === c.match.ddbKey);
    if (!def) continue;
    if (c.effect.kind === "bonus") {
      out.bonuses.push({ subType: c.effect.subType, value: c.effect.value, src: def.name, componentId: null });
    } else {
      const spell = out.spells.find((s) => s.key === c.effect.spellKey);
      if (!spell) continue;
      spell.atWill = true;
    }
    applied.push({ id: c.id, effect: c.effect, rule: c.rule });
  }
  return { ddb: out, applied };
}
