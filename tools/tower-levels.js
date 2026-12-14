// 紙塔大胃王關卡檢查：每關能不能贏、最高戰力、最佳順序、貪心玩法拿幾星（調關卡用）
// 用法：node tools/tower-levels.js
require('../paper-tower/js/sim.js'); require('../paper-tower/js/levels.js');
const T = globalThis.Tower;
T.LEVELS.forEach((d, i) => {
  const s = T.solve(d), g = T.greedy(d), s0 = T.createLevel(d);
  const desc = id => { const r = s0.rooms[id]; return ({ e: '', b: 'B', add: '+', mul: 'x', sub: '-' })[r.k] + r.n; };
  console.log(`${String(i + 1).padStart(2)} ${d.title.padEnd(14, '　')} win=${s.win} best=${s.best} greedy=${g.result}${g.result === 'win' ? '/' + g.stars + '★ ' + g.power : ''} nodes=${s.nodes}  ${s.path.map(desc).join(' ')}`);
});
