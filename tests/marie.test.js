/* MARIE: assembler, CPU, problem-set traces, practice generators, content shape. */
const assert = require("node:assert");
const CSC = require("./load.js")(["js/topics/marie.js", "js/labs/marie.js"]);
const { assemble, run, decode, signed, online, EXAMPLES } = CSC.logic.marie;

/* The MARIE.js link carries the exact program, and the inputs one per line. */
{
  const code = "Input / 100% & #1\nHalt", url = online(code, "-2, 5"), sent = JSON.parse(decodeURIComponent(url.split("#project=")[1]));
  assert.equal(url.split("#").length, 2);
  assert.equal(sent.code, code);
  assert.equal(sent.inputs[0].queued, "-2\n5");
}
const plain = v => JSON.parse(JSON.stringify(v)); // objects from the vm have other prototypes

const exec = (src, opt) => {
  const prog = assemble(src);
  assert.deepEqual(plain(prog.errors), [], src);
  const out = run(prog, opt), cell = name => signed(out.mem[prog.symbols[name]]);
  return { prog, out, cell, ac: signed(out.regs.AC), output: plain(out.outputs) };
};
const example = id => {
  const e = EXAMPLES.find(x => x.id === id);
  return exec(e.src, { inputs: e.inputs.split(",").filter(Boolean).map(Number), ac: e.ac });
};

/* I-11 to I-20: AC, x, y, z after every line */
{
  const t = example("ps-trace"), at = n => [t.out.steps[n].regs.AC, ...["x", "y", "z"].map(k => t.out.steps[n].mem[t.prog.symbols[k]])].map(signed);
  assert.deepEqual(at(0), [10, 2, 10, 0]);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(at), [[2, 2, 10, 0], [2, 2, 2, 0], [4, 2, 2, 0], [2, 2, 2, 0], [-2, 2, 2, 0], [-2, 2, 2, -2], [-2, 2, 2, -2], [-2, 2, 2, -2]]);
  assert.deepEqual(t.output, [-2]);
  assert.match(t.out.steps[8].say, /AC = -2, which is below 0/);
  assert.equal(t.out.steps[8].regs.PC, 9, "Halt at 008 is skipped");
  assert.match(t.out.steps[9].say, /data cell/);
  assert.equal(t.out.stop, "input", "the runaway program asks for a second input");
  // With an extra Halt the skip lands safely, and the values are the ones the examiner asks for.
  const fixed = exec(EXAMPLES[0].src.replace("x, DEC 2", "Halt\nx, DEC 2"), { inputs: [-2], ac: 10 });
  assert.equal(fixed.out.stop, "halt");
  assert.deepEqual([fixed.ac, fixed.cell("x"), fixed.cell("y"), fixed.cell("z")], [-2, 2, 2, -2]);
}
/* I-26 */
{ const t = example("abc"); assert.deepEqual([t.ac, t.cell("D"), t.out.stop], [12, 12, "halt"]); }
/* I-27: LOOP is reached once, the first Halt never */
{
  const t = example("ps-loop"), visits = a => t.out.steps.filter(f => f.at === a).length;
  assert.deepEqual([visits(t.prog.symbols.LOOP), visits(6), visits(9)], [1, 0, 1]);
  assert.deepEqual([t.ac, t.cell("N"), t.cell("X"), t.out.stop], [3, 3, 3, "halt"]);
}
{ const t = example("add"); assert.deepEqual([t.ac, t.cell("Sum"), t.output, t.prog.start], [15, 15, [15], 0x100]); }
{ const t = example("array"); assert.deepEqual([t.output, t.cell("CurrentPtr"), t.prog.symbols.Arr, t.ac], [[10, 20, 30], 0x114, 0x112, 30]); }
{ const t = example("countdown"); assert.deepEqual([t.output, t.cell("N"), t.ac], [[3, 2, 1], 0, 0]); }
{ const t = example("sub"); assert.deepEqual([t.output, t.cell("Double"), t.out.stop], [[14], 3, "halt"]); }

