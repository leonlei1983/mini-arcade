// 黑貓保衛戰：畫面（canvas 2D）。邏輯座標 400 x 700，等比縮放置中，多出來的地方延伸背景。
(function (root) {
  'use strict';
  const G = root.Guard = root.Guard || {};
  const INK = '#3a2c33';
  const COL = { paper: '#fff8ee', dot: '#eadfce', dirt: '#c98b5e', dirtDk: '#a8704a', grass: '#7ccf6a', wood: '#d9a066', stone: '#b9adc4', lava: '#ff7a2f', lavaLt: '#ffc23d', spike: '#d6d0dc' };
  // 貓圖（200x200）裡貓身體的位置：腳底約在 y=188，身體中心約在 x=96
  const CAT_IMG = 96, CAT_FOOT = 188 / 200, CAT_CX = 96 / 200;

  function createRenderer(canvas, art) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0;
    const fx = [];   // 特效粒子

    // 瀏海高度：CSS 變數裡的 env() 讀不到數字，用一個看不見的元素量
    let probe = null;
    function safeTop() {
      if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;padding-top:env(safe-area-inset-top)'; document.body.append(probe); }
      return parseFloat(getComputedStyle(probe).paddingTop) || 0;
    }

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      // 上面留一條給 HUD（按鈕、墨水條），關卡不會被蓋住
      const top = Math.min(58, H * 0.08) + safeTop();
      k = Math.min(W / G.W, (H - top) / G.H);
      ox = (W - G.W * k) / 2; oy = top + (H - top - G.H * k) / 2;
    }
    resize();

    const toWorld = (px, py) => ({ x: (px - ox) / k, y: (py - oy) / k });
    const toScreen = (x, y) => ({ x: ox + x * k, y: oy + y * k });   // 測試用：關卡座標 → canvas 內的 CSS px

    function bg() {
      ctx.fillStyle = COL.paper; ctx.fillRect(-ox / k - 2, -oy / k - 2, W / k + 4, H / k + 4);
      ctx.fillStyle = COL.dot;
      const x0 = Math.floor((-ox / k) / 20) * 20, y0 = Math.floor((-oy / k) / 20) * 20;
      for (let y = y0; y < (H - oy) / k; y += 20) for (let x = x0; x < (W - ox) / k; x += 20) ctx.fillRect(x - 1, y - 1, 2, 2);
    }

    function rr(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function drawStatic(s, t) {
      const x = s.x - s.w / 2, y = s.y - s.h / 2;
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
      if (s.kind === 'ground') {
        // 往下延伸到畫面底（直式長螢幕時不會露出空白）
        const bottom = Math.max(y + s.h, (H - oy) / k + 10);
        ctx.fillStyle = COL.dirt; ctx.fillRect(x, y, s.w, bottom - y); ctx.strokeRect(x, y, s.w, bottom - y);
        ctx.fillStyle = COL.dirtDk;
        for (let i = 0; i < s.w / 40; i++) { ctx.beginPath(); ctx.arc(x + 20 + i * 40 + (i % 2) * 10, y + 46 + (i % 3) * 22, 4, 0, 7); ctx.fill(); }
        ctx.fillStyle = COL.grass; ctx.fillRect(x, y, s.w, 14); ctx.strokeRect(x, y, s.w, 14);
      } else if (s.kind === 'platform') {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle || 0);
        rr(-s.w / 2, -s.h / 2, s.w, s.h, 6); ctx.fillStyle = COL.wood; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s.w / 2 + 8, 0); ctx.lineTo(s.w / 2 - 8, 0); ctx.lineWidth = 2; ctx.globalAlpha = .35; ctx.stroke();
        ctx.restore();
      } else if (s.kind === 'wall') {
        rr(x, y, s.w, s.h, 6); ctx.fillStyle = COL.stone; ctx.fill(); ctx.stroke();
        ctx.globalAlpha = .3; ctx.lineWidth = 2;
        for (let yy = y + 22; yy < y + s.h - 4; yy += 22) { ctx.beginPath(); ctx.moveTo(x + 3, yy); ctx.lineTo(x + s.w - 3, yy); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else if (s.kind === 'lava') {
        const top = y, bottom = Math.max(y + s.h, (H - oy) / k + 10);
        const L = -ox / k - 4, R = (W - ox) / k + 4;
        ctx.beginPath(); ctx.moveTo(L, bottom);
        for (let xx = L; xx <= R; xx += 10) ctx.lineTo(xx, top + Math.sin(xx / 26 + t * 2.4) * 5);
        ctx.lineTo(R, bottom); ctx.closePath();
        ctx.fillStyle = COL.lava; ctx.fill(); ctx.stroke();
        ctx.strokeStyle = COL.lavaLt; ctx.lineWidth = 5; ctx.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          const bx = ((i * 97 + t * 18) % (R - L)) + L, by = top + 24 + (i % 2) * 22;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 14, by - 8, bx + 28, by); ctx.stroke();
        }
      } else if (s.kind === 'spike') {
        const n = Math.max(1, Math.round(s.w / 20)), wv = s.w / n;
        ctx.beginPath();
        for (let i = 0; i < n; i++) { ctx.moveTo(x + i * wv, y + s.h); ctx.lineTo(x + i * wv + wv / 2, y - 2); ctx.lineTo(x + (i + 1) * wv, y + s.h); }
        ctx.fillStyle = COL.spike; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      }
    }

    function linePath(pts) {
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    }

    function drawLine(b) {
      ctx.save();
      ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle - b.angle0);
      if (b.burnt) ctx.globalAlpha = Math.max(0, 1 - (b.burnT || 0) / 0.6);
      linePath(b.pts);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = b.burnt ? '#7a3a1a' : INK; ctx.lineWidth = G.LINE_W; ctx.stroke();
      ctx.restore();
    }

    function drawBox(b) {
      ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
      if (b.burnt) ctx.globalAlpha = Math.max(0, 1 - (b.burnT || 0) / 0.6);
      const w = b.def.w, h = b.def.h;
      rr(-w / 2, -h / 2, w, h, 5); ctx.fillStyle = COL.wood; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 3; ctx.globalAlpha *= .55;
      ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h / 2 + 6); ctx.lineTo(w / 2 - 6, h / 2 - 6); ctx.moveTo(w / 2 - 6, -h / 2 + 6); ctx.lineTo(-w / 2 + 6, h / 2 - 6); ctx.stroke();
      ctx.restore();
    }

    function catFrame(c, t) {
      const A = art.cat;
      if (c.mood === 'hurt') return A.hurt[0];
      if (c.mood === 'scared') return A.scared[Math.floor(t * 20 + c.id) % A.scared.length];
      if (c.mood === 'happy') return A.happy[Math.floor(t * 6) % A.happy.length];
      const blink = ((t + c.id * 1.3) % 3.4) > 3.25;
      return blink ? A.idle[4] : A.idle[Math.floor(t * 2.5) % 4];
    }

    function drawCat(c, t) {
      const img = catFrame(c, t);
      ctx.save();
      ctx.translate(c.position.x, c.position.y); ctx.rotate(c.angle);
      const s = CAT_IMG;
      ctx.drawImage(img, -s * CAT_CX, G.CAT_H / 2 - s * CAT_FOOT, s, s);
      ctx.restore();
    }

    function drawBee(b, t, calm) {
      const fr = calm ? art.beeCalm : art.bee;
      const img = fr[Math.floor(t * 24 + b.wander * 3) & 1];
      const w = 34, h = 25;
      ctx.save(); ctx.translate(b.x, b.y);
      if (b.dir < 0) ctx.scale(-1, 1);   // 蜜蜂圖面向右
      ctx.drawImage(img, -w / 2, -h / 2 - 2, w, h);
      ctx.restore();
    }

    function drawHive(g, t) {
      const hv = g.level.hive, s = 74;
      const wob = g.phase === 'run' && g.spawned < g.beeCount ? Math.sin(t * 40) * 0.06 : 0;
      ctx.save(); ctx.translate(hv.x, hv.y); ctx.rotate(wob);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -s / 2); ctx.lineTo(0, -s / 2 - 400); ctx.stroke();
      ctx.drawImage(art.hive, -s / 2, -s / 2, s, s);
      ctx.restore();
    }

    function addFx(e) {
      if (e.type === 'sting' || e.type === 'spike' || e.type === 'fall' || e.type === 'lava') for (let i = 0; i < 8; i++) fx.push({ kind: 'star', x: e.x, y: e.y, vx: Math.cos(i / 8 * 6.28) * 2.2, vy: Math.sin(i / 8 * 6.28) * 2.2 - 1, life: 0.6 });
      if (e.type === 'burn') for (let i = 0; i < 10; i++) fx.push({ kind: 'smoke', x: e.x + (Math.random() - .5) * 60, y: e.y, vx: (Math.random() - .5) * .6, vy: -1 - Math.random(), life: 0.9 });
      if (e.type === 'win') fx.push({ kind: 'ring', x: G.W / 2, y: G.H / 2, life: 0.8 });
    }

    function drawFx(dt) {
      for (let i = fx.length - 1; i >= 0; i--) {
        const p = fx[i]; p.life -= dt;
        if (p.life <= 0) { fx.splice(i, 1); continue; }
        if (p.kind === 'star') {
          p.x += p.vx; p.y += p.vy; p.vy += 0.08;
          ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = '#ffd94a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.translate(p.x, p.y); ctx.beginPath();
          for (let j = 0; j < 10; j++) { const r = j % 2 ? 3 : 7, a = j / 10 * 6.283 - 1.57; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        } else if (p.kind === 'smoke') {
          p.x += p.vx; p.y += p.vy;
          ctx.globalAlpha = p.life * 0.6; ctx.fillStyle = '#8a7f86';
          ctx.beginPath(); ctx.arc(p.x, p.y, 10 + (0.9 - p.life) * 14, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        }
      }
    }

    // 提示：虛線畫出一種解法
    function drawHint(pts, t) {
      ctx.save();
      ctx.setLineDash([2, 14]); ctx.lineDashOffset = -t * 30;
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(58,44,51,.45)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
      ctx.stroke(); ctx.restore();
    }

    function render(g, dt, t, opts) {
      const o = opts || {};
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(ox, oy); ctx.scale(k, k);
      bg();
      if (!g) return;
      for (const b of g.statics) if (b.def.kind !== 'lava') drawStatic(b.def, t);
      drawHive(g, t);
      if (o.hint && g.phase === 'draw') drawHint(g.level.solution, t);
      for (const b of g.boxes) drawBox(b);
      for (const c of g.cats) drawCat(c, t);
      for (const b of g.lines) drawLine(b);
      if (g.drawing && g.drawing.pts.length > 1) {
        linePath(g.drawing.pts); ctx.lineCap = ctx.lineJoin = 'round';
        ctx.strokeStyle = g.drawing.blocked ? '#e2445f' : INK; ctx.lineWidth = G.LINE_W; ctx.stroke();
      }
      for (const b of g.statics) if (b.def.kind === 'lava') drawStatic(b.def, t);
      for (const b of g.bees) drawBee(b, t, g.phase === 'win');
      drawFx(dt);
    }

    return { render, resize, toWorld, toScreen, addFx, get scale() { return k; } };
  }

  G.createRenderer = createRenderer;
})(window);
