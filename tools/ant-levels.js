// 螞蟻大遠征平衡檢查：每關跑三種機器人，印出結果與剩幾隻
// best（逐個決策點展開找最好）要贏；greedy（每對門選眼前多的、能繞就繞）後面的關要輸或差很多；straight（一直走中間）要輸
// 用法：node tools/ant-levels.js [關卡編號…]｜--par 印出每關 par（best 剩幾隻）貼回 levels.js
require('../ant-march/js/sim.js'); require('../ant-march/js/levels.js');
const A = globalThis.Ant;
const args = process.argv.slice(2), parMode = args.includes('--par');
const only = args.filter(a => /^\d+$/.test(a)).map(n => +n - 1);
const pars = [];
A.LEVELS.forEach((def, i) => {
  if (only.length && !only.includes(i)) return;
  const t0 = Date.now();
  const b = A.best(def), gr = A.greedy(def), st = A.straight(def);
  pars.push(b.n);
  const f = s => `${s.result === 'win' ? '贏' : '輸'} ${String(s.n).padStart(4)}`;
  console.log(`${String(i + 1).padStart(2)} ${def.title.padEnd(7, '　')} 起 ${def.start} 大軍 ${def.boss}｜best ${b.result === 'win' ? '贏' : '輸'} ${String(b.n).padStart(4)}（par ${def.par}）｜greedy ${f(gr)}｜straight ${f(st)}｜${Math.round(def.len / A.SPEED)}s｜${Date.now() - t0}ms`);
});
if (parMode) console.log('par:', JSON.stringify(pars));
