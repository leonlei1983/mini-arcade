// 叭叭停車場：畫法（晴天早晨俯視扁平插畫：淺灰柏油、白格線、軟糖色小車；車頭燈就是眼睛，保險桿是嘴），含車子和管理員阿伯的表情
(function (root) {
  'use strict';
  const P = root.Park = root.Park || {};
  const TAU = Math.PI * 2;
  const C = P.COLORS = {
    ink: '#2d2a3a', asphalt: '#b9bcc6', asphalt2: '#aeb1bc', line: '#f6f4ee', road: '#8d909c', grass: '#9ed37a', grass2: '#8cc66a', sky: '#ffe6a8',
    cars: ['#ff6b6b', '#ffb347', '#ffd93d', '#6bcb77', '#4d96ff', '#9b72cf', '#ff8fb1', '#2ec4b6'],
    glass: '#cfeafd', cone: '#ff8a3d', skin: '#ffd6b0', uniform: '#3d7bd9',
  };
  P.TAU = TAU;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function fillStroke(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = C.ink; c.lineJoin = 'round'; c.stroke(); } }
  function dot(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
  P.shade = shade;

  // 一台車（車頭朝上，中心 0,0）：W 寬、L 長、mood：idle 眨眼、sleepy 睡、happy 開心、angry 生氣叭叭、shock 嚇到、worry 擔心
  P.drawCar = function (c, W, L, color, mood, t, opt) {
    opt = opt || {};
    const bus = opt.bus, ink = C.ink, lw = Math.max(1.6, W * 0.06);
    // 影子
    c.fillStyle = 'rgba(40,40,60,.22)'; rr(c, -W / 2 + 2, -L / 2 + 4, W, L, W * 0.3); c.fill();
    // 輪胎
    c.fillStyle = ink;
    for (const sy of bus ? [-0.34, 0.34] : [-0.3, 0.3]) for (const sx of [-1, 1]) { rr(c, sx * W / 2 - (sx > 0 ? W * 0.12 : -W * 0.12) - W * 0.08, sy * L - W * 0.14, W * 0.16, W * 0.28, 3); c.fill(); }
    // 車身
    rr(c, -W / 2, -L / 2, W, L, W * 0.3); fillStroke(c, color, lw);
    c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, -W / 2 + W * 0.12, -L / 2 + W * 0.12, W * 0.18, L - W * 0.24, W * 0.1); c.fill();
    if (bus) {
      // 公車：車頂一長條窗戶
      rr(c, -W * 0.3, -L / 2 + W * 0.75, W * 0.6, L - W * 1.1, W * 0.12); fillStroke(c, C.glass, lw * 0.8);
      c.strokeStyle = shade(color, 0.7); c.lineWidth = lw * 0.6;
      for (let k = 1; k < 4; k++) { const y = -L / 2 + W * 0.75 + (L - W * 1.1) * k / 4; c.beginPath(); c.moveTo(-W * 0.3, y); c.lineTo(W * 0.3, y); c.stroke(); }
    } else {
      // 擋風玻璃＋車頂
      c.beginPath(); c.moveTo(-W * 0.32, -L / 2 + W * 0.62); c.quadraticCurveTo(0, -L / 2 + W * 0.48, W * 0.32, -L / 2 + W * 0.62); c.lineTo(W * 0.28, -L / 2 + W * 0.9); c.lineTo(-W * 0.28, -L / 2 + W * 0.9); c.closePath(); fillStroke(c, C.glass, lw * 0.8);
      rr(c, -W * 0.3, -L / 2 + W * 0.94, W * 0.6, L - W * 1.5, W * 0.14); fillStroke(c, shade(color, 0.86), lw * 0.8);
      rr(c, -W * 0.27, L / 2 - W * 0.5, W * 0.54, W * 0.18, W * 0.06); fillStroke(c, C.glass, lw * 0.6);
    }
    // 臉：車頭燈眼睛、保險桿嘴
    const ey = -L / 2 + W * 0.2, ex = W * 0.27, er = W * 0.17;
    const blink = mood === 'idle' && ((t + (opt.ph || 0)) % 3.4) < 0.12;
    for (const sx of [-1, 1]) {
      const x = sx * ex;
      if (mood === 'sleepy' || blink) { c.beginPath(); c.arc(x, ey, er * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = lw; c.strokeStyle = ink; c.stroke(); continue; }
      if (mood === 'happy') { c.beginPath(); c.arc(x, ey + er * 0.4, er * 0.8, 1.15 * Math.PI, 1.85 * Math.PI); c.lineWidth = lw * 1.1; c.strokeStyle = ink; c.stroke(); continue; }
      const big = mood === 'shock' ? 1.3 : 1;
      c.beginPath(); c.arc(x, ey, er * big, 0, TAU); fillStroke(c, '#fffbe8', lw * 0.8);
      const look = opt.look || 0, pr = er * (mood === 'shock' ? 0.35 : 0.5);
      dot(c, x + look * er * 0.3, ey - er * 0.25, pr, ink);
      dot(c, x + look * er * 0.3 - pr * 0.35, ey - er * 0.25 - pr * 0.35, pr * 0.35, '#fff');
      if (mood === 'angry') { c.beginPath(); c.moveTo(x - sx * er * 1.1, ey - er * 1.3); c.lineTo(x + sx * er * 0.9, ey - er * 0.6); c.lineWidth = lw * 1.2; c.strokeStyle = ink; c.stroke(); }
      if (mood === 'worry') { c.beginPath(); c.moveTo(x - sx * er * 1.0, ey - er * 0.7); c.lineTo(x + sx * er * 0.8, ey - er * 1.3); c.lineWidth = lw; c.strokeStyle = ink; c.stroke(); }
    }
    // 嘴（車頭最前緣）
    const my = -L / 2 + W * 0.06;
    c.lineWidth = lw; c.strokeStyle = ink; c.lineCap = 'round';
    if (mood === 'angry') { rr(c, -W * 0.16, my - W * 0.07, W * 0.32, W * 0.1, 3); fillStroke(c, '#7a2e3a', lw * 0.6); }
    else if (mood === 'shock') { c.beginPath(); c.ellipse(0, my - W * 0.02, W * 0.07, W * 0.05, 0, 0, TAU); fillStroke(c, '#7a2e3a', lw * 0.6); }
    else if (mood === 'happy') { c.beginPath(); c.moveTo(-W * 0.14, my - W * 0.06); c.quadraticCurveTo(0, my + W * 0.06, W * 0.14, my - W * 0.06); c.closePath(); fillStroke(c, '#7a2e3a', lw * 0.6); }
    else if (mood === 'worry') { c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(-W * 0.12 + i * W * 0.06, my - W * 0.03 + (i % 2 ? -1 : 1) * W * 0.02); c.stroke(); }
    else if (mood === 'sleepy') { dot(c, W * 0.05, my - W * 0.03, W * 0.04, '#7a2e3a'); }
    else { c.beginPath(); c.moveTo(-W * 0.09, my - W * 0.05); c.quadraticCurveTo(0, my, W * 0.09, my - W * 0.05); c.stroke(); }
    // 臉紅
    if (mood === 'angry') { c.fillStyle = 'rgba(255,40,40,.35)'; rr(c, -W / 2 + 2, -L / 2 + 2, W - 4, W * 0.55, W * 0.28); c.fill(); }
    else { c.fillStyle = 'rgba(255,120,140,.45)'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * W * 0.38, ey + er * 1.2, W * 0.07, W * 0.045, 0, 0, TAU); c.fill(); } }
  };

  // 三角錐（中心 0,0，大小 s）
  P.drawCone = function (c, s) {
    c.fillStyle = 'rgba(40,40,60,.2)'; c.beginPath(); c.ellipse(2, s * 0.32, s * 0.36, s * 0.12, 0, 0, TAU); c.fill();
    rr(c, -s * 0.36, s * 0.18, s * 0.72, s * 0.16, 3); fillStroke(c, C.cone, 1.8);
    c.beginPath(); c.moveTo(-s * 0.24, s * 0.2); c.lineTo(0, -s * 0.38); c.lineTo(s * 0.24, s * 0.2); c.closePath(); fillStroke(c, C.cone, 1.8);
    c.beginPath(); c.moveTo(-s * 0.15, 0); c.lineTo(s * 0.15, 0); c.lineTo(s * 0.1, -s * 0.1); c.lineTo(-s * 0.1, -s * 0.1); c.closePath(); c.fillStyle = '#fff'; c.fill();
  };

  // 管理員阿伯（站在崗亭旁，腳底 0,0）：idle 吹哨、facepalm 摀臉、cheer 舉手歡呼、point 指方向
  P.drawGuard = function (c, x, y, s, mood, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (mood === 'cheer') c.translate(0, -Math.abs(Math.sin(t * 9)) * 6);
    c.fillStyle = 'rgba(40,40,60,.25)'; c.beginPath(); c.ellipse(0, 0, 14, 4, 0, 0, TAU); c.fill();
    rr(c, -12, -30, 24, 30, 10); fillStroke(c, C.uniform, 2);
    c.fillStyle = '#ffd93d'; rr(c, -12, -18, 24, 4, 2); c.fill();
    const arms = mood === 'cheer' ? [[-16, -46], [16, -46]] : mood === 'facepalm' ? [[-15, -20], [3, -42]] : mood === 'point' ? [[-15, -20], [22, -34]] : [[-15, -20], [8, -38]];
    for (const [ax, ay] of arms) { c.beginPath(); c.arc(ax, ay, 4.5, 0, TAU); fillStroke(c, C.skin, 1.6); }
    c.beginPath(); c.arc(0, -42, 13, 0, TAU); fillStroke(c, C.skin, 2);
    // 帽子
    c.beginPath(); c.moveTo(-14, -48); c.quadraticCurveTo(0, -64, 14, -48); c.closePath(); fillStroke(c, C.uniform, 2);
    rr(c, -16, -50, 32, 5, 2); fillStroke(c, '#2a5bb0', 1.6); dot(c, 0, -55, 2.4, '#ffd93d');
    // 鬍子
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-4, -36, 5, 2.6, 0.2, 0, TAU); c.ellipse(4, -36, 5, 2.6, -0.2, 0, TAU); c.fill();
    c.lineWidth = 1.8; c.strokeStyle = C.ink; c.lineCap = 'round';
    if (mood === 'facepalm') { c.beginPath(); c.moveTo(-8, -43); c.lineTo(-3, -42); c.stroke(); dot(c, 7, -30, 2, '#7a2e3a'); }
    else if (mood === 'cheer') { for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 5, -42, 3, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); } c.beginPath(); c.ellipse(0, -31, 4, 3.5, 0, 0, TAU); c.fillStyle = '#7a2e3a'; c.fill(); }
    else { dot(c, -5, -43, 1.8, C.ink); dot(c, 5, -43, 1.8, C.ink); }
    if (mood === 'idle') { // 哨子
      c.save(); c.translate(3, -32); c.rotate(-0.3); rr(c, 0, -2, 9, 5, 2); fillStroke(c, '#c0c4cc', 1.2); c.restore();
      if ((t % 2.4) < 0.4) { c.strokeStyle = C.ink; c.lineWidth = 1.5; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(15 + k * 2, -38 - k * 5); c.lineTo(21 + k * 2, -40 - k * 6); c.stroke(); } }
    }
    c.restore();
  };

  // 對話泡泡（字）
  P.bubble = function (c, x, y, text, size, fill) {
    c.font = `900 ${size}px -apple-system, "PingFang TC", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + size * 0.9, h = size * 1.5;
    rr(c, x - w / 2, y - h / 2, w, h, h / 2); fillStroke(c, fill || '#fff', 2);
    c.fillStyle = C.ink; c.fillText(text, x, y + 1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
