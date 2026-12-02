# Bonus subtypes in the fixture exports

Survey of every `bonus` modifier in the eight fixture characters plus Tythus (`node scripts/survey-bonuses.mjs`).

**Finding:** no numeric bonus names a skill or all checks, so `skillBonuses` has nothing to count from `ddb.bonuses` in
these exports. The skill and initiative bonuses that exist come without a number and are kept in `ddb.scaledBonuses`:

| Source | Modifier | Meaning |
| --- | --- | --- |
| Alert (Bob, Fryinious, Merriweather) | `initiative`, `bonusTypes [1]` | add your proficiency bonus |
| Divine Order: Thaumaturge (Fryinious) | `arcana`, `religion`, `statId 5` | add your WIS modifier |
| Aura of Protection (Toki) | `saving-throws`, `statId 6` | add your CHA modifier |

D&D Beyond's modifier does not carry the rule's "minimum of +1" (Aura of Protection, Thaumaturge). dnd-core adds the
raw modifier and leaves the minimum to a rules correction Ian approves.

## Numeric bonus subtypes found

| subType | count | characters | values |
| --- | --- | --- | --- |
| armor-class | 9 | dyp, toki, tythus | 1 |
| charisma-score | 5 | dyp, toki | 1 |
| choose-an-ability-score | 2 | tythus | 1 |
| constitution-score | 7 | bjorn, bob, dyp, fryinious, toki, tythus | 1 |
| dexterity-score | 14 | bjorn, dyp, hollenjo, merriweather, toki | 1, 2 |
| hit-points | 4 | bob, dyp, merriweather, tythus | 4, 2 |
| hit-points-per-level | 6 | bjorn, dyp, merriweather, toki | 1, 2 |
| initiative | 2 | toki | 5 |
| intelligence-score | 7 | bjorn, bob, dyp, fryinious, merriweather, toki | 2, 1 |
| magic | 7 | bob, dyp, toki, tythus | 1, 3, 2 |
| ranged-weapon-attacks | 1 | merriweather | 2 |
| saving-throws | 3 | dyp, toki | 1 |
| sorcerer-spell-attacks | 1 | bjorn | 1 |
| sorcerer-spell-save-dc | 1 | bjorn | 1 |
| speed | 1 | dyp | 10 |
| spell-attacks | 1 | bjorn | 1 |
| spell-group-healing | 1 | fryinious | 2 |
| strength-score | 6 | toki | 2, 1 |
| wisdom-score | 7 | bjorn, dyp, fryinious, hollenjo, tythus | 1, 2 |
| wizard-spell-attacks | 1 | bjorn | 1 |
| wizard-spell-save-dc | 1 | bjorn | 1 |
