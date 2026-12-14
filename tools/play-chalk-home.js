// 粉筆放學路瀏覽器實測：手機尺寸，用真的手指拖曳畫線。第 1 關一次過三星；第 4 關先畫直線相撞、再只重畫一條過關（兩星）；
// 第 6 關畫直線被車撞；第 12 關照解答過關；畫到別人家不收；存檔、fps
// 用法：OUT=/tmp/x/ node tools/play-chalk-home.js（W=768 H=1024 測平板）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'chalk-home', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(2500); await page.screenshot({ path: OUT + 'ch-01-title.png' });
  const scr = (x, y) => page.evaluate(([x, y]) => window.__route.renderer.toScreen(x, y), [x, y]);
  // 用手指沿著世界座標的點拖過去（每段切小步，手會稍微抖）
  async function drag(pts, shot) {
    let p = await scr(pts[0][0], pts[0][1]); await page.mouse.move(p.x, p.y); await page.mouse.down();
    for (let j = 1; j < pts.length; j++) { p = await scr(pts[j][0] + (j % 2 ? 2 : -2), pts[j][1]); await page.mouse.move(p.x, p.y, { steps: 8 }); }
    if (shot) await page.screenshot({ path: OUT + shot });
    await page.mouse.up();
  }
  const kidPath = (lv, i, sol) => page.evaluate(([lv, i, sol]) => { const d = window.Route.LEVELS[lv], k = d.kids[i]; return [[k.x, k.y], ...(sol ? d.sol[i] : []), [k.dx, k.dy]]; }, [lv, i, sol]);
  const waitResult = async ms => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await page.evaluate(() => window.__route.game && window.__route.game.result); if (r) return r; await page.waitForTimeout(100); } return null; };
  // 第 1 關
  await page.tap('#btnPlay'); await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'ch-02-l1.png' });
  await drag(await kidPath(0, 0, true), 'ch-03-drawing.png');
  await page.waitForTimeout(1500); await page.screenshot({ path: OUT + 'ch-04-walk.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 10000 }); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'ch-05-win.png' });
  console.log('L1', JSON.stringify(await page.evaluate(() => ({ stars: window.__route.store.data.stars[0], tries: window.__route.tries }))));
  // 第 4 關：先畫到別人家（不收），再兩條直線相撞，再只重畫藍色那條
  await page.evaluate(() => window.__route.startLevel(3)); await page.waitForTimeout(400);
  await drag([[80, 550], [80, 150]]);
  console.log('wrong door accepted?', await page.evaluate(() => !!window.__route.game.kids[0].path), 'hint:', await page.evaluate(() => document.getElementById('hint').textContent));
  await drag(await kidPath(3, 0, false)); await drag(await kidPath(3, 1, false));
  await page.waitForTimeout(2350); await page.screenshot({ path: OUT + 'ch-06-bump.png' });
  console.log('L4 first', await waitResult(6000));
  await page.waitForTimeout(1900);
  console.log('back to draw', await page.evaluate(() => window.__route.game.phase), 'paths kept', await page.evaluate(() => window.__route.game.kids.every(k => k.path)));
  await drag(await kidPath(3, 1, true));
  console.log('L4 second', await waitResult(9000));
  await page.waitForSelector('#result:not(.hidden)', { timeout: 6000 }); await page.waitForTimeout(300);
  console.log('L4 stars', await page.evaluate(() => window.__route.store.data.stars[3]));
  // 第 6 關直線：被車撞
  await page.evaluate(() => window.__route.startLevel(5)); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'ch-07-l6.png' });
  await drag(await kidPath(5, 0, false));
  console.log('L6 straight', await waitResult(8000)); await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'ch-08-car.png' });
  // 第 12 關照解答
  await page.evaluate(() => window.__route.startLevel(11)); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'ch-09-l12.png' });
  for (let i = 0; i < 3; i++) await drag(await kidPath(11, i, true));
  await page.waitForTimeout(2600); await page.screenshot({ path: OUT + 'ch-10-l12-walk.png' });
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { if (++n < 60) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); })(); }));
  console.log('L12', await waitResult(9000), 'fps(headless)', fps);
  await page.waitForTimeout(2000);
  await page.reload(); await page.waitForSelector('#title:not(.hidden)');
  console.log('after reload', JSON.stringify(await page.evaluate(() => ({ unlocked: window.__route.store.data.unlocked, stars: window.__route.store.data.stars }))));
  console.log('console errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
  if (errs.length) process.exit(1);
})();
