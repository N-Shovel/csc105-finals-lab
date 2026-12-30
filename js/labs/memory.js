/* Memory labs: cache mapping simulator, effective access time explorer, practice generators. */
{
  const { h } = CSC;
  const LINES = 8;
  const pct = (a, b) => `${Math.round(1000 * a / b) / 10}%`;
  const round = v => Math.round(v * 1000) / 1000;
  const fmt = v => round(v).toLocaleString("en-US", { maximumFractionDigits: 3 });

  /* Block-level cache. Line number = set * ways + position in the set. */
  function simulate({ refs, ways, policy = "LRU", lines = LINES }) {
    const sets = lines / ways, cache = Array.from({ length: sets }, () => Array(ways).fill(null));
    const oldest = policy === "FIFO" ? "loaded" : "used";
    let hits = 0;
    return refs.map((block, i) => {
      const t = i + 1, set = block % sets, row = cache[set];
      let way = row.findIndex(x => x?.block === block), out = null;
      const hit = way >= 0;
      if (hit) { row[way].used = t; hits++; }
      else {
        way = row.indexOf(null);
        if (way < 0) {
          way = row.reduce((best, x, k) => x[oldest] < row[best][oldest] ? k : best, 0);
          out = row[way].block;
        }
        row[way] = { block, loaded: t, used: t };
      }
      return { t, block, set, way, line: set * ways + way, hit, out, hits, cache: cache.map(r => r.map(x => x && { ...x })) };
    });
  }

  /* Average time from the lowest level up. levels: [{ hit: 0..1, time }], top first, lookups one after another. */
  const average = levels => levels.reduceRight((below, l, i) => l.time + (i === levels.length - 1 ? 0 : (1 - l.hit) * below), 0);

  /* Where `total` requests go: arrivals and requests served at each level. */
  function flow(levels, total = 1000) {
    let arrive = total;
    return levels.map((l, i) => {
      const served = i === levels.length - 1 ? arrive : arrive * l.hit, row = { ...l, arrive, served, spent: arrive * l.time };
      arrive -= served;
      return row;
    });
  }

  /* Proportional bar with a lettered key, so it reads without colour. parts: [{ label, size, note }] */
  const TONE = ["is-read", "is-active", "is-bad"];
  function split(parts) {
    const live = parts.filter(p => p.size > 0);
    return h("div", {},
      h("div", { class: "memory-split", "aria-hidden": "true" }, live.map((p, i) => h("span", { class: TONE[i], style: `flex-grow:${p.size}` }, "ABC"[i]))),
      h("ul", { class: "memory-key" }, live.map((p, i) => h("li", {}, h("b", {}, "ABC"[i] + "  "), `${p.label}: ${p.note}`))));
  }

  /* Cache drawn one set per row. mark: set to look at. st: finished step to highlight. */
  function grid(cache, { mark, st, note }) {
    const ways = cache[0].length, one = cache.length === 1;
    return h("div", { class: "memory-grid" + (ways === 1 ? " memory-flat" : "") }, cache.map((row, set) =>
      h("div", { class: "memory-set" + (set === mark ? " memory-look" : "") },
        h("b", {}, one ? "Whole cache" : ways === 1 ? "" : `Set ${set}`),
        h("div", { class: "cells" }, row.map((x, way) => {
          const here = st && st.set === set && st.way === way;
          return h("div", { class: "cell" + (here ? st.hit ? " is-read" : " is-write" : set === mark && !st ? " is-active" : "") },
            h("small", {}, `line ${set * ways + way}`), x ? `block ${x.block}` : "empty", h("small", {}, here ? (st.hit ? "hit" : st.out != null ? `replaced ${st.out}` : "loaded") : x ? note(x) : "\u00a0"));
        })))));
  }

  const MAPS = { 1: "Direct mapped (1 line per set)", 2: "2-way set associative", 4: "4-way set associative", 8: "Fully associative (1 set)" };
  const LISTS = {
    "Three blocks fight for one line": "12 4 12 20 4 12 3 12",
    "LRU and FIFO disagree": "0 4 0 8 0 4 8 0",
    "Loop over nine blocks": "0 1 2 3 4 5 6 7 8 0 1 2 3 4 5 6 7 8"
  };
  /* Text to block numbers, or an error message. */
  function parse(text) {
    const words = text.split(/[\s,]+/).filter(Boolean);
    if (!words.length) return "Type at least one block number.";
    if (words.length > 40) return "Use 40 block numbers or fewer.";
    const bad = words.find(w => !/^\d{1,4}$/.test(w));
    return bad ? `"${bad}" is not a block number. Use whole numbers from 0 to 9999, with spaces between them.` : words.map(Number);
  }

  CSC.lab({
    id: "mem-cache", topic: "memory", title: "Cache mapping simulator",
    blurb: "An 8-line cache. For every block in the list, find its set and predict hit or miss before the cache answers.",
    mount(el) {
      const box = h("div", { class: "memory-player" }), warn = h("p", { role: "alert", class: "memory-warn" });
      const refs = h("input", { type: "text", value: Object.values(LISTS)[0], inputmode: "numeric", onchange: build });
      const map = h("select", { onchange: build }, Object.entries(MAPS).map(([w, name]) => h("option", { value: w, selected: w === "2" }, name)));
      const policy = h("select", { onchange: build }, ["LRU", "FIFO"].map(p => h("option", {}, p)));
      const table = h("div", { class: "scroll" });
      el.append(
        h("div", { class: "cols" }, h("label", { class: "field" }, "Mapping", map), h("label", { class: "field" }, "Replacement policy", policy)),
        h("label", { class: "field" }, "Block numbers the CPU asks for, in order", refs), warn,
        h("div", { class: "row" }, Object.entries(LISTS).map(([name, list]) => h("button", { type: "button", class: "btn", onclick: () => { refs.value = list; build(); } }, name))),
        box, h("details", {}, h("summary", {}, "Compare every mapping on this list"), table));

      function build() {
        const list = parse(refs.value);
        warn.textContent = Array.isArray(list) ? "" : list;
        if (!Array.isArray(list)) return;
        const ways = +map.value, sets = LINES / ways, guess = {};
        const steps = simulate({ refs: list, ways, policy: policy.value });
        const empty = Array.from({ length: sets }, () => Array(ways).fill(null));
        const note = x => policy.value === "FIFO" ? `loaded at ${x.loaded}` : `used at ${x.used}`;
        const where = b => sets === 1 ? "There is one set, so it may be in any line" : `${b} mod ${sets} = <b>${b % sets}</b>, so look only in ${ways === 1 ? "line" : "set"} ${b % sets}`;
        const player = CSC.stepper(box, {
          label: "View", speed: 1600,
          frames: steps.flatMap(st => [{ st, ask: true }, { st }]),
          draw(stage, { st, ask }) {
            stage.append(h("div", { class: "cells memory-refs", "aria-label": "Requests so far" }, steps.map(x => {
              const done = x.t < st.t || (x.t === st.t && !ask);
              return h("div", { class: "cell" + (x.t === st.t ? " is-active" : done ? "" : " is-dim") }, x.block, h("small", {}, done ? (x.hit ? "hit" : "miss") : "\u00a0"));
            })));
            stage.append(grid(ask ? steps[st.t - 2]?.cache || empty : st.cache, { mark: st.set, st: ask ? null : st, note }));
            if (ask) stage.append(h("div", { class: "row memory-ask" }, [true, false].map(hit => h("button", { type: "button", class: "btn", onclick: () => {
              guess[st.t] = hit;
              player.go(2 * st.t - 1);
              box.querySelector(".bar .primary").focus();
            } }, hit ? "Hit" : "Miss"))));
          },
          caption({ st, ask }) {
            if (ask) return `Request ${st.t}: block <b>${st.block}</b>. ${where(st.block)}. Hit or miss?`;
            const g = guess[st.t], tried = Object.keys(guess), right = tried.filter(t => guess[t] === steps[t - 1].hit).length;
            const why = st.hit ? `<b>Hit.</b> Block ${st.block} is already in line ${st.line}.`
              : `<b>Miss.</b> Block ${st.block} goes into line ${st.line}` + (st.out == null ? ", which was empty." : ways === 1 ? `. It is the only line allowed, so block ${st.out} leaves.` : `. The set was full. ${policy.value === "FIFO" ? `Block ${st.out} was loaded first` : `Block ${st.out} was used least recently`}, so it leaves.`);
            return (g == null ? "" : g === st.hit ? "You were right. " : "Your prediction was wrong. ") + why + ` Hit rate so far: ${st.hits} of ${st.t} = <b>${pct(st.hits, st.t)}</b>.` + (tried.length ? ` Predictions right: ${right} of ${tried.length}.` : "");
          }
        });
        table.replaceChildren(h("table", {}, h("tr", {}, ["Mapping", "Hits", "Hit rate"].map(t => h("th", {}, t))),
          Object.entries(MAPS).map(([w, name]) => { const hits = simulate({ refs: list, ways: +w, policy: policy.value }).at(-1).hits; return h("tr", {}, h("td", {}, name), h("td", {}, `${hits} of ${list.length}`), h("td", {}, pct(hits, list.length))); })));
      }
      build();
    }
  });

  /* Shrinking bars: how many of 1,000 requests arrive at and are served by each level. */
  function funnel(levels) {
    return h("div", { class: "memory-funnel" }, flow(levels).map(l => h("div", {},
      h("div", {}, h("b", {}, l.name), ` ${fmt(l.arrive)} arrive, ${fmt(l.served)} served here`),
      h("div", { class: "memory-track", style: `width:${Math.max(1, l.arrive / 10)}%` }, h("i", { style: `width:${l.arrive ? 100 * l.served / l.arrive : 0}%` })))));
  }
  const share = levels => {
    const rows = flow(levels), total = rows.reduce((sum, l) => sum + l.spent, 0);
    return split(rows.map(l => ({ label: l.name, size: l.spent, note: `${fmt(l.arrive)} \u00d7 ${l.time} ns = ${fmt(l.spent)} ns, ${pct(l.spent, total)}` })));
  };

  CSC.lab({
    id: "mem-eat", topic: "memory", title: "Where do 1,000 requests go?",
    blurb: "Move the sliders, estimate the average access time, then check. Each level is searched only after the level above it misses.",
    mount(el) {
      const v = { h1: 80, t1: 1, h2: 75, t2: 10, tm: 100 };
      let l2 = true, open = false;
      const pic = h("div", { class: "stage" }), say = h("div", { class: "caption", "aria-live": "polite" }), guess = h("input", { type: "text", inputmode: "decimal", autocomplete: "off" });
      const slide = (key, text, min, max, step, unit) => {
        const out = h("span", {}, v[key] + unit);
        return h("label", { class: "field" }, h("span", {}, text + ": ", out), h("input", { type: "range", min, max, step, value: v[key], oninput: e => { v[key] = +e.target.value; out.textContent = v[key] + unit; draw(); } }));
      };
      const lower = h("div", { class: "memory-lower" }, slide("h2", "L2 local hit rate", 0, 95, 5, "%"), slide("t2", "L2 access time", 4, 40, 2, " ns"));
      const levels = () => [{ name: "L1 cache", hit: v.h1 / 100, time: v.t1 }, l2 && { name: "L2 cache", hit: v.h2 / 100, time: v.t2 }, { name: "Main memory", hit: 1, time: v.tm }].filter(Boolean);
      function draw() {
        const list = levels(), avg = average(list), m1 = (100 - v.h1) / 100, m2 = (100 - v.h2) / 100, below = average(list.slice(1));
        lower.hidden = !l2;
        pic.replaceChildren(h("h4", {}, "Requests at each level"), funnel(list));
        say.replaceChildren();
        if (!open) { say.append("What is the average time per request, in ns? Work from the bottom level up."); return; }
        pic.append(h("h4", {}, "Where the total waiting time is spent"), share(list));
        const typed = parseFloat(guess.value);
        const lines = [
          !Number.isNaN(typed) && (Math.abs(typed - avg) <= 0.05 + avg * 0.005 ? "<b>Correct.</b>" : `<b>Your estimate was ${fmt(typed)} ns.</b>`),
          l2 && `A request that reaches L2 takes ${v.t2} + ${m2} \u00d7 ${v.tm} = ${fmt(below)} ns on average.`,
          `Average for all requests: ${v.t1} + ${fmt(m1)} \u00d7 ${fmt(below)} = <b>${fmt(avg)} ns</b>.`,
          `Same answer with hits and misses apart: ${fmt(1 - m1)} \u00d7 ${v.t1} + ${fmt(m1)} \u00d7 (${v.t1} + ${fmt(below)}) = ${fmt(avg)} ns.`
        ].filter(Boolean);
        say.append(...lines.map(html => h("p", { html })));
      }
      const set = on => { open = on; again.hidden = !on; draw(); };
      const again = h("button", { type: "button", class: "btn memory-again", hidden: true, onclick: () => { guess.value = ""; set(false); guess.focus(); } }, "Hide and guess again");
      el.append(
        h("div", { class: "cols" }, slide("h1", "L1 hit rate", 50, 98, 2, "%"), slide("t1", "L1 access time", 1, 10, 1, " ns"), lower, slide("tm", "Main memory access time", 50, 200, 10, " ns")),
        h("label", { class: "row" }, h("input", { type: "checkbox", checked: true, onchange: e => { l2 = e.target.checked; draw(); } }), "Use an L2 cache"),
        pic,
        h("form", { class: "ans", onsubmit: e => { e.preventDefault(); set(true); } }, h("label", { class: "field" }, "Average access time (ns)", guess), h("button", { class: "btn primary" }, "Check"), again),
        say);
      draw();
    }
  });

  CSC.problem({
    id: "mem-average", topic: "memory", title: "Effective access time",
    make(r) {
      const three = r.int(0, 1) === 1, h1 = r.pick([80, 90, 95]), t1 = r.int(1, 5), m1 = round(1 - h1 / 100);
      if (!three) {
        const tm = r.pick([40, 60, 80, 100, 120, 200]), levels = [{ name: "Cache", hit: h1 / 100, time: t1 }, { name: "Main memory", hit: 1, time: tm }], avg = round(average(levels));
        return {
          html: `<p>A cache has a hit rate of <b>${h1}%</b> and an access time of <b>${t1} ns</b>. Main memory has an access time of <b>${tm} ns</b> and is read only after the cache misses. Find the effective access time.</p>`,
          fields: [{ label: "Miss rate (%)", kind: "num", answer: 100 - h1 }, { label: "Time of one miss (ns)", kind: "num", answer: t1 + tm }, { label: "Effective access time (ns)", kind: "num", answer: avg }],
          steps: [`Miss rate = 100% \u2212 ${h1}% = ${100 - h1}%, which is ${m1} as a probability.`, `A miss checks the cache first, then reads memory: ${t1} + ${tm} = ${t1 + tm} ns.`,
            `T<sub>A</sub> = h \u00d7 M1 + (1 \u2212 h)(M1 + M2) = ${h1 / 100} \u00d7 ${t1} + ${m1} \u00d7 ${t1 + tm} = <b>${fmt(avg)} ns</b>.`, `Check with the short form: ${t1} + ${m1} \u00d7 ${tm} = ${fmt(avg)} ns.`],
          draw(el) { el.append(h("h4", {}, "Out of 1,000 requests"), funnel(levels), h("h4", {}, "Where the total waiting time is spent"), share(levels)); }
        };
      }
      const h2 = r.pick(h1 === 95 ? [50, 60, 80] : [50, 60, 75, 80]), t2 = r.pick([5, 10, 15, 20]), tm = r.pick([100, 200]), m2 = round(1 - h2 / 100);
      const levels = [{ name: "L1 cache", hit: h1 / 100, time: t1 }, { name: "L2 cache", hit: h2 / 100, time: t2 }, { name: "Main memory", hit: 1, time: tm }];
      const reach2 = 10 * (100 - h1), reach3 = round(reach2 * m2), below = round(average(levels.slice(1))), avg = round(average(levels));
      return {
        html: `<p>The CPU makes <b>1,000</b> requests. L1: hit rate <b>${h1}%</b>, <b>${t1} ns</b>. L2: local hit rate <b>${h2}%</b>, <b>${t2} ns</b>. Main memory: <b>${tm} ns</b>. Each level is searched only after the one above it misses.</p>`,
        fields: [{ label: "Requests that reach L2", kind: "num", answer: reach2 }, { label: "Requests that reach memory", kind: "num", answer: reach3 }, { label: "Average time at L2 (ns)", kind: "num", answer: below }, { label: "Overall average (ns)", kind: "num", answer: avg }],
        steps: [`L1 serves ${1000 - reach2} requests. The other ${reach2} go to L2.`, `L2 misses ${100 - h2}% of the ${reach2} it sees, so ${reach3} go to main memory.`,
          `Start at the bottom. Average time at L2 = ${t2} + ${m2} \u00d7 ${tm} = <b>${fmt(below)} ns</b>.`, `Overall average = ${t1} + ${m1} \u00d7 ${fmt(below)} = <b>${fmt(avg)} ns</b>.`],
        draw(el) { el.append(h("h4", {}, "Out of 1,000 requests"), funnel(levels), h("h4", {}, "Where the total waiting time is spent"), share(levels)); }
      };
    }
  });

  CSC.problem({
    id: "mem-transfer", topic: "memory", title: "Time to read N bits",
    make(r) {
      const ta = r.int(3, 15), rate = r.pick([2, 4, 8, 16]), move = r.int(2, 9), bits = rate * 1000 * move, bytes = bits / 8;
      return {
        html: `<p>A disk has an average access time of <b>${ta} ms</b> and a transfer rate of <b>${rate} Mbps</b> (${rate} million bits per second). How long does it take to read <b>${fmt(bytes)} bytes</b>?</p>`,
        fields: [{ label: "N in bits", kind: "num", answer: bits }, { label: "N / R (ms)", kind: "num", answer: move }, { label: "Total time (ms)", kind: "num", answer: ta + move }],
        steps: [`R is in bits per second, so change bytes to bits: ${fmt(bytes)} \u00d7 8 = <b>${fmt(bits)} bits</b>.`, `N / R = ${fmt(bits)} / ${fmt(rate * 1e6)} = ${move / 1000} s = <b>${move} ms</b>.`, `T<sub>N</sub> = T<sub>A</sub> + N / R = ${ta} + ${move} = <b>${ta + move} ms</b>.`],
        draw(el) { el.append(h("h4", {}, "The two parts of the total time"), split([{ label: "Access time", size: ta, note: `${ta} ms, paid once` }, { label: "Transfer N / R", size: move, note: `${move} ms, grows with N` }])); }
      };
    }
  });

  CSC.problem({
    id: "mem-map", topic: "memory", title: "Which cache line can hold the block?",
    make(r) {
      const lines = r.pick([8, 16]), ways = r.pick([1, 2, 4]), sets = lines / ways, block = r.int(lines + 1, 99), set = block % sets, tag = (block - set) / sets;
      const kind = ways === 1 ? "direct mapped" : `${ways}-way set associative`, unit = ways === 1 ? "line" : "set";
      return {
        html: `<p>A cache has <b>${lines} lines</b> and is <b>${kind}</b>. The CPU asks for main memory <b>block ${block}</b>.</p>`,
        fields: [{ label: "Number of sets", kind: "num", answer: sets }, { label: `The block maps to ${unit} number`, kind: "num", answer: set }, { label: "Lines that may hold it", kind: "num", answer: ways }, { label: "Tag stored with it", kind: "num", answer: tag }],
        steps: [`Sets = lines / ways = ${lines} / ${ways} = <b>${sets}</b>.` + (ways === 1 ? " In a direct mapped cache every line is its own set." : ""), `${block} mod ${sets}: ${sets} \u00d7 ${tag} = ${sets * tag}, remainder <b>${set}</b>. So it is ${unit} ${set}.`, `Each set has ${ways} line${ways > 1 ? "s" : ""}, so the block has <b>${ways}</b> possible place${ways > 1 ? "s" : ""}.`, `The quotient is the tag: ${block} / ${sets} = <b>${tag}</b> with the remainder dropped. It tells block ${block} from block ${set} and every other block that maps here.`],
        draw(el) { el.append(h("p", {}, `Yellow marks every line where block ${block} may go.`), grid(Array.from({ length: sets }, () => Array(ways).fill(null)), { mark: set, note: () => "" })); }
      };
    }
  });

  CSC.problem({
    id: "mem-fields", topic: "memory", title: "Split an address into tag, line and word",
    make(r) {
      const address = r.pick([20, 24, 32]), word = r.int(2, 6), k = r.int(7, 12), way = r.pick([0, 0, 1, 2, null]);
      const lines = 2 ** k, block = 2 ** word, size = lines * block, index = way == null ? 0 : k - way, tag = address - index - word;
      const kind = way == null ? "fully associative" : way ? `${2 ** way}-way set associative` : "direct mapped", unit = way ? "set" : "line";
      const cache = size >= 1024 ? `${size / 1024} KB` : `${size} bytes`;
      return {
        html: `<p>Addresses are <b>${address} bits</b> and name single bytes. The cache holds <b>${cache}</b> in lines of <b>${block} bytes</b> and is <b>${kind}</b>.</p>`,
        fields: [{ label: "Number of lines", kind: "num", answer: lines }, { label: "Word (byte offset) bits", kind: "num", answer: word }, { label: way == null ? "Line or set bits (0 if none)" : `${unit === "set" ? "Set" : "Line"} bits`, kind: "num", answer: index }, { label: "Tag bits", kind: "num", answer: tag }],
        steps: [`Lines = cache size / line size = ${fmt(size)} / ${block} = <b>${fmt(lines)}</b>.`, `${block} = 2<sup>${word}</sup>, so the word field needs <b>${word} bits</b>.`,
          way == null ? "A block may go in any line, so there is no line field: <b>0 bits</b>." : (way ? `Sets = ${fmt(lines)} / ${2 ** way} = ${fmt(2 ** index)}. ` : "") + `${fmt(2 ** index)} = 2<sup>${index}</sup>, so the ${unit} field needs <b>${index} bits</b>.`,
          `The tag gets the rest: ${address} \u2212 ${index} \u2212 ${word} = <b>${tag} bits</b>.`],
        draw(el) { el.append(h("h4", {}, `The ${address}-bit address, most significant bits on the left`), split([{ label: "Tag", size: tag, note: `${tag} bits` }, { label: unit === "set" ? "Set" : "Line", size: index, note: `${index} bits` }, { label: "Word", size: word, note: `${word} bits` }])); }
      };
    }
  });

  CSC.logic.memory = { simulate, average, flow, parse, LISTS };
}
