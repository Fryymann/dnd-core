# Rules corrections

Rule order (Ian, 2026-11-30): **rules as written**, then D&D Beyond, then what a sheet did before. D&D Beyond's
export sometimes leaves out what a feat, spell, feature or item says: a spell castable at will, a bonus that never
reaches the stats. `src/corrections.mjs` is the written list of those known gaps. It is not a rules engine: nothing
reads rules text and works out effects on its own.

## An entry

The example is made up. Numberless bonuses such as Alert’s initiative, Aura of Protection and Divine Order are
already read from the export (`ddb.scaledBonuses`), so they are not corrections; what the export cannot say, like a
“minimum of +1”, is.

```js
{
  id: "example-do-not-copy",                    // unique, kebab-case
  match: { db: "feats", ddbKey: "0:0" },   // the definition the character must have
  effect: { kind: "bonus", subType: "stealth", value: 1 },
  rule: { source: "Illustrative only", text: "…the rule, quoted or paraphrased…" },
  approvedBy: "Ian",
  approvedOn: "2026-12-01",
}
```

Effects:

- `{ kind: "bonus", subType, value }` adds a bonus to `ddb.bonuses`, named for the matched definition.
- `{ kind: "at-will", spellKey }` sets `atWill: true` on that spell in `ddb.spells`. It applies only if the
  character has the spell.

An entry applies only when the character has the matched definition (`definitions[db]` holds `ddbKey`). A key
nobody has applies nothing. `parseExport(...).corrections` and `characterView` list the entries that applied, each
with its rule, so a number that differs from D&D Beyond shows its reason.

## Adding one

1. Ian reads `docs/correction-candidates.md` (run `node scripts/correction-candidates.mjs` to refresh it) and
   the rule, and approves the entry. `validateCorrections` refuses an entry without `approvedBy: "Ian"`, an
   `approvedOn` date, and the rule text.
2. Add the entry and a test that uses an export containing the thing.
3. Adding an entry is a minor version. The CHANGELOG entry names the number that changes.
