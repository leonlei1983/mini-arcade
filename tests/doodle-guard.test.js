// 塗鴉守衛隊：純邏輯測試（node tests/doodle-guard.test.js）
// ① 規則：蓋塔扣錢、錢不夠不能蓋、只能蓋這關允許的塔、升級到 3 級為止、賣掉退七成、出兵與倒數、提早叫給錢、
//    護甲、膠水變慢、墨水瓶範圍傷害、分裂墨打破變兩隻、蟲爬到餅乾扣命、命歸零輸、全部打完贏、星數
// ② 每一關：smart 機器人贏、什麼都不蓋輸；後面幾關只蓋鉛筆不升級（weak）會輸；空位夠、不擋路、在畫面內
const assert = require('assert');
require('../doodle-guard/js/sim.js'); require('../doodle-guard/js/levels.js');
const D = globalThis.Dg;
let n = 0;
function test(name, fn) { fn(); n++; console.log('✓', name); }
const straight = o => ({ title: 't', path: [[180, 80], [180, 580]], spots: [[140, 300], [220, 300], [140, 420]], gold: 500, lives: 10, waves: ['b1'], ...o });
const runFor = (s, sec) => { for (let t = 0; t < sec && !s.result; t += D.DT) D.step(s, D.DT); };

test('蓋塔扣錢；錢不夠、位置有塔、這關不允許的塔都不能蓋', () => {
  const s = D.createLevel(straight({ gold: 120, towers: ['pencil', 'ink'] }));
  assert.ok(D.build(s, 0, 'pencil')); assert.strictEqual(s.gold, 70);
  assert.ok(!D.build(s, 0, 'ink'), '同一個位置不能再蓋');
  assert.ok(!D.build(s, 1, 'glue'), '這關沒有膠水塔');
  assert.ok(!D.build(s, 1, 'ink'), '錢不夠（剩 70，墨水瓶 80）');
  assert.ok(D.build(s, 1, 'pencil'));
});
test('升級兩次到 3 級為止；賣掉退七成（含升級花的錢）', () => {
  const s = D.createLevel(straight());
  D.build(s, 0, 'pencil');
  assert.ok(D.upgrade(s, 0)); assert.ok(D.upgrade(s, 0)); assert.ok(!D.upgrade(s, 0));
  assert.strictEqual(s.spots[0].tower.lv, 2);
  const spent = 50 + 60 + 110, before = s.gold;
  assert.ok(D.sell(s, 0)); assert.strictEqual(s.gold - before, Math.floor(spent * 0.7)); assert.strictEqual(s.spots[0].tower, null);
});
test('按出兵才開始；一波出完倒數 5 秒自動來下一波；倒數中提早叫給錢', () => {
  const s = D.createLevel(straight({ waves: ['b2', 'b2', 'b2'], lives: 99 }));
  runFor(s, 3); assert.strictEqual(s.enemies.length, 0, '還沒出兵');
  assert.strictEqual(D.callWave(s), 0); runFor(s, 1.5);
  assert.ok(s.nextT > 0 && s.nextT <= D.WAVE_GAP, '出完開始倒數');
  runFor(s, D.WAVE_GAP); assert.strictEqual(s.wave, 2, '倒數完自動下一波');
  runFor(s, 1.5);
  const left = s.nextT, g0 = s.gold, bonus = D.callWave(s);
  assert.strictEqual(bonus, Math.ceil(left * D.CALL_BONUS)); assert.strictEqual(s.gold - g0, bonus); assert.strictEqual(s.wave, 3);
  assert.ok(!D.canCall(s), '最後一波之後不能再叫');
});
test('蟲爬到餅乾扣命（大墨王一次扣 5）；命歸零就輸', () => {
  const s = D.createLevel(straight({ waves: ['b3'] }));
  D.callWave(s); runFor(s, 20);
  assert.strictEqual(s.lives, 7); assert.strictEqual(s.leaked, 3);
  const s2 = D.createLevel(straight({ waves: ['B2'] }));
  D.callWave(s2); runFor(s2, 40);
  assert.strictEqual(s2.result, 'lose'); assert.strictEqual(s2.lives, 0);
});
test('鉛筆塔打得到範圍內的蟲；打倒拿錢；全部打完就贏、三星', () => {
  const s = D.createLevel(straight({ waves: ['b3'] }));
  D.build(s, 0, 'pencil'); D.build(s, 1, 'pencil');
  const g0 = s.gold; D.callWave(s); runFor(s, 30);
  assert.strictEqual(s.result, 'win'); assert.strictEqual(s.kills, 3); assert.strictEqual(s.gold - g0, 15);
  assert.strictEqual(D.stars(s), 3);
});
test('星數：沒被咬三星、剩一半以上兩星、其餘一星', () => {
  const st = lives => D.stars({ result: 'win', lives, maxLives: 10 });
  assert.deepStrictEqual([st(10), st(9), st(5), st(4), st(1)], [3, 2, 2, 1, 1]);
  assert.strictEqual(D.stars({ result: 'lose', lives: 0, maxLives: 10 }), 0);
});
test('護甲：厚墨團被鉛筆打每下只扣一點點，墨水瓶比較有效', () => {
  const hitBy = type => {
    const s = D.createLevel(straight({ waves: ['t1'], spots: [[140, 200]] }));
    D.build(s, 0, type); D.callWave(s);
    for (let i = 0; i < 3000 && !(s.enemies[0] && s.enemies[0].lastHit); i++) D.step(s, D.DT);
    return s.enemies[0].lastHit;   // 第一下扣了多少
  };
  assert.strictEqual(hitBy('pencil'), 9 - 6); assert.strictEqual(hitBy('ink'), 20 - 6);
});
test('膠水塔讓蟲變慢', () => {
  const pos = glue => {
    const s = D.createLevel(straight({ waves: ['b1'], spots: [[140, 160]], lives: 99 }));
    if (glue) D.build(s, 0, 'glue');
    D.callWave(s); runFor(s, 3.5); return s.enemies[0] ? s.enemies[0].d : 9999;
  };
  assert.ok(pos(true) < pos(false) - 20, `${pos(true)} vs ${pos(false)}`);
});
test('墨水瓶落地範圍傷害：擠在一起的蟲一起扣血', () => {
  const s = D.createLevel(straight({ waves: ['b1'], spots: [[140, 300]] }));
  D.build(s, 0, 'ink');
  for (const d of [200, 206, 212]) { const p = D.posAt(s.path, d); s.enemies.push({ id: s.ids++, k: 'b', kind: 'blob', hp: 100, maxHp: 100, speed: 0, r: 10, gold: 5, bite: 1, d, x: p.x, y: p.y, a: 0, slowT: 0, slowF: 0, hitT: 9, hpMul: 1, armor: 0 }); }
  s.phase = 'wave'; s.wave = 1;
  runFor(s, 0.9);
  assert.ok(s.enemies.filter(e => e.hp < 100).length >= 3, '三隻都被潑到');
});
test('分裂墨被打倒變成兩隻小的', () => {
  const s = D.createLevel(straight({ waves: ['s1'], spots: [[140, 200], [220, 200], [140, 260]], lives: 99 }));
  for (const i of [0, 1, 2]) { D.build(s, i, 'pencil'); D.upgrade(s, i); D.upgrade(s, i); }
  D.callWave(s);
  let split = 0; for (let t = 0; t < 30 && !s.result; t += D.DT) { D.step(s, D.DT); for (const e of s.events) if (e.type === 'kill' && e.kind === 'splitter') split = s.enemies.filter(x => x.kind === 'mini').length; s.events.length = 0; }
  assert.strictEqual(split, 2);
});
test('同樣的操作結果一定一樣（沒有亂數）', () => {
  const a = D.run(D.LEVELS[5], 'smart'), b = D.run(D.LEVELS[5], 'smart');
  assert.deepStrictEqual([a.result, a.lives, a.kills, a.t], [b.result, b.lives, b.kills, b.t]);
});

