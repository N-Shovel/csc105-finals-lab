/* MARIE: assembler and CPU (pure, on CSC.logic.marie), two labs, four practice generators. */
(() => {
  const { h, s, esc } = CSC;

  /* ---------- Assembler and CPU ---------- */

  // The index in this list is the opcode.
  const NAMES = ["JnS", "Load", "Store", "Add", "Subt", "Input", "Output", "Halt", "Skipcond", "Jump", "Clear", "AddI", "JumpI", "LoadI", "StoreI"];
  const ALONE = new Set([5, 6, 7, 10]); // no operand
  const LIMIT = 2000;
  const hex = (v, width = 4) => (v >>> 0).toString(16).toUpperCase().padStart(width, "0");
  const paren = n => n < 0 ? `(${n})` : String(n);
  const signed = v => (v << 16) >> 16;
  const opcodeOf = word => NAMES.findIndex(n => n.toUpperCase() === word.toUpperCase());

  function decode(word) {
    const op = word >> 12, addr = word & 0xfff, name = NAMES[op] || "?";
    return { op, name, addr, text: ALONE.has(op) ? name : `${name} ${hex(addr, 3)}` };
  }

  /* Two passes, like a real assembler: addresses and labels first, words second. */
  function assemble(source) {
    const errors = [], symbols = {}, rows = [], mem = {};
    let start = 0, addr = 0, ended = false, org = false;

    source.split(/\r?\n/).forEach((raw, i) => {
      const line = i + 1, fail = message => errors.push({ line, message, text: raw.trim() });
      let text = raw.split("/")[0].trim(), label = "";
      if (!text || ended) return;
      const m = /^([^\s,]+)\s*,\s*(.*)$/.exec(text);
      if (m) [, label, text] = m;
      const [word = "", arg = "", ...extra] = text.split(/\s+/).filter(Boolean);
      const key = word.toUpperCase(), op = opcodeOf(word), isData = key === "DEC" || key === "HEX";

      if (key === "END") { ended = true; return; }
      if (key === "ORG") {
        if (org || rows.length || label) return fail("ORG must be the first statement, only once, and without a label.");
        if (!/^[0-9a-f]+$/i.test(arg) || parseInt(arg, 16) > 0xfff) return fail("ORG needs a hex address from 000 to FFF.");
        org = true;
        start = addr = parseInt(arg, 16);
        return;
      }
      if (label) {
        if (!/^[a-z_]\w*$/i.test(label)) fail(`"${label}" is not a good label. Start with a letter, then use letters, digits or _.`);
        else if (Object.hasOwn(symbols, label)) fail(`Label ${label} is already defined.`);
        else symbols[label] = addr;
      }
      if (!word) return fail(`Label ${label} has no instruction or data after it.`);
      if (op < 0 && !isData) {
        const forgot = opcodeOf(arg) >= 0 || /^(dec|hex)$/i.test(arg);
        return fail(forgot ? `Put a comma after the label: "${word}, ${[arg, ...extra].join(" ")}".` : `"${word}" is not a MARIE instruction or directive.`);
      }
      if (extra.length || (ALONE.has(op) && arg)) fail(`${word} has too many operands.`);
      else if (!ALONE.has(op) && !arg) fail(`${word} needs ${isData ? "a value" : op === 8 ? "a condition: 000, 400 or 800" : "an address or a label"}.`);
      if (addr > 0xfff) fail("The program does not fit. The last address is FFF.");
      rows.push({ line, addr: addr++, label, key, op, arg, isData, source: raw.trim(), bare: raw.split("/")[0].trim(), fail });
    });

    for (const r of rows) {
      let value = 0;
      if (r.key === "DEC") {
        value = Number(r.arg);
        if (r.arg && (!/^[+-]?\d+$/.test(r.arg) || value < -32768 || value > 32767)) r.fail("DEC takes a whole number from -32768 to 32767.");
      } else if (r.key === "HEX") {
        value = parseInt(r.arg, 16);
        if (r.arg && !/^[0-9a-f]{1,4}$/i.test(r.arg)) r.fail("HEX takes 1 to 4 hex digits, 0000 to FFFF.");
      } else {
        value = r.op << 12;
        if (!ALONE.has(r.op) && r.arg) {
          let x = 0;
          if (r.op === 8) {
            x = parseInt(r.arg, 16);
            if (!/^0?[048]00$|^0$/.test(r.arg)) r.fail("Skipcond takes 000 (AC < 0), 400 (AC = 0) or 800 (AC > 0).");
          } else if (/^\d/.test(r.arg)) {
            x = parseInt(r.arg, 16);
            if (!/^[0-9a-f]+$/i.test(r.arg) || x > 0xfff) r.fail(`${r.arg} is not an address. Addresses are hex, 000 to FFF.`);
          } else if (Object.hasOwn(symbols, r.arg)) x = symbols[r.arg];
          else {
            const near = Object.keys(symbols).find(k => k.toUpperCase() === r.arg.toUpperCase());
            r.fail(`Label ${r.arg} is not defined.` + (near ? ` Did you mean ${near}? Labels are case sensitive.` : /^[0-9a-f]{1,3}$/i.test(r.arg) ? ` Add a line such as "${r.arg}, DEC 0", or write 0${r.arg} if you mean the hex address.` : ""));
          }
          value |= x & 0xfff;
        }
      }
      r.word = value & 0xffff;
      mem[r.addr] = r.word;
      delete r.fail;
    }
    if (!rows.length && !errors.length) errors.push({ line: 1, message: "There is nothing to assemble yet.", text: "" });
    errors.sort((a, b) => a.line - b.line);
    return { errors, symbols, rows, mem, start };
  }

  /* Runs a program and records it twice: one frame per instruction (steps) and one per register transfer (micro). */
  function run(prog, { inputs = [], ac = 0, limit = LIMIT } = {}) {
    const R = { PC: prog.start, IR: 0, AC: ac & 0xffff, MAR: 0, MBR: 0, InREG: 0, OutREG: 0 };
    const rowAt = Object.fromEntries(prog.rows.map(r => [r.addr, r]));
    const at = a => mem[a] ?? 0;
    const place = a => hex(a, 3) + (rowAt[a]?.label ? ` (${rowAt[a].label})` : "");
    const micro = [], steps = [];
    let mem = { ...prog.mem }, outputs = [], used = 0, stop = null, message = "", cur;

    const frame = more => ({ regs: { ...R }, mem, outputs, at: cur.at, n: steps.length, ...more });
    function op(phase, rtl, say, set = {}, touch = {}) {
      Object.assign(R, set);
      if (touch.write != null) { mem = { ...mem, [touch.write]: R.MBR }; cur.writes.push(touch.write); }
      if (touch.read != null && phase !== "Fetch") cur.reads.push(touch.read);
      if (phase === "Execute") Object.keys(set).forEach(k => cur.changed.add(k));
      micro.push(frame({ phase, rtl, say, changed: Object.keys(set), reads: touch.read != null ? [touch.read] : [], writes: touch.write != null ? [touch.write] : [] }));
    }
    const ex = (rtl, say, set, touch) => op("Execute", rtl, say, set, touch);
    const finish = say => {
      steps.push(frame({ say, changed: [...cur.changed], reads: cur.reads, writes: cur.writes, m: micro.length - 1 }));
    };

    cur = { at: null, changed: new Set(), reads: [], writes: [] };
    const hello = `Loaded. PC = ${hex(R.PC, 3)}, the address of the first instruction. Nothing has run yet.`;
    micro.push(frame({ phase: "Ready", rtl: "", say: hello, changed: [], reads: [], writes: [] }));
    finish(hello);

    for (let count = 0; !stop; count++) {
      if (count === limit) {
        stop = "limit";
        message = `Stopped after ${limit.toLocaleString("en-US")} instructions. This looks like an infinite loop: check that something inside the loop makes the Skipcond condition true.`;
        break;
      }
      const from = R.PC, row = rowAt[from];
      cur = { at: from, changed: new Set(), reads: [], writes: [] };
      op("Fetch", "MAR ← PC", `The address of the next instruction, ${hex(from, 3)}, goes to MAR.`, { MAR: from });
      op("Fetch", "MBR ← M[MAR]", `Memory answers with the word stored at ${hex(from, 3)}.`, { MBR: at(from) }, { read: from });
      op("Fetch", "IR ← MBR", "The instruction word moves into IR, ready to be decoded.", { IR: R.MBR });
      op("Fetch", "PC ← PC + 1", "PC already points at the following instruction.", { PC: (from + 1) & 0xfff });
      const { op: code, addr: x, text } = decode(R.IR);
      op("Decode", "decode IR[15–12]", `Opcode ${hex(code, 1)} means ${NAMES[code] || "nothing: it is not defined"}.${ALONE.has(code) || code > 14 ? "" : ` The low 12 bits are ${hex(x, 3)}.`}`);

      const setX = () => ex("MAR ← IR[11–0]", `The address field, ${place(x)}, goes to MAR.`, { MAR: x });
      const read = () => ex("MBR ← M[MAR]", `Memory read: M[${hex(R.MAR, 3)}] holds ${hex(at(R.MAR))}, which is ${signed(at(R.MAR))}.`, { MBR: at(R.MAR) }, { read: R.MAR });
      const follow = () => ex("MAR ← MBR", "The word just read is a pointer, so it goes to MAR as the next address.", { MAR: R.MBR & 0xfff });
      const write = () => ex("M[MAR] ← MBR", `Memory write: M[${hex(R.MAR, 3)}] becomes ${signed(R.MBR)}.`, {}, { write: R.MAR });
      const load = () => { ex("AC ← MBR", "The word from memory lands in AC.", { AC: R.MBR }); return `AC = ${signed(R.AC)}.`; };
      const alu = sign => {
        const a = signed(R.AC), b = signed(R.MBR), real = a + sign * b;
        ex(sign > 0 ? "AC ← AC + MBR" : "AC ← AC - MBR", `The ALU works out ${a} ${sign > 0 ? "+" : "-"} ${paren(b)}.`, { AC: real & 0xffff });
        const now = signed(R.AC);
        return `AC = ${a} ${sign > 0 ? "+" : "-"} ${paren(b)} = ${now}.` + (now !== real ? ` The true answer ${real} does not fit in 16 bits, so it wraps around.` : "");
      };
      let say = "";

      switch (code) {
        case 0:
          ex("MBR ← PC", `The return address ${hex(R.PC, 3)} goes to MBR.`, { MBR: R.PC });
          setX(); write();
          ex("MBR ← IR[11–0]", "Now the subroutine address is needed.", { MBR: x });
          ex("AC ← 1", "AC is used for the sum, so its old value is lost.", { AC: 1 });
          ex("AC ← AC + MBR", "Address of the subroutine plus 1.", { AC: x + 1 });
          ex("PC ← AC", "Control moves to the first real instruction of the subroutine.", { PC: (x + 1) & 0xfff });
          say = `JnS saved the return address ${hex(at(x), 3)} in ${place(x)} and jumped to ${hex(R.PC, 3)}. AC was overwritten on the way.`;
          break;
        case 1: setX(); read(); say = load() + ` It was copied from ${place(x)}. Memory did not change.`; break;
        case 2:
          setX();
          ex("MBR ← AC", "The value to save goes to MBR.", { MBR: R.AC });
          write();
          say = `M[${place(x)}] = ${signed(R.AC)}. Store copies AC into memory, so AC keeps ${signed(R.AC)}.`;
          break;
        case 3: setX(); read(); say = alu(1) + ` The second number came from ${place(x)}.`; break;
        case 4: setX(); read(); say = alu(-1) + ` The second number came from ${place(x)}.`; break;
        case 5:
          if (used >= inputs.length) {
            stop = "input";
            message = `The program asks for input number ${used + 1}, but the input list has ${inputs.length}. Add a value and assemble again.`;
            break;
          }
          ex("InREG ← keyboard", "The typed value arrives in InREG.", { InREG: inputs[used++] & 0xffff });
          ex("AC ← InREG", "Then it is copied to AC.", { AC: R.InREG });
          say = `AC = ${signed(R.AC)}, read from the input. The old AC value is gone.`;
          break;
        case 6:
          outputs = [...outputs, signed(R.AC)];
          ex("OutREG ← AC", "The AC value goes to the output register.", { OutREG: R.AC });
          say = `Output shows ${signed(R.AC)}. AC keeps its value.`;
          break;
        case 7:
          stop = "halt";
          ex("stop", "No register changes. The machine stops.");
          say = `Halt. The program stops with AC = ${signed(R.AC)}. Registers and memory keep their values.`;
          break;
        case 8: {
          const v = signed(R.AC), test = x >> 10;
          if (test === 3) { stop = "error"; message = "Skipcond with condition bits 11 is not defined."; break; }
          const [yes, word] = [[v < 0, "below 0"], [v === 0, "equal to 0"], [v > 0, "above 0"]][test];
          const next = rowAt[R.PC] ? `${hex(R.PC, 3)}: ${rowAt[R.PC].bare}` : hex(R.PC, 3);
          if (yes) ex("PC ← PC + 1", "The condition is true, so PC moves one extra word.", { PC: (R.PC + 1) & 0xfff });
          else ex("no transfer", "The condition is false, so PC stays where it is.");
          say = `Skipcond ${hex(x, 3)} asks: is AC ${word}? AC = ${v}, which is ${yes ? "" : "not "}${word}, so the next instruction (${esc(next)}) is ${yes ? "skipped" : "not skipped"}.`;
          break;
        }
        case 9: ex("PC ← IR[11–0]", "The address field replaces PC.", { PC: x }); say = `Jump. The next instruction is at ${place(x)}, always.`; break;
        case 10: ex("AC ← 0", "AC is set to zero.", { AC: 0 }); say = "AC = 0. No memory is needed."; break;
        case 11: setX(); read(); follow(); read(); say = alu(1) + ` ${place(x)} held the pointer ${hex(R.MAR, 3)}, and the number came from there.`; break;
        case 12:
          setX(); read();
          ex("PC ← MBR", "The word just read becomes the next instruction address.", { PC: R.MBR & 0xfff });
          say = `JumpI read ${hex(R.PC, 3)} from ${place(x)} and put it in PC. This is how a subroutine returns.`;
          break;
        case 13: setX(); read(); follow(); read(); say = load() + ` ${place(x)} held the pointer ${hex(R.MAR, 3)}, and the data came from there.`; break;
        case 14:
          setX(); read(); follow();
          ex("MBR ← AC", "The value to save goes to MBR.", { MBR: R.AC });
          write();
          say = `M[${place(R.MAR)}] = ${signed(R.AC)}. The address came from the pointer in ${place(x)}.`;
          break;
        default: stop = "error"; message = `Opcode ${hex(code, 1)} is not a MARIE instruction.`;
      }
      if (!row || row.isData) say = `Careful: ${row ? `${hex(from, 3)} is a data cell (${esc(row.bare)})` : `${hex(from, 3)} is outside the program`}, but the machine runs whatever PC points at. ${hex(R.IR)} decodes as ${text}. ` + say;
      finish(say);
    }
    if (message) for (const list of [micro, steps]) list[list.length - 1].say += " " + message;
    return { micro, steps, stop, message, regs: { ...R }, mem, outputs };
  }

  const EXAMPLES = [
    { id: "ps-trace", name: "Problem set I-11 to I-20: the trace", inputs: "-2", ac: 10,
      src: "Load x        / line 1\nStore y       / line 2\nAdd x         / line 3\nSubt y        / line 4\nInput         / line 5\nStore z       / line 6\nOutput        / line 7\nSkipcond 000  / line 8\nHalt          / line 9\nx, DEC 2\ny, DEC 10\nz, DEC 0" },
    { id: "abc", name: "Problem set I-26: A + B - C", inputs: "", ac: 0,
      src: "Load A\nAdd B\nSubt C\nStore D\nHalt\nA, DEC 10\nB, DEC 5\nC, DEC 3\nD, DEC 0" },
    { id: "ps-loop", name: "Problem set I-27: the LOOP that does not loop", inputs: "", ac: 0,
      src: "Load N\nStore X\nLOOP, Load X\nSubt ONE\nSkipcond 400\nJump DONE\nHalt\nDONE, Load X\nStore N\nHalt\nN, DEC 3\nX, DEC 0\nONE, DEC 1" },
    { id: "add", name: "Add 10 and 5, with ORG 100", inputs: "", ac: 0,
      src: "ORG 100\nLoad Num1\nAdd Num2\nStore Sum\nOutput\nHalt\nNum1, DEC 10\nNum2, DEC 5\nSum, DEC 0\nEND" },
    { id: "array", name: "Three-element array through a pointer", inputs: "", ac: 0,
      src: "ORG 100\nLoad Ptr\nStore CurrentPtr\nLoadI CurrentPtr   / element 0\nOutput\nLoad CurrentPtr\nAdd One\nStore CurrentPtr\nLoadI CurrentPtr   / element 1\nOutput\nLoad CurrentPtr\nAdd One\nStore CurrentPtr\nLoadI CurrentPtr   / element 2\nOutput\nHalt\nPtr, HEX 0112      / address of Arr\nCurrentPtr, DEC 0\nOne, DEC 1\nArr, DEC 10\nDEC 20\nDEC 30" },
    { id: "countdown", name: "A real loop: count down 3, 2, 1", inputs: "", ac: 0,
      src: "Loop, Load N\nOutput\nSubt One\nStore N\nSkipcond 400   / stop when AC = 0\nJump Loop\nHalt\nN, DEC 3\nOne, DEC 1" },
    { id: "sub", name: "Subroutine with JnS and JumpI: double a number", inputs: "7", ac: 0,
      src: "Input\nStore Arg\nJnS Double     / call\nLoad Result\nOutput\nHalt\nDouble, HEX 0  / return address goes here\nLoad Arg\nAdd Arg\nStore Result\nJumpI Double   / return\nArg, DEC 0\nResult, DEC 0" }
  ];

  /* A link that opens a program in MARIE.js, the online simulator, with decimal input and output.
     It is the address its own Share button makes. It reads one input per line. */
  const online = (code, inputs = "") => "https://marie.js.org/#project=" + encodeURIComponent(JSON.stringify({
    code, inputs: [{ format: "dec", consumed: "", queued: inputs.split(/[\s,]+/).filter(Boolean).join("\n") }], outputMode: "dec"
  }));

  CSC.logic.marie = { NAMES, hex, signed, decode, assemble, run, online, EXAMPLES };

  /* ---------- Shared drawing ---------- */

  const BUS = [["Memory", 0], ["MAR", 1], ["PC", 2], ["MBR", 3], ["AC", 4], ["InREG", 5], ["OutREG", 6], ["IR", 7]];

  /* Which boxes a transfer reads from, taken from the right side of the arrow. */
  function sourcesOf(rtl = "") {
    const right = rtl.split("←")[1] || "";
    return new Set([...(right.match(/InREG|MAR|MBR|PC|IR|AC/g) || []), ...(right.includes("M[") ? ["Memory"] : [])]);
  }

  function registers(f) {
    const from = sourcesOf(f.rtl);
    return h("div", { class: "regs" }, BUS.map(([name, bus]) => {
      const v = f.regs[name], to = name === "Memory" ? f.writes.length > 0 : f.changed.includes(name);
      const touched = [...f.reads, ...f.writes].map(a => hex(a, 3));
      const [big, small] = name === "Memory" ? [touched.join(" ") || "idle", touched.length ? "address used" : "4,096 words"]
        : name === "IR" ? [hex(v), decode(v).text]
        : name === "PC" || name === "MAR" ? [hex(v, 3), `${v} dec`]
        : [hex(v), `${signed(v)} dec`];
      const tag = to ? "changed" : from.has(name) ? "source" : "";
      return h("div", { class: "reg " + (to ? "is-write" : from.has(name) ? "is-read" : "") },
        h("b", {}, `${name} · bus ${bus}`), h("span", {}, big), h("div", { class: "marie-small" }, small, tag && h("em", {}, " " + tag)));
    }));
  }

  function listing(f, prog) {
    const known = new Set(prog.rows.map(r => r.addr));
    const extra = Object.keys(f.mem).map(Number).filter(a => !known.has(a)).sort((a, b) => a - b).map(addr => ({ addr, isData: true, bare: "(outside)" }));
    return h("div", { class: "scroll" }, h("table", { class: "marie-list" },
      h("thead", {}, h("tr", {}, ["Now", "Address", "Source line", "Word", "Means"].map(t => h("th", { scope: "col" }, t)))),
      h("tbody", {}, [...prog.rows, ...extra].map(r => {
        const word = f.mem[r.addr], tags = [];
        if (r.addr === f.at) tags.push("this one");
        if (f.writes.includes(r.addr)) tags.push("written");
        if (f.reads.includes(r.addr) && r.addr !== f.at) tags.push("read");
        if (r.addr === f.regs.PC && r.addr !== f.at) tags.push("PC: next");
        const state = tags.includes("this one") || tags.includes("written") ? "is-active" : tags.includes("read") ? "is-read" : "";
        return h("tr", { class: state }, h("td", {}, tags.join(", ")), h("td", {}, h("code", {}, hex(r.addr, 3))), h("td", {}, h("code", {}, r.bare)), h("td", {}, h("code", {}, hex(word))),
          h("td", {}, h("code", {}, r.isData ? String(signed(word)) : decode(word).text)));
      }))));
  }

  const outputs = list => h("div", {}, h("b", {}, "Output so far"),
    h("div", { class: "cells" }, list.length ? list.map(v => h("div", { class: "cell" }, String(v))) : h("span", { class: "soft" }, "nothing yet")));

  const field = (text, input) => h("label", { class: "field" }, text, input);

  /* ---------- Lab: simulator ---------- */

  CSC.lab({
    id: "marie-sim", topic: "marie", title: "MARIE simulator",
    blurb: "Pick a program or write your own. Predict the final AC, then step through it one instruction, or one register transfer, at a time.",
    mount(el) {
      const pick = h("select", { onchange: () => use(EXAMPLES[pick.value]) }, EXAMPLES.map((e, i) => h("option", { value: i }, e.name)));
      const code = h("textarea", { rows: 14, spellcheck: "false", autocapitalize: "off", oninput: () => { status.textContent = "Source changed. Assemble again to run the new version."; aim(); } });
      const input = h("input", { type: "text", placeholder: "for example -2, 5", oninput: () => aim() });
      const away = h("a", { class: "btn", target: "_blank", rel: "noopener" }, "Open in MARIE.js");
      const aim = () => { away.href = online(code.value, input.value); };
      const acc = h("input", { type: "number", value: 0, min: -32768, max: 32767 });
      const guess = h("input", { type: "number", placeholder: "optional" });
      const status = h("p", { class: "soft", role: "status" });
      const micro = h("input", { type: "checkbox", onchange: () => show(true) });
      const errors = h("div", { role: "alert" }), player = h("div", { class: "marie-player" });
      let prog, result, stepper, pos = 0, wasMicro = false;

      function use(e) { code.value = e.src; input.value = e.inputs; acc.value = e.ac; guess.value = ""; aim(); load(); }

      function load() {
        const bad = [], words = input.value.split(/[\s,]+/).filter(Boolean);
        if (words.some(w => !/^[+-]?\d+$/.test(w) || Math.abs(+w) > 32768 || +w === 32768)) bad.push("Input values must be whole numbers from -32768 to 32767, separated by commas.");
        prog = assemble(code.value);
        bad.push(...prog.errors.map(e => `Line ${e.line}: ${e.message}${e.text ? `  [ ${e.text} ]` : ""}`));
        stepper?.stop();
        errors.replaceChildren(...(bad.length ? [h("div", { class: "note trap" }, h("b", {}, "Not assembled."), h("ul", {}, bad.map(t => h("li", {}, t))))] : []));
        player.hidden = bad.length > 0;
        status.textContent = bad.length ? "Fix the lines listed below, then assemble again." : `Assembled: ${prog.rows.length} words, first address ${hex(prog.start, 3)}.`;
        if (bad.length) return;
        result = run(prog, { inputs: words.map(Number), ac: +acc.value || 0 });
        pos = 0;
        show(false);
      }

      function verdict() {
        if (guess.value === "") return "";
        const real = signed(result.regs.AC);
        return ` <b>You predicted ${+guess.value}: ${+guess.value === real ? "correct" : `AC is ${real}`}.</b>`;
      }

      function show(keepPlace) {
        const frames = micro.checked ? result.micro : result.steps;
        const goTo = !keepPlace ? 0 : wasMicro === micro.checked ? pos : micro.checked ? result.steps[pos].m : result.micro[pos].n;
        stepper?.stop();
        wasMicro = micro.checked;
        stepper = CSC.stepper(player, {
          frames, label: micro.checked ? "Transfer" : "Step", speed: micro.checked ? 1300 : 1800,
          draw(stage, f, i) {
            pos = i;
            stage.append(
              micro.checked ? h("div", { class: "cells marie-phase" }, ["Fetch", "Decode", "Execute"].map(p => h("div", { class: "cell " + (p === f.phase ? "is-active" : "is-dim") }, p)), h("strong", {}, f.rtl)) : "",
              h("div", { class: "cols" }, h("div", { class: "marie-side" }, registers(f), outputs(f.outputs)), listing(f, prog)));
          },
          caption: (f, i) => f.say + (i === frames.length - 1 ? verdict() : "")
        });
        stepper.go(Math.min(goTo, frames.length - 1));
      }

      el.append(
        h("div", { class: "cols" },
          h("div", { class: "marie-side" }, field("Example program", pick), field("Source code", code)),
          h("div", { class: "marie-side" },
            field("Input values", input), field("AC before the program starts", acc), field("Predict AC when it stops (decimal)", guess),
            h("div", { class: "bar" }, h("button", { type: "button", class: "btn primary", onclick: load }, "Assemble and load"), away),
            h("p", { class: "soft" }, "MARIE.js is a free online simulator. Press Assemble, then Step. It shows registers in hex, so FFFE means -2, and AC starts at 0."),
            h("label", { class: "marie-check" }, micro, "Show micro-steps (register transfers)"), status)),
        errors, player);
      use(EXAMPLES[0]);
    }
  });

  /* ---------- Lab: direct against indirect ---------- */

  const box = (x, y, w, title, value, state, tag) => s("g", {},
    s("rect", { x, y, width: w, height: 40, fill: state === "read" ? "var(--num)" : state === "write" ? "var(--key)" : "var(--paper)", stroke: "var(--rule)", "stroke-width": state ? 3 : 1.5 }),
    s("text", { x: x + 8, y: y + 16, class: "marie-svg-soft" }, title), s("text", { x: x + 8, y: y + 33, class: "marie-svg-mono" }, value),
    tag ? s("text", { x: x + w - 6, y: y + 16, "text-anchor": "end", class: "marie-svg-tag" }, tag) : "");

  /* Memory on the left, CPU on the right. cells: [address, title, value, state, tag] */
  function memoryPicture(cells, cpu, pointer) {
    const height = Math.max(cells.length, cpu.length) * 58 + 26;
    const pic = s("svg", { viewBox: `0 0 340 ${height}`, class: "marie-pic", role: "img", "aria-label": cells.map(c => c.slice(0, 2).join(" ")).join(", ") },
      s("text", { x: 26, y: 14 }, "Memory"), s("text", { x: 200, y: 14 }, "CPU"),
      cells.map(([title, value, state, tag], i) => box(26, 22 + i * 58, 162, title, value, state, tag)),
      cpu.map(([title, value, state], i) => box(200, 22 + i * 58, 138, title, value, state)));
    if (pointer) {
      const [a, b] = pointer.map(i => 42 + i * 58);
      pic.append(s("path", { d: `M26 ${a} H8 V${b} H20`, fill: "none", stroke: "var(--ink)", "stroke-width": 2 }), s("path", { d: `M18 ${b - 6} l8 6 l-8 6 z`, fill: "var(--ink)" }));
    }
    return pic;
  }

  CSC.lab({
    id: "marie-direct-indirect", topic: "marie", title: "One read or two: Load against LoadI",
    blurb: "Change the instruction and the two memory cells. Predict AC first, then watch which cells are read.",
    mount(el) {
      const X = 0x120, HERE = 0x100;
      const which = h("select", {}, ["Load", "LoadI", "Add", "AddI"].map(n => h("option", { value: n, selected: n === "LoadI" }, `${n} 120`)));
      const ptr = h("input", { type: "text", value: "130", maxlength: 3 });
      const data = h("input", { type: "number", value: 42, min: -32768, max: 32767 });
      const ac = h("input", { type: "number", value: 5, min: -32768, max: 32767 });
      const guess = h("input", { type: "text", placeholder: "42, or 130h for hex" });
      const msg = h("div", { role: "status" }), player = h("div", { class: "marie-player" });
      let stepper;

      function go() {
        const p = parseInt(ptr.value, 16), d = Number(data.value), a = Number(ac.value);
        const inRange = n => Number.isInteger(n) && n >= -32768 && n <= 32767;
        const bad = !/^[0-9a-f]{1,3}$/i.test(ptr.value.trim()) ? "The pointer must be a hex address from 000 to FFF."
          : p === X || p === HERE ? "Pick another pointer: 100 holds the instruction and 120 holds the pointer itself."
          : !inRange(d) || !inRange(a) || data.value === "" ? "Use whole numbers from -32768 to 32767." : "";
        stepper?.stop();
        player.hidden = !!bad;
        if (bad) return msg.replaceChildren(h("div", { class: "note trap" }, bad));

        const op = NAMES.indexOf(which.value), word = (op << 12) | X, indirect = which.value.endsWith("I");
        const prog = { start: HERE, mem: { [HERE]: word, [X]: p, [p]: d & 0xffff }, rows: [{ addr: HERE, label: "", source: decode(word).text }] };
        const all = run(prog, { ac: a, limit: 1 }), frames = all.micro.filter(f => f.phase === "Decode" || f.phase === "Execute").map(f => ({ ...f }));
        frames[frames.length - 1].say = `The result lands in AC. Finished: AC = ${signed(all.regs.AC)}.`;
        frames[0].say = `The instruction ${decode(word).text} is already in IR. Every instruction needs that fetch, so do not count it as an operand read.`;

        const real = signed(all.regs.AC), g = guess.value.trim();
        const isHex = /^(0x[0-9a-f]+|[0-9a-f]+h)$/i.test(g), value = isHex ? signed(parseInt(g, 16)) : Number(g);
        msg.replaceChildren(!g ? "" : h("div", { class: "note " + (value === real ? "must" : "trap") }, h("b", {}, value === real ? "Your prediction is right. " : "Not this time. "),
          value === real ? `AC ends at ${real}.`
            : !isHex && parseInt(g, 16) === (real & 0xffff) ? `${g} is right in hex. Write ${g}h, because ${g} hex is ${real} in decimal.`
            : `AC ends at ${real} (${hex(real & 0xffff)} hex). Step through to see where your answer left the path.`));

        stepper = CSC.stepper(player, {
          frames, label: "Transfer",
          draw(stage, f, i) {
            const reads = frames.slice(0, i + 1).flatMap(q => q.reads), now = f.reads[0];
            const cell = (addr, title, value) => [title, value, now === addr ? "read" : "", reads.includes(addr) ? `read ${reads.indexOf(addr) + 1}` : ""];
            const reg = (n, w) => [n, `${hex(f.regs[n], w)}${n === "AC" ? ` = ${signed(f.regs.AC)}` : ""}`, f.changed.includes(n) ? "write" : ""];
            stage.append(h("p", { class: "marie-rtl" }, h("strong", {}, f.rtl), ` operand reads so far: ${reads.length} of ${indirect ? 2 : 1}`),
              memoryPicture([cell(X, "address 120", `${hex(p)} = ${p}`), cell(p, `address ${hex(p, 3)}`, `${hex(d & 0xffff)} = ${d}`)],
                [reg("IR", 4), reg("MAR", 3), reg("MBR", 4), reg("AC", 4)], indirect ? [0, 1] : null));
          },
          caption: f => f.say
        });
      }

      el.append(h("div", { class: "cols" }, field("Instruction", which), field("M[120], the pointer cell (hex)", ptr), field("Data at that address (decimal)", data), field("AC before (used by Add and AddI)", ac), field("Predict AC after it runs", guess)),
        h("div", { class: "bar" }, h("button", { type: "button", class: "btn primary", onclick: go }, "Check and watch")), msg, player);
      go();
    }
  });

  /* ---------- Practice ---------- */

  const block = lines => `<pre>${esc(lines.join("\n"))}</pre>`;
  const table = (head, rows) => h("div", { class: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, head.map(t => h("th", { scope: "col" }, t)))),
    h("tbody", {}, rows.map(([state, ...cells]) => h("tr", { class: state }, cells.map(c => h("td", {}, h("code", {}, String(c)))))))));

  CSC.problem({
    id: "marie-trace", topic: "marie", title: "Trace a short program",
    make(r) {
      const [a, b, c] = [r.int(5, 30), r.int(2, 15), r.int(2, 15)];
      const [op1, op2, op3] = [r.pick(["Add", "Subt"]), r.pick(["Add", "Subt"]), r.pick(["Add", "Subt"])];
      const lines = ["Load A", `${op1} B`, "Store C", `${op2} C`, `${op3} A`, "Output", "Halt", `A, DEC ${a}`, `B, DEC ${b}`, `C, DEC ${c}`];
      const { steps } = run(assemble(lines.join("\n")));
      const ac = k => signed(steps[k].regs.AC), cellC = k => signed(steps[k].mem[9]);
      return {
        src: lines.join("\n"),
        html: `<p>Trace this program by hand. Remember that Store changes memory, so later lines see the new C.</p>${block(lines)}`,
        fields: [
          { label: `AC after ${op1} B`, kind: "num", answer: ac(2) }, { label: `AC after ${op2} C`, kind: "num", answer: ac(4) },
          { label: "C when it halts", kind: "num", answer: cellC(7) }, { label: "Output", kind: "num", answer: ac(6) }],
        steps: [
          `Load A: AC = ${ac(1)}.`, `${op1} B: AC = ${ac(1)} ${op1 === "Add" ? "+" : "-"} ${b} = ${ac(2)}.`,
          `Store C: C changes from ${c} to ${cellC(3)}. AC stays ${ac(3)}.`,
          `${op2} C uses the new C: AC = ${ac(3)} ${op2 === "Add" ? "+" : "-"} ${paren(cellC(3))} = ${ac(4)}.`,
          `${op3} A: AC = ${ac(4)} ${op3 === "Add" ? "+" : "-"} ${a} = ${ac(5)}. Output shows ${ac(6)}, and Halt changes nothing.`],
        draw(el) {
          el.append(table(["After", "AC", "A", "B", "C"], [["", "start", 0, a, b, c],
            ...lines.slice(0, 7).map((t, i) => [t === "Store C" ? "is-active" : "", t, ac(i + 1), a, b, cellC(i + 1)])]));
        }
      };
    }
  });

  const DIRECT = [0, 1, 2, 3, 4, 9, 11, 12, 13]; // opcodes that carry an address

  CSC.problem({
    id: "marie-decode", topic: "marie", title: "Decode and encode instruction words",
    make(r) {
      const [op, op2] = r.shuffle(DIRECT), x = r.int(0x010, 0xffe), y = r.int(0x010, 0xffe), word = (op << 12) | x;
      return {
        word, other: [NAMES[op2], y],
        html: `<p>IR holds <code>${hex(word)}</code> hex. Decode it. Then encode <code>${NAMES[op2]} ${hex(y, 3)}</code> as one hex word.</p>`,
        fields: [{ label: `Mnemonic of ${hex(word)}`, kind: "choice", answer: NAMES[op], options: DIRECT.map(i => NAMES[i]) },
          { label: `Address in ${hex(word)} (hex)`, kind: "hex", answer: hex(x, 3) }, { label: `Word for ${NAMES[op2]} ${hex(y, 3)} (hex)`, kind: "hex", answer: hex((op2 << 12) | y) }],
        steps: [`One hex digit is 4 bits, so the first digit is the whole opcode: ${hex(op, 1)}.`, `Opcode ${hex(op, 1)} is ${NAMES[op]}.`,
          `The other three digits are the 12-bit address: ${hex(x, 3)}.`, `To encode, put the opcode of ${NAMES[op2]}, which is ${hex(op2, 1)}, in front of ${hex(y, 3)}: ${hex((op2 << 12) | y)}.`],
        draw(el) {
          for (const [w, name] of [[word, NAMES[op]], [(op2 << 12) | y, NAMES[op2]]]) {
            el.append(h("div", { class: "marie-word" }, h("strong", {}, hex(w)), h("div", { class: "cells" }, [...hex(w)].map((d, i) =>
              h("div", { class: "cell " + (i ? "is-read" : "is-active") }, h("div", {}, d), h("div", {}, parseInt(d, 16).toString(2).padStart(4, "0")), h("div", { class: "marie-small" }, i ? "address" : name))))));
          }
        }
      };
    }
  });

  CSC.problem({
    id: "marie-indirect", topic: "marie", title: "Load against LoadI",
    make(r) {
      const x = r.int(0x10, 0x2f) * 16, p = r.int(0x30, 0x4f) * 16 + r.int(0, 15), v = r.int(-40, 99), a = r.int(1, 30);
      return {
        cells: { x, p, v, a },
        html: `<p>M[${hex(x, 3)}] holds <code>${hex(p)}</code> hex. M[${hex(p, 3)}] holds the decimal number <code>${v}</code>. Work out AC for each instruction. They run separately.</p>`,
        fields: [{ label: `AC after Load ${hex(x, 3)} (hex)`, kind: "hex", answer: hex(p, 3) }, { label: `AC after LoadI ${hex(x, 3)} (decimal)`, kind: "num", answer: v },
          { label: `AC starts at ${a}. AC after AddI ${hex(x, 3)} (decimal)`, kind: "num", answer: a + v }],
        steps: [`Load ${hex(x, 3)} is direct. One read: AC gets the word in ${hex(x, 3)}, which is ${hex(p)} hex.`,
          `LoadI ${hex(x, 3)} is indirect. Read ${hex(x, 3)} to get the address ${hex(p, 3)}, then read ${hex(p, 3)} to get ${v}.`,
          `AddI ${hex(x, 3)} follows the same pointer and adds: ${a} + ${paren(v)} = ${a + v}.`],
        draw(el) {
          el.append(memoryPicture([[`address ${hex(x, 3)}`, hex(p), "read", "read 1"], [`address ${hex(p, 3)}`, String(v), "read", "read 2"]],
            [["AC after Load", hex(p), "write"], ["AC after LoadI", String(v), "write"], ["AC after AddI", String(a + v), "write"]], [0, 1]));
        }
      };
    }
  });

  CSC.problem({
    id: "marie-skip", topic: "marie", title: "Does Skipcond skip?",
    make(r) {
      const cond = r.pick([0, 0x400, 0x800]), v = r.pick([0, 0, -r.int(1, 20), r.int(1, 20)]), pc = r.int(0x100, 0x1f0);
      const yes = cond === 0 ? v < 0 : cond === 0x400 ? v === 0 : v > 0, rule = { 0: "AC &lt; 0", 1024: "AC = 0", 2048: "AC &gt; 0" }[cond];
      return {
        given: { cond, v, pc },
        html: `<p>AC holds <code>${v}</code>. The machine runs the instruction at address ${hex(pc, 3)}:</p>${block([`${hex(pc, 3)}  Skipcond ${hex(cond, 3)}`, `${hex(pc + 1, 3)}  Jump Again`, `${hex(pc + 2, 3)}  Halt`])}`,
        fields: [{ label: "Which instruction runs next?", kind: "choice", answer: yes ? "Halt" : "Jump Again", options: ["Jump Again", "Halt"] },
          { label: "PC after Skipcond (hex)", kind: "hex", answer: hex(pc + (yes ? 2 : 1), 3) }],
        steps: [`Skipcond ${hex(cond, 3)} tests ${rule}.`, `AC is ${v}, so the test is ${yes ? "true" : "false"}.`,
          `The fetch already moved PC to ${hex(pc + 1, 3)}.`, yes ? `True means one extra step: PC = ${hex(pc + 2, 3)}. Jump Again is skipped and Halt runs.` : `False means no extra step: PC stays ${hex(pc + 1, 3)} and Jump Again runs.`],
        draw(el) {
          const zones = [[0, 4, 104, "000: AC < 0"], [0x400, 118, 104, "400: AC = 0"], [0x800, 232, 104, "800: AC > 0"]];
          const dot = v < 0 ? 56 : v > 0 ? 284 : 170;
          el.append(s("svg", { viewBox: "0 0 340 122", class: "marie-pic", role: "img", "aria-label": `AC ${v} against condition ${hex(cond, 3)}` },
            zones.flatMap(([c, x, w, t]) => [s("rect", { x, y: 8, width: w, height: 40, fill: c === cond ? "var(--key)" : "var(--paper)", stroke: "var(--rule)", "stroke-width": c === cond ? 3 : 1.5 }), s("text", { x: x + w / 2, y: 33, "text-anchor": "middle" }, t)]),
            s("line", { x1: 4, y1: 74, x2: 336, y2: 74, stroke: "var(--rule)", "stroke-width": 2 }), s("circle", { cx: dot, cy: 74, r: 8, fill: "var(--ink)" }),
            s("text", { x: 170, y: 106, "text-anchor": "middle" }, `AC = ${v}: ${yes ? "inside the test, skip" : "outside the test, no skip"}`)));
        }
      };
    }
  });
})();
