const assert = require("node:assert");
const CSC = require("./load.js")(["js/topics/asm.js", "js/labs/asm.js"]);
const { run, number, signed, operand, PROGRAMS, target } = CSC.logic.asm;
const plain = v => JSON.parse(JSON.stringify(v));
const last = p => run(p).steps.at(-1);

/* Topic shape and the authoring rules that a script can check. */
const t = CSC.topics[0], strip = s => s.replace(/<[^>]+>/g, "").replace(/&\w+;/g, "x");
assert(t.sections.length >= 5 && t.sections.length <= 8);
assert(t.cheat.length >= 8 && t.cheat.length <= 12);
assert(t.cards.length >= 18 && t.cards.length <= 28 && t.cards.every(c => c.length === 2));
assert(t.quiz.length >= 16 && t.quiz.length <= 24);
for (const q of [...t.quiz, ...t.ps]) {
  assert.equal(q.c.length, 4, q.q);
  assert.equal(q.not.length, 4, q.q);
  assert.equal(new Set(q.c).size, 4, q.q);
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
assert.deepEqual(plain(t.ps.map(q => [q.n, q.a])), [["I-24", 1], ["I-25", 3]]);

/* Number input */
for (const [text, want] of [["12", 12], ["-14", -14], ["\u221214", -14], ["10000h", 65536], ["0FFh", 255], ["0x1F", 31], ["1,000", 1000]]) assert.equal(number(text), want, text);
for (const text of ["", "abc", "FF", "1.5", "h"]) assert(Number.isNaN(number(text)), text);

/* Handout traces */
const eax = p => run(p).steps.map(s => signed(s.regs.EAX, 32));
assert.deepEqual(plain(eax(PROGRAMS[2])), [12, 17, 14, 15, 14, -14, 6]);
assert.deepEqual(plain(eax(PROGRAMS[3])), [0, 0x10000, 0x10000, 0x30000, 0x30000, 0x60000]);
assert.deepEqual(plain(eax({ code: ["mov eax, 8", "add eax, 4", "sub eax, 3", "neg eax"] })), [8, 12, 9, -9]);
const sizes = last(PROGRAMS[0]);
assert.equal(sizes.regs.EBX, 100); assert.equal(sizes.mem[0].value, 2); assert.equal(sizes.regs.EAX, 5);
assert.deepEqual(plain(run(PROGRAMS[1]).steps.map(s => target(PROGRAMS[1], s).value)), [0x12345678, 0x123456ff, 0x12345600, 0x12340001, 5]);
const copy = last(PROGRAMS[4]);
assert.equal(copy.regs.EAX, 1); assert.equal(copy.mem[0].value, 31); assert.equal(copy.mem[1].value, 30);
assert.equal(run(PROGRAMS[4]).start.mem[0].value, 7); // earlier frames are not changed by later steps

/* Every quiz question with code gives the marked answer when it is really run. */
const quizCode = [
  ["mov eax, 20\nsub", undefined, s => signed(s.regs.EAX, 32)],
  ["mov eax, 0\n", undefined, s => s.regs.EAX],
  ["mov bl, count", [["count", "BYTE", [9]], ["wVal", "WORD", [300]]], s => s.mem[0].value],
  ["mov esi, OFFSET", [["array", "DWORD", [5, 8, 20]]], s => signed(s.regs.EAX, 32)]
];
assert.equal(quizCode.length, t.quiz.filter(q => q.code).length);
for (const [start, data, read] of quizCode) {
  const q = t.quiz.find(x => x.code?.startsWith(start));
  assert.equal(String(read(last({ data, code: q.code.split("\n") }))), q.c[q.a].replace("\u2212", "-"), q.q);
}

/* Modes */
const w = { imm: 5, ebx: 0x1004, mem: [[0x1000, "var1", 0x25], [0x1004, "", 0x40]] };
assert.deepEqual(["Register", "Immediate", "Direct memory", "Register indirect"].map(m => [operand(m, w).value, operand(m, w).reads]), [[0x1004, 0], [5, 0], [0x25, 1], [0x40, 1]]);

/* Practice: answers against a second calculation that reads only the printed problem. */
const make = (id, seed) => CSC.problems.find(p => p.id === id).make(CSC.rng(seed));
const seen = new Set();
for (let seed = 0; seed < 300; seed++) {
  const a = make("asm-arith", seed), lines = /<pre>([\s\S]+)<\/pre>/.exec(a.html)[1].split("\n");
  let v = Number(lines[0].split(", ")[1]);
  assert.equal(a.fields.length, 4);
  lines.slice(1).forEach((line, i) => {
    const n = Number(line.split(", ")[1]);
    if (line.startsWith("add")) v += n; else if (line.startsWith("sub")) v -= n; else if (line.startsWith("inc")) v += 1; else if (line.startsWith("dec")) v -= 1; else v = 0 - v;
    assert(a.fields[i].answer === v || (v === 0 && a.fields[i].answer === 0), `${seed} ${line}`);
  });

  const e = make("asm-element", seed), type = /<b>(\w+)<\/b> values/.exec(e.html)[1], base = parseInt(/<code>(\w+)h</.exec(e.html)[1], 16), k = parseInt(/<b>(\d+)\w\w element/.exec(e.html)[1]);
  let at = base; for (let i = 1; i < k; i++) at += { BYTE: 1, WORD: 2, DWORD: 4 }[type];
  assert.deepEqual(plain(e.fields.map(f => f.answer)), [{ BYTE: 1, WORD: 2, DWORD: 4 }[type], at - base, at.toString(16).toUpperCase() + "h"]);

  const m = make("asm-mode", seed), src = /mov eax, ([^<]+)</.exec(m.html)[1], ebx = /EBX holds <code>(\w+)</.exec(m.html)[1];
  const cells = Object.fromEntries(/<pre>([\s\S]+)<\/pre>/.exec(m.html)[1].split("\n").map(l => l.trim().split(/\s+/)).map(p => [p[0], p.at(-1)]));
  const want = src === "ebx" ? ["Register", 0, ebx] : src === "[ebx]" ? ["Register indirect", 1, cells[ebx]] : src === "var1" ? ["Direct memory", 1, Object.values(cells)[0]] : ["Immediate", 0, src.replace(/^0/, "")];
  assert.deepEqual(plain(m.fields.map(f => f.answer)), want, String(seed));
  seen.add(want[0]);
  for (const p of [a, e, m]) assert(p.steps.length >= 3 && typeof p.draw === "function");
}
assert.equal(seen.size, 4);
console.log(`asm: ok. ${t.sections.length} sections, ${t.cards.length} cards, ${t.quiz.length} quiz (${longest} with the longest right), ${t.ps.length} set items, ${CSC.labs.length} labs, ${CSC.problems.length} problems x 300 seeds`);
