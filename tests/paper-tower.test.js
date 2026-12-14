// 紙塔大胃王：純邏輯測試（node tests/paper-tower.test.js）
// ① 規則：吃小的加戰力、同大或更大就輸、藥水乘、陷阱扣、吃光敵人才贏、卡死判輸
// ② 每一關：能贏、關卡資料裡的 best 等於解題器算出的最高戰力、照最佳順序走能拿三星
// ③ 第 4 關起，至少一種「看起來合理」的玩法（貪心）拿不到三星，關卡才需要想
const assert = require('assert');
require('../paper-tower/js/sim.js'); require('../paper-tower/js/levels.js');
const T = globalThis.Tower;
let n = 0;
function test(name, fn) { fn(); n++; console.log('✓', name); }

const L = (hero, ...towers) => ({ title: 't', hero, towers });
const E = n => ({ k: 'e', n }), H = { k: 'home' };

test('吃比自己小的敵人，戰力加上對方的數字', () => {
  const s = T.createLevel(L(10, [H], [E(3), E(20), E(1)]));
  assert.strictEqual(T.preview(s, 1), 'eat');
  assert.strictEqual(T.preview(s, 2), 'lose');
  T.move(s, 1);
  assert.strictEqual(s.power, 13);
  assert.strictEqual(s.at, 1);
  assert.ok(s.rooms[1].gone);
  assert.ok(!s.result);
});

test('一樣大也算輸；輸了有理由', () => {
  const s = T.createLevel(L(5, [H], [E(5)]));
  assert.strictEqual(T.preview(s, 1), 'lose');
  T.move(s, 1);
  assert.strictEqual(s.result, 'lose');
  assert.ok(s.reason.includes('5'));
});

test('藥水乘、寶劍加、陷阱扣，扣到 0 以下就輸', () => {
  const s = T.createLevel(L(4, [H, { k: 'add', n: 6 }], [{ k: 'mul', n: 3 }, { k: 'sub', n: 5 }, E(100)]));
  T.move(s, 1); assert.strictEqual(s.power, 10);
  T.move(s, 2); assert.strictEqual(s.power, 30);
  T.move(s, 3); assert.strictEqual(s.power, 25);
  const s2 = T.createLevel(L(4, [H], [{ k: 'sub', n: 4 }, E(1)]));
  assert.strictEqual(T.preview(s2, 1), 'lose');
  T.move(s2, 1); assert.strictEqual(s2.result, 'lose');
});

test('吃光敵人就贏（剩下的道具不用拿），星數看最終戰力', () => {
  const s = T.createLevel(L(10, [H], [E(3), { k: 'mul', n: 2 }]));
  T.move(s, 1);
  assert.strictEqual(s.result, 'win');
  assert.strictEqual(s.best, 23);       // 吃完最後一個敵人就結束，所以要先喝藥水（20）再吃 3
  assert.ok(s.stars < 3);
});

test('卡死（沒有任何一步不會輸）直接判輸', () => {
  const s = T.createLevel(L(5, [H], [E(2), E(50)]));
  T.move(s, 1);
  assert.strictEqual(s.result, 'lose');
  assert.ok(s.reason.includes('沒有'));
});

test('不能放進已經吃掉的房間或自己的房間', () => {
  const s = T.createLevel(L(10, [H], [E(3), E(4)]));
  assert.strictEqual(T.move(s, 0), false);
  T.move(s, 1);
  assert.strictEqual(T.move(s, 1), false);
});

T.LEVELS.forEach((d, i) => {
  test(`第 ${i + 1} 關「${d.title}」能贏、best 正確、最佳順序三星`, () => {
    const sol = T.solve(d);
    assert.ok(sol.win, '解不出來');
    assert.strictEqual(d.best, sol.best, `levels.js 的 best 應該是 ${sol.best}`);
    const s = T.createLevel(d);
    for (const id of sol.path) assert.ok(T.move(s, id));
    assert.strictEqual(s.result, 'win');
    assert.strictEqual(s.stars, 3);
    assert.ok(d.towers.length >= 2 && d.towers.length <= 4, '最多 4 座塔');
    assert.ok(d.towers.every(t => t.length <= 7), '一座塔最多 7 層');
    if (i >= 3) {
      const g = T.greedy(d);
      assert.ok(g.result !== 'win' || g.stars < 3, '貪心玩法也能三星，這關不用想');
    }
  });
});

console.log(`\n${n} 項全過`);
