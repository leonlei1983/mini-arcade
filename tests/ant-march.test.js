// 螞蟻大遠征：純邏輯測試（node tests/ant-march.test.js）
// ① 規則：算數門（+ − × ÷、÷ 最少剩 1、− 到 0 就輸）、隊伍中心在哪邊就過哪邊的門、紅螞蟻一隻換一隻、能從旁邊繞過、
//    路中間的紅螞蟻擋整條路、籬笆裡不能換邊、終點大軍打贏才算過關、星數
// ② 每一關：最佳走法贏且剩下的＝par、一直走中間大多會輸、只看眼前的貪心在籬笆關會輸；整關跑完夠快
const assert = require('assert');
require('../ant-march/js/sim.js'); require('../ant-march/js/levels.js');
const A = globalThis.Ant;
let n = 0;
function test(name, fn) { fn(); n++; console.log('✓', name); }
const lv = (items, o) => ({ title: 't', start: 10, boss: 1, len: 1400, items, par: 10, ...o });
const go = (s, tx, sec) => { s.tx = tx; for (let t = 0; t < sec && !s.result; t += A.DT) { A.step(s, A.DT); } };

test('算數門：+ − × ÷（÷ 無條件捨去、最少剩 1）', () => {
  assert.deepStrictEqual(['+10', '-3', 'x3', '/3', '/50'].map(op => A.apply(10, op)), [20, 7, 30, 3, 1]);
  assert.strictEqual(A.label('x3') + A.label('/2') + A.label('-5'), '×3÷2−5');
});
test('隊伍中心在左邊過左門、在右邊過右門', () => {
  const L = A.createLevel(lv([{ t: 'g', y: 300, L: 'x3', R: '+1' }])); go(L, 90, 3); assert.strictEqual(L.n, 30);
  const R = A.createLevel(lv([{ t: 'g', y: 300, L: 'x3', R: '+1' }])); go(R, 270, 3); assert.strictEqual(R.n, 11);
});
test('− 門把隊伍減到 0 就輸', () => {
  const s = A.createLevel(lv([{ t: 'g', y: 300, L: '-10', R: '-20' }])); go(s, 90, 3);
  assert.strictEqual(s.result, 'lose'); assert.strictEqual(s.n, 0);
});
test('撞上紅螞蟻：停下來一隻換一隻，打完繼續走', () => {
  const s = A.createLevel(lv([{ t: 'r', y: 400, x: 90, n: 6 }], { start: 15 }));
  go(s, 90, 8); assert.strictEqual(s.fights, 1);
  assert.strictEqual(s.n, 9); assert.ok(!s.fight && s.y > 420, '打完繼續走');
});
test('交戰要看得到慢慢消磨：先靠過來，小群至少 1 秒、終點大軍至少 2.5 秒才打完', () => {
  const fightTime = (items, o) => { const s = A.createLevel(lv(items, o)); s.tx = 180; let t = 0, seen = false;
    for (let i = 0; i < 6000 && !s.result; i++) { A.step(s, A.DT); if (s.fight) { t += A.DT; seen = true; } else if (seen && !items.length) break; }
    return t; };
  const small = fightTime([{ t: 'r', y: 400, x: 180, n: 10 }], { start: 30, boss: 0 });
  assert.ok(small >= 1 + A.CLOSE - 0.05 && small < 3.2, `小群打了 ${small.toFixed(2)} 秒`);
  const boss = fightTime([], { start: 600, boss: 300 });
  assert.ok(boss >= 2.5 + A.CLOSE - 0.05 && boss < 6, `大軍打了 ${boss.toFixed(2)} 秒`);
});
test('打不過紅螞蟻就輸', () => {
  const s = A.createLevel(lv([{ t: 'r', y: 400, x: 90, n: 30 }], { start: 15 })); go(s, 90, 5);
  assert.strictEqual(s.result, 'lose');
});
test('紅螞蟻在旁邊：從另一邊繞過去不用打', () => {
  const s = A.createLevel(lv([{ t: 'r', y: 400, x: 90, n: 30 }], { start: 15 })); go(s, 300, 4);
  assert.strictEqual(s.fights, 0); assert.strictEqual(s.n, 15);
});
test('紅螞蟻在路中間：整排擋住，怎麼走都要打', () => {
  for (const tx of [30, 180, 330]) { const s = A.createLevel(lv([{ t: 'r', y: 400, x: 180, n: 5 }], { start: 15 })); go(s, tx, 4); assert.strictEqual(s.fights, 1, `x=${tx}`); assert.strictEqual(s.n, 10); }
});
test('左右各一群紅螞蟻：從中間的縫鑽過去不用打；貼邊走會撞上', () => {
  const run = tx => { const s = A.createLevel(lv([{ t: 'r', y: 500, x: 70, n: 30 }, { t: 'r', y: 500, x: 290, n: 30 }], { start: 40 })); go(s, tx, 4); return s.fights; };
  assert.strictEqual(run(180), 0); assert.strictEqual(run(40), 1);
});
test('籬笆：進去之後選哪邊就只能走那邊', () => {
  const s = A.createLevel(lv([{ t: 'f', y0: 200, y1: 900 }, { t: 'g', y: 600, L: 'x5', R: '+1' }]));
  go(s, 270, 1.8);           // 從右邊進籬笆
  go(s, 30, 4);              // 想換到左邊的 ×5
  assert.strictEqual(s.n, 11); assert.ok(s.x > A.MID);
});
test('終點大軍打贏、走進蛋糕城才過關；星數看剩幾隻對 par', () => {
  const s = A.createLevel(lv([], { start: 50, boss: 20, par: 30 })); go(s, 180, 20);
  assert.strictEqual(s.result, 'win'); assert.strictEqual(s.n, 30); assert.strictEqual(A.stars(s), 3);
  assert.deepStrictEqual([17, 8, 7].map(k => A.stars({ result: 'win', n: k, def: { par: 30 } })), [2, 2, 1]);
  const l = A.createLevel(lv([], { start: 10, boss: 20 })); go(l, 180, 20); assert.strictEqual(l.result, 'lose');
});
test('同樣的操作結果一定一樣（沒有亂數）', () => {
  const p = A.best(A.LEVELS[6]).plan, a = A.run(A.LEVELS[6], p), b = A.run(A.LEVELS[6], p);
  assert.deepStrictEqual([a.result, a.n, a.t], [b.result, b.n, b.t]);
});

