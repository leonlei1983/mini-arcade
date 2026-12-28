// 小小水族箱：魚缸尺寸、沙地高低、石頭、陶罐、水草的擺放（純邏輯，node 可測；畫面與魚的行為共用同一份）
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  const TAN = 0.392;   // 鏡頭上下視角的一半（tan）

  T.rng = function (seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // 網格索引：nu×nv 格
  T.gridIndex = function (nu, nv, base) { const o = [], b = base || 0; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; o.push(a, c, a + 1, a + 1, c, c + 1); } return o; };

  // 畫面越寬，缸越矮：魚在橫式手機上才不會變成小點
  T.createTank = function (aspect) {
    const H = aspect < 0.8 ? 9.1 : aspect < 1.25 ? 7.8 : aspect < 1.8 ? 6.6 : 5.6, k = H / 9.1, D = 13 * k, camY = 4.35 * k;
    const hw = z => (D - z) * TAN * aspect;
    const ground = (x, z) => k * (0.16 * Math.sin(x / k * 0.9 + 0.5) * Math.cos(z / k * 0.7) + 0.06 * Math.sin(x / k * 2.1 + z / k * 1.3) - z / k * 0.055);
    return { H, k, D, camY, aspect, tan: TAN, hw, ground, zNear: -0.7 * k, zFar: -5.2 * k };
  };

  // x 用「那個深度的半個畫面寬」當單位（-1～1），所以任何長寬比都排得好
  T.layout = function (tank) {
    const { k, hw, ground, aspect } = tank, wide = aspect > 1.1, R = T.rng(77);
    const at = (nx, z) => { const x = nx * hw(z * k); return { x, z: z * k, y: ground(x, z * k) }; };
    const rock = (nx, z, r, sx, sy, sz, seed, moss, tone) => Object.assign(at(nx, z), { r: r * k, sx, sy, sz, seed, moss, tone });
    const rocks = [
      rock(-0.70, -2.5, 0.98, 1.12, 0.78, 0.92, 3, 1.0, 0.35),
      rock(-0.30, -1.75, 0.46, 1.15, 0.72, 1.0, 8, 0.55, 0.75),
      rock(-1.02, -1.3, 0.55, 1.0, 0.8, 1.0, 14, 0.7, 0.5),
      rock(0.96, -1.7, 0.50, 1.1, 0.7, 1.0, 21, 0.65, 0.6),
      rock(0.10, -4.9, 0.85, 1.35, 0.7, 1.0, 33, 0.9, 0.3),
      rock(0.13, -1.15, 0.2, 1.2, 0.7, 1.0, 41, 0.1, 0.95),
      rock(-0.08, -1.35, 0.13, 1.1, 0.75, 1.0, 47, 0.0, 0.2),
    ];
    if (wide) rocks.push(rock(-0.42, -4.4, 0.8, 1.2, 0.75, 1, 52, 0.9, 0.4), rock(0.42, -2.2, 0.42, 1.2, 0.7, 1, 57, 0.5, 0.7));
    const j = at(wide ? 0.62 : 0.52, -2.7), jar = Object.assign(j, { r: 0.92 * k, y: j.y + 0.5 * k });
    // kind：0 長帶草、1 紅銅寬葉、2 羽葉、3 前景短草
    const plant = (kind, nx, z, h, n) => Object.assign(at(nx, z), { kind, h: h * k, n, seed: 1 + Math.floor(R() * 1e6) });
    const plants = [
      plant(0, -0.80, -4.3, 8.6, 13), plant(0, -0.50, -5.4, 7.2, 9), plant(0, 0.93, -5.0, 8.2, 10),
      plant(1, 0.76, -3.9, 4.1, 4), plant(1, -0.98, -2.6, 2.7, 2),
      plant(2, -0.56, -3.5, 3.0, 5), plant(2, 0.30, -5.2, 2.5, 4),
      plant(3, 0.76, -3.7, 0.6, 34), plant(3, -0.56, -3.2, 0.6, 34), plant(3, -0.52, -1.35, 0.55, 46), plant(3, 0.80, -1.25, 0.5, 40), plant(3, 0.28, -2.1, 0.42, 26), plant(3, -0.93, -0.9, 0.62, 40),
    ];
    if (wide) plants.push(plant(0, -0.72, -5.2, 6.8, 13), plant(0, -0.88, -3.6, 5.4, 9), plant(0, 0.80, -5.6, 7.4, 13), plant(0, 0.16, -6.6, 4.4, 9), plant(1, -0.40, -4.7, 3.0, 4), plant(1, 0.88, -4.4, 3.2, 4), plant(2, -0.46, -4.2, 2.2, 5), plant(2, 0.70, -4.6, 2.8, 6), plant(2, 0.22, -6.0, 2.0, 5), plant(3, 0.05, -1.7, 0.45, 30), plant(3, 0.48, -1.5, 0.5, 36), plant(3, -0.25, -1.5, 0.5, 30));
    // 躲藏點：水草、陶罐後面
    const hide = (nx, z, y) => { const p = at(nx, z); return { x: p.x, y: p.y + y * k, z: p.z }; };
    const hides = [hide(-0.70, -4.75, 2.3), hide(-0.60, -4.9, 3.3), hide(0.80, -5.2, 2.8), hide(0.74, -4.9, 1.7)];
    const solids = rocks.filter(r => r.r > 0.3 * k).map(r => ({ x: r.x, y: r.y + r.r * 0.2, z: r.z, r: r.r * 1.05 })).concat([{ x: jar.x, y: jar.y + 0.1 * k, z: jar.z, r: jar.r * 1.15 }]);
    return { rocks, jar, plants, hides, solids };
  };
})(typeof window !== 'undefined' ? window : globalThis);
