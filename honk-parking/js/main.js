// 叭叭停車場：畫面切換（標題、選關、遊戲、結算）、點車、存檔、主迴圈
(function () {
  'use strict';
  const P = window.Park;
  const BUILD = 'v1 · 2026-12-14';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數、聲音 ----------
  const store = ArcadeSave.open({
    prefix: 'honk-parking', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, plays: 0, wins: 0 }),
    onExternalProgress: () => location.reload(),
  });
  const S = store.data;
  const audio = P.createAudio(); audio.setMuted(S.muted);
  const canvas = $('view');
  const N = P.LEVELS.length;
  let renderer = null, game = null, mode = 'title', lvIdx = 0, endT = 0;

  const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
  const starStr = n => [0, 1, 2].map(k => k < n ? '<i>★</i>' : '★').join('');

  // ---------- 畫面切換 ----------
  const SCREENS = ['title', 'levels', 'result'];
  function show(id) { for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); $('hud').classList.toggle('hidden', !(mode === 'play' || mode === 'ending')); }
  const muteText = () => '聲音：' + (S.muted ? '關' : '開');
  function renderTitle() {
    mode = 'title'; game = null; show('title');
    $('btnMute').textContent = muteText();
    const s = totalStars();
    $('titleStars').textContent = s ? `★ ${s} / ${N * 3}・已解鎖到第 ${Math.min(N, S.unlocked + 1)} 關` : '';
  }
  function renderLevels() {
    mode = 'levels'; game = null; show('levels');
    $('totStars').textContent = `★ ${totalStars()} / ${N * 3}`;
    $('grid').innerHTML = P.LEVELS.map((d, i) => i > S.unlocked
      ? `<button class="lv locked" disabled><b>${i + 1}</b><span class="st">🔒</span></button>`
      : `<button class="lv${i === S.unlocked ? ' cur' : ''}" data-i="${i}"><b>${i + 1}</b><span class="st">${starStr(S.stars[i] || 0)}</span></button>`).join('');
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i); } });

  function hud() { if (game) $('hudInfo').textContent = `剩 ${game.left} 台・撞 ${game.bumps} 次`; }
  function startLevel(i) {
    audio.unlock();
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = P.LEVELS[lvIdx];
    game = P.createLevel(def);
    mode = 'play'; show(null); hud();
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    const h = $('hint');
    h.textContent = lvIdx === 0 ? '點車子！它會往車頭方向開出去' : lvIdx === 7 ? '睡著的車要先點一下叫醒' : lvIdx === 3 ? '公車比較長，擋的路也多' : lvIdx === 5 ? '三角錐不會動，車頭別對著它' : def.title;
    h.classList.remove('hidden');
    clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), 2800);
    S.plays++; store.save({ progress: false });
  }
  function finish() {
    mode = 'result';
    const st = game.stars;
    $('resTitle').textContent = '停車場清空！';
    $('resTitle').className = 'rtitle win';
    $('resStars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('');
    $('resStars').classList.remove('hidden');
    $('resStats').innerHTML = `${game.def.n} 台車全部開走，撞了 ${game.bumps} 次` +
      (st < 3 ? `<br><small>一次都不撞就是三星：先找前面沒有車擋的那台！</small>` : '<br><small>一次都沒撞，完美！</small>');
    const last = lvIdx >= N - 1;
    $('btnNext').classList.remove('hidden');
    $('btnNext').textContent = last ? '全部過關！回選關' : '下一關 ▶';
    $('btnAgain').textContent = '再玩一次';
    S.wins++;
    S.stars[lvIdx] = Math.max(S.stars[lvIdx] || 0, st);
    if (lvIdx >= S.unlocked) S.unlocked = Math.min(N - 1, lvIdx + 1);
    store.save();
    audio.play.win(); for (let k = 0; k < st; k++) setTimeout(() => audio.play.star(k), 600 + k * 120);
    show('result');
  }

  $('btnPlay').onclick = () => { audio.unlock(); audio.play.click(); startLevel(S.unlocked); };
  $('btnLevels').onclick = () => { audio.unlock(); audio.play.click(); renderLevels(); };
  $('btnLvBack').onclick = () => { audio.play.click(); renderTitle(); };
  $('btnMute').onclick = () => { S.muted = !S.muted; audio.setMuted(S.muted); store.save({ progress: false }); audio.unlock(); $('btnMute').textContent = muteText(); };
  $('btnRetry').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnMenu').onclick = () => { audio.play.click(); renderLevels(); };
  $('btnNext').onclick = () => { audio.play.click(); if (lvIdx >= N - 1) renderLevels(); else startLevel(lvIdx + 1); };
  $('btnAgain').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnResMenu').onclick = () => { audio.play.click(); renderLevels(); };
  window.addEventListener('keydown', e => { if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx); });

  // ---------- 點車 ----------
  function tapCar(id) {
    if (mode !== 'play' || !game || game.result || id == null || renderer.busy(id)) return null;
    const r = P.tap(game, id);
    renderer.onTap(game, r);
    if (r) { (r.type === 'exit' ? audio.play.go : r.type === 'bump' ? audio.play.bump : audio.play.wake)(); $('hint').classList.add('hidden'); }
    hud();
    return r;
  }
  canvas.addEventListener('pointerdown', e => { audio.unlock(); if (mode === 'play' && game) tapCar(renderer.hit(game, e.clientX, e.clientY)); });

  // ---------- 主迴圈 ----------
  let lastT = performance.now(), clock = 0, errShown = 0;
  function showErr(err) {
    console.error(err);
    if (errShown++ > 3) return;
    const el = $('errbox'); el.classList.remove('hidden');
    el.textContent += `${BUILD}｜${err && err.message || err}｜${(err && err.stack || '').split('\n')[1] || ''}\n`;
  }
  window.addEventListener('error', e => showErr(e.error || e.message));
  function frame(now) { requestAnimationFrame(frame); try { tick(now); } catch (err) { showErr(err); } }

  // 標題和選關畫面的背景：機器人慢慢清第 9 關
  let demo = null, demoT = 0;
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) {
      if (!demo || (demo.result && (demoT += dt) > 2.5)) { demo = P.createLevel(P.LEVELS[8]); demoT = 0; demo.r = P.rng(3); demo.next = 0.8; }
      if (!demo.result && (demo.next -= dt) <= 0) { const id = P.bot(demo, demo.r() < 0.25 ? 'random' : 'smart', demo.r); renderer.onTap(demo, P.tap(demo, id)); demo.next = 0.55; }
    }
    const cur = game || demo;
    if (game && mode === 'play' && game.result) { mode = 'ending'; endT = 0; }
    if (mode === 'ending' && (endT += dt) > 1.3) finish();
    renderer.render(cur, dt, clock);
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  $('build').textContent = BUILD;
  renderer = P.createRenderer(canvas);
  $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame);

  // 給測試用
  window.__park = { get game() { return game; }, get mode() { return mode; }, store, startLevel, tapCar, get renderer() { return renderer; } };
})();
