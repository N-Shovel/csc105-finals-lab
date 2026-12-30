const assert = require("node:assert");
const CSC = require("./load.js")(["js/topics/pipeline.js", "js/labs/pipeline.js"]);
const { parse, schedule, relation } = CSC.logic.pipeline;
const run = (t, o) => { const p = schedule(parse(t), o); return [p.cycles, p.stalls]; };
const eq = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);

eq(run("ADD R1, R2, R3\nSUB R4, R1, R5"), [8, 2], "RAW, no forwarding");
eq(run("ADD R1, R2, R3\nSUB R4, R1, R5", { forward: true }), [6, 0], "RAW, forwarding");
eq(run("LW R1, 0(R2)\nADD R3, R1, R4", { forward: true }), [7, 1], "load-use");
eq(run("ADD R1, R2, R3\nSUB R4, R1, R5\nAND R6, R4, R7"), [11, 4], "quiz item: two dependent pairs");
eq(run("ADD R1, R2, R3\nOR R8, R9, R9\nSUB R4, R1, R5"), [8, 1], "one instruction between");
eq(run("BEQ R1, R2, L\nADD R3, R4, R5"), [8, 2], "branch in EX");
eq(run("BEQ R1, R2, L\nADD R3, R4, R5", { branchIn: "ID" }), [7, 1], "branch in ID");
eq(run("LW R1, 0(R2)\nADD R3, R4, R5\nSUB R6, R7, R8\nAND R9, R10, R11", { onePort: true }), [9, 1], "IF against MEM");
eq(run("ADD R1, R2, R3\nSUB R4, R5, R6\nAND R7, R8, R9\nOR R10, R11, R12"), [8, 0], "ideal");
eq(relation(...parse("ADD R1, R2, R3\nSUB R4, R1, R5")), ["RAW"]);
assert.throws(() => parse("ADD R1, R2"), /Line 1/);
assert.throws(() => parse("ADD R1, R2, R3\nFOO R1"), /Line 2/);

/* Independent check: move a scoreboard one clock at a time. */
function clocked(ins, forward) {
  let pc = 0, id = null, ifs = null, cycle = 0, done = 0; const pipe = []; // pipe: { i, age } after ID
  while (done < ins.length && cycle < 999) {
    cycle++;
    pipe.forEach(p => p.age++);                                   // 1 EX, 2 MEM, 3 WB
    if (id == null && ifs != null) { id = ifs; ifs = null; }
    if (ifs == null && pc < ins.length) ifs = pc++;
    if (id != null) {
      const wait = ins[id].s.some(r => { const w = pipe.filter(p => ins[p.i].d === r).sort((a, b) => b.i - a.i)[0]; return w && (forward ? ins[w.i].op === "LW" && w.age < 2 : w.age < 3); });
      if (!wait) { pipe.push({ i: id, age: 0 }); id = null; }
    }
    done = pipe.filter(p => p.age >= 3).length;
  }
  return cycle;
}
for (let seed = 0; seed < 300; seed++) for (const p of CSC.problems) {
  const q = p.make(CSC.rng(seed)), a = q.fields.map(f => f.answer);
  if (p.id === "pipe-cycles") { const [k, n] = q.html.match(/<b>(\d+)/g).map(x => +x.slice(3)); let t = 0; for (let i = 0; i < n; i++) t = i ? t + 1 : k; eq([a[0], a[1]], [n * k, t]); assert(Math.abs(a[2] * t - n * k) < 1e-9); }
  if (p.id === "pipe-hazard") { const rel = relation(...parse(q.html.match(/<pre>([^]*)<\/pre>/)[1])); eq(rel.length ? rel : ["None"], [a[0]]); }
  if (p.id === "pipe-stalls") { const ins = parse(q.html.match(/<pre>([^]*)<\/pre>/)[1]), c = clocked(ins, /<b>on</.test(q.html)); eq([a[0], a[1]], [c - ins.length - 4, c], "seed " + seed); }
}
console.log("pipeline ok");
