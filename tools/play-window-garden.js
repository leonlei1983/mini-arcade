// 窗邊一盆瀏覽器實測：真的用觸控種一顆、按住澆水、滑葉子、拖太陽、拉窗簾、換時段、暫停、開花、再種，並量每格時間
// 用法：tools/quiet.sh node tools/play-window-garden.js（W=844 H=390 測橫放、W=1280 H=800 測電腦；截圖在 .run/window-garden/）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path'), fs = require('fs'), assert = require('assert'), W = +(process.env.W || 390), H = +(process.env.H || 844), root = path.join(__dirname, '..'), OUT = path.join(root, '.run', 'window-garden', `play-${W}-`);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] }), ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: W < 900, hasTouch: true }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (/error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text())) errs.push(m.text()); });
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), wait = ms => page.waitForTimeout(ms), G = f => page.evaluate(f), shot = n => page.screenshot({ path: OUT + n + '.png' });
  const drag = async (x0, y0, x1, y1, n = 14) => { await touch('touchStart', x0, y0); for (let i = 1; i <= n; i++) { await touch('touchMove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await wait(16); } await touch('touchEnd'); };
  await page.goto('file://' + path.join(root, 'window-garden', 'index.html')); await page.waitForFunction(() => window.__garden && __garden.pose); await wait(600); await shot('0-title');
  // 按鈕都夠大、都在畫面裡
  const small = await G(() => [...document.querySelectorAll('button,a')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), r.width, r.height, r.left, r.top, innerWidth - r.right, innerHeight - r.bottom]; }).filter(r => r[1] < 44 || r[2] < 44 || Math.min(...r.slice(3)) < 0)); assert.deepStrictEqual(small, [], '按鈕太小或跑出畫面');
  // ① 種下：倒帶 → 種子掉下來 → 開始長
  await page.tap('#btnPlay'); await page.waitForFunction(() => __garden.mode === 'grow', null, { timeout: 15000 }); const pot = await G(() => __garden.R.project([0, 1.35, 0.35]));
  const w0 = await G(() => __garden.sim.water); await touch('touchStart', pot.x, pot.y); await wait(2600); await shot('1-pour'); const mid = await G(() => ({ flow: __garden.water.flow, can: __garden.water.can.a })); await touch('touchEnd'); assert.ok(mid.flow > 0.9 && mid.can > 0.9, '按住要有水壺和水'); const w1 = await G(() => __garden.sim.water); assert.ok(w1 > w0 + 0.3, `澆水要變濕 ${w0.toFixed(2)} → ${w1.toFixed(2)}`); await wait(700); assert.ok(await G(() => __garden.water.flow) === 0, '放開就停');
  // ② 澆在葉子上掛水珠，滑過葉子會動、水珠掉下來
  await G(() => { __garden.start(8, 0.62); __garden.skip(0.5, true); }); await wait(300); const lf = await G(() => { const g = __garden, p = g.water.leafPads(g.pose).filter(s => s.u > 0.4 && s.u < 0.5).map(s => ({ i: s.i, ...g.R.project(s.p) })).sort((a, b) => a.x - b.x); return p[0]; });
  await touch('touchStart', lf.x + 14, lf.y - 70); await wait(2600); await touch('touchEnd'); const dn = await G(() => __garden.water.drops.length); assert.ok(dn >= 3, `葉上要有水珠，現在 ${dn}`); await wait(500); await shot('2-drops');
  await drag(lf.x - 30, lf.y - 26, lf.x + 60, lf.y + 26, 7); const v = await G(() => Math.max(...__garden.sway.leaf.map(l => Math.hypot(l.vx, l.vy)))); assert.ok(v > 1.5, `滑過葉子要動，速度 ${v.toFixed(1)}`); await wait(120); await shot('3-brush'); await wait(1500); assert.ok(await G(() => __garden.water.drops.length) < dn, '抖一抖水珠要掉');
  // ③ 拖太陽、拉窗簾
  const s = await G(() => __garden.R.sunXY()); await drag(s.x, s.y, W * 0.24, s.y + 20); await wait(900); const sx = await G(() => __garden.sun.x); assert.ok(sx < -0.4, `太陽要跟著手指，現在 ${sx.toFixed(2)}`); await G(() => __garden.skip(12, true)); assert.ok(await G(() => __garden.sim.lean[0]) < -0.2, '植物要慢慢轉向光'); await shot('4-sun');
  const cx = await G(() => __garden.R.curtainX()); await drag(cx - 4, H * 0.45, W * 0.75, H * 0.45); await wait(900); const cv = await G(() => __garden.cover); assert.ok(cv > 0.5, `窗簾要拉得動，現在 ${cv.toFixed(2)}`); await shot('5-curtain'); const c2 = await G(() => __garden.R.curtainX()); await drag(c2, H * 0.3, 8, H * 0.3); await wait(900); assert.ok(await G(() => __garden.cover) < 0.1, '窗簾要拉得回去');
  // ④ 時段、暫停
  for (const p of [1, 2, 0]) { await page.tap('#btnSky'); await wait(1900); assert.strictEqual(await G(() => __garden.phase), p); await shot('6-sky' + p); }
  await page.tap('#btnMenu'); const g1 = await G(() => __garden.sim.t); await wait(500); assert.strictEqual(await G(() => __garden.sim.t), g1, '暫停時不能長'); await shot('7-pause'); await page.tap('#btnGo'); await wait(300); assert.ok(await G(() => __garden.sim.t) > g1, '繼續要動');
  // ⑤ 缺水垂下來再救回來；開花；再種一顆
  await G(() => { __garden.start(16, 0.7); __garden.sim.water = 0; __garden.skip(10); }); assert.ok(await G(() => __garden.sim.droop) > 0.8); await wait(700); await shot('8-thirsty'); await G(() => __garden.skip(9, true)); assert.ok(await G(() => __garden.sim.droop) < 0.1, '澆水要挺回來');
  await G(() => { __garden.start(4, 0.985); }); await page.waitForFunction(() => __garden.sim.bloomed, null, { timeout: 20000 }); await wait(4200); await shot('9-bloom'); await page.waitForSelector('#again:not(.hidden)', { timeout: 15000 });
  // 每格時間（開滿花＋最高畫質＋澆水中，最重的情況）：總計＝程式＋等顯示卡畫完
  await touch('touchStart', W / 2, H * 0.4); await wait(900);
  const perf = await G(async () => { const g = __garden, gl = g.R.gl, px = new Uint8Array(4), cpu = [], all = [], raf = []; let last = 0; for (let i = 0; i < 150; i++) { const now = await new Promise(requestAnimationFrame); if (last) raf.push(now - last); last = now; } g.still(true); await new Promise(requestAnimationFrame); const lv = g.R.level; g.R.setQuality(0); g.view(); for (let i = 0; i < 150; i++) { await new Promise(requestAnimationFrame); const a = performance.now(); g.tick(1 / 60); g.view(); const m = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); all.push(performance.now() - a); cpu.push(m - a); } g.still(false); const q = (a, p) => +a.sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(1); return { '兩格間隔': [q(raf, 0.5), q(raf, 0.95)], '程式': [q(cpu, 0.5), q(cpu, 0.95)], '程式加顯示卡': [q(all, 0.5), q(all, 0.95)], '自動降到第幾級': lv, ...g.R.info() }; }); await touch('touchEnd');
  console.log('每格毫秒 [中位數, 最慢 5%]（這台 Mac，不代表手機）', JSON.stringify(perf));
  await page.tap('#btnAgain'); await page.waitForFunction(() => __garden.mode === 'grow' && __garden.sim.g < 0.1, null, { timeout: 15000 }); await b.close();
  assert.deepStrictEqual(errs, []); console.log(`window-garden 實測通過 ${W}×${H} ✓`);
})().catch(e => { console.error(e); process.exit(1); });
