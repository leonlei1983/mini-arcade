// 拔插銷救援：遊戲邏輯（純計算，不碰畫面；node 可直接測）
// 世界 360×640（y 向下），上面約 70 留給 HUD。固定 dt=1/60 步進、沒有 Math.random（鋪球用 seeded RNG）。
(function (root) {
  'use strict';
  const P = root.Pin = root.Pin || {};

  const W = 360, H = 640;
  const BALL_R = 7;
  const GRAV = 900, SUB = 3, VMAX = 620;
  const PIN_W = 12, PIN_TIME = 0.25;
  const HERO_R = 14, COLLECT_PAD = 22, MON_R = 13, MON_SPEED = 55;
  const KIND = {   // 每種球的手感：碰撞回彈、碰牆摩擦、球間摩擦
    gold:  { e: 0.12, wf: 0.985, bf: 0.97 },
    water: { e: 0.05, wf: 0.998, bf: 0.995 },
    lava:  { e: 0.05, wf: 0.992, bf: 0.985 },
    stone: { e: 0.15, wf: 0.97, bf: 0.95 },
  };

  function mulberry(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- 鋪球：區域（矩形或多邊形）六角排列、從底部往上填 ----------
  function distSeg2(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = ax + dx * t - px, cy = ay + dy * t - py; return cx * cx + cy * cy;
  }
  function inPoly(x, y, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  // 回傳該區域能放的位置（由下往上、每列由左往右）；chamber: {x0,y0,x1,y1} 或 {poly:[[x,y]...]}
  function slots(ch, r) {
    r = r || BALL_R;
    const poly = ch.poly || [[ch.x0, ch.y0], [ch.x1, ch.y0], [ch.x1, ch.y1], [ch.x0, ch.y1]];
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (const p of poly) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); }
    const dx = 2 * r + 0.8, dy = dx * 0.866, out = [];
    for (let row = 0, y = maxy - r; y >= miny + r - 0.01; row++, y -= dy) {
      for (let x = minx + r + (row % 2 ? dx / 2 : 0); x <= maxx - r + 0.01; x += dx) {
        if (!inPoly(x, y, poly)) continue;
        let ok = true;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          if (distSeg2(x, y, poly[i][0], poly[i][1], poly[j][0], poly[j][1]) < (r - 0.05) * (r - 0.05)) { ok = false; break; }
        }
        if (ok) out.push([x, y]);
      }
    }
    return out;
  }
  // def.chambers → 球陣列。數量超過容量就丟錯（關卡資料寫錯馬上發現）
  function fill(def) {
    const rnd = mulberry(def.seed || 7), balls = [];
    for (const ch of def.chambers || []) {
      const sl = slots(ch);
      const n = ch.count === undefined ? sl.length : ch.count;
      if (n > sl.length) throw new Error('chamber 放不下：' + (def.title || '') + ' ' + ch.kind + ' ' + n + '>' + sl.length);
      for (let i = 0; i < n; i++) balls.push({ x: sl[i][0] + (rnd() - 0.5) * 0.4, y: sl[i][1], vx: 0, vy: 0, r: BALL_R, kind: ch.kind });
    }
    return balls;
  }

  // ---------- 建立關卡 ----------
  function createLevel(def) {
    const balls = fill(def);
    const walls = (def.walls || []).map(w => Array.isArray(w) ? { ax: w[0], ay: w[1], bx: w[2], by: w[3], w: w[4] || 12 } : { w: 12, ...w });
    const pins = (def.pins || []).map(p => {
      const len = Math.hypot(p.bx - p.ax, p.by - p.ay);
      let d = p.dir || [p.bx - p.ax, p.by - p.ay]; const dl = Math.hypot(d[0], d[1]) || 1;
      return { id: p.id, ax: p.ax, ay: p.ay, bx: p.bx, by: p.by, w: p.w || PIN_W, dir: [d[0] / dl, d[1] / dl], len, travel: len + (p.w || PIN_W) + 4,
        pulled: false, out: 0, ox: 0, oy: 0, locked: !!p.after, after: p.after || null };
    });
    const hp = def.hero || { x: 40, y: 610 };
    return {
      def, balls, walls, pins,
      hero: { x: hp.x, y: hp.y, r: HERO_R, gold: 0, state: 'idle', happyT: 0 },
      monsters: (def.monsters || []).map(m => ({ x: m.x, y: m.y, r: MON_R, alive: true, vx: 0 })),
      goal: { need: def.need }, t: 0, result: null, reason: '', events: [], stars: 0, pulls: 0, winT: 0, calmT: 0,
    };
  }

  function clone(s) {
    return {
      def: s.def, walls: s.walls,
      balls: s.balls.map(b => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, kind: b.kind })),
      pins: s.pins.map(p => ({ ...p, dir: p.dir })),
      hero: { ...s.hero }, monsters: s.monsters.map(m => ({ ...m })), goal: s.goal,
      t: s.t, result: s.result, reason: s.reason, events: [], stars: s.stars, pulls: s.pulls, winT: s.winT, calmT: s.calmT,
    };
  }

  // ---------- 拔插銷 ----------
  function pull(s, id) {
    if (s.result) return false;
    const p = s.pins.find(q => q.id === id);
    if (!p || p.pulled || p.locked) return false;
    p.pulled = true; s.pulls++; s.events.push({ type: 'pull', id, x: p.ax, y: p.ay });
    return true;
  }

  // ---------- 小工具 ----------
  function pinActive(p) { return p.out < 1; }
  function segSegD2(ax, ay, bx, by, cx, cy, dx, dy) {
    // 兩線段最短距離平方（不相交時取端點到線段的最小值；相交回 0）
    const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy;
    const den = d1x * d2y - d1y * d2x;
    if (den !== 0) {
      const t = ((cx - ax) * d2y - (cy - ay) * d2x) / den, u = ((cx - ax) * d1y - (cy - ay) * d1x) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0;
    }
    return Math.min(distSeg2(ax, ay, cx, cy, dx, dy), distSeg2(bx, by, cx, cy, dx, dy), distSeg2(cx, cy, ax, ay, bx, by), distSeg2(dx, dy, ax, ay, bx, by));
  }
  function clearLine(s, m) {
    const h = s.hero;
    for (const w of s.walls) { const rr = w.w / 2 + 5; if (segSegD2(m.x, m.y, h.x, h.y, w.ax, w.ay, w.bx, w.by) < rr * rr) return false; }
    for (const p of s.pins) {
      if (!pinActive(p)) continue;
      const rr = p.w / 2 + 5;
      if (segSegD2(m.x, m.y, h.x, h.y, p.ax + p.ox, p.ay + p.oy, p.bx + p.ox, p.by + p.oy) < rr * rr) return false;
    }
    return true;
  }

  // ---------- 球的格子 ----------
  const CS = 16, GX0 = -32, GCOLS = 28, GROWS = 46;   // 涵蓋 x -32..416、y -32..704
  const head = new Int32Array(GCOLS * GROWS);
  let nextArr = new Int32Array(512);

  function stepBalls(s, h) {
    const balls = s.balls, n = balls.length, hero = s.hero;
    if (nextArr.length < n) nextArr = new Int32Array(n * 2);
    // 動態線段（插銷）
    const pins = s.pins, np = pins.length;
    // 重力、移動
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      b.vy += GRAV * h; b.x += b.vx * h; b.y += b.vy * h;
      const sp = b.vx * b.vx + b.vy * b.vy;
      if (sp > VMAX * VMAX) { const k = VMAX / Math.sqrt(sp); b.vx *= k; b.vy *= k; }
    }
    // 球與球
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      let cx = Math.floor((b.x - GX0) / CS), cy = Math.floor((b.y - GX0) / CS);
      cx = cx < 0 ? 0 : cx >= GCOLS ? GCOLS - 1 : cx; cy = cy < 0 ? 0 : cy >= GROWS ? GROWS - 1 : cy;
      b._c = cy * GCOLS + cx; nextArr[i] = head[b._c]; head[b._c] = i;
    }
    for (let i = 0; i < n; i++) {
      const a = balls[i]; if (a.dead) continue;
      const c = a._c, cx = c % GCOLS, cy = (c / GCOLS) | 0;
      for (let oy = -1; oy <= 1; oy++) {
        const yy = cy + oy; if (yy < 0 || yy >= GROWS) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const xx = cx + ox; if (xx < 0 || xx >= GCOLS) continue;
          for (let j = head[yy * GCOLS + xx]; j >= 0; j = nextArr[j]) {
            if (j <= i) continue;
            const b = balls[j]; if (b.dead) continue;
            const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r + 0.6;
            const d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr) continue;
            // 規則：水＋岩漿＝石頭；金遇岩漿被燒
            const ka = a.kind, kb = b.kind;
            if (ka !== kb) {
              if ((ka === 'water' && kb === 'lava') || (ka === 'lava' && kb === 'water')) {
                a.kind = 'stone'; b.kind = 'stone'; s.events.push({ type: 'steam', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); continue;
              }
              if ((ka === 'gold' && kb === 'lava') || (ka === 'lava' && kb === 'gold')) {
                const g = ka === 'gold' ? a : b; g.dead = true; s.events.push({ type: 'burn', x: g.x, y: g.y }); continue;
              }
            }
            const lim = a.r + b.r;
            if (d2 >= lim * lim) continue;
            let d = Math.sqrt(d2), nx, ny;
            if (d < 1e-6) { nx = 0; ny = -1; d = 0; } else { nx = dx / d; ny = dy / d; }
            const pen = (lim - d) * 0.5 * 0.9;
            a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const e = Math.min(KIND[ka].e, KIND[kb].e), j2 = -(1 + e) * vn * 0.5;
              a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny;
            }
            const f = Math.min(KIND[ka].bf, KIND[kb].bf);   // 只磨切線方向的相對速度
            const qx = b.vx - a.vx, qy = b.vy - a.vy, qn = qx * nx + qy * ny, tx = qx - qn * nx, ty = qy - qn * ny, g = (1 - f) * 0.5;
            a.vx += tx * g; a.vy += ty * g; b.vx -= tx * g; b.vy -= ty * g;
          }
        }
      }
    }
    // 球與牆／插銷／主角／怪物
    const walls = s.walls, nw = walls.length;
    for (let i = 0; i < n; i++) {
      const b = balls[i]; if (b.dead) continue;
      const K = KIND[b.kind];
      for (let k = 0; k < nw + np; k++) {
        let ax, ay, bx, by, w, pvx = 0, pvy = 0;
        if (k < nw) { const q = walls[k]; ax = q.ax; ay = q.ay; bx = q.bx; by = q.by; w = q.w; }
        else {
          const q = pins[k - nw]; if (q.out >= 1) continue;
          ax = q.ax + q.ox; ay = q.ay + q.oy; bx = q.bx + q.ox; by = q.by + q.oy; w = q.w; pvx = q.vx || 0; pvy = q.vy || 0;
        }
        const rr = b.r + w / 2;
        if (b.x < Math.min(ax, bx) - rr || b.x > Math.max(ax, bx) + rr || b.y < Math.min(ay, by) - rr || b.y > Math.max(ay, by) + rr) continue;
        const sx = bx - ax, sy = by - ay, l2 = sx * sx + sy * sy;
        let t = l2 ? ((b.x - ax) * sx + (b.y - ay) * sy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = ax + sx * t, py = ay + sy * t, dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        let d = Math.sqrt(d2), nx, ny;
        if (d < 1e-6) { // 球心在線上：沿線的法線推出去
          const l = Math.sqrt(l2) || 1; nx = -sy / l; ny = sx / l; if (pvx * nx + pvy * ny < 0) { nx = -nx; ny = -ny; } d = 0;
        } else { nx = dx / d; ny = dy / d; }
        b.x = px + nx * rr; b.y = py + ny * rr;
        const rvx = b.vx - pvx, rvy = b.vy - pvy, vn = rvx * nx + rvy * ny;
        if (vn < 0) { b.vx -= (1 + K.e) * vn * nx; b.vy -= (1 + K.e) * vn * ny; }
        { const qx = b.vx - pvx, qy = b.vy - pvy, qn = qx * nx + qy * ny, tx = qx - qn * nx, ty = qy - qn * ny, g = 1 - K.wf; b.vx -= tx * g; b.vy -= ty * g; }
      }
      // 主角：金幣被收、岩漿致命、水／石頭被擋住
      const hx = b.x - hero.x, hy = b.y - hero.y, hd2 = hx * hx + hy * hy;
      if (b.kind === 'gold') {
        const rr = hero.r + b.r + COLLECT_PAD;
        if (hd2 < rr * rr) { b.dead = true; if (!s.result) { hero.gold++; hero.happyT = 0.5; } s.events.push({ type: 'coin', x: b.x, y: b.y }); continue; }
      } else if (b.kind === 'lava') {
        const rr = hero.r + b.r + 1;
        if (hd2 < rr * rr && !s.result) { s.result = 'lose'; s.reason = '岩漿燒到冒險家了！'; s.events.push({ type: 'lose', x: hero.x, y: hero.y }); }
      } else {
        const rr = hero.r + b.r + 4;   // 水、石頭碰到主角就被收走（不然主角周圍會被淹住、金幣進不來）
        if (hd2 < rr * rr) { b.dead = true; s.events.push({ type: 'absorb', x: b.x, y: b.y, kind: b.kind }); continue; }
      }
      if (b.kind === 'lava') {
        for (const m of s.monsters) {
          if (!m.alive) continue;
          const mx = b.x - m.x, my = b.y - m.y, rr = m.r + b.r;
          if (mx * mx + my * my < rr * rr) { m.alive = false; s.events.push({ type: 'monsterBurn', x: m.x, y: m.y }); }
        }
      }
      // 掉出世界
      if (b.y > H + 60 || b.x < -40 || b.x > W + 40) { b.dead = true; }
    }
  }

  // ---------- 一步 ----------
  function step(s, dt) {
    s.t += dt;
    const hero = s.hero;
    // 插銷滑動
    for (const p of s.pins) {
      if (!p.pulled || p.out >= 1) { p.vx = 0; p.vy = 0; continue; }
      const o0 = p.out; p.out = Math.min(1, p.out + dt / PIN_TIME);
      const move = (p.out - o0) * p.travel;
      p.ox += p.dir[0] * move; p.oy += p.dir[1] * move; p.vx = p.dir[0] * move / dt; p.vy = p.dir[1] * move / dt;
    }
    for (const p of s.pins) if (p.locked) { const q = s.pins.find(z => z.id === p.after); if (!q || q.pulled) p.locked = false; }
    // 球
    for (const b of s.balls) { b.px = b.x; b.py = b.y; }
    const h = dt / SUB;
    for (let k = 0; k < SUB; k++) stepBalls(s, h);
    let w = 0, gold = 0, lavaNear = false, lavaMoving = false;
    for (let i = 0; i < s.balls.length; i++) {
      const b = s.balls[i];
      if (b.dead) continue;
      b.mv = Math.hypot(b.x - b.px, b.y - b.py) / dt;   // 這一步真的移動的速度（卡住互推時會是 0）
      if (b.kind === 'gold') gold++;
      else if (b.kind === 'lava') {
        const dx = b.x - hero.x, dy = b.y - hero.y; if (dx * dx + dy * dy < 80 * 80) lavaNear = true;
        if (b.mv > 14) lavaMoving = true;
      }
      s.balls[w++] = b;
    }
    s.balls.length = w;
    // 怪物
    let chase = false;
    for (const m of s.monsters) {
      if (!m.alive) { m.vx = 0; continue; }
      if (clearLine(s, m)) {
        chase = true; const dir = hero.x > m.x ? 1 : -1; m.vx = dir * MON_SPEED; m.x += m.vx * dt;
        if (!s.result && Math.hypot(hero.x - m.x, hero.y - m.y) < hero.r + m.r) { s.result = 'lose'; s.reason = '怪物抓到冒險家了！'; s.events.push({ type: 'lose', x: hero.x, y: hero.y }); }
      } else m.vx = 0;
    }
    // 勝負
    if (!s.result) {
      if (hero.gold + gold < s.goal.need) { s.result = 'lose'; s.reason = '寶藏不夠了…'; s.events.push({ type: 'lose', x: hero.x, y: hero.y }); }
      else if (hero.gold >= s.goal.need) {
        s.winT += dt;
        if (!chase && !lavaMoving) s.calmT += dt; else s.calmT = 0;
        if (s.calmT >= 0.5 || s.winT >= 6) {
          s.result = 'win'; s.events.push({ type: 'win', x: hero.x, y: hero.y });
          const d = s.def, g = hero.gold;
          // 星星只看拔幾根（最少根數＝三星）；金幣過門檻就算過關。原本還要 90% 金幣，好幾關物理上拿不到，第 1 關最多只有 2 星
          s.stars = s.pulls <= d.par ? 3 : (s.pulls <= d.par + 1 ? 2 : 1); void g;
        }
      }
    }
    // 表情
    if (hero.happyT > 0) hero.happyT -= dt;
    hero.state = s.result === 'lose' ? 'lose' : s.result === 'win' ? 'happy' : (lavaNear || chase) ? 'scared' : hero.happyT > 0 ? 'happy' : 'idle';
    if (s.events.length > 400) s.events.splice(0, s.events.length - 400);
  }

  // 球都慢下來、插銷都停了
  function settled(s) {
    for (const p of s.pins) if (p.pulled && p.out < 1) return false;
    for (const b of s.balls) if ((b.mv === undefined ? Math.hypot(b.vx, b.vy) : b.mv) > 14) return false;
    return true;
  }

  P.W = W; P.H = H; P.BALL_R = BALL_R; P.DT = 1 / 60;
  P.fill = fill; P.slots = slots; P.createLevel = createLevel; P.clone = clone;
  P.pull = pull; P.step = step; P.settled = settled; P.clearLine = clearLine;
})(typeof window !== 'undefined' ? window : globalThis);
