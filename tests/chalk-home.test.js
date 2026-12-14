// 粉筆放學路：純邏輯測試（node tests/chalk-home.test.js）
// ① 規則：畫到同色家門才收、畫到別人家不收、線不能穿牆、兩人相撞、水坑、車、狗、全部到家過關、失敗後可重畫
// ② 每一關：存的解答（sol）能過、而且留有餘裕（線歪 4px 也過）；從第 3 關起全部畫直線會失敗或畫不過去
const assert = require('assert');
require('../chalk-home/js/sim.js'); require('../chalk-home/js/levels.js');
const R = globalThis.Route;
let n = 0;
function test(name, fn) { fn(); n++; console.log('✓', name); }
const lv = o => ({ title: 't', walls: [], puddles: [], movers: [], ...o });
const kid = (x, y, c, dx, dy) => ({ x, y, c, dx, dy });
const full = (d, i, mid) => [{ x: d.kids[i].x, y: d.kids[i].y }, ...mid.map(([x, y]) => ({ x, y })), { x: d.kids[i].dx, y: d.kids[i].dy }];

test('畫到同色家門：收下，全部畫完可以出發', () => {
  const s = R.createLevel(lv({ kids: [kid(180, 550, 'p', 180, 150)] }));
  assert.strictEqual(R.grab(s, { x: 185, y: 545 }), 0);
  const pts = [{ x: 180, y: 550 }]; assert.ok(R.extend(s, pts, { x: 182, y: 160 }));
  const r = R.finish(s, 0, pts); assert.ok(r.ok && r.ready);
  assert.ok(R.start(s));
});
test('畫到別人的家門：不收', () => {
  const s = R.createLevel(lv({ kids: [kid(80, 550, 'p', 280, 150), kid(280, 550, 'b', 80, 150)] }));
  const pts = [{ x: 80, y: 550 }]; R.extend(s, pts, { x: 80, y: 150 });
  assert.deepStrictEqual(R.finish(s, 0, pts), { ok: false, why: 'wrongDoor' });
});
test('線不能穿過圍牆', () => {
  const s = R.createLevel(lv({ kids: [kid(90, 550, 'b', 90, 150)], walls: [{ x: 14, y: 330, w: 250, h: 22 }] }));
  const pts = [{ x: 90, y: 550 }]; assert.strictEqual(R.extend(s, pts, { x: 90, y: 150 }), false);
});
test('兩個人同時走到同一點：相撞', () => {
  const r = R.run(lv({ kids: [kid(80, 550, 'p', 280, 150), kid(280, 550, 'b', 80, 150)] }), [[{ x: 80, y: 550 }, { x: 280, y: 150 }], [{ x: 280, y: 550 }, { x: 80, y: 150 }]]);
  assert.strictEqual(r.result, 'lose'); assert.ok(r.reason.includes('撞'));
});
test('水坑、車、狗都會失敗', () => {
  const p = [[{ x: 180, y: 550 }, { x: 180, y: 150 }]];
  assert.ok(R.run(lv({ kids: [kid(180, 550, 'p', 180, 150)], puddles: [{ x: 180, y: 350, r: 40 }] }), p).reason.includes('水坑'));
  assert.ok(R.run(lv({ kids: [kid(180, 550, 'p', 180, 150)], movers: [{ kind: 'car', ax: 180, ay: 350, bx: 181, by: 350, spd: 1, ph: 0, w: 56, h: 30 }] }), p).reason.includes('車'));
  assert.ok(R.run(lv({ kids: [kid(180, 550, 'p', 180, 150)], movers: [{ kind: 'dog', ax: 180, ay: 350, bx: 181, by: 350, spd: 1, ph: 0, r: 15 }] }), p).reason.includes('小狗'));
});
test('失敗後回到畫線階段，線保留，可以只重畫一條', () => {
  const d = R.LEVELS[3], s = R.createLevel(d);
  d.kids.forEach((_, i) => R.setPath(s, i, full(d, i, [])));
  R.start(s); while (!s.result) R.step(s, R.DT);
  assert.strictEqual(s.result, 'lose');
  R.reset(s); assert.strictEqual(s.phase, 'draw'); assert.ok(s.kids.every(k => k.path && k.x === k.sx));
  R.setPath(s, 1, full(d, 1, d.sol[1])); assert.ok(R.start(s));
  while (!s.result) R.step(s, R.DT); assert.strictEqual(s.result, 'win');
});

R.LEVELS.forEach((d, i) => {
  test(`第 ${i + 1} 關「${d.title}」解答能過、有餘裕；直線不行`, () => {
    const s0 = R.createLevel(d);
    const paths = d.kids.map((_, j) => full(d, j, d.sol[j]));
    assert.ok(paths.every(p => R.pathValid(s0, p)), '解答穿牆或出界');
    assert.strictEqual(R.run(d, paths).result, 'win');
    const keep = R.KID_R; R.KID_R = keep + 3; const tight = R.run({ ...d, puddles: d.puddles.map(p => ({ ...p, r: p.r + 3 })) }, paths); R.KID_R = keep;
    assert.strictEqual(tight.result, 'win', '解答太剛好，手畫歪一點就會失敗');
    if (i >= 2) {
      const st = d.kids.map((_, j) => full(d, j, []));
      if (st.every(p => R.pathValid(s0, p))) assert.strictEqual(R.run(d, st).result, 'lose', '全部畫直線就能過');
    }
    const t0 = process.hrtime.bigint(); R.run(d, paths); assert.ok(Number(process.hrtime.bigint() - t0) / 1e6 < 50);
  });
});
console.log(`\n${n} 項全過`);
