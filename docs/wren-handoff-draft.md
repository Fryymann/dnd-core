# Handoff to Wren: dnd-core for the Brackenwall party view (DRAFT, not sent)

Not sent. Sending needs two things: Noti adds Wren to the Waiting on options in Comms (thread
429fe8ecae8f814e818fcb92f53e4af8), and Ian says OK. When both are true, this goes at the bottom of the D&D sheets
thread or a new Request, starting with the crew name.

---

Wren, this is the shared D&D Beyond tool for the Brackenwall party view. Ian approved it, and it is live.

**The package.** `github:Fryymann/dnd-core#v0.1.0` (public repo `Fryymann/dnd-core`). Pure ESM, no runtime dependencies,
Node 22 or newer. Install with `npm install github:Fryymann/dnd-core#v0.1.0`. `README.md` in the repo is the API.
`hud/lib/party.js` is CommonJS, so load it with `await import("dnd-core")`, or build on it from the SvelteKit app, which
is ESM already.

**What to call.** `characterView(envelope)` takes one D&D Beyond export file, parsed from JSON exactly as it sits in
`dnd_beyond_exports/`, and returns plain JSON-safe data:

- `identity`: name, level, species, background, class line, export time.
- `stats`: ability scores and modifiers, saves, all 18 skills, passives, initiative, AC, speed, HP, spell save DC and
  attack per casting class, senses, resistances, languages, proficiencies. Numbers only, no formulas.
- `spells`: name, level, school, source, prepared flag, always prepared, free casts, ritual, concentration, and `detail`
  (cast time, range, components, duration, text).
- `feats`, `features`, `locked` (features that arrive at a later level), `items` (qty, equipped, attuned, rarity,
  note), `currency`.
- `preparedNote` and `checks`: where the export is doubtful. Show them to Ian; do not hide them.
- `corrections`: rules corrections that applied. The list is empty until Ian approves some.

A printed view of three characters is in `docs/ian-check/` (Hollenjo, Fryinious, Merriweather), so you can see the shape
without running anything. `node scripts/print-view.mjs <export.json>` prints one.

**What Ian wants the party view to be.** For the DM only. Who has which spells, feats, equipment and inventory, plus
quick stats, so Ian can plan chances for players to use their characters in creative ways. It is for glancing, not for
tracking. Same test as the rest of the app: does it help Ian improvise.

**Rules (Ian).** Rules as written win, then D&D Beyond. D&D Beyond misses some feat and item bonuses and shows at-will
casts as slot spells. dnd-core owns that: do not add your own bonus math in the app. If a number looks wrong against
D&D Beyond, tell Ian and he decides whether it becomes a correction in dnd-core; it does not get patched in Brackenwall.

**What changes in Brackenwall.** `hud/lib/party.js` reads only a few raw fields from the export. Replace its bonus
sources and its summary with `characterView`, keeping its rule of one newest export per character. Do not copy dnd-core's
parsing into the app.

**Also in the app, separate from the party view.**

- A quest items panel, kept apart from character inventory.
- Loot history (what the players have been given) and a record of what happened at the table. This is the player view:
  campaign and story info Ian chooses to share, so players can look things up and add them to D&D Beyond themselves.
  There are no character sheets.
- Table-only. It runs on Ian's DM laptop, players join over its LAN, no logins, nothing on the internet. The app's own
  data lives in SQLite. Characters stay in D&D Beyond; nothing syncs back.

**Not decided yet.** Ian is still checking dnd-core's numbers against D&D Beyond for Hollenjo, Fryinious and Merriweather.
Corrections he approves ship as `v0.2.0`; bump the tag when they do. Fryinious's export has nothing equipped, so his AC
reads 9; that is the export, not a bug, unless Ian says otherwise.

**Do not do.** No design is built in `hud/` or `app/` until Ian approves the design doc. This note only says which
package to use once he has.
