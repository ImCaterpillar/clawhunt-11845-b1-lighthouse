(function () {
  const NS = "http://www.w3.org/2000/svg";
  const DURATION = 24;
  const state = {
    t: 0,
    playing: true,
    speed: 1,
    wind: 3,
    wobble: 3.4,
    showTrail: true,
    beamOn: true,
    palette: "dawn",
    mouseWind: 0
  };
  const palettes = {
    dawn: { sky1: "#cfe3e8", sky2: "#f5ead6", star: 0.08, beam: 0.55, accent: "#d9534f" },
    dusk: { sky1: "#f3b39b", sky2: "#f9dfb6", star: 0.2, beam: 0.7, accent: "#c85046" },
    night: { sky1: "#1d2e4a", sky2: "#4a6682", star: 1, beam: 0.95, accent: "#e8b44c" }
  };
  const scenes = [
    { name: "第一幕 · 起风折纸", title: "起风了，把心愿折进纸飞机", sub: "点击灯塔可开关光束 · 移动鼠标吹动微风" },
    { name: "第二幕 · 穿云越鲸", title: "越过浪花，鲸鱼吐出一道彩虹", sub: "海风越大，浪花与草叶摆动越明显" },
    { name: "第三幕 · 雾中灯塔", title: "雾起时，灯塔把光写给归船", sub: "点击舞台右上灯塔可切换光束" },
    { name: "第四幕 · 星夜归航", title: "星光落下，纸飞机回到掌心", sub: "24 秒循环首尾相接，可切换色板与倍速" }
  ];

  const $ = (id) => document.getElementById(id);
  const svg = $("storySvg");
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v)));
    if (parent) parent.appendChild(n);
    return n;
  }

  // Deterministic pseudo-random
  let seed = 2834;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

  // Build stars
  const stars = [];
  for (let i = 0; i < 56; i++) {
    const c = el("circle", { cx: 20 + rnd() * 1160, cy: 18 + rnd() * 280, r: 1.4 + rnd() * 2.2, fill: "#fff8d6" }, $("starsLayer"));
    stars.push({ c, phase: rnd() * Math.PI * 2 });
  }

  // Build clouds (3 clusters of hand-drawn paths)
  const clouds = [];
  for (let i = 0; i < 5; i++) {
    const g = el("g", {}, $("cloudsLayer"));
    const y = 85 + i * 48;
    const x = i * 250 + 40;
    el("path", { d: `M0 26 Q18 4 42 14 Q62 -8 88 8 Q116 -2 126 20 Q148 22 142 34 Q90 40 0 36 Z` }, g);
    el("path", { d: `M12 40 Q70 45 134 38`, fill: "none", "stroke-width": 1.4, "stroke-opacity": 0.5 }, g);
    clouds.push({ g, x, y, speed: 8 + i * 3 });
  }

  // Build wave rows
  const wavePaths = [];
  for (let r = 0; r < 7; r++) {
    const p = el("path", { d: "" }, $("wavesLayer"));
    wavePaths.push({ p, baseY: 512 + r * 27, phase: r * 0.9 });
  }

  // Build grass blades
  const grasses = [];
  for (let i = 0; i < 38; i++) {
    const gx = 12 + i * 10.2;
    const gy = 590 - Math.sin((i / 38) * Math.PI) * 24 + rnd() * 12;
    const path = el("path", { d: "" }, $("grassLayer"));
    grasses.push({ path, gx, gy, h: 20 + rnd() * 24, phase: rnd() * 6 });
  }

  // Trail circles along the flight path
  const flightPath = $("flightPath");
  const totalLen = flightPath.getTotalLength();
  const trailDots = [];
  for (let i = 0; i < 24; i++) {
    trailDots.push(el("circle", { r: 2.3, fill: "#d9534f", opacity: 0.55 }, $("planeTrail")));
  }

  function sceneIndexAt(t) { return Math.max(0, Math.min(3, Math.floor(Math.max(0, t) / 6))); }

  function render(dt) {
    const p = palettes[state.palette];
    document.documentElement.style.setProperty("--accent", p.accent);
    $("skyStop1").setAttribute("stop-color", p.sky1);
    $("skyStop2").setAttribute("stop-color", p.sky2);
    $("starsLayer").setAttribute("opacity", p.star.toFixed(3));
    $("beamCone").setAttribute("opacity", state.beamOn ? p.beam : 0);
    $("lampHalo").setAttribute("opacity", state.beamOn ? 1 : 0.25);
    stars.forEach((s) => s.c.setAttribute("opacity", (0.5 + 0.5 * Math.sin(state.t * 3 + s.phase)).toFixed(2)));

    const windAmp = state.wind + state.mouseWind;
    // Clouds drift
    clouds.forEach((c) => {
      const x = ((c.x + state.t * c.speed * (0.5 + state.wind * 0.12)) % 1380) - 120;
      c.g.setAttribute("transform", `translate(${x.toFixed(2)} ${(c.y + Math.sin(state.t + c.x) * 3).toFixed(2)})`);
    });

    // Waves undulate
    wavePaths.forEach(({ p, baseY, phase }) => {
      let d = `M -20 ${baseY.toFixed(1)}`;
      for (let x = 0; x <= 1240; x += 40) {
        const y = baseY + Math.sin(x * 0.025 + state.t * 2.4 + phase) * (3 + windAmp * 0.8);
        d += ` Q ${x + 20} ${(y - 4).toFixed(1)} ${x + 40} ${y.toFixed(1)}`;
      }
      p.setAttribute("d", d);
    });

    // Grass sway
    grasses.forEach((g) => {
      const bend = (windAmp * 2.4 + state.mouseWind * 3) + Math.sin(state.t * 3 + g.phase) * 5;
      g.path.setAttribute("d", `M${g.gx.toFixed(1)} ${g.gy.toFixed(1)} Q${(g.gx + bend * 0.4).toFixed(1)} ${(g.gy - g.h * 0.6).toFixed(1)} ${(g.gx + bend).toFixed(1)} ${(g.gy - g.h).toFixed(1)}`);
    });

    // Paper plane along cubic path (two loops per 24s)
    const u = (state.t / 12) % 1;
    const pos = flightPath.getPointAtLength(u * totalLen);
    const ahead = flightPath.getPointAtLength(Math.min(totalLen, u * totalLen + 2.5));
    const angle = Math.atan2(ahead.y - pos.y, ahead.x - pos.x) * 180 / Math.PI;
    const bob = Math.sin(state.t * 5.2) * (1.5 + windAmp * 0.35);
    $("planeGroup").setAttribute("transform", `translate(${pos.x.toFixed(2)} ${(pos.y + bob).toFixed(2)}) rotate(${angle.toFixed(2)})`);
    trailDots.forEach((c, i) => {
      const tu = (u - i * 0.0045 + 1) % 1;
      const tp = flightPath.getPointAtLength(tu * totalLen);
      c.setAttribute("cx", tp.x.toFixed(2));
      c.setAttribute("cy", (tp.y - i * 0.2).toFixed(2));
      c.setAttribute("opacity", state.showTrail ? ((1 - i / 24) * 0.75).toFixed(3) : 0);
    });

    // Whale surfacing cycle
    const wCycle = Math.sin(state.t * (Math.PI * 2 / 12));
    const wy = 526 - Math.max(0, wCycle) * 38;
    $("whaleGroup").setAttribute("transform", `translate(330 ${wy.toFixed(2)}) rotate(${(-wCycle * 6).toFixed(2)})`);
    const spoutVis = wCycle > 0.35 ? Math.min(1, (wCycle - 0.35) * 3) : 0;
    $("spoutGroup").setAttribute("opacity", spoutVis.toFixed(2));

    // Sailboat gentle bob
    const by = 546 + Math.sin(state.t * 1.7) * 5;
    $("boatGroup").setAttribute("transform", `translate(${(650 + Math.sin(state.t * 0.2) * 30).toFixed(2)} ${by.toFixed(2)}) rotate(${(Math.sin(state.t * 1.3) * 3).toFixed(2)})`);

    // Lighthouse beam rotation (slow sweeping)
    const beamAngle = Math.sin(state.t * 0.52) * 26 - 8;
    $("beamGroup").setAttribute("transform", `translate(1012 274) rotate(${beamAngle.toFixed(2)})`);
    $("sailMain").setAttribute("d", `M4 -92 Q${(40 + windAmp * 2.2).toFixed(1)} -54 40 -8 L4 -8 Z`);

    // Rough filter scale driven by wobble slider
    const dm = document.querySelector("#roughInk feDisplacementMap");
    if (dm) dm.setAttribute("scale", state.wobble.toFixed(2));

    // Update UI readouts
    const idx = sceneIndexAt(state.t);
    $("sceneBadge").textContent = scenes[idx].name;
    $("captionTitle").textContent = scenes[idx].title;
    $("captionSub").textContent = scenes[idx].sub;
    $("timeReadout").textContent = `t = ${state.t.toFixed(2)}s / 24.00s`;
    $("scrubber").value = state.t.toFixed(2);
    document.querySelectorAll(".scene-btn").forEach((b, i) => b.classList.toggle("active", i === idx));
  }

  // Animation loop + FPS
  let last = performance.now(), frames = 0, fpsTimer = performance.now();
  function tick(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (state.playing) state.t = ((state.t + dt * state.speed) % DURATION + DURATION) % DURATION;
    render(dt);
    frames++;
    if (now - fpsTimer >= 1000) {
      $("fpsReadout").textContent = `FPS ${Math.round(frames * 1000 / (now - fpsTimer))}`;
      frames = 0; fpsTimer = now;
    }
    requestAnimationFrame(tick);
  }
  $("nodeCount").textContent = `SVG 节点 ${svg.querySelectorAll("*").length}`;

  // Controls
  $("playBtn").addEventListener("click", () => {
    state.playing = !state.playing;
    $("playBtn").textContent = state.playing ? "暂停" : "播放";
  });
  $("restartBtn").addEventListener("click", () => { state.t = 0; render(0); });
  $("scrubber").addEventListener("input", (e) => { state.t = Number(e.target.value) % DURATION; render(0); });
  $("speedSelect").addEventListener("change", (e) => { state.speed = Number(e.target.value); });
  document.querySelectorAll(".scene-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.t = Number(btn.dataset.scene) * 6 + 0.1;
      render(0);
    });
  });
  document.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.palette = btn.dataset.palette;
      render(0);
    });
  });
  $("windSlider").addEventListener("input", (e) => {
    state.wind = Number(e.target.value);
    $("windVal").textContent = state.wind;
    $("windReadout").textContent = `风速 ${state.wind} 级`;
  });
  $("wobbleSlider").addEventListener("input", (e) => {
    state.wobble = Number(e.target.value);
    $("wobbleVal").textContent = state.wobble.toFixed(1);
    render(0);
  });
  $("trailToggle").addEventListener("change", (e) => { state.showTrail = e.target.checked; render(0); });
  $("beamToggle").addEventListener("change", (e) => { state.beamOn = e.target.checked; render(0); });
  $("lighthouseHit").addEventListener("click", () => {
    state.beamOn = !state.beamOn;
    $("beamToggle").checked = state.beamOn;
    render(0);
  });
  $("canvasWrap").addEventListener("mousemove", (e) => {
    const r = $("canvasWrap").getBoundingClientRect();
    state.mouseWind = ((e.clientX - r.left) / r.width - 0.5) * 6;
  });
  $("canvasWrap").addEventListener("mouseleave", () => { state.mouseWind = 0; });

  window.__story = { state, seek: (t) => { state.t = t; render(0); } };
  render(0);
  requestAnimationFrame(tick);
})();
