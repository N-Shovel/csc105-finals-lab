/* node tests/os.test.js */
const assert = require("node:assert");
const CSC = require("./load.js")(["js/topics/os.js", "js/labs/os.js"]);
const L = CSC.logic.os, t = CSC.topics[0];
const plain = v => JSON.parse(JSON.stringify(v)); // the vm context has its own Array and Object

/* ---- content ---- */
const html = s => { // every tag that opens also closes, marks are never nested
  const open = [];
  for (const [, end, tag] of s.matchAll(/<(\/?)([a-z0-9]+)[^>]*>/g)) {
    if (!end) { assert(!(tag === "mark" && open.includes("mark")), "nested mark: " + s.slice(0, 80)); open.push(tag); }
    else assert.equal(open.pop(), tag, "bad nesting: " + s.slice(0, 120));
  }
  assert.equal(open.length, 0, "unclosed tag: " + s.slice(0, 120));
};
assert(t.sections.length >= 5 && t.sections.length <= 8);
assert.equal(new Set(t.sections.map(s => s.id)).size, t.sections.length);
for (const s of t.sections) {
  html(s.html);
  const marks = s.html.match(/<mark class="[ktn]">/g).length;
  assert(marks >= 3 && marks <= 8, `${s.id} has ${marks} marks`);
  if (s.lab) assert(CSC.labs.some(l => l.id === s.lab));
}
assert(t.cheat.length >= 8 && t.cheat.length <= 12 && t.cards.length >= 18 && t.cards.length <= 28);
[...t.cheat, ...t.cards.flat()].forEach(html);
assert(t.quiz.length >= 16 && t.quiz.length <= 24);
const text = s => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<");
for (const q of [...t.quiz, ...t.ps]) {
  assert.equal(q.c.length, 4); assert.equal(q.not.length, 4); assert.equal(new Set(q.c).size, 4);
  q.not.forEach((n, i) => assert.equal(n === "", i === q.a, "explanations do not match the key: " + q.q));
  [q.q, q.why, ...q.c, ...q.not, q.trap || ""].forEach(html);
}
const spread = [0, 1, 2, 3].map(i => t.quiz.filter(q => q.a === i).length);
assert(Math.max(...spread) - Math.min(...spread) <= 2, "answer letters: " + spread);
const longest = t.quiz.filter(q => q.c.every((c, i) => i === q.a || text(c).length < text(q.c[q.a]).length)).length;
assert(longest <= t.quiz.length * .36, `right answer is the longest in ${longest} of ${t.quiz.length}`);

/* ---- problem set key ---- */
const key = Object.fromEntries(t.ps.map(q => [q.n, "abcd"[q.a]]));
assert.deepEqual(key, { "II-10": "a", "II-11": "b", "II-12": "a", "II-13": "b", "II-14": "a", "II-15": "c", "II-16": "c", "II-17": "b", "II-18": "c", "II-19": "a", "II-20": "d" });

/* ---- system call tracer ---- */
for (const [id, num] of Object.entries({ read: 0, write: 1, open: 2, fork: 57 })) for (const refused of [false, true]) {
  const f = plain(L.trace(id, refused));
  assert.deepEqual(f.map(x => x.mode), [1, 1, 1, 0, 0, 0, 0, 1, 1]);
  assert.equal(f[3].regs.rax, String(num));
  assert.equal(f[8].regs.rax.startsWith("-"), refused);
  f.forEach(x => html(x.say));
}
for (const i of L.INSTRUCTIONS) {
  const risky = ["halt", "ptbr", "ints", "timer", "port"].includes(i.id);
  assert.deepEqual(plain(L.attempt(i.id, 0)), { runs: true, after: 0 });
  assert.deepEqual(plain(L.attempt(i.id, 1)), { runs: !risky, after: risky || i.id === "trap" ? 0 : 1 });
}

/* ---- kernel structures: hand counts ---- */
assert.deepEqual(plain(L.cost("monolithic")), { switches: 2, messages: 0, crossings: 0 });
assert.deepEqual(plain(L.cost("hybrid")), { switches: 2, messages: 0, crossings: 0 });
assert.deepEqual(plain(L.cost("micro")), { switches: 8, messages: 4, crossings: 0 });
assert.deepEqual(plain(L.cost("layered", true)), { switches: 2, messages: 0, crossings: 12 });
assert.deepEqual(plain(L.cost("layered", false)), { switches: 2, messages: 0, crossings: 6 });
assert.deepEqual(plain(L.cost("micro", true, 2)), { switches: 2, messages: 1, crossings: 0 });
for (const k of ["monolithic", "layered", "hybrid"]) assert.equal(L.crash(k, "fs").whole, true);
assert.deepEqual(plain(L.crash("micro", "fs")).down, ["fs"]);
assert.equal(L.crash("micro", "mem").whole, true);
assert.equal(L.crash("hybrid", "sub").whole, false);

