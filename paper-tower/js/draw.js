// 紙塔大胃王：角色與道具的畫法（剪紙風：每塊紙片下面一層淡投影），含表情：主角、敵人三種、魔王、藥水、寶劍、陷阱
(function (root) {
  'use strict';
  const T = root.Tower = root.Tower || {};
  const C = T.COLORS = {
    ink: '#3a3a52', paper: '#fffaf0', shadow: 'rgba(90,74,58,.28)', bg: '#f6ead8', hill: '#efdcc2', grass: '#a9d8c0', grass2: '#8fc8ad', sun: '#ffc07a',
    hero: '#6aa9de', skin: '#ffe1c9', hair: '#3a3a52', blush: '#ffb3a7', coral: '#ef7f6c', mint: '#7cc7a6', ok: '#3fae7a', bad: '#e0574a',
    foes: ['#f2a65a', '#f4c95d', '#8fb8e8', '#b99be0'], boss: '#8a7bd1', bossDark: '#6e5fb8', towerHero: '#cfe4f5', towerFoe: '#f3d3c9', roofHero: '#6aa9de', roofFoe: '#ef7f6c',
  };
  const TAU = Math.PI * 2;

  // 紙片：先畫往下偏移的投影，再畫本體
  function paper(ctx, path, fill, dy) {
    ctx.save(); ctx.translate(0, dy == null ? 3 : dy); path(ctx); ctx.fillStyle = C.shadow; ctx.fill(); ctx.restore();
    path(ctx); ctx.fillStyle = fill; ctx.fill();
  }
  T.paper = paper;
  function circle(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
  function line(ctx, pts, w, col) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.lineWidth = w; ctx.strokeStyle = col || C.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  function curve(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.lineWidth = w; ctx.strokeStyle = col || C.ink; ctx.lineCap = 'round'; ctx.stroke(); }
  function drop(ctx, x, y, r, col) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.6); ctx.quadraticCurveTo(x + r, y - r * 0.2, x, y + r); ctx.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.6); ctx.fillStyle = col; ctx.fill(); }

  // 眼睛與嘴：表情共用（cx, cy 是臉中心；sp 眼距一半；r 眼睛大小）
  function eyes(ctx, cx, cy, sp, r, mood, t, look) {
    const lx = (look || 0) * r * 0.35;
    const blink = mood === 'idle' && (t % 3.2) > 3.05;
    for (const sx of [-1, 1]) {
      const x = cx + sx * sp, y = cy;
      if (mood === 'happy' || mood === 'cheer' || mood === 'laugh' || mood === 'chomp') {           // ^ ^ 開心瞇眼
        curve(ctx, x - r, y + r * 0.3, x, y - r * 0.9, x + r, y + r * 0.3, r * 0.55);
      } else if (mood === 'cry') {                                                                  // > < 哭
        line(ctx, [x - r * 0.9 * sx, y - r * 0.7, x + r * 0.5 * sx, y, x - r * 0.9 * sx, y + r * 0.7], r * 0.5);
      } else if (mood === 'dizzy') {                                                                // 被吃掉：螺旋
        ctx.beginPath(); for (let a = 0; a < 9; a += 0.4) ctx.lineTo(x + Math.cos(a + t * 12) * a * r * 0.11, y + Math.sin(a + t * 12) * a * r * 0.11);
        ctx.lineWidth = r * 0.3; ctx.strokeStyle = C.ink; ctx.stroke();
      } else if (blink) {
        line(ctx, [x - r * 0.8, y, x + r * 0.8, y], r * 0.45);
      } else if (mood === 'smug') {                                                                 // 半瞇眼＋挑眉
        circle(ctx, x + lx, y + r * 0.15, r * 0.85, C.ink);
        ctx.fillStyle = ctx._skin || '#fff'; ctx.fillRect(x - r * 1.2, y - r * 1.3, r * 2.4, r * 1.15);
        line(ctx, [x - r * 1.1, y - r * (sx > 0 ? 1.0 : 0.3), x + r * 1.1, y - r * (sx > 0 ? 0.4 : 0.3)], r * 0.4);
      } else if (mood === 'scared') {                                                               // 眼白大、瞳孔小
        circle(ctx, x, y, r * 1.35, '#fff'); ctx.lineWidth = r * 0.25; ctx.strokeStyle = C.ink; ctx.stroke();
        circle(ctx, x + Math.sin(t * 40) * r * 0.2, y, r * 0.45, C.ink);
      } else if (mood === 'eager') {                                                                // 閃亮大眼
        circle(ctx, x + lx, y, r * 1.25, C.ink); circle(ctx, x + lx - r * 0.4, y - r * 0.45, r * 0.45, '#fff'); circle(ctx, x + lx + r * 0.35, y + r * 0.35, r * 0.2, '#fff');
      } else {
        circle(ctx, x + lx, y, r, C.ink); circle(ctx, x + lx - r * 0.3, y - r * 0.35, r * 0.32, '#fff');
      }
    }
  }
  function mouth(ctx, cx, cy, w, mood, t) {
    if (mood === 'chomp' || mood === 'laugh') {
      const o = mood === 'chomp' ? 0.6 + 0.4 * Math.abs(Math.sin(t * 22)) : 0.7 + 0.3 * Math.abs(Math.sin(t * 16));
      ctx.beginPath(); ctx.ellipse(cx, cy + w * 0.2, w * 0.75, w * 0.7 * o, 0, 0, TAU); ctx.fillStyle = '#7a2e3a'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy + w * 0.2 + w * 0.35 * o, w * 0.45, w * 0.25 * o, 0, 0, TAU); ctx.fillStyle = '#ff8f9a'; ctx.fill();
    } else if (mood === 'cheer' || mood === 'happy' || mood === 'eager') {
      ctx.beginPath(); ctx.moveTo(cx - w * 0.6, cy - w * 0.1); ctx.quadraticCurveTo(cx, cy + w * 0.9, cx + w * 0.6, cy - w * 0.1); ctx.closePath(); ctx.fillStyle = '#7a2e3a'; ctx.fill();
    } else if (mood === 'scared' || mood === 'cry') {
      ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(cx - w * 0.6 + i * w * 0.2, cy + (i % 2 ? -1 : 1) * w * 0.14 + (mood === 'cry' ? Math.sin(t * 30) * w * 0.05 : 0));
      ctx.lineWidth = w * 0.2; ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.stroke();
    } else if (mood === 'smug') {
      curve(ctx, cx - w * 0.5, cy + w * 0.05, cx + w * 0.1, cy + w * 0.35, cx + w * 0.6, cy - w * 0.25, w * 0.22);
    } else if (mood === 'held' || mood === 'dizzy') {
      ctx.beginPath(); ctx.ellipse(cx, cy + w * 0.1, w * 0.22, w * 0.3, 0, 0, TAU); ctx.fillStyle = '#7a2e3a'; ctx.fill();
    } else {
      curve(ctx, cx - w * 0.35, cy, cx, cy + w * 0.35, cx + w * 0.35, cy, w * 0.2);
    }
  }
  function sweat(ctx, x, y, s, t) { const k = (t * 2) % 1; ctx.globalAlpha = 1 - k; drop(ctx, x, y + k * 10 * s, 3.2 * s, '#8fd3f4'); ctx.globalAlpha = 1; }
  function tears(ctx, x, y, s, t) { for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const k = ((t * 1.6) + i * 0.5) % 1; ctx.globalAlpha = 1 - k; drop(ctx, x + sx * (9 + k * 8) * s, y + k * 18 * s, 2.6 * s, '#8fd3f4'); } ctx.globalAlpha = 1; }

  // ---------------- 主角（腳底在 x, y；s 縮放；mood 表情；t 時間） ----------------
  // mood：idle、held（被拎起來）、eager（要吃了）、scared（會輸）、chomp（吃）、happy、cheer、cry
  T.drawHero = function (ctx, x, y, s, mood, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const held = mood === 'held' || mood === 'eager' || mood === 'scared';
    let bob = mood === 'idle' ? Math.sin(t * 3) * 1.2 : 0;
    if (mood === 'cheer') bob = -Math.abs(Math.sin(t * 7)) * 8;
    if (mood === 'scared') ctx.translate(Math.sin(t * 50) * 1.2, 0);
    ctx.translate(0, bob);
    // 腳：被拎起來時晃來晃去
    const sw = held ? Math.sin(t * 9) * 5 : 0;
    paper(ctx, c => { c.beginPath(); c.roundRect(-9 + sw * 0.3, -6, 7, 8 + (held ? 3 : 0), 3); c.roundRect(2 - sw * 0.3, -6, 7, 8 + (held ? 3 : 0), 3); }, C.ink, 2);
    // 身體（披風）
    paper(ctx, c => { c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-14, -28, 0, -29); c.quadraticCurveTo(14, -28, 13, 0); c.closePath(); }, C.hero);
    // 手：歡呼時舉高，被拎時張開
    const arm = mood === 'cheer' ? -22 : held ? -14 : -8;
    for (const sx of [-1, 1]) paper(ctx, c => { c.beginPath(); c.ellipse(sx * 15, arm - 6, 4.5, 4.5, 0, 0, TAU); }, C.skin, 2);
    // 寶劍（右手）：紙片做的
    if (mood !== 'cry') paper(ctx, c => { c.beginPath(); c.save(); c.translate(17, arm - 8); c.rotate(mood === 'cheer' ? -0.2 : -0.6); c.rect(-2, -22, 4, 22); c.restore(); }, C.paper, 2);
    // 頭
    ctx._skin = C.skin;
    paper(ctx, c => { c.beginPath(); c.arc(0, -41, 15, 0, TAU); }, C.skin);
    paper(ctx, c => { c.beginPath(); c.moveTo(-15, -42); c.quadraticCurveTo(-15, -58, 0, -58); c.quadraticCurveTo(15, -58, 15, -42); c.quadraticCurveTo(6, -49, -2, -46); c.quadraticCurveTo(-8, -50, -15, -42); }, C.hair, 2);
    // 頭頂一撮呆毛
    curve(ctx, 1, -57, 6, -66, 10, -60, 2.6, C.hair);
    const look = mood === 'eager' ? 1 : 0;
    eyes(ctx, 0, -40, 6, 2.4, mood === 'held' ? 'idle' : mood, t, look);
    circle(ctx, -9, -34, 2.8, C.blush); circle(ctx, 9, -34, 2.8, C.blush);
    mouth(ctx, 0, -32, 6, mood, t);
    if (mood === 'scared') sweat(ctx, 13, -52, 1, t);
    if (mood === 'eager') { const k = (t * 1.5) % 1; ctx.globalAlpha = 1 - k; drop(ctx, 4, -27 + k * 6, 1.8, '#bfe8ff'); ctx.globalAlpha = 1; }
    if (mood === 'cry') tears(ctx, 0, -38, 1, t);
    if (mood === 'cheer') for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; star(ctx, Math.cos(a) * 26, -48 + Math.sin(a) * 14, 3.2, C.sun); }
    ctx.restore();
  };
  function star(ctx, x, y, r, col) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
  T.star = star;

  // ---------------- 敵人（腳底在 x, y）：三種外型依數字輪流，魔王有王冠 ----------------
  // mood：idle、scared（主角吃得下牠）、smug（主角吃不下牠）、dizzy（被吃掉）、laugh（贏了）
  T.drawFoe = function (ctx, x, y, s, n, boss, mood, t, seed) {
    ctx.save(); ctx.translate(x, y);
    const k = boss ? 1.35 : 0.8 + Math.min(0.4, Math.log10(Math.max(1, n)) * 0.18);
    ctx.scale(s * k, s * k);
    const kind = boss ? 3 : seed % 3, col = boss ? C.boss : C.foes[seed % C.foes.length];
    let sx = 1, sy = 1, dx = 0;
    if (mood === 'idle') { sy = 1 + Math.sin(t * 2.6 + seed) * 0.03; sx = 2 - sy; }
    if (mood === 'scared') dx = Math.sin(t * 45) * 1.4;
    if (mood === 'smug') { sy = 1.04; }
    if (mood === 'laugh') { sy = 1 + Math.abs(Math.sin(t * 12)) * 0.08; sx = 1.05; }
    ctx.translate(dx, 0); ctx.scale(sx, sy);
    const body = c => {
      c.beginPath();
      if (kind === 0) { c.moveTo(-17, 0); c.lineTo(-17, -24); c.lineTo(-13, -38); c.lineTo(-6, -31); c.lineTo(6, -31); c.lineTo(13, -38); c.lineTo(17, -24); c.lineTo(17, 0); c.closePath(); }      // 方塊貓耳
      else if (kind === 1) { c.moveTo(0, -38); c.quadraticCurveTo(20, -14, 16, -4); c.quadraticCurveTo(12, 2, 0, 1); c.quadraticCurveTo(-12, 2, -16, -4); c.quadraticCurveTo(-20, -14, 0, -38); }            // 水滴
      else if (kind === 2) { for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; c.lineTo(Math.cos(a) * 18, -15 + Math.sin(a) * 16 + (i % 2 ? -3 : 0)); } c.lineTo(17, 0); c.lineTo(-17, 0); c.closePath(); } // 雲朵
      else { c.moveTo(-20, 0); c.quadraticCurveTo(-24, -34, 0, -36); c.quadraticCurveTo(24, -34, 20, 0); c.closePath(); }                                                                                  // 魔王
    };
    paper(ctx, body, col);
    // 肚子一片淺色紙
    paper(ctx, c => { c.beginPath(); c.ellipse(0, -6, 10, 6, 0, 0, TAU); }, 'rgba(255,250,240,.55)', 1);
    if (boss) {   // 角與王冠
      for (const q of [-1, 1]) paper(ctx, c => { c.beginPath(); c.moveTo(q * 13, -30); c.lineTo(q * 22, -44); c.lineTo(q * 6, -34); c.closePath(); }, C.bossDark, 2);
      paper(ctx, c => { c.beginPath(); c.moveTo(-11, -34); c.lineTo(-11, -46); c.lineTo(-5, -40); c.lineTo(0, -49); c.lineTo(5, -40); c.lineTo(11, -46); c.lineTo(11, -34); c.closePath(); }, C.sun, 2);
    }
    ctx._skin = col;
    const ey = kind === 1 ? -16 : -20;
    eyes(ctx, 0, ey, 6.5, boss ? 2.8 : 2.4, mood, t + seed, 0);
    if (mood !== 'smug' && mood !== 'dizzy' && mood !== 'laugh' && boss) line(ctx, [-11, ey - 6, -3, ey - 3], 2.2), line(ctx, [11, ey - 6, 3, ey - 3], 2.2);   // 魔王的生氣眉
    mouth(ctx, 0, ey + 9, 5.5, mood === 'idle' ? 'flat' : mood, t);
    if (mood === 'scared') sweat(ctx, 15, -30, 1, t + seed * 0.3);
    if (mood === 'laugh') { ctx.font = '900 10px sans-serif'; ctx.fillStyle = C.ink; ctx.fillText('哈', 18, -34 - Math.abs(Math.sin(t * 8)) * 4); }
    ctx.restore();
  };

  // ---------------- 道具 ----------------
  T.drawItem = function (ctx, x, y, s, k, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (k === 'mul') {           // 藥水瓶：冒泡泡
      ctx.translate(0, Math.sin(t * 3) * 1.5);
      paper(ctx, c => { c.beginPath(); c.moveTo(-5, -34); c.lineTo(5, -34); c.lineTo(5, -26); c.quadraticCurveTo(17, -20, 17, -10); c.quadraticCurveTo(17, 2, 0, 2); c.quadraticCurveTo(-17, 2, -17, -10); c.quadraticCurveTo(-17, -20, -5, -26); c.closePath(); }, C.mint);
      paper(ctx, c => { c.beginPath(); c.roundRect(-6, -39, 12, 6, 2); }, '#c9a27a', 2);
      ctx.globalAlpha = 0.55; circle(ctx, -7, -14, 3, '#fff'); ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i++) { const k2 = (t * 0.9 + i / 3) % 1; ctx.globalAlpha = 1 - k2; circle(ctx, Math.sin(i * 2 + t) * 4, -40 - k2 * 18, 2 + i * 0.6, C.mint); } ctx.globalAlpha = 1;
    } else if (k === 'add') {    // 寶劍插在台座上，閃一下
      paper(ctx, c => { c.beginPath(); c.roundRect(-14, -8, 28, 9, 3); }, '#c9a27a', 2);
      paper(ctx, c => { c.beginPath(); c.moveTo(-3.5, -8); c.lineTo(-3.5, -36); c.lineTo(0, -42); c.lineTo(3.5, -36); c.lineTo(3.5, -8); c.closePath(); }, '#e8eef5');
      paper(ctx, c => { c.beginPath(); c.roundRect(-10, -14, 20, 4, 2); }, C.sun, 1);
      const g = (t * 0.7) % 1; if (g < 0.25) star(ctx, 3, -38 + g * 100, 4 * (1 - g * 3), '#fff');
    } else if (k === 'sub') {    // 陷阱：帶刺的紙團，皺眉
      ctx.rotate(Math.sin(t * 2) * 0.06);
      paper(ctx, c => { c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, r = i % 2 ? 11 : 17; c.lineTo(Math.cos(a) * r, -16 + Math.sin(a) * r); } c.closePath(); }, '#9b8fa8');
      line(ctx, [-8, -21, -2, -18], 2); line(ctx, [8, -21, 2, -18], 2);
      circle(ctx, -4, -15, 1.8, C.ink); circle(ctx, 4, -15, 1.8, C.ink);
      curve(ctx, -4, -8, 0, -11, 4, -8, 1.8);
    }
    ctx.restore();
  };

  // 數字：奶油色字＋深色粗邊
  T.drawNum = function (ctx, x, y, text, size, col) {
    ctx.font = `900 ${size}px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = C.ink; ctx.strokeText(text, x, y);
    ctx.fillStyle = col || C.paper; ctx.fillText(text, x, y);
  };
})(typeof window !== 'undefined' ? window : globalThis);
