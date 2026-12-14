// 粉筆放學路：畫法（黑板粉筆塗鴉風：墨綠黑板、木框、彩色粉筆線條有點抖、斜線塗色），含小朋友的表情
(function (root) {
  'use strict';
  const R = root.Route = root.Route || {};
  const TAU = Math.PI * 2;
  const C = R.COLORS = {
    board: '#2f4a3e', board2: '#294236', frame: '#a8713f', frame2: '#8a5a30', chalk: '#f3f1e7',
    kid: { p: '#ff9ec7', b: '#8fd0ff', y: '#ffe27a', g: '#9fe59a' },
    name: { p: '粉紅色', b: '藍色', y: '黃色', g: '綠色' },
    water: '#8fd0ff', skin: '#ffe0c4', ink: '#1f2f28',
  };
  R.TAU = TAU;
  // 固定的抖動（同一個 seed 每格畫面都一樣，不會閃）
  const jit = (seed, k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return (x - Math.floor(x)) - 0.5; };
  R.jit = jit;

  // 粉筆線：畫兩次（一次實、一次偏一點點淡），看起來像粉筆
  function chalkStroke(c, build, col, w, seed) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = 0.92; c.beginPath(); build(c, 0); c.stroke();
    c.globalAlpha = 0.35; c.lineWidth = w * 0.6; c.beginPath(); build(c, 1 + (seed || 0)); c.stroke();
    c.globalAlpha = 1;
  }
  R.chalkStroke = chalkStroke;
  // 抖抖的圓
  function wobbleCircle(c, x, y, r, seed, pass) {
    const n = 18;
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, rr = r + jit(seed + pass * 3, i % n) * r * 0.12; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  }
  R.wobbleCircle = wobbleCircle;
  // 斜線塗色（在 clip 範圍內畫斜線）
  function hatch(c, x, y, w, h, col, gap, alpha) {
    c.save(); c.clip(); c.strokeStyle = col; c.globalAlpha = alpha || 0.55; c.lineWidth = 2;
    for (let k = -h; k < w; k += gap || 5) { c.beginPath(); c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); c.stroke(); }
    c.restore(); c.globalAlpha = 1;
  }
  R.hatch = hatch;

  // 小朋友（腳底在 0,0，高約 34）：mood idle、walk、scared、dizzy 撞到、wet 掉水坑、jump 被車嚇、run 被狗追、home 到家、shy 等待
  R.drawKid = function (c, color, mood, t, seed) {
    const col = C.kid[color], bob = mood === 'walk' ? -Math.abs(Math.sin(t * 10)) * 3 : mood === 'jump' ? -10 - Math.abs(Math.sin(t * 8)) * 4 : mood === 'home' ? -Math.abs(Math.sin(t * 9)) * 8 : 0;
    c.save(); c.translate(0, bob);
    if (mood === 'scared' || mood === 'run') c.translate(Math.sin(t * 50) * 1.2, 0);
    // 身體（三角裙／衣服）斜線塗色
    c.beginPath(); c.moveTo(-9, 0); c.lineTo(0, -20); c.lineTo(9, 0); c.closePath();
    hatch(c, -10, -21, 20, 22, col, 4, 0.8);
    chalkStroke(c, (g, p) => { g.moveTo(-9 + p, 0); g.lineTo(0, -20 + p); g.lineTo(9 - p, 0); g.closePath(); }, col, 2.2, seed);
    // 腳
    const step = mood === 'walk' || mood === 'run' ? Math.sin(t * (mood === 'run' ? 22 : 12)) * 4 : 0;
    chalkStroke(c, g => { g.moveTo(-4, 0); g.lineTo(-4 + step, 6); g.moveTo(4, 0); g.lineTo(4 - step, 6); }, C.chalk, 2, seed);
    // 手
    const arms = mood === 'home' || mood === 'jump' ? [[-14, -24], [14, -24]] : mood === 'scared' || mood === 'run' || mood === 'wet' ? [[-13, -20], [13, -20]] : mood === 'dizzy' ? [[-12, -6], [12, -6]] : mood === 'idle' ? [[-11, -8], [12 + Math.sin(t * 6 + seed) * 2, -22 + Math.cos(t * 6 + seed) * 3]] : [[-11, -8], [11, -8]];
    chalkStroke(c, g => { for (const [ax, ay] of arms) { g.moveTo(ax > 0 ? 4 : -4, -15); g.lineTo(ax, ay); } }, C.chalk, 2, seed);
    // 頭
    c.beginPath(); wobbleCircle(c, 0, -28, 9, seed, 0); c.fillStyle = C.board; c.fill();
    hatch(c, -10, -38, 20, 20, C.skin, 5, 0.35);
    chalkStroke(c, (g, p) => wobbleCircle(g, 0, -28, 9, seed, p), C.chalk, 2, seed);
    // 頭髮（顏色）
    chalkStroke(c, g => { g.moveTo(-8, -32); g.quadraticCurveTo(-4, -41, 0, -36); g.quadraticCurveTo(4, -41, 8, -32); }, col, 2.6, seed);
    if (mood === 'jump') chalkStroke(c, g => { for (let i = -1; i <= 1; i++) { g.moveTo(i * 4, -37); g.lineTo(i * 6, -45); } }, col, 2, seed);
    // 臉
    const face = C.chalk;
    c.fillStyle = face; c.strokeStyle = face; c.lineWidth = 1.6; c.lineCap = 'round';
    const eye = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    if (mood === 'dizzy') { for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 4 - 2, -31); c.lineTo(sx * 4 + 2, -27); c.moveTo(sx * 4 + 2, -31); c.lineTo(sx * 4 - 2, -27); c.stroke(); } c.beginPath(); c.arc(0, -23, 2, 0, TAU); c.stroke(); }
    else if (mood === 'home') { for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 3.6, -28, 2.2, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.beginPath(); c.arc(0, -25, 3.2, 0.1 * Math.PI, 0.9 * Math.PI); c.closePath(); c.fill(); }
    else if (mood === 'scared' || mood === 'jump' || mood === 'run') { for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 3.6, -29, 2.4, 0, TAU); c.stroke(); eye(sx * 3.6, -29, 0.9); } c.beginPath(); c.ellipse(0, -23.5, 2.2, 2.8, 0, 0, TAU); c.fill(); }
    else if (mood === 'wet') { for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 5.5, -30); c.lineTo(sx * 2, -28.5); c.lineTo(sx * 5.5, -27); c.stroke(); } c.beginPath(); c.arc(0, -22, 2.6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else if (mood === 'shy') { eye(-3.6, -28, 1.3); eye(3.6, -28, 1.3); c.beginPath(); c.moveTo(-2, -24); c.lineTo(2, -24); c.stroke(); }
    else { const blink = ((t + seed) % 3.2) < 0.12; if (blink) { c.beginPath(); c.moveTo(-5, -28); c.lineTo(-2, -28); c.moveTo(2, -28); c.lineTo(5, -28); c.stroke(); } else { eye(-3.6, -28, 1.4); eye(3.6, -28, 1.4); } c.beginPath(); c.arc(0, -25.5, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    // 腮紅
    c.globalAlpha = 0.5; c.fillStyle = '#ff9ec7'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 6, -25, 2, 1.2, 0, 0, TAU); c.fill(); } c.globalAlpha = 1;
    // 附加效果
    if (mood === 'dizzy') for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; star(c, Math.cos(a) * 12, -42 + Math.sin(a) * 4, 3, '#ffe27a'); }
    if (mood === 'wet' || mood === 'scared' || mood === 'run') { const k = (t * 2) % 1; c.globalAlpha = 1 - k; drop(c, 11, -38 + k * 10, 2.4, C.water); c.globalAlpha = 1; }
    if (mood === 'wet') for (let i = 0; i < 2; i++) { const k = (t * 1.6 + i * 0.5) % 1; c.globalAlpha = 1 - k; drop(c, (i ? 5 : -5) + (i ? 1 : -1) * k * 6, -24 + k * 16, 1.8, C.water); c.globalAlpha = 1; }
    if (mood === 'walk' && ((t + seed) % 1.6) < 0.8) { c.fillStyle = C.chalk; c.font = '900 10px sans-serif'; c.fillText('♪', 10, -40 - ((t * 20) % 8)); }
    c.restore();
  };
  function star(c, x, y, r, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = col; c.fill(); }
  function drop(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y - r * 1.6); c.quadraticCurveTo(x + r, y - r * 0.2, x, y + r); c.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.6); c.fillStyle = col; c.fill(); }
  R.star = star;

  // 家（門的中心在 0,0）：屋子白粉筆、門是小朋友的顏色；open 0~1 門打開
  R.drawHouse = function (c, color, seed, open) {
    const col = C.kid[color];
    chalkStroke(c, (g, p) => { g.moveTo(-26, 16); g.lineTo(-26 + p, -14); g.lineTo(0, -36 + p); g.lineTo(26, -14); g.lineTo(26 - p, 16); }, C.chalk, 2.4, seed);
    c.beginPath(); c.moveTo(-30, -12); c.lineTo(0, -38); c.lineTo(30, -12); c.closePath(); hatch(c, -30, -38, 60, 27, col, 5, 0.55);
    chalkStroke(c, (g, p) => { g.moveTo(-30, -12 + p); g.lineTo(0, -38); g.lineTo(30, -12 + p); }, col, 2.6, seed);
    // 門
    const ow = 16 * (1 - (open || 0) * 0.8);
    c.beginPath(); c.rect(-8, -6, ow, 22); hatch(c, -8, -6, 16, 22, col, 3, 0.95);
    chalkStroke(c, g => { g.rect(-8, -6, 16, 22); }, col, 2, seed);
    c.fillStyle = C.chalk; c.beginPath(); c.arc(-8 + ow - 4, 6, 1.4, 0, TAU); c.fill();
    // 窗
    chalkStroke(c, g => { g.rect(12, -6, 9, 9); g.moveTo(16.5, -6); g.lineTo(16.5, 3); }, C.chalk, 1.6, seed);
  };
  // 圍牆（矩形）：粉筆磚牆
  R.drawWall = function (c, w, seed) {
    c.beginPath(); c.rect(w.x, w.y, w.w, w.h); hatch(c, w.x, w.y, w.w, w.h, '#e0a27a', 6, 0.35);
    chalkStroke(c, (g, p) => { g.rect(w.x + p * 0.5, w.y, w.w, w.h); }, C.chalk, 2.2, seed);
    chalkStroke(c, g => { for (let x = w.x + 22; x < w.x + w.w; x += 22) { g.moveTo(x, w.y); g.lineTo(x, w.y + w.h / 2); g.moveTo(x - 11, w.y + w.h / 2); g.lineTo(x - 11, w.y + w.h); } g.moveTo(w.x, w.y + w.h / 2); g.lineTo(w.x + w.w, w.y + w.h / 2); }, C.chalk, 1.2, seed);
  };
  R.drawPuddle = function (c, p, seed) {
    c.beginPath(); c.ellipse(p.x, p.y, p.r, p.r * 0.75, 0, 0, TAU); hatch(c, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, C.water, 5, 0.5);
    chalkStroke(c, (g, q) => { g.ellipse(p.x + q, p.y, p.r, p.r * 0.75, 0, 0, TAU); }, C.water, 2.2, seed);
    chalkStroke(c, g => { g.arc(p.x - p.r * 0.3, p.y - p.r * 0.1, p.r * 0.35, Math.PI * 1.1, Math.PI * 1.6); }, C.chalk, 1.6, seed);
  };
  // 車（中心 0,0，朝右；dir -1 朝左）
  R.drawCar = function (c, w, h, dir, t) {
    c.save(); c.scale(dir, 1);
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 8); hatch(c, -w / 2, -h / 2, w, h, '#ff8a6b', 4, 0.7);
    chalkStroke(c, (g, p) => g.roundRect(-w / 2 + p * 0.5, -h / 2, w, h, 8), C.chalk, 2.2, 3);
    chalkStroke(c, g => { g.rect(-w * 0.15, -h / 2 + 4, w * 0.35, h - 8); }, C.chalk, 1.6, 3);
    c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(w / 2 - 4, -h / 2 + 6, 3, 0, TAU); c.arc(w / 2 - 4, h / 2 - 6, 3, 0, TAU); c.fill();
    // 速度線
    chalkStroke(c, g => { for (let i = -1; i <= 1; i++) { const k = (t * 3 + i * 0.3) % 1; g.moveTo(-w / 2 - 6 - k * 10, i * 8); g.lineTo(-w / 2 - 16 - k * 10, i * 8); } }, C.chalk, 1.5, 3);
    c.restore();
  };
  // 小狗（中心 0,0，朝右；dir -1 朝左）：bark 吠叫
  R.drawDog = function (c, dir, t, bark) {
    c.save(); c.scale(dir, 1); c.translate(0, -Math.abs(Math.sin(t * 9)) * 2);
    c.beginPath(); c.ellipse(-2, 0, 13, 8, 0, 0, TAU); hatch(c, -15, -8, 26, 16, '#d9a066', 4, 0.6);
    chalkStroke(c, (g, p) => g.ellipse(-2 + p * 0.5, 0, 13, 8, 0, 0, TAU), C.chalk, 2, 5);
    c.beginPath(); c.arc(12, -7, 7, 0, TAU); c.fillStyle = C.board; c.fill(); hatch(c, 5, -14, 14, 14, '#d9a066', 4, 0.6);
    chalkStroke(c, g => { g.arc(12, -7, 7, 0, TAU); g.moveTo(8, -12); g.lineTo(5, -4); g.moveTo(-15, -2); g.lineTo(-20, -8 + Math.sin(t * 20) * 3); }, C.chalk, 2, 5);
    const step = Math.sin(t * 14) * 3;
    chalkStroke(c, g => { for (const x of [-10, -4, 4, 9]) { g.moveTo(x, 6); g.lineTo(x + (x > 0 ? step : -step), 12); } }, C.chalk, 1.8, 5);
    c.fillStyle = C.chalk; c.beginPath(); c.arc(14, -9, 1.4, 0, TAU); c.fill(); c.beginPath(); c.arc(19, -6, 1.6, 0, TAU); c.fill();
    if (bark) chalkStroke(c, g => { g.moveTo(17, -2); g.lineTo(21, 1); g.lineTo(17, 2); }, '#ff8a6b', 1.6, 5);
    c.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
