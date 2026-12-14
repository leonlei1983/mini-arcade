// 粉筆放學路：畫面（黑板底圖、家、圍牆、水坑、粉筆路線、車和小狗、小朋友表情、泡泡字）
(function (root) {
  'use strict';
  const R = root.Route = root.Route || {};
  const C = R.COLORS, TAU = R.TAU, W = R.W, H = R.H;

  R.createRenderer = function (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, bg = null, curS = null;
    const v = { homeT: {}, failT: -1, blockT: 9, blockP: null, winT: -1, pop: [] };

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2; bg = null;
    }
    const toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return { x: (px - r.left - ox) / sc, y: (py - r.top - oy) / sc }; };
    const toScreen = (x, y) => ({ x: ox + x * sc, y: oy + y * sc });

    // 黑板、木框、粉筆灰、粉筆槽，加上這關不會動的東西（家、牆、水坑）
    function bakeBg(s) {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = C.frame2; g.fillRect(0, 0, cw, ch);
      g.translate(ox, oy); g.scale(sc, sc);
      const L = -ox / sc, Rr = (cw - ox) / sc, T = -oy / sc, B = (ch - oy) / sc;
      for (let y = Math.floor(T / 14) * 14; y < B; y += 14) { g.fillStyle = (y / 14) % 2 ? C.frame : '#b07a46'; g.fillRect(L, y, Rr - L, 14); }
      g.fillStyle = C.board; g.beginPath(); g.roundRect(6, 76, W - 12, H - 76 - 6, 10); g.fill();
      // 擦過的粉筆灰
      for (let i = 0; i < 26; i++) { const x = 20 + ((i * 137) % 320), y = 90 + ((i * 251) % 500); g.globalAlpha = 0.05; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 40 + (i % 5) * 8, 10 + (i % 3) * 4, (i % 7) * 0.4, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      g.strokeStyle = C.frame2; g.lineWidth = 4; g.beginPath(); g.roundRect(6, 76, W - 12, H - 76 - 6, 10); g.stroke();
      // 粉筆槽（上方）：粉筆和板擦
      g.fillStyle = C.frame2; g.fillRect(L, 62, Rr - L, 14);
      const sticks = ['#f3f1e7', '#ff9ec7', '#8fd0ff', '#ffe27a', '#9fe59a'];
      sticks.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.roundRect(150 + i * 26, 64, 20, 6, 3); g.fill(); });
      g.fillStyle = '#5b6b8a'; g.beginPath(); g.roundRect(290, 60, 40, 12, 3); g.fill(); g.fillStyle = '#d9d3c0'; g.fillRect(290, 68, 40, 4);
      // 這關的東西
      s.walls.forEach((w, i) => R.drawWall(g, w, i + 1));
      s.puddles.forEach((p, i) => R.drawPuddle(g, p, i + 7));
      return c;
    }

    function ensure(s) { if (curS !== s) { curS = s; v.homeT = {}; v.failT = -1; v.winT = -1; v.pop = []; bg = null; } }
    function onEvent(s, e) {
      ensure(s);
      if (e.type === 'home') { v.homeT[e.kid] = 0; v.pop.push({ x: s.doors[e.kid].x, y: s.doors[e.kid].y - 58, text: '到家了！', t: 0, col: C.kid[s.kids[e.kid].color] }); }
      else if (e.type === 'fail') {
        v.failT = 0;
        const k = s.kids[e.kids[0]], txt = { bump: '咚！', splash: '噗通！', car: '叭——！', dog: '汪汪！' }[e.kind];
        let x = k.x, y = k.y - 84;
        if (e.kind === 'bump') { const k2 = s.kids[e.kids[1]]; x = (k.x + k2.x) / 2; y = (k.y + k2.y) / 2 - 84; }
        v.pop.push({ x, y, text: txt, t: 0, col: '#ffe27a', big: true });
      } else if (e.type === 'win') v.winT = 0;
    }
    function blocked(p) { v.blockT = 0; v.blockP = p; }
    function reset() { v.failT = -1; v.homeT = {}; v.pop = []; }

    function pathLine(pts, from, col, w, dash) {
      if (!pts || pts.length < 2) return;
      ctx.save(); ctx.setLineDash(dash || []); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [k, a, lw] of [[0, 0.95, w], [1, 0.3, w * 0.55]]) {
        ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
        // 已經走過的部分不畫：從走到的那一點（兩點之間內插）開始畫
        let started = false, acc = 0;
        for (let j = 0; j < pts.length; j++) {
          const seg = j ? Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y) : 0;
          acc += seg;
          if (acc < from) continue;
          if (!started && j && from > 0) { const u = 1 - (acc - from) / (seg || 1); ctx.moveTo(pts[j - 1].x + (pts[j].x - pts[j - 1].x) * u + k * 1.2, pts[j - 1].y + (pts[j].y - pts[j - 1].y) * u + k * 0.8); started = true; }
          const x = pts[j].x + k * 1.2, y = pts[j].y + k * 0.8;
          started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true;
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    function bubble(x, y, text, size, fill) {
      ctx.font = `900 ${size}px -apple-system, "PingFang TC", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(text).width + size, h = size * 1.6;
      ctx.fillStyle = C.board; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
      R.chalkStroke(ctx, (g, p) => g.roundRect(x - w / 2 + p, y - h / 2, w, h, h / 2), fill || C.chalk, 2, 1);
      ctx.fillStyle = fill || C.chalk; ctx.fillText(text, x, y + 1);
    }

    function render(s, dt, time, drawing) {
      if (!cw) resize();
      ensure(s);
      if (!bg) bg = bakeBg(s);
      if (v.failT >= 0) v.failT += dt; if (v.winT >= 0) v.winT += dt; v.blockT += dt;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
      // 家
      s.doors.forEach((d, i) => {
        const ht = v.homeT[i], open = ht == null ? 0 : ht < 0.5 ? Math.min(1, ht * 5) : Math.max(0, 1 - (ht - 0.5) * 4);
        ctx.save(); ctx.translate(d.x, d.y); ctx.scale(1.25, 1.25); R.drawHouse(ctx, d.color, i + 2, open); ctx.restore();
        if (s.kids[i].home && v.winT >= 0) { const k = (time * 1.2 + i * 0.3) % 1; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ff9ec7'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', d.x + 18, d.y - 40 - k * 20); ctx.globalAlpha = 1; }
      });
      // 路線
      const walked = s.phase === 'draw' ? 0 : s.t * R.SPEED;
      for (const k of s.kids) if (k.path && !(drawing && drawing.i === k.i)) pathLine(k.path, walked, C.kid[k.color], 4, s.phase === 'draw' ? [] : [2, 9]);
      if (drawing) pathLine(drawing.pts, 0, C.kid[s.kids[drawing.i].color], 5);
      // 車與小狗（畫線時停在起點，畫出來回的路線和方向）
      for (const m of s.movers) {
        const back = !!m.back, dir = (m.bx - m.ax) * (back ? -1 : 1) >= 0 ? 1 : -1;
        if (s.phase === 'draw') {
          ctx.save(); ctx.setLineDash([3, 8]); ctx.globalAlpha = 0.45; ctx.strokeStyle = C.chalk; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.max(R.LEFT, Math.min(R.RIGHT, m.ax)), m.ay); ctx.lineTo(Math.max(R.LEFT, Math.min(R.RIGHT, m.bx)), m.by); ctx.stroke(); ctx.restore();
          const ax = m.x + dir * (m.kind === 'car' ? 40 : 26);
          R.chalkStroke(ctx, g => { g.moveTo(ax - dir * 8, m.y - 6); g.lineTo(ax, m.y); g.lineTo(ax - dir * 8, m.y + 6); }, '#ffe27a', 2.4, 2);
        }
        ctx.save(); ctx.translate(m.x, m.y);
        if (m.kind === 'car') R.drawCar(ctx, m.w, m.h, dir, s.phase === 'walk' ? time : 0);
        else R.drawDog(ctx, dir, s.phase === 'walk' ? time : 0, s.result === 'lose' && s.kids.some(k => k.hit === 'dog'));
        ctx.restore();
      }
      // 小朋友
      for (const k of s.kids) {
        const ht = v.homeT[k.i];
        if (k.home && ht != null && ht > 0.45) continue;
        if (ht != null) v.homeT[k.i] += 0;
        let mood = 'idle';
        if (s.phase === 'walk') mood = 'walk';
        if (s.phase === 'walk' && danger(s, k)) mood = 'scared';
        if (k.home) mood = 'home';
        if (s.result === 'lose') mood = k.hit === 'bump' ? 'dizzy' : k.hit === 'splash' ? 'wet' : k.hit === 'car' ? 'jump' : k.hit === 'dog' ? 'run' : k.home ? 'home' : 'scared';
        if (s.phase === 'draw' && !k.path && !(drawing && drawing.i === k.i)) mood = 'idle';
        ctx.save(); ctx.translate(k.x, k.y + 8);
        if (k.home && ht != null) { const u = Math.min(1, ht / 0.45); ctx.globalAlpha = 1 - u * 0.8; ctx.scale(1 - u * 0.4, 1 - u * 0.4); }
        // 選取光圈：還沒畫線的小朋友一閃一閃，提醒從這裡畫
        if (s.phase === 'draw' && !k.path && !(drawing && drawing.i === k.i)) { const p = 0.5 + 0.5 * Math.sin(time * 5 + k.i); ctx.globalAlpha = 0.25 + p * 0.35; ctx.strokeStyle = C.kid[k.color]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -22, 28 + p * 3, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
        ctx.scale(1.25, 1.25); R.drawKid(ctx, k.color, mood, time, k.i * 1.7 + 0.3);
        ctx.restore();
      }
      for (const i in v.homeT) v.homeT[i] += dt;
      // 泡泡字
      for (const p of v.pop) { p.t += dt; if (p.t < 1.4) { const pop = p.t < 0.15 ? p.t / 0.15 : 1; ctx.save(); ctx.translate(Math.max(50, Math.min(W - 50, p.x)), Math.max(104, p.y) - p.t * 6); ctx.scale(pop, pop); bubble(0, 0, p.text, p.big ? 18 : 13, p.col); ctx.restore(); } }
      v.pop = v.pop.filter(p => p.t < 1.4);
      if (drawing && drawing.hintDoor) { const d = s.doors[drawing.i]; const k = 0.5 + 0.5 * Math.sin(time * 8); ctx.globalAlpha = 0.4 + k * 0.5; R.chalkStroke(ctx, g => g.arc(d.x, d.y + 4, 24 + k * 4, 0, TAU), C.kid[d.color], 3, 1); ctx.globalAlpha = 1; }
      // 穿牆的叉叉
      if (v.blockT < 0.35 && v.blockP) { const p = v.blockP; R.chalkStroke(ctx, g => { g.moveTo(p.x - 8, p.y - 8); g.lineTo(p.x + 8, p.y + 8); g.moveTo(p.x + 8, p.y - 8); g.lineTo(p.x - 8, p.y + 8); }, '#ff8a6b', 3.5, 1); }
      // 過關彩色粉筆星星
      if (v.winT >= 0) for (let i = 0; i < 18; i++) { const k = (v.winT * 0.5 + i * 0.13) % 1; R.star(ctx, 20 + (i * 53) % 320, 100 + k * 480, 4 + (i % 3), Object.values(C.kid)[i % 4]); }
    }
    function danger(s, k) {
      for (const o of s.kids) if (o !== k && !o.home && Math.hypot(o.x - k.x, o.y - k.y) < 42) return true;
      for (const m of s.movers) if (Math.hypot(m.x - k.x, m.y - k.y) < 55) return true;
      for (const p of s.puddles) if (Math.hypot(p.x - k.x, p.y - k.y) < p.r + 18) return true;
      return false;
    }

    resize();
    return { render, resize, onEvent, blocked, reset, toWorld, toScreen };
  };
})(typeof window !== 'undefined' ? window : globalThis);
