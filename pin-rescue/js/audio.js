// 拔插銷救援：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const P = root.Pin = root.Pin || {};

  function createAudio() {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 67.370313, sfxVol: 0.45 });
    const last = {};
    function unlock() { snd.unlock(); ctx = snd.context(); master = snd.sfxNode(); }
    function limit(key, perSec) { const n = performance.now(); if (last[key] && n - last[key] < 1000 / perSec) return false; last[key] = n; return true; }
    function tone(f, dur, type, vol, slide, delay) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const t0 = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
      g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    // 噪音（嘶——的蒸氣聲）
    function hiss(dur, vol) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'highpass'; f.frequency.value = 2500; g.gain.value = vol;
      s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start();
    }
    let coinN = 0, coinT = 0;
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      pull() { tone(900, 0.12, 'triangle', 0.16, 0.45); tone(300, 0.08, 'square', 0.05, 0.6, 0.03); },
      coin() { if (!limit('coin', 20)) return; const n = performance.now(); if (n - coinT > 500) coinN = 0; coinT = n; coinN = Math.min(coinN + 1, 16); tone(880 + coinN * 50, 0.06, 'square', 0.05, 1.2); },
      steam() { if (limit('steam', 6)) hiss(0.35, 0.12); },
      burn() { if (limit('burn', 8)) tone(200, 0.12, 'sawtooth', 0.05, 0.5); },
      monsterBurn() { tone(120, 0.5, 'sawtooth', 0.15, 0.4); hiss(0.5, 0.1); },
      scared() { tone(600, 0.15, 'square', 0.08, 1.6); tone(600, 0.15, 'square', 0.08, 1.6, 0.18); },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, i * 0.09)); },
      lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, 1, i * 0.15)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    return { unlock, play, onEvent(e) { if (e.type !== 'lose' && e.type !== 'win' && e.type !== 'pull' && play[e.type]) play[e.type](e); }, setMuted(v) { snd.setMuted(v); muted = v; } };
  }
  P.createAudio = createAudio;
})(window);
