// 玩具砲台大進擊：畫法（玩具桌遊風：塑膠亮面小兵、木頭積木城堡、塑膠拱門、綠色絨布棋盤），含國王與小隊長的表情
(function (root) {
  'use strict';
  const T = root.Toy = root.Toy || {};
  const C = T.COLORS = {
    felt: '#4caf6e', felt2: '#3f9a5f', wood: '#c98b4f', wood2: '#a86e38', woodDark: '#7a4a22', ink: '#2b2233',
    blue: '#2f7fe0', blue2: '#1f5fb0', blueHi: '#9fd0ff', red: '#e5483d', red2: '#b3302a', redHi: '#ffb0a8',
    gold: '#ffcc33', skin: '#ffd9b8', gateGood: '#38c172', gateBad: '#e5483d', shade: 'rgba(20,40,20,.28)',
    blocks: ['#f4c542', '#ef7f5c', '#6fb7e8', '#9bd36a', '#c69be8'],
  };
  const TAU = Math.PI * 2;
  T.TAU = TAU;
  function shape(ctx, f, fill, lw) { ctx.beginPath(); f(ctx); ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.stroke(); } }
  function shadow(ctx, x, y, rx, ry) { ctx.fillStyle = C.shade; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
  function dot(ctx, x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
  function line(ctx, f, w, col) { ctx.beginPath(); f(ctx); ctx.lineWidth = w; ctx.strokeStyle = col || C.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  T.shape = shape; T.dot = dot; T.line = line; T.shadow = shadow;
  function drop(ctx, x, y, r, col) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.6); ctx.quadraticCurveTo(x + r, y - r * 0.2, x, y + r); ctx.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.6); ctx.fillStyle = col; ctx.fill(); }

  // 塑膠小兵（腳底在 0,0，高約 16）：藍兵衝鋒、紅兵生氣或害怕；step 0/1 跑步兩格
  T.drawSoldier = function (ctx, team, step, mood) {
    const body = team === 'blue' ? C.blue : C.red, dark = team === 'blue' ? C.blue2 : C.red2, hi = team === 'blue' ? C.blueHi : C.redHi;
    shadow(ctx, 0, 0, 6, 2);
    const k = step ? 1 : -1;
    shape(ctx, c => { c.roundRect(-4.5 + k, -5, 3.5, 5, 1.5); c.roundRect(1 - k, -5, 3.5, 5, 1.5); }, dark);
    shape(ctx, c => c.ellipse(0, -9, 5.5, 6, 0, 0, TAU), body, 1.2);
    shape(ctx, c => c.arc(0, -17, 5.2, 0, TAU), body, 1.2);
    dot(ctx, -1.8, -19, 1.6, hi);
    // 頭盔／角盔
    if (team === 'blue') shape(ctx, c => { c.arc(0, -18, 5.6, Math.PI, 0); c.closePath(); }, dark);
    else { shape(ctx, c => { c.moveTo(-5, -19); c.lineTo(-7, -25); c.lineTo(-2.5, -21); c.closePath(); c.moveTo(5, -19); c.lineTo(7, -25); c.lineTo(2.5, -21); c.closePath(); }, '#f3e3c3'); }
    // 臉
    dot(ctx, -1.9, -16.5, 0.95, C.ink); dot(ctx, 1.9, -16.5, 0.95, C.ink);
    if (mood === 'scared') { dot(ctx, 0, -14, 1.1, C.ink); dot(ctx, 5.5, -21, 1, '#bfe8ff'); }
    else if (team === 'red') line(ctx, c => { c.moveTo(-3.2, -19.2); c.lineTo(-0.8, -18); c.moveTo(3.2, -19.2); c.lineTo(0.8, -18); }, 0.9);
    else line(ctx, c => { c.moveTo(-1.6, -14.3); c.quadraticCurveTo(0, -13, 1.6, -14.3); }, 0.9);
  };

  // 國王（腳底在 0,0，高約 50）：smug 得意、angry 生氣大喊、panic 慌張冒汗、cry 大哭
  T.drawKing = function (ctx, x, y, s, mood, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (mood === 'panic') ctx.translate(Math.sin(t * 45) * 1.2, 0);
    if (mood === 'angry') ctx.translate(0, -Math.abs(Math.sin(t * 14)) * 2);
    shadow(ctx, 0, 0, 14, 3);
    shape(ctx, c => { c.moveTo(-15, 0); c.quadraticCurveTo(-17, -26, 0, -28); c.quadraticCurveTo(17, -26, 15, 0); c.closePath(); }, C.red, 2);
    shape(ctx, c => c.rect(-15, -9, 30, 5), '#f3e3c3', 1.5);
    // 手
    const arms = mood === 'smug' ? [[-6, -16], [6, -16]] : mood === 'angry' ? [[-20, -30], [18, -22]] : mood === 'panic' ? [[-20, -34], [20, -34]] : [[-12, -34], [12, -34]];
    for (const [ax, ay] of arms) shape(ctx, c => c.arc(ax, ay, 4.5, 0, TAU), C.skin, 1.5);
    // 頭
    shape(ctx, c => c.arc(0, -40, 15, 0, TAU), C.skin, 2);
    // 鬍子
    shape(ctx, c => { c.moveTo(-12, -36); c.quadraticCurveTo(0, -18, 12, -36); c.quadraticCurveTo(0, -30, -12, -36); }, '#f5f0e6', 1.2);
    // 王冠
    shape(ctx, c => { c.moveTo(-12, -51); c.lineTo(-13, -64); c.lineTo(-6, -57); c.lineTo(0, -67); c.lineTo(6, -57); c.lineTo(13, -64); c.lineTo(12, -51); c.closePath(); }, C.gold, 2);
    dot(ctx, 0, -58, 2, C.red);
    // 眼睛與嘴
    const ey = -43;
    if (mood === 'smug') { for (const sx of [-1, 1]) { line(ctx, c => { c.moveTo(sx * 9, ey - 1); c.lineTo(sx * 3, ey - 1); }, 2); } line(ctx, c => { c.moveTo(-9, ey - 6); c.lineTo(-3, ey - 4); }, 1.6); line(ctx, c => { c.moveTo(3, ey - 3); c.quadraticCurveTo(6, ey - 8, 9, ey - 6); }, 1.6); }
    else if (mood === 'angry') { dot(ctx, -5, ey, 2.2, C.ink); dot(ctx, 5, ey, 2.2, C.ink); line(ctx, c => { c.moveTo(-10, ey - 7); c.lineTo(-2, ey - 3); c.moveTo(10, ey - 7); c.lineTo(2, ey - 3); }, 2.2); shape(ctx, c => c.ellipse(0, -31, 5, 4 + Math.abs(Math.sin(t * 14)) * 2, 0, 0, TAU), '#7a2e3a', 1.2); }
    else if (mood === 'panic') { for (const sx of [-1, 1]) { shape(ctx, c => c.arc(sx * 5.5, ey, 4.2, 0, TAU), '#fff', 1.3); dot(ctx, sx * 5.5, ey, 1.4, C.ink); } shape(ctx, c => c.ellipse(0, -31, 4, 5, 0, 0, TAU), '#7a2e3a', 1.2); const k = (t * 2) % 1; ctx.globalAlpha = 1 - k; drop(ctx, 14, -52 + k * 10, 3, '#8fd3f4'); drop(ctx, -15, -48 + k * 8, 2.5, '#8fd3f4'); ctx.globalAlpha = 1; }
    else { // cry
      for (const sx of [-1, 1]) line(ctx, c => { c.moveTo(sx * 8, ey - 2); c.lineTo(sx * 3, ey); c.lineTo(sx * 8, ey + 2); }, 2);
      shape(ctx, c => { c.ellipse(0, -30, 6, 4 + Math.abs(Math.sin(t * 20)) * 2, 0, 0, TAU); }, '#7a2e3a', 1.2);
      for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (t * 1.8 + i * 0.5) % 1; ctx.globalAlpha = 1 - k; drop(ctx, sx * (10 + k * 10), ey + 4 + k * 18, 2.6, '#8fd3f4'); } ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  // 我方小隊長坐在砲台上（腳底在 0,0）：go 衝啊、happy 開心、worry 擔心、ouch 被打到、cheer 歡呼、cry 哭
  T.drawCaptain = function (ctx, x, y, s, mood, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (mood === 'cheer') ctx.translate(0, -Math.abs(Math.sin(t * 9)) * 6);
    if (mood === 'ouch' || mood === 'worry') ctx.translate(Math.sin(t * 50) * (mood === 'ouch' ? 2 : 0.6), 0);
    shape(ctx, c => { c.moveTo(-10, 0); c.quadraticCurveTo(-12, -20, 0, -21); c.quadraticCurveTo(12, -20, 10, 0); c.closePath(); }, C.blue, 1.8);
    const arms = mood === 'cheer' ? [[-14, -30], [14, -30]] : mood === 'go' ? [[-12, -12], [13, -30]] : mood === 'worry' || mood === 'ouch' ? [[-12, -26], [12, -26]] : [[-12, -12], [12, -12]];
    for (const [ax, ay] of arms) shape(ctx, c => c.arc(ax, ay, 3.6, 0, TAU), C.skin, 1.3);
    shape(ctx, c => c.arc(0, -30, 11, 0, TAU), C.skin, 1.8);
    shape(ctx, c => { c.arc(0, -32, 11.5, Math.PI, 0); c.lineTo(13, -31); c.lineTo(-13, -31); c.closePath(); }, C.blue2, 1.8);
    dot(ctx, 0, -40, 2.4, C.gold);
    const ey = -29;
    if (mood === 'cheer' || mood === 'happy') { for (const sx of [-1, 1]) line(ctx, c => { c.moveTo(sx * 5 - 2.5, ey + 1); c.quadraticCurveTo(sx * 5, ey - 3, sx * 5 + 2.5, ey + 1); }, 1.8); shape(ctx, c => { c.moveTo(-4, -24); c.quadraticCurveTo(0, -17, 4, -24); c.closePath(); }, '#7a2e3a'); }
    else if (mood === 'worry' || mood === 'ouch') { for (const sx of [-1, 1]) { shape(ctx, c => c.arc(sx * 4.5, ey, 3, 0, TAU), '#fff', 1); dot(ctx, sx * 4.5, ey, 1.1, C.ink); } line(ctx, c => { for (let i = 0; i <= 4; i++) c.lineTo(-4 + i * 2, -22 + (i % 2 ? -1 : 1)); }, 1.3); const k = (t * 2) % 1; ctx.globalAlpha = 1 - k; drop(ctx, 12, -38 + k * 8, 2.4, '#8fd3f4'); ctx.globalAlpha = 1; }
    else if (mood === 'cry') { for (const sx of [-1, 1]) line(ctx, c => { c.moveTo(sx * 6, ey - 2); c.lineTo(sx * 2.5, ey); c.lineTo(sx * 6, ey + 2); }, 1.6); shape(ctx, c => c.ellipse(0, -22, 3.5, 3, 0, 0, TAU), '#7a2e3a'); for (const sx of [-1, 1]) { const k = (t * 1.8) % 1; ctx.globalAlpha = 1 - k; drop(ctx, sx * (7 + k * 6), ey + 3 + k * 12, 2, '#8fd3f4'); } ctx.globalAlpha = 1; }
    else { dot(ctx, -4.5, ey, 1.8, C.ink); dot(ctx, 4.5, ey, 1.8, C.ink); line(ctx, c => { c.moveTo(-6.5, ey - 5); c.lineTo(-2.5, ey - 3.5); c.moveTo(6.5, ey - 5); c.lineTo(2.5, ey - 3.5); }, 1.5); shape(ctx, c => c.ellipse(0, -22, 3.5, 2.5 + (mood === 'go' ? Math.abs(Math.sin(t * 16)) * 1.5 : 0), 0, 0, TAU), '#7a2e3a'); }
    ctx.restore();
  };

  // 砲台（底部中心在 0,0）：recoil 0~1 後座力
  T.drawCannon = function (ctx, x, y, recoil) {
    ctx.save(); ctx.translate(x, y);
    shadow(ctx, 0, 4, 34, 7);
    shape(ctx, c => c.roundRect(-10, -50 + recoil * 6, 20, 40, 7), C.blue, 2);
    shape(ctx, c => c.roundRect(-13, -54 + recoil * 6, 26, 9, 4), C.blue2, 2);
    dot(ctx, -4, -40 + recoil * 6, 2.5, C.blueHi);
    shape(ctx, c => c.roundRect(-26, -20, 52, 18, 8), C.wood, 2);
    for (const sx of [-1, 1]) { shape(ctx, c => c.arc(sx * 20, -2, 9, 0, TAU), C.woodDark, 2); dot(ctx, sx * 20, -2, 3, C.gold); }
    ctx.restore();
  };

  // 拱門（中心 x、y 是門的線）：good 綠色、bad 紅色；text 顯示 ×3、+20、−12
  T.drawGate = function (ctx, x, y, w, op, text, flash) {
    const col = op === '-' ? C.gateBad : C.gateGood, dark = op === '-' ? C.red2 : '#258a50';
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = op === '-' ? 'rgba(229,72,61,.22)' : 'rgba(56,193,114,.22)';
    ctx.fillRect(-w / 2, -6, w, 12);
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 4})`; ctx.fillRect(-w / 2, -8, w, 16); }
    for (const sx of [-1, 1]) { shape(ctx, c => c.roundRect(sx * w / 2 - 5, -26, 10, 32, 4), dark, 2); dot(ctx, sx * w / 2 - 1.5, -20, 1.8, 'rgba(255,255,255,.6)'); }
    shape(ctx, c => c.roundRect(-w / 2 - 6, -40, w + 12, 20, 8), col, 2);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w / 2, -37, w, 4);
    ctx.font = '900 16px -apple-system, "PingFang TC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.strokeText(text, 0, -29); ctx.fillStyle = '#fff'; ctx.fillText(text, 0, -29);
    ctx.restore();
  };

  // 積木城堡（中心 x、底 y、寬 w）：dmg 0~1 越大掉越多積木；穩定隨機看 seed
  T.drawCastle = function (ctx, x, y, w, dmg, t) {
    ctx.save(); ctx.translate(x, y);
    const bw = w / 6, bh = 16, rows = 4;
    shadow(ctx, 0, 2, w * 0.56, 8);
    let i = 0;
    for (let r = 0; r < rows; r++) for (let k = 0; k < 6; k++, i++) {
      const gone = ((i * 37 + 11) % 24) / 24 < dmg - 0.15 && r >= 1;
      if (gone) continue;
      const bx = -w / 2 + k * bw + (r % 2 ? bw * 0.1 : 0), by = -(r + 1) * bh;
      shape(ctx, c => c.roundRect(bx + 1, by + 1, bw - 2, bh - 2, 3), C.blocks[(i * 3 + r) % C.blocks.length], 1.8);
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx + 3, by + 3, bw - 6, 3);
    }
    // 城垛
    for (let k = 0; k < 6; k += 1) { if (((k * 13 + 5) % 10) / 10 < dmg - 0.3) continue; if (k % 2) continue; shape(ctx, c => c.roundRect(-w / 2 + k * bw + 2, -rows * bh - 14, bw - 4, 14, 3), C.wood, 1.8); }
    // 門
    shape(ctx, c => { c.moveTo(-14, 0); c.lineTo(-14, -18); c.arc(0, -18, 14, Math.PI, 0); c.lineTo(14, 0); c.closePath(); }, C.woodDark, 2);
    // 旗子
    line(ctx, c => { c.moveTo(w / 2 - 12, -rows * bh - 14); c.lineTo(w / 2 - 12, -rows * bh - 44); }, 2.5);
    shape(ctx, c => { c.moveTo(w / 2 - 12, -rows * bh - 44); c.quadraticCurveTo(w / 2 + 4, -rows * bh - 40 + Math.sin(t * 6) * 3, w / 2 + 14, -rows * bh - 38); c.lineTo(w / 2 - 12, -rows * bh - 30); c.closePath(); }, C.red, 1.5);
    ctx.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
