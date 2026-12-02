// Character math: one place for each number's formula. Pure; no imports, so dnd-sheets can inline this file
// into a built page. Inputs are plain numbers: scores, proficiency bonus, rank (0, 0.5, 1 or 2), bonus lists.
const sum = (list) => (list || []).reduce((t, n) => t + (n || 0), 0);

export const abilityMod = (score) => Math.floor((score - 10) / 2);

// Half proficiency rounds down (2024 Bard's Jack of All Trades, Remarkable Athlete).
export const halfProf = (prof) => Math.floor(prof / 2);

export const profPart = (prof, rank) => (rank === 0.5 ? halfProf(prof) : prof * (rank || 0));

export const saveTotal = ({ score, prof, proficient, bonuses }) => abilityMod(score) + (proficient ? prof : 0) + sum(bonuses);

export const skillTotal = ({ score, prof, rank, bonuses }) => abilityMod(score) + profPart(prof, rank) + sum(bonuses);

export const passiveScore = (input) => 10 + skillTotal(input);

export const initiativeTotal = ({ dexScore, bonuses }) => abilityMod(dexScore) + sum(bonuses);

export const spellSaveDC = ({ prof, score, bonus }) => 8 + prof + abilityMod(score) + (bonus || 0);

export const spellAttack = ({ prof, score, bonus }) => prof + abilityMod(score) + (bonus || 0);

// armor: { base, dex: "full" | "max2" | "none" } or null for no armor (10 + DEX).
export const armorClass = ({ armor, dexScore, parts }) => {
  const dex = abilityMod(dexScore);
  const extra = sum(parts);
  if (!armor) return 10 + dex + extra;
  const applied = armor.dex === "none" ? 0 : armor.dex === "max2" ? Math.min(2, dex) : dex;
  return armor.base + applied + extra;
};
