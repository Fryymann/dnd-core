// Prints characterView for one export as Markdown, for a person to compare with D&D Beyond.
// Usage: node scripts/print-view.mjs <export.json> [--out file.md]
import { readFileSync, writeFileSync } from "node:fs";
import { characterView } from "../src/index.mjs";

const args = process.argv.slice(2);
const file = args[0];
const out = args.includes("--out") ? args[args.indexOf("--out") + 1] : null;
if (!file) { console.error("usage: node scripts/print-view.mjs <export.json> [--out file.md]"); process.exit(1); }

const v = characterView(JSON.parse(readFileSync(file, "utf8")));
const sign = (n) => (n >= 0 ? `+${n}` : `${n}`);
const L = [];
const { identity: id, stats: s } = v;

L.push(`# ${id.name}: what dnd-core reads`, "",
  `${id.classLine}, level ${id.level}, ${id.species}, ${id.background}. Export taken ${id.exportedAt}.`,
  "Compare each line with the D&D Beyond sheet. Mark any that differ.", "");

L.push("## Numbers", "",
  `- AC **${s.ac}**, initiative **${sign(s.initiative)}**, speed ${s.speed} ft, HP ${s.hp.max}, proficiency bonus ${sign(s.prof)}`,
  `- Passives: Perception ${s.passives.Perception}, Insight ${s.passives.Insight}, Investigation ${s.passives.Investigation}`);
for (const c of s.casting) L.push(`- Casting (${c.class}, ${c.ability}): spell save DC **${c.saveDC}**, spell attack **${sign(c.attack)}**`);
L.push("", "| Ability | Score | Mod | Save | Proficient |", "| --- | --- | --- | --- | --- |");
for (const [a, x] of Object.entries(s.abilities)) L.push(`| ${a} | ${x.score} | ${sign(x.mod)} | ${sign(s.saves[a].total)} | ${s.saves[a].proficient ? "yes" : ""} |`);
L.push("", "| Skill | Total | Training |", "| --- | --- | --- |");
const RANK = ["", "proficient", "expertise"];
for (const [n, x] of Object.entries(s.skills)) L.push(`| ${n} | ${sign(x.total)} | ${RANK[x.rank] ?? x.rank} |`);
L.push("", `Senses: ${s.senses.join(", ") || "none"}. Resistances: ${s.resistances.join(", ") || "none"}. Immunities: ${s.immunities.join(", ") || "none"}.`,
  `Languages: ${s.languages.join(", ")}.`, `Proficiencies: ${s.proficiencies.join(", ")}.`, "");

L.push("## Spells", "");
if (v.preparedNote) L.push(`Prepared flags are as D&D Beyond gave them. **Note: ${v.preparedNote}.**`, "");
const spells = v.spells.slice().sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
if (spells.length) {
  L.push("| Lvl | Spell | Source | Prepared | Notes |", "| --- | --- | --- | --- | --- |");
  for (const p of spells) {
    const notes = [p.alwaysPrepared && "always prepared", p.free && `free cast ${p.free.max}/${p.free.reset}`, p.atWill && "at will", p.ritual && "ritual", p.concentration && "concentration"].filter(Boolean).join(", ");
    L.push(`| ${p.level} | ${p.name} | ${p.source} | ${p.prepared ? "yes" : ""} | ${notes} |`);
  }
} else L.push("None.");
L.push("");

const names = (list) => list.map((f) => f.name).join(", ") || "none";
L.push("## Feats and features", "", `**Feats:** ${names(v.feats)}`, "", `**Features:** ${names(v.features)}`, "");
if (v.locked.length) L.push(`**Coming later:** ${v.locked.map((l) => `${l.name} (level ${l.level})`).join(", ")}`, "");

L.push("## Items", "", "| Item | Qty | Equipped | Attuned | Rarity |", "| --- | --- | --- | --- | --- |");
for (const i of v.items) L.push(`| ${i.name} | ${i.qty} | ${i.equipped ? "yes" : ""} | ${i.attuned ? "yes" : ""} | ${i.rarity || ""} |`);
const cur = Object.entries(v.currency || {}).map(([k, n]) => `${n} ${k}`).join(", ");
L.push("", `Currency: ${cur || "none"}`, "");

L.push("## What dnd-core flagged", "");
if (v.checks.length) for (const c of v.checks) L.push(`- \`${c.code}\` (${c.field}): ${c.note}`); else L.push("Nothing.");
L.push("", `Rules corrections applied: ${v.corrections.length ? v.corrections.map((c) => c.id || JSON.stringify(c)).join(", ") : "none (the list is empty until you approve some)"}.`, "");

const text = L.join("\n");
if (out) writeFileSync(out, text); else process.stdout.write(text);
