// 粉筆放學路：純邏輯（node 可測）。從小朋友畫線到同顏色的家門；畫完全部一起出發、照同樣速度沿線走。
// 走的時候：兩個小朋友碰到＝相撞失敗；踩到水坑、被巡邏的狗或來回開的車碰到＝失敗；全部到家＝過關。線不能穿過圍牆。
(function (root) {
  'use strict';
  const R = root.Route = root.Route || {};
  const W = R.W = 360, H = R.H = 640;
  R.TOP = 92; R.BOTTOM = 604; R.LEFT = 14; R.RIGHT = 346;
  R.SPEED = 100;        // 走路速度（px/s）
  R.KID_R = 13;         // 小朋友半徑（兩人距離 < 2R 就相撞）
  R.GRAB = 30;          // 手指離小朋友多近可以開始畫
  R.DOOR = 28;          // 線的終點離家門多近算畫到
  R.DT = 1 / 60;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  R.dist = dist;
  // 線段與矩形相交（矩形先往外擴 pad）
  function segRect(a, b, r, pad) {
    const x0 = r.x - pad, y0 = r.y - pad, x1 = r.x + r.w + pad, y1 = r.y + r.h + pad;
    const inside = p => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1;
    if (inside(a) || inside(b)) return true;
    const segs = [[{ x: x0, y: y0 }, { x: x1, y: y0 }], [{ x: x1, y: y0 }, { x: x1, y: y1 }], [{ x: x1, y: y1 }, { x: x0, y: y1 }], [{ x: x0, y: y1 }, { x: x0, y: y0 }]];
    return segs.some(([c, d]) => segSeg(a, b, c, d));
  }
  function segSeg(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
  }
  R.segHitsWall = (s, a, b) => s.walls.some(w => segRect(a, b, w, 3));
  R.inField = p => p.x >= R.LEFT && p.x <= R.RIGHT && p.y >= R.TOP && p.y <= R.BOTTOM;

  R.createLevel = function (def) {
    return {
      def, phase: 'draw', t: 0, result: null, reason: '', events: [],
      kids: def.kids.map((k, i) => ({ i, sx: k.x, sy: k.y, x: k.x, y: k.y, color: k.c, path: null, len: 0, home: false, hit: null })),
      doors: def.kids.map(k => ({ x: k.dx, y: k.dy, color: k.c })),
      walls: def.walls || [], puddles: def.puddles || [], movers: (def.movers || []).map(m => ({ ...m, x: m.ax, y: m.ay })),
    };
  };
  // 手指按下的位置能拿起哪個小朋友（還在畫線階段）
  R.grab = function (s, p) {
    let best = -1, bd = R.GRAB;
    for (const k of s.kids) { const d = Math.hypot(p.x - k.sx, p.y - k.sy); if (d < bd) { bd = d; best = k.i; } }
    return best;
  };
  // 畫線時加一個點：太近不加；超出場地或穿牆就不加（回 false）
  R.extend = function (s, pts, p) {
    const last = pts[pts.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 5) return true;
    if (!R.inField(p) || R.segHitsWall(s, last, p)) return false;
    // 一次移動很遠就切成小段（手指快速滑動）
    const n = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / 12);
    for (let k = 1; k <= n; k++) pts.push({ x: last.x + (p.x - last.x) * k / n, y: last.y + (p.y - last.y) * k / n });
    return true;
  };
  // 放開：終點靠近同色的家門就收下（終點吸到門上）
  R.finish = function (s, i, pts) {
    const k = s.kids[i], d = s.doors[i], end = pts[pts.length - 1];
    if (Math.hypot(end.x - d.x, end.y - d.y) > R.DOOR) {
      const other = s.doors.findIndex(o => Math.hypot(end.x - o.x, end.y - o.y) <= R.DOOR);
      return { ok: false, why: other >= 0 ? 'wrongDoor' : 'short' };
    }
    const path = [{ x: k.sx, y: k.sy }, ...pts.slice(1, -1), { x: d.x, y: d.y }];
    if (path.some((p, j) => j && R.segHitsWall(s, path[j - 1], p))) return { ok: false, why: 'wall' };
    R.setPath(s, i, path);
    return { ok: true, ready: s.kids.every(k => k.path) };
  };
  R.setPath = function (s, i, path) {
    const k = s.kids[i]; let acc = 0; const cum = [0];
    for (let j = 1; j < path.length; j++) { acc += dist(path[j - 1], path[j]); cum.push(acc); }
    k.path = path; k.cum = cum; k.len = acc;
  };
  R.clearPath = function (s, i) { const k = s.kids[i]; k.path = null; k.len = 0; };

  function along(k, d) {
    if (d >= k.len) return k.path[k.path.length - 1];
    let j = 1; while (k.cum[j] < d) j++;
    const a = k.path[j - 1], b = k.path[j], u = (d - k.cum[j - 1]) / (k.cum[j] - k.cum[j - 1] || 1);
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  }
  R.along = along;
  // 巡邏的狗、來回開的車：在 a、b 兩點之間來回（ph 0~1 是起點的位置）
  R.moverAt = function (m, t) {
    const L = Math.hypot(m.bx - m.ax, m.by - m.ay), p = ((m.ph || 0) * 2 * L + t * m.spd) % (2 * L), u = p <= L ? p / L : 2 - p / L;
    return { x: m.ax + (m.bx - m.ax) * u, y: m.ay + (m.by - m.ay) * u, back: p > L };
  };
  function hitMover(m, k) {
    if (m.kind === 'car') { const hw = m.w / 2 + R.KID_R - 2, hh = m.h / 2 + R.KID_R - 2; return Math.abs(k.x - m.x) < hw && Math.abs(k.y - m.y) < hh; }
    return Math.hypot(k.x - m.x, k.y - m.y) < (m.r || 14) + R.KID_R - 2;
  }

  R.start = function (s) { if (s.phase === 'draw' && s.kids.every(k => k.path)) { s.phase = 'walk'; s.t = 0; s.events.push({ type: 'go' }); return true; } return false; };
  R.reset = function (s) {   // 失敗後回到畫線階段（線保留，可以重畫其中一條）
    s.phase = 'draw'; s.t = 0; s.result = null; s.reason = '';
    for (const k of s.kids) { k.x = k.sx; k.y = k.sy; k.home = false; k.hit = null; }
    for (const m of s.movers) { m.x = m.ax; m.y = m.ay; const p = R.moverAt(m, 0); m.x = p.x; m.y = p.y; }
  };
  R.step = function (s, dt) {
    for (const m of s.movers) { const p = R.moverAt(m, s.phase === 'walk' ? s.t : 0); m.x = p.x; m.y = p.y; m.back = p.back; }
    if (s.phase !== 'walk' || s.result) return;
    s.t += dt;
    for (const m of s.movers) { const p = R.moverAt(m, s.t); m.x = p.x; m.y = p.y; m.back = p.back; }
    const d = s.t * R.SPEED;
    for (const k of s.kids) {
      if (k.home) continue;
      const p = along(k, d); k.x = p.x; k.y = p.y;
      if (d >= k.len) { k.home = true; s.events.push({ type: 'home', kid: k.i }); }
    }
    const walking = s.kids.filter(k => !k.home);
    // 相撞
    for (let a = 0; a < walking.length; a++) for (let b = a + 1; b < walking.length; b++) {
      const A = walking[a], B = walking[b];
      if (Math.hypot(A.x - B.x, A.y - B.y) < R.KID_R * 2) return fail(s, 'bump', [A.i, B.i], '撞在一起了！');
    }
    for (const k of walking) {
      for (const p of s.puddles) if (Math.hypot(k.x - p.x, k.y - p.y) < p.r) return fail(s, 'splash', [k.i], '掉進水坑了！');
      for (const m of s.movers) if (hitMover(m, k)) return fail(s, m.kind === 'car' ? 'car' : 'dog', [k.i], m.kind === 'car' ? '差點被車撞到！' : '被小狗追著跑！');
    }
    if (s.kids.every(k => k.home)) { s.result = 'win'; s.phase = 'done'; s.events.push({ type: 'win' }); }
  };
  function fail(s, kind, kids, reason) {
    s.result = 'lose'; s.reason = reason; s.phase = 'done';
    for (const i of kids) s.kids[i].hit = kind;
    s.events.push({ type: 'fail', kind, kids });
  }
  // 測試與工具用：給路線直接跑完，回結果
  R.run = function (def, paths) {
    const s = R.createLevel(def);
    paths.forEach((p, i) => R.setPath(s, i, p));
    R.start(s);
    let n = 0; while (!s.result && n++ < 60 * 60) { R.step(s, R.DT); s.events.length = 0; }
    return s;
  };
  R.pathValid = function (s, path) { return path.every((p, j) => R.inField(p) && (!j || !R.segHitsWall(s, path[j - 1], p))); };
})(typeof window !== 'undefined' ? window : globalThis);
