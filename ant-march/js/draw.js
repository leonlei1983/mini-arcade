// 螞蟻大遠征：畫法（晴天野餐插畫：草地、藍白格子野餐布、黑螞蟻我方、紅火蟻敵方、果醬罐、餅乾棒籬笆、草莓蛋糕城），含表情
(function (root) {
  'use strict';
  const A = root.Ant = root.Ant || {};
  const TAU = Math.PI * 2;
  A.TAU = TAU;
  const C = A.COLORS = {
    grass: '#8fd16a', grass2: '#7cc35a', cloth: '#ffffff', check: '#8cc4f2', check2: '#5fa8e8', edge: '#3d7fc4',
    ant: '#2b2530', antHi: '#5a4f63', red: '#e2473b', redHi: '#ff7a5e', ink: '#2b2530',
    good: '#5ccf7a', bad: '#ff6f7d', card: '#fffdf4', jar: '#d6455a', lid: '#f2c14e',
    pretzel: '#c9853d', cake: '#fff3e6', cream: '#ffffff', berry: '#e8364c', sponge: '#f4c98a', gold: '#ffd54a',
  };
  const jit = (seed, k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return (x - Math.floor(x)) - 0.5; };
  A.jit = jit;

  // ---------- 小螞蟻 sprite（先畫好存起來，一次畫幾百隻才快） ----------
  // kind：b 我方黑螞蟻、r 紅火蟻；frame 0/1 腳的兩個姿勢；mood：n 平常、a 生氣（打架）、s 害怕
  const cache = {};
  A.antSprite = function (kind, frame, mood) {
    const key = kind + frame + mood; if (cache[key]) return cache[key];
    const sz = 22, r = 3, cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!cv) return null;
    cv.width = cv.height = sz * r; const c = cv.getContext('2d'); c.scale(r, r); c.translate(sz / 2, sz / 2);
    const body = kind === 'b' ? C.ant : C.red, hi = kind === 'b' ? C.antHi : C.redHi;
    // 腳
    c.strokeStyle = C.ink; c.lineWidth = 1.1; c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) for (const sx of [-1, 1]) {
      const sw = (frame ? 1 : -1) * (i === 0 ? -1 : 1) * 1.6;
      c.beginPath(); c.moveTo(0, 1 + i * 2.2); c.lineTo(sx * 6, 1 + i * 2.6 + sw * sx); c.stroke();
    }
    // 屁股、肚子、頭（俯視，頭朝上）
    const ball = (x, y, rx, ry) => { c.fillStyle = body; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); c.strokeStyle = C.ink; c.lineWidth = 0.8; c.stroke(); c.fillStyle = hi; c.beginPath(); c.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.35, ry * 0.25, 0, 0, TAU); c.fill(); };
    ball(0, 6, 3.6, 4.2); ball(0, 1, 2.6, 2.4); ball(0, -4.4, 3.8, 3.4);
    // 觸角
    c.strokeStyle = C.ink; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(-1.5, -7); c.quadraticCurveTo(-3.5, -10, -5, -10); c.moveTo(1.5, -7); c.quadraticCurveTo(3.5, -10, 5, -10); c.stroke();
    // 眼睛
    for (const sx of [-1, 1]) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(sx * 1.5, -5, 1.25, 0, TAU); c.fill();
      c.fillStyle = C.ink; c.beginPath(); c.arc(sx * 1.5, mood === 's' ? -4.6 : -5.3, mood === 's' ? 0.45 : 0.65, 0, TAU); c.fill();
    }
    if (mood === 'a') { c.strokeStyle = '#fff'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-2.8, -7); c.lineTo(-0.6, -6.1); c.moveTo(2.8, -7); c.lineTo(0.6, -6.1); c.stroke(); }
    return (cache[key] = cv);
  };

  // ---------- 表情零件 ----------
  function eyes(c, x, y, gap, r, mood, t) {
    const blink = mood === 'happy' && (t % 2.8) < 0.12;
    for (const sx of [-1, 1]) {
      const ex = x + sx * gap;
      c.lineCap = 'round';
      if (mood === 'cheer' || mood === 'win') { c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(ex - r, y + r * 0.3); c.quadraticCurveTo(ex, y - r, ex + r, y + r * 0.3); c.stroke(); continue; }
      if (mood === 'cry') { c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(ex - r, y - r * 0.2); c.quadraticCurveTo(ex, y + r * 0.8, ex + r, y - r * 0.2); c.stroke(); continue; }
      if (blink) { c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(ex - r, y); c.lineTo(ex + r, y); c.stroke(); continue; }
      const big = mood === 'shock' ? 1.3 : 1;
      c.fillStyle = '#fff'; c.strokeStyle = C.ink; c.lineWidth = 1.4;
      c.beginPath(); c.ellipse(ex, y, r * big, r * 1.15 * big, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = C.ink; c.beginPath(); c.arc(ex, y + (mood === 'worry' ? r * 0.3 : -r * 0.1), r * (mood === 'shock' ? 0.3 : 0.5), 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - r * 0.2, y - r * 0.3, r * 0.18, 0, TAU); c.fill();
    }
    if (mood === 'angry' || mood === 'smug') {
      c.strokeStyle = C.ink; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - gap - r, y - r * 1.6 - (mood === 'smug' ? 2 : 0)); c.lineTo(x - gap + r * 0.8, y - r * 1.1); c.moveTo(x + gap + r, y - r * 1.6 - (mood === 'smug' ? 2 : 0)); c.lineTo(x + gap - r * 0.8, y - r * 1.1); c.stroke();
    }
    if (mood === 'worry' || mood === 'shock') {
      c.strokeStyle = C.ink; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x - gap - r, y - r * 1.2); c.lineTo(x - gap + r * 0.6, y - r * 1.7); c.moveTo(x + gap + r, y - r * 1.2); c.lineTo(x + gap - r * 0.6, y - r * 1.7); c.stroke();
    }
  }
  A.eyes = eyes;
  function sweat(c, x, y, t) {
    const k = (t * 1.5) % 1;
    c.save(); c.globalAlpha = 1 - k; c.fillStyle = '#9fd8ff'; c.strokeStyle = C.ink; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, y + k * 8 - 4); c.quadraticCurveTo(x + 3, y + k * 8, x, y + k * 8 + 2.5); c.quadraticCurveTo(x - 3, y + k * 8, x, y + k * 8 - 4); c.fill(); c.stroke(); c.restore();
  }
  A.sweat = sweat;
  function mouth(c, x, y, mood, s) {
    c.strokeStyle = C.ink; c.lineWidth = 1.8; c.fillStyle = '#c0392b'; c.beginPath();
    if (mood === 'cheer' || mood === 'win') { c.moveTo(x - 5 * s, y); c.quadraticCurveTo(x, y + 8 * s, x + 5 * s, y); c.closePath(); c.fill(); c.stroke(); }
    else if (mood === 'shock') { c.ellipse(x, y + 2 * s, 3 * s, 4 * s, 0, 0, TAU); c.fill(); c.stroke(); }
    else if (mood === 'angry') { c.moveTo(x - 5 * s, y + 3 * s); c.lineTo(x + 5 * s, y + 3 * s); c.lineTo(x + 3 * s, y); c.lineTo(x - 3 * s, y); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
    else if (mood === 'worry' || mood === 'cry') { c.moveTo(x - 4 * s, y + 3 * s); c.quadraticCurveTo(x, y - 1 * s, x + 4 * s, y + 3 * s); c.stroke(); }
    else if (mood === 'smug') { c.moveTo(x - 4 * s, y + 1 * s); c.quadraticCurveTo(x + 1 * s, y + 4 * s, x + 5 * s, y - 1 * s); c.stroke(); }
    else { c.arc(x, y, 3.5 * s, 0.2, Math.PI - 0.2); c.stroke(); }
  }

  // ---------- 帶頭的螞蟻隊長（拿葉子旗）：mood happy、cheer、shock、angry、worry、win、cry ----------
  A.drawLeader = function (c, mood, t) {
    const hop = mood === 'cheer' || mood === 'win' ? -Math.abs(Math.sin(t * 12)) * 6 : mood === 'shock' ? Math.sin(t * 40) * 1.5 : Math.sin(t * 10) * 1;
    c.save(); c.translate(0, hop);
    // 葉子旗
    const wave = Math.sin(t * 6) * 0.15;
    c.strokeStyle = '#7a5230'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(12, 4); c.lineTo(16, -30); c.stroke();
    c.save(); c.translate(16, -30); c.rotate(wave);
    c.fillStyle = '#58b947'; c.strokeStyle = C.ink; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(16, -10, 26, 2); c.quadraticCurveTo(14, 10, 0, 0); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(2, 0.5); c.lineTo(22, 1.5); c.stroke(); c.restore();
    // 身體（側一點的正面，比小兵大）
    c.fillStyle = C.ant; c.strokeStyle = C.ink; c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(0, 8, 9, 8, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0, -7, 12, 11, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = C.antHi; c.beginPath(); c.ellipse(-4, -11, 4, 3, -0.4, 0, TAU); c.fill();
    // 觸角
    c.strokeStyle = C.ink; c.lineWidth = 1.8; const ant = mood === 'shock' ? -6 : 0;
    c.beginPath(); c.moveTo(-4, -16); c.quadraticCurveTo(-9, -26 + ant, -14, -24 + ant); c.moveTo(4, -16); c.quadraticCurveTo(9, -26 + ant, 14, -24 + ant); c.stroke();
    c.fillStyle = C.ink; c.beginPath(); c.arc(-14, -24 + ant, 2, 0, TAU); c.arc(14, -24 + ant, 2, 0, TAU); c.fill();
    eyes(c, 0, -8, 4.8, 3.4, mood, t);
    mouth(c, 0, -1, mood, 0.8);
    c.fillStyle = 'rgba(255,140,140,.6)'; c.beginPath(); c.ellipse(-8, -3, 2.6, 1.6, 0, 0, TAU); c.ellipse(8, -3, 2.6, 1.6, 0, 0, TAU); c.fill();
    if (mood === 'worry' || mood === 'shock') sweat(c, 12, -14, t);
    if (mood === 'cry') { c.fillStyle = '#9fd8ff'; c.beginPath(); c.ellipse(-6, -4 + (t * 24 % 8), 1.6, 2.6, 0, 0, TAU); c.ellipse(6, -4 + ((t * 24 + 4) % 8), 1.6, 2.6, 0, 0, TAU); c.fill(); }
    c.restore();
  };

  // ---------- 紅火蟻將軍（站在蛋糕上，瓶蓋頭盔、牙籤長矛）：smug、angry、worry、cry ----------
  A.drawGeneral = function (c, mood, t) {
    const sh = mood === 'worry' ? Math.sin(t * 30) * 1.5 : 0, hop = mood === 'cry' ? Math.abs(Math.sin(t * 6)) * 2 : 0;
    c.save(); c.translate(sh, hop);
    c.strokeStyle = '#d9b77a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-15, 8); c.lineTo(-20, -30); c.stroke();
    c.fillStyle = '#eee'; c.beginPath(); c.moveTo(-22, -30); c.lineTo(-20, -38); c.lineTo(-18, -30); c.fill();
    c.fillStyle = C.red; c.strokeStyle = C.ink; c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(0, 8, 10, 8, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0, -7, 13, 11, 0, 0, TAU); c.fill(); c.stroke();
    // 瓶蓋頭盔
    c.fillStyle = C.gold; c.beginPath(); c.ellipse(0, -16, 12, 5, 0, Math.PI, 0); c.lineTo(12, -15); c.lineTo(-12, -15); c.closePath(); c.fill(); c.stroke();
    for (let i = -10; i <= 10; i += 4) { c.beginPath(); c.moveTo(i, -15); c.lineTo(i + 1, -18); c.stroke(); }
    eyes(c, 0, -7, 5, 3.4, mood, t);
    mouth(c, 0, 0, mood, 0.8);
    if (mood === 'worry') sweat(c, 13, -10, t);
    if (mood === 'cry') { c.fillStyle = '#9fd8ff'; c.beginPath(); c.ellipse(-6, -2 + (t * 24 % 8), 1.6, 2.6, 0, 0, TAU); c.ellipse(6, -2 + ((t * 24 + 4) % 8), 1.6, 2.6, 0, 0, TAU); c.fill(); }
    c.restore();
  };

  // ---------- 草莓蛋糕城（終點） ----------
  A.drawCake = function (c, x, y, t, broken) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(0, 46, 120, 18, 0, 0, TAU); c.fill();
    const layer = (w, h, yy) => {
      c.fillStyle = C.sponge; c.strokeStyle = C.ink; c.lineWidth = 2;
      c.beginPath(); c.roundRect(-w / 2, yy - h, w, h, 8); c.fill(); c.stroke();
      c.fillStyle = C.cream; c.beginPath(); c.moveTo(-w / 2, yy - h + 8);
      for (let i = 0; i <= 8; i++) { const px = -w / 2 + w * i / 8; c.quadraticCurveTo(px - w / 32, yy - h + 18 + (i % 2) * 4, px, yy - h + 8); }
      c.lineTo(w / 2, yy - h); c.lineTo(-w / 2, yy - h); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#f7a8b8'; c.fillRect(-w / 2 + 2, yy - h * 0.45, w - 4, 5);
    };
    layer(220, 50, 40); layer(160, 44, -10); layer(100, 36, -54);
    // 草莓
    for (const [bx, by] of [[-30, -92], [0, -98], [30, -92]]) {
      c.fillStyle = C.berry; c.strokeStyle = C.ink; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(bx, by + 14); c.quadraticCurveTo(bx - 12, by, bx, by - 6); c.quadraticCurveTo(bx + 12, by, bx, by + 14); c.fill(); c.stroke();
      c.fillStyle = '#58b947'; c.beginPath(); c.ellipse(bx, by - 6, 6, 3, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#ffe9a8'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(bx - 3 + k * 3, by + 2 + (k % 2) * 3, 0.9, 0, TAU); c.fill(); }
    }
    // 紅旗（被搶回來後變我方的葉子旗）
    c.strokeStyle = '#7a5230'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(58, -50); c.lineTo(58, -100); c.stroke();
    c.fillStyle = broken ? '#58b947' : C.red; c.strokeStyle = C.ink; c.lineWidth = 1.4;
    const wv = Math.sin(t * 5) * 3;
    c.beginPath(); c.moveTo(58, -100); c.quadraticCurveTo(70, -96 + wv, 82, -94); c.lineTo(58, -84); c.closePath(); c.fill(); c.stroke();
    c.restore();
  };

  // ---------- 一對門的半邊：好門綠、壞門紅，大大的算式卡 ----------
  A.drawGate = function (c, x0, x1, y, op, used, t, picked) {
    const good = A.good(op), col = good ? C.good : C.bad;
    c.save();
    c.globalAlpha = used ? (picked ? 0.25 : 0.15) : 0.4;
    c.fillStyle = col; c.fillRect(x0, y - 16, x1 - x0, 32);
    c.globalAlpha = used ? 0.3 : 1;
    // 兩根小旗桿
    c.strokeStyle = C.ink; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x0 + 3, y + 14); c.lineTo(x0 + 3, y - 18); c.moveTo(x1 - 3, y + 14); c.lineTo(x1 - 3, y - 18); c.stroke();
    // 算式卡
    const cx = (x0 + x1) / 2, w = 74, h = 40, bob = used ? 0 : Math.sin(t * 3 + x0) * 1.5;
    c.fillStyle = C.card; c.strokeStyle = col; c.lineWidth = 3.5;
    c.beginPath(); c.roundRect(cx - w / 2, y - h / 2 + bob - 6, w, h, 10); c.fill(); c.stroke();
    c.fillStyle = good ? '#1f8a44' : '#d22f45';
    c.font = '900 26px -apple-system, "PingFang TC", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(A.label(op), cx, y + bob - 5);
    c.restore();
  };
  // 中間的果醬罐（分左右）
  A.drawJar = function (c, x, y) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(3, 14, 15, 5, 0, 0, TAU); c.fill();
    c.fillStyle = C.jar; c.strokeStyle = C.ink; c.lineWidth = 2;
    c.beginPath(); c.roundRect(-13, -14, 26, 28, 7); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.roundRect(-9, -9, 4, 16, 2); c.fill();
    c.fillStyle = C.lid; c.beginPath(); c.roundRect(-15, -22, 30, 9, 3); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-8, -3, 16, 9, 2); c.fill(); c.stroke();
    c.restore();
  };
  // 餅乾棒籬笆（一段）
  A.drawFence = function (c, x, y0, y1) {
    c.save();
    for (let y = y0; y < y1; y += 26) {
      c.fillStyle = C.pretzel; c.strokeStyle = C.ink; c.lineWidth = 1.6;
      c.beginPath(); c.roundRect(x - 5, y, 10, 24, 4); c.fill(); c.stroke();
      c.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x - 2 + (k % 2) * 4, y + 5 + k * 7, 1, 0, TAU); c.fill(); }
    }
    c.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
