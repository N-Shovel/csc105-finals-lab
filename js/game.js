/* Repair game. The rules have no DOM. scene() draws the computer with three.js, which loads only when the game opens. */
CSC.logic.game = (() => {
  /* at: x and z on the board. top: height of the label. */
  const PARTS = [
    { topic: "asm", name: "Registers", at: [-4.4, -1.7], top: 1.3 },
    { topic: "marie", name: "MARIE board", at: [-4.4, 2.3], top: 1.2 },
    { topic: "isa", name: "CPU", at: [0, -.9], top: 1.5 },
    { topic: "os", name: "Screen", at: [0, -5.9], top: 4.15 },
    { topic: "storage", name: "Disk", at: [4.5, 2.4], top: 1.4 },
    { topic: "pipeline", name: "Pipeline", at: [0, 2.9], top: 1.4 },
    { topic: "memory", name: "RAM", at: [4.4, -1.7], top: 2.1 }
  ];
  const LIMIT = 100, WRONG = 20, COOL = 10;
  const start = () => ({ heat: 0, fixed: {} });
  const over = g => g.heat >= LIMIT ? "lost" : PARTS.every(p => g.fixed[p.topic]) ? "won" : "";
  /* clean: solved without opening the steps. Only a clean answer repairs the part. */
  function answer(g, topic, right, clean) {
    if (over(g) || g.fixed[topic]) return;
    if (!right) g.heat = Math.min(LIMIT, g.heat + WRONG);
    else if (clean) { g.fixed[topic] = true; g.heat = Math.max(0, g.heat - COOL); }
  }
  return { PARTS, start, over, answer };
})();

