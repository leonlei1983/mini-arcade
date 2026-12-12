// 果凍點心舖：畫面（canvas 2D，俯視角，鏡頭跟著主角）
(function (root) {
  'use strict';
  const S = root.Shop = root.Shop || {};
  const INK = '#3a2c33';
  const VIEW_W = 520;   // 手機直式時橫向看得到多少世界寬度

  function createRenderer(canvas, art, theme) {
    const ctx = canvas.getContext('2d');
    const C = Object.assign({ ground: '#f6e3c8', grass: '#bfe6a6', field: '#a9dd8c', path: '#ecd2a8', fence: '#d79a5c', ink: INK }, theme.colors || {});
    const M = S.MAP;
    let W = 0, H = 0, dpr = 1, k = 1;
    const cam = { x: M.heroStart.x, y: M.heroStart.y };
    const fx = [], texts = [];

    // 裝飾（固定位置，用簡單亂數排）
    const deco = [];
    (function () {
      let s = 12345; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 26; i++) {
        const side = r() < 0.5;
        const x = side ? 18 + r() * 40 : M.w - 18 - r() * 40, y = 40 + r() * 1460;
        deco.push({ key: r() < 0.55 ? 'tree' : 'bush', x, y });
      }
      for (let i = 0; i < 10; i++) deco.push({ key: 'bush', x: 100 + r() * 700, y: 345 + r() * 520 });
      for (let i = 0; i < 6; i++) deco.push({ key: 'tree', x: 100 + r() * 700, y: 40 + r() * 250 });
      // 地圖外圍的樹林（鏡頭置中時看得到），讓邊界像森林而不是空地
      for (let y = -300; y < M.h + 300; y += 70) for (const side of [-1, 1]) for (let j = 0; j < 3; j++)
        deco.push({ key: r() < 0.7 ? 'tree' : 'bush', x: side < 0 ? -25 - j * 70 - r() * 30 : M.w + 25 + j * 70 + r() * 30, y: y + r() * 40 });
      for (let x = -200; x < M.w + 200; x += 70) for (const yy of [-40, -110, M.h + 60, M.h + 130]) deco.push({ key: r() < 0.7 ? 'tree' : 'bush', x: x + r() * 30, y: yy + r() * 30 });
    })();

    // 底部安全區（iPhone 底部橫條）：CSS 變數讀不到 env()，用看不見的元素量
    let probe = null;
    function safeBottom() {
      if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;padding-bottom:env(safe-area-inset-bottom)'; document.body.append(probe); }
      return parseFloat(getComputedStyle(probe).paddingBottom) || 0;
    }

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      k = Math.max(W / VIEW_W, H / 1000);
      if (W > H) k = H / 620;   // 橫向／電腦：以高度為準
    }
    resize();

    function sprite(key, frame, x, y, flip, scale, alpha) {
      const a = art[key]; if (!a) return;
      const img = a.frames[((frame % a.frames.length) + a.frames.length) % a.frames.length];
      const sc = scale || 1, w = a.w * sc, h = a.h * sc;
      ctx.save(); ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);
      if (alpha != null) ctx.globalAlpha = alpha;
      ctx.drawImage(img, -w * a.ax, -h * a.ay, w, h);
      ctx.restore();
    }
    function shadow(x, y, rx) { ctx.fillStyle = 'rgba(58,44,51,.16)'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.38, 0, 0, 7); ctx.fill(); }
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function label(text, x, y, size, color) {
      ctx.font = `900 ${size}px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = size * 0.28; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y);
      ctx.fillStyle = color || '#fff'; ctx.fillText(text, x, y);
    }

    // ---------- 地面 ----------
    function drawGround(g) {
      ctx.fillStyle = C.field; ctx.fillRect(-900, -900, M.w + 1800, M.h + 1800);
      // 野地上的小草點
      ctx.fillStyle = 'rgba(58,44,51,.06)';
      for (let y = 0; y < M.h; y += 46) for (let x = (y / 46 % 2) * 23; x < M.w; x += 46) ctx.fillRect(x, y, 4, 4);
      const sh = M.shop;
      ctx.fillStyle = C.ground; rr(sh.x0, sh.y0, sh.x1 - sh.x0, sh.y1 - sh.y0 + 80, 24); ctx.fill();
      ctx.strokeStyle = 'rgba(58,44,51,.07)'; ctx.lineWidth = 2;
      for (let x = sh.x0 + 40; x < sh.x1; x += 40) { ctx.beginPath(); ctx.moveTo(x, sh.y0); ctx.lineTo(x, sh.y1 + 60); ctx.stroke(); }
      for (let y = sh.y0 + 40; y < sh.y1 + 60; y += 40) { ctx.beginPath(); ctx.moveTo(sh.x0, y); ctx.lineTo(sh.x1, y); ctx.stroke(); }
      // 門口小路
      ctx.fillStyle = C.path; rr(M.gate.x0 + 8, sh.y0 - 140, M.gate.x1 - M.gate.x0 - 16, 160, 18); ctx.fill();
      // 後山還沒開放：蓋一層霧
      if (!g.unlocked.field2) {
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-900, -900, M.w + 1800, M.fence2y + 900);
        label('🔒 後山', M.w / 2, 140, 30);
      }
    }

    function fenceLine(x0, y0, x1, y1, gap) {
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / 34));
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        if (gap && x > gap[0] && x < gap[1]) continue;
        ctx.fillStyle = C.fence; rr(x - 5, y - 30, 10, 32, 4); ctx.fill(); ctx.stroke();
      }
      // 橫木
      const segs = gap ? [[x0, gap[0]], [gap[1], x1]] : [[x0, x1]];
      for (const [a, b] of segs) {
        if (b <= a && y0 === y1) continue;
        for (const dy of [-22, -10]) {
          ctx.beginPath();
          if (y0 === y1) { ctx.moveTo(a, y0 + dy); ctx.lineTo(b, y0 + dy); }
          else { ctx.moveTo(x0, y0 + dy); ctx.lineTo(x1, y1 + dy); }
          ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = C.fence; ctx.stroke();
        }
      }
    }

    // ---------- 格子 ----------
    function stationPad(p, icon, text) {
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      rr(p.x - 40, p.y - 26, 80, 52, 14); ctx.fill(); ctx.stroke();
      if (icon) sprite(icon, 0, p.x - 14, p.y + 8, false, 1.1);
      label(text, p.x + 16, p.y, 15);
    }
    function unlockPad(g, p, t) {
      const paid = g.paid[p.id] || 0, f = Math.min(1, paid / p.cost);
      const pulse = 1 + Math.sin(t * 4) * 0.03;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(-42, -42, 84, 84, 16); ctx.fill();
      ctx.save(); rr(-42, -42, 84, 84, 16); ctx.clip(); ctx.fillStyle = 'rgba(255,217,74,.75)'; ctx.fillRect(-42, 42 - 84 * f, 84, 84 * f); ctx.restore();
      ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 20; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; rr(-42, -42, 84, 84, 16); ctx.stroke();
      ctx.setLineDash([]);
      sprite('coin', 0, -14, 14, false, 1.2);
      label(String(p.cost - paid), 12, 6, 22);
      ctx.restore();
      label(p.name, p.x, p.y - 58, 15);
    }

    // ---------- 堆疊 ----------
    // 背上的一疊：間距約一個道具高，越上面晃越大；走路時整疊往後傾（廣告那種越疊越高的爽感）
    let lean = 0;
    function stackOn(list, x, y, dir, moving) {
      const now = performance.now() / 1000;
      if (moving !== undefined) lean += ((moving ? -dir : 0) - lean) * 0.08;
      let yy = y - 34;
      for (let i = 0; i < list.length; i++) {
        const key = list[i], a = art[key]; if (!a) continue;
        const f = i / 50;
        const wob = Math.sin(now * 3.2 - i * 0.12) * (2 + f * 14) + (moving !== undefined ? lean : 0) * f * f * 60;
        sprite(key, 0, x - dir * 14 + wob, yy, false, 0.95);
        yy -= a.h * 0.86;
      }
    }
    function pile(key, n, x, y, perCol, cols) {
      const a = art[key]; if (!a || n <= 0) return;
      const pc = perCol || 10;
      for (let i = 0; i < n; i++) {
        const c = Math.floor(i / pc) % (cols || 3), r = i % pc + Math.floor(i / (pc * (cols || 3))) * pc;
        sprite(key, 0, x + (c - ((cols || 3) - 1) / 2) * (a.w * 0.9), y - r * (a.h * 0.5), false, 0.9);
      }
    }

    // ---------- 主畫面 ----------
    function render(g, dt, t, ui) {
      // 鏡頭
      cam.x += (g.hero.x - cam.x) * Math.min(1, dt * 6);
      const lift = Math.min(H / k * 0.32, g.hero.stack.length * 8);
      cam.y += (g.hero.y - 60 - lift - cam.y) * Math.min(1, dt * 6);
      const vw = W / k, vh = H / k;
      // 鏡頭：center＝角色永遠在畫面中間（地圖外畫草地）；clamp＝到地圖邊就停（原本的）
      const center = ui && ui.camCenter;
      const cx = center ? cam.x : Math.max(vw / 2 - 60, Math.min(M.w - vw / 2 + 60, cam.x)), cy = center ? cam.y : Math.max(vh / 2 - 120, Math.min(M.h - vh / 2 + 60, cam.y));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = C.field; ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.translate(-cx, -cy);

      drawGround(g);
      // 平面的格子
      stationPad(M.kIn, 'jelly', '放入');
      stationPad(M.kOut, 'pudding', '拿取');
      stationPad(M.cIn, 'pudding', '上架');
      for (const p of S.visiblePads(g)) unlockPad(g, p, t);

      // 圍欄（後面那排先畫）
      const sh = M.shop;
      fenceLine(0, M.fence2y, M.w, M.fence2y, g.unlocked.field2 ? [M.gate2.x0, M.gate2.x1] : null);
      fenceLine(sh.x0, sh.y0, sh.x1, sh.y0, [M.gate.x0, M.gate.x1]);

      // 會動的、要依 y 排序的
      const list = [];
      for (const d of deco) list.push({ y: d.y, draw: () => sprite(d.key, 0, d.x, d.y, d.x > M.w / 2) });
      list.push({ y: M.kitchen.y, draw: () => { shadow(M.kitchen.x, M.kitchen.y, 70); sprite('kitchen', g.kitchenIn > 0 ? Math.floor(t * 3) : 0, M.kitchen.x, M.kitchen.y); pile('jelly', Math.min(g.kitchenIn, 12), M.kitchen.x - 95, M.kitchen.y + 10, 6, 2); } });
      list.push({ y: M.kOut.y - 30, draw: () => pile('pudding', Math.min(g.kitchenOut, 40), M.kOut.x, M.kOut.y - 26, 10, 3) });
      list.push({ y: M.counter.y, draw: () => { shadow(M.counter.x, M.counter.y, 70); sprite('counter', 0, M.counter.x, M.counter.y); pile('pudding', Math.min(g.shelf, 30), M.counter.x, M.counter.y - 44, 10, 3); } });
      list.push({ y: M.cash.y, draw: () => pile('coin', Math.min(g.cashPile, 90), M.cash.x, M.cash.y, 15, 3) });
      for (const tu of g.turrets) list.push({ y: tu.y, draw: () => { shadow(tu.x, tu.y, 30); sprite('turret', tu.fire > 0 ? 1 : 0, tu.x, tu.y); } });
      for (const s of g.slimes) list.push({ y: s.y, draw: () => {
        shadow(s.x, s.y, s.kind === 'slime2' ? 32 : 24);
        const sq = 1 + Math.sin(t * 6 + s.x) * 0.05;
        sprite(s.kind, Math.floor(t * 3 + s.x) % 2, s.x, s.y, s.dir < 0, sq * (0.4 + s.born * 0.6), s.hurt > 0 ? 0.55 : 1);
        if (s.hp < s.maxHp) { ctx.fillStyle = INK; rr(s.x - 18, s.y - (s.kind === 'slime2' ? 70 : 54), 36, 7, 3); ctx.fill(); ctx.fillStyle = '#7ce07c'; rr(s.x - 17, s.y - (s.kind === 'slime2' ? 69 : 53), 34 * s.hp / s.maxHp, 5, 2); ctx.fill(); }
      } });
      for (const it of g.items) list.push({ y: it.y, draw: () => { shadow(it.x, it.y, 9); sprite(it.kind, 0, it.x, it.y - it.z); } });
      for (const c of g.customers) list.push({ y: c.y, draw: () => { shadow(c.x, c.y, 18); sprite('customer' + c.kind, c.state === 'leave' ? 1 : Math.floor(t * 4) % 2 * (c.moving ? 1 : 0), c.x, c.y, c.dir < 0); if (c.state !== 'leave' && c === g.customers.find(q => q.state !== 'leave')) label(`${c.got}/${c.want}`, c.x, c.y - 66, 14); } });
      for (const hp of g.helpers) list.push({ y: hp.y, draw: () => { shadow(hp.x, hp.y, 18); stackOn(hp.stack, hp.x, hp.y, hp.dir); sprite('helper', hp.moving ? Math.floor(t * 8) : 0, hp.x, hp.y, hp.dir < 0); } });
      const h = g.hero;
      list.push({ y: h.y, draw: () => {
        shadow(h.x, h.y, 22);
        stackOn(h.stack, h.x, h.y, h.dir, h.moving);
        if (h.atkAnim > 0) sprite('hero_attack', Math.min(2, Math.floor((0.3 - h.atkAnim) / 0.1)), h.x, h.y, h.dir < 0);
        else if (h.moving) sprite('hero_walk', Math.floor(t * 9), h.x, h.y, h.dir < 0);
        else sprite('hero_idle', (t % 3) > 2.85 ? 1 : 0, h.x, h.y, h.dir < 0);
        const cap = S.capOf(g);
        if (h.stack.length >= cap) label('滿了！', h.x + 46, h.y - 70, 16, '#ffd94a');
      } });
      // 前排圍欄（小店兩側與下方）一起排序
      list.push({ y: sh.y1, draw: () => fenceLine(sh.x0, sh.y1, M.queue.x - 50, sh.y1) });
      list.sort((a, b) => a.y - b.y);
      for (const o of list) o.draw();
      // 兩側圍欄
      fenceLine(sh.x0, sh.y0, sh.x0, sh.y1); fenceLine(sh.x1, sh.y0, sh.x1, sh.y1);

      for (const b of g.bullets) sprite('candy', 0, b.x, b.y, false, 1);
      // 飛行中的道具
      for (const f of g.flying) {
        const from = f.from === 'hero' ? { x: h.x, y: h.y - 50 } : { x: f.x, y: f.y };
        const to = f.to === 'hero' ? { x: h.x, y: h.y - 50 } : { x: f.toXY.x, y: f.toXY.y - 20 };
        const e = f.t, x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e - Math.sin(e * Math.PI) * 50;
        sprite(f.kind, 0, x, y, false, 1);
      }
      // 特效與飄字
      for (let i = fx.length - 1; i >= 0; i--) {
        const p = fx[i]; p.life -= dt; if (p.life <= 0) { fx.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
        ctx.globalAlpha = Math.min(1, p.life * 3); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const tx = texts[i]; tx.life -= dt; if (tx.life <= 0) { texts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, tx.life * 2); label(tx.text, tx.x, tx.y - (1.2 - tx.life) * 40, tx.size, tx.color); ctx.globalAlpha = 1;
      }

      // 目標箭頭
      const goal = ui && ui.goal;
      if (goal) {
        const dx = goal.x - h.x, dy = goal.y - h.y, d = Math.hypot(dx, dy);
        if (d > 90) {
          const ux = dx / d, uy = dy / d, ax = h.x + ux * 70, ay = h.y - 20 + uy * 70;
          ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(uy, ux));
          ctx.fillStyle = '#ffd94a'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-8, -13); ctx.lineTo(-3, 0); ctx.lineTo(-8, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        } else {
          const bob = Math.sin(t * 6) * 6;
          ctx.fillStyle = '#ffd94a'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(goal.x, goal.y - 40 + bob); ctx.lineTo(goal.x - 13, goal.y - 62 + bob); ctx.lineTo(goal.x + 13, goal.y - 62 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }

      // 搖桿（畫面座標）
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const js = ui && ui.joy;
      // 搖桿圓圈固定畫在畫面下方正中間。固定控制器模式：一直顯示（告訴玩家要按這裡）
      const fj = ui && ui.fixedJoy;
      if ((js && js.active) || fj) {
        const bx = W / 2, by = H - Math.max(18, safeBottom()) - 72;
        const on = js && js.active;
        ctx.globalAlpha = on ? 0.5 : 0.3; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(bx, by, 52, 0, 7); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = on ? 0.9 : 0.5; ctx.beginPath(); ctx.arc(bx + (on ? (js.kx || 0) : 0) * 52, by + (on ? (js.ky || 0) : 0) * 52, 24, 0, 7); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    function onEvent(e) {
      if (e.type === 'pop') for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; fx.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140 - 120, r: 5, c: e.kind === 'slime2' ? '#7cc8ff' : '#ff8fb8', life: 0.6 }); }
      if (e.type === 'hit') fx.push({ x: e.x, y: e.y - 24, vx: 0, vy: -60, r: 8, c: '#fff', life: 0.15 });
      if (e.type === 'unlock') { texts.push({ text: e.name + ' 完成！', x: e.x, y: e.y - 70, size: 24, color: '#ffd94a', life: 1.4 }); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; fx.push({ x: e.x, y: e.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220 - 150, r: 6, c: ['#ffd94a', '#ff8fb8', '#7cc8ff'][i % 3], life: 0.9 }); } }
      if (e.type === 'sell') texts.push({ text: '+' + e.price, x: M.cash.x, y: M.cash.y - 50, size: 18, color: '#ffe066', life: 0.8 });
    }

    return { render, resize, onEvent, safeBottom };
  }

  S.createRenderer = createRenderer;
})(window);
