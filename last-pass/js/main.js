// 一夫當關：畫面切換（選陣營、戰鬥、結算）、拖曳操作、頭上數字、主迴圈
(function () {
  'use strict';
  const BUILD = 'v1 · 2026-12-28';
  const P = window.Pass, C = P.C, $ = id => document.getElementById(id), show = (id, v) => $(id).classList.toggle('hidden', !v);
  const store = window.ArcadeSave.open({ prefix: 'last-pass', version: 1, defaults: () => ({ theme: 'han', wins: {}, best: {}, seen: false, mute: false }) }), D = store.data;
  const q = new URLSearchParams(location.search); let key = P.THEMES[q.get('t')] ? q.get('t') : P.THEMES[D.theme] ? D.theme : 'han';
  const R = P.createRenderer($('view')), A = P.createAudio(); A.setMuted(D.mute);
  let g = null, mode = 'title', slow = 1, slowT = 0, endT = 0, lag = 0, paused = false, th = P.THEMES[key], bot = null;

  // ── 選陣營 ──
  $('pick').innerHTML = Object.entries(P.THEMES).map(([k, t]) => `<button data-k="${k}">${t.name}<small>打${t.foeName}</small></button>`).join('');
  function pick(k) { key = k; th = P.THEMES[k]; D.theme = k; store.save({ progress: false }); for (const b of $('pick').children) { b.classList.toggle('on', b.dataset.k === k); b.setAttribute('aria-pressed', b.dataset.k === k); } $('intro').textContent = th.intro; R.load(k); demo(); }
  function demo() { g = P.create(5); g.units.length = 0; for (let i = 0; i < 26; i++) { const s = P.slot(i); g.units.push({ id: i, x: s[0], d: -s[1], cd: 9, kick: 0, run: 0 }); } g.boss.d = 34; }
  $('pick').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k !== key) { A.click(); pick(b.dataset.k); } });
  function home() { mode = 'title'; clearLabels(); show('title', true); show('hud', false); show('end', false); pick(key); }
  function start(seed) { mode = 'play'; paused = false; slow = 1; slowT = 0; endT = 0; g = P.create(seed || (Date.now() & 0xffff) + 1); R.load(key); clearLabels(); show('title', false); show('end', false); show('hud', true); $('bossName').textContent = th.bossName; $('bossLag').style.width = '100%'; show('warn', false); tipStep = D.seen ? 9 : 0; tip(); }

  // ── 新手提示：一次一句，做到就換下一句 ──
  let tipStep = 9; const TIPS = [`按住畫面左右拖。先去左邊，打開${'囚車'}救人`, '人多了就去右邊，打破大門有整隊援軍', '中路的敵軍壓過來，記得回去擋！'];
  function tip() { const t = TIPS[tipStep]; show('tip', !!t); if (t) $('tip').textContent = t.replace('囚車', th.cage).replace('大門', th.gate); }
  function tips() { if (tipStep > 2) return; const n = g.units.length; if (tipStep === 0 && n >= 9) { tipStep = 1; tip(); } else if (tipStep === 1 && (P.front(g) < 15 || g.gate && g.gate.i > 0)) { tipStep = 2; tip(); g.tipT = g.t; } else if (tipStep === 2 && g.t - g.tipT > 5) { tipStep = 9; tip(); D.seen = true; store.save({ progress: false }); } }

  // ── 頭上數字 ──
  const box = $('labels'); let pops = [], fixed = {};
  function clearLabels() { box.textContent = ''; pops = []; fixed = {}; }
  function label(id, cls, text, x, y, d, s) { let el = fixed[id]; if (!el) { el = fixed[id] = document.createElement('div'); box.appendChild(el); el.className = 'lb ' + cls; } const p = R.project(x, y, d); if (text == null || !p.on) { el.style.display = 'none'; return; } el.style.display = ''; if (el.textContent !== String(text)) el.textContent = text; el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%) scale(${s || 1})`; }
  function pop(text, cls, x, y, d) { if (pops.length > 14) { pops[0].el.remove(); pops.shift(); } const el = document.createElement('div'); el.className = 'lb pop ' + (cls || ''); el.textContent = text; box.appendChild(el); pops.push({ el, x, y, d, t: 0 }); }
  function labels(dt) {
    const c = g.cage, b = g.gate, n = g.units.length;
    label('cage', 'hp', Math.max(0, Math.ceil(c.hp)), C.LX, 1.9, c.d - 1.4, 1 + c.flash * 0.18);
    label('gate', 'hp', b && b.wait <= 0 ? Math.max(0, Math.ceil(b.hp)) : null, C.RX + 0.2, 2.9, C.GATE_D - 0.4, 1.15 + (b ? b.flash : 0) * 0.14);
    label('men', 'men', n > 0 && mode === 'play' ? n : null, g.x, 3.1, 0.6);
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; if (p.t > 1.1) { p.el.remove(); pops.splice(i, 1); continue; } const s = R.project(p.x, p.y + p.t * 2.2, p.d), k = p.t < 0.12 ? 0.5 + p.t / 0.12 * 0.75 : Math.max(1, 1.25 - (p.t - 0.12) * 2); p.el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(2)})`; p.el.style.opacity = Math.min(1, (1.1 - p.t) * 3); }
  }

  // ── 操作：按住任何地方左右拖（相對移動），鍵盤左右鍵也可以 ──
  let drag = null; const keys = {}, gm = $('game');
  gm.addEventListener('pointerdown', e => { if (mode !== 'play' || e.target.closest('button')) return; if (paused) { paused = false; tip(); return; } drag = { id: e.pointerId, x: e.clientX }; try { gm.setPointerCapture(e.pointerId); } catch (_) { /* 模擬觸控沒有 id */ } });
  gm.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; g.tx = Math.max(-C.XMAX, Math.min(C.XMAX, g.tx + (e.clientX - drag.x) * R.unitsPerPx() * 1.75)); drag.x = e.clientX; });
  for (const ev of ['pointerup', 'pointercancel']) gm.addEventListener(ev, e => { if (drag && e.pointerId === drag.id) drag = null; });
  window.addEventListener('keydown', e => { keys[e.key] = true; if (e.key === 'Escape' && mode === 'play') pause(); }); window.addEventListener('keyup', e => { keys[e.key] = false; });
  document.addEventListener('contextmenu', e => e.preventDefault());
  function pause() { paused = !paused; show('tip', true); if (paused) $('tip').textContent = '暫停中，點畫面繼續'; else tip(); }
  $('btnMenu').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !paused && !g.result) pause(); });
  $('btnPlay').addEventListener('click', () => { A.unlock(); A.click(); start(); }); $('btnAgain').addEventListener('click', () => { A.click(); start(); }); $('btnHome').addEventListener('click', () => { A.click(); home(); });
  const mt = () => { $('btnMute').textContent = '聲音：' + (D.mute ? '關' : '開'); }; mt(); $('btnMute').addEventListener('click', () => { D.mute = !D.mute; store.save({ progress: false }); A.setMuted(D.mute); mt(); });

  function events() {
    let lost = 0;
    for (const e of g.events) {
      R.onEvent(e); A.onEvent(e, th);
      if (e.type === 'cage') pop('+' + e.men, '', e.x, 2.6, e.d); else if (e.type === 'gate') { pop(e.machine ? '重兵器！' : '+' + e.men, 'big', e.x, 3.6, e.d - 3); slow = 0.25; slowT = 0.28; }
      else if (e.type === 'fall') lost++; else if (e.type === 'win') { slow = 0.3; slowT = 1.1; } else if (e.type === 'smash') { slow = 0.4; slowT = 0.12; }
    }
    if (lost) { $('flash').style.opacity = Math.min(1, 0.35 + lost * 0.08); if (lost > 2) pop('−' + lost, 'bad', g.x, 3.4, 1); } g.events.length = 0;
  }
  function finish() {
    mode = 'end'; const w = g.result === 'win', s = Math.round(g.endAt); if (w) { D.wins[key] = (D.wins[key] || 0) + 1; D.best[key] = Math.min(D.best[key] || 999, s); store.save(); }
    $('endTitle').textContent = w ? th.win : th.lose; $('stats').innerHTML = `<span>擊倒</span><b>${g.kills}</b><span>隊伍最多</span><b>${g.best} 人</b>` + (w ? `<span>用時</span><b>${s} 秒</b><span>最快</span><b>${D.best[key]} 秒</b>` : `<span>大王剩下</span><b>${Math.ceil(g.boss.hp / g.boss.max * 100)}%</b>`);
    show('hud', false); show('end', true);
  }
  let prev = 0, acc = 0, slowN = 0, frames = 0, fpsT = 0, q2 = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now;
    // 畫不動就自動降解析度（只降兩次）
    if (mode === 'play' && !paused) { frames++; fpsT += dt; if (fpsT > 2.5) { if (frames / fpsT < 42 && q2 < 2) { q2++; R.setQuality(q2 === 1 ? 1.4 : 1); } frames = 0; fpsT = 0; } }
    tick(paused ? 0 : dt);
  }
  function tick(dt) {
    if (slowT > 0) { slowT -= dt; if (slowT <= 0) slow = 1; } const sdt = dt * slow;
    if (mode === 'title') { for (const col of g.cols) for (const e of col) e.x = P.foeX(e.c, e.d, 0) + e.jx; for (const u of g.units) { u.cd -= dt; u.kick = Math.max(0, u.kick - dt * 5); } }
    else {
      if (keys.ArrowLeft || keys.a) g.tx -= 17 * dt; if (keys.ArrowRight || keys.d) g.tx += 17 * dt; if (bot) P.bot(g, bot);
      acc = Math.min(0.1, acc + sdt); while (acc >= 1 / 60) { P.step(g, 1 / 60); acc -= 1 / 60; }
      if (g.result && g.endAt == null) g.endAt = g.t; events();
      const f = P.front(g), danger = Math.max(0, Math.min(1, (20 - f) / 16)); if (mode === 'play' && !g.result && dt) { A.drums(dt, danger); show('warn', f < 8 && Math.abs(g.x) > 5); tips(); } else show('warn', false);
      const h = Math.max(0, g.boss.hp / g.boss.max * 100); $('bossBar').style.width = h + '%'; $('bossLag').style.width = h + '%'; $('bossHp').textContent = Math.max(0, Math.ceil(g.boss.hp));
      labels(sdt); if (g.result && mode === 'play') { endT += dt; if (endT > (g.result === 'win' ? 3 : 1.6)) finish(); }
    }
    const fl = $('flash'); fl.style.opacity = Math.max(0, fl.style.opacity - dt * 2.4); R.draw(g, sdt, mode === 'title');
  }
  home(); requestAnimationFrame(t => { prev = t; frame(t); });
  window.__pass = { BUILD, start, home, pick, tick, R, get g() { return g; }, get mode() { return mode; }, set bot(v) { bot = v; }, pause(v) { paused = v; } };
})();
