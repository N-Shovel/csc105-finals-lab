/* ISA topic: four-machine simulator, instruction cycle lab, practice generators. */
{
const { h, s, esc } = CSC;

/* ---------- pure logic ---------- */
const STYLES = {
  stack: { name: "Stack", rule: "ADD names no operand. It takes the top two values and pushes the result." },
  acc: { name: "Accumulator", rule: "Add names one address. The other operand and the result are in AC." },
  regmem: { name: "Register-memory", rule: "Add names a register and may read its second operand from memory." },
  loadstore: { name: "Load-store", rule: "Add works on registers only. Only Load and Store touch memory." }
};
const KEYS = Object.keys(STYLES);
const ALU = { ADD: (a, b) => a + b, SUB: (a, b) => a - b, SUBT: (a, b) => a - b, MUL: (a, b) => a * b };
const SIGN = { ADD: "+", SUB: "−", SUBT: "−", MUL: "×" };
const WORD = { "+": "Add", "−": "Sub", "×": "Mul" };

/* The four programs for dest = vars[0] ops[0] vars[1] ops[1] ..., worked left to right. */
function chain(vars, ops, dest) {
  const [first, ...rest] = vars;
  const each = f => rest.flatMap((v, i) => f(WORD[ops[i]], v));
  return {
    stack: ["PUSH " + first, ...each((op, v) => ["PUSH " + v, op.toUpperCase()]), "POP " + dest],
    acc: ["Load " + first, ...each((op, v) => [(op === "Sub" ? "Subt " : op + " ") + v]), "Store " + dest],
    regmem: ["Load R1, " + first, ...each((op, v) => [`${op} R1, ${v}`]), `Store ${dest}, R1`],
    loadstore: ["Load R1, " + first, ...each((op, v) => ["Load R2, " + v, `${op} R1, R1, R2`]), `Store ${dest}, R1`]
  };
}

/* Runs a program and returns one snapshot per instruction. */
function run(style, program, vars) {
  const mem = { ...vars }, regs = {}, stack = [];
  let ac = null, data = 0;
  return program.map(text => {
    const [op, ...x] = text.toUpperCase().replace(/,/g, "").split(" ");
    const f = ALU[op], reads = [], writes = [];
    let say;
    const get = n => {
      if (/^R\d$/.test(n)) return regs[n];
      reads.push(n); data++;
      return mem[n];
    };
    const store = (n, v) => { writes.push(n); data++; mem[n] = v; say = `Writes ${v} to ${n} in memory.`; };
    const calc = (a, b, to) => { const v = f(a, b); say = `${a} ${SIGN[op]} ${b} = ${v}. The result goes to ${to}.`; return v; };
    if (style === "stack") {
      if (op === "PUSH") { stack.push(get(x[0])); say = `Reads ${x[0]} and pushes ${stack.at(-1)}.`; }
      else if (op === "POP") store(x[0], stack.pop());
      else { const top = stack.pop(), below = stack.pop(); stack.push(calc(below, top, "the top of the stack")); }
    } else if (style === "acc") {
      if (op === "LOAD") { ac = get(x[0]); say = `Reads ${x[0]}. AC becomes ${ac}.`; }
      else if (op === "STORE") store(x[0], ac);
      else ac = calc(ac, get(x[0]), "AC");
    } else if (op === "LOAD") { regs[x[0]] = get(x[1]); say = `Reads ${x[1]}. ${x[0]} becomes ${regs[x[0]]}.`; }
    else if (op === "STORE") store(x[0], regs[x[1]]);
    else { const [a, b] = x.slice(-2); regs[x[0]] = calc(get(a), get(b), x[0]); }
    return { text, say, reads, writes, data, ac, stack: [...stack], regs: { ...regs }, mem: { ...mem } };
  });
}

const last = list => list[list.length - 1];
const tie = keys => keys.length === 4 ? "All four are equal" : keys.map(k => STYLES[k].name).join(" and ") + (keys.length > 1 ? " tie" : "");
/* Which machine(s) need the most instructions, and the most data memory accesses. */
function verdict(programs, vars) {
  const top = count => {
    const n = KEYS.map(count), max = Math.max(...n);
    return tie(KEYS.filter((k, i) => n[i] === max));
  };
  return { instructions: top(k => programs[k].length), data: top(k => last(run(k, programs[k], vars)).data) };
}

const EXPRESSIONS = [
  { label: "C = A + B", vars: ["A", "B"], dest: "C", programs: chain(["A", "B"], ["+"], "C"),
    why: "Stack and load-store must bring both operands in with their own instructions. Accumulator and register-memory fold the second memory read into Add. Every machine still reads A, reads B and writes C, so data traffic is equal." },
  { label: "D = (A + B) − C", vars: ["A", "B", "C"], dest: "D", programs: chain(["A", "B", "C"], ["+", "−"], "D"),
    why: "Each extra operand costs stack and load-store two instructions (bring it in, then calculate). It costs the other two only one. Each variable is used once, so data traffic is still equal." },
  { label: "D = (A + B) × (A − C)", vars: ["A", "B", "C"], dest: "D",
    programs: {
      stack: ["PUSH A", "PUSH B", "ADD", "PUSH A", "PUSH C", "SUB", "MUL", "POP D"],
      acc: ["Load A", "Subt C", "Store T", "Load A", "Add B", "Mul T", "Store D"],
      regmem: ["Load R1, A", "Add R1, B", "Load R2, A", "Sub R2, C", "Mul R1, R2", "Store D, R1"],
      loadstore: ["Load R1, A", "Load R2, B", "Load R3, C", "Add R2, R1, R2", "Sub R3, R1, R3", "Mul R1, R2, R3", "Store D, R1"]
    },
    why: "A is used twice. Load-store keeps A in R1, so it makes the fewest data accesses (4). The accumulator has one register, so it parks a partial result in T and reads it back: 7 data accesses." }
];

/* MARIE at address 100 hex, followed one stage at a time. Data values are decimal, addresses hex. */
const STAGES = ["Fetch instruction", "Decode", "Fetch operand", "Execute", "Save result", "Select next instruction"];
const CYCLES = {
  add: { label: "Add X", word: "3123" },
  addi: { label: "AddI X (pointer)", word: "B123" },
  jump: { label: "Jump X", word: "9123" }
};
function cycle(kind, ac, x) {
  const { word } = CYCLES[kind], sum = ac + x, jump = kind === "jump";
  const mem = [["100", word], ["101", "2124"], ["123", kind === "add" ? x : jump ? "7000" : "0130"], ["124", 0]];
  if (kind === "addi") mem.push(["130", x]);
  const at = (stage, pc, ir, acNow, hot, read, say) => ({ stage, pc, ir, ac: acNow, hot, read, say, mem });
  const name = jump ? "Jump" : kind === "add" ? "Add" : "AddI";
  return [
    at(-1, "100", "empty", ac, ["PC"], [], "Before the cycle: PC holds 100 hex, the address of the instruction to run."),
    at(0, "101", word, ac, ["PC", "IR"], ["100"], `PC sends 100 hex to memory. The word ${word} comes back into IR. MARIE also moves PC on by one word, to 101.`),
    at(1, "101", word, ac, ["IR"], [], `The control unit splits ${word}: opcode ${word[0]} means ${name}, and 123 hex is the address field.`),
    at(2, "101", word, ac, [], jump ? [] : kind === "add" ? ["123"] : ["123", "130"],
      jump ? "Jump needs no data from memory, so this stage has nothing to read."
        : kind === "add" ? `The CPU reads ${x} from address 123 hex.`
          : `Two reads. Address 123 hex holds the pointer 130 hex, and address 130 hex holds the operand ${x}.`),
    at(3, "101", word, ac, [], [], jump ? "Jump has no sum to work out. AC is not used." : `The ALU adds ${ac} and ${x} and gets ${sum}. AC still shows the old value.`),
    at(4, "101", word, jump ? ac : sum, jump ? [] : ["AC"], [], jump ? "There is no result to save. AC keeps its value." : `The sum ${sum} is written to AC. Memory did not change.`),
    at(5, jump ? "123" : "101", word, jump ? ac : sum, ["PC"], [],
      jump ? "The jump puts 123 hex in PC, so the next fetch goes there and not to 101."
        : "Nothing changed the order, so the next fetch uses PC = 101 hex, the next word.")
  ];
}

CSC.logic.isa = { chain, run, verdict, cycle, EXPRESSIONS, STAGES, KEYS, STYLES };

/* ---------- shared drawing ---------- */
const memCells = (mem, reads = [], writes = []) => h("div", { class: "cells isa-mem" }, Object.entries(mem).map(([k, v]) =>
  h("span", { class: "cell" + (writes.includes(k) ? " is-write" : reads.includes(k) ? " is-read" : "") },
    `${k} ${v ?? "?"}`, writes.includes(k) ? h("small", {}, "written") : reads.includes(k) ? h("small", {}, "read") : null)));
const stackCells = values => h("div", { class: "isa-stack" }, values.length
  ? [...values].reverse().map((v, i) => h("span", { class: "cell" + (i ? "" : " is-active") }, String(v), i ? null : h("small", {}, "top")))
  : h("span", { class: "soft" }, "empty"));
const field = (label, control) => h("label", { class: "field" }, label, control);
const select = (options, attrs) => h("select", attrs, options.map(([v, t]) => h("option", { value: v }, t)));
const number = value => h("input", { type: "number", value, min: -99, max: 99, step: 1 });
const whole = input => {
  const v = Math.max(-99, Math.min(99, Math.round(+input.value || 0)));
  input.value = v;
  return v;
};

/* ---------- lab: four machines ---------- */
CSC.lab({
  id: "isa-machines", topic: "isa", title: "Four machines, one expression",
  blurb: "Predict the cost first. Then step a stack, an accumulator, a register-memory and a load-store machine together.",
  mount(el) {
    const expr = select(EXPRESSIONS.map((e, i) => [i, e.label]), { onchange: () => idle() });
    const inputs = { A: number(7), B: number(5), C: number(2) };
    const fieldC = field("C", inputs.C);
    const options = [["", "Choose"], ...[...KEYS.map(k => STYLES[k].name), "Stack and Load-store tie", "All four are equal"].map(t => [t, t])];
    const guess = { instructions: select(options), data: select(options) };
    const msg = h("p", { class: "caption", "aria-live": "polite" });
    const out = h("div", { class: "isa-out" });

    function panel(k, prog, trace, start, i) {
      const n = Math.min(i, prog.length), now = n ? trace[n - 1] : { stack: [], regs: {}, ac: null, mem: start, reads: [], writes: [], data: 0, say: "Ready." };
      const live = i > 0 && i <= prog.length;
      const names = [...new Set(prog.join(" ").match(/R\d/g))].sort();
      return h("section", { class: "isa-m", "aria-label": STYLES[k].name },
        h("h4", {}, STYLES[k].name),
        h("ol", { class: "isa-code" }, prog.map((t, j) => h("li", live && j === n - 1 ? { class: "is-active", "aria-current": "step" } : {}, t))),
        k === "stack" ? stackCells(now.stack)
          : h("div", { class: "isa-regs" }, (k === "acc" ? [["AC", now.ac]] : names.map(r => [r, now.regs[r]]))
            .map(([r, v]) => h("div", { class: "reg" }, h("b", {}, r), h("span", {}, v ?? "?")))),
        memCells(now.mem, live ? now.reads : [], live ? now.writes : []),
        h("p", {}, i > prog.length ? "Finished. Waiting for the others." : now.say),
        h("p", { class: "isa-count" }, `Instructions ${n}`, h("br"), `Data accesses ${now.data}`));
    }

    function idle() {
      const e = EXPRESSIONS[expr.value];
      fieldC.hidden = !e.vars.includes("C");
      msg.textContent = "Write the four programs on paper if you can. Then choose your two predictions and run.";
      out.replaceChildren(h("div", { class: "isa-four" }, KEYS.map(k =>
        h("section", { class: "isa-m" }, h("h4", {}, STYLES[k].name), h("p", {}, STYLES[k].rule)))));
    }

    function go() {
      if (!guess.instructions.value || !guess.data.value) {
        msg.textContent = "Choose an answer for both predictions first. A wrong guess still helps you remember.";
        return (guess.instructions.value ? guess.data : guess.instructions).focus();
      }
      const e = EXPRESSIONS[expr.value];
      const vars = Object.fromEntries(e.vars.map(v => [v, whole(inputs[v])]));
      const start = { ...vars, [e.dest]: null };
      const traces = Object.fromEntries(KEYS.map(k => [k, run(k, e.programs[k], start)]));
      const right = verdict(e.programs, vars), end = Math.max(...KEYS.map(k => e.programs[k].length));
      const mark = (what, key) => `${what}: ${right[key]}. You said ${esc(guess[key].value)}, which is ${guess[key].value === right[key] ? "<strong>right</strong>" : "<strong>not right</strong>"}.`;
      msg.textContent = `Running ${e.label}. Watch which instructions touch memory.`;
      CSC.stepper(out, {
        frames: Array.from({ length: end + 1 }, (_, i) => i),
        draw: (stage, i) => stage.append(h("div", { class: "isa-four" }, KEYS.map(k => panel(k, e.programs[k], traces[k], start, i)))),
        caption: i => i === 0 ? "Nothing has run yet. All four machines start with the same memory."
          : i < end ? `Each machine has run up to ${i} instruction${i > 1 ? "s" : ""}. Before you press next, say what each one will do.`
            : `${mark("Most instructions", "instructions")}<br>${mark("Most data accesses", "data")}<br>${e.why}`
      });
    }

    el.append(
      h("div", { class: "row isa-form" }, field("Expression", expr), field("A", inputs.A), field("B", inputs.B), fieldC),
      h("div", { class: "row isa-form" },
        field("Which needs the most instructions?", guess.instructions),
        field("Which makes the most data memory accesses?", guess.data),
        h("button", { type: "button", class: "btn primary", onclick: go }, "Run all four")),
      msg, out);
    idle();
  }
});

/* ---------- lab: instruction cycle ---------- */
CSC.lab({
  id: "isa-cycle", topic: "isa", title: "Order the instruction cycle, then watch it",
  blurb: "Put the six stages in order from memory. Then follow one MARIE instruction through them.",
  mount(el) {
    let order = [3, 0, 5, 1, 4, 2], checked = false;
    const list = h("ol", { class: "isa-order" });
    const msg = h("p", { class: "caption", "aria-live": "polite" }, "Use the Up and Down buttons to sort the stages. Then press Check.");
    const watch = h("div", { class: "isa-watch", hidden: true });

    function draw(focus) {
      list.replaceChildren(...order.map((stage, i) => {
        const btn = (text, d) => h("button", { type: "button", class: "btn", disabled: i + d < 0 || i + d > 5, "aria-label": `Move ${STAGES[stage]} ${text.toLowerCase()}`, onclick: () => move(i, d) }, text);
        const up = btn("Up", -1), down = btn("Down", 1);
        if (focus && focus.i === i) queueMicrotask(() => ((focus.d < 0 ? up : down).disabled ? (focus.d < 0 ? down : up) : (focus.d < 0 ? up : down)).focus());
        return h("li", { class: checked && stage !== i ? "is-bad" : null },
          h("b", {}, i + 1), h("span", {}, STAGES[stage], checked ? h("small", {}, stage === i ? "in place" : "wrong place") : null), up, down);
      }));
    }
    function move(i, d) {
      [order[i], order[i + d]] = [order[i + d], order[i]];
      checked = false;
      draw({ i: i + d, d });
      msg.textContent = `${STAGES[order[i + d]]} is now number ${i + d + 1}.`;
    }
    function check() {
      checked = true;
      draw();
      const ok = order.filter((stage, i) => stage === i).length;
      msg.textContent = ok === 6 ? "Correct. The short form is fetch, decode, execute, store. Now predict the result below and run the instruction."
        : `${ok} of 6 in place. Ask what each stage needs: the CPU cannot decode a word it has not fetched, and cannot add a value it has not read.`;
      if (ok === 6) watch.hidden = false;
    }

    const kind = select(Object.entries(CYCLES).map(([k, c]) => [k, c.label]));
    const ac = number(7), x = number(5), guess = h("input", { type: "number", step: 1 });
    const out = h("div", { class: "isa-out" });
    function follow() {
      const k = kind.value, frames = cycle(k, whole(ac), whole(x)), end = last(frames).ac;
      CSC.stepper(out, {
        frames, label: "Frame",
        draw: (stage, f) => stage.append(
          h("ol", { class: "isa-strip" }, STAGES.map((t, i) => h("li", i === f.stage ? { class: "is-active", "aria-current": "step" } : {}, t))),
          h("div", { class: "regs" }, [["PC", f.pc, "hex"], ["IR", f.ir, "hex"], ["AC", f.ac, "decimal"]].map(([r, v, base]) =>
            h("div", { class: "reg" + (f.hot.includes(r) ? " is-active" : "") }, h("b", {}, `${r} (${base})`), h("span", {}, v)))),
          h("div", { class: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, ["Address", "Content", "Meaning"].map(t => h("th", { scope: "col" }, t)))),
            h("tbody", {}, f.mem.map(([addr, v]) => h("tr", { class: f.read.includes(addr) ? "is-read" : null },
              h("td", {}, h("code", {}, addr)), h("td", {}, h("code", {}, v)), h("td", {}, meaning(k, addr) + (f.read.includes(addr) ? " (being read)" : "")))))))),
        caption: (f, i) => f.say + (i < frames.length - 1 || guess.value === "" ? ""
          : ` You predicted AC = ${esc(guess.value)}. ${+guess.value === end ? "<strong>Right.</strong>" : `<strong>Not right</strong>, AC ends at ${end}.`}`)
      });
    }
    const meaning = (k, addr) => ({
      100: CYCLES[k].label.replace(" (pointer)", ""), 101: "Store Y",
      123: k === "add" ? "X, a data value" : k === "addi" ? "X, a pointer to 130" : "Halt, the jump target", 124: "Y, a data value", 130: "the operand"
    })[addr];

    watch.append(
      h("h4", {}, "Follow one instruction"),
      h("div", { class: "row isa-form" }, field("Instruction", kind), field("AC at the start", ac), field("Operand in memory", x), field("Your prediction: AC at the end", guess),
        h("button", { type: "button", class: "btn primary", onclick: follow }, "Run it")), out);
    el.append(list, h("div", { class: "row" },
      h("button", { type: "button", class: "btn primary", onclick: check }, "Check"),
      h("button", { type: "button", class: "btn", onclick: () => { order = CSC.rng(Date.now()).shuffle(order); checked = false; draw(); msg.textContent = "Shuffled. Sort them again."; } }, "Shuffle"),
      h("button", { type: "button", class: "btn", onclick: () => { order = [0, 1, 2, 3, 4, 5]; check(); } }, "Show the order")), msg, watch);
    draw();
    follow();
  }
});

