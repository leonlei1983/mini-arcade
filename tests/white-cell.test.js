// 白血球出動：純邏輯測試（node tests/white-cell.test.js）
// 機器人玩一局：要升級到 15 級以上、小白進化兩次、打倒病毒王；什麼都不做要輸；效能：400 隻時一步邏輯夠快
const assert = require('assert');
global.window = globalThis;
require('../white-cell/js/data.js'); require('../white-cell/js/sim.js'); require('../white-cell/js/weapons.js');
const C = globalThis.Cell;
const DT = 1 / 60;

// 機器人：往細菌少、能量多的方向走；選卡優先新武器，再補進化需要的被動，再升武器
function bot(g) {
  const h = g.hero; let fx = 0, fy = 0;
  for (const e of g.enemies) {
    const dx = h.x - e.x, dy = h.y - e.y, d2 = dx * dx + dy * dy;
    const boss = e.tier !== 'minion';
    if (d2 > (boss ? 170 : 260) ** 2) continue;
    const w = (boss ? 3 : 1) / Math.max(400, d2); fx += dx * w; fy += dy * w;
  }
  for (const s of g.eshots) { const dx = h.x - s.x, dy = h.y - s.y, d2 = dx * dx + dy * dy; if (d2 < 160 * 160) { fx += dx * 4 / Math.max(200, d2); fy += dy * 4 / Math.max(200, d2); } }
  let best = null, bd = 1e9;
  for (const m of g.gems.concat(g.items)) { const d = (m.x - h.x) ** 2 + (m.y - h.y) ** 2; if (d < bd) { bd = d; best = m; } }
  if (best && bd < 400 * 400) { const d = Math.sqrt(bd) || 1; fx += (best.x - h.x) / d * 0.012; fy += (best.y - h.y) / d * 0.012; }
  const chest = g.items.find(it => it.kind === 'chest');   // 寶箱優先（畫面上有箭頭指著）
  if (chest) { const d = Math.hypot(chest.x - h.x, chest.y - h.y) || 1; fx += (chest.x - h.x) / d * 0.03; fy += (chest.y - h.y) / d * 0.03; }
  // 有王時繞圈（避免一直被逼到同一邊）
  if (g.boss) { const dx = h.x - g.boss.x, dy = h.y - g.boss.y, d = Math.hypot(dx, dy) || 1; fx += -dy / d * 0.01; fy += dx / d * 0.01; }
  const m = Math.hypot(fx, fy);
  return m < 1e-4 ? { x: 0, y: 0 } : { x: fx / m, y: fy / m };
}
function pick(g) {
  const cards = g.choice.cards, W = C.DATA.WEAPONS;
  const pairs = Object.keys(g.weapons).map(id => W[id].pair);
  let i = cards.findIndex(c => c.kind === 'weapon' && c.isNew && Object.keys(g.weapons).length < 5);
  if (i < 0) i = cards.findIndex(c => c.kind === 'passive' && pairs.includes(c.id) && c.isNew);
  if (i < 0) i = cards.findIndex(c => c.kind === 'weapon');
  if (i < 0) i = 0;
  C.choose(g, i);
}
function play(seed, smart, maxT) {
  const g = C.createGame({ seed, pal: 'rbc' });
  const log = { firstLv: null, stage1: null, stage2: null, maxAlive: 0, chests: 0, evo: [] };
  let steps = 0;
  while (!g.over && g.t < maxT && steps < maxT * 60 * 3) {
    steps++;
    if (g.choice) { pick(g); continue; }
    if (g.chestOpen) { C.closeChest(g); continue; }
    C.step(g, DT, smart ? bot(g) : { x: 0, y: 0 });
    for (const e of g.events) {
      if (e.type === 'level' && log.firstLv == null) log.firstLv = +g.t.toFixed(1);
      if (e.type === 'evolveHero') log['stage' + e.stage] = +g.t.toFixed(0);
      if (e.type === 'chest') log.chests++;
      if (e.type === 'evolveWeapon') log.evo.push(e.id + '@' + g.t.toFixed(0));
    }
    g.events.length = 0;
    log.maxAlive = Math.max(log.maxAlive, g.enemies.length);
  }
  return { g, log };
}

