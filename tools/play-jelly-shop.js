// 果凍點心舖瀏覽器實測：手機 390x844。真的用手指拖曳搖桿走一段，再用機器人快轉幾分鐘，截圖、檢查存檔與主控台錯誤。
// 用法：OUT=/tmp/shots node tools/play-jelly-shop.js [網址]
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const OUT = (process.env.OUT || require('os').tmpdir()) + '/';
const URL = process.argv[2] || 'file:///Users/leon.lei/workspace/mini-arcade/jelly-shop/index.html';
const W = +(process.env.W || 390), H = +(process.env.H || 844);

// 跟 tests/jelly-shop.test.js 一樣的機器人（在頁面裡跑）
const BOT = `(function(){const S=window.Shop,M=S.MAP;window.__bot=function(g){const h=g.hero,cap=S.capOf(g);const jelly=h.stack.filter(s=>s==='jelly').length,pud=h.stack.filter(s=>s==='pudding').length;let t;const pad=S.visiblePads(g).find(p=>g.wallet>0&&g.wallet+(g.paid[p.id]||0)>=p.cost);
if(pud>0)t=M.cIn;else if(pad)t=pad;else if(g.cashPile>=6)t=M.cash;else if(g.kitchenOut>=4&&h.stack.length<cap&&jelly===0)t=M.kOut;else if(jelly>=Math.min(cap,8)||(jelly>0&&Math.hypot(h.x-M.kIn.x,h.y-M.kIn.y)<40))t=M.kIn;else{const it=g.items.filter(i=>i.age>.4).sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y));const s=g.slimes.slice().sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y))[0];t=it[0]||s||M.kIn;}
const inS=h.y>M.shop.y0,tS=t.y>M.shop.y0;if(inS!==tS&&Math.abs(h.x-450)>30)t={x:450,y:inS?M.shop.y0+30:M.shop.y0-30};else if(inS!==tS)t={x:450,y:t.y};const i2=h.y<M.fence2y,t2=t.y<M.fence2y;if(i2!==t2&&Math.abs(h.x-450)>30)t={x:450,y:i2?M.fence2y-30:M.fence2y+30};
const dx=t.x-h.x,dy=t.y-h.y,d=Math.hypot(dx,dy);return d<6?{x:0,y:0}:{x:dx/d,y:dy/d};};})()`;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await page.goto(URL);
  await page.waitForSelector('#hud:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '1-start.png' });

  // 預設＝固定控制器（畫面下方圓圈）＋鏡頭置中
  const pos = () => page.evaluate(() => ({ x: window.__shop.game.hero.x, y: window.__shop.game.hero.y }));
  const BX = W / 2, BY = H - 90;
  let q0 = await pos();
  await page.mouse.move(W / 2, H * 0.4); await page.mouse.down();          // 按在圓圈外：不能動
  await page.mouse.move(W / 2 - 60, H * 0.4, { steps: 4 }); await page.waitForTimeout(400); await page.mouse.up();
  let q1 = await pos();
  console.log('fixed: drag outside circle moved', Math.round(Math.hypot(q1.x - q0.x, q1.y - q0.y)), '(要 0)');
  q0 = q1;
  await page.mouse.move(BX, BY); await page.mouse.down();                   // 圓圈裡往左拉超過圓圈：全速、不會停
  await page.mouse.move(BX - 150, BY, { steps: 6 }); const tf = Date.now(); await page.waitForTimeout(500);
  q1 = await pos(); await page.mouse.up();
  console.log('fixed: drag past circle speed', Math.round(Math.abs(q1.x - q0.x) / ((Date.now() - tf) / 1000)));
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__shop.setControl('float'));

  // 真的拖曳搖桿往上走 1.2 秒（float 模式）
  const y0 = await page.evaluate(() => window.__shop.game.hero.y);
  await page.mouse.move(W / 2, H * 0.7); await page.mouse.down();
  await page.mouse.move(W / 2, H * 0.7 - 60, { steps: 5 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: OUT + '2-joystick.png' });
  await page.mouse.up();
  const y1 = await page.evaluate(() => window.__shop.game.hero.y);
  console.log('joystick moved hero up by', Math.round(y0 - y1));

  // 搖桿手感：拉短拉長速度要一樣；拉很遠再往回一點點要立刻反向
  async function dragSpeed(dist) {
    const g0 = await page.evaluate(() => ({ x: window.__shop.game.hero.x, y: window.__shop.game.hero.y }));
    await page.mouse.move(W / 2, H * 0.75); await page.mouse.down();
    await page.mouse.move(W / 2 - dist, H * 0.75, { steps: 4 });
    const t0 = Date.now(); await page.waitForTimeout(500);
    const g1 = await page.evaluate(() => ({ x: window.__shop.game.hero.x, y: window.__shop.game.hero.y }));
    await page.mouse.up(); await page.waitForTimeout(150);
    return Math.hypot(g1.x - g0.x, g1.y - g0.y) / ((Date.now() - t0) / 1000);
  }
  const vShort = await dragSpeed(16), vLong = await dragSpeed(140);
  console.log('speed short drag', Math.round(vShort), 'long drag', Math.round(vLong), 'ratio', (vShort / vLong).toFixed(2));
  await page.mouse.move(W / 2 - 100, H * 0.75); await page.mouse.down();
  await page.mouse.move(W / 2 + 100, H * 0.75, { steps: 6 });   // 往右拉很遠
  await page.waitForTimeout(200);
  const xa = await page.evaluate(() => window.__shop.game.hero.x);
  await page.mouse.move(W / 2 + 50, H * 0.75, { steps: 2 });    // 手指往回 50px
  await page.waitForTimeout(300);
  const xb = await page.evaluate(() => window.__shop.game.hero.x);
  await page.mouse.up();
  console.log('reverse after 50px back: hero moved', Math.round(xb - xa), '(負的＝已經往左)');

  // 機器人快轉（直接跑邏輯，畫面照常畫）
  await page.evaluate(BOT);
  async function fastForward(sec) {
    await page.evaluate(sec => { const S = window.Shop, g = window.__shop.game; for (let i = 0; i < sec * 60; i++) { S.step(g, 1 / 60, window.__bot(g)); g.events.length = 0; } }, sec);
    await page.waitForTimeout(400);
  }
  await fastForward(45);
  await page.screenshot({ path: OUT + '3-field.png' });
  // 走到廚房前截一張
  await fastForward(60);
  await page.screenshot({ path: OUT + '4-shop.png' });
  await fastForward(240);
  await page.screenshot({ path: OUT + '5-later.png' });
  const st = await page.evaluate(() => { const g = window.__shop.game; return { unlocked: Object.keys(g.unlocked), wallet: g.wallet, served: g.served, tutorial: g.tutorial }; });
  console.log('after ~6 min', JSON.stringify(st));

  // 存檔：存 → 重新載入 → 解鎖還在
  await page.evaluate(() => window.__shop.persist(true));
  await page.reload();
  await page.waitForSelector('#hud:not(.hidden)', { timeout: 15000 });
  const st2 = await page.evaluate(() => Object.keys(window.__shop.game.unlocked));
  console.log('unlocked after reload', JSON.stringify(st2));
  await page.tap('#btnMenu'); await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + '6-menu.png' });
  // 重新開始：按一次不會重來，按兩次才會；舊進度有備份
  await page.tap('#btnReset'); await page.waitForTimeout(200);
  const still = await page.evaluate(() => Object.keys(window.__shop.game.unlocked).length);
  await page.tap('#btnReset');
  await page.waitForSelector('#hud:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ unlocked: Object.keys(window.__shop.game.unlocked).length, backup: !!localStorage.getItem('mini-arcade.jelly-shop.before-reset') }));
  console.log('reset: after 1 tap unlocked', still, '→ after 2 taps', JSON.stringify(after));
  console.log('console errors', errs.length ? errs : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
