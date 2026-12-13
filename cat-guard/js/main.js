// 黑貓保衛戰：畫面切換、畫線輸入、存檔、主迴圈
(function () {
  'use strict';
  const G = window.Guard;
  const M = window.Matter;
  const BUILD = 'v3 · 2026-12-13';
  const N = G.LEVELS.length;
  const $ = id => document.getElementById(id);

  // ---------- 存檔 ----------
  let playing = false, pendingReload = false;
  const store = ArcadeSave.open({
    prefix: 'cat-guard', version: 1,
    defaults: () => ({ unlocked: 1, stars: {}, muted: false, plays: 0, cleared: false }),
    onExternalProgress: () => { if (playing) pendingReload = true; else location.reload(); },
  });
  const D = store.data;

  // ---------- 狀態 ----------
  const canvas = $('view');
  const audio = G.createAudio();
  audio.setMuted(D.muted);
  let art = null, renderer = null;
  let game = null, demo = null, selLevel = Math.min(D.unlocked, N);
  let paused = false, resultShown = false, endT = 0, showHint = false, lastSec = 99, seed = 1;
  let pointerId = null;

  function show(id) {
    for (const s of ['loading', 'title', 'pause', 'result', 'code']) $(s).classList.toggle('hidden', s !== id && !(id === 'code' && s === 'title'));
    $('hud').classList.toggle('hidden', !(id === null || id === 'pause' || id === 'result'));
  }
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.add('hidden'), 1600);
  }
  const totalStars = () => Object.values(D.stars).reduce((a, b) => a + b, 0);

  // ---------- 標題 ----------
  function renderTitle() {
    $('titleStars').textContent = `⭐ ${totalStars()} / ${N * 3}`;
    $('btnMute').textContent = D.muted ? '🔇' : '🔊';
    const box = $('levels'); box.innerHTML = '';
    for (let i = 1; i <= N; i++) {
      const b = document.createElement('button');
      const open = i <= D.unlocked;
      b.className = 'lv' + (open ? '' : ' lock') + (i === selLevel ? ' sel' : '');
      const st = D.stars[i] || 0;
      b.innerHTML = open ? `${i}<small>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</small>` : '🔒';
      b.disabled = !open;
      b.onclick = () => { audio.unlock(); audio.play.click(); selLevel = i; demo = G.createGame(G.LEVELS[i - 1], M); renderTitle(); };
      box.append(b);
    }
    $('btnStart').textContent = `開始 第 ${selLevel} 關`;
    $('backupTip').classList.toggle('hidden', !store.needsBackupReminder() || !!sessionStorage.getItem('cat-guard.tipLater'));
  }
  function goTitle() {
    if (pendingReload) { location.reload(); return; }
    playing = false; paused = false; game = null; audio.setBuzz(0);
    demo = G.createGame(G.LEVELS[selLevel - 1], M);
    renderTitle(); show('title');
  }

  const heroCtx = $('hero').getContext('2d');
  function drawHero(t) {
    if (!art) return;
    const blink = (t % 3.4) > 3.25;
    const img = blink ? art.hero[1] : art.hero[0];
    heroCtx.clearRect(0, 0, 240, 200);
    const sq = 1 + Math.sin(t * 2.6) * 0.025;
    heroCtx.save(); heroCtx.translate(120, 196); heroCtx.scale(2 - sq, sq);
    heroCtx.drawImage(img, -100, -196, 200, 200);
    heroCtx.restore();
  }

  // ---------- 開始／結束 ----------
  function start(level, hint) {
    audio.unlock();
    selLevel = level;
    seed = (seed * 16807 + 11) % 2147483647;
    game = G.createGame(G.LEVELS[level - 1], M, { seed });
    playing = true; paused = false; resultShown = false; endT = 0; showHint = !!hint; lastSec = 99;
    D.plays++; store.save({ progress: false });
    const lv = G.LEVELS[level - 1];
    $('banner').innerHTML = '畫一條線保護黑貓！' + (lv.hint ? `<small>${lv.hint}</small>` : '');
    placeBanner(lv);
    $('banner').classList.remove('hidden');
    $('hudTimer').classList.add('hidden');
    $('hudLevel').textContent = `第 ${level} 關`;
    show(null);
  }

  // 提示文字放在這關空的高度（避開蜂窩、貓、提示線）
  function placeBanner(lv) {
    const busy = [lv.hive.y, ...lv.cats.map(c => c.y), ...(lv.solution || []).map(p => p[1])];
    const y = [380, 300, 440, 220, 520].find(y => busy.every(b => Math.abs(b - y) > 70)) || 380;
    const r = canvas.getBoundingClientRect();
    $('banner').style.top = (renderer.toScreen(0, y).y - 20) + 'px';
    $('banner').style.bottom = 'auto';
  }

  function finish() {
    resultShown = true; audio.setBuzz(0);
    const win = game.phase === 'win';
    const stars = game.stars(), lvNo = selLevel;
    if (win) {
      D.stars[lvNo] = Math.max(D.stars[lvNo] || 0, stars);
      if (lvNo >= D.unlocked) D.unlocked = Math.min(N, lvNo + 1);
      if (lvNo === N) D.cleared = true;
      store.save();
    }
    const why = { sting: '黑貓被叮到了！', lava: '掉進岩漿了！', spike: '踩到尖刺了！', fall: '黑貓掉下去了！' }[game.why] || '失敗了';
    $('resTitle').textContent = win ? (lvNo === N ? '全部破關！' : '過關！') : why;
    $('resStars').innerHTML = win ? [1, 2, 3].map(i => `<span class="${i <= stars ? '' : 'off'}">⭐</span>`).join('') : '';
    const used = Math.round(game.inkUsed / game.inkMax * 100);
    $('resCard').innerHTML = win ? `用了 <b>${used}%</b> 的墨水<br><small>${stars < 3 ? '再省一點墨水就能拿 3 星' : '墨水用得很省！'}</small>` : `撐了 <b>${(G.LEVELS[lvNo - 1].timer || 10) - Math.ceil(game.timeLeft)}</b> 秒<br><small>線要把蜜蜂擋在外面</small>`;
    const hasNext = win && lvNo < N;
    $('btnNext').classList.toggle('hidden', !hasNext);
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    $('btnAgain').classList.toggle('primary', !hasNext);
    $('btnShowHint').classList.toggle('hidden', win);
    audio.play[win ? 'win' : 'lose']();
    show('result');
  }

  function setPause(v) {
    if (!playing || resultShown) return;
    paused = v; show(v ? 'pause' : null);
    if (v) audio.setBuzz(0);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing && !resultShown && game && game.phase === 'run') setPause(true); });

  // ---------- 畫線 ----------
  function worldOf(e) {
    const r = canvas.getBoundingClientRect();
    return renderer.toWorld(e.clientX - r.left, e.clientY - r.top);
  }
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (!playing || paused || !game || game.phase !== 'draw' || pointerId !== null) return;
    const p = worldOf(e);
    if (!game.beginLine(p.x, p.y)) { toast('這裡不能畫，換個空的地方'); audio.play.blocked(); return; }
    pointerId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    $('banner').classList.add('hidden');
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== pointerId || !game || !game.drawing) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (list.length ? list : [e])) { const p = worldOf(ev); game.extendLine(p.x, p.y); }
    if (!game.drawing.blocked) audio.play.pen();
  });
  const endDraw = e => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (!game || !game.drawing) return;
    if (!game.endLine()) {
      game.inkUsed = 0;
      toast('線太短了，再畫一次');
      $('banner').classList.remove('hidden');
    } else showHint = false;
  };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);

  // ---------- 按鈕 ----------
  $('btnStart').onclick = () => start(selLevel);
  $('btnPause').onclick = () => setPause(true);
  $('btnResume').onclick = () => setPause(false);
  $('btnRetry').onclick = () => start(selLevel);
  $('btnRestart').onclick = () => { audio.play.click(); start(selLevel, showHint); };
  $('btnHint').onclick = () => {
    audio.play.click();
    if (game && game.phase === 'draw' && !game.drawing) { showHint = !showHint; return; }
    start(selLevel, true);
  };
  $('btnQuit').onclick = goTitle;
  $('btnNext').onclick = () => start(Math.min(N, selLevel + 1));
  $('btnAgain').onclick = () => start(selLevel);
  $('btnShowHint').onclick = () => start(selLevel, true);
  $('btnHome').onclick = goTitle;
  $('btnCode').onclick = openCode;
  $('btnTipBackup').onclick = () => { openCode(); copyCode(); $('backupTip').classList.add('hidden'); };
  $('btnTipLater').onclick = () => { sessionStorage.setItem('cat-guard.tipLater', '1'); $('backupTip').classList.add('hidden'); };
  $('btnCopy').onclick = copyCode;
  $('btnImport').onclick = () => {
    try {
      store.importCode($('codeIn').value);
      $('codeMsg').textContent = '匯入成功！';
      setTimeout(() => location.reload(), 600);
    } catch (e) { $('codeMsg').textContent = e.message; }
  };
  $('btnCodeClose').onclick = () => { renderTitle(); show('title'); };
  $('btnMute').onclick = () => { D.muted = !D.muted; audio.setMuted(D.muted); store.save({ progress: false }); renderTitle(); audio.unlock(); audio.play.click(); };
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && playing) setPause(!paused); if (e.key === 'r' && playing) start(selLevel); });
  $('build').textContent = BUILD;

  function openCode() {
    $('codeOut').value = store.exportCode();
    $('codeIn').value = ''; $('codeMsg').textContent = '';
    show('code');
  }
  async function copyCode() {
    const text = $('codeOut').value;
    try { await navigator.clipboard.writeText(text); $('codeMsg').textContent = '已複製，貼到備忘錄存起來吧！'; }
    catch (e) { $('codeOut').select(); $('codeMsg').textContent = '請長按上面的文字，手動複製。'; }
  }

  // ---------- 主迴圈 ----------
  let lastT = performance.now(), clock = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);   // 先排下一幀：就算這一幀出錯，遊戲也不會整個停住
    try { tick(now); } catch (err) { console.error(err); }
  }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));   // 第一幀時間戳可能比載入時早 → 擋掉負的
    lastT = now; clock += dt;
    if (!renderer) return;
    if (playing && game) {
      if (!paused && !resultShown) {
        acc += dt;
        while (acc >= 1 / 60) {
          acc -= 1 / 60;
          game.step(1000 / 60);
          for (const e of game.events) { audio.onEvent(e); renderer.addFx(e); }
          game.events.length = 0;
        }
        if (game.phase !== 'draw') {
          const sec = Math.ceil(game.timeLeft);
          $('hudTimer').classList.toggle('hidden', game.phase !== 'run');
          $('hudTimer').textContent = sec;
          if (game.phase === 'run' && sec < lastSec) { if (sec <= 3 && sec > 0) audio.play.tick(); lastSec = sec; }
        }
        audio.setBuzz(game.phase === 'run' || game.phase === 'lose' ? game.bees.length : 0);
        const left = Math.max(0, 1 - game.inkUsed / game.inkMax);
        $('hudInk').style.width = (left * 100).toFixed(1) + '%';
        $('hudInk').classList.toggle('low', left < 0.2);
        if (game.phase === 'win' || game.phase === 'lose') { endT += dt; if (endT > (game.phase === 'win' ? 1.1 : 1.4)) finish(); }
      }
      renderer.render(game, paused ? 0 : dt, clock, { hint: showHint });
    } else if (demo) {
      renderer.render(demo, dt, clock);
      drawHero(clock);
    }
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  G.art.bakeAll(window.devicePixelRatio || 1).then(a => {
    art = a;
    renderer = G.createRenderer(canvas, art);
    goTitle();
    requestAnimationFrame(frame);
  }).catch(err => {
    console.error(err);
    $('loading').innerHTML = '<div class="title-sm">載入失敗，請重新整理</div>';
  });

  // 給測試用
  window.__cat = {
    get game() { return game; }, start, store, get art() { return art; },
    // 關卡座標 → 頁面座標（測試用滑鼠畫線）
    toPage(x, y) { const r = canvas.getBoundingClientRect(), p = renderer.toScreen(x, y); return { x: r.left + p.x, y: r.top + p.y }; },
  };
})();
