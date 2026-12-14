// 叭叭停車場瀏覽器實測：手機尺寸，用真的點擊（點車子所在的格子）過第 1 關三星、第 8 關故意撞一次與叫醒睡車、存檔、fps
// 用法：OUT=/tmp/x/ node tools/play-honk-parking.js（W=768 H=1024 測平板）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'honk-parking', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: OUT + 'hp-01-title.png' });
  // 用真的點擊：找車子的某一格中心點下去
  const where = id => page.evaluate(i => { const c = window.__park.game.cars[i], [x, y] = window.Park.cells(c)[0]; return window.__park.renderer.cellCenter(x, y); }, id);
  async function tapId(id) { const p = await where(id); await page.mouse.click(p.x, p.y); }
  const smart = () => page.evaluate(() => window.Park.bot(window.__park.game, 'smart'));
  const blocked = () => page.evaluate(() => { const g = window.__park.game; const c = g.cars.find(c => !c.out && !c.sleepy && window.Park.blocker(g, c).who !== null); return c ? c.id : null; });
  await page.tap('#btnPlay'); await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'hp-02-l1.png' });
  while (await page.evaluate(() => !window.__park.game.result)) { await tapId(await smart()); await page.waitForTimeout(250); }
  await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'hp-03-l1-clear.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 5000 }); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'hp-04-win.png' });
  console.log('L1', JSON.stringify(await page.evaluate(() => ({ stars: window.__park.game.stars, bumps: window.__park.game.bumps, unlocked: window.__park.store.data.unlocked }))));
  // 第 8 關：先截全景、故意撞一次、叫醒睡車、再照順序清完
  await page.evaluate(() => window.__park.startLevel(7)); await page.waitForTimeout(600); await page.screenshot({ path: OUT + 'hp-05-l8.png' });
  const bid = await blocked(); await tapId(bid); await page.waitForTimeout(250); await page.screenshot({ path: OUT + 'hp-06-bump.png' });
  await page.waitForTimeout(900);
  const sl = await page.evaluate(() => { const c = window.__park.game.cars.find(c => c.sleepy); return c ? c.id : null; });
  let k = 0;
  while (await page.evaluate(() => !window.__park.game.result) && k++ < 80) {
    await tapId(await smart()); await page.waitForTimeout(160);
    if (k === 4) await page.screenshot({ path: OUT + 'hp-07-exiting.png' });
  }
  await page.waitForSelector('#result:not(.hidden)', { timeout: 5000 }); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'hp-08-win8.png' });
  console.log('L8', JSON.stringify(await page.evaluate(() => ({ stars: window.__park.game.stars, bumps: window.__park.game.bumps, taps: window.__park.game.taps }))), 'sleepy', sl);
  // 第 15 關：等 8 秒不點，看提示，量 fps
  await page.evaluate(() => window.__park.startLevel(14)); await page.waitForTimeout(8000); await page.screenshot({ path: OUT + 'hp-09-l15-hint.png' });
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { if (++n < 90) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); })(); }));
  console.log('fps(headless) L15', fps);
  await page.reload(); await page.waitForSelector('#title:not(.hidden)');
  console.log('after reload', JSON.stringify(await page.evaluate(() => ({ unlocked: window.__park.store.data.unlocked, stars: window.__park.store.data.stars }))));
  console.log('console errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
  if (errs.length) process.exit(1);
})();
