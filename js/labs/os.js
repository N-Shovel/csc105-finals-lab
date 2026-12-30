/* OS topic: system call tracer, kernel structure lab, four practice generators. */
{
  const { h, esc } = CSC;

  /* ---------- system call tracer: rules ---------- */

  // Call numbers are the Linux x86-64 ones. fail = the kernel's error code when it refuses.
  const CALLS = {
    write: {
      num: 1, start: 'printf("Hi\\n")', call: "write(1, buf, 3)", args: ["1", "buf", "3"], ok: "3", fail: "-9", err: "EBADF",
      lib: "printf formats the text and keeps the 3 bytes in a buffer. The buffer is ordinary user memory, so no kernel is needed yet.",
      check: "Is 1 an open file descriptor? May this process write to it? Is buf inside the process's own memory?",
      refuse: "descriptor 1 is not open for writing",
      work: "The kernel copies 3 bytes out of user memory and hands them to the terminal driver.",
      done: "printf returns 3, the number of characters printed."
    },
    read: {
      num: 0, start: "fgets(line, 80, file)", call: "read(3, buf, 4096)", args: ["3", "buf", "4096"], ok: "120", fail: "-9", err: "EBADF",
      lib: "fgets looks in its own buffer first. The buffer is empty, so the library must ask the kernel for more bytes.",
      check: "Is 3 an open file descriptor? Was the file opened for reading? Is buf inside the process's own memory?",
      refuse: "descriptor 3 is not open for reading",
      work: "The kernel gets the file data and copies 120 bytes into buf. If the data is still on the disk, the process waits and another process runs.",
      done: "fgets takes one line from the buffer. The next few fgets calls may need no system call at all."
    },
    open: {
      num: 2, start: 'fopen("notes.txt", "r")', call: 'open("notes.txt", O_RDONLY)', args: ["path", "O_RDONLY", "-"], ok: "3", fail: "-13", err: "EACCES",
      lib: "fopen prepares a FILE structure and a buffer in user memory. Only the kernel can really open the file.",
      check: "Does the file exist? Do its permissions let this user read it?",
      refuse: "the user has no permission to read this file",
      work: "The kernel finds the file and puts it in the process's table of open files. The first free slot is 3, because 0, 1 and 2 are input, output and error.",
      done: "fopen returns a pointer to its FILE structure, which remembers descriptor 3."
    },
    fork: {
      num: 57, start: "fork()", call: "fork()", args: ["-", "-", "-"], ok: "4321", fail: "-11", err: "EAGAIN",
      lib: "There is almost nothing to prepare: fork has no arguments. The library function is a thin wrapper around the system call.",
      check: "Is this user still below the limit for number of processes?",
      refuse: "the user already has the maximum number of processes",
      work: "The kernel makes a new process control block (PCB) and gives the child a copy of the parent's address space.",
      done: "The parent gets the child's PID, 4321. The child also returns from fork, but it gets 0."
    }
  };

  /* One entry per point in the journey. mode is the bit right after the action: 1 user, 0 kernel. */
  function trace(id, refused) {
    const c = CALLS[id];
    const regs = { rax: "-", rdi: "-", rsi: "-", rdx: "-" };
    const loaded = { rax: String(c.num), rdi: c.args[0], rsi: c.args[1], rdx: c.args[2] };
    const back = { ...loaded, rax: refused ? c.fail : c.ok };
    const step = (name, mode, regs, say) => ({ name, mode, regs, say });
    return [
      step("App calls the library", 1, regs, `The program runs <code>${esc(c.start)}</code>. This is a normal function call. The mode bit does not change.`),
      step("Library does its part", 1, regs, c.lib),
      step("Wrapper loads the registers", 1, loaded, `The wrapper prepares <code>${esc(c.call)}</code>. It puts call number ${c.num} in <code>rax</code> and the arguments in other registers. It has only prepared the request.`),
      step("Trap instruction", 0, loaded, "The hardware does three things together: saves where to come back to, sets the mode bit to 0, and jumps to the fixed kernel entry point. The program cannot choose another address."),
      step("Table lookup", 0, loaded, `The kernel checks that ${c.num} is a valid number and uses it as an index into the system call table. Entry ${c.num} points to the ${id} handler.`),
      step("Handler checks the request", 0, loaded, c.check + (refused ? ` Here the answer is no: ${c.refuse}.` : " Here every answer is yes.")),
      step(refused ? "Kernel refuses" : "Kernel does the work", 0, back, refused ? `No work is done. The kernel puts the error code ${c.fail} (${c.err}) in <code>rax</code>. A refused request does not crash the program.` : `${c.work} The result ${c.ok} goes in <code>rax</code>.`),
      step("Return-from-trap", 1, back, "One instruction restores the saved state, sets the mode bit back to 1 and continues at the instruction after the trap."),
      step("Back in the app", 1, back, refused ? `The wrapper sees a negative result, stores ${c.err} in <code>errno</code> and returns -1. The program should test for this.` : c.done)
    ];
  }

  const INSTRUCTIONS = [
    { id: "add", name: "Add two registers", priv: false, why: "Arithmetic touches only the program's own registers." },
    { id: "own", name: "Read the program's own variable", priv: false, why: "A program may use the memory that the OS gave it." },
    { id: "clock", name: "Read the clock", priv: false, why: "Reading the time harms nobody. Setting the timer is the dangerous one." },
    { id: "trap", name: "Execute the trap (system call) instruction", priv: false, why: "It must be allowed in user mode. It is the only legal door into the kernel." },
    { id: "halt", name: "Halt the CPU", priv: true, why: "Halting stops every program, not only this one." },
    { id: "ptbr", name: "Change the page table register", priv: true, why: "A program that controls the page table could reach any other program's memory." },
    { id: "ints", name: "Turn interrupts off", priv: true, why: "Without interrupts the OS could never take the CPU back." },
    { id: "timer", name: "Set the timer", priv: true, why: "The timer is how the OS gets the CPU back from a program that never stops." },
    { id: "port", name: "Send a command straight to the disk", priv: true, why: "Direct disk access would skip every file permission check." }
  ];
  /* mode in, result out. after = mode bit when the instruction is over. */
  function attempt(id, mode) {
    const { priv } = INSTRUCTIONS.find(i => i.id === id);
    const runs = mode === 0 || !priv;
    return { runs, after: !runs || id === "trap" ? 0 : mode };
  }

  /* ---------- kernel structures: rules (a simplified model) ---------- */

  const PARTS = { app: "Reader app", fs: "File system", drv: "Disk driver", ipc: "IPC", mem: "Memory manager", sch: "CPU scheduler", sub: "Helper service", hw: "Disk hardware" };
  const KERNELS = {
    monolithic: { name: "Monolithic", kernel: ["fs", "drv", "ipc", "mem", "sch"], user: [], real: "Linux, traditional UNIX, BSD",
      note: "Every service is in one program in one address space. The parts call each other like normal functions." },
    layered: { name: "Layered", kernel: ["fs", "drv", "ipc", "mem", "sch"], user: [], real: "THE system, with 6 layers",
      note: "The services are stacked. A layer asks the layer below it for help. In this model all OS layers run in kernel mode." },
    micro: { name: "Microkernel", kernel: ["ipc", "mem", "sch"], user: ["fs", "drv"], real: "MINIX 3, QNX, Mach, L4",
      note: "The kernel keeps only scheduling, basic memory management and IPC. The file system and the driver are user-mode processes." },
    hybrid: { name: "Hybrid", kernel: ["fs", "drv", "ipc", "mem", "sch"], user: ["sub"], real: "Windows NT family, macOS (XNU)",
      note: "The services that need speed stay in the kernel. Some other services and some drivers run in user mode." }
  };
  const the = part => "the " + PARTS[part].replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
  const cap = text => text[0].toUpperCase() + text.slice(1);
  const LAYERS = ["hw", "sch", "mem", "ipc", "drv", "fs", "app"]; // index = layer number
  const level = part => LAYERS.indexOf(part);

  function route(id, strict = true) {
    const down = id === "micro" ? ["app", "ipc", "fs", "ipc", "drv", "hw"]
      : id === "layered" && strict ? [...LAYERS].reverse()
      : ["app", "fs", "drv", "hw"];
    return [...down, ...down.slice(0, -1).reverse()];
  }
  const inKernel = (id, part) => KERNELS[id].kernel.includes(part);
  /* Counts for the first `upto` hops. Hardware has no CPU mode, so it keeps the mode of the part that used it. */
  function cost(id, strict = true, upto = Infinity) {
    const path = route(id, strict).slice(0, upto + 1);
    let kernel = false, switches = 0;
    for (const part of path) {
      const now = part === "hw" ? kernel : inKernel(id, part);
      if (now !== kernel) switches++;
      kernel = now;
    }
    const delivered = path.filter((p, i) => id === "micro" && i > 0 && path[i - 1] === "ipc").length;
    return { switches, messages: delivered, crossings: id === "layered" ? path.length - 1 : 0 };
  }
  /* A fault in kernel mode takes everything down. A fault in a user process stops only that process. */
  function crash(id, part) {
    const all = ["app", ...KERNELS[id].user, ...KERNELS[id].kernel];
    const down = inKernel(id, part) ? all : [part];
    return { whole: down.length === all.length, down, alive: all.filter(p => !down.includes(p)) };
  }

  /* ---------- shared drawing ---------- */

  const choiceButtons = (label, options, onpick) => h("div", { class: "bar", role: "group", "aria-label": label },
    options.map(([value, text]) => h("button", { type: "button", class: "btn", onclick: () => onpick(value) }, text)));

  /* User space above, kernel space below. mark(part) returns [state class, extra text]. */
  function board(id, mark = () => []) {
    const cell = part => {
      const [cls = "", extra] = mark(part);
      const no = id === "layered" ? `Layer ${level(part)}: ` : "";
      return h("div", { class: "cell " + cls }, no + PARTS[part], extra && h("b", { class: "os-tag" }, extra));
    };
    const k = KERNELS[id];
    const stack = id === "layered" ? " os-stack" : "";
    return h("div", { class: "os-board" },
      h("div", { class: "os-space" }, h("b", {}, "User space (user mode)"), h("div", { class: "cells" + stack }, ["app", ...k.user].map(cell))),
      h("div", { class: "os-space os-kernel" }, h("b", {}, "Kernel space (kernel mode)"), h("div", { class: "cells" + stack }, k.kernel.map(cell))),
      h("div", { class: "os-space" }, h("b", {}, "Hardware"), h("div", { class: "cells" + stack }, cell("hw"))));
  }

  /* ---------- lab 1 ---------- */

  CSC.lab({
    id: "os-syscall", topic: "os", title: "Follow one system call",
    blurb: "Pick a call. Before each step appears, say what the mode bit will be. Then try to break the rules in user mode.",
    mount(el) {
      let guesses = {}, frames, player;
      const call = h("select", { onchange: start }, Object.keys(CALLS).map(id => h("option", { value: id }, CALLS[id].start + " uses " + id)));
      const refused = h("input", { type: "checkbox", onchange: start });
      const show = h("input", { type: "checkbox", onchange: () => player.go(+area.querySelector("input[type=range]").value) });
      const area = h("div");

      const known = i => show.checked || guesses[i] !== undefined;
      const lane = (title, cells, extra) => h("div", { class: "os-space" + (extra ? " os-kernel" : "") }, h("b", {}, title), h("div", { class: "cells" }, cells), extra);

      function draw(stage, f, i) {
        const seen = frames.map((x, n) => ({ ...x, n })).filter(x => x.n <= i && known(x.n));
        const cells = mode => {
          const list = seen.filter(x => x.mode === mode).map(x => h("div", { class: "cell" + (x.n === i ? " is-active" : "") }, `${x.n + 1}. ${x.name}`));
          return list.length ? list : h("span", { class: "soft" }, "No step here yet");
        };
        const table = h("div", { class: "os-table" }, h("span", {}, "System call table:"), h("div", { class: "cells" },
          [[0, "read"], [1, "write"], [2, "open"], [3, "close"], [39, "getpid"], [57, "fork"]].map(([n, name]) =>
            h("div", { class: "cell" + (i === 4 && known(4) && name === call.value ? " is-read" : "") }, `${n} ${name}`))));
        const r = known(i) ? f.regs : frames[Math.max(0, i - 1)].regs;
        const reg = (name, value, cls) => h("div", { class: "reg " + (cls || "") }, h("b", {}, name), h("span", {}, value));
        stage.append(
          h("div", { class: "regs os-regs" },
            reg("Mode bit", known(i) ? `${f.mode} ${f.mode ? "user" : "kernel"}` : "?", known(i) ? "is-active" : ""),
            reg("rax: number, result", r.rax), reg("rdi: argument 1", r.rdi), reg("rsi: argument 2", r.rsi), reg("rdx: argument 3", r.rdx)),
          h("div", { class: "os-board" }, lane("User space, mode bit 1", cells(1)), lane("Kernel space, mode bit 0", cells(0), table)));
        if (!known(i)) stage.append(h("div", { class: "note must os-ask" },
          h("p", {}, h("b", {}, `Predict step ${i + 1}: ${f.name}. `), "What is the mode bit right after it?"),
          choiceButtons("Predict the mode bit", [[1, "1, user mode"], [0, "0, kernel mode"]], m => {
            guesses[i] = m;
            player.go(i);
            area.querySelector(".btn.primary:not(:disabled)")?.focus();
          })));
      }
      function caption(f, i) {
        if (!known(i)) return "Choose 1 or 0 first. The explanation appears after your answer.";
        const g = guesses[i];
        const verdict = g === undefined ? "" : g === f.mode ? "<b>Correct.</b> " : `<b>Not this time: the bit is ${f.mode}.</b> `;
        const asked = Object.keys(guesses).length;
        const right = Object.entries(guesses).filter(([n, m]) => frames[n].mode === m).length;
        const score = i === frames.length - 1 && asked ? ` <b>Your predictions: ${right} of ${asked} right.</b> The bit changed twice: once in, once out.` : "";
        return verdict + f.say + score;
      }
      function start() {
        guesses = {};
        player?.stop();
        frames = trace(call.value, refused.checked);
        player = CSC.stepper(area, { frames, draw, caption, speed: 2600 });
      }

      /* second part: one instruction, one mode */
      const inst = h("select", { onchange: clear }, INSTRUCTIONS.map(i => h("option", { value: i.id }, i.name)));
      inst.value = "halt";
      const mode = h("select", { onchange: clear }, h("option", { value: 1 }, "User mode (bit 1)"), h("option", { value: 0 }, "Kernel mode (bit 0)"));
      const out = h("div", { class: "caption", "aria-live": "polite" });
      function clear() { out.textContent = "What will the hardware do? Predict, then read the result."; }
      function judge(guessRuns) {
        const m = +mode.value, r = attempt(inst.value, m), i = INSTRUCTIONS.find(x => x.id === inst.value);
        out.innerHTML = `<b>${guessRuns === r.runs ? "Correct." : "Not this time."}</b> ` + (r.runs
          ? `The CPU runs it. ${i.priv ? "It is a privileged instruction, but the mode bit is 0." : "It is not a privileged instruction."} ${i.why}`
          : `The CPU refuses it and traps to the OS. ${i.why} On most systems the OS then ends the program.`)
          + ` The mode bit is now ${r.after}.`;
      }

      el.append(
        h("div", { class: "cols" },
          h("label", { class: "field" }, "Library call", call),
          h("div", { class: "os-checks" },
            h("label", {}, refused, " The kernel refuses the request"),
            h("label", {}, show, " Show the steps without asking me"))),
        area,
        h("h4", {}, "Try one instruction"),
        h("div", { class: "cols" }, h("label", { class: "field" }, "Instruction", inst), h("label", { class: "field" }, "Mode when it is executed", mode)),
        choiceButtons("Predict the result", [[true, "The CPU runs it"], [false, "The CPU refuses it"]], judge),
        out,
        h("p", { class: "soft" }, "Call numbers and register names are from Linux on x86-64. Other systems use other values, but the same steps. The current GNU C library often reaches the kernel through newer calls (openat for open, clone for fork)."));
      clear();
      start();
    }
  });

  /* ---------- lab 2 ---------- */

  function hopText(id, from, to, n) {
    if (to === "hw") return id === "layered" ? `Layer ${level(from)} uses the hardware, layer 0. The disk reads the block.` : `${cap(the(from))} uses the hardware. The disk reads the block.`;
    if (from === "hw") return `The disk is finished. The data goes up to ${id === "layered" ? "layer " + level(to) : the(to)}.`;
    if (id === "micro") {
      return to === "ipc" ? `${cap(the(from))} sends a message. It must trap into the kernel to do that.`
        : `The kernel delivers message ${n} to ${the(to)}. This part runs in user mode, so the mode changes again.`;
    }
    if (from === "app") return "The app makes a system call. The trap sets the mode bit to 0 and the file system code starts.";
    if (to === "app") return "Return-from-trap. The mode bit is 1 again and the app has its data.";
    if (id === "layered") return level(from) > level(to) ? `Layer ${level(from)} asks layer ${level(to)}.` : `Layer ${level(from)} returns to layer ${level(to)}.`;
    return level(from) > level(to) ? `${cap(the(from))} calls ${the(to)}. This is a plain function call in one address space, so there is no mode switch.`
      : `${cap(the(from))} returns to ${the(to)}. Still kernel mode.`;
  }

  CSC.lab({
    id: "os-kernels", topic: "os", title: "Four kernel structures, one file read",
    blurb: "Choose a structure and see what runs in kernel mode. Predict the cost of a file read. Then crash a part and see what survives.",
    mount(el) {
      let id = "monolithic";
      const seen = {};
      const strict = h("input", { type: "checkbox", checked: true, onchange: render });
      const strictRow = h("label", { class: "os-checks" }, strict, " Strict layers: layer N may call only layer N\u20111");
      const picker = h("div", { class: "bar", role: "group", "aria-label": "Kernel structure" }, Object.keys(KERNELS).map(k =>
        h("button", { type: "button", class: "btn", "data-k": k, onclick: () => { id = k; render(); } }, KERNELS[k].name)));
      const about = h("p", { class: "caption" });
      const read = h("div", { class: "os-panel" }), fault = h("div", { class: "os-panel" }), results = h("div", { class: "scroll" });

      const rowName = () => KERNELS[id].name + (id === "layered" ? (strict.checked ? " (strict)" : " (any lower layer)") : "");
      const note = data => { const k = rowName(); seen[k] = { ...seen[k], ...data }; table(); };
      function table() {
        const rows = Object.entries(seen);
        results.replaceChildren(rows.length ? h("table", {},
          h("thead", {}, h("tr", {}, ["Your results", "Mode switches", "Messages", "Layer crossings", "File system crash"].map(t => h("th", { scope: "col" }, t)))),
          h("tbody", {}, rows.map(([name, r]) => h("tr", {}, h("td", {}, name), [r.switches, r.messages, r.crossings, r.fs].map(v => h("td", {}, v ?? "not tried")))))) : "");
      }

      function readPanel() {
        const total = cost(id, strict.checked);
        const [key, unit] = id === "layered" ? ["crossings", "layer crossings"] : ["switches", "mode switches"];
        const guess = h("input", { type: "number", min: 0, max: 99, inputmode: "numeric" });
        const start = () => {
          const path = route(id, strict.checked);
          const said = guess.value === "" ? "" : +guess.value === total[key] ? "Your prediction is correct. " : `You predicted ${+guess.value}. `;
          const area = h("div");
          map.replaceChildren();
          read.replaceChildren(h("h4", {}, "The app reads a file"), area);
          CSC.stepper(area, {
            frames: path, label: "Point", speed: 1700,
            draw(stage, at, i) {
              const c = cost(id, strict.checked, i);
              if (i === path.length - 1) note(total);
              const reg = (name, v) => h("div", { class: "reg" }, h("b", {}, name), h("span", {}, v));
              stage.append(h("div", { class: "regs os-regs" }, reg("Mode switches", c.switches), reg("Messages", c.messages), id === "layered" && reg("Layer crossings", c.crossings)),
                board(id, p => p === at ? ["is-active", "request is here"] : path.slice(0, i).includes(p) ? ["is-read"] : []));
            },
            caption(at, i) {
              if (!i) return "The app wants a block of a file. Follow the request down to the disk and back up.";
              const c = cost(id, strict.checked, i);
              const end = i === path.length - 1 ? ` <b>${said}Total: ${total[key]} ${unit}${id === "micro" ? `, because each of the ${total.messages} messages goes into the kernel and out again` : ""}.</b>` : "";
              return hopText(id, path[i - 1], at, c.messages) + end;
            }
          });
          area.querySelector(".btn.primary").focus();
        };
        read.replaceChildren(h("h4", {}, "The app reads a file"),
          h("p", {}, `Predict the number of ${unit} from the request until the app has its data.`),
          h("div", { class: "ans" }, h("label", { class: "field" }, "Your prediction", guess), h("button", { type: "button", class: "btn primary", onclick: start }, "Run the read")));
      }

      function crashPanel() {
        const part = h("select", { onchange: () => crashPanelReset() }, ["fs", "drv", "mem", ...KERNELS[id].user.filter(p => p === "sub")].map(p => h("option", { value: p }, PARTS[p])));
        const out = h("div", { "aria-live": "polite" });
        const crashPanelReset = () => out.replaceChildren();
        const judge = guessWhole => {
          const r = crash(id, part.value);
          const lost = cap(the(part.value));
          const text = r.whole
            ? `${lost} runs in kernel mode and shares memory with the rest of the kernel. After this fault nothing in the kernel can be trusted, so the whole system stops.`
            : `${lost} is a separate user-mode process. Only that process stops. The system can start a new copy, as MINIX 3 does. Until then, requests to it fail.`;
          out.replaceChildren(
            board(id, p => p === "hw" ? [] : r.down.includes(p) ? ["is-bad", p === part.value ? "crashed" : "stopped"] : ["", "still runs"]),
            h("p", { class: "caption" }, h("b", {}, guessWhole === r.whole ? "Correct. " : "Not this time. "), text));
          if (part.value === "fs") note({ fs: r.whole ? "whole system stops" : "only that process stops" });
        };
        fault.replaceChildren(h("h4", {}, "Crash one part"),
          h("div", { class: "ans" }, h("label", { class: "field" }, "Part with the bug", part),
            choiceButtons("Predict the damage", [[true, "Whole system stops"], [false, "Only that part stops"]], judge)), out);
      }

      function render() {
        const k = KERNELS[id];
        for (const b of picker.children) b.setAttribute("aria-pressed", b.dataset.k === id);
        strictRow.hidden = id !== "layered";
        about.replaceChildren(h("b", {}, k.name + ". "), k.note + " ", h("b", {}, "Examples: "), k.real + ".");
        map.replaceChildren(board(id));
        readPanel();
        crashPanel();
      }
      const map = h("div");
      el.append(picker, about, strictRow, map, read, fault, results,
        h("p", { class: "soft" }, "Simplified model. It counts only the main path of one read and leaves out caches, interrupts and the driver's own kernel calls. Real numbers are different, but the comparison is right: messages through the kernel cost more switches than function calls inside it."));
      render();
    }
  });

  /* ---------- practice 1: system call categories ---------- */

  const CATEGORIES = ["Process control", "File management", "Device management", "Information maintenance", "Communications", "Protection"];
  const CALL_BANK = [
    ["fork()", 0, "makes a new process by copying the caller"], ["execve()", 0, "replaces the program inside the current process"], ["exit()", 0, "ends the calling process"],
    ["wait()", 0, "waits until a child process ends"], ["CreateProcess()", 0, "Windows: starts a new process"], ["ExitProcess()", 0, "Windows: ends the calling process"],
    ["WaitForSingleObject()", 0, "Windows: waits, for example for a process to end"],
    ["open()", 1, "opens a named file"], ["close()", 1, "closes an open file"], ["lseek()", 1, "moves the position inside an open file"], ["unlink()", 1, "removes a file name"], ["mkdir()", 1, "creates a directory"],
    ["CreateFile()", 1, "Windows: creates or opens a file"], ["ReadFile()", 1, "Windows: reads bytes from a file"], ["CloseHandle()", 1, "Windows: closes an open file handle"],
    ["ioctl()", 2, "sends a control command to a device"], ["SetConsoleMode()", 2, "Windows: changes how the console device works"], ["ReadConsole()", 2, "Windows: reads from the console device"], ["WriteConsole()", 2, "Windows: writes to the console device"],
    ["getpid()", 3, "asks for the ID of the current process"], ["gettimeofday()", 3, "asks for the current time and date"], ["uname()", 3, "asks for the name and version of the system"], ["getppid()", 3, "asks for the ID of the parent process"],
    ["GetCurrentProcessId()", 3, "Windows: asks for the ID of the current process"], ["GetSystemTime()", 3, "Windows: asks for the current time and date"],
    ["pipe()", 4, "makes a one-way channel between processes"], ["shmat()", 4, "attaches a shared memory segment"], ["shm_open()", 4, "opens a shared memory object"], ["socket()", 4, "makes an endpoint for network messages"],
    ["CreatePipe()", 4, "Windows: makes a pipe between processes"], ["CreateFileMapping()", 4, "Windows: makes memory that processes can share"],
    ["chmod()", 5, "changes who may read, write or run a file"], ["chown()", 5, "changes the owner of a file"], ["umask()", 5, "sets the default permissions of new files"], ["SetFileSecurity()", 5, "Windows: changes the access rights of a file"]
  ].map(([name, cat, does]) => ({ name, cat: CATEGORIES[cat], does }));

  CSC.problem({
    id: "os-call-category", topic: "os", title: "Put each system call in its category",
    make(r) {
      const first = r.pick(CALL_BANK);
      const others = r.shuffle(CALL_BANK.filter(c => c.cat !== first.cat));
      const calls = r.shuffle([first, others[0], others.find(c => c.cat !== others[0].cat)]);
      return {
        html: "<p>For each system call, choose the category that matches its main job.</p>",
        fields: calls.map(c => ({ label: c.name, kind: "choice", answer: c.cat, options: CATEGORIES })),
        steps: [
          "Ask one question for each call: what does it work on? A process, a file, a device, a fact, another process, or a permission?",
          ...calls.map(c => `<code>${c.name}</code> ${c.does.replace("Windows: ", "(Windows) ")}. Category: <b>${c.cat.toLowerCase()}</b>.`)
        ],
        draw(el) {
          el.append(h("div", { class: "os-bins" }, CATEGORIES.map(cat => {
            const mine = calls.filter(c => c.cat === cat);
            const known = CALL_BANK.filter(c => c.cat === cat && !mine.includes(c)).slice(0, 3);
            return h("div", { class: "os-space" + (mine.length ? "" : " os-quiet") }, h("b", {}, cat), h("div", { class: "cells" },
              mine.map(c => h("div", { class: "cell is-active" }, c.name, h("b", { class: "os-tag" }, "in this problem"))),
              known.map(c => h("div", { class: "cell" }, c.name))));
          })));
        }
      };
    }
  });

  /* ---------- practice 2: which OS service ---------- */

  const SERVICES = [
    ["User interface", "user", "how a person gives commands"], ["Program execution", "user", "load, run and end programs"], ["I/O operations", "user", "use devices for the program"],
    ["File management", "user", "create, read, write, delete and search files and directories"], ["Communication", "user", "exchange data between processes"], ["Error detection", "user", "notice faults and react"],
    ["Resource allocation", "system", "share CPU, memory and devices"], ["Accounting", "system", "record who used how much"], ["Protection and security", "system", "control who may access what"]
  ].map(([name, group, does]) => ({ name, group, does }));
  const SCENES = [
    [0, "A student types commands in a shell window and reads the answers as text."], [0, "A tablet turns a finger swipe into a command."], [0, "A desktop shows icons and menus so that a person can work with a mouse."],
    [1, "The OS copies an executable from the SSD into memory and starts it at its entry point."], [1, "A program finishes with exit code 0 and the OS removes it from memory."], [1, "The OS sets up a process control block so that a compiled program can start."],
    [2, "A program asks for a page to be printed and the OS sends the bytes to the printer for it."], [2, "The OS runs the driver that collects key presses from the keyboard for a program."], [2, "A program wants camera images, and the OS talks to the camera because the program may not."],
    [3, "An editor asks the OS to rename a report and move it to another folder."], [3, "A script asks for a list of everything inside a directory."], [3, "A program creates a new text document on the disk and appends a line to it."],
    [4, "Two processes put data in a memory region that both can see."], [4, "A browser process sends a message to a server process on another computer."], [4, "The output of one process flows through a pipe into a second process."],
    [5, "The OS sees a memory parity fault and stops the program that was using that memory."], [5, "The printer has no paper, and the OS notices and warns the user."], [5, "A program divides by zero, and the OS catches the fault and ends the program."],
    [6, "Four programs are ready to run, and the OS decides how to divide CPU time among them."], [6, "Two jobs ask for memory at once, and the OS decides how many pages each one gets."], [6, "Several users need the only tape drive, so the OS gives it to one of them at a time."],
    [7, "The OS records that user A used 40 minutes of CPU time this week."], [7, "A monthly report shows how many gigabytes of storage each department used."], [7, "A cloud server counts the CPU seconds of each customer to prepare the bill."],
    [8, "The OS asks for a password before it lets a person use the computer."], [8, "A process tries to write to the memory of another process, and the OS makes sure that it cannot."], [8, "A user tries to open a private file of another user and gets a permission denied answer."]
  ].map(([s, text]) => ({ text, service: SERVICES[s].name }));

  CSC.problem({
    id: "os-service", topic: "os", title: "Name the OS service",
    make(r) {
      const a = r.pick(SCENES), b = r.pick(SCENES.filter(s => s.service !== a.service));
      const names = SERVICES.map(s => s.name), info = s => SERVICES.find(x => x.name === s.service);
      const helps = s => info(s).group === "user" ? "Helps the user or program" : "Keeps the system efficient and safe";
      return {
        html: `<p><b>Situation A.</b> ${a.text}</p><p><b>Situation B.</b> ${b.text}</p>`,
        fields: [
          { label: "Service in A", kind: "choice", answer: a.service, options: names },
          { label: "Service in B", kind: "choice", answer: b.service, options: names },
          { label: "Group of the service in B", kind: "choice", answer: helps(b), options: ["Helps the user or program", "Keeps the system efficient and safe"] }
        ],
        steps: [
          `Find the main action in A. The matching service is <b>${a.service.toLowerCase()}</b>: ${info(a).does}.`,
          `Find the main action in B. The matching service is <b>${b.service.toLowerCase()}</b>: ${info(b).does}.`,
          `Six services help users and programs. Only three keep the system itself efficient and safe: resource allocation, accounting, and protection and security. So the group for B is: ${helps(b).toLowerCase()}.`
        ],
        draw(el) {
          const group = (title, key) => h("div", { class: "os-space" }, h("b", {}, title), h("div", { class: "cells" }, SERVICES.filter(s => s.group === key).map(s => {
            const tags = [a, b].flatMap((x, i) => x.service === s.name ? ["AB"[i]] : []);
            return h("div", { class: "cell" + (tags.length ? " is-active" : "") }, s.name, tags.length > 0 && h("b", { class: "os-tag" }, "situation " + tags[0]));
          })));
          el.append(h("div", { class: "os-board" }, group("Helps the user or program", "user"), group("Keeps the system efficient and safe", "system")));
        }
      };
    }
  });

  /* ---------- practice 3: which kernel structure ---------- */

  const STRUCTURES = ["Monolithic", "Layered", "Microkernel", "Loadable modules", "Hybrid"];
  const CLUES = [
    [0, "The scheduler, file system, drivers and memory manager are compiled into one large program that runs in one address space."],
    [0, "Kernel parts call each other directly as functions, and all of them are linked together at build time. Nothing can be added while the system runs."],
    [0, "The original UNIX design: everything between the system call interface and the hardware is one piece of kernel code."],
    [0, "It is very fast because no request inside the OS needs a message. The price is that the whole OS is one big privileged program."],
    [0, "A read request goes from the system call to the file system to the driver by plain function calls, and all this code was built as a single privileged image."],
    [1, "The hardware is level 0, the user interface is the top level, and each level uses only the services of lower levels."],
    [1, "Designers can test the OS from the bottom up: first level 1, then level 2 on top of the tested level 1, and so on."],
    [1, "A disk request is slow because it is handed down from level to level before it reaches the hardware."],
    [1, "Its hardest design question is the order of the levels, because a level may never use one that is above it."],
    [1, "Level 1 does scheduling, level 2 does memory, level 3 does the console, and each one hides its details from those above."],
    [2, "The privileged part has only basic scheduling, basic memory management and message passing. File servers are normal processes."],
    [2, "A new file system is added by starting another user process. The kernel is not changed."],
    [2, "The disk driver has a bug and dies. A supervisor process starts a fresh copy and the machine keeps running."],
    [2, "An application and the file server exchange messages, and the tiny kernel only delivers them."],
    [2, "The file system runs in ring 3. In ring 0 there are only a few thousand lines of code."],
    [2, "Every request to the disk driver is a message to another process, so one file read needs many mode switches."],
    [3, "The core kernel stays in memory, and code for a new device is inserted into the running kernel only when it is needed."],
    [3, "Each part has a clear interface, may call any other part directly, and can be added to kernel space without a reboot."],
    [3, "When a USB Wi-Fi stick is plugged in, Linux inserts the matching driver file into kernel space, and it can remove it later."],
    [3, "An administrator adds support for a new file system to the running kernel with one command, and the new code runs in kernel mode."],
    [4, "A Mach microkernel base and large BSD parts are combined in one kernel, as in macOS."],
    [4, "The Windows NT approach: microkernel ideas in the design, but the speed-critical services stay in kernel mode."],
    [4, "The designers mix two approaches on purpose: some services in user mode for stability, the busy ones in kernel mode for speed."],
    [4, "Its designers started from a microkernel plan and then moved the busy services back into kernel mode, because messages cost too much time."]
  ].map(([s, text]) => ({ text, kind: STRUCTURES[s] }));

  CSC.problem({
    id: "os-kernel-id", topic: "os", title: "Identify the kernel structure",
    make(r) {
      const a = r.pick(CLUES), b = r.pick(CLUES.filter(c => c.kind !== a.kind));
      const effect = c => c.kind === "Microkernel" ? "Only that service stops" : "The whole system can stop";
      const key = { Monolithic: "monolithic", Layered: "layered", Microkernel: "micro", "Loadable modules": "monolithic", Hybrid: "hybrid" };
      const reason = {
        Monolithic: "one large kernel program with direct function calls", Layered: "ordered levels, where each uses only lower ones", Microkernel: "a very small kernel, with services in user mode that talk by messages",
        "Loadable modules": "parts that are inserted into kernel space while the system runs", Hybrid: "a planned mix of microkernel and monolithic ideas"
      };
      return {
        html: `<p><b>System A.</b> ${a.text}</p><p><b>System B.</b> ${b.text}</p>`,
        fields: [
          { label: "Structure of A", kind: "choice", answer: a.kind, options: STRUCTURES },
          { label: "Structure of B", kind: "choice", answer: b.kind, options: STRUCTURES },
          { label: "The file system of A crashes. What is the result?", kind: "choice", answer: effect(a), options: ["Only that service stops", "The whole system can stop"] }
        ],
        steps: [
          `The clue in A is ${reason[a.kind]}. That is <b>${a.kind.toLowerCase()}</b>.`,
          `The clue in B is ${reason[b.kind]}. That is <b>${b.kind.toLowerCase()}</b>.`,
          a.kind === "Microkernel" ? "In A the file system is a user-mode process with its own memory. Its crash cannot damage the kernel, so only that service stops."
            : "In A the file system normally runs in kernel mode and shares memory with the rest of the kernel. A fault there can stop the whole system."
        ],
        draw(el) {
          el.append(h("div", { class: "cols" }, [["A", a], ["B", b]].map(([tag, c]) => h("div", {},
            h("h4", {}, `System ${tag}: ${c.kind.toLowerCase()}`),
            board(key[c.kind], p => p === "fs" ? ["is-active", inKernel(key[c.kind], "fs") ? "kernel mode" : "user mode"] : []),
            c.kind === "Loadable modules" && h("p", { class: "soft" }, "Modules also run in kernel space. The difference is that they can be added and removed while the system runs.")))));
        }
      };
    }
  });

  /* ---------- practice 4: order the build pipeline ---------- */

  const STAGES = [
    { name: "Preprocessor", out: "hello.i", says: ["The line with <code>#include</code> is replaced by the text of the header file.", "The macro <code>MAX</code> is replaced by its value 100 everywhere in the source.", "Comments are removed and <code>#ifdef</code> blocks are kept or dropped."] },
    { name: "Compiler", out: "hello.s", says: ["C statements are checked for syntax and translated into assembly instructions.", "A missing semicolon is reported, because the C grammar is checked here.", "The <code>for</code> loop becomes compare and jump instructions in a <code>.s</code> file."] },
    { name: "Assembler", out: "hello.o", says: ["Mnemonics are turned into machine code bytes in a relocatable object file.", "<code>hello.s</code> goes in and <code>hello.o</code> comes out.", "Each assembly line becomes binary, but the address of <code>printf</code> is still unknown."] },
    { name: "Linker", out: "hello", says: ["Two <code>.o</code> files and a library are merged into one executable file.", "The unknown symbol <code>sqrt</code> is matched with its definition in the math library.", "An &quot;unresolved external symbol&quot; error appears, because no object file defines the function."] },
    { name: "Loader", out: "in memory", says: ["The executable is copied from the disk into the address space of a new process.", "Code and static data are placed in RAM, and the stack is prepared.", "The shared library that the program needs is mapped into memory at start time."] },
    { name: "CPU runs the process", out: "running", says: ["The first instruction of the program executes in user mode.", "The program counter reaches <code>main</code> and the program prints its first line.", "The running program makes its first <code>write</code> system call."] }
  ];

  CSC.problem({
    id: "os-pipeline", topic: "os", title: "Order the build and run pipeline",
    make(r) {
      const used = r.shuffle(STAGES.map((_, i) => i)).slice(0, 4);           // stage numbers in the order shown
      const letters = ["A", "B", "C", "D"];
      const events = used.map((n, i) => ({ n, letter: letters[i], text: r.pick(STAGES[n].says) }));
      const order = [...events].sort((x, y) => x.n - y.n);
      return {
        html: `<p>These four events happen while <code>hello.c</code> becomes a running program. Put them in order, first to last.</p><ul>${events.map(e => `<li><b>${e.letter}.</b> ${e.text}</li>`).join("")}</ul>`,
        fields: order.map((e, i) => ({ label: ["First", "Second", "Third", "Fourth"][i], kind: "choice", answer: e.letter, options: letters })),
        steps: [
          "Remember the chain: preprocessor, compiler, assembler, linker, loader, then the CPU runs the process.",
          ...order.map(e => `<b>${e.letter}</b> belongs to stage ${e.n + 1}, ${e.n === 5 ? "running" : "the " + STAGES[e.n].name.toLowerCase()}.`),
          `So the order is ${order.map(e => e.letter).join(", ")}.`
        ],
        draw(el) {
          el.append(h("ol", { class: "os-flow" }, STAGES.map((s, n) => {
            const e = events.find(x => x.n === n);
            return h("li", { class: "cell" + (e ? " is-active" : "") }, h("span", {}, `${n + 1}. ${s.name}`), h("small", {}, `gives: ${s.out}`), h("b", { class: "os-tag" }, e ? "event " + e.letter : "not in this problem"));
          })));
        }
      };
    }
  });

  CSC.logic.os = { CALLS, trace, INSTRUCTIONS, attempt, KERNELS, route, cost, crash, CALL_BANK, SCENES, CLUES, STAGES };
}
