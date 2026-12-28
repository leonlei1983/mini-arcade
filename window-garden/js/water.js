// 窗邊一盆：水。澆水壺跟著手指、水絲往下落（打到葉子就斷在葉子上）、葉上水珠會變大滑落、滴到窗台留下濕印、開花時的花粉光點
(function (root) {
  'use strict';
  const G = root.Garden, V = G.V, GR = 6.2, ROWS = 22, JETS = 9;
  G.createWater = function (seed) {
    const r = G.rng(seed || 9), W = { drops: [], falls: [], spots: new Float32Array(32), can: { x: 1.4, y: 2, z: 0.35, tilt: -0.12, a: 0 }, jets: { n: 0, a: 0, data: new Float32Array(JETS * ROWS * 2 * 8) }, motes: [], pour: [0, 0, 0, 0.1], flow: 0, into: 0, view: [] };
    let spotI = 0;
    const spot = (x, z, s) => { if (Math.hypot(x, z) < 0.56) return; W.spots.set([x, z, 0.018 + s * 1.4 + r() * 0.012, 1], (spotI++ % 8) * 4); };
    const fall = (p, v, s) => { if (W.falls.length < 70) W.falls.push({ p: p.slice(), v, s }); };

    // 葉面上三個檢查點（中心、法線、半徑），水絲與手指都用它判斷碰到哪片
    W.leafPads = pose => {
      const o = [];
      for (let i = 0; i < pose.leafN; i++) {
        const at = (pose.leafAt + i) * G.STRIDE; if (pose.blades[at + 3] < 0.06) continue;
        for (const u of [0.22, 0.48, 0.74]) { const q = G.bladePoint(pose.blades, at, u, 0); o.push({ i, u, p: q.p, n: q.n, s: q.s, r: pose.blades[at + 7] * (u > 0.7 ? 0.62 : 0.9) }); }
      }
      return o;
    };
    function addDrop(l, u, v, s) {
      const d = W.drops.find(e => e.l === l && Math.abs(e.u - u) < 0.07 && Math.abs(e.v - v) < 0.22);
      if (d) { d.s = Math.min(0.027, Math.cbrt(d.s ** 3 + s ** 3)); return; }
      if (W.drops.length < 84 && W.drops.filter(e => e.l === l).length < 9) W.drops.push({ l, u, v, s, vu: 0, t: 0 });
    }

    // 一條水絲：從壺嘴拋物線落到盆裡；中途穿過葉面就停在那片葉子
    function jet(j, c, pads, ctx, dt) {
      const ct = Math.cos(c.tilt), st = Math.sin(c.tilt), a = j * 2.39996, q = 0.058 * Math.sqrt((j + 0.5) / JETS), oy = Math.cos(a) * q, oz = Math.sin(a) * q;
      const p0 = [c.x - oy * st, c.y + oy * ct, c.z + oz], lx = V.cl(c.x * 0.62 - 0.05, -0.24, 0.24) + oy * 2.3, lz = 0.12 + oz * 2.3, ly = G.shapes.soilH(lx, lz);
      const v0 = -0.55, h = Math.max(0.05, p0[1] - ly), T = (v0 + Math.sqrt(v0 * v0 + 2 * GR * h)) / GR, vx = (lx - p0[0]) / T, vz = (lz - p0[2]) / T;
      const at = t => [p0[0] + vx * t, p0[1] + v0 * t - GR * t * t / 2, p0[2] + vz * t];
      let end = T, hit = null, hv = 0, prev = p0;
      for (let i = 1; i < ROWS && !hit; i++) {
        const b = at(T * i / (ROWS - 1));
        for (const s of pads) {
          const da = V.dot(V.add(prev, s.p, -1), s.n), db = V.dot(V.add(b, s.p, -1), s.n); if (da * db > 0) continue;
          const f = da / (da - db || 1), m = [0, 1, 2].map(n => prev[n] + (b[n] - prev[n]) * f), e = V.add(m, s.p, -1);
          if (V.dot(e, e) < s.r * s.r) { hit = s; end = T * (i - 1 + f) / (ROWS - 1); hv = V.cl(V.dot(e, s.s) / s.r, -0.8, 0.8); break; }
        }
        prev = b;
      }
      for (let i = 0; i < ROWS; i++) {
        const t = end * i / (ROWS - 1), b = at(t), d = V.norm([vx, v0 - GR * t, vz]), s = V.norm(V.cross(d, ctx.view)), w = 0.0060 * (1 - 0.3 * i / ROWS), l = t * 2.2 + j * 8;
        for (let e = 0; e < 2; e++) { const g = e ? 1 : -1; W.jets.data.set([b[0] + s[0] * w * g, b[1] + s[1] * w * g, b[2] + s[2] * w * g, g, s[0], s[1], s[2], l], ((j * ROWS + i) * 2 + e) * 8); }
      }
      if (hit) {
        const l = ctx.sway.leaf[hit.i]; l.vy += dt * (6 + r() * 12); l.vx += dt * (r() - 0.5) * 14;
        if (r() < dt * 13) addDrop(hit.i, V.cl(hit.u + (r() - 0.5) * 0.34, 0.08, 0.92), V.cl(hv + (r() - 0.5) * 1.1, -0.82, 0.82), 0.008 + r() * 0.010);
        if (r() < dt * 16) fall(at(end), [(r() - 0.5) * 1.1, 0.5 + r() * 0.7, (r() - 0.2) * 0.9], 0.0045 + r() * 0.004);
        return [lx, lz, 0.6 / JETS];
      }
      if (r() < dt * 10) fall([lx, ly + 0.02, lz], [(r() - 0.5) * 0.9, 0.55 + r() * 0.6, (r() - 0.3) * 0.7], 0.0035 + r() * 0.0035);
      return [lx, lz, 1 / JETS];
    }

    // ctx：{ pose, sway, press:{x,y,z}|null, view, onDrip }；W.into＝這一格有多少水進土裡 0..1
    W.step = function (dt, ctx) {
      const { pose, sway, press } = ctx, c = W.can, k = 1 - Math.exp(-dt * 9);
      if (press) { if (c.a < 0.03) { c.x = press.x + 0.9; c.y = press.y + 0.12; c.tilt = -0.12; } c.x += (press.x - c.x) * k; c.y += (press.y - c.y) * k; c.z = press.z; }
      else { c.x += dt * 0.9; c.y += dt * 0.25; }
      c.a = V.cl(c.a + (press ? 5 : -3.2) * dt); c.tilt += ((press ? 0.62 : -0.12) - c.tilt) * (1 - Math.exp(-dt * 6.5));
      W.flow = V.cl(W.flow + (press && c.tilt > 0.38 ? 6 : -7) * dt); W.jets.a = W.flow; W.jets.n = 0; W.into = 0;
      if (W.flow > 0.02) {
        const pads = W.leafPads(pose); let x = 0, z = 0; W.jets.n = JETS;
        for (let j = 0; j < JETS; j++) { const q = jet(j, c, pads, ctx, dt); x += q[0] / JETS; z += q[1] / JETS; W.into += q[2] * W.flow; }
        W.pour[0] += (x - W.pour[0]) * k; W.pour[1] += (z - W.pour[1]) * k; W.pour[3] = Math.min(0.42, W.pour[3] + dt * 0.12); W.pour[2] = Math.min(1, W.pour[2] + dt * 3);
      } else { W.pour[2] = Math.max(0, W.pour[2] - dt * 0.12); if (W.pour[2] === 0) W.pour[3] = 0.1; }
      const out = []; dropsStep(dt, ctx, pose, sway, out); fallsStep(dt, out);
      for (let i = 0; i < 8; i++) W.spots[i * 4 + 3] = Math.max(0, W.spots[i * 4 + 3] - dt / 26);
      W.view = out;
    };
    // 葉上水珠：重力沿葉面往低處滑；葉子一抖就掉
    function dropsStep(dt, ctx, pose, sway, out) {
      for (const l of sway.leaf) l.load = 0;
      for (let i = W.drops.length - 1; i >= 0; i--) {
        const d = W.drops[i], at = (pose.leafAt + d.l) * G.STRIDE, l = sway.leaf[d.l]; if (d.l >= pose.leafN || pose.blades[at + 3] < 0.06) { W.drops.splice(i, 1); continue; }
        const q = G.bladePoint(pose.blades, at, d.u, d.v), len = pose.blades[at + 3], slope = -q.t[1], shake = Math.hypot(l.vx, l.vy); d.t += dt; d.s -= dt * 0.00012;
        const stick = 0.92 - d.s * 21 - Math.min(0.5, shake * 0.12), drive = Math.abs(slope) > stick ? slope * 1.05 : 0;
        d.vu += (drive - d.vu * 3.2) * dt; d.u += d.vu * dt / len; d.v -= d.v * Math.abs(d.vu) * dt * 0.8; l.load += d.s * 1.1;
        if (d.u > 0.965 || (shake > 3.4 && r() < dt * 5)) {
          fall(V.add(q.p, q.n, d.s * 0.5), [q.t[0] * d.vu * 0.4 + (r() - 0.5) * shake * 0.12, shake > 3.4 ? 0.35 : -0.1, q.t[2] * d.vu * 0.4 + r() * 0.1], d.s * 0.8); l.vy -= 1.1; if (ctx.onDrip) ctx.onDrip(d.s); W.drops.splice(i, 1); continue;
        }
        if (d.s < 0.003 || d.u < 0.03) { W.drops.splice(i, 1); continue; }
        const s = d.s * Math.min(1, d.t * 7), side = V.dot(q.n, ctx.view) < 0 ? -1 : 1; out.push([...V.add(q.p, q.n, side * (s * 0.34 + 0.003)), s, q.n[0] * side, q.n[1] * side, q.n[2] * side, -1]);
      }
    }
    function fallsStep(dt, out) {
      for (let i = W.falls.length - 1; i >= 0; i--) {
        const f = W.falls[i]; f.v[1] -= GR * dt; for (let n = 0; n < 3; n++) f.p[n] += f.v[n] * dt;
        const q = Math.hypot(f.p[0], f.p[2]), floor = q < 0.43 ? G.SOIL_Y : q < 0.54 ? 0.05 : 0;
        if (f.p[1] < floor && f.v[1] < 0) {
          if (floor === 0) spot(f.p[0], f.p[2], f.s);
          if (f.s > 0.008) for (let n = 0; n < 3; n++) fall([f.p[0], floor + 0.01, f.p[2]], [(r() - 0.5) * 0.7, 0.4 + r() * 0.4, (r() - 0.5) * 0.7], 0.003);
          W.falls.splice(i, 1); continue;
        }
        out.push([...f.p, f.s, ...V.norm(f.v), Math.min(1.3, Math.hypot(...f.v) * 0.32)]);
      }
    }

    // 花粉光點：從花心往上飄，慢慢散掉
    W.puff = (p, n, col) => { for (let i = 0; i < n && W.motes.length < 78; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.16; W.motes.push({ p: [p[0] + Math.cos(a) * q, p[1] + (r() - 0.4) * 0.1, p[2] + Math.sin(a) * q], v: [Math.cos(a) * 0.05, 0.05 + r() * 0.11, Math.sin(a) * 0.05], t: 0, life: 5 + r() * 5, s: 0.007 + 0.010 * r() * r(), col, ph: r() * 6 }); } };
    W.moteStep = (dt, t) => {
      const o = [];
      for (let i = W.motes.length - 1; i >= 0; i--) {
        const m = W.motes[i]; m.t += dt; if (m.t > m.life) { W.motes.splice(i, 1); continue; }
        m.v[0] += Math.sin(t * 0.9 + m.ph) * 0.05 * dt; m.v[2] += Math.cos(t * 0.7 + m.ph) * 0.04 * dt; for (let n = 0; n < 3; n++) m.p[n] += m.v[n] * dt;
        o.push([...m.p, m.s, ...m.col, V.sm(0, 0.14, m.t / m.life) * (1 - V.sm(0.55, 1, m.t / m.life))]);
      }
      return o;
    };
    return W;
  };
})(window);
