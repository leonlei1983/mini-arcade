// 紙塔大胃王：畫面（塔的排版、背景與塔先畫成底圖、角色表情、吃東西動畫、紙花特效、點到哪一間的判斷）
(function (root) {
  'use strict';
  const T = root.Tower = root.Tower || {};
  const C = T.COLORS;
  const W = 360, H = 640, BASE = 566;
  const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

  // 依關卡排出每座塔、每一間房的位置（世界座標 360×640）
  function layout(def) {
    const n = def.towers.length, gap = 12, mx = 12;
    const wts = def.towers.map((t, i) => i === 0 ? 0.78 : 1), sum = wts.reduce((a, b) => a + b, 0);
    const avail = W - mx * 2 - gap * (n - 1);
    const maxF = Math.max(...def.towers.map(t => t.length));
    const rh = Math.min(84, 404 / maxF);
    let x = mx; const towers = [], rooms = [];
    def.towers.forEach((fl, ti) => {
      const w = avail * wts[ti] / sum;
      towers.push({ x, w, top: BASE - fl.length * rh, hero: ti === 0 });
      fl.forEach((r, fi) => { const y = BASE - (fi + 1) * rh; rooms.push({ x, y, w, h: rh, cx: x + w / 2, fy: y + rh - 9 }); });
      x += w + gap;
    });
    return { towers, rooms, rh, s: Math.min(1, rh / 80) * Math.min(1, (avail / n) / 100 + 0.1) };
  }
  T.layout = layout;

  T.createRenderer = function (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, bg = null, towersImg = null, lay = null, curS = null;
    const v = { heroX: 0, heroY: 0, drag: null, hover: -1, hoverKind: null, anim: null, power: 0, parts: [], fade: {}, mood: 'idle', moodT: 0, shake: 0, pop: 0 };

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2;
      bg = null; towersImg = null;
    }
    const toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return { x: (px - r.left - ox) / sc, y: (py - r.top - oy) / sc }; };

    function layer(draw) { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(g); return c; }
    // 背景：米色紙、山丘、太陽，延伸到整個螢幕（不只 360×640）
    function bakeBg() {
      return layer(g => {
        g.fillStyle = C.bg; g.fillRect(0, 0, cw, ch);
        g.translate(ox, oy); g.scale(sc, sc);
        const L = -ox / sc - 2, R = (cw - ox) / sc + 2, B = (ch - oy) / sc + 2;
        T.paper(g, c => { c.beginPath(); c.arc(62, 118, 26, 0, Math.PI * 2); }, C.sun);
        T.paper(g, c => { c.beginPath(); c.moveTo(L, 250); c.quadraticCurveTo(70, 200, 150, 236); c.quadraticCurveTo(240, 270, R, 214); c.lineTo(R, B); c.lineTo(L, B); c.closePath(); }, C.hill);
        T.paper(g, c => { c.beginPath(); c.moveTo(L, 520); c.quadraticCurveTo(90, 494, 180, 512); c.quadraticCurveTo(270, 528, R, 500); c.lineTo(R, B); c.lineTo(L, B); c.closePath(); }, C.grass);
        T.paper(g, c => { c.beginPath(); c.rect(L, BASE + 4, R - L, B - BASE); }, C.grass2);
        // 幾片紙雲
        for (const [x, y, k] of [[250, 120, 1], [140, 170, 0.7], [-10, 300, 0.8]]) T.paper(g, c => { c.beginPath(); c.ellipse(x, y, 24 * k, 9 * k, 0, 0, Math.PI * 2); c.ellipse(x + 14 * k, y - 6 * k, 14 * k, 9 * k, 0, 0, Math.PI * 2); }, '#fffaf0');
      });
    }
    // 塔與房間的紙卡（每關畫一次）
    function bakeTowers() {
      return layer(g => {
        g.translate(ox, oy); g.scale(sc, sc);
        for (const t of lay.towers) {
          g.save(); g.shadowColor = 'rgba(90,74,58,.3)'; g.shadowOffsetY = 4 * sc * dpr; g.shadowBlur = 5 * sc * dpr;
          g.fillStyle = t.hero ? C.towerHero : C.towerFoe; g.beginPath(); g.roundRect(t.x, t.top - 6, t.w, BASE - t.top + 10, 10); g.fill();
          g.fillStyle = t.hero ? C.roofHero : C.roofFoe; g.beginPath(); g.moveTo(t.x - 6, t.top); g.quadraticCurveTo(t.x + t.w / 2, t.top - 50, t.x + t.w + 6, t.top); g.closePath(); g.fill();
          g.restore();
          // 屋頂上的小旗子
          g.fillStyle = C.ink; g.fillRect(t.x + t.w / 2 - 1, t.top - 50, 2, 18);
          g.fillStyle = t.hero ? C.sun : C.boss; g.beginPath(); g.moveTo(t.x + t.w / 2 + 1, t.top - 50); g.lineTo(t.x + t.w / 2 + 15, t.top - 45); g.lineTo(t.x + t.w / 2 + 1, t.top - 40); g.fill();
        }
        for (const r of lay.rooms) {
          g.save(); g.shadowColor = 'rgba(90,74,58,.25)'; g.shadowOffsetY = 2 * sc * dpr; g.shadowBlur = 3 * sc * dpr;
          g.fillStyle = C.paper; g.beginPath(); g.roundRect(r.x + 6, r.y + 6, r.w - 12, r.h - 9, 10); g.fill(); g.restore();
          g.fillStyle = 'rgba(90,74,58,.08)'; g.fillRect(r.x + 6, r.y + r.h - 12, r.w - 12, 9);
        }
      });
    }

    function setLevel(s) {
      curS = s; lay = layout(s.def); towersImg = null;
      const h = lay.rooms[s.at];
      v.heroX = h.cx; v.heroY = h.fy; v.drag = null; v.hover = -1; v.anim = null; v.power = s.power; v.parts = []; v.fade = {}; v.mood = 'idle'; v.shake = 0;
    }

    // ---------- 事件：吃、拿道具、輸、贏 ----------
    function onEvent(e, s) {
      const r = lay.rooms[e.room];
      if (e.type === 'win') { v.anim = v.anim || {}; v.win = 0; burst(v.heroX, v.heroY - 60, 40, true); return; }
      if (e.type === 'stuck') { v.stuck = 0; return; }
      v.anim = { type: e.type, room: e.room, t: 0, fx: v.heroX, fy: v.heroY, tx: r.cx - (e.type === 'eat' || e.type === 'lose' ? lay.rh * 0.28 : 0), ty: r.fy, before: e.before, after: e.after, n: e.n, boss: e.boss };
      v.drag = null; v.hover = -1;
    }
    function burst(x, y, n, big) {
      const cols = [C.coral, C.sun, C.mint, C.hero, '#f4c95d', C.boss];
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = (big ? 120 : 70) + Math.random() * (big ? 200 : 90);
        v.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (big ? 120 : 60), r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 12, w: 4 + Math.random() * 5, h: 3 + Math.random() * 4, c: cols[i % cols.length], life: 1.2 + Math.random() * (big ? 1.2 : 0.4) }); }
    }

    // 主角現在畫在哪、什麼表情；回傳房間裡的敵人該有的表情
    function update(s, dt) {
      const a = v.anim;
      if (a && a.type) {
        a.t += dt;
        const k = ease(a.t / 0.2);
        v.heroX = a.fx + (a.tx - a.fx) * k; v.heroY = a.fy + (a.ty - a.fy) * k - Math.sin(Math.min(1, a.t / 0.2) * Math.PI) * 40;
        if (a.type === 'lose') { v.mood = a.t < 0.2 ? 'scared' : 'cry'; if (a.t > 0.2 && !a.shook) { a.shook = 1; v.shake = 0.3; } }
        else if (a.t < 0.2) v.mood = 'eager';
        else if (a.t < 0.6) { v.mood = a.type === 'eat' ? 'chomp' : 'happy'; if (!a.hit) { a.hit = 1; v.pop = 1; burst(a.tx + (a.type === 'eat' ? lay.rh * 0.3 : 0), a.ty - 20, a.type === 'eat' ? (a.boss ? 26 : 12) : 8, false); if (a.boss) v.shake = 0.25; } }
        else v.mood = s.result === 'win' ? 'cheer' : 'happy';
        if (a.t > 0.2 && a.after != null) v.power = Math.round(a.before + (a.after - a.before) * ease((a.t - 0.2) / 0.35));
        if (a.t > 1.0 && !s.result) { v.anim = null; v.mood = 'idle'; v.power = s.power; }
      } else if (!v.drag) { const h = lay.rooms[s.at]; v.heroX += (h.cx - v.heroX) * Math.min(1, dt * 14); v.heroY += (h.fy - v.heroY) * Math.min(1, dt * 14); v.mood = s.result === 'win' ? 'cheer' : 'idle'; v.power = s.power; }
      if (v.drag) {
        // 停在某一間上方時，主角貼到房間左半邊（手指不會擋住，看得到敵人的表情）
        let tx = v.drag.x, ty = v.drag.y + 34;
        if (v.hover >= 0) { const r = lay.rooms[v.hover]; tx = r.cx - lay.rh * 0.3; ty = r.fy - 6; }
        const k = Math.min(1, dt * 22); v.heroX += (tx - v.heroX) * k; v.heroY += (ty - v.heroY) * k; v.mood = v.hoverKind === 'eat' || v.hoverKind === 'item' ? 'eager' : v.hoverKind === 'lose' ? 'scared' : 'held'; }
      if (s.result === 'lose' && v.anim && v.anim.t > 0.2) v.mood = 'cry';
      if (s.result === 'lose' && !v.anim) v.mood = 'cry';
      if (v.win != null) v.win += dt;
      if (v.stuck != null) v.stuck += dt;
      v.shake = Math.max(0, v.shake - dt); v.pop = Math.max(0, v.pop - dt * 3);
      for (const p of v.parts) { p.vy += 420 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= dt; }
      v.parts = v.parts.filter(p => p.life > 0 && p.y < H + 40);
    }

    function render(s, dt, time) {
      if (!cw) resize();
      if (curS !== s) setLevel(s);
      update(s, dt);
      if (!bg) bg = bakeBg();
      if (!towersImg) towersImg = bakeTowers();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bg, 0, 0);
      const shx = v.shake > 0 ? (Math.random() - 0.5) * 10 * v.shake / 0.3 : 0;
      ctx.drawImage(towersImg, shx * dpr * sc, 0);
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (ox + shx * sc), dpr * oy);
      const s0 = lay.s, held = !!v.drag, a = v.anim;
      // 房間內容
      s.rooms.forEach((rm, i) => {
        const r = lay.rooms[i];
        const eatingThis = a && a.room === i && a.type !== 'lose';
        if (rm.gone && !eatingThis) return;
        if (rm.k === 'home') return;
        // 拖曳中：綠框吃得下，紅框會輸
        if (held && !rm.gone) {
          const pv = T.preview(s, i), hov = v.hover === i;
          ctx.lineWidth = hov ? 4.5 : 2.5; ctx.strokeStyle = pv === 'lose' ? C.bad : C.ok; ctx.setLineDash(pv === 'lose' ? [7, 5] : []);
          ctx.globalAlpha = hov ? 1 : 0.55; ctx.beginPath(); ctx.roundRect(r.x + 4, r.y + 4, r.w - 8, r.h - 5, 11); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
        const cx = r.cx + ((rm.k === 'e' || rm.k === 'b') && ((a && a.room === i) || (held && v.hover === i)) ? lay.rh * 0.22 : 0);
        if (rm.k === 'e' || rm.k === 'b') {
          let mood = 'idle';
          if (held) { const pv = T.preview(s, i); mood = pv === 'lose' ? 'smug' : (v.hover === i ? 'scared' : (Math.sin(time * 2 + i) > 0.3 ? 'scared' : 'idle')); }
          let sq = 1, alpha = 1;
          if (eatingThis) { mood = 'dizzy'; const k = (a.t - 0.2) / 0.45; sq = k > 0 ? Math.max(0, 1 - k) : 1; alpha = k > 0.8 ? Math.max(0, 1 - (k - 0.8) * 5) : 1; }
          if (a && a.type === 'lose' && a.room === i) mood = a.t > 0.2 ? 'laugh' : 'smug';
          if (s.result === 'lose' && s.at === i) mood = 'laugh';
          ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, r.fy); ctx.scale(1 + (1 - sq) * 0.5, sq);
          const grow = (a && a.type === 'lose' && a.room === i && a.t > 0.2) || (s.result === 'lose' && s.at === i) ? 1.15 : 1;
          T.drawFoe(ctx, 0, 0, s0 * grow, rm.n, rm.k === 'b', mood, time, i * 7 + rm.n);
          ctx.restore();
          if (!eatingThis) { const boss = rm.k === 'b'; T.drawNum(ctx, boss ? r.x + 6 + r.w * 0.17 : cx, r.y + 20, String(rm.n), boss ? 20 : 17, boss ? '#ffe3a3' : C.paper); }   // 魔王有王冠，數字放左上角
        } else {
          let alpha = 1, lift = 0;
          if (eatingThis) { const k = (a.t - 0.2) / 0.35; alpha = k > 0 ? Math.max(0, 1 - k) : 1; lift = k > 0 ? k * 20 : 0; }
          const ix = r.cx + (held && v.hover === i ? lay.rh * 0.22 : 0);
          ctx.globalAlpha = alpha; T.drawItem(ctx, ix, r.fy - lift, s0, rm.k, time + i);
          const lbl = rm.k === 'mul' ? '×' + rm.n : rm.k === 'add' ? '+' + rm.n : '−' + rm.n;
          T.drawNum(ctx, ix, r.y + 18 - lift, lbl, 17, rm.k === 'sub' ? '#ffc2b8' : rm.k === 'mul' ? '#d4f5e4' : '#fff1c4');
          ctx.globalAlpha = 1;
        }
      });
      // 主角（被拎起來時有影子落在下方）
      if (held) { ctx.fillStyle = 'rgba(58,58,82,.15)'; ctx.beginPath(); ctx.ellipse(v.heroX, v.heroY + 30, 14 * s0, 4 * s0, 0, 0, Math.PI * 2); ctx.fill(); }
      const hs = s0 * (held ? 1.1 : 1) * (1 + v.pop * 0.12);
      const swallowed = a && a.type === 'lose' && a.t > 0.55 && s.rooms[a.room].k !== 'sub';
      if (!swallowed) {
        ctx.save(); if (held) { ctx.translate(v.heroX, v.heroY - 30); ctx.rotate(Math.sin(time * 6) * 0.08); ctx.translate(-v.heroX, -(v.heroY - 30)); }
        T.drawHero(ctx, v.heroX, v.heroY, hs, v.mood, time); ctx.restore();
      }
      // 主角的戰力數字（剛吃完會跳一下）
      const pop = 1 + v.pop * 0.35;
      if (!swallowed) T.drawNum(ctx, v.heroX, v.heroY - 76 * hs, String(v.power), Math.round(22 * pop), v.pop > 0 ? '#ffe3a3' : C.paper);
      // 「+9」「×2」飄字
      if (a && a.after != null && a.t > 0.2 && a.t < 1.0) {
        const k = (a.t - 0.2) / 0.8, lbl = a.type === 'mul' ? '×' + a.n : a.type === 'sub' ? '−' + a.n : '+' + a.n;
        ctx.globalAlpha = 1 - k; T.drawNum(ctx, v.heroX + 26, v.heroY - 90 * hs - k * 26, lbl, 18, a.type === 'sub' ? '#ffc2b8' : '#d4f5e4'); ctx.globalAlpha = 1;
      }
      // 紙花
      for (const p of v.parts) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7))); ctx.restore(); }
      if (v.stuck != null && v.stuck < 2) { ctx.globalAlpha = Math.min(1, v.stuck * 4); T.drawNum(ctx, v.heroX + 18, v.heroY - 100 * hs, '?', 26, C.paper); ctx.globalAlpha = 1; }
    }

    // ---------- 指標 ----------
    function hitHero(px, py) { if (!lay) return false; const p = toWorld(px, py); return Math.abs(p.x - v.heroX) < 34 && p.y > v.heroY - 95 && p.y < v.heroY + 10; }
    function roomAt(px, py) {
      if (!lay) return -1; const p = toWorld(px, py);
      // 用主角身體的位置判斷（手指在主角頭上方一點）
      const hx = p.x, hy = p.y + 10;
      for (let i = 0; i < lay.rooms.length; i++) { const r = lay.rooms[i]; if (hx >= r.x - 4 && hx <= r.x + r.w + 4 && hy >= r.y && hy <= r.y + r.h) return i; }
      return -1;
    }
    function dragTo(px, py, s) {
      const p = toWorld(px, py); v.drag = { x: p.x, y: p.y };
      const id = roomAt(px, py); const pv = id >= 0 ? T.preview(s, id) : null;
      v.hover = pv ? id : -1; v.hoverKind = pv;
      return v.hover;
    }
    function drop() { v.drag = null; const h = v.hover; v.hover = -1; v.hoverKind = null; return h; }
    function busy() { return !!(v.anim && v.anim.type && v.anim.t < 1.0); }
    function roomCenter(i) { const r = lay.rooms[i]; return { x: ox + (r.cx) * sc, y: oy + (r.y + r.h / 2) * sc }; }
    function heroScreen() { return { x: ox + v.heroX * sc, y: oy + (v.heroY - 30) * sc }; }

    resize();
    return { render, resize, onEvent, hitHero, dragTo, drop, busy, roomCenter, heroScreen, setLevel, view: v };
  };
})(typeof window !== 'undefined' ? window : globalThis);
