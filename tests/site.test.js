/* Whole-site check: content shape, answer key, labs that exist, generators that accept their own answers, nothing private. */
const assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const page = read("index.html");
const linked = [...page.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
for (const f of linked) assert(fs.existsSync(path.join(root, f)), "missing " + f);
const CSC = require("./load.js")(linked.filter(f => f.endsWith(".js") && !/core|app/.test(f)));
const { topics, labs, problems, study } = CSC;

/* Key worked out separately from the topic files. II-4 has no choices in the PDF, so it is checked by content. */
const KEY = {
  I: "b b b b b b b b c b c b c b a a a a a b b b c b d a a".split(" "),
  II: "b b c ? b c b b c a b a b a c c b c a d b a b a b b b b a a c a d b b".split(" ")
};
const problemsFound = [], bad = (ok, text) => { if (!ok) problemsFound.push(text); };
const unique = (list, what) => assert.equal(new Set(list).size, list.length, "duplicate " + what);
unique(topics.map(t => t.id), "topic"); unique(labs.map(l => l.id), "lab"); unique(problems.map(p => p.id), "problem");
assert.equal(topics.map(t => t.id).join(), "asm,marie,isa,os,storage,pipeline,memory");

function html(text, where) {
  const open = [];
  for (const [, close, tag, , self] of String(text).matchAll(/<(\/?)([a-z][a-z0-9]*)((?:\s[^>]*?)?)(\/?)>/gi)) {
    if (/^(br|hr|img|input|col)$/i.test(tag) || self) continue;
    if (!close) open.push(tag); else if (open.pop() !== tag) return bad(false, `${where}: bad nesting at </${tag}>`);
  }
  bad(!open.length, `${where}: not closed: ${open}`);
  bad(!/<mark(?! class="[ktn]">)/.test(text), `${where}: mark without a pen`);
  bad(!/<mark[^>]*>[^]*?<mark[^>]*>[^]*?<\/mark>[^]*?<\/mark>/.test(String(text).replace(/<mark[^>]*>[^<]*<\/mark>/g, "")), `${where}: nested mark`);
  bad(!/undefined|NaN|\[object/.test(text), `${where}: broken value`);
}
function item(q, where) {
  html(q.q, where); html(q.why, where);
  bad(q.c.length === 4 && q.not.length === 4, `${where}: needs 4 choices and 4 notes`);
  bad(Number.isInteger(q.a) && q.a >= 0 && q.a < 4, `${where}: answer index`);
  bad(new Set(q.c.map(String)).size === 4, `${where}: repeated choice`);
  q.not.forEach((n, i) => { html(n, where); html(q.c[i], where); bad((i === q.a) === (n === ""), `${where}: note ${i} does not match the answer`); });
  bad(!/all of the above|none of the above/i.test(q.c.join()), `${where}: all or none of the above`);
}
for (const t of topics) {
  bad(t.sections.length >= 5 && t.cards.length >= 18 && t.quiz.length >= 16 && t.cheat.length >= 8 && t.refs.length, `${t.id}: too little content`);
  bad(t.short.length <= 14, `${t.id}: short name too long`);
  unique(t.sections.map(s => s.id), t.id + " section");
  t.sections.forEach(s => { html(s.html, `${t.id}/${s.id}`); bad(/<mark/.test(s.html), `${t.id}/${s.id}: no highlight`); bad(!s.lab || labs.some(l => l.id === s.lab), `${t.id}/${s.id}: no lab ${s.lab}`); });
  html(t.intro, t.id); t.cheat.forEach((x, i) => html(x, `${t.id} cheat ${i}`));
  t.cards.forEach((c, i) => { bad(c.length === 2 && c[0] && c[1], `${t.id} card ${i}`); html(c[0], `${t.id} card ${i}`); html(c[1], `${t.id} card ${i}`); });
  t.quiz.forEach((q, i) => item(q, `${t.id} quiz ${i}`)); t.ps.forEach(q => item(q, "set " + q.n));
  const spread = [0, 1, 2, 3].map(k => t.quiz.filter(q => q.a === k).length);
  const plain = x => String(x).replace(/<[^>]+>/g, "").length;
  const longest = t.quiz.filter(q => q.c.every((c, i) => i === q.a || plain(c) < plain(q.c[q.a]))).length;
  bad(Math.min(...spread) >= 2, `${t.id}: answers not spread: ${spread}`);
  bad(longest <= t.quiz.length * .45, `${t.id}: right answer is the longest in ${longest} of ${t.quiz.length}`);
  t.refs.forEach(([, u]) => bad(/^https:\/\//.test(u), `${t.id}: reference ${u}`));
  console.log(`${t.id}: ${t.sections.length} sections, ${t.cards.length} cards, ${t.quiz.length} quiz, ${t.ps.length} set items, answers ${spread}, longest ${longest}`);
}
const set = topics.flatMap(t => t.ps);
unique(set.map(q => q.n), "problem-set item");
for (const [part, key] of Object.entries(KEY)) key.forEach((k, i) => {
  const q = set.find(x => x.n === `${part}-${i + 1}`);
  if (!q) return bad(false, `missing item ${part}-${i + 1}`);
  if (k !== "?") bad("abcd"[q.a] === k, `${q.n}: topic file says ${"abcd"[q.a]}, key says ${k}`);
  else bad(/fetch.*decode.*execute/i.test(q.c[q.a]), `${q.n}: ${q.c[q.a]}`);
});
bad(set.length === 62, `set has ${set.length} items`);

for (const p of problems) {
  bad(topics.some(t => t.id === p.topic), `${p.id}: topic`);
  for (let seed = 0; seed < 400; seed++) {
    const q = p.make(CSC.rng(seed * 7919 + 1)), at = `${p.id} seed ${seed}`;
    html(q.html, at); q.steps.forEach(x => html(x, at));
    bad(q.steps.length && q.fields.length && typeof q.draw === "function", at + ": incomplete");
    q.fields.forEach(f => {
      bad(study.check(f, String(f.answer)), `${at}: rejects its own answer ${f.answer}`);
      if (f.kind === "num") bad(Number.isFinite(f.answer) && study.check(f, f.answer.toFixed(2)), `${at}: ${f.label} ${f.answer} fails when rounded to 2 decimals`);
      if (f.kind === "choice") bad(f.options.includes(f.answer) && new Set(f.options).size === f.options.length, `${at}: options`);
      bad(!study.check(f, ""), at + ": accepts empty");
    });
  }
}
topics.forEach(t => { bad(labs.filter(l => l.topic === t.id).length >= 2, `${t.id}: fewer than 2 labs`); bad(problems.some(p => p.topic === t.id), `${t.id}: no practice`); });

/* Mock final: right size, no repeats, every topic. */
for (let seed = 0; seed < 50; seed++) {
  const m = study.mock(60, CSC.rng(seed));
  assert.equal(m.length, 60); unique(m.map(q => q.id), "mock question"); assert.equal(new Set(m.map(q => q.topic)).size, 7);
}
/* Flashcards: a miss goes back to box 0, two correct answers make a card known. */
study.grade("x", true, 0); study.grade("x", true, 0); assert.equal(CSC.store.data.cards.x.box, study.KNOWN);
study.grade("x", false, 0); assert.equal(CSC.store.data.cards.x.box, 0);
/* This site is public: no private links or addresses. */
for (const f of ["index.html", ...linked]) bad(!/drive\.google|classroom\.google|docs\.google|@[a-z]+\.(edu|com)|C:[\\/]Users/i.test(read(f)), `${f}: private link or address`);

const list = [...new Set(problemsFound)];
if (list.length) { console.log(`\n${list.length} problems`); console.log(list.slice(0, 60).join("\n")); process.exitCode = 1; }
else console.log(`site ok: ${labs.length} labs, ${problems.length} practice generators, ${study.bank().length} questions, ${study.cards().length} cards`);