CSC.scene = async (host, onpick) => {
  const T = await import("three");
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
  const { RoundedBoxGeometry } = await import("three/addons/geometries/RoundedBoxGeometry.js");
  const { PARTS } = CSC.logic.game;
  const ON = 0x4db5ff, still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "3D view of the computer. The buttons below pick the same parts.");

  const world = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 100);

  /* Light: a small room of bright panels for reflections, one key light for shadows. */
  const room = new T.Scene();
  room.background = new T.Color(0x39424e);
  for (const [x, y, z, w, d, power] of [[0, 9, 0, 9, 5, 9], [-10, 4, 5, 2, 9, 4], [10, 5, -3, 2, 9, 5]]) {
    const panel = new T.Mesh(new T.BoxGeometry(w, .2, d), new T.MeshBasicMaterial({ color: new T.Color().setScalar(power) }));
    panel.position.set(x, y, z); room.add(panel);
  }
  const pmrem = new T.PMREMGenerator(renderer), reflections = pmrem.fromScene(room, .04);
  world.environment = reflections.texture;
  world.environmentIntensity = .75;
  const sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-6, 13, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 });
  const heatLight = new T.PointLight(0xff3a1a, 0, 0, 1.4);
  heatLight.position.set(0, 3.2, 1);
  world.add(sun, heatLight);

  const mat = (color, roughness = .6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const lamp = () => new T.MeshStandardMaterial({ color: 0x1d2a36, roughness: .4, emissive: ON, emissiveIntensity: 0 });
  const M = { board: mat(0x0f4a3f, .55, .1), black: mat(0x16191d, .5), dark: mat(0x2b3138, .55, .2), steel: mat(0xc3cad1, .28, .9), gold: mat(0xd6a740, .32, .9), copper: mat(0x2b7a66, .5, .3) };
  const add = (parent, geometry, material, x, y, z) => {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    parent.add(m); return m;
  };
  /* y is the bottom of the box. */
  const box = (parent, w, h, d, material, x = 0, y = 0, z = 0) => add(parent, new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .16), material, x, y + h / 2, z);
  const rod = (parent, r, h, material, x = 0, y = 0, z = 0) => add(parent, new T.CylinderGeometry(r, r, h, 40), material, x, y + h / 2, z);
  function picture(w, h, draw) {
    const c = document.createElement("canvas"), texture = new T.CanvasTexture(c);
    c.width = w; c.height = h;
    texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8;
    const redraw = (...args) => { const x = c.getContext("2d"); x.clearRect(0, 0, w, h); x.textAlign = "center"; x.textBaseline = "middle"; draw(x, ...args); texture.needsUpdate = true; };
    return { texture, redraw };
  }
  /* Printed text lying flat on top of a part. */
  function print(parent, text, w, d, x, y, z, color = "#dfe6ec") {
    const p = picture(256, Math.round(256 * d / w), c => { c.fillStyle = color; c.font = `600 ${Math.min(150, 420 / text.length)}px "Segoe UI", system-ui, sans-serif`; c.fillText(text, c.canvas.width / 2, c.canvas.height / 2); });
    p.redraw();
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: p.texture, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); parent.add(m);
  }

  /* Board on a shadow-only floor, so the page colour shows through in light and dark mode. */
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .28 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.5; floor.receiveShadow = true; world.add(floor);
  box(world, 13.4, .24, 9, M.board, 0, -.24, 0);
  for (const x of [-6.3, 6.3]) for (const z of [-4.1, 4.1]) { rod(world, .2, .03, M.gold, x, 0, z); rod(world, .12, .1, M.steel, x, 0, z); rod(world, .1, .3, M.steel, x, -.5, z); }
  for (const [x, z] of [[-2, -3.7], [-1.4, -3.7], [-.8, -3.7], [2.1, .9], [2.1, 1.4], [-2.1, .9], [-2.1, 1.4]]) { rod(world, .17, .5, M.dark, x, 0, z); rod(world, .15, .02, M.steel, x, .5, z); }
  for (let i = 0; i < 9; i++) box(world, .24, .09, .13, i % 3 ? M.dark : M.gold, .5 + i * .38, 0, -3.8);

  /* Each builder fills its group and returns tick(time, on). lit(i) sets how bright a lamp is, from 0 to 1. */
  const glow = (lamps, on, level) => lamps.forEach((m, i) => { m.emissiveIntensity = on ? level(i) * 1.6 : 0; });
  const build = {
    asm(g) {
      box(g, 2.9, .12, 2.5, M.dark);
      const lamps = ["EAX", "EBX", "ECX", "EDX", "ESI", "EDI", "EBP", "ESP"].map((name, i) => {
        const x = i % 2 ? .7 : -.7, z = Math.floor(i / 2) * .58 - .87, m = lamp();
        box(g, 1.2, .3, .46, M.black, x, .12, z); print(g, name, .62, .31, x - .12, .43, z);
        box(g, .13, .06, .28, m, x + .42, .41, z);
        return m;
      });
      return (t, on) => glow(lamps, on, i => .25 + .75 * Math.max(0, Math.cos(t * 2.4 - i * .8)));
    },
    marie(g) {
      box(g, 3, .22, 2.1, mat(0x35506b, .5, .2));
      box(g, .8, .22, .8, M.black, -.8, .22, .35); box(g, 1.1, .16, .5, M.black, .65, .22, .5);
      print(g, "MARIE", 1.1, .4, .6, .39, .5);
      const lamps = Array.from({ length: 16 }, (_, i) => { const m = lamp(); box(g, .11, .12, .3, m, -1.28 + i * .165 + Math.floor(i / 4) * .03, .22, -.6); return m; });
      return (t, on) => { const word = 0x1104 + Math.floor(t * 5); glow(lamps, on, i => word >> (15 - i) & 1 ? 1 : .05); }; // 16 lamps count in binary, one per bit of a MARIE word
    },
    isa(g) {
      box(g, 3, .14, 3, M.black);
      for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { box(g, .1, .06, .16, M.gold, -1.32 + i * .22, .13, s * 1.36); box(g, .16, .06, .1, M.gold, s * 1.36, .13, -1.32 + i * .22); }
      const ring = lamp();
      box(g, 2.44, .16, 2.44, ring, 0, .14); box(g, 2.2, .4, 2.2, M.steel, 0, .16); print(g, "CPU", 1.3, .7, 0, .57, 0, "#38424c");
      return (t, on) => glow([ring], on, () => .75 + .25 * Math.sin(t * 2));
    },
    os(g) {
      box(g, 2.6, .14, 1.4, M.steel, 0, -.5, 0); box(g, .5, 1.2, .24, M.steel, 0, -.4, -.25);
      box(g, 5.6, 3.3, .26, M.black, 0, .4, 0);
      const show = picture(1024, 592, (c, on, n) => {
        c.fillStyle = on ? "#0b3a63" : "#14181d"; c.fillRect(0, 0, 1024, 592);
        c.fillStyle = on ? "#ffffff" : "#8b96a3"; c.font = '600 104px "Segoe UI", system-ui, sans-serif';
        c.fillText(!on ? "No signal" : n === PARTS.length ? "All systems go" : "System is up", 512, 236);
        c.font = '400 54px "Segoe UI", system-ui, sans-serif'; c.fillText(`${n} of ${PARTS.length} parts work`, 512, 372);
      });
      const face = new T.Mesh(new T.PlaneGeometry(5.3, 3.06), new T.MeshBasicMaterial({ map: show.texture, toneMapped: false }));
      face.position.set(0, 2.05, .135); g.add(face);
      g.rotation.x = -.06;
      return Object.assign(() => {}, { redraw: show.redraw });
    },
    storage(g) {
      box(g, 3, .3, 2.6, M.dark);
      const platter = rod(g, 1.12, .08, M.steel, -.25, .34, 0);
      for (let i = 0; i < 3; i++) { const s = add(platter, new T.BoxGeometry(.05, .01, .7), M.dark, Math.sin(i * 2.094) * .68, .045, Math.cos(i * 2.094) * .68); s.rotation.y = i * 2.094; }
      rod(g, .26, .16, M.gold, -.25, .34, 0);
      const arm = new T.Group(), light = lamp();
      arm.position.set(1.15, .46, .95); g.add(arm);
      rod(arm, .2, .12, M.gold); box(arm, .13, .06, 1.45, M.steel, 0, .04, -.7);
      box(g, .3, .1, .3, light, 1.2, .3, -1);
      return (t, on) => { glow([light], on, () => Math.sin(t * 9) > 0 || still ? 1 : .2); platter.rotation.y = on ? t * 7 : .4; arm.rotation.y = on ? .75 + .28 * Math.sin(t * 1.7) * Math.cos(t * .9) : .1; };
    },
    pipeline(g) {
      box(g, 5.2, .16, 1.5, M.dark);
      const names = ["IF", "ID", "EX", "MEM", "WB"], lamps = names.map((name, i) => {
        const x = (i - 2) * 1, m = lamp();
        box(g, .82, .42, .8, M.black, x, .16, -.2); print(g, name, .7, .44, x, .59, -.2); box(g, .82, .08, .16, m, x, .16, .42);
        return m;
      });
      return (t, on) => glow(lamps, on, i => still || (t * 1.4 - i + 50) % 5 < 1 || (t * 1.4 - i + 52.5) % 5 < 1 ? 1 : .08); // two instructions move through five stages
    },
    memory(g) {
      const lamps = [-.96, -.32, .32, .96].map(x => {
        const m = lamp();
        box(g, .34, .2, 3.6, M.dark, x); box(g, .1, 1.1, 3.4, mat(0x17695a, .5, .1), x, .14); box(g, .14, .1, 3.4, m, x, 1.22);
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(g, .05, .6, .4, M.black, x + s * .07, .42, -1.35 + i * .54);
        return m;
      });
      return (t, on) => glow(lamps, on, i => .3 + .7 * Math.max(0, Math.sin(t * 3 - i * 1.1)));
    }
  };

  /* Smoke over dead parts. */
  const puff = picture(64, 64, c => { const f = c.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, "rgb(128 128 128 / .8)"); f.addColorStop(1, "rgb(128 128 128 / 0)"); c.fillStyle = f; c.fillRect(0, 0, 64, 64); });
  puff.redraw();

  const parts = PARTS.map((p, n) => {
    const group = new T.Group(), [x, z] = p.at;
    group.position.set(x, 0, z); group.userData.topic = p.topic; world.add(group);
    const tick = build[p.topic](group);
    const wide = 150 + p.name.length * 34;
    const label = picture(wide, 104, (c, on) => {
      c.fillStyle = on ? "#0e700e" : "#a80f1d"; c.beginPath(); c.roundRect(2, 2, wide - 4, 100, 50); c.fill();
      c.fillStyle = "#fff"; c.font = '600 60px "Segoe UI", system-ui, sans-serif'; c.fillText(`${on ? "\u2713" : "!"}  ${p.name}`, wide / 2, 54);
    });
    const tag = new T.Sprite(new T.SpriteMaterial({ map: label.texture, depthTest: false, toneMapped: false, sizeAttenuation: false }));
    tag.position.y = p.top; tag.renderOrder = 5; group.add(tag);
    const smoke = [0, 1, 2].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: puff.texture, transparent: true, depthWrite: false })); s.raycast = () => {}; group.add(s); return s; });

    /* Trace to the CPU: along z, then along x. The screen's cable starts at the edge of the board. */
    const wire = M.copper.clone(), from = { x: x || .9 * (p.topic === "os" ? -1 : 1), z: Math.max(z, -4.4) }, to = { x: 0, z: PARTS[2].at[1] };
    wire.emissive.set(ON); wire.emissiveIntensity = 0;
    const turn = x ? { x: from.x, z: to.z + (z > 0 ? .5 : -.5) } : { x: from.x, z: to.z }, dot = new T.Mesh(new T.SphereGeometry(.1, 16, 12), new T.MeshBasicMaterial({ color: 0xbfe6ff }));
    if (p.topic !== "isa") {
      const strip = (w, d, sx, sz) => { const m = add(world, new T.BoxGeometry(w, .03, d), wire, sx, .012, sz); m.castShadow = false; };
      strip(.12, Math.abs(turn.z - from.z) + .12, from.x, (turn.z + from.z) / 2);
      if (x) strip(Math.abs(from.x), .12, from.x / 2, turn.z);
      world.add(dot);
    }
    const long = Math.abs(turn.z - from.z), all = long + (x ? Math.abs(from.x) : 0);
    const travel = t => { const at = (t * 3 + n) % all; at < long ? dot.position.set(from.x, .08, from.z + (turn.z - from.z) * at / long) : dot.position.set(from.x * (1 - (at - long) / Math.abs(from.x)), .08, turn.z); };
    return { topic: p.topic, group, tick, label, tag, shape: wide / 104, smoke, wire, dot, travel, top: p.top, on: null, pop: 0, lift: 0 };
  });

  /* Drag turns the view. A vertical swipe still scrolls the page. */
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: !still, minPolarAngle: .5, maxPolarAngle: 1.25, minAzimuthAngle: -.8, maxAzimuthAngle: .8, rotateSpeed: .6 });
  controls.target.set(0, .55, -1.5);
  canvas.style.touchAction = "pan-y";
  camera.position.set(0, 12.5, 15.5);

  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.sub(controls.target).setLength(20.5 * Math.max(1, 1.5 / camera.aspect)).add(controls.target);
    const size = (w < 600 ? 19 : 26) / h * 2 * Math.tan(camera.fov * Math.PI / 360); // label height in pixels, the same at any distance
    parts.forEach(p => p.tag.scale.set(size * p.shape, size, 1));
  };
  const resize = new ResizeObserver(fit);

  const ray = new T.Raycaster(), spot = new T.Vector2();
  let hover = null, down = null, heat = 0, warm = 0, last = 0;
  function under(e) {
    const r = canvas.getBoundingClientRect();
    spot.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(spot, camera);
    let o = ray.intersectObjects(parts.map(p => p.group))[0]?.object;
    while (o && !o.userData.topic) o = o.parent;
    return o?.userData.topic ?? null;
  }
  canvas.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { hover = e.buttons ? null : under(e); canvas.style.cursor = hover ? "pointer" : e.buttons ? "grabbing" : "grab"; } });
  canvas.addEventListener("pointerleave", () => { hover = null; });
  canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("click", e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const topic = under(e); if (topic) onpick(topic); } });

  function frame(ms) {
    const now = ms / 1000, dt = Math.min(.05, now - last), t = still ? 0 : now;
    last = now;
    for (const p of parts) {
      p.tick(t, p.on);
      p.pop = Math.max(0, p.pop - dt);
      p.lift += ((hover === p.topic && !p.on ? .16 : 0) - p.lift) * Math.min(1, dt * 12);
      p.group.position.y = p.lift + (still ? 0 : Math.abs(Math.sin(p.pop * 6)) * p.pop * .5);
      p.wire.emissiveIntensity = p.on ? .9 : 0;
      p.dot.visible = !!p.on && !still;
      if (p.dot.visible) p.travel(t);
      p.smoke.forEach((s, i) => {
        const k = (t * .22 + i / 3) % 1;
        s.visible = !p.on;
        s.position.set(Math.sin(k * 5 + i * 2) * .25 + (i - 1) * .4, p.top * .55 + k * 1.7, 0);
        s.scale.setScalar(.6 + k * 1.3); s.material.opacity = .5 * Math.sin(k * Math.PI);
      });
    }
    warm += (heat - warm) * Math.min(1, dt * 3);
    heatLight.intensity = warm * .5;
    controls.update();
    renderer.render(world, camera);
  }
  const seen = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null));

  host.replaceChildren(canvas);
  fit(); resize.observe(host); seen.observe(host);

  return {
    show(g) {
      heat = g.heat;
      const n = Object.keys(g.fixed).length;
      for (const p of parts) {
        const on = !!g.fixed[p.topic];
        if (on !== p.on) { if (on && p.on !== null) p.pop = 1.2; p.on = on; p.label.redraw(on); }
        p.tick.redraw?.(on, n);
      }
    },
    dispose() {
      renderer.setAnimationLoop(null); resize.disconnect(); seen.disconnect(); controls.dispose();
      world.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
      reflections.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
    }
  };
};
