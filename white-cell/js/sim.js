// 白血球出動：遊戲邏輯（純計算，不碰畫面；node 可直接測）
// 管：小白移動、出怪、細菌行為、能量與升級、進化、寶箱、勝負。武器在 weapons.js。
(function (root) {
  'use strict';
  const C = root.Cell = root.Cell || {};
  const D = () => C.DATA;

  function mulberry(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const HERO_SPEED = 230, HERO_HP = 100, MAGNET = 130, IFRAME = 0.35;

  // ---------- 建立一局 ----------
  // opts: { seed, pal: 'rbc', meta: { hp, dmg, speed, magnet }（局外強化等級） }
  function createGame(opts) {
    opts = opts || {};
    const meta = opts.meta || {};
    const g = {
      t: 0, rand: mulberry(opts.seed || 1), nextId: 1,
      hero: { x: 0, y: 0, hp: HERO_HP + 10 * (meta.hp || 0), maxHp: HERO_HP + 10 * (meta.hp || 0), dirX: 1, dirY: 0, face: 1, moving: false, iT: 0, buffT: 0, shield: 0 },
      meta, level: 1, xp: 0, xpNext: xpFor(1), stage: 0, pendingLv: 0,
      weapons: { antibody: { lv: 1, cd: 0.3, evo: false } }, passives: {},
      enemies: [], shots: [], eshots: [], gems: [], items: [], buddies: [], pals: [],
      kills: 0, coins: 0, bossIdx: 0, eliteT: 0, spawnT: 0, warn: null, boss: null,
      choice: null, chestOpen: null, over: null, events: [], hitEv: 0, viewR: 560,
      unlocked: {},   // 這局打倒過的王等級（mini/mid/boss），給局外解鎖夥伴用
    };
    if (opts.pal && D().PALS[opts.pal]) g.pals.push({ id: opts.pal, x: -40, y: 20, cd: 4, bob: 0 });
    return g;
  }
  const xpFor = lv => Math.round(5 + (lv - 1) * 3 + 0.25 * (lv - 1) * (lv - 1));

  // ---------- 加成 ----------
  const pv = (g, id) => g.passives[id] || 0;
  const dmgMul = g => (1 + 0.1 * pv(g, 'dmg') + 0.08 * (g.meta.dmg || 0)) * (g.stage >= 2 ? 1.2 : 1);
  const areaMul = g => 1 + 0.1 * pv(g, 'area');
  const cdMul = g => Math.max(0.5, 1 - 0.06 * pv(g, 'cd'));
  const speedOf = g => HERO_SPEED * (1 + 0.08 * pv(g, 'speed') + 0.05 * (g.meta.speed || 0)) * (g.stage >= 1 ? 1.1 : 1) * (g.hero.buffT > 0 ? 1.3 : 1);
  const magnetOf = g => MAGNET * (1 + 0.25 * pv(g, 'magnet') + 0.15 * (g.meta.magnet || 0)) * (g.stage >= 2 ? 1.3 : 1);
  const heroR = g => D().STAGES[g.stage].r;

  // ---------- 空間格子（找附近的細菌） ----------
  const CELL = 64;
  function buildGrid(g) {
    const grid = new Map();
    for (const e of g.enemies) {
      const k = (Math.floor(e.x / CELL) + 2048) * 4096 + (Math.floor(e.y / CELL) + 2048);
      let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e);
    }
    g.grid = grid;
  }
  // 對 (x,y) 半徑 r 內的每隻細菌呼叫 fn；fn 回傳 true 就停
  function near(g, x, y, r, fn) {
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const a = g.grid.get((cx + 2048) * 4096 + (cy + 2048)); if (!a) continue;
      for (const e of a) { if (e.hp <= 0) continue; const dx = e.x - x, dy = e.y - y, rr = r + e.r; if (dx * dx + dy * dy <= rr * rr && fn(e)) return; }
    }
  }
  function nearest(g, x, y, r, skip) {
    let best = null, bd = Infinity;
    near(g, x, y, r, e => { if (skip && skip(e)) return; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } });
    return best;
  }

  // ---------- 傷害 ----------
  function damage(g, e, amount, kx, ky) {
    if (e.hp <= 0) return false;
    const d = Math.round(amount * dmgMul(g));
    e.hp -= d; e.hitT = 0.12;
    if (kx || ky) { const k = e.tier === 'minion' || e.elite ? 1 : 0.15; e.kx += kx * k; e.ky += ky * k; }
    if (g.hitEv < 24) { g.hitEv++; g.events.push({ type: 'hit', x: e.x, y: e.y - e.r, n: d, big: e.tier !== 'minion' }); }
    if (e.hp <= 0) kill(g, e);
    return true;
  }
  function kill(g, e) {
    g.kills++;
    g.events.push({ type: 'pop', x: e.x, y: e.y, big: e.tier !== 'minion' || e.elite, sprite: e.sprite });
    const def = D().ENEMIES[e.type];
    if (e.elite) { dropGem(g, e.x, e.y, D().ELITE.xp * def.xp, true); dropCoins(g, e.x, e.y, D().ELITE.coins); if (g.rand() < 0.25) g.items.push({ kind: 'magnet', x: e.x + 14, y: e.y }); }
    else if (def.xp) dropGem(g, e.x, e.y, def.xp, def.xp >= 10);
    if (def.coins) dropCoins(g, e.x, e.y, def.coins);
    if (def.chest) g.items.push({ kind: 'chest', x: e.x, y: e.y });
    if (def.split) for (let i = 0; i < def.split; i++) { const a = i / def.split * Math.PI * 2; spawn(g, 'moldling', e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 30); }
    if (e.tier === 'minion' && !e.elite && g.rand() < 0.006) g.items.push({ kind: 'pill', x: e.x, y: e.y });
    if (e.tier !== 'minion') {
      g.unlocked[e.tier] = true;
      if (g.boss === e) g.boss = topBoss(g);
      if (e.tier === 'boss') { g.over = 'win'; g.events.push({ type: 'over', win: true }); }
    }
    if (g.weapons.macro && g.weapons.macro.evo && e.byBuddy) heal(g, 1);
  }
  function heal(g, n) { const h = g.hero; const before = h.hp; h.hp = Math.min(h.maxHp, h.hp + n); if (h.hp > before && n >= 5) g.events.push({ type: 'heal', n }); }

  // 能量光點：太多時合併到既有光點（畫面與效能都有上限）
  function dropGem(g, x, y, v, big) {
    if (g.gems.length >= 360) { const o = g.gems[Math.floor(g.rand() * g.gems.length)]; o.v += v; o.big = true; return; }
    g.gems.push({ x: x + (g.rand() - 0.5) * 10, y: y + (g.rand() - 0.5) * 10, v, big: !!big || v >= 10, pull: false });
  }
  function dropCoins(g, x, y, n) { for (let i = 0; i < Math.min(n, 12); i++) { const a = g.rand() * 7; g.items.push({ kind: 'coin', v: Math.ceil(n / Math.min(n, 12)), x: x + Math.cos(a) * 26 * g.rand(), y: y + Math.sin(a) * 26 * g.rand() }); } }

  // ---------- 出怪 ----------
  function spawn(g, type, x, y, elite) {
    const def = D().ENEMIES[type], mul = def.tier === 'minion' ? D().WAVES.hpMul(g.t) : 1;   // 王的血量固定
    const sc = (def.scale || 1) * (elite ? D().ELITE.scale : 1);
    const hp = Math.round(def.hp * mul * (elite ? D().ELITE.hp : 1));
    const e = { id: g.nextId++, type, sprite: def.sprite, tier: def.tier, elite: !!elite, x, y, hp, maxHp: hp, spd: def.spd * (elite ? 0.9 : 1),
      r: def.r * (elite ? D().ELITE.scale : 1), sc, dmg: def.dmg * (elite ? 1.5 : 1), kx: 0, ky: 0, hitT: 0, t: g.rand() * 5, dashT: 0, dashing: 0, bubT: 0 };
    g.enemies.push(e);
    return e;
  }
  function spawnRing(g, type, elite) {
    const a = g.rand() * Math.PI * 2, d = g.viewR + 40 + g.rand() * 80;
    return spawn(g, type, g.hero.x + Math.cos(a) * d, g.hero.y + Math.sin(a) * d, elite);
  }
  function pickType(g) {
    const mix = D().WAVES.mix(g.t); let r = g.rand();
    for (const [k, w] of Object.entries(mix)) { if ((r -= w) <= 0) return k; }
    return 'cocci';
  }
  // 血條與優先攻擊對象：場上還活著、等級最高的王（中王沒打完小王又來時，不會被搶走血條）
  const RANK = { mini: 1, mid: 2, boss: 3 };
  function topBoss(g) { let b = null; for (const e of g.enemies) if (e.hp > 0 && RANK[e.tier] && (!b || RANK[e.tier] > RANK[b.tier])) b = e; return b; }
  function stepSpawn(g, dt) {
    const W = D().WAVES;
    // 王的時間表：出現前 3 秒警告
    const nb = W.bosses[g.bossIdx];
    if (nb) {
      if (!g.warn && g.t >= nb.t - 3) { g.warn = { text: nb.warn, t: 3 }; g.events.push({ type: 'warn', text: nb.warn }); }
      if (g.t >= nb.t) { spawnRing(g, nb.id); g.boss = topBoss(g); g.bossIdx++; g.events.push({ type: 'boss', id: nb.id }); }
    }
    if (g.warn && (g.warn.t -= dt) <= 0) g.warn = null;
    if (g.t > W.eliteFrom && (g.eliteT += dt) >= W.eliteEvery) { g.eliteT = 0; spawnRing(g, g.rand() < 0.5 ? 'cocci' : 'bacillus', true); }
    // 小兵：補到目標數量（一次最多補 8 隻，看起來是一波一波湧來）
    const minions = g.enemies.length;
    const want = W.alive(g.t) * (g.boss && g.boss.tier === 'boss' ? 0.7 : 1);
    if ((g.spawnT -= dt) <= 0 && minions < want) {
      g.spawnT = 0.15;
      const n = Math.min(8, Math.ceil(want - minions));
      // 同一批從差不多的方向來（成群）
      const a = g.rand() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const aa = a + (g.rand() - 0.5) * 0.9, d = (g.t < 6 ? 260 : g.viewR + 30) + g.rand() * 120;
        spawn(g, pickType(g), g.hero.x + Math.cos(aa) * d, g.hero.y + Math.sin(aa) * d);
      }
    }
  }

  // ---------- 細菌移動與攻擊 ----------
  function stepEnemies(g, dt) {
    const h = g.hero, hr = heroR(g), far = g.viewR * 1.7;
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      e.t += dt; if (e.hitT > 0) e.hitT -= dt;
      let dx = h.x - e.x, dy = h.y - e.y; const dist = Math.hypot(dx, dy) || 1; dx /= dist; dy /= dist;
      // 跑太遠的小兵：搬到小白前方畫面外（維持包圍感）
      if (dist > far && e.tier === 'minion') {
        const mv = Math.hypot(h.dirX, h.dirY) || 1, a = Math.atan2(h.dirY / mv, h.dirX / mv) + (g.rand() - 0.5) * 1.6, d = g.viewR + 40;
        e.x = h.x + Math.cos(a) * d; e.y = h.y + Math.sin(a) * d; continue;
      }
      let spd = e.spd;
      const def = D().ENEMIES[e.type];
      if (def.dash) {   // 衝刺型：每 3～4 秒衝一下
        e.dashT -= dt;
        if (e.dashT <= 0 && dist < 380) { e.dashT = e.tier === 'minion' ? 3 + g.rand() : 4; e.dashing = 0.45; }
        if (e.dashing > 0) { e.dashing -= dt; spd *= 3.2; }
      }
      if (e.tier === 'boss' && e.hp < e.maxHp * 0.4) spd *= 1.5;   // 病毒王狂暴
      e.x += (dx * spd + e.kx) * dt; e.y += (dy * spd + e.ky) * dt;
      e.kx *= 0.86; e.ky *= 0.86;
      // 王的技能
      if (def.summon && (e.sumT = (e.sumT || def.summon) - dt) <= 0) {
        e.sumT = def.summon;
        const n = e.tier === 'boss' ? 6 : 10;
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; spawn(g, e.tier === 'boss' ? 'virus' : 'cocci', e.x + Math.cos(a) * (e.r + 30), e.y + Math.sin(a) * (e.r + 30)); }
      }
      if (def.spikes && (e.spkT = (e.spkT || def.spikes) - dt) <= 0) {
        e.spkT = def.spikes * (e.hp < e.maxHp * 0.4 ? 0.6 : 1);
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + e.t; g.eshots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, life: 3.5 }); }
        g.events.push({ type: 'spikes' });
      }
      // 碰到小白
      if (dist < e.r + hr && h.iT <= 0) hurt(g, e.dmg);
    }
    // 互相推開（只看同一格裡最多 10 隻，很便宜）
    for (const a of g.grid.values()) {
      const n = Math.min(a.length, 10);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const p = a[i], q = a[j]; let dx = q.x - p.x, dy = q.y - p.y; const d2 = dx * dx + dy * dy, rr = (p.r + q.r) * 0.9;
        if (d2 >= rr * rr || d2 === 0) continue;
        const d = Math.sqrt(d2), push = (rr - d) / 2 / d; dx *= push; dy *= push;
        const wp = p.tier === 'minion' ? 1 : 0.1, wq = q.tier === 'minion' ? 1 : 0.1;
        p.x -= dx * wp; p.y -= dy * wp; q.x += dx * wq; q.y += dy * wq;
      }
    }
    // 病毒王的尖刺彈
    for (const s of g.eshots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life > 0 && h.iT <= 0 && Math.hypot(s.x - h.x, s.y - h.y) < hr + 8) { hurt(g, 12); s.life = 0; }
    }
    g.eshots = g.eshots.filter(s => s.life > 0);
    g.enemies = g.enemies.filter(e => e.hp > 0);
  }
  function hurt(g, n) {
    const h = g.hero;
    if (h.shield > 0) { h.shield--; h.iT = IFRAME; g.events.push({ type: 'shield' }); return; }
    h.hp -= n; h.iT = IFRAME; g.events.push({ type: 'hurt' });
    if (h.hp <= 0 && !g.over) { h.hp = 0; g.over = 'lose'; g.events.push({ type: 'over', win: false }); }
  }

  // ---------- 撿東西 ----------
  function stepPickups(g, dt) {
    const h = g.hero, mr = magnetOf(g), hr = heroR(g);
    for (const m of g.gems) {
      const dx = h.x - m.x, dy = h.y - m.y, d = Math.hypot(dx, dy);
      if (!m.pull && d < mr) m.pull = true;
      if (m.pull) { const sp = 560 + (m.sp = (m.sp || 0) + dt * 900); m.x += dx / d * sp * dt; m.y += dy / d * sp * dt; if (d < hr + 6) { m.v && gainXp(g, m.v); m.v = 0; } }
    }
    g.gems = g.gems.filter(m => m.v > 0);
    for (const it of g.items) {
      const dx = h.x - it.x, dy = h.y - it.y, d = Math.hypot(dx, dy);
      if (it.kind === 'coin' && d < mr) { it.x += dx / d * 600 * dt; it.y += dy / d * 600 * dt; }
      if (d < hr + 16) {
        it.done = true;
        if (it.kind === 'coin') { g.coins += it.v || 1; g.events.push({ type: 'coin' }); }
        else if (it.kind === 'pill') heal(g, 30);
        else if (it.kind === 'magnet') { for (const m of g.gems) m.pull = true; g.events.push({ type: 'magnet' }); }
        else if (it.kind === 'chest') openChest(g);
      }
    }
    g.items = g.items.filter(it => !it.done);
  }
  function gainXp(g, v) {
    g.xp += v; g.events.push({ type: 'gem' });
    while (g.xp >= g.xpNext) {
      g.xp -= g.xpNext; g.level++; g.xpNext = xpFor(g.level); g.pendingLv++;
      g.events.push({ type: 'level', lv: g.level });
      // 小白進化：Lv10、Lv20
      const S = D().STAGES;
      if (g.stage + 1 < S.length && g.level >= S[g.stage + 1].lv) {
        g.stage++;
        if (g.stage === 1) { g.hero.maxHp += 30; g.hero.hp += 30; }
        g.events.push({ type: 'evolveHero', stage: g.stage, name: S[g.stage].name, bonus: S[g.stage].bonus });
        shockwave(g, 300);
      }
    }
  }
  // 進化震波：附近小兵全清、王被推開
  function shockwave(g, r) {
    const h = g.hero;
    for (const e of g.enemies) {
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d > r) continue;
      if (e.tier === 'minion' && !e.elite) { e.hp = 0; kill(g, e); }
      else { e.kx += (e.x - h.x) / (d || 1) * 500; e.ky += (e.y - h.y) / (d || 1) * 500; }
    }
    g.events.push({ type: 'shock', x: h.x, y: h.y, r });
  }

  // ---------- 升級卡 ----------
  function cardPool(g) {
    const W = D().WEAPONS, P = D().PASSIVES, out = [];
    const nW = Object.keys(g.weapons).length, nP = Object.keys(g.passives).length;
    for (const [id, w] of Object.entries(W)) {
      const own = g.weapons[id];
      if (own) { if (!own.evo && own.lv < 5) out.push({ kind: 'weapon', id, lv: own.lv + 1, name: w.name, icon: w.icon, desc: w.desc }); }
      else if (nW < D().MAX_WEAPONS) out.push({ kind: 'weapon', id, lv: 1, name: w.name, icon: w.icon, desc: w.desc, isNew: true });
    }
    for (const [id, p] of Object.entries(P)) {
      const lv = g.passives[id] || 0;
      if (lv ? lv < 5 : nP < D().MAX_PASSIVES) out.push({ kind: 'passive', id, lv: lv + 1, name: p.name, icon: p.icon, desc: p.desc, isNew: !lv });
    }
    return out;
  }
  function makeChoice(g) {
    const pool = cardPool(g), cards = [];
    // 前 4 級多給新武器，讓畫面快點熱鬧起來
    while (cards.length < 3 && pool.length) {
      let i = Math.floor(g.rand() * pool.length);
      if (g.level <= 5 && g.rand() < 0.6) { const j = pool.findIndex(c => c.kind === 'weapon' && c.isNew); if (j >= 0) i = j; }
      cards.push(pool.splice(i, 1)[0]);
    }
    if (!cards.length) cards.push({ kind: 'heal', name: '回血', icon: 'icon_hp', desc: '回復 40 點血', lv: 0 }, { kind: 'coins', name: '金幣', icon: 'coin', desc: '金幣 +10', lv: 0 });
    g.choice = { cards };
  }
  function applyCard(g, c) {
    if (c.kind === 'weapon') {
      if (g.weapons[c.id]) g.weapons[c.id].lv++; else g.weapons[c.id] = { lv: 1, cd: 0, evo: false };
    } else if (c.kind === 'passive') {
      g.passives[c.id] = (g.passives[c.id] || 0) + 1;
      if (c.id === 'hp') { g.hero.maxHp += 20; heal(g, 20); }
    } else if (c.kind === 'heal') heal(g, 40);
    else if (c.kind === 'coins') g.coins += 10;
  }
  function choose(g, i) {
    if (!g.choice) return;
    const c = g.choice.cards[i] || g.choice.cards[0];
    applyCard(g, c); g.choice = null; g.pendingLv--;
    g.events.push({ type: 'pick', card: c });
  }

  // ---------- 寶箱：能進化的武器先進化，否則送一次升級＋金幣 ----------
  function evolvable(g) {
    return Object.entries(g.weapons).filter(([id, w]) => !w.evo && w.lv >= 5 && pv(g, D().WEAPONS[id].pair) > 0).map(([id]) => id);
  }
  function openChest(g) {
    const ev = evolvable(g);
    let res;
    if (ev.length) {
      const id = ev[0]; g.weapons[id].evo = true; g.weapons[id].cd = 0;
      res = { kind: 'evolve', id, from: D().WEAPONS[id].name, name: D().WEAPONS[id].evo.name, icon: D().WEAPONS[id].icon };
      g.events.push({ type: 'evolveWeapon', id });
    } else {
      const pool = cardPool(g);
      const c = pool.length ? pool[Math.floor(g.rand() * pool.length)] : { kind: 'heal', name: '回血', icon: 'icon_hp', desc: '回復 40 點血' };
      applyCard(g, c); g.coins += 8;
      res = { kind: 'card', card: c };
    }
    g.chestOpen = res;
    g.events.push({ type: 'chest', res });
  }

  // ---------- 一步 ----------
  // inp: { x, y } 搖桿方向（長度 0～1）
  function step(g, dt, inp) {
    if (g.over || g.choice || g.chestOpen) return;
    if (g.pendingLv > 0) { makeChoice(g); return; }
    g.t += dt; g.hitEv = 0;
    const h = g.hero;
    const mx = inp ? inp.x : 0, my = inp ? inp.y : 0, m = Math.hypot(mx, my);
    h.moving = m > 0.05;
    if (h.moving) {
      const sp = speedOf(g) * Math.min(1, m);
      h.x += mx / Math.max(1, m) * sp * dt; h.y += my / Math.max(1, m) * sp * dt;
      h.dirX = mx / m; h.dirY = my / m; if (Math.abs(mx) > 0.15) h.face = mx > 0 ? 1 : -1;
    }
    if (h.iT > 0) h.iT -= dt;
    if (h.buffT > 0) h.buffT -= dt;
    buildGrid(g);
    stepSpawn(g, dt);
    buildGrid(g);
    C.stepWeapons(g, dt);
    C.stepPals(g, dt);
    stepEnemies(g, dt);
    stepPickups(g, dt);
  }

  // 局外結算：這局拿到的金幣（撿到的＋每 20 隻送 1）
  const runCoins = g => g.coins + Math.floor(g.kills / 20);

  // ---------- 存檔：一局進行中也存（同果凍點心舖：每 5 秒＋切背景時），重開可以接著玩 ----------
  const SKIP = new Set(['rand', 'grid', 'events', 'hitEv']);
  function serialize(g) {
    return JSON.parse(JSON.stringify(g, (k, v) => {
      if (SKIP.has(k)) return undefined;
      if (v instanceof Set) return [...v];
      if (k === 'boss' || k === 'tgt') return v ? v.id : null;   // 參照改存 id
      return v;
    }));
  }
  function restore(sv, seed) {
    sv = JSON.parse(JSON.stringify(sv));   // 不改到原本的存檔物件
    const g = createGame({ seed: seed || 1, meta: sv.meta });
    Object.assign(g, sv, { rand: g.rand, events: [], hitEv: 0 });
    for (const s of g.shots) s.hit = new Set(s.hit || []);
    g.boss = sv.boss != null ? g.enemies.find(e => e.id === sv.boss) || null : null;
    for (const b of g.buddies) b.tgt = b.tgt != null ? g.enemies.find(e => e.id === b.tgt) || null : null;
    return g;
  }

  C.createGame = createGame; C.serialize = serialize; C.restore = restore; C.step = step; C.choose = choose; C.runCoins = runCoins;
  C.closeChest = g => { g.chestOpen = null; };
  C._h = { near, nearest, damage, heal, dmgMul, areaMul, cdMul, heroR, speedOf, magnetOf, kill };
  C.xpFor = xpFor;
})(typeof window !== 'undefined' ? window : globalThis);
