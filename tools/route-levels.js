// 粉筆放學路關卡檢查：每關的 sol 能不能過、全部畫直線會怎樣（應該要失敗）
// 用法：node tools/route-levels.js（檢查）｜node tools/route-levels.js --solve（每關自動找一組解，印出 sol 貼回 levels.js）
// 找解時把相撞距離和水坑放大一點（留餘裕，人手畫的線會歪）
require('../chalk-home/js/sim.js'); require('../chalk-home/js/levels.js');
const R = globalThis.Route;
const full = (def, i, mid) => [{ x: def.kids[i].x, y: def.kids[i].y }, ...mid, { x: def.kids[i].dx, y: def.kids[i].dy }];
function runSubset(def, idx, mids, margin) {
  const sub = { ...def, kids: idx.map(i => def.kids[i]), puddles: def.puddles.map(p => ({ ...p, r: p.r + margin })) };
  const keep = R.KID_R; R.KID_R = keep + margin;
  const s = R.run(sub, idx.map((i, j) => full(def, i, mids[j])));
  R.KID_R = keep; return s;
}
function candidates(def, s, i) {
  const out = [[]];
  for (let y = R.TOP + 10; y <= R.BOTTOM - 10; y += 20) for (let x = R.LEFT + 10; x <= R.RIGHT - 10; x += 20) out.push([{ x, y }]);
  for (let y1 = R.TOP + 20; y1 <= R.BOTTOM - 20; y1 += 40) for (let x1 = R.LEFT + 20; x1 <= R.RIGHT - 20; x1 += 40)
    for (let y2 = R.TOP + 20; y2 <= R.BOTTOM - 20; y2 += 40) for (let x2 = R.LEFT + 20; x2 <= R.RIGHT - 20; x2 += 40) out.push([{ x: x1, y: y1 }, { x: x2, y: y2 }]);
  const len = p => p.reduce((a, q, j) => a + (j ? Math.hypot(q.x - p[j - 1].x, q.y - p[j - 1].y) : 0), 0);
  return out.map(m => ({ m, p: full(def, i, m) })).filter(c => R.pathValid(s, c.p)).sort((a, b) => len(a.p) - len(b.p)).map(c => c.m);
}
function solve(def, margin) {
  const s = R.createLevel(def), n = def.kids.length, cands = def.kids.map((_, i) => candidates(def, s, i));
  const pick = []; let budget = 400000;
  function rec(i) {
    if (i === n) return true;
    for (const m of cands[i]) {
      if (--budget < 0) return false;
      const idx = [...Array(i + 1).keys()], mids = [...pick, m];
      if (runSubset(def, idx, mids, margin).result !== 'win') continue;
      pick.push(m); if (rec(i + 1)) return true; pick.pop();
    }
    return false;
  }
  return rec(0) ? pick : null;
}
const solveMode = process.argv.includes('--solve');
R.LEVELS.forEach((d, i) => {
  const s = R.createLevel(d);
  const straight = d.kids.map((_, j) => full(d, j, []));
  const sv = straight.every(p => R.pathValid(s, p)) ? R.run(d, straight) : null;
  const naive = sv ? `${sv.result}（${sv.reason || '全部到家'}）` : '畫不過去（有牆）';
  if (solveMode) {
    const t0 = Date.now(), sol = solve(d, 4) || solve(d, 1);
    console.log(String(i + 1).padStart(2), d.title, '直線:', naive, '｜sol:', JSON.stringify(sol && sol.map(m => m.map(p => [p.x, p.y]))), `${Date.now() - t0}ms`);
  } else {
    const r = d.sol ? R.run(d, d.sol.map((m, j) => full(d, j, m.map(([x, y]) => ({ x, y }))))) : null;
    console.log(String(i + 1).padStart(2), d.title, '直線:', naive, '｜sol:', r ? `${r.result} ${r.reason} ${r.t.toFixed(1)}s` : '沒有');
  }
});
