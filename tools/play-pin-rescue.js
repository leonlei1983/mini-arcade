// 拔插銷救援瀏覽器實測：手機尺寸開遊戲、真的點插銷玩第 1 關到過關、看第 3 關水碰岩漿、失敗畫面、存檔。
// 用法：OUT=/tmp/x/ node tools/play-pin-rescue.js
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'pin-rescue', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(1500); await page.screenshot({ path: OUT + 'pr-1-title.png' });
  await page.tap('#btnLevels'); await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'pr-2-levels.png' });
  await page.tap('.lv[data-i="0"]'); await page.waitForTimeout(500);
  // 找插銷在螢幕上的位置：掃格子問 renderer.hitPin，真的用手指點
  async function tapPin(id) {
    const pt = await page.evaluate(id => { const r = window.__pin.renderer; for (let y = 60; y < 840; y += 6) for (let x = 4; x < 390; x += 6) if (r.hitPin(x, y) === id) return [x, y]; return null; }, id);
    if (!pt) throw new Error('找不到插銷 ' + id);
    await page.touchscreen.tap(pt[0], pt[1]);
  }
  const ids1 = await page.evaluate(() => window.__pin.game.pins.map(p => p.id));
  await page.screenshot({ path: OUT + 'pr-3-l1.png' });
  await tapPin(ids1[0]);
  await page.waitForSelector('#result:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(600); await page.screenshot({ path: OUT + 'pr-4-win.png' });
  const after1 = await page.evaluate(() => ({ res: window.__pin.game.result, stars: window.__pin.store.data.stars, unlocked: window.__pin.store.data.unlocked }));
  console.log('level1', JSON.stringify(after1));
  // 第 3 關（岩漿與水）：用測試找到的正解順序拔，中途截圖
  await page.evaluate(() => window.__pin.startLevel(2)); await page.waitForTimeout(400);
  const pins3 = await page.evaluate(() => window.__pin.game.pins.map(p => p.id));
  console.log('level3 pins', pins3.join(','));
  await page.screenshot({ path: OUT + 'pr-5-l3.png' });
  await tapPin(pins3[pins3.length - 1]); await page.waitForTimeout(700); await page.screenshot({ path: OUT + 'pr-6-l3b.png' });
  for (const id of pins3.slice(0, -1)) { await tapPin(id).catch(() => {}); await page.waitForTimeout(500); }
  await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'pr-7-l3c.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'pr-8-res3.png' });
  console.log('level3', JSON.stringify(await page.evaluate(() => ({ res: window.__pin.game && window.__pin.game.result, reason: window.__pin.game && window.__pin.game.reason }))));
  // fps
  await page.evaluate(() => window.__pin.startLevel(19)); await page.waitForTimeout(300);
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { if (++n < 90) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); })(); }));
  await page.screenshot({ path: OUT + 'pr-9-l20.png' });
  console.log('fps(headless)', fps, 'balls', await page.evaluate(() => window.__pin.game.balls.length));
  console.log('console errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
  if (errs.length) process.exit(1);
})();
