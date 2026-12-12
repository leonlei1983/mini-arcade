// 公路小隊：遊戲邏輯（純邏輯，不碰 DOM；畫面與音效只讀 state 和 events）
(function (root) {
  'use strict';
  const R = root.Runner = root.Runner || {};

  const MAX_SQUAD = 300;      // 邏輯人數上限
  const MAX_DRAWN = 70;       // 畫面上最多畫幾個兵
  const MAX_SHOOTERS = 36;    // 最多幾個兵實際發射子彈（其餘火力併進傷害）
  const RUN_SPEED = 9.5;
  const MOVE_SPEED = 14;
  const BULLET_SPEED = 46;
  const BULLET_LIFE = 0.62;
  const GATE_COOL = 0.28;     // 門每 0.28 秒最多 +1

  // 武器：rate 每秒發數、dmg 每發傷害、spread 一次幾發
  const WEAPONS = [
    { name: '泡泡槍', rate: 3.2, dmg: 1, spread: 1 },
    { name: '連發槍', rate: 5.2, dmg: 1, spread: 1 },
    { name: '散彈槍', rate: 3.4, dmg: 0.85, spread: 3 },
    { name: '星光炮', rate: 5.6, dmg: 1.45, spread: 2 },
  ];

  function create(level, opts) {
    const o = Object.assign({ startSquad: 2, power: 1 }, opts || {});
    const L = R.createLevel(level);
    const s = {
      level: L.level, length: L.length, t: 0, phase: 'run',
      squad: { x: 0, z: 0, n: Math.min(MAX_SQUAD, o.startSquad), start: o.startSquad, weapon: 0, power: o.power, speed: RUN_SPEED, r: 0.5 },
      soldiers: [], crates: L.crates, gates: L.gates, pickups: [], enemies: L.enemies, boss: L.boss,
      bullets: [], events: [], fireAcc: 0, killed: 0, endT: 0,
    };
    syncSoldiers(s);
    return s;
  }

  function slot(i) {
    // 向日葵排列：人越多隊形越大但很緊密
    const a = i * 2.39996;
    const rad = 0.46 * Math.sqrt(i);
    return { ox: Math.cos(a) * rad, oz: Math.sin(a) * rad * 0.8 };
  }

  function syncSoldiers(s) {
    const want = Math.max(0, Math.min(MAX_DRAWN, s.squad.n));
    const sol = s.soldiers;
    while (sol.length < want) {
      const p = slot(sol.length);
      sol.push({ ox: p.ox, oz: p.oz, x: s.squad.x + p.ox * 0.2, z: s.squad.z + p.oz * 0.2, phase: Math.random(), fireT: Math.random() * 0.3, hitT: 0, recoil: 0 });
    }
    while (sol.length > want) {
      const d = sol.pop();
      s.events.push({ type: 'soldierDown', x: d.x, z: d.z });
    }
    s.squad.r = 0.35 + 0.46 * Math.sqrt(Math.max(1, sol.length - 1));
  }

  function changeSquad(s, delta, reason) {
    const before = s.squad.n;
    s.squad.n = Math.max(0, Math.min(MAX_SQUAD, Math.round(s.squad.n + delta)));
    if (s.squad.n !== before) s.events.push({ type: 'squad', delta: s.squad.n - before, reason, x: s.squad.x, z: s.squad.z });
    syncSoldiers(s);
  }

  function applyGate(s, g) {
    const n = s.squad.n;
    let next = n;
    if (g.kind === 'add') next = n + g.val;
    else if (g.kind === 'mul') next = n * g.val;
    else if (g.kind === 'div') next = Math.floor(n / g.val);
    if (!Number.isFinite(next)) next = n;
    s.events.push({ type: 'gate', good: next >= n, label: gateLabel(g), x: s.squad.x, z: g.z });
    changeSquad(s, next - n, 'gate');
  }

  function gateLabel(g) {
    if (g.kind === 'add') return (g.val >= 0 ? '+' : '−') + Math.abs(g.val);
    if (g.kind === 'mul') return '×' + g.val;
    return '÷' + g.val;
  }

  function gateStep(s) { return 4 + s.level * 0.9; }

  function step(s, dt, input) {
    if (s.phase === 'win' || s.phase === 'lose') { s.endT += dt; return s; }
    s.t += dt;
    const q = s.squad;
    const weapon = WEAPONS[q.weapon];

    // 移動
    if (input && typeof input.targetX === 'number') {
      const tx = Math.max(-R.ROAD_HALF + 0.4, Math.min(R.ROAD_HALF - 0.4, input.targetX));
      const d = tx - q.x;
      q.x += Math.sign(d) * Math.min(Math.abs(d), MOVE_SPEED * dt);
    }
    if (s.phase === 'run') {
      q.z += q.speed * dt;
      if (q.z >= s.length) { q.z = s.length; s.phase = 'boss'; s.events.push({ type: 'finale' }); }
    }

    // 隊員跟隨隊形
    const k = Math.min(1, dt * 10);
    for (const so of s.soldiers) {
      const tx = Math.max(-R.ROAD_HALF + 0.2, Math.min(R.ROAD_HALF - 0.2, q.x + so.ox));
      so.x += (tx - so.x) * k;
      so.z += (q.z + so.oz - so.z) * Math.min(1, dt * 14);
      so.phase += dt * (s.phase === 'run' ? 2.4 : 0.9);
      so.hitT = Math.max(0, so.hitT - dt);
      so.recoil = Math.max(0, so.recoil - dt * 8);
    }

    // 開火
    const shooters = Math.min(MAX_SHOOTERS, s.soldiers.length);
    if (shooters > 0) {
      // 超過 MAX_SHOOTERS 的人數，火力用開根號遞減（不然人一多大王一秒就倒）
      const scale = Math.sqrt(q.n / shooters) * q.power;
      for (let i = 0; i < shooters; i++) {
        const so = s.soldiers[i];
        so.fireT -= dt;
        if (so.fireT <= 0) {
          so.fireT += 1 / weapon.rate;
          so.recoil = 1;
          for (let b = 0; b < weapon.spread; b++) {
            const off = weapon.spread === 1 ? 0 : (b / (weapon.spread - 1) - 0.5) * 0.5;
            s.bullets.push({ x: so.x, z: so.z + 0.4, vx: off * 6, dmg: weapon.dmg * scale, life: BULLET_LIFE, w: q.weapon });
          }
        }
      }
      if (s.bullets.length > 900) s.bullets.splice(0, s.bullets.length - 900);
    }

    // 子彈
    const bs = s.bullets;
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i];
      const pz = b.z;
      b.z += BULLET_SPEED * dt; b.x += b.vx * dt; b.life -= dt;
      let hit = false;
      for (const c of s.crates) {
        if (!c.alive || Math.abs(b.x - c.x) > c.w / 2) continue;
        if (pz <= c.z && b.z >= c.z - 0.4) {
          c.hp -= b.dmg; hit = true;
          s.events.push({ type: 'hitCrate', x: b.x, z: c.z });
          if (c.hp <= 0) breakCrate(s, c);
          break;
        }
      }
      if (!hit) for (const g of s.gates) {
        if (g.used || b.x < g.x0 || b.x > g.x1) continue;
        if (pz <= g.z && b.z >= g.z) {
          hit = true;
          if (g.kind === 'add') {
            // 打門每次 +1，而且有冷卻：人多火力大也不會一下暴衝
            g.prog = Math.min(g.prog + b.dmg, gateStep(s) * 2);
            if (g.prog >= gateStep(s) && !(g.cool > 0)) {
              g.prog -= gateStep(s); g.val += 1; g.cool = GATE_COOL;
              s.events.push({ type: 'gateUp', x: (g.x0 + g.x1) / 2, z: g.z, val: g.val });
            }
          }
          break;
        }
      }
      if (!hit) for (const e of s.enemies) {
        if (!e.alive) continue;
        const dz = e.z - b.z, dx = e.x - b.x;
        if (dz > 0.7 || dz < -0.9 || dx > 0.55 || dx < -0.55) continue;
        e.hp -= b.dmg; hit = true;
        if (e.hp <= 0) { e.alive = false; s.killed++; s.events.push({ type: 'enemyDown', x: e.x, z: e.z }); }
        else s.events.push({ type: 'hitEnemy', x: e.x, z: e.z });
        e.flash = 0.08;
        break;
      }
      const boss = s.boss;
      if (!hit && boss.alive && Math.abs(b.x - boss.x) < 1.7 && pz <= boss.z - 0.6 && b.z >= boss.z - 0.6) {
        boss.hp -= b.dmg; hit = true; boss.flash = 0.06;
        s.events.push({ type: 'hitBoss', x: b.x, z: boss.z });
        if (boss.hp <= 0) { boss.alive = false; boss.hp = 0; s.events.push({ type: 'bossDown', x: boss.x, z: boss.z }); }
      }
      if (hit || b.life <= 0) bs.splice(i, 1);
    }

    // 木箱：撞上就掉人
    for (const c of s.crates) {
      if (!c.alive || c.passed) continue;
      if (q.z + 0.5 >= c.z) {
        if (Math.abs(c.x - q.x) < c.w / 2 + q.r * 0.75) {
          const lose = Math.min(q.n, Math.ceil(c.hp / 10));
          c.alive = false;
          s.events.push({ type: 'crash', x: c.x, z: c.z, lose });
          changeSquad(s, -lose, 'crate');
        }
        c.passed = true;
      }
    }

    // 門
    for (const g of s.gates) if (g.cool > 0) g.cool -= dt;
    for (const g of s.gates) {
      if (g.used || q.z < g.z) continue;
      for (const o of s.gates) if (o.pair === g.pair) o.used = true;
      const pick = s.gates.find(o => o.pair === g.pair && q.x >= o.x0 && q.x < o.x1) || g;
      applyGate(s, pick);
    }

    // 撿東西
    for (const p of s.pickups) {
      if (!p.alive) continue;
      if (q.z + 0.6 >= p.z) {
        p.alive = false;
        if (Math.abs(p.x - q.x) < q.r + 0.9) {
          if (p.type === 'weapon') {
            if (q.weapon < WEAPONS.length - 1) q.weapon++;
            else changeSquad(s, 3, 'pickup');
            s.events.push({ type: 'weapon', name: WEAPONS[q.weapon].name, x: p.x, z: p.z });
          } else {
            s.events.push({ type: 'troops', amount: p.amount, x: p.x, z: p.z });
            changeSquad(s, p.amount, 'pickup');
          }
        } else s.events.push({ type: 'missed', x: p.x, z: p.z });
      }
    }

    // 敵人
    for (const e of s.enemies) {
      if (!e.alive) continue;
      e.hop += dt * 6;
      if (e.flash) e.flash = Math.max(0, e.flash - dt);
      if (e.mode === 'idle' && e.z - q.z < 26) e.mode = 'charge';
      if (e.mode === 'horde' && s.phase === 'boss') { e.delay -= dt; if (e.delay <= 0) e.mode = 'charge'; }
      if (e.mode === 'charge') {
        e.z -= (s.phase === 'boss' ? 3.8 : 5) * dt;
        e.x += Math.sign(q.x - e.x) * Math.min(Math.abs(q.x - e.x), 1.6 * dt);
        if (e.z <= q.z + q.r * 0.8 + 0.3 && Math.abs(e.x - q.x) < q.r + 0.5) {
          e.alive = false;
          s.events.push({ type: 'clash', x: e.x, z: e.z });
          changeSquad(s, -1, 'enemy');
        } else if (e.z < q.z - 4) e.alive = false;
      }
    }

    // 大王
    const boss = s.boss;
    if (boss.flash) boss.flash = Math.max(0, boss.flash - dt);
    boss.anim += dt;
    if (boss.alive && s.phase === 'boss') {
      const reach = q.z + q.r + 1.6;
      if (boss.z > reach) { boss.mode = 'walk'; boss.z = Math.max(reach, boss.z - 2.6 * dt); boss.x += Math.sign(q.x - boss.x) * Math.min(Math.abs(q.x - boss.x), 0.8 * dt); }
      else {
        boss.mode = 'slam';
        boss.slamT += dt;
        if (boss.slamT >= 1.9) {
          boss.slamT = 0;
          const lose = Math.min(q.n, 3 + s.level);
          s.events.push({ type: 'slam', x: boss.x, z: boss.z, lose });
          changeSquad(s, -lose, 'boss');
        }
      }
    }

    // 輸贏
    if (q.n <= 0) { s.phase = 'lose'; s.events.push({ type: 'lose' }); }
    else if (s.phase === 'boss' && !boss.alive && !s.enemies.some(e => e.alive)) { s.phase = 'win'; s.events.push({ type: 'win' }); }
    return s;
  }

  function breakCrate(s, c) {
    c.alive = false;
    s.events.push({ type: 'crateBreak', x: c.x, z: c.z, reward: c.reward.type });
    s.pickups.push({ x: c.x, z: c.z, type: c.reward.type, amount: c.reward.amount || 0, alive: true, t: 0 });
  }

  function stars(s) {
    if (s.phase !== 'win') return 0;
    const n = s.squad.n;
    return n >= 18 ? 3 : n >= 7 ? 2 : 1;
  }

  function coins(s) {
    if (s.phase !== 'win') return Math.floor(s.killed / 4);
    return 10 * s.level + s.squad.n + Math.floor(s.killed / 4);
  }

  function progress(s) { return Math.min(1, s.squad.z / s.length); }

  R.WEAPONS = WEAPONS;
  R.MAX_DRAWN = MAX_DRAWN;
  R.createGame = create;
  R.step = step;
  R.gateLabel = gateLabel;
  R.stars = stars;
  R.coins = coins;
  R.progress = progress;
})(typeof window !== 'undefined' ? window : globalThis);
