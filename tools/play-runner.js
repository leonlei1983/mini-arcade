// 公路小隊瀏覽器實測：手機尺寸 390x844、觸控，自動玩完第 1 關，檢查角色圖、存檔、主控台錯誤。
// 用法：OUT=/tmp/shots node tools/play-runner.js [網址，預設本機 file://]
// 需要 Playwright（預設借用 shadowCraft 已安裝的，可用 PLAYWRIGHT=路徑 指定）。會清掉的只有這個瀏覽器自己的暫存設定檔。
const { chromium, devices } = require(process.env.PLAYWRIGHT || '/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const OUT = (process.env.OUT || require('os').tmpdir()) + '/';
const URL = process.argv[2] || 'file:///Users/leon.lei/workspace/mini-arcade/runner/index.html';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await page.goto(URL);
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + '1-title.png' });
  // 檢查所有角色圖都有烘好
  const artInfo = await page.evaluate(() => {
    const a = window.__runner.art, bad = [];
    for (const k of ['allyRun', 'allyShoot', 'allyFront', 'enemy', 'bossIdle', 'bossSlam']) for (const f of a[k].frames) if (!f.width || !f.height) bad.push(k);
    return { bad, counts: Object.fromEntries(['allyRun', 'allyShoot', 'allyFront', 'enemy', 'bossIdle', 'bossSlam'].map(k => [k, a[k].frames.length])) };
  });
  console.log('art', JSON.stringify(artInfo));
  await page.tap('#btnStart');
  await page.waitForTimeout(400);
  // 真的用手指拖曳一次
  const box = await page.locator('#view').boundingBox();
  await page.mouse.move(box.x + 195, box.y + 600); await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 600, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(500);
  const afterDrag = await page.evaluate(() => window.__runner.state.squad.x);
  console.log('squad x after drag left', afterDrag.toFixed(2));
  // 自動駕駛（跟 node 測試的聰明玩家一樣）
  await page.evaluate(() => {
    const gateResult = (n, g) => g.kind === 'add' ? n + g.val : g.kind === 'mul' ? n * g.val : Math.floor(n / g.val);
    setInterval(() => {
      const s = window.__runner.state; if (!s) return; const q = s.squad; let tx = q.x;
      if (s.phase === 'boss') { const f = s.enemies.filter(e => e.alive && e.mode === 'charge').sort((a, b) => a.z - b.z)[0]; tx = f ? f.x : s.boss.x; }
      else {
        const gates = s.gates.filter(g => !g.used && g.z > q.z && g.z - q.z < 45);
        if (gates.length) { const z = Math.min(...gates.map(g => g.z)); const pair = gates.filter(g => g.z === z).sort((a, b) => gateResult(q.n, b) - gateResult(q.n, a)); tx = (pair[0].x0 + pair[0].x1) / 2; }
        else { const p = s.pickups.find(p => p.alive && p.z > q.z); const c = s.crates.filter(c => c.alive && c.z > q.z && c.z - q.z < 30).sort((a, b) => a.z - b.z)[0]; if (p) tx = p.x; else if (c) tx = c.x; }
      }
      window.__runner.setTarget(tx);
    }, 50);
  });
  const shots = [3, 9, 18, 30];
  let t = 0;
  for (const at of shots) { await page.waitForTimeout((at - t) * 1000); t = at; await page.screenshot({ path: OUT + `2-play-${at}s.png` }); }
  // 等到終點
  await page.waitForFunction(() => window.__runner.state && window.__runner.state.phase !== 'run', null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: OUT + '3-boss.png' });
  await page.waitForSelector('#result:not(.hidden)', { timeout: 90000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + '4-result.png' });
  const res = await page.evaluate(() => ({ phase: window.__runner.state.phase, n: window.__runner.state.squad.n, save: JSON.parse(localStorage.getItem('mini-arcade.runner.save')) }));
  console.log('result', JSON.stringify({ phase: res.phase, n: res.n, unlocked: res.save.data.unlocked, coins: res.save.data.coins, stars: res.save.data.stars, v: res.save.v }));
  // 重新整理後存檔還在
  await page.reload();
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  const after = await page.evaluate(() => ({ coins: document.getElementById('titleCoins').textContent, start: document.getElementById('btnStart').textContent }));
  console.log('after reload', JSON.stringify(after));
  await page.tap('#btnShop'); await page.waitForTimeout(300); await page.screenshot({ path: OUT + '5-shop.png' });
  // fps 粗估
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r(n); })(); }));
  console.log('fps(title, headless)', fps);
  console.log('console errors/warnings:', errs.length ? errs : 'none');
  await browser.close();
})().catch(e => { console.error('TEST FAILED', e); process.exit(1); });