/* ---- generators against a second, hand-written key ---- */
const CATEGORY = {
  "Process control": "fork execve exit wait CreateProcess ExitProcess WaitForSingleObject",
  "File management": "open close lseek unlink mkdir CreateFile ReadFile CloseHandle",
  "Device management": "ioctl SetConsoleMode ReadConsole WriteConsole",
  "Information maintenance": "getpid getppid gettimeofday uname GetCurrentProcessId GetSystemTime",
  "Communications": "pipe shmat shm_open socket CreatePipe CreateFileMapping",
  "Protection": "chmod chown umask SetFileSecurity"
};
const SERVICE = [
  [/shell window|finger swipe|icons and menus/, "User interface"], [/entry point|exit code|process control block/, "Program execution"], [/printed|key presses|camera/, "I/O operations"],
  [/rename a report|inside a directory|text document/, "File management"], [/both can see|on another computer|through a pipe/, "Communication"], [/parity|no paper|divides by zero/, "Error detection"],
  [/divide CPU time|how many pages|tape drive/, "Resource allocation"], [/40 minutes|each department|each customer/, "Accounting"], [/password|makes sure that it cannot|permission denied/, "Protection and security"]
];
const KIND = [
  [/compiled into one large|linked together at build time|original UNIX|no request inside the OS needs a message|single privileged image/, "Monolithic"], [/\blevels?\b/i, "Layered"],
  [/File servers are normal|another user process|supervisor process|only delivers them|in ring 3|message to another process/, "Microkernel"], [/inserted into the running|without a reboot|USB Wi-Fi|running kernel with one command/, "Loadable modules"], [/BSD parts|Windows NT|mix two approaches|back into kernel mode/, "Hybrid"]
];
const STAGE = [/#include|macro|Comments/, /C statements|semicolon|for<\/code> loop/, /Mnemonics|hello\.s|Each assembly line/, /merged|sqrt|unresolved external/, /copied from the disk|placed in RAM|shared library/, /first instruction|program counter|running program/];
const only = (rules, s) => { const hit = rules.filter(([re]) => re.test(s)); assert.equal(hit.length, 1, `${hit.length} matches: ${s}`); return hit[0][1]; };
const make = (id, seed) => plain(CSC.problems.find(p => p.id === id).make(CSC.rng(seed)));
const pair = p => [...p.html.matchAll(/<\/b> (.*?)<\/p>/g)].map(m => m[1]);
const prompts = {};

for (let seed = 0; seed < 300; seed++) {
  for (const { id } of CSC.problems) {
    const p = make(id, seed);
    assert(p.fields.length >= 1 && p.fields.length <= 4);
    for (const f of p.fields) { assert.equal(f.kind, "choice"); assert.equal(f.options.filter(o => o === f.answer).length, 1); }
    [p.html, ...p.steps].forEach(html);
    assert(!/undefined|NaN/.test(p.html + p.steps.join()));
    (prompts[id] ||= new Set()).add(p.html + p.fields.map(f => f.label));
  }
  const c = make("os-call-category", seed);
  for (const f of c.fields) assert(CATEGORY[f.answer].split(" ").includes(f.label.replace("()", "")), f.label + " is not " + f.answer);
  assert.equal(new Set(c.fields.map(f => f.answer)).size, 3);

  const s = make("os-service", seed), [sa, sb] = pair(s).map(x => only(SERVICE, x));
  assert.deepEqual(s.fields.map(f => f.answer), [sa, sb, /allocation|Accounting|Protection/.test(sb) ? "Keeps the system efficient and safe" : "Helps the user or program"]);

  const k = make("os-kernel-id", seed), [ka, kb] = pair(k).map(x => only(KIND, x));
  assert.deepEqual(k.fields.map(f => f.answer), [ka, kb, ka === "Microkernel" ? "Only that service stops" : "The whole system can stop"]);

  const b = make("os-pipeline", seed);
  const stage = Object.fromEntries([...b.html.matchAll(/<li><b>(.)\.<\/b> (.*?)<\/li>/g)].map(([, l, x]) => [l, only(STAGE.map((re, n) => [re, n]), x)]));
  const order = b.fields.map(f => stage[f.answer]);
  assert.equal(new Set(order).size, 4);
  assert(order.every((n, i) => !i || n > order[i - 1]), "wrong order: " + order);
}
for (const bank of [L.CALL_BANK, L.SCENES, L.CLUES, L.STAGES.flatMap(s => s.says)]) assert(bank.length >= 14);
for (const [id, set] of Object.entries(prompts)) assert(set.size > 200, `${id}: only ${set.size} different problems in 300`);

console.log(`os: ok. ${t.sections.length} sections, ${t.cards.length} cards, ${t.quiz.length} quiz (letters ${spread}, longest is right ${longest}), ${t.ps.length} set items, ${CSC.labs.length} labs, ${CSC.problems.length} generators`);
