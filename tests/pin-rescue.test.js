// 拔插銷救援：純邏輯測試（node tests/pin-rescue.test.js；只測某關：LEVEL=7 node tests/pin-rescue.test.js）
// ① 同樣動作 → 同樣結果（決定性） ② 每一關窮舉拔插銷順序：至少一種能過、至少一種不能過（才是謎題）、有一種剛好 par 根
// ③ 300 顆球一步邏輯 < 2ms
const assert = require('assert');
global.window = globalThis;
require('../pin-rescue/js/sim.js'); require('../pin-rescue/js/levels.js');
const Pin = globalThis.Pin, DT = Pin.DT;

function run(s, maxT, untilSettled) {
  const t0 = s.t;
  for (let i = 0; s.t - t0 < maxT && !s.result; i++) {
    Pin.step(s, DT); s.events.length = 0;
    if (untilSettled && i > 15 && Pin.settled(s)) break;
  }
}
// 窮舉：每根插銷最多拔一次、任意順序、任意長度（>=1）。每次拔完等到穩定（最多 4 秒）再拔下一根；最後再跑 8 秒
function explore(def, cap) {
  const root = Pin.createLevel(def), ids = root.pins.map(p => p.id);
  const out = { total: 0, wins: 0, bestStars: 0, winPulls: [], winSeqs: [], loseSeqs: [], capped: false };
  function rec(s, used, seq) {
    for (const id of ids) {
      if (used.includes(id)) continue;
      if (out.total >= cap) { out.capped = true; return; }
      const s2 = Pin.clone(s); Pin.pull(s2, id);
      const q = seq.concat(id);
      run(s2, 4, true);
      let fin = s2;
      if (!s2.result) { fin = Pin.clone(s2); run(fin, 8, false); }
      out.total++;
      if (fin.result === 'win') { out.wins++; out.bestStars = Math.max(out.bestStars, fin.stars); out.winPulls.push(fin.pulls); out.winSeqs.push(q.join('')); } else out.loseSeqs.push(q.join('') + (fin.result ? '' : '?'));
      if (!s2.result) rec(s2, used.concat(id), q);
    }
  }
  rec(root, [], []);
  return out;
}

// 決定性
{
  const def = Pin.LEVELS[Math.min(5, Pin.LEVELS.length - 1)];
  const go = () => { const s = Pin.createLevel(def); for (const p of def.pins) { Pin.pull(s, p.id); run(s, 3, false); } run(s, 3, false); return JSON.stringify([s.balls.map(b => [b.x, b.y, b.vx, b.vy, b.kind]), s.hero, s.monsters, s.result, s.t]); };
  assert.strictEqual(go(), go(), '同樣動作要得到同樣狀態');
}

const only = process.env.LEVEL ? +process.env.LEVEL : 0;
const t00 = Date.now(); let totalSeq = 0;
Pin.LEVELS.forEach((def, i) => {
  if (only && only !== i + 1) return;
  const name = `第${i + 1}關 ${def.title}`;
  const probe = Pin.createLevel(def);
  assert.ok(probe.balls.length <= 300, name + ' 球數 ≤ 300');
  assert.strictEqual(def.goldTotal, probe.balls.filter(b => b.kind === 'gold').length, name + ' goldTotal 要等於金幣數');
  assert.ok(def.need <= def.goldTotal, name + ' need ≤ goldTotal');
  for (const w of def.walls) assert.ok(Math.min(w[1], w[3]) >= 60, name + ' 牆要在 HUD 以下');
  const t0 = Date.now(), r = explore(def, 400); totalSeq += r.total;
  const minWin = r.winPulls.length ? Math.min(...r.winPulls) : 0;
  console.log(`  ${String(i + 1).padStart(2)} ${def.title.padEnd(8)} 插銷 ${def.pins.length}  順序 ${r.wins}/${r.total} 過  最少 ${minWin} 根（par ${def.par}）  最佳 ${r.bestStars}★  ${Date.now() - t0}ms${r.capped ? ' (超過上限)' : ''}  過:${r.winSeqs.slice(0, 6).join(',')}`);
  assert.ok(!r.capped, name + ' 搜尋超過上限');
  assert.ok(r.wins >= 1, name + ' 至少一種順序要能過');
  if (i > 0) assert.ok(r.wins < r.total, name + ' 要有會輸的順序（不然不是謎題）');
  assert.ok(r.winPulls.includes(def.par), name + ' 要有剛好 par 根的過關順序');
  assert.strictEqual(minWin, def.par, name + ' par 要等於最少過關根數');
  assert.strictEqual(r.bestStars, 3, name + ' 要拿得到三星');
});

// 效能
if (!only) {
  const def = { title: 'perf', walls: [[6, 72, 6, 636], [354, 72, 354, 636], [0, 630, 360, 630], [60, 400, 300, 470]], pins: [{ id: 'A', ax: 0, ay: 300, bx: 360, by: 300, dir: [1, 0] }],
    chambers: [{ kind: 'gold', count: 100, x0: 12, y0: 200, x1: 348, y1: 294 }, { kind: 'water', count: 100, x0: 12, y0: 100, x1: 348, y1: 200 }, { kind: 'stone', count: 100, x0: 12, y0: 0, x1: 348, y1: 100 }],
    hero: { x: 40, y: 610 }, need: 1, par: 1, goldTotal: 100 };
  const s = Pin.createLevel(def); assert.strictEqual(s.balls.length, 300);
  Pin.pull(s, 'A');
  let acc = 0, n = 0;
  for (let i = 0; i < 400; i++) { const t0 = process.hrtime.bigint(); Pin.step(s, DT); const d = Number(process.hrtime.bigint() - t0) / 1e6; if (s.balls.length > 200) { acc += d; n++; } s.events.length = 0; }
  const ms = acc / Math.max(1, n);
  console.log(`  效能：約 ${s.balls.length}~300 顆球，一步 ${ms.toFixed(2)} ms`);
  assert.ok(ms < 2, '一步邏輯要在 2ms 內');
}
console.log(`pin-rescue：${only ? '單關' : Pin.LEVELS.length + ' 關'}、${totalSeq} 種拔法機器人窮舉過，決定性與效能 ✓  (${((Date.now() - t00) / 1000).toFixed(1)}s)`);