/* I-23, every other instruction, wrap, limit */
{
  const mem = { 0: 0xd100, 1: 0x7000, 0x100: 0x250, 0x250: 42 };
  assert.equal(run({ start: 0, mem, rows: [] }).regs.AC, 42);
  assert.equal(run({ start: 0, mem: { ...mem, 0: 0x1100 }, rows: [] }).regs.AC, 0x250);
}
assert.equal(exec("load A\nCLEAR\naddi P\nHALT\nA, dec 9\nP, hex 4").ac, 9);
assert.equal(exec("Load A\nAdd A\nHalt\nA, DEC 32767").ac, -2);
assert.equal(exec("Load A\nSubt B\nHalt\nA, DEC -32768\nB, DEC 1").ac, 32767);
assert.equal(exec("Load A\nStoreI P\nHalt\nA, DEC 7\nP, HEX 50").out.mem[0x50], 7);
assert.equal(exec("L, Jump L").out.stop, "limit");
assert.equal(exec("L, Jump L").out.steps.length, 2001);
for (const [cond, v, skip] of [["000", -1, 1], ["000", 0, 0], ["000", 1, 0], ["400", -1, 0], ["400", 0, 1], ["400", 1, 0], ["800", -1, 0], ["800", 0, 0], ["800", 1, 1]])
  assert.equal(exec(`Load A\nSkipcond ${cond}\nHalt\nHalt\nA, DEC ${v}`).out.steps.at(-1).at, 2 + skip, cond + " " + v);

/* Micro frames and step frames describe the same run */
for (const e of EXAMPLES) {
  const { out } = example(e.id);
  out.steps.forEach((f, i) => { assert.deepEqual(plain(out.micro[f.m].regs), plain(f.regs)); assert.equal(out.micro[f.m].n, i); });
}

/* Words, as in the textbook: Load 104 / Add 105 / Store 106 / Halt */
assert.deepEqual(assemble("ORG 100\nLoad X\nAdd Y\nStore Z\nHalt\nX, DEC 35\nY, DEC -23\nZ, HEX 0000").rows.map(r => r.word), [0x1104, 0x3105, 0x2106, 0x7000, 0x23, 0xffe9, 0]);
assert.equal(decode(0x3120).text, "Add 120");

/* Bad source: right line, useful words */
for (const [src, line, words] of [["Load A\nHalt", 1, /not defined/], ["Halt\nFoo 3", 2, /not a MARIE/], ["Halt\nA DEC 3", 2, /comma/], ["Load\nHalt", 1, /needs an address/],
  ["Halt 5", 1, /too many/], ["Halt\n\nA, DEC 1\nA, DEC 2", 4, /already/], ["Halt\nA, DEC 40000", 2, /32767/], ["Halt\nA, HEX 12G", 2, /hex digits/],
  ["Halt\nORG 100", 2, /first/], ["Skipcond 100\nHalt", 1, /000/], ["Load num\nHalt\nNum, DEC 1", 1, /Did you mean Num/], ["Load F00\nHalt", 1, /0F00/], ["ORG FFF\nHalt\nHalt", 3, /fit/], ["/ nothing", 1, /nothing/]]) {
  const { errors } = assemble(src);
  assert.equal(errors[0]?.line, line, src);
  assert.match(errors[0].message, words);
}
assert.equal(assemble("Halt\nEND\nthis is ignored").errors.length, 0);

