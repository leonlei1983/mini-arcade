// 窗邊一盆：手勢。按下去先看按在哪：太陽 → 拖光；窗簾 → 拉窗簾；其他地方：滑動＝撥葉子、停住不動＝澆水（澆水時手指可以帶著壺走）
(function (root) {
  'use strict';
  const G = root.Garden, HOLD = 230, SLOP = 11;
  // on：{ enabled(), zone(x,y) → 'sun'|'curtain'|null, start(kind), stop(kind), drag(kind,x,y), brush(x0,y0,x1,y1,dt), water(x,y)｜water(null) }
  G.createInput = function (el, on) {
    let p = null, timer = 0;
    function end() { clearTimeout(timer); const q = p; p = null; if (q && q.kind === 'water') on.water(null); if (q && q.kind) on.stop(q.kind); }
    const pos = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    el.addEventListener('pointerdown', e => {
      if (p || !on.enabled()) return; const [x, y] = pos(e); p = { id: e.pointerId, x, y, sx: x, sy: y, t: performance.now(), kind: on.zone(x, y) };
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* 模擬觸控沒有 id */ }
      if (p.kind) on.start(p.kind); else timer = setTimeout(() => { if (p && !p.kind) { p.kind = 'water'; on.start('water'); on.water(p.x, p.y); } }, HOLD);
    });
    el.addEventListener('pointermove', e => {
      if (!p || e.pointerId !== p.id) return; const [x, y] = pos(e), t = performance.now();
      if (!p.kind && Math.hypot(x - p.sx, y - p.sy) > SLOP) { p.kind = 'brush'; clearTimeout(timer); on.start('brush'); }
      if (p.kind === 'brush') on.brush(p.x, p.y, x, y, Math.max(4, t - p.t) / 1000); else if (p.kind === 'water') on.water(x, y); else if (p.kind) on.drag(p.kind, x, y);
      p.x = x; p.y = y; p.t = t;
    });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, e => { if (p && e.pointerId === p.id) end(); });
    document.addEventListener('contextmenu', e => e.preventDefault());
    return { cancel: end, get kind() { return p && p.kind; } };
  };
})(window);
