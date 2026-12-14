// 古宅三扇門：純邏輯測試（node tests/three-doors.test.js）
// ① 規則：選安全的門往下一道、選危險的門輸、限時到就輸、全部過完才贏、星數看用了幾秒
// ② 每一關每一道門：剛好一扇安全；線索關照線索能分辨；門牌關照門牌推理剛好推出那一扇
// ③ 重來時線索關會洗牌（不能背位置），門牌關不洗（門牌寫的是號碼）
const assert = require('assert');
require('../three-doors/js/sim.js'); require('../three-doors/js/levels.js');
const D = globalThis.Doors;
let n = 0;
function test(name, fn) { fn(); n++; console.log('✓', name); }
const safeIdx = st => st.doors.findIndex(d => D.SAFE[d.k]);

test('選對往下一道、全部過完才贏，星數看秒數', () => {
  const def = D.LEVELS[6];
  const s = D.createLevel(def, 0);
  D.step(s, 1);
  assert.ok(D.pick(s, safeIdx(s.stages[0])));
  assert.ok(!s.result);
  assert.strictEqual(D.pick(s, 0), false, '動畫中不能再選');
  D.advance(s);
  assert.strictEqual(s.stage, 1);
  D.step(s, 1);
  D.pick(s, safeIdx(s.stages[1])); D.advance(s);
  assert.strictEqual(s.result, 'win');
  assert.strictEqual(s.stars, 3);
  const s2 = D.createLevel(def, 0); D.step(s2, 20);
  D.pick(s2, safeIdx(s2.stages[0])); D.advance(s2); D.pick(s2, safeIdx(s2.stages[1])); D.advance(s2);
  assert.strictEqual(s2.stars, 1);
});

test('選到危險的門就輸，理由寫門後是什麼', () => {
  const s = D.createLevel(D.LEVELS[0], 0);
  D.pick(s, 0);
  assert.strictEqual(s.result, 'lose');
  assert.ok(s.reason.includes('火'));
  assert.strictEqual(D.advance(s), false);
});

test('限時：想太久地板塌掉；選門後的動畫時間不算', () => {
  const s = D.createLevel(D.LEVELS[9], 0);
  D.step(s, 4.9); assert.ok(!s.result);
  D.pick(s, safeIdx(s.stages[0]));
  D.step(s, 10); assert.ok(!s.result, '動畫中時間不走');
  D.advance(s);
  assert.strictEqual(s.timeLeft, 5);
  D.step(s, 5.01);
  assert.strictEqual(s.result, 'lose'); assert.strictEqual(s.outcome, 'timeout');
});

test('門牌真假判斷', () => {
  assert.ok(D.signTrue(['is', 1], 1)); assert.ok(!D.signTrue(['is', 1], 2));
  assert.ok(D.signTrue(['not', 1], 2)); assert.ok(D.signTrue(['left', 2], 0)); assert.ok(!D.signTrue(['left', 2], 2)); assert.ok(D.signTrue(['right', 0], 1));
  assert.strictEqual(D.signText(['left', 2]), '安全的門在 3 號左邊');
});

D.LEVELS.forEach((def, li) => {
  test(`第 ${li + 1} 關「${def.title}」每道門剛好一扇安全、推得出來`, () => {
    def.stages.forEach((st, si) => {
      const safe = st.doors.map((d, i) => D.SAFE[d.k] ? i : -1).filter(i => i >= 0);
      assert.strictEqual(safe.length, 1, `第 ${si + 1} 道門應該剛好一扇安全`);
      assert.ok(st.doors.length >= 3 && st.doors.length <= 4);
      if (st.dark) {
        assert.deepStrictEqual(D.signCandidates(st), safe, `第 ${si + 1} 道門的門牌推不出唯一答案（推出 ${D.signCandidates(st).map(i => i + 1)}）`);
        assert.ok(st.doors.every(d => d.sign));
      } else {
        assert.deepStrictEqual(D.clueCandidates(st), safe);
        assert.ok(st.doors.every(d => !d.sign));
        // 危險的門都要有看得到的線索，不然玩家只能猜
        st.doors.forEach(d => { if (D.HAZARD[d.k]) assert.ok(D.CLUES[d.k].length); });
      }
    });
    // 照正解玩能三星
    const s = D.createLevel(def, 0);
    for (let k = 0; k < def.stages.length; k++) { D.step(s, 1); assert.ok(D.pick(s, safeIdx(s.stages[s.stage]))); D.advance(s); }
    assert.strictEqual(s.result, 'win'); assert.strictEqual(s.stars, 3);
  });
});

test('重來時線索關洗牌、門牌關不洗；同一次挑戰結果固定', () => {
  let moved = 0;
  for (const def of D.LEVELS) {
    const a = D.createLevel(def, 0), b = D.createLevel(def, 1), c = D.createLevel(def, 1);
    def.stages.forEach((st, i) => {
      assert.deepStrictEqual(b.stages[i].doors.map(d => d.k), c.stages[i].doors.map(d => d.k));
      if (st.dark) assert.deepStrictEqual(b.stages[i].doors.map(d => d.k), st.doors.map(d => d.k));
      else if (safeIdx(a.stages[i]) !== safeIdx(b.stages[i])) moved++;
    });
  }
  assert.ok(moved >= 10, `重來後安全門換位置的只有 ${moved} 道`);
});

test('安全門的位置不要太規律（第一次挑戰時 1、2、3 號都有）', () => {
  const pos = [0, 0, 0, 0];
  for (const def of D.LEVELS) for (const st of def.stages) pos[safeIdx(st)]++;
  assert.ok(pos[0] >= 5 && pos[1] >= 5 && pos[2] >= 5, '安全門位置分布：' + pos);
});

console.log(`\n${n} 項全過`);
