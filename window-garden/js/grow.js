// 窗邊一盆：養成規則（純邏輯，node 可測）。水、光 → 長多快、垂不垂、往哪邊彎。植物不會死，缺水只會垂下來、停止生長
(function (root) {
  'use strict';
  const G = root.Garden = root.Garden || {}, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const C = { GROW: 70, DRY: 34, POUR: 3.4, BLOOM: 1, MAX: 1.16 };   // 秒：照顧得好從種子到開花、一次澆滿撐多久、按多久澆滿
  function createSim(seed) { return { seed, t: 0, g: 0, water: 0.42, droop: 0, lean: [0, 0], bloomed: false, bloomAt: 0, thirsty: false, events: [] }; }
  // env：{ sunX -1..1 太陽在左右哪邊, cover 0..1 窗簾遮多少, phase 0 白天 1 黃昏 2 夜晚, pour 0..1 正在澆 }
  function light(env) { return (1 - 0.72 * cl(env.cover)) * [1, 0.85, 0.6][env.phase || 0]; }
  function step(s, dt, env) {
    s.t += dt;
    if (env.pour) s.water = cl(s.water + env.pour * dt / C.POUR);
    if (s.g > 0.02) s.water = cl(s.water - dt / C.DRY * (0.45 + 0.55 * sm(0.05, 0.6, s.g)) * (s.bloomed ? 0.6 : 1));
    const l = light(env), rate = sm(0.02, 0.2, s.water) * (0.4 + 0.6 * sm(0.1, 0.8, l));
    if (s.g < C.MAX) s.g = Math.min(C.MAX, s.g + dt / C.GROW * rate);
    // 垂下來慢、挺起來稍快，都是慢慢的
    const want = 1 - sm(0.0, 0.16, s.water); s.droop += (want - s.droop) * (1 - Math.exp(-dt / (want > s.droop ? 3.2 : 2.0)));
    // 向光：光越強越明顯
    const k = 1 - Math.exp(-dt / 4.5), a = 0.35 + 0.65 * l; s.lean[0] += (env.sunX * a - s.lean[0]) * k; s.lean[1] += (0.2 * a - s.lean[1]) * k;
    const th = s.water < 0.14; if (th && !s.thirsty) s.events.push('thirsty'); s.thirsty = th;
    if (!s.bloomed && s.g >= C.BLOOM) { s.bloomed = true; s.bloomAt = s.t; s.events.push('bloom'); }
  }
  // 倒帶（再種一顆：整株慢慢縮回種子）。回傳 true＝縮完了
  function rewind(s, dt) { s.g = Math.max(0, s.g - dt * (0.12 + s.g * 0.62)); s.droop *= Math.exp(-dt * 2); return s.g <= 0; }

  // 彈簧：每片葉子被風吹、被撥、被水滴打到，再慢慢彈回來
  function createSway(n) { return { leaf: Array.from({ length: n }, (_, i) => ({ ax: 0, ay: 0, vx: 0, vy: 0, load: 0, k: 62 - i * 1.2 })), x: 0, z: 0, vx: 0, vz: 0, t: 0 }; }
  function swayStep(w, dt, wind) {
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90); w.t += h; const t = w.t, gust = wind * (0.55 + 0.45 * Math.sin(t * 0.37) * Math.sin(t * 0.21 + 1));
      w.leaf.forEach((l, i) => {
        const fx = Math.sin(t * 1.25 + i * 1.7) * 3.4 * gust, fy = Math.sin(t * 1.6 + i * 2.3) * 3.0 * gust + l.load * 9;
        l.vx += (fx - l.k * l.ax - 5.2 * l.vx) * h; l.vy += (fy - l.k * l.ay - 5.2 * l.vy) * h; l.ax = cl(l.ax + l.vx * h, -1.1, 1.1); l.ay = cl(l.ay + l.vy * h, -0.8, 1.0);
      });
      const f = Math.sin(t * 0.8) * 0.6 * gust; w.vx += (f - 26 * w.x - 3.6 * w.vx) * h; w.vz += (f * 0.4 - 26 * w.z - 3.6 * w.vz) * h; w.x = cl(w.x + w.vx * h, -0.5, 0.5); w.z = cl(w.z + w.vz * h, -0.4, 0.4);
    }
  }
  Object.assign(G, { GROW: C, createSim, simStep: step, rewind, lightOf: light, createSway, swayStep });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
