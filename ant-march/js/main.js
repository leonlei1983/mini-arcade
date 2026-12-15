// 螞蟻大遠征：畫面切換（標題、選關、遊戲、結算）、按住左右拖操控隊伍、進度條、存檔、主迴圈
(function () {
  'use strict';
  const A = window.Ant;
  const BUILD = 'v1 · 2026-12-15';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數與最多剩幾隻、聲音 ----------
  const store = ArcadeSave.open({
    prefix: 'ant-march', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, best: {}, plays: 0, wins: 0 }),
    onExternalProgress: () => location.reload(),
  });
  const S = store.data;
  const audio = A.createAudio(); audio.setMuted(S.muted);
  const canvas = $('view');
  const N = A.LEVELS.length;
  let renderer = null, game = null, mode = 'title', lvIdx = 0, endT = 0, started = false, drag = null;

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
    $('grid').innerHTML = A.LEVELS.map((d, i) => i > S.unlocked
      ? `<button class="lv locked" disabled><b>${i + 1}</b><span class="st">🔒</span></button>`
      : `<button class="lv${i === S.unlocked ? ' cur' : ''}" data-i="${i}"><b>${i + 1}</b><span class="st">${starStr(S.stars[i] || 0)}</span></button>`).join('');
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i); } });

  const HINTS = {
    0: '綠色的門會變多、紅色的門會變少，選好再過！',
    1: '紅螞蟻：撞上去會一隻換一隻，也可以繞過去',
    2: '小心 ÷ 和 −，算一下哪邊比較多',
    4: '籬笆：走進去選哪邊就只能走那邊，看遠一點再選！',
    5: '兩群紅螞蟻中間有縫，從中間鑽過去！',
  };
  function hint(text, ms) { const h = $('hint'); h.textContent = text; h.classList.remove('hidden'); clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), ms || 2800); }
  function startLevel(i) {
    audio.unlock();
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = A.LEVELS[lvIdx];
    game = A.createLevel(def); started = false; drag = null;
    renderer.reset();
    mode = 'play'; show(null);
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    $('ready').classList.remove('hidden');
    hint(HINTS[lvIdx] || def.title, 3600);
    S.plays++; store.save({ progress: false });
  }
  function finish(win) {
    mode = 'result';
    const st = A.stars(game);
    const why = { gate: '被減到 0 隻了…', red: '打不過紅螞蟻…', boss: '大軍太多了：多走乘法門，隊伍要更大！' }[game.loseWhy] || '';
    $('resTitle').textContent = win ? '搶回蛋糕了！' : '隊伍全倒了…';
    $('resTitle').className = 'rtitle ' + (win ? 'win' : 'lose');
    $('resStars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('');
    $('resStars').classList.toggle('hidden', !win);
    $('resStats').innerHTML = win
      ? `衝進蛋糕城：<b>${game.n}</b> 隻・最多 ${game.peak} 隻` + (st < 3 ? `<br><small>三星要剩 ${Math.ceil(game.def.par * 0.6)} 隻以上：先 + 再 ×，比較多！</small>` : '<br><small>完美的算數！</small>')
      : `${why}<br><small>最多有 ${game.peak} 隻・再試一次！</small>`;
    const last = lvIdx >= N - 1;
    $('btnNext').classList.toggle('hidden', !win);
    $('btnNext').textContent = last ? '全部過關！回選關' : '下一關 ▶';
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    if (win) {
      S.wins++;
      S.stars[lvIdx] = Math.max(S.stars[lvIdx] || 0, st);
      S.best[lvIdx] = Math.max(S.best[lvIdx] || 0, game.n);
      if (lvIdx >= S.unlocked) S.unlocked = Math.min(N - 1, lvIdx + 1);
      store.save();
      audio.play.win(); for (let k = 0; k < st; k++) setTimeout(() => audio.play.star(k), 600 + k * 120);
    } else audio.play.lose();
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
  window.addEventListener('keydown', e => {
    if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx);
    if (game && mode === 'play' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { begin(); A.setTarget(game, game.tx + (e.key === 'ArrowLeft' ? -60 : 60)); }
  });

  // ---------- 按住左右拖（相對移動：手指移多少、隊伍移多少） ----------
  function begin() { if (!started) { started = true; $('ready').classList.add('hidden'); audio.play.go(); } }
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (mode !== 'play' || !game || game.result) return;
    begin();
    drag = { px: renderer.toWorld(e.clientX, e.clientY).x, tx: game.x };
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || !game) return;
    const x = renderer.toWorld(e.clientX, e.clientY).x;
    A.setTarget(game, Math.max(A.TL, Math.min(A.TR, drag.tx + (x - drag.px) * 1.3)));
  });
  const up = () => { drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // ---------- 主迴圈 ----------
  let lastT = performance.now(), clock = 0, acc = 0, errShown = 0;
  function showErr(err) {
    console.error(err);
    if (errShown++ > 3) return;
    const el = $('errbox'); el.classList.remove('hidden');
    el.textContent += `${BUILD}｜${err && err.message || err}｜${(err && err.stack || '').split('\n')[1] || ''}\n`;
  }
  window.addEventListener('error', e => showErr(e.error || e.message));
  function frame(now) { requestAnimationFrame(frame); try { tick(now); } catch (err) { showErr(err); } }

  // 標題和選關畫面的背景：照第 3 關的最佳走法自己走
  let demo = null, demoPlan = null, demoT = 0;
  function newDemo() { const d = A.LEVELS[2]; demoPlan = demoPlan || A.best(d).plan; demo = A.createLevel(d); demoT = 0; }
  function demoSteer(s) { const k = s.items.findIndex(it => !it.done); if (k >= 0) s.tx = demoPlan[k]; }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) { if (!demo || (demo.result && (demoT += dt) > 2)) newDemo(); demoSteer(demo); }
    const cur = game || demo;
    const run = !game || started;
    acc += dt; let n = 0;
    while (acc >= A.DT && n++ < 4) { acc -= A.DT; if (run) A.step(cur, A.DT); }
    if (acc > 0.1) acc = 0;
    for (const e of cur.events) { renderer.onEvent(cur, e); if (game) audio.onEvent(e); if (e.type === 'lose' && game) game.loseWhy = e.why; }
    cur.events.length = 0;
    if (game && game.fight && !game.result) audio.clash();
    if (game && mode === 'play') {
      $('hudProg').style.width = Math.min(100, game.y / game.cakeY * 100) + '%';
      if (game.result) { mode = 'ending'; endT = 0; }
    }
    if (mode === 'ending' && (endT += dt) > 1.6) finish(game.result === 'win');
    renderer.render(cur, dt, clock);
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  $('build').textContent = BUILD;
  renderer = A.createRenderer(canvas);
  $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame);

  // 給測試用
  window.__ant = { get game() { return game; }, get mode() { return mode; }, get started() { return started; }, store, startLevel, get renderer() { return renderer; } };
})();
