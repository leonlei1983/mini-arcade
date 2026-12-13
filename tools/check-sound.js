// 瀏覽器實測聲音核心（shared/sound.js）：點畫面後聲音系統在跑；暫停（模擬鎖屏/切 App）時 live() 要是 false（不排音效）；
// 恢復後照常；60ms 內最多 8 個聲音。用法：node tools/check-sound.js
const { chromium } = require('/Users/leon.lei/workspace/shadowCraft/frontend/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let fail = 0;
  for (const slug of ['jelly-shop', 'cat-guard', 'runner']) {
    await p.goto(`file:///Users/leon.lei/workspace/mini-arcade/${slug}/index.html`);
    await p.waitForTimeout(800);
    await p.mouse.click(200, 600); await p.waitForTimeout(300);
    const r = await p.evaluate(async () => {
      const snd = window.ArcadeSound.create(), ctx = snd.context();
      if (!ctx) return { err: 'no ctx' };
      const out = { running: snd.live() };
      await ctx.suspend();
      out.liveWhileSuspended = snd.live();
      await ctx.resume(); await new Promise(r => setTimeout(r, 100));
      out.liveAfter = snd.live();
      let v = 0; for (let i = 0; i < 30; i++) if (snd.voice()) v++;
      out.voicesOf30 = v;
      return out;
    });
    const ok = r.running && r.liveWhileSuspended === false && r.liveAfter && r.voicesOf30 <= 8;
    if (!ok) fail++;
    console.log(slug, ok ? '✓' : '✗', JSON.stringify(r));
  }
  console.log('console errors', errs.length ? errs : 'none');
  await b.close(); process.exit(fail || errs.length ? 1 : 0);
})();
