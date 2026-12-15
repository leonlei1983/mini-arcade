// 螞蟻大遠征瀏覽器實測：手機尺寸，用真的按住拖曳。第 1 關照最佳走法拖過去要贏三星；第 3 關一直不動（走右邊）要輸；
// 第 5 關（籬笆）照最佳走法贏；截圖：標題、開始提示、過門、打紅螞蟻、終點大軍、過關、失敗；存檔、fps、沒有錯誤
// 用法：OUT=/tmp/x/ node tools/play-ant-march.js（W=768 H=1024 測平板）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'ant-march', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(4000); await page.screenshot({ path: OUT + 'am-01-title.png' });
  const g = (f, a) => page.evaluate(f, a);
  // 拖著手指跟著最佳走法：每 60ms 看下一個決策點的目標 x，把手指移到對應的位置
  async function playBest(lv, shots) {
    await g(lv => window.__ant.startLevel(lv), lv); await page.waitForTimeout(400);
    if (shots) await page.screenshot({ path: OUT + `am-${shots}-ready.png` });
    const plan = await g(lv => window.Ant.best(window.Ant.LEVELS[lv]).plan, lv);
    const sc = await g(() => window.__ant.renderer.scale);
    const startX = W / 2, y0 = H * 0.75;
    await page.mouse.move(startX, y0); await page.mouse.down();
    let fx = startX, shot = 0;
    const g0 = await g(() => window.__ant.game.x);
    for (let k = 0; k < 900; k++) {
      const st = await g(() => { const s = window.__ant.game; return { k: s.items.findIndex(it => !it.done), res: s.result, fight: !!s.fight, boss: !!(s.fight && s.fight.boss), y: s.y, n: s.n }; });
      if (st.res || await g(() => window.__ant.mode !== 'play')) break;
      if (st.k >= 0) { const tx = plan[st.k]; const nfx = startX + (tx - g0) / 1.3 * sc; if (Math.abs(nfx - fx) > 1) { fx = nfx; await page.mouse.move(fx, y0, { steps: 3 }); } }
      if (shots) {
        if (shot === 0 && st.y > 300) { await page.screenshot({ path: OUT + `am-${shots}-gate.png` }); shot++; }
        else if (shot === 1 && st.fight && !st.boss) { await page.waitForTimeout(150); await page.screenshot({ path: OUT + `am-${shots}-fight.png` }); shot++; }
        else if (shot <= 2 && st.boss) { await page.waitForTimeout(300); await page.screenshot({ path: OUT + `am-${shots}-boss.png` }); shot = 3; }
      }
      await page.waitForTimeout(40);
    }
    await page.mouse.up();
    await page.waitForSelector('#result:not(.hidden)', { timeout: 30000 }); await page.waitForTimeout(500);
    if (shots) await page.screenshot({ path: OUT + `am-${shots}-result.png` });
    return g(lv => ({ mode: window.__ant.mode, res: window.__ant.game.result, n: window.__ant.game.n, par: window.Ant.LEVELS[lv].par, stars: window.__ant.store.data.stars[lv] }), lv);
  }
  console.log('L1', JSON.stringify(await playBest(0, '02')));
  // 第 3 關：點一下開始但完全不拖（一直走中間＝右邊的門）→ 要輸
  await g(() => window.__ant.startLevel(2)); await page.waitForTimeout(300);
  await page.mouse.click(W / 2, H * 0.75);
  await page.waitForSelector('#result:not(.hidden)', { timeout: 40000 }); await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + 'am-03-lose.png' });
  console.log('L3 idle', await g(() => window.__ant.game.result), await g(() => document.getElementById('resStats').innerText.replace(/\n/g, ' ')));
  console.log('L5 fence', JSON.stringify(await playBest(4, '04')));
  // fps（第 14 關大數字）
  await g(() => { window.__ant.startLevel(13); });
  await page.mouse.click(W / 2, H * 0.75); await page.waitForTimeout(1500);
  const fps = await g(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / 2)); })(); }));
  console.log('fps', fps);
  await page.reload(); await page.waitForSelector('#title:not(.hidden)');
  console.log('after reload', await g(() => JSON.stringify({ stars: window.__ant.store.data.stars, unlocked: window.__ant.store.data.unlocked })));
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})();