let wins = 0;
for (const seed of [1, 2, 3]) {
  const { g, log } = play(seed, true, 480);
  console.log(`  種子 ${seed}：${g.over || '時間到'}，${g.t.toFixed(0)} 秒，Lv${g.level}，打倒 ${g.kills}，最多同時 ${log.maxAlive} 隻，首次升級 ${log.firstLv}s，進化 ${log.stage1}s/${log.stage2}s，寶箱 ${log.chests}，武器進化 ${log.evo.join(' ') || '無'}，血 ${Math.round(g.hero.hp)}/${g.hero.maxHp}，王 ${g.boss ? g.boss.type + ' ' + Math.round(g.boss.hp) : '無'}`);
  console.log('    武器', Object.entries(g.weapons).map(([k, w]) => k + w.lv + (w.evo ? '★' : '')).join(' '), '被動', JSON.stringify(g.passives));
  assert.ok(log.firstLv != null && log.firstLv < 10, '第一次升級要在 10 秒內');
  assert.ok(g.level >= 15, '要升到 15 級以上');
  assert.ok(log.stage1 && log.stage2, '小白要進化兩次');
  if (g.over === 'win') wins++;
}
assert.ok(wins >= 2, '機器人 3 局至少贏 2 局（打倒病毒王）');

const idle = play(7, false, 300);
assert.strictEqual(idle.g.over, 'lose', '什麼都不做要輸');
console.log(`  不動：${idle.g.t.toFixed(0)} 秒輸掉`);

// 存檔：一局中途存起來讀回，狀態要一樣、還能繼續玩
{
  const { g } = play(5, true, 200);
  const sv = JSON.parse(JSON.stringify(C.serialize(g)));
  const g2 = C.restore(sv, 99);
  assert.deepStrictEqual(C.serialize(g2), sv, '存檔讀回要一致');
  for (let i = 0; i < 600; i++) { if (g2.choice) C.choose(g2, 0); if (g2.chestOpen) C.closeChest(g2); C.step(g2, DT, bot(g2)); g2.events.length = 0; }
  assert.ok(g2.t > sv.t + 5, '讀回後要能繼續玩');
  console.log(`  存檔：${(JSON.stringify(sv).length / 1024).toFixed(0)} KB，讀回一致、可繼續`);
}

// 中王沒打完小王又出場：血條要留在中王；打倒小王後也不能消失
{
  const g = C.createGame({ seed: 1 }); g.t = 179.9; g.bossIdx = 1;
  while (g.t < 243) { g.hero.hp = g.hero.maxHp; g.weapons = {}; if (g.choice) { C.choose(g, 0); g.weapons = {}; } if (g.chestOpen) C.closeChest(g); C.step(g, DT, { x: 0, y: 0 }); g.events.length = 0; }
  const mold = g.enemies.find(e => e.type === 'mold');
  assert.ok(mold, '小王要在場'); assert.strictEqual(g.boss.type, 'captain', '血條要顯示中王');
  mold.hp = 1; C._h.damage(g, mold, 99); assert.strictEqual(g.boss.type, 'captain', '打倒小王後中王血條還在');
  console.log('  兩隻王同時在場：血條正確');
}

// 效能：塞 420 隻細菌，量一步邏輯
const g = C.createGame({ seed: 9 });
for (const id of ['bubble', 'fever', 'syringe', 'macro', 'zap']) g.weapons[id] = { lv: 5, cd: 0, evo: false };
g.t = 200;
for (let i = 0; i < 420; i++) { const a = i * 2.4, d = 60 + (i % 40) * 12; g.enemies.push({ id: 1e6 + i, type: 'cocci', sprite: 'germ_cocci', tier: 'minion', x: Math.cos(a) * d, y: Math.sin(a) * d, hp: 1e9, maxHp: 1e9, spd: 70, r: 13, sc: 1, dmg: 0, kx: 0, ky: 0, hitT: 0, t: 0, dashT: 0, dashing: 0, bubT: 0 }); }
const t0 = process.hrtime.bigint();
for (let i = 0; i < 120; i++) { C.step(g, DT, { x: 1, y: 0 }); g.events.length = 0; }
const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 120;
console.log(`  效能：${g.enemies.length} 隻＋全武器滿級，一步邏輯 ${ms.toFixed(2)} ms`);
assert.ok(ms < 4, '一步邏輯要在 4ms 內');
console.log(`white-cell：機器人 ${wins}/3 局打倒病毒王，升級與進化節奏、效能都過 ✓`);
