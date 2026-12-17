// 白血球出動：輸入（搖桿／鍵盤）、畫面切換（標題、升級卡、寶箱、暫停、結算）、存檔、主迴圈
(function () {
  'use strict';
  const C = window.Cell;
  const BUILD = 'v8 · 2026-12-17';
  const $ = id => document.getElementById(id);

  // ---------- 存檔（只存局外：金幣、紀錄、夥伴、聲音；一局 6 分鐘不存中途） ----------
  const store = ArcadeSave.open({
    prefix: 'white-cell', version: 1,
    defaults: () => ({ muted: false, coins: 0, runs: 0, wins: 0, totalKills: 0, best: null, pals: { rbc: true }, pal: 'rbc', meta: {}, run: null }),
    onExternalProgress: () => location.reload(),
  });
  const D = store.data;
  const theme = C.theme || { sprites: {} };
  const audio = C.createAudio(); audio.setMuted(D.muted);
  const fx = C.createFx();
  const canvas = $('view');
  let renderer = null, game = null, mode = 'title';
  const iconUrl = key => { const s = theme.sprites[key]; return s && s.frames ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.frames[0]) : ''; };

  // ---------- 搖桿（同果凍點心舖定案：按任何地方控制、控制圈畫在下方、小白永遠在中間） ----------
  const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const keys = {};
  const JR = 52, DEAD = 0.12;
  function setVec(vx, vy) {
    const d = Math.hypot(vx, vy) / JR;
    const mag = Math.max(0, Math.min(1, (d - DEAD) / (1 - DEAD)));
    joy.kx = d > 1 ? vx / (d * JR) : vx / JR; joy.ky = d > 1 ? vy / (d * JR) : vy / JR;
    if (mag <= 0) { joy.dx = joy.dy = 0; return; }
    joy.dx = vx / (d * JR) * mag; joy.dy = vy / (d * JR) * mag;
  }
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    // 上一根手指的放開事件可能收不到（切 App、來電）：只要這次是唯一的手指就直接接手，不會卡住
    if (mode !== 'play' || (joy.active && !e.isPrimary)) return;
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    Object.assign(joy, { active: true, id: e.pointerId, ox: px, oy: py });
    setVec(0, 0);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const vx = px - joy.ox, vy = py - joy.oy, m = Math.hypot(vx, vy);
    if (m > JR) { joy.ox = px - vx / m * JR; joy.oy = py - vy / m * JR; }
    setVec(px - joy.ox, py - joy.oy);
  });
  const resetJoy = () => { joy.active = false; joy.dx = joy.dy = joy.kx = joy.ky = 0; };
  const endJoy = e => { if (e.pointerId === joy.id) resetJoy(); };
  canvas.addEventListener('pointerup', endJoy);
  canvas.addEventListener('pointercancel', endJoy);
  canvas.addEventListener('lostpointercapture', endJoy);
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const KEYMAP = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
  window.addEventListener('keydown', e => {
    if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = true; audio.unlock(); }
    if (mode === 'levelup' && ['1', '2', '3'].includes(e.key)) pickCard(+e.key - 1);
    if (e.key === 'Escape' && mode === 'play') openPause();
  });
  window.addEventListener('keyup', e => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = false; });
  function input() {
    const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (kx || ky) { const m = Math.hypot(kx, ky); return { x: kx / m, y: ky / m }; }
    return { x: joy.dx, y: joy.dy };
  }

  // ---------- 畫面切換 ----------
  const SCREENS = ['title', 'levelup', 'chest', 'pause', 'result'];
  function show(id) { for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); $('hud').classList.toggle('hidden', !game || id === 'title'); }
  function toast(msg, ms) { const t = $('toast'); t.innerHTML = msg; t.classList.remove('hidden'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.add('hidden'), ms || 1800); }
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const muteText = () => D.muted ? '聲音：關' : '聲音：開';

  function renderTitle() {
    mode = 'title'; game = null; show('title');
    const P = C.DATA.PALS;
    $('pals').innerHTML = Object.entries(P).map(([id, p]) => {
      const ok = D.pals[id];
      const how = { mini: '打倒小王解鎖', mid: '打倒中王解鎖', boss: '打倒大王解鎖' }[p.unlock] || '';
      return `<button class="pal ${D.pal === id ? 'on' : ''} ${ok ? '' : 'locked'}" data-id="${id}" title="${ok ? p.desc : how}"><img src="${iconUrl(p.sprite)}" alt="">${ok ? p.name.replace(/^.*?(小.+)$/, '$1') : '🔒 ' + how}</button>`;
    }).join('');
    for (const b of $('pals').querySelectorAll('.pal')) b.onclick = () => {
      const id = b.dataset.id;
      if (!D.pals[id]) { toast(P[id].name + '：' + ({ mini: '打倒小王', mid: '打倒中王', boss: '打倒大王' }[P[id].unlock]) + '就能解鎖'); return; }
      D.pal = id; store.save({ progress: false }); audio.play.click(); renderTitle(); toast(P[id].name + '：' + P[id].desc, 2400);
    };
    $('best').innerHTML = D.best ? `最佳：${D.best.win ? '🏆 打倒病毒王' : '撐了 ' + fmt(D.best.time)}・Lv${D.best.lv}・💥${D.best.kills}　｜　金幣 ${D.coins}` : '第一次出動！';
    $('btnMute').textContent = muteText();
    // 有沒打完的一局：顯示「繼續上一局」，原本的按鈕變成「開新的一局」
    const r = D.run;
    $('btnContinue').classList.toggle('hidden', !r);
    if (r) $('btnContinue').innerHTML = `繼續上一局<br><span class="small">${C.DATA.STAGES[r.stage || 0].name}・Lv ${r.level}・${fmt(r.t)}・💥${r.kills}</span>`;
    $('btnStart').textContent = r ? '開新的一局' : '出動！';
    $('btnStart').classList.toggle('big', !r); $('btnStart').classList.toggle('primary', !r);
  }
  function persistRun() { if (game && !game.over && (mode === 'play' || mode === 'levelup' || mode === 'chest' || mode === 'pause')) { D.run = C.serialize(game); store.save({ progress: false }); } }
  $('btnContinue').onclick = () => {
    audio.unlock(); audio.play.click();
    try { game = C.restore(D.run, Date.now() % 1e6); } catch (e) { console.error(e); D.run = null; store.save({ progress: false }); renderTitle(); toast('上一局的存檔讀不到，開新的一局吧'); return; }
    mode = 'play'; show(null); lastLv = 0; toast('接著上一局！');
  };
  function start() {
    audio.unlock(); audio.play.click();
    D.run = null;
    game = C.createGame({ seed: Date.now() % 1e6, pal: D.pals[D.pal] ? D.pal : 'rbc', meta: D.meta });
    mode = 'play'; show(null); lastLv = 0;
  }
  $('btnStart').onclick = start;
  $('btnAgain').onclick = start;
  $('btnHome').onclick = () => { audio.play.click(); renderTitle(); };
  const toggleMute = () => { D.muted = !D.muted; audio.setMuted(D.muted); store.save({ progress: false }); $('btnMute').textContent = $('btnMute2').textContent = muteText(); };
  $('btnMute').onclick = toggleMute; $('btnMute2').onclick = toggleMute;

  // 升級選卡
  function showCards() {
    mode = 'levelup';   // 不重設搖桿：手指還按著的話，選完卡繼續走
    $('lvTitle').textContent = `升級！Lv ${game.level - game.pendingLv + 1}`;
    $('cards').innerHTML = game.choice.cards.map((c, i) => {
      const ev = c.kind === 'weapon' && c.lv === 5 && C.DATA.WEAPONS[c.id].pair ? `<br>滿級＋${C.DATA.PASSIVES[C.DATA.WEAPONS[c.id].pair].name} → 寶箱進化成「${C.DATA.WEAPONS[c.id].evo.name}」` : '';
      const tag = c.isNew ? '<span class="tag new">新</span>' : c.lv ? `<span class="tag">Lv ${c.lv}</span>` : '';
      return `<button class="card" data-i="${i}"><img src="${iconUrl(c.icon)}" alt=""><div><div class="nm">${c.name}${tag}</div><div class="ds">${c.desc}${ev}</div></div></button>`;
    }).join('');
    for (const b of $('cards').querySelectorAll('.card')) b.onclick = () => pickCard(+b.dataset.i);
    show('levelup');
  }
  function pickCard(i) {
    if (mode !== 'levelup' || !game.choice) return;
    audio.play.click(); C.choose(game, i); flushEvents();
    mode = 'play'; show(null);
  }
  // 寶箱
  function showChest(res) {
    mode = 'chest';
    if (res.kind === 'evolve') { $('chestIcon').src = iconUrl(res.icon); $('chestText').innerHTML = `${res.from} 進化成<br><span style="color:#e08a00;font-size:24px">${res.name}</span>！`; }
    else { $('chestIcon').src = iconUrl(res.card.icon); $('chestText').innerHTML = `${res.card.name}${res.card.lv ? ' Lv ' + res.card.lv : ''}<br><span style="font-size:14px">＋金幣 8</span>`; }
    show('chest');
  }
  $('btnChest').onclick = () => { audio.play.click(); C.closeChest(game); mode = 'play'; show(null); };
  // 暫停
  function openPause() {
    if (mode !== 'play') return;
    mode = 'pause'; resetJoy();
    const W = Object.entries(game.weapons).map(([id, w]) => `${C.DATA.WEAPONS[id].name} ${w.evo ? '★進化' : 'Lv' + w.lv}`).join('、');
    const P = Object.entries(game.passives).map(([id, lv]) => `${C.DATA.PASSIVES[id].name} Lv${lv}`).join('、');
    $('pauseStats').innerHTML = `${C.DATA.STAGES[game.stage].name}・Lv ${game.level}・${fmt(game.t)}<br>武器：${W}<br>能力：${P || '無'}`;
    $('btnMute2').textContent = muteText();
    show('pause');
  }
  $('btnPause').onclick = () => { audio.play.click(); openPause(); };
  $('btnResume').onclick = () => { audio.play.click(); mode = 'play'; show(null); };
  $('btnQuit').onclick = () => { game.over = 'lose'; finish(); };
  $('btnHomeP').onclick = () => { persistRun(); audio.play.click(); renderTitle(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') openPause(); persistRun(); } });
  window.addEventListener('pagehide', persistRun);

  // 結算：金幣、紀錄、夥伴解鎖
  function finish() {
    mode = 'result';
    D.run = null;
    const win = game.over === 'win', coins = C.runCoins(game);
    D.coins += coins; D.runs++; D.totalKills += game.kills; if (win) D.wins++;
    const rec = { win, time: Math.round(game.t), lv: game.level, kills: game.kills };
    if (!D.best || (win && !D.best.win) || (win === D.best.win && (win ? rec.time < D.best.time : rec.time > D.best.time))) D.best = rec;
    const newPals = [];
    for (const [id, p] of Object.entries(C.DATA.PALS)) if (!D.pals[id] && p.unlock && game.unlocked[p.unlock]) { D.pals[id] = true; newPals.push(p.name); }
    store.save();
    $('resTitle').textContent = win ? '🏆 打倒病毒王！' : '小白累倒了…';
    $('resStats').innerHTML = `撐了 <b>${fmt(game.t)}</b>・${C.DATA.STAGES[game.stage].name} Lv <b>${game.level}</b><br>打倒細菌 <b>${game.kills}</b> 隻<br>金幣 <b>+${coins}</b>（共 ${D.coins}）` +
      (newPals.length ? `<br><span style="color:#3fbf7f">新夥伴解鎖：${newPals.join('、')}！</span>` : '');
    show('result');
  }

  // ---------- 事件 → 特效、音效、提示 ----------
  let lastLv = 0;
  function flushEvents() {
    for (const e of game.events) {
      fx.onEvent(e, game.hero); audio.onEvent(e);
      if (e.type === 'evolveHero') toast(`✨ 進化！${e.name}<br><span style="font-size:14px">${e.bonus}</span>`, 2600);
      if (e.type === 'warn') { $('warn').textContent = e.text; $('warn').classList.remove('hidden'); setTimeout(() => $('warn').classList.add('hidden'), 3000); }
    }
    game.events.length = 0;
  }

  // ---------- 主迴圈 ----------
  let lastT = performance.now(), clock = 0, acc = 0, saveT = 0;
  // 出錯時在畫面左下角顯示紅字（手機看不到主控台，截圖給我們看就知道哪裡壞）
  let errShown = 0;
  function showErr(err) {
    console.error(err);
    if (errShown++ > 3) return;
    const el = $('errbox'); el.classList.remove('hidden');
    el.textContent += `${BUILD}｜${err && err.message || err}｜${(err && err.stack || '').split('\n')[1] || ''}\n`;
  }
  window.addEventListener('error', e => showErr(e.error || e.message));
  function frame(now) { requestAnimationFrame(frame); try { tick(now); } catch (err) { showErr(err); } }
  // 手機瀏覽器有時會收回畫布的顯示記憶體（畫面整片空掉）：收回後重新烘圖、重畫
  canvas.addEventListener('contextlost', e => { e.preventDefault(); console.warn('canvas context lost'); });
  canvas.addEventListener('contextrestored', () => {
    C.art.loadAll(theme, artRes()).then(art => { renderer = C.createRenderer(canvas, art, theme, fx); toast('畫面已恢復'); });
  });
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) { drawTitleBg(dt); return; }
    if (mode === 'play') {
      if (fx.takeStop(dt)) { /* 打擊停頓：畫面照畫，邏輯暫停一下 */ }
      else {
        acc += dt;
        const inp = input();
        let n = 0;
        while (acc >= 1 / 60 && n++ < 4) { acc -= 1 / 60; C.step(game, 1 / 60, inp); flushEvents(); if (game.choice || game.chestOpen || game.over) break; }
        if (acc > 0.1) acc = 0;
      }
      if (game.over) { setTimeout(finish, game.over === 'win' ? 1200 : 700); mode = 'ending'; }
      else if (game.choice) showCards();
      else if (game.chestOpen) showChest(game.chestOpen);
    }
    if (mode !== 'play' && mode !== 'ending') acc = 0;
    // HUD
    $('xpFill').style.width = (game.xp / game.xpNext * 100).toFixed(1) + '%';
    if (game.level !== lastLv) { $('hudLv').textContent = `Lv ${game.level}`; lastLv = game.level; }
    $('hudTime').textContent = fmt(game.t);
    $('hudKills').textContent = '💥 ' + game.kills;
    const b = game.boss && game.boss.hp > 0 ? game.boss : null;
    $('bossBar').classList.toggle('hidden', !b);
    if (b) { $('bossName').textContent = C.DATA.ENEMIES[b.type].name; $('bossFill').style.width = (b.hp / b.maxHp * 100).toFixed(1) + '%'; }
    // 特效一律用真實時間跑：暫停（升級卡、寶箱）時閃白才會淡掉。
    // （之前暫停時傳 0，進化閃白被凍住，升級卡後面整片白——使用者 12-13：「拿到獎勵畫面全白」）
    renderer.render(game, dt, clock, { joy });
    if ((saveT += dt) > 5) { saveT = 0; persistRun(); }
  }
  // 標題畫面背景：一個假的小場景慢慢跑（不計分）
  let demo = null;
  function drawTitleBg(dt) {
    if (!demo) { demo = C.createGame({ seed: 3, pal: 'rbc' }); demo.weapons.bubble = { lv: 3, cd: 0 }; demo.weapons.fever = { lv: 2, cd: 0 }; }
    if (demo.choice) C.choose(demo, 0);
    if (demo.chestOpen) C.closeChest(demo);
    demo.hero.hp = demo.hero.maxHp;
    C.step(demo, Math.min(dt, 1 / 30), { x: Math.cos(clock * 0.3), y: Math.sin(clock * 0.21) * 0.6 });
    for (const e of demo.events) fx.onEvent(e, demo.hero);
    demo.events.length = 0;
    renderer.render(demo, dt, clock, {});
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  function artRes() { return Math.min(2.5, window.devicePixelRatio || 1) * 1.15; }
  $('build').textContent = BUILD;
  C.art.loadAll(theme, artRes()).then(art => {
    renderer = C.createRenderer(canvas, art, theme, fx);
    $('loading').classList.add('hidden');
    renderTitle();
    requestAnimationFrame(frame);
  }).catch(err => { console.error(err); $('loading').innerHTML = '<div class="title-sm">載入失敗，請重新整理</div>'; });

  // 給測試用
  window.__cell = { get game() { return game; }, get mode() { return mode; }, store, start, pickCard, setJoy(x, y) { joy.dx = x; joy.dy = y; }, fx };
})();
