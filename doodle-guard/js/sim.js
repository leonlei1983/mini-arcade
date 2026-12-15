// 塗鴉守衛隊：純邏輯（node 可測）。墨漬蟲沿著鉛筆畫的路爬向小餅乾；在空位蓋塔（鉛筆、墨水瓶、膠水），
// 打倒蟲拿錢、蓋更多塔或升級；蟲爬到餅乾就咬一口（扣命）。撐過所有波＝過關，命歸零＝失敗。
// 沒有亂數：同一關、同樣的操作，結果一定一樣（測試和平衡工具靠這個）。
(function (root) {
  'use strict';
  const D = root.Dg = root.Dg || {};
  D.W = 360; D.H = 640; D.TOP = 92; D.BOTTOM = 598;
  D.DT = 1 / 60;
  D.WAVE_GAP = 5;        // 一波出完後，下一波自動來的倒數（秒）
  D.CALL_BONUS = 3;      // 提早叫下一波：每提早 1 秒給的錢
  D.SELL = 0.7;          // 賣塔退多少
  D.SPOT_R = 20;         // 空位半徑（點擊判定 + 畫圖）

  // ---------- 塔：三種，各三級 ----------
  D.TOWERS = {
    pencil: { name: '鉛筆塔', cost: 50, up: [60, 110], lv: [
      { dmg: 9, rate: 0.32, range: 86 }, { dmg: 16, rate: 0.28, range: 94 }, { dmg: 28, rate: 0.24, range: 104 }] },
    ink: { name: '墨水瓶', cost: 80, up: [90, 150], lv: [
      { dmg: 20, rate: 1.0, range: 80, splash: 34 }, { dmg: 36, rate: 0.95, range: 86, splash: 40 }, { dmg: 62, rate: 0.9, range: 94, splash: 46 }] },
    glue: { name: '膠水塔', cost: 60, up: [60, 100], lv: [
      { dmg: 3, rate: 0.7, range: 76, slow: 0.4, slowT: 1.4 }, { dmg: 5, rate: 0.6, range: 84, slow: 0.5, slowT: 1.6 }, { dmg: 8, rate: 0.5, range: 92, slow: 0.6, slowT: 1.8, splash: 32 }] },
  };
  D.TOWER_KEYS = ['pencil', 'ink', 'glue'];
  // ---------- 墨漬蟲 ----------
  D.ENEMIES = {
    b: { kind: 'blob', hp: 30, speed: 52, gold: 5, r: 10, bite: 1, gap: 0.55 },
    r: { kind: 'runner', hp: 20, speed: 96, gold: 4, r: 8, bite: 1, gap: 0.4 },
    t: { kind: 'tank', hp: 140, speed: 34, gold: 12, r: 14, bite: 2, gap: 1.1, armor: 6 },
    s: { kind: 'splitter', hp: 70, speed: 46, gold: 6, r: 12, bite: 1, gap: 0.8 },
    m: { kind: 'mini', hp: 22, speed: 64, gold: 2, r: 7, bite: 1, gap: 0.3 },
    B: { kind: 'boss', hp: 1000, speed: 24, gold: 80, r: 22, bite: 5, gap: 1, armor: 8 },
  };

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  D.dist = dist;
  function segDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2));
    return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
  }

  // ---------- 路徑 ----------
  function makePath(raw) {
    const pts = raw.map(([x, y]) => ({ x, y })), cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
    return { pts, cum, total: cum[cum.length - 1] };
  }
  // 路上第 d 像素的位置與方向
  function posAt(path, d) {
    const { pts, cum } = path;
    if (d <= 0) return { x: pts[0].x, y: pts[0].y, a: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) };
    let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
    const a = pts[i - 1], b = pts[i], seg = cum[i] - cum[i - 1] || 1, t = Math.min(1, (d - cum[i - 1]) / seg);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  D.posAt = posAt;
  D.pathDist = (path, p) => { let m = Infinity; for (let i = 1; i < path.pts.length; i++) m = Math.min(m, segDist(p, path.pts[i - 1], path.pts[i])); return m; };
  // 這個位置的塔能照到多少路（每 8px 取一點，算在 r 內的點數）
  function coverage(path, p, r) {
    let n = 0;
    for (let d = 0; d <= path.total; d += 8) { const q = posAt(path, d); if (dist(p, q) <= r) n++; }
    return n;
  }
  D.coverage = coverage;

  // 空位自動擺：格點離路 30–54px、不重疊、照「照得到多少路」排序取前 n 個
  D.autoSpots = function (path, n) {
    const cand = [];
    for (let y = D.TOP + 24; y <= D.BOTTOM - 22; y += 20) for (let x = 26; x <= D.W - 26; x += 20) {
      const p = { x, y }, pd = D.pathDist(path, p);
      if (pd < 32 || pd > 54) continue;
      if (dist(p, path.pts[path.pts.length - 1]) < 46) continue;   // 別擋住餅乾
      cand.push({ x, y, score: coverage(path, p, 90) });
    }
    cand.sort((a, b) => b.score - a.score || a.y - b.y || a.x - b.x);
    const out = [];
    for (const c of cand) { if (out.length >= n) break; if (out.every(o => dist(o, c) >= 46)) out.push({ x: c.x, y: c.y }); }
    return out;
  };

  // 一波的字串：'b8 r6' = 8 隻普通、接著 6 隻快腳；各組依序出、組間隔 0.6 秒
  D.parseWave = function (str, hpMul) {
    const q = []; let t = 0;
    for (const g of str.trim().split(/\s+/)) {
      const k = g[0], n = +g.slice(1) || 1, E = D.ENEMIES[k];
      if (!E) throw new Error('未知的蟲：' + k);
      for (let i = 0; i < n; i++) { q.push({ at: t, k, hpMul }); t += E.gap; }
      t += 0.6;
    }
    return q;
  };

  // ---------- 建立關卡 ----------
  D.createLevel = function (def) {
    const path = makePath(def.path);
    const spots = (def.spots ? def.spots.map(([x, y]) => ({ x, y })) : D.autoSpots(path, def.nSpots || 9)).map((p, i) => ({ i, x: p.x, y: p.y, tower: null }));
    return {
      def, path, spots, enemies: [], shots: [], events: [],
      gold: def.gold, lives: def.lives || 10, maxLives: def.lives || 10,
      wave: 0, waves: def.waves.length, queue: [], waveT: 0, nextT: -1,
      phase: 'build', result: null, t: 0, ids: 1, kills: 0, leaked: 0, spent: 0,
      allowed: def.towers || D.TOWER_KEYS,
    };
  };

  // ---------- 玩家操作 ----------
  D.canBuild = (s, i, type) => !!s.spots[i] && !s.spots[i].tower && s.allowed.includes(type) && s.gold >= D.TOWERS[type].cost && !s.result;
  D.build = function (s, i, type) {
    if (!D.canBuild(s, i, type)) return false;
    const c = D.TOWERS[type].cost;
    s.gold -= c; s.spent += c;
    s.spots[i].tower = { type, lv: 0, cd: 0.1, spent: c, aim: -Math.PI / 2, fireT: 9, kills: 0 };
    s.events.push({ type: 'build', spot: i });
    return true;
  };
  D.upCost = (s, i) => { const t = s.spots[i] && s.spots[i].tower; return t && t.lv < 2 ? D.TOWERS[t.type].up[t.lv] : 0; };
  D.upgrade = function (s, i) {
    const c = D.upCost(s, i);
    if (!c || s.gold < c || s.result) return false;
    const t = s.spots[i].tower; s.gold -= c; s.spent += c; t.spent += c; t.lv++;
    s.events.push({ type: 'upgrade', spot: i, lv: t.lv });
    return true;
  };
  D.sellValue = (s, i) => { const t = s.spots[i] && s.spots[i].tower; return t ? Math.floor(t.spent * D.SELL) : 0; };
  D.sell = function (s, i) {
    const v = D.sellValue(s, i);
    if (!v || s.result) return false;
    s.gold += v; s.spots[i].tower = null;
    s.events.push({ type: 'sell', spot: i, gold: v });
    return true;
  };
  // 叫下一波：開場按「出兵」或倒數中提早叫（倒數剩幾秒就多給錢）
  D.canCall = s => !s.result && s.wave < s.waves && (s.phase === 'build' || s.nextT > 0);
  D.callWave = function (s) {
    if (!D.canCall(s)) return 0;
    const bonus = s.phase === 'build' ? 0 : Math.ceil(s.nextT * D.CALL_BONUS);
    s.gold += bonus;
    const w = s.wave, hpMul = (s.def.hpMul || 1) * (1 + 0.08 * w);
    s.queue = D.parseWave(s.def.waves[w], hpMul); s.waveT = 0; s.wave++; s.nextT = -1; s.phase = 'wave';
    s.events.push({ type: 'wave', n: s.wave, bonus });
    return bonus;
  };

  function spawn(s, k, hpMul, d) {
    const E = D.ENEMIES[k], p = posAt(s.path, d || 0);
    const e = { id: s.ids++, k, kind: E.kind, hp: Math.round(E.hp * hpMul), maxHp: Math.round(E.hp * hpMul), speed: E.speed, r: E.r, gold: E.gold, bite: E.bite,
      d: d || 0, x: p.x, y: p.y, a: p.a, slowT: 0, slowF: 0, hitT: 9, hpMul, armor: E.armor || 0 };
    s.enemies.push(e);
    return e;
  }
  function hurt(s, e, dmg, from) {
    if (e.hp <= 0) return;
    dmg = Math.max(1, dmg - e.armor);   // 護甲：每一下都少扣一些（鉛筆打厚墨團很痛苦，要用墨水瓶）
    e.hp -= dmg; e.hitT = 0; e.lastHit = dmg;
    if (e.hp > 0) return;
    s.gold += e.gold; s.kills++;
    if (from) from.kills++;
    s.events.push({ type: 'kill', id: e.id, kind: e.kind, x: e.x, y: e.y, gold: e.gold });
    if (e.kind === 'splitter') for (const off of [-10, 8]) spawn(s, 'm', e.hpMul, Math.max(0, e.d + off));
  }

  // 目標：範圍內走最遠的那隻（最接近餅乾）
  function pickTarget(s, sp, range) {
    let best = null;
    for (const e of s.enemies) if (e.hp > 0 && dist(sp, e) <= range + e.r && (!best || e.d > best.d)) best = e;
    return best;
  }
  function fire(s, sp) {
    const t = sp.tower, st = D.TOWERS[t.type].lv[t.lv];
    const tg = pickTarget(s, sp, st.range);
    if (!tg) return false;
    t.aim = Math.atan2(tg.y - sp.y, tg.x - sp.x); t.fireT = 0;
    if (t.type === 'ink') {
      const fly = 0.38, sp2 = tg.speed * (tg.slowT > 0 ? 1 - tg.slowF : 1), p = posAt(s.path, Math.min(s.path.total, tg.d + sp2 * fly));
      s.shots.push({ kind: 'ink', x: sp.x, y: sp.y - 10, sx: sp.x, sy: sp.y - 10, tx: p.x, ty: p.y, t: 0, fly, dmg: st.dmg, splash: st.splash, from: t });
    } else {
      s.shots.push({ kind: t.type, x: sp.x, y: sp.y - 8, target: tg.id, lx: tg.x, ly: tg.y, speed: t.type === 'pencil' ? 520 : 380, dmg: st.dmg, slow: st.slow, slowT: st.slowT, splash: st.splash, from: t });
    }
    s.events.push({ type: 'fire', tower: t.type, spot: sp.i });
    return true;
  }
  function land(s, sh, tg) {
    if (sh.kind === 'ink') {
      for (const e of s.enemies) if (e.hp > 0 && Math.hypot(e.x - sh.tx, e.y - sh.ty) <= sh.splash + e.r) hurt(s, e, sh.dmg, sh.from);
      s.events.push({ type: 'splash', x: sh.tx, y: sh.ty, r: sh.splash });
      return;
    }
    const x = tg ? tg.x : sh.lx, y = tg ? tg.y : sh.ly;
    if (sh.kind === 'glue') {
      const victims = sh.splash ? s.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= sh.splash + e.r) : (tg ? [tg] : []);
      for (const e of victims) { if (e.kind !== 'boss' || e.slowF < sh.slow * 0.5) { e.slowT = sh.slowT; e.slowF = e.kind === 'boss' ? sh.slow * 0.5 : sh.slow; } hurt(s, e, sh.dmg, sh.from); }
      s.events.push({ type: 'glue', x, y });
    } else if (tg) hurt(s, tg, sh.dmg, sh.from);
  }

  // ---------- 一步 ----------
  D.step = function (s, dt) {
    if (s.result) return;
    s.t += dt;
    // 出兵
    if (s.phase === 'wave') {
      s.waveT += dt;
      while (s.queue.length && s.queue[0].at <= s.waveT) { const q = s.queue.shift(); spawn(s, q.k, q.hpMul); }
      if (!s.queue.length && s.wave < s.waves && s.nextT < 0) s.nextT = D.WAVE_GAP;
    }
    if (s.nextT > 0 && (s.nextT -= dt) <= 0) { s.nextT = 0.0001; D.callWave(s); }
    // 蟲前進
    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      e.hitT += dt;
      let v = e.speed;
      if (e.slowT > 0) { e.slowT -= dt; v *= 1 - e.slowF; if (e.slowT <= 0) e.slowF = 0; }
      e.d += v * dt;
      if (e.d >= s.path.total) {
        e.hp = 0; e.bitten = true;
        s.lives = Math.max(0, s.lives - e.bite); s.leaked++;
        s.events.push({ type: 'bite', kind: e.kind, n: e.bite, lives: s.lives });
        continue;
      }
      const p = posAt(s.path, e.d); e.x = p.x; e.y = p.y; e.a = p.a;
    }
    // 塔開火
    for (const sp of s.spots) {
      const t = sp.tower; if (!t) continue;
      t.fireT += dt;
      if ((t.cd -= dt) <= 0) { if (fire(s, sp)) t.cd = D.TOWERS[t.type].lv[t.lv].rate; else t.cd = 0.05; }
    }
    // 子彈
    for (const sh of s.shots) {
      if (sh.kind === 'ink') {
        sh.t += dt; const k = Math.min(1, sh.t / sh.fly);
        sh.x = sh.sx + (sh.tx - sh.sx) * k; sh.y = sh.sy + (sh.ty - sh.sy) * k - Math.sin(k * Math.PI) * 46;
        if (k >= 1) { land(s, sh); sh.done = true; }
        continue;
      }
      const tg = s.enemies.find(e => e.id === sh.target && e.hp > 0);
      if (tg) { sh.lx = tg.x; sh.ly = tg.y; }
      const dx = sh.lx - sh.x, dy = sh.ly - sh.y, L = Math.hypot(dx, dy), mv = sh.speed * dt;
      if (L <= mv + (tg ? tg.r * 0.5 : 0)) { land(s, sh, tg); sh.done = true; }
      else { sh.x += dx / L * mv; sh.y += dy / L * mv; sh.a = Math.atan2(dy, dx); }
    }
    s.shots = s.shots.filter(sh => !sh.done);
    s.enemies = s.enemies.filter(e => e.hp > 0);
    // 輸贏
    if (s.lives <= 0) { s.result = 'lose'; s.events.push({ type: 'lose' }); }
    else if (s.wave >= s.waves && !s.queue.length && !s.enemies.length) { s.result = 'win'; s.phase = 'done'; s.events.push({ type: 'win' }); }
  };
  D.stars = s => s.result !== 'win' ? 0 : s.lives >= s.maxLives ? 3 : s.lives * 2 >= s.maxLives ? 2 : 1;

  // ---------- 機器人（測試與平衡用） ----------
  // smart：先在照得到最多路的位置蓋塔，種類輪流；之後挑便宜的升級。weak：只蓋鉛筆、挑最差的位置、不升級。none：只按出兵。
  D.bot = function (s, policy) {
    if (policy === 'smart') {
      if (!s.botOrder) s.botOrder = s.spots.map(sp => sp.i).sort((a, b) => coverage(s.path, s.spots[b], 90) - coverage(s.path, s.spots[a], 90));
      const plan = ['pencil', 'pencil', 'ink', 'glue', 'pencil', 'ink', 'pencil', 'ink', 'glue', 'pencil', 'ink'].filter(t => s.allowed.includes(t));
      let acted = true;
      while (acted) {
        acted = false;
        const built = s.spots.filter(sp => sp.tower).length;
        const free = s.botOrder.find(i => !s.spots[i].tower);
        const nextType = plan[built % plan.length];
        const ups = s.botOrder.filter(i => s.spots[i].tower && D.upCost(s, i)).sort((a, b) => D.upCost(s, a) - D.upCost(s, b));
        const wantUp = ups.length && (built >= 6 || free === undefined) && D.upCost(s, ups[0]) <= D.TOWERS[nextType].cost * 1.4;
        if (wantUp) { if (D.upgrade(s, ups[0])) acted = true; }
        else if (free !== undefined) { if (D.build(s, free, nextType)) acted = true; }
        else if (ups.length && D.upgrade(s, ups[0])) acted = true;
      }
    } else if (policy === 'weak') {
      if (!s.botOrder) s.botOrder = s.spots.map(sp => sp.i).sort((a, b) => coverage(s.path, s.spots[a], 90) - coverage(s.path, s.spots[b], 90));
      const free = s.botOrder.find(i => !s.spots[i].tower);
      if (free !== undefined) D.build(s, free, 'pencil');
    }
    if (s.phase === 'build') D.callWave(s);
  };
  D.run = function (def, policy, maxT) {
    const s = D.createLevel(def);
    while (!s.result && s.t < (maxT || 900)) { D.bot(s, policy); D.step(s, D.DT); s.events.length = 0; }
    return s;
  };

  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
