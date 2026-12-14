// 紙塔大胃王：畫面切換（標題、選關、遊戲、結算）、拖曳主角、存檔、主迴圈
(function () {
  'use strict';
  const T = window.Tower;
  const BUILD = 'v1 · 2026-12-14';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數、最高戰力、聲音 ----------
  const store = ArcadeSave.open({
    prefix: 'paper-tower', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, bestPower: {}, plays: 0, wins: 0 }),
    onExternalProgress: () => location.reload(),
  });
  const D = store.data;
  const audio = T.createAudio(); audio.setMuted(D.muted);
  const canvas = $('view');
  const N = T.LEVELS.length;
  let renderer = null, game = null, mode = 'title', lvIdx = 0, endT = 0, dragging = false, lastHover = -1;

  const totalStars = () => Object.values(D.stars).reduce((a, b) => a + b, 0);
  const starStr = n => [0, 1, 2].map(k => k < n ? '<i>★</i>' : '★').join('');
  function toast(t, ms) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms || 1400); }

  // ---------- 畫面切換 ----------
  const SCREENS = ['title', 'levels', 'result'];
  function show(id) { for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); $('hud').classList.toggle('hidden', !(mode === 'play' || mode === 'ending')); }
  const muteText = () => '聲音：' + (D.muted ? '關' : '開');
  function renderTitle() {
    mode = 'title'; game = null; show('title');
    $('btnMute').textContent = muteText();
    const s = totalStars();
    $('titleStars').textContent = s ? `★ ${s} / ${N * 3}・已解鎖到第 ${Math.min(N, D.unlocked + 1)} 關` : '';
  }
  function renderLevels() {
    mode = 'levels'; game = null; show('levels');
    $('totStars').textContent = `★ ${totalStars()} / ${N * 3}`;
    $('grid').innerHTML = T.LEVELS.map((d, i) => i > D.unlocked
      ? `<button class="lv locked" disabled><b>${i + 1}</b><span class="st">🔒</span></button>`
      : `<button class="lv${i === D.unlocked ? ' cur' : ''}" data-i="${i}"><b>${i + 1}</b><span class="st">${starStr(D.stars[i] || 0)}</span></button>`).join('');
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i); } });

  function startLevel(i) {
    audio.unlock();
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = T.LEVELS[lvIdx];
    game = T.createLevel(def);
    mode = 'play'; dragging = false; show(null);
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    const h = $('hint');
    h.textContent = def.title; h.classList.remove('hidden');
    clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), 2600);
    D.plays++; store.save({ progress: false });
  }
  function finish() {
    mode = 'result';
    const win = game.result === 'win', st = win ? game.stars : 0;
    $('resTitle').textContent = win ? '整座塔都吞了！' : '被反吃了…';
    $('resTitle').className = 'rtitle ' + (win ? 'win' : 'lose');
    $('resStars').innerHTML = win ? [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('') : '';
    $('resStars').classList.toggle('hidden', !win);
    $('resStats').innerHTML = win
      ? `最終戰力 <b>${game.power}</b>${st < 3 ? `<br><small>換個順序，最高可以到 ${game.best}！<br>提示：藥水和寶劍什麼時候拿最划算？</small>` : '<br><small>最高戰力，完美！</small>'}`
      : `${game.reason}`;
    const last = lvIdx >= N - 1;
    $('btnNext').classList.toggle('hidden', !win);
    $('btnNext').textContent = last ? '全部過關！回選關' : '下一關 ▶';
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    $('btnAgain').classList.toggle('primary', !win);
    if (win) {
      D.wins++;
      D.stars[lvIdx] = Math.max(D.stars[lvIdx] || 0, st);
      D.bestPower[lvIdx] = Math.max(D.bestPower[lvIdx] || 0, game.power);
      if (lvIdx >= D.unlocked) D.unlocked = Math.min(N - 1, lvIdx + 1);
      store.save();
      audio.play.win(); for (let k = 0; k < st; k++) setTimeout(() => audio.play.star(k), 300 + k * 120);
    } else audio.play.lose();
    show('result');
  }

  $('btnPlay').onclick = () => { audio.unlock(); audio.play.click(); startLevel(D.unlocked); };
  $('btnLevels').onclick = () => { audio.unlock(); audio.play.click(); renderLevels(); };
  $('btnLvBack').onclick = () => { audio.play.click(); renderTitle(); };
  $('btnMute').onclick = () => { D.muted = !D.muted; audio.setMuted(D.muted); store.save({ progress: false }); audio.unlock(); $('btnMute').textContent = muteText(); };
  $('btnRetry').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnMenu').onclick = () => { audio.play.click(); renderLevels(); };
  $('btnNext').onclick = () => { audio.play.click(); if (lvIdx >= N - 1) renderLevels(); else startLevel(lvIdx + 1); };
  $('btnAgain').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnResMenu').onclick = () => { audio.play.click(); renderLevels(); };
  window.addEventListener('keydown', e => { if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx); });

  // ---------- 拖曳主角 ----------
  const canPlay = () => mode === 'play' && renderer && game && !game.result && !renderer.busy();
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (!canPlay()) return;
    if (renderer.hitHero(e.clientX, e.clientY)) {
      dragging = true; lastHover = -1; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      renderer.dragTo(e.clientX, e.clientY, game); audio.play.pick();
      $('hint').classList.add('hidden');
    } else toast('按住主角，拖到敵人身上', 1200);
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging || !game) return;
    const h = renderer.dragTo(e.clientX, e.clientY, game);
    if (h !== lastHover && h >= 0) { const pv = T.preview(game, h); pv === 'lose' ? audio.play.hoverBad() : audio.play.hoverOk(); }
    lastHover = h;
  });
  function release() {
    if (!dragging) return;
    dragging = false;
    const id = renderer.drop();
    if (id >= 0 && game && !game.result) T.move(game, id);
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', () => { dragging = false; renderer && renderer.drop(); });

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

  // 標題和選關畫面的背景：第 4 關自己慢慢玩（照最佳順序）
  let demo = null, demoT = 0, demoPath = [];
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) {
      if (!demo || demoT > 2.4 && demo.result) { demo = T.createLevel(T.LEVELS[3]); demoPath = T.solve(demo.def).path.slice(); demoT = 0; }
      demoT += dt;
      if (demoT > 1.4 && !demo.result && !renderer.busy() && demoPath.length) { T.move(demo, demoPath.shift()); demoT = demo.result ? 0 : 0.6; }
      for (const e of demo.events) renderer.onEvent(e, demo);
      demo.events.length = 0;
      renderer.render(demo, dt, clock);
      return;
    }
    if (mode === 'play' || mode === 'ending') {
      for (const e of game.events) { renderer.onEvent(e, game); audio.onEvent(e); }
      if (game.result && mode === 'play') { mode = 'ending'; endT = 0; }
      if (mode === 'ending' && (endT += dt) > (game.result === 'win' ? 1.6 : 1.5)) finish();
    }
    game.events.length = 0;
    renderer.render(game, dt, clock);
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  $('build').textContent = BUILD;
  renderer = T.createRenderer(canvas);
  $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame);

  // 給測試用
  window.__tower = { get game() { return game; }, get mode() { return mode; }, store, startLevel, get renderer() { return renderer; } };
})();
