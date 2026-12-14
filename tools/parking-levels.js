// 叭叭停車場關卡檢查：每關的車數、要分幾波、一開始能直接開走幾台、亂點平均撞幾次
// 用法：node tools/parking-levels.js（加 --pick 會為每關從種子 1~400 找「車數到齊、波數最接近目標」的種子並印出來）
require('../honk-parking/js/sim.js'); require('../honk-parking/js/levels.js');
const P = globalThis.Park;
function randomBumps(def, k) {
  let tot = 0;
  for (let i = 0; i < k; i++) { const s = P.createLevel(def), r = P.rng(i + 1); while (!s.result) P.tap(s, P.bot(s, 'random', r)); tot += s.bumps; }
  return tot / k;
}
const pick = process.argv.includes('--pick');
P.LEVELS.forEach((d, i) => {
  if (pick) {
    let best = null;
    for (let seed = 1; seed <= 400; seed++) {
      const st = P.stats(P.generate({ ...d, seed }));
      if (st.cars < d.n) continue;
      const sc = -Math.abs(st.waves - d.waves) * 10 - Math.max(0, st.free0 - 3);
      if (!best || sc > best.sc) best = { seed, sc, st };
    }
    console.log(String(i + 1).padStart(2), d.title.padEnd(8, '　'), 'seed', best && best.seed, JSON.stringify(best && best.st));
  } else {
    const s = P.createLevel(d), st = P.stats(s), t0 = Date.now();
    console.log(String(i + 1).padStart(2), d.title.padEnd(8, '　'), `${d.w}×${d.h}`, `車${st.cars}/${d.n}`, `波${st.waves}`, `一開始可走${st.free0}`, `亂點平均撞${randomBumps(d, 40).toFixed(1)}`, `${Date.now() - t0}ms`);
  }
});
