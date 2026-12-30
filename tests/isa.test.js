/* node tests/isa.test.js */
const assert = require("node:assert");
const CSC = require("./load.js")(["js/topics/isa.js", "js/labs/isa.js"]);
const L = CSC.logic.isa, topic = CSC.topics[0];
/* Objects come from another vm context, so compare them as JSON. */
const same = (got, want, msg) => assert.strictEqual(JSON.stringify(got), JSON.stringify(want), msg);
const text = html => html.replace(/<[^>]+>/g, " ");

/* Handout: C = A + B with A = 7, B = 5 leaves 12 in C on every machine. */
const e1 = L.EXPRESSIONS[0].programs;
same(e1.stack, ["PUSH A", "PUSH B", "ADD", "POP C"]);
same(e1.acc, ["Load A", "Add B", "Store C"]);
same(e1.regmem, ["Load R1, A", "Add R1, B", "Store C, R1"]);
same(e1.loadstore, ["Load R1, A", "Load R2, B", "Add R1, R1, R2", "Store C, R1"]);
same(L.run("stack", e1.stack, { A: 7, B: 5 }).map(t => t.stack), [[7], [7, 5], [12], []]);

/* Every lab expression gives the right value on every machine, with the counts taught in the lesson. */
const value = [(a, b) => a + b, (a, b, c) => a + b - c, (a, b, c) => (a + b) * (a - c)];
const counts = [
  { stack: [4, 3], acc: [3, 3], regmem: [3, 3], loadstore: [4, 3] },
  { stack: [6, 4], acc: [4, 4], regmem: [4, 4], loadstore: [6, 4] },
  { stack: [8, 5], acc: [7, 7], regmem: [6, 5], loadstore: [7, 4] }
];
L.EXPRESSIONS.forEach((e, i) => {
  for (const [A, B, C] of [[7, 5, 2], [-3, 4, 9], [0, 0, 0], [99, -99, 50]]) for (const k of L.KEYS) {
    const end = L.run(k, e.programs[k], { A, B, C: e.dest === "C" ? null : C }).at(-1);
    assert.strictEqual(end.mem[e.dest], value[i](A, B, C), `${e.label} on ${k}`);
    same([e.programs[k].length, end.data], counts[i][k], `${e.label} cost on ${k}`);
  }
});
const verdicts = L.EXPRESSIONS.map(e => { const v = L.verdict(e.programs, { A: 7, B: 5, C: 2 }); return [v.instructions, v.data]; });
same(verdicts, [["Stack and Load-store tie", "All four are equal"], ["Stack and Load-store tie", "All four are equal"], ["Stack", "Accumulator"]]);

/* Instruction cycle: handout example, pointer version, jump. */
const add = L.cycle("add", 7, 5);
assert.strictEqual(add.length, 7);
same(add.map(f => f.ac), [7, 7, 7, 7, 7, 12, 12]);
same(add.map(f => f.pc), ["100", "101", "101", "101", "101", "101", "101"]);
same(L.cycle("addi", 7, 5)[3].read, ["123", "130"]);
same([L.cycle("jump", 7, 5).at(-1).pc, L.cycle("jump", 7, 5).at(-1).ac], ["123", 7]);

