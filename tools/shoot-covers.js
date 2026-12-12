// 大廳封面截圖：每款遊戲開一個代表性的遊戲畫面，截一塊存成 <slug>/cover.jpg（大廳卡片用）。
// 用法：node tools/shoot-covers.js [slug ...]（不給就全部）
// 新遊戲：在下面 SHOTS 加一筆「怎麼進到好看的畫面、截哪一塊」；tests/lobby.test.js 會擋沒有封面的遊戲。
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const ROOT = path.join(__dirname, '..');
const W = 390, H = 844;

const SHOTS = {
  // 公路小隊：第 2 關跑一段，小隊和箱子、門都在畫面上
  runner: {
    clipY: 350,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => { window.__runner.start(2); });
      await page.evaluate(() => { let x = 0; setInterval(() => { x = Math.sin(Date.now() / 900) * 2; window.__runner.setTarget(x); }, 100); });
      await page.waitForTimeout(5200);
    },
  },
  // 黑貓保衛戰：岩漿關，畫好拱門、蜜蜂飛過來
  'cat-guard': {
    clipY: 455,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => window.__cat.start(9));
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const c = document.getElementById('view').getBoundingClientRect();
        const k = Math.min(c.width / 400, c.height / 700);
        return { x: c.left + (c.width - 400 * k) / 2, y: c.top + (c.height - 700 * k) / 2, k, pts: window.Guard.LEVELS[8].solution };
      });
      const P = ([x, y]) => [m.x + x * m.k, m.y + y * m.k];
      await page.mouse.move(...P(m.pts[0])); await page.mouse.down();
      for (const p of m.pts.slice(1)) await page.mouse.move(...P(p), { steps: 3 });
      await page.mouse.up();
      await page.waitForTimeout(2300);
    },
  },
};

(async () => {
  const want = process.argv.slice(2);
  const browser = await chromium.launch();
  for (const [slug, s] of Object.entries(SHOTS)) {
    if (want.length && !want.includes(slug)) continue;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto('file://' + path.join(ROOT, slug, 'index.html'));
    await s.go(page);
    const out = path.join(ROOT, slug, 'cover.jpg');
    await page.screenshot({ path: out, type: 'jpeg', quality: 80, clip: { x: 0, y: s.clipY, width: W, height: Math.round(W * 0.62) } });
    console.log('cover', path.relative(ROOT, out));
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
