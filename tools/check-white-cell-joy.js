// 白血球出動：搖桿不會卡住。node tools/check-white-cell-joy.js（不對就 exit 1）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const assert = require('assert'), path = require('path');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await c.newPage(), err = [];
  p.on('pageerror', e => err.push('' + e));
  await p.goto('file://' + path.join(__dirname, '../white-cell/index.html')); await p.waitForSelector('#title:not(.hidden)'); await p.tap('#btnStart');
  const t = await c.newCDPSession(p), T = (type, x) => t.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: 500, id: 1 }] });
  const X = () => p.evaluate(() => __cell.game.hero.x), wait = ms => p.waitForTimeout(ms);
  await p.evaluate(() => { const g = __cell.game; g.xpNext = 1e9; g.hero.hp = g.hero.maxHp = 1e9; });
  await T('touchStart', 200); await T('touchMove', 260); await wait(300); let a = await X(); assert(a > 20, '拖右要往右');
  await p.evaluate(() => { __cell.game.pendingLv = 1; }); await wait(150); await p.evaluate(() => __cell.pickCard(0)); a = await X(); await wait(400); assert(await X() > a + 30, '選完卡手指沒離開，要繼續走');
  await p.evaluate(() => document.getElementById('btnPause').click()); await p.evaluate(() => document.getElementById('btnResume').click()); a = await X(); await wait(400); assert(Math.abs(await X() - a) < 2, '暫停回來不能自己跑');
  await T('touchEnd'); await T('touchStart', 200); await T('touchMove', 260); await wait(100);
  await p.evaluate(() => { for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(n, e => e.stopImmediatePropagation(), true); });   // 模擬系統吃掉放開事件
  await T('touchEnd'); await T('touchStart', 200); await T('touchMove', 140); a = await X(); await wait(400); assert(await X() < a - 30, '上次沒收到放開，再按也要能控制');
  assert.deepStrictEqual(err, []); console.log('搖桿 4 種情況都正常 ✓'); await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
