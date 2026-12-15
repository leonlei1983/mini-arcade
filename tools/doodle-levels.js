// 塗鴉守衛隊平衡檢查：每關跑三種機器人，印出剩幾條命、花多久
// smart（照得到最多路的位置、三種塔輪流、會升級）要贏；none（什麼都不蓋）要輸；weak（只蓋鉛筆、最差的位置、不升級）後面的關要輸
// 用法：node tools/doodle-levels.js [關卡編號…]
require('../doodle-guard/js/sim.js'); require('../doodle-guard/js/levels.js');
const D = globalThis.Dg;
const only = process.argv.slice(2).map(n => +n - 1);
D.LEVELS.forEach((def, i) => {
  if (only.length && !only.includes(i)) return;
  const t0 = Date.now();
  const r = ['smart', 'weak', 'none'].map(p => { const s = D.run(def, p); return `${p.padEnd(5)} ${s.result === 'win' ? '贏' : '輸'} 命 ${String(s.lives).padStart(2)}/${s.maxLives} ${Math.round(s.t)}s 波 ${s.wave}/${s.waves}`; });
  const s0 = D.createLevel(def);
  console.log(`${String(i + 1).padStart(2)} ${def.title.padEnd(6, '　')} 路 ${Math.round(s0.path.total)} 空位 ${s0.spots.length}｜${r.join('｜')}｜${Date.now() - t0}ms`);
});
