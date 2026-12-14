// 古宅三扇門：角色與道具畫法（月夜古宅漫畫風：粗深紫線、硬投影、誇張表情）：主角、怪物、鯊魚、寶箱、門、線索
(function (root) {
  'use strict';
  const D = root.Doors = root.Doors || {};
  const C = D.COLORS = {
    ink: '#1c1430', shade: 'rgba(10,5,20,.5)', wall: '#3b2a5c', wall2: '#46336b', wains: '#2e2148', floor: '#2a1f42', carpet: '#7a2e4a', carpet2: '#5e2139',
    door: '#7b5236', door2: '#5f3d27', frame: '#a58ac9', frame2: '#7d62a6', plate: '#f3e3c3', gold: '#ffcf33', candle: '#ffcf6b', moon: '#efe6ff',
    skin: '#ffe0c4', coat: '#ff9f43', coat2: '#e07f22', hair: '#6b3f26', blush: '#ff8a8a', mouth: '#7a2e3a',
    fire: '#ff7a1a', fire2: '#ffd23f', water: '#4fb3ff', water2: '#2f7fd1', monster: '#7d4fc9', monster2: '#5f37a3', shark: '#7c8fa6',
  };
  const TAU = Math.PI * 2;
  D.TAU = TAU;

  // 漫畫紙片：硬投影＋填色＋粗邊
  function ink(ctx, path, fill, lw, noShadow) {
    if (!noShadow) { ctx.save(); ctx.translate(3, 4); path(ctx); ctx.fillStyle = C.shade; ctx.fill(); ctx.restore(); }
    path(ctx); ctx.fillStyle = fill; ctx.fill();
    if (lw !== 0) { ctx.lineWidth = lw || 3; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  }
  D.ink = ink;
  const P = f => c => { c.beginPath(); f(c); };
  function circ(ctx, x, y, r, fill, lw) { ink(ctx, P(c => c.arc(x, y, r, 0, TAU)), fill, lw, true); }
  function dot(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
  function stroke(ctx, f, w, col) { ctx.beginPath(); f(ctx); ctx.lineWidth = w; ctx.strokeStyle = col || C.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  D.dot = dot; D.stroke = stroke;
  function drop(ctx, x, y, r, col) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.6); ctx.quadraticCurveTo(x + r, y - r * 0.2, x, y + r); ctx.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.6); ctx.fillStyle = col; ctx.fill(); }
  D.drop = drop;

  // 漫畫字：白字粗框
  D.word = function (ctx, x, y, text, size, fill, rot) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    ctx.font = `900 ${size}px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.28; ctx.strokeStyle = C.ink; ctx.strokeText(text, 0, 0);
    ctx.fillStyle = fill || '#fff'; ctx.fillText(text, 0, 0); ctx.restore();
  };
  // 對話框
  D.bubble = function (ctx, x, y, text, size, tail) {
    ctx.font = `900 ${size}px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif`;
    const w = ctx.measureText(text).width + size * 1.2, h = size * 1.8, tx = tail || 0;
    ink(ctx, P(c => { c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.45); c.moveTo(x + tx - 7, y + h / 2 - 1); c.lineTo(x + tx * 1.6, y + h / 2 + 12); c.lineTo(x + tx + 7, y + h / 2 - 1); }), '#fff', 2.5);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + tx - 6, y + h / 2 - 4, 12, 5);
    ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 1);
  };

  // ---------------- 主角：提燈的小探險家（腳底在 0,0，高約 92） ----------------
  // mood：idle think walk scared burnt panic faint fall cheer relieved hush nervous
  D.drawHero = function (ctx, x, y, s, mood, t, face) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (face || 1), s);
    let bob = 0, lean = 0;
    if (mood === 'idle' || mood === 'think' || mood === 'nervous') bob = Math.sin(t * 3) * 1.2;
    if (mood === 'walk' || mood === 'hush') bob = -Math.abs(Math.sin(t * 12)) * 3;
    if (mood === 'panic') { bob = -Math.abs(Math.sin(t * 22)) * 5; lean = -0.15; }
    if (mood === 'cheer') bob = -Math.abs(Math.sin(t * 8)) * 12;
    if (mood === 'scared' || mood === 'nervous') ctx.translate(Math.sin(t * 55) * (mood === 'scared' ? 1.8 : 0.7), 0);
    if (mood === 'faint') { ctx.rotate(-1.35); ctx.translate(-8, -6); }
    ctx.translate(0, bob); ctx.rotate(lean);
    const burnt = mood === 'burnt';
    // 腳
    const run = mood === 'panic' || mood === 'walk' || mood === 'hush' ? Math.sin(t * (mood === 'panic' ? 26 : 13)) * 6 : 0;
    ink(ctx, P(c => { c.roundRect(-11 + run, -7, 9, 9, 3); c.roundRect(2 - run, -7, 9, 9, 3); }), burnt ? '#2a2320' : C.ink, 2);
    // 外套
    ink(ctx, P(c => { c.moveTo(-16, -4); c.quadraticCurveTo(-19, -38, 0, -40); c.quadraticCurveTo(19, -38, 16, -4); c.closePath(); }), burnt ? '#4a3a32' : C.coat);
    if (!burnt) { stroke(ctx, c => { c.moveTo(0, -36); c.lineTo(0, -6); }, 2.2, C.coat2); dot(ctx, -4, -26, 1.8, C.ink); dot(ctx, -4, -16, 1.8, C.ink); }
    // 手＋提燈
    let la = [-20, -24], ra = [20, -24];
    if (mood === 'cheer') { la = [-24, -56]; ra = [24, -56]; }
    if (mood === 'scared' || mood === 'panic') { la = [-24, -48]; ra = [24, -48]; }
    if (mood === 'think') ra = [8, -44];
    if (mood === 'hush') ra = [4, -47];
    if (mood === 'relieved') ra = [12, -62];
    const lantern = mood !== 'cheer' && mood !== 'panic' && mood !== 'faint' && mood !== 'fall';
    if (lantern) {
      const lx = la[0] - 4, ly = la[1] + 6, sw = Math.sin(t * 2.4) * 2;
      dot(ctx, lx + sw, ly + 14, 22, 'rgba(255,207,107,.18)');
      stroke(ctx, c => { c.moveTo(la[0], la[1]); c.lineTo(lx + sw, ly); }, 2);
      ink(ctx, P(c => c.roundRect(lx + sw - 7, ly, 14, 18, 4)), C.candle, 2, true);
      stroke(ctx, c => { c.moveTo(lx + sw - 7, ly + 9); c.lineTo(lx + sw + 7, ly + 9); }, 1.5);
    }
    circ(ctx, la[0], la[1], 6, burnt ? '#6b5a50' : C.skin, 2.5); circ(ctx, ra[0], ra[1], 6, burnt ? '#6b5a50' : C.skin, 2.5);
    // 頭
    ink(ctx, P(c => c.arc(0, -58, 21, 0, TAU)), burnt ? '#6b5a50' : C.skin);
    if (burnt) {   // 爆炸頭＋冒煙
      for (let k = 0; k < 9; k++) { const a = Math.PI + k * Math.PI / 8; circ(ctx, Math.cos(a) * 22, -66 + Math.sin(a) * 20, 11, '#2a2320', 2); }
      for (let k = 0; k < 2; k++) { const p = (t * 0.8 + k * 0.5) % 1; ctx.globalAlpha = 1 - p; stroke(ctx, c => { c.moveTo(-8 + k * 16, -92 - p * 20); c.quadraticCurveTo(-14 + k * 16, -102 - p * 20, -8 + k * 16, -110 - p * 20); }, 5, '#9a8fa8'); } ctx.globalAlpha = 1;
    } else {
      // 頭髮（嚇到會豎起來）
      const up = mood === 'scared' || mood === 'panic' || mood === 'faint';
      ink(ctx, P(c => {
        c.moveTo(-21, -60);
        if (up) { for (let k = 0; k <= 6; k++) c.lineTo(-20 + k * 6.7, k % 2 ? -96 : -76); }
        else { c.quadraticCurveTo(-20, -82, 0, -82); c.quadraticCurveTo(20, -82, 21, -60); }
        c.quadraticCurveTo(8, -70, -2, -66); c.quadraticCurveTo(-10, -72, -21, -60); c.closePath();
      }), C.hair, 2.5, true);
      if (!up) stroke(ctx, c => { c.moveTo(2, -81); c.quadraticCurveTo(8, -94, 14, -86); }, 3, C.hair);
    }
    // 臉
    const ex = 8, ey = -57;
    if (mood === 'faint' || burnt) { for (const sx of [-1, 1]) stroke(ctx, c => { c.moveTo(sx * ex - 4, ey - 4); c.lineTo(sx * ex + 4, ey + 4); c.moveTo(sx * ex + 4, ey - 4); c.lineTo(sx * ex - 4, ey + 4); }, 2.6); }
    else if (mood === 'cheer' || mood === 'relieved') { for (const sx of [-1, 1]) stroke(ctx, c => { c.moveTo(sx * ex - 5, ey + 2); c.quadraticCurveTo(sx * ex, ey - 6, sx * ex + 5, ey + 2); }, 3); }
    else if (mood === 'scared' || mood === 'panic') { for (const sx of [-1, 1]) { circ(ctx, sx * ex, ey, 6.5, '#fff', 2.2); dot(ctx, sx * ex + Math.sin(t * 40) * 1, ey, 2.2, C.ink); } }
    else if (mood === 'hush') { for (const sx of [-1, 1]) stroke(ctx, c => { c.moveTo(sx * ex - 4, ey); c.lineTo(sx * ex + 4, ey); }, 2.6); }
    else {
      const look = mood === 'think' ? Math.sin(t * 1.5) * 2.2 : 0, blink = (t % 3.4) > 3.25;
      for (const sx of [-1, 1]) { if (blink) stroke(ctx, c => { c.moveTo(sx * ex - 4, ey); c.lineTo(sx * ex + 4, ey); }, 2.6); else { dot(ctx, sx * ex + look, ey, 3.6, C.ink); dot(ctx, sx * ex + look - 1.2, ey - 1.4, 1.3, '#fff'); } }
      if (mood === 'think' || mood === 'nervous') stroke(ctx, c => { c.moveTo(-12, ey - 10); c.lineTo(-4, ey - 8); c.moveTo(12, ey - 12); c.lineTo(4, ey - 8); }, 2.2);
    }
    if (!burnt) { dot(ctx, -13, -49, 4, C.blush); dot(ctx, 13, -49, 4, C.blush); }
    // 嘴
    const my = -45;
    if (mood === 'cheer') ink(ctx, P(c => { c.moveTo(-8, my - 2); c.quadraticCurveTo(0, my + 12, 8, my - 2); c.closePath(); }), C.mouth, 2, true);
    else if (mood === 'scared' || mood === 'panic' || burnt) { ink(ctx, P(c => c.ellipse(0, my + 2, 5.5, 7 + Math.sin(t * 30) * 1, 0, 0, TAU)), C.mouth, 2, true); }
    else if (mood === 'faint') stroke(ctx, c => { for (let i = 0; i <= 4; i++) c.lineTo(-6 + i * 3, my + (i % 2 ? -2 : 2)); }, 2);
    else if (mood === 'relieved') { stroke(ctx, c => { c.moveTo(-4, my); c.quadraticCurveTo(0, my + 4, 4, my); }, 2.4); }
    else if (mood === 'hush') { stroke(ctx, c => { c.moveTo(-3, my); c.lineTo(3, my); }, 2.4); }
    else if (mood === 'nervous') stroke(ctx, c => { for (let i = 0; i <= 4; i++) c.lineTo(-6 + i * 3, my + (i % 2 ? -1.5 : 1.5)); }, 2.2);
    else stroke(ctx, c => { c.moveTo(-4, my - 1); c.quadraticCurveTo(0, my + 3, 4, my - 1); }, 2.4);
    if (mood === 'hush') { circ(ctx, 4, -47, 5, C.skin, 2); stroke(ctx, c => { c.moveTo(4, -52); c.lineTo(4, -40); }, 2.5); }
    // 汗、問號
    if (mood === 'scared' || mood === 'nervous' || mood === 'panic' || mood === 'relieved') { const k = (t * 2) % 1; ctx.globalAlpha = 1 - k; drop(ctx, 22, -72 + k * 12, 4, '#8fd3f4'); ctx.globalAlpha = 1; }
    if (mood === 'think') D.word(ctx, 30, -88 + Math.sin(t * 4) * 2, '?', 22, '#fff');
    ctx.restore();
  };

  // ---------------- 怪物（腳底在 0,0）：醒著（張嘴吼）或打呼 ----------------
  D.drawMonster = function (ctx, x, y, s, awake, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (!awake) ctx.scale(1 + Math.sin(t * 2) * 0.03, 1 - Math.sin(t * 2) * 0.03);
    ink(ctx, P(c => { c.moveTo(-40, 0); for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; c.lineTo(Math.cos(a) * (40 + (i % 2) * 6), -30 + Math.sin(a) * (awake ? 46 : 32) + (i % 2) * 4); } c.lineTo(40, 0); c.closePath(); }), C.monster);
    // 角
    for (const sx of [-1, 1]) ink(ctx, P(c => { c.moveTo(sx * 18, awake ? -66 : -54); c.quadraticCurveTo(sx * 30, awake ? -92 : -76, sx * 34, awake ? -84 : -70); c.quadraticCurveTo(sx * 30, awake ? -72 : -62, sx * 28, awake ? -64 : -54); c.closePath(); }), '#f3e3c3', 2.5, true);
    if (awake) {
      for (const sx of [-1, 1]) { circ(ctx, sx * 14, -50, 11, C.gold, 2.5); dot(ctx, sx * 14, -50, 5, C.ink); }
      stroke(ctx, c => { c.moveTo(-26, -66); c.lineTo(-6, -58); c.moveTo(26, -66); c.lineTo(6, -58); }, 3.5);
      ink(ctx, P(c => c.ellipse(0, -22, 22, 16 + Math.sin(t * 20) * 2, 0, 0, TAU)), C.mouth, 2.5, true);
      ink(ctx, P(c => c.ellipse(0, -14, 12, 6, 0, 0, TAU)), '#ff8f9a', 0, true);
      for (const sx of [-1, 1]) ink(ctx, P(c => { c.moveTo(sx * 12, -36); c.lineTo(sx * 7, -26); c.lineTo(sx * 2, -36); c.closePath(); }), '#fff', 1.5, true);
    } else {
      for (const sx of [-1, 1]) stroke(ctx, c => { c.moveTo(sx * 14 - 7, -38); c.quadraticCurveTo(sx * 14, -33, sx * 14 + 7, -38); }, 3);
      ink(ctx, P(c => c.ellipse(4, -22, 4, 3, 0, 0, TAU)), C.mouth, 2, true);
      // 鼻涕泡泡
      const b = 3 + Math.abs(Math.sin(t * 1.5)) * 6; ctx.globalAlpha = 0.85; circ(ctx, 12, -26, b, 'rgba(180,220,255,.6)', 1.5); ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  // ---------------- 鯊魚（從水裡衝出來） ----------------
  D.drawShark = function (ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ink(ctx, P(c => { c.moveTo(-44, 0); c.quadraticCurveTo(-30, -34, 10, -30); c.lineTo(18, -52); c.lineTo(26, -28); c.quadraticCurveTo(44, -22, 48, -6); c.quadraticCurveTo(10, 6, -44, 0); }), C.shark);
    ink(ctx, P(c => { c.moveTo(-44, 0); c.lineTo(-58, -14); c.lineTo(-54, 8); c.closePath(); }), C.shark, 2.5, true);
    circ(ctx, 30, -16, 4, '#fff', 2); dot(ctx, 31, -16, 2, C.ink);
    ink(ctx, P(c => { c.moveTo(22, -6); c.quadraticCurveTo(36, 2, 46, -6); c.closePath(); }), '#fff', 2, true);
    ctx.restore();
  };

  // ---------------- 寶箱 ----------------
  D.drawChest = function (ctx, x, y, s, open) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ink(ctx, P(c => c.roundRect(-30, -34, 60, 34, 5)), '#c8862f');
    if (open) { dot(ctx, 0, -40, 34, 'rgba(255,224,102,.35)'); for (const [a, b] of [[-16, -42], [0, -48], [15, -40], [-6, -38], [9, -46]]) circ(ctx, a, b, 7, C.gold, 2); ink(ctx, P(c => { c.moveTo(-30, -34); c.lineTo(-26, -62); c.lineTo(26, -62); c.lineTo(30, -34); c.closePath(); }), '#e0a040', 3, true); }
    else ink(ctx, P(c => { c.moveTo(-30, -34); c.quadraticCurveTo(0, -60, 30, -34); c.closePath(); }), '#e0a040', 3, true);
    ink(ctx, P(c => c.rect(-6, -30, 12, 14)), C.gold, 2.5, true);
    ctx.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
