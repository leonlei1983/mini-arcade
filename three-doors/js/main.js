// 古宅三扇門：畫面切換（標題、選關、遊戲、結算）、點門、限時條、存檔、主迴圈
(function () {
  'use strict';
  const D = window.Doors;
  const BUILD = 'v1 · 2026-12-14';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數與最快秒數、聲音 ----------
  const store = ArcadeSave.open({
    prefix: 'three-doors', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, bestTime: {}, plays: 0, wins: 0 }),
    onExternalProgress: () => location.reload(),
  });
  const S = store.data;
  const audio = D.createAudio(); audio.setMuted(S.muted);
  const canvas = $('view');
  const N = D.LEVELS.length;
  let renderer = null, game = null, mode = 'title', lvIdx = 0, endT = 0, attempt = 0, lastTick = -1;

  const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
  const starStr = n => [0, 1, 2].map(k => k < n ? '<i>★</i>' : '★').join('');
  function toast(t, ms) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms || 1400); }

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
    $('grid').innerHTML = D.LEVELS.map((d, i) => i > S.unlocked
      ? `<button class="lv locked" disabled><b>${i + 1}</b><span class="st">🔒</span></button>`
      : `<button class="lv${i === S.unlocked ? ' cur' : ''}" data-i="${i}"><b>${i + 1}</b><span class="st">${starStr(S.stars[i] || 0)}</span></button>`).join('');
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i, true); } });

  const RULE = { one: '門牌只有一塊說真話', none: '門牌全都說謊', all: '門牌全都說真話' };
  function stageHud() {
    const st = game.stages[game.stage];
    $('dots').innerHTML = game.stages.length > 1 ? game.stages.map((_, i) => `<i class="${i < game.stage ? 'on' : i === game.stage ? 'cur' : ''}"></i>`).join('') : '';
    $('rule').textContent = st.dark ? '燈滅了！' + RULE[st.truth] : '';
    $('rule').classList.toggle('hidden', !st.dark);
    $('timer').classList.toggle('hidden', !game.def.time);
  }
  function startLevel(i, fresh) {
    audio.unlock();
    if (fresh || i !== lvIdx) attempt = 0; else attempt++;
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = D.LEVELS[lvIdx];
    game = D.createLevel(def, attempt);
    mode = 'play'; show(null);
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    const h = $('hint');
    h.textContent = def.title; h.classList.toggle('hidden', !!def.stages[0].dark);   // 熄燈關已經有規則提示，不重複
    clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), 2200);
    stageHud();
    S.plays++; store.save({ progress: false });
  }
  function finish() {
    mode = 'result';
    const win = game.result === 'win', st = win ? game.stars : 0;
    $('resTitle').textContent = win ? '平安通過！' : '選錯門了…';
    $('resTitle').className = 'rtitle ' + (win ? 'win' : 'lose');
    $('resStars').innerHTML = win ? [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('') : '';
    $('resStars').classList.toggle('hidden', !win);
    const sec = game.t.toFixed(1), par = D.par(game.def);
    $('resStats').innerHTML = win
      ? `用了 ${sec} 秒${st < 3 ? `<br><small>${par} 秒內通過就是三星！</small>` : '<br><small>又快又準，三星！</small>'}`
      : `${game.reason}${game.outcome !== 'timeout' && !game.stages[game.stage].dark ? '<br><small>再看一次門縫的線索。重來時門的位置會換喔！</small>' : ''}`;
    const last = lvIdx >= N - 1;
    $('btnNext').classList.toggle('hidden', !win);
    $('btnNext').textContent = last ? '全部過關！回選關' : '下一關 ▶';
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    $('btnAgain').classList.toggle('primary', !win);
    if (win) {
      S.wins++;
      S.stars[lvIdx] = Math.max(S.stars[lvIdx] || 0, st);
      S.bestTime[lvIdx] = Math.min(S.bestTime[lvIdx] || 999, +sec);
      if (lvIdx >= S.unlocked) S.unlocked = Math.min(N - 1, lvIdx + 1);
      store.save();
      audio.play.win(); for (let k = 0; k < st; k++) setTimeout(() => audio.play.star(k), 300 + k * 120);
    } else audio.play.lose();
    show('result');
  }

  $('btnPlay').onclick = () => { audio.unlock(); audio.play.click(); startLevel(S.unlocked, true); };
  $('btnLevels').onclick = () => { audio.unlock(); audio.play.click(); renderLevels(); };
  $('btnLvBack').onclick = () => { audio.play.click(); renderTitle(); };
  $('btnMute').onclick = () => { S.muted = !S.muted; audio.setMuted(S.muted); store.save({ progress: false }); audio.unlock(); $('btnMute').textContent = muteText(); };
  $('btnRetry').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnMenu').onclick = () => { audio.play.click(); renderLevels(); };
  $('btnNext').onclick = () => { audio.play.click(); if (lvIdx >= N - 1) renderLevels(); else startLevel(lvIdx + 1, true); };
  $('btnAgain').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnResMenu').onclick = () => { audio.play.click(); renderLevels(); };
  window.addEventListener('keydown', e => {
    if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx);
    if (mode === 'play' && /^[1-4]$/.test(e.key) && renderer.phase === 'choose') D.pick(game, +e.key - 1);
  });

  // ---------- 點門 ----------
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (mode !== 'play' || !renderer || !game || game.result) return;
    const i = renderer.doorAt(e.clientX, e.clientY);
    if (i >= 0) { D.pick(game, i); $('hint').classList.add('hidden'); }
  });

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

  // 標題和選關畫面的背景：第 6 關，主角想一想後選對門
  let demo = null, demoT = 0;
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) {
      if (!demo || (demo.result && demoT > 2.5)) { demo = D.createLevel(D.LEVELS[5], Math.floor(clock)); demoT = 0; }
      demoT += dt;
      if (demoT > 2.2 && !demo.outcome && !demo.result && renderer.phase === 'choose') { const st = demo.stages[demo.stage]; D.pick(demo, st.doors.findIndex(d => D.SAFE[d.k])); demoT = 0; }
      for (const e of demo.events) renderer.onEvent(e, demo);
      demo.events.length = 0;
      renderer.render(demo, dt, clock);
      return;
    }
    if (mode === 'play' || mode === 'ending') {
      if (renderer.phase === 'choose') D.step(game, dt);
      for (const e of game.events) { renderer.onEvent(e, game); audio.onEvent(e); if (e.type === 'next') stageHud(); }
      if (game.def.time && mode === 'play') {
        const k = game.timeLeft / game.def.time;
        $('timerBar').style.transform = `scaleX(${Math.max(0, k)})`;
        $('timer').classList.toggle('low', k < 0.4);
        const sec = Math.ceil(game.timeLeft);
        if (k < 0.4 && sec !== lastTick && renderer.phase === 'choose') { lastTick = sec; audio.play.tick(); }
      }
      if (game.result && mode === 'play') { mode = 'ending'; endT = 0; }
      if (mode === 'ending' && (endT += dt) > (game.result === 'win' ? 1.4 : 1.9)) finish();
    }
    game.events.length = 0;
    renderer.render(game, dt, clock);
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  $('build').textContent = BUILD;
  renderer = D.createRenderer(canvas);
  renderer.setOnSafeDone(() => { if (game) D.advance(game); else if (demo) D.advance(demo); });
  $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame);

  // 給測試用
  window.__doors = { get game() { return game; }, get mode() { return mode; }, store, startLevel, get renderer() { return renderer; } };
})();
