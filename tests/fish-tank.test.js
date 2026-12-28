// 小小水族箱：純邏輯測試（node tests/fish-tank.test.js）：魚不會死、會吃、會躲會出來、真的轉身、脊椎不變長、水紋不會爆
const assert = require('assert'); for (const f of ['layout', 'field', 'sim', 'fishmesh']) require('../fish-tank/js/' + f + '.js'); const T = globalThis.Tank;
const mk = (aspect, seed) => { const tank = T.createTank(aspect), lay = T.layout(tank); return { tank, lay, S: T.createSim(tank, lay, seed) }; }, run = (S, s, each) => { for (let i = 0; i < s * 60; i++) { S.step(); if (each) each(i); } };
const N = Object.values(T.SPECIES).reduce((a, s) => a + s.n, 0); for (const s of Object.values(T.SPECIES)) assert.ok(s.n >= 1 && s.n <= 4, '每種 1～4 條');

// 1. 三種長寬比跑 3 分鐘：數量不變、不出界、沒有 NaN、每步轉角有上限（真的轉身，不是翻面）
let faced = 0;
for (const a of [390 / 844, 844 / 390, 1280 / 800]) {
  const { tank, S } = mk(a, 5), prev = S.fish.map(f => f.yaw);
  run(S, 180, i => { if (i % 900 === 0) S.feed((i % 1800 ? 1 : -1) * 1.2 * tank.k); for (const f of S.fish) { assert.ok(Number.isFinite(f.x + f.y + f.z + f.yaw + f.pitch + f.belly + f.mouth), '不能有 NaN'); assert.ok(Math.abs(f.x) <= tank.hw(f.z) + 1e-6 && f.y < tank.H && f.y > tank.ground(f.x, f.z), `${f.kind} 出界`); const d = Math.abs(f.yaw - prev[f.id]); assert.ok(d <= f.sp.turn * 1.5 / 60 + 1e-6, `一步轉太多 ${d}`); prev[f.id] = f.yaw; if (Math.sin(-f.yaw) > 0.9) faced++; } });
  assert.strictEqual(S.fish.length, N, '魚不會死'); assert.ok(S.food.length <= 36 && S.bubbles.length <= 90 && S.rings.length <= 8, '東西不會一直變多');
}
assert.ok(faced > 60, '轉身時要看得到正臉');

// 2. 同種子結果一樣
const p = mk(0.46, 9).S, q = mk(0.46, 9).S; for (const s of [p, q]) { s.feed(0.3); run(s, 20); } assert.deepStrictEqual(p.fish.map(f => [f.x, f.y, f.z]), q.fish.map(f => [f.x, f.y, f.z]));

// 3. 飼料會被吃掉，肚子變圓但有上限，過一陣子會消
let big = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const { S } = mk(0.46, seed); run(S, 3); S.feed(0.4, T.createGesture().down(200, 50, 844).n); let mouth = 0; run(S, 26, () => { mouth = Math.max(mouth, ...S.fish.map(f => f.mouth)); }); assert.ok(S.eaten >= 6, `種子 ${seed}：8 顆只吃了 ${S.eaten}`); assert.ok(mouth > 0.7, '吃的時候要張嘴'); assert.ok(Math.max(...S.fish.map(f => f.belly)) > 0.08, '肚子要圓一點'); big += S.fish.filter(f => f.kind !== 'dart' && f.full > 0).length; } assert.ok(big >= 12, `平均每次至少兩條大魚吃得到（6 次共 ${big} 條次）`);
{ const { S } = mk(0.46, 3); for (let i = 0; i < 40; i++) { S.feed(0, 6); run(S, 3); } assert.ok(S.fish.every(f => f.full <= 1 && f.belly <= 1)); const b = Math.max(...S.fish.map(f => f.belly)); S.food.length = 0; run(S, 240); assert.ok(Math.max(...S.fish.map(f => f.belly)) < b * 0.5, '會慢慢消化'); }

