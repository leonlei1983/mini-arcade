// 玩具砲台大進擊瀏覽器實測：手機尺寸，真的用指標按住拖曳（追最划算的門）打第 1、第 8 關，鬆手停火、紅兵攻到砲台會輸、存檔、fps
// 用法：OUT=/tmp/x/ node tools/play-toy-cannon.js（W=768 H=1024 測平板）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'toy-cannon', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(3000); await page.screenshot({ path: OUT + 'tc-01-title.png' });
  // 用真的指標：按住，每 80ms 把手指移到機器人算出的位置
  async function playWithFinger(maxSec, shots) {
    const y = H * 0.75;
    let p = await page.evaluate(() => window.__toy.renderer.toScreen(window.__toy.game.cannon.x, 0).x);
    await page.mouse.move(p, y); await page.mouse.down();
    const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < maxSec * 1000) {
      const st = await page.evaluate(() => { const g = window.__toy.game; if (!g || g.result) return null; const s = window.Toy.createLevel(g.def); Object.assign(s, { t: g.t, gates: g.gates, cannon: { ...g.cannon } }); window.Toy.bot(s); return window.__toy.renderer.toScreen(s.cannon.tx, 0).x; });
      if (st == null) break;
      await page.mouse.move(st, y, { steps: 2 }); await page.waitForTimeout(80);
      if (shots && shots[k] && Date.now() - t0 > shots[k][0] * 1000) { await page.screenshot({ path: OUT + shots[k][1] }); k++; }
    }
    await page.mouse.up();
  }
  await page.tap('#btnPlay'); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'tc-02-l1.png' });
  await playWithFinger(20, [[1.5, 'tc-03-l1-firing.png']]);
  await page.waitForTimeout(800); await page.screenshot({ path: OUT + 'tc-04-collapse.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 8000 }); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'tc-05-win.png' });
  console.log('L1', JSON.stringify(await page.evaluate(() => ({ res: window.__toy.game.result, stars: window.__toy.game.stars, unlocked: window.__toy.store.data.unlocked }))));
  // 第 8 關（三層門、紅兵）
  await page.evaluate(() => window.__toy.startLevel(7)); await page.waitForTimeout(300);
  await playWithFinger(30, [[3, 'tc-06-l8-crowd.png'], [7, 'tc-07-l8-late.png']]);
  await page.waitForSelector('#result:not(.hidden)', { timeout: 8000 }).catch(() => {});
  console.log('L8', JSON.stringify(await page.evaluate(() => ({ res: window.__toy.game.result, stars: window.__toy.game.stars, hp: window.__toy.game.hp, t: +window.__toy.game.t.toFixed(1) }))));
  // 第 10 關不開火：紅兵走到砲台 → 輸
  await page.evaluate(() => window.__toy.startLevel(9)); await page.waitForTimeout(9000); await page.screenshot({ path: OUT + 'tc-08-l10-idle.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 30000 }); await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'tc-09-lose.png' });
  console.log('L10 idle', JSON.stringify(await page.evaluate(() => ({ res: window.__toy.game.result, reason: window.__toy.game.reason }))));
  // 第 12 關人最多時的 fps
  await page.evaluate(() => window.__toy.startLevel(11)); await page.mouse.move(W / 2, H * 0.75); await page.mouse.down();
  await page.waitForTimeout(4000);
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { if (++n < 90) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); })(); }));
  await page.screenshot({ path: OUT + 'tc-10-l12.png' });
  console.log('fps(headless) L12', fps, 'blue', await page.evaluate(() => window.__toy.game.blue.length));
  await page.mouse.up();
  await page.reload(); await page.waitForSelector('#title:not(.hidden)');
  console.log('after reload', JSON.stringify(await page.evaluate(() => ({ unlocked: window.__toy.store.data.unlocked, stars: window.__toy.store.data.stars }))));
  console.log('console errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
  if (errs.length) process.exit(1);
})();
