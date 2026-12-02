// Lists every distinct bonus subType in the fixture exports, with a count and one example source.
// Usage: node scripts/survey-bonuses.mjs
import { readFileSync, readdirSync } from "node:fs";
import { parseExport } from "../src/parse.mjs";

const dir = "test/fixtures/ddb";
const seen = new Map();
for (const f of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
  const { ddb } = parseExport(JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));
  for (const b of ddb.bonuses) {
    const e = seen.get(b.subType) || { n: 0, chars: new Set(), values: new Set(), src: b.src };
    e.n++; e.chars.add(f.split("-20")[0]); e.values.add(b.value);
    seen.set(b.subType, e);
  }
}
console.log("| subType | count | characters | values |\n| --- | --- | --- | --- |");
for (const [k, e] of [...seen].sort(([a], [b]) => (a < b ? -1 : 1))) console.log(`| ${k} | ${e.n} | ${[...e.chars].join(", ")} | ${[...e.values].join(", ")} |`);