/* ---------- practice ---------- */
const letters = [..."ABCDE"];
const listMemory = vars => Object.entries(vars).map(([k, v]) => `${k} = ${v}`).join(", ");

CSC.problem({
  id: "isa-stack-trace", topic: "isa", title: "Trace a stack machine",
  make(r) {
    const op = () => r.pick(["ADD", "SUB"]);
    /* At most one MUL, so the numbers stay small. */
    const shape = r.pick([
      () => ["PUSH A", "PUSH B", op(), "PUSH C", r.pick(["ADD", "SUB", "MUL"]), "POP X"],
      () => ["PUSH A", "PUSH B", "PUSH C", op(), r.pick(["ADD", "SUB", "MUL"]), "POP X"],
      () => ["PUSH A", "PUSH B", op(), "PUSH C", "PUSH D", op(), r.pick(["ADD", "SUB", "MUL"]), "POP X"]
    ]);
    const program = shape(), count = program.filter(t => t.startsWith("PUSH")).length;
    const vars = Object.fromEntries(letters.slice(0, count).map(v => [v, r.int(2, 12)]));
    const trace = run("stack", program, vars);
    const mid = program.findIndex(t => t in ALU) + 1;
    return {
      html: `<p>A stack machine runs this program. ADD, SUB and MUL take the top two values and push one result. SUB works out <strong>(value below the top) minus (top value)</strong>.</p>
        <p>Memory at the start: ${listMemory(vars)}.</p><pre>${program.map((t, i) => `${i + 1}  ${t}`).join("\n")}</pre>`,
      fields: [
        { label: `Top of the stack after instruction ${mid}`, kind: "num", answer: trace[mid - 1].stack.at(-1), tol: 0 },
        { label: "Most values on the stack at one time", kind: "num", answer: Math.max(...trace.map(t => t.stack.length)), tol: 0 },
        { label: "Value stored in X", kind: "num", answer: last(trace).mem.X, tol: 0 }
      ],
      steps: trace.map(t => `<code>${t.text}</code> ${t.say} Stack, bottom to top: ${t.stack.length ? t.stack.join(", ") : "empty"}.`),
      draw(el) {
        el.append(h("div", { class: "scroll" }, h("div", { class: "isa-film" }, trace.map((t, i) =>
          h("div", {}, stackCells(t.stack), h("code", {}, `${i + 1} ${t.text}`))))),
        h("p", { class: "soft" }, "One column per instruction. The top value is marked."));
      }
    };
  }
});

