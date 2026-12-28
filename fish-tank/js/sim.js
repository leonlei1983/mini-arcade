// 小小水族箱：魚的行為、飼料、氣泡、手勢判斷（純邏輯，node 可測；固定每步 1/60 秒，同種子結果相同）
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  const DT = T.DT = 1 / 60, PI = Math.PI, HIST = 96;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
  const mix = (a, b, t) => a + (b - a) * t;

  // tail＝脊椎線延伸到尾鰭末端的長度（身長為 1）；beat 擺尾快慢；wave 擺動幅度；lag 後段慢多少
  T.SPECIES = {
    veil: { name: '霞尾', n: 2, len: 1.3, speed: 0.85, turn: 1.9, react: 0.7, bold: 0.5, tail: 2.35, beat: 4.2, wave: 0.30, lag: 0.2, mouthY: -0.005, bank: 0.28, yLo: 0.36, yHi: 0.76 },
    puff: { name: '麻糬', n: 2, len: 1.18, speed: 0.46, turn: 1.6, react: 1.0, bold: 1, tail: 1.32, beat: 4.6, wave: 0.12, lag: 0.12, mouthY: -0.01, bank: 0.1, yLo: 0.2, yHi: 0.5 },
    dart: { name: '螢梭', n: 4, len: 0.78, speed: 1.35, turn: 4.6, react: 0.6, bold: 0, tail: 1.36, beat: 11, wave: 0.2, lag: 0.1, mouthY: 0, bank: 0.35, yLo: 0.52, yHi: 0.8 },
  };

  T.createSim = function (tank, lay, seed) {
    const R = T.rng(seed || 7), { k, H, hw } = tank;
    const S = { t: 0, tank, fish: [], food: [], bubbles: [], rings: [], events: [], finger: { on: false, still: 0, x: 0, y: 0, z: -0.9 * k, speed: 0 }, scare: 0, night: 0, eaten: 0, calm: false };
    const bx = (z, m) => Math.max(0.4 * k, hw(z) - (m || 0.75) * k);

    for (const kind of Object.keys(T.SPECIES)) {
      const sp = T.SPECIES[kind];
      for (let i = 0; i < sp.n; i++) {
        const size = kind === 'puff' ? (i ? 0.74 : 1) : kind === 'veil' ? (i ? 0.8 : 1) : 0.88 + R() * 0.24, z = mix(tank.zNear, tank.zFar, 0.15 + R() * 0.5), yaw = R() < 0.5 ? 0 : PI;
        const f = { id: S.fish.length, kind, sp, i, len: sp.len * size * Math.sqrt(k), x: (R() * 2 - 1) * bx(z), y: H * mix(sp.yLo, sp.yHi, R()), z, yaw, yawV: 0, pitch: 0, pitchV: 0, v: 0, vy: 0, phase: R() * 6, fin: R() * 6, act: 0.5, mouth: 0, chew: 0, full: 0, belly: 0, happy: 0, lid: 0, blink: 2 + R() * 4, look: 0, lookX: 0, lookY: 0, lookZ: 0, mode: 'roam', goal: null, goalT: 0, notice: 0, shy: 0, side: R(), hy: new Float32Array(HIST).fill(yaw), hp: new Float32Array(HIST), hi: 0, seed: R() };
        f.len0 = f.len; S.fish.push(f);
      }
    }
    const head = f => { const c = Math.cos(f.pitch), d = f.len * 0.36; return { x: f.x + Math.cos(f.yaw) * c * d, y: f.y + Math.sin(f.pitch) * d, z: f.z - Math.sin(f.yaw) * c * d }; };
    S.head = head;

    S.feed = function (x, n) {
      for (let i = 0; i < (n || 5); i++) { if (S.food.length >= 36) break; const z = -(0.7 + R() * 1.5) * k; S.food.push({ x: clamp(x + (R() - 0.5) * 0.9 * k, -hw(z) * 0.94, hw(z) * 0.94), y: H - 0.02 - R() * 0.12 * k, z, t: -R() * 0.35, r: (0.052 + R() * 0.03) * k, a: R() * 6, w: R() * 2 - 1, land: 0, hue: R() }); }
      S.ring(x, -1.2 * k, 1); S.events.push({ type: 'feed', x });
    };
    S.ring = function (x, z, a) { S.rings.push({ x, z, a, t: 0 }); if (S.rings.length > 8) S.rings.shift(); };
    S.bubble = function (x, y, z, r) { if (S.bubbles.length < 90) S.bubbles.push({ x, y, z, r: r * k, p: R() * 6, t: 0 }); };

    function pickGoal(f) {
      const sp = f.sp, z = mix(tank.zNear, tank.zFar * (f.kind === 'dart' ? 0.95 : 0.7), R() ** 1.25);
      if (f.kind === 'dart' && f.i) { f.goal = null; return; }   // 小魚跟著領頭那條
      const far = f.x > 0 ? -1 : 1; let best = -1;               // 常常游到另一邊，側面給人看；挑離別條魚最遠的地方
      for (let i = 0; i < 6; i++) { const x = (R() < 0.75 ? far * (0.35 + R() * 0.65) : R() * 2 - 1) * bx(z, 0.7), y = H * mix(sp.yLo, sp.yHi, R()); let d = 9; for (const o of S.fish) if (o !== f && o.kind !== 'dart') { const g = o.goal || o; d = Math.min(d, Math.hypot(g.x - x, (g.y - y) * 1.3) / (o.kind === f.kind ? 1.4 : 1)); } if (d > best) { best = d; f.goal = { x, y, z }; } } f.goalT = 6 + R() * 7;
    }

    function think(f) {
      const sp = f.sp, fg = S.finger, h = head(f);
      // 1. 吃：注意到要花一點時間，吃飽就不追了
      if (f.full < 1 && S.food.length && f.shy <= 0) {
        let best = null, bd = 1e9; for (const o of S.food) { if (o.t < 0 || o.land > 9) continue; const d = Math.hypot(o.x - h.x, (o.y - h.y) * 1.1, o.z - h.z) + (o.who != null && o.who !== f.id ? 1.6 * k : 0); if (d < bd) { bd = d; best = o; } }
        if (best) { f.notice += DT; if (f.notice > sp.react * (0.7 + f.seed * 0.8)) { best.who = f.id; f.mode = 'food'; return { x: best.x, y: best.y - 0.03 * k, z: best.z, sp: bd > 1.2 * k ? (f.kind === 'dart' ? 1.7 : 2.1) : 1.1, stop: 0, food: best, d: bd }; } }
      } else f.notice = Math.min(0, f.notice + DT);
      // 2. 膽小的：手指停在水裡或劃太快就躲起來，過一陣子才慢慢出來
      if (!sp.bold) {
        if (fg.on && (fg.still > 0.45 || fg.speed > 5 * k)) f.shy = Math.max(f.shy, 3.2 + f.i * 0.7);
        if (f.shy > 0) { const n = lay.hides.length; let hi = 0, hd = 1e9; const lead = S.fish.find(o => o.kind === f.kind && !o.i); for (let i = 0; i < n; i++) { const d = Math.abs(lay.hides[i].x - (fg.on ? fg.x : lead.x)) * (fg.on ? -1 : 1) + Math.abs(lay.hides[i].x - lead.x) * 0.6 + (i === S.hideAt ? -0.8 : 0); if (d < hd) { hd = d; hi = i; } } if (S.hideAt == null) S.hideAt = hi; const p = lay.hides[S.hideAt]; f.mode = 'hide'; const b = f.i; return { x: p.x + (b - 1.5) * 0.28 * k, y: p.y + ((b * 7 % 4) - 1.5) * 0.34 * k, z: p.z - (b % 2) * 0.3 * k, sp: 2.2, stop: 0.3 * k, calm: true }; }
        S.hideAt = null;
      }
      // 3. 好奇的：靠過來，停在手指旁邊看
      if (sp.bold && fg.on && fg.still > 0.55 * (2 - sp.bold)) {
        const me = S.fish.filter(o => o.sp.bold).indexOf(f), sx = f.x < fg.x ? -1 : 1, dy = [1.35, -1.25, 0.05, -0.55][me % 4], gap = f.kind === 'puff' ? 0.42 : 0.95;   // 麻糬湊最近，霞尾在外圈看
        f.mode = 'curious'; f.side2 = f.side2 || sx * 1; return { x: fg.x + f.side2 * gap * k, y: fg.y + dy * k, z: fg.z - 0.25 * k - me * 0.22 * k, sp: 1.25, stop: 0.12 * k, face: fg, calm: true };
      }
      f.side2 = 0;
      // 4. 小魚成群
      f.mode = f.peek > 0 ? 'peek' : 'roam';
      if (f.kind === 'dart' && f.i) { const l = S.fish.find(o => o.kind === 'dart'), a = f.i * 2.1 + S.t * 0.13, b = 0.62 * k; return { x: clamp(l.x - Math.cos(l.yaw) * f.i * 0.42 * k + Math.cos(a) * 0.2 * k, -bx(l.z), bx(l.z)), y: l.y + Math.sin(a * 1.3 + f.i) * b * 0.75, z: clamp(l.z + Math.sin(a) * b, tank.zFar * 1.05, tank.zNear), sp: 1.12, stop: 0.2 * k, yaw: l.yaw }; }
      // 5. 閒逛
      f.goalT -= DT; if (!f.goal || f.goalT <= 0 || Math.hypot(f.goal.x - h.x, f.goal.z - h.z) < 0.5 * k) pickGoal(f);
      const nightSlow = 1 - S.night * 0.45, pulse = f.kind === 'dart' ? 0.55 + 0.75 * Math.max(0, Math.sin(S.t * 1.7 + f.seed * 6)) : 0.8 + 0.2 * Math.sin(S.t * 0.6 + f.seed * 9);
      return { x: f.goal.x, y: f.goal.y, z: f.goal.z, sp: 0.75 * pulse * nightSlow, stop: 0 };
    }

    function swim(f) {
      const sp = f.sp, g = think(f), h = head(f), dx = g.x - h.x, dy = g.y - h.y, dz = g.z - h.z, flat = Math.hypot(dx, dz), dist = Math.hypot(flat, dy), near = g.stop && dist < g.stop + 0.25 * k;
      let want = f.yaw, speed = sp.speed * g.sp * Math.sqrt(k);
      if (g.stop) speed *= clamp((dist - g.stop) / (0.9 * k), 0, 1);
      if (g.food) speed *= clamp(0.35 + dist / (1.1 * k), 0.35, 1);
      if (g.face && dist < 1.1 * k) want = Math.atan2(-(g.face.z + 0.35 * k - h.z), g.face.x - f.x);
      else if (near) want = g.yaw != null ? g.yaw : (Math.cos(f.yaw) >= 0 ? -0.25 : PI + 0.25);
      else if (flat > 0.12 * k) want = Math.atan2(-dz, dx);
      let diff = wrap(want - f.yaw);
      // 大轉身時從面向我們那一側轉過去，看得到正臉
      if (Math.abs(diff) > 2.2 || f.turn) { const toCam = wrap(-PI / 2 - f.yaw), s = Math.sign(toCam) || 1; if (!f.turn && Math.abs(diff) > 2.2) f.turn = Math.abs(toCam) < 2 ? s : Math.sign(diff); if (f.turn && Math.sign(diff) !== f.turn && Math.abs(diff) > 1.4) diff += f.turn * 2 * PI; if (Math.abs(wrap(want - f.yaw)) < 1.2) f.turn = 0; }
      const rate = sp.turn * (g.sp > 1.5 ? 1.5 : 1), wantV = clamp(diff * 2.6, -rate, rate);
      f.yawV += (wantV - f.yawV) * (1 - Math.exp(-DT * 5.5)); f.yaw += f.yawV * DT;
      const wp = near ? 0 : clamp(Math.atan2(dy, Math.max(flat, 0.5 * k)), -0.62, 0.62) * (f.kind === 'puff' ? 0.55 : 0.85);
      f.pitchV += (clamp((wp - f.pitch) * 3, -1.6, 1.6) - f.pitchV) * (1 - Math.exp(-DT * 6)); f.pitch += f.pitchV * DT;
      const align = clamp(Math.cos(wrap(want - f.yaw)), 0.12, 1);
      f.v += (speed * align - f.v) * (1 - Math.exp(-DT * (f.kind === 'dart' ? 4.5 : 2.4)));
      // 垂直方向可以慢慢浮沉（鰾）
      const vy = clamp(dy * 1.1, -1, 1) * 0.42 * sp.speed * k * (g.food ? 1.6 : 1) * (dist > 0.05 ? 1 : 0); f.vy += (vy - f.vy) * (1 - Math.exp(-DT * 2.5));
      const c = Math.cos(f.pitch); let mx = Math.cos(f.yaw) * c * f.v, my = Math.sin(f.pitch) * f.v + f.vy, mz = -Math.sin(f.yaw) * c * f.v;
      // 彼此讓開、避開石頭和罐子
      for (const o of S.fish) if (o !== f) { const ox = f.x - o.x, oy = f.y - o.y, oz = f.z - o.z, d = Math.hypot(ox, oy * 1.25, oz * 0.55) || 0.01, min = (f.len + o.len) * (f.kind === 'dart' && o.kind === 'dart' ? 0.46 : f.kind === o.kind ? 0.85 : 0.6); if (d < min) { const p = (min - d) / min * 1.1 * k / d; mx += ox * p * 0.6; my += (oy + (f.id < o.id ? 0.08 : -0.08)) * p; mz += (oz + (f.id < o.id ? 0.05 : -0.05)) * p * 1.3; } }
      for (const o of lay.solids) { const ox = f.x - o.x, oy = f.y - o.y, oz = f.z - o.z, d = Math.hypot(ox, oy, oz) || 0.01, min = o.r + f.len * 0.32; if (d < min) { const p = (min - d) / d * 3; mx += ox * p; my += Math.abs(oy) * p + p * 0.2; mz += oz * p; } }
      f.x += mx * DT; f.y += my * DT; f.z += mz * DT;
      f.z = clamp(f.z, tank.zFar * 1.15, tank.zNear); const lim = hw(f.z) - 0.3 * k; f.x = clamp(f.x, -lim, lim);
      f.y = clamp(f.y, tank.ground(f.x, f.z) + f.len * 0.42, H - f.len * 0.3);

      // 身體動作：擺尾快慢跟著速度，轉彎時也會多擺
      const effort = clamp(f.v / (sp.speed * Math.sqrt(k)) * 0.7 + Math.abs(f.yawV) / sp.turn * 0.45, 0, 1.6); f.act += (effort - f.act) * (1 - Math.exp(-DT * 4));
      f.phase += DT * sp.beat * (0.5 + 0.8 * f.act); f.fin += DT * (f.kind === 'puff' ? 11 + 6 * f.act : f.kind === 'dart' ? 9 : 3.4);
      f.hi = (f.hi + 1) % HIST; f.hy[f.hi] = f.yaw; f.hp[f.hi] = f.pitch;

      // 吃
      let open = 0.06 + 0.06 * Math.sin(S.t * 2.6 + f.seed * 9);
      if (g.food) { const o = g.food, hh = head(f), d = Math.hypot(o.x - hh.x, o.y - hh.y, o.z - hh.z); if (d < 0.62 * k) open = 1; if (d < f.len * 0.17 + 0.05 * k) { o.gone = true; S.eaten++; f.full = Math.min(1, f.full + (f.kind === 'dart' ? 0.34 : 0.2)); f.chew = 0.9; f.happy = 2.2; f.notice = f.kind === 'dart' ? -3.5 : -0.3; S.events.push({ type: 'eat', kind: f.kind, x: f.x }); if (R() < 0.6) S.bubble(hh.x, hh.y + 0.05, hh.z, 0.025 + R() * 0.02); } }
      if (f.chew > 0) { f.chew -= DT; open = Math.max(0, Math.sin(f.chew * 16)) * 0.55; }
      f.mouth += (open - f.mouth) * (1 - Math.exp(-DT * 16));
      f.full = Math.max(0, f.full - DT * 0.003); f.belly += (f.full - f.belly) * (1 - Math.exp(-DT * 1.4));
      f.happy = Math.max(0, f.happy - DT); if (f.shy > 0) { f.shy -= DT; if (f.shy <= 0) f.peek = 4; } else f.peek = Math.max(0, (f.peek || 0) - DT);
      // 眼睛：先看手指，再看飼料
      let lw = 0, l = null; if (S.finger.on) { l = S.finger; lw = 1; } else if (g.food) { l = g.food; lw = 0.9; }
      if (l) { const e = 1 - Math.exp(-DT * 9); if (f.look < 0.05) { f.lookX = l.x; f.lookY = l.y; f.lookZ = l.z; } f.lookX += (l.x - f.lookX) * e; f.lookY += (l.y - f.lookY) * e; f.lookZ += (l.z - f.lookZ) * e; }
      f.look += (lw - f.look) * (1 - Math.exp(-DT * 6));
      f.blink -= DT; if (f.blink < -0.16) f.blink = 2.5 + R() * 5; const wantLid = f.blink < 0 ? 1 : S.night * 0.3 * (1 - f.look) + (f.kind === 'veil' ? 0.12 : 0);
      f.lid += (wantLid - f.lid) * (1 - Math.exp(-DT * (f.blink < 0 ? 40 : 10)));
    }

    S.step = function () {
      S.t += DT; const fg = S.finger;
      if (fg.on) fg.still = fg.speed < 0.7 * k ? fg.still + DT : fg.speed > 2 * k ? 0 : fg.still;
      for (const f of S.fish) swim(f);
      for (const o of S.food) {
        o.t += DT; if (o.t < 0) continue; const fl = S.flowAt ? S.flowAt(o.x, o.y, o.z) : null, g = tank.ground(o.x, o.z) + o.r * 0.3;
        if (o.y > g) { const e = Math.min(1, o.t * 0.8); o.y -= (0.34 + 0.1 * o.w) * k * e * DT; o.x += Math.sin(S.t * 1.9 + o.a) * 0.22 * k * e * DT; o.a += o.w * 1.6 * DT; if (fl) { o.x += fl.x * DT * 1.2; o.y += fl.y * DT * 0.8; } const lim = hw(o.z) * 0.96; o.x = clamp(o.x, -lim, lim); o.y = Math.min(o.y, H); } else { o.y = g; o.land += DT; }
      }
      S.food = S.food.filter(o => !o.gone && o.land < 14);
      for (const b of S.bubbles) { b.t += DT; const up = (0.7 + b.r * 9 / k) * k; b.y += up * Math.min(1, 0.3 + b.t * 2) * DT; b.x += Math.sin(S.t * 7 + b.p) * 0.16 * k * DT; b.z += Math.cos(S.t * 5 + b.p) * 0.08 * k * DT; if (b.y > H - b.r) { b.gone = true; if (b.r > 0.04 * k) S.ring(b.x, b.z, 0.25); } }
      S.bubbles = S.bubbles.filter(b => !b.gone);
      for (const r of S.rings) r.t += DT; S.rings = S.rings.filter(r => r.t < 5);
      // 罐口偶爾冒一串氣泡
      const c = S.t % 9; if (c < 1.1 && Math.floor(c * 7) !== Math.floor((c - DT) * 7) && lay.jar) S.bubble(lay.jar.x - 0.62 * k + (R() - 0.5) * 0.1 * k, lay.jar.y + 0.5 * k, lay.jar.z + 0.62 * k, 0.025 + R() * 0.045);
    };

    // 換尺寸（手機轉向、網址列收合）時把原本的魚和飼料搬進新的缸，不重來
    S.adopt = function (o) {
      const kz = k / o.tank.k, move = p => { const z = p.z * kz; p.x *= hw(z) / o.tank.hw(p.z); p.y *= H / o.tank.H; p.z = z; };
      S.fish.forEach((n, i) => { const len = n.len * (o.fish[i].len / o.fish[i].len0 || 1); Object.assign(n, o.fish[i], { len, len0: n.len0, goal: null, turn: 0 }); move(n); }); S.food = o.food; S.bubbles = o.bubbles; for (const p of S.food.concat(S.bubbles)) { move(p); p.r *= kz; } S.t = o.t; S.night = o.night; S.eaten = o.eaten; return S;
    };
    return S;
  };

  // 脊椎：從嘴到尾鰭末端 n 點。後段沿用「剛才」的朝向，所以轉身時頭先轉、尾巴晚半拍；長度不會被拉長
  T.spine = function (f, n, P, F, calm) {
    const sp = f.sp, end = sp.tail, L = f.len, ds = end / (n - 1), amp = sp.wave * (0.35 + 0.75 * f.act) * (calm ? 0.6 : 1), at = (arr, back) => { const b = clamp(back / DT, 0, HIST - 2), i = Math.floor(b), t = b - i; return mix(arr[(f.hi - i + HIST * 2) % HIST], arr[(f.hi - i - 1 + HIST * 2) % HIST], t); };
    let x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0;
    for (let i = 0; i < n; i++) {
      const s = i * ds, q = Math.max(0, s - 0.95), back = s * sp.lag + q * (f.kind === 'veil' ? 0.42 : 0.12);
      const w = amp * (0.10 + 0.95 * Math.pow(Math.min(s, 1), 1.7) + q * (f.kind === 'veil' ? 0.75 : 0.5));
      const yaw = at(f.hy, back) + w * Math.sin(f.phase - s * (f.kind === 'veil' ? 3.6 : 3.1)), pit = at(f.hp, back) * (1 - 0.25 * Math.min(1, s)) + q * (f.kind === 'veil' ? 0.24 + 0.05 * Math.sin(f.phase * 0.5 - s * 2) : 0);
      const c = Math.cos(pit), fx = Math.cos(yaw) * c, fy = Math.sin(pit), fz = -Math.sin(yaw) * c;
      if (i) { x -= fx * ds * L; y -= fy * ds * L; z -= fz * ds * L; } if (s <= 0.36) { ax = x - fx * (0.36 - s) * L; ay = y - fy * (0.36 - s) * L; az = z - fz * (0.36 - s) * L; }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; F[i * 3] = fx; F[i * 3 + 1] = fy; F[i * 3 + 2] = fz;
    }
    for (let i = 0; i < n; i++) { P[i * 3] += f.x - ax; P[i * 3 + 1] += f.y - ay; P[i * 3 + 2] += f.z - az; }
  };

  // 手勢：上方＝撒飼料（按著橫移會一路撒）；水裡移動＝劃水；停著＝等魚靠近。座標用 css 畫素，h 是畫面高度
  T.feedZone = h => Math.max(110, h * 0.24);
  T.createGesture = function () {
    const G = { on: false, mode: '', x: 0, y: 0, last: 0 };
    G.down = (x, y, h) => { G.on = true; G.x = G.px = G.last = x; G.y = G.py = y; G.mode = y < T.feedZone(h) ? 'feed' : 'water'; return G.mode === 'feed' ? { type: 'feed', x, n: 8 } : { type: 'touch', x, y }; };
    G.move = (x, y, h) => { if (!G.on) return null; const dx = x - G.x, dy = y - G.y; G.x = x; G.y = y; if (G.mode === 'feed') { if (y > T.feedZone(h) * 1.25) G.mode = 'water'; else if (Math.abs(x - G.last) > 34) { G.last = x; return { type: 'feed', x, n: 2 }; } else return null; } return { type: 'drag', x, y, dx, dy }; };
    G.up = () => { G.on = false; G.mode = ''; };
    return G;
  };
})(typeof window !== 'undefined' ? window : globalThis);
