// 實測「自動檢查新版」：用假網址把 repo 當網站，version.json 回比頁面新的版號，
// 頁面要自動換到 ?v=新版號、而且只換一次（不會無限重整）。用法：node tools/check-update.js
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
  let navs = 0, fail = 0;
  await p.route('http://arcade.test/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/version.json') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ 'jelly-shop': 999, 'cat-guard': 999, runner: 999 }) });
    const f = path.join(root, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  for (const slug of ['jelly-shop', 'cat-guard', 'runner']) {
    navs = 0;
    const h = fr => { if (fr === p.mainFrame()) navs++; };
    p.on('framenavigated', h);
    await p.goto(`http://arcade.test/${slug}/index.html`);
    await p.waitForTimeout(2500);
    p.off('framenavigated', h);
    const ok = p.url().endsWith('?v=999') && navs === 2;
    if (!ok) fail++;
    console.log(slug, ok ? '✓' : '✗', '換到', p.url().replace('http://arcade.test', ''), '，載入', navs, '次（要 2 次：舊版一次＋新版一次）');
  }
  await b.close(); process.exit(fail ? 1 : 0);
})();