CSC.problem({
  id: "isa-cpu-time", topic: "isa", title: "Compare two machines by CPU time",
  make(r) {
    const machine = name => {
      const ic = 8 * r.int(1, 10), cpi = r.pick([1, 1.5, 2, 2.5, 3, 4]), ghz = r.pick([1, 2, 4]);
      return { name, ic, cpi, ghz, cycles: ic * cpi, ms: ic * cpi / ghz };
    };
    let p, q, slow, fast;
    do { /* keep pairs whose ratio has one decimal at most */
      p = machine("P"); q = machine("Q");
      [slow, fast] = p.ms > q.ms ? [p, q] : [q, p];
    } while (slow.ms === fast.ms || (slow.ms * 10) % fast.ms !== 0 || slow.ms > 6 * fast.ms);
    const ratio = slow.ms / fast.ms, fewer = p.ic < q.ic ? p : q;
    return {
      html: `<p>The same program is compiled for two processors with different ISAs.</p><div class="scroll"><table>
        <thead><tr><th scope="col">Processor</th><th scope="col">Instructions run</th><th scope="col">Average CPI</th><th scope="col">Clock</th></tr></thead>
        <tbody>${[p, q].map(m => `<tr><td>${m.name}</td><td>${m.ic} million</td><td>${m.cpi}</td><td>${m.ghz} GHz</td></tr>`).join("")}</tbody></table></div>`,
      fields: [
        { label: "CPU time of P (ms)", kind: "num", answer: p.ms, tol: 0.01 },
        { label: "CPU time of Q (ms)", kind: "num", answer: q.ms, tol: 0.01 },
        { label: "Faster processor", kind: "choice", options: ["P", "Q"], answer: fast.name },
        { label: "How many times faster", kind: "num", answer: ratio, tol: 0.01 }
      ],
      steps: [
        "CPU time = instruction count × CPI ÷ clock rate. A 1 GHz clock gives 1 million cycles per millisecond, so <strong>time in ms = million cycles ÷ GHz</strong>.",
        ...[p, q].map(m => `${m.name}: ${m.ic} million × ${m.cpi} = ${m.cycles} million cycles. ${m.cycles} ÷ ${m.ghz} = <strong>${m.ms} ms</strong>.`),
        `${fast.name} has the smaller time. Divide the longer time by the shorter one: ${slow.ms} ÷ ${fast.ms} = <strong>${ratio}</strong>.`,
        fewer === slow && p.ic !== q.ic ? `${slow.name} runs fewer instructions but still takes longer. Instruction count alone never decides the winner.`
          : "Check all three factors every time. One good factor can be cancelled by another."
      ],
      draw(el) {
        el.append(h("div", { class: "isa-bars" }, [p, q].map(m => h("div", {},
          h("span", {}, `${m.name}: ${m.ms} ms${m === fast ? ", faster" : ""}`),
          h("i", { class: m === fast ? "is-active" : "is-read", style: `width:${100 * m.ms / slow.ms}%` })))));
      }
    };
  }
});

