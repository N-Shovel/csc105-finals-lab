/* Disk access time, RAID layouts and XOR rebuild: logic, two labs, four practice generators. */
{
  const { h, s } = CSC;
  const mod = (a, n) => ((a % n) + n) % n;
  const xor = list => list.reduce((a, b) => a ^ b, 0);
  const bin = (v, w = 4) => v.toString(2).padStart(w, "0");
  const ms = v => v.toFixed(2) + " ms";
  const r2 = v => Math.round(v * 100) / 100;
  const sum = list => list.reduce((a, b) => a + b, 0);

  /* ---------- disk model ---------- */
  const TRACKS = 5, SECTORS = 12;
  const turn = rpm => 60000 / rpm;

  // shortcut: seek time is linear in the distance; a real arm also has start-up and settle time.
  function access({ from, to, sector, rpm, perTrack }) {
    const T = turn(rpm), seek = Math.abs(to - from) * perTrack;
    const under = mod(seek / T * SECTORS, SECTORS);
    let gap = mod(sector - under, SECTORS);
    if (SECTORS - gap < 1e-9) gap = 0; // float noise here would add a whole turn
    return { seek, rotate: gap / SECTORS * T, transfer: T / SECTORS, under, gap };
  }

  /* ---------- RAID model ---------- */
  const RAID = {
    0: { how: "striping, no redundancy", counts: [2, 3, 4, 5, 6], data: n => n, sure: () => 0, io: () => 1 },
    1: { how: "mirroring", counts: [2, 3, 4], data: () => 1, sure: n => n - 1, io: n => n },
    4: { how: "striping, one parity drive", counts: [3, 4, 5, 6], data: n => n - 1, sure: () => 1, io: () => 4 },
    5: { how: "striping, parity spread over all drives", counts: [3, 4, 5, 6], data: n => n - 1, sure: () => 1, io: () => 4 },
    6: { how: "striping, two parity blocks per stripe", counts: [4, 5, 6], data: n => n - 2, sure: () => 2, io: () => 6 },
    10: { how: "a stripe of mirrored pairs", counts: [4, 6], data: n => n / 2, sure: () => 1, io: () => 2 }
  };

  function survives(level, n, failed) {
    if (level !== 10) return failed.length <= RAID[level].sure(n);
    return !failed.some(d => d % 2 === 0 && failed.includes(d + 1));
  }

  /* One row per stripe, one cell per drive. id = data block number, or stripe number for parity. */
  function layout(level, n, rows) {
    const k = RAID[level].data(n);
    return Array.from({ length: rows }, (_, r) => {
      if (level === 1 || level === 10) return Array.from({ length: n }, (_, c) => ({ kind: "D", id: r * k + (level === 10 ? c >> 1 : 0), copy: level === 10 ? c % 2 > 0 : c > 0 }));
      const row = Array(n);
      let c = level === 0 ? 0 : level === 4 ? n - 1 : mod(n - 1 - r, n);
      if (level) row[c++ % n] = { kind: "P", id: r };
      if (level === 6) row[c++ % n] = { kind: "Q", id: r };
      for (let i = 0; i < k; i++) row[(c + i) % n] = { kind: "D", id: r * k + i };
      return row;
    });
  }

  /* RAID 6 second check block: each data block is weighted by a power of 2 in GF(16), so Q is not a copy of P. */
  const twice = v => (v << 1) ^ (v & 8 ? 19 : 0);
  const qOf = data => xor(data.map((v, i) => { while (i--) v = twice(v); return v; }));
  const dataOf = row => row.filter(x => x.kind === "D").sort((a, b) => a.id - b.id);

  function fill(grid, value) {
    for (const row of grid) for (const x of row) if (x.kind === "D") x.v = value(x.id);
    for (const row of grid) for (const x of row) if (x.kind !== "D") x.v = (x.kind === "P" ? xor : qOf)(dataOf(row).map(d => d.v));
    return grid;
  }

  /* Recover the lost cells of one stripe from the surviving cells only. Returns [{ c, v, how, from }], or null if the data is gone. */
  function rebuild(level, row, failed) {
    const live = row.map((x, c) => ({ ...x, c })).filter(x => !failed.includes(x.c));
    if (level === 1 || level === 10) {
      const out = failed.map(c => { const twin = live.find(x => x.id === row[c].id); return twin && { c, v: twin.v, how: "copy", from: [twin.c] }; });
      return out.every(Boolean) ? out : null;
    }
    if (failed.length > RAID[level].sure(row.length)) return null;
    if (level !== 6) return failed.map(c => ({ c, v: xor(live.map(x => x.v)), how: "xor", from: live.map(x => x.c) }));
    const P = live.find(x => x.kind === "P"), Q = live.find(x => x.kind === "Q");
    const order = dataOf(row), known = new Map(live.filter(x => x.kind === "D").map(x => [x.id, x.v]));
    const lost = order.filter(d => !known.has(d.id)).map(d => d.id);
    for (let t = 0; t < 16 ** lost.length; t++) { // at most 256 tries: 4-bit blocks, two unknowns
      const guess = new Map([...known, ...lost.map((id, i) => [id, (t >> (4 * i)) & 15])]);
      const all = order.map(d => guess.get(d.id));
      if ((P && P.v !== xor(all)) || (Q && Q.v !== qOf(all))) continue;
      return failed.map(c => {
        const x = row[c];
        if (x.kind !== "D") return { c, v: (x.kind === "P" ? xor : qOf)(all), how: "again", from: [] };
        const how = lost.length === 2 ? "pair" : P ? "xor" : "q";
        return { c, v: guess.get(x.id), how, from: live.filter(y => how !== "xor" || y.kind !== "Q").map(y => y.c) };
      });
    }
    return null;
  }

  CSC.logic.storage = { turn, access, RAID, survives, layout, fill, rebuild, xor, qOf, bin };

  /* ---------- pictures shared by labs and practice ---------- */
  function timeBar(parts, t = Infinity) {
    const total = sum(parts.map(p => p[1]));
    return h("div", { class: "storage-time" },
      h("div", { class: "storage-track", "aria-hidden": "true" }, parts.map(([, v], i) => {
        const done = Math.max(0, Math.min(v, t));
        t -= v;
        return h("span", { style: `flex:${v} 0 0` }, h("i", { class: "storage-s" + i, style: `width:${v ? done / v * 100 : 0}%` }));
      })),
      h("ul", { class: "storage-key" }, parts.map(([name, v], i) => h("li", null, h("i", { class: "storage-s" + i, "aria-hidden": "true" }), `${name}: ${ms(v)} (${Math.round(v / total * 100)}%)`))));
  }

  function xorTable(rows, result, width) {
    const line = ([name, v], cls) => h("tr", { class: cls }, h("th", { scope: "row" }, name), [...bin(v, width)].map(b => h("td", null, b)));
    return h("div", { class: "scroll" }, h("table", { class: "storage-xor" }, h("tbody", null, rows.map(r => line(r)), line(result, "storage-result is-write"))));
  }

  const cellName = x => x.kind + x.id;
  const cellNote = x => x.kind === "P" ? "parity" : x.kind === "Q" ? "2nd parity" : x.copy ? "copy" : "data";

  /* head(c) fills a column header; body(x, c, r) returns { cls, text } for the second line of a cell. */
  function rack(grid, head, body = () => ({})) {
    return h("div", { class: "scroll" }, h("table", { class: "storage-rack" },
      h("thead", null, h("tr", null, h("td"), grid[0].map((_, c) => h("th", { scope: "col" }, head(c))))),
      h("tbody", null, grid.map((row, r) => h("tr", null, h("th", { scope: "row" }, "Stripe " + r), row.map((x, c) => {
        const { cls = "", text } = body(x, c, r);
        return h("td", { class: (x.kind !== "D" || x.copy ? "is-read " : "") + cls }, h("b", null, cellName(x)), h("small", null, cellNote(x)), text && h("code", null, text));
      }))))));
  }

  const select = (label, value, options, onchange) => h("label", { class: "field" }, label,
    h("select", { onchange: e => onchange(+e.target.value) }, options.map(([v, text]) => h("option", { value: v, selected: v === value }, text))));

  /* ---------- lab 1: seek, rotate, transfer ---------- */
  const CX = 150, R = 130, BAND = 20;
  const spot = (r, a) => [CX + r * Math.cos(a), CX + r * Math.sin(a)].map(v => v.toFixed(1)).join(" ");

  function diskPic({ track, turned, to, sector }) {
    const step = 2 * Math.PI / SECTORS, zero = -turned * step, headX = CX + R - BAND * (track + .5);
    const cells = [];
    for (let t = 0; t < TRACKS; t++) for (let i = 0; i < SECTORS; i++) {
      const a = zero + i * step, b = a + step, out = R - BAND * t, inn = out - BAND;
      cells.push(s("path", { class: `storage-sector${t === to ? " storage-on" : ""}${t === to && i === sector ? " storage-target" : ""}`, d: `M${spot(out, a)} A${out} ${out} 0 0 1 ${spot(out, b)} L${spot(inn, b)} A${inn} ${inn} 0 0 0 ${spot(inn, a)} Z` }));
      if (t === to) cells.push(s("text", { x: CX + (out - BAND / 2) * Math.cos(a + step / 2), y: CX + (out - BAND / 2) * Math.sin(a + step / 2) + 4.5, "text-anchor": "middle", class: i === sector ? "storage-tnum" : "" }, i));
    }
    return s("svg", { viewBox: "0 0 320 312", class: "storage-disk", role: "img", "aria-label": `Disk seen from above. Head over track ${Math.round(track)}. Sector ${Math.floor(mod(turned + .05, SECTORS))} is under the head. Target: track ${to}, sector ${sector}.` },
      cells, s("circle", { cx: CX, cy: CX, r: 14, class: "storage-hub" }),
      s("line", { x1: 318, y1: CX, x2: headX + 11, y2: CX, class: "storage-arm" }),
      s("rect", { x: headX - 11, y: CX - 11, width: 22, height: 22, class: "storage-head" }),
      s("text", { x: 288, y: CX - 12 }, "arm"),
      s("text", { x: CX, y: 304, "text-anchor": "middle" }, "The platter turns counter-clockwise"));
  }

  CSC.lab({
    id: "disk-access", topic: "storage", title: "One disk read, step by step",
    blurb: "Set up a read, predict which part takes longest, then watch seek, rotation and transfer add up. Each track here has only 12 sectors, so transfer looks bigger than on a real disk.",
    mount(el) {
      const st = { from: 0, to: 3, sector: 2, rpm: 7200, perTrack: 1 };
      const NAMES = ["Seek", "Rotational delay", "Transfer"];
      const range = n => Array.from({ length: n }, (_, i) => [i, String(i)]);
      const ask = h("div", { class: "note must storage-ask" }), show = h("div");
      const set = key => v => { st[key] = v; reset(); };

      function reset() {
        const T = turn(st.rpm);
        const buttons = NAMES.map((name, i) => h("button", { type: "button", class: "btn", "aria-pressed": "false", onclick: () => {
          buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
          play(i);
        } }, name));
        ask.replaceChildren(
          h("p", null, h("b", null, "Predict. "), `Read track ${st.to}, sector ${st.sector}. The head starts over track ${st.from}, and sector 0 is just arriving at the head. One turn takes ${ms(T)}, so one sector passes every ${ms(T / SECTORS)}. The platter keeps turning during the seek. Which part takes longest?`),
          h("div", { class: "bar" }, buttons));
        show.replaceChildren(h("div", { class: "stage" }, diskPic({ track: st.from, turned: 0, to: st.to, sector: st.sector })));
      }

      function play(guess) {
        const a = access(st), T = turn(st.rpm), parts = [a.seek, a.rotate, a.transfer].map(r2); // rounded first, so the sum on screen adds up by hand
        const total = sum(parts), arrive = parts[0] + parts[1], moved = Math.abs(st.to - st.from);
        const top = Math.max(...parts), right = parts[guess] >= top - 1e-9;
        const f = (t, track, text) => ({ t, track, text });
        const frames = [f(0, st.from, `Request arrives: track ${st.to}, sector ${st.sector}. The head is over track ${st.from}.`)];
        if (a.seek) frames.push(
          f(a.seek / 2, (st.from + st.to) / 2, `<b>Seek.</b> The arm is moving from track ${st.from} to track ${st.to}. The platter does not stop, so sectors keep passing.`),
          f(a.seek, st.to, `<b>Seek done.</b> ${moved} ${moved === 1 ? "track" : "tracks"} &times; ${st.perTrack} ms = ${ms(a.seek)}. Sector ${Math.floor(a.under + 1e-9) % SECTORS} is under the head now, and we want sector ${st.sector}.`));
        else frames.push(f(0, st.to, "<b>No seek.</b> The head is already over the right track, so seek time is 0 ms."));
        if (a.rotate) frames.push(
          f(a.seek + parts[1] / 2, st.to, "<b>Rotational delay.</b> The arm is still. The disk waits for the platter to bring the sector around."),
          f(arrive, st.to, `<b>Sector ${st.sector} arrives.</b> The wait was ${a.gap.toFixed(1)} of ${SECTORS} sectors: ${ms(a.rotate)}. The average wait would be half a turn, ${ms(T / 2)}.`));
        else frames.push(f(arrive, st.to, "<b>No wait.</b> The sector starts to pass the head at the exact moment the seek ends."));
        frames.push(f(total, st.to, `<b>Transfer done.</b> One sector is 1/${SECTORS} of a turn: ${ms(a.transfer)}. Access time = ${parts.map(v => v.toFixed(2)).join(" + ")} = <b>${ms(total)}</b>. Longest part: ${NAMES[parts.indexOf(top)].toLowerCase()}. ${right ? "Your prediction was right." : `You predicted ${NAMES[guess].toLowerCase()}. Change one setting and try again.`}`));
        CSC.stepper(show, {
          frames, caption: x => x.text,
          draw(stage, x) {
            stage.append(h("div", { class: "cols" },
              diskPic({ track: x.track, turned: x.t / T * SECTORS, to: st.to, sector: st.sector }),
              h("div", null, h("p", null, "Time so far: ", h("b", null, ms(x.t))), timeBar(NAMES.map((name, i) => [name, parts[i]]), x.t))));
          }
        });
      }

      el.append(h("div", { class: "bar" },
        select("Start track", st.from, range(TRACKS), set("from")),
        select("Target track", st.to, range(TRACKS), set("to")),
        select("Target sector", st.sector, range(SECTORS), set("sector")),
        select("Spindle speed", st.rpm, [5400, 7200, 10000, 15000].map(v => [v, v + " RPM"]), set("rpm")),
        select("Seek time per track", st.perTrack, [0.5, 1, 2, 4].map(v => [v, v + " ms"]), set("perTrack"))), ask, show);
      reset();
    }
  });

  /* ---------- lab 2: RAID ---------- */
  CSC.lab({
    id: "raid-lab", topic: "storage", title: "Break a RAID array",
    blurb: "Pick a level, click drives to fail them, predict if the data survives, then rebuild each lost block bit by bit.",
    mount(el) {
      let level = 5, n = 4, failed = [1], guess = null, seed = 1;
      const pickers = h("div", { class: "bar storage-pickers" }), body = h("div", { class: "lab-body storage-flush" });

      function drawPickers() {
        pickers.replaceChildren(
          select("RAID level", level, [0, 1, 5, 6, 10].map(v => [v, "RAID " + v]), v => { level = v; if (!RAID[v].counts.includes(n)) n = RAID[v].counts[0]; failed = []; guess = null; drawPickers(); draw(); pickers.querySelector("select").focus(); }),
          select("Number of drives", n, RAID[level].counts.map(v => [v, v + " drives"]), v => { n = v; failed = []; guess = null; draw(); }),
          h("button", { type: "button", class: "btn", onclick: () => { seed++; draw(); } }, "New data bits"));
      }

      function toggle(c) {
        failed = failed.includes(c) ? failed.filter(d => d !== c) : [...failed, c].sort((a, b) => a - b);
        guess = null;
        draw();
        body.querySelectorAll(".storage-drive")[c].focus();
      }

      function draw() {
        const r = CSC.rng(seed), values = Array.from({ length: 24 }, () => r.int(1, 15));
        const grid = fill(layout(level, n, 4), id => values[id]), lv = RAID[level], k = lv.data(n);
        const alive = survives(level, n, failed), hidden = failed.length > 0 && guess === null;
        const best = level === 10 ? ` (${n / 2} if lucky)` : "";
        const stat = (name, v) => h("div", { class: "reg" }, h("b", null, name), h("span", null, v));
        const kids = [
          h("p", { class: "caption" }, h("b", null, `RAID ${level}: `), `${lv.how}. Shaded blocks are redundancy. Click a drive to fail it or repair it.`),
          rack(grid, c => h("button", { type: "button", class: "btn storage-drive" + (failed.includes(c) ? " is-bad" : ""), "aria-pressed": String(failed.includes(c)), onclick: () => toggle(c) }, `Drive ${c}`, h("small", null, failed.includes(c) ? "failed" : "working")),
            (x, c) => failed.includes(c) ? { cls: "is-bad", text: "lost" } : { text: bin(x.v) }),
          h("div", { class: "regs" },
            stat("Usable, 2 TB drives", `${k * 2} of ${n * 2} TB`), stat("Usable share", Math.round(k / n * 100) + "%"),
            stat("Failures always survived", hidden ? "?" : lv.sure(n) + best), stat("Disk I/Os, small write", lv.io(n)))
        ];
        if (!failed.length) kids.push(h("p", { class: "note must" }, h("b", null, "Start. "), "Fail one or more drives above. Then predict what happens to the data."));
        else {
          const btn = (value, text) => h("button", { type: "button", class: "btn storage-guess", "aria-pressed": String(guess === value), onclick: () => { guess = value; draw(); body.querySelectorAll(".storage-guess")[value ? 0 : 1].focus(); } }, text);
          kids.push(h("div", { class: "note must" },
            h("p", null, h("b", null, "Predict. "), `${failed.length === 1 ? "Drive" : "Drives"} ${failed.join(", ")} failed. Can the array still give back every block?`),
            h("div", { class: "bar" }, btn(true, "Yes, data survives"), btn(false, "No, data is lost"))));
        }
        if (failed.length && guess !== null) {
          const lead = guess === alive ? "Right. " : "Not this time. ";
          kids.push(h("p", { class: "note " + (alive ? "calc" : "trap"), role: "status" }, h("b", null, lead), alive ? whyAlive() : whyDead(grid)));
          if (alive) { const box = h("div"); kids.push(box); rebuildSteps(box, grid); }
        }
        body.replaceChildren(...kids);
      }

      const whyAlive = () => level === 10 ? "Every mirrored pair still has one working drive, so every block still has one copy."
        : level === 1 ? "At least one full copy is left."
        : `RAID ${level} can lose ${RAID[level].sure(n) === 1 ? "one drive" : "any two drives"}. Step through the rebuild below.`;
      const whyDead = grid => {
        const gone = [...new Set(grid.flatMap(row => row.filter((x, c) => x.kind === "D" && failed.includes(c)
          && !row.some((y, d) => y.id === x.id && y.kind === "D" && !failed.includes(d))).map(cellName)))];
        return (level === 0 ? "RAID 0 keeps no parity and no copy, so one failure breaks the whole array."
          : level === 1 ? "Every copy is gone."
          : level === 10 ? "Both drives of one mirrored pair are gone, and only that pair had those blocks."
          : `RAID ${level} can solve for only ${level === 6 ? "two missing blocks" : "one missing block"} per stripe, and ${failed.length} are missing.`) + ` Lost: ${gone.join(", ")}.`;
      };

      function rebuildSteps(box, grid) {
        const on = (row, c) => `${cellName(row[c])} on drive ${c}`;
        const dataFirst = row => rebuild(level, row, failed).sort((a, b) => (a.how === "again") - (b.how === "again"));
        CSC.stepper(box, {
          label: "Stripe", frames: grid,
          draw(stage, row) {
            const fixed = dataFirst(row);
            const pair = fixed.filter(x => x.how === "pair");
            if (pair.length) {
              const P = row.findIndex(x => x.kind === "P"), rest = row.map((x, c) => c).filter(c => row[c].kind === "D" && !failed.includes(c));
              stage.append(xorTable([...rest, P].map(c => [on(row, c), row[c].v]), [`${pair.map(x => cellName(row[x.c])).join(" XOR ")}`, pair[0].v ^ pair[1].v], 4));
            }
            for (const x of fixed) {
              const from = x.how === "copy" || x.how === "xor" ? x.from.map(c => [on(row, c), row[c].v]) : [];
              stage.append(xorTable(from, [`${cellName(row[x.c])} rebuilt`, x.v], 4));
            }
          },
          caption: row => dataFirst(row).map((x, i, all) => {
            const name = cellName(row[x.c]);
            return x.how === "copy" ? `<b>${name}</b>: read the mirror on drive ${x.from[0]}. No calculation is needed.`
              : x.how === "xor" ? `<b>${name}</b> = XOR of the other ${x.from.length} blocks. Check: every column, with the rebuilt bit, has an even number of 1s.`
              : x.how === "again" ? `<b>${name}</b> is parity, so calculate it again from the data blocks.`
              : x.how === "q" ? `<b>${name}</b>: P is lost too, so the controller solves for it with the second parity block Q.`
              : i ? "" : `<b>${name}</b> = ${bin(x.v)} and <b>${cellName(row[all[1].c])}</b> = ${bin(all[1].v)}. P gives only the XOR of the two lost blocks. Q is a second, different equation, and only one pair fits both.`;
          }).filter(Boolean).join("<br>")
        });
      }

      drawPickers();
      el.append(pickers, body);
      draw();
    }
  });

  /* ---------- practice ---------- */
  CSC.problem({
    id: "storage-access", topic: "storage", title: "Disk access time",
    make(r) {
      const rpm = r.pick([5000, 6000, 7200, 7500, 10000, 12000, 15000]), T = turn(rpm), seek = r.int(3, 12), byTrack = r.pick([true, false]);
      const spt = r.pick([200, 400, 500, 1000]), count = spt / r.pick([4, 5, 10, 20]);
      const rate = r.pick([50, 100, 200, 250]), kb = rate * r.pick([1, 2, 4, 5]) / r.pick([1, 2, 10]);
      const rot = r2(T / 2), transfer = r2(byTrack ? T * count / spt : kb / rate), total = seek + rot + transfer;
      return {
        html: `<p>A disk spins at <b>${rpm.toLocaleString("en-US")} RPM</b>. The average seek time is <b>${seek} ms</b>. ${byTrack
          ? `Each track holds <b>${spt} sectors</b>. One request reads <b>${count} sectors in a row</b> on one track.`
          : `The disk transfers <b>${rate} MB/s</b> (1 MB = 1,000 KB). One request reads <b>${kb} KB</b>.`}</p><p>Find the average times in ms. Round to 2 decimals.</p>`,
        fields: [
          { label: "Average rotational delay (ms)", kind: "num", answer: rot, tol: 0.02 },
          { label: "Transfer time (ms)", kind: "num", answer: transfer, tol: 0.02 },
          { label: "Access time (ms)", kind: "num", answer: r2(total), tol: 0.02 }],
        steps: [
          `One full turn = 60,000 / ${rpm} = ${ms(T)}.`,
          `On average the sector is half a turn away: ${T.toFixed(2)} / 2 = <b>${ms(rot)}</b>.`,
          byTrack ? `In one turn all ${spt} sectors pass the head. ${count} of them take ${count}/${spt} of a turn: ${T.toFixed(2)} &times; ${count / spt} = <b>${ms(transfer)}</b>.`
            : `${rate} MB/s is the same as ${rate} KB per ms. So ${kb} / ${rate} = <b>${ms(transfer)}</b>.`,
          `Access time = seek + rotational delay + transfer = ${seek} + ${rot.toFixed(2)} + ${transfer.toFixed(2)} = <b>${ms(total)}</b>.`],
        draw(el) { el.append(h("p", null, "Where the time goes in this request:"), timeBar([["Seek", seek], ["Rotational delay", rot], ["Transfer", transfer]])); }
      };
    }
  });

  CSC.problem({
    id: "storage-raid", topic: "storage", title: "RAID capacity and failures",
    make(r) {
      const level = r.pick([0, 1, 4, 5, 6, 10]), lv = RAID[level], n = level === 1 ? 2 : r.pick(lv.counts), size = r.pick([1, 2, 3, 4, 6, 8]);
      const k = lv.data(n), sure = lv.sure(n);
      const lost = { 0: "RAID 0 keeps no redundancy, so nothing is lost to parity or copies.", 1: "The second drive is a full copy of the first.", 4: "One whole drive holds parity.", 5: "Parity is spread over all drives, but it adds up to one drive.", 6: "Two parity blocks per stripe add up to two drives.", 10: "Half of the drives are copies." }[level];
      return {
        html: `<p>You build a <b>RAID ${level}</b> array from <b>${n} drives of ${size} TB</b> each.</p>`,
        fields: [
          { label: "Usable capacity (TB)", kind: "num", answer: k * size },
          { label: "Space used for redundancy (TB)", kind: "num", answer: (n - k) * size },
          { label: "Drive failures it always survives", kind: "num", answer: sure }],
        steps: [
          `Raw space: ${n} &times; ${size} = ${n * size} TB. RAID ${level} means ${lv.how}.`,
          `${lost} Usable: ${k} &times; ${size} = <b>${k * size} TB</b>. Redundancy: ${n * size} &minus; ${k * size} = <b>${(n - k) * size} TB</b>.`,
          `"Always" means any drives, in the worst case: <b>${sure}</b>.${level === 10 ? ` With luck it can survive ${n / 2}, one from each pair, but two failures in the same pair lose data.` : ""}`],
        draw(el) { el.append(h("p", null, "Shaded blocks are redundancy. Count them to see the lost space."), rack(layout(level, n, 4), c => `Drive ${c}`)); }
      };
    }
  });

  CSC.problem({
    id: "storage-xor", topic: "storage", title: "Rebuild a block with XOR",
    make(r) {
      const width = r.int(4, 8), k = r.int(2, 4), top = 2 ** width - 1;
      const data = Array.from({ length: k }, () => r.int(1, top)), all = [...data, xor(data)];
      const name = i => i === k ? "P" : "D" + i;
      const lost = r.int(0, k), edit = r.int(0, k - 1), fresh = all[edit] ^ r.int(1, top), newP = all[k] ^ all[edit] ^ fresh;
      const rest = all.map((v, i) => [name(i), v]).filter((_, i) => i !== lost);
      const field = (label, v) => ({ label, kind: "text", answer: bin(v, width), accept: [bin(v, width).replace(/(?=(.{4})+$)/g, " ").trim()] });
      return {
        html: `<p>A RAID 5 stripe has ${k} data blocks and one parity block P. The drive with <b>${name(lost)}</b> failed.</p><pre>${all.map((v, i) => `${name(i)} = ${i === lost ? "?".repeat(width) : bin(v, width)}`).join("\n")}</pre><p>First rebuild the lost block. Then, with all drives working again, D${edit} is overwritten with <b>${bin(fresh, width)}</b>. Give the new parity.</p>`,
        fields: [field(`${name(lost)} (${width} bits)`, all[lost]), field(`New P after the write (${width} bits)`, newP)],
        steps: [
          "XOR rule: a column with an odd number of 1s gives 1. An even number gives 0.",
          `${name(lost)} = ${rest.map(x => x[0]).join(" XOR ")} = ${rest.map(x => bin(x[1], width)).join(" XOR ")} = <b>${bin(all[lost], width)}</b>.`,
          `For the small write: new P = old P XOR old D${edit} XOR new D${edit} = ${bin(all[k], width)} XOR ${bin(all[edit], width)} XOR ${bin(fresh, width)} = <b>${bin(newP, width)}</b>.`,
          `This write needs 4 disk operations: read old D${edit}, read old P, write new D${edit}, write new P.`],
        draw(el) {
          el.append(h("p", null, "Rebuild. Each column, with the answer, has an even number of 1s:"), xorTable(rest, [name(lost) + " rebuilt", all[lost]], width),
            h("p", null, "Small write:"), xorTable([["old P", all[k]], ["old D" + edit, all[edit]], ["new D" + edit, fresh]], ["new P", newP], width));
        }
      };
    }
  });

  CSC.problem({
    id: "storage-mtbf", topic: "storage", title: "Array MTBF",
    make(r) {
      const one = r.pick([240000, 480000, 600000, 720000, 960000, 1200000]), n = r.pick([2, 4, 5, 8, 10, 20]);
      const level = r.pick(n === 2 ? [0, 1] : n === 5 ? [0, 5, 6] : [0, 5, 6, 10]);
      const hours = one / n, num = v => v.toLocaleString("en-US"), OK = "Data is still available", BAD = "Data is lost";
      return {
        html: `<p>One drive has an MTBF of <b>${num(one)} hours</b>. You put <b>${n}</b> of these drives in a <b>RAID ${level}</b> array. Drives fail independently.</p>`,
        fields: [
          { label: "Average time to the first drive failure (hours)", kind: "num", answer: hours },
          { label: "The same time in days", kind: "num", answer: hours / 24 },
          { label: `Right after that first failure in RAID ${level}`, kind: "choice", options: [OK, BAD], answer: level === 0 ? BAD : OK }],
        steps: [
          `More drives means more parts that can fail. First failure: ${num(one)} / ${n} = <b>${num(hours)} hours</b>.`,
          `In days: ${num(hours)} / 24 = <b>${num(hours / 24)} days</b>.`,
          level === 0 ? "RAID 0 has no redundancy. The first drive failure is also the loss of the array." : `RAID ${level} always survives one failure. The array keeps working while you replace the drive and rebuild. Data is at risk only if too many drives fail before the rebuild ends.`],
        draw(el) {
          const bar = (label, share, v) => h("div", null, h("p", null, `${label}: ${num(v)} hours`), h("div", { class: "meter" }, h("i", { style: `width:${share}%` })));
          el.append(bar("One drive alone", 100, one), bar(`First failure among ${n} drives`, 100 / n, hours),
            h("div", { class: "cells storage-gap" }, Array.from({ length: n }, (_, i) => h("div", { class: "cell" + (i ? "" : " is-bad") }, i ? "working" : "failed"))),
            h("p", null, level === 0 ? "One of these is enough to break RAID 0." : `RAID ${level} rebuilds the failed drive from the others.`));
        }
      };
    }
  });
}
