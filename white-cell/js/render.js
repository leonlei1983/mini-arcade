// 白血球出動：畫面（Canvas 2D）。小白永遠在畫面中間、地圖無限延伸。
(function (root) {
  'use strict';
  const C = root.Cell = root.Cell || {};
  const VIEW = 560;   // 畫面短邊看到的世界寬度（px）

  function createRenderer(canvas, art, theme, fx) {
    const ctx = canvas.getContext('2d');
    const COL = theme.colors || {};
    let W = 0, H = 0, dpr = 1, k = 1;
    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      k = Math.min(W, H) / VIEW * (Math.max(W, H) / Math.min(W, H) > 1.9 ? 1.05 : 1);
    }
    resize();
    const viewR = () => Math.hypot(W / k, H / k) / 2;

    // 畫一張 sprite：x,y 是貼地點；s 縮放；flip 左右翻；rot 旋轉；img 換成別的圖（閃白剪影）
    function spr(key, f, x, y, s, flip, rot, alt) {
      const a = art[key]; if (!a) return;
      const list = alt || a.frames, img = list[((f % list.length) + list.length) % list.length];   // f 可能是負的（往左走太遠時）
      const w = a.w * (s || 1), h = a.h * (s || 1);
      if (!flip && !rot) { ctx.drawImage(img, x - w * a.ax, y - h * a.ay, w, h); return; }
      ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -w * a.ax, -h * a.ay, w, h); ctx.restore();
    }
    const frameOf = (key, t) => { const a = art[key]; return a && a.fps ? Math.floor(t * a.fps) : 0; };

    // 地面：底色＋固定的點點花紋＋隨機（但固定）散布的紅血球、血小板、小氣泡
    function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
    function ground(cx, cy, vw, vh, t) {
      ctx.fillStyle = COL.ground || '#fbe2dc'; ctx.fillRect(cx - vw / 2 - 10, cy - vh / 2 - 10, vw + 20, vh + 20);
      const G = 48, x0 = Math.floor((cx - vw / 2) / G) - 1, x1 = Math.floor((cx + vw / 2) / G) + 1, y0 = Math.floor((cy - vh / 2) / G) - 1, y1 = Math.floor((cy + vh / 2) / G) + 1;
      ctx.fillStyle = COL.groundDot || '#f4cdc6';
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
        const r = hash(i, j); const ox = (r * 997 % 1) * 30, oy = (r * 7919 % 1) * 30;
        ctx.beginPath(); ctx.arc(i * G + ox, j * G + oy, 3 + r * 4, 0, 7); ctx.fill();
      }
      const D = 220, a0 = Math.floor((cx - vw / 2) / D) - 1, a1 = Math.floor((cx + vw / 2) / D) + 1, b0 = Math.floor((cy - vh / 2) / D) - 1, b1 = Math.floor((cy + vh / 2) / D) + 1;
      ctx.globalAlpha = 0.55;
      for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) {
        for (let n = 0; n < 2; n++) {
          const r = hash(i * 3 + n, j * 7 - n), x = i * D + r * D, y = j * D + hash(i - n, j + 11) * D;
          const key = r < 0.45 ? 'deco_rbc' : r < 0.75 ? 'deco_platelet' : 'deco_bubble';
          spr(key, 0, x + Math.sin(t * 0.5 + r * 9) * 6, y + Math.cos(t * 0.4 + r * 5) * 6, key === 'deco_rbc' ? 1 + r * 0.4 : 1.2, false, key === 'deco_rbc' ? r * 3 + t * 0.1 : 0);
        }
      }
      ctx.globalAlpha = 1;
    }

    function render(g, dt, t, ui) {
      g.viewR = viewR();
      fx.update(dt);
      const h = g.hero, vw = W / k, vh = H / k;
      const [sx, sy] = fx.shakeOffset();
      const cx = h.x + sx, cy = h.y - 20 + sy;
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - cx * k), dpr * (H / 2 - cy * k));
      ground(cx, cy, vw, vh, t);

      // 能量、道具
      for (const m of g.gems) spr(m.big ? 'gem_big' : 'gem_small', 0, m.x, m.y + Math.sin(t * 4 + m.x) * 2, 1);
      for (const it of g.items) {
        const key = it.kind === 'chest' ? 'chest' : it.kind === 'pill' ? 'pill_heal' : it.kind;
        if (it.kind === 'chest') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3; ctx.drawImage(fx.glow('#ffd94a'), it.x - 50, it.y - 66, 100, 100); ctx.restore(); }
        spr(key, 0, it.x, it.y + (it.kind === 'chest' ? Math.abs(Math.sin(t * 5)) * -6 : 0), it.kind === 'chest' ? 1.3 : 1);
      }

      // 會動的東西按 y 排序
      const list = [];
      const L = h.x - vw / 2 - 120, R = h.x + vw / 2 + 120, T = h.y - vh / 2 - 160, B = h.y + vh / 2 + 120;
      for (const e of g.enemies) if (e.x > L && e.x < R && e.y > T && e.y < B) list.push(e);
      list.push(h);
      for (const b of g.buddies) list.push(b);
      for (const p of g.pals) list.push(p);
      list.sort((a, b) => a.y - b.y);
      const stage = C.DATA.STAGES[g.stage];
      for (const o of list) {
        if (o === h) { drawHero(g, t, stage); continue; }
        if (o.tgt !== undefined) { spr('buddy_macrophage', frameOf('buddy_macrophage', t + o.x * 0.01), o.x, o.y, 1, o.face < 0); continue; }
        if (o.bob !== undefined) { const d = C.DATA.PALS[o.id]; spr(d.sprite, frameOf(d.sprite, t), o.x, o.y - 6 + Math.sin(o.bob * 3) * 4, 1); continue; }
        drawEnemy(o, t);
      }
      // 酵素泡泡
      const bw = g.weapons.bubble;
      if (bw && bw.pos) for (const [x, y] of bw.pos) spr(bw.big ? 'proj_bubble2' : 'proj_bubble', 0, x, y, (bw.br * 2) / (bw.big ? 56 : 30));
      // 投射物
      for (const s of g.shots) spr(s.sprite, 0, s.x, s.y, 1.2, false, s.ang);
      for (const s of g.eshots) { ctx.fillStyle = '#ff5d3c'; ctx.strokeStyle = '#3a2c33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, 8, 0, 7); ctx.fill(); ctx.stroke(); }
      fx.drawWorld(ctx);

      // ---------- 螢幕座標 ----------
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.drawScreen(ctx, W, H);
      // 畫面外的寶箱／王：邊緣箭頭
      for (const it of g.items) if (it.kind === 'chest') edgeArrow(it.x, it.y, '#ffd94a', '寶箱', cx, cy);
      if (g.boss && g.boss.hp > 0) edgeArrow(g.boss.x, g.boss.y, '#ff5d5d', '', cx, cy);
      // 搖桿（畫在下方中間；按任何地方都能控制）
      const js = ui && ui.joy;
      if (js && js.active) {
        const bx = W / 2, by = H - Math.max(18, safeBottom()) - 72;
        ctx.globalAlpha = 0.45; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3a2c33'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(bx, by, 52, 0, 7); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(bx + (js.kx || 0) * 52, by + (js.ky || 0) * 52, 24, 0, 7); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    function drawHero(g, t, stage) {
      const h = g.hero, p = stage.sprite;
      const hurtNow = h.iT > 0.2;
      const key = hurtNow ? 'hero_hurt' : p + (h.moving ? '_walk' : '_idle');
      const s = hurtNow ? art[p + '_idle'].w / art.hero_hurt.w : 1;
      // 影子＋發光（超級小白）
      ctx.fillStyle = 'rgba(58,44,51,.18)'; ctx.beginPath(); ctx.ellipse(h.x, h.y, stage.r * 1.1, stage.r * 0.4, 0, 0, 7); ctx.fill();
      if (g.stage >= 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + Math.sin(t * 4) * 0.1; ctx.drawImage(fx.glow('#ffd94a'), h.x - 70, h.y - 110, 140, 140); ctx.restore(); }
      if (h.buffT > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; ctx.drawImage(fx.glow('#ff6b8f'), h.x - 50, h.y - 80, 100, 100); ctx.restore(); }
      if (h.iT > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.5;
      spr(key, frameOf(key, t), h.x, h.y, s, h.face < 0);
      ctx.globalAlpha = 1;
      if (h.shield > 0) { ctx.strokeStyle = 'rgba(217,198,255,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.x, h.y - stage.r, stage.r + 14, 0, 7); ctx.stroke(); }
      // 腳下血條
      const bw = 46, frac = Math.max(0, h.hp / h.maxHp);
      ctx.fillStyle = 'rgba(58,44,51,.7)'; ctx.fillRect(h.x - bw / 2 - 2, h.y + 8, bw + 4, 8);
      ctx.fillStyle = frac > 0.35 ? (COL.hp || '#ff5f7e') : '#ff2d55'; ctx.fillRect(h.x - bw / 2, h.y + 10, bw * frac, 4);
    }

    function drawEnemy(e, t) {
      const f = frameOf(e.sprite, t + e.id * 0.37);
      const a = art[e.sprite]; if (!a) return;
      const flip = false;
      // 精英：金色光暈外框＋頭上小角
      if (e.elite) { ctx.save(); ctx.globalAlpha = 0.75 + Math.sin(t * 8) * 0.2; spr(e.sprite, f, e.x, e.y + 2, e.sc * 1.14, flip, 0, a.gold); ctx.restore(); }
      if (e.tier !== 'minion') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25; ctx.drawImage(fx.glow('#ff4d4d'), e.x - e.r * 2, e.y - e.r * 3, e.r * 4, e.r * 4); ctx.restore(); }
      // 被打中：壓扁一下＋閃白
      const sq = e.hitT > 0 ? 1 + e.hitT * 1.2 : 1;
      if (e.hitT > 0) {
        ctx.save(); ctx.translate(e.x, e.y); ctx.scale(sq, 2 - sq); ctx.translate(-e.x, -e.y);
        spr(e.sprite, f, e.x, e.y, e.sc, flip, 0, e.hitT > 0.06 ? a.white : null); ctx.restore();
      } else spr(e.sprite, f, e.x, e.y, e.sc, flip);
      if (e.elite) spr('elite_horn', 0, e.x, e.y - a.h * a.ay * e.sc + 4, 1.2);
      // 王與精英的血條
      if (e.tier !== 'minion' || e.elite) {
        const bw = Math.max(40, e.r * 2), frac = Math.max(0, e.hp / e.maxHp), y = e.y - a.h * a.ay * e.sc - 12;
        ctx.fillStyle = 'rgba(58,44,51,.75)'; ctx.fillRect(e.x - bw / 2 - 2, y, bw + 4, 8);
        ctx.fillStyle = e.tier === 'minion' ? '#ffd94a' : '#ff4d4d'; ctx.fillRect(e.x - bw / 2, y + 2, bw * frac, 4);
      }
    }

    function edgeArrow(x, y, color, label, cx, cy) {
      const sx = W / 2 + (x - cx) * k, sy = H / 2 + (y - cy) * k, m = 40;
      if (sx > m && sx < W - m && sy > m + 50 && sy < H - m) return;
      const a = Math.atan2(sy - H / 2, sx - W / 2);
      const ex = Math.max(m, Math.min(W - m, sx)), ey = Math.max(m + 70, Math.min(H - m - 20, sy));
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
      ctx.fillStyle = color; ctx.strokeStyle = '#3a2c33'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (label) { ctx.font = '900 13px -apple-system, "PingFang TC", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#3a2c33'; ctx.strokeText(label, ex - Math.cos(a) * 30, ey - Math.sin(a) * 26); ctx.fillStyle = color; ctx.fillText(label, ex - Math.cos(a) * 30, ey - Math.sin(a) * 26); }
    }

    let probe = null;
    function safeBottom() {
      if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;padding-bottom:env(safe-area-inset-bottom)'; document.body.append(probe); }
      return parseFloat(getComputedStyle(probe).paddingBottom) || 0;
    }
    return { render, resize, viewR };
  }
  C.createRenderer = createRenderer;
})(window);
