// 粉筆放學路：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const R = root.Route = root.Route || {};

  R.createAudio = function () {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 61.088, sfxVol: 0.45 });
    let lastScratch = 0;
    function unlock() { snd.unlock(); ctx = snd.context(); master = snd.sfxNode(); }
    function tone(f, dur, type, vol, slide, delay) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const t0 = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
      g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    function noise(dur, vol, freq, type, delay) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
      s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(ctx.currentTime + (delay || 0));
    }
    let homeN = 0;
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      // 粉筆在黑板上沙沙聲（畫線時，限速）
      scratch() { const n = performance.now(); if (n - lastScratch < 70) return; lastScratch = n; noise(0.06, 0.05, 3200, 'bandpass'); },
      ok() { tone(784, 0.1, 'triangle', 0.15); tone(1047, 0.12, 'triangle', 0.13, 1, 0.07); },
      no() { tone(220, 0.18, 'square', 0.06, 0.8); },
      block() { tone(150, 0.08, 'square', 0.05); },
      go() { homeN = 0; [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', 0.14, 1, i * 0.07)); },
      home() { tone(880 * Math.pow(2, homeN++ * 2 / 12), 0.16, 'triangle', 0.16); tone(1320, 0.1, 'sine', 0.08, 1, 0.06); },
      bump() { noise(0.12, 0.3, 500); tone(200, 0.3, 'triangle', 0.15, 0.5); },
      splash() { noise(0.45, 0.25, 1400, 'bandpass'); tone(500, 0.25, 'sine', 0.1, 0.4); },
      car() { for (let i = 0; i < 2; i++) { tone(440, 0.18, 'square', 0.07, 1, i * 0.2); tone(554, 0.18, 'square', 0.05, 1, i * 0.2); } },
      dog() { for (let i = 0; i < 2; i++) { tone(380, 0.08, 'sawtooth', 0.1, 0.6, i * 0.18); noise(0.05, 0.1, 900, 'lowpass', i * 0.18); } },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, 0.1 + i * 0.09)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    function onEvent(e) {
      if (e.type === 'go') play.go();
      else if (e.type === 'home') play.home();
      else if (e.type === 'fail') (play[{ bump: 'bump', splash: 'splash', car: 'car', dog: 'dog' }[e.kind]] || play.bump)();
    }
    return { unlock, play, onEvent, setMuted(v) { snd.setMuted(v); muted = v; } };
  };
})(window);
