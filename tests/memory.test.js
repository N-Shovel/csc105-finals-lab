const assert = require("node:assert");
const CSC = require("./load.js")(["js/topics/memory.js", "js/labs/memory.js"]);
const { simulate, average, flow, parse, LISTS } = CSC.logic.memory;
const plain = v => JSON.parse(JSON.stringify(v));
const near = (a, b, msg) => assert(Number.isFinite(a) && Math.abs(a - b) < 1e-6, `${msg || ""} ${a} vs ${b}`);

const t = CSC.topics[0], strip = s => s.replace(/<[^>]+>/g, "").replace(/&\w+;/g, "x");
assert(t.sections.length >= 5 && t.sections.length <= 8);
assert(t.cheat.length >= 8 && t.cheat.length <= 12);
assert(t.cards.length >= 18 && t.cards.length <= 28 && t.cards.every(c => c.length === 2));
assert(t.quiz.length >= 16 && t.quiz.length <= 24);
for (const q of t.quiz) {
  assert.equal(new Set(q.c).size, 4, q.q);
  assert.equal(q.not.length, 4, q.q);
  q.not.forEach((n, i) => assert.equal(n === "", i === q.a, q.q));
}
assert.deepEqual([0, 1, 2, 3].map(a => t.quiz.filter(q => q.a === a).length), [6, 6, 6, 6]);
const longest = t.quiz.filter(q => q.c.every((c, i) => i === q.a || strip(c).length < strip(q.c[q.a]).length)).length;
assert(longest <= t.quiz.length / 3, "right answer is the longest in " + longest);
for (const s of t.sections) {
  const marks = s.html.match(/<mark/g).length;
  assert(marks >= 3 && marks <= 20, `${s.id} has ${marks} marks`);
  if (s.lab) assert(CSC.labs.some(l => l.id === s.lab), s.lab);
}

/* Slide example: block 12 in an 8-line cache */
const at = ways => simulate({ refs: [12], ways })[0];
assert.equal(at(1).line, 4); assert.equal(at(2).set, 0); assert.equal(at(8).set, 0);

/* LRU and FIFO part ways on 0 4 0 8 */
assert.equal(simulate({ refs: [0, 4, 0, 8], ways: 2, policy: "LRU" })[3].out, 4);
assert.equal(simulate({ refs: [0, 4, 0, 8], ways: 2, policy: "FIFO" })[3].out, 0);
/* Quiz answers that depend on a trace */
assert.equal(simulate({ refs: [4, 8, 4, 12], ways: 2 })[3].out, 8);
assert.equal(simulate({ refs: [0, 8, 0, 8, 0, 8], ways: 1 }).at(-1).hits, 0);
assert.equal(simulate({ refs: [0, 8, 0, 8, 0, 8], ways: 2 }).at(-1).hits, 4);

/* The simulator against a second model: each set is an ordered list, oldest first. */
const model = (refs, ways, policy) => {
  const sets = new Map();
  return refs.map(b => {
    const key = b % (8 / ways), list = sets.get(key) || [], i = list.indexOf(b), hit = i >= 0;
    if (hit && policy === "LRU") { list.splice(i, 1); list.push(b); }
    if (!hit) { if (list.length === ways) list.shift(); list.push(b); }
    sets.set(key, list);
    return hit;
  });
};
const r = CSC.rng(7);
for (let n = 0; n < 300; n++) {
  const refs = Array.from({ length: 30 }, () => r.int(0, 20));
  for (const ways of [1, 2, 4, 8]) for (const policy of ["LRU", "FIFO"])
    assert.deepEqual(plain(simulate({ refs, ways, policy }).map(s => s.hit)), model(refs, ways, policy));
}
for (const list of Object.values(LISTS)) assert(Array.isArray(plain(parse(list))));
for (const bad of ["", "1 x", "-3", "1.5", "99999", Array(41).fill(1).join(" ")]) assert.equal(typeof parse(bad), "string", bad);
assert.deepEqual(plain(parse("1, 2,3  4")), [1, 2, 3, 4]);

/* Access time: both slide formulas, and the 1,000 request example */
near(average([{ hit: .9, time: 2 }, { hit: 1, time: 50 }]), .9 * 2 + .1 * (2 + 50));
const three = [{ hit: .8, time: 1 }, { hit: .75, time: 10 }, { hit: 1, time: 100 }];
near(average(three), 8);
assert.deepEqual(flow(three).map(l => [Math.round(l.arrive), Math.round(l.served)]), [[1000, 800], [200, 150], [50, 50]]);
near(flow(three).reduce((s, l) => s + l.spent, 0) / 1000, average(three));

/* Practice: recompute from the numbers printed in the prompt. */
const make = (id, seed) => CSC.problems.find(p => p.id === id).make(CSC.rng(seed));
const bold = html => [...html.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]), num = s => parseFloat(s.replace(/,/g, ""));
const kinds = new Set();
for (let seed = 0; seed < 300; seed++) {
  const e = make("mem-average", seed), n = bold(e.html).map(num), got = e.fields.map(f => f.answer);
  if (n.length === 3) {
    const [h, t1, tm] = n;
    [100 - h, t1 + tm, (h * t1 + (100 - h) * (t1 + tm)) / 100].forEach((v, i) => near(got[i], v, "two-level " + seed));
  } else {
    const [total, h1, t1, h2, t2, tm] = n, to2 = total * (100 - h1) / 100, to3 = to2 * (100 - h2) / 100;
    [to2, to3, (to2 * t2 + to3 * tm) / to2, (total * t1 + to2 * t2 + to3 * tm) / total].forEach((v, i) => near(got[i], v, "three-level " + seed));
  }

  const d = make("mem-transfer", seed), [ta, rate, bytes] = bold(d.html).map(num);
  [bytes * 8, bytes * 8 / (rate * 1e6) * 1000, ta + bytes * 8 / (rate * 1e3)].forEach((v, i) => near(d.fields[i].answer, v, "transfer " + seed));

  const m = make("mem-map", seed), b = bold(m.html), lines = num(b[0]), ways = b[1] === "direct mapped" ? 1 : num(b[1]), block = num(b[2].slice(6));
  let set = block, tag = 0; while (set >= lines / ways) { set -= lines / ways; tag++; }
  assert.deepEqual(plain(m.fields.map(f => f.answer)), [lines / ways, set, ways, tag]);

  const f = make("mem-fields", seed), [addr, size, line, kind] = bold(f.html), cache = num(size) * (size.includes("KB") ? 1024 : 1), count = cache / num(line);
  const w = kind === "direct mapped" ? 1 : kind === "fully associative" ? count : num(kind), idx = Math.log2(count / w), off = Math.log2(num(line));
  assert.deepEqual(plain(f.fields.map(x => x.answer)), [count, off, idx, num(addr) - idx - off]);
  assert(num(addr) - idx - off > 0);
  kinds.add(kind + n.length);
  for (const p of [e, d, m, f]) assert(p.steps.length >= 3 && typeof p.draw === "function");
}
assert(kinds.size >= 6);
console.log(`memory: ok. ${t.sections.length} sections, ${t.cards.length} cards, ${t.quiz.length} quiz (${longest} with the longest right), ${CSC.labs.length} labs, ${CSC.problems.length} problems x 300 seeds`);
