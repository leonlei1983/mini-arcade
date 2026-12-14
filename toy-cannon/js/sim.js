// 玩具砲台大進擊：遊戲邏輯（純邏輯，瀏覽器與 node 測試共用）：砲台射小兵、穿過倍增門變多、跟紅兵互撞、推倒城堡
(function (root) {
  'use strict';
  const T = root.Toy = root.Toy || {};
  const W = 360, H = 640, CANNON_Y = 586, MUZZLE_Y = 560;
  const CASTLE = { x: 180, y: 92, w: 156, bottom: 150 };
  const FIRE_EVERY = 0.085, SHOT_VY = -330, RUN = 150, MAX_BLUE = 420, MAX_RED = 160, R = 5.5;
  T.W = W; T.H = H; T.CANNON_Y = CANNON_Y; T.CASTLE = CASTLE; T.R = R; T.DT = 1 / 60;

  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  // def：{ title, ammo, hp（城堡血）, red: { every（秒）, speed, burst }, gates: [{ y, cx, w, op: 'x'|'+'|'-', n, amp, spd, ph }] }
  T.createLevel = function (def, seed) {
    return {
      def, t: 0, rand: rng(seed || 7), result: null, reason: '', stars: 0,
      cannon: { x: 180, tx: 180, hp: 3, firing: false, acc: 0 },
      ammo: def.ammo, hp: def.hp, hpMax: def.hp,
      gates: def.gates.map((g, i) => ({ ...g, i, x: g.cx, left: g.op === '-' ? g.n : 0, gone: false, flash: 0 })),
      blue: [], red: [], redAcc: 0, events: [], hitCount: 0, killed: 0, made: 0,
    };
  };

  T.aim = (s, x) => { s.cannon.tx = Math.max(24, Math.min(W - 24, x)); };
  T.fire = (s, on) => { s.cannon.firing = !!on; };

  function addBlue(s, x, y, vy, passed) {
    if (s.blue.length >= MAX_BLUE) return false;
    s.blue.push({ x: Math.max(8, Math.min(W - 8, x)), y, vx: 0, vy, passed: passed || 0, run: false, dead: false, ph: s.rand() * 6 });
    return true;
  }

  T.step = function (s, dt) {
    if (s.result) return;
    s.t += dt;
    const c = s.cannon, d = s.def;
    // 砲台移動與射擊
    const mv = 900 * dt; c.x += Math.max(-mv, Math.min(mv, c.tx - c.x));
    if (c.firing && s.ammo > 0) {
      c.acc += dt;
      while (c.acc >= FIRE_EVERY && s.ammo > 0) { c.acc -= FIRE_EVERY; s.ammo--; addBlue(s, c.x + (s.rand() - 0.5) * 16, MUZZLE_Y, SHOT_VY); s.events.push({ type: 'shot' }); }
    } else c.acc = Math.min(c.acc, FIRE_EVERY);
    // 門移動
    for (const g of s.gates) { g.x = g.cx + (g.amp || 0) * Math.sin(s.t * (g.spd || 1) + (g.ph || 0)); g.flash = Math.max(0, g.flash - dt); }
    // 紅兵從城堡出來
    s.redAcc += dt;
    if (d.red && s.redAcc >= d.red.every) {
      s.redAcc -= d.red.every;
      for (let k = 0; k < (d.red.burst || 1) && s.red.length < MAX_RED; k++) s.red.push({ x: CASTLE.x + (s.rand() - 0.5) * CASTLE.w * 0.7, y: CASTLE.bottom + 4, dead: false, ph: s.rand() * 6 });
    }
    // 藍兵：先往上飛，飛過門之後跑向城堡
    for (const b of s.blue) {
      if (b.dead) continue;
      const py = b.y;
      if (!b.run) { b.y += b.vy * dt; if (b.y < 300) b.run = true; }
      else {
        const dx = CASTLE.x - b.x, dy = CASTLE.bottom - 10 - b.y, L = Math.hypot(dx, dy) || 1;
        const k = b.y < 240 ? 0.8 : 0.22;
        b.x += dx / L * RUN * dt * k; b.y += (b.y > 240 ? -RUN : dy / L * RUN) * dt;
      }
      b.x = Math.max(8, Math.min(W - 8, b.x));
      // 過門
      for (const g of s.gates) {
        if (g.gone || (b.passed & (1 << g.i))) continue;
        if (py > g.y && b.y <= g.y && Math.abs(b.x - g.x) <= g.w / 2) {
          b.passed |= 1 << g.i; g.flash = 0.12;
          if (g.op === 'x') { for (let k = 1; k < g.n; k++) { if (addBlue(s, b.x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 10, b.y - 2 - k * 3, b.vy, b.passed)) { s.blue[s.blue.length - 1].run = b.run; s.made++; } } }
          else if (g.op === '+') { for (let k = 0; k < g.n; k++) { if (addBlue(s, b.x + (k % 2 ? 1 : -1) * (4 + k * 3), b.y - 2, b.vy, b.passed)) { s.blue[s.blue.length - 1].run = b.run; s.made++; } } g.op = 'used'; g.gone = true; }
          else if (g.op === '-') { b.dead = true; g.left--; if (g.left <= 0) { g.gone = true; s.events.push({ type: 'gateBreak', gate: g.i }); } }
          s.events.push({ type: 'gate', gate: g.i, op: g.op });
          if (b.dead) break;
        }
      }
      // 撞城堡
      if (!b.dead && b.y <= CASTLE.bottom && Math.abs(b.x - CASTLE.x) < CASTLE.w / 2 + 4) {
        b.dead = true; s.hp--; s.hitCount++; s.events.push({ type: 'hit', x: b.x });
      } else if (!b.dead && b.y < CASTLE.bottom - 20) b.dead = true;
    }
    // 紅兵往砲台走
    const rs = (d.red && d.red.speed) || 50;
    for (const r of s.red) {
      if (r.dead) continue;
      r.y += rs * dt;
      r.x += Math.max(-1, Math.min(1, (c.x - r.x) / 120)) * rs * 0.35 * dt;
      if (r.y >= CANNON_Y - 14) { r.dead = true; c.hp--; s.events.push({ type: 'hurt' }); }
    }
    // 藍紅相撞：一換一（用格子加速）
    const G = 12, grid = new Map();
    for (const r of s.red) if (!r.dead) { const k = ((r.x / G) | 0) + ',' + ((r.y / G) | 0); (grid.get(k) || grid.set(k, []).get(k)).push(r); }
    for (const b of s.blue) {
      if (b.dead) continue;
      const gx = (b.x / G) | 0, gy = (b.y / G) | 0;
      out: for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const cell = grid.get((gx + i) + ',' + (gy + j)); if (!cell) continue;
        for (const r of cell) if (!r.dead && (r.x - b.x) ** 2 + (r.y - b.y) ** 2 < (R * 2) ** 2) { r.dead = true; b.dead = true; s.killed++; s.events.push({ type: 'pop', x: (r.x + b.x) / 2, y: (r.y + b.y) / 2 }); break out; }
      }
    }
    s.blue = s.blue.filter(b => !b.dead); s.red = s.red.filter(r => !r.dead);
    // 輸贏
    if (s.hp <= 0) { s.hp = 0; s.result = 'win'; s.stars = Math.max(1, c.hp); s.events.push({ type: 'win' }); }   // 星數＝砲台剩幾顆心
    else if (c.hp <= 0) { s.result = 'lose'; s.reason = '紅兵衝到砲台了！'; s.events.push({ type: 'lose' }); }
    else if (s.ammo <= 0 && !s.blue.length) { s.result = 'lose'; s.reason = '小兵用完了，城堡還沒倒…'; s.events.push({ type: 'lose' }); }
  };

  // 測試與示範用的機器人：瞄準「現在最划算」的門（倍數大、+n 多，不碰 − 門），一直射
  T.bot = function (s, mode) {
    T.fire(s, true);
    if (mode === 'center') { T.aim(s, 180); return; }
    if (mode === 'bad') { const g = s.gates.find(q => q.op === '-' && !q.gone) || s.gates[0]; T.aim(s, g ? g.x : 180); return; }
    // 往上飛到門的時間差：預測門會在哪
    let best = null, bv = -1;
    for (const g of s.gates) {
      if (g.gone || g.op === '-') continue;
      const tt = (MUZZLE_Y - g.y) / 300, gx = g.cx + (g.amp || 0) * Math.sin((s.t + tt) * (g.spd || 1) + (g.ph || 0));
      const val = (g.op === 'x' ? g.n * 10 : g.n) - g.y * 0.002;
      if (val > bv) { bv = val; best = gx; }
    }
    T.aim(s, best == null ? 180 : best);
  };

  if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
