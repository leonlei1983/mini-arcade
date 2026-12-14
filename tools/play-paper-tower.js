// 紙塔大胃王瀏覽器實測：手機尺寸開遊戲，真的用指標拖主角玩第 1 關、第 4 關照最佳順序三星、拖到大敵人會輸、存檔、fps
// 用法：OUT=/tmp/x/ node tools/play-paper-tower.js
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'paper-tower', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: OUT + 'pt-1-title.png' });
  await page.tap('#btnLevels'); await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'pt-2-levels.png' });
  await page.tap('.lv[data-i="0"]'); await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'pt-3-l1.png' });

  // 拖主角到第 id 間房；shot 給檔名就在放手前截圖
  async function drag(id, shot) {
    await page.waitForFunction(() => !window.__tower.renderer.busy());
    const from = await page.evaluate(() => window.__tower.renderer.heroScreen());
    const to = await page.evaluate(id => window.__tower.renderer.roomCenter(id), id);
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    for (let k = 1; k <= 10; k++) { await page.mouse.move(from.x + (to.x - from.x) * k / 10, from.y + (to.y - from.y) * k / 10); await page.waitForTimeout(16); }
    await page.waitForTimeout(200);
    if (shot) await page.screenshot({ path: OUT + shot });
    await page.mouse.up();
    await page.waitForTimeout(150);
  }
  const play = async (path, shots) => { for (let i = 0; i < path.length; i++) await drag(path[i], shots && shots[i]); };

  // 第 1 關：照解題器的順序
  const p1 = await page.evaluate(() => window.Tower.solve(window.Tower.LEVELS[0]).path);
  await play(p1, ['pt-4-drag.png']);
  await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'pt-5-l1-eaten.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 8000 });
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'pt-6-win.png' });
  console.log('level1', JSON.stringify(await page.evaluate(() => ({ res: window.__tower.game.result, power: window.__tower.game.power, stars: window.__tower.store.data.stars, unlocked: window.__tower.store.data.unlocked }))));

  // 第 4 關：先拖到吃不下的 20（截紅框、輸）
  await page.evaluate(() => window.__tower.startLevel(3)); await page.waitForTimeout(500);
  const big = await page.evaluate(() => window.__tower.game.rooms.findIndex(r => r.k === 'e' && r.n === 20));
  await drag(big, 'pt-7-hover-bad.png');
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'pt-8-lose-anim.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 8000 });
  await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'pt-9-lose.png' });
  console.log('level4 lose', JSON.stringify(await page.evaluate(() => ({ res: window.__tower.game.result, reason: window.__tower.game.reason }))));
  // 再玩：最佳順序三星
  await page.tap('#btnAgain'); await page.waitForTimeout(500);
  const p4 = await page.evaluate(() => window.Tower.solve(window.Tower.LEVELS[3]).path);
  await play(p4, [null, 'pt-10-hover-potion.png']);
  await page.waitForSelector('#result:not(.hidden)', { timeout: 8000 });
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'pt-11-win4.png' });
  console.log('level4 win', JSON.stringify(await page.evaluate(() => ({ res: window.__tower.game.result, power: window.__tower.game.power, stars: window.__tower.game.stars }))));

  // 最後一關：版面與 fps
  await page.evaluate(() => window.__tower.startLevel(14)); await page.waitForTimeout(400);
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { if (++n < 90) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); })(); }));
  await page.screenshot({ path: OUT + 'pt-12-l15.png' });
  console.log('fps(headless)', fps);
  // 重新整理後存檔還在
  await page.reload(); await page.waitForSelector('#title:not(.hidden)');
  console.log('after reload', JSON.stringify(await page.evaluate(() => ({ unlocked: window.__tower.store.data.unlocked, stars: window.__tower.store.data.stars }))));
  console.log('console errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
  if (errs.length) process.exit(1);
})();
