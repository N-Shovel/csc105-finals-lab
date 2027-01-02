/* Game rules: heat, repairs, winning and losing. */
const assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const dir = d => fs.readdirSync(path.join(__dirname, "..", "js", d)).map(f => `js/${d}/${f}`);
const CSC = require("./load.js")([...dir("topics"), ...dir("labs"), "js/game.js"]);
const { PARTS, start, answer, over } = CSC.logic.game;

/* One part per topic, and every part has a problem to solve. */
assert.equal(PARTS.map(p => p.topic).sort().join(), CSC.topics.map(t => t.id).sort().join());
for (const p of PARTS) assert(CSC.problems.some(x => x.topic === p.topic), "no problem for " + p.name);

/* A wrong answer heats the computer. A repair cools it, never below zero. */
let g = start();
answer(g, "asm", true, true); assert.equal(g.heat, 0); assert(g.fixed.asm);
answer(g, "os", false, true); assert.equal(g.heat, 20); assert(!g.fixed.os);
answer(g, "os", true, true); assert.equal(g.heat, 10); assert(g.fixed.os);

/* Solved with the steps open: no repair, no heat. */
answer(g, "isa", true, false); assert(!g.fixed.isa); assert.equal(g.heat, 10);

/* More practice on a part that works costs nothing. */
answer(g, "asm", false, true); assert.equal(g.heat, 10);

/* All parts repaired wins. */
assert.equal(over(g), "");
PARTS.forEach(p => answer(g, p.topic, true, true)); assert.equal(over(g), "won");

/* Five wrong answers with no repair lose, and nothing changes after that. */
g = start();
for (let i = 0; i < 4; i++) answer(g, "asm", false, true);
assert.equal(over(g), "");
answer(g, "asm", false, true); assert.equal(g.heat, 100); assert.equal(over(g), "lost");
answer(g, "asm", true, true); assert(!g.fixed.asm); assert.equal(over(g), "lost");

console.log(`game ok: ${PARTS.length} parts`);
