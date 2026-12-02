# dnd-core

One D&D Beyond export parser and character math for Ian's projects (dnd-sheets, Brackenwall). Pure functions: an
export goes in, plain data comes out. No Notion, files, network or runtime dependencies. Node 22+, ES modules.

```sh
npm install github:Fryymann/dnd-core#v0.1.0
```

```js
import { characterView } from "dnd-core";
const view = characterView(JSON.parse(exportJson)); // export from the D&D Beyond Chrome extension (dndbeyond-character-v5)
view.stats.saves.WIS;      // { total: 6, proficient: true }
view.stats.passives;       // { Perception, Insight, Investigation }
view.spells[0];            // { name, level, source, prepared, free, atWill, detail, ... }
```

## What's in it

- `characterView(envelope)`: this character at a glance: identity, `stats` (numbers only), `spells`, `feats`,
  `features`, `locked`, `items`, `currency`, `checks`, and the `corrections` that applied. Prepared flags are D&D
  Beyond's as given; a prepared caster with none marked gets `preparedNote`.
- `parseExport(envelope)`: `{ definitions, ddb, checks, corrections }`, with D&D Beyond's known-bad fields worked around
  and reported in `checks` (`src/checks.mjs`).
- `rules`: spellcasting ability, spell bonuses, AC, bonuses to saves, initiative and skills, the prepared rule.
- `dnd-core/math`: the number formulas, with no imports. dnd-sheets inlines this file into its pages.
- Spell derivation (`spellFromDdb`), HTML to text (`htmlToText`).

## Rule order

Rules as written (the text of the feat, spell, feature or item, D&D 2024) first, then D&D Beyond, then whatever a
sheet did before. Where D&D Beyond's export leaves something out, a **correction** in `src/corrections.mjs` adds it,
with the rule that justifies it. Ian approves each one; see `docs/corrections.md`. Half proficiency rounds down.

Known limits: a bonus "equal to your modifier (minimum +1)" (Aura of Protection, Divine Order) is read as the modifier
alone, because the export doesn't carry the minimum.

## Versions

Semantic tags. A change to an output's shape or meaning is major, a new field is minor, and a fix that changes a number
is at least minor; its CHANGELOG line names the number. Projects take a new version when they choose to.

`npm test` runs the tests; fixtures are real exports in `test/fixtures/ddb/`.
