// 窗邊一盆：網格形狀（手拉坯盆、底盤、土面、窗台、澆水壺、管子、球、薄片格）。只產生頂點，不管材質
(function (root) {
  'use strict';
  const G = root.Garden, V = G.V, TAU = Math.PI * 2, F = a => new Float32Array(a), I = a => new Uint16Array(a);
  const grid = (nu, nv, wrap) => { const ix = []; for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = i * nv + j; ix.push(a, a + nv, a + 1, a + 1, a + nv, a + nv + 1); } return ix; };
  // 平滑曲線：控制點 → n 個點
  function spline(p, n) { const o = []; for (let i = 0; i < n; i++) { const x = i / (n - 1) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(x)), t = x - k, a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(p.length - 1, k + 2)]; o.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } return o; }
  // 旋轉體：剖面 [r,y]；wob＝手作的不規則
  function lathe(prof, n, seg, wob, off = [0, 0, 0]) {
    const pr = spline(prof, n), P = [], N = [], U = [], at = (i, j) => { const [r, y] = pr[i], a = j / seg * TAU, k = 1 + wob * (0.013 * Math.sin(a * 2 + y * 3 + 0.6) + 0.007 * Math.sin(a * 3 - y * 5) + 0.004 * Math.sin(a * 7 + y * 11)); return [Math.cos(a) * r * k, y + wob * 0.010 * Math.sin(a * 2 + 1.1) * V.sm(0.4, 0.8, y), Math.sin(a) * r * k]; };
    for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { const p = at(i, j), a = at(Math.max(0, i - 1), j), b = at(Math.min(n - 1, i + 1), j), c = at(i, j - 1), d = at(i, j + 1); let m = V.norm(V.cross(V.add(b, a, -1), V.add(d, c, -1))); if (!isFinite(m[0]) || Math.hypot(...m) < 0.5) m = [0, 1, 0]; P.push(p[0] + off[0], p[1] + off[1], p[2] + off[2]); N.push(...m); U.push(j / seg, i / (n - 1)); }
    return { attrs: [[0, 3, F(P)], [1, 3, F(N)], [2, 2, F(U)]], index: I(grid(n, seg + 1)) };
  }
  // 管子：寫進現成的陣列（植物每格重寫、壺只寫一次）。每點 9 個數：位置、法線、(沿長度 s, 老嫩, 種類)
  function tubeInto(out, o, pts, rad, sides, rings, e1, e2) {
    let X = null; const n = pts.length;
    for (let i = 0; i < rings; i++) {
      const k = Math.min(i, n - 1), p = pts[k], t = V.norm(V.add(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)], -1)), r = i >= n ? 0 : rad[k]; X = V.ortho(X || (Math.abs(t[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0]), t); const Y = V.cross(t, X);
      for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, c = Math.cos(a), s = Math.sin(a), x = X[0] * c + Y[0] * s, y = X[1] * c + Y[1] * s, z = X[2] * c + Y[2] * s; out[o++] = p[0] + x * r; out[o++] = p[1] + y * r; out[o++] = p[2] + z * r; out[o++] = x; out[o++] = y; out[o++] = z; out[o++] = k / (n - 1); out[o++] = e1; out[o++] = e2; }
    } return o;
  }
  function tube(pts, rad, sides) { const n = pts.length, d = new Float32Array(n * (sides + 1) * 9); tubeInto(d, 0, pts, rad, sides, n, 0, 0); const P = [], N = [], U = []; for (let i = 0; i < d.length; i += 9) { P.push(d[i], d[i + 1], d[i + 2]); N.push(d[i + 3], d[i + 4], d[i + 5]); U.push((i / 9 % (sides + 1)) / sides, d[i + 6]); } return { attrs: [[0, 3, F(P)], [1, 3, F(N)], [2, 2, F(U)]], index: I(grid(n, sides + 1)) }; }
  function ball(n, m) { const P = [], ix = grid(n, m + 1); for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { const a = i / (n - 1) * Math.PI, b = j / m * TAU; P.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); } return { pos: F(P), index: I(ix) }; }
  function bladeGrid(nu, nv) { const P = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) P.push(0.5 - 0.5 * Math.cos(Math.PI * i / (nu - 1)), Math.sin((j / (nv - 1) * 2 - 1) * Math.PI / 2 * 0.9) / Math.sin(Math.PI / 2 * 0.9)); return { uv: F(P), index: I(grid(nu, nv)) }; }
  function plane(nx, ny, f) { const P = [], N = [], U = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = i / (nx - 1), v = j / (ny - 1); P.push(...f(u, v)); const a = f(u + 0.01, v), b = f(u, v + 0.01), p = f(u, v); let n = V.norm(V.cross(V.add(b, p, -1), V.add(a, p, -1))); if (n[1] < 0) n = n.map(x => -x); N.push(...n); U.push(u, v); } return { attrs: [[0, 3, F(P)], [1, 3, F(N)], [2, 2, F(U)]], index: I(grid(nx, ny)) }; }

  const soilH = (x, z) => { const r = Math.hypot(x, z); return G.SOIL_Y + 0.030 * Math.exp(-r * r * 22) - 0.035 * V.sm(0.3, 0.44, r) + 0.010 * Math.sin(x * 17 + 1) * Math.sin(z * 15 + 2) + 0.006 * Math.sin(x * 41) * Math.sin(z * 37); };
  Object.assign(G, { shapes: {
    grid, tubeInto, ball, bladeGrid, soilH,
    pot: () => lathe([[0.0, 0.045], [0.24, 0.045], [0.315, 0.05], [0.345, 0.085], [0.40, 0.20], [0.462, 0.36], [0.488, 0.50], [0.480, 0.62], [0.464, 0.705], [0.462, 0.745], [0.484, 0.785], [0.507, 0.815], [0.505, 0.842], [0.480, 0.851], [0.458, 0.835], [0.446, 0.78], [0.442, 0.70], [0.42, 0.62]], 110, 112, 1),
    saucer: () => lathe([[0.0, 0.028], [0.30, 0.028], [0.40, 0.004], [0.445, 0.006], [0.505, 0.040], [0.545, 0.078], [0.545, 0.090], [0.530, 0.091], [0.490, 0.055], [0.43, 0.034], [0.2, 0.032], [0.0, 0.032]], 60, 112, 1),
    soil: () => plane(26, 72, (u, v) => { const r = u * 0.437, a = v * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, soilH(x, z), z]; }),
    sill: () => plane(2, 2, (u, v) => [-9 + 18 * u, 0, -1.55 + 5 * v]),
    can: () => { const o = [0.88, -0.44, 0]; return [
      [0, lathe([[0, 0], [0.20, 0], [0.232, 0.012], [0.240, 0.05], [0.238, 0.16], [0.225, 0.28], [0.19, 0.36], [0.145, 0.395], [0.138, 0.42], [0.143, 0.43], [0.13, 0.425], [0.125, 0.39]], 60, 64, 0, o)],
      [2, tube(spline([[0.72, -0.36, 0], [0.55, -0.30, 0], [0.38, -0.17, 0], [0.22, -0.05, 0], [0.09, -0.004, 0]], 28), Array.from({ length: 28 }, (_, i) => 0.047 - 0.024 * i / 27), 16)],
      [1, tube([[0.10, -0.004, 0], [0.085, -0.002, 0], [0.03, 0, 0], [0.012, 0, 0], [0.0, 0, 0], [-0.006, 0, 0]], [0.024, 0.028, 0.066, 0.076, 0.074, 0.0], 24)],
      [1, tube(spline([[0.77, -0.05, 0], [0.80, 0.10, 0], [0.93, 0.185, 0], [1.10, 0.13, 0], [1.21, -0.05, 0], [1.19, -0.24, 0], [1.105, -0.33, 0]], 40), Array(40).fill(0.0165), 12)] ]; },
  } });
})(window);
