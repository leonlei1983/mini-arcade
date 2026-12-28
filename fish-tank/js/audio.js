// 小小水族箱：輕柔的水聲（WebAudio 即時合成；聲音核心、防爆音在 shared/sound.js），沒有背景音樂
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  T.createAudio = function () {
    let muted = false; const snd = root.ArcadeSound.create({ sfxVol: 0.4 }), last = {};
    const ok = (k, gap) => { const t = performance.now(); if (last[k] && t - last[k] < gap) return false; last[k] = t; return !muted && snd.live() && snd.voice(); };
    function drop(f, dur, vol, up, delay) { const ctx = snd.context(); if (!ctx || muted || !snd.live()) return;
      const c = ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * up, t + dur * 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(snd.sfxNode()); o.start(t); o.stop(t + dur + 0.02); }
    let buf = null; function wash(vol, freq, dur) { const ctx = snd.context(); if (!ctx || muted || !snd.live()) return;
      const c = ctx, t = c.currentTime; if (!buf) { buf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(snd.sfxNode()); s.start(t, Math.random() * 0.4); s.stop(t + dur); }
    const r = (a, b) => a + Math.random() * (b - a);
    return {
      unlock: () => snd.unlock(), setMuted(v) { muted = v; snd.setMuted(v); },
      feed() { if (ok('feed', 90)) { drop(r(700, 950), 0.16, 0.16, 1.7); drop(r(500, 640), 0.2, 0.1, 1.6, 0.07); } },
      eat() { if (ok('eat', 80)) drop(r(300, 420), 0.09, 0.2, 1.9); },
      wake(v) { if (ok('wake', 170)) { wash(Math.min(0.16, 0.03 + v * 0.02), 420 + v * 60, 0.45); if (Math.random() < 0.4) drop(r(420, 900), 0.1, 0.05, 1.8); } },
      touch() { if (ok('touch', 90)) drop(r(380, 480), 0.18, 0.13, 1.5); },
      night(on) { if (ok('night', 200)) (on ? [659, 494, 392] : [392, 494, 659]).forEach((f, i) => drop(f, 0.9, 0.07, 1.001, i * 0.13)); },
    };
  };
})(window);
