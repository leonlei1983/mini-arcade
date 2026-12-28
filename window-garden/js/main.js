// 窗邊一盆：流程（標題 → 種下 → 長大 → 開花 → 再種）、手勢接到植物與光、提示字、主迴圈、掉幀自動降畫質
(function () {
  'use strict';
  const BUILD = 'v1 · 2026-12-28';
  const G = window.Garden, V = G.V, $ = id => document.getElementById(id), show = (id, v) => $(id).classList.toggle('hidden', !v);
  const store = window.ArcadeSave.open({ prefix: 'window-garden', version: 1, defaults: () => ({ mute: false, seen: false }) }), D = store.data;
  $('btnReload').onclick = () => location.reload();
  let R; try { R = G.createRenderer($('view')); } catch (e) { console.warn(e.message); show('title', false); show('nogl', true); return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), A = G.createAudio(); A.setMuted(D.mute);
  let stopped = false, paused = false, still = false, mode = 'title', dna, sim, sway, water, pose, t = 0, zoom = 1, cam = 0, glow = 0, seedY = 0, seedV = 0, seedT = 0, moteT = 0;
  let phase = 0, cover = 0, coverTo = 0, press = null; const sun = { x: 0.55, y: 0 }, sunTo = { x: 0.55, y: 0 }, ph = [1, 0, 0], TITLE_SEED = 3;
  const wind = () => calm.matches ? 0.12 : 1;
  $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); stopped = true; $('noglText').textContent = '畫面中斷了，點下面重新打開。'; show('nogl', true); });

  function plant(s) { dna = G.makeDNA(s); sway = G.createSway(dna.leaves.length); sim = G.createSim(s); water = G.createWater(s); }
  function makePose() { pose = G.pose(dna, sim.g, { lean: sim.lean, droop: sim.droop, sway: [sway.x, sway.z], leaf: i => sway.leaf[i] }); }
  const gold = () => { const c = G.PAL[dna.pal].c, k = phase === 2 ? 1.5 : 2.2; return [k * (0.6 + 0.4 * c[0]), k * (0.45 + 0.35 * c[1]), k * (0.12 + 0.35 * c[2])]; };

  // ── 提示：一次一句，做過就換下一句；渴了優先講 ──
  const TIPS = ['按住畫面，幫它澆水', '手指滑過葉子，撥撥看', '拖動太陽，它會慢慢轉過去', '拉一下左邊的窗簾'], NEED = ['water', 'brush', 'sun', 'curtain'], FROM = [0, 0.34, 0.42, 0.5];
  let tipStep = 9, tipT = 0, tipNow = '';
  function say(s) { if (s === tipNow) return; tipNow = s; $('tip').classList.toggle('on', !!s); if (s) $('tip').textContent = s; }
  function did(kind) { if (NEED[tipStep] !== kind) return; tipStep++; tipT = -1.6; if (tipStep > 3) { D.seen = true; store.save({ progress: false }); } }
  function tips(dt) {
    tipT += dt; if (mode !== 'grow' || sim.bloomed) return;
    if (sim.water < 0.13) say(sim.g > 0.05 ? '有點渴了，按住澆水' : TIPS[0]); else say(tipStep < 4 && tipT > 0 && sim.g > FROM[tipStep] ? TIPS[tipStep] : '');
  }

  // ── 手勢 ──
  const px = (r, w) => r / (w * R.cam.tan[1]) * innerHeight / 2, onLeaf = (x, y) => water.leafPads(pose).some(s => { const q = R.project(s.p); return Math.hypot(q.x - x, q.y - y) < px(s.r, q.w); });
  const input = G.createInput($('view'), {
    enabled: () => !paused && !stopped && mode !== 'rewind',
    zone(x, y) { const s = R.sunXY(), cx = R.curtainX(); if (Math.hypot(x - s.x, y - s.y) < 46) return 'sun'; if (onLeaf(x, y)) return null; return y < innerHeight * 0.74 && (Math.abs(x - cx) < 26 || (x < cx && x < innerWidth * 0.2)) ? 'curtain' : null; },
    start(k) { A.unlock(); if (k !== 'water') did(k); }, stop(k) { if (k === 'water' && sim.water > 0.3) did('water'); },
    drag(k, x, y) {
      if (k === 'sun') { sunTo.x = V.cl((x / innerWidth * 2 - 1) / 0.8, -1, 1); sunTo.y = V.cl((1 - y / innerHeight * 2 - G.skyAt(ph).sunY) / 0.22, -1, 1); }
      else { const n = R.coverAt(x); if (Math.abs(n - coverTo) > 0.02) A.cloth(); coverTo = n; }
    },
    water(x, y) { if (x == null) { press = null; return; } const q = R.onZ(x, y, 0.35); press = { x: V.cl(q[0], -0.62, 0.72), y: V.cl(q[1] + 0.17, 1.28, 2.7), z: 0.35 }; },
    brush(x0, y0, x1, y1, dt) {
      const c = R.cam, dx = x1 - x0, dy = y1 - y0, sp = Math.min(1, Math.hypot(dx, dy) / dt / 900), m = V.norm(V.add(c.r.map(v => v * dx), c.u, -dy)), hit = new Set();
      for (const s of water.leafPads(pose)) {
        if (hit.has(s.i)) continue; const q = R.project(s.p), r = px(s.r, q.w) + 9, k = V.cl(((q.x - x0) * dx + (q.y - y0) * dy) / (dx * dx + dy * dy || 1)); if (Math.hypot(x0 + dx * k - q.x, y0 + dy * k - q.y) > r) continue;
        hit.add(s.i); const l = sway.leaf[s.i], f = 1.2 + 4.2 * sp; l.vx = V.cl(l.vx - V.dot(m, s.s) * f, -8, 8); l.vy = V.cl(l.vy - V.dot(m, s.n) * f * 0.9, -7, 7);
      }
      if (hit.size) { A.leaf(sp); sway.vx += m[0] * 0.10 * sp; sway.vz += m[2] * 0.06 * sp; }
      for (const f of pose.flowers) { const q = R.project(f.p); if (Math.hypot(x1 - q.x, y1 - q.y) > px(0.4 * f.sc, q.w)) continue; sway.vx += m[0] * 0.30 * sp; sway.vz -= m[1] * 0.10 * sp; A.leaf(sp * 0.6); if (f.open > 0.7 && Math.random() < 0.25) water.puff(f.p, 1, gold()); }
    },
  });

  // ── 流程 ──
  function sow() { A.click(); input.cancel(); press = null; show('title', false); show('hud', true); show('again', false); say(''); water.drops.length = 0; mode = 'rewind'; }
  function fallSeed() { plant(1 + Math.floor(Math.random() * 1e6)); sim.water = 0.05; seedY = 2.15; seedV = 0; seedT = 0; mode = 'seed'; tipStep = D.seen ? 9 : 0; tipT = -0.4; }
  function setPhase(n) { phase = n; $('btnSky').dataset.p = n; $('btnSky').setAttribute('aria-label', ['現在是白天，點一下變黃昏', '現在是黃昏，點一下變夜晚', '現在是夜晚，點一下變白天'][n]); }
  function home() { mode = 'title'; setPhase(0); plant(TITLE_SEED); sim.g = G.GROW.MAX; sim.water = 0.8; sim.bloomed = true; sim.lean = [sun.x * 0.9, 0.18]; zoom = 1; }
  function pause(v) { paused = v; input.cancel(); A.water(0); show('menu', v); if (v) view(); else { prev = 0; wake(); } }
  $('btnPlay').onclick = () => { A.unlock(); sow(); }; $('btnAgain').onclick = sow; $('btnMenu').onclick = () => { A.click(); pause(true); }; $('btnGo').onclick = () => { A.click(); pause(false); }; $('btnRe').onclick = () => { pause(false); if (mode === 'grow') sow(); };
  $('btnSky').onclick = () => { A.click(); setPhase((phase + 1) % 3); };
  const mt = () => { for (const b of document.querySelectorAll('.mute')) b.textContent = '聲音：' + (D.mute ? '關' : '開'); }; mt(); for (const b of document.querySelectorAll('.mute')) b.onclick = () => { D.mute = !D.mute; store.save({ progress: false }); A.setMuted(D.mute); mt(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && mode !== 'title' && !stopped) pause(!paused); });

  function seedStep(dt) {
    seedT += dt; if (seedT < 0.35) return; seedV -= 6.2 * dt; seedY += seedV * dt; const g = G.shapes.soilH(0, 0) + 0.02; if (seedY > g || seedV > 0) return;
    seedY = g; if (seedV < -1) { A.seed(); seedV *= -0.16; } else mode = 'grow';
  }
  function bloomed() { say('開花了'); A.bloom(); water.puff(pose.flowers[0].p, 40, gold()); }
  function tick(dt) {
    t += dt; const k = r => 1 - Math.exp(-dt * r); sun.x += (sunTo.x - sun.x) * k(7); sun.y += (sunTo.y - sun.y) * k(7); cover += (coverTo - cover) * k(6); for (let i = 0; i < 3; i++) ph[i] += ((i === phase ? 1 : 0) - ph[i]) * k(1.5);
    if (mode === 'rewind') { if (G.rewind(sim, dt)) fallSeed(); }
    else if (mode === 'seed') seedStep(dt);
    else if (mode === 'grow') { G.simStep(sim, dt, { sunX: sun.x, cover, phase, pour: water.into }); for (const e of sim.events) if (e === 'bloom') bloomed(); sim.events.length = 0; }
    else sim.lean[0] += (sun.x * 0.9 * (1 - cover * 0.6) - sim.lean[0]) * k(0.22);
    // 開花時：光慢慢變亮、鏡頭靠近、花粉一直飄一陣子，然後回到原位，出現「再種一顆」
    const since = sim.bloomed && mode === 'grow' ? sim.t - sim.bloomAt : -1, want = mode === 'grow' && sim.g > 0.93 ? V.sm(0.93, 1, sim.g) * (since < 0 ? 1 : 1 - V.sm(6, 12, since) * 0.8) : 0; glow += (want - glow) * k(1.2);
    cam += ((since >= 0 && since < 8.5 && !calm.matches ? 1 : 0) - cam) * k(0.75); if (since > 6.5 && $('again').classList.contains('hidden')) { say(''); show('again', true); }
    if (sim.g > 0.99 && mode !== 'rewind' && (moteT -= dt) < 0) { moteT = since >= 0 && since < 9 ? 0.16 : 1.3; const f = pose && pose.flowers[Math.floor(Math.random() * pose.flowers.length)]; if (f && f.open > 0.6) water.puff(f.p, 1, gold()); }
    G.swayStep(sway, dt, wind() * (1 - cover * 0.3)); zoom += (V.sm(0.10, 0.70, sim.g) - zoom) * k(mode === 'rewind' ? 5 : 2.2);
    makePose(); water.step(dt, { pose, sway, press, view: R.cam ? R.cam.f.map(x => -x) : [0, 0, 1], onDrip: s => A.drip(s) }); motes = water.moteStep(dt, t); camX += (pose.tip[0] * (mode === 'title' ? 0.12 : 0.3 + cam * 0.35) * V.cl(innerHeight / innerWidth) - camX) * k(1.2); A.water(water.flow); tips(dt);
  }
  let motes = [], camX = 0;
  function view() {
    const soil = G.shapes.soilH(0, 0) + 0.02, seed = mode === 'seed' ? [0, seedY, 0.03] : mode === 'grow' && sim.g < 0.06 ? [0, soil - sim.g * 0.9, 0.03] : null;
    R.draw({ pose, dna, sky: G.skyAt(ph), sun, cover, wet: V.sm(0, 0.7, sim.water), pour: water.pour, spots: water.spots, drops: water.view, jets: water.jets, can: water.can, motes, seed, t, wind: wind(), zoom, camX: camX, push: cam * 1.35, lift: cam * 0.36, glow: glow * 0.36 + ph[2] * 0.12, bloom: glow });
  }

  // ── 主迴圈：暫停、分頁隱藏就完全停；掉幀先降解析度，降了沒變快（例如省電模式鎖 30 格）就還原 ──
  let prev = 0, raf = 0; const quality = G.createQuality(3);
  function frame(now) { raf = 0; if (stopped || paused || still) return; const ms = prev ? now - prev : 16; prev = now; const lv = quality.feed(ms); if (lv >= 0) R.setQuality(lv);   // 換級會清空畫布，所以一定在畫之前換
    tick(Math.min(0.05, ms / 1000)); view(); wake(); }
  function wake() { if (!raf && !stopped && !paused && !still && !document.hidden) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; input.cancel(); A.water(0); if (mode === 'grow' || mode === 'seed') pause(true); } else { prev = 0; wake(); } });
  addEventListener('resize', () => { if (paused && !stopped) requestAnimationFrame(view); });

  home(); makePose(); wake();
  // 測試入口：still(true) 停住主迴圈讓截圖穩定；skip(秒, 會不會照顧) 用固定步長快轉
  window.__garden = {
    BUILD,
    R, view, tick, get sim() { return sim; }, get mode() { return mode; }, get pose() { return pose; }, get water() { return water; }, get sway() { return sway; }, get dna() { return dna; }, get cover() { return cover; }, get sun() { return sun; }, get paused() { return paused; }, get tip() { return tipNow; }, get phase() { return phase; },
    start(s, g) { show('title', false); show('hud', true); show('again', false); plant(s); mode = 'grow'; sim.g = g || 0; sim.water = 0.6; sim.lean = [sun.x * 0.8, 0.18]; zoom = V.sm(0.10, 0.70, sim.g); tipStep = 9; if (sim.g >= 1) { sim.bloomed = true; sim.bloomAt = -99; } },
    skip(s, care) { for (let i = 0; i < s * 60; i++) { if (care && sim.water < 0.3) sim.water = 0.95; tick(1 / 60); } }, still(v) { still = v; prev = 0; wake(); },
    setPhase(p) { setPhase(p); for (let i = 0; i < 3; i++) ph[i] = i === p ? 1 : 0; }, setCover(v) { coverTo = cover = v; }, setSun(x, y) { sunTo.x = sun.x = x; sunTo.y = sun.y = y || 0; }, press(x, y) { press = x == null ? null : { x, y, z: 0.35 }; },
  };
})();
