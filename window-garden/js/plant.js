// 窗邊一盆：植物的基因與長相（純邏輯，node 可測）。種子碼 → 基因；基因＋生長進度 g → 莖的曲線、每片葉子花瓣的姿勢
// 葉、花瓣、萼片、花絲都是同一種「彎曲薄片」：24 個數字描述一片，顯示卡照同一條公式畫（shaders.js 的 blade），
// 這裡的 bladePoint 是同公式的 JS 版，給撥葉子、掛水珠用。改公式兩邊要一起改。
(function (root) {
  'use strict';
  const G = root.Garden = root.Garden || {};
  const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const ortho = (v, t) => norm(add(v, t, -dot(v, t)));            // v 去掉 t 方向的分量
  const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
  function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  const SOIL_Y = 0.755, STRIDE = 24, RINGS = 40, KIND = { leaf: 0, petal: 1, sepal: 2, coty: 3, fil: 4 };
  // 花型：每層 n 片、長、半寬、張開角、外翻、收攏角、形狀 a b（最寬處＝a/(a+b)，b 小＝圓頭）
  const FORMS = {
    cup: { stamens: 20, layers: [{ n: 5, L: 0.47, W: 0.235, open: 1.34, bend: 0.02, cup: 0.62, a: 0.8, b: 0.34, ruf: 0.05 }, { n: 6, L: 0.44, W: 0.205, open: 1.02, bend: -0.22, cup: 0.75, a: 0.8, b: 0.34, ruf: 0.05 }, { n: 6, L: 0.38, W: 0.17, open: 0.84, bend: -0.34, cup: 0.9, a: 0.8, b: 0.36, ruf: 0.05 }, { n: 5, L: 0.27, W: 0.12, open: 0.66, bend: -0.3, cup: 1.05, a: 0.8, b: 0.4, ruf: 0.06 }] },
    star: { stamens: 14, layers: [{ n: 7, L: 0.56, W: 0.105, open: 1.42, bend: 0.42, cup: 0.7, a: 0.75, b: 0.62, ruf: 0.05 }, { n: 7, L: 0.48, W: 0.098, open: 1.05, bend: 0.36, cup: 0.8, a: 0.75, b: 0.62, ruf: 0.05 }, { n: 8, L: 0.33, W: 0.072, open: 0.66, bend: 0.2, cup: 0.95, a: 0.75, b: 0.6, ruf: 0.06 }, { n: 7, L: 0.2, W: 0.05, open: 0.4, bend: -0.1, cup: 1.1, a: 0.75, b: 0.6, ruf: 0.06 }] },
    frill: { stamens: 12, layers: [{ n: 6, L: 0.46, W: 0.22, open: 1.38, bend: 0.16, cup: 0.4, a: 0.9, b: 0.26, ruf: 0.2 }, { n: 7, L: 0.4, W: 0.19, open: 1.08, bend: 0.0, cup: 0.45, a: 0.9, b: 0.26, ruf: 0.22 }, { n: 7, L: 0.33, W: 0.16, open: 0.86, bend: -0.15, cup: 0.55, a: 0.9, b: 0.26, ruf: 0.24 }, { n: 7, L: 0.24, W: 0.12, open: 0.66, bend: -0.1, cup: 0.7, a: 0.9, b: 0.28, ruf: 0.24 }] },
  };
  const FORM_KEYS = Object.keys(FORMS), PALETTES = 4;

  function makeDNA(seed) {
    seed = Math.max(1, Math.floor(seed)); const r = rng(seed), R = (a, b) => a + (b - a) * r();
    const form = FORM_KEYS[Math.floor(r() * 3)], pal = Math.floor(r() * PALETTES), n = 12 + Math.floor(r() * 4), leafL = R(0.62, 0.74), asp = R(0.31, 0.39), az0 = R(0, TAU);
    const d = { seed, form, pal, H: R(1.3, 1.52), wob: [R(0.2, 0.36) * (r() < 0.5 ? -1 : 1), R(0.14, 0.24), R(0, TAU)], hookAz: R(0, TAU), varieg: r() < 0.55 ? R(0.35, 1) : 0, wine: R(0.1, 0.9), petalJit: [], leaves: [], sides: [] };
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1); let az = az0 + i * 2.39996 + R(-0.25, 0.25); az -= 0.36 * Math.sin(2 * az);
      const L = leafL * mix(1, 0.46, k) * R(0.9, 1.1) * (i === 1 ? 0.8 : 1);
      d.leaves.push({ f: mix(0.035, 0.86, Math.pow(k, 0.95)), b: mix(0.125, 0.56, k), az, L, W: L * asp * R(0.92, 1.08), pet: mix(0.27, 0.08, k) * R(0.8, 1.2), elev: mix(1.12, 0.66, k) + R(-0.2, 0.2), bend: R(0.25, 0.85), bend2: R(0.08, 0.42), cup: R(0.35, 0.75), twist: R(-0.55, 0.55), ruf: R(0.03, 0.09), a: R(0.52, 0.66), b2: R(0.88, 1.12), seed: r() });
    }
    const two = r() < 0.65 ? 2 : 1, s0 = r() < 0.15 ? 0 : Math.PI;
    for (let i = 0; i < two; i++) d.sides.push({ f: i ? 0.55 : 0.68, az: s0 + i * Math.PI + R(-0.5, 0.35), len: R(0.42, 0.56) * (i ? 0.95 : 1), size: i ? R(0.42, 0.5) : R(0.52, 0.62), delay: i ? 0.13 : 0.06, seed: r() });
    for (let i = 0; i < 40; i++) d.petalJit.push(R(-1, 1));
    return d;
  }

  // 一片薄片上 (u 沿長度 0..1, v 橫向 -1..1) 的位置與法線；a 是整個實例陣列，o 是起點
  function bladePos(a, o, u, v) {
    u = cl(u, 0.0005, 0.9995);
    const L = a[o + 3], W = a[o + 7], T = [a[o + 4], a[o + 5], a[o + 6]], N = [a[o + 8], a[o + 9], a[o + 10]], S = cross(T, N), g = Math.max(0.02, a[o + 11]);
    const sa = a[o + 16], sb = a[o + 17], m = sa / (sa + sb), w = W * Math.pow(u / m, sa) * Math.pow((1 - u) / (1 - m), sb);
    let x = 0, y = 0; for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8 * u, p = a[o + 12] * t + a[o + 13] * t * t; x += Math.cos(p); y -= Math.sin(p); } x *= L * u / 8; y *= L * u / 8;
    const p = a[o + 12] * u + a[o + 13] * u * u, n = [0, 1, 2].map(i => Math.sin(p) * T[i] + Math.cos(p) * N[i]), tw = a[o + 14] * u, c = Math.cos(tw), s = Math.sin(tw);
    const lat = w * Math.sin(g * v) / g, h = w * (1 - Math.cos(g * v)) / g + a[o + 15] * W * v * v * (Math.sin(u * 15 + a[o + 18] * 40 + (v > 0 ? 1.7 : 0)) + 0.45 * Math.sin(u * 34 + a[o + 18] * 90 + (v > 0 ? 2.6 : 0))) * Math.sin(Math.PI * u);
    const out = [0, 0, 0]; for (let i = 0; i < 3; i++) out[i] = a[o + i] + T[i] * x + N[i] * y + (S[i] * c + n[i] * s) * lat + (n[i] * c - S[i] * s) * h;
    return out;
  }
  function bladePoint(a, o, u, v) {
    const uu = cl(u, 0.03, 0.96), e = 0.012, p = bladePos(a, o, u, v), q = bladePos(a, o, uu, v), du = norm(add(bladePos(a, o, uu + e, v), q, -1)), dv = norm(add(bladePos(a, o, uu, v + 0.03), q, -1));
    return { p, t: du, s: dv, n: norm(cross(dv, du)) };
  }

  // 低處的葉子會碰到盆沿：不夠高就整片往上抬，讓它搭在盆沿上而不是穿過去
  const RIM_Y = 0.875;
  function overRim(a, o) {
    for (let k = 0; k < 4; k++) {
      let lift = 0; for (const u of [0.15, 0.35, 0.55, 0.75, 0.95]) for (const v of [-0.7, 0, 0.7]) { const q = bladePos(a, o, u, v), r = Math.hypot(q[0], q[2]); if (r > 0.40) lift = Math.max(lift, (RIM_Y - q[1]) * (1 - sm(0.53, 0.62, r)) * sm(0.40, 0.45, r) / Math.max(0.12, a[o + 3] * u)); }
      if (lift < 0.004) return; const T = [a[o + 4], a[o + 5], a[o + 6]], N = [a[o + 8], a[o + 9], a[o + 10]], ax = cross(T, [0, 1, 0]), l = Math.hypot(...ax); if (l < 0.05) return; const t = rot(T, norm(ax), Math.min(0.5, lift)), n = rot(N, norm(ax), Math.min(0.5, lift)); for (let i = 0; i < 3; i++) { a[o + 4 + i] = t[i]; a[o + 8 + i] = n[i]; }
    }
  }

  // env：lean [x,z] 往光彎、droop 0..1 垂、sway [x,z] 整株晃、leaf(i) → {ax, ay} 單片被撥動
  function pose(d, g, env) {
    const bl = [], tubes = [], lumps = [], lean = env.lean || [0, 0], droop = env.droop || 0, sway = env.sway || [0, 0], lo = env.leaf || (() => null), up = [0, 1, 0];
    const push = (p, L, T, W, N, cup, b1, b2, tw, ruf, a, b, seed, kind, age, wet, tint, ao) => { bl.push(p[0], p[1], p[2], L, T[0], T[1], T[2], W, N[0], N[1], N[2], cup, b1, b2, tw, ruf, a, b, seed, kind, age, wet, tint, ao); return bl.length - STRIDE; };
    // ── 莖 ──
    const Ls = d.H * (0.12 * sm(0.03, 0.12, g) + 0.88 * sm(0.09, 0.84, g)), hook = 1 - sm(0.06, 0.14, g), eb = sm(0.58, 0.82, g), open = cl((g - 0.8) / 0.2), dd = lean[0] >= 0 ? 1 : -1, nod = sm(0.62, 0.72, g) * (1 - sm(0.8, 0.9, g));
    const rad = 0.0225 * (0.3 + 0.7 * sm(0.04, 0.8, g)), P = [], T = []; let p = [0, SOIL_Y - 0.03, 0];
    const ang = s => {
      const tip = sm(0.72, 1, s), w = d.wob;
      let x = w[0] * Math.sin(s * 4.2 + w[2]) + lean[0] * 0.72 * Math.pow(s, 1.15) + dd * droop * 0.85 * s * s + sway[0] * s * s + eb * tip * lean[0] * 0.3, z = w[1] * Math.sin(s * 3.6 + w[2] * 1.7) * 0.7 + lean[1] * 0.25 * s + sway[1] * s * s + eb * tip * (0.62 + nod * 0.5) + droop * 0.35 * s * s;
      const hk = hook * 2.5 * sm(0.35, 1, s); return [x + Math.cos(d.hookAz) * hk, z + Math.sin(d.hookAz) * hk];
    };
    for (let i = 0; i < RINGS; i++) { const s = i / (RINGS - 1), a = ang(s), th = Math.hypot(a[0], a[1]), k = th > 1e-5 ? Math.sin(th) / th : 1, t = [a[0] * k, Math.cos(th), a[1] * k]; T.push(t); P.push(p.slice()); p = add(p, t, (Ls + 0.03) / (RINGS - 1)); }
    const at = f => { const x = cl(f) * (RINGS - 1), i = Math.min(RINGS - 2, Math.floor(x)), k = x - i; return { p: [0, 1, 2].map(j => mix(P[i][j], P[i + 1][j], k)), t: norm([0, 1, 2].map(j => mix(T[i][j], T[i + 1][j], k))) }; };
    if (g > 0.03) tubes.push({ pts: P, r: P.map((_, i) => rad * (1.12 - 0.62 * i / (RINGS - 1)) * (1 + 0.5 * eb * sm(0.965, 1, i / (RINGS - 1)))), age: sm(0.05, 0.7, g), kind: 0 });
    // ── 子葉（剛發芽的兩片小圓葉） ──
    const ca = sm(0.035, 0.10, g), co = sm(0.085, 0.17, g);
    if (ca > 0) for (let i = 0; i < 2; i++) {
      const n = at(mix(0.99, 0.085, sm(0.13, 0.5, g))), az = d.hookAz + Math.PI / 2 + i * Math.PI, rd = ortho([Math.cos(az), 0, Math.sin(az)], n.t), th = mix(0.12, 1.12, co) + droop * 0.4, t = norm(add([n.t[0] * Math.cos(th), n.t[1] * Math.cos(th), n.t[2] * Math.cos(th)], rd, Math.sin(th))), nn = ortho(add([-rd[0], -rd[1], -rd[2]], n.t, Math.tan(cl(th, 0, 1.4))), t);
      push(n.p, 0.15 * ca * (1 - 0.35 * sm(0.5, 0.9, g)), t, 0.056 * ca, nn, mix(1.3, 0.3, co), 0.1 + 0.5 * co, 0.2, 0, 0.01, 0.75, 0.45, 0.3 + i * 0.4, KIND.coty, co, 0, 0.5, 1);
    }
    // ── 葉 ──
    const leafAt = bl.length / STRIDE; let leafN = 0;
    d.leaves.forEach((f, i) => {
      const a = cl((g - f.b) / 0.3), gr = sm(0, 1, a), sz = Math.pow(gr, 0.8); leafN++;
      const fr = mix(0.975, f.f, sm(0, 0.9, a)), n = at(fr), un = sm(0.18, 0.8, a), off = lo(i) || { ax: 0, ay: 0 }, az = f.az + lean[0] * 0.35 * Math.sin(f.az), rd = ortho([Math.cos(az), 0, Math.sin(az)], n.t);
      const el = mix(0.16, f.elev, sm(0.1, 0.95, a)) + droop * 0.75 + off.ay * 0.7, pl = f.pet * sz, dir = norm(add([n.t[0] * Math.cos(el), n.t[1] * Math.cos(el), n.t[2] * Math.cos(el)], rd, Math.sin(el))), d2 = rot(dir, n.t, off.ax * 0.6);
      const p1 = add(n.p, norm(add(n.t, rd, 0.55)), pl * 0.45), p2 = add(n.p, d2, pl); let tl = norm(add(d2, norm(add(p2, p1, -1)), 0.5));
      // 葉面朝上並偏向光；葉身比葉柄更平一點
      const e2 = 0.28 * un; tl = norm(add(tl, [rd[0], -0.15, rd[2]], e2)); let nn = ortho(add(add(up, [lean[0] * 0.5, 0, 1.15], 0.75), n.t, 0.3), tl);
      tl = rot(tl, nn, off.ax * 0.8); const sd = cross(tl, nn); tl = rot(tl, sd, -off.ay * 0.9); nn = ortho(nn, tl);
      if (sz > 0.01) tubes.push({ pts: bez(n.p, p1, p2, 10), r: ramp(0.0098, 0.0062, 10, 0.35 + 0.65 * sz), age: gr, kind: 1 });
      const at0 = push(p2, Math.max(1e-4, f.L * sz), tl, Math.max(1e-4, f.W * sz * mix(0.75, 1, un)), nn, mix(2.7, f.cup + droop * 0.35, un), mix(-0.15, f.bend, un) + droop * 0.45 + off.ay * 0.5, f.bend2 * un + droop * 0.15, f.twist * un + off.ax * 0.6, f.ruf * un, f.a, f.b2, f.seed, KIND.leaf, gr * mix(1, 0.62, i / d.leaves.length), 0, f.seed, mix(0.6, 1, i / d.leaves.length)); if (p2[1] < RIM_Y + 0.35) overRim(bl, at0);
    });
    // ── 花 ──
    const flowers = [], tipN = at(1);
    if (eb > 0.001) flower(tipN.p, tipN.t, 0.9, eb, open, 0);
    d.sides.forEach((s, i) => {
      const gg = g - s.delay, b = sm(0.5, 0.78, gg), e2 = sm(0.6, 0.84, gg); if (b <= 0.001) return;
      const n = at(s.f), az = s.az, rd = ortho([Math.cos(az), 0, Math.sin(az) * 0.6 + 0.3], n.t), len = s.len * b, w = sway[0] * 0.5, p1 = add(add(n.p, rd, len * 0.55), n.t, len * 0.32), p2 = add(add(n.p, rd, len * (0.66 + droop * 0.25) + w * 0.2), up, len * (0.86 - droop * 0.9)), pts = bez(n.p, p1, p2, 10), t = norm(add(norm(add(p2, p1, -1)), [rd[0] * 0.3 + lean[0] * 0.2, 0, 0.75], e2 * 0.75));
      tubes.push({ pts, r: ramp(0.0125, 0.0105, 10, 0.5 + 0.5 * b), age: b, kind: 1 }); if (e2 > 0.001) flower(p2, t, s.size, e2, cl((gg - 0.82) / 0.22), i + 1);
    });
    function flower(c, ax, sc, e, o, id) {
      const F = FORMS[d.form], X = ortho([1, 0.001, 0], ax), Y = cross(ax, X), nl = F.layers.length, r0 = 0.035 * sc * (0.4 + 0.6 * e), J = k => d.petalJit[(k + id * 7) % 40]; let q = 0, inner = 0;
      const rad3 = a => [0, 1, 2].map(i => X[i] * Math.cos(a) + Y[i] * Math.sin(a)); c = add(c, ax, 0.012 * sc);
      F.layers.forEach((l, li) => {
        for (let j = 0; j < l.n; j++, q++) {
          const a = (j + li * 0.5) / l.n * TAU + J(q) * 0.09 + li * 0.35, rd = rad3(a), po = sm(0, 1, cl(o * 1.5 - li * 0.14 - (J(q + 11) + 1) * 0.045)); if (li === nl - 1) inner += po / l.n;
          const th = mix(0.52 - li * 0.09, l.open + J(q + 5) * 0.09, po) + droop * 0.25 * po, tt = [0, 1, 2].map(i => ax[i] * Math.cos(th) + rd[i] * Math.sin(th)), nn = [0, 1, 2].map(i => ax[i] * Math.sin(th) - rd[i] * Math.cos(th)), k = (0.22 + 0.78 * e) * sc;
          push(add(add(c, rd, r0 * (1 - li * 0.2)), ax, li * 0.008 * sc), l.L * k * mix(0.62, 1, po) * (1 + J(q + 17) * 0.05), tt, l.W * k * mix(0.8, 1, po) * (1 + J(q + 23) * 0.06), nn, mix(1.15, l.cup, po), mix(-1.2 + li * 0.1, l.bend + J(q + 3) * 0.1, po), mix(0, 0.25 * po, 0.6), J(q + 29) * 0.12 * po, l.ruf * mix(0.05, 1, po), l.a, l.b, (J(q + 8) + 1) / 2, KIND.petal, po, id, 0.5 + J(q + 13) * 0.5, li / (nl - 1));
        }
      });
      for (let j = 0; j < 5; j++) { const po = sm(0.02, 0.5, o), rd = rad3((j + 0.3) / 5 * TAU), th = mix(0.6, 1.95, po) + J(j) * 0.1, tt = [0, 1, 2].map(i => ax[i] * Math.cos(th) + rd[i] * Math.sin(th)), nn = [0, 1, 2].map(i => ax[i] * Math.sin(th) - rd[i] * Math.cos(th)), k = (0.3 + 0.7 * e) * sc; push(add(add(c, rd, r0 * 1.05), ax, -0.012 * sc), mix(0.23, 0.2, po) * k, tt, 0.062 * k, nn, 0.9, mix(-1.0, 0.3, po), 0.2, 0, 0.03, 0.6, 0.85, 0.2 + j * 0.15, KIND.sepal, e, id, 0.5, 1); }
      lumps.push([...add(c, ax, -0.008 * sc), 0.05 * sc * (0.5 + 0.5 * e), 0.3, 2]);     // 花托
      if (inner > 0.02) {
        lumps.push([...add(c, ax, 0.035 * sc), 0.034 * sc * inner, 0.6, 3]);              // 花心
        for (let j = 0; j < F.stamens; j++) { const a = j * 2.39996, k = Math.sqrt((j + 0.5) / F.stamens), rd = rad3(a), th = 0.1 + k * 0.62, tt = [0, 1, 2].map(i => ax[i] * Math.cos(th) + rd[i] * Math.sin(th)), nn = [0, 1, 2].map(i => ax[i] * Math.sin(th) - rd[i] * Math.cos(th)), o2 = push(add(c, ax, 0.02 * sc), (0.135 + 0.035 * J(j)) * sc * inner, tt, 0.0042 * sc, nn, 1.2, -0.35 + J(j + 9) * 0.25, 0, 0, 0, 0.12, 0.12, 0.5, KIND.fil, inner, id, 0.5, 1), e2 = bladePos(bl, o2, 1, 0); lumps.push([...e2, 0.0125 * sc * inner, (j * 0.37) % 1, 4]); }
      }
      flowers.push({ p: add(c, ax, 0.1 * sc), ax, sc, open: o, id });
    }
    return { blades: bl, count: bl.length / STRIDE, tubes, lumps, flowers, leafAt, leafN, tip: tipN.p, height: Ls };
  }
  const bez = (a, b, c, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), k = 1 - t; return [0, 1, 2].map(j => k * k * a[j] + 2 * k * t * b[j] + t * t * c[j]); });
  const ramp = (a, b, n, k) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)) * k);

  Object.assign(G, { makeDNA, pose, bladePos, bladePoint, rng, SOIL_Y, STRIDE, RINGS, KIND, FORMS, PALETTES, V: { add, dot, cross, norm, ortho, rot, mix, sm, cl } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
