/* Solved set: every wrong choice says what it describes, and the line-by-line traces end at the answers. */
const assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const topicFiles = fs.readdirSync(path.join(__dirname, "..", "js", "topics")).map(f => "js/topics/" + f);
const { topics, solved, logic } = require("./load.js")([...topicFiles, "js/labs/marie.js", "js/solved.js"]);
const items = Object.fromEntries(topics.flatMap(t => t.ps).map(q => [q.n, q]));
const same = (a, b, text) => assert.equal(JSON.stringify(a), JSON.stringify(b), text);

same(Object.keys(solved.is).sort(), Object.keys(items).sort(), "items do not match the set");
for (const [n, is] of Object.entries(solved.is)) {
  assert.equal(is.length, 4, n);
  is.forEach((x, i) => {
    assert.equal(x === "", i === items[n].a, `${n} choice ${"abcd"[i]}: only the right answer has no label`);
    assert(!/<[a-z/]|&[a-z#]/i.test(x), `${n}: shown as plain text, so no HTML`);
  });
}
for (const [n, t] of Object.entries(solved.trace)) {
  t.rows.forEach(r => assert.equal(r.length, t.cols.length, `${n}: ${r}`));
  assert(logic.marie.EXAMPLES.some(e => e.id === t.run), `${n}: no program to run`);
}

/* Row k of the first trace is the state after line k, which is the answer to item 10 + k. */
const answer = n => items[n].c[items[n].a];
const rows = solved.trace["I-11"].rows;
for (let line = 1; line <= 9; line++) {
  const [ac, x, y, z] = rows[line].slice(-4);
  assert.equal(`AC=${ac}; x=${x}; y=${y}; z=${z}`, answer("I-" + (10 + line)), "line " + line);
}
const [ac, d] = solved.trace["I-26"].rows.at(-1).slice(-2);
assert.equal(`AC = ${ac}, D = ${d}`, answer("I-26"));
assert.equal(solved.trace["I-27"].rows.filter(r => r[0].startsWith("LOOP")).length + " time", answer("I-27"));
console.log(`solved ok: ${Object.keys(solved.is).length} items, ${Object.keys(solved.trace).length} traces`);
