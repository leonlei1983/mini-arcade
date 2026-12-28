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
    clipY: 485,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => window.__cat.start(window.Guard.LEVELS.findIndex(l => l.name === '岩漿池') + 1));
      await page.waitForTimeout(300);
      const pts = await page.evaluate(() => window.Guard.LEVELS.find(l => l.name === '岩漿池').solution.map(([x, y]) => window.__cat.toPage(x, y)));
      await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down();
      for (const p of pts.slice(1)) await page.mouse.move(p.x, p.y, { steps: 3 });
      await page.mouse.up();
      await page.waitForTimeout(2300);
    },
  },
  // 果凍點心舖：機器人快轉幾分鐘，店裡有砲塔、顧客排隊、主角背著果凍
  'jelly-shop': {
    clipY: 330,
    async go(page) {
      await page.waitForSelector('#hud:not(.hidden)', { timeout: 15000 });
      await page.evaluate(require('fs').readFileSync(require('path').join(__dirname, 'play-jelly-shop.js'), 'utf8').match(/const BOT = `([\s\S]*?)`;/)[1]);
      await page.evaluate(() => { const S = window.Shop, g = window.__shop.game; for (let i = 0; i < 60 * 200; i++) { S.step(g, 1 / 60, window.__bot(g)); g.events.length = 0; } });
      // 停在店門口附近、背著果凍的時候截
      await page.evaluate(() => { const S = window.Shop, g = window.__shop.game; for (let i = 0; i < 60 * 60; i++) { S.step(g, 1 / 60, window.__bot(g)); g.events.length = 0; if (g.hero.stack.length >= 7 && g.hero.y > 880 && g.hero.y < 1000) break; } });
      await page.waitForTimeout(800);
    },
  },
  // 拔插銷救援：第 3 關先拔錯（岩漿往冒險家頭上倒），驚嚇＋「糟了！」那一刻
  'pin-rescue': {
    clipY: 520,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => window.__pin.startLevel(2));
      await page.waitForTimeout(600);
      await page.evaluate(() => { const g = window.__pin.game; window.Pin.pull(g, g.pins[g.pins.length - 1].id); });
      await page.waitForFunction(() => window.__pin.game.hero.state === 'scared', null, { timeout: 8000 });
      await page.waitForTimeout(250);
    },
  },
  // 紙塔大胃王：第 8 關，主角被拎到小敵人上方（主角流口水、敵人冒冷汗，綠框紅框都在）
  'paper-tower': {
    clipY: 455,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => window.__tower.startLevel(7));
      await page.waitForTimeout(700);
      const from = await page.evaluate(() => window.__tower.renderer.heroScreen());
      const id = await page.evaluate(() => window.__tower.game.rooms.findIndex(r => r.k === 'e' && r.n === 5));
      const to = await page.evaluate(id => window.__tower.renderer.roomCenter(id), id);
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      for (let k = 1; k <= 8; k++) { await page.mouse.move(from.x + (to.x - from.x) * k / 8, from.y + (to.y - from.y) * k / 8); await page.waitForTimeout(20); }
      await page.waitForTimeout(450);
    },
  },
  // 古宅三扇門：第 4 關打開會吼的門，怪物跳出來、主角嚇飛
  'three-doors': {
    clipY: 372,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => window.__doors.startLevel(3, true));
      await page.waitForFunction(() => window.__doors.renderer.phase === 'choose');
      await page.evaluate(() => { const g = window.__doors.game; window.Doors.pick(g, g.stages[0].doors.findIndex(d => d.k === 'monster')); });
      await page.waitForTimeout(700);
    },
  },

  // 玩具砲台大進擊：第 12 關機器人打到一半，藍色人海衝向積木城堡、國王生氣
  'toy-cannon': {
    clipY: 110,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => { window.__toy.startLevel(11); const g = window.__toy.game; window.__coverBot = setInterval(() => window.Toy.bot(g), 30); });
      await page.waitForTimeout(5200);
    },
  },
  // 叭叭停車場：第 8 關撞一次，叭叭泡泡、被撞的車嚇一跳
  'honk-parking': {
    clipY: 200,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => { window.__park.startLevel(7); document.getElementById('hint').classList.add('hidden'); const g = window.__park.game; const c = g.cars.find(c => !c.sleepy && (window.Park.blocker(g, c).who ?? -1) >= 0); window.__park.tapCar(c.id); });
      await page.waitForTimeout(300);
    },
  },
  // 粉筆放學路：第 4 關兩條直線，兩個小朋友快撞在一起、嚇到
  'chalk-home': {
    clipY: 290,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => { window.__route.startLevel(3); document.getElementById('hint').classList.add('hidden'); const g = window.__route.game; g.def.kids.forEach((k, i) => window.Route.setPath(g, i, [{ x: k.x, y: k.y }, { x: k.dx, y: k.dy }])); window.Route.start(g); });
      await page.waitForTimeout(2050);
    },
  },
  // 塗鴉守衛隊：第 8 關機器人蓋好塔，大墨王和一群墨漬蟲正在被打、餅乾在擔心
  'doodle-guard': {
    clipY: 300,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => { window.__dg.startLevel(7); document.getElementById('hint').classList.add('hidden');
        const D = window.Dg, g = window.__dg.game; while (!(g.wave >= 7 && g.enemies.some(e => e.kind === 'boss' && e.d > 880))) { D.bot(g, 'smart'); D.step(g, D.DT); g.events.length = 0; } });
      await page.waitForTimeout(250);
    },
  },
  // 螞蟻大遠征：第 8 關照最佳走法，黑螞蟻大隊伍撞上紅螞蟻群（打架的灰塵、雙方數字）
  'ant-march': {
    clipY: 395,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => { const A = window.Ant; window.__ant.startLevel(7); document.getElementById('hint').classList.add('hidden'); document.getElementById('ready').classList.add('hidden');
        const plan = A.best(A.LEVELS[7]).plan, g = window.__ant.game;
        for (let i = 0; i < 20000 && !(g.fight && !g.fight.boss && g.fight.red.wide && g.fight.red.n0 >= 50 && g.fight.red.n < g.fight.red.n0 * 0.6); i++) { const k = g.items.findIndex(it => !it.done); if (k >= 0) g.tx = plan[k]; A.step(g, A.DT); g.events.length = 0; } });
      await page.waitForTimeout(120);
    },
  },
  // 一夫當關：打開囚車、六個戰友衝出來的瞬間
  'last-pass': {
    clipY: 262,
    async go(page) {
      await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
      await page.evaluate(() => { const p = window.__pass; p.pick('han'); p.start(77); p.bot = 'smart'; p.pause(true); const g = p.g; while (g.t < 68.5) { window.Pass.bot(g, 'smart'); window.Pass.step(g, 1 / 60); g.events.length = 0; } for (let i = 0; i < 45; i++) p.tick(1 / 60); document.getElementById('tip').classList.add('hidden'); });
      await page.waitForTimeout(250);
    },
  },
  // 小小水族箱：三種魚都看得到的一刻（?t= 先跑幾秒，&seed 固定）
  'fish-tank': {
    clipY: 372, query: '?t=0&hq=1',
    async go(page) { await page.waitForFunction(() => window.__tank && window.__tank.S, null, { timeout: 15000 }); await page.waitForTimeout(400); },
  },
  // 窗邊一盆：標題畫面那株開好的花
  'window-garden': {
    clipY: 120,
    async go(page) { await page.waitForFunction(() => window.__garden && window.__garden.pose, null, { timeout: 15000 }); await page.addStyleTag({ content: '#title,#hud{visibility:hidden!important}' }); await page.waitForTimeout(900); },
  },
};

(async () => {
  const want = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] }); // 3D 的要用顯示卡畫，不然很慢
  for (const [slug, s] of Object.entries(SHOTS)) {
    if (want.length && !want.includes(slug)) continue;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto('file://' + path.join(ROOT, slug, 'index.html') + (s.query || ''));
    await s.go(page);
    const out = path.join(ROOT, slug, 'cover.jpg');
    await page.screenshot({ path: out, type: 'jpeg', quality: 80, clip: { x: 0, y: s.clipY, width: W, height: Math.round(W * 0.62) } });
    console.log('cover', path.relative(ROOT, out));
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