/* Practice: solve each problem again from its printed prompt only. */
const calc = { "+": (a, b) => a + b, "−": (a, b) => a - b, ADD: (a, b) => a + b, SUB: (a, b) => a - b, MUL: (a, b) => a * b };
const pre = html => html.match(/<pre>([^]*?)<\/pre>/)[1].split("\n");
const solve = {
  "isa-stack-trace"({ html, fields }) {
    const mem = Object.fromEntries([...html.matchAll(/([A-E]) = (\d+)/g)].map(m => [m[1], +m[2]]));
    const watch = +fields[0].label.match(/\d+/)[0];
    let st = [], deep = 0, seen, stored;
    pre(html).forEach((line, i) => {
      const [, op, arg] = line.trim().split(/\s+/);
      if (op === "PUSH") st = [mem[arg], ...st];
      else if (op === "POP") [stored, ...st] = st;
      else st = [calc[op](st[1], st[0]), ...st.slice(2)];
      deep = Math.max(deep, st.length);
      if (i + 1 === watch) seen = st[0];
    });
    assert.strictEqual(st.length, 0);
    return [seen, deep, stored];
  },
  "isa-cpu-time"({ html }) {
    const [p, q] = [...html.matchAll(/<td>([\d.]+) million<\/td><td>([\d.]+)<\/td><td>(\d) GHz/g)]
      .map(m => m[1] * 1e6 * m[2] / (m[3] * 1e9) * 1000);
    return [p, q, p < q ? "P" : "Q", Math.max(p, q) / Math.min(p, q)];
  },
  "isa-overlap"({ html }) {
    const st = pre(html).map(l => l.match(/([A-Z]) = ([A-Z]) . ([A-Z])/).slice(1));
    assert.strictEqual(new Set(st.map(x => x[0])).size, 3);
    st.forEach(([, a, b]) => assert.notStrictEqual(a, b));
    /* Run the clock: a statement starts once every value it reads exists. */
    const made = st.map(x => x[0]), done = {};
    let t = 0;
    while (Object.keys(done).length < 3) {
      const ready = made.filter((v, i) => !(v in done) && st[i].slice(1).every(x => !made.includes(x) || x in done));
      t++; ready.forEach(v => { done[v] = t; });
    }
    const uses = (j, i) => st[j].slice(1).some(x => x === made[i] || (made.indexOf(x) > i && uses(made.indexOf(x), i)));
    return [[0, 1], [0, 2], [1, 2]].map(([i, j]) => uses(j, i) ? "Must wait" : "Can overlap").concat(t);
  },
  "isa-count"({ html, fields }) {
    const n = pre(html)[0].split("=")[1].match(/[A-E]/g).length;
    const instr = f => /stack|load-store/.test(f.label) ? 2 * n : n + 1;
    return [instr(fields[0]), instr(fields[1]), n + 1, instr(fields[3]) + n + 1];
  }
};
assert.strictEqual(CSC.problems.length, 4);
for (const p of CSC.problems) {
  const variety = new Set();
  for (let seed = 0; seed < 300; seed++) {
    const q = p.make(CSC.rng(seed)), want = solve[p.id](q);
    variety.add(q.html);
    assert.ok(q.steps.length && typeof q.draw === "function" && q.fields.length === want.length);
    q.fields.forEach((f, i) => {
      const at = `${p.id} seed ${seed}: ${f.label}`;
      if (f.kind === "choice") { assert.ok(f.options.includes(f.answer), at); assert.strictEqual(f.answer, want[i], at); }
      else { assert.ok(Number.isFinite(f.answer), at); assert.ok(Math.abs(f.answer - want[i]) < 1e-9, `${at} got ${f.answer}, want ${want[i]}`); }
    });
    assert.ok(!/undefined|NaN|null/.test(q.html + q.steps.join()), `${p.id} seed ${seed} text`);
  }
  assert.ok(variety.size > 60, `${p.id} has only ${variety.size} versions`);
}

/* Content shape. */
const labIds = CSC.labs.map(l => l.id);
topic.sections.forEach(x => {
  if (x.lab) assert.ok(labIds.includes(x.lab), x.lab);
  const marks = x.html.match(/<mark/g).length;
  assert.ok(marks >= 3 && marks <= 20, `${x.id}: ${marks} marks`);
  assert.ok(!/<mark[^>]*>(?:(?!<\/mark>)[^])*<mark/.test(x.html), `${x.id}: nested mark`);
});
[...topic.quiz, ...topic.ps].forEach(q => {
  assert.ok(q.c.length === 4 && q.not.length === 4 && new Set(q.c).size === 4, q.q);
  q.not.forEach((n, i) => assert.strictEqual(n === "", i === q.a, q.q));
});
same(topic.ps.map(q => q.n + " " + "abcd"[q.a]), ["II-1 b", "II-2 b", "II-3 c", "II-4 c", "II-5 b", "II-6 c", "II-7 b", "II-8 b", "II-9 c"]);
assert.ok(topic.quiz.filter(q => text(q.c[q.a]).length > Math.max(...q.c.filter((_, i) => i !== q.a).map(c => text(c).length))).length <= topic.quiz.length / 3);

console.log(`isa ok: ${topic.sections.length} sections, ${topic.cards.length} cards, ${topic.quiz.length} quiz, ${topic.ps.length} problem-set items, ${labIds.length} labs, ${CSC.problems.length} generators x 300 seeds`);
