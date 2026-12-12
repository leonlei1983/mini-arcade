// 黑貓保衛戰邏輯測試：node tests/cat-guard.test.js
// 每關：用關卡附的解法線要贏；只在角落畫一小段（等於什麼都沒做）要輸。
const path = require('path');
const assert = require('assert');
const Matter = require(path.join(__dirname, '..', 'cat-guard', 'vendor', 'matter-0.20.0.min.js'));
require(path.join(__dirname, '..', 'cat-guard', 'js', 'world.js'));
require(path.join(__dirname, '..', 'cat-guard', 'js', 'levels.js'));
const G = globalThis.Guard;

function run(level, pts, seed) {
  const g = G.createGame(level, Matter, { seed });
  const ok = g.drawPath(pts);
  if (!ok) return { phase: 'nodraw', ink: g.inkUsed };
  for (let i = 0; i < 60 * 20 && g.phase === 'run'; i++) g.step(1000 / 60);
  return { phase: g.phase, why: g.why, ink: Math.round(g.inkUsed), inkMax: g.inkMax, stars: g.stars(), t: g.t.toFixed(1) };
}

let failed = 0;
console.log('cat-guard');
G.LEVELS.forEach((lv, i) => {
  const wins = [1, 2, 3].map(seed => run(lv, lv.solution, seed));
  const idle = run(lv, [[8, 8], [30, 8]], 1);
  // 參考解法一定要拿得到 3 星（星數門檻以解法的墨水量為準）
  const ok = wins.every(r => r.phase === 'win' && r.stars === 3) && idle.phase === 'lose' && wins[0].ink <= lv.ink;
  if (!ok) failed++;
  console.log(`  ${ok ? '✓' : '✗'} 第 ${String(i + 1).padStart(2)} 關 ${lv.name}：解法 ${wins.map(r => r.phase + (r.why ? '(' + r.why + ')' : '')).join('/')}，墨水 ${wins[0].ink}/${wins[0].inkMax}，${wins[0].stars} 星；不畫 → ${idle.phase}${idle.why ? '(' + idle.why + ')' : ''} @${idle.t}s`);
});
assert.strictEqual(failed, 0, `${failed} 關沒過`);
console.log(`cat-guard：${G.LEVELS.length} 關都通過`);
