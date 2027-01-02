/* Keyword guide: two hours exactly, every topic once, every word complete, every unique word really unique. */
const assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const topicFiles = fs.readdirSync(path.join(__dirname, "..", "js", "topics")).map(f => "js/topics/" + f);
const { topics, keywords } = require("./load.js")([...topicFiles, "js/keywords.js"]);

assert.equal(keywords.reduce((sum, b) => sum + b.min, 0), 120);
const blocks = keywords.filter(b => b.words);
assert.equal(blocks.map(b => b.topic).sort().join(), topics.map(t => t.id).sort().join());

const low = x => x.toLowerCase();
for (const b of blocks) for (const w of b.words) {
  assert(w.length === 3 && w.every(x => x.trim()), `${b.topic}: incomplete word ${w}`);
  assert(!/<[a-z/]|&[a-z#]/i.test(w.join()), `${w[0]}: shown as plain text, so no HTML`);
}
const all = blocks.flatMap(b => b.words);
for (const [i, what] of [[0, "keyword"], [2, "unique word"]]) {
  const seen = all.map(w => low(w[i]));
  assert.deepEqual(seen.filter((x, n) => seen.indexOf(x) !== n), [], "repeated " + what);
}
console.log(`keywords ok: ${all.length} words in ${blocks.length} blocks`);