let straightLose = 0, greedyLose = 0;
A.LEVELS.forEach((def, i) => {
  test(`第 ${i + 1} 關「${def.title}」：最佳走法贏、剩下的＝par；門都在路上、照 y 排好`, () => {
    let last = -1;
    for (const it of def.items) { const y = it.y ?? it.y0; assert.ok(y >= last, '沒照 y 排'); last = y; assert.ok(y < def.len - 150, '東西太靠近終點大軍'); if (it.t === 'r') assert.ok(it.x >= A.TL && it.x <= A.TR); }
    const t0 = Date.now(), b = A.best(def);
    assert.strictEqual(b.result, 'win'); assert.strictEqual(b.n, def.par, `par 要更新成 ${b.n}`);
    assert.ok(Date.now() - t0 < 1500, '找最佳走法太慢');
    if (A.straight(def).result !== 'win') straightLose++;
    if (A.greedy(def).result !== 'win') greedyLose++;
  });
});
test('一直走中間：15 關裡至少 12 關會輸', () => assert.ok(straightLose >= 12, `只輸 ${straightLose} 關`));
test('只看眼前的貪心：從第 5 關（第一個籬笆）起大多會輸', () => {
  assert.ok(greedyLose >= 10, `只輸 ${greedyLose} 關`);
  assert.notStrictEqual(A.greedy(A.LEVELS[4]).result, 'win', '第 5 關籬笆要讓貪心輸');
});

console.log(`\n${n} 項全部通過`);
