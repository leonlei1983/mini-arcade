// 玩具砲台大進擊：畫面（棋盤底圖、小兵先畫成小圖、門、積木城堡與國王、砲台與小隊長、碰撞小煙、城堡倒塌）
(function (root) {
  'use strict';
  const T = root.Toy = root.Toy || {};
  const C = T.COLORS, TAU = T.TAU, W = T.W, H = T.H, CA = T.CASTLE;

  T.createRenderer = function (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, bg = null, spr = null, curS = null;
    const v = { parts: [], shake: 0, recoil: 0, hitT: 9, hurtT: 9, gateT: 9, winT: -1, chips: [] };

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2; bg = null; spr = null;
    }
    const toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return { x: (px - r.left - ox) / sc, y: (py - r.top - oy) / sc }; };

    // 綠色絨布棋盤＋木框，延伸到整個螢幕
    function bakeBg() {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = C.wood2; g.fillRect(0, 0, cw, ch);
      g.translate(ox, oy); g.scale(sc, sc);
      const L = -ox / sc, R = (cw - ox) / sc, Tt = -oy / sc, B = (ch - oy) / sc;
      for (let y = Math.floor(Tt / 40) * 40; y < B; y += 40) { g.fillStyle = (y / 40) % 2 ? C.wood : '#c4854a'; g.fillRect(L, y, R - L, 40); }
      g.fillStyle = C.felt; g.beginPath(); g.roundRect(10, 8, W - 20, H - 16, 14); g.fill();
      g.strokeStyle = C.woodDark; g.lineWidth = 4; g.stroke();
      for (let y = 8; y < H - 8; y += 40) for (let x = 10; x < W - 10; x += 40) if (((x + y) / 40 | 0) % 2) { g.fillStyle = C.felt2; g.fillRect(x, y, Math.min(40, W - 10 - x), Math.min(40, H - 8 - y)); }
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(10, 8, W - 20, 6);
      // 我方的起跑線
      g.setLineDash([8, 6]); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 540); g.lineTo(W - 16, 540); g.stroke(); g.setLineDash([]);
      return c;
    }
    // 小兵小圖：藍兵兩格、紅兵兩格、紅兵害怕兩格
    function bakeSprites() {
      const k = dpr * sc * 1.15, S = Math.ceil(30 * k);
      const mk = (team, step, mood) => { const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, S / 2, S * 0.82); T.drawSoldier(g, team, step, mood); return c; };
      return { S, k: 1.15, blue: [mk('blue', 0), mk('blue', 1)], red: [mk('red', 0), mk('red', 1)], scared: [mk('red', 0, 'scared'), mk('red', 1, 'scared')] };
    }

    function onEvent(e, s) {
      if (e.type === 'shot') v.recoil = 1;
      else if (e.type === 'hit') { v.hitT = 0; if (Math.random() < 0.35) chip(e.x, CA.bottom - 30); }
      else if (e.type === 'pop') { if (v.parts.length < 120) v.parts.push({ x: e.x, y: e.y, r: 2, life: 0.3, puff: true }); }
      else if (e.type === 'hurt') { v.hurtT = 0; v.shake = 0.25; }
      else if (e.type === 'gate' && (e.op === 'x' || e.op === '+')) v.gateT = 0;
      else if (e.type === 'gateBreak') { const g = s.gates[e.gate]; for (let i = 0; i < 10; i++) chip(g.x + (Math.random() - 0.5) * g.w, g.y - 20, C.gateBad); }
      else if (e.type === 'win') { v.winT = 0; v.shake = 0.5; for (let i = 0; i < 40; i++) chip(CA.x + (Math.random() - 0.5) * CA.w, CA.bottom - Math.random() * 64); }
    }
    function chip(x, y, col) { v.chips.push({ x, y, vx: (Math.random() - 0.5) * 220, vy: -120 - Math.random() * 200, r: Math.random() * 6, vr: (Math.random() - 0.5) * 10, c: col || C.blocks[(Math.random() * 5) | 0], life: 1.4 }); }

    function render(s, dt, time) {
      if (!cw) resize();
      if (curS !== s) { curS = s; v.parts = []; v.chips = []; v.winT = -1; v.hitT = v.hurtT = v.gateT = 9; }
      if (!bg) bg = bakeBg();
      if (!spr) spr = bakeSprites();
      v.recoil = Math.max(0, v.recoil - dt * 8); v.shake = Math.max(0, v.shake - dt); v.hitT += dt; v.hurtT += dt; v.gateT += dt; if (v.winT >= 0) v.winT += dt;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bg, 0, 0);
      const sh = v.shake > 0 ? (Math.random() - 0.5) * 10 * v.shake : 0;
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (ox + sh * sc), dpr * oy);
      // 城堡與國王
      const dmg = 1 - s.hp / s.hpMax, won = s.result === 'win';
      if (!won) {
        ctx.save(); if (v.hitT < 0.08) ctx.translate((Math.random() - 0.5) * 3, 0);
        T.drawCastle(ctx, CA.x, CA.bottom, CA.w, dmg, time); ctx.restore();
        const km = dmg > 0.65 ? 'panic' : (v.hitT < 0.3 && dmg > 0.15 ? 'angry' : 'smug');
        T.drawKing(ctx, CA.x - 6, CA.bottom - 64 - 6, 0.78, km, time);
        if (km === 'angry' && (time % 1.2) < 0.6) word(CA.x + 52, CA.bottom - 118, '可惡！', 14, '#ffd0c8');
        if (km === 'panic' && (time % 1.6) < 0.8) word(CA.x + 52, CA.bottom - 118, '救命啊！', 14, '#ffd0c8');
      } else {
        // 倒塌：剩一點積木堆，國王坐在上面哭
        T.drawCastle(ctx, CA.x, CA.bottom, CA.w, 1.2, time);
        const fall = Math.min(1, v.winT / 0.5);
        T.drawKing(ctx, CA.x - 6, CA.bottom - 70 + fall * 44, 0.78, 'cry', time);
      }
      // 城堡血條
      ctx.fillStyle = 'rgba(43,34,51,.75)'; ctx.beginPath(); ctx.roundRect(CA.x - 70, CA.bottom + 8, 140, 16, 8); ctx.fill();
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.roundRect(CA.x - 68, CA.bottom + 10, Math.max(0, 136 * s.hp / s.hpMax), 12, 6); ctx.fill();
      ctx.font = '900 11px -apple-system, "PingFang TC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(`城堡 ${s.hp}`, CA.x, CA.bottom + 16.5);
      // 門
      for (const g of s.gates) if (!g.gone) T.drawGate(ctx, g.x, g.y, g.w, g.op, g.op === 'x' ? '×' + g.n : g.op === '+' ? '+' + g.n : '−' + g.left, g.flash);
      // 小兵（小圖）
      const S = spr.S / (dpr * sc), half = S / 2, fr = (time * 8) | 0;
      for (const r of s.red) ctx.drawImage((dmg > 0.65 ? spr.scared : spr.red)[(fr + (r.ph * 3 | 0)) & 1], r.x - half, r.y - S * 0.82, S, S);
      for (const b of s.blue) ctx.drawImage(spr.blue[(fr + (b.ph * 3 | 0)) & 1], b.x - half, b.y - S * 0.82, S, S);
      // 碰撞小煙
      for (const p of v.parts) { p.life -= dt; p.r += dt * 40; ctx.globalAlpha = Math.max(0, p.life / 0.3); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y - 8, p.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1; v.parts = v.parts.filter(p => p.life > 0);
      // 積木碎片
      for (const p of v.chips) { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= dt; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.min(1, p.life * 2); T.shape(ctx, c => c.roundRect(-5, -4, 10, 8, 2), p.c, 1.2); ctx.restore(); }
      v.chips = v.chips.filter(p => p.life > 0 && p.y < H + 30);
      // 砲台與小隊長
      const c = s.cannon;
      T.drawCannon(ctx, c.x, T.CANNON_Y + 30, v.recoil);
      let cm = 'idle';
      if (s.result === 'lose') cm = 'cry'; else if (won) cm = 'cheer'; else if (v.hurtT < 0.6) cm = 'ouch'; else if (s.red.some(r => r.y > 440)) cm = 'worry'; else if (v.gateT < 0.5) cm = 'happy'; else if (c.firing && s.ammo > 0) cm = 'go';
      T.drawCaptain(ctx, c.x + 30, T.CANNON_Y + 30, 0.95, cm, time);
      if (cm === 'go' && (time % 1.4) < 0.5) word(c.x + 30, T.CANNON_Y - 22, '衝啊！', 13, '#d8ecff');
      // 彈藥與心
      ctx.textAlign = 'left'; ctx.font = '900 14px -apple-system, "PingFang TC", sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.strokeText(`小兵 ${s.ammo}`, Math.max(14, c.x - 92), T.CANNON_Y + 22); ctx.fillStyle = s.ammo < s.def.ammo * 0.15 ? '#ffb0a8' : '#fff'; ctx.fillText(`小兵 ${s.ammo}`, Math.max(14, c.x - 92), T.CANNON_Y + 22);
      for (let i = 0; i < 3; i++) heart(W - 26 - i * 22, 572 - 0, i < c.hp);
    }
    function heart(x, y, on) {
      ctx.save(); ctx.translate(x, y);
      T.shape(ctx, c => { c.moveTo(0, 6); c.bezierCurveTo(-12, -2, -6, -12, 0, -5); c.bezierCurveTo(6, -12, 12, -2, 0, 6); }, on ? '#ff5a6e' : 'rgba(43,34,51,.4)', 1.8);
      ctx.restore();
    }
    function word(x, y, text, size, fill) {
      ctx.font = `900 ${size}px -apple-system, "PingFang TC", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.3; ctx.strokeStyle = C.ink; ctx.strokeText(text, x, y); ctx.fillStyle = fill || '#fff'; ctx.fillText(text, x, y);
    }

    resize();
    return { render, resize, onEvent, toWorld, toScreen: (x, y) => ({ x: ox + x * sc, y: oy + y * sc }) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
