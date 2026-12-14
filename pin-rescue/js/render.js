// 小礦工拔拔樂：畫面（Canvas 2D，A. 冒險漫畫風）
//   const r = Pin.createRenderer(canvas, art, theme, { maxDpr: 2.5 })   （opts 可省略）
//   r.render(state, dt, time)       每幀呼叫；dt、time 單位是秒
//   r.hitPin(clientX, clientY)      → 被點到的插銷 id（只算還沒拔的；把手和棒身都有寬鬆觸控範圍）或 null
//   r.resize()                      canvas 的 CSS 大小改變後呼叫（換方向、視窗縮放）
//   r.toWorld(clientX, clientY)     → [x, y] 世界座標（除錯／UI 用）
// 世界是 360×640（y 往下），等比縮放置中，多出來的地方用岩壁紋路補滿。
// 效能：背景（洞、牆、墨線、明暗、網點）只在換關／換尺寸時烘一次；每顆球每幀只 drawImage 1～2 次、
// 不用任何每幀漸層／filter／shadowBlur。光暈是烘好的放射圖用 'lighter' 疊，每幀最多約 40 張。
// sim 的欄位名稱可能會變：全部經過下面的 get* 小函式讀，整合時只改那裡。
(function (root) {
  'use strict';
  const P = root.Pin = root.Pin || {};
  const WW = 360, WH = 640;

  // ---------- 讀 state 的小函式（欄位改名只改這裡） ----------
  const getBalls = s => s.balls || [];
  const getWalls = s => s.walls || (s.def && s.def.walls) || [];
  const getPins = s => s.pins || [];
  const getHero = s => s.hero || null;
  const getMonsters = s => s.monsters || [];
  const getEvents = s => s.events || [];
  const ballKind = b => b.kind || b.type;
  // 牆：{ax,ay,bx,by,w}；也接受 {a:[x,y], b:[x,y]} 或 {x1,y1,x2,y2}
  const wallSeg = w => w.a ? [w.a[0], w.a[1], w.b[0], w.b[1]] : w.x1 !== undefined ? [w.x1, w.y1, w.x2, w.y2] : [w.ax, w.ay, w.bx, w.by];
  const wallW = w => w.w || w.width || w.r * 2 || 12;
  const pinSeg = p => p.a ? [p.a[0], p.a[1], p.b[0], p.b[1]] : [p.ax, p.ay, p.bx, p.by];
  const pinDir = p => p.dir ? (Array.isArray(p.dir) ? p.dir : [p.dir.x, p.dir.y]) : [p.dx || 1, p.dy || 0];
  const pinOut = p => p.out !== undefined ? p.out : (p.pulled ? 1 : 0);
  // 角色的 (x, y) 當成碰撞圓的圓心 → 腳底在 y + r。若 sim 改成腳底座標，改這兩行
  const heroFeet = h => [h.x, h.y + (h.r || 16)];
  const monFeet = m => [m.x, m.y + (m.r || 16)];

  function createRenderer(canvas, art, theme, opts) {
    const MAX_DPR = (opts && opts.maxDpr) || 2.5; // 同白血球；舊 iPad 掉幀可改 2
    const ctx = canvas.getContext('2d');
    const COL = theme.colors || {}, REF = theme.ref || { heroR: 16, monsterR: 16, ballR: 10, pinW: 10, wallInk: 2.6 };
    let W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0, S = 1;
    let bg = null, bgKey = '', vignette = null;

    function resize() {
      dpr = Math.min(MAX_DPR, root.devicePixelRatio || 1);
      W = canvas.clientWidth || canvas.width; H = canvas.clientHeight || canvas.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      k = Math.min(W / WW, H / WH);
      ox = (W - WW * k) / 2; oy = (H - WH * k) / 2;
      S = dpr * k;
      bgKey = '';
      if (art.rebake && Math.abs(S / art.scale - 1) > 0.12) art.rebake(S);
      vignette = null;
    }
    resize();

    // 世界 → 裝置像素
    let shx = 0, shy = 0;
    const DX = x => (ox + shx) * dpr + x * S, DY = y => (oy + shy) * dpr + y * S;
    const setWorld = () => ctx.setTransform(S, 0, 0, S, (ox + shx) * dpr, (oy + shy) * dpr);

    // ---------- 背景：烘一次 ----------
    function pattern(c, key, tileWorld) {
      const sp = art.get(key); if (!sp) return '#222';
      const p = c.createPattern(sp.frames[0], 'repeat');
      const m = (tileWorld || sp.w) / sp.frames[0].width; // 圖的 1 像素＝幾個世界單位
      if (p.setTransform && root.DOMMatrix) p.setTransform(new DOMMatrix().scale(m, m));
      return p;
    }
    function strokeWalls(c, walls, extra, dx = 0, dy = 0, mul = 1) {
      // 依粗細分組（同粗細一起 stroke），讓接頭自然融在一起
      const groups = new Map();
      for (const w of walls) { const lw = wallW(w) * mul + extra; (groups.get(lw) || groups.set(lw, []).get(lw)).push(w); }
      for (const [lw, list] of groups) {
        c.lineWidth = Math.max(0.5, lw); c.beginPath();
        for (const w of list) { const [ax, ay, bx, by] = wallSeg(w); c.moveTo(ax + dx, ay + dy); c.lineTo(bx + dx + (ax === bx && ay === by ? 0.01 : 0), by + dy); }
        c.stroke();
      }
    }
    function buildBg(state) {
      const cw = canvas.width, ch = canvas.height;
      if (!bg || bg.width !== cw || bg.height !== ch) { bg = document.createElement('canvas'); bg.width = cw; bg.height = ch; }
      const b = bg.getContext('2d');
      b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1;
      // 留白：岩壁紋路＋壓暗
      b.fillStyle = COL.letterbox || '#0d0710'; b.fillRect(0, 0, cw, ch);
      b.setTransform(S, 0, 0, S, ox * dpr, oy * dpr);
      b.fillStyle = pattern(b, 'tile_wall'); b.fillRect(-ox / k - 64, -oy / k - 64, W / k + 128, H / k + 128);
      b.fillStyle = 'rgba(10,5,12,.55)'; b.fillRect(-ox / k - 64, -oy / k - 64, W / k + 128, H / k + 128);
      // 洞內
      b.save(); b.beginPath(); b.rect(0, 0, WW, WH); b.clip();
      b.fillStyle = pattern(b, 'tile_bg'); b.fillRect(0, 0, WW, WH);
      const g = b.createLinearGradient(0, 0, 0, WH);
      g.addColorStop(0, 'rgba(20,12,25,.55)'); g.addColorStop(0.55, 'rgba(30,16,25,0)'); g.addColorStop(1, 'rgba(90,30,10,.35)');
      b.fillStyle = g; b.fillRect(0, 0, WW, WH);
      const walls = state ? getWalls(state) : [];
      const ink = REF.wallInk || 2.6;
      b.lineCap = 'round'; b.lineJoin = 'round';
      // 漫畫式硬邊落影
      b.strokeStyle = 'rgba(0,0,0,.5)'; strokeWalls(b, walls, ink * 2, 3, 4);
      // 墨線
      b.strokeStyle = COL.ink || '#170d0b'; strokeWalls(b, walls, ink * 2);
      // 岩石層（另一張圖上做兩階明暗，再貼回來）
      const L = document.createElement('canvas'); L.width = cw; L.height = ch;
      const l = L.getContext('2d'); l.setTransform(S, 0, 0, S, ox * dpr, oy * dpr); l.lineCap = 'round'; l.lineJoin = 'round';
      l.strokeStyle = COL.rockDark || '#2b1b2f'; strokeWalls(l, walls, 0);
      l.globalCompositeOperation = 'source-atop';
      // 亮面：整條往左上偏一點 → 右下留一條暗面
      for (const w of walls) {
        const ww = wallW(w), off = ww * 0.2;
        l.strokeStyle = pattern(l, 'tile_wall'); l.lineWidth = ww;
        const [ax, ay, bx, by] = wallSeg(w); l.beginPath(); l.moveTo(ax - off * 0.6, ay - off); l.lineTo(bx - off * 0.6, by - off); l.stroke();
      }
      // 左上邊緣亮線
      for (const w of walls) {
        const ww = wallW(w), off = ww * 0.4;
        l.strokeStyle = COL.rockEdge || '#8a6c92'; l.lineWidth = Math.max(1, ww * 0.13);
        const [ax, ay, bx, by] = wallSeg(w); l.beginPath(); l.moveTo(ax - off * 0.5, ay - off); l.lineTo(bx - off * 0.5, by - off); l.stroke();
      }
      l.globalCompositeOperation = 'source-over';
      b.setTransform(1, 0, 0, 1, 0, 0); b.drawImage(L, 0, 0);
      b.restore();
      // 世界外框
      b.setTransform(S, 0, 0, S, ox * dpr, oy * dpr);
      b.strokeStyle = COL.ink || '#170d0b'; b.lineWidth = 4; b.strokeRect(-1, -1, WW + 2, WH + 2);
    }
    function wallsSig(state) {
      const ws = getWalls(state); let s = ws.length;
      for (const w of ws) { const [ax, ay, bx, by] = wallSeg(w); s = (s * 31 + ax * 7 + ay * 13 + bx * 17 + by * 19 + wallW(w)) % 1e9; }
      return s;
    }
    let lastDef = null, defId = 0, lastT = 0;

    // ---------- 紅色暈影（烘一次，低解析度拉伸） ----------
    function getVignette() {
      if (vignette) return vignette;
      const c = document.createElement('canvas'); c.width = 90; c.height = 160;
      const x = c.getContext('2d'), g = x.createRadialGradient(45, 96, 20, 45, 90, 110);
      g.addColorStop(0, 'rgba(255,42,0,0)'); g.addColorStop(0.5, 'rgba(255,42,0,0.05)'); g.addColorStop(1, 'rgba(255,30,0,0.55)');
      x.fillStyle = g; x.fillRect(0, 0, 90, 160);
      return (vignette = c);
    }

    // ---------- 粒子池 ----------
    const N = 240, parts = [];
    for (let i = 0; i < N; i++) parts.push({ on: false });
    let pHead = 0;
    function spawn(key, x, y, vx, vy, life, s0, s1, grav, add, rot, vr) {
      const p = parts[pHead]; pHead = (pHead + 1) % N;
      p.on = true; p.key = key; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.life = life;
      p.s0 = s0; p.s1 = s1; p.g = grav || 0; p.add = !!add; p.rot = rot || 0; p.vr = vr || 0;
    }
    const rnd = (a, b) => a + Math.random() * (b - a);
    let seen = new WeakSet();
    function eventPos(e, state) {
      if (e.type === 'pull' && (e.pinId !== undefined || e.id !== undefined)) {
        const p = getPins(state).find(q => q.id === (e.pinId ?? e.id));
        if (p) { const h = pinGeom(p); return [h.hx, h.hy]; }
      }
      if (e.x !== undefined) return [e.x, e.y];
      if (e.pinId !== undefined || e.id !== undefined) {
        const p = getPins(state).find(q => q.id === (e.pinId ?? e.id));
        if (p) { const h = pinGeom(p); return [h.hx, h.hy]; }
      }
      return null;
    }
    function consumeEvents(state) {
      const ev = getEvents(state); let n = 0;
      for (let i = 0; i < ev.length && n < 40; i++) {
        const e = ev[i]; if (!e || typeof e !== 'object' || seen.has(e)) continue;
        seen.add(e); n++;
        const pos = eventPos(e, state); if (!pos) continue;
        const [x, y] = pos;
        switch (e.type) {
          case 'steam':
            spawn('fx_steam', x, y, rnd(-10, 10), rnd(-45, -30), 0.8, 0.5, 1.4, -10, false, 0, 0);
            if (Math.random() < 0.5) spawn('fx_steam', x + rnd(-6, 6), y - 4, rnd(-14, 14), rnd(-60, -40), 0.6, 0.3, 1, 0, false);
            break;
          case 'burn':
            spawn('fx_smoke', x, y, rnd(-8, 8), rnd(-35, -25), 0.6, 0.35, 0.9, 0, false);
            for (let j = 0; j < 3; j++) spawn('fx_ember', x, y, rnd(-50, 50), rnd(-120, -60), 0.5, 1, 0.4, 320, true);
            break;
          case 'coin':
            spawn('fx_sparkle', x + rnd(-4, 4), y + rnd(-6, 0), 0, -25, 0.45, 0.5, 1.1, 0, false, rnd(-0.4, 0.4), rnd(-3, 3));
            break;
          case 'monsterBurn':
            spawn('fx_pop', x, y - 14, 0, 0, 0.3, 0.8, 1.7, 0, false, rnd(0, 1));
            for (let j = 0; j < 4; j++) spawn('fx_smoke', x + rnd(-12, 12), y - rnd(10, 30), rnd(-20, 20), rnd(-50, -25), 0.9, 0.6, 1.5, 0, false);
            for (let j = 0; j < 7; j++) spawn('fx_ember', x, y - 16, rnd(-90, 90), rnd(-180, -60), 0.7, 1.3, 0.4, 320, true);
            shake(0.18);
            break;
          case 'pull':
            spawn('fx_dust', x, y, 0, 0, 0.28, 0.6, 1.6, 0, false, rnd(0, 1));
            break;
          default: break;
        }
      }
    }
    function drawParticles(dt) {
      for (const p of parts) {
        if (!p.on) continue;
        p.t += dt; if (p.t >= p.life) { p.on = false; continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const sp = art.get(p.key); if (!sp) continue;
        const u = p.t / p.life, s = p.s0 + (p.s1 - p.s0) * u, w = sp.w * s, h = sp.h * s;
        ctx.globalAlpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
        ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
        const c = Math.cos(p.rot) * S, si = Math.sin(p.rot) * S;
        ctx.setTransform(c, si, -si, c, DX(p.x), DY(p.y));
        ctx.drawImage(sp.frames[0], -w / 2, -h / 2, w, h);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }

    // ---------- 震動 ----------
    let shakeT = 0, shakeAmp = 0;
    function shake(t, amp = 6) { shakeT = Math.max(shakeT, t); shakeAmp = amp; }

    // ---------- 插銷幾何 ----------
    // 把手在「往 dir 方向比較遠」的那端；拔出時整根往 dir 滑出（滑 out×(長度+把手)），最後淡出
    function pinGeom(p) {
      const [ax, ay, bx, by] = pinSeg(p);
      let [dx, dy] = pinDir(p); const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const handleAtB = (bx - ax) * dx + (by - ay) * dy >= 0;
      const tx = handleAtB ? ax : bx, ty = handleAtB ? ay : by, hx0 = handleAtB ? bx : ax, hy0 = handleAtB ? by : ay;
      const L = Math.hypot(hx0 - tx, hy0 - ty) || 1;
      const ux = (hx0 - tx) / L, uy = (hy0 - ty) / L;
      const out = Math.max(0, Math.min(1, pinOut(p))), pw = p.w || REF.pinW || 10;
      // sim 有 ox/oy（實際滑出的位移，跟碰撞一致）就用它；沒有就用 out × 行程估
      let sx, sy;
      if (p.ox !== undefined) { sx = tx + p.ox; sy = ty + p.oy; }
      else { const slide = out * (p.travel || L + pw + 4); sx = tx + dx * slide; sy = ty + dy * slide; }
      const ex = sx + ux * L, ey = sy + uy * L;
      const ring = pw * 1.35; // 把手圓環中心到棒端的距離
      return { tx: sx, ty: sy, ex, ey, ux, uy, L, pw, out, hx: ex + ux * ring, hy: ey + uy * ring };
    }
    function drawPins(state) {
      const rod = art.get('pin_rod'), tip = art.get('pin_tip'), han = art.get('pin_handle');
      if (!rod) return;
      for (const p of getPins(state)) {
        const g = pinGeom(p); if (g.out >= 1) continue;
        ctx.globalAlpha = g.out > 0.75 ? (1 - g.out) / 0.25 : 1;
        ctx.setTransform(S * g.ux, S * g.uy, -S * g.uy, S * g.ux, DX(g.tx), DY(g.ty));
        const pw = g.pw, hk = pw / 10;
        ctx.drawImage(rod.frames[0], pw * 0.5, -pw / 2, Math.max(0, g.L - pw * 0.5), pw);
        ctx.drawImage(tip.frames[0], 0, -pw / 2, pw, pw);
        ctx.drawImage(han.frames[0], g.L - 3 * hk, -han.h * hk / 2, han.w * hk, han.h * hk);
      }
      ctx.globalAlpha = 1;
    }

    // ---------- 球 ----------
    const ballSets = new Map(); // r（0.5 一格）→ 各種球的「剛好像素」圖
    function ballSet(r) {
      const key = Math.round(r * 2) / 2 + '|' + S.toFixed(4) + '|' + art.scale;
      let s = ballSets.get(key);
      if (!s) {
        // 以 renderer 的實際縮放 S 決定像素大小（art.scale 可能和 S 不同）→ 畫的時候 1:1
        const f = r / (REF.ballR || 10) * (S / art.scale), sz = n => { const sp = art.get(n); return sp ? art.sized(n, sp.w * f, sp.h * f) : null; };
        s = { gold: sz('ball_gold'), stone: sz('ball_stone'), wInk: sz('ball_water_ink'), w: sz('ball_water'), wHi: sz('ball_water_hi'),
          lInk: sz('ball_lava_ink'), l: sz('ball_lava'), lCore: sz('ball_lava_core') };
        s.half = s.gold.width / 2;
        ballSets.set(key, s);
        if (ballSets.size > 24) ballSets.delete(ballSets.keys().next().value);
      }
      return s;
    }
    function drawBalls(balls) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const X0 = (ox + shx) * dpr, Y0 = (oy + shy) * dpr;
      let lastR = -1, set = null;
      const pass = (kind, pick) => {
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i]; if (ballKind(b) !== kind) continue;
          if (b.r !== lastR) { lastR = b.r; set = ballSet(b.r || REF.ballR); }
          const img = pick(set, i);
          ctx.drawImage(img, X0 + b.x * S - set.half, Y0 + b.y * S - set.half);
        }
      };
      pass('stone', s => s.stone);
      pass('water', s => s.wInk);
      pass('water', (s, i) => (i % 3 === 0 ? s.wHi : s.w));
      pass('gold', s => s.gold);
      pass('lava', s => s.lInk);
      pass('lava', (s, i) => (i % 2 ? s.lCore : s.l));
    }
    // 岩漿／金幣照亮附近：每 40×40 格最多一張光暈
    const CELL = 40, CX = Math.ceil(WW / CELL) + 2, CY = Math.ceil(WH / CELL) + 2;
    const stamp = new Uint32Array(CX * CY), stampG = new Uint32Array(CX * CY);
    let frameNo = 0;
    function drawGlows(balls, time) {
      frameNo++;
      const gl = art.get('glow_lava'), gg = art.get('glow_gold');
      if (!gl) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      const X0 = (ox + shx) * dpr, Y0 = (oy + shy) * dpr;
      let nl = 0, ng = 0;
      const flick = 0.85 + Math.sin(time * 7) * 0.08 + Math.sin(time * 13.3) * 0.05;
      const dl = 84 * S * flick, dg = 56 * S;
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i], kd = ballKind(b);
        if (kd !== 'lava' && kd !== 'gold') continue;
        const cx = Math.floor(b.x / CELL) + 1, cy = Math.floor(b.y / CELL) + 1;
        if (cx < 0 || cy < 0 || cx >= CX || cy >= CY) continue;
        const ci = cy * CX + cx;
        if (kd === 'lava') {
          if (stamp[ci] === frameNo || nl >= 40) continue;
          stamp[ci] = frameNo; nl++;
          ctx.globalAlpha = 0.75;
          ctx.drawImage(gl.frames[0], X0 + b.x * S - dl / 2, Y0 + b.y * S - dl / 2, dl, dl);
        } else {
          if (stampG[ci] === frameNo || ng >= 14) continue;
          stampG[ci] = frameNo; ng++;
          ctx.globalAlpha = 0.5;
          ctx.drawImage(gg.frames[0], X0 + b.x * S - dg / 2, Y0 + b.y * S - dg / 2, dg, dg);
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }

    // ---------- 角色 ----------
    function spr(sp, f, x, y, s, flip, alpha) {
      if (!sp) return;
      const img = sp.frames[f % sp.frames.length], w = sp.w * s, h = sp.h * s;
      ctx.setTransform(flip ? -S : S, 0, 0, S, DX(x), DY(y));
      if (alpha !== undefined) ctx.globalAlpha = alpha;
      ctx.drawImage(img, -w * sp.ax, -h * sp.ay, w, h);
      if (alpha !== undefined) ctx.globalAlpha = 1;
    }
    const frameOf = (sp, t) => (sp && sp.fps ? Math.floor(t * sp.fps) : 0);
    let deadAt = new WeakMap();
    function drawMonsters(state, time) {
      const h = getHero(state);
      for (const m of getMonsters(state)) {
        const [x, y] = monFeet(m), s = (m.r || REF.monsterR) / REF.monsterR;
        if (m.alive !== false) deadAt.delete(m);
        if (m.alive === false) {
          if (!deadAt.has(m)) deadAt.set(m, time);
          const age = time - deadAt.get(m);
          if (age > 2.2) continue;
          spr(art.get('monster_burnt'), 0, x, y, s, false, age > 1.6 ? 1 - (age - 1.6) / 0.6 : 1);
          continue;
        }
        const moving = Math.abs(m.vx || 0) > 2, sp = art.get(moving ? 'monster_walk' : 'monster_idle');
        const flip = moving ? m.vx > 0 : (h ? h.x > m.x : false);
        spr(sp, frameOf(sp, time + (m.x || 0) * 0.013), x, y, s, flip);
      }
    }
    function heroKey(h, state) {
      const st = h.state || 'idle';
      if (st === 'lose' || state.result === 'lose') return 'hero_lose';
      if (st === 'scared') return 'hero_scared';
      if (st === 'happy' || state.result === 'win') return 'hero_happy';
      return 'hero_idle';
    }
    function drawHero(state, time) {
      const h = getHero(state); if (!h) return;
      const [x, y] = heroFeet(h), s = (h.r || REF.heroR) / REF.heroR, key = heroKey(h, state), sp = art.get(key);
      let jx = 0, jy = 0;
      if (key === 'hero_scared') jx = Math.sin(time * 70) * 0.7;
      if (key === 'hero_happy') jy = -Math.abs(Math.sin(time * 9)) * 5;
      const flip = h.face !== undefined ? h.face < 0 : false;
      spr(sp, frameOf(sp, time), x + jx, y + jy, s, flip);
    }

    // ---------- 關鍵瞬間：紅暈＋集中線＋「糟了！」 ----------
    let drama = 0, bubbleT = 0, lastResult = null;
    function drawDrama(state, dt, time) {
      const h = getHero(state);
      const want = h && h.state === 'scared' && !state.result ? 1 : 0;
      drama += (want - drama) * Math.min(1, dt * (want ? 8 : 4));
      if (want) bubbleT += dt; else bubbleT = 0;
      if (drama < 0.02 || !h) return;
      const [fx, fy] = heroFeet(h), s = (h.r || REF.heroR) / REF.heroR, cy = fy - 50 * s;
      // 主角身上的紅光
      const gr = art.get('glow_red');
      if (gr) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * drama;
        ctx.setTransform(S, 0, 0, S, DX(fx), DY(cy));
        ctx.drawImage(gr.frames[0], -60, -70, 120, 140);
        ctx.globalCompositeOperation = 'source-over';
      }
      // 集中線（只在世界框內）
      const sl = art.get('fx_speed');
      if (sl) {
        ctx.save();
        ctx.setTransform(S, 0, 0, S, DX(0), DY(0)); ctx.beginPath(); ctx.rect(0, 0, WW, WH); ctx.clip();
        ctx.globalAlpha = 0.55 * drama;
        const sz = 900;
        ctx.drawImage(sl.frames[frameOf(sl, time) % sl.frames.length], fx - sz / 2, cy - sz / 2, sz, sz);
        ctx.restore();
      }
      // 紅色暈影（螢幕座標，拉滿）
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = drama; ctx.drawImage(getVignette(), 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      // 「糟了！」對話框：主角頭的左上（靠邊就換到右上），彈出
      const bub = art.label('bubble_oops');
      if (bub && bubbleT > 0.05) {
        const u = Math.min(1, (bubbleT - 0.05) / 0.22), pop = u < 1 ? 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2) : 1;
        const side = fx < 110 ? 1 : -1;
        const bx = Math.max(46, Math.min(WW - 46, fx + side * 44 * s)), by = Math.max(40, fy - 98 * s);
        const wob = Math.sin(time * 16) * 0.04, sc = pop * (1 + Math.sin(time * 20) * 0.03);
        const c = Math.cos(wob) * S * sc, si = Math.sin(wob) * S * sc;
        ctx.setTransform(c, si, -si, c, DX(bx), DY(by));
        ctx.drawImage(bub.frames[0], -bub.w / 2, -bub.h / 2, bub.w, bub.h);
      }
    }

    function render(state, dt, time) {
      dt = Math.min(0.05, Math.max(0, dt || 0)); time = time || 0;
      if (!state) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = COL.letterbox || '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
      // 換關（def 換了）→ 清特效、重烘背景
      // 重玩同一關：t 倒退 → 清特效（背景不用重烘）
      const st = state.t || 0;
      if (state.def !== lastDef || st < lastT - 1e-6) {
        if (state.def !== lastDef) { lastDef = state.def; defId++; }
        for (const p of parts) p.on = false; drama = 0; bubbleT = 0; shakeT = 0; lastResult = null; seen = new WeakSet(); deadAt = new WeakMap();
      }
      lastT = st;
      const key = defId + '|' + wallsSig(state) + '|' + canvas.width + 'x' + canvas.height + '|' + (art.version || 0);
      if (key !== bgKey) { buildBg(state); bgKey = key; }
      if (state.result === 'lose' && lastResult !== 'lose') shake(0.45, 7);
      lastResult = state.result;
      // 震動
      if (shakeT > 0) { shakeT -= dt; const a = shakeAmp * Math.min(1, shakeT / 0.3); shx = (Math.random() * 2 - 1) * a; shy = (Math.random() * 2 - 1) * a; }
      else shx = shy = 0;

      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (shx || shy) { ctx.fillStyle = COL.letterbox || '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      ctx.drawImage(bg, shx * dpr, shy * dpr);

      const balls = getBalls(state);
      consumeEvents(state);
      drawGlows(balls, time);
      drawBalls(balls);
      drawPins(state);
      drawMonsters(state, time);
      drawHero(state, time);
      drawParticles(dt);
      drawDrama(state, dt, time);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // ---------- 點插銷 ----------
    function toWorld(clientX, clientY) {
      const rc = canvas.getBoundingClientRect();
      const sx = rc.width ? W / rc.width : 1, sy = rc.height ? H / rc.height : 1;
      return [((clientX - rc.left) * sx - ox) / k, ((clientY - rc.top) * sy - oy) / k];
    }
    function hitPin(clientX, clientY) {
      if (!lastState) return null;
      const [x, y] = toWorld(clientX, clientY);
      const tolRod = Math.max(22 / k, 12), tolHandle = Math.max(30 / k, 18);
      let best = null, bestD = Infinity;
      for (const p of getPins(lastState)) {
        if (p.pulled || pinOut(p) > 0) continue;
        const g = pinGeom(p);
        const vx = g.ex - g.tx, vy = g.ey - g.ty, l2 = vx * vx + vy * vy || 1;
        const u = Math.max(0, Math.min(1, ((x - g.tx) * vx + (y - g.ty) * vy) / l2));
        const dRod = Math.hypot(x - (g.tx + vx * u), y - (g.ty + vy * u)) / tolRod;
        const dHan = Math.hypot(x - g.hx, y - g.hy) / tolHandle;
        const d = Math.min(dRod, dHan);
        if (d <= 1 && d < bestD) { bestD = d; best = p.id; }
      }
      return best;
    }
    let lastState = null;
    const api = {
      render(state, dt, time) { lastState = state; render(state, dt, time); },
      hitPin, resize, toWorld,
      shake,
    };
    return api;
  }
  P.createRenderer = createRenderer;
})(window);
