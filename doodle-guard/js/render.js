// 塗鴉守衛隊：畫面（筆記本紙底圖、鉛筆畫的路、空位、塔、墨漬蟲、子彈、噴濺、飄字、泡泡、小餅乾表情）
(function (root) {
  'use strict';
  const D = root.Dg = root.Dg || {};
  const C = D.COLORS, TAU = D.TAU, W = D.W, H = D.H;

  D.createRenderer = function (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1, cw = 0, ch = 0, sc = 1, ox = 0, oy = 0, bg = null, curS = null;
    const v = { fx: [], ouchT: 9, banner: null, cheer: {}, kills: {}, sel: -1, preview: null };

    function resize() {
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2; bg = null;
    }
    const toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return { x: (px - r.left - ox) / sc, y: (py - r.top - oy) / sc }; };
    const toScreen = (x, y) => ({ x: ox + x * sc, y: oy + y * sc });

    // 底圖：筆記本紙（橫線、紅色邊線、活頁孔）＋這關的路
    function bakeBg(s) {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = C.paper; g.fillRect(0, 0, cw, ch);
      g.translate(ox, oy); g.scale(sc, sc);
      const L = -ox / sc, Rr = (cw - ox) / sc, T = -oy / sc, B = (ch - oy) / sc;
      g.strokeStyle = C.rule; g.lineWidth = 1;
      for (let y = Math.floor(T / 24) * 24 + 12; y < B; y += 24) { g.beginPath(); g.moveTo(L, y); g.lineTo(Rr, y); g.stroke(); }
      g.strokeStyle = C.margin; g.lineWidth = 1.4; g.beginPath(); g.moveTo(30, T); g.lineTo(30, B); g.stroke();
      g.fillStyle = '#ece5d3'; for (let y = 150; y < H; y += 170) { g.beginPath(); g.arc(14, y, 6, 0, TAU); g.fill(); }
      // 路：先畫寬的墨線，再塗路面，留下兩條邊線；中間淡淡的虛線
      const pts = s.path.pts;
      const road = (gg, pass, wob) => pts.forEach((p, i) => { const j = i && i < pts.length - 1 ? D.jit(i + pass * 9, 3) * wob : 0; i ? gg.lineTo(p.x + j, p.y - j) : gg.moveTo(p.x, p.y); });
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = C.ink; g.lineWidth = 36; g.beginPath(); road(g, 0, 1.5); g.stroke();
      g.globalAlpha = 0.4; g.lineWidth = 37; g.beginPath(); road(g, 1, 3); g.stroke(); g.globalAlpha = 1;
      g.strokeStyle = C.road; g.lineWidth = 31; g.beginPath(); road(g, 0, 1.5); g.stroke();
      // 鉛筆塗的陰影（斜線）
      g.save(); g.strokeStyle = C.road2; g.lineWidth = 31; g.beginPath(); road(g, 0, 1.5); g.stroke(); g.restore();
      g.save(); g.setLineDash([2, 9]); g.strokeStyle = 'rgba(139,135,148,.55)'; g.lineWidth = 2; g.beginPath(); road(g, 0, 0); g.stroke(); g.restore();
      g.fillStyle = C.road; g.globalAlpha = 0.55;
      for (let d = 10; d < s.path.total; d += 22) { const p = D.posAt(s.path, d); g.beginPath(); g.ellipse(p.x + D.jit(d, 1) * 18, p.y + D.jit(d, 2) * 18, 5, 2, d, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      // 起點：打翻的墨水
      const p0 = pts[0];
      D.drawSplat(g, p0.x, Math.max(p0.y, D.TOP - 6), 22, C.ink, 0, 3);
      return c;
    }

    function ensure(s) { if (curS !== s) { curS = s; v.fx = []; v.ouchT = 9; v.banner = null; v.cheer = {}; v.kills = {}; v.sel = -1; bg = null; } }
    function addText(x, y, text, col, big) { v.fx.push({ k: 'text', x, y, text, col, big, t: 0, life: big ? 1.3 : 0.9 }); }
    function onEvent(s, e) {
      ensure(s);
      if (e.type === 'kill') {
        const r = D.ENEMIES[Object.keys(D.ENEMIES).find(k => D.ENEMIES[k].kind === e.kind)].r;
        v.fx.push({ k: 'splat', x: e.x, y: e.y, r: r * 1.6, col: e.kind === 'splitter' || e.kind === 'mini' ? C.split : C.ink, t: 0, life: 0.5, seed: e.id });
        addText(e.x, e.y - 14, '+' + e.gold, C.gold);
        if (e.kind === 'boss') v.fx.push({ k: 'bubble', x: e.x, y: e.y - 40, text: '我、我還會回來的…', t: 0, life: 1.6 });
        else if (e.id % 5 === 0) v.fx.push({ k: 'pop', x: e.x, y: e.y - 18, text: '噗！', t: 0, life: 0.6 });
      } else if (e.type === 'bite') {
        v.ouchT = 0;
        const end = s.path.pts[s.path.pts.length - 1];
        v.fx.push({ k: 'bubble', x: end.x, y: end.y - 50, text: e.lives <= 3 ? '快、快沒了啦！' : ['啊嗚！', '好痛！', '不要咬我！'][e.lives % 3], t: 0, life: 1.1, red: true });
        v.fx.push({ k: 'crumb', x: end.x, y: end.y, t: 0, life: 0.7 });
      } else if (e.type === 'splash') v.fx.push({ k: 'splat', x: e.x, y: e.y, r: e.r, col: C.inkT, t: 0, life: 0.45, seed: e.x });
      else if (e.type === 'glue') v.fx.push({ k: 'splat', x: e.x, y: e.y, r: 12, col: C.glue, t: 0, life: 0.5, seed: e.y });
      else if (e.type === 'wave') {
        const boss = /B/.test(s.def.waves[e.n - 1]);
        v.banner = { text: boss ? '大墨王來了！' : `第 ${e.n} 波`, sub: e.bonus ? `提早出兵 +${e.bonus}` : '', t: 0, boss };
      } else if (e.type === 'build' || e.type === 'upgrade') {
        const sp = s.spots[e.spot];
        v.fx.push({ k: 'poof', x: sp.x, y: sp.y, t: 0, life: 0.45 });
        if (e.type === 'upgrade') { v.fx.push({ k: 'sparkle', x: sp.x, y: sp.y - 20, t: 0, life: 0.7 }); addText(sp.x, sp.y - 46, `升到 ${e.lv + 1} 級！`, C.ink); }
        v.cheer[e.spot] = 0;
      } else if (e.type === 'sell') {
        const sp = s.spots[e.spot]; v.fx.push({ k: 'poof', x: sp.x, y: sp.y, t: 0, life: 0.45 }); addText(sp.x, sp.y - 20, '+' + e.gold, C.gold);
      }
    }
    function reset() { v.fx = []; v.ouchT = 9; v.banner = null; v.cheer = {}; v.kills = {}; }

    function hitSpot(s, p) {
      let best = -1, bd = D.SPOT_R + 10;
      s.spots.forEach((sp, i) => { const d = Math.hypot(p.x - sp.x, p.y - (sp.y - (sp.tower ? 12 : 0))); if (d < bd) { bd = d; best = i; } });
      return best;
    }

    function rangeCircle(c, x, y, r, col) {
      c.save(); c.fillStyle = col; c.globalAlpha = 0.12; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.globalAlpha = 0.7; c.setLineDash([6, 6]); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.restore();
    }

    function render(s, dt, clock) {
      ensure(s);
      if (!bg) bg = bakeBg(s);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
      const c = ctx;
      v.ouchT += dt;
      // 選到的空位／塔：射程圈
      if (v.sel >= 0 && s.spots[v.sel]) {
        const sp = s.spots[v.sel], t = sp.tower, type = t ? t.type : v.preview;
        if (type) { const lv = t ? Math.min(2, t.lv + (v.previewUp ? 1 : 0)) : 0; rangeCircle(c, sp.x, sp.y, D.TOWERS[type].lv[lv].range, type === 'ink' ? C.inkT : type === 'glue' ? C.glue : C.gold); }
      }
      // 空位
      s.spots.forEach((sp, i) => { if (!sp.tower) D.drawSpot(c, sp.x, sp.y, clock, i === v.sel, i + 1); });
      // 小餅乾
      const end = s.path.pts[s.path.pts.length - 1];
      const near = s.enemies.some(e => e.d > s.path.total - 150);
      const mood = s.result === 'win' ? 'cheer' : s.result === 'lose' ? 'sad' : v.ouchT < 0.8 ? 'ouch' : near ? 'worry' : 'happy';
      D.drawCookie(c, end.x, end.y, s.lives / s.maxLives, mood, clock);
      // 塔和蟲照 y 排序（下面的蓋住上面的）
      const items = [];
      s.spots.forEach((sp, i) => { if (sp.tower) items.push({ y: sp.y, f: () => {
        const t = sp.tower;
        if (v.kills[i] !== undefined && t.kills > v.kills[i]) v.cheer[i] = 0;
        v.kills[i] = t.kills;
        if (v.cheer[i] !== undefined) v.cheer[i] += dt;
        const tm = v.cheer[i] !== undefined && v.cheer[i] < 0.45 ? 'cheer' : 'idle';
        c.save(); c.translate(sp.x, sp.y + 8); c.scale(1.15, 1.15); D.drawTower(c, t.type, t.lv, clock, t.aim, t.fireT, tm, i * 7 + 1); c.restore();
      } }); });
      for (const e of s.enemies) items.push({ y: e.y, f: () => {
        const m = e.hitT < 0.12 ? 'hit' : e.slowT > 0 ? 'slow' : e.d > s.path.total - 110 ? 'drool' : 'walk';
        c.save(); c.translate(e.x, e.y); c.scale(1.15, 1.15); D.drawEnemy(c, e.kind, e.r, e.a, m, clock, e.id); c.restore();
        if (e.hp < e.maxHp) {   // 血條：手畫的小框
          const w = Math.max(18, e.r * 2), y = e.y - e.r - (e.kind === 'boss' ? 22 : 9);
          c.fillStyle = C.white; c.fillRect(e.x - w / 2, y, w, 4);
          c.fillStyle = e.kind === 'boss' ? C.red : '#55b56a'; c.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4);
          c.strokeStyle = C.ink; c.lineWidth = 1; c.strokeRect(e.x - w / 2, y, w, 4);
        }
      } });
      items.sort((a, b) => a.y - b.y).forEach(it => it.f());
      // 子彈
      for (const sh of s.shots) {
        c.save(); c.translate(sh.x, sh.y);
        if (sh.kind === 'pencil') {      // 一小截鉛筆芯
          c.rotate(sh.a || 0); c.strokeStyle = C.ink; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, 0); c.lineTo(4, 0); c.stroke();
          c.fillStyle = C.pencil; c.fillRect(-8, -1.5, 6, 3);
        } else if (sh.kind === 'ink') {  // 飛過去的墨水球
          c.fillStyle = C.inkT; c.strokeStyle = C.ink; c.lineWidth = 1.6; c.beginPath(); D.blobPath(c, 0, 0, 7, 6, 4, 0, 0.2); c.fill(); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-2, -2, 2, 0, TAU); c.fill();
        } else {                          // 膠水滴
          c.fillStyle = C.glue; c.strokeStyle = C.ink; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill(); c.stroke();
        }
        c.restore();
      }
      // 特效
      for (const f of v.fx) {
        f.t += dt; const k = f.t / f.life;
        if (f.k === 'splat') D.drawSplat(c, f.x, f.y, f.r, f.col, k, f.seed);
        else if (f.k === 'poof') { c.save(); c.globalAlpha = 1 - k; c.strokeStyle = C.ink; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * TAU / 6, r1 = 14 + k * 16; c.beginPath(); c.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * 0.6); c.lineTo(f.x + Math.cos(a) * (r1 + 6), f.y + Math.sin(a) * (r1 + 6) * 0.6); c.stroke(); } c.restore(); }
        else if (f.k === 'sparkle') { for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + k * 2; D.drawStar(c, f.x + Math.cos(a) * (10 + k * 20), f.y + Math.sin(a) * (10 + k * 20) - k * 10, 5 * (1 - k * 0.5), C.gold, 0); } }
        else if (f.k === 'crumb') { c.save(); c.fillStyle = C.cookie; c.strokeStyle = C.ink; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; const d = 10 + k * 30; c.beginPath(); c.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + k * k * 30, 2.4, 0, TAU); c.fill(); c.stroke(); } c.restore(); }
        else if (f.k === 'text') {
          c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2); c.font = `900 ${f.big ? 22 : 13}px ${FONT}`; c.textAlign = 'center';
          c.lineWidth = 3.5; c.strokeStyle = C.paper; c.strokeText(f.text, f.x, f.y - k * 18); c.fillStyle = f.col; c.fillText(f.text, f.x, f.y - k * 18); c.restore();
        } else if (f.k === 'pop') {
          c.save(); c.globalAlpha = 1 - k; c.font = `900 ${14 + k * 6}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = C.ink; c.fillText(f.text, f.x, f.y - k * 8); c.restore();
        } else if (f.k === 'bubble') bubble(c, f.x, f.y - Math.min(1, k * 4) * 6, f.text, Math.min(1, (1 - k) * 4), f.red);
      }
      v.fx = v.fx.filter(f => f.t < f.life);
      // 大標題：第 N 波／大墨王來了
      if (v.banner) {
        const b = v.banner; b.t += dt;
        const k = b.t < 0.25 ? b.t / 0.25 : b.t > 1.4 ? Math.max(0, 1 - (b.t - 1.4) / 0.3) : 1;
        if (b.t > 1.7) v.banner = null;
        else {
          c.save(); c.globalAlpha = k; c.translate(W / 2, 250); c.rotate(-0.04); c.scale(0.7 + k * 0.3, 0.7 + k * 0.3);
          c.font = `900 ${b.boss ? 40 : 34}px ${FONT}`; c.textAlign = 'center';
          c.lineWidth = 8; c.strokeStyle = C.paper; c.strokeText(b.text, 0, 0);
          c.fillStyle = b.boss ? C.red : C.ink; c.fillText(b.text, 0, 0);
          c.strokeStyle = C.ink; c.lineWidth = 2.5; c.beginPath(); D.wline(c, -90, 10, 90, 10, 5, 0); c.stroke();
          if (b.sub) { c.font = `900 16px ${FONT}`; c.fillStyle = C.gold; c.strokeStyle = C.paper; c.lineWidth = 4; c.strokeText(b.sub, 0, 32); c.fillText(b.sub, 0, 32); }
          c.restore();
        }
      }
    }
    const FONT = '-apple-system, "PingFang TC", "Noto Sans TC", sans-serif';
    function bubble(c, x, y, text, a, red) {
      c.save(); c.globalAlpha = a; c.font = `900 14px ${FONT}`;
      const w = c.measureText(text).width + 18, h = 26;
      x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); y = Math.max(D.TOP + h, y);
      c.fillStyle = red ? '#fff1ef' : C.white; c.strokeStyle = C.ink; c.lineWidth = 2;
      c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 10); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x, y + 7); c.lineTo(x + 5, y); c.fill(); c.stroke();
      c.fillStyle = red ? C.red : C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y - h / 2 + 1);
      c.restore();
    }

    resize();
    return {
      resize, render, onEvent, reset, toWorld, toScreen, hitSpot,
      select(i, preview, up) { v.sel = i; v.preview = preview || null; v.previewUp = !!up; },
      get scale() { return sc; },
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
