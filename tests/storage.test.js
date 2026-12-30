const assert = require("node:assert");
const CSC = require("./load.js")(["js/topics/storage.js", "js/labs/storage.js"]);
const L = CSC.logic.storage, near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

/* Disk: replay the platter in small time ticks and compare with the formula. */
near(L.turn(7200) / 2, 4.1667, 1e-4);
near(L.turn(15000) / 2, 2);
for (const rpm of [5400, 7200, 10000, 15000]) for (const perTrack of [.5, 1, 2, 4]) for (let from = 0; from < 5; from++) for (let to = 0; to < 5; to++) for (let sector = 0; sector < 12; sector++) {
  const a = L.access({ from, to, sector, rpm, perTrack }), perSector = 5000 / rpm;
  let next = sector * perSector; // times when the start of the sector is at the head
  while (next < a.seek - 1e-9) next += 12 * perSector;
  near(a.seek, Math.abs(from - to) * perTrack);
  near(a.rotate, next - a.seek);
  near(a.transfer, perSector);
}

/* RAID: known layouts, then every failure pattern against brute force on the layout itself. */
const show = (level, n, rows) => [...L.layout(level, n, rows)].map(r => [...r].map(x => x.kind + x.id).join(" "));
assert.deepStrictEqual(show(5, 5, 3), ["D0 D1 D2 D3 P0", "D5 D6 D7 P1 D4", "D10 D11 P2 D8 D9"]);
assert.deepStrictEqual(show(5, 4, 4), ["D0 D1 D2 P0", "D4 D5 P1 D3", "D8 P2 D6 D7", "P3 D9 D10 D11"]); // table in the topic
assert.deepStrictEqual(show(4, 4, 2), ["D0 D1 D2 P0", "D3 D4 D5 P1"]);
assert.deepStrictEqual(show(0, 4, 2), ["D0 D1 D2 D3", "D4 D5 D6 D7"]);
assert.deepStrictEqual(show(10, 4, 2), ["D0 D0 D1 D1", "D2 D2 D3 D3"]);
const facts = { 0: [2, n => n, 0], 1: [2, () => 1, null], 4: [3, n => n - 1, 1], 5: [3, n => n - 1, 1], 6: [4, n => n - 2, 2], 10: [4, n => n / 2, 1] };
for (const [key, [min, usable, sure]] of Object.entries(facts)) {
  const level = +key, lv = L.RAID[level];
  assert.equal(Math.min(...lv.counts), min);
  for (const n of lv.counts) {
    assert.equal(lv.data(n), usable(n));
    const r = CSC.rng(level * 10 + n), vals = Array.from({ length: 24 }, () => r.int(0, 15));
    const grid = L.fill(L.layout(level, n, 4), id => vals[id]);
    for (const row of grid) assert.equal(new Set([...row].filter(x => x.kind === "D").map(x => x.id)).size, usable(n));
    let worst = n;
    for (let mask = 0; mask < 2 ** n; mask++) {
      const failed = Array.from({ length: n }, (_, i) => i).filter(i => mask >> i & 1);
      let ok = true;
      for (const row of grid) {
        const fixed = L.rebuild(level, row, failed);
        if (!fixed) { ok = false; continue; }
        assert.equal(fixed.length, failed.length);
        for (const x of fixed) assert.equal(x.v, row[x.c].v, `RAID ${level}, ${n} drives, failed ${failed}`);
      }
      assert.equal(ok, L.survives(level, n, failed), `RAID ${level}, ${n} drives, failed ${failed}`);
      if (!ok) worst = Math.min(worst, failed.length - 1);
    }
    assert.equal(lv.sure(n), worst);
    if (sure !== null) assert.equal(worst, sure);
  }
}
/* RAID 6: P and Q together point to one answer only for every pair of lost data blocks. */
for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
  const seen = new Set();
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { const d = [0, 0, 0, 0]; d[i] = a; d[j] = b; seen.add(L.xor(d) * 16 + L.qOf(d)); }
  assert.equal(seen.size, 256);
}

