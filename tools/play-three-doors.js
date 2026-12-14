// 古宅三扇門瀏覽器實測：手機尺寸開遊戲，真的點門：第 1 關選對、第 1 關選錯（火）、第 7 關連過兩道門、第 9 關熄燈門牌、第 10 關限時到、每種門後的下場截圖、存檔、fps
// 用法：OUT=/tmp/x/ node tools/play-three-doors.js（W=768 H=1024 測平板）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'three-doors', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(2800); await page.screenshot({ path: OUT + 'td-01-title.png' });
  const ready = () => page.waitForFunction(() => window.__doors.renderer.phase === 'choose', null, { timeout: 8000 });
  async function tapDoor(i) { await ready(); const p = await page.evaluate(i => window.__doors.renderer.doorScreen(i), i); await page.touchscreen.tap(p.x, p.y); }
  const safeIdx = () => page.evaluate(() => { const g = window.__doors.game; return g.stages[g.stage].doors.findIndex(d => window.Doors.SAFE[d.k]); });
  const idxOf = k => page.evaluate(k => { const g = window.__doors.game; return g.stages[g.stage].doors.findIndex(d => d.k === k); }, k);
  const shotAfter = async (name, ms) => { await page.waitForTimeout(ms); await page.screenshot({ path: OUT + name }); };
  const result = () => page.evaluate(() => ({ res: window.__doors.game.result, reason: window.__doors.game.reason, stars: window.__doors.game.stars, t: +window.__doors.game.t.toFixed(1) }));

  // 第 1 關：選對（金光）
  await page.tap('#btnPlay'); await ready(); await page.screenshot({ path: OUT + 'td-02-l1.png' });
  await tapDoor(await safeIdx()); await shotAfter('td-03-gold.png', 900);
  await page.waitForSelector('#result:not(.hidden)'); await shotAfter('td-04-win.png', 400);
  console.log('L1 win', JSON.stringify(await result()), 'unlocked', await page.evaluate(() => window.__doors.store.data.unlocked));
  // 每種危險門：從有那種門的關卡挑
  const hazards = [['fire', 0], ['water', 1], ['monster', 3], ['pit', 7]];
  for (const [k, lv] of hazards) {
    await page.evaluate(lv => window.__doors.startLevel(lv, true), lv);
    await tapDoor(await idxOf(k)); await shotAfter(`td-05-${k}.png`, 1100);
    await page.waitForSelector('#result:not(.hidden)'); console.log(k, JSON.stringify(await result()));
  }
  await shotAfter('td-06-lose.png', 300);
  // 第 6 關：打呼的怪物是安全的
  await page.evaluate(() => window.__doors.startLevel(5, true)); await ready(); await page.screenshot({ path: OUT + 'td-07-l6.png' });
  await tapDoor(await safeIdx()); await shotAfter('td-08-sleep.png', 900);
  await page.waitForSelector('#result:not(.hidden)'); console.log('L6', JSON.stringify(await result()));
  // 第 7 關：兩道門（第二道是空走廊）
  await page.evaluate(() => window.__doors.startLevel(6, true));
  await tapDoor(await safeIdx()); await shotAfter('td-09-l7a.png', 1500);
  await ready(); await page.screenshot({ path: OUT + 'td-10-l7b.png' });
  await tapDoor(await safeIdx()); await shotAfter('td-11-empty.png', 800);
  await page.waitForSelector('#result:not(.hidden)'); console.log('L7', JSON.stringify(await result()));
  // 第 9 關：熄燈門牌
  await page.evaluate(() => window.__doors.startLevel(8, true)); await ready(); await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'td-12-l9-signs.png' });
  await tapDoor(await safeIdx()); await page.waitForSelector('#result:not(.hidden)'); console.log('L9', JSON.stringify(await result()));
  // 第 10 關：限時到
  await page.evaluate(() => window.__doors.startLevel(9, true)); await ready(); await page.waitForTimeout(3600); await page.screenshot({ path: OUT + 'td-13-l10-timer.png' });
  await page.waitForTimeout(1800); await page.screenshot({ path: OUT + 'td-14-timeout.png' });
  await page.waitForSelector('#result:not(.hidden)'); console.log('L10 timeout', JSON.stringify(await result()));
  // 第 13 關四扇門版面、第 19 關四塊門牌
  await page.evaluate(() => window.__doors.startLevel(12, true)); await ready(); await page.screenshot({ path: OUT + 'td-15-l13.png' });
  await page.evaluate(() => window.__doors.startLevel(18, true)); await ready(); await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'td-16-l19.png' });
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { if (++n < 90) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); })(); }));
  console.log('fps(headless)', fps);
  await page.reload(); await page.waitForSelector('#title:not(.hidden)');
  console.log('after reload', JSON.stringify(await page.evaluate(() => ({ unlocked: window.__doors.store.data.unlocked, stars: window.__doors.store.data.stars }))));
  console.log('console errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
  if (errs.length) process.exit(1);
})();
