/* Assembly labs: instruction tracer with predictions, addressing-mode explorer, practice generators. */
{
  const { h, s, esc } = CSC;
  const BITS = { BYTE: 8, WORD: 16, DWORD: 32 };
  const REG = { EAX: ["EAX", 32], AX: ["EAX", 16], AL: ["EAX", 8], EBX: ["EBX", 32], BX: ["EBX", 16], BL: ["EBX", 8], ESI: ["ESI", 32] };
  const BASE = 0x1000;

  const low = (v, bits) => bits === 32 ? v >>> 0 : v & (2 ** bits - 1);
  const signed = (v, bits) => (v << (32 - bits)) >> (32 - bits);
  const hex = (v, digits = 1) => (v >>> 0).toString(16).toUpperCase().padStart(digits, "0") + "h";
  const dec = v => v.toLocaleString("en-US").replace("-", "\u2212");
  const both = (v, bits) => `${dec(signed(v, bits))} (${hex(v)})`;

  /* "12", "-14", "10000h", "0x1F" to a number, anything else to NaN. */
  function number(text) {
    const t = String(text).trim().replace(/[, ]/g, "").replace(/\u2212/g, "-");
    const m = /^(-?)(?:0x([0-9a-f]+)|([0-9a-f]+)h)$/i.exec(t);
    if (m) return (m[1] ? -1 : 1) * parseInt(m[2] || m[3], 16);
    return /^-?\d+$/.test(t) ? Number(t) : NaN;
  }

  const CALC = { mov: (a, b) => b, add: (a, b) => a + b, sub: (a, b) => a - b, inc: a => a + 1, dec: a => a - 1, neg: a => -a };

  /* Runs MASM-style lines. Returns the start state and one record per instruction.
     shortcut: memory is a list of whole elements, extend to bytes if a program ever reads part of one. */
  function run({ data = [], code }) {
    let at = BASE;
    const mem = data.flatMap(([name, type, values]) => values.map((value, i) => {
      const size = BITS[type] / 8, cell = { addr: at, name: i ? `${name} + ${i * size}` : name, type, bits: BITS[type], value };
      at += size;
      return cell;
    }));
    const regs = { EAX: 0, EBX: 0, ESI: 0 };
    const place = text => {
      const t = text.trim(), r = REG[t.toUpperCase()];
      if (r) return { reg: r[0], bits: r[1], label: t.toUpperCase() };
      if (t[0] === "[") {
        const via = t.slice(1, -1).toUpperCase(), cell = mem.find(c => c.addr === regs[via]);
        return { cell, bits: cell.bits, via, label: "memory at " + hex(cell.addr) };
      }
      if (/^offset /i.test(t)) return { imm: mem.find(c => c.name === t.slice(7).trim()).addr, bits: 32, offset: true };
      const cell = mem.find(c => c.name === t);
      return cell ? { cell, bits: cell.bits, label: t } : { imm: number(t), bits: 32 };
    };
    const get = p => p.reg ? low(regs[p.reg], p.bits) : p.cell ? p.cell.value : p.imm;
    const snap = extra => ({ ...extra, regs: { ...regs }, mem: mem.map(c => ({ ...c })) });
    const start = snap();
    const steps = code.map(line => {
      const [, op, rest] = /^(\w+)\s+(.+)$/.exec(line);
      const [dst, src] = rest.split(",").map(place);
      const a = get(dst), b = src && get(src), value = low(CALC[op](a, b), dst.bits);
      if (dst.reg) regs[dst.reg] = dst.bits === 32 ? value : (regs[dst.reg] - low(regs[dst.reg], dst.bits) + value);
      else dst.cell.value = value;
      return snap({ line, op, a, b, value, bits: dst.bits, reg: dst.reg, label: dst.label, via: src?.via, offset: src?.offset,
        read: src?.cell?.addr ?? (dst.cell && op !== "mov" ? dst.cell.addr : null), write: dst.cell ? dst.cell.addr : null });
    });
    return { start, steps };
  }

  const PROGRAMS = [
    { name: "MOV with three data sizes", data: [["count", "BYTE", [100]], ["wVal", "WORD", [2]], ["dVal", "DWORD", [5]]],
      code: ["mov bl, count", "mov ax, wVal", "mov count, al", "mov eax, dVal"] },
    { name: "AL inside AX inside EAX", ask: "EAX", code: ["mov eax, 12345678h", "mov al, 0FFh", "add al, 1", "mov ax, 1", "mov eax, 5"] },
    { name: "Arithmetic on EAX", code: ["mov eax, 12", "add eax, 5", "sub eax, 3", "inc eax", "dec eax", "neg eax", "add eax, 20"] },
    { name: "Add three array elements through ESI", data: [["array", "DWORD", [0x10000, 0x20000, 0x30000]]],
      code: ["mov esi, OFFSET array", "mov eax, [esi]", "add esi, 4", "add eax, [esi]", "add esi, 4", "add eax, [esi]"] },
    { name: "Copy memory to memory through EAX", data: [["var1", "DWORD", [7]], ["var2", "DWORD", [30]]],
      code: ["mov eax, var2", "mov var1, eax", "inc var1", "neg eax", "add eax, var1"] }
  ];

  /* What the student predicts at a step: the destination, or the whole register if the program asks for it. */
  const target = (p, st) => p.ask ? { label: p.ask, bits: 32, value: st.regs[p.ask] } : { label: st.label, bits: st.bits, value: st.value };

  function explain(st) {
    const v = x => both(x, st.bits), to = `<b>${esc(st.label)}</b>`;
    const part = st.reg && st.bits < 32 ? ` Only the low ${st.bits} bits of ${st.reg} change. The bits above them stay.` : "";
    const from = st.via ? ` ${st.via} holds ${hex(st.read)}, so the source is the value stored at that address.` : "";
    if (st.op === "mov") return (st.offset ? `OFFSET gives the address of the array, not its content. ${to} becomes ${hex(st.value)}.` : `MOV copies ${v(st.b)} into ${to}. The source keeps its value.`) + from + part;
    const sum = { add: `${v(st.a)} + ${v(st.b)}`, sub: `${v(st.a)} \u2212 ${v(st.b)}`, inc: `${v(st.a)} + 1`, dec: `${v(st.a)} \u2212 1`, neg: `the negation of ${v(st.a)}` }[st.op];
    const wrap = st.op === "add" && st.bits < 32 && st.a + st.b >= 2 ** st.bits ? ` The sum does not fit in ${st.bits} bits, so ${st.label} wraps around.` : "";
    return `${to} becomes ${sum} = <b>${v(st.value)}</b>.${wrap}${from}${part}`;
  }

  /* One register drawn as its four bytes. wrote: how many low bits this step changed. */
  function bytes(name, value, wrote) {
    const parts = hex(value, 8).slice(0, 8).match(/../g), names = ["", "", ...({ EAX: ["AH", "AL"], EBX: ["BH", "BL"] }[name] || ["", ""])];
    return h("div", { class: "asm-reg" },
      h("b", {}, name), h("span", { class: "asm-dec" }, (name === "ESI" ? hex(value) : dec(signed(value, 32))) + (wrote ? ", changed" : "")),
      h("div", { class: "asm-bytes" }, parts.map((p, i) => h("span", { class: "cell" + (wrote && (4 - i) * 8 <= wrote ? " is-write" : "") }, p, names[i] && h("small", {}, names[i])))));
  }

  function memory(mem, st) {
    return h("div", { class: "scroll" }, h("table", {},
      h("tr", {}, ["Address", "Name", "Type", "Value"].map(t => h("th", {}, t))),
      mem.map(c => {
        const tag = st?.write === c.addr ? "written" : st?.read === c.addr ? "read" : "";
        return h("tr", { class: tag && (tag === "read" ? "is-read" : "is-write") }, h("td", {}, h("code", {}, hex(c.addr))), h("td", {}, h("code", {}, c.name)), h("td", {}, c.type), h("td", {}, h("code", {}, both(c.value, c.bits)), tag && h("b", {}, " " + tag)));
      })));
  }

  CSC.lab({
    id: "asm-trace", topic: "asm", title: "Predict, then step: an x86 tracer",
    blurb: "Pick a program. Before each instruction runs, type what the destination will hold. Hex needs an h at the end, such as 1000h.",
    mount(el) {
      const box = h("div", { class: "asm-player" });
      const pick = h("select", { onchange: () => load(PROGRAMS[pick.value]) }, PROGRAMS.map((p, i) => h("option", { value: i }, p.name)));
      el.append(h("label", { class: "field" }, "Program", pick), box);

      function load(p) {
        const { start, steps } = run(p), guess = {};
        const nextBtn = () => box.querySelector(".bar .primary");
        const player = CSC.stepper(box, {
          label: "View", speed: 1800,
          frames: steps.flatMap((st, i) => [{ st, i, ask: true }, { st, i }]),
          draw(stage, { st, i, ask }) {
            const now = ask ? (i ? steps[i - 1] : start) : st, t = target(p, st);
            stage.append(h("div", { class: "cols" },
              h("ol", { class: "asm-code" }, p.code.map((line, n) => h("li", { class: n === i ? "is-active" : n > i ? "is-dim" : "", "aria-current": n === i && "step" }, h("code", {}, line), n === i && h("b", {}, ask ? " runs next" : " done")))),
              h("div", { class: "asm-side" }, Object.keys(now.regs).map(r => bytes(r, now.regs[r], !ask && st.reg === r && st.bits)))));
            if (now.mem.length) stage.append(memory(now.mem, ask ? null : st));
            if (!ask) return;
            const input = h("input", { type: "text", autocomplete: "off", value: guess[i]?.text || "" });
            const warn = h("span", { role: "status" });
            stage.append(h("form", { class: "ans", onsubmit: e => {
              e.preventDefault();
              const n = number(input.value);
              if (Number.isNaN(n)) { warn.textContent = "Type a whole number, such as 17, -14 or 1000h."; return; }
              guess[i] = { text: input.value.trim(), ok: low(n, t.bits) === t.value };
              player.go(2 * i + 1);
              nextBtn().focus();
            } }, h("label", { class: "field" }, `${t.label} after this instruction`, input), h("button", { class: "btn" }, "Check my prediction"), warn));
            if (document.activeElement === nextBtn() && matchMedia("(pointer: fine)").matches) setTimeout(() => input.focus());
          },
          caption({ st, i, ask }) {
            const t = target(p, st);
            if (ask) return `Next: <code>${esc(st.line)}</code>. Type your prediction for <b>${esc(t.label)}</b>, or press Next step to see it.`;
            const g = guess[i], all = Object.values(guess);
            const mark = !g ? "" : g.ok ? "<b>Correct.</b> " : `<b>Not this time.</b> You typed ${esc(g.text)}. ${esc(t.label)} is ${both(t.value, t.bits)}. `;
            return mark + explain(st) + (all.length ? ` Predictions right: ${all.filter(x => x.ok).length} of ${all.length}.` : "");
          }
        });
      }
      load(PROGRAMS[0]);
    }
  });

  /* Addressing modes. world: { imm, ebx, mem: [[address, label, value]] }, the first cell is var1. */
  const MODES = {
    "Register": { src: () => "ebx", say: w => `The source is EBX itself. The CPU copies what the register holds, ${hex(w.ebx)}, and does not read data memory.` },
    "Immediate": { src: w => hex(w.imm).replace(/^(?=[A-F])/, "0"), say: w => `The value ${hex(w.imm)} is stored inside the instruction. No register and no data memory is needed to find it.` },
    "Direct memory": { src: () => "var1", say: w => `The label var1 stands for the address ${hex(w.mem[0][0])}. The CPU reads that cell and gets ${hex(w.mem[0][2])}.` },
    "Register indirect": { src: () => "[ebx]", say: w => `The brackets mean: use EBX as an address. EBX holds ${hex(w.ebx)}, so the CPU reads that cell and gets ${hex(operand("Register indirect", w).value)}.` }
  };
  function operand(mode, w) {
    if (mode === "Register") return { value: w.ebx, reads: 0 };
    if (mode === "Immediate") return { value: w.imm, reads: 0 };
    const addr = mode === "Direct memory" ? w.mem[0][0] : w.ebx;
    return { value: w.mem.find(m => m[0] === addr)[2], reads: 1, addr };
  }

  /* Three places an operand can come from. The path is numbered so colour is not the only cue. */
  function picture(mode, w, show) {
    const { value, addr } = operand(mode, w);
    let n = 0;
    const step = on => show && on ? h("b", { class: "asm-hop" }, ++n) : null;
    const hit = (on, cls) => show && on ? " " + cls : "";
    const indirect = mode === "Register indirect";
    return h("div", { class: "asm-places" },
      h("div", {}, h("h4", {}, "Inside the instruction"), h("div", { class: "cell" + hit(mode === "Immediate", "is-read") }, step(true), `mov eax, ${MODES[mode].src(w)}`)),
      h("div", {}, h("h4", {}, "Register"), h("div", { class: "cell" + hit(mode === "Register" || indirect, indirect ? "is-active" : "is-read") }, step(mode === "Register" || indirect), `EBX = ${hex(w.ebx)}`)),
      h("div", {}, h("h4", {}, "Data memory"), w.mem.map(([a, label, v]) => h("div", { class: "cell" + hit(a === addr, "is-read") }, step(a === addr), `${hex(a)}${label ? " " + label : ""}: ${hex(v)}`))),
      h("div", {}, h("h4", {}, "Result"), h("div", { class: "cell" + hit(true, "is-write") }, step(true), "EAX = " + (show ? hex(value) : "?"))));
  }

  CSC.lab({
    id: "asm-modes", topic: "asm", title: "Where does the operand come from?",
    blurb: "Pick a mode, change the numbers, and predict what lands in EAX. The numbered path shows each place the CPU visits.",
    mount(el) {
      const w = { imm: 5, ebx: 0x1004, mem: [[0x1000, "var1", 0x25], [0x1004, "", 0x40], [0x1008, "", 0x75]] };
      const typed = text => number(text.replace(/^0x|h$/gi, "") + "h"); // every value in this lab is hexadecimal
      let mode = "Direct memory", tried = null;
      const buttons = Object.keys(MODES).map(m => h("button", { type: "button", class: "btn", onclick: () => { mode = m; fresh(); } }, m));
      const view = h("div", { class: "stage" }), say = h("p", { class: "caption", "aria-live": "polite" });
      const imm = h("select", { onchange: () => { w.imm = +imm.value; fresh(); } }, [0x5, 0x1f, 0x80].map(v => h("option", { value: v }, hex(v))));
      const ebx = h("select", { onchange: () => { w.ebx = +ebx.value; fresh(); } }, w.mem.map(([a]) => h("option", { value: a, selected: a === w.ebx }, hex(a))));
      const guess = h("input", { type: "text", autocomplete: "off" });
      function fresh() { tried = null; guess.value = ""; draw(); }
      function draw() {
        const { value, reads } = operand(mode, w);
        buttons.forEach(b => b.setAttribute("aria-pressed", b.textContent === mode));
        view.replaceChildren(picture(mode, w, tried != null));
        say.innerHTML = tried == null
          ? `The instruction is <code>mov eax, ${esc(MODES[mode].src(w))}</code>. What will EAX hold? Memory values and addresses are hexadecimal.`
          : (tried === "" ? "" : typed(tried) === value ? "<b>Correct.</b> " : `<b>Not this time.</b> You typed ${esc(tried)}. `) + MODES[mode].say(w) + ` Data memory reads: <b>${reads}</b>.`;
      }
      const reveal = text => {
        if (text && Number.isNaN(typed(text))) { say.textContent = "Type a value such as 40h."; return; }
        tried = text; draw();
      };
      el.append(h("div", { class: "row", role: "group", "aria-label": "Addressing mode" }, buttons),
        h("div", { class: "row" }, h("label", { class: "field" }, "EBX holds", ebx), h("label", { class: "field" }, "Constant in the instruction", imm)),
        view,
        h("form", { class: "ans", onsubmit: e => { e.preventDefault(); reveal(guess.value.trim()); } }, h("label", { class: "field" }, "EAX afterward", guess), h("button", { class: "btn primary" }, "Check"), h("button", { type: "button", class: "btn", onclick: () => reveal("") }, "Show the path")),
        say);
      draw();
    }
  });

  CSC.problem({
    id: "asm-arith", topic: "asm", title: "Trace arithmetic on EAX",
    make(r) {
      const first = r.int(10, 40);
      const code = [`mov eax, ${first}`, ...r.shuffle([`add eax, ${r.int(3, 19)}`, `sub eax, ${r.int(3, 19)}`, r.pick(["inc eax", "dec eax"]), "neg eax"])];
      const { steps } = run({ code }), value = st => signed(st.value, 32);
      return {
        html: `<p>The first line puts ${first} in EAX. What signed decimal value is in EAX after each of the other lines?</p><pre>${code.join("\n")}</pre>`,
        fields: steps.slice(1).map((st, i) => ({ label: `Line ${i + 2}: ${st.line}`, kind: "num", answer: value(st) })),
        steps: steps.map(st => `<code>${st.line}</code>: ${explain(st)}`),
        draw(el) {
          const all = [0, ...steps.map(value)], lo = Math.min(...all), hi = Math.max(...all);
          const x = v => 190 + 370 * (v - lo) / (hi - lo), y = i => 34 + 38 * i, end = y(steps.length - 1) + 22;
          el.append(h("p", {}, "Each row is one instruction. The dot is EAX. NEG throws the dot to the other side of zero."),
            s("svg", { class: "asm-wide", viewBox: `0 0 620 ${end + 8}`, width: 620, height: end + 8, role: "img", "aria-label": "EAX after each line: " + steps.map(value).join(", ") },
              s("line", { x1: x(0), x2: x(0), y1: 18, y2: end, stroke: "var(--rule)", "stroke-dasharray": "4 4" }), s("text", { x: x(0), y: 13, "text-anchor": "middle" }, "0"),
              s("polyline", { points: steps.map((st, i) => `${x(value(st))},${y(i)}`).join(" "), fill: "none", stroke: "var(--soft)", "stroke-width": 2 }),
              steps.map((st, i) => [s("text", { x: 0, y: y(i) + 5 }, `${i + 1}. ${st.line}`), s("circle", { cx: x(value(st)), cy: y(i), r: 7, fill: "var(--ink)" }), s("text", { x: x(value(st)) + 13, y: y(i) + 5 }, dec(value(st)))]).flat()));
        }
      };
    }
  });

  const nth = k => k + (["th", "st", "nd", "rd"][k] || "th");
  CSC.problem({
    id: "asm-element", topic: "asm", title: "Find the address of an array element",
    make(r) {
      const type = r.pick(Object.keys(BITS)), size = BITS[type] / 8, base = r.int(0x10, 0x4f) * 0x100 + r.pick([0, 0x10, 0x20]), k = r.int(3, 8);
      const gap = (k - 1) * size, addr = base + gap;
      return {
        html: `<p>An array of <b>${type}</b> values starts at address <code>${hex(base)}</code>. Where is its <b>${nth(k)} element</b>? The first element is element 1.</p>`,
        fields: [{ label: "Bytes to add to ESI per element", kind: "num", answer: size }, { label: "Bytes from the base (decimal)", kind: "num", answer: gap }, { label: "Address (hex)", kind: "hex", answer: hex(addr) }],
        steps: [`A ${type} is ${BITS[type]} bits, which is ${size} byte${size > 1 ? "s" : ""}. ESI moves by ${size} for each element.`,
          `Element ${k} has ${k - 1} elements before it: (${k} \u2212 1) \u00d7 ${size} = ${gap} bytes.`,
          `${gap} in hexadecimal is ${hex(gap)}. ${hex(base)} + ${hex(gap)} = <b>${hex(addr)}</b>.`],
        draw(el) {
          el.append(h("p", {}, "Blue cells are skipped. The yellow cell is the answer."), h("div", { class: "cells" }, Array.from({ length: 8 }, (_, i) =>
            h("div", { class: "cell asm-el" + (i < k - 1 ? " is-read" : i === k - 1 ? " is-write" : " is-dim") }, h("small", {}, `element ${i + 1}`), hex(base + i * size), h("small", {}, `base + ${i * size}`)))));
        }
      };
    }
  });

  CSC.problem({
    id: "asm-mode", topic: "asm", title: "Name the addressing mode of the source",
    make(r) {
      const mode = r.pick(Object.keys(MODES)), base = r.int(0x10, 0x4f) * 0x100, vals = r.shuffle([0x12, 0x25, 0x38, 0x40, 0x5a, 0x63, 0x77]);
      const w = { imm: vals[3], ebx: base + 4 * r.int(1, 2), mem: [0, 1, 2].map(i => [base + 4 * i, i ? "" : "var1", vals[i]]) };
      const { value, reads } = operand(mode, w);
      return {
        html: `<p>EBX holds <code>${hex(w.ebx)}</code>. Data memory holds these DWORD values, all in hexadecimal:</p><pre>${w.mem.map(([a, l, v]) => `${hex(a)}  ${l.padEnd(4)}  ${hex(v)}`).join("\n")}</pre><p>The CPU runs <code>mov eax, ${MODES[mode].src(w)}</code>.</p>`,
        fields: [{ label: "Mode of the source operand", kind: "choice", options: Object.keys(MODES), answer: mode }, { label: "Data memory reads", kind: "num", answer: reads }, { label: "EAX afterward (hex)", kind: "hex", answer: hex(value) }],
        steps: ["Look only at the source, the operand after the comma. A constant is immediate, a bare register is register, a label is direct memory, and a register in brackets is register indirect.", `The source here is <code>${MODES[mode].src(w)}</code>, so the mode is <b>${mode}</b>.`, MODES[mode].say(w) + ` EAX = <b>${hex(value)}</b>.`],
        draw(el) { el.append(picture(mode, w, true)); }
      };
    }
  });

  CSC.logic.asm = { run, number, signed, operand, PROGRAMS, target };
}
