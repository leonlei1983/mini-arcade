// 果凍點心舖：輸入（搖桿／鍵盤）、存檔、主迴圈
(function () {
  'use strict';
  const S = window.Shop;
  const BUILD = 'v8 · 2026-12-12';
  const $ = id => document.getElementById(id);

  // ---------- 存檔 ----------
  const store = ArcadeSave.open({
    prefix: 'jelly-shop', version: 1,
    defaults: () => ({ game: null, muted: false, control: 'fixed', camera: 'center' }),
    onExternalProgress: () => location.reload(),
  });
  const D = store.data;

  const theme = S.theme || { sprites: {} };
  const audio = S.createAudio();
  audio.setMuted(D.muted);
  const canvas = $('view');
  let game = S.createGame(D.game, Date.now() % 100000);
  let renderer = null;

  function persist(progress) { D.game = S.serialize(game); store.save(progress ? undefined : { progress: false }); }

  // ---------- 搖桿 ----------
  const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const keys = {};
  // 兩種控制方式（選單可切換）：
  //  fixed：固定控制器，只有按在畫面下方圓圈裡才算；拉超過圓圈，小圓點停在邊上（照樣全速）
  //  float：原本的，按畫面任何地方都行，中心是按下去的位置
  // 速度：圓心附近 12% 是死區，之後線性放大到 100%（通用的「放射狀死區」做法，邊界不會突然跳）
  const JR = 52, DEAD = 0.12;
  function joyBase() { const c = canvas.getBoundingClientRect(); return { x: c.width / 2, y: c.height - Math.max(18, renderer ? renderer.safeBottom() : 0) - 72 }; }
  function setVec(vx, vy) {
    const d = Math.hypot(vx, vy) / JR;
    const mag = Math.max(0, Math.min(1, (d - DEAD) / (1 - DEAD)));
    joy.kx = d > 1 ? vx / (d * JR) : vx / JR; joy.ky = d > 1 ? vy / (d * JR) : vy / JR;   // 小圓點位置（畫圖用）
    if (mag <= 0) { joy.dx = joy.dy = 0; return; }
    joy.dx = vx / (d * JR) * mag; joy.dy = vy / (d * JR) * mag;
  }
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (joy.active) return;
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (D.control === 'fixed') {
      const b = joyBase();
      if (Math.hypot(px - b.x, py - b.y) > JR + 34) return;   // 不在圓圈附近：不算
      Object.assign(joy, { active: true, id: e.pointerId, ox: b.x, oy: b.y });
    } else Object.assign(joy, { active: true, id: e.pointerId, ox: px, oy: py });
    setVec(px - joy.ox, py - joy.oy);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const r = canvas.getBoundingClientRect();
    setVec(e.clientX - r.left - joy.ox, e.clientY - r.top - joy.oy);
  });
  const endJoy = e => { if (e.pointerId === joy.id) { joy.active = false; joy.dx = joy.dy = joy.kx = joy.ky = 0; } };
  canvas.addEventListener('pointerup', endJoy);
  canvas.addEventListener('pointercancel', endJoy);
  const KEYMAP = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
  window.addEventListener('keydown', e => { if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = true; audio.unlock(); } });
  window.addEventListener('keyup', e => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = false; });
  function input() {
    const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (kx || ky) { const m = Math.hypot(kx, ky); return { x: kx / m, y: ky / m }; }
    return { x: joy.dx, y: joy.dy };
  }

  // ---------- 選單 ----------
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.add('hidden'), 1800); }
  function openMenu() {
    persist(true);
    $('menuTitle').textContent = theme.name || '果凍點心舖';
    const n = Object.keys(game.unlocked).length, lv = Object.values(game.levels).reduce((a, b) => a + b, 0);
    $('stats').innerHTML = `解鎖 <b>${n}</b> / ${S.PADS.length}　打倒史萊姆 <b>${game.killed}</b><br>賣出布丁 <b>${game.served}</b>　每個 <b>${S.priceOf(game)}</b> 金幣` + (lv ? '<br>續玩升級 <b>' + lv + '</b> 次' : '');
    $('btnMute').textContent = D.muted ? '音效：關' : '音效：開';
    renderSettings();
    $('codeOut').value = store.exportCode(); $('codeIn').value = ''; $('codeMsg').textContent = '';
    $('btnReset').classList.remove('armed'); $('btnReset').textContent = '重新開始';
    $('menu').classList.remove('hidden');
  }
  function renderSettings() {
    $('btnControl').textContent = D.control === 'fixed' ? '控制：固定在下方圓圈' : '控制：按畫面任何地方';
    $('btnCamera').textContent = D.camera === 'center' ? '鏡頭：角色永遠在中間' : '鏡頭：到地圖邊會停住';
  }
  $('btnControl').onclick = () => { D.control = D.control === 'fixed' ? 'float' : 'fixed'; store.save({ progress: false }); renderSettings(); };
  $('btnCamera').onclick = () => { D.camera = D.camera === 'center' ? 'clamp' : 'center'; store.save({ progress: false }); renderSettings(); };
  $('btnMenu').onclick = () => { audio.play.click(); openMenu(); };
  $('btnMenuClose').onclick = () => $('menu').classList.add('hidden');
  $('btnMute').onclick = () => { D.muted = !D.muted; audio.setMuted(D.muted); store.save({ progress: false }); $('btnMute').textContent = D.muted ? '音效：關' : '音效：開'; };
  $('btnCopy').onclick = async () => {
    try { await navigator.clipboard.writeText($('codeOut').value); $('codeMsg').textContent = '已複製，貼到備忘錄存起來吧！'; }
    catch (e) { $('codeOut').select(); $('codeMsg').textContent = '請長按上面的文字，手動複製。'; }
  };
  // 重新開始：按兩次才算數；舊進度另存一份（mini-arcade.jelly-shop.before-reset）以防按錯
  $('btnReset').onclick = () => {
    const b = $('btnReset');
    if (!b.classList.contains('armed')) {
      b.classList.add('armed'); b.textContent = '確定要從頭玩？再按一次';
      clearTimeout(b.tm); b.tm = setTimeout(() => { b.classList.remove('armed'); b.textContent = '重新開始'; }, 3000);
      return;
    }
    try { localStorage.setItem('mini-arcade.jelly-shop.before-reset', JSON.stringify(S.serialize(game))); } catch (e) { /* 空間不足也照樣重來 */ }
    game = S.createGame(null, Date.now() % 100000);
    persist(true);
    location.reload();
  };
  $('btnImport').onclick = () => {
    try { store.importCode($('codeIn').value); $('codeMsg').textContent = '匯入成功！'; setTimeout(() => location.reload(), 600); }
    catch (e) { $('codeMsg').textContent = e.message; }
  };
  $('build').textContent = BUILD;
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(true); });
  window.addEventListener('pagehide', () => persist(true));

  // ---------- 主迴圈 ----------
  let lastT = performance.now(), clock = 0, acc = 0, saveT = 0, lastGoal = '';
  function frame(now) {
    requestAnimationFrame(frame);
    try { tick(now); } catch (err) { console.error(err); }
  }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer || !$('menu').classList.contains('hidden')) return;
    acc += dt;
    const inp = input();
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      S.step(game, 1 / 60, inp);
      for (const e of game.events) {
        audio.onEvent(e); renderer.onEvent(e);
        if (e.type === 'unlock') { persist(true); const p = S.PADS.concat(S.REPEAT).find(p => p.id === e.id); if (p && p.desc) toast(p.desc); if (e.id === 'turret3') setTimeout(() => toast('主線全部解鎖！接下來可以一直升級'), 1900); }
      }
      game.events.length = 0;
    }
    saveT += dt;
    if (saveT > 5) { saveT = 0; persist(false); }
    const goal = S.goal(game);
    const gt = goal ? goal.text : '';
    if (gt !== lastGoal) { $('goal').textContent = gt; lastGoal = gt; }
    $('hudCoins').textContent = '🪙 ' + game.wallet;
    $('hudBag').textContent = `背包 ${game.hero.stack.length}/${S.capOf(game)}`;
    renderer.render(game, dt, clock, { goal, joy, fixedJoy: D.control === 'fixed' ? joyBase() : null, camCenter: D.camera === 'center' });
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  S.art.loadAll(theme, Math.min(2.5, window.devicePixelRatio || 1) * 1.3).then(art => {
    renderer = S.createRenderer(canvas, art, theme);
    $('loading').classList.add('hidden'); $('hud').classList.remove('hidden');
    if (D.game && (D.game.served || D.game.killed)) toast('歡迎回來，接著上次的進度');
    requestAnimationFrame(frame);
  }).catch(err => { console.error(err); $('loading').innerHTML = '<div class="title-sm">載入失敗，請重新整理</div>'; });

  // 給測試用
  window.__shop = { get game() { return game; }, store, input: () => input(), setJoy(x, y) { joy.dx = x; joy.dy = y; }, setControl(c, cam) { D.control = c; if (cam) D.camera = cam; }, persist,
    load(sv) { game = S.createGame(sv, 1); } };
})();