D.LEVELS.forEach((def, i) => {
  test(`第 ${i + 1} 關「${def.title}」：smart 贏、什麼都不蓋輸；空位在畫面內、不擋路、不重疊`, () => {
    const s0 = D.createLevel(def);
    assert.ok(s0.spots.length >= (def.nSpots || 9) - 1, `空位 ${s0.spots.length}`);
    for (const sp of s0.spots) {
      assert.ok(sp.x >= 20 && sp.x <= D.W - 20 && sp.y >= D.TOP && sp.y <= D.BOTTOM, `空位 ${sp.x},${sp.y} 超出畫面`);
      assert.ok(D.pathDist(s0.path, sp) >= 30, `空位 ${sp.x},${sp.y} 壓到路`);
    }
    s0.spots.forEach((a, j) => s0.spots.slice(j + 1).forEach(b => assert.ok(D.dist(a, b) >= 46, '空位重疊')));
    for (const p of s0.path.pts.slice(1)) assert.ok(p.x >= 14 && p.x <= D.W - 14 && p.y >= 60 && p.y <= D.BOTTOM, `路的點 ${p.x},${p.y} 超出畫面`);
    const smart = D.run(def, 'smart'); assert.strictEqual(smart.result, 'win', `smart 剩 ${smart.lives} 命`);
    const none = D.run(def, 'none'); assert.strictEqual(none.result, 'lose');
  });
});
test('難度有往上走：第 10 關起只蓋鉛筆不升級（weak）會輸', () => {
  D.LEVELS.slice(9).forEach((def, k) => assert.strictEqual(D.run(def, 'weak').result, 'lose', `第 ${k + 10} 關 weak 竟然贏`));
});

console.log(`\n${n} 項全部通過`);
