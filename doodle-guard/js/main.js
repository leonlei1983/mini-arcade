// 塗鴉守衛隊：畫面切換（標題、選關、遊戲、結算）、點空位蓋塔／點塔升級賣掉、出兵鈕、加速、存檔、主迴圈
(function () {
  'use strict';
  const D = window.Dg;
  const BUILD = 'v2 · 2026-12-15';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數、聲音、速度 ----------
  const store = ArcadeSave.open({
    prefix: 'doodle-guard', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, plays: 0, wins: 0, fast: false }),
    onExternalProgress: () => location.reload(),
  });
  const S = store.data;
  const audio = D.createAudio(); audio.setMuted(S.muted);
  const canvas = $('view');
  const N = D.LEVELS.length;
  let renderer = null, game = null, mode = 'title', lvIdx = 0, endT = 0, sel = -1, popKey = '';

  const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
  const starStr = n => [0, 1, 2].map(k => k < n ? '<i>★</i>' : '★').join('');

  // ---------- 畫面切換 ----------
  const SCREENS = ['title', 'levels', 'result'];
  function show(id) { for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); $('hud').classList.toggle('hidden', !(mode === 'play' || mode === 'ending')); if (mode !== 'play') closePop(); }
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
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i); } });

  const HINTS = {
    0: '點虛線圈圈 → 選塔 → 再點一下確定，蓋好按「出兵」',
    1: '新的塔：墨水瓶，一次潑一大片，適合打成群的蟲',
    2: '新的塔：膠水塔，把蟲黏住變慢',
    3: '厚墨團很硬，鉛筆打不太動，用墨水瓶！',
    5: '分裂墨打破會變成兩隻小的',
    7: '大墨王超級硬，記得點塔升級',
  };
  function hint(text, ms) { const h = $('hint'); h.textContent = text; h.classList.remove('hidden'); clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), ms || 2800); }
  let lastLives = 0;
  function hud() {
    if (!game) return;
    $('hudGold').textContent = `💰 ${game.gold}`;
    $('hudLives').textContent = `🍪 ${game.lives}`;
    if (game.lives < lastLives) { const el = $('hudLives'); el.classList.remove('low'); void el.offsetWidth; el.classList.add('low'); }
    lastLives = game.lives;
    $('hudWave').textContent = `${Math.max(1, game.wave)}/${game.waves} 波`;
    $('btnSpeed').textContent = S.fast ? '×2' : '×1';
    // 出兵鈕：開場「出兵！」；一波出完後倒數，可提早叫（多給錢）
    const b = $('btnWave');
    if (mode === 'play' && D.canCall(game)) {
      b.classList.remove('hidden');
      if (game.phase === 'build') { b.classList.remove('soon'); b.innerHTML = '▶ 出兵！'; }
      else { b.classList.add('soon'); b.innerHTML = `下一波 ${Math.ceil(game.nextT)} 秒・提早叫 <small>+${Math.ceil(game.nextT * D.CALL_BONUS)}💰</small>`; }
    } else b.classList.add('hidden');
  }
  function startLevel(i) {
    audio.unlock();
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = D.LEVELS[lvIdx];
    game = D.createLevel(def); lastLives = game.lives; $('hudLives').classList.remove('low');
    renderer.reset(); closePop();
    mode = 'play'; show(null); hud();
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    hint(HINTS[lvIdx] || `${def.title}：${def.waves.length} 波`, 3600);
    S.plays++; store.save({ progress: false });
  }
  function finish(win) {
    mode = 'result'; closePop();
    const st = D.stars(game);
    $('resTitle').textContent = win ? '餅乾保住了！' : '餅乾被吃光了…';
    $('resTitle').className = 'rtitle ' + (win ? 'win' : 'lose');
    $('resStars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('');
    $('resStars').classList.toggle('hidden', !win);
    $('resStats').innerHTML = win
      ? `餅乾剩 ${game.lives}/${game.maxLives}・打倒 ${game.kills} 隻` + (st < 3 ? `<br><small>一口都沒被咬是三星：蟲多的地方多蓋幾座塔、記得升級！</small>` : '<br><small>一口都沒被咬，完美守護！</small>')
      : `撐到第 ${game.wave}/${game.waves} 波・打倒 ${game.kills} 隻<br><small>厚墨團用墨水瓶、跑很快的用膠水黏住，再試一次！</small>`;
    const last = lvIdx >= N - 1;
    $('btnNext').classList.toggle('hidden', !win);
    $('btnNext').textContent = last ? '全部過關！回選關' : '下一關 ▶';
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    if (win) {
      S.wins++;
      S.stars[lvIdx] = Math.max(S.stars[lvIdx] || 0, st);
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
  $('btnSpeed').onclick = () => { audio.play.click(); S.fast = !S.fast; store.save({ progress: false }); hud(); };
  $('btnMenu').onclick = () => { audio.play.click(); renderLevels(); };
  $('btnWave').onclick = () => { if (!game) return; audio.unlock(); D.callWave(game); hud(); };
  $('btnNext').onclick = () => { audio.play.click(); if (lvIdx >= N - 1) renderLevels(); else startLevel(lvIdx + 1); };
  $('btnAgain').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnResMenu').onclick = () => { audio.play.click(); renderLevels(); };
  window.addEventListener('keydown', e => { if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx); });

  // ---------- 蓋塔／升級選單 ----------
  const icons = {};
  function icon(type, lv) {   // 選單上的小塔圖（畫一次存起來）
    const k = type + lv; if (icons[k]) return icons[k];
    const c = document.createElement('canvas'), r = 2; c.width = 40 * r; c.height = 44 * r;
    const g = c.getContext('2d'); g.scale(r, r); g.translate(20, 34); D.drawTower(g, type, lv, 0.5, -Math.PI / 2, 9, 'idle', 3);
    return (icons[k] = c);
  }
  // 選單要點兩下才算數：第一下選中（看射程、按鈕變黃寫「再點一下」），第二下才真的蓋／升級／賣（使用者 12-15：輕觸就按到選單，很難控制）
  let armed = '', openedAt = 0, placed = false;
  function closePop() { sel = -1; popKey = ''; armed = ''; $('pop').classList.add('hidden'); if (renderer) renderer.select(-1); }
  function openPop(i) { sel = i; popKey = ''; armed = ''; placed = false; openedAt = performance.now(); refreshPop(); }
  function refreshPop() {
    const pop = $('pop');
    if (sel < 0 || !game || mode !== 'play') { pop.classList.add('hidden'); return; }
    const sp = game.spots[sel], t = sp.tower;
    let items;
    if (!t) items = game.allowed.map(type => ({ act: 'build', type, label: D.TOWERS[type].name, cost: D.TOWERS[type].cost, ok: game.gold >= D.TOWERS[type].cost, lv: 0 }));
    else {
      const up = D.upCost(game, sel);
      items = [up ? { act: 'up', type: t.type, label: `升到 ${t.lv + 2} 級`, cost: up, ok: game.gold >= up, lv: t.lv + 1 } : { act: 'max', type: t.type, label: '最高級', cost: 0, ok: false, lv: 2 },
        { act: 'sell', type: t.type, label: '賣掉', cost: -D.sellValue(game, sel), ok: true, lv: t.lv }];
    }
    const key = sel + '|' + armed + '|' + items.map(it => it.act + it.type + it.ok + it.cost).join(',');
    if (key === popKey) return;
    const first = !placed; placed = true;
    popKey = key;
    pop.innerHTML = '';
    for (const it of items) {
      const b = document.createElement('button');
      const on = armed === it.act + it.type;
      b.className = (it.ok ? '' : 'no') + (it.act === 'sell' ? ' sell' : '') + (on ? ' armed' : '');
      b.dataset.act = it.act; b.dataset.type = it.type;
      if (it.act !== 'sell') b.appendChild(icon(it.type, it.lv).cloneNode()).getContext('2d').drawImage(icon(it.type, it.lv), 0, 0);
      const l = document.createElement('span'); l.textContent = it.label; b.appendChild(l);
      const c = document.createElement('span'); c.className = 'cost'; c.textContent = on ? '再點一下' : it.act === 'max' ? '★' : it.cost < 0 ? `+${-it.cost}💰` : `${it.cost}💰`; b.appendChild(c);
      pop.appendChild(b);
    }
    pop.classList.remove('hidden');
    if (first) {
      // 放在空位上方；上面放不下就放下面；絕不蓋住手指按的那一格；左右不超出畫面
      // 用排版大小（offsetWidth／Height），不要用 getBoundingClientRect：跳出動畫一開始縮成 0.4 倍，量到的會太小、位置就算錯壓到空位上
      const p = renderer.toScreen(sp.x, sp.y), r = { width: pop.offsetWidth, height: pop.offsetHeight }, gw = canvas.clientWidth, gh = canvas.clientHeight;
      const s = renderer.scale, spotTop = p.y - (t ? 50 : 24) * s, spotBot = p.y + 24 * s;
      const above = spotTop - 6 - r.height, below = spotBot + 6;
      let top = above >= 56 ? above : below + r.height <= gh - 64 ? below : (spotTop > gh - spotBot ? Math.max(4, above) : below);
      const left = Math.max(r.width / 2 + 6, Math.min(gw - r.width / 2 - 6, p.x));
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
      pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '';
    }
    if (!armed) renderer.select(sel, t ? t.type : null, t && !!D.upCost(game, sel));
  }
  $('pop').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !game) return;
    if (performance.now() - openedAt < 300) return;          // 選單剛跳出來，同一下觸控不算
    const act = b.dataset.act;
    if (act === 'max') return;
    if (armed !== act + b.dataset.type) {                      // 第一下：選中，看射程
      armed = act + b.dataset.type; popKey = ''; audio.play.click(); refreshPop();
      renderer.select(sel, b.dataset.type, act === 'up');
      return;
    }
    armed = '';
    if (act === 'build') { if (D.build(game, sel, b.dataset.type)) closePop(); else { audio.play.no(); hint('錢不夠！打倒墨漬蟲可以拿錢', 1600); popKey = ''; refreshPop(); } }
    else if (act === 'up') { if (D.upgrade(game, sel)) { popKey = ''; refreshPop(); } else { audio.play.no(); hint('錢不夠升級', 1400); popKey = ''; refreshPop(); } }
    else if (act === 'sell') { D.sell(game, sel); closePop(); }
    hud();
  });
  // 選單上按住某種塔：先看射程（電腦滑鼠移上去也會顯示）
  $('pop').addEventListener('pointerover', e => { const b = e.target.closest('button[data-act="build"]'); if (b && renderer) renderer.select(sel, b.dataset.type); });

  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (mode !== 'play' || !game || game.result) return;
    const i = renderer.hitSpot(game, renderer.toWorld(e.clientX, e.clientY));
    if (i < 0 || i === sel) { closePop(); return; }
    audio.play.click(); openPop(i);
    if (!game.spots[i].tower) renderer.select(i, game.allowed[0]);
  });

  // ---------- 主迴圈 ----------
  let lastT = performance.now(), clock = 0, acc = 0, errShown = 0, hudT = 0;
  function showErr(err) {
    console.error(err);
    if (errShown++ > 3) return;
    const el = $('errbox'); el.classList.remove('hidden');
    el.textContent += `${BUILD}｜${err && err.message || err}｜${(err && err.stack || '').split('\n')[1] || ''}\n`;
  }
  window.addEventListener('error', e => showErr(e.error || e.message));
  function frame(now) { requestAnimationFrame(frame); try { tick(now); } catch (err) { showErr(err); } }

  // 標題和選關畫面的背景：機器人自己守第 3 關
  let demo = null, demoT = 0;
  function newDemo() { demo = D.createLevel(D.LEVELS[2]); demoT = 0; }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) { if (!demo || (demo.result && (demoT += dt) > 2.5)) newDemo(); D.bot(demo, 'smart'); }
    const cur = game || demo;
    const speed = game && S.fast ? 2 : 1;
    acc += dt * speed; let n = 0;
    while (acc >= D.DT && n++ < 8) { acc -= D.DT; D.step(cur, D.DT); }
    if (acc > 0.1) acc = 0;
    for (const e of cur.events) { renderer.onEvent(cur, e); if (game) audio.onEvent(e, cur); }
    cur.events.length = 0;
    if (game && mode === 'play') {
      if ((hudT += dt) > 0.1) { hudT = 0; hud(); refreshPop(); }
      if (game.result) { mode = 'ending'; endT = 0; closePop(); hud(); }
    }
    if (mode === 'ending' && (endT += dt) > 1.4) finish(game.result === 'win');
    renderer.render(cur, dt * (game ? speed : 1), clock);
  }
  window.addEventListener('resize', () => { if (renderer) { renderer.resize(); closePop(); } });

  // ---------- 載入 ----------
  $('build').textContent = BUILD;
  renderer = D.createRenderer(canvas);
  $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame);

  // 給測試用
  window.__dg = { get game() { return game; }, get mode() { return mode; }, store, startLevel, get renderer() { return renderer; }, get sel() { return sel; } };
})();
