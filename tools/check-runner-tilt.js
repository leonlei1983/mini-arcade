// 公路小隊：傾斜操控＋存檔 v1→v2 升級的瀏覽器檢查（手機尺寸、觸控）
// 用法：node tools/check-runner-tilt.js [網址]；需要 Playwright（PLAYWRIGHT=路徑，預設借用 shadowCraft 的）
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const URL = process.argv[2] || 'file:///Users/leon.lei/workspace/mini-arcade/runner/index.html';
const assert = require('assert');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  // 等於使用者在系統跳窗按「允許」
  await ctx.grantPermissions(['accelerometer', 'gyroscope', 'magnetometer']).catch(() => {});
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  // 先放一份 v1 舊存檔
  await page.goto(URL);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('mini-arcade.runner.save', JSON.stringify({ v: 1, rev: 5, createdAt: Date.now(), lastVisit: Date.now(), lastBackupRev: 5, lastBackupAt: Date.now(),
      data: { unlocked: 4, coins: 321, stars: { 1: 3, 2: 2, 3: 1 }, up: { squad: 2, power: 1 }, muted: true, plays: 9, cleared: false } }));
  });
  await page.reload();
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  const up = await page.evaluate(() => ({ cur: JSON.parse(localStorage.getItem('mini-arcade.runner.save')), bak: JSON.parse(localStorage.getItem('mini-arcade.runner.backup.v1')) }));
  assert.strictEqual(up.cur.v, 2, '沒有升到 v2');
  assert.strictEqual(up.cur.data.coins, 321); assert.strictEqual(up.cur.data.unlocked, 4); assert.strictEqual(up.cur.data.up.squad, 2);
  assert.strictEqual(up.cur.data.control, 'drag');
  assert.ok(up.bak && up.bak.v === 1 && up.bak.data.coins === 321, '舊存檔沒有備份');
  console.log('✓ 存檔 v1→v2：資料保留、舊檔備份在 backup.v1、control=drag');
  // 切到傾斜
  assert.ok(await page.isVisible('#btnControl'), '觸控裝置應該看得到操控切換鈕');
  await page.tap('#btnControl');
  await page.waitForTimeout(200);
  assert.ok((await page.textContent('#btnControl')).includes('傾斜'));
  await page.tap('#btnStart');
  // 用 Chrome 的感測器覆寫（https 下瀏覽器會送真的感測值，自己 dispatch 的假事件會被蓋掉）
  const cdp = await ctx.newCDPSession(page);
  const fire = g => cdp.send('DeviceOrientation.setDeviceOrientationOverride', { alpha: 0, beta: 40, gamma: g });
  await fire(5); await page.waitForTimeout(400);           // 開始的角度（5 度）當正中間
  for (let i = 0; i < 10; i++) { await fire(5 + 25); await page.waitForTimeout(60); }
  const right = await page.evaluate(() => window.__runner.state.squad.x);
  for (let i = 0; i < 14; i++) { await fire(5 - 25); await page.waitForTimeout(60); }
  const left = await page.evaluate(() => window.__runner.state.squad.x);
  console.log(`  往右傾 → x=${right.toFixed(2)}，往左傾 → x=${left.toFixed(2)}`);
  assert.ok(right > 2, '往右傾小隊沒往右'); assert.ok(left < -2, '往左傾小隊沒往左');
  const hint = await page.textContent('#hint');
  assert.ok(hint.includes('傾斜'));
  console.log('✓ 傾斜操控：以開始角度為中間，左右傾斜會移動小隊');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mini-arcade.runner.save')).data.control);
  assert.strictEqual(saved, 'tilt');
  console.log('✓ 操控方式有存起來');
  assert.deepStrictEqual(errs, [], '主控台有錯誤：' + errs.join('; '));
  console.log('✓ 主控台沒有錯誤');
  await browser.close();
})().catch(e => { console.error('✗', e.message); process.exit(1); });
