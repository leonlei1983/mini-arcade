// 黑貓保衛戰瀏覽器實測：手機尺寸 390x844、觸控。用真的滑鼠拖曳畫出第 1 關解法，等過關，檢查存檔、主控台錯誤；再畫一關岩漿關截圖。
// 用法：OUT=/tmp/shots node tools/play-cat-guard.js [網址，預設本機 file://]
// 需要 Playwright（預設借用 shadowCraft 已安裝的，可用 PLAYWRIGHT=路徑 指定）。
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const OUT = (process.env.OUT || require('os').tmpdir()) + '/';
const URL = process.argv[2] || 'file:///Users/leon.lei/workspace/mini-arcade/cat-guard/index.html';
const W = +(process.env.W || 390), H = +(process.env.H || 844);

async function drawSolution(page, level) {
  const m = await page.evaluate(lv => {
    const c = document.getElementById('view').getBoundingClientRect();
    const k = Math.min(c.width / 400, c.height / 700);
    return { x: c.left + (c.width - 400 * k) / 2, y: c.top + (c.height - 700 * k) / 2, k, pts: window.Guard.LEVELS[lv - 1].solution };
  }, level);
  const P = ([x, y]) => [m.x + x * m.k, m.y + y * m.k];
  const [x0, y0] = P(m.pts[0]);
  await page.mouse.move(x0, y0); await page.mouse.down();
  for (const p of m.pts.slice(1)) { const [x, y] = P(p); await page.mouse.move(x, y, { steps: 3 }); }
  await page.mouse.up();
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await page.goto(URL);
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + '1-title.png' });
  const artOk = await page.evaluate(() => { const a = window.__cat.art; return [...a.cat.idle, ...a.cat.scared, ...a.cat.happy, ...a.cat.hurt, ...a.bee, a.hive].every(c => c.width > 0 && c.height > 0); });
  console.log('art baked', artOk);

  await page.tap('#btnStart');
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + '2-draw.png' });
  await drawSolution(page, 1);
  const phase1 = await page.evaluate(() => ({ phase: window.__cat.game.phase, lines: window.__cat.game.lines.length, ink: Math.round(window.__cat.game.inkUsed) }));
  console.log('after draw', JSON.stringify(phase1));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: OUT + '3-bees.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + '4-result.png' });
  const res = await page.evaluate(() => ({ title: document.getElementById('resTitle').textContent, unlocked: window.__cat.store.data.unlocked, stars: window.__cat.store.data.stars }));
  console.log('result', JSON.stringify(res));

  // 重新載入，存檔要還在
  await page.reload();
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  const saved = await page.evaluate(() => window.__cat.store.data.unlocked);
  console.log('unlocked after reload', saved);

  // 岩漿關：畫解法、截兩秒後的畫面（大廳封面用）
  const LV = +(process.env.LV || 9);
  await page.evaluate(lv => window.__cat.start(lv), LV);
  await page.waitForTimeout(300);
  await drawSolution(page, LV);
  await page.waitForTimeout(+(process.env.WAIT || 2200));
  await page.screenshot({ path: OUT + '5-level' + LV + '.png' });
  if (process.env.COVER) await page.screenshot({ path: process.env.COVER, type: 'jpeg', quality: 82, clip: { x: 0, y: H * 0.22, width: W, height: W * 0.75 } });
  const lvRes = await page.evaluate(() => window.__cat.game.phase);
  console.log('level', LV, 'phase after', lvRes);

  // 失敗流程：第 1 關只畫一小段
  await page.evaluate(() => window.__cat.start(1));
  await page.waitForTimeout(300);
  const box = await page.locator('#view').boundingBox();
  await page.mouse.move(box.x + 30, box.y + 160); await page.mouse.down(); await page.mouse.move(box.x + 80, box.y + 160, { steps: 5 }); await page.mouse.up();
  await page.waitForSelector('#result:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + '6-fail.png' });
  console.log('fail title', await page.textContent('#resTitle'));
  await page.tap('#btnShowHint');
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '7-hint.png' });

  console.log('console errors', errs.length ? errs : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
