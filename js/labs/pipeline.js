{
  const { h } = CSC;
  const STAGES = ["IF", "ID", "EX", "MEM", "WB"];

  /* "ADD R1, R2, R3" | "LW R1, 0(R2)" | "SW R1, 0(R2)" | "BEQ R1, R2, L" -> { text, op, d, s } */
  function parse(text) {
    return text.split("\n").map((raw, i) => ({ raw: raw.split(";")[0].trim(), line: i + 1 })).filter(x => x.raw).map(({ raw, line }) => {
      const op = raw.split(/\s+/)[0].toUpperCase();
      const regs = (raw.slice(op.length).match(/\bR\d+\b/gi) || []).map(r => r.toUpperCase());
      const need = { LW: 2, SW: 2, BEQ: 2, BNE: 2 }[op] ?? 3;
      if (!/^(ADD|SUB|AND|OR|MUL|LW|SW|BEQ|BNE)$/.test(op)) throw new Error(`Line ${line}: "${op}" is not one of ADD, SUB, AND, OR, MUL, LW, SW, BEQ, BNE.`);
      if (regs.length !== need) throw new Error(`Line ${line}: ${op} needs ${need} registers, for example ${{ LW: "LW R1, 0(R2)", SW: "SW R1, 0(R2)", BEQ: "BEQ R1, R2, L", BNE: "BNE R1, R2, L" }[op] || op + " R1, R2, R3"}.`);
      const store = op === "SW" || op[0] === "B";
      return { text: raw, op, d: store ? null : regs[0], s: store ? regs : regs.slice(1) };
    });
  }

  /* Schedules an in-order five-stage pipeline. Returns start cycle of IF, ID (when it succeeds), and the reason for each wait. */
  function schedule(ins, { forward = false, onePort = false, branchIn = "EX" } = {}) {
    const out = [], memBusy = new Set();
    ins.forEach((x, i) => {
      const prev = out[i - 1], why = [];
      let IF = prev ? prev.enter : 1;
      if (prev && ins[i - 1].op[0] === "B") {
        const t = prev.ID + (branchIn === "ID" ? 1 : 2);
        if (t > IF) { why.push({ type: "control", n: t - IF, text: `the next address is unknown until the branch is resolved in ${branchIn}` }); IF = t; }
      }
      if (onePort) {
        const t0 = IF;
        while (memBusy.has(IF)) IF++;
        if (IF > t0) why.push({ type: "structural", n: IF - t0, text: "a load or store is using the only memory port" });
      }
      const enter = prev ? Math.max(IF + 1, prev.ID + 1) : IF + 1;
      let ID = enter, blame = null;
      for (let j = i - 1; j >= 0; j--) {
        if (!ins[j].d || !x.s.includes(ins[j].d)) continue;
        if (x.s.some(r => r === ins[j].d && ins.slice(j + 1, i).some(k => k.d === r)) ) continue; // a newer write to the same register hides this one
        const ready = forward ? (ins[j].op === "LW" ? out[j].ID + 2 : out[j].ID + 1) : out[j].ID + 3;
        if (ready > ID) { ID = ready; blame = ins[j]; }
      }
      if (blame) why.push({ type: "data", n: ID - enter, text: `${blame.d} is written by "${blame.text}" and is not ready yet (RAW)` });
      if (/^[LS]W$/.test(x.op)) memBusy.add(ID + 2);
      out.push({ IF, enter, ID, EX: ID + 1, MEM: ID + 2, WB: ID + 3, why });
    });
    return { rows: out, cycles: out.length ? out[out.length - 1].WB : 0, stalls: out.length ? out[out.length - 1].WB - (4 + out.length) : 0 };
  }
  const stageAt = (r, c) => c === r.IF ? "IF" : c > r.IF && c < r.ID ? "stall" : c === r.ID ? "ID" : c === r.EX ? "EX" : c === r.MEM ? "MEM" : c === r.WB ? "WB" : "";

  /* All register relations between two instructions, earlier first. */
  function relation(a, b) {
    const out = [];
    if (a.d && b.s.includes(a.d)) out.push("RAW");
    if (b.d && a.s.includes(b.d)) out.push("WAR");
    if (a.d && a.d === b.d) out.push("WAW");
    return out;
  }
  CSC.logic.pipeline = { parse, schedule, relation, stageAt };

  function grid(ins, plan, upto = Infinity) {
    const cols = Array.from({ length: plan.cycles }, (_, i) => i + 1);
    return h("table", { class: "pipeline-grid" }, h("thead", {}, h("tr", {}, h("th", {}, "Instruction"), cols.map(c => h("th", { class: c === upto ? "is-active" : "" }, String(c))))),
      h("tbody", {}, ins.map((x, i) => h("tr", {}, h("td", {}, h("code", {}, x.text)), cols.map(c => {
        const st = c <= upto ? stageAt(plan.rows[i], c) : "";
        return h("td", { class: st ? "pipeline-" + st.toLowerCase() + (c === upto ? " pipeline-now" : "") : "" }, st === "stall" ? "wait" : st);
      })))));
  }
  const DO = { IF: "is fetched", ID: "is decoded and reads its registers", EX: "uses the ALU", MEM: "is in the memory stage", WB: "writes its result", stall: "waits" };

  CSC.lab({
    id: "pipe-diagram", topic: "pipeline", title: "Pipeline diagram builder",
    blurb: "Write a few instructions, guess the total number of cycles, then watch each clock tick and see why an instruction waits.",
    mount(el) {
      const samples = {
        "RAW pair (problem set item 31)": "ADD R1, R2, R3\nSUB R4, R1, R5",
        "Load, then use at once": "LW R1, 0(R2)\nADD R3, R1, R4\nSUB R5, R6, R7",
        "No dependence": "ADD R1, R2, R3\nSUB R4, R5, R6\nAND R7, R8, R9\nOR R10, R11, R12",
        "Branch": "ADD R1, R2, R3\nBEQ R4, R5, L\nSUB R6, R7, R8",
        "One memory port": "LW R1, 0(R2)\nADD R3, R4, R5\nSUB R6, R7, R8\nAND R9, R10, R11"
      };
      const src = h("textarea", { rows: 5, id: "pipe-src", spellcheck: "false" });
      const pick = h("select", { id: "pipe-pick", onchange: () => { src.value = samples[pick.value]; port.checked = pick.value === "One memory port"; reset(); } }, Object.keys(samples).map(k => h("option", {}, k)));
      const tick = (id, text) => { const i = h("input", { type: "checkbox", id, onchange: () => reset() }); return [i, h("label", { for: id, class: "row", style: "min-height:40px" }, i, text)]; };
      const [fwd, fwdL] = tick("pipe-fwd", "Forwarding on");
      const [port, portL] = tick("pipe-port", "Only one memory port");
      const br = h("select", { id: "pipe-br", onchange: () => reset() }, h("option", { value: "EX" }, "EX (2 bubbles)"), h("option", { value: "ID" }, "ID (1 bubble)"));
      const guess = h("input", { type: "text", inputmode: "numeric", id: "pipe-guess", style: "width:110px" });
      const out = h("div", {});
      const reset = () => out.replaceChildren(h("p", { class: "soft" }, "Type your guess, then run it."));
      const run = () => {
        let ins;
        try { ins = parse(src.value); if (!ins.length) throw new Error("Write at least one instruction."); if (ins.length > 8) throw new Error("Use 8 instructions or fewer, so the diagram stays readable."); }
        catch (e) { out.replaceChildren(h("div", { class: "note trap", role: "alert" }, e.message)); return; }
        const plan = schedule(ins, { forward: fwd.checked, onePort: port.checked, branchIn: br.value });
        const mine = parseInt(guess.value, 10), box = h("div", {});
        const verdict = Number.isNaN(mine) ? `It takes ${plan.cycles} cycles.` : mine === plan.cycles ? `Your guess of ${mine} is correct.` : `You guessed ${mine}. It takes ${plan.cycles}.`;
        const reasons = plan.rows.flatMap((r, i) => r.why.map(w => h("li", {}, h("b", {}, `${w.type[0].toUpperCase() + w.type.slice(1)} hazard, ${w.n} ${w.n === 1 ? "cycle" : "cycles"}. `), `"${ins[i].text}" waits because ${w.text}.`)));
        const result = h("div", { class: "note must", hidden: true }, h("p", {}, h("b", {}, verdict + " "), `Without stalls it would be 5 + ${ins.length - 1} = ${ins.length + 4}. Stalls added: ${plan.stalls}.`), reasons.length ? h("ul", {}, reasons) : h("p", {}, "No instruction had to wait."));
        out.replaceChildren(box, result);
        CSC.stepper(box, {
          frames: Array.from({ length: plan.cycles }, (_, i) => i + 1), label: "Cycle", speed: 900,
          draw(stage, c) { stage.append(h("div", { class: "scroll" }, grid(ins, plan, c))); result.hidden = c < plan.cycles; },
          caption(c) {
            return ins.map((x, i) => [x, stageAt(plan.rows[i], c), plan.rows[i]]).filter(a => a[1]).map(([x, st]) => `<code>${CSC.esc(x.text)}</code> ${DO[st]}`).join(". ") + ".";
          }
        });
      };
      src.value = samples[Object.keys(samples)[0]];
      el.append(h("div", { class: "cols" },
        h("div", { style: "display:grid;gap:10px;align-content:start" }, h("label", { class: "field", for: "pipe-pick" }, "Example", pick), h("label", { class: "field", for: "pipe-src" }, "Instructions (you can edit)", src)),
        h("div", { style: "display:grid;gap:6px;align-content:start" }, fwdL, portL, h("label", { class: "field", for: "pipe-br" }, "Branch is resolved in", br), h("label", { class: "field", for: "pipe-guess" }, "Your guess: total cycles", guess), h("div", { class: "bar" }, h("button", { type: "button", class: "btn primary", onclick: run }, "Run")))),
        out);
      src.addEventListener("input", reset);
      run();
    }
  });

  CSC.lab({
    id: "pipe-speed", topic: "pipeline", title: "One at a time against pipelined",
    blurb: "Change the number of stages and instructions. Watch the speedup climb toward the number of stages but never reach it.",
    mount(el) {
      const k = h("input", { type: "range", id: "ps-k", min: 2, max: 8, value: 5 }), n = h("input", { type: "range", id: "ps-n", min: 1, max: 40, value: 10 });
      const kl = h("span", {}), nl = h("span", {}), out = h("div", { class: "stage", "aria-live": "polite" });
      const draw = () => {
        const K = +k.value, N = +n.value, a = N * K, b = K + N - 1;
        kl.textContent = `Stages: ${K}`; nl.textContent = `Instructions: ${N}`;
        const bar = (name, v, cls) => h("div", { style: "margin:10px 0" }, h("b", {}, `${name}: ${v} cycles`), h("div", { class: "meter", style: "height:26px" }, h("i", { class: cls, style: `width:${100 * v / a}%` })));
        out.replaceChildren(bar("One at a time", a, "is-read"), bar("Pipelined", b, ""),
          h("div", { class: "note calc" }, h("p", {}, `${N} x ${K} = ${a} against ${K} + ${N} - 1 = ${b}`), h("p", {}, h("b", {}, `Speedup ${a} / ${b} = ${(a / b).toFixed(2)}`), `, limit ${K}`), h("p", {}, `One instruction still needs ${K} cycles in both designs.`)));
      };
      k.oninput = n.oninput = draw;
      el.append(h("div", { class: "cols" }, h("label", { class: "field", for: "ps-k" }, kl, k), h("label", { class: "field", for: "ps-n" }, nl, n)), out);
      draw();
    }
  });

  CSC.problem({
    id: "pipe-cycles", topic: "pipeline", title: "Pipelined cycles and speedup",
    make(r) {
      const k = r.int(4, 8), n = r.pick([6, 8, 10, 12, 15, 16, 20, 25, 30, 50, 100]), a = n * k, b = k + n - 1;
      return {
        html: `<p>A pipeline has <b>${k} stages</b>. A program has <b>${n} instructions</b>. There are no stalls, and each stage takes one cycle.</p>`,
        fields: [{ label: "Cycles without a pipeline", kind: "num", answer: a }, { label: "Cycles with the pipeline", kind: "num", answer: b }, { label: "Speedup (2 decimals)", kind: "num", answer: a / b, tol: .011 }],
        steps: [`Without a pipeline, every instruction uses all ${k} stages alone: ${n} x ${k} = <b>${a}</b> cycles.`, `With the pipeline, the first instruction takes ${k} cycles. Each of the other ${n - 1} finishes one cycle later: ${k} + ${n - 1} = <b>${b}</b> cycles.`, `Speedup = ${a} / ${b} = <b>${(a / b).toFixed(2)}</b>. The limit is ${k}.`],
        draw(el) {
          const m = Math.min(n, 5), ins = Array.from({ length: m }, (_, i) => i);
          el.append(h("p", {}, `The first ${m} instructions. Each row starts one cycle later.`), h("div", { class: "scroll" }, h("table", { class: "pipeline-grid" }, h("tbody", {}, ins.map(i => h("tr", {}, h("td", {}, "I" + (i + 1)), Array.from({ length: k + m - 1 }, (_, c) => h("td", { class: c >= i && c < i + k ? "pipeline-" + STAGES[(c - i) % 5].toLowerCase() : "" }, c >= i && c < i + k ? "S" + (c - i + 1) : ""))))))));
        }
      };
    }
  });

  CSC.problem({
    id: "pipe-hazard", topic: "pipeline", title: "Name the hazard",
    make(r) {
      const [a, b, c, d, e] = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).map(x => "R" + x), [o1, o2] = [r.pick(["ADD", "SUB", "AND"]), r.pick(["OR", "MUL", "SUB"])];
      const kind = r.pick(["RAW", "WAR", "WAW", "None"]);
      const pair = { RAW: [`${o1} ${a}, ${b}, ${c}`, r.pick([`${o2} ${d}, ${a}, ${e}`, `${o2} ${d}, ${e}, ${a}`])], WAR: [`${o1} ${d}, ${a}, ${b}`, `${o2} ${a}, ${c}, ${e}`], WAW: [`${o1} ${a}, ${b}, ${c}`, `${o2} ${a}, ${d}, ${e}`], None: [`${o1} ${a}, ${b}, ${c}`, `${o2} ${d}, ${b}, ${e}`] }[kind];
      const [x, y] = parse(pair.join("\n"));
      const tell = { RAW: `${a} is written first and read second. Read after write: <b>RAW</b>.`, WAR: `${a} is read first and written second. Write after read: <b>WAR</b>.`, WAW: `${a} is written by both. Write after write: <b>WAW</b>.`, None: `Only ${b} appears in both, and both only read it. Two reads never conflict: <b>None</b>.` }[kind];
      return {
        html: `<p>These two instructions run one after the other. The first register is the destination.</p><pre>${pair.join("\n")}</pre>`,
        fields: [{ label: "Data relation", kind: "choice", options: ["RAW", "WAR", "WAW", "None"], answer: kind }, { label: "Can it stall a simple in-order 5-stage pipeline?", kind: "choice", options: ["Yes", "No"], answer: kind === "RAW" ? "Yes" : "No" }],
        steps: [`Earlier instruction: writes <b>${x.d}</b>, reads ${x.s.join(" and ")}.`, `Later instruction: writes <b>${y.d}</b>, reads ${y.s.join(" and ")}.`, tell, kind === "RAW" ? "The later instruction needs the new value, so it may have to wait (or use forwarding)." : "In an in-order pipeline, reads happen in ID and writes happen later in WB, in order. So this pair never waits."],
        draw(el) {
          const regs = [...new Set([x.d, ...x.s, y.d, ...y.s])];
          el.append(h("div", { class: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, ""), regs.map(g => h("th", {}, g)))), h("tbody", {}, [[pair[0], x], [pair[1], y]].map(([t, i]) => h("tr", {}, h("td", {}, h("code", {}, t)), regs.map(g => h("td", { class: i.d === g ? "is-write" : i.s.includes(g) ? "is-read" : "" }, i.d === g ? "write" : i.s.includes(g) ? "read" : ""))))))));
        }
      };
    }
  });

  CSC.problem({
    id: "pipe-stalls", topic: "pipeline", title: "Count stalls and total cycles",
    make(r) {
      const forward = r.pick([true, false]), n = r.int(3, 4), lines = [];
      let last = null;
      for (let i = 0; i < n; i++) {
        const d = "R" + (i + 1), free = () => "R" + r.int(10, 19), s1 = last && r.int(0, 2) ? last : free();
        lines.push(r.int(0, 2) ? `${r.pick(["ADD", "SUB", "AND"])} ${d}, ${s1}, ${free()}` : `LW ${d}, 0(${s1})`);
        last = d;
      }
      const ins = parse(lines.join("\n")), plan = schedule(ins, { forward });
      return {
        html: `<p>Five-stage pipeline, forwarding <b>${forward ? "on" : "off"}</b>. A register can be written and read in the same cycle. Memory has separate instruction and data ports.</p><pre>${lines.join("\n")}</pre>`,
        fields: [{ label: "Stall cycles", kind: "num", answer: plan.stalls }, { label: "Total cycles", kind: "num", answer: plan.cycles }],
        steps: [`With no stalls, the total is 5 + (${n} - 1) = ${n + 4} cycles.`, forward ? "With forwarding, only a load followed at once by an instruction that uses its value waits, for 1 cycle." : "Without forwarding, an instruction that uses the result of the one just before it waits 2 cycles.",
          ...ins.slice(1).map((x, i) => { const w = plan.rows[i + 1].why[0]; return `<code>${x.text}</code>: ` + (w ? `needs ${ins[i].d} from the line above. It waits ${w.n} ${w.n === 1 ? "cycle" : "cycles"}.` : x.s.includes(ins[i].d) ? `needs ${ins[i].d}, but forwarding delivers it in time. No wait.` : "does not use the result of the line above. No wait."); }),
          `Total stalls: <b>${plan.stalls}</b>. Total cycles: ${n + 4} + ${plan.stalls} = <b>${plan.cycles}</b>.`],
        draw(el) { el.append(h("div", { class: "scroll" }, grid(ins, plan))); }
      };
    }
  });
}
