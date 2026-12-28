// 一夫當關瀏覽器實測：手機尺寸，真的用指標按住拖曳打完一局（贏），再不動一局（輸），換三個陣營、暫停、存檔、每秒幾格
// 用法：OUT=/tmp/x/ node tools/play-last-pass.js（W=1280 H=800 測電腦）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path'), assert = require('assert'), OUT = process.env.OUT || '/tmp/', W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] }), page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: W < 600, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (/error|warning/.test(m.type()) && !/AudioContext|GPU stall|GL Driver/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'last-pass', 'index.html')); await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  for (const k of ['rome', 'army', 'han']) { await page.click(`#pick [data-k=${k}]`); await page.waitForTimeout(500); assert.ok(await page.evaluate(k => document.querySelector(`[data-k=${k}]`).classList.contains('on'), k)); }
  await page.screenshot({ path: OUT + 'lp-0.png' }); await page.click('#btnPlay'); await page.waitForTimeout(300);
  await page.click('#btnMenu'); const t1 = await page.evaluate(() => __pass.g.t); await page.waitForTimeout(500); assert.strictEqual(await page.evaluate(() => __pass.g.t), t1, '暫停時不能走'); await page.mouse.click(W / 2, H * 0.6);
  // 手指：照機器人想去的位置拖，走到邊緣就放開再拖
  let x = W / 2, shot = 1, fr = await page.evaluate(() => { window.__n = 0; const f = () => { window.__n++; requestAnimationFrame(f); }; f(); return 0; }); const y = H * 0.7, t0 = Date.now(); await page.mouse.move(x, y); await page.mouse.down();
  while (Date.now() - t0 < 150000) {
    const s = await page.evaluate(() => { const g = __pass.g; if (__pass.mode !== 'play') return null; const old = g.tx; Pass.bot(g, 'smart'); const to = g.tx; g.tx = old; return { px: (to - old) / (__pass.R.unitsPerPx() * 1.75), t: g.t, n: g.units.length }; }); if (!s) break;
    if (Math.abs(s.px) > 3) { let nx = x + s.px; if (nx < 8 || nx > W - 8) { nx = Math.max(8, Math.min(W - 8, nx)); await page.mouse.move(nx, y); await page.mouse.up(); x = W / 2; await page.mouse.move(x, y); await page.mouse.down(); } else { x = nx; await page.mouse.move(x, y); } }
    if (s.t > shot * 18) await page.screenshot({ path: OUT + `lp-${shot++}.png` }); await page.waitForTimeout(90);
  }
  await page.mouse.up(); const fps = await page.evaluate(() => window.__n) / ((Date.now() - t0) / 1000); await page.waitForTimeout(400); await page.screenshot({ path: OUT + 'lp-end.png' });
  const r = await page.evaluate(() => ({ r: __pass.g.result, n: __pass.g.units.length, t: __pass.g.endAt, save: JSON.parse(localStorage.getItem('mini-arcade.last-pass.save')), dpr: __pass.R.info().dpr })); console.log(JSON.stringify(r).slice(0, 300), 'fps', fps.toFixed(0));
  assert.strictEqual(r.r, 'win', '用手指照著取捨要贏'); assert.ok(JSON.stringify(r.save).includes('"wins":{"han":1}'), '贏了要記下來');
  await page.click('#btnAgain'); await page.evaluate(() => { __pass.pause(true); for (let i = 0; i < 60 * 45 && __pass.mode === 'play'; i++) __pass.tick(1 / 60); }); assert.strictEqual(await page.evaluate(() => __pass.g.result + __pass.mode), 'loseend', '不動要輸'); await page.waitForTimeout(200); await page.screenshot({ path: OUT + 'lp-lose.png' });
  await page.click('#btnHome'); await page.waitForTimeout(300); assert.ok(await page.isVisible('#title')); await b.close();
  assert.deepStrictEqual(errs, []); console.log('last-pass 實測通過 ✓');
})().catch(e => { console.error(e); process.exit(1); });
