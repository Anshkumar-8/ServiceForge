// Compare the two captures case by case; prints a summary and every differing pair verbatim.
import { readFileSync } from "node:fs";
const l = JSON.parse(readFileSync(new URL("./schema-rejections-legacy.json", import.meta.url)));
const u = JSON.parse(readFileSync(new URL("./schema-rejections-upgraded.json", import.meta.url)));
const body = (c) => JSON.stringify({ outcome: c.outcome, isError: c.isError, text: c.text, code: c.code, message: c.message });
let same = 0; const diffs = [];
l.cases.forEach((c, i) => { if (body(c) === body(u.cases[i])) same++; else diffs.push([c, u.cases[i]]); });
console.log(`legacy sdk ${l.sdk} zod ${l.zod}; upgraded sdk ${u.sdk} zod ${u.zod}`);
console.log(`${l.cases.length} cases: ${same} identical, ${diffs.length} different`);
for (const [a, b] of diffs) {
  console.log(`\n### ${a.tool} / ${a.case}\nLEGACY:   ${body(a)}\nUPGRADED: ${body(b)}`);
}
