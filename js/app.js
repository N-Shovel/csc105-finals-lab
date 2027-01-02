/* Pages and routing. Study rules live in study.js, content in topics/, visualizers in labs/. */
{
  const { h, s: svg, esc, topics, labs, problems, store, study, rng, icons } = CSC;
  const main = document.getElementById("main");
  const EXAM = new Date("2027-01-04T08:00:00+08:00");
  const PLAN = [
    { day: "2026-12-31", name: "Thu, Dec 31", tasks: [["Learn Assembly", "#/learn/asm"], ["Learn MARIE, run every example", "#/learn/marie"], ["Problem set Part I", "#/set/I"], ["Flashcards: MARIE", "#/cards/marie"]] },
    { day: "2027-01-01", name: "Fri, Jan 1", tasks: [["Learn ISA", "#/learn/isa"], ["Learn Pipelining, draw 3 diagrams", "#/learn/pipeline"], ["Flashcards due today", "#/cards"], ["Quiz: ISA and Pipelining", "#/quiz/isa,pipeline"]] },
    { day: "2027-01-02", name: "Sat, Jan 2", tasks: [["Learn Operating systems", "#/learn/os"], ["Learn Disk and RAID", "#/learn/storage"], ["Problem set Part II", "#/set/II"], ["Flashcards due today", "#/cards"]] },
    { day: "2027-01-03", name: "Sun, Jan 3", tasks: [["Learn Memory", "#/learn/memory"], ["Mock final, timed", "#/quiz/mock"], ["Redo what you missed", "#/quiz/weak"], ["Read the cheat sheet, sleep early", "#/sheet"]] }
  ];
  const ABC = ["a", "b", "c", "d"];
  const pct = x => Math.round(x * 100) + "%";
  const topicOf = id => topics.find(t => t.id === id);
  const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  let leave = null; // cleanup for the page being left (timers, key handlers)

  const page = (...kids) => { const w = h("div", { class: "wrap" }, ...kids); main.replaceChildren(w); return w; };
  const keys = fn => {
    const on = e => { if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest("input,select,textarea")) fn(e); };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  };
  const link = (href, text, cls = "btn") => h("a", { class: cls, href }, text);

  /* ---------- Home ---------- */
  function untilExam() {
    const ms = EXAM - Date.now();
    if (ms <= 0) return ["Good luck", "Exam time has started"];
    const d = Math.floor(ms / 864e5), hr = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
    return [d ? `${d}d ${hr}h` : `${hr}h ${m}m`, "until the final"];
  }
  function home() {
    const n = study.next();
    const overall = topics.reduce((sum, t) => sum + study.mastery(t).all, 0) / topics.length;
    const dueCount = study.due(study.cards()).length;
    const big = h("strong", {}), small = h("span", { class: "left" });
    const tick = () => { [big.textContent, small.textContent] = untilExam(); };
    tick();
    const timer = setInterval(tick, 3e4);
    leave = () => clearInterval(timer);

    const bar = share => h("span", { class: "pinbar" }, h("i", { style: `width:${pct(share)}` }));
    const left = topics.map(t => {
      const m = study.mastery(t).all;
      return h("li", {}, h("a", { class: "pin", href: "#/learn/" + t.id },
        h("span", { class: "tag" }, h("b", {}, t.short), h("small", {}, `${t.ps.length || "No"} set items, ${pct(m)} mastered`),
          bar(m)),
        h("span", { class: "leg" }, String(t.n))));
    });
    const tools = [["Problem set", "All 62 items explained", "#/set", "set"], ["Mock final", "60 items, timed", "#/quiz/mock", "mock"], ["Quiz", "Pick topics and length", "#/quiz", "quiz"], ["Flashcards", `${dueCount} due now`, "#/cards", "cards"], ["Practice", "Endless worked problems", "#/practice", "practice"], ["Labs", `${labs.length} visualizers`, "#/labs", "labs"], ["Cheat sheet", "Last-day review", "#/sheet", "sheet"]];
    const right = tools.map(([a, b, href, icon], i) => h("li", {}, h("a", { class: "pin", href },
      h("span", { class: "tag" }, svg("svg", { class: "icon", viewBox: "0 0 24 24", "aria-hidden": "true" }, svg("path", { d: icons[icon] })), h("b", {}, a), h("small", {}, b)), h("span", { class: "leg" }, String(14 - i)))));

    const today = new Date().toLocaleDateString("en-CA");
    main.replaceChildren(
      h("section", { class: "hero" }, h("div", { class: "wrap" },
        h("div", { class: "hero-head" },
          h("h1", {}, "Computer architecture final"),
          h("p", {}, "Monday, January 4, 8:00 to 10:00 AM. Face to face, multiple choice.")),
        h("div", { class: "dip" },
          h("ul", { class: "pins l", "aria-label": "Topics" }, left),
          h("div", { class: "body" }, big, small, h("span", { class: "when" }, `Overall mastery ${pct(overall)}`, bar(overall)), link("#/learn/" + n.t.id, "Study " + n.t.short), link("#/game", "Play the repair game", "play")),
          h("ul", { class: "pins r", "aria-label": "Tools" }, right)))),
      h("div", { class: "wrap" },
        h("section", { class: "section" }, h("h2", {}, "Four days, one plan"),
          h("p", {}, "Heavier topics come first. Tick a task when it is done. The bars fill as you read, recall cards and answer questions correctly."),
          h("div", { class: "plan" }, PLAN.map(d => h("div", { class: "day" + (d.day === today ? " today" : "") }, h("h3", {}, d.name),
            d.tasks.map(([text, href], i) => {
              const id = d.day + i, a = h("a", { href, class: store.data.plan[id] ? "done" : "" }, text);
              return h("label", {}, h("input", { type: "checkbox", "aria-label": "Done: " + text, checked: !!store.data.plan[id], onchange: e => { store.data.plan[id] = e.target.checked; store.save(); a.className = e.target.checked ? "done" : ""; } }), a);
            }))))),
        h("section", { class: "section" }, h("h2", {}, "How to use this to score high"),
          h("ol", { html: `<li>Read a topic once with the highlights on.</li><li>Turn on <b>Cover highlights</b> and say each hidden word before you tap it.</li><li>Run the lab. Predict, then press Next step.</li><li>Answer the problem-set items for that topic without looking at notes.</li><li>Come back to the flashcards later the same day and again the next day.</li><li>On January 3, take the mock final, then redo only what you missed.</li>` })),
        h("section", { class: "section" }, h("h2", {}, "Your progress"),
          h("p", {}, "Saved in this browser only. Your phone and your laptop keep separate progress."),
          h("button", { type: "button", class: "btn", onclick: e => { if (e.target.dataset.sure) { store.reset(); home(); } else { e.target.dataset.sure = 1; e.target.textContent = "Press again to erase all progress"; } } }, "Reset progress"))));
  }

  /* ---------- Learn ---------- */
  function learnIndex() {
    page(h("h1", {}, "Learn"), h("p", { class: "lede" }, "Seven topics. The count is how many problem-set items each one covers, so you know where the points are."),
      h("div", { class: "cardlist" }, topics.map(t => h("a", { href: "#/learn/" + t.id }, h("span", { class: "no" }, String(t.n)),
        h("span", {}, h("b", {}, t.title), h("span", { class: "soft" }, `${t.ps.length ? t.ps.length + " problem-set items" : "In the handouts, not in the problem set"}. ${t.source}`)),
        h("span", { class: "pct" }, pct(study.mastery(t).all))))));
  }
  function mountLab(id) {
    const l = labs.find(x => x.id === id);
    if (!l) return null;
    const body = h("div", { class: "lab-body" });
    const box = h("section", { class: "lab", id: "lab-" + l.id }, h("header", {}, h("h3", {}, l.title), h("p", { html: l.blurb })), body);
    try { l.mount(body); } catch (err) { console.error(err); body.textContent = "This lab could not start: " + err.message; }
    return box;
  }
  const PENS = { // name, why this colour is used, tip shown on the colour key
    s: ["Subject", "what this is about", "Find it first. Then ask what it does and what makes it different."],
    p: ["Predicate", "what the subject is or does", "This is the definition or the job. Many questions give you this and ask for the subject."],
    u: ["Unique", "what sets the subject apart", "This is the clue that separates look-alike choices."],
    t: ["Exam trap", "easy to get wrong", "A common wrong idea, or the words that lead you to it."],
    n: ["Number or formula", "memorize it exactly", "Values, sizes and rules that you need for calculations."]
  };
  const penOf = m => PENS[m.className[0]].slice(0, 2).join(": ");
  const pens = hint => h("div", { class: "pens" }, Object.entries(PENS).map(([k, [name, , tip]]) => h("mark", { class: k, "data-why": tip }, name)), hint);

  /* Every highlight explains itself on hover, focus or tap. One bubble serves the whole site. */
  const reason = h("div", { class: "reason", role: "tooltip", hidden: true }), gap = 8;
  let asked = null, wait = 0;
  document.body.append(reason);
  const hush = () => { clearTimeout(wait); asked?.classList.remove("asked"); asked = null; reason.hidden = true; };
  const place = () => {
    if (!asked) return;
    const line = asked.getClientRects()[0], top = document.querySelector(".top").offsetHeight;
    const away = !line || line.bottom < top || line.top > innerHeight;
    reason.style.visibility = away ? "hidden" : ""; // Tab can reach a highlight before the page has scrolled to it
    if (away) return;
    const { width, height } = reason.getBoundingClientRect(), above = line.top - height - gap;
    reason.style.left = Math.max(gap, Math.min(line.left, document.documentElement.clientWidth - width - gap)) + "px";
    reason.style.top = (above > top ? above : asked.getBoundingClientRect().bottom + gap) + "px";
  };
  const hidden = m => m.closest(".covered") && !m.matches(".s, .shown");
  const explain = m => {
    clearTimeout(wait);
    if (m === asked || hidden(m)) return;
    hush();
    asked = m; m.classList.add("asked");
    reason.style.setProperty("--pen", getComputedStyle(m).backgroundColor);
    reason.replaceChildren(h("b", {}, penOf(m)), m.dataset.why);
    reason.hidden = false; reason.style.left = "0"; place();
  };
  const marked = e => e.target.closest?.("mark[data-why]");
  let at = "";
  const moved = e => at !== (at = e.screenX + "," + e.screenY);
  document.addEventListener("pointermove", moved, { passive: true });
  document.addEventListener("pointerover", e => {
    const still = !moved(e); // Tab scrolls the page under a resting mouse, and that must not take the bubble away
    if (e.pointerType === "touch" || still && asked?.matches(":focus-visible")) return;
    const m = marked(e);
    clearTimeout(wait);
    if (m) wait = setTimeout(explain, asked ? 0 : 120, m);
    else if (asked && !reason.contains(e.target)) wait = setTimeout(hush, 200); // time to move the pointer onto the bubble
  });
  document.addEventListener("focusin", e => { const m = marked(e); if (!m) hush(); else if (m.matches(":focus-visible")) explain(m); });
  document.addEventListener("click", e => { const m = marked(e); if (m) explain(m); });
  document.addEventListener("pointerdown", e => { if (!marked(e) && !reason.contains(e.target)) hush(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hush(); });
  document.addEventListener("scroll", place, { passive: true, capture: true });
  window.addEventListener("resize", place);
  const reachable = root => root.querySelectorAll("mark[data-why]").forEach(m => { m.tabIndex = 0; m.setAttribute("aria-description", penOf(m) + ". " + m.dataset.why); });

  /* Problem set to notes. CSC.proof names the passages that support an item; aim() outlines them and scrolls to the first. */
  const squash = s => s.replace(/\s+/g, "");
  const backTo = {}; // item: the page its notes link was opened from
  function notesLinks(q) {
    const proof = CSC.proof[q.n];
    if (!proof) return link("#/learn/" + q.topic, "Read the notes", "");
    const leaving = () => {
      const [name, filter = ""] = location.hash.slice(2).split("/");
      if (name === "set" || name === "solved") history.replaceState(null, "", backTo[q.n] = `#/${name}/${filter}/${q.n}`); // the browser's Back button lands on this item too
      else backTo[q.n] = name === "quiz" && store.data.session ? "#/quiz" : null;
    };
    return h("div", { class: "row" }, Object.keys(proof).map((part, i) => h("a", { class: "btn", href: `#/learn/${q.topic}/${part}/${q.n}`, onclick: leaving },
      (i ? "Also: " : "See it in the notes: ") + topicOf(q.topic).sections.find(s => s.id === part).title)));
  }
  function aim(id, part, n) {
    const section = document.getElementById("s-" + part), q = topicOf(id).ps.find(x => x.n === n);
    if (!q || !section) return section?.scrollIntoView();
    const notes = section.parentElement, proof = CSC.proof[n];
    notes.querySelectorAll(".here").forEach(x => x.classList.remove("here"));
    notes.querySelector(".support")?.remove();
    const find = key => {
      const all = [...document.getElementById("s-" + key).querySelectorAll(":scope > div :is(p, li, tr, pre, .note)")];
      return proof[key].map(start => all.find(x => squash(x.textContent).startsWith(squash(start)))).filter(Boolean);
    };
    Object.keys(proof).flatMap(find).forEach(x => x.classList.add("here"));
    const back = backTo[n] || `#/solved/${id}/${n}`;
    notes.append(h("aside", { class: "support", "aria-label": "The problem these notes support" },
      h("p", {}, h("b", {}, `Part ${n.replace("-", ", item ")}. `), h("span", { html: q.q })),
      h("p", {}, "Answer: ", h("b", { html: q.c[q.a] })),
      h("div", { class: "row" }, link(back, back === "#/quiz" ? "Back to your quiz" : "Back to the problem", "btn primary"),
        Object.keys(proof).filter(key => key !== part).map(key => link(`#/learn/${id}/${key}/${n}`, "Also: " + topicOf(id).sections.find(s => s.id === key).title)))));
    (proof[part] && find(part)[0] || section).scrollIntoView({ block: "center", behavior: "instant" });
  }
  const toItem = n => document.getElementById("q-" + n)?.scrollIntoView({ behavior: "instant" });

  function learn(id, part, n) {
    const t = topicOf(id);
    if (!t) return learnIndex();
    const readKey = s => t.id + "/" + s.id;
    const used = new Set(t.sections.map(s => s.lab).filter(Boolean));
    const tocLinks = t.sections.map(s => h("a", { href: `#/learn/${t.id}/${s.id}`, class: store.data.read[readKey(s)] ? "read" : "" }, s.title));
    const notes = h("div", { class: "notes" }, t.sections.map((s, i) => h("section", { class: "part", id: "s-" + s.id },
      h("h2", {}, s.title), h("div", { html: s.html }), s.lab && mountLab(s.lab),
      h("label", {}, h("input", { type: "checkbox", checked: !!store.data.read[readKey(s)], onchange: e => { store.data.read[readKey(s)] = e.target.checked; store.save(); tocLinks[i].className = e.target.checked ? "read" : ""; } }), "I can explain this part"))));
    const veil = (m, on) => { // the reason gives the answer away, so it goes too
      if (on) { m.setAttribute("role", "button"); m.setAttribute("aria-label", "Hidden answer. Press Enter to show it"); m.removeAttribute("aria-description"); }
      else { ["role", "aria-label"].forEach(a => m.removeAttribute(a)); m.setAttribute("aria-description", penOf(m) + ". " + m.dataset.why); }
    };
    const cover = h("button", { type: "button", class: "btn", "aria-pressed": "false", onclick: () => {
      const on = notes.classList.toggle("covered");
      cover.setAttribute("aria-pressed", on);
      cover.textContent = on ? "Show highlights" : "Cover highlights";
      hush();
      notes.querySelectorAll("mark:not(.s)").forEach(m => { m.classList.remove("shown"); veil(m, on); });
    } }, "Cover highlights");
    const tap = e => { const m = marked(e); if (m && hidden(m)) { m.classList.add("shown"); veil(m, false); } };
    notes.addEventListener("click", tap);
    notes.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("mark")) { e.preventDefault(); tap(e); explain(e.target); } });

    const after = topics[topics.indexOf(t) + 1];
    page(h("div", { class: "learn" },
      h("nav", { class: "toc", "aria-label": "Parts of this topic" }, h("h2", { style: "font-size:19px;margin-bottom:6px" }, t.short), tocLinks),
      h("article", {},
        h("h1", {}, t.title), h("p", { class: "lede", html: t.intro }),
        pens([cover, h("p", {}, "Point at any highlight, or tap it, to see why it is marked. Cover highlights leaves the subject and hides the rest, so you can say it first.")]),
        notes,
        labs.filter(l => l.topic === t.id && !used.has(l.id)).map(l => mountLab(l.id)),
        h("section", { class: "part" }, h("h2", {}, "Check yourself on " + t.short),
          h("p", {}, "Do these without scrolling up."),
          h("div", { class: "row" }, link("#/quiz/" + t.id, "Quiz this topic", "btn primary"), link("#/cards/" + t.id, "Flashcards"), t.ps.length ? link("#/set/" + t.id, `${t.ps.length} problem-set items`) : null, link("#/practice", "Practice problems"), after ? link("#/learn/" + after.id, "Next: " + after.short) : null)),
        h("section", { class: "part" }, h("h2", {}, "Sources"), h("p", { class: "soft" }, t.source + "."),
          h("ul", {}, t.refs.map(([text, u]) => h("li", {}, h("a", { href: u, target: "_blank", rel: "noopener" }, text))))))));
    reachable(main);
    if (part) aim(id, part, n);
  }

  /* ---------- Labs ---------- */
  function labsPage(id) {
    const l = labs.find(x => x.id === id);
    if (l) {
      const box = mountLab(id);
      box.querySelector("h3").remove(); // the page title already says it
      return page(h("p", {}, h("a", { href: "#/labs" }, "All labs")), h("h1", {}, l.title), box, h("p", {}, link("#/learn/" + l.topic, "Notes for " + topicOf(l.topic).short)));
    }
    page(h("h1", {}, "Labs"), h("p", { class: "lede" }, "Change something, guess what happens, then step through it."),
      h("div", { class: "cardlist" }, [...labs].sort((a, b) => topicOf(a.topic).n - topicOf(b.topic).n).map(x => h("a", { href: "#/labs/" + x.id }, h("span", { class: "no" }, String(topicOf(x.topic).n)),
        h("span", {}, h("b", {}, x.title), h("span", { class: "soft", html: x.blurb })), h("span", { class: "soft" }, topicOf(x.topic).short)))));
  }

  /* ---------- Practice ---------- */
  /* One problem with its form, steps and picture. choose() returns the generator for each new problem.
     after(right, clean), used by the game, runs on every check and returns text to add to the result. */
  function workbench(slot, choose, after) {
    const fresh = () => {
      const p = choose(), q = p.make(rng(seed()));
      let clean = true, shown = 0, scored = false;
      const out = h("p", { role: "status", class: "stem" });
      const inputs = q.fields.map((f, i) => {
        const name = "f" + i;
        const input = f.kind === "choice" ? h("select", { id: name, required: !!after }, h("option", { value: "" }, "Choose"), f.options.map(o => h("option", { value: o }, o)))
          : h("input", { type: "text", id: name, autocomplete: "off", inputmode: f.kind === "num" ? "text" : null, required: !!after });
        return { f, input, box: h("label", { class: "field", for: name }, h("span", { html: f.label }), input) };
      });
      const steps = h("ol", { class: "steps" }), pic = h("div", { class: "stage" });
      const more = h("button", { type: "button", class: "btn", onclick: () => {
        clean = false;
        if (shown < q.steps.length) steps.append(h("li", { html: q.steps[shown++] }));
        if (shown === q.steps.length) { more.disabled = true; more.textContent = "Full solution shown"; if (!pic.childNodes.length) q.draw(pic); }
        else more.textContent = `Show next step (${shown} of ${q.steps.length})`;
      } }, "Show first step");
      const form = h("form", { onsubmit: e => {
        e.preventDefault();
        const marks = inputs.map(({ f, input, box }) => { const ok = study.check(f, input.value); box.classList.toggle("ok", ok); box.classList.toggle("no", !ok); input.setAttribute("aria-invalid", !ok); return ok; });
        const all = marks.every(Boolean);
        out.textContent = all ? (clean ? "Correct." : "Correct, with help. Try a new one without the steps.") : `${marks.filter(Boolean).length} of ${marks.length} correct. Check the red box, or show the first step.`;
        if (all && clean && !scored) { scored = true; store.data.solved[p.id] = (store.data.solved[p.id] || 0) + 1; store.save(); }
        if (after) out.append(" " + after(all, clean));
        if (all) while (shown < q.steps.length) more.click();
      } }, h("div", { class: "ans" }, inputs.map(x => x.box), h("button", { class: "btn primary" }, "Check")));
      slot.replaceChildren(h("div", { class: "item", html: q.html }), h("div", { class: "item" }, form, out), h("div", { class: "row", style: "margin-top:18px" }, more, h("button", { type: "button", class: "btn", onclick: fresh }, "New problem")), steps, pic);
    };
    fresh();
  }
  function practice(id) {
    const p = problems.find(x => x.id === id);
    if (!p) return page(h("h1", {}, "Practice problems"), h("p", { class: "lede" }, "New numbers every time. Work it out on paper, type your answer, then compare with the drawn solution."),
      h("div", { class: "cardlist" }, [...problems].sort((a, b) => topicOf(a.topic).n - topicOf(b.topic).n).map(x => h("a", { href: "#/practice/" + x.id }, h("span", { class: "no" }, String(topicOf(x.topic).n)),
        h("b", {}, x.title), h("span", { class: "pct" }, store.data.solved[x.id] ? `${store.data.solved[x.id]} solved` : "")))));
    const slot = h("div", {});
    page(h("p", {}, h("a", { href: "#/practice" }, "All practice problems")), h("h1", {}, p.title), slot, h("p", {}, link("#/learn/" + p.topic, "Notes for " + topicOf(p.topic).short)));
    workbench(slot, () => p);
  }

  /* ---------- Game ---------- */
  const { PARTS, start: newGame, answer, over } = CSC.logic.game;
  let match = newGame(); // kept while the tab is open, so reading the notes does not lose the game
  function game() {
    let view = null, gone = false;
    leave = () => { gone = true; view?.dispose(); };
    const say = h("p", { role: "status", class: "say" }), heat = h("i", {}), hot = h("b", {});
    const again = h("button", { type: "button", class: "btn", onclick: () => { match = newGame(); refresh(); } });
    const buttons = PARTS.map(p => {
      const state = h("small", {}), t = topicOf(p.topic);
      return { p, state, el: h("button", { type: "button", class: "partbtn", onclick: () => open(p.topic) }, h("span", { class: "no" }, String(t.n)), h("span", {}, h("b", {}, p.name), h("small", {}, t.short)), state) };
    }).sort((a, b) => topicOf(a.p.topic).n - topicOf(b.p.topic).n);
    const title = h("h1", { id: "job" }), slot = h("div", {}), notes = h("p", {});
    const job = h("dialog", { class: "job", "aria-labelledby": "job", onclose: () => refresh() },
      h("header", {}, title, h("button", { type: "button", class: "btn", onclick: () => job.close() }, "Back to the computer")), slot, notes);
    const stage = h("div", { class: "rig" }, h("p", { class: "soft" }, "Loading the 3D view..."));

    function refresh() {
      const end = over(match), n = Object.keys(match.fixed).length;
      heat.style.width = match.heat + "%";
      hot.textContent = `Heat ${match.heat}%`;
      say.textContent = end === "won" ? `You repaired all ${PARTS.length} parts. The computer runs again.`
        : end === "lost" ? `The computer overheated with ${n} of ${PARTS.length} parts repaired. Start over to try again.`
        : `${n} of ${PARTS.length} parts repaired. ${n ? "Pick the next one." : "Pick a part to start."}`;
      again.textContent = end === "won" ? "Play again" : "Start over";
      again.classList.toggle("primary", !!end);
      buttons.forEach(({ p, el, state }) => {
        const ok = !!match.fixed[p.topic];
        el.classList.toggle("ok", ok);
        el.setAttribute("aria-disabled", ok || !!end); // not disabled: that would drop the keyboard focus when the dialog closes
        state.textContent = ok ? "Works" : "Dead";
      });
      view?.show(match);
    }
    function open(topic) {
      if (over(match) || match.fixed[topic]) return;
      const part = PARTS.find(p => p.topic === topic), t = topicOf(topic);
      const list = rng(seed()).shuffle(problems.filter(x => x.topic === topic));
      let i = 0;
      title.textContent = "Repair: " + part.name;
      notes.replaceChildren(link("#/learn/" + topic, "Notes for " + t.short, ""), " Your game waits here.");
      workbench(slot, () => list[i++ % list.length], (right, clean) => {
        if (over(match) || match.fixed[topic]) return "";
        answer(match, topic, right, clean);
        if (match.fixed[topic]) return `${part.name} works again. Heat is ${match.heat}%.`;
        if (over(match)) return "The computer overheated. Read the solution, then go back and start over.";
        return right ? "" : `Heat is now ${match.heat}%.`;
      });
      job.showModal();
    }

    page(h("h1", {}, "Repair the computer"),
      h("p", { class: "lede" }, "Seven parts are dead, one for each topic. Solve a part's problem on your own to repair it. A wrong answer adds 20% heat and a repair removes 10%. At 100% the computer overheats."),
      h("div", { class: "hud" }, h("div", { class: "heat" }, hot, h("span", { class: "meter" }, heat)), say, again),
      stage, h("div", { class: "partlist", role: "group", "aria-label": "Parts" }, buttons.map(b => b.el)), job);
    refresh();
    CSC.scene(stage, open).then(v => { if (gone) return v.dispose(); view = v; v.show(match); },
      () => { if (!gone) stage.replaceChildren(h("p", { class: "soft" }, "The 3D view could not load. It needs internet and WebGL. You can still play with the buttons below.")); });
  }

  /* ---------- Flashcards ---------- */
  function cardsPage(topicId) {
    const all = study.cards(topicOf(topicId) ? topicId : null);
    let queue = study.due(all), flipped = false, good = 0, seen = 0;
    const slot = h("div", { style: "display:grid;gap:16px;max-width:760px" });
    const pick = h("select", { id: "deck", onchange: e => location.hash = "#/cards/" + e.target.value }, h("option", { value: "" }, "All topics"), topics.map(t => h("option", { value: t.id, selected: t.id === topicId }, t.title)));
    const show = () => {
      const c = queue[0];
      if (!c) {
        const known = all.filter(x => (store.data.cards[x.id]?.box || 0) >= study.KNOWN).length;
        slot.replaceChildren(h("h2", {}, seen ? "Deck finished for now" : "Nothing due right now"), h("p", {}, `${known} of ${all.length} cards are known. Cards you got right come back in a few hours, then the next day. That gap is what makes them stick.`),
          h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: () => { queue = rng(seed()).shuffle(all); show(); } }, "Go through all of them anyway"), link("#/quiz/" + (topicId || "weak"), "Take a quiz", "btn primary")));
        return;
      }
      const card = h("button", { type: "button", class: "flash" + (flipped ? " back" : ""), onclick: flip, "aria-live": "polite" },
        h("span", { class: "q", html: c.front }), flipped ? h("p", { class: "a", html: "<br>" + c.back }) : h("small", {}, "Say the answer out loud, then tap the card"));
      slot.replaceChildren(h("p", { class: "count" }, `${queue.length} left, ${good} right so far. ${topicOf(c.topic).short}`), card,
        flipped ? h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: () => grade(false) }, "Missed it"), h("button", { type: "button", class: "btn primary", onclick: () => grade(true) }, "Got it"), h("span", { class: "soft", html: "Keys: <kbd>1</kbd> missed, <kbd>2</kbd> got it" })) : h("p", { class: "soft", html: "Keys: <kbd>Space</kbd> to flip" }));
    };
    const flip = () => { flipped = !flipped; show(); slot.querySelector(".flash").focus({ preventScroll: true }); };
    const grade = ok => {
      const c = queue.shift();
      study.grade(c.id, ok); seen++;
      if (ok) good++; else queue.splice(Math.min(4, queue.length), 0, c);
      flipped = false; show(); slot.querySelector(".flash")?.focus({ preventScroll: true });
    };
    leave = keys(e => {
      if (e.key === " " && !e.target.closest("button,a") && queue[0]) { e.preventDefault(); flip(); }
      if (flipped && e.key === "1") grade(false);
      else if (flipped && e.key === "2") grade(true);
    });
    page(h("h1", {}, "Flashcards"), h("p", { class: "lede" }, "Answer before you flip. Be strict with yourself: half right is missed."), h("label", { class: "field", for: "deck", style: "max-width:360px;margin-bottom:20px" }, "Deck", pick), slot);
    show();
  }

  /* ---------- Questions (quiz and problem set) ---------- */
  function question(q, { order = [0, 1, 2, 3], picked = null, feedback = true, label, onpick, solved = false }) {
    const box = h("div", { class: "item", id: q.n && "q-" + q.n });
    const draw = () => {
      const done = picked != null && feedback;
      box.replaceChildren(
        h("p", { class: "src" }, label),
        h("div", { class: "stem", html: q.q }), q.code ? h("pre", {}, q.code) : "",
        h("div", { class: "opts" }, order.map((ci, pos) => h(solved ? "div" : "button", {
          ...!solved && { type: "button", disabled: done, "aria-pressed": String(picked === ci), onclick: () => { picked = ci; onpick?.(ci); draw(); } },
          class: "opt" + (done && ci === q.a ? " right" : done && ci === picked ? " wrong" : picked === ci ? " picked" : "")
        }, h("span", { class: "l" }, ABC[pos]), h("span", {}, h("span", { html: q.c[ci] }), done && ci === q.a ? h("small", {}, h("b", {}, "Correct answer")) : done && q.not[ci] ? [q.is && h("small", {}, "Describes: ", h("b", {}, q.is[ci])), h("small", { html: (ci === picked ? "<b>Your answer.</b> " : "") + q.not[ci] })] : "")))),
        done ? h("div", { class: "why", role: solved ? null : "status" }, h("p", { html: `<b>${solved ? "Solution." : picked === q.a ? "Correct." : "Not quite."}</b> ` + q.why }), q.trap ? h("p", { html: '<mark class="t">Exam trap</mark> ' + q.trap }) : "", notesLinks(q)) : "");
    };
    draw();
    return box;
  }

  /* ---------- Quiz ---------- */
  function quizSetup(arg) {
    const saved = store.data.session;
    if (arg === "mock") return saved?.mock ? runQuiz(saved) : start({ list: study.mock(60, rng(seed())), exam: true, minutes: 120, mock: true });
    const chosen = topics.filter(t => (arg || "").split(",").includes(t.id)).map(t => t.id);
    const box = (name, value, text, on, type = "radio") => h("label", { style: "display:flex;gap:10px;align-items:center;min-height:38px" }, h("input", { type, name, value, checked: on }), text);
    const form = h("form", { class: "setup", onsubmit: e => {
      e.preventDefault();
      const f = new FormData(form);
      const list = study.build({ topicIds: f.getAll("t"), source: f.get("src"), count: +f.get("n"), r: rng(seed()) });
      if (!list.length) { msg.textContent = f.getAll("t").length ? "No questions match. Choose another source or more topics." : "Choose at least one topic."; return; }
      start({ list, exam: f.get("mode") === "exam", minutes: Math.max(5, Math.round(list.length * 1.5)) });
    } },
      h("fieldset", {}, h("legend", {}, "Topics"), topics.map(t => box("t", t.id, t.title, !chosen.length || chosen.includes(t.id), "checkbox"))),
      h("fieldset", {}, h("legend", {}, "Questions"), box("src", "all", "Everything", arg !== "weak"), box("src", "set", "Problem-set items only"), box("src", "new", "New questions only"), box("src", "weak", "Only what I missed or have not tried", arg === "weak")),
      h("fieldset", {}, h("legend", {}, "How many"), box("n", "10", "10", true), box("n", "25", "25"), box("n", "999", "All that match")),
      h("fieldset", {}, h("legend", {}, "Mode"), box("mode", "learn", "Learn: explanation after each answer", true), box("mode", "exam", "Exam: timed, results at the end")),
      h("div", { class: "row" }, h("button", { class: "btn primary" }, "Start quiz"), link("#/quiz/mock", "Take the mock final instead")));
    const msg = h("p", { role: "status" });
    page(h("h1", {}, "Quiz"), saved ? h("div", { class: "note must" }, h("p", {}, `You have an unfinished ${saved.mock ? "mock final" : "quiz"}.`), h("div", { class: "row" }, h("button", { type: "button", class: "btn primary", onclick: () => runQuiz(saved) }, "Continue it"), h("button", { type: "button", class: "btn", onclick: () => { delete store.data.session; store.save(); quizSetup(arg); } }, "Throw it away"))) : "",
      h("p", { class: "lede" }, "Choices are shuffled every time, so you learn the idea and not the letter."), form, msg);
  }
  function start({ list, exam, minutes, mock = false }) {
    const r = rng(seed());
    const s = { ids: list.map(q => q.id), orders: list.map(() => r.shuffle([0, 1, 2, 3])), picks: list.map(() => null), i: 0, exam, mock, end: exam ? Date.now() + minutes * 6e4 : null };
    store.data.session = s; store.save();
    runQuiz(s);
  }
  function runQuiz(s) {
    leave?.(); leave = null;
    const all = study.bank(), list = s.ids.map(id => all.find(q => q.id === id));
    if (list.some(q => !q)) { delete store.data.session; store.save(); return quizSetup(); }
    let timer = null, off = null;
    const clock = h("span", { class: "count" });
    const finish = () => {
      clearInterval(timer); off?.(); leave = null;
      if (s.exam) list.forEach((q, i) => { if (s.picks[i] != null) study.record(q.id, s.picks[i] === q.a); });
      delete store.data.session; store.save();
      results(s, list);
    };
    const go = n => { s.i = Math.max(0, Math.min(list.length - 1, n)); store.save(); draw(); window.scrollTo({ top: 0, behavior: "instant" }); };
    const draw = () => {
      const i = s.i, last = i === list.length - 1, answered = s.picks.filter(p => p != null).length;
      page(h("div", { class: "row", style: "justify-content:space-between" }, h("span", { class: "count" }, `Question ${i + 1} of ${list.length}, ${answered} answered`), clock),
        h("div", { class: "meter", style: "margin-top:8px" }, h("i", { style: `width:${100 * answered / list.length}%` })),
        question(list[i], { order: s.orders[i], picked: s.picks[i], feedback: !s.exam, label: topicOf(list[i].topic).short, onpick: ci => { const first = s.picks[i] == null; s.picks[i] = ci; if (!s.exam && first) study.record(list[i].id, ci === list[i].a); store.save(); } }),
        h("div", { class: "row", style: "margin-top:20px" }, h("button", { type: "button", class: "btn", disabled: i === 0, onclick: () => go(i - 1) }, "Back"),
          last ? h("button", { type: "button", class: "btn primary", onclick: finish }, "Finish and see results") : h("button", { type: "button", class: "btn primary", onclick: () => go(i + 1) }, "Next"),
          s.exam && !last ? h("button", { type: "button", class: "btn", onclick: () => { const open = s.picks.indexOf(null); open < 0 ? go(list.length - 1) : go(open); } }, "First unanswered") : "",
          h("span", { class: "soft", html: "Keys: <kbd>1</kbd> to <kbd>4</kbd>, then <kbd>Enter</kbd>" })));
    };
    if (s.end) {
      const tick = () => { const left = Math.max(0, s.end - Date.now()); clock.textContent = `${Math.floor(left / 6e4)}:${String(Math.floor(left / 1e3) % 60).padStart(2, "0")} left`; if (!left) finish(); };
      timer = setInterval(tick, 1000); clock.textContent = "";
    }
    off = keys(e => {
      const n = "1234".indexOf(e.key) >= 0 ? +e.key - 1 : "abcd".indexOf(e.key.toLowerCase());
      if (n >= 0 && e.key.length === 1) main.querySelectorAll(".opt")[n]?.click();
      else if (e.key === "Enter" && !e.target.closest("button,a") && s.picks[s.i] != null) main.querySelector(".btn.primary")?.click();
    });
    leave = () => { clearInterval(timer); off(); };
    draw();
  }
  function results(s, list) {
    const right = list.filter((q, i) => s.picks[i] === q.a).length;
    if (s.mock) { store.data.mocks.push({ when: Date.now(), right, of: list.length }); store.save(); }
    const by = topics.map(t => { const mine = list.map((q, i) => [q, s.picks[i]]).filter(([q]) => q.topic === t.id); return { t, n: mine.length, ok: mine.filter(([q, p]) => p === q.a).length }; }).filter(x => x.n).sort((a, b) => a.ok / a.n - b.ok / b.n);
    const wrong = list.map((q, i) => ({ q, i })).filter(({ q, i }) => s.picks[i] !== q.a);
    page(h("h1", {}, s.mock ? "Mock final result" : "Quiz result"), h("p", { class: "score" }, `${right} / ${list.length}`),
      h("p", { class: "lede" }, wrong.length ? `Weakest here: ${by[0].t.title}. Read that part again, then retry only the ones you missed.` : "Every answer right. Try the mock final or a topic you have not opened."),
      h("div", { class: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Topic"), h("th", {}, "Score"), h("th", { style: "width:45%" }, ""))), h("tbody", {}, by.map(x => h("tr", {}, h("td", {}, h("a", { href: "#/learn/" + x.t.id }, x.t.short)), h("td", {}, `${x.ok} / ${x.n}`), h("td", {}, h("div", { class: "meter" }, h("i", { style: `width:${100 * x.ok / x.n}%` })))))))),
      h("div", { class: "row" }, wrong.length ? h("button", { type: "button", class: "btn primary", onclick: () => start({ list: wrong.map(w => w.q), exam: false }) }, `Retry the ${wrong.length} I missed`) : "", link("#/quiz", "New quiz")),
      wrong.length ? h("h2", { class: "section" }, "Review") : "",
      wrong.map(({ q, i }) => question(q, { order: s.orders[i], picked: s.picks[i] ?? -1, label: topicOf(q.topic).short + (s.picks[i] == null ? ", not answered" : "") })));
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  /* ---------- Problem set ---------- */
  const setLabel = q => `Part ${q.n.replace("-", ", item ")}. ${topicOf(q.topic).short}`;
  function setItems(filter) {
    const all = study.bank().filter(q => q.set).sort((a, b) => (a.n.split("-")[0].length - b.n.split("-")[0].length) || (+a.n.split("-")[1] - +b.n.split("-")[1]));
    return all.filter(q => !filter || q.n.startsWith(filter + "-") || q.topic === filter);
  }
  function setChips(base, filter) {
    const chip = (key, text) => link(base + (key ? "/" + key : ""), text, "btn" + ((filter || "") === key ? " on" : ""));
    return h("div", { class: "row" }, chip("", "All"), chip("I", "Part I"), chip("II", "Part II"), topics.filter(t => t.ps.length).map(t => chip(t.id, t.short)));
  }
  function setPage(filter, n) {
    page(h("h1", {}, "Problem set, explained"),
      h("p", { class: "lede" }, "All 62 items, reworded, with the same item numbers and the same choice letters as your PDF. Choose an answer to see why it is right and why each other choice is wrong."),
      h("div", { class: "note" }, h("p", {}, "The class PDF has no answer key. These answers were worked out from the handouts and references, and the traces were run in the simulator on this site. If your instructor says otherwise, follow your instructor.")),
      setChips("#/set", filter),
      setItems(filter).map(q => question(q, { label: setLabel(q), onpick: ci => study.record(q.id, ci === q.a) })));
    toItem(n);
  }
  function solvedPage(filter, n) {
    const { is, trace } = CSC.solved, { EXAMPLES, online } = CSC.logic.marie;
    const runOnline = id => { const e = EXAMPLES.find(x => x.id === id); return online(e.src, e.inputs); };
    page(h("h1", {}, "Problem set, solved"),
      h("p", { class: "lede" }, "Every item with its answer, the solution, and what each wrong choice really describes. The button under each item opens the notes at the exact lines that support it. Same item numbers and choice letters as your PDF."),
      h("div", { class: "note" }, h("p", {}, "The class PDF has no answer key, so these answers were worked out from the handouts and references. If your instructor says otherwise, follow your instructor. To test yourself first, use the ", h("a", { href: "#/set" }, "Problem set"), " page.")),
      setChips("#/solved", filter),
      setItems(filter).map((q, i, list) => {
        const code = q.code === list[i - 1]?.code ? null : q.code; // items 11 to 20 share one program
        const box = question({ ...q, code, is: is[q.n] }, { picked: q.a, solved: true, label: setLabel(q) }), t = trace[q.n];
        if (t) box.append(h("h3", {}, t.title), h("div", { class: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, t.cols.map(c => h("th", { scope: "col" }, c)))), h("tbody", {}, t.rows.map(r => h("tr", {}, r.map(c => h("td", {}, c))))))),
          h("p", {}, h("a", { href: runOnline(t.run), target: "_blank", rel: "noopener" }, "Run this program in MARIE.js"), ". Press Assemble, then Step. Registers are in hex, so 000A is 10 and FFFE is -2. ", t.tip));
        return box;
      }));
    toItem(n);
  }

  /* ---------- Cheat sheet ---------- */
  function sheet() {
    page(h("h1", {}, "Cheat sheet"), h("p", { class: "lede" }, "For the night before and the morning of the exam. Read half a line, finish it from memory, then check."), h("p", {}, h("button", { type: "button", class: "btn", onclick: () => print() }, "Print or save as PDF")),
      pens(h("p", {}, "Point at any highlight, or tap it, to see why it is marked.")),
      h("div", { class: "sheet cols" }, topics.map(t => h("section", {}, h("h2", {}, t.short), h("ul", { html: t.cheat.map(x => `<li>${x}</li>`).join("") })))));
    reachable(main);
  }

  /* ---------- Keywords: the 2-hour guide ---------- */
  function keywords(part) {
    const clock = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
    const hides = [], toc = [];
    let end = 0;
    const blocks = CSC.keywords.map((b, i) => {
      const from = end, t = topicOf(b.topic), id = b.topic || "b" + i, key = "kw:" + id;
      end += b.min;
      const tick = h("a", { href: "#/keywords/" + id, class: store.data.plan[key] ? "read" : "" }, `${clock(from)} ${t ? t.short : b.title}`);
      toc.push(tick);
      const done = h("label", {}, h("input", { type: "checkbox", checked: !!store.data.plan[key], onchange: e => { store.data.plan[key] = e.target.checked; store.save(); tick.className = e.target.checked ? "read" : ""; } }), "Done with this block");
      const head = [h("h2", {}, t ? t.short : b.title), h("p", { class: "soft" }, `${clock(from)} to ${clock(end)}, ${b.min} minutes${t ? `. ${b.words.length} words, ${t.ps.length || "no"} problem-set items` : ""}.`)];
      if (!t) return h("section", { class: "part", id: "k-" + id }, head, h("p", {}, b.text),
        b.last ? h("div", { class: "row" }, h("button", { type: "button", class: "btn primary", onclick: () => { hides.forEach(f => f(true)); blocks[0].scrollIntoView(); } }, "Cover all words and start again"), link("#/quiz", "Take a quiz")) : "", done);
      const box = h("div", { class: "kw-box" }, h("table", { class: "kw" },
        h("thead", {}, h("tr", {}, ["Keyword", "What it is", "Unique word"].map(x => h("th", { scope: "col" }, x)))),
        h("tbody", {}, b.words.map(([word, what, clue]) => {
          const answer = h("td", { tabindex: -1 }, h("button", { type: "button", class: "btn peek", "aria-label": "Show " + word, onclick: () => { row.classList.add("shown"); answer.focus({ preventScroll: true }); } }, "Show"), h("span", {}, what));
          const row = h("tr", {}, h("th", { scope: "row" }, word), answer, h("td", {}, h("mark", { class: "u" }, clue)));
          return row;
        }))));
      const hide = on => {
        box.classList.toggle("kw-hide", on);
        box.querySelectorAll(".shown").forEach(r => r.classList.remove("shown"));
        cover.setAttribute("aria-pressed", on);
        cover.textContent = on ? "Show answers" : "Cover answers";
      };
      const cover = h("button", { type: "button", class: "btn", "aria-pressed": "false", onclick: () => hide(!box.classList.contains("kw-hide")) }, "Cover answers");
      hides.push(hide);
      return h("section", { class: "part", id: "k-" + id }, head, cover, box, done);
    });
    page(h("div", { class: "learn" }, h("nav", { class: "toc", "aria-label": "Time blocks" }, h("h2", { style: "font-size:19px;margin-bottom:6px" }, "2 hours"), toc),
      h("article", {}, h("h1", {}, "Keywords in 2 hours"),
        h("p", { class: "lede" }, "Only the important words. The unique word is the clue that tells you which answer it is when you see it in a question."),
        h("ol", {}, h("li", {}, "Use the first half of a block to read the words out loud."), h("li", {}, "Press Cover answers. Say the description and the unique word, then press Show."), h("li", {}, "When the time of the block ends, go to the next one. The topics with the most problem-set items come first.")),
        blocks)));
    if (part) document.getElementById("k-" + part)?.scrollIntoView();
  }

  const routes = { "": home, learn, keywords, labs: labsPage, practice, game, cards: cardsPage, quiz: quizSetup, set: setPage, solved: solvedPage, sheet };
  const titles = { "": "", learn: "Learn", keywords: "Keywords", labs: "Labs", practice: "Practice", game: "Game", cards: "Flashcards", quiz: "Quiz", set: "Problem set", solved: "Solved set", sheet: "Cheat sheet" };
  function route(first) {
    if (location.hash === "#main") return;
    const [name = "", a, b, c] = location.hash.replace(/^#\/?/, "").split("/");
    const key = routes[name] ? name : "";
    if (key === "learn" && b && main.dataset.at === "learn/" + a) return aim(a, b, c);
    if (key === "keywords" && a && main.dataset.at?.startsWith("keywords/")) return document.getElementById("k-" + a)?.scrollIntoView(); // same page: keep what is covered
    main.dataset.at = key + "/" + (a || "");
    leave?.(); leave = null; hush();
    window.scrollTo({ top: 0, behavior: "instant" });
    routes[key](a, b, c);
    document.title = (titles[key] ? titles[key] + " | " : "") + "CSC105 finals lab";
    document.querySelectorAll(".top nav a").forEach(x => x.getAttribute("href") === "#/" + key && key ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
    const nav = document.querySelector(".top nav"), tab = nav.querySelector("[aria-current]");
    if (tab) nav.scrollLeft = tab.offsetLeft - nav.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2; // phone: the menu scrolls sideways. scrollIntoView here would cancel the page scroll
    if (first !== true) main.focus({ preventScroll: true });
  }
  /* Theme switch. A choice that equals the system setting is not stored, so the site keeps following the system. */
  const scheme = document.querySelector('meta[name="color-scheme"]'), THEME = "csc105-theme";
  document.getElementById("theme").addEventListener("click", () => {
    const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const want = (scheme.content === "light dark" ? system : scheme.content) === "dark" ? "light" : "dark";
    scheme.content = want === system ? "light dark" : want;
    try { want === system ? localStorage.removeItem(THEME) : localStorage.setItem(THEME, want); } catch { /* no storage: lasts until the page closes */ }
  });
  window.addEventListener("storage", e => { if (e.key === THEME) scheme.content = e.newValue ?? "light dark"; });
  document.getElementById("skip").addEventListener("click", e => { e.preventDefault(); main.focus(); });
  window.addEventListener("hashchange", route);
  /* A link to the page already open fires no hashchange, so run it again ("New quiz" after a quiz). */
  document.addEventListener("click", e => { const x = e.target.closest?.("a[href^='#/']"); if (x && x.getAttribute("href") === location.hash) route(); });
  route(true);
}
