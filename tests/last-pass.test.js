// 一夫當關：純邏輯測試（node tests/last-pass.test.js）：會取捨才會贏、只站一邊必輸、隨機種子都一樣、數量不爆
const assert = require('assert'), P = require('../last-pass/js/sim.js'); require('../last-pass/js/themes.js');
const run = (seed, plan, dt) => { const g = P.create(seed); let maxShots = 0; while (!g.result && g.t < 240) { P.bot(g, plan); P.step(g, dt || 1 / 60); maxShots = Math.max(maxShots, g.shots.length); g.events.length = 0; assert.ok(g.units.length <= P.C.MAXUNIT && g.foes.length <= P.C.MAXFOE, '人數超過上限'); } return { g, maxShots }; };
const wins = [];
for (let s = 1; s <= 12; s++) { const { g, maxShots } = run(s * 101, 'smart'); assert.strictEqual(g.result, 'win', `種子 ${s} 會取捨的機器人要贏`); assert.ok(g.t > 60 && g.t < 130, `一局 ${g.t.toFixed(0)} 秒，要在 60～130 秒`); assert.ok(maxShots <= 420, `子彈 ${maxShots} 超過畫面上限 420`); wins.push(g.t); }
for (const plan of ['left', 'mid', 'right', 'idle']) for (let s = 1; s <= 4; s++) assert.strictEqual(run(s * 101, plan).g.result, 'lose', `${plan} 不可以贏`);
const a = run(7, 'smart').g, b = run(7, 'smart').g; assert.ok(a.t === b.t && a.kills === b.kills, '同一個種子要一樣');
for (const [k, t] of Object.entries(root().THEMES)) for (const f of ['name', 'foeName', 'bossName', 'intro', 'unit', 'foe', 'boss', 'low', 'machine', 'flag', 'win', 'lose', 'cage', 'gate', 'shot', 'snd']) assert.ok(t[f], `陣營 ${k} 少了 ${f}`);
function root() { return globalThis.Pass; }
console.log(`last-pass：會取捨 12/12 贏（${Math.min(...wins).toFixed(0)}～${Math.max(...wins).toFixed(0)} 秒），只站一邊全輸，三個陣營設定齊全 ✓`);
