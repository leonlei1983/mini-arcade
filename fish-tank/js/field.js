// 小小水族箱：手指推水（純邏輯，node 可測）。wave＝水紋（波動方程，畫面用來扭曲），flow＝水流位移（彈簧，水草與浮粒用來被推開）
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  T.createField = function (aspect) {
    const cells = 15000, WX = Math.max(32, Math.round(Math.sqrt(cells * aspect))), WY = Math.round(WX / aspect);
    const FX = Math.max(14, Math.round(Math.sqrt(900 * aspect))), FY = Math.round(FX / aspect);
    let a = new Float32Array(WX * WY), b = new Float32Array(WX * WY);
    const pos = new Float32Array(FX * FY * 2), vel = new Float32Array(FX * FY * 2);
    const F = { WX, WY, FX, FY, pos, vel, energy: 0, get wave() { return a; } };

    // x、y：畫面比例 0～1（y 由下往上）；半徑用畫面高度當單位
    F.poke = function (x, y, r, amp) {
      const cx = x * WX, cy = y * WY, R = Math.max(1.6, r * WY), n = Math.ceil(R * 2);
      for (let j = Math.max(1, Math.floor(cy - n)); j < Math.min(WY - 1, cy + n); j++) for (let i = Math.max(1, Math.floor(cx - n)); i < Math.min(WX - 1, cx + n); i++) { const q = ((i - cx) ** 2 + (j - cy) ** 2) / (R * R); if (q < 4) a[j * WX + i] += amp * (1 - q) * Math.exp(-q); }
      F.energy = 1;
    };
    // vx、vy：世界單位／秒
    F.push = function (x, y, vx, vy, r, dt) {
      const cx = x * FX, cy = y * FY, R = Math.max(1.2, r * FY), n = Math.ceil(R * 2.2);
      for (let j = Math.max(0, Math.floor(cy - n)); j < Math.min(FY, cy + n); j++) for (let i = Math.max(0, Math.floor(cx - n)); i < Math.min(FX, cx + n); i++) { const w = Math.exp(-((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (R * R)) * dt, o = (j * FX + i) * 2; vel[o] += vx * w; vel[o + 1] += vy * w; }
    };
    F.step = function (dt) {
      if (F.energy > 1e-4) for (let s = 0; s < 2; s++) {
        let e = 0;
        for (let j = 1; j < WY - 1; j++) for (let i = 1; i < WX - 1; i++) { const o = j * WX + i, h = a[o], v = (h - b[o]) * 0.982, lap = a[o - 1] + a[o + 1] + a[o - WX] + a[o + WX] - 4 * h, nx = Math.max(-2, Math.min(2, (h + v + lap * 0.22) * 0.996)); b[o] = nx; if (nx > e) e = nx; else if (-nx > e) e = -nx; }
        const t = a; a = b; b = t; F.energy = e;
      }
      const K = 9, C = 2.6;   // 彈回去時晃一兩下
      for (let o = 0; o < pos.length; o++) { vel[o] += (-K * pos[o] - C * vel[o]) * dt; pos[o] = Math.max(-1.6, Math.min(1.6, pos[o] + vel[o] * dt)); }
    };
    return F;
  };
})(typeof window !== 'undefined' ? window : globalThis);
