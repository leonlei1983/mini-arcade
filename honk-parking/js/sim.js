// 叭叭停車場：純邏輯（node 可測）。格子停車場，每台車只能往車頭方向直直開；前面沒車就開出去，有車就撞到折回（扣星）。
// 關卡用種子產生：保證「誰擋誰」沒有循環，所以照順序點一定能全部開出去。
(function (root) {
  'use strict';
  const P = root.Park = root.Park || {};
  const DIRS = P.DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // 0 上 1 右 2 下 3 左

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  P.rng = rng;

  // 車子占的格子：x,y 是左上那格；dir 0/2 直的、1/3 橫的
  P.cells = function (c) { const out = []; for (let i = 0; i < c.len; i++) out.push(c.dir % 2 ? [c.x + i, c.y] : [c.x, c.y + i]); return out; };
  P.front = function (c) { return c.dir === 0 ? [c.x, c.y] : c.dir === 1 ? [c.x + c.len - 1, c.y] : c.dir === 2 ? [c.x, c.y + c.len - 1] : [c.x, c.y]; };

  function grid(s) {
    const g = new Array(s.w * s.h).fill(-1);
    for (const o of s.obstacles) g[o[1] * s.w + o[0]] = -2;
    for (const c of s.cars) if (!c.out) for (const [x, y] of P.cells(c)) g[y * s.w + x] = c.id;
    return g;
  }
  // 從車頭往前看：第一個擋路的是誰（車 id、-2 障礙物、null 沒擋）與距離（中間空幾格）
  P.blocker = function (s, c, g) {
    g = g || grid(s);
    const [dx, dy] = DIRS[c.dir]; let [x, y] = P.front(c), d = 0;
    for (;;) {
      x += dx; y += dy;
      if (x < 0 || y < 0 || x >= s.w || y >= s.h) return { who: null, dist: d };
      const v = g[y * s.w + x];
      if (v !== -1 && v !== c.id) return { who: v, dist: d };
      d++;
    }
  };

  // 產生一關：w×h、目標車數 n、長車比例 long、障礙物 rocks、睡車 sleepy
  P.generate = function (def) {
    const r = rng(def.seed), s = { w: def.w, h: def.h, cars: [], obstacles: [] };
    const occ = new Array(def.w * def.h).fill(false);
    for (let k = 0; k < (def.rocks || 0); k++) {
      for (let t = 0; t < 50; t++) { const x = (r() * def.w) | 0, y = (r() * def.h) | 0; if (!occ[y * def.w + x]) { occ[y * def.w + x] = true; s.obstacles.push([x, y]); break; } }
    }
    let tries = 0;
    while (s.cars.length < def.n && tries++ < 4000) {
      const len = r() < (def.long || 0) ? 3 : 2, dir = (r() * 4) | 0;
      const x = (r() * (dir % 2 ? def.w - len + 1 : def.w)) | 0, y = (r() * (dir % 2 ? def.h : def.h - len + 1)) | 0;
      const c = { id: s.cars.length, x, y, len, dir, color: 0, sleepy: false, out: false };
      const cs = P.cells(c);
      if (cs.some(([cx, cy]) => occ[cy * def.w + cx])) continue;
      s.cars.push(c);
      if (!P.solvable(s)) { s.cars.pop(); continue; }
      for (const [cx, cy] of cs) occ[cy * def.w + cx] = true;
    }
    // 顏色與睡車
    s.cars.forEach((c, i) => { c.color = (i * 7 + (def.seed % 5)) % 8; });
    const idx = s.cars.map((c, i) => i).sort(() => r() - 0.5);
    for (let k = 0; k < (def.sleepy || 0) && k < idx.length; k++) s.cars[idx[k]].sleepy = true;
    return s;
  };
  // 一直開走沒被擋的車，最後全部開得走就是可解（被擋關係沒有循環、也沒有車頭對著障礙物）
  P.solvable = function (s) { return P.order(s) !== null; };
  P.order = function (s) {
    const t = { w: s.w, h: s.h, obstacles: s.obstacles, cars: s.cars.map(c => ({ ...c })) };
    const seq = []; let left = t.cars.filter(c => !c.out).length;
    while (left) {
      const g = grid(t); let moved = false;
      for (const c of t.cars) if (!c.out && P.blocker(t, c, g).who === null) { c.out = true; seq.push(c.id); left--; moved = true; }
      if (!moved) return null;
    }
    return seq;
  };
  // 難度：要分幾「波」才開得完（波數越多越要想），一開始能直接開走幾台
  P.stats = function (s) {
    const t = { w: s.w, h: s.h, obstacles: s.obstacles, cars: s.cars.map(c => ({ ...c })) };
    let waves = 0, free0 = -1;
    for (;;) {
      const g = grid(t), f = t.cars.filter(c => !c.out && P.blocker(t, c, g).who === null);
      if (free0 < 0) free0 = f.length;
      if (!f.length) break;
      f.forEach(c => { c.out = true; }); waves++;
    }
    return { cars: s.cars.length, waves, free0 };
  };

  P.createLevel = function (def) {
    const g = P.generate(def);
    return { def, w: g.w, h: g.h, cars: g.cars, obstacles: g.obstacles, bumps: 0, taps: 0, left: g.cars.length, result: null, stars: 0 };
  };
  // 點一台車：睡著的先叫醒；前面沒車就開出去；有車就撞上去再退回
  P.tap = function (s, id) {
    const c = s.cars[id];
    if (!c || c.out || s.result) return null;
    s.taps++;
    if (c.sleepy) { c.sleepy = false; return { type: 'wake', id }; }
    const b = P.blocker(s, c);
    if (b.who === null) {
      c.out = true; s.left--;
      if (!s.left) { s.result = 'win'; s.stars = s.bumps === 0 ? 3 : s.bumps <= 2 ? 2 : 1; }
      return { type: 'exit', id, dist: b.dist };
    }
    s.bumps++;
    return { type: 'bump', id, who: b.who, dist: b.dist };
  };
  // 機器人：smart 只點開得走的、random 亂點
  P.bot = function (s, mode, r) {
    const live = s.cars.filter(c => !c.out);
    if (!live.length) return null;
    if (mode === 'random') return live[(r() * live.length) | 0].id;
    const g = grid(s);
    const free = live.find(c => P.blocker(s, c, g).who === null);
    return (free || live[0]).id;
  };
})(typeof window !== 'undefined' ? window : globalThis);
