// 一夫當關：遊戲規則（純邏輯，瀏覽器與 node 測試共用）
// 座標：x 左右（中路 0、左路 -11、右路 +11），d 前方距離（隊伍在 0，敵人從遠處往 0 走）
// 三條路：左＝囚車（便宜、一次救 2～5 人）、中＝沒完沒了的敵軍與王、右＝大門（很硬，打開是整隊援軍與重兵器）。人只有一隊，站哪裡就是取捨。
(function (root) {
  'use strict';
  const P = root.Pass = root.Pass || {};
  const C = P.C = {
    LX: -11, RX: 11, XMAX: 12.5, MOUTH: 24, COLS: 18, GAP: 0.5, ROW: 0.68, FAR: 72, MAXFOE: 1150, MAXUNIT: 150,
    RATE: 0.43, BSPD: 44, RANGE: 46, CAGE_D: 14, GATE_D: 21,
    // 囚車：[木柵血量, 救出人數]；最後一格之後照倍率繼續
    CAGES: [[4, 2], [6, 2], [10, 3], [15, 3], [24, 4], [34, 4], [50, 5], [70, 5], [100, 6]],
    // 大門：血量、打開後
    GATES: [{ hp: 260, men: 36 }, { hp: 900, machine: true }, { hp: 1700, men: 50 }],
    FOE_V: 0.63, BOSS_HP: 4200, BOSS_V: 0.72, BOSS_D: 70, HIT_EVERY: 1.9, HIT_MEN: 9,
  };
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // 出了隘口就散開，並往隊伍的方向靠
  const fan = d => 1 + 0.75 * smooth(C.MOUTH, 5, d), pull = d => smooth(C.MOUTH, 3, d);
  P.foeX = (c, d, sx) => (c - (C.COLS - 1) / 2) * C.GAP * fan(d) + pull(d) * sx;
  // 站位：向日葵排列，人越多圈越大
  P.slot = (i, hole) => { i += hole || 0; const r = 0.5 * Math.sqrt(i + 0.15), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r * 0.86]; };

  // 有重兵器時中間空出位置給它
  const HOLE = 15; P.radius = g => 0.5 * Math.sqrt(g.units.length + (g.machine ? HOLE : 0));

  P.create = function (seed) {
    const g = { t: 0, rnd: rng(seed || 1), x: 0, tx: 0, units: [], foes: [], cols: [], shots: [], events: [], kills: 0, best: 1, result: null, cage: null, gate: null, boss: null, machine: null, uid: 0, lead: 0 };
    for (let c = 0; c < C.COLS; c++) g.cols.push([]);
    g.boss = { hp: C.BOSS_HP, max: C.BOSS_HP, d: C.BOSS_D, x: 0, cd: 1.2, flash: 0, swing: 0 };
    g.cage = { i: 0, hp: C.CAGES[0][0], max: C.CAGES[0][0], men: C.CAGES[0][1], d: C.CAGE_D, flash: 0 };
    g.gate = { i: 0, hp: C.GATES[0].hp, max: C.GATES[0].hp, d: C.GATE_D, flash: 0, wait: 0 };
    addUnits(g, 1, 0, 0);
    for (let d = 30; d < C.FAR; d += C.ROW) row(g, d);
    return g;
  };
  function addUnits(g, n, x, d) { for (let i = 0; i < n && g.units.length < C.MAXUNIT; i++) g.units.push({ id: g.uid++, x: x + (g.rnd() - 0.5) * 3, d: d + (g.rnd() - 0.5) * 2.4, cd: g.rnd() * C.RATE, kick: 0, run: 1 }); g.best = Math.max(g.best, g.units.length); }
  function row(g, d) {
    const hard = Math.min(0.3, Math.max(0, (g.t - 22) * 0.006));
    for (let c = 0; c < C.COLS; c++) { if (g.foes.length >= C.MAXFOE) return; const big = g.rnd() < hard, e = { c, d: d + (g.rnd() - 0.5) * 0.4, jx: (g.rnd() - 0.5) * 0.22, x: 0, hp: big ? 4 : 1, big, ph: g.rnd() * 6.28, flash: 0, dead: false }; e.x = P.foeX(c, e.d, g.x) + e.jx; g.cols[c].push(e); g.foes.push(e); }
  }
  function kill(g, e, dir) { if (e.dead) return; e.dead = true; g.kills++; g.events.push({ type: 'kill', x: e.x, d: e.d, big: e.big, dir: dir || 0, ph: e.ph }); }
  function hurtFoe(g, e, dmg, dir) { e.hp -= dmg; e.flash = 1; if (e.hp <= 0) kill(g, e, dir); }
  P.front = g => { let m = 99; for (const col of g.cols) if (col.length && col[0].d < m) m = col[0].d; return m; };

  P.step = function (g, dt) {
    if (g.result) { g.t += dt; return; }
    g.t += dt;
    g.tx = Math.max(-C.XMAX, Math.min(C.XMAX, g.tx));
    const px = g.x; g.x += Math.max(-19 * dt, Math.min(19 * dt, g.tx - g.x)); g.lead = (g.x - px) / dt;
    units(g, dt); foes(g, dt); shots(g, dt); lanes(g, dt); boss(g, dt);
    if (!g.units.length && !g.result) { g.result = 'lose'; g.events.push({ type: 'lose' }); }
  };
  function units(g, dt) {
    const front = P.front(g);
    for (let i = 0; i < g.units.length; i++) {
      const u = g.units[i], s = P.slot(i, g.machine ? HOLE : 0), tx = g.x + s[0], td = -s[1], dx = tx - u.x, dd = td - u.d, L = Math.hypot(dx, dd), v = Math.min(L, (u.run ? 13 : 24) * dt);
      if (L > 1e-4) { u.x += dx / L * v; u.d += dd / L * v; }
      if (u.run && L < 0.6) u.run = 0;
      u.kick = Math.max(0, u.kick - dt * 6);
      u.cd -= dt;
      if (u.cd <= 0 && !u.run) {
        u.cd += C.RATE * (0.92 + g.rnd() * 0.16); if (u.cd < 0) u.cd = 0;
        u.kick = 1; const to = g.x + s[0] * 0.55; // 子彈往隊伍正前方稍微收攏
        g.shots.push({ x: u.x, d: u.d + 0.8, vx: (to - u.x) / (26 / C.BSPD), dmg: 1, r: 0.42, pierce: 0, left: C.RANGE });
        g.events.push({ type: 'shot', x: u.x, d: u.d });
      }
    }
    if (g.machine) {
      const m = g.machine, tx = g.x, td = 0; m.x += (tx - m.x) * Math.min(1, dt * 5); m.d += (td - m.d) * Math.min(1, dt * 2.2); m.cd -= dt; m.kick = Math.max(0, m.kick - dt * 3);
      if (m.cd <= 0) { m.cd += 1.15; m.kick = 1; for (const o of [-0.7, 0, 0.7]) g.shots.push({ x: m.x + o, d: m.d + 1, vx: o * 1.6, dmg: 14, r: 0.85, pierce: 16, left: C.RANGE + 6, heavy: true }); g.events.push({ type: 'heavy', x: m.x, d: m.d }); }
    }
    g.near = front;
  }
  function foes(g, dt) {
    const v = C.FOE_V * (1 + Math.min(0.75, g.t * 0.009));
    let last = 0;
    for (const col of g.cols) {
      let prev = -99;
      for (const e of col) {
        const w = e.d < C.MOUTH ? 1.25 : 1; e.d = Math.max(e.d - v * w * dt, prev + C.ROW * 0.8); prev = e.d;
        const k = Math.min(1, dt * 5); e.x += (P.foeX(e.c, e.d, g.x) + e.jx - e.x) * k; e.flash = Math.max(0, e.flash - dt * 7);
      }
      if (col.length) last = Math.max(last, col[col.length - 1].d);
    }
    if (last < C.FAR - C.ROW) row(g, last + C.ROW);
    // 撞進隊伍：一換一
    const R = P.radius(g) + 0.55;
    for (const col of g.cols) for (let i = 0; i < col.length && col[i].d < R + 0.4; i++) {
      const e = col[i]; if (e.dead || !g.units.length) continue;
      if (Math.hypot(e.x - g.x, e.d) < R || e.d < -R) { let b = 0, bd = 1e9; g.units.forEach((u, j) => { const q = (u.x - e.x) ** 2 + (u.d - e.d) ** 2; if (q < bd) { bd = q; b = j; } }); fall(g, b); hurtFoe(g, e, 3, 0); }
    }
    sweep(g);
  }
  function fall(g, j) { const u = g.units[j]; g.units.splice(j, 1); g.events.push({ type: 'fall', x: u.x, d: u.d }); }
  function sweep(g) { let any = false; for (const e of g.foes) if (e.dead) { any = true; break; } if (!any) return; g.foes = g.foes.filter(e => !e.dead); for (let c = 0; c < C.COLS; c++) g.cols[c] = g.cols[c].filter(e => !e.dead); }
  function shots(g, dt) {
    const B = g.boss, cg = g.cage, gt = g.gate;
    for (const s of g.shots) {
      s.x += s.vx * dt; s.d += C.BSPD * dt; s.left -= C.BSPD * dt; if (s.left <= 0) { s.dead = true; continue; }
      if (s.d > C.MOUTH && Math.abs(Math.abs(s.x) - 6.4) < 1.5) { s.dead = true; g.events.push({ type: 'spark', x: s.x, d: s.d }); continue; }
      const mid = (s.x - pull(s.d) * g.x) / (C.GAP * fan(s.d)) + (C.COLS - 1) / 2, reach = Math.ceil(s.r / (C.GAP * fan(s.d)) + 0.4);
      for (let c = Math.max(0, Math.floor(mid) - reach); c <= Math.min(C.COLS - 1, Math.ceil(mid) + reach) && !s.dead; c++) {
        const col = g.cols[c];
        for (let i = 0; i < col.length && col[i].d < s.d + 0.5; i++) {
          const e = col[i]; if (e.dead || e.d < s.d - 0.75 || Math.abs(e.x - s.x) > s.r) continue;
          hurtFoe(g, e, s.dmg, s.vx); if (s.pierce-- <= 0) { s.dead = true; break; }
        }
      }
      if (s.dead) continue;
      if (Math.abs(s.x - B.x) < 1.7 && s.d > B.d - 0.9 && s.d < B.d + 1.5) { B.hp -= s.dmg; B.flash = 1; s.dead = true; g.events.push({ type: 'hit', x: s.x, d: B.d - 0.9, y: 1.2 + g.rnd() * 3, heavy: s.heavy }); continue; }
      if (cg && Math.abs(s.x - C.LX) < 2.3 && s.d > cg.d - 1.2 && s.d < cg.d + 1) { cg.hp -= s.dmg; cg.flash = 1; s.dead = true; g.events.push({ type: 'hit', x: s.x, d: cg.d - 1.2, y: 1 + g.rnd(), wood: true }); continue; }
      if (gt && gt.wait <= 0 && Math.abs(s.x - C.RX) < 3.4 && s.d > gt.d - 0.6 && s.d < gt.d + 1.2) { gt.hp -= s.dmg; gt.flash = 1; s.dead = true; g.events.push({ type: 'hit', x: s.x, d: gt.d - 0.6, y: 0.8 + g.rnd() * 2.6, wood: true }); }
    }
    g.shots = g.shots.filter(s => !s.dead); sweep(g);
  }
  function lanes(g, dt) {
    const a = g.cage, b = g.gate;
    a.flash = Math.max(0, a.flash - dt * 7); if (b) b.flash = Math.max(0, b.flash - dt * 7);
    a.d += (C.CAGE_D - a.d) * Math.min(1, dt * 4.5);
    if (a.hp <= 0) {
      g.events.push({ type: 'cage', x: C.LX, d: a.d, men: a.men }); addUnits(g, a.men, C.LX, a.d);
      const i = a.i + 1, last = C.CAGES.length - 1, k = i > last ? Math.pow(1.35, i - last) : 1, q = C.CAGES[Math.min(i, last)];
      g.cage = { i, hp: Math.round(q[0] * k), max: Math.round(q[0] * k), men: q[1], d: a.d + 4.2, flash: 0 };
    }
    if (b && b.wait > 0) { b.wait -= dt; }
    if (b && b.hp <= 0) {
      const q = C.GATES[b.i]; g.events.push({ type: 'gate', x: C.RX, d: b.d, men: q.men || 0, machine: !!q.machine });
      if (q.men) addUnits(g, q.men, C.RX, b.d + 3); if (q.machine) g.machine = { x: C.RX, d: b.d + 2, cd: 1.2, kick: 0 };
      const n = C.GATES[b.i + 1]; g.gate = n ? { i: b.i + 1, hp: n.hp, max: n.hp, d: C.GATE_D, flash: 0, wait: 1.6 } : null;
    }
  }
  function boss(g, dt) {
    const B = g.boss; B.flash = Math.max(0, B.flash - dt * 7); B.swing = Math.max(0, B.swing - dt * 1.6);
    if (B.hp <= 0) { g.result = 'win'; g.events.push({ type: 'win', x: B.x, d: B.d }); for (const e of g.foes) if (e.d < 34) kill(g, e, (e.x - B.x)); sweep(g); return; }
    const stop = P.radius(g) + 2.6; if (B.d > stop) B.d -= C.BOSS_V * (B.d < C.MOUTH ? 1.5 : 1) * dt;
    B.x += (pull(B.d) * g.x - B.x) * Math.min(1, dt * 1.4);
    if (B.d <= stop + 0.3) { B.cd -= dt; if (B.cd <= 0) { B.cd = C.HIT_EVERY; B.swing = 1; g.events.push({ type: 'smash', x: B.x, d: B.d - 2 }); for (let k = 0; k < C.HIT_MEN && g.units.length; k++) { let b = 0, bd = 1e9; g.units.forEach((u, j) => { const q = (u.x - B.x) ** 2 + (u.d - B.d) ** 2; if (q < bd) { bd = q; b = j; } }); fall(g, b); } } }
  }

  // 機器人：測試與自動展示用。plan：smart＝會取捨；left／mid／right＝只站一邊；idle＝不動
  P.bot = function (g, plan) {
    if (plan === 'idle') return;
    if (plan === 'left') { g.tx = C.LX; return; } if (plan === 'mid') { g.tx = 0; return; } if (plan === 'right') { g.tx = C.RX; return; }
    const n = g.units.length, f = P.front(g), B = g.boss, st = g.bot = g.bot || { hold: false };
    if (st.hold ? f > 21 : f < 11) st.hold = !st.hold;
    if (B.d < 17) { g.tx = B.x * 0.5; return; }
    if (st.hold && n > 5) { g.tx = Math.sin(g.t * 2.2) * 3.6; return; }
    if (n < 20 || !g.gate || g.cage.max < n * 0.8) g.tx = C.LX; else g.tx = C.RX;
  };
  if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