// 4. 手指停著：大膽的靠過來並且看著手指；膽小的躲起來，手指離開後才出來
for (const seed of [1, 2, 3, 4]) {
  const { S, lay, tank } = mk(0.46, seed); run(S, 6); Object.assign(S.finger, { on: true, x: 0.2, y: 4.6, speed: 0, still: 0 }); run(S, 9);
  const near = f => { const h = S.head(f); return Math.hypot(h.x - 0.2, h.y - 4.6); }, bold = S.fish.filter(f => f.kind === 'puff'), shy = S.fish.filter(f => f.kind === 'dart');
  assert.ok(bold.every(f => near(f) < 1.7 * tank.k), `種子 ${seed}：麻糬要靠過來 ${bold.map(near)}`); assert.ok(S.fish.every(f => f.look > 0.9), '眼睛要看向手指');
  const hid = f => Math.min(...lay.hides.map(h => Math.hypot(h.x - f.x, h.y - f.y, h.z - f.z))); assert.ok(shy.every(f => hid(f) < 1.9 * tank.k), `種子 ${seed}：螢梭要躲好 ${shy.map(hid)}`); assert.ok(shy.every(f => f.mode === 'hide'));
  S.finger.on = false; run(S, 2); assert.ok(shy.every(f => f.mode === 'hide'), '不會馬上出來'); run(S, 9); assert.ok(shy.every(f => f.mode !== 'hide'), '要慢慢出來');
}

// 5. 脊椎長度固定、轉身時尾巴慢半拍
{ const { S } = mk(0.46, 2), n = T.SPINE_N, P = new Float32Array(n * 3), F = new Float32Array(n * 3); run(S, 40, i => { if (i % 20) return; for (const f of S.fish) { T.spine(f, n, P, F); let L = 0; for (let k = 1; k < n; k++) L += Math.hypot(P[k * 3] - P[k * 3 - 3], P[k * 3 + 1] - P[k * 3 - 2], P[k * 3 + 2] - P[k * 3 - 1]); assert.ok(Math.abs(L - f.sp.tail * f.len) < 0.01 * L, '脊椎不能被拉長'); } }); }

// 6. 網格：沒有 NaN、法線是單位長、索引在範圍內
for (const k of Object.keys(T.SPECIES)) for (const m of [T.bodyMesh(k), T.finMesh(k)]) { for (const a in m.attrs) assert.ok(m.attrs[a][1].every(Number.isFinite), `${k} ${a} 有壞數字`); assert.ok(m.index.every(i => i < m.attrs.aP[1].length / 3)); }

// 7. 水紋與水流：劃過會動、會自己平息、一直劃也不會爆
{ const F = T.createField(0.46); for (let i = 0; i < 600; i++) { F.poke(0.5 + 0.4 * Math.sin(i / 9), 0.5 + 0.3 * Math.cos(i / 7), 0.02, 0.5); F.push(0.5, 0.5, 40, 10, 0.08, 1 / 60); F.step(1 / 60); } const mx = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0); assert.ok(mx(F.wave) < 2.001 && mx(F.pos) < 1.601 && mx(F.pos) > 0.5); for (let i = 0; i < 900; i++) F.step(1 / 60); assert.ok(mx(F.wave) < 0.02 && mx(F.pos) < 0.02, '要平息'); }

// 8. 手機轉向：魚跟著搬，大小照新的缸，不會重來
{ const a = mk(0.46, 4), b = mk(2.16, 4), c = mk(0.46, 4); run(a.S, 12); a.S.feed(0, 4); const y = a.S.fish[0].yaw; b.S.adopt(a.S); assert.strictEqual(b.S.fish[0].yaw, y); assert.ok(b.S.fish[0].len < a.S.fish[0].len && b.S.food.length === 4 && b.S.fish.every(f => Math.abs(f.x) <= b.tank.hw(f.z))); run(b.S, 5); c.S.adopt(b.S); assert.ok(Math.abs(c.S.fish[0].len - a.S.fish[0].len) < 1e-6, '轉回來大小要一樣'); }

// 9. 手勢：上方撒飼料、按著橫移一路撒；水裡是劃水
{ const G = T.createGesture(); for (const h of [844, 390, 800]) assert.ok(T.feedZone(h) >= 110); assert.strictEqual(G.down(100, 50, 844).type, 'feed'); assert.strictEqual(G.move(110, 52, 844), null); assert.strictEqual(G.move(150, 52, 844).type, 'feed'); G.up(); assert.strictEqual(G.move(200, 52, 844), null); assert.strictEqual(G.down(100, 500, 844).type, 'touch'); const m = G.move(120, 510, 844); assert.deepStrictEqual([m.type, m.dx, m.dy], ['drag', 20, 10]); }
console.log(`fish-tank：${N} 條魚三種畫面比例各 3 分鐘不出界、會吃會躲會出來、脊椎不變長、水紋會平息 ✓`);
