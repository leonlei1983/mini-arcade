// 玩具砲台關卡檢查：三種機器人（追最划算的門／一直射中間／對著壞門）各打一次，印結果、秒數、剩彈、人數高峰（調關卡用）
// 用法：node tools/cannon-levels.js
require('../toy-cannon/js/sim.js'); require('../toy-cannon/js/levels.js');
const T = globalThis.Toy;
function run(def, mode) {
  const s = T.createLevel(def, 7);
  let peak = 0, ms = 0;
  while (!s.result && s.t < 90) { T.bot(s, mode); const t0 = process.hrtime.bigint(); T.step(s, T.DT); ms = Math.max(ms, Number(process.hrtime.bigint() - t0) / 1e6); s.events.length = 0; peak = Math.max(peak, s.blue.length); }
  return { res: s.result || 'timeout', t: +s.t.toFixed(1), ammo: s.ammo, stars: s.stars, hp: s.hp, cannon: s.cannon.hp, peak, ms: +ms.toFixed(2) };
}
module.exports = run;
if (require.main === module) T.LEVELS.forEach((d, i) => {
  const b = run(d, 'best'), c = run(d, 'center'), x = run(d, 'bad');
  console.log(`${String(i + 1).padStart(2)} ${d.title.padEnd(8, '　')} best:${b.res}/${b.stars}★ ${b.t}s 剩${b.ammo} 峰${b.peak} 最慢${b.ms}ms | center:${c.res} 城${c.hp} | bad:${x.res} 城${x.hp}`);
});
