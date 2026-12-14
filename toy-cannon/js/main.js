// 玩具砲台大進擊：畫面切換（標題、選關、遊戲、結算）、按住拖曳瞄準發射、存檔、主迴圈
(function () {
  'use strict';
  const T = window.Toy;
  const BUILD = 'v1 · 2026-12-14';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數、聲音 ----------
  const store = ArcadeSave.open({
    prefix: 'toy-cannon', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, plays: 0, wins: 0 }),
    onExternalProgress: () => location.reload(),
  });
  const S = store.data;
  const audio = T.createAudio(); audio.setMuted(S.muted);
  const canvas = $('view');
  const N = T.LEVELS.length;
  let renderer = null, game = null, mode = 'title', lvIdx = 0, endT = 0, attempt = 0;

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
    $('grid').innerHTML = T.LEVELS.map((d, i) => i > S.unlocked
      ? `<button class="lv locked" disabled><b>${i + 1}</b><span class="st">🔒</span></button>`
      : `<button class="lv${i === S.unlocked ? ' cur' : ''}" data-i="${i}"><b>${i + 1}</b><span class="st">${starStr(S.stars[i] || 0)}</span></button>`).join('');
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i); } });

  function startLevel(i) {
    audio.unlock();
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = T.LEVELS[lvIdx];
    game = T.createLevel(def, 7 + attempt++);
    mode = 'play'; show(null);
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    const h = $('hint');
    h.textContent = lvIdx === 0 ? '按住畫面左右拖，對準 ×2 的門！' : def.title; h.classList.remove('hidden');
    clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), 2600);
    S.plays++; store.save({ progress: false });
  }
  function finish() {
    mode = 'result';
    T.fire(game, false);
    const win = game.result === 'win', st = win ? game.stars : 0;
    $('resTitle').textContent = win ? '城堡倒了！' : '攻城失敗…';
    $('resTitle').className = 'rtitle ' + (win ? 'win' : 'lose');
    $('resStars').innerHTML = win ? [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('') : '';
    $('resStars').classList.toggle('hidden', !win);
    $('resStats').innerHTML = win
      ? `用了 ${game.def.ammo - game.ammo} 個小兵，擋下 ${game.killed} 個紅兵${st < 3 ? `<br><small>別讓紅兵走到砲台，三顆心都留著就是三星！</small>` : '<br><small>砲台毫髮無傷，三星！</small>'}`
      : `${game.reason}<br><small>瞄準倍數大的門，小兵會多很多！</small>`;
    const last = lvIdx >= N - 1;
    $('btnNext').classList.toggle('hidden', !win);
    $('btnNext').textContent = last ? '全部過關！回選關' : '下一關 ▶';
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    $('btnAgain').classList.toggle('primary', !win);
    if (win) {
      S.wins++;
      S.stars[lvIdx] = Math.max(S.stars[lvIdx] || 0, st);
      if (lvIdx >= S.unlocked) S.unlocked = Math.min(N - 1, lvIdx + 1);
      store.save();
      audio.play.win(); for (let k = 0; k < st; k++) setTimeout(() => audio.play.star(k), 900 + k * 120);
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
  window.addEventListener('keydown', e => { if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx); });

  // ---------- 按住拖曳：瞄準＋發射 ----------
  let holding = false;
  function aimAt(e) { const p = renderer.toWorld(e.clientX, e.clientY); T.aim(game, p.x); }
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (mode !== 'play' || !game || game.result) return;
    holding = true; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    aimAt(e); T.fire(game, true); $('hint').classList.add('hidden');
  });
  canvas.addEventListener('pointermove', e => { if (holding && game && mode === 'play') aimAt(e); });
  const release = () => { holding = false; if (game) T.fire(game, false); };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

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

  // 標題和選關畫面的背景：機器人打第 8 關
  let demo = null;
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    const s = game || demo;
    if (!game && (!demo || (demo.result && demo.endT > 2.5))) { demo = T.createLevel(T.LEVELS[7], (clock * 10) | 0); demo.endT = 0; }
    const cur = game || demo;
    acc += dt; let n = 0;
    while (acc >= T.DT && n++ < 4) {
      acc -= T.DT;
      if (!game) T.bot(demo);
      if (mode !== 'ending' || !cur.result) T.step(cur, T.DT);
    }
    if (acc > 0.1) acc = 0;
    for (const e of cur.events) { renderer.onEvent(e, cur); if (game) audio.onEvent(e); }
    cur.events.length = 0;
    if (!game && demo.result) demo.endT += dt;
    if (game && (mode === 'play' || mode === 'ending')) {
      if (game.result && mode === 'play') { mode = 'ending'; endT = 0; release(); }
      if (mode === 'ending' && (endT += dt) > (game.result === 'win' ? 1.8 : 1.4)) finish();
    }
    renderer.render(cur, dt, clock);
    void s;
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  $('build').textContent = BUILD;
  renderer = T.createRenderer(canvas);
  $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame);

  // 給測試用
  window.__toy = { get game() { return game; }, get mode() { return mode; }, store, startLevel, get renderer() { return renderer; } };
})();
