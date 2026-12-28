// 小小水族箱瀏覽器實測：真的用觸控撒飼料、劃水、停住、切日夜、暫停、靜音、轉向，三種尺寸 console 0 錯誤，量每格時間
// 用法：OUT=/tmp/x/ node tools/play-fish-tank.js
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path'), fs = require('fs'), assert = require('assert'), OUT = process.env.OUT || path.join(__dirname, '../.run/fish-tank/'), URL = 'file://' + path.join(__dirname, '..', 'fish-tank', 'index.html');
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const open = async (w, h, q, extra) => { const page = await (await b.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, extra))).newPage(); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (/error|warning/.test(m.type()) && !/AudioContext|GPU stall|GL Driver/.test(m.text())) errs.push(m.text()); }); await page.goto(URL + (q || '')); await page.waitForFunction(() => window.__tank); return page; };
  const finger = async page => { const c = await page.context().newCDPSession(page), ev = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] }); return { down: (x, y) => ev('touchStart', x, y), move: (x, y) => ev('touchMove', x, y), up: () => ev('touchEnd') }; };
  const st = (page, f) => page.evaluate(f);
  {
    const p = await open(390, 844, '?hq=1'), f = await finger(p); await p.waitForTimeout(2200); assert.ok(await st(p, () => document.getElementById('hint').classList.contains('on')), '第一次要有提示');
    // ① 點水面：馬上有飼料，過一會兒被吃掉、肚子變圓
    await f.down(200, 90); await f.up(); await p.waitForTimeout(120); assert.ok(await st(p, () => __tank.S.food.length) >= 5, '點水面要有飼料'); await p.waitForTimeout(700); await p.screenshot({ path: OUT + 'p-feed.png' });
    await p.waitForFunction(() => __tank.S.eaten >= 4, null, { timeout: 25000 }); assert.ok(await st(p, () => Math.max(...__tank.S.fish.map(f => f.full))) > 0.1); assert.ok(!await st(p, () => __tank.S.finger.on), '撒飼料不算手指在水裡');
    // ② 劃水：水紋、氣泡、水草位移
    await f.down(60, 480); for (let i = 1; i <= 26; i++) { await f.move(60 + i * 9, 480 + Math.sin(i / 4) * 60); await p.waitForTimeout(14); } const w = await st(p, () => ({ e: __tank.field.energy, b: __tank.S.bubbles.length, p: Math.max(...__tank.field.pos.map(Math.abs)) })); assert.ok(w.e > 0.05 && w.b > 6 && w.p > 0.1, '劃水要有水紋、氣泡、推開水草 ' + JSON.stringify(w)); await p.screenshot({ path: OUT + 'p-wake.png' });
    // ③ 停住：麻糬靠過來，螢梭躲起來，放開後才出來
    await p.waitForTimeout(8500); const c = await st(p, () => { const S = __tank.S, g = S.finger; return { on: g.on, still: g.still, puff: S.fish.filter(f => f.kind === 'puff').map(f => { const h = S.head(f); return Math.hypot(h.x - g.x, h.y - g.y); }), dart: S.fish.filter(f => f.kind === 'dart').map(f => f.mode), look: S.fish.map(f => f.look) }; }); assert.ok(c.on && c.still > 5 && c.puff.every(d => d < 1.8) && c.dart.every(m => m === 'hide') && c.look.every(l => l > 0.9), '好奇的要靠近、膽小的要躲 ' + JSON.stringify(c)); await p.screenshot({ path: OUT + 'p-curious.png' });
    await f.up(); await p.waitForTimeout(8000); assert.ok(await st(p, () => __tank.S.fish.every(f => f.mode !== 'hide')), '放開後要出來');
    // ④ 日夜、靜音、暫停
    await p.tap('#btnNight'); await p.waitForFunction(() => __tank.S.night === 1, null, { timeout: 9000 }); await p.screenshot({ path: OUT + 'p-night.png' }); await p.tap('#btnMute'); await p.tap('#btnPause'); await p.waitForTimeout(150); const t0 = await st(p, () => __tank.S.t); await p.waitForTimeout(500); assert.strictEqual(await st(p, () => __tank.S.t), t0, '暫停時要停'); assert.ok(!await st(p, () => __tank.running), '暫停時不能再畫'); await p.screenshot({ path: OUT + 'p-pause.png' }); await p.tap('#btnGo'); await p.waitForTimeout(300); assert.ok(await st(p, () => __tank.S.t) > t0);
    const sv = await st(p, () => JSON.parse(localStorage.getItem('mini-arcade.fish-tank.save'))); assert.ok(sv.data.night && sv.data.mute && sv.data.seen === 3, '設定要記住 ' + JSON.stringify(sv)); await p.reload(); await p.waitForFunction(() => window.__tank); assert.strictEqual(await st(p, () => __tank.S.night), 1, '重新打開還是夜晚');
    // ⑤ 手機轉向：魚還是原來那幾條
    const e0 = await st(p, () => { __tank.S.eaten = 77; return __tank.S.fish.length; }); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(600); assert.deepStrictEqual(await st(p, () => [__tank.S.eaten, __tank.S.fish.length]), [77, e0]); await p.context().close();
    // 按鈕夠大、不出界
    for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) { const g = await open(w, h, '?hq=1'); for (const r of await g.$$eval('.ib', L => L.map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height, r.left, r.right, r.top]; }))) assert.ok(r[0] >= 44 && r[1] >= 44 && r[2] >= 0 && r[3] <= w && r[4] >= 0); await g.waitForTimeout(500); await g.context().close(); }
    // 減少動態、WebGL 開不起來
    const m = await open(390, 844, '?hq=1', { reducedMotion: 'reduce' }); await m.waitForTimeout(400); await m.context().close();
    { const pg = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await pg.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await pg.goto(URL); await pg.waitForSelector('#fail:not(.hidden)'); assert.ok((await pg.textContent('#failText')).length > 10); await pg.context().close(); }
    // 每格時間：畫完讀一個像素，等顯示卡真的畫好
    const t = await open(390, 844, '?t=6&hq=1'); for (const lv of [0, 1, 2, 3]) { const r = await t.evaluate(lv => { const k = __tank; k.manual = true; k.R.setLevel(lv); const a = [], c = []; for (let i = 0; i < 200; i++) { const s = performance.now(); k.tick(1 / 60); c.push(performance.now() - s); k.draw(); k.R.read(); if (i >= 20) a.push(performance.now() - s); } a.sort((x, y) => x - y); c.sort((x, y) => x - y); return { mid: a[a.length >> 1], slow: a[Math.floor(a.length * 0.95)], sim: c[c.length >> 1] }; }, lv); console.log(`畫質 ${lv}：每格中位數 ${r.mid.toFixed(1)} ms、最慢 5% ${r.slow.toFixed(1)} ms（其中模擬 ${r.sim.toFixed(2)} ms）`); } await t.context().close();
  }
  await b.close(); assert.deepStrictEqual(errs, []); console.log('fish-tank 實測通過 ✓');
})().catch(e => { console.error(e); process.exit(1); });
