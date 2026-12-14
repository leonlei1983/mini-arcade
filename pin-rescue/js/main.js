// 拔插銷救援：畫面切換（標題、選關、遊戲、結算）、點插銷、存檔、主迴圈
(function () {
  'use strict';
  const P = window.Pin;
  const BUILD = 'v2 · 2026-12-14';
  const $ = id => document.getElementById(id);

  // ---------- 存檔：解鎖到第幾關、每關星數、聲音 ----------
  const store = ArcadeSave.open({
    prefix: 'pin-rescue', version: 1,
    defaults: () => ({ muted: false, unlocked: 0, stars: {}, plays: 0, wins: 0 }),
    onExternalProgress: () => location.reload(),
  });
  const D = store.data;
  const theme = P.theme;
  const audio = P.createAudio(); audio.setMuted(D.muted);
  const canvas = $('view');
  const N = P.LEVELS.length;
  let renderer = null, art = null, game = null, mode = 'title', lvIdx = 0, endT = 0, wasScared = false;

  const svgUrl = key => { const s = theme.sprites[key]; const svg = s && (s.svg || (s.frames && s.frames[0])); return svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) : ''; };
  const totalStars = () => Object.values(D.stars).reduce((a, b) => a + b, 0);
  function toast(t, ms) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms || 1400); }

  // ---------- 畫面切換 ----------
  const SCREENS = ['title', 'levels', 'result'];
  function show(id) { for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); $('hud').classList.toggle('hidden', !(mode === 'play' || mode === 'ending')); }
  const muteText = () => '聲音：' + (D.muted ? '關' : '開');
  function renderTitle() {
    mode = 'title'; game = null; show('title');
    $('btnMute').textContent = muteText();
    const s = totalStars();
    $('titleStars').textContent = s ? `⭐ ${s} / ${N * 3}・已解鎖到第 ${Math.min(N, D.unlocked + 1)} 關` : '';
  }
  function renderLevels() {
    mode = 'levels'; show('levels');
    $('totStars').textContent = `⭐ ${totalStars()} / ${N * 3}`;
    const on = svgUrl('star_on'), off = svgUrl('star_off'), lock = svgUrl('icon_lock');
    $('grid').innerHTML = P.LEVELS.map((d, i) => {
      if (i > D.unlocked) return `<button class="lv locked" disabled><img class="lock" src="${lock}" alt="未解鎖"><span>${i + 1}</span></button>`;
      const st = D.stars[i] || 0;
      return `<button class="lv${i === D.unlocked ? ' cur' : ''}" data-i="${i}"><b>${i + 1}</b><span class="st">${[0, 1, 2].map(k => `<img src="${k < st ? on : off}" alt="">`).join('')}</span></button>`;
    }).join('');
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.lv[data-i]'); if (b) { audio.play.click(); startLevel(+b.dataset.i); } });

  function startLevel(i) {
    audio.unlock();
    lvIdx = Math.max(0, Math.min(N - 1, i));
    const def = P.LEVELS[lvIdx];
    game = P.createLevel(def);
    mode = 'play'; wasScared = false; show(null);
    $('hudLevel').textContent = `第 ${lvIdx + 1} 關`;
    const h = $('hint');
    h.textContent = def.title ? `${def.title}` : '';
    h.classList.toggle('hidden', !def.title);
    clearTimeout(h.t); h.t = setTimeout(() => h.classList.add('hidden'), 2600);
    D.plays++; store.save({ progress: false });
  }
  function finish() {
    mode = 'result';
    const win = game.result === 'win';
    const lbl = art.label(win ? 'banner_clear' : 'banner_fail');
    $('resBanner').src = lbl && lbl.frames ? lbl.frames[0].toDataURL() : '';
    const st = win ? Math.max(1, game.stars || 1) : 0;
    const on = svgUrl('star_on'), off = svgUrl('star_off');
    $('resStars').innerHTML = win ? [0, 1, 2].map(k => `<img src="${k < st ? on : off}" alt="">`).join('') : '';
    $('resStars').classList.toggle('hidden', !win);
    const g = game.hero.gold, need = game.goal.need;
    $('resStats').innerHTML = win
      ? `寶藏 ${g} / ${need}・拔了 ${game.pulls} 根${st < 3 ? `<br><span style="font-size:13px">只拔 ${game.def.par} 根就能過關，試試看拿三星！</span>` : ''}`
      : `${game.reason || '失敗了…'}`;
    const last = lvIdx >= N - 1;
    $('btnNext').classList.toggle('hidden', !win);
    $('btnNext').textContent = last ? '全部過關！回選關' : '下一關 ▶';
    $('btnAgain').textContent = win ? '再玩一次' : '再試一次';
    $('btnAgain').classList.toggle('primary', !win);
    if (win) {
      D.wins++;
      D.stars[lvIdx] = Math.max(D.stars[lvIdx] || 0, st);
      if (lvIdx >= D.unlocked) D.unlocked = Math.min(N - 1, lvIdx + 1);
      store.save();
      audio.play.win(); for (let k = 0; k < st; k++) setTimeout(() => audio.play.star(k), 250 + k * 120);
    } else audio.play.lose();
    show('result');
  }

  $('btnPlay').onclick = () => { audio.unlock(); audio.play.click(); startLevel(D.unlocked); };
  $('btnLevels').onclick = () => { audio.unlock(); audio.play.click(); renderLevels(); };
  $('btnLvBack').onclick = () => { audio.play.click(); renderTitle(); };
  $('btnMute').onclick = () => { D.muted = !D.muted; audio.setMuted(D.muted); store.save({ progress: false }); audio.unlock(); $('btnMute').textContent = muteText(); };
  $('btnRetry').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnMenu').onclick = () => { audio.play.click(); game = null; renderLevels(); };
  $('btnNext').onclick = () => { audio.play.click(); if (lvIdx >= N - 1) renderLevels(); else startLevel(lvIdx + 1); };
  $('btnAgain').onclick = () => { audio.play.click(); startLevel(lvIdx); };
  $('btnResMenu').onclick = () => { audio.play.click(); game = null; renderLevels(); };
  window.addEventListener('keydown', e => { if (e.key === 'r' && (mode === 'play' || mode === 'result')) startLevel(lvIdx); });

  // ---------- 點插銷 ----------
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (mode !== 'play' || !renderer || !game || game.result) return;
    const id = renderer.hitPin(e.clientX, e.clientY);
    if (id != null && P.pull(game, id)) audio.play.pull();
  });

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
  canvas.addEventListener('contextlost', e => e.preventDefault());
  canvas.addEventListener('contextrestored', () => boot().then(() => toast('畫面已恢復')));

  // 標題和選關畫面的背景：第一關的場景慢慢自己玩
  let demo = null, demoT = 0;
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
    lastT = now; clock += dt;
    if (!renderer) return;
    if (!game) {
      if (!demo || demoT > 9) { demo = P.createLevel(P.LEVELS[Math.min(2, N - 1)]); demoT = 0; }
      demoT += dt;
      if (demoT > 1.2 && demo.pins.some(p => !p.pulled) && Math.floor(demoT * 10) % 15 === 0) { const p = demo.pins.find(q => !q.pulled); P.pull(demo, p.id); }
      if (!demo.result) P.step(demo, Math.min(dt, 1 / 30));
      renderer.render(demo, dt, clock); demo.events.length = 0;
      return;
    }
    if (mode === 'play' || mode === 'ending') {
      acc += dt; let n = 0;
      while (acc >= P.DT && n++ < 4 && !(mode === 'ending' && endT > 1.4)) {
        acc -= P.DT; P.step(game, P.DT);
      }
      for (const e of game.events) audio.onEvent(e);   // 這一格所有步的事件，畫完才清
      if (acc > 0.1) acc = 0;
      const scared = game.hero.state === 'scared';
      if (scared && !wasScared) audio.play.scared();
      wasScared = scared;
      if (game.result && mode === 'play') { mode = 'ending'; endT = 0; }
      if (mode === 'ending' && (endT += dt) > (game.result === 'win' ? 1.3 : 1.0)) finish();
      $('hudGoldN').textContent = `${game.hero.gold} / ${game.goal.need}`;
    }
    renderer.render(game, dt, clock);
    game.events.length = 0;
  }
  window.addEventListener('resize', () => renderer && renderer.resize());

  // ---------- 載入 ----------
  function boot() {
    return P.art.loadAll(theme, Math.min(2.5, window.devicePixelRatio || 1) * 1.1).then(a => { art = a; renderer = P.createRenderer(canvas, art, theme, { maxDpr: 2.5 }); });
  }
  $('build').textContent = BUILD;
  $('icRetry').src = svgUrl('icon_retry'); $('icGold').src = svgUrl('ball_gold'); $('icMenu').src = svgUrl('icon_menu');
  boot().then(() => { $('loading').classList.add('hidden'); renderTitle(); requestAnimationFrame(frame); })
    .catch(err => { showErr(err); $('loading').innerHTML = '<div class="title-sm">載入失敗，請重新整理</div>'; });

  // 給測試用
  window.__pin = { get game() { return game; }, get mode() { return mode; }, store, startLevel, get renderer() { return renderer; } };
})();
