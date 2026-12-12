// 公路小隊：關卡產生（純邏輯，不碰 DOM；node 測試也會載入）
// 座標：x 左右（公尺，路面 -ROAD_HALF..ROAD_HALF），z 往前（公尺）。
(function (root) {
  'use strict';
  const R = root.Runner = root.Runner || {};

  const ROAD_HALF = 4;
  const MAX_LEVEL = 10;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 門：kind 'add'（val 可正可負，可以被射擊加值）、'mul'、'div'
  function gatePair(rand, z, lv, pairId, first) {
    const good = rand() < 0.5;
    const plus = (lo, span) => ({ kind: 'add', val: lo + Math.floor(rand() * span) });
    const minus = (lo, span) => ({ kind: 'add', val: -(lo + Math.floor(rand() * span)) });
    const r = rand();
    let a, b;
    if (first) { a = { kind: 'add', val: 4 + lv }; b = minus(2, 2); }
    else if (r < 0.25) { a = { kind: 'mul', val: 2 }; b = minus(3, 2 + lv); }        // 乘二 vs 扣人
    else if (r < 0.5) { a = plus(4, 3 + lv); b = plus(1, 3); }                           // 兩扇都好，選大的
    else if (r < 0.75) { a = plus(3, 3 + lv); b = { kind: 'div', val: 2 }; }             // 加人 vs 砍半
    else { a = plus(2, 3); b = minus(4, 2 + lv); }                                        // 負的那扇打得夠多也能翻正
    const left = good ? a : b, right = good ? b : a;
    return [
      Object.assign({ z, x0: -ROAD_HALF, x1: 0, prog: 0, used: false, pair: pairId }, left),
      Object.assign({ z, x0: 0, x1: ROAD_HALF, prog: 0, used: false, pair: pairId }, right),
    ];
  }

  // 越後面的木箱越硬（frac = 在關卡中的位置 0..1）
  function crateHp(rand, lv, frac) {
    return Math.round((5 + lv * 4 + rand() * (6 + lv * 5)) * (0.55 + frac * 1.1));
  }

  function create(level) {
    const lv = Math.max(1, Math.min(MAX_LEVEL, level | 0));
    const rand = rng(lv * 9973 + 7);
    const length = 360 + lv * 34;
    const crates = [], gates = [], enemies = [];
    let pairId = 0;
    let weaponsLeft = lv === 1 ? 1 : 2;
    let z = 38;
    let i = 0;
    while (z < length - 30) {
      // 第一段固定是好門，讓新手先嚐到加人
      const r = i === 0 ? 0 : rand();
      if (r < 0.34) {
        gates.push(...gatePair(rand, z, lv, pairId++, i === 0));
        z += 30 + rand() * 8;
      } else if (r < 0.68) {
        const count = rand() < 0.45 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const x = count === 1 ? (rand() * 4 - 2) : (k === 0 ? -2 : 2);
          const reward = weaponsLeft > 0 && rand() < 0.45
            ? (weaponsLeft--, { type: 'weapon' })
            : { type: 'troops', amount: 2 + Math.floor(rand() * (2 + lv / 2)) };
          crates.push({ x, z: z + rand() * 4, w: 1.7, hp: crateHp(rand, lv, z / length), maxHp: 0, reward, alive: true, passed: false });
        }
        z += 26 + rand() * 8;
      } else {
        const n = 3 + Math.floor(rand() * (3 + lv * 1.8) * (0.45 + z / length));
        const cx = rand() * 4 - 2;
        for (let k = 0; k < n; k++) {
          enemies.push({ x: cx + (rand() - 0.5) * 3, z: z + rand() * 5, hp: 2 + lv * 0.5, alive: true, mode: 'idle', delay: 0, hop: rand() * 6 });
        }
        z += 24 + rand() * 8;
      }
      i++;
    }
    // 沒抽到的武器，最後補一個木箱
    while (weaponsLeft-- > 0) {
      crates.push({ x: rand() * 4 - 2, z: length - 60 - weaponsLeft * 20, w: 1.7, hp: crateHp(rand, lv, 0.8), maxHp: 0, reward: { type: 'weapon' }, alive: true, passed: false });
    }
    crates.forEach(c => { c.maxHp = c.hp; });

    // 終點：敵人潮（一開始站著，進入終點才衝）＋大王
    const horde = 20 + lv * 18;
    for (let k = 0; k < horde; k++) {
      const row = Math.floor(k / 9);
      enemies.push({
        x: -3.4 + (k % 9) * 0.85 + (rand() - 0.5) * 0.3,
        z: length + 16 + row * 1.6 + rand() * 0.6,
        hp: 3 + lv * 0.9, alive: true, mode: 'horde', delay: row * 0.55 + rand() * 0.4, hop: rand() * 6,
      });
    }
    const bossHp = 300 + lv * 300;
    const boss = { x: 0, z: length + 30, hp: bossHp, maxHp: bossHp, alive: true, slamT: 0, mode: 'wait', anim: 0 };

    return { level: lv, length, crates, gates, enemies, boss };
  }

  R.ROAD_HALF = ROAD_HALF;
  R.MAX_LEVEL = MAX_LEVEL;
  R.rng = rng;
  R.createLevel = create;
})(typeof window !== 'undefined' ? window : globalThis);
