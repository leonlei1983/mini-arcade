// 塗鴉守衛隊蓋塔選單檢查（使用者 12-15：「手機觸控點建築…常常輕觸一下就按到選單，很難控制」）
// 每關每個空位用真的觸控點下去：選單不可蓋住手指；有錢時誤點選單一下不能蓋出塔；點兩下（選中→確定）才蓋得出來
// 用法：node tools/check-doodle-menu.js [寬 高]（預設跑 390×844、768×1024、375×667）；有問題 exit 1
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
(async () => {
  const sizes = process.argv[2] ? [[+process.argv[2], +process.argv[3]]] : [[390, 844], [768, 1024], [375, 667]];
  const b = await chromium.launch(); let fail = 0;
  for (const [W, H] of sizes) {
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  await page.goto('file://' + require('path').join(__dirname, '..', 'doodle-guard', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)');
  let under = 0, total = 0, single = 0;
  for (let lv = 0; lv < 12; lv++) {
    await page.evaluate(lv => { window.__dg.startLevel(lv); window.__dg.game.gold = 9999; }, lv);
    const spots = await page.evaluate(() => window.__dg.game.spots.map(s => window.__dg.renderer.toScreen(s.x, s.y)));
    for (const p of spots) {
      total++;
      await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(40);
      const r = await page.evaluate(([x, y]) => { const q = document.getElementById('pop').getBoundingClientRect(); return { under: x >= q.left - 4 && x <= q.right + 4 && y >= q.top - 4 && y <= q.bottom + 4, bx: q.left + 30, by: q.top + 30 }; }, [p.x, p.y]);
      if (r.under) { under++; console.log("under", lv, JSON.stringify(p), await page.evaluate(() => window.__dg.sel), await page.evaluate(() => JSON.stringify(window.__dg.game.spots.map(s => window.__dg.renderer.toScreen(s.x, s.y)).map(q => [Math.round(q.x), Math.round(q.y)]))), await page.evaluate(() => JSON.stringify(document.getElementById("pop").getBoundingClientRect()))); }
      await page.waitForTimeout(320);
      await page.touchscreen.tap(r.bx, r.by); await page.waitForTimeout(40);   // 不小心點到選單上一下
      if (await page.evaluate(() => window.__dg.game.spots.some(s => s.tower))) { single++; console.log("single", lv, JSON.stringify(p)); await page.evaluate(lv => { window.__dg.startLevel(lv); window.__dg.game.gold = 9999; }, lv); }
      await page.touchscreen.tap(W - 3, 75); await page.waitForTimeout(40);     // 點右上空白處關掉（不會點到選單）
    }
  }
  // 點兩下真的蓋得出來
  await page.evaluate(() => { window.__dg.startLevel(1); window.__dg.game.gold = 999; });
  const p = await page.evaluate(() => window.__dg.renderer.toScreen(window.__dg.game.spots[0].x, window.__dg.game.spots[0].y));
  await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(350);
  await page.tap('#pop button[data-type="ink"]', { force: true }); await page.waitForTimeout(60);
  const armedTxt = await page.evaluate(() => document.querySelector('#pop button.armed') && document.querySelector('#pop button.armed').innerText.replace(/\n/g, ' '));
  await page.tap('#pop button[data-type="ink"]', { force: true }); await page.waitForTimeout(60);
  const built = await page.evaluate(() => window.__dg.game.spots[0].tower && window.__dg.game.spots[0].tower.type);
  const ok = !under && !single && /再點一下/.test(armedTxt || '') && built === 'ink';
  if (!ok) fail++;
  console.log(`${ok ? '✓' : '✗'} ${W}x${H} 空位 ${total}：選單蓋住手指 ${under}、只點一下就蓋出塔 ${single}｜第一下按鈕：${armedTxt}｜第二下蓋出：${built}`);
  await page.close();
  }
  await b.close();
  process.exit(fail ? 1 : 0);
})();
