// 公路小隊：畫面切換、輸入、存檔、商店、主迴圈
(function () {
  'use strict';
  const R = window.Runner;
  const BUILD = 'v6 · 2026-12-13';
  const $ = id => document.getElementById(id);

  // ---------- 存檔 ----------
  let playing = false, pendingReload = false;
  const store = ArcadeSave.open({
    prefix: 'runner', version: 2,
    defaults: () => ({ unlocked: 1, coins: 0, stars: {}, up: { squad: 0, power: 0 }, muted: false, plays: 0, cleared: false, control: 'drag' }),
    migrations: { 2: d => Object.assign({ control: 'drag' }, d) },   // v2：加操控方式（拖曳／傾斜）
    onExternalProgress: () => { if (playing) pendingReload = true; else location.reload(); },
  });
  const D = store.data;

  const SHOP = [
    { key: 'squad', name: '起始人數 +1', desc: lv => `開場 ${2 + lv} 人 → ${3 + lv} 人`, cost: lv => 30 + lv * 30, max: 10 },
    { key: 'power', name: '火力 +10%', desc: lv => `火力 ${100 + lv * 10}% → ${110 + lv * 10}%`, cost: lv => 40 + lv * 40, max: 10 },
  ];

  // ---------- 畫面 ----------
  const canvas = $('view');
  const audio = R.createAudio();
  const tilt = R.createTilt();
  const isTouch = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  audio.setMuted(D.muted);
  let art = null, renderer = null;
  let state = null, demo = null;
  let selLevel = Math.min(D.unlocked, R.MAX_LEVEL);
  let paused = false, resultShown = false, lastBullets = 0;
  const input = { targetX: 0, dragging: false, startPX: 0, startX: 0, keys: { left: false, right: false } };

  function show(id) {
    for (const s of ['loading', 'title', 'pause', 'result', 'shop', 'code']) $(s).classList.toggle('hidden', s !== id && !(id === 'shop' && s === 'title') && !(id === 'code' && s === 'title'));
    $('hud').classList.toggle('hidden', !(id === null || id === 'pause' || id === 'result'));
  }

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.add('hidden'), 1800);
  }

  function opts() { return { startSquad: 2 + D.up.squad, power: 1 + D.up.power * 0.1 }; }

  // ---------- 標題 ----------
  function renderTitle() {
    $('titleCoins').textContent = '💰 ' + D.coins;
    $('btnMute').textContent = D.muted ? '🔇' : '🔊';
    const box = $('levels'); box.innerHTML = '';
    for (let i = 1; i <= R.MAX_LEVEL; i++) {
      const b = document.createElement('button');
      const open = i <= D.unlocked;
      b.className = 'lv' + (open ? '' : ' lock') + (i === selLevel ? ' sel' : '');
      const st = D.stars[i] || 0;
      b.innerHTML = open ? `${i}<small>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</small>` : '🔒';
      b.disabled = !open;
      b.onclick = () => { audio.unlock(); audio.play.click(); selLevel = i; demo = R.createGame(i, opts()); renderTitle(); };
      box.append(b);
    }
    $('btnStart').textContent = `開始 第 ${selLevel} 關`;
    $('btnControl').classList.toggle('hidden', !isTouch || !tilt.supported());
    $('btnControl').textContent = D.control === 'tilt' ? '操控：傾斜 📱' : '操控：拖曳 ✋';
    $('backupTip').classList.toggle('hidden', !store.needsBackupReminder() || !!sessionStorage.getItem('runner.tipLater'));
  }

  function goTitle() {
    if (pendingReload) { location.reload(); return; }
    playing = false; paused = false; state = null;
    demo = R.createGame(selLevel, opts());
    renderTitle();
    show('title');
  }

  // 標題畫面上的正面小兵（呼吸＋眨眼）
  const heroCtx = $('hero').getContext('2d');
  function drawHero(t) {
    if (!art) return;
    const fr = art.allyFront.frames;
    const blink = (t % 3.6) > 3.45;
    const img = blink ? fr[4] : fr[Math.abs(Math.floor(t * 4)) % 4];
    heroCtx.clearRect(0, 0, 220, 220);
    const sq = 1 + Math.sin(t * 3) * 0.03;
    heroCtx.save();
    heroCtx.translate(110, 205); heroCtx.scale(2 - sq, sq);
    heroCtx.drawImage(img, -100, -200, 200, 200);
    heroCtx.restore();
  }

  // ---------- 開始／結束 ----------
  function start(level) {
    audio.unlock();
    selLevel = level;
    state = R.createGame(level, opts());
    input.targetX = 0; lastBullets = 0;
    playing = true; paused = false; resultShown = false;
    D.plays++; store.save({ progress: false });
    const useTilt = D.control === 'tilt' && tilt.enabled;
    $('hint').textContent = useTilt ? '← 傾斜手機移動 →' : '← 在下方左右拖曳 →';
    $('hint').classList.remove('hidden');
    if (useTilt) {
      setTimeout(() => tilt.calibrate(), 150);
      setTimeout(() => { if (playing && !tilt.receiving) { toast('沒收到傾斜訊號，先改用拖曳'); } }, 1800);
    }
    setTimeout(() => $('hint').classList.add('hidden'), 3500);
    show(null);
  }

  function finish() {
    resultShown = true;
    const win = state.phase === 'win';
    const stars = R.stars(state), coins = R.coins(state);
    D.coins += coins;
    if (win) {
      D.stars[state.level] = Math.max(D.stars[state.level] || 0, stars);
      if (state.level >= D.unlocked) D.unlocked = Math.min(R.MAX_LEVEL, state.level + 1);
      if (state.level === R.MAX_LEVEL) D.cleared = true;
    }
    store.save();
    $('resTitle').textContent = win ? (state.level === R.MAX_LEVEL ? '全部破關！' : '過關！') : '小隊全滅';
    $('resStars').innerHTML = win ? [1, 2, 3].map(i => `<span class="${i <= stars ? '' : 'off'}">⭐</span>`).join('') : '';
    $('resCard').innerHTML = win
      ? `剩下隊員 <b>${state.squad.n}</b><br>打倒敵人 <b>${state.killed}</b><br>獲得金幣 <b>+${coins}</b>`
      : `走到 <b>${Math.round(R.progress(state) * 100)}%</b>　差一點！<br>打倒敵人 <b>${state.killed}</b><br>獲得金幣 <b>+${coins}</b>`;
    const hasNext = win && state.level < R.MAX_LEVEL;
    $('btnNext').classList.toggle('hidden', !hasNext);
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    $('btnAgain').classList.toggle('primary', !hasNext);
    audio.play[win ? 'win' : 'lose']();
    if (coins > 0) setTimeout(() => audio.play.coin(), 600);
    show('result');
  }

  // ---------- 商店 ----------
  function renderShop() {
    $('shopCoins').textContent = '💰 ' + D.coins;
    const list = $('shopList'); list.innerHTML = '';
    for (const it of SHOP) {
      const lv = D.up[it.key] || 0, maxed = lv >= it.max, cost = it.cost(lv);
      const row = document.createElement('div'); row.className = 'up';
      row.innerHTML = `<div><div class="name">${it.name}</div><div class="desc">${maxed ? '已經升到最高' : it.desc(lv)}</div><div class="pips">${'●'.repeat(lv)}${'○'.repeat(it.max - lv)}</div></div>`;
      const b = document.createElement('button'); b.className = 'btn primary';
      b.textContent = maxed ? '滿級' : `💰 ${cost}`;
      b.disabled = maxed || D.coins < cost;
      b.onclick = () => {
        if (D.coins < cost || maxed) return;
        D.coins -= cost; D.up[it.key] = lv + 1; store.save();
        audio.play.coin(); renderShop(); renderTitle();
      };
      row.append(b); list.append(row);
    }
  }

  // ---------- 進度碼 ----------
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

  // ---------- 輸入 ----------
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (!playing || paused || !state) return;
    input.dragging = true; input.startPX = e.clientX; input.startX = input.targetX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!input.dragging || !renderer) return;
    input.targetX = input.startX + renderer.pxToMeters(e.clientX - input.startPX) * 1.8;
    input.targetX = Math.max(-R.ROAD_HALF, Math.min(R.ROAD_HALF, input.targetX));
  });
  const endDrag = () => { input.dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') input.keys.right = true;
    if (e.key === 'Escape' && playing) setPause(!paused);
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') input.keys.right = false;
  });

  function setPause(v) {
    if (!playing || resultShown) return;
    paused = v; show(v ? 'pause' : null);
    if (!v && tilt.enabled) tilt.calibrate();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing && !resultShown) setPause(true); });

  // ---------- 按鈕 ----------
  // 按鈕都是使用者點擊，iOS 的傾斜權限要在這裡要
  async function startWithControl(level) {
    if (D.control === 'tilt') {
      try { await tilt.enable(); }
      catch (e) { D.control = 'drag'; store.save({ progress: false }); toast(e.message); }
    }
    start(level);
  }
  $('btnStart').onclick = () => startWithControl(selLevel);
  $('btnControl').onclick = async () => {
    audio.unlock(); audio.play.click();
    if (D.control === 'tilt') { D.control = 'drag'; tilt.disable(); }
    else {
      try { await tilt.enable(); D.control = 'tilt'; toast('傾斜手機左右移動，開始時的角度就是正中間'); }
      catch (e) { toast(e.message); }
    }
    store.save({ progress: false }); renderTitle();
  };
  $('btnPause').onclick = () => setPause(true);
  $('btnResume').onclick = () => setPause(false);
  $('btnRetry').onclick = () => startWithControl(selLevel);
  $('btnQuit').onclick = goTitle;
  $('btnNext').onclick = () => startWithControl(Math.min(R.MAX_LEVEL, selLevel + 1));
  $('btnAgain').onclick = () => startWithControl(selLevel);
  $('btnHome').onclick = goTitle;
  $('btnShop').onclick = () => { audio.unlock(); renderShop(); show('shop'); };
  $('btnShopClose').onclick = () => show('title');
  $('btnCode').onclick = openCode;
  $('btnTipBackup').onclick = () => { openCode(); copyCode(); $('backupTip').classList.add('hidden'); };
  $('btnTipLater').onclick = () => { sessionStorage.setItem('runner.tipLater', '1'); $('backupTip').classList.add('hidden'); };
  $('btnCopy').onclick = copyCode;
  $('btnImport').onclick = () => {
    try {
      store.importCode($('codeIn').value);
      $('codeMsg').textContent = '匯入成功！';
      Object.assign(D, store.data);
      setTimeout(() => location.reload(), 600);
    } catch (e) { $('codeMsg').textContent = e.message; }
  };
  $('btnCodeClose').onclick = () => { renderTitle(); show('title'); };
  $('btnMute').onclick = () => { D.muted = !D.muted; audio.setMuted(D.muted); store.save({ progress: false }); renderTitle(); audio.unlock(); audio.play.click(); };
  $('build').textContent = BUILD;

  // ---------- 主迴圈 ----------
  let lastT = performance.now(), clock = 0;
  function frame(now) {
    requestAnimationFrame(frame);   // 先排下一幀：就算這一幀出錯，遊戲也不會整個停住
    try { tick(now); } catch (err) { console.error(err); }
  }

  function tick(now) {
    // 第一幀的時間戳可能比載入時記下的還早 → dt 會是負的，要擋掉（不然索引變負、整個迴圈停掉）
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (renderer) {
      if (playing && state) {
        if (!paused && !resultShown) {
          const kx = (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0);
          if (kx) input.targetX = Math.max(-R.ROAD_HALF, Math.min(R.ROAD_HALF, input.targetX + kx * 9 * dt));
          if (D.control === 'tilt' && !input.dragging) {
            const v = tilt.read(dt);
            if (v != null) input.targetX = v * R.ROAD_HALF;
          }
          let left = dt;
          while (left > 0) {
            const h = Math.min(1 / 60, left); left -= h;
            R.step(state, h, { targetX: input.targetX });
            renderer.handleEvents(state, audio.onEvent);
            state.events.length = 0;
          }
          if (state.bullets.length > lastBullets) audio.play.shoot();
          lastBullets = state.bullets.length;
          updateHud();
          if ((state.phase === 'win' || state.phase === 'lose') && state.endT > 1.3) finish();
        }
        renderer.render(state, paused ? 0 : dt);
      } else if (demo) {
        // 標題背景：小隊慢慢往前走
        demo.squad.z += dt * 4;
        for (const so of demo.soldiers) { so.z = demo.squad.z + so.oz; so.x = demo.squad.x + so.ox; so.phase += dt * 1.2; }
        renderer.render(demo, dt);
        drawHero(clock);
      }
    }
  }

  function updateHud() {
    $('hudLevel').textContent = `第 ${state.level} 關`;
    $('hudWeapon').textContent = R.WEAPONS[state.squad.weapon].name;
    $('hudProgress').style.width = (R.progress(state) * 100).toFixed(1) + '%';
    const boss = state.phase !== 'run';
    $('bossBar').classList.toggle('hidden', !boss);
    if (boss) $('hudBoss').style.width = (state.boss.hp / state.boss.maxHp * 100).toFixed(1) + '%';
  }

  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  R.art.bakeAll(window.devicePixelRatio || 1).then(a => {
    art = a;
    renderer = R.createRenderer(canvas, art);
    goTitle();
    requestAnimationFrame(frame);
  }).catch(err => {
    console.error(err);
    $('loading').innerHTML = '<div class="title-sm">載入失敗，請重新整理</div>';
  });

  // 給測試用
  window.__runner = { get state() { return state; }, start, store, get art() { return art; }, setTarget(x) { input.targetX = x; } };
})();
