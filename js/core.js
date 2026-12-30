/* CSC105 Finals Lab: content registry, DOM helpers, saved progress, step player. */
window.CSC = (() => {
  const topics = [], labs = [], problems = [], logic = {};

  function build(el, attrs, kids) {
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat().filter(k => k != null && k !== false));
    return el;
  }
  const h = (tag, attrs, ...kids) => build(document.createElement(tag), attrs, kids);
  const s = (tag, attrs, ...kids) => build(document.createElementNS("http://www.w3.org/2000/svg", tag), attrs, kids);
  const esc = v => String(v).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

  /* Seeded random numbers, so a practice problem can be rebuilt and tested. */
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    const pick = list => list[int(0, list.length - 1)];
    const shuffle = list => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) { const j = int(0, i); [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    };
    return { next, int, pick, shuffle };
  }

  const KEY = "csc105-finals-lab";
  const blank = () => ({ read: {}, cards: {}, answers: {}, solved: {}, plan: {}, mocks: [] });
  let data = blank();
  try { data = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { /* no storage: progress lasts until the tab closes */ }
  const store = {
    get data() { return data; },
    save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* same as above */ } },
    reset() { data = blank(); store.save(); }
  };

  /* Step player used by every lab.
     frames: array. draw(stage, frame, i): fill the stage. caption(frame, i): HTML for the line under it. */
  function stepper(el, { frames, draw, caption, label = "Step", speed = 1100 }) {
    let i = 0, timer = null;
    const stage = h("div", { class: "stage" });
    const say = h("p", { class: "caption", "aria-live": "polite" });
    const count = h("span", { class: "count" });
    const slider = h("input", { type: "range", min: 0, max: frames.length - 1, value: 0, "aria-label": label + " position", oninput: e => { stop(); go(+e.target.value); } });
    const back = h("button", { type: "button", class: "btn", onclick: () => { stop(); go(i - 1); } }, "Back");
    const next = h("button", { type: "button", class: "btn primary", onclick: () => { stop(); go(i + 1); } }, "Next step");
    const play = h("button", { type: "button", class: "btn", onclick: () => timer ? stop() : start() }, "Play");
    function stop() { clearInterval(timer); timer = null; play.textContent = "Play"; }
    function start() {
      if (i >= frames.length - 1) go(0);
      play.textContent = "Pause";
      timer = setInterval(() => {
        if (!el.isConnected) return stop();
        if (i >= frames.length - 1) return stop();
        go(i + 1);
      }, speed);
    }
    function go(n) {
      i = Math.max(0, Math.min(frames.length - 1, n));
      stage.replaceChildren();
      draw(stage, frames[i], i);
      say.innerHTML = caption ? caption(frames[i], i) : "";
      count.textContent = `${label} ${i + 1} of ${frames.length}`;
      slider.value = i;
      back.disabled = i === 0;
      next.disabled = i === frames.length - 1;
    }
    el.replaceChildren(stage, say, h("div", { class: "bar" }, back, next, play, slider, count));
    go(0);
    return { go, stop };
  }

  return {
    topics, labs, problems, logic, h, s, esc, rng, store, stepper,
    topic(t) { topics.push(t); topics.sort((a, b) => a.n - b.n); },
    lab(l) { labs.push(l); },
    problem(p) { problems.push(p); }
  };
})();
