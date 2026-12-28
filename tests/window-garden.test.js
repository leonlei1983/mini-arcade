// 窗邊一盆：純邏輯測試（node tests/window-garden.test.js）：60～90 秒開花、缺水只會垂不會死、向光、種子決定長相、連續生長不跳動
const assert = require('assert'), G = require('../window-garden/js/plant.js'); require('../window-garden/js/grow.js');
const DT = 1 / 30, good = { sunX: 0.55, cover: 0, phase: 0 };
// care：水少於這個量就澆到滿；0＝不管它
function run(sim, secs, care, env) { let pouring = false; for (let t = 0; t < secs && !(env && env.until && env.until(sim)); t += DT) { if (sim.water < care) pouring = true; if (sim.water > 0.92) pouring = false; G.simStep(sim, DT, { ...good, ...env, pour: pouring ? 1 : 0 }); } return sim; }

// 照顧得好 60～90 秒開花；晚上或窗簾全拉上會慢，但還是會開
const a = run(G.createSim(1), 200, 0.3, { until: s => s.bloomed }); assert.ok(a.bloomed && a.t >= 60 && a.t <= 90, `照顧得好 ${a.t.toFixed(0)} 秒開花，要在 60～90`);
const dark = run(G.createSim(1), 400, 0.3, { cover: 1, phase: 2, until: s => s.bloomed }); assert.ok(dark.bloomed && dark.t > a.t + 15, '光少要比較慢，但不會長不出來');

// 不澆水：停止生長、垂下來、不會死；澆水後挺回來繼續長
const b = run(G.createSim(2), 25, 0.3), g0 = b.g; run(b, 90, 0); const g1 = b.g; run(b, 60, 0); assert.ok(b.droop > 0.9, '缺水要垂下來'); assert.ok(b.g - g1 < 0.01 && b.g >= g1 && g1 >= g0, '缺水要停住，不會倒退'); assert.ok(b.events.includes('thirsty'), '渴了要通知');
let last = b.droop, jump = 0; for (let i = 0; i < 12 / DT; i++) { G.simStep(b, DT, { ...good, pour: b.water < 0.9 ? 1 : 0 }); jump = Math.max(jump, Math.abs(b.droop - last)); last = b.droop; } assert.ok(b.droop < 0.05, '澆水後要挺回來'); assert.ok(jump < 0.03, '挺起來要慢慢的，不能跳'); assert.ok(b.g > g1, '恢復後繼續長');

// 向光：太陽換邊，幾秒後才彎過去
const c = run(G.createSim(3), 20, 0.3); assert.ok(c.lean[0] > 0.3); run(c, 1, 0.3, { sunX: -0.9 }); assert.ok(c.lean[0] > -0.3, '不能瞬間轉過去'); run(c, 20, 0.3, { sunX: -0.9 }); assert.ok(c.lean[0] < -0.6, '要慢慢轉向另一邊');
assert.ok(G.lightOf({ cover: 1, phase: 0 }) < G.lightOf({ cover: 0, phase: 0 }) * 0.5, '拉上窗簾光要變少');

// 倒帶回種子要在幾秒內完成
{ const s = G.createSim(1); s.g = G.GROW.MAX; let t = 0; while (!G.rewind(s, DT) && t < 20) t += DT; assert.ok(t > 1.5 && t < 6, `倒帶 ${t.toFixed(1)} 秒`); }

// 同一顆種子長一樣，不同種子不一樣；三種花型、四種花色都種得到
assert.deepStrictEqual(G.pose(G.makeDNA(42), 0.9, {}).blades, G.pose(G.makeDNA(42), 0.9, {}).blades); assert.notDeepStrictEqual(G.pose(G.makeDNA(42), 0.9, {}).blades.slice(0, 300), G.pose(G.makeDNA(43), 0.9, {}).blades.slice(0, 300));
const forms = new Set(), pals = new Set(), dnas = []; for (let s = 1; s <= 200; s++) { const d = G.makeDNA(s); forms.add(d.form); pals.add(d.pal); dnas.push(d); } assert.strictEqual(forms.size, 3); assert.strictEqual(pals.size, G.PALETTES);

