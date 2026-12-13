// 白血球出動：特效系統（打擊感／爽感，業界叫 game feel、juice）
// 一個檔管全部特效：粒子池、發光（加色混合）、畫面震動、打擊停頓、閃白、傷害數字、衝擊波圈、斬擊弧、閃電
// 全部用 Canvas 2D；數量有上限（粒子 700、數字 60），幾百隻細菌同時爆也不會卡
(function (root) {
  'use strict';
  const C = root.Cell = root.Cell || {};

  function createFx() {
    const parts = [], nums = [], rings = [], arcs = [], bolts = [];
    let shakeAmt = 0, stopT = 0, flashA = 0, flashC = '#fff', vignA = 0;
    const glowCache = new Map();

    // 預先烘一張「中心亮、外面透明」的光暈圖，每種顏色一張；畫時用加色混合（lighter）＝發光感
    function glow(color) {
      // 三碼色（#fff）要展開成六碼才能接透明度（#ffffffaa）；之前 #fff＋aa 變成無效色 #fffaa，
      // 每格畫面丟錯、整片畫不出來（使用者 12-13 Pixel 截圖紅字抓到）
      if (/^#[0-9a-f]{3}$/i.test(color)) color = '#' + color.slice(1).split('').map(h => h + h).join('');
      let c = glowCache.get(color);
      if (c) return c;
      c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, color); gr.addColorStop(0.35, color + 'aa'); gr.addColorStop(1, color + '00');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      glowCache.set(color, c); return c;
    }

    // 粒子：dot 小圓點、glow 發光點、star 星星；g＝重力，drag＝阻力
    function burst(x, y, n, colors, o) {
      o = o || {};
      for (let i = 0; i < n; i++) {
        if (parts.length >= 700) parts.shift();
        const a = Math.random() * Math.PI * 2, sp = (o.speed || 160) * (0.4 + Math.random() * 0.8);
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), life: 0, max: (o.life || 0.45) * (0.6 + Math.random() * 0.6),
          size: (o.size || 4) * (0.6 + Math.random() * 0.8), color: colors[i % colors.length], kind: o.kind || 'dot', g: o.g || 0, drag: o.drag || 3 });
      }
    }
    function number(x, y, n, big) {
      if (nums.length >= 60) nums.shift();
      nums.push({ x: x + (Math.random() - 0.5) * 14, y, n, big, life: 0 });
    }
    function ring(x, y, r0, r1, color, life, w, add) { rings.push({ x, y, r0, r1, color, life: 0, max: life, w, add }); }
    function slash(x, y, a, arc, r, spin) { arcs.push({ x, y, a, arc, r, life: 0, max: spin ? 0.12 : 0.2 }); }
    function bolt(pts, red) {
      // 把直線打成鋸齒（閃電感）
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], segs = 5;
        for (let s = 1; s <= segs; s++) { const t = s / segs, j = s === segs ? 0 : 12; out.push([x0 + (x1 - x0) * t + (Math.random() - 0.5) * j, y0 + (y1 - y0) * t + (Math.random() - 0.5) * j]); }
      }
      bolts.push({ pts: out, life: 0, max: 0.16, red });
    }
    const shake = a => { shakeAmt = Math.min(18, Math.max(shakeAmt, a)); };
    const hitstop = t => { stopT = Math.max(stopT, t); };
    const flash = (c, a) => { flashC = c; flashA = Math.min(0.55, Math.max(flashA, a)); };   // 上限 0.55，不會整片白

    // 遊戲事件 → 特效
    const GERM_COLORS = { germ_cocci: ['#7ed957', '#c8f59a'], germ_bacillus: ['#a77bff', '#dcc8ff'], germ_virus: ['#ff9a3c', '#ffd29a'], germ_mold: ['#3fc7a8', '#b6f0e1'], boss_captain: ['#8b6cff', '#ffd94a'], boss_virus: ['#ff7a2f', '#ffd94a'] };
    function onEvent(e, hero) {
      switch (e.type) {
        case 'pop': {
          const cs = GERM_COLORS[e.sprite] || ['#fff'];
          if (e.big) { burst(e.x, e.y, 26, cs.concat(['#fff']), { speed: 300, size: 6, life: 0.7 }); burst(e.x, e.y, 6, ['#fff6b0'], { kind: 'star', speed: 200, size: 9, life: 0.6 }); ring(e.x, e.y, 10, 90, '#ffffff', 0.35, 6, true); shake(6); hitstop(0.05); }
          else burst(e.x, e.y, 5, cs, { speed: 150, size: 4, life: 0.35 });
          break;
        }
        case 'hit': number(e.x, e.y, e.n, e.big); break;
        case 'fever': ring(e.x, e.y, 20, e.r, '#ff8a3d', 0.4, 14, true); ring(e.x, e.y, 10, e.r * 0.8, '#ffd28a', 0.3, 6, true); break;
        case 'sweep': slash(e.x, e.y, e.a, e.arc, e.r, e.spin); break;
        case 'zap': bolt(e.pts, e.red); { const p = e.pts[e.pts.length - 1]; burst(p[0], p[1], 6, e.red ? ['#ff8a8a', '#fff'] : ['#fff59a', '#ffffff'], { kind: 'glow', speed: 140, size: 10, life: 0.25 }); } break;
        case 'shock': ring(e.x, e.y, 20, e.r, '#ffffff', 0.5, 18, true); ring(e.x, e.y, 10, e.r * 0.7, '#9fe8ff', 0.45, 10, true); flash('#ffffff', 0.7); shake(14); hitstop(0.12); break;
        case 'evolveHero': burst(hero.x, hero.y - 30, 60, ['#ffd94a', '#fff6b0', '#ffffff', '#9fe8ff'], { kind: 'star', speed: 380, size: 9, life: 1 }); break;
        case 'evolveWeapon': case 'chest': burst(hero.x, hero.y - 30, 40, ['#ffd94a', '#fff6b0', '#3fbf7f'], { kind: 'star', speed: 300, size: 8, life: 0.9 }); flash('#fff6b0', 0.35); break;
        case 'level': ring(hero.x, hero.y - 20, 10, 110, '#5cc0ff', 0.5, 8, true); burst(hero.x, hero.y - 20, 16, ['#5cc0ff', '#ffffff'], { kind: 'glow', speed: 220, size: 12, life: 0.5 }); break;
        case 'hurt': flash('#ff2d55', 0.25); vignA = 0.6; shake(4); break;
        case 'shield': ring(hero.x, hero.y - 20, 30, 50, '#d9c6ff', 0.3, 8, true); break;
        case 'boss': shake(10); flash('#ff4d4d', 0.2); break;
        case 'pal': burst(e.x, e.y - 20, 10, e.id === 'rbc' ? ['#ff6b8f', '#ffd0dc'] : ['#d9c6ff', '#fff'], { kind: 'glow', speed: 90, size: 10, life: 0.6, up: 40 }); break;
        case 'heal': burst(hero.x, hero.y - 30, 8, ['#7dff9a', '#ffffff'], { kind: 'glow', speed: 60, size: 10, life: 0.7, up: 60 }); break;
        case 'magnet': ring(hero.x, hero.y, 900, 30, '#5cc0ff', 0.5, 8, true); break;
      }
    }

    function update(dt) {
      for (const p of parts) { p.life += dt; p.vy += p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (const n of nums) n.life += dt;
      for (const r of rings) r.life += dt;
      for (const a of arcs) a.life += dt;
      for (const b of bolts) b.life += dt;
      filt(parts, p => p.life < p.max); filt(nums, n => n.life < 0.7); filt(rings, r => r.life < r.max); filt(arcs, a => a.life < a.max); filt(bolts, b => b.life < b.max);
      shakeAmt *= Math.exp(-10 * dt); if (shakeAmt < 0.2) shakeAmt = 0;
      flashA = Math.max(0, flashA - dt * 2.5); vignA = Math.max(0, vignA - dt * 2);
    }
    function filt(a, keep) { let j = 0; for (let i = 0; i < a.length; i++) if (keep(a[i])) a[j++] = a[i]; a.length = j; }

    // 世界座標裡的特效（呼叫前 ctx 已經套好鏡頭）
    function drawWorld(ctx) {
      // 斬擊弧：白→青的新月形，快速淡出
      for (const a of arcs) {
        const t = a.life / a.max, r = a.r * (0.75 + 0.25 * t);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - t;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 26 * (1 - t * 0.5);
        ctx.beginPath(); ctx.arc(a.x, a.y, r * 0.82, a.a - a.arc / 2, a.a + a.arc / 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10 * (1 - t * 0.5);
        ctx.beginPath(); ctx.arc(a.x, a.y, r * 0.86, a.a - a.arc / 2 * 0.9, a.a + a.arc / 2 * 0.9); ctx.stroke();
        ctx.restore();
      }
      for (const r of rings) {
        const t = r.life / r.max, rr = r.r0 + (r.r1 - r.r0) * (1 - (1 - t) * (1 - t));
        ctx.save(); if (r.add) ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - t; ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - t * 0.6);
        ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(1, rr), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      for (const b of bolts) {
        const t = b.life / b.max;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - t; ctx.lineJoin = 'round';
        for (const [w, c] of [[12, b.red ? '#ff5d5d' : '#ffe14d'], [4, '#ffffff']]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
          b.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      for (const p of parts) {
        const t = p.life / p.max, s = p.size * (1 - t * 0.6);
        if (p.kind === 'glow') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - t; ctx.drawImage(glow(p.color), p.x - s * 2, p.y - s * 2, s * 4, s * 4); continue; }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 - t * t; ctx.fillStyle = p.color;
        if (p.kind === 'star') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 6); star(ctx, s); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.restore();
      // 傷害數字：跳出來放大再縮小、往上飄
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      for (const n of nums) {
        const t = n.life / 0.7, pop = t < 0.15 ? 0.6 + t / 0.15 * 0.7 : 1.3 - Math.min(0.3, (t - 0.15) * 1.2);
        const size = (n.big ? 22 : 15) * pop;
        ctx.globalAlpha = t > 0.6 ? (1 - t) / 0.4 : 1;
        ctx.font = `900 ${size}px -apple-system, "PingFang TC", sans-serif`;
        const y = n.y - t * 30;
        ctx.lineWidth = 4; ctx.strokeStyle = '#3a2c33'; ctx.strokeText(n.n, n.x, y);
        ctx.fillStyle = n.big ? '#ffd94a' : '#ffffff'; ctx.fillText(n.n, n.x, y);
      }
      ctx.restore();
    }
    function star(ctx, r) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.42 : r, a = i / 8 * Math.PI * 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    }
    // 螢幕座標的特效：閃白、受傷時四周紅暈
    function drawScreen(ctx, W, H) {
      if (flashA > 0) { ctx.globalAlpha = flashA; ctx.fillStyle = flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (vignA > 0) {
        const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
        gr.addColorStop(0, 'rgba(255,45,85,0)'); gr.addColorStop(1, `rgba(255,45,85,${vignA * 0.55})`);
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }
    }
    function shakeOffset() { return shakeAmt ? [(Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt] : [0, 0]; }
    function takeStop(dt) { if (stopT > 0) { stopT -= dt; return true; } return false; }

    return { onEvent, update, drawWorld, drawScreen, shakeOffset, takeStop, burst, glow, counts: () => ({ parts: parts.length, nums: nums.length }) };
  }
  C.createFx = createFx;
})(window);
