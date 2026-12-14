// 叭叭停車場：純邏輯測試（node tests/honk-parking.test.js）
// ① 規則：前面沒車開出去、有車撞到折回並扣星、睡車先叫醒、三角錐擋路、星數看撞幾次
// ② 每一關：車數到齊、照順序點全部開得走（0 撞三星）、亂點會撞很多次、後面的關卡比前面難、產生關卡夠快
const assert = require('assert');
require('../honk-parking/js/sim.js'); require('../honk-parking/js/levels.js');
const P = globalThis.Park;
let n = 0;
function test(name, fn) { fn(); n++; console.log('✓', name); }
const mk = (w, h, cars, obstacles) => ({ def: {}, w, h, cars: cars.map((c, i) => ({ id: i, len: 2, sleepy: false, out: false, color: 0, ...c })), obstacles: obstacles || [], bumps: 0, taps: 0, left: cars.length, result: null, stars: 0 });

test('前面沒車：直直開出去', () => {
  const s = mk(4, 4, [{ x: 1, y: 2, dir: 0 }]);
  assert.strictEqual(P.tap(s, 0).type, 'exit'); assert.strictEqual(s.result, 'win'); assert.strictEqual(s.stars, 3);
});
test('前面有車：撞到折回，撞幾次記下來', () => {
  const s = mk(4, 4, [{ x: 0, y: 0, dir: 1 }, { x: 3, y: 0, dir: 2 }]);
  const r = P.tap(s, 0);
  assert.strictEqual(r.type, 'bump'); assert.strictEqual(r.who, 1); assert.strictEqual(r.dist, 1);
  assert.strictEqual(s.bumps, 1); assert.ok(!s.cars[0].out);
  assert.strictEqual(P.tap(s, 1).type, 'exit'); assert.strictEqual(P.tap(s, 0).type, 'exit');
  assert.strictEqual(s.stars, 2);
});
test('撞三次以上只剩一星', () => {
  const s = mk(4, 4, [{ x: 0, y: 0, dir: 1 }, { x: 3, y: 0, dir: 2 }]);
  for (let i = 0; i < 3; i++) P.tap(s, 0);
  P.tap(s, 1); P.tap(s, 0); assert.strictEqual(s.stars, 1);
});
test('睡著的車：第一下叫醒，第二下才開', () => {
  const s = mk(4, 4, [{ x: 1, y: 1, dir: 0, sleepy: true }]);
  assert.strictEqual(P.tap(s, 0).type, 'wake'); assert.strictEqual(P.tap(s, 0).type, 'exit');
});
test('三角錐擋路：撞到三角錐', () => {
  const s = mk(4, 4, [{ x: 0, y: 1, dir: 1 }], [[3, 1]]);
  const r = P.tap(s, 0); assert.strictEqual(r.type, 'bump'); assert.strictEqual(r.who, -2);
});
test('互相擋住（循環）判定為無解', () => {
  const s = mk(4, 4, [{ x: 0, y: 0, dir: 1 }, { x: 2, y: 0, dir: 3 }]);
  assert.strictEqual(P.solvable(s), false);
});

let prev = 0;
P.LEVELS.forEach((d, i) => {
  test(`第 ${i + 1} 關「${d.title}」車數到齊、照順序 0 撞三星、亂點會撞`, () => {
    const t0 = Date.now(), s = P.createLevel(d), ms = Date.now() - t0;
    assert.strictEqual(s.cars.length, d.n, `只放了 ${s.cars.length} 台`);
    assert.ok(ms < 60, `產生關卡花了 ${ms}ms`);
    while (!s.result) P.tap(s, P.bot(s, 'smart'));
    assert.strictEqual(s.bumps, 0); assert.strictEqual(s.stars, 3);
    let tot = 0; for (let k = 0; k < 20; k++) { const r = P.createLevel(d), rr = P.rng(k + 1); while (!r.result) P.tap(r, P.bot(r, 'random', rr)); tot += r.bumps; }
    const avg = tot / 20;
    if (i >= 3) assert.ok(avg >= 5, `亂點平均只撞 ${avg}`);
    assert.ok(avg >= prev * 0.6, `比前一關簡單太多（${avg} vs ${prev}）`); prev = avg;
  });
});
test('同一關每次產生都一樣', () => {
  const a = P.createLevel(P.LEVELS[14]), b = P.createLevel(P.LEVELS[14]);
  assert.deepStrictEqual(a.cars, b.cars);
});
console.log(`\n${n} 項全過`);
