// 果凍點心舖邏輯測試：node tests/jelly-shop.test.js
// 機器人照「打史萊姆 → 廚房 → 櫃台 → 撿錢 → 解鎖」玩，檢查每個解鎖都做得到、節奏合理、存檔讀回一樣。
const path = require('path');
const assert = require('assert');
require(path.join(__dirname, '..', 'jelly-shop', 'js', 'sim.js'));
const S = globalThis.Shop;
const M = S.MAP;

// 簡單的機器人：決定要去哪，往那邊推搖桿
function bot(g) {
  const h = g.hero, cap = S.capOf(g);
  const jelly = h.stack.filter(s => s === 'jelly').length, pud = h.stack.filter(s => s === 'pudding').length;
  let t;
  const pad = S.visiblePads(g).find(p => g.wallet > 0 && g.wallet + (g.paid[p.id] || 0) >= p.cost);
  if (pud > 0) t = M.cIn;
  else if (pad) t = pad;
  else if (g.cashPile >= 6) t = M.cash;
  else if (g.kitchenOut >= 4 && h.stack.length < cap && jelly === 0) t = M.kOut;
  else if (jelly >= Math.min(cap, 8) || (jelly > 0 && Math.hypot(h.x - M.kIn.x, h.y - M.kIn.y) < 40)) t = M.kIn;
  else {
    const items = g.items.filter(i => i.age > 0.4).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    const s = g.slimes.slice().sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
    t = items[0] || s || M.kIn;
  }
  // 要穿過圍欄時先走到門口
  const inShop = h.y > M.shop.y0, tInShop = t.y > M.shop.y0;
  if (inShop !== tInShop && Math.abs(h.x - 450) > 30) t = { x: 450, y: inShop ? M.shop.y0 + 30 : M.shop.y0 - 30 };
  else if (inShop !== tInShop) t = { x: 450, y: t.y };
  const inF2 = h.y < M.fence2y, tInF2 = t.y < M.fence2y;
  if (inF2 !== tInF2 && Math.abs(h.x - 450) > 30) t = { x: 450, y: inF2 ? M.fence2y - 30 : M.fence2y + 30 };
  const dx = t.x - h.x, dy = t.y - h.y, d = Math.hypot(dx, dy);
  return d < 6 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
}

const g = S.createGame(null, 3);
const times = {};
const DT = 1 / 30;
for (let i = 0; i < 30 * 60 * 30 && Object.keys(g.unlocked).length < S.PADS.length; i++) {
  S.step(g, DT, bot(g));
  for (const e of g.events) if (e.type === 'unlock') times[e.id] = Math.round(g.t);
  g.events.length = 0;
}
console.log('jelly-shop：解鎖時間（秒）', JSON.stringify(times));
console.log(`  打倒 ${g.killed} 隻、賣出 ${g.served} 個布丁、錢包 ${g.wallet}、教學步驟 ${g.tutorial}`);
assert.strictEqual(g.tutorial, 4, '教學沒走完');
assert.ok(times.turret1 && times.turret1 < 150, '第一個砲塔應該 2 分半內解鎖');
for (const p of S.PADS) assert.ok(times[p.id], `沒解鎖到 ${p.id}`);
const total = Math.max(...Object.values(times));
assert.ok(total > 8 * 60 && total < 40 * 60, `全部解鎖要 8～40 分鐘，現在 ${Math.round(total / 60)} 分`);

// 續玩：全部解鎖後出現無限升級格，再玩 5 分鐘要升級到幾次
assert.strictEqual(S.visiblePads(g).length, 3, '全部解鎖後要出現 3 個續玩升級格');
for (let i = 0; i < 30 * 60 * 5; i++) { S.step(g, DT, bot(g)); g.events.length = 0; }
const lv = Object.values(g.levels).reduce((a, b) => a + b, 0);
console.log('  續玩 5 分鐘升級', JSON.stringify(g.levels));
assert.ok(lv >= 2, '續玩 5 分鐘至少要升級 2 次');

// 存檔讀回
const sv = JSON.parse(JSON.stringify(S.serialize(g)));
const g2 = S.createGame(sv, 9);
assert.deepStrictEqual(S.serialize(g2), sv, '存檔讀回後不一樣');
assert.strictEqual(g2.turrets.length, 3); assert.strictEqual(g2.helpers.length, 2);
console.log(`jelly-shop：全部 ${S.PADS.length} 個解鎖 ${Math.round(total / 60)} 分鐘內完成，存檔讀回一致 ✓`);
