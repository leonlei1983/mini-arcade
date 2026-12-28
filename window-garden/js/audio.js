// 窗邊一盆：輕柔音效（WebAudio 即時合成；聲音核心、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const G = root.Garden;
  G.createAudio = function () {
    const snd = root.ArcadeSound.create({ sfxVol: 0.42 }), last = {}; let muted = false, buf = null, rain = null;
    const ok = () => !muted && snd.live(), limit = (k, ms) => { const t = performance.now(); if (last[k] && t - last[k] < ms) return false; last[k] = t; return true; };
    function noiseBuf(c) { if (!buf) { buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return buf; }
    function tone(f, dur, vol, type, delay, slide) {
      const ctx = snd.context(); if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const c = ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur * 0.5);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(snd.sfxNode()); o.start(t); o.stop(t + dur + 0.05);
    }
    function band(c, f, q) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; }
    function puff(dur, vol, f, q) {
      const ctx = snd.context(); if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const c = ctx, t = c.currentTime, s = c.createBufferSource(), b = band(c, f, q), g = c.createGain(); s.buffer = noiseBuf(c);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(snd.sfxNode()); s.start(t, Math.random()); s.stop(t + dur + 0.02);
    }
    return {
      unlock: () => snd.unlock(), setMuted(v) { muted = v; snd.setMuted(v); },
      // 水聲：按著才有，跟著水量大小聲
      water(k) {
        const c = snd.context(); if (!ok()) k = 0;
        if (!rain && k > 0.02) { const s = c.createBufferSource(), b = band(c, 2300, 0.8), g = c.createGain(); s.buffer = noiseBuf(c); s.loop = true; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(snd.sfxNode()); s.start(); rain = { g, s }; }
        if (rain) { rain.g.gain.setTargetAtTime(k * 0.11, c.currentTime, 0.06); if (k <= 0) { rain.s.stop(c.currentTime + 0.5); rain = null; } }
      },
      drip(s) { if (limit('drip', 70)) tone(900 + Math.random() * 700 - s * 9000, 0.12, 0.07, 'sine', 0, 1.7); },
      leaf(v) { if (limit('leaf', 95)) puff(0.16 + Math.random() * 0.08, Math.min(0.16, 0.05 + v * 0.05), 3200 + Math.random() * 1600, 0.9); },
      cloth() { if (limit('cloth', 260)) puff(0.34, 0.07, 900, 0.6); },
      seed() { tone(210, 0.16, 0.22, 'sine', 0, 0.6); puff(0.12, 0.09, 700, 1); },
      click() { tone(660, 0.12, 0.07, 'triangle'); },
      bloom() { [392, 493.9, 587.3, 740, 987.8, 1174.7].forEach((f, i) => tone(f, 2.6, 0.08, 'sine', i * 0.34)); },
    };
  };
})(window);
