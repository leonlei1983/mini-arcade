// 古宅三扇門：畫面（背景先畫成底圖、門與線索動畫、開門後的各種下場、門牌與熄燈、轉場、點門判斷）
(function (root) {
  'use strict';
  const D = root.Doors = root.Doors || {};
  const C = D.COLORS, TAU = D.TAU, ink = D.ink, dot = D.dot, stroke = D.stroke;
  const W = 360, H = 640, TOP = 236, BOT = 404, HOME = { x: 180, y: 556 };
  const P = f => c => { c.beginPath(); f(c); };
  const cl = k => Math.min(1, Math.max(0, k)), ease = k => 1 - Math.pow(1 - cl(k), 3);

  function layout(n) {
    const w = n === 3 ? 84 : 66, gap = n === 3 ? 26 : 16, tot = n * w + (n - 1) * gap, x0 = (W - tot) / 2;
    return [...Array(n)].map((_, i) => { const x = x0 + i * (w + gap); return { x, w, cx: x + w / 2 }; });
  }
  D.layout = layout;

  D.createRenderer = function (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, bg = null, curS = null, doors = [];
    const v = { phase: 'choose', pt: 0, door: -1, kind: null, hx: HOME.x, hy: HOME.y, mood: 'think', face: 1, parts: [], shake: 0, wipe: 0, stageShown: -1, last: false };
    let onSafeDone = null;

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2; bg = null;
    }
    const toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return { x: (px - r.left - ox) / sc, y: (py - r.top - oy) / sc }; };

    // 背景：紫色壁紙、護牆板、月亮窗、燭台、地毯（延伸到整個螢幕）
    function bakeBg() {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = C.wall; g.fillRect(0, 0, cw, ch);
      g.translate(ox, oy); g.scale(sc, sc);
      const L = -ox / sc - 2, R = (cw - ox) / sc + 2, B = (ch - oy) / sc + 2, T = -oy / sc - 2;
      for (let x = Math.floor(L / 36) * 36; x < R; x += 36) { g.fillStyle = C.wall2; g.fillRect(x, T, 16, 420 - T); g.fillStyle = 'rgba(255,255,255,.04)'; for (let y = 20; y < 400; y += 44) { g.beginPath(); g.arc(x + 8, y, 3, 0, TAU); g.fill(); } }
      g.fillStyle = C.wains; g.fillRect(L, 340, R - L, 80);
      g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(L, 340); g.lineTo(R, 340); g.stroke();
      for (let x = Math.floor(L / 60) * 60 + 10; x < R; x += 60) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(x, 352, 44, 56); }
      // 月亮窗
      ink(g, P(c => { c.moveTo(130, 190); c.lineTo(130, 120); c.arc(180, 120, 50, Math.PI, 0); c.lineTo(230, 190); c.closePath(); }), '#1c1430', 4);
      g.save(); g.beginPath(); g.moveTo(130, 190); g.lineTo(130, 120); g.arc(180, 120, 50, Math.PI, 0); g.lineTo(230, 190); g.closePath(); g.clip();
      g.fillStyle = '#2b1f52'; g.fillRect(130, 60, 100, 140);
      dot(g, 196, 118, 26, C.moon); dot(g, 206, 112, 24, '#2b1f52');
      for (const [x, y] of [[150, 100], [160, 160], [215, 165], [145, 140]]) dot(g, x, y, 1.6, '#fff');
      g.restore();
      stroke(g, c => { c.moveTo(180, 70); c.lineTo(180, 190); c.moveTo(130, 130); c.lineTo(230, 130); }, 5, C.frame2);
      ink(g, P(c => c.rect(122, 188, 116, 10)), C.frame2, 3);
      // 地板與地毯
      g.fillStyle = C.floor; g.fillRect(L, 420, R - L, B - 420);
      stroke(g, c => { c.moveTo(L, 420); c.lineTo(R, 420); }, 4);
      for (let y = 450; y < B; y += 34) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
      ink(g, P(c => { c.moveTo(70, B); c.lineTo(126, 420); c.lineTo(234, 420); c.lineTo(290, B); c.closePath(); }), C.carpet, 3, true);
      stroke(g, c => { c.moveTo(84, B); c.lineTo(134, 424); c.moveTo(276, B); c.lineTo(226, 424); }, 3, '#c9a04a');
      // 燭台（火苗在每格畫，會晃）
      for (const x of [26, 334]) { ink(g, P(c => c.roundRect(x - 12, 246, 24, 8, 3)), '#c9a04a', 2.5); ink(g, P(c => c.rect(x - 5, 222, 10, 26)), '#f3e3c3', 2.5); }
      return c;
    }

    function setStage(s) {
      const st = s.stages[s.stage];
      doors = layout(st.doors.length);
      v.stageShown = s.stage; v.phase = 'intro'; v.pt = 0; v.door = -1; v.kind = null; v.hx = HOME.x; v.hy = HOME.y + 40; v.face = 1;
    }
    function setLevel(s) { curS = s; v.parts = []; v.shake = 0; v.wipe = 0; setStage(s); v.phase = 'intro'; }

    function onEvent(e, s) {
      if (e.type === 'safe' || e.type === 'hazard') {
        v.door = e.door; v.kind = e.k; v.pt = 0;
        v.last = s.stage >= s.stages.length - 1;
        v.phase = e.k === 'timeout' ? 'show' : 'go';
        if (e.k === 'timeout') v.shake = 0.4;
      } else if (e.type === 'next') { setStage(s); v.wipe = 1; }
      else if (e.type === 'win') { burst(v.hx, v.hy - 60, 46, true); }
    }
    function burst(x, y, n, big) {
      const cols = [C.gold, '#ef7f6c', '#7cc7a6', '#6aa9de', '#ffffff', '#b99be0'];
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = (big ? 140 : 80) + Math.random() * (big ? 180 : 100);
        v.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (big ? 140 : 90), r: Math.random() * 3, vr: (Math.random() - 0.5) * 12, w: 5 + Math.random() * 5, h: 4 + Math.random() * 4, c: cols[i % cols.length], coin: !big && i % 2 === 0, life: 1.4 + Math.random() }); }
    }

    // ---------- 每格更新：主角位置、表情、階段 ----------
    function update(s, dt) {
      v.pt += dt;
      const d = doors[v.door], at = d ? { x: d.cx + (v.kind === 'water' || v.kind === 'fire' || v.kind === 'monster' ? 0 : 0), y: BOT + 40 } : HOME;
      if (v.phase === 'intro') { const k = ease(v.pt / 0.35); v.hx = HOME.x; v.hy = HOME.y + 40 * (1 - k); v.mood = 'walk'; if (v.pt > 0.35) { v.phase = 'choose'; v.pt = 0; } }
      else if (v.phase === 'choose') {
        v.hx = HOME.x; v.hy = HOME.y;
        const low = s.def.time && s.timeLeft < s.def.time * 0.4;
        v.mood = low ? 'nervous' : (Math.floor(v.pt / 2.2) % 2 ? 'think' : 'idle');
      }
      else if (v.phase === 'go') { const k = ease(v.pt / 0.28); v.hx = HOME.x + (at.x - HOME.x) * k; v.hy = HOME.y + (at.y - HOME.y) * k; v.mood = 'walk'; v.face = at.x < HOME.x ? -1 : 1; if (v.pt > 0.28) { v.phase = 'open'; v.pt = 0; } }
      else if (v.phase === 'open') { v.mood = 'idle'; v.face = 1; if (v.pt > 0.22) { v.phase = 'show'; v.pt = 0; showStart(); } }
      else if (v.phase === 'show') { showUpdate(s, dt); }
      else if (v.phase === 'exit') {
        const k = ease(v.pt / 0.35); v.mood = 'walk';
        v.hy = BOT + 40 - 30 * k; v.hx = d.cx;
        if (v.pt > 0.35) v.wipe = Math.min(1, (v.pt - 0.35) / 0.25);
        if (v.pt > 0.62) { v.phase = 'wait'; onSafeDone && onSafeDone(); }
      }
      if (v.wipe > 0 && v.phase === 'intro') v.wipe = Math.max(0, 1 - v.pt / 0.3);
      if (s.result === 'win') v.mood = 'cheer';
      v.shake = Math.max(0, v.shake - dt);
      for (const p of v.parts) { p.vy += 480 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= dt; }
      v.parts = v.parts.filter(p => p.life > 0 && p.y < H + 60);
    }
    function showStart() {
      const d = doors[v.door];
      if (v.kind === 'gold') burst(d.cx, BOT - 30, 26, false);
      if (v.kind === 'monster') v.shake = 0.45;
      if (v.kind === 'fire') v.shake = 0.3;
    }
    function showUpdate(s, dt) {
      const t = v.pt, d = doors[v.door];
      switch (v.kind) {
        case 'fire': v.mood = t < 0.18 ? 'scared' : 'burnt'; v.hy = BOT + 40 + ease((t - 0.1) / 0.25) * 96; break;
        case 'water': v.mood = t < 0.2 ? 'scared' : 'panic'; if (t > 0.35) { v.face = -1; v.hx -= dt * 260; } break;
        case 'monster': v.mood = t < 0.6 ? 'scared' : 'faint'; v.hy = BOT + 40 + ease(t / 0.45) * 104 - (t < 0.45 ? Math.sin(t / 0.45 * Math.PI) * 60 : 0); v.hx = d.cx + (d.cx < 180 ? 30 : d.cx > 180 ? -30 : 0) * ease(t / 0.45); break;
        case 'pit': v.mood = t < 0.25 ? 'walk' : 'scared'; if (t < 0.25) v.hy = BOT + 40 - t * 60; break;
        case 'timeout': v.mood = 'scared'; v.hx = HOME.x; if (t > 0.35) v.hy = HOME.y + (t - 0.35) * (t - 0.35) * 900; break;
        case 'gold': v.mood = 'cheer'; break;
        case 'sleep': v.mood = 'hush'; if (t > 0.2) v.hx = d.cx + Math.sin(t * 3) * 4; break;
        case 'empty': v.mood = 'relieved'; break;
      }
      if (D.SAFE[v.kind]) { const hold = v.last ? 1.4 : (v.kind === 'gold' ? 0.85 : 0.75); if (t > hold) { if (v.last) { v.phase = 'wait'; onSafeDone && onSafeDone(); } else { v.phase = 'exit'; v.pt = 0; } } }
    }

    // ---------- 畫一扇門（含線索、開門後的內部） ----------
    function drawDoor(i, door, st, time, open) {
      const { x, w, cx } = door, top = TOP, bot = BOT, k = door.k;
      let jx = 0;
      if (!open && !st.dark && (k === 'monster') && ((time + i * 0.9) % 2.4) < 0.5) jx = Math.sin(time * 60) * 2;
      if (!open && !st.dark && k === 'pit') jx = Math.sin(time * 9 + i) * 0.6;
      ctx.save(); ctx.translate(jx, 0);
      const arch = (c, ex) => { c.moveTo(x - ex, bot); c.lineTo(x - ex, top + 30); c.quadraticCurveTo(cx, top - 26 - ex, x + w + ex, top + 30); c.lineTo(x + w + ex, bot); c.closePath(); };
      ink(ctx, P(c => arch(c, 9)), C.frame);
      if (open > 0) {
        // 門內
        const inside = { fire: '#3a1004', water: '#0c2a4a', monster: '#1a0b2e', pit: '#000', gold: '#5a3a00', sleep: '#1a0b2e', empty: '#4a3a6e' }[k] || '#000';
        ink(ctx, P(c => arch(c, 0)), inside, 3, true);
        ctx.save(); ctx.beginPath(); arch(ctx, 0); ctx.clip();
        if (k === 'empty') { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(x, bot - j * 30); ctx.lineTo(cx, top + 70); ctx.lineTo(x + w, bot - j * 30); ctx.stroke(); } dot(ctx, cx, top + 70, 26, 'rgba(255,240,200,.35)'); }
        if (k === 'gold') { dot(ctx, cx, bot - 30, 60, 'rgba(255,224,102,.45)'); }
        if (k === 'pit') { for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.ellipse(cx, bot - 50, 34 - j * 8, 52 - j * 12, time * 2 + j, 0, TAU); ctx.strokeStyle = `rgba(125,79,201,${0.6 - j * 0.12})`; ctx.lineWidth = 3; ctx.stroke(); } }
        if (k === 'water') { ctx.fillStyle = C.water; ctx.fillRect(x, top + 20 + Math.sin(time * 6) * 3, w, bot - top); }
        if (k === 'sleep') D.drawMonster(ctx, cx, bot - 4, 0.62, false, time);
        if (k === 'fire') { ctx.fillStyle = C.fire; ctx.fillRect(x, top, w, bot - top); }
        ctx.restore();
        // 打開的門板（往左轉）
        const pw = w * (1 - open * 0.82);
        ink(ctx, P(c => { c.moveTo(x, bot + open * 6); c.lineTo(x, top + 30); c.lineTo(x - open * 14 + pw * 0.2, top + 24 - open * 8); c.lineTo(x - open * 14 + pw, top + 30 - open * 4); c.lineTo(x - open * 14 + pw, bot + open * 10); c.closePath(); }), C.door2, 3, true);
      } else {
        ink(ctx, P(c => arch(c, 0)), C.door, 3, true);
        for (const px of [x + 14, cx, x + w - 14]) stroke(ctx, c => { c.moveTo(px, bot - 8); c.lineTo(px, top + (px === cx ? 8 : 34)); }, 3, C.door2);
        stroke(ctx, c => { c.moveTo(x + 4, top + 80); c.lineTo(x + w - 4, top + 80); }, 3, C.door2);
        ink(ctx, P(c => c.arc(x + w - 14, (top + bot) / 2 + 16, 5, 0, TAU)), C.gold, 2.5, true);
      }
      // 號碼牌
      ink(ctx, P(c => c.roundRect(cx - 14, top + 6, 28, 22, 5)), C.plate, 2.5, true);
      ctx.fillStyle = C.ink; ctx.font = '900 15px -apple-system, "PingFang TC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), cx, top + 18);
      // 線索（關著、燈亮著才看得到）
      if (!open && !st.dark) clues(i, door, time);
      ctx.restore();
    }
    function clues(i, door, time) {
      const { x, w, cx } = door, k = door.k, bot = BOT, cl2 = D.CLUES[k];
      if (k === 'fire') {
        ctx.fillStyle = C.fire; ctx.fillRect(x + 2, bot - 5, w - 4, 5);
        dot(ctx, cx, bot, w * 0.7, 'rgba(255,122,26,.14)');
        for (let j = 0; j < 3; j++) { const p = (time * 0.6 + j / 3) % 1; ctx.globalAlpha = (1 - p) * 0.85; stroke(ctx, c => { const bx = x + 16 + j * (w - 32) / 2, by = bot - 4 - p * 70; c.moveTo(bx, by); c.quadraticCurveTo(bx - 10, by - 14, bx, by - 26); c.quadraticCurveTo(bx + 10, by - 38, bx, by - 48); }, 6 - p * 3, '#b8adc9'); } ctx.globalAlpha = 1;
      }
      if (k === 'water') {
        ctx.fillStyle = 'rgba(79,179,255,.7)'; ctx.beginPath(); ctx.ellipse(cx, bot + 14, w * 0.6, 8, 0, 0, TAU); ctx.fill();
        stroke(ctx, c => { c.ellipse(cx, bot + 14, w * 0.6 * ((time * 0.8) % 1), 8 * ((time * 0.8) % 1), 0, 0, TAU); }, 1.5, 'rgba(255,255,255,.5)');
        for (let j = 0; j < 2; j++) { const p = (time * 1.2 + j * 0.5) % 1; D.drop(ctx, x + 18 + j * (w - 36), bot - 2 + p * 14, 3.5, '#9fdcff'); }
        stroke(ctx, c => { c.moveTo(x + 7, top0(door) + 90); c.quadraticCurveTo(x + 11, top0(door) + 110, x + 7, top0(door) + 130); }, 3, '#7fd0ff');
      }
      if (cl2.includes('claw')) for (let j = 0; j < 3; j++) stroke(ctx, c => { c.moveTo(x + 18 + j * 9, TOP + 92); c.lineTo(x + 30 + j * 9, TOP + 124); }, 3.5, '#2a160c');
      if (cl2.includes('growl')) { const p = (time + i * 0.9) % 2.4; if (p < 0.7) D.word(ctx, cx + 4, TOP - 6 - p * 8, '吼！', 18 + p * 6, '#ff6b6b', -0.12); }
      if (cl2.includes('zzz')) for (let j = 0; j < 3; j++) { const p = (time * 0.5 + j / 3) % 1; ctx.globalAlpha = 1 - p; D.word(ctx, x + w - 4 + p * 22, TOP + 6 - p * 46, 'Z', 11 + p * 10, '#cfe8ff'); ctx.globalAlpha = 1; }
      if (k === 'pit') for (let j = 0; j < 3; j++) { const p = (time * 0.9 + j / 3) % 1; ctx.globalAlpha = (1 - p) * 0.8; stroke(ctx, c => { const y = BOT - 4 + j * 8; c.moveTo(cx - 10 - p * 40, y); c.quadraticCurveTo(cx - 24 - p * 40, y - 6, cx - 38 - p * 40, y); c.moveTo(cx + 10 + p * 40, y); c.quadraticCurveTo(cx + 24 + p * 40, y - 6, cx + 38 + p * 40, y); }, 2.5, '#d8f0ff'); ctx.globalAlpha = 1; }
      if (k === 'gold') {
        ctx.fillStyle = '#ffe066'; ctx.fillRect(x + 2, bot - 5, w - 4, 5);
        ctx.fillStyle = 'rgba(255,224,102,.28)'; ctx.beginPath(); ctx.moveTo(x, bot); ctx.lineTo(x - 18, bot + 36); ctx.lineTo(x + w + 18, bot + 36); ctx.lineTo(x + w, bot); ctx.fill();
        for (let j = 0; j < 3; j++) { const p = (time * 0.8 + j / 3) % 1, sx = x + 10 + ((j * 37) % (w - 20)), sy = bot + 8 + j * 8; const r = 5 * Math.sin(p * Math.PI); ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.3, sy - r * 0.3); ctx.lineTo(sx + r, sy); ctx.lineTo(sx + r * 0.3, sy + r * 0.3); ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.3, sy + r * 0.3); ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * 0.3, sy - r * 0.3); ctx.fill(); }
      }
    }
    const top0 = () => TOP;
    // 門牌（熄燈關）：木牌掛在門的中間，兩行字
    function signPlate(door) {
      const { cx, w } = door, y = TOP + 92, bw = Math.max(w + 4, 76);
      const sg = door.sign;
      const lines = sg[0] === 'is' ? [`${sg[1] + 1} 號門`, '安全'] : sg[0] === 'not' ? [`${sg[1] + 1} 號門`, '不安全'] : ['安全的門在', `${sg[1] + 1} 號${sg[0] === 'left' ? '左邊' : '右邊'}`];
      stroke(ctx, c => { c.moveTo(cx - 14, TOP + 30); c.lineTo(cx - 20, y); c.moveTo(cx + 14, TOP + 30); c.lineTo(cx + 20, y); }, 2, '#c9a04a');
      ink(ctx, P(c => c.roundRect(cx - bw / 2, y, bw, 44, 6)), C.plate, 3);
      ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 13px -apple-system, "PingFang TC", sans-serif'; ctx.fillText(lines[0], cx, y + 14);
      ctx.fillStyle = lines[1].includes('不') ? '#c0392b' : lines[1] === '安全' ? '#1f7a4a' : C.ink; ctx.fillText(lines[1], cx, y + 31);
    }

    // ---------- 開門後跑出來的東西（畫在門前面） ----------
    function drawOutcome(time, front) {
      const d = doors[v.door], t = v.pt;
      if (!d || v.phase !== 'show' && v.phase !== 'wait' && v.phase !== 'exit') return;
      const k = v.kind, base = BOT + 40;
      if (k === 'fire' && !front) {
        const g = ease(t / 0.25), f = 1 + Math.sin(time * 18) * 0.05;
        ctx.save(); ctx.translate(d.cx, BOT + 10); ctx.scale(g * f, g);
        ink(ctx, P(c => { c.moveTo(-60, 60); c.quadraticCurveTo(-80, -40, -30, -150); c.quadraticCurveTo(-24, -80, 0, -120); c.quadraticCurveTo(20, -170, 30, -110); c.quadraticCurveTo(60, -140, 50, -60); c.quadraticCurveTo(90, -30, 60, 60); c.closePath(); }), C.fire);
        ink(ctx, P(c => { c.moveTo(-34, 50); c.quadraticCurveTo(-44, -30, -10, -80); c.quadraticCurveTo(0, -40, 14, -70); c.quadraticCurveTo(40, -30, 34, 50); c.closePath(); }), C.fire2, 0, true);
        ctx.restore();
      }
      if (k === 'fire' && front && t > 0.5) D.bubble(ctx, v.hx + (v.hx < 180 ? 70 : -70), v.hy - 110, '咳咳……', 16, v.hx < 180 ? -14 : 14);
      if (k === 'water' && !front) {
        const g = ease(t / 0.4);
        ctx.fillStyle = 'rgba(79,179,255,.75)'; ctx.beginPath(); ctx.moveTo(d.x, BOT); ctx.lineTo(d.x - 60 * g - 200 * cl(t - 0.3), BOT + 20 + 200 * g); ctx.lineTo(d.x + d.w + 60 * g + 200 * cl(t - 0.3), BOT + 20 + 200 * g); ctx.lineTo(d.x + d.w, BOT); ctx.fill();
      }
      if (k === 'water' && front) {
        const sx = d.cx + 10 - Math.max(0, t - 0.15) * 130, sy = base + 30 - Math.sin(cl((t - 0.15) / 0.6) * Math.PI) * 70;
        if (t > 0.15) D.drawShark(ctx, sx, sy, 0.9, time);
        if (t > 0.4) D.bubble(ctx, Math.max(70, v.hx + 10), base - 120, '救命啊！', 16, 0);
      }
      if (k === 'monster' && !front) {
        const g = 0.5 + ease(t / 0.3) * 0.75;
        D.drawMonster(ctx, d.cx, BOT + 24 + g * 10, g, true, time);
      }
      if (k === 'monster' && front) {
        if (t < 1.2) D.word(ctx, d.cx, TOP - 10, '吼！！', 34 + Math.sin(time * 30) * 2, '#ff6b6b', -0.1);
      }
      if (!front) { if (k === 'gold') D.drawChest(ctx, d.cx, BOT + 6, 0.8, true); return; }
      if (k === 'pit' && t > 0.25) { const p = cl((t - 0.25) / 0.7); ctx.globalAlpha = 1 - p * 0.6; D.word(ctx, d.cx, TOP + 40 + p * 30, '啊啊啊～', 22 - p * 8, '#fff'); ctx.globalAlpha = 1; }
      if (k === 'timeout') {
        for (let j = 0; j < 6; j++) stroke(ctx, c => { const a = j * TAU / 6 + 0.3, r = Math.min(1, t * 3) * 110; c.moveTo(HOME.x, HOME.y); c.lineTo(HOME.x + Math.cos(a) * r * 0.5, HOME.y + Math.sin(a) * r * 0.2 + 6); c.lineTo(HOME.x + Math.cos(a) * r, HOME.y + Math.sin(a) * r * 0.3); }, 3);
        if (t > 0.35) { ctx.fillStyle = '#0a0612'; ctx.beginPath(); ctx.ellipse(HOME.x, HOME.y + 4, 50 * Math.min(1, (t - 0.35) * 5), 14, 0, 0, TAU); ctx.fill(); }
        D.word(ctx, HOME.x, HOME.y - 140, '時間到！', 30, '#ff6b6b', -0.08);
      }
      if (k === 'gold') { if (t > 0.15) D.bubble(ctx, d.cx + (d.cx < 180 ? 74 : -74), base - 120, '找到寶藏了！', 15, d.cx < 180 ? -14 : 14); }
      if (k === 'sleep' && t > 0.15) D.bubble(ctx, d.cx + (d.cx < 180 ? 64 : -64), base - 120, '噓……', 16, d.cx < 180 ? -14 : 14);
      if (k === 'empty' && t > 0.15) D.bubble(ctx, d.cx + (d.cx < 180 ? 64 : -64), base - 120, '呼～安全', 15, d.cx < 180 ? -14 : 14);
    }

    function render(s, dt, time) {
      if (!cw) resize();
      if (curS !== s) setLevel(s);
      update(s, dt);
      if (!bg) bg = bakeBg();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bg, 0, 0);
      const shx = v.shake > 0 ? (Math.random() - 0.5) * 12 * v.shake / 0.4 : 0, shy = v.shake > 0 ? (Math.random() - 0.5) * 8 * v.shake / 0.4 : 0;
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (ox + shx * sc), dpr * (oy + shy * sc));
      // 燭火
      for (const x of [26, 334]) { const f = 1 + Math.sin(time * 13 + x) * 0.12; dot(ctx, x, 214, 30 * f, 'rgba(255,207,107,.16)'); ink(ctx, P(c => { c.moveTo(x, 206 - 6 * f); c.quadraticCurveTo(x + 6, 216, x, 222); c.quadraticCurveTo(x - 6, 216, x, 206 - 6 * f); }), C.candle, 2, true); }
      const st = s.stages[v.stageShown] || s.stages[s.stage];
      const opening = v.phase === 'open' ? ease(v.pt / 0.22) : (v.phase === 'show' || v.phase === 'exit' || v.phase === 'wait') ? 1 : 0;
      // 熄燈關：門牌與燈光以外都暗
      st.doors.forEach((d0, i) => { const door = { ...doors[i], k: d0.k, sign: d0.sign }; drawDoor(i, door, st, time, i === v.door ? opening : 0); });
      drawOutcome(time, false);
      const pitFall = v.kind === 'pit' && v.phase === 'show' && v.pt > 0.25;
      const hidden = v.phase === 'exit' && v.pt > 0.35;
      if (!hidden) {
        if (pitFall) { const p = cl((v.pt - 0.25) / 0.6), d = doors[v.door]; ctx.save(); ctx.globalAlpha = 1 - p; D.drawHero(ctx, d.cx, BOT + 40 - 40 * p + p * p * 10, 0.95 * (1 - p * 0.7), 'scared', time); ctx.restore(); }
        else if (!(v.kind === 'water' && v.hx < -60)) {
          const s0 = v.phase === 'exit' ? 0.95 * (1 - ease(v.pt / 0.35) * 0.3) : 0.95;
          D.drawHero(ctx, v.hx, v.hy, s0, v.mood, time, v.face);
        }
      }
      drawOutcome(time, true);
      if (st.dark && !(v.phase === 'show' || v.phase === 'exit' || v.phase === 'wait')) {
        const g = ctx.createRadialGradient(v.hx - 26, v.hy - 30, 30, v.hx - 26, v.hy - 30, 300);
        g.addColorStop(0, 'rgba(8,4,16,0)'); g.addColorStop(0.35, 'rgba(8,4,16,.55)'); g.addColorStop(1, 'rgba(8,4,16,.82)');
        ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
        st.doors.forEach((d0, i) => signPlate({ ...doors[i], sign: d0.sign }));
      }
      for (const p of v.parts) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.min(1, p.life * 2);
        if (p.coin) { ctx.scale(Math.abs(Math.cos(p.r * 2)) + 0.2, 1); ink(ctx, P(c => c.arc(0, 0, 6, 0, TAU)), C.gold, 2, true); }
        else { ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        ctx.restore(); }
      // 轉場：黑色圓圈收起來／打開
      if (v.wipe > 0) {
        const r = (1 - v.wipe) * 520;
        ctx.fillStyle = '#0a0612'; ctx.beginPath(); ctx.rect(-400, -400, W + 800, H + 800); ctx.arc(HOME.x, HOME.y - 120, Math.max(0.1, r), 0, TAU, true); ctx.fill();
      }
    }

    function doorAt(px, py) {
      if (!curS || v.phase !== 'choose') return -1;
      const p = toWorld(px, py);
      for (let i = 0; i < doors.length; i++) { const d = doors[i]; if (p.x >= d.x - 10 && p.x <= d.x + d.w + 10 && p.y >= TOP - 30 && p.y <= BOT + 30) return i; }
      return -1;
    }
    function doorScreen(i) { const d = doors[i]; return { x: ox + d.cx * sc, y: oy + (TOP + BOT) / 2 * sc }; }

    resize();
    return { render, resize, onEvent, doorAt, doorScreen, setOnSafeDone(f) { onSafeDone = f; }, get phase() { return v.phase; }, view: v };
  };
})(typeof window !== 'undefined' ? window : globalThis);
