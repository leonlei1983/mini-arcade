// 螞蟻大遠征：畫面（鏡頭跟著隊伍往前捲：草地、格子野餐布、門、果醬罐、籬笆、紅螞蟻、終點大軍、蛋糕城、我方隊伍與隊長、飄字特效）
(function (root) {
  'use strict';
  const A = root.Ant = root.Ant || {};
  const C = A.COLORS, TAU = A.TAU, W = A.W, H = A.H;
  const CY = 470;            // 隊伍在畫面上的高度
  const FONT = '-apple-system, "PingFang TC", "Noto Sans TC", sans-serif';
  const GA = Math.PI * (3 - Math.sqrt(5));   // 向日葵排列的角度

  A.createRenderer = function (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, curS = null;
    const v = { fx: [], moodT: 9, mood: 'happy', gateFlash: {}, shake: 0 };

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2;
    }
    const toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return { x: (px - r.left - ox) / sc, y: (py - r.top - oy) / sc }; };

    function ensure(s) { if (curS !== s) { curS = s; reset(); } }
    function reset() { v.fx = []; v.moodT = 9; v.mood = 'happy'; v.gateFlash = {}; v.shake = 0; }
    function setMood(m, dur) { v.mood = m; v.moodT = 0; v.moodDur = dur || 0.9; }
    function addText(x, y, text, col, big) { v.fx.push({ k: 'text', x, y, text, col, big, t: 0, life: big ? 1.1 : 0.8 }); }
    function onEvent(s, e) {
      ensure(s);
      if (e.type === 'gate') {
        const good = e.after >= e.before;
        addText(s.x, s.y + 40, `${A.label(e.op)} → ${e.after}`, good ? '#1f8a44' : '#d22f45', true);
        v.gateFlash[e.item] = { side: e.side, t: 0 };
        setMood(good ? 'cheer' : 'shock', 0.9);
        v.fx.push({ k: 'ring', x: s.x, y: s.y, col: good ? C.good : C.bad, t: 0, life: 0.5 });
        if (!good) v.shake = 0.25;
      } else if (e.type === 'fight') { setMood('angry', 99); if (e.boss) addText(s.x, s.y + 120, '衝啊——！', C.ink, true); }
      else if (e.type === 'won') { setMood(e.boss ? 'win' : 'cheer', 1); addText(s.x, s.y + 50, e.boss ? '打贏了！搶回蛋糕！' : '贏了！', '#1f8a44', true); }
      else if (e.type === 'lose') { setMood('cry', 99); v.shake = 0.4; }
      else if (e.type === 'win') { setMood('win', 99); for (let i = 0; i < 40; i++) v.fx.push({ k: 'confetti', x: 40 + (i * 53) % 280, y: s.y + 260 + (i * 37) % 120, vx: ((i * 29) % 40) - 20, vy: -60 - (i * 13) % 80, col: ['#ffd54a', '#5ccf7a', '#ff6f7d', '#8cc4f2'][i % 4], t: 0, life: 1.8, rot: i }); }
    }

    // 世界座標 → 畫面座標（隊伍固定在 CY）
    let camY = 0;
    const sy = wy => CY - (wy - camY);

    function background(c, s) {
      c.fillStyle = C.grass; c.fillRect(-ox / sc, -oy / sc, cw / sc, ch / sc);
      // 草地上的小花和草叢（跟著捲）
      const L = -ox / sc, Rr = (cw - ox) / sc;
      for (let k = Math.floor((camY - 200) / 70); k < (camY + 700) / 70; k++) {
        const wy = k * 70, y = sy(wy);
        for (const side of [-1, 1]) {
          const x = side < 0 ? L + 6 + (A.jit(k, side) + 0.5) * Math.max(4, A.TL - L - 12) : A.TR + 6 + (A.jit(k, side + 3) + 0.5) * Math.max(4, Rr - A.TR - 12);
          if (k % 3 === 0) { c.fillStyle = ['#fff', '#ffd54a', '#ff9ec7'][(k + side + 3) % 3]; for (let p = 0; p < 5; p++) { c.beginPath(); c.arc(x + Math.cos(p * 1.26) * 3.5, y + Math.sin(p * 1.26) * 3.5, 2.4, 0, TAU); c.fill(); } c.fillStyle = '#f2a73b'; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
          else { c.strokeStyle = C.grass2; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 3, y + 4); c.lineTo(x - 4, y - 3); c.moveTo(x, y + 4); c.lineTo(x, y - 5); c.moveTo(x + 3, y + 4); c.lineTo(x + 4, y - 3); c.stroke(); }
        }
      }
      // 野餐布（藍白格子，跟著捲）
      c.fillStyle = C.cloth; c.fillRect(A.TL, -oy / sc, A.TR - A.TL, ch / sc);
      const sq = 30, off = ((camY % (sq * 2)) + sq * 2) % (sq * 2);
      c.save(); c.beginPath(); c.rect(A.TL, -oy / sc, A.TR - A.TL, ch / sc); c.clip();
      c.globalAlpha = 0.55;
      for (let x = A.TL, i = 0; x < A.TR; x += sq, i++) { c.fillStyle = C.check; if (i % 2 === 0) c.fillRect(x, -oy / sc, sq, ch / sc); }
      for (let y = -oy / sc - sq * 2 + off, j = 0; y < ch / sc; y += sq, j++) { c.fillStyle = C.check; if (j % 2 === 0) c.fillRect(A.TL, y, A.TR - A.TL, sq); }
      c.restore();
      c.strokeStyle = C.edge; c.lineWidth = 4; c.setLineDash([10, 6]);
      c.beginPath(); c.moveTo(A.TL + 4, -oy / sc); c.lineTo(A.TL + 4, ch / sc); c.moveTo(A.TR - 4, -oy / sc); c.lineTo(A.TR - 4, ch / sc); c.stroke(); c.setLineDash([]);
    }

    // 一群螞蟻（向日葵排列）；front：誰在打架時往哪邊擠
    function crowd(c, x, y, n, R, kind, t, mood, seed) {
      const m = Math.min(n, kind === 'b' ? 170 : 140); if (m <= 0) return;
      const sp = R / Math.sqrt(m);
      for (let i = 0; i < m; i++) {
        const a = i * GA + seed, rr = sp * Math.sqrt(i + 0.5);
        const wob = Math.sin(t * 9 + i) * 0.8;
        const px = x + Math.cos(a) * rr + wob, py = y + Math.sin(a) * rr * 0.92;
        const img = A.antSprite(kind, ((t * 8 + i) | 0) % 2, mood);
        const s2 = kind === 'b' ? 0.95 : 0.9;
        c.drawImage(img, px - 11 * s2, py - 11 * s2, 22 * s2, 22 * s2);
      }
    }
    // 擋住整條路的一排紅螞蟻（人多就多排幾排）
    function wideRow(c, y, n, t, mood) {
      const m = Math.min(n, 72), per = 12, rows = Math.ceil(m / per), gap = (A.TR - A.TL - 30) / (per - 1);
      for (let r = 0; r < rows; r++) {
        const cnt = r === rows - 1 ? m - r * per : per;
        for (let k = 0; k < cnt; k++) {
          const x = A.TL + 15 + k * gap + (r % 2 ? gap / 2 : 0) + Math.sin(t * 7 + k) * 1.2, yy = y - (rows - 1) * 8 + r * 16;
          c.drawImage(A.antSprite('r', ((t * 8 + k + r) | 0) % 2, mood), x - 10, yy - 10, 20, 20);
        }
      }
    }
    function countLabel(c, x, y, n, col) {
      c.save(); c.font = `900 22px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(String(n), x, y); c.fillStyle = col; c.fillText(String(n), x, y); c.restore();
    }

    function render(s, dt, clock) {
      ensure(s);
      v.moodT += dt;
      if (v.moodT > v.moodDur && !s.result && !s.fight) v.mood = s.n < 10 ? 'worry' : 'happy';
      camY = s.y;
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
      const c = ctx;
      if (v.shake > 0) { v.shake -= dt; c.translate(Math.sin(clock * 70) * 4 * v.shake / 0.4, 0); }
      background(c, s);
      const vis = y => y > -160 && y < H + 160;
      // 籬笆
      for (const it of s.items) if (it.t === 'f') { const a = sy(it.y1), b = sy(it.y0); if (b > -40 && a < H + 40) A.drawFence(c, A.MID, Math.max(a, -60), Math.min(b, H + 60)); }
      // 門＋果醬罐
      for (const it of s.items) if (it.t === 'g') {
        const y = sy(it.y); if (!vis(y)) continue;
        const fl = v.gateFlash[it.i]; if (fl) fl.t += dt;
        A.drawGate(c, A.TL + 4, A.MID - 16, y, it.L, it.done, clock, fl && fl.side === 'L');
        A.drawGate(c, A.MID + 16, A.TR - 4, y, it.R, it.done, clock, fl && fl.side === 'R');
        A.drawJar(c, A.MID, y);
      }
      // 紅螞蟻群
      for (const it of s.items) if (it.t === 'r' && it.n > 0) {
        const y = sy(it.y); if (!vis(y)) continue;
        const R = A.redRadius(it.n), scared = it.n < s.n * 0.5 || (s.fight && s.fight.red === it && it.n < 0.4 * it.n0);
        if (it.wide) wideRow(c, y, it.n, clock, scared ? 's' : 'a');
        else crowd(c, it.x, y, it.n, R, 'r', clock, scared ? 's' : 'a', it.i);
        countLabel(c, it.x, it.wide ? y - (Math.ceil(Math.min(it.n, 72) / 12) - 1) * 8 - 26 : y, it.n, C.red);
      }
      // 終點：大軍＋蛋糕城＋將軍
      const by = sy(s.boss.y), cakeY = sy(s.cakeY + 70);
      if (cakeY < H + 200) {
        A.drawCake(c, A.MID, cakeY, clock, s.boss.n <= 0);
        const gm = s.result === 'win' || s.boss.n <= 0 ? 'cry' : s.fight && s.fight.boss ? (s.boss.n < s.n ? 'worry' : 'angry') : 'smug';
        c.save(); c.translate(A.MID, cakeY - 120); c.scale(1.3, 1.3); A.drawGeneral(c, gm, clock); c.restore();
        if (!s.result && gm === 'smug' && Math.sin(clock * 2) > 0) bubble(c, A.MID + 46, cakeY - 150, '蛋糕是我們的！');
        if (gm === 'worry') bubble(c, A.MID + 46, cakeY - 150, '不、不要過來！');
        if (gm === 'cry') bubble(c, A.MID + 46, cakeY - 150, '我的蛋糕…嗚嗚');
      }
      if (s.boss.n > 0 && by > -400 && by < H + 300) {
        // 一排一排守在蛋糕前（最前排在 boss.y），人少了從前排開始消失
        const per = 13, shown = Math.min(s.boss.n, 143), rows = Math.ceil(shown / per), gap = (A.TR - A.TL - 24) / (per - 1);
        for (let r = rows - 1; r >= 0; r--) {
          const cnt = r === 0 ? shown - (rows - 1) * per : per, y = by - 12 - (rows - 1 - r) * 18 - 10;
          for (let k = 0; k < cnt; k++) {
            const x = A.TL + 12 + k * gap + (r % 2 ? gap / 2 : 0) * 0.5 + Math.sin(clock * 7 + k + r) * 1.2;
            const img = A.antSprite('r', ((clock * 8 + k + r) | 0) % 2, s.fight && s.fight.boss && s.boss.n < s.n ? 's' : 'a');
            c.drawImage(img, x - 10, y - 10, 20, 20);
          }
        }
        countLabel(c, A.MID, by - 12 - rows * 9 - 10, s.boss.n, C.red);
      }
      // 我方隊伍
      const R = A.radius(s.n), my = CY;
      crowd(c, s.x, my, s.n, R, 'b', clock, s.fight ? 'a' : s.result === 'lose' ? 's' : 'n', 0);
      // 打架：前線的灰塵和「嘿！」
      if (s.fight && !s.result) {
        const fy = my - R * 0.7;
        for (let i = 0; i < 5; i++) { const a = clock * 6 + i * 1.3, px = s.x + Math.cos(a) * R * 0.7, py = fy + Math.sin(a * 1.7) * 6; c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(px, py, 7 + Math.sin(a * 3) * 3, 0, TAU); c.fill(); }
        if ((clock * 3 | 0) % 2) { c.font = `900 15px ${FONT}`; c.fillStyle = C.ink; c.textAlign = 'center'; c.fillText(['嘿！', '喝！', '衝！'][(clock * 3 | 0) % 3], s.x + ((clock * 7 | 0) % 2 ? 40 : -40), fy - 12); }
      }
      // 隊長站在隊伍後面一點（揮旗），數字在隊伍中間
      if (s.n > 0) { c.save(); c.translate(s.x - R * 0.2, my + R * 0.75 + 18); A.drawLeader(c, v.mood, clock); c.restore(); }
      countLabel(c, s.x, my, s.n, '#1b4fa0');
      // 特效
      for (const f of v.fx) {
        f.t += dt; const k = f.t / f.life;
        if (f.k === 'text') {
          c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.font = `900 ${f.big ? 26 : 16}px ${FONT}`; c.textAlign = 'center';
          const y = sy(f.y) - k * 30, sc2 = k < 0.15 ? 0.6 + k / 0.15 * 0.4 : 1;
          c.translate(Math.max(80, Math.min(W - 80, f.x)), y); c.scale(sc2, sc2);
          c.lineWidth = 6; c.strokeStyle = '#fff'; c.strokeText(f.text, 0, 0); c.fillStyle = f.col; c.fillText(f.text, 0, 0); c.restore();
        } else if (f.k === 'ring') {
          c.save(); c.globalAlpha = 1 - k; c.strokeStyle = f.col; c.lineWidth = 5; c.beginPath(); c.arc(s.x, my, A.radius(s.n) + k * 40, 0, TAU); c.stroke(); c.restore();
        } else if (f.k === 'confetti') {
          f.x += f.vx * dt; f.vy += 140 * dt; const yy = sy(f.y) + (f.vy * f.t);
          c.save(); c.translate(f.x, yy); c.rotate(f.rot + f.t * 8); c.fillStyle = f.col; c.fillRect(-4, -2, 8, 4); c.restore();
        }
      }
      v.fx = v.fx.filter(f => f.t < f.life);
    }
    function bubble(c, x, y, text) {
      c.save(); c.font = `900 13px ${FONT}`;
      const w = c.measureText(text).width + 16, h = 24;
      x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
      c.fillStyle = '#fff'; c.strokeStyle = C.ink; c.lineWidth = 2;
      c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 10); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 18, y + 7); c.lineTo(x - 4, y); c.fill(); c.stroke();
      c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y - h / 2 + 1);
      c.restore();
    }

    resize();
    return { resize, render, onEvent, reset, toWorld, get scale() { return sc; } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
