/* Every problem-set item must point at passages that exist, once each, in the notes of its own topic. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const CSC = require("./load.js")([...fs.readdirSync("js/topics").map(f => "js/topics/" + f), "js/proof.js"]);

const squash = s => s.replace(/\s+/g, "");
const named = { lt: "<", gt: ">", amp: "&", larr: "←", ndash: "–", times: "×", minus: "−", quot: '"' };
const text = html => squash(html.replace(/<[^>]+>/g, "").replace(/&(\w+);/g, (all, k) => named[k] ?? all));
const starts = html => [...html.matchAll(/<(?:p|li|tr|pre|div class="note[^"]*")(?: [^>]*)?>/g)].map(m => text(html.slice(m.index)));

const items = CSC.topics.flatMap(t => t.ps.map(q => [q.n, t]));
assert.equal(items.length, 62);
assert.equal(Object.keys(CSC.proof).sort().join(), items.map(([n]) => n).sort().join());
let count = 0;
for (const [n, t] of items) {
  for (const [part, passages] of Object.entries(CSC.proof[n])) {
    const s = t.sections.find(x => x.id === part);
    assert.ok(s, `${n}: ${t.id} has no part "${part}"`);
    for (const p of passages) {
      assert.equal(starts(s.html).filter(x => x.startsWith(squash(p))).length, 1, `${n}: "${p}" must start one passage of ${t.id}/${part}`);
      count++;
    }
  }
}
console.log(`proof ok: ${items.length} items, ${count} passages`);
