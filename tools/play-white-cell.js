// 白血球出動：瀏覽器實測（手機尺寸）。截圖：標題、開局、升級卡、後期混戰、王戰、結算；檢查主控台錯誤
// 用法：OUT=/path/to/dir/ node tools/play-white-cell.js
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const OUT = (process.env.OUT || '/tmp/') + (process.env.OUT && !process.env.OUT.endsWith('/') ? '/' : '');
const W = +(process.env.W || 390), H = +(process.env.H || 844);
// 頁面裡的快轉機器人：往細菌少的地方走、寶箱優先、自動選卡
const BOT = `(sec) => {
  const C = window.Cell, g = window.__cell.game;
  const bot = () => { const h = g.hero; let fx = 0, fy = 0;
    for (const e of g.enemies) { const dx = h.x - e.x, dy = h.y - e.y, d2 = dx*dx + dy*dy, b = e.tier !== 'minion'; if (d2 > (b ? 170 : 260) ** 2) continue; const w = (b ? 3 : 1) / Math.max(400, d2); fx += dx*w; fy += dy*w; }
    let bm = null, bd = 1e9; for (const m of g.gems) { const d = (m.x-h.x)**2 + (m.y-h.y)**2; if (d < bd) { bd = d; bm = m; } } if (bm && bd < 160000) { const d = Math.sqrt(bd) || 1; fx += (bm.x-h.x)/d*0.012; fy += (bm.y-h.y)/d*0.012; }
    const ch = g.items.find(i => i.kind === 'chest'); if (ch) { const d = Math.hypot(ch.x-h.x, ch.y-h.y) || 1; fx += (ch.x-h.x)/d*0.03; fy += (ch.y-h.y)/d*0.03; }
    const m = Math.hypot(fx, fy); return m < 1e-4 ? { x: 0, y: 0 } : { x: fx/m, y: fy/m }; };
  const end = g.t + sec;
  while (g.t < end && !g.over) { if (g.choice) { C.choose(g, 0); continue; } if (g.chestOpen) { C.closeChest(g); continue; } C.step(g, 1/60, bot()); for (const e of g.events) window.__cell.fx.onEvent(e, g.hero); g.events.length = 0; }
  return { t: Math.round(g.t), lv: g.level, kills: g.kills, alive: g.enemies.length, over: g.over, stage: g.stage, boss: g.boss && g.boss.type };
}`;
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file:///Users/leon.lei/workspace/mini-arcade/white-cell/index.html');
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: OUT + 'wc-1-title.png' });
  await page.tap('#btnStart');
  // 真的拖搖桿往右走 2 秒
  const x0 = await page.evaluate(() => window.__cell.game.hero.x);
  await page.mouse.move(W / 2, H * 0.6); await page.mouse.down(); await page.mouse.move(W / 2 + 60, H * 0.6, { steps: 5 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: OUT + 'wc-2-start.png' });
  await page.mouse.up();
  const x1 = await page.evaluate(() => window.__cell.game.hero.x);
  console.log('joystick moved hero right by', Math.round(x1 - x0));
  // 等升級卡
  await page.waitForSelector('#levelup:not(.hidden)', { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + 'wc-3-levelup.png' });
  console.log('mode', await page.evaluate(() => window.__cell.mode));
  if (await page.isVisible('#levelup')) await page.tap('#cards .card');
  // 快轉到 150 秒（中期混戰）
  console.log('ff', JSON.stringify(await page.evaluate(`(${BOT})(150)`)));
  await page.waitForTimeout(700);
  await page.screenshot({ path: OUT + 'wc-4-mid.png' });
  console.log('ff', JSON.stringify(await page.evaluate(`(${BOT})(160)`)));
  await page.waitForTimeout(700);
  await page.screenshot({ path: OUT + 'wc-5-boss.png' });
  console.log('fx', JSON.stringify(await page.evaluate(() => window.__cell.fx.counts())));
  // 光暈：三碼色、六碼色都要能烘（#fff 曾經變成無效色 #fffaa，畫面整片空白）
  await page.evaluate(() => { for (const c of ['#fff', '#ffd94a', '#5cc0ff']) window.__cell.fx.glow(c); });
  // 帶巨噬細胞往左走很遠（座標變負）：曾經每一格都丟錯，小白和細菌全部畫不出來
  await page.evaluate(() => { const g = window.__cell.game; g.weapons.macro = g.weapons.macro || { lv: 5, cd: 0, evo: false }; g.hero.x = -9000; for (const b of g.buddies) b.x = -9000; });
  await page.waitForTimeout(600); await page.screenshot({ path: OUT + 'wc-5a-left.png' });
  // 續玩：關頁面（pagehide）後重開，標題要有「繼續上一局」，按了接著玩
  const before = await page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); const g = window.__cell.game; return { lv: g.level, t: Math.round(g.t), kills: g.kills }; });
  await page.reload(); await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  const cont = await page.isVisible('#btnContinue');
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'wc-5b-continue.png' });
  await page.tap('#btnContinue'); await page.waitForTimeout(500);
  const after = await page.evaluate(() => { const g = window.__cell.game; return { lv: g.level, t: Math.round(g.t), kills: g.kills, mode: window.__cell.mode }; });
  console.log('continue button', cont, 'before', JSON.stringify(before), 'after', JSON.stringify(after));
  // 幀率：真的跑 3 秒
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); }));
  console.log('fps (headless, 只能比相對值)', Math.round(fps), 'alive', await page.evaluate(() => window.__cell.game.enemies.length));
  console.log('ff', JSON.stringify(await page.evaluate(`(${BOT})(200)`)));
  await page.waitForTimeout(2000);
  await page.screenshot({ path: OUT + 'wc-6-result.png' });
  console.log('mode', await page.evaluate(() => window.__cell.mode), 'save', JSON.stringify(await page.evaluate(() => { const d = window.__cell.store.data; return { coins: d.coins, runs: d.runs, best: d.best, pals: d.pals }; })));
  console.log('console errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
