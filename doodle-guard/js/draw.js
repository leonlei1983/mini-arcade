// 塗鴉守衛隊：畫法（簡單筆觸：米白筆記本紙、墨線有點抖、每條線描兩次、淡彩塗色稍微偏出線外），含角色表情
(function (root) {
  'use strict';
  const D = root.Dg = root.Dg || {};
  const TAU = Math.PI * 2;
  D.TAU = TAU;
  const C = D.COLORS = {
    paper: '#fbf7ec', rule: '#d6e4f2', margin: '#f0a9a4', ink: '#2b2a33', soft: '#8b8794', road: '#efe8d8', road2: '#e2d9c4',
    pencil: '#f6c945', pencilTip: '#f2d7ae', eraser: '#f29b9b', inkT: '#5b86e5', inkCap: '#2b2a33', glue: '#f49ac1', glueCap: '#fff4f8',
    cookie: '#e6ab62', chip: '#6b4226', blob: '#2b2a33', split: '#5c4a8f', boss: '#1d1b24', gold: '#f2b632', red: '#e8574f', white: '#ffffff',
  };
  // 固定的抖動：同一個 seed 每格都一樣，線不會閃
  const jit = (seed, k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return (x - Math.floor(x)) - 0.5; };
  D.jit = jit;

  // 筆觸：同一條線描兩次，第二次細一點、偏一點、淡一點
  function stroke(c, build, col, w, seed) {
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col || C.ink;
    c.lineWidth = w; c.beginPath(); build(c, 0); c.stroke();
    c.globalAlpha *= 0.35; c.lineWidth = w * 0.55; c.beginPath(); build(c, 1 + (seed || 0)); c.stroke();
    c.globalAlpha /= 0.35;
  }
  D.stroke = stroke;
  // 抖抖的圓（橢圓）
  function blobPath(c, x, y, rx, ry, seed, pass, amp) {
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, k = 1 + jit(seed + pass * 5, i % n) * (amp || 0.1);
      const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
  }
  D.blobPath = blobPath;
  // 淡彩：先塗顏色（偏出線外一點點），再描墨線
  function wash(c, build, col, alpha) {
    c.save(); c.globalAlpha = alpha == null ? 0.9 : alpha; c.fillStyle = col; c.translate(1.6, 1.2); c.beginPath(); build(c); c.fill(); c.restore();
  }
  D.wash = wash;
  // 一條抖抖的直線
  function wline(c, x1, y1, x2, y2, seed, pass) {
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 18));
    for (let i = 0; i <= n; i++) {
      const t = i / n, j = (i === 0 || i === n) ? 0 : jit(seed + pass * 7, i) * 2.2;
      const x = x1 + (x2 - x1) * t + j, y = y1 + (y2 - y1) * t - j;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
  }
  D.wline = wline;

  // ---------- 表情零件 ----------
  function eyes(c, x, y, gap, r, mood, t, look, lineCol) {
    const lc = lineCol || C.ink;   // 擠眼、閉眼的線色（黑色身體上要用白色）
    const lx = look ? Math.cos(look) * r * 0.35 : 0, ly = look ? Math.sin(look) * r * 0.35 : 0;
    const blink = mood === 'idle' && (t % 3.2) < 0.12;
    c.lineCap = 'round';
    for (const sx of [-1, 1]) {
      const ex = x + sx * gap;
      if (mood === 'ouch' || mood === 'hit') {           // >< 擠眼
        c.strokeStyle = lc; c.lineWidth = 2;
        c.beginPath(); c.moveTo(ex - r * sx * 0.8, y - r * 0.7); c.lineTo(ex + r * sx * 0.5, y); c.lineTo(ex - r * sx * 0.8, y + r * 0.7); c.stroke();
      } else if (mood === 'cheer' || mood === 'happy2') {  // ^ ^ 笑瞇瞇
        c.strokeStyle = lc; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(ex - r * 0.8, y + r * 0.3); c.quadraticCurveTo(ex, y - r * 0.9, ex + r * 0.8, y + r * 0.3); c.stroke();
      } else if (blink) {
        c.strokeStyle = lc; c.lineWidth = 2; c.beginPath(); c.moveTo(ex - r * 0.8, y); c.lineTo(ex + r * 0.8, y); c.stroke();
      } else {
        const big = mood === 'shock' || mood === 'worry' ? 1.25 : 1;
        c.fillStyle = C.white; c.strokeStyle = C.ink; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(ex, y, r * big, r * 1.15 * big, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = C.ink; c.beginPath(); c.arc(ex + lx, y + ly, r * (mood === 'shock' ? 0.32 : 0.5), 0, TAU); c.fill();
        c.fillStyle = C.white; c.beginPath(); c.arc(ex + lx - r * 0.18, y + ly - r * 0.2, r * 0.16, 0, TAU); c.fill();
      }
    }
  }
  D.eyes = eyes;
  function sweat(c, x, y, s, t) {
    const k = (t * 1.6) % 1;
    c.save(); c.globalAlpha = 1 - k; c.fillStyle = '#9fd3ff'; c.strokeStyle = C.ink; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x, y + k * 6 - 4 * s); c.quadraticCurveTo(x + 3 * s, y + k * 6, x, y + k * 6 + 2 * s); c.quadraticCurveTo(x - 3 * s, y + k * 6, x, y + k * 6 - 4 * s); c.fill(); c.stroke();
    c.restore();
  }
  D.sweat = sweat;

  // ---------- 小餅乾（終點；被咬會缺角） ----------
  // mood：happy、worry（蟲靠近）、ouch（被咬）、cheer（過關）、sad（輸了）
  D.drawCookie = function (c, x, y, frac, mood, t) {
    const bounce = mood === 'cheer' ? -Math.abs(Math.sin(t * 9)) * 8 : mood === 'ouch' ? Math.sin(t * 50) * 2 : mood === 'worry' ? Math.sin(t * 20) * 1 : Math.sin(t * 2.4) * 1.2;
    c.save(); c.translate(x, y + bounce);
    // 盤子
    c.fillStyle = '#ffffff'; c.strokeStyle = C.ink; c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(0, 20 - bounce, 30, 8, 0, 0, TAU); c.fill(); c.stroke();
    const R = 22, bites = Math.round((1 - frac) * 6);
    const build = (g, p) => blobPath(g, 0, 0, R, R * 0.95, 11, p, 0.06);
    c.save();
    c.beginPath(); build(c, 0); c.clip();
    c.fillStyle = C.cookie; c.fillRect(-R - 4, -R - 4, R * 2 + 8, R * 2 + 8);
    // 巧克力豆
    c.fillStyle = C.chip; [[-9, -8], [8, -11], [12, 6], [-12, 8], [0, 13]].forEach(([a, b], i) => { c.beginPath(); c.ellipse(a, b, 2.6, 2.1, i, 0, TAU); c.fill(); });
    c.restore();
    stroke(c, (g, p) => build(g, p), C.ink, 2.2, 3);
    // 咬掉的缺口：用紙色挖掉邊緣
    for (let i = 0; i < bites; i++) {
      const a = -0.6 + i * 1.05, bx = Math.cos(a) * R, by = Math.sin(a) * R;
      c.fillStyle = C.paper; c.beginPath(); c.arc(bx, by, 7.5, 0, TAU); c.fill();
      c.strokeStyle = C.ink; c.lineWidth = 1.6; c.beginPath(); c.arc(bx, by, 7.5, a + Math.PI - 1.1, a + Math.PI + 1.1); c.stroke();
    }
    // 臉
    const em = mood === 'sad' ? 'ouch' : mood === 'worry' ? 'worry' : mood === 'cheer' ? 'cheer' : mood === 'ouch' ? 'ouch' : 'idle';
    eyes(c, 0, -3, 7, 4, em, t, mood === 'worry' ? -Math.PI / 2 : 0);
    c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath();
    if (mood === 'happy') c.arc(0, 4, 4.5, 0.2, Math.PI - 0.2);
    else if (mood === 'cheer') { c.fillStyle = '#c0392b'; c.moveTo(-6, 4); c.quadraticCurveTo(0, 14, 6, 4); c.closePath(); c.fill(); }
    else if (mood === 'worry') { c.moveTo(-5, 8); c.quadraticCurveTo(-2, 5, 0, 8); c.quadraticCurveTo(2, 11, 5, 8); }
    else { c.ellipse(0, 8, 3.5, 4.5, 0, 0, TAU); }
    c.stroke();
    // 腮紅
    c.fillStyle = 'rgba(240,120,120,.55)'; c.beginPath(); c.ellipse(-12, 4, 3.5, 2, 0, 0, TAU); c.ellipse(12, 4, 3.5, 2, 0, 0, TAU); c.fill();
    if (mood === 'worry') sweat(c, 16, -12, 1, t);
    if (mood === 'ouch' || mood === 'sad') { c.fillStyle = '#9fd3ff'; c.beginPath(); c.ellipse(-8, 4 + (t * 30 % 8), 2, 3, 0, 0, TAU); c.ellipse(8, 4 + ((t * 30 + 4) % 8), 2, 3, 0, 0, TAU); c.fill(); }
    if (mood === 'worry' || mood === 'ouch') {    // 抖抖的眉毛
      c.strokeStyle = C.ink; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-11, -12); c.lineTo(-4, -10); c.moveTo(11, -12); c.lineTo(4, -10); c.stroke();
    }
    c.restore();
  };

  // ---------- 墨漬蟲 ----------
  // e：kind、r、a（前進方向）；mood：walk、hit、slow（被膠水黏住）、drool（快到餅乾了）
  D.drawEnemy = function (c, kind, r, a, mood, t, seed) {
    const wob = Math.sin(t * 14 + seed) * 0.08, sq = mood === 'hit' ? 0.82 : 1;
    const col = kind === 'splitter' || kind === 'mini' ? C.split : kind === 'boss' ? C.boss : C.blob;
    c.save();
    // 腳（小短線，走路擺動）
    c.strokeStyle = C.ink; c.lineWidth = Math.max(1.4, r * 0.14); c.lineCap = 'round';
    const legN = kind === 'runner' ? 3 : 2, sp = mood === 'slow' ? 4 : kind === 'runner' ? 26 : 14;
    for (let i = 0; i < legN; i++) for (const sx of [-1, 1]) {
      const ph = Math.sin(t * sp + i * 2 + (sx > 0 ? Math.PI : 0)) * r * 0.25;
      const lx = (i - (legN - 1) / 2) * r * 0.6;
      c.beginPath(); c.moveTo(lx, sx * r * 0.7); c.lineTo(lx + ph, sx * r * 1.15); c.stroke();
    }
    c.restore();
    c.save();
    c.scale(sq + wob, (2 - sq) - wob);
    const build = (g, p) => blobPath(g, 0, 0, r * (kind === 'runner' ? 1.15 : 1), r * (kind === 'runner' ? 0.85 : 1), seed, p, kind === 'boss' ? 0.18 : 0.14);
    c.fillStyle = col; c.beginPath(); build(c, 0); c.fill();
    stroke(c, build, C.ink, Math.max(1.4, r * 0.12), seed);
    // 厚墨團：亂亂的斜線紋；大墨王：頭上的刺刺
    if (kind === 'tank') { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.4; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 5 - 4, -r * 0.6); c.lineTo(i * 5 + 4, r * 0.6); c.stroke(); } }
    if (kind === 'splitter') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -r); c.lineTo(-3, -r * 0.3); c.lineTo(3, r * 0.2); c.lineTo(0, r); c.stroke(); }
    if (kind === 'boss') {
      c.fillStyle = C.boss; c.strokeStyle = C.ink; c.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { const bx = i * r * 0.32; c.beginPath(); c.moveTo(bx - 5, -r * 0.85); c.lineTo(bx, -r * 1.35 - Math.abs(i) * -3); c.lineTo(bx + 5, -r * 0.85); c.fill(); c.stroke(); }
    }
    c.restore();
    // 臉：不跟著身體轉，永遠正著；眼睛看前進方向
    const em = mood === 'hit' ? 'hit' : mood === 'slow' ? 'worry' : 'idle', er = Math.max(2.4, r * 0.3);
    eyes(c, 0, -r * 0.15, r * 0.38, er, em, t + seed, mood === 'hit' ? 0 : a, C.white);
    c.strokeStyle = C.white; c.lineWidth = Math.max(1.4, r * 0.1); c.lineCap = 'round'; c.beginPath();
    if (mood === 'drool') {       // 張大嘴流口水：快吃到了
      c.fillStyle = '#c0392b'; c.ellipse(0, r * 0.45, r * 0.3, r * 0.22, 0, 0, TAU); c.fill();
      c.fillStyle = '#9fd3ff'; c.beginPath(); c.ellipse(r * 0.2, r * 0.75 + (t * 10 % 4), 1.6, 2.6, 0, 0, TAU); c.fill();
    } else if (mood === 'slow') { c.moveTo(-r * 0.3, r * 0.5); c.lineTo(-r * 0.1, r * 0.38); c.lineTo(r * 0.1, r * 0.5); c.lineTo(r * 0.3, r * 0.38); c.stroke(); }
    else if (mood === 'hit') { c.arc(0, r * 0.5, r * 0.16, 0, TAU); c.stroke(); }
    else { c.arc(0, r * 0.25, r * 0.3, 0.3, Math.PI - 0.3); c.stroke(); }   // 壞壞的笑
    if (kind === 'boss' || kind === 'tank') {   // 生氣的眉毛
      c.strokeStyle = C.white; c.lineWidth = Math.max(1.6, r * 0.09); c.beginPath();
      c.moveTo(-r * 0.6, -r * 0.6); c.lineTo(-r * 0.15, -r * 0.4); c.moveTo(r * 0.6, -r * 0.6); c.lineTo(r * 0.15, -r * 0.4); c.stroke();
    }
    if (mood === 'slow') {         // 被膠水黏住：粉紅色黏液往下滴
      c.fillStyle = 'rgba(244,154,193,.85)'; c.strokeStyle = C.ink; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(0, r * 0.85, r * 0.95, r * 0.32, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(-r * 0.4, r * 1.1 + (t * 8 % 3), 1.8, 3, 0, 0, TAU); c.fill();
      sweat(c, r * 0.9, -r * 0.7, 0.8, t);
    }
  };

  // ---------- 塔（腳底在 0,0） ----------
  // mood：idle、fire（剛開火）、cheer（剛打倒一隻）
  D.drawTower = function (c, type, lv, t, aim, fireT, mood, seed) {
    const recoil = fireT < 0.12 ? (1 - fireT / 0.12) : 0;
    c.save();
    // 影子
    c.fillStyle = 'rgba(43,42,51,.12)'; c.beginPath(); c.ellipse(0, 2, 17, 5, 0, 0, TAU); c.fill();
    c.scale(1 + recoil * 0.12, 1 - recoil * 0.12);
    const hop = mood === 'cheer' ? -Math.abs(Math.sin(t * 16)) * 5 : 0;
    c.translate(0, hop);
    let faceY = -18;
    if (type === 'pencil') {
      // 直立的鉛筆：上面是筆尖、下面是橡皮擦
      const body = g => { g.rect(-9, -34, 18, 32); };
      wash(c, body, C.pencil);
      wash(c, g => { g.rect(-9, -2, 18, 6); }, C.eraser);
      stroke(c, (g, p) => { wline(g, -9, -34, -9, 4, seed, p); wline(g, -9, 4, 9, 4, seed + 1, p); wline(g, 9, 4, 9, -34, seed + 2, p); wline(g, -9, -2, 9, -2, seed + 3, p); }, C.ink, 2, seed);
      // 筆尖朝目標稍微傾斜
      c.save(); c.translate(0, -34); c.rotate(Math.max(-0.5, Math.min(0.5, (aim + Math.PI / 2))) * 0.6);
      wash(c, g => { g.moveTo(-9, 0); g.lineTo(0, -15); g.lineTo(9, 0); g.closePath(); }, C.pencilTip);
      stroke(c, (g, p) => { wline(g, -9, 0, 0, -15, seed + 4, p); wline(g, 0, -15, 9, 0, seed + 5, p); }, C.ink, 2, seed);
      c.fillStyle = C.ink; c.beginPath(); c.moveTo(-3, -10); c.lineTo(0, -15); c.lineTo(3, -10); c.fill();
      c.restore();
      faceY = -16;
    } else if (type === 'ink') {
      // 墨水瓶：藍色瓶身、黑蓋子，開火時蓋子跳起來
      const body = g => blobPath(g, 0, -14, 15, 13, seed, 0, 0.04);
      wash(c, body, C.inkT);
      stroke(c, (g, p) => blobPath(g, 0, -14, 15, 13, seed, p, 0.04), C.ink, 2.2, seed);
      const capUp = recoil * 7;
      wash(c, g => g.rect(-8, -34 - capUp, 16, 8), C.inkCap, 1);
      stroke(c, (g, p) => { wline(g, -8, -34 - capUp, 8, -34 - capUp, seed, p); wline(g, 8, -34 - capUp, 8, -26 - capUp, seed + 1, p); wline(g, -8, -26 - capUp, -8, -34 - capUp, seed + 2, p); }, C.ink, 2, seed);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-8, -18, 2.5, 5, 0.3, 0, TAU); c.fill();
      faceY = -13;
    } else {
      // 膠水瓶：粉紅瓶身、白色尖嘴，開火時被擠扁
      const sq = recoil * 3;
      const body = g => { g.roundRect(-11 - sq, -28 + sq, 22 + sq * 2, 28 - sq, 7); };
      wash(c, body, C.glue);
      stroke(c, (g, p) => { blobPath(g, 0, -14 + sq / 2, 11 + sq, 14 - sq / 2, seed, p, 0.03); }, C.ink, 2.2, seed);
      c.save(); c.translate(0, -28 + sq); c.rotate(Math.max(-0.6, Math.min(0.6, aim + Math.PI / 2)) * 0.5);
      wash(c, g => { g.moveTo(-6, 0); g.lineTo(-2, -12); g.lineTo(2, -12); g.lineTo(6, 0); g.closePath(); }, C.glueCap, 1);
      stroke(c, (g, p) => { wline(g, -6, 0, -2, -12, seed, p); wline(g, -2, -12, 2, -12, seed + 1, p); wline(g, 2, -12, 6, 0, seed + 2, p); }, C.ink, 1.8, seed);
      c.restore();
      faceY = -14;
    }
    // 臉
    const em = mood === 'cheer' ? 'cheer' : 'idle';
    const look = fireT < 0.4 ? aim : 0;
    eyes(c, 0, faceY, 4.2, 2.8, em, t + seed, mood === 'cheer' ? 0 : look);
    c.strokeStyle = C.ink; c.lineWidth = 1.6; c.beginPath();
    if (mood === 'cheer') { c.arc(0, faceY + 5, 3, 0.1, Math.PI - 0.1); }
    else if (fireT < 0.15) { c.ellipse(0, faceY + 6, 2, 2.4, 0, 0, TAU); }   // 「呸！」
    else { c.moveTo(-2.5, faceY + 6); c.lineTo(2.5, faceY + 6); }        // 認真盯著
    c.stroke();
    c.restore();
    // 等級：腳邊 1–3 條小線，三級頭上有星星
    c.strokeStyle = C.ink; c.lineWidth = 1.8;
    for (let i = 0; i <= lv; i++) { c.beginPath(); c.moveTo(-6 + i * 6, 9); c.lineTo(-4 + i * 6, 13); c.stroke(); }
    if (lv >= 2) D.drawStar(c, 13, -38, 5, C.gold, t);
  };
  D.drawStar = function (c, x, y, r, col, t) {
    c.save(); c.translate(x, y); c.rotate(Math.sin((t || 0) * 3) * 0.2);
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath();
    c.fillStyle = col; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.3; c.stroke(); c.restore();
  };
  // 空位：虛線圓 + 小加號
  D.drawSpot = function (c, x, y, t, hi, seed) {
    c.save(); c.setLineDash([4, 5]); c.lineDashOffset = -t * 6;
    c.strokeStyle = hi ? C.red : C.soft; c.lineWidth = hi ? 2.4 : 1.8;
    c.beginPath(); blobPath(c, x, y, D.SPOT_R, D.SPOT_R * 0.8, seed, 0, 0.05); c.stroke(); c.restore();
    c.strokeStyle = hi ? C.red : C.soft; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke();
  };
  // 墨水噴濺（打倒時、墨水瓶落地時）
  D.drawSplat = function (c, x, y, r, col, k, seed) {
    c.save(); c.globalAlpha = Math.max(0, 1 - k) * 0.9; c.fillStyle = col;
    c.beginPath(); blobPath(c, x, y, r * (0.6 + k * 0.5), r * (0.5 + k * 0.4), seed, 0, 0.35); c.fill();
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed, d = r * (0.9 + k * 0.9); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * 0.16 * (1 - k * 0.5), 0, TAU); c.fill(); }
    c.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