CSC.problem({
  id: "isa-overlap", topic: "isa", title: "Which statements can overlap?",
  make(r) {
    const names = r.shuffle([..."ABCDEFGHJKLM"]), out = names.splice(0, 3), shared = names.pop();
    const need = [[], r.pick([[], [0]]), r.pick([[], [0], [1], [0, 1]])];
    const code = need.map((list, i) => {
      const src = list.map(j => out[j]);
      while (src.length < 2) src.push(!src.includes(shared) && r.int(0, 2) === 0 ? shared : names.pop());
      const [a, b] = r.shuffle(src);
      return `${out[i]} = ${a} ${r.pick(["+", "−"])} ${b}`;
    });
    const level = [];
    need.forEach((list, i) => { level[i] = 1 + Math.max(0, ...list.map(j => level[j])); });
    const waits = (i, j) => need[j].includes(i) || need[j].some(k => k > i && need[k].includes(i));
    const pairs = [[0, 1], [0, 2], [1, 2]], steps = Math.max(...level);
    return {
      html: `<p>A compiler looks for statements that can run at the same time. All other inputs are ready, each statement takes one time step, and there are enough execution units.</p>
        <pre>${code.map((t, i) => `${i + 1}  ${t}`).join("\n")}</pre><p>A statement must wait if it needs the other one's result, directly or through a statement in between.</p>`,
      fields: [
        ...pairs.map(([i, j]) => ({ label: `Statements ${i + 1} and ${j + 1}`, kind: "choice", options: ["Can overlap", "Must wait"], answer: waits(i, j) ? "Must wait" : "Can overlap" })),
        { label: "Fewest time steps for all three", kind: "num", answer: steps, tol: 0 }
      ],
      steps: [
        `List what each statement writes: ${out.map((v, i) => `${i + 1} writes ${v}`).join(", ")}.`,
        ...need.map((list, i) => i === 0 ? null : list.length
          ? `Statement ${i + 1} reads ${list.map(j => `${out[j]}, written by statement ${j + 1}`).join(", and ")}. It must wait.`
          : `Statement ${i + 1} reads no result of an earlier statement. It can start in step 1.`).filter(Boolean),
        ...(waits(0, 2) && !need[2].includes(0) ? ["Statement 3 waits for 2, and 2 waits for 1. So 3 also waits for 1."] : []),
        "Two statements that only read the same input do not block each other.",
        `Place each statement one step after the last result it needs: ${level.map((l, i) => `statement ${i + 1} in step ${l}`).join(", ")}. Total: <strong>${steps}</strong>.`
      ],
      draw(el) {
        const X = i => 12 + (level[i] - 1) * 158, Y = i => 34 + i * 56, w = 12 + steps * 158;
        el.append(h("div", { class: "scroll" }, s("svg", { class: "isa-svg", width: w, height: 200, viewBox: `0 0 ${w} 200`, role: "img", "aria-label": level.map((l, i) => `Statement ${i + 1} in step ${l}`).join(". ") },
          Array.from({ length: steps }, (_, i) => s("text", { x: 12 + i * 158, y: 20 }, `Step ${i + 1}`)),
          need.flatMap((list, i) => list.map(j => s("g", {},
            s("line", { x1: X(j) + 112, y1: Y(j) + 20, x2: X(i) - 8, y2: Y(i) + 20, stroke: "var(--ink)", "stroke-width": 2 }),
            s("path", { d: `M${X(i)} ${Y(i) + 20}l-10 -6v12z`, fill: "var(--ink)" })))),
          code.map((t, i) => s("g", {},
            s("rect", { x: X(i), y: Y(i), width: 112, height: 40, fill: "var(--paper)", stroke: "var(--rule)", "stroke-width": 1.5 }),
            s("text", { x: X(i) + 10, y: Y(i) + 25 }, `${i + 1}: ${t}`))))),
        h("p", { class: "soft" }, "An arrow goes from the statement that makes a value to the one that needs it."));
      }
    };
  }
});

