// 白血球出動：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const C = root.Cell = root.Cell || {};

  function createAudio() {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 67.200000, sfxVol: 0.45 });
    const last = {};
    function unlock() {
      snd.unlock(); ctx = snd.context(); master = snd.sfxNode();   // 共用 shared/sound.js（防爆音、背景音樂）
    }
    function limit(key, perSec) { const n = performance.now(); if (last[key] && n - last[key] < 1000 / perSec) return false; last[key] = n; return true; }
    function tone(f, dur, type, vol, slide, delay) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const t0 = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
      g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    let gemN = 0, gemT = 0;
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      pop(e) { if (e && e.big) { tone(180, 0.25, 'sine', 0.3, 0.4); tone(520, 0.2, 'triangle', 0.15, 2); } else if (limit('pop', 16)) tone(380 + Math.random() * 300, 0.07, 'sine', 0.12, 1.8); },
      hit() { if (limit('hit', 12)) tone(220, 0.04, 'square', 0.05, 0.7); },
      gem() { if (!limit('gem', 22)) return; const n = performance.now(); if (n - gemT > 400) gemN = 0; gemT = n; gemN = Math.min(gemN + 1, 14); tone(700 + gemN * 45, 0.05, 'triangle', 0.08); },
      coin() { if (limit('coin', 12)) tone(1320, 0.06, 'square', 0.06, 1.3); },
      level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.18, 1, i * 0.06)); },
      evolveHero() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, i * 0.07)); tone(80, 0.6, 'sine', 0.35, 0.5); },
      evolveWeapon() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.2, 'square', 0.1, 1, i * 0.07)); },
      chest() { [784, 988, 1175].forEach((f, i) => tone(f, 0.12, 'triangle', 0.18, 1, i * 0.05)); },
      shoot(e) { if (e.kind === 'syringe') { if (limit('syr', 5)) tone(900, 0.05, 'triangle', 0.05, 0.6); } else if (limit('ab', 8)) tone(1200, 0.03, 'sine', 0.04, 0.8); },
      sweep() { if (limit('sweep', 8)) tone(260, 0.12, 'sawtooth', 0.06, 2.4); },
      fever() { tone(140, 0.3, 'sine', 0.2, 0.5); },
      zap() { if (limit('zap', 8)) tone(1800, 0.08, 'sawtooth', 0.05, 0.3); },
      hurt() { if (limit('hurt', 4)) tone(160, 0.15, 'square', 0.12, 0.5); },
      warn() { [0, 0.3, 0.6].forEach(d => tone(440, 0.18, 'square', 0.12, 1, d)); },
      boss() { tone(90, 0.8, 'sawtooth', 0.2, 0.6); },
      shock() { tone(60, 0.5, 'sine', 0.4, 0.5); },
      over(e) { if (e.win) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.2, 1, i * 0.1)); else [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.18, 1, i * 0.18)); },
      pal() { tone(880, 0.1, 'sine', 0.1, 1.5); },
    };
    return { unlock, play, onEvent(e) { if (play[e.type]) play[e.type](e); }, setMuted(v) { snd.setMuted(v); muted = v; } };
  }
  C.createAudio = createAudio;
})(window);
