# Changelog

## 0.1.0

- Parser, checks, text and spell derivation, moved from dnd-sheets unchanged (`parseExport`, `runChecks`,
  `htmlToText`, `spellFromDdb`).
- New: `characterView`, the math module, the rules moved from dnd-sheets' compiler, the corrections framework (empty).
- New in `ddb`: `scaledBonuses`, bonuses D&D Beyond gives as "your proficiency bonus" or "an ability modifier" and the
  old parser dropped: Alert's initiative, Aura of Protection's saves, Divine Order's Arcana and Religion.
- Numbers that differ from dnd-sheets' own math: half proficiency rounds down (was a fraction); skill bonuses and
  initiative and save bonuses from numberless modifiers now count (dnd-sheets keeps its old values until it switches).