CSC.problem({
  id: "isa-count", topic: "isa", title: "Count instructions and memory accesses",
  make(r) {
    const vars = letters.slice(0, r.int(2, 5)), ops = vars.slice(1).map(() => r.pick(["+", "−"]));
    const programs = chain(vars, ops, "X");
    const [m, n] = r.shuffle([r.pick(["stack", "loadstore"]), r.pick(["acc", "regmem"])]);
    const cost = k => {
      const trace = run(k, programs[k], Object.fromEntries(vars.map(v => [v, 1])));
      return { list: trace, instr: trace.length, data: last(trace).data };
    };
    const a = cost(m), b = cost(n), name = k => STYLES[k].name;
    const text = vars.map((v, i) => (i ? ` ${ops[i - 1]} ` : "") + v).join("");
    return {
      html: `<p>Every variable is in memory and the result must end in memory. Write the shortest program for</p><pre>X = ${text}</pre>
        <p>working from left to right, on each machine:</p><ul>${[m, n].map(k => `<li><strong>${name(k)}.</strong> ${STYLES[k].rule}</li>`).join("")}</ul>
        <p>Each instruction is one word, so fetching it is one memory access. Loading, storing or using one variable in memory is one data access.</p>`,
      fields: [
        { label: `Instructions, ${name(m).toLowerCase()}`, kind: "num", answer: a.instr, tol: 0 },
        { label: `Instructions, ${name(n).toLowerCase()}`, kind: "num", answer: b.instr, tol: 0 },
        { label: `Data accesses, ${name(m).toLowerCase()}`, kind: "num", answer: a.data, tol: 0 },
        { label: `All memory accesses (fetch + data), ${name(n).toLowerCase()}`, kind: "num", answer: b.instr + b.data, tol: 0 }
      ],
      steps: [
        ...[[m, a], [n, b]].map(([k, c]) => `${name(k)}: ${programs[k].map(t => `<code>${t}</code>`).join("; ")}. That is <strong>${c.instr} instructions</strong>.`),
        `Data accesses: ${vars.length} variables are read once each and X is written once, so ${vars.length} + 1 = <strong>${a.data}</strong>. This is the same on both machines, because no value is used twice.`,
        `All accesses on the ${name(n).toLowerCase()} machine: ${b.instr} fetches + ${b.data} data = <strong>${b.instr + b.data}</strong>.`
      ],
      draw(el) {
        el.append(h("div", { class: "cols" }, [[m, a], [n, b]].map(([k, c]) => h("section", { class: "isa-m" }, h("h4", {}, name(k)),
          h("ol", { class: "isa-code" }, c.list.map(t => {
            const touched = [...t.reads.map(v => "reads " + v), ...t.writes.map(v => "writes " + v)].join(", ");
            return h("li", touched ? { class: "is-read" } : {}, t.text, h("small", {}, touched || "no data access"));
          })),
          h("p", {}, `${c.instr} fetches + ${c.data} data = ${c.instr + c.data} memory accesses`)))));
      }
    };
  }
});
}
