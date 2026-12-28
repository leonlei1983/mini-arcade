// 小小水族箱：手指操作、按鈕、設定存檔、主迴圈（分頁隱藏或暫停就停止畫；畫不動自動降畫質）
(function () {
  'use strict';
  const BUILD = 'v1 · 2026-12-28';
  const T = window.Tank, $ = id => document.getElementById(id), show = (id, v) => $(id).classList.toggle('hidden', !v), q = new URLSearchParams(location.search);
  const store = window.ArcadeSave.open({ prefix: 'fish-tank', version: 1, defaults: () => ({ mute: false, night: false, seen: 0 }) }), D = store.data, keep = () => store.save({ progress: false });
  const cv = $('view'), mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fail = t => { $('failText').textContent = t; show('fail', true); show('bar', false); show('hint', false); };
  let R = null; try { R = T.createRenderer(cv); } catch (e) { console.error(e); } if (!R) { fail('這台裝置的瀏覽器沒辦法顯示這個水族箱。換一個瀏覽器，或更新系統後再試試。'); return; }
  const A = T.createAudio(); A.setMuted(D.mute);
  let tank, lay, field, S, time = 0, acc = 0, prev = 0, raf = 0, paused = false, lost = false, manual = false, W = 0, H = 0, nightTo = (q.get('night') ? q.get('night') === '1' : D.night) ? 1 : 0;

  function fit() {
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; tank = T.createTank(w / h); lay = T.layout(tank); field = T.createField(w / h);
    const was = S; S = T.createSim(tank, lay, +(q.get('seed') || 11)); if (was) S.adopt(was); else S.night = nightTo;
    S.flowAt = flowAt; R.resize(w, h, tank, lay, field); if (!raf) R.draw(S, field, time, mq.matches);
  }
  const uvOf = (x, y, z) => { const p = R.project(x, y, z); return [p.x / W, 1 - p.y / H]; };
  function flowAt(x, y, z) { const u = uvOf(x, y, z), i = Math.floor(u[0] * field.FX), j = Math.floor(u[1] * field.FY); if (i < 0 || j < 0 || i >= field.FX || j >= field.FY) return null; const o = (j * field.FX + i) * 2; return { x: field.vel[o], y: field.vel[o + 1] }; }

  // ── 手指 ──
  const ges = T.createGesture(); let pid = null, lx = 0, ly = 0, lt = 0, trail = 0, sp = 0;
  function act(e) {
    if (!e) return; const fg = S.finger, z = -0.9 * tank.k, p = R.unproject(e.x, e.y == null ? 0 : e.y, z);
    if (e.type === 'feed') { S.feed(R.unproject(e.x, 0, -1.2 * tank.k).x, e.n); field.poke(e.x / W, 1 - Math.min(0.12, ly / H), 0.02, 0.5); A.feed(); seen(1); return; }
    const u = e.x / W, v = 1 - e.y / H; if (e.type === 'touch') { fg.on = true; fg.still = 0; fg.speed = 0; fg.x = p.x; fg.y = p.y; fg.z = z; field.poke(u, v, 0.022, 0.75); for (let i = 0; i < 3; i++) S.bubble(p.x + (Math.random() - .5) * .2, p.y, p.z, .02 + Math.random() * .035); A.touch(); return; }
    const now = performance.now(), dt = Math.max(0.004, (now - lt) / 1000), vx = (p.x - fg.x) / dt, vy = (p.y - fg.y) / dt, sv = Math.hypot(vx, vy), cl = Math.min(1, 15 * tank.k / (sv || 1)); lt = now; if (!fg.on) { fg.on = true; fg.still = 0; }
    const len = Math.hypot(e.dx, e.dy), n = Math.min(10, Math.ceil(len / 9)); for (let i = 1; i <= n; i++) { const t = i / n; field.poke((e.x - e.dx * (1 - t)) / W, 1 - (e.y - e.dy * (1 - t)) / H, 0.019, Math.min(0.34, 0.07 + len * 0.014)); }
    field.push(u, v, vx * cl * 3.4, vy * cl * 3.4, 0.085, Math.min(dt, 0.05) * 1.6); fg.x = p.x; fg.y = p.y; fg.speed = Math.max(fg.speed, Math.min(sv, 20)); trail += len; while (trail > 17) { trail -= 17; S.bubble(p.x + (Math.random() - .5) * .3 * tank.k, p.y + (Math.random() - .5) * .2 * tank.k, p.z + (Math.random() - .5) * .3, .018 + Math.random() ** 2 * .075); } A.wake(sv / tank.k * 0.4);
  }
  cv.addEventListener('pointerdown', e => { if (pid != null || paused) return; pid = e.pointerId; lx = e.clientX; ly = e.clientY; lt = performance.now(); try { cv.setPointerCapture(pid); } catch (_) { /* 模擬觸控沒有 id */ } act(ges.down(lx, ly, H)); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const x = e.clientX, y = e.clientY; if (x === lx && y === ly) return; lx = x; ly = y; act(ges.move(x, y, H)); });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { if (e.pointerId === pid) { pid = null; ges.up(); if (S.finger.still > 0.8) seen(2); S.finger.on = false; S.finger.still = 0; } });
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ── 提示：做過就不再出現 ──
  const HINTS = ['點一下水面，撒一點飼料', '手指停在水裡，等牠們靠過來']; let hintT = 0;
  function hint() { const i = D.seen & 1 ? D.seen & 2 ? -1 : 1 : 0; $('hint').textContent = i < 0 ? '' : HINTS[i]; $('hint').classList.toggle('on', i >= 0 && !q.has('t')); } function seen(b) { if (D.seen & b) return; D.seen |= b; keep(); $('hint').classList.remove('on'); clearTimeout(hintT); hintT = setTimeout(hint, 5000); } hintT = setTimeout(hint, 1600);

  // ── 按鈕 ──
  const ui = () => { $('btnNight').setAttribute('aria-label', nightTo ? '切換成白天' : '切換成夜晚'); $('btnNight').classList.toggle('on', !!nightTo); $('btnMute').setAttribute('aria-label', D.mute ? '打開聲音' : '關掉聲音'); $('btnMute').classList.toggle('off', D.mute); };
  function setNight(v) { nightTo = v ? 1 : 0; D.night = !!v; keep(); A.night(v); ui(); }
  function pause(v) { paused = v; show('pause', v); if (v) stop(); else go(); }
  $('btnNight').addEventListener('click', () => setNight(!nightTo)); $('btnMute').addEventListener('click', () => { D.mute = !D.mute; keep(); A.setMuted(D.mute); ui(); if (!D.mute) A.touch(); }); $('btnPause').addEventListener('click', () => pause(true)); $('btnGo').addEventListener('click', () => pause(false)); window.addEventListener('keydown', e => { if (e.key === 'Escape') pause(!paused); }); ui();

  // ── 主迴圈 ──
  function tick(dt) {
    acc = Math.min(0.1, acc + dt); time += dt; S.night += (nightTo - S.night) * (1 - Math.exp(-dt * 1.7)); if (Math.abs(nightTo - S.night) < 0.002) S.night = nightTo;
    while (acc >= T.DT) { S.step(); field.step(T.DT); acc -= T.DT; const fg = S.finger; fg.speed *= 0.82; for (const f of S.fish) if (f.v > 0.3) { const u = uvOf(f.x, f.y, f.z); field.push(u[0], u[1], Math.cos(f.yaw) * f.v * 0.9, 0, 0.05, T.DT); } }
    for (const e of S.events) if (e.type === 'eat') A.eat(); S.events.length = 0;
  }
  let fr = 0, ft = 0, before = 0, settled = false, slow = -1;   // 剛打開的頭 2 秒在準備畫面，不算；連續兩次都慢才降
    // 省電模式會把畫面鎖在 30 格：降一級沒變快就調回來，不再降
  function frame(now) {
    raf = requestAnimationFrame(frame); const real = (now - prev) / 1000 || 0.016, dt = Math.min(0.05, real); prev = now; if (manual) return;
    if (real < 0.5) { fr++; ft += real; if (ft > 2) { const fps = fr / ft; if (before && fps > 27 && fps < 33 && fps < before * 1.12) { R.setLevel(R.level - 1); settled = true; } before = 0; slow = slow < 0 ? 0 : fps < 45 ? slow + 1 : 0; if (slow >= 2 && R.level < R.levels - 1 && !settled && !q.has('hq')) { slow = 0; before = fps; R.setLevel(R.level + 1); } fr = 0; ft = 0; } }
    tick(dt); R.draw(S, field, time, mq.matches);
  }
  function go() { if (!raf && !paused && !lost && !document.hidden) { prev = performance.now(); fr = ft = 0; raf = requestAnimationFrame(frame); } } function stop() { cancelAnimationFrame(raf); raf = 0; }
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : go()); let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 120); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; stop(); fail('畫面被系統收回了，重新整理就會回來。'); });
  try { fit(); } catch (e) { console.error(e); lost = true; fail('這台裝置的瀏覽器沒辦法顯示這個水族箱。換一個瀏覽器，或更新系統後再試試。'); return; }
  if (q.has('t')) { for (let i = 0, n = Math.min(600, +q.get('t')) * 60; i < n; i++) tick(T.DT); } go();
  window.__tank = { BUILD, R, T, get S() { return S; }, get tank() { return tank; }, get field() { return field; }, get paused() { return paused; }, get running() { return !!raf; }, setNight, tick, act, ges, set manual(v) { manual = v; }, draw() { R.draw(S, field, time, mq.matches); }, run(s) { for (let i = 0, n = Math.round(s * 60); i < n; i++) tick(T.DT); R.draw(S, field, time, mq.matches); }, night(v) { nightTo = S.night = v; },
    // 鏡頭拉到某條魚旁邊：dist 是幾個身長，az 是繞著魚的角度（0＝從正面看魚缸的方向）
    look(id, dist, az, el) { if (id == null) { R.closeup(null); return; } const f = S.fish[id], d = f.len * (dist || 2.2), a = az || 0, e = el || 0.05; R.closeup({ eye: [f.x + Math.sin(a) * d * Math.cos(e), f.y + Math.sin(e) * d, f.z + Math.cos(a) * d * Math.cos(e)], at: [f.x, f.y, f.z], tan: 0.392 }); } };
})();
