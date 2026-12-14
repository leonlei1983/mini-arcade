// 粉筆放學路：畫面切換（標題、選關、遊戲、結算）、用手指畫線、出發、失敗後重畫、存檔、主迴圈
(function () {
  'use strict';
  const R = window.Route;
  const BUILD = 'v1 · 2026-12-14';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數、聲音 ----------
  const store = ArcadeSave.open({
    prefix: 'chalk-home', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, plays: 0, wins: 0 }),
    onExternalProgress: () => location.reload(),
  });
  const S = store.data;
  const audio = R.createAudio(); audio.setMuted(S.muted);
  const canvas = $('view');
  const N = R.LEVELS.length;
  let renderer = null, game = null, mode = 'title', lvIdx = 0, endT = 0, tries = 0, drawing = null, goT = -1, failT = -1;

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
    $('grid').innerHTML = R.LEVELS.map((d, i) => i > S.unlocked
      ? `<button class="lv locked" disabled><b>${i + 1}</b><span class="st">🔒</span></button>`
      : `<button class="lv${i === S.unlocked ? ' cur' : ''}" data-i="${i}"><b>${i + 1}</b><span class="st">${starStr(S.stars[i] || 0)}</span></button>`).join('');
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i); } });

  const HINTS = { 0: '從小朋友畫一條線到同顏色的家', 1: '線不能穿過圍牆，繞過去', 2: '踩到水坑會跌倒', 3: '兩個人同時出發、一樣快：繞遠一點就會晚一點到', 5: '車子會照箭頭開過來，算好時間再過馬路', 6: '小狗會來回巡邏' };
  function hint(text, ms) { const h = $('hint'); h.textContent = text; h.classList.remove('hidden'); clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), ms || 2800); }
  function hud() { $('hudInfo').textContent = `第 ${tries + (game && game.phase === 'draw' ? 1 : 0)} 次`; }
  function startLevel(i) {
    audio.unlock();
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = R.LEVELS[lvIdx];
    game = R.createLevel(def); tries = 0; drawing = null; goT = -1; failT = -1;
    renderer.reset();
    mode = 'play'; show(null); hud();
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    hint(HINTS[lvIdx] || def.title, 3200);
    S.plays++; store.save({ progress: false });
  }
  function finish() {
    mode = 'result';
    const st = tries <= 1 ? 3 : tries === 2 ? 2 : 1;
    $('resTitle').textContent = '大家都到家了！';
    $('resTitle').className = 'rtitle win';
    $('resStars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('');
    $('resStars').classList.remove('hidden');
    $('resStats').innerHTML = `試了 ${tries} 次` + (st < 3 ? `<br><small>第一次就成功是三星：出發前先想想誰會在哪裡碰到！</small>` : '<br><small>一次就成功，太厲害了！</small>');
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
  // ↻：擦掉全部的線（次數不歸零）
  $('btnRetry').onclick = () => { audio.play.click(); if (game && game.phase === 'draw') { game.kids.forEach(k => R.clearPath(game, k.i)); drawing = null; } };
  $('btnMenu').onclick = () => { audio.play.click(); renderLevels(); };
  $('btnNext').onclick = () => { audio.play.click(); if (lvIdx >= N - 1) renderLevels(); else startLevel(lvIdx + 1); };
  $('btnAgain').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnResMenu').onclick = () => { audio.play.click(); renderLevels(); };
  window.addEventListener('keydown', e => { if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx); });

  // ---------- 畫線 ----------
  const canDraw = () => mode === 'play' && game && game.phase === 'draw' && goT < 0;
  function down(p) {
    if (!canDraw()) return false;
    const i = R.grab(game, p);
    if (i < 0) return false;
    R.clearPath(game, i);
    drawing = { i, pts: [{ x: game.kids[i].sx, y: game.kids[i].sy }], hintDoor: true };
    $('hint').classList.add('hidden');
    return true;
  }
  function move(p) {
    if (!drawing) return;
    if (!R.extend(game, drawing.pts, p)) { renderer.blocked(p); audio.play.block(); } else audio.play.scratch();
  }
  function up() {
    if (!drawing) return null;
    const d = drawing; drawing = null;
    const r = R.finish(game, d.i, d.pts);
    if (r.ok) { audio.play.ok(); if (r.ready) goT = 0.45; }
    else {
      audio.play.no();
      const k = game.kids[d.i];
      hint(r.why === 'wrongDoor' ? `那是別人的家！要畫到${R.COLORS.name[k.color]}的家` : r.why === 'wall' ? '線不能穿過圍牆' : `要一直畫到${R.COLORS.name[k.color]}的家門口`, 2200);
    }
    return r;
  }
  canvas.addEventListener('pointerdown', e => { audio.unlock(); if (down(renderer.toWorld(e.clientX, e.clientY))) canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drawing) move(renderer.toWorld(e.clientX, e.clientY)); });
  canvas.addEventListener('pointerup', () => up());
  canvas.addEventListener('pointercancel', () => { drawing = null; });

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

  // 標題和選關畫面的背景：第 8 關照解答自己走
  let demo = null, demoT = 0;
  function newDemo() {
    const d = R.LEVELS[7]; demo = R.createLevel(d);
    d.kids.forEach((k, i) => R.setPath(demo, i, [{ x: k.x, y: k.y }, ...d.sol[i].map(([x, y]) => ({ x, y })), { x: k.dx, y: k.dy }]));
    demoT = -1.2;
  }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) {
      if (!demo || (demo.result && (demoT += dt) > 2)) newDemo();
      if (demo.phase === 'draw' && (demoT += dt) > 0) R.start(demo);
    }
    const cur = game || demo;
    if (game && goT >= 0 && (goT -= dt) < 0) { tries++; R.start(game); hud(); }
    acc += dt; let n = 0;
    while (acc >= R.DT && n++ < 4) { acc -= R.DT; R.step(cur, R.DT); }
    if (acc > 0.1) acc = 0;
    for (const e of cur.events) { renderer.onEvent(cur, e); if (game) audio.onEvent(e); }
    cur.events.length = 0;
    if (game && mode === 'play' && game.result === 'win') { mode = 'ending'; endT = 0; }
    if (mode === 'ending' && (endT += dt) > 1.6) finish();
    // 失敗：停 1.6 秒看發生什麼事，再回到畫線（線保留）
    if (game && mode === 'play' && game.result === 'lose') {
      if (failT < 0) { failT = 0; hint(`${game.reason}改一條線再試試`, 2600); }
      if ((failT += dt) > 1.6) { failT = -1; R.reset(game); renderer.reset(); hud(); }
    }
    renderer.render(cur, dt, clock, game ? drawing : null);
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  $('build').textContent = BUILD;
  renderer = R.createRenderer(canvas);
  $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame);

  // 給測試用
  window.__route = { get game() { return game; }, get mode() { return mode; }, get tries() { return tries; }, store, startLevel, get renderer() { return renderer; } };
})();