/* Practice: recompute every answer from the text of the question. */
const num = t => +t.replaceAll(",", "");
const P = Object.fromEntries(CSC.problems.map(p => [p.id, p]));
assert.equal(CSC.problems.length, 4);
for (let seed = 0; seed < 300; seed++) for (const p of CSC.problems) {
  const q = p.make(CSC.rng(seed)), ans = q.fields.map(f => f.answer), bold = [...q.html.matchAll(/<b>(.*?)<\/b>/g)].map(m => m[1]);
  assert.ok(ans.length >= 1 && ans.length <= 4 && q.steps.length > 1 && typeof q.draw === "function");
  for (const f of q.fields) if (f.kind === "num") assert.ok(Number.isFinite(f.answer) && f.answer >= 0);
  assert.ok(!/NaN|undefined|Infinity/.test(q.html + q.steps.join()));
  if (p === P["storage-access"]) {
    const rpm = num(bold[0].split(" ")[0]), seek = parseFloat(bold[1]), x = parseFloat(bold[2]), y = parseFloat(bold[3]);
    const wait = 30000 / rpm, move = bold[2].includes("sectors") ? 60000 * y / (rpm * x) : y / 1000 / x * 1000;
    near(ans[0], wait, .0051); near(ans[1], move, .0051); near(ans[2], seek + wait + move, .0101);
    // a student who rounds each part first must still be accepted
    near(ans[2], seek + +wait.toFixed(2) + +move.toFixed(2), q.fields[2].tol);
  } else if (p === P["storage-raid"]) {
    const level = +bold[0].split(" ")[1], [n, size] = bold[1].match(/\d+/g).map(Number);
    const usable = { 0: n, 1: 1, 4: n - 1, 5: n - 1, 6: n - 2, 10: n / 2 }[level] * size;
    assert.deepStrictEqual([...ans], [usable, n * size - usable, { 0: 0, 1: 1, 4: 1, 5: 1, 6: 2, 10: 1 }[level]]);
  } else if (p === P["storage-xor"]) {
    const rows = q.html.match(/<pre>([\s\S]*)<\/pre>/)[1].split("\n").map(l => l.split(" = ")), width = rows[0][1].length;
    const lost = rows.findIndex(l => l[1].includes("?"));
    assert.ok(width >= 4 && width <= 8);
    // parity by counting ones, not by XOR
    const odd = list => Array.from({ length: width }, (_, i) => list.filter(b => b[i] === "1").length % 2).join("");
    assert.equal(ans[0], odd(rows.filter((_, i) => i !== lost).map(l => l[1])));
    rows[lost][1] = ans[0];
    const edit = +q.html.match(/D(\d) is overwritten/)[1];
    rows[edit][1] = bold[1];
    assert.equal(ans[1], odd(rows.slice(0, -1).map(l => l[1])));
  } else {
    const one = num(bold[0].split(" ")[0]), n = +bold[1];
    assert.equal(ans[0] * n, one); assert.equal(ans[1] * 24 * n, one);
    assert.ok(Number.isInteger(ans[1]));
    assert.ok(q.fields[2].options.includes(ans[2]));
    assert.equal(ans[2] === "Data is lost", bold[2] === "RAID 0");
  }
}

/* Content shape. */
const [t] = CSC.topics;
assert.equal([...t.ps].map(x => x.n + " " + "abcd"[x.a]).join(", "), "II-21 b, II-22 a, II-23 b, II-24 a, II-25 b, II-26 b");
const spread = [0, 0, 0, 0];
let longest = 0;
for (const x of [...t.quiz, ...t.ps]) {
  assert.equal(x.c.length, 4); assert.equal(x.not.length, 4); assert.equal(x.not[x.a], "");
  x.not.forEach((n, i) => assert.ok(i === x.a || n.length > 10));
}
for (const x of t.quiz) { spread[x.a]++; if (x.c.every((c, i) => i === x.a || c.length < x.c[x.a].length)) longest++; }
assert.ok(Math.max(...spread) - Math.min(...spread) <= 1, spread.join());
assert.ok(longest <= t.quiz.length / 3, "right answer is longest " + longest);
for (const sec of t.sections) {
  const n = (sec.html.match(/<mark/g) || []).length;
  assert.ok(n >= 3 && n <= 20, `${sec.id}: ${n} marks`);
  assert.ok(!/<mark[^>]*>[^<]*<mark/.test(sec.html), sec.id + ": nested mark");
  if (sec.lab) assert.ok(CSC.labs.some(l => l.id === sec.lab));
}
console.log(`storage ok: ${t.sections.length} sections, ${t.cheat.length} cheat, ${t.cards.length} cards, ${t.quiz.length} quiz (a spread ${spread}, longest right ${longest}), ${t.ps.length} ps, ${CSC.labs.length} labs, ${CSC.problems.length} problems x 300 seeds`);
