// 果凍點心舖：遊戲邏輯（純邏輯，不碰 DOM；node 測試會載入）
// 世界座標 px，y 往下。上面是野地（史萊姆），下面是有圍欄的小店。
(function (root) {
  'use strict';
  const S = root.Shop = root.Shop || {};

  // ---------- 地圖 ----------
  const MAP = {
    w: 900, h: 1560,
    shop: { x0: 90, y0: 900, x1: 810, y1: 1500 },          // 小店圍欄內
    gate: { x0: 400, x1: 500 },                              // 小店上方圍欄的出入口
    field1: { x0: 50, y0: 330, x1: 850, y1: 880 },          // 第一塊野地
    field2: { x0: 50, y0: 30, x1: 850, y1: 300 },           // 第二塊野地（解鎖後）
    fence2y: 315, gate2: { x0: 380, x1: 520 },              // 兩塊野地中間的圍欄與門
    kitchen: { x: 250, y: 1030 }, kIn: { x: 250, y: 1125 }, kOut: { x: 375, y: 1060 },
    counter: { x: 640, y: 1170 }, cIn: { x: 520, y: 1180 }, cash: { x: 745, y: 1095 },
    queue: { x: 640, y: 1255, dy: 44 }, exit: { x: 640, y: 1620 }, spawn: { x: 860, y: 1560 },
    heroStart: { x: 450, y: 1300 },
  };

  // 可以解鎖的東西（依順序出現；同時最多顯示 2 個）
  const PADS = [
    { id: 'turret1', name: '糖果砲塔', cost: 15, x: 300, y: 995, build: { kind: 'turret', x: 300, y: 905 } },
    { id: 'bag1', name: '大背包', cost: 30, x: 160, y: 1300, desc: '可以背 25 個' },
    { id: 'oven', name: '第二個烤爐', cost: 50, x: 140, y: 1050, desc: '廚房做得更快' },
    { id: 'helper1', name: '幫手兔', cost: 90, x: 450, y: 1420, desc: '自動把布丁搬到櫃台' },
    { id: 'turret2', name: '糖果砲塔', cost: 110, x: 600, y: 995, build: { kind: 'turret', x: 600, y: 905 } },
    { id: 'price', name: '布丁升級', cost: 160, x: 760, y: 1300, desc: '每個布丁多賺 1 金幣' },
    { id: 'field2', name: '開放後山', cost: 200, x: 450, y: 372, desc: '大史萊姆，掉更多果凍' },
    { id: 'bag2', name: '超大背包', cost: 240, x: 160, y: 1400, desc: '可以背 50 個！' },
    { id: 'helper2', name: '第二隻幫手兔', cost: 290, x: 300, y: 1420 },
    { id: 'turret3', name: '後山砲塔', cost: 350, x: 450, y: 250, build: { kind: 'turret', x: 450, y: 200 }, need: 'field2' },
  ];

  // 全部解鎖後：可以一直升級的格子（續玩用），價格每級 ×1.5
  const REPEAT = [
    { id: 'rep_price', name: '布丁漲價', base: 180, x: 760, y: 1300, desc: '每個布丁多賺 1 金幣' },
    { id: 'rep_bag', name: '背包加大', base: 150, x: 160, y: 1300, desc: '可以多背 10 個' },
    { id: 'rep_turret', name: '砲塔加速', base: 170, x: 450, y: 1420, desc: '砲塔射得更快' },
  ];
  const repCost = (g, r) => Math.round(r.base * Math.pow(1.5, g.levels[r.id] || 0));

  const HERO_SPEED = 340, ATTACK_R = 92, ATTACK_CD = 0.22, MAGNET_R = 140, PAD_R = 48;
  const SLIME = { slime1: { hp: 3, drop: [2, 3], speed: 30 }, slime2: { hp: 6, drop: [4, 6], speed: 24 } };

  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const inRect = (p, r) => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;

  function create(save, seed) {
    const sv = save || {};
    const g = {
      t: 0, rand: rng(seed || 7), events: [],
      hero: { x: MAP.heroStart.x, y: MAP.heroStart.y, dir: 1, moving: false, atkT: 0, atkAnim: 0, stack: [] },
      wallet: 0, kitchenIn: 0, kitchenOut: 0, cookT: 0, shelf: 0, cashPile: 0,
      paid: {}, unlocked: {}, slimes: [], items: [], bullets: [], customers: [], helpers: [], turrets: [],
      spawnT: 0, custT: 0, served: 0, killed: 0, flying: [],
      xferT: 0, tutorial: 0, levels: {},
    };
    // 讀存檔（只讀需要的欄位）
    for (const k of ['wallet', 'kitchenIn', 'kitchenOut', 'shelf', 'cashPile', 'served', 'killed', 'tutorial']) if (typeof sv[k] === 'number') g[k] = sv[k];
    if (sv.paid) g.paid = Object.assign({}, sv.paid);
    if (sv.unlocked) g.unlocked = Object.assign({}, sv.unlocked);
    if (sv.levels) g.levels = Object.assign({}, sv.levels);
    if (sv.hero && typeof sv.hero.x === 'number') { g.hero.x = sv.hero.x; g.hero.y = sv.hero.y; }
    if (Array.isArray(sv.stack)) g.hero.stack = sv.stack.filter(s => s === 'jelly' || s === 'pudding').slice(0, 400);
    for (const id of Object.keys(g.unlocked)) applyUnlock(g, id, true);
    for (let i = 0; i < 5; i++) spawnSlime(g, 'field1');
    return g;
  }

  // ---------- 解鎖 ----------
  const capOf = g => 10 + (g.unlocked.bag1 ? 15 : 0) + (g.unlocked.bag2 ? 25 : 0) + 10 * (g.levels.rep_bag || 0);
  const priceOf = g => 2 + (g.unlocked.price ? 1 : 0) + (g.levels.rep_price || 0);
  const progressOf = g => Object.keys(g.unlocked).length + Object.values(g.levels).reduce((a, b) => a + b, 0);
  const cookTime = g => g.unlocked.oven ? 0.18 : 0.4;

  function applyUnlock(g, id, silent) {
    const r = REPEAT.find(r => r.id === id);
    if (r) {
      g.levels[id] = (g.levels[id] || 0) + 1; g.paid[id] = 0;
      if (!silent) g.events.push({ type: 'unlock', id, x: r.x, y: r.y, name: r.name + ' Lv.' + g.levels[id] });
      return;
    }
    const p = PADS.find(p => p.id === id);
    if (!p) return;
    g.unlocked[id] = true;
    if (p.build && p.build.kind === 'turret') g.turrets.push({ x: p.build.x, y: p.build.y, cd: 0, fire: 0 });
    if (id === 'helper1' || id === 'helper2') g.helpers.push({ x: p.x, y: p.y, stack: [], mode: 'toKitchen', dir: 1, moving: false });
    if (!silent) g.events.push({ type: 'unlock', id, x: p.x, y: p.y, name: p.name });
  }

  // 現在看得到的解鎖格：照順序，前面的還沒解鎖的最多 2 個（有前置條件的要先滿足）
  function visiblePads(g) {
    const out = [];
    for (const p of PADS) {
      if (g.unlocked[p.id]) continue;
      if (p.need && !g.unlocked[p.need]) continue;
      if (g.tutorial < 4 && out.length >= 1) break;
      out.push(p);
      if (out.length >= 2) break;
    }
    // 主線都解鎖完 → 續玩：三個無限升級格
    if (!out.length && PADS.every(p => g.unlocked[p.id])) for (const r of REPEAT) out.push({ id: r.id, name: r.name + ' Lv.' + ((g.levels[r.id] || 0) + 1), cost: repCost(g, r), x: r.x, y: r.y, desc: r.desc, repeat: true });
    return out;
  }

  // ---------- 史萊姆 ----------
  function fieldOk(g, name) { return name === 'field1' || g.unlocked.field2; }
  function spawnSlime(g, field) {
    const F = MAP[field];
    const kind = field === 'field2' ? 'slime2' : 'slime1';
    let x, y, tries = 0;
    do { x = F.x0 + 30 + g.rand() * (F.x1 - F.x0 - 60); y = F.y0 + 30 + g.rand() * (F.y1 - F.y0 - 60); tries++; }
    while (tries < 10 && Math.hypot(x - g.hero.x, y - g.hero.y) < 160);
    g.slimes.push({ kind, field, x, y, hp: SLIME[kind].hp, maxHp: SLIME[kind].hp, wx: x, wy: y, wt: 0, hurt: 0, dir: 1, born: 0 });
  }

  function hitSlime(g, s, dmg) {
    s.hp -= dmg; s.hurt = 0.18;
    g.events.push({ type: 'hit', x: s.x, y: s.y });
    if (s.hp <= 0) {
      const [a, b] = SLIME[s.kind].drop;
      const n = a + Math.floor(g.rand() * (b - a + 1));
      for (let i = 0; i < n; i++) {
        const ang = g.rand() * Math.PI * 2, r = 10 + g.rand() * 26;
        g.items.push({ kind: 'jelly', x: s.x + Math.cos(ang) * r, y: s.y + Math.sin(ang) * r * 0.7, z: 18, vz: 120 + g.rand() * 60, age: 0 });
      }
      g.slimes.splice(g.slimes.indexOf(s), 1);
      g.killed++;
      g.events.push({ type: 'pop', x: s.x, y: s.y, kind: s.kind });
    }
  }

  // ---------- 移動與碰撞 ----------
  // 圍欄：小店上方圍欄只能從門口過；第二塊野地的圍欄沒解鎖前整條擋住
  function blocked(g, x, y) {
    if (x < 20 || x > MAP.w - 20 || y < 20 || y > MAP.h - 30) return true;
    const sh = MAP.shop;
    if (Math.abs(y - sh.y0) < 12 && x > sh.x0 - 10 && x < sh.x1 + 10 && !(x > MAP.gate.x0 && x < MAP.gate.x1)) return true;
    if ((Math.abs(x - sh.x0) < 12 || Math.abs(x - sh.x1) < 12) && y > sh.y0 && y < sh.y1) return true;
    if (Math.abs(y - MAP.fence2y) < 12 && !(g.unlocked.field2 && x > MAP.gate2.x0 && x < MAP.gate2.x1)) return true;
    // 建築物本體
    for (const b of solids(g)) if (Math.abs(x - b.x) < b.w / 2 && y > b.y - b.h && y < b.y + 6) return true;
    return false;
  }
  function solids(g) {
    const arr = [{ x: MAP.kitchen.x, y: MAP.kitchen.y, w: 130, h: 70 }, { x: MAP.counter.x, y: MAP.counter.y, w: 130, h: 50 }];
    for (const t of g.turrets) arr.push({ x: t.x, y: t.y, w: 40, h: 26 });
    return arr;
  }
  function moveBody(g, b, vx, vy, dt) {
    const nx = b.x + vx * dt, ny = b.y + vy * dt;
    if (!blocked(g, nx, b.y)) b.x = nx;
    if (!blocked(g, b.x, ny)) b.y = ny;
  }

  // ---------- 每一步 ----------
  // input：{ x, y } 搖桿方向（-1..1）
  function step(g, dt, input) {
    g.t += dt;
    const h = g.hero;
    const ix = input ? input.x : 0, iy = input ? input.y : 0;
    const mag = Math.min(1, Math.hypot(ix, iy));
    h.moving = mag > 0.12;
    if (h.moving) {
      const k = HERO_SPEED * mag / (Math.hypot(ix, iy) || 1);
      moveBody(g, h, ix * k, iy * k, dt);
      if (Math.abs(ix) > 0.05) h.dir = ix > 0 ? 1 : -1;
    }
    const cap = capOf(g);

    // 自動攻擊
    h.atkT -= dt; h.atkAnim = Math.max(0, h.atkAnim - dt);
    if (h.atkT <= 0) {
      let best = null, bd = ATTACK_R;
      for (const s of g.slimes) { const d = dist(h, s); if (d < bd) { bd = d; best = s; } }
      if (best) { h.atkT = ATTACK_CD; h.atkAnim = 0.3; if (!h.moving) h.dir = best.x >= h.x ? 1 : -1; hitSlime(g, best, 1); }
    }

    // 史萊姆：慢慢晃，偶爾跳一下
    for (const s of g.slimes) {
      s.hurt = Math.max(0, s.hurt - dt); s.born = Math.min(1, s.born + dt * 2);
      s.wt -= dt;
      if (s.wt <= 0) { const F = MAP[s.field]; s.wx = Math.max(F.x0 + 20, Math.min(F.x1 - 20, s.x + (g.rand() - 0.5) * 160)); s.wy = Math.max(F.y0 + 20, Math.min(F.y1 - 20, s.y + (g.rand() - 0.5) * 120)); s.wt = 1.5 + g.rand() * 2; }
      const dx = s.wx - s.x, dy = s.wy - s.y, d = Math.hypot(dx, dy);
      if (d > 3) { const sp = SLIME[s.kind].speed; s.x += dx / d * sp * dt; s.y += dy / d * sp * dt; s.dir = dx >= 0 ? 1 : -1; }
    }
    g.spawnT += dt;
    if (g.spawnT > 0.7) {
      g.spawnT = 0;
      if (g.slimes.filter(s => s.field === 'field1').length < 10) spawnSlime(g, 'field1');
      if (g.unlocked.field2 && g.slimes.filter(s => s.field === 'field2').length < 7) spawnSlime(g, 'field2');
    }

    // 砲塔
    for (const t of g.turrets) {
      t.cd -= dt; t.fire = Math.max(0, t.fire - dt);
      if (t.cd <= 0) {
        let best = null, bd = 270;
        for (const s of g.slimes) { const d = dist(t, s); if (d < bd) { bd = d; best = s; } }
        if (best) { t.cd = 0.4 * Math.pow(0.85, g.levels.rep_turret || 0); t.fire = 0.15; g.bullets.push({ x: t.x, y: t.y - 50, target: best, life: 2 }); g.events.push({ type: 'shoot', x: t.x, y: t.y }); }
      }
    }
    for (let i = g.bullets.length - 1; i >= 0; i--) {
      const b = g.bullets[i]; b.life -= dt;
      if (!g.slimes.includes(b.target) || b.life <= 0) { g.bullets.splice(i, 1); continue; }
      const dx = b.target.x - b.x, dy = b.target.y - 14 - b.y, d = Math.hypot(dx, dy);
      if (d < 14) { hitSlime(g, b.target, 1); g.bullets.splice(i, 1); continue; }
      b.x += dx / d * 620 * dt; b.y += dy / d * 620 * dt;
    }

    // 地上的果凍：先彈一下落地，靠近就飛到背上
    for (let i = g.items.length - 1; i >= 0; i--) {
      const it = g.items[i]; it.age += dt;
      if (it.z > 0 || it.vz > 0) { it.vz -= 600 * dt; it.z = Math.max(0, it.z + it.vz * dt); if (it.z === 0) it.vz = 0; }
      if (it.age > 0.2 && h.stack.length < cap && dist(it, h) < MAGNET_R) {
        g.items.splice(i, 1); h.stack.push(it.kind);
        g.flying.push({ kind: it.kind, x: it.x, y: it.y - it.z, to: 'hero', t: 0 });
        g.events.push({ type: 'pick' });
      }
    }
    if (g.items.length > 80) g.items.splice(0, g.items.length - 80);

    // 站在格子上：交貨、拿貨、付錢
    g.xferT -= dt;
    const on = p => Math.hypot(h.x - p.x, h.y - p.y) < PAD_R;
    if (g.xferT <= 0) {
      let did = false;
      if (on(MAP.kIn)) {
        const i = h.stack.lastIndexOf('jelly');
        if (i >= 0 && g.kitchenIn < 40) { h.stack.splice(i, 1); g.kitchenIn++; did = true; g.flying.push({ kind: 'jelly', from: 'hero', toXY: MAP.kitchen, t: 0 }); }
      }
      if (!did && on(MAP.kOut) && g.kitchenOut > 0 && h.stack.length < cap) { g.kitchenOut--; h.stack.push('pudding'); did = true; g.flying.push({ kind: 'pudding', x: MAP.kOut.x, y: MAP.kOut.y - 20, to: 'hero', t: 0 }); }
      if (!did && on(MAP.cIn)) {
        const i = h.stack.lastIndexOf('pudding');
        if (i >= 0 && g.shelf < 40) { h.stack.splice(i, 1); g.shelf++; did = true; g.flying.push({ kind: 'pudding', from: 'hero', toXY: { x: MAP.counter.x, y: MAP.counter.y - 40 }, t: 0 }); }
      }
      if (!did && on(MAP.cash) && g.cashPile > 0) {
        const n = Math.min(g.cashPile, Math.max(1, Math.ceil(g.cashPile / 15)));
        g.cashPile -= n; g.wallet += n; did = true; g.flying.push({ kind: 'coin', x: MAP.cash.x, y: MAP.cash.y - 10, to: 'hero', t: 0 }); g.events.push({ type: 'coin' });
      }
      if (!did) for (const p of visiblePads(g)) {
        if (!on(p) || g.wallet <= 0) continue;
        const left = p.cost - (g.paid[p.id] || 0);
        const n = Math.min(g.wallet, left, Math.max(1, Math.ceil(p.cost / 18)));
        g.wallet -= n; g.paid[p.id] = (g.paid[p.id] || 0) + n; did = true;
        g.flying.push({ kind: 'coin', from: 'hero', toXY: p, t: 0 }); g.events.push({ type: 'pay' });
        if (g.paid[p.id] >= p.cost) applyUnlock(g, p.id);
        break;
      }
      g.xferT = did ? 0.035 : 0;
    }

    // 廚房
    if (g.kitchenIn > 0 && g.kitchenOut < 40) {
      g.cookT += dt;
      if (g.cookT >= cookTime(g)) { g.cookT = 0; g.kitchenIn--; g.kitchenOut++; g.events.push({ type: 'cook' }); }
    } else g.cookT = 0;

    // 幫手兔：廚房出口拿布丁 → 櫃台
    for (const hp of g.helpers) {
      const tgt = hp.mode === 'toKitchen' ? MAP.kOut : MAP.cIn;
      const dx = tgt.x - hp.x, dy = tgt.y - hp.y, d = Math.hypot(dx, dy);
      hp.moving = d > 8;
      if (hp.moving) { hp.x += dx / d * 240 * dt; hp.y += dy / d * 240 * dt; if (Math.abs(dx) > 2) hp.dir = dx > 0 ? 1 : -1; }
      else {
        hp.t = (hp.t || 0) - dt;
        if (hp.t > 0) continue;
        hp.t = 0.06;
        if (hp.mode === 'toKitchen') { if (g.kitchenOut > 0 && hp.stack.length < 6) { g.kitchenOut--; hp.stack.push('pudding'); } else if (hp.stack.length) hp.mode = 'toCounter'; }
        else { if (hp.stack.length && g.shelf < 40) { hp.stack.pop(); g.shelf++; } else if (!hp.stack.length) hp.mode = 'toKitchen'; }
      }
    }

    // 顧客：排隊、買布丁、付錢、離開。店越大（解鎖＋升級越多）來得越快、排越長、買越多
    const prog = progressOf(g);
    g.custT -= dt;
    const waiting = g.customers.filter(c => c.state !== 'leave');
    if (g.custT <= 0 && waiting.length < 8 + Math.min(6, Math.floor(prog / 2))) {
      g.custT = (0.8 + g.rand() * 0.7) * Math.max(0.3, Math.pow(0.9, prog));
      g.customers.push({ x: MAP.spawn.x, y: MAP.spawn.y, kind: 1 + Math.floor(g.rand() * 3), want: 1 + Math.floor(g.rand() * (3 + prog / 3)), got: 0, state: 'walk', dir: -1, t: 0 });
    }
    const buyT = Math.max(0.05, 0.15 * Math.pow(0.9, prog));
    let slot = 0;
    for (const c of g.customers) {
      if (c.state === 'leave') { const dx = MAP.exit.x + 120 - c.x, dy = MAP.exit.y - c.y, d = Math.hypot(dx, dy); c.x += dx / d * 200 * dt; c.y += dy / d * 200 * dt; c.dir = dx > 0 ? 1 : -1; continue; }
      const col = Math.floor(slot / 6), row = slot % 6;
      const tx = MAP.queue.x + col * 46, ty = MAP.queue.y + (col % 2 ? 5 - row : row) * MAP.queue.dy;
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      c.moving = d > 4;
      if (c.moving) { c.x += dx / d * Math.min(d / dt, 200) * dt; c.y += dy / d * Math.min(d / dt, 200) * dt; if (Math.abs(dx) > 1) c.dir = dx > 0 ? 1 : -1; }
      if (slot === 0 && !c.moving) {
        c.t += dt;
        if (c.t > buyT && g.shelf > 0) {
          c.t = 0; g.shelf--; c.got++;
          g.cashPile += priceOf(g); g.served++;
          g.flying.push({ kind: 'pudding', x: MAP.counter.x, y: MAP.counter.y - 40, toXY: c, t: 0 });
          g.events.push({ type: 'sell', price: priceOf(g) });
          if (c.got >= c.want) { c.state = 'leave'; c.happy = 1; }
        }
      }
      slot++;
    }
    g.customers = g.customers.filter(c => c.y < MAP.exit.y);

    // 飛行動畫（純視覺）
    for (let i = g.flying.length - 1; i >= 0; i--) { g.flying[i].t += dt * 6; if (g.flying[i].t >= 1) g.flying.splice(i, 1); }

    // 教學進度：0 打史萊姆 → 1 放進廚房 → 2 拿布丁去櫃台 → 3 撿金幣 → 4 解鎖
    if (g.tutorial === 0 && h.stack.includes('jelly')) g.tutorial = 1;
    if (g.tutorial === 1 && (g.kitchenIn > 0 || g.kitchenOut > 0)) g.tutorial = 2;
    if (g.tutorial === 2 && g.shelf + g.served > 0) g.tutorial = 3;
    if (g.tutorial === 3 && g.wallet > 0) g.tutorial = 4;
  }

  // 下一步要去哪（給箭頭用）
  function goal(g) {
    const h = g.hero;
    if (g.tutorial === 0) { const s = g.slimes.filter(s => s.field === 'field1').sort((a, b) => dist(a, h) - dist(b, h))[0]; return s ? { x: s.x, y: s.y, text: '去圍欄外打果凍史萊姆' } : null; }
    if (g.tutorial === 1) return { x: MAP.kIn.x, y: MAP.kIn.y, text: '把果凍放進廚房' };
    if (g.tutorial === 2) return g.kitchenOut > 0 || h.stack.includes('pudding') ? (h.stack.includes('pudding') ? { x: MAP.cIn.x, y: MAP.cIn.y, text: '把布丁拿到櫃台' } : { x: MAP.kOut.x, y: MAP.kOut.y, text: '拿做好的布丁' }) : { x: MAP.kitchen.x, y: MAP.kitchen.y, text: '廚房正在做布丁…' };
    if (g.tutorial === 3) return g.cashPile > 0 ? { x: MAP.cash.x, y: MAP.cash.y, text: '撿金幣' } : { x: MAP.counter.x, y: MAP.counter.y, text: '等顧客買布丁' };
    const p = visiblePads(g).find(p => g.wallet + (g.paid[p.id] || 0) >= p.cost);
    if (p) return { x: p.x, y: p.y, text: `去解鎖「${p.name}」` };
    return null;
  }

  function serialize(g) {
    return { wallet: g.wallet, kitchenIn: g.kitchenIn, kitchenOut: g.kitchenOut, shelf: g.shelf, cashPile: g.cashPile, served: g.served, killed: g.killed, tutorial: g.tutorial,
      paid: g.paid, unlocked: g.unlocked, levels: g.levels, hero: { x: Math.round(g.hero.x), y: Math.round(g.hero.y) }, stack: g.hero.stack.slice() };
  }

  S.MAP = MAP; S.PADS = PADS; S.REPEAT = REPEAT; S.PAD_R = PAD_R;
  S.createGame = create; S.step = step; S.goal = goal; S.visiblePads = visiblePads; S.serialize = serialize; S.capOf = capOf; S.priceOf = priceOf;
})(typeof window !== 'undefined' ? window : globalThis);
