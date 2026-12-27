// 玩具砲台大進擊：純邏輯測試（node tests/toy-cannon.test.js）
// ① 規則：×門變多、+門一次加人後消失、壞門吃掉小兵後壞掉、藍紅一換一、打到城堡扣血、紅兵到砲台扣心、彈藥用完沒人就輸
// ② 每一關：瞄準最划算的門能贏（30 秒內），只射中間的打法在後半段多數關卡會輸，同種子結果一樣，一步 < 2ms
const assert = require('assert');
require('../toy-cannon/js/sim.js'); require('../toy-cannon/js/levels.js');
const T = globalThis.Toy;
let n = 0;
function test(name, fn) { fn(); n++; console.log('✓', name); }
const g = (y, cx, w, op, num) => ({ y, cx, w, op, n: num, amp: 0, spd: 1, ph: 0 });
const lv = (gates, extra) => ({ title: 't', ammo: 10, hp: 999, red: null, gates, ...(extra || {}) });
const runFor = (s, sec) => { const end = s.t + sec; while (s.t < end && !s.result) { T.step(s, T.DT); s.events.length = 0; } };

test('穿過 ×3 門：一發變三個', () => {
  const s = T.createLevel(lv([g(400, 180, 100, 'x', 3)], { ammo: 1 }));
  T.fire(s, true); runFor(s, 0.9);
  assert.strictEqual(s.made, 2);
});
test('+20 門只給一次就消失', () => {
  const s = T.createLevel(lv([g(400, 180, 100, '+', 20)], { ammo: 3 }));
  T.fire(s, true); runFor(s, 1.2);
  assert.strictEqual(s.made, 20);
  assert.ok(s.gates[0].gone);
});
test('壞門吃掉小兵，吃滿就壞掉', () => {
  const s = T.createLevel(lv([g(400, 180, 100, '-', 3)], { ammo: 5, hp: 999 }));
  T.fire(s, true); runFor(s, 2.5);
  assert.ok(s.gates[0].gone);
  assert.strictEqual(s.hitCount, 2);
});
test('打到城堡扣血，扣光就贏，星數＝砲台剩幾顆心', () => {
  const s = T.createLevel(lv([], { ammo: 20, hp: 5 }));
  T.fire(s, true); runFor(s, 5);
  assert.strictEqual(s.result, 'win'); assert.strictEqual(s.stars, 3);
});
test('紅兵走到砲台扣心，三顆扣光就輸', () => {
  const s = T.createLevel(lv([], { ammo: 0, hp: 999, red: { every: 0.2, speed: 200 } }));
  s.ammo = 0; runFor(s, 0.05);
  const s2 = T.createLevel(lv([], { ammo: 1, hp: 999, red: { every: 0.2, speed: 200 } }));
  runFor(s2, 6);
  assert.strictEqual(s2.result, 'lose'); assert.ok(s2.reason.includes('紅兵'));
});
test('藍紅一換一', () => {
  const s = T.createLevel(lv([], { ammo: 30, hp: 999, red: { every: 0.1, speed: 60 } }));
  T.fire(s, true); runFor(s, 4);
  assert.ok(s.killed > 5);
});
test('彈藥用完、場上沒人、城堡還在 → 輸', () => {
  const s = T.createLevel(lv([], { ammo: 3, hp: 999 }));
  T.fire(s, true); runFor(s, 8);
  assert.strictEqual(s.result, 'lose'); assert.ok(s.reason.includes('用完'));
});
test('同樣種子、同樣操作 → 同樣結果', () => {
  const a = T.createLevel(T.LEVELS[9], 3), b = T.createLevel(T.LEVELS[9], 3);
  for (let i = 0; i < 600; i++) { T.bot(a); T.bot(b); T.step(a, T.DT); T.step(b, T.DT); }
  assert.deepStrictEqual([a.hp, a.blue.length, a.red.length, a.ammo], [b.hp, b.blue.length, b.red.length, b.ammo]);
});

let centerLose = 0;
T.LEVELS.forEach((d, i) => {
  test(`第 ${i + 1} 關「${d.title}」瞄準好的門能贏、效能`, () => {
    // 同一局（種子固定，每一步都一樣）跑 4 次，每一步取最快的：別的程式插隊只會慢一次，真的變慢則每次都慢
    let s; const best = [];
    for (let k = 0; k < 4; k++) {
      s = T.createLevel(d, 7); let at = 0;
      while (!s.result && s.t < 30) { T.bot(s, 'best'); const t0 = process.hrtime.bigint(); T.step(s, T.DT); const ms = Number(process.hrtime.bigint() - t0) / 1e6; best[at] = Math.min(best[at] ?? Infinity, ms); at++; s.events.length = 0; }
    }
    const worst = best.reduce((a, b) => Math.max(a, b), 0);
    assert.strictEqual(s.result, 'win', `機器人沒贏（城堡剩 ${s.hp}）`);
    assert.ok(worst < 2, `一步最慢 ${worst.toFixed(2)}ms`);
    if (i >= 8) { const c = T.createLevel(d, 7); while (!c.result && c.t < 40) { T.bot(c, 'center'); T.step(c, T.DT); c.events.length = 0; } if (c.result !== 'win') centerLose++; }
  });
});
test('第 9 關起，只射中間的打法多數會輸（要瞄準）', () => assert.ok(centerLose >= 5, `只輸了 ${centerLose} 關`));

console.log(`\n${n} 項全過`);
