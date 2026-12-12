// 公路小隊邏輯測試：node tests/runner.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

const ctx = { console, Math, Number, Object, JSON };
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['level.js', 'sim.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'runner', 'js', f), 'utf8'), ctx, { filename: f });
}
const R = ctx.Runner;

function gateResult(n, g) {
  if (g.kind === 'add') return n + g.val;
  if (g.kind === 'mul') return n * g.val;
  return Math.floor(n / g.val);
}

// 聰明的玩家：選好門、撿東西、躲沒打爆的木箱
function smartBot(s) {
  const q = s.squad;
  if (s.phase === 'boss') {
    const front = s.enemies.filter(e => e.alive && e.mode === 'charge').sort((a, b) => a.z - b.z)[0];
    return { targetX: front ? front.x : s.boss.x };
  }
  const gates = s.gates.filter(g => !g.used && g.z > q.z && g.z - q.z < 45);
  if (gates.length) {
    const z = Math.min(...gates.map(g => g.z));
    const pair = gates.filter(g => g.z === z);
    pair.sort((a, b) => gateResult(q.n, b) - gateResult(q.n, a));
    return { targetX: (pair[0].x0 + pair[0].x1) / 2 };
  }
  const danger = s.crates.find(c => c.alive && c.z > q.z && c.z - q.z < 10 && Math.abs(c.x - q.x) < c.w / 2 + q.r);
  if (danger) return { targetX: danger.x > 0 ? -3 : 3 };
  const pick = s.pickups.find(p => p.alive && p.z > q.z);
  if (pick) return { targetX: pick.x };
  const crate = s.crates.filter(c => c.alive && c.z > q.z && c.z - q.z < 30).sort((a, b) => a.z - b.z)[0];
  if (crate) return { targetX: crate.x };
  return { targetX: q.x };
}

// 普通玩家：門隨便選一扇、不躲木箱、不撿東西
function mediumBot(seed) {
  const rand = R.rng(seed);
  const choice = {};
  return s => {
    const q = s.squad;
    const g = s.gates.find(g => !g.used && g.z > q.z && g.z - q.z < 30);
    if (g) {
      if (!(g.pair in choice)) choice[g.pair] = rand() < 0.5 ? -2 : 2;
      return { targetX: choice[g.pair] };
    }
    if (s.phase === 'boss') return { targetX: s.boss.x };
    return { targetX: q.x };
  };
}

function play(level, bot, opts) {
  const s = R.createGame(level, opts);
  const dt = 1 / 60;
  let maxN = 0;
  for (let i = 0; i < 60 * 240 && s.phase !== 'win' && s.phase !== 'lose'; i++) {
    R.step(s, dt, bot(s));
    if (s.phase === 'boss' && s.atFinale === undefined) s.atFinale = s.squad.n;
    s.events.length = 0;
    assert.ok(Number.isFinite(s.squad.n) && s.squad.n >= 0, `第 ${level} 關人數不正常：${s.squad.n}`);
    for (const g of s.gates) assert.ok(Number.isFinite(g.val), '門的數字不正常');
    maxN = Math.max(maxN, s.squad.n);
  }
  return { phase: s.phase, n: s.squad.n, t: s.t, maxN, atFinale: s.atFinale, stars: R.stars(s), coins: R.coins(s) };
}

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('  ✓', name); }

console.log('runner');

test('關卡產生是固定的（同一關每次一樣）', () => {
  const a = JSON.stringify(R.createLevel(4)), b = JSON.stringify(R.createLevel(4));
  assert.strictEqual(a, b);
});

test('聰明玩家沒升級也能打過全部 10 關', () => {
  for (let lv = 1; lv <= R.MAX_LEVEL; lv++) {
    const r = play(lv, smartBot);
    console.log(`     第 ${String(lv).padStart(2)} 關：${r.phase}，到終點 ${r.atFinale} 人 → 剩 ${r.n} 人（最多 ${r.maxN}），${r.t.toFixed(0)} 秒，${r.stars} 星，${r.coins} 金幣`);
    assert.strictEqual(r.phase, 'win', `第 ${lv} 關打不過`);
    assert.ok(r.t < 150, `第 ${lv} 關太久：${r.t.toFixed(0)} 秒`);
    assert.ok(r.maxN <= 300, '人數超過上限');
  }
});

test('終點有壓力：第 3 關起聰明玩家在終點也會掉人', () => {
  let hurt = 0;
  for (let lv = 3; lv <= R.MAX_LEVEL; lv++) {
    const r = play(lv, smartBot);
    if (r.atFinale - r.n >= 3) hurt++;
  }
  assert.ok(hurt >= 3, `8 關裡只有 ${hurt} 關在終點掉人`);
});

test('普通玩家：前兩關能過，後面的關卡會輸掉一些', () => {
  const lines = [];
  let laterLosses = 0;
  for (let lv = 1; lv <= R.MAX_LEVEL; lv++) {
    let wins = 0;
    for (let seed = 1; seed <= 5; seed++) if (play(lv, mediumBot(lv * 100 + seed)).phase === 'win') wins++;
    lines.push(`${lv}:${wins}/5`);
    if (lv <= 2) assert.ok(wins >= 3, `第 ${lv} 關普通玩家 5 次只贏 ${wins} 次`);
    if (lv >= 6) laterLosses += 5 - wins;
  }
  console.log('     普通玩家勝場', lines.join(' '));
  assert.ok(laterLosses >= 5, '後面關卡太簡單');
});

test('什麼都不做（站中間不動）第 3 關以後會輸', () => {
  let losses = 0;
  for (let lv = 3; lv <= R.MAX_LEVEL; lv++) if (play(lv, () => ({ targetX: 0 })).phase === 'lose') losses++;
  assert.ok(losses >= 6, `只輸了 ${losses} 關，太簡單`);
});

test('門的計算：÷ 不會變負數，× 有上限', () => {
  const s = R.createGame(1, { startSquad: 250 });
  s.gates = [{ z: 5, x0: -4, x1: 4, kind: 'mul', val: 3, prog: 0, used: false, pair: 99 }];
  for (let i = 0; i < 60; i++) R.step(s, 1 / 60, { targetX: 0 });
  assert.ok(s.squad.n <= 300);
  const s2 = R.createGame(1, { startSquad: 1 });
  s2.gates = [{ z: 5, x0: -4, x1: 4, kind: 'div', val: 2, prog: 0, used: false, pair: 99 }];
  for (let i = 0; i < 60; i++) R.step(s2, 1 / 60, { targetX: 0 });
  assert.strictEqual(s2.squad.n, 0);
  assert.strictEqual(s2.phase, 'lose');
});

test('射擊紅門會讓數字變大', () => {
  const s = R.createGame(1, { startSquad: 10 });
  s.crates = []; s.enemies = [];
  s.gates = [{ z: 30, x0: -4, x1: 4, kind: 'add', val: -5, prog: 0, used: false, pair: 99 }];
  for (let i = 0; i < 60 * 2.5; i++) R.step(s, 1 / 60, { targetX: 0 });
  assert.ok(s.squad.n > 5, `打了 2.5 秒還是 ${s.squad.n}`);
});

console.log(`runner：${passed} 項通過`);