/* Practice: recomputed here without the site's CPU */
const by = id => CSC.problems.find(p => p.id === id), answers = p => p.fields.map(f => f.kind === "hex" ? parseInt(f.answer, 16) : f.answer);
const CODES = { JnS: 0, Load: 1, Store: 2, Add: 3, Subt: 4, Jump: 9, AddI: 11, JumpI: 12, LoadI: 13 };
for (let seed = 0; seed < 300; seed++) {
  let p = by("marie-trace").make(CSC.rng(seed));
  const M = {}, seen = [], lines = p.src.split("\n");
  lines.forEach(l => { const m = /^(\w), DEC (\d+)/.exec(l); if (m) M[m[1]] = +m[2]; });
  let ac = 0, printed = null;
  for (const l of lines) {
    const [o, x] = l.split(" ");
    if (o === "Load") ac = M[x]; else if (o === "Add") ac += M[x]; else if (o === "Subt") ac -= M[x]; else if (o === "Store") M[x] = ac; else if (o === "Output") printed = ac; else break;
    seen.push(ac);
  }
  assert.deepEqual(plain(answers(p)), [seen[1], seen[3], M.C, printed], "trace " + seed);

  p = by("marie-decode").make(CSC.rng(seed));
  const w = p.word.toString(16).padStart(4, "0");
  assert.equal(CODES[p.fields[0].answer], parseInt(w[0], 16));
  assert.ok(p.fields[0].options.includes(p.fields[0].answer));
  assert.equal(answers(p)[1], parseInt(w.slice(1), 16));
  assert.equal(answers(p)[2], CODES[p.other[0]] * 4096 + p.other[1]);

  p = by("marie-indirect").make(CSC.rng(seed));
  const { x, p: q, v, a } = p.cells, mem = { [x]: q, [q]: v };
  assert.deepEqual(plain(answers(p)), [mem[x], mem[mem[x]], a + mem[mem[x]]]);

  p = by("marie-skip").make(CSC.rng(seed));
  const g = p.given, skip = { 0: g.v < 0, 1024: g.v === 0, 2048: g.v > 0 }[g.cond];
  assert.deepEqual(plain(answers(p)), [skip ? "Halt" : "Jump Again", g.pc + 1 + skip]);
}

/* Content: every problem-set item once, clean quiz */
const [topic] = CSC.topics;
const want = [...Array(23).keys()].map(i => `I-${i + 1}`).concat("I-26", "I-27");
assert.deepEqual(plain(topic.ps.map(q => q.n)), want);
assert.equal(topic.ps.map(q => "abcd"[q.a]).join(""), "bbbbbbbbcb" + "cbcbaaaaab" + "bbc" + "aa");
for (const q of [...topic.quiz, ...topic.ps]) {
  assert.ok(q.c.length === 4 && q.not.length === 4 && q.why && new Set(q.c).size === 4, q.q);
  q.not.forEach((n, i) => assert.equal(n === "", i === q.a, q.q));
}
/* Quiz questions that show a runnable program: the marked answer is what the machine gives */
for (const [part, get] of [["when this program halts", t => String(t.ac)], ["after these lines", t => String(t.ac)], ["show on the display", t => t.output.join(", ")]]) {
  const q = topic.quiz.find(x => x.q.includes(part));
  assert.equal(q.c[q.a], get(exec(q.code)), q.q);
}
const spread = [0, 1, 2, 3].map(i => topic.quiz.filter(q => q.a === i).length);
const longest = topic.quiz.filter(q => q.c.every((c, i) => i === q.a || c.length < q.c[q.a].length)).length;
assert.ok(Math.max(...spread) - Math.min(...spread) <= 1, "answer spread " + spread);
assert.ok(longest <= topic.quiz.length / 3, "right answer longest: " + longest);
const html = JSON.stringify(topic);
assert.equal((html.match(/<mark/g) || []).length, (html.match(/<\/mark>/g) || []).length);
assert.ok(topic.sections.every(x => !x.lab || CSC.labs.some(l => l.id === x.lab)));
console.log(`marie ok: ${topic.sections.length} sections, ${topic.cards.length} cards, ${topic.quiz.length} quiz, ${topic.ps.length} problem-set, ${topic.cheat.length} cheat, ${CSC.labs.length} labs, ${CSC.problems.length} problems; answers per letter ${spread}, longest-is-right ${longest}`);
