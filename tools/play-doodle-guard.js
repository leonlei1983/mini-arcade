// 塗鴉守衛隊瀏覽器實測：手機尺寸、用真的點擊。第 1 關點空位蓋鉛筆塔、按出兵、升級，加速打完要三星；
// 第 4 關什麼都不蓋要輸（出現失敗畫面）；第 8 關照機器人蓋法看大墨王；選單位置不超出畫面；存檔、fps、沒有錯誤
// 用法：OUT=/tmp/x/ node tools/play-doodle-guard.js（W=768 H=1024 測平板）
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
const path = require('path');
const OUT = process.env.OUT || '/tmp/';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) errs.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'doodle-guard', 'index.html'));
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  await page.waitForTimeout(6000); await page.screenshot({ path: OUT + 'dg-01-title.png' });
  const scr = (x, y) => page.evaluate(([x, y]) => window.__dg.renderer.toScreen(x, y), [x, y]);
  const tap2 = async sel => { await page.waitForTimeout(320); await page.tap(sel, { force: true }); await page.waitForTimeout(80); await page.tap(sel, { force: true }); await page.waitForTimeout(80); };
  const tapWorld = async (x, y) => { const p = await scr(x, y); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(150); };
  const g = f => page.evaluate(f);
  const popInside = () => g(() => { const r = document.getElementById('pop').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
  const waitResult = async ms => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await g(() => window.__dg.mode === 'result'); if (r) return true; await page.waitForTimeout(200); } return false; };

  // 第 1 關：點空位 → 選單 → 點兩下蓋鉛筆塔（第一下選中、第二下確定；照「最好的位置」順序蓋）
  await page.tap('#btnPlay'); await page.waitForTimeout(600); await page.screenshot({ path: OUT + 'dg-02-l1.png' });
  const spots = await g(() => { const s = window.__dg.game; return s.spots.map(p => ({ x: p.x, y: p.y, c: window.Dg.coverage(s.path, p, 90) })).sort((a, b) => b.c - a.c); });
  await tapWorld(spots[0].x, spots[0].y);
  console.log('pop open', await g(() => !document.getElementById('pop').classList.contains('hidden')), 'inside', await popInside());
  await page.screenshot({ path: OUT + 'dg-03-menu.png' });
  await tap2('#pop button[data-type="pencil"]'); await page.waitForTimeout(200);
  await tapWorld(spots[1].x, spots[1].y); await tap2('#pop button[data-type="pencil"]');
  console.log('built', await g(() => window.__dg.game.spots.filter(s => s.tower).length), 'gold', await g(() => window.__dg.game.gold));
  await page.tap('#btnWave', { force: true }); await page.waitForTimeout(4000); await page.screenshot({ path: OUT + 'dg-04-fight.png' });
  // 有錢就再蓋、升級（用點擊）
  for (let k = 0; k < 40; k++) {
    const st = await g(() => ({ gold: window.__dg.game.gold, mode: window.__dg.mode }));
    if (st.mode !== 'play') break;
    const free = await g(() => window.__dg.game.spots.filter(s => !s.tower).length);
    if (st.gold >= 50 && free) {
      const sp = (await g(() => window.__dg.game.spots.map(s => ({ x: s.x, y: s.y, t: !!s.tower })))).find((s, i) => !s.t && spots.slice(0, 4).some(q => q.x === s.x && q.y === s.y)) || null;
      if (sp) { await tapWorld(sp.x, sp.y); await tap2('#pop button[data-type="pencil"]'); }
      else {
        const t = await g(() => window.__dg.game.spots.find(s => s.tower && s.tower.lv < 2));
        if (t && st.gold >= 60) { await tapWorld(t.x, t.y - 12); if (k === 6) await page.screenshot({ path: OUT + 'dg-05-upmenu.png' }); await tap2('#pop button[data-act="up"]'); await page.waitForTimeout(100); await tapWorld(5, 600); }
      }
    }
    if (k === 3) { await page.tap('#btnSpeed'); }
    if (k === 10) await page.screenshot({ path: OUT + 'dg-06-mid.png' });
    await page.waitForTimeout(1200);
  }
  await waitResult(90000); await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'dg-07-win.png' });
  console.log('L1', JSON.stringify(await g(() => ({ mode: window.__dg.mode, lives: window.__dg.game.lives, stars: window.__dg.store.data.stars[0], towers: window.__dg.game.spots.filter(s => s.tower).map(s => s.tower.type[0] + s.tower.lv).join(',') }))));

  // 第 4 關什麼都不蓋 → 輸
  await g(() => window.__dg.startLevel(3)); await page.waitForTimeout(300); await page.tap('#btnWave', { force: true });
  await page.waitForTimeout(9000); await page.screenshot({ path: OUT + 'dg-08-bite.png' });
  console.log('L4 lose shown', await waitResult(60000), await g(() => document.getElementById('resTitle').textContent));
  await page.screenshot({ path: OUT + 'dg-09-lose.png' });

  // 第 8 關：讓機器人蓋塔，看大墨王
  await g(() => window.__dg.startLevel(7));
  await g(() => { window.__botT = setInterval(() => window.Dg.bot(window.__dg.game, 'smart'), 200); });
  await page.waitForFunction(() => window.__dg.game.wave >= 7 && window.__dg.game.enemies.some(e => e.kind === 'boss' && e.d > 120), null, { timeout: 200000, polling: 500 });
  await page.screenshot({ path: OUT + 'dg-10-boss.png' });
  await g(() => clearInterval(window.__botT));
  // fps
  const fps = await g(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / 2)); })(); }));
  console.log('fps', fps, 'enemies', await g(() => window.__dg.game.enemies.length));
  // 存檔：重新整理後還在
  await page.reload(); await page.waitForSelector('#title:not(.hidden)');
  console.log('after reload', await g(() => JSON.stringify({ stars: window.__dg.store.data.stars, unlocked: window.__dg.store.data.unlocked, fast: window.__dg.store.data.fast })));
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})();