// 每個進度都要畫得出來：沒有壞數字、方向是單位長且互相垂直、片數不超過畫面上限 230、葉柄不超過 20 條
let most = 0, tubes = 0;
for (const d of dnas) for (const g of [0, 0.02, 0.05, 0.1, 0.18, 0.35, 0.6, 0.75, 0.85, 1, G.GROW.MAX]) for (const droop of [0, 1]) {
  const p = G.pose(d, g, { lean: [0.7, 0.2], droop }), b = p.blades; most = Math.max(most, p.count); tubes = Math.max(tubes, p.tubes.length - 1); assert.ok(b.every(Number.isFinite) && p.lumps.flat().every(Number.isFinite), `種子 ${d.seed} 進度 ${g} 有壞數字`);
  for (let o = 0; o < b.length; o += G.STRIDE) { const T = b.slice(o + 4, o + 7), N = b.slice(o + 8, o + 11); assert.ok(Math.abs(Math.hypot(...T) - 1) < 1e-3 && Math.abs(Math.hypot(...N) - 1) < 1e-3 && Math.abs(G.V.dot(T, N)) < 0.02, `種子 ${d.seed} 進度 ${g} 第 ${o / G.STRIDE} 片方向壞掉`); }
}
assert.ok(most <= 230, `最多 ${most} 片，超過畫面上限`); assert.ok(tubes <= 20, `葉柄 ${tubes} 條，超過畫面上限`);

// 連續生長：進度走一小步（約 1/60 秒的十倍），莖頂、葉尖不能跳；莖只會越長越高
for (const d of dnas.slice(0, 40)) {
  let prev = null, h = -1; for (let g = 0; g <= G.GROW.MAX; g += 0.0025) {
    const p = G.pose(d, g, { lean: [0.5, 0.2] }), tips = [p.tip]; assert.ok(p.height >= h - 1e-9, '莖不能縮短'); h = p.height;
    for (let i = 0; i < p.leafN; i++) tips.push(G.bladePos(p.blades, (p.leafAt + i) * G.STRIDE, 1, 0)); const key = p.leafAt;
    if (prev && prev.key === key) tips.forEach((t, i) => { const m = Math.hypot(...t.map((x, n) => x - prev.tips[i][n])); assert.ok(m < 0.09, `種子 ${d.seed} 進度 ${g.toFixed(3)} 第 ${i} 個點跳了 ${m.toFixed(3)}`); }); prev = { tips, key };
  }
}

// 低處的葉子要搭在盆沿上，不能從盆沿中間穿過去（盆沿頂 0.85、半徑 0.45～0.51）
let bad = 0, leaves = 0; for (const d of dnas) for (const g of [0.35, 0.6, 1]) for (const droop of [0, 0.5, 1]) { const p = G.pose(d, g, { lean: [0.5, 0.2], droop }); for (let i = 0; i < p.leafN; i++) { const o = (p.leafAt + i) * G.STRIDE; if (p.blades[o + 3] < 0.05) continue; leaves++; let hit = false; for (let u = 0.1; u < 1; u += 0.1) for (const v of [-0.8, -0.4, 0, 0.4, 0.8]) { const q = G.bladePos(p.blades, o, u, v), r = Math.hypot(q[0], q[2]); if (r > 0.45 && r < 0.51 && q[1] < 0.83 && q[1] > 0.5) hit = true; } if (hit) bad++; } }
console.log(`  穿過盆沿的葉子 ${bad}／${leaves}`); assert.ok(bad / leaves < 0.005, '太多葉子穿過盆沿');

// 自動降畫質：快的不動；鎖 30 格的還原最好；降到最後一級才變快的留在那級；每級都很慢的留在最省的
require('../window-garden/js/quality.js'); const settle = f => { const q = G.createQuality(3); for (let i = 0; i < 3000; i++) q.feed(f(q.level)); return q.level; };
assert.strictEqual(settle(() => 16.7), 0); assert.strictEqual(settle(() => 33.3), 0, '省電模式鎖 30 格要還原'); assert.strictEqual(settle(l => l < 3 ? 33.3 : 16.7), 3); assert.strictEqual(settle(l => l < 1 ? 33.3 : 16.7), 1); assert.strictEqual(settle(() => 60), 3, '真的很慢要留在最省的');

// 搖晃：撥一下會動、會停、不會甩飛
{ const w = G.createSway(10); w.leaf[0].vx = 8; w.leaf[0].vy = -7; let peak = 0; for (let i = 0; i < 60 * 4; i++) { G.swayStep(w, 1 / 60, 0); peak = Math.max(peak, Math.abs(w.leaf[0].ax)); } assert.ok(peak > 0.3 && peak <= 1.1, `撥動幅度 ${peak.toFixed(2)}`); assert.ok(Math.abs(w.leaf[0].ax) < 0.01, '要停下來'); }
console.log(`window-garden：好好照顧 ${a.t.toFixed(0)} 秒開花、暗處 ${dark.t.toFixed(0)} 秒，缺水只垂不死，200 顆種子（3 花型 4 花色）都畫得出來、最多 ${most} 片 ✓`);
