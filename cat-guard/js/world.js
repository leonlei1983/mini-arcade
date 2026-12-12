// 黑貓保衛戰：物理世界與規則（純邏輯，不碰 DOM；node 測試也會載入）
// 座標：邏輯畫面 400 x 700（直式），y 往下。畫面層再等比縮放。
(function (root) {
  'use strict';
  const G = root.Guard = root.Guard || {};

  const W = 400, H = 700;
  const LINE_W = 10;          // 線的粗細
  const MIN_SEG = 7;          // 取樣間距
  const BEE_R = 9;
  const CAT_W = 58, CAT_H = 54;
  const CAT_DRAW = 76;        // 畫圖時貓的大小
  const BEE_SPEED = 2.6;      // 每步（1/60 秒）大約移動幾 px

  // 碰撞分類
  const CAT_STATIC = 0x0001, CAT_LINE = 0x0002, CAT_CAT = 0x0004, CAT_BEE = 0x0008, CAT_HIVE = 0x0010, CAT_BOX = 0x0020;

  function create(level, M, opts) {
    const o = Object.assign({ seed: 1 }, opts || {});
    const { Engine, Bodies, Body, Composite, Events, Query, Vector } = M;
    const engine = Engine.create({ gravity: { x: 0, y: 1, scale: 0.001 } });
    engine.positionIterations = 8; engine.velocityIterations = 6;
    const world = engine.world;
    let rs = (o.seed * 2654435761) >>> 0;
    const rand = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };

    const g = {
      level, engine, phase: 'draw', t: 0, timeLeft: level.timer || 10,
      inkMax: level.ink || 700, inkUsed: 0,
      statics: [], cats: [], bees: [], lines: [], boxes: [], hive: null,
      drawing: null, events: [], spawned: 0, spawnT: 0, beeCount: level.bees || 18,
      par: 0,
    };
    // 參考墨水量＝關卡附的解法線長度
    if (level.solution) for (let i = 1; i < level.solution.length; i++) g.par += Math.hypot(level.solution[i][0] - level.solution[i - 1][0], level.solution[i][1] - level.solution[i - 1][1]);
    if (!g.par) g.par = g.inkMax * 0.4;

    // ---------- 場景 ----------
    for (const s of level.statics || []) {
      let b;
      const common = { isStatic: true, friction: 0.9, label: s.kind, collisionFilter: { category: CAT_STATIC, mask: 0xffff } };
      if (s.kind === 'lava') b = Bodies.rectangle(s.x, s.y, s.w, s.h, Object.assign({}, common, { isSensor: true }));
      else if (s.kind === 'spike') b = Bodies.rectangle(s.x, s.y, s.w, s.h, common);
      else b = Bodies.rectangle(s.x, s.y, s.w, s.h, Object.assign({}, common, { angle: s.angle || 0 }));
      b.def = s;
      g.statics.push(b);
    }
    const hv = level.hive;
    g.hive = Bodies.circle(hv.x, hv.y, 30, { isStatic: true, label: 'hive', friction: 1, collisionFilter: { category: CAT_HIVE, mask: CAT_LINE | CAT_BOX } });
    for (const [i, c] of level.cats.entries()) {
      const b = Bodies.rectangle(c.x, c.y, CAT_W, CAT_H, { chamfer: { radius: 18 }, friction: 0.9, frictionStatic: 1, density: 0.004, label: 'cat',
        collisionFilter: { category: CAT_CAT, mask: CAT_STATIC | CAT_LINE | CAT_CAT | CAT_BEE | CAT_BOX } });
      b.mood = 'idle'; b.stung = false; b.id = i;
      g.cats.push(b);
    }
    for (const x of level.boxes || []) {
      const b = Bodies.rectangle(x.x, x.y, x.w, x.h, { friction: 0.8, density: 0.002, label: 'box', collisionFilter: { category: CAT_BOX, mask: 0xffff } });
      b.def = x;
      g.boxes.push(b);
    }
    Composite.add(world, [...g.statics, g.hive, ...g.cats, ...g.boxes]);
    // 畫線前：貓和箱子先不動（等線畫完才開始物理）
    for (const b of [...g.cats, ...g.boxes]) Body.setStatic(b, true);

    const solids = () => [...g.statics.filter(b => b.label !== 'lava'), g.hive, ...g.cats, ...g.boxes, ...g.lines];

    // ---------- 畫線 ----------
    function canDrawAt(p) {
      if (p.x < 4 || p.x > W - 4 || p.y < 4 || p.y > H - 4) return false;
      return Query.point(solids(), p).length === 0;
    }

    g.beginLine = function (x, y) {
      if (g.phase !== 'draw') return false;
      const p = { x, y };
      if (!canDrawAt(p)) return false;
      g.drawing = { pts: [p], blocked: false };
      return true;
    };

    g.extendLine = function (x, y) {
      const d = g.drawing;
      // 墨水用完才整條停住；撞到東西只是停在邊上，手指回到空的地方會接著畫（不然擦到牆就整筆廢掉）
      if (!d || d.noInk || g.phase !== 'draw') return;
      const last = d.pts[d.pts.length - 1];
      let p = { x, y };
      let dist = Math.hypot(p.x - last.x, p.y - last.y);
      if (dist < MIN_SEG) return;
      // 一次移動太遠：切成小段逐段檢查
      const steps = Math.ceil(dist / MIN_SEG);
      for (let i = 1; i <= steps; i++) {
        const q = { x: last.x + (p.x - last.x) * i / steps, y: last.y + (p.y - last.y) * i / steps };
        const prev = d.pts[d.pts.length - 1];
        const seg = Math.hypot(q.x - prev.x, q.y - prev.y);
        if (g.inkUsed + seg > g.inkMax) { d.noInk = d.blocked = true; g.events.push({ type: 'noInk' }); return; }
        if (!canDrawAt(q) || Query.ray(solids(), prev, q, LINE_W).length) {
          if (!d.blocked) g.events.push({ type: 'blocked' });
          d.blocked = true; return;
        }
        d.blocked = false;
        d.pts.push(q); g.inkUsed += seg;
      }
    };

    // 放開手指：線變成實體、開始倒數
    g.endLine = function () {
      const d = g.drawing;
      g.drawing = null;
      if (!d || d.pts.length < 2 || g.inkUsed < 12) return false;
      // 先簡化成較少的段：Matter 的複合剛體零件太多會抖、會自己滑走（72 段時實測靜止也一直抖）
      const simp = simplify(d.pts, 2.5);
      const parts = [];
      for (let i = 1; i < simp.length; i++) {
        const a = simp[i - 1], b = simp[i];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        // 摩擦力要設在每一小段上：Matter 算碰撞摩擦用的是零件，不是整條線
        parts.push(Bodies.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2, len + LINE_W * 0.6, LINE_W, { angle: Math.atan2(b.y - a.y, b.x - a.x), friction: 0.9, frictionStatic: 1 }));
      }
      const body = Body.create({ parts, friction: 0.9, frictionStatic: 1, label: 'line', collisionFilter: { category: CAT_LINE, mask: 0xffff } });
      Body.setDensity(body, 0.006);
      body.pts = simp.map(p => ({ x: p.x - body.position.x, y: p.y - body.position.y }));
      body.angle0 = body.angle;
      g.lines.push(body);
      Composite.add(world, body);
      for (const b of [...g.cats, ...g.boxes]) Body.setStatic(b, false);
      g.phase = 'run';
      g.events.push({ type: 'start' });
      return true;
    };

    // Ramer–Douglas–Peucker：保留形狀、去掉多餘的點
    function simplify(pts, eps) {
      if (pts.length < 3) return pts.slice();
      const keep = new Array(pts.length).fill(false);
      keep[0] = keep[pts.length - 1] = true;
      const stack = [[0, pts.length - 1]];
      while (stack.length) {
        const [i0, i1] = stack.pop();
        const a = pts[i0], b = pts[i1];
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);   // 封閉圈頭尾重疊時 len＝0，改用到端點的距離
        let best = -1, bi = -1;
        for (let i = i0 + 1; i < i1; i++) {
          const dd = len < 1e-6 ? Math.hypot(pts[i].x - a.x, pts[i].y - a.y) : Math.abs(dy * pts[i].x - dx * pts[i].y + b.x * a.y - b.y * a.x) / len;
          if (dd > best) { best = dd; bi = i; }
        }
        if (best > eps) { keep[bi] = true; stack.push([i0, bi], [bi, i1]); }
      }
      return pts.filter((_, i) => keep[i]);
    }

    // ---------- 蜜蜂 ----------
    // 蜜蜂不是物理剛體：每步先看「下一步會不會撞到線、牆、箱子」，會撞就彈開，不會撞才移動。
    // 這樣一群蜂不會把線推走或頂起來，也不會穿牆（射線寬度＝蜜蜂直徑）。
    function spawnBee() {
      const a = rand() * Math.PI * 2;
      g.bees.push({ x: hv.x + Math.cos(a) * 6, y: hv.y + 24 + rand() * 6, vx: (rand() - 0.5) * 2, vy: 1.5, wander: rand() * Math.PI * 2,
        target: g.cats[Math.floor(rand() * g.cats.length)], bounceT: 0, dir: 1 });
    }

    const obstacles = () => [...g.statics.filter(b => b.label !== 'lava'), ...g.lines, ...g.boxes];

    // 點到凸多邊形（零件）的距離；在裡面回 0
    function distToPart(part, x, y) {
      const v = part.vertices; let inside = true, best = Infinity;
      for (let i = 0; i < v.length; i++) {
        const a = v[i], b = v[(i + 1) % v.length];
        const ex = b.x - a.x, ey = b.y - a.y, l2 = ex * ex + ey * ey || 1;
        if (ex * (y - a.y) - ey * (x - a.x) < 0) inside = false;
        const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / l2));
        best = Math.min(best, Math.hypot(a.x + ex * t - x, a.y + ey * t - y));
      }
      return inside ? 0 : best;
    }
    // 線或箱子移動時，貼著它的蜜蜂跟著一起移動（不然牆會掃過蜜蜂，蜜蜂就跑到另一邊了）
    function carryBees(snap) {
      for (const s of snap) {
        const b = s.body;
        const dx = b.position.x - s.x, dy = b.position.y - s.y, da = b.angle - s.a;
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(da) * 60 < 0.01) continue;
        const bb = b.bounds, m = BEE_R + 6;
        const ca = Math.cos(da), sa = Math.sin(da);
        for (const bee of g.bees) {
          if (bee.x < bb.min.x - m || bee.x > bb.max.x + m || bee.y < bb.min.y - m || bee.y > bb.max.y + m) continue;
          let near = false;
          for (let i = b.parts.length > 1 ? 1 : 0; i < b.parts.length && !near; i++) if (distToPart(b.parts[i], bee.x, bee.y) < BEE_R + 4) near = true;
          if (!near) continue;
          const rx = bee.x - s.x, ry = bee.y - s.y;
          bee.x = s.x + dx + rx * ca - ry * sa; bee.y = s.y + dy + rx * sa + ry * ca;
        }
      }
    }

    function stepBees(home) {
      const obs = obstacles();
      for (const b of g.bees) {
        let tx, ty;
        if (home) { tx = hv.x; ty = hv.y; }
        else { const t = b.target || g.cats[0]; tx = t.position.x; ty = t.position.y; }
        b.wander += (rand() - 0.5) * 0.6;
        let dx = tx - b.x, dy = ty - b.y;
        const dist = Math.hypot(dx, dy) || 1;
        dx /= dist; dy /= dist;
        let chase = 1;
        if (b.bounceT > 0) { b.bounceT -= 1 / 60; chase = -0.3; }
        const wx = Math.cos(b.wander) * 0.7, wy = Math.sin(b.wander) * 0.7;
        const vx = (dx * chase + wx) * BEE_SPEED, vy = (dy * chase + wy) * BEE_SPEED;
        b.vx += (vx - b.vx) * 0.12; b.vy += (vy - b.vy) * 0.12;
        const sp = Math.hypot(b.vx, b.vy), max = BEE_SPEED * 1.5;
        if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
        b.dir = b.vx >= 0 ? 1 : -1;
        const nx = b.x + b.vx, ny = b.y + b.vy;
        if (home) { b.x = nx; b.y = ny; continue; }
        const from = { x: b.x, y: b.y }, to = { x: nx, y: ny };
        // 叮到貓：蜜蜂的身體碰到貓
        if (g.phase === 'run') {
          const hitCat = Query.ray(g.cats, from, to, BEE_R * 2)[0] || Query.point(g.cats, to)[0];
          if (hitCat) { b.x = nx; b.y = ny; sting(hitCat.parent || hitCat, b); continue; }
        }
        if (nx < BEE_R || nx > W - BEE_R) b.vx *= -1;
        if (ny < BEE_R) b.vy = Math.abs(b.vy);
        if (Query.ray(obs, from, to, BEE_R * 2).length || Query.point(obs, to).length) {
          // 彈開：反方向＋一點亂數，接下來一小段時間先不衝
          b.vx = -b.vx * 0.7 + (rand() - 0.5) * 1.5; b.vy = -b.vy * 0.7 + (rand() - 0.5) * 1.5;
          b.bounceT = 0.3 + rand() * 0.4;
          if (rand() < 0.15) g.events.push({ type: 'bump', x: b.x, y: b.y });
          continue;
        }
        b.x = Math.max(BEE_R, Math.min(W - BEE_R, nx)); b.y = Math.max(BEE_R, ny);
      }
    }

    // ---------- 碰撞 ----------
    const top = b => b.parent || b;
    Events.on(engine, 'collisionStart', ev => {
      for (const pr of ev.pairs) {
        const A = top(pr.bodyA), B = top(pr.bodyB);
        for (const [x, y] of [[A, B], [B, A]]) {
          if (x.label === 'cat' && (y.label === 'lava' || y.label === 'spike') && g.phase === 'run') hurt(x, y.label);
          if ((x.label === 'line' || x.label === 'box') && y.label === 'lava' && !x.burnt) { x.burnt = true; g.events.push({ type: 'burn', x: x.position.x, y: x.position.y }); }
        }
      }
    });

    function sting(cat, bee) {
      if (cat.stung) return;
      cat.stung = true; cat.mood = 'hurt';
      g.events.push({ type: 'sting', x: bee.x, y: bee.y });
      lose('sting');
    }
    function hurt(cat, why) {
      if (cat.stung) return;
      cat.stung = true; cat.mood = 'hurt';
      g.events.push({ type: why, x: cat.position.x, y: cat.position.y });
      lose(why);
    }
    function lose(why) {
      if (g.phase !== 'run') return;
      g.phase = 'lose'; g.why = why;
      g.events.push({ type: 'lose', why });
    }

    // ---------- 每一步 ----------
    g.step = function (ms) {
      const dt = Math.min(ms, 1000 / 60);
      if (g.phase === 'draw') return;
      g.t += dt / 1000;
      if (g.phase === 'run') {
        g.timeLeft = Math.max(0, g.timeLeft - dt / 1000);
        g.spawnT += dt / 1000;
        const rate = g.beeCount / 1.4;   // 1.4 秒內全部飛出來
        while (g.spawned < g.beeCount && g.spawnT * rate > g.spawned) { spawnBee(); g.spawned++; }
        for (const c of g.cats) c.mood = c.stung ? 'hurt' : 'scared';
      }
      const snap = [...g.lines, ...g.boxes].map(b => ({ body: b, x: b.position.x, y: b.position.y, a: b.angle }));
      Engine.update(engine, dt);
      if (g.phase !== 'win') carryBees(snap);
      if (g.phase === 'run' || g.phase === 'lose') stepBees(false);
      else if (g.phase === 'win') stepBees(true);   // 過關：蜜蜂飛回蜂窩
      // 燒掉的線、箱子慢慢沉下去後移除
      for (const arr of [g.lines, g.boxes]) for (let i = arr.length - 1; i >= 0; i--) {
        const b = arr[i];
        if (b.burnt) { b.burnT = (b.burnT || 0) + dt / 1000; if (b.burnT > 0.6) { Composite.remove(world, b); arr.splice(i, 1); } }
      }
      for (const c of g.cats) if (c.position.y > H + 60 && g.phase === 'run') hurt(c, 'fall');
      if (g.phase === 'run' && g.timeLeft <= 0) {
        g.phase = 'win';
        for (const c of g.cats) c.mood = 'happy';
        g.events.push({ type: 'win' });
      }
    };

    g.stars = function () {
      if (g.phase !== 'win') return 0;
      // 以這關的參考解法用的墨水為準：跟參考差不多省就 3 星
      const f = g.inkUsed / g.par;
      return f <= 1.25 ? 3 : f <= 1.8 ? 2 : 1;
    };

    // 測試與提示用：直接用一串點畫線
    g.drawPath = function (pts) {
      if (!g.beginLine(pts[0][0], pts[0][1])) return false;
      for (const [x, y] of pts.slice(1)) g.extendLine(x, y);
      return g.endLine();
    };

    return g;
  }

  // 關卡設計用：半圓形罩子（從左腳畫到右腳），cx 中心、groundY 地面高度、r 半徑
  function dome(cx, groundY, r, n = 24) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI;
      pts.push([Math.round(cx + Math.cos(a) * r), Math.round(groundY - 8 + Math.sin(a) * r * 1.05)]);
    }
    return pts;
  }

  G.W = W; G.H = H; G.LINE_W = LINE_W; G.CAT_DRAW = CAT_DRAW; G.CAT_W = CAT_W; G.CAT_H = CAT_H; G.BEE_R = BEE_R;
  G.createGame = create;
  G.dome = dome;
})(typeof window !== 'undefined' ? window : globalThis);
