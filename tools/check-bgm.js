// 實測背景音樂：用假網址把 repo 當網站（file:// 不放音樂），點一下後 bgm 要解碼完成並循環
// 用法：node tools/check-bgm.js
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg' };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('http://arcade.test/**', r => {
    const u = new URL(r.request().url());
    const f = path.join(root, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  let fail = 0;
  for (const slug of ['runner', 'cat-guard', 'jelly-shop', 'white-cell', 'pin-rescue', 'paper-tower', 'three-doors', 'toy-cannon', 'honk-parking', 'chalk-home', 'doodle-guard', 'ant-march']) {
    await p.goto(`http://arcade.test/${slug}/index.html`);
    await p.mouse.click(200, 500); await p.waitForTimeout(3000);
    const info = await p.evaluate(() => window.ArcadeSound.create().bgm);
    const ok = info && info.loopEnd > 50;
    if (!ok) fail++;
    console.log(slug, ok ? '✓' : '✗', JSON.stringify(info));
  }
  console.log('console errors', errs.length ? errs : 'none');
  await b.close(); process.exit(fail || errs.length ? 1 : 0);
})();
