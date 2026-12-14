// 叭叭停車場：畫面（草地＋外圈馬路＋柏油停車格底圖、車子開出去／撞到退回的動畫、叭叭泡泡、管理員阿伯、提示發光）
(function (root) {
  'use strict';
  const P = root.Park = root.Park || {};
  const C = P.COLORS, TAU = P.TAU, W = 360, H = 640;

  P.createRenderer = function (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, bg = null, curS = null;
    let cell = 40, bx = 0, by = 0;
    const v = { anim: {}, fx: [], guard: 'idle', guardT: 0, idleT: 0, winT: -1 };

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2; bg = null;
    }
    function layout(s) {
      cell = Math.min(300 / s.w, 440 / s.h);
      bx = (W - s.w * cell) / 2; by = 96 + (440 - s.h * cell) / 2;
    }
    const toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return { x: (px - r.left - ox) / sc, y: (py - r.top - oy) / sc }; };

    function bakeBg(s) {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = C.grass; g.fillRect(0, 0, cw, ch);
      g.translate(ox, oy); g.scale(sc, sc);
      const L = -ox / sc, R = (cw - ox) / sc, T = -oy / sc, B = (ch - oy) / sc;
      // 草地小點點
      for (let y = Math.floor(T / 18) * 18; y < B; y += 18) for (let x = Math.floor(L / 18) * 18; x < R; x += 18) if (((x * 7 + y * 13) / 18 | 0) % 5 === 0) { g.fillStyle = C.grass2; g.beginPath(); g.ellipse(x + 6, y + 9, 4, 2, 0, 0, TAU); g.fill(); }
      // 外圈馬路
      const rw = 22, x0 = bx - rw, y0 = by - rw, x1 = bx + s.w * cell + rw, y1 = by + s.h * cell + rw;
      g.fillStyle = C.road; g.beginPath(); g.roundRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8, 18); g.fill();
      // 往外的路（四邊各一條延伸到畫面外）
      g.fillRect(L, (y0 + y1) / 2 - 16, R - L, 32); g.fillRect((x0 + x1) / 2 - 16, T, 32, B - T);
      g.setLineDash([10, 9]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(x0 + rw / 2 - 2, y0 + rw / 2 - 2, x1 - x0 - rw + 4, y1 - y0 - rw + 4, 12); g.stroke(); g.setLineDash([]);
      // 柏油停車格
      g.fillStyle = C.asphalt; g.beginPath(); g.roundRect(bx - 4, by - 4, s.w * cell + 8, s.h * cell + 8, 8); g.fill();
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if ((x + y) % 2) { g.fillStyle = C.asphalt2; g.fillRect(bx + x * cell, by + y * cell, cell, cell); }
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4;
      for (let x = 0; x <= s.w; x++) { g.beginPath(); g.moveTo(bx + x * cell, by); g.lineTo(bx + x * cell, by + s.h * cell); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.25)';
      for (let y = 0; y <= s.h; y++) { g.beginPath(); g.moveTo(bx, by + y * cell); g.lineTo(bx + s.w * cell, by + y * cell); g.stroke(); }
      g.strokeStyle = C.line; g.lineWidth = 3; g.beginPath(); g.roundRect(bx - 4, by - 4, s.w * cell + 8, s.h * cell + 8, 8); g.stroke();
      // 崗亭
      g.save(); g.translate(296, 600);
      g.fillStyle = 'rgba(40,40,60,.2)'; g.beginPath(); g.ellipse(4, 4, 34, 8, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff6e6'; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.roundRect(-26, -46, 52, 46, 6); g.fill(); g.stroke();
      g.fillStyle = C.glass; g.beginPath(); g.roundRect(-18, -38, 36, 18, 4); g.fill(); g.stroke();
      g.fillStyle = '#ff6b6b'; g.beginPath(); g.roundRect(-30, -56, 60, 12, 5); g.fill(); g.stroke();
      g.restore();
      // 柵欄桿
      g.fillStyle = '#fff'; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.roundRect(196, 574, 64, 7, 3); g.fill(); g.stroke();
      g.fillStyle = '#ff6b6b'; for (let k = 0; k < 4; k++) g.fillRect(204 + k * 15, 575, 7, 5);
      return c;
    }

    // 車子中心與尺寸
    function carGeom(c) {
      const cx = bx + (c.x + (c.dir % 2 ? c.len / 2 : 0.5)) * cell, cy = by + (c.y + (c.dir % 2 ? 0.5 : c.len / 2)) * cell;
      return { cx, cy, Wd: cell * 0.82, Ln: cell * c.len - cell * 0.16 };
    }
    function hit(s, px, py) {
      ensure(s);
      const p = toWorld(px, py), gx = Math.floor((p.x - bx) / cell), gy = Math.floor((p.y - by) / cell);
      // 先找正好那格，找不到再找最近（手指點在格線上也算）
      let best = null, bd = 0.75;
      for (const c of s.cars) {
        if (c.out) continue;
        for (const [x, y] of P.cells(c)) {
          if (x === gx && y === gy) return c.id;
          const d = Math.hypot((p.x - bx) / cell - (x + 0.5), (p.y - by) / cell - (y + 0.5));
          if (d < bd) { bd = d; best = c.id; }
        }
      }
      return best;
    }

    // 換關時清掉動畫（點車和畫面都會先叫，才不會剛點的動畫被清掉）
    function ensure(s) { if (curS !== s) { curS = s; v.anim = {}; v.fx = []; v.guard = 'idle'; v.idleT = 0; v.winT = -1; layout(s); bg = null; } }
    function onTap(s, r) {
      ensure(s); v.idleT = 0;
      if (!r) return;
      const c = s.cars[r.id];
      if (r.type === 'exit') v.anim[r.id] = { mode: 'exit', t: 0, bye: Math.random() < 0.35 };
      else if (r.type === 'wake') v.anim[r.id] = { mode: 'wake', t: 0 };
      else if (r.type === 'bump') {
        v.anim[r.id] = { mode: 'bump', t: 0, dist: r.dist };
        if (r.who >= 0) v.anim[r.who] = { mode: 'shock', t: 0 };
        else v.fx.push({ kind: 'cone', t: 0, who: r.who, id: r.id });
        v.guard = 'facepalm'; v.guardT = 0;
      }
      void c;
    }
    function bumpOffset(a) {
      // 往前衝到擋路的車前面、碰一下，再慢慢退回
      const go = a.dist + 0.1;
      if (a.t < 0.12) return go * (a.t / 0.12);
      if (a.t < 0.2) return go;
      return go * Math.max(0, 1 - (a.t - 0.2) / 0.3);
    }

    function render(s, dt, time) {
      if (!cw) resize();
      ensure(s);
      if (!bg) bg = bakeBg(s);
      v.idleT += dt; v.guardT += dt;
      if (v.guard === 'facepalm' && v.guardT > 0.9) v.guard = 'idle';
      if (s.result === 'win') { if (v.winT < 0) v.winT = 0; v.winT += dt; v.guard = 'cheer'; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
      // 三角錐
      for (const [x, y] of s.obstacles) {
        const f = v.fx.find(e => e.kind === 'cone' && e.t < 0.4 && conesHit(s, e.id, x, y));
        ctx.save(); ctx.translate(bx + (x + 0.5) * cell, by + (y + 0.5) * cell); if (f) ctx.rotate(Math.sin(f.t * 40) * 0.25 * (1 - f.t / 0.4)); P.drawCone(ctx, cell * 0.8); ctx.restore();
      }
      // 提示：很久沒點，讓一台開得走的車發光、阿伯指一下
      let hintId = -1;
      if (v.idleT > 7 && !s.result) { const id = P.bot(s, 'smart'); if (id != null) { hintId = id; if (v.guard === 'idle') v.guard = 'point'; } }
      else if (v.guard === 'point') v.guard = 'idle';
      // 車：停著的先畫，開走中的後畫（在上面）
      const order = s.cars.slice().sort((a, b) => ((v.anim[a.id] || {}).mode === 'exit') - ((v.anim[b.id] || {}).mode === 'exit'));
      for (const c of order) {
        const a = v.anim[c.id];
        if (a) a.t += dt;
        if (c.out && !(a && a.mode === 'exit')) continue;
        const g = carGeom(c), [dx, dy] = P.DIRS[c.dir];
        let off = 0, mood = c.sleepy ? 'sleepy' : 'idle', shake = 0;
        if (a && a.mode === 'exit') {
          off = (5 * a.t + 18 * a.t * a.t) * cell;
          mood = 'happy';
          if (off > (s.w + s.h + 4) * cell) { delete v.anim[c.id]; continue; }
          if (Math.random() < dt * 20) v.fx.push({ kind: 'puff', t: 0, x: g.cx + dx * off - dx * g.Ln / 2, y: g.cy + dy * off - dy * g.Ln / 2 });
        } else if (a && a.mode === 'bump') {
          off = bumpOffset(a) * cell; mood = a.t < 0.9 ? 'angry' : 'idle';
          if (a.t > 1) delete v.anim[c.id];
        } else if (a && a.mode === 'shock') {
          mood = 'shock'; shake = Math.sin(a.t * 60) * 1.5 * Math.max(0, 1 - a.t / 0.6);
          if (a.t > 0.8) delete v.anim[c.id];
        } else if (a && a.mode === 'wake') {
          mood = a.t < 0.6 ? 'shock' : 'idle'; shake = a.t < 0.3 ? Math.sin(a.t * 50) * 1.5 : 0;
          if (a.t > 0.7) delete v.anim[c.id];
        }
        ctx.save();
        ctx.translate(g.cx + dx * off + shake, g.cy + dy * off);
        if (c.id === hintId) { const k = 0.5 + 0.5 * Math.sin(time * 6); ctx.save(); ctx.rotate(c.dir * Math.PI / 2); ctx.fillStyle = `rgba(255,236,120,${0.5 + k * 0.4})`; ctx.beginPath(); ctx.roundRect(-g.Wd / 2 - 7, -g.Ln / 2 - 7, g.Wd + 14, g.Ln + 14, g.Wd * 0.4); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ctx.restore(); }
        ctx.rotate(c.dir * Math.PI / 2);
        if (a && a.mode === 'bump' && a.t > 0.12 && a.t < 0.22) ctx.scale(1.08, 0.92);
        P.drawCar(ctx, g.Wd, g.Ln, C.cars[c.color], mood, time, { bus: c.len === 3, ph: c.id * 0.7 });
        ctx.restore();
        // 泡泡與 Zz
        const tx = g.cx + dx * off, ty = g.cy + dy * off - g.Ln * (c.dir % 2 ? 0.1 : 0.5) - 6;
        if (c.sleepy && !c.out) { const k = (time * 0.8 + c.id * 0.3) % 1; ctx.globalAlpha = 1 - k; ctx.font = `900 ${12 + k * 6}px -apple-system, sans-serif`; ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.strokeText('Z', tx + 8 + k * 8, ty - k * 14); ctx.fillText('Z', tx + 8 + k * 8, ty - k * 14); ctx.globalAlpha = 1; }
        if (a && a.mode === 'bump' && a.t > 0.12 && a.t < 0.95) P.bubble(ctx, clampX(tx), Math.max(70, ty - 6), '叭叭！', 14, '#ffe08a');
        if (a && a.mode === 'shock' && a.t < 0.7) P.bubble(ctx, clampX(tx), Math.max(70, ty - 6), '！', 15, '#fff');
        if (a && a.mode === 'wake' && a.t < 0.7) P.bubble(ctx, clampX(tx), Math.max(70, ty - 6), '醒了！', 13, '#d8f1ff');
        if (a && a.mode === 'exit' && a.bye && a.t < 0.45) P.bubble(ctx, clampX(tx), Math.max(70, ty - 6), '掰～', 13, '#fff');
      }
      // 排氣煙
      for (const f of v.fx) { f.t += dt; if (f.kind === 'puff') { ctx.globalAlpha = Math.max(0, 0.6 - f.t); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, 3 + f.t * 14, 0, TAU); ctx.fill(); } }
      ctx.globalAlpha = 1; v.fx = v.fx.filter(f => f.t < 0.7);
      // 管理員阿伯
      P.drawGuard(ctx, 254, 628, 0.9, v.guard, time);
      if (v.guard === 'facepalm') P.bubble(ctx, 210, 548, '哎呀～', 13, '#fff');
      if (v.guard === 'point') P.bubble(ctx, 210, 548, '這台可以走！', 13, '#fff6b0');
      if (v.guard === 'cheer') P.bubble(ctx, 210, 548, '清空啦！', 14, '#fff6b0');
      // 彩帶
      if (v.winT >= 0) { for (let i = 0; i < 40; i++) { const k = (v.winT * 0.6 + i * 0.137) % 1, x = (i * 97) % W; ctx.save(); ctx.translate(x + Math.sin(v.winT * 3 + i) * 10, -10 + k * (H + 20)); ctx.rotate(v.winT * 4 + i); ctx.fillStyle = C.cars[i % 8]; ctx.fillRect(-4, -2.5, 8, 5); ctx.restore(); } }
    }
    function conesHit(s, carId, x, y) { const c = s.cars[carId], [dx, dy] = P.DIRS[c.dir]; let [fx, fy] = P.front(c); for (let k = 0; k < 20; k++) { fx += dx; fy += dy; if (fx === x && fy === y) return true; if (fx < 0 || fy < 0 || fx >= s.w || fy >= s.h) return false; } return false; }
    const clampX = x => Math.max(40, Math.min(W - 40, x));

    resize();
    return { render, resize, onTap, hit, busy: id => !!(v.anim[id] && v.anim[id].mode === 'bump'), anyExiting: () => Object.values(v.anim).some(a => a.mode === 'exit'), toScreen: (x, y) => ({ x: ox + x * sc, y: oy + y * sc }), cellCenter: (gx, gy) => ({ x: ox + (bx + (gx + 0.5) * cell) * sc, y: oy + (by + (gy + 0.5) * cell) * sc }) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
