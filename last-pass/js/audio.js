// 一夫當關：音效與戰鼓（WebAudio 即時合成；聲音核心、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const P = root.Pass = root.Pass || {};
  P.createAudio = function () {
    let muted = false, beat = 0, beatT = 0; const snd = root.ArcadeSound.create({ sfxVol: 0.5 }), last = {};
    const limit = (k, n) => { const t = performance.now(); if (last[k] && t - last[k] < 1000 / n) return false; last[k] = t; return true; };
    function tone(f, dur, type, vol, slide) {
      const ctx = snd.context(), c = ctx;
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, f * slide), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(snd.sfxNode()); o.start(t); o.stop(t + dur + 0.02); }
    let buf = null; function noise(dur, vol, freq, type, q) {
      const ctx = snd.context(), c = ctx;
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const t = c.currentTime; if (!buf) { buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.7; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(snd.sfxNode()); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
    const drum = (v, f) => { tone(f || 88, 0.34, 'sine', v, 0.45); noise(0.09, v * 0.35, 420); };
    const on = {
      shot(e, th) { if (!limit('shot', 13)) return; if (th.snd === 'gun') { noise(0.07, 0.3, 1500, 'lowpass'); tone(170, 0.05, 'square', 0.07, 0.4); } else if (th.snd === 'spear') noise(0.12, 0.2, 900, 'bandpass', 1.4); else { noise(0.08, 0.2, 2300, 'bandpass', 1.6); tone(310, 0.06, 'triangle', 0.1, 0.5); } },
      heavy() { drum(0.55, 70); noise(0.3, 0.4, 700); },
      kill(e, th) { if (!limit('kill', 15)) return; if (th.snd === 'bow') noise(0.09, 0.3, 1900 + Math.random() * 900, 'bandpass', 2.2); else if (th.snd === 'gun') { tone(420 + Math.random() * 300, 0.07, 'square', 0.05, 0.5); noise(0.07, 0.2, 2600, 'bandpass'); } else noise(0.12, 0.3, 620, 'bandpass', 1.2); },
      hit(e) { if (limit('hit', 14)) e.wood ? noise(0.05, 0.28, 760, 'bandpass', 2) : tone(150, 0.07, 'triangle', 0.16, 0.6); },
      cage() { noise(0.35, 0.5, 900); [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.2), i * 70)); },
      gate() { noise(1.1, 0.8, 480); drum(0.8, 60); [262, 392, 523, 784].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sawtooth', 0.09), 180 + i * 110)); },
      fall() { if (limit('fall', 8)) tone(210, 0.18, 'sawtooth', 0.1, 0.45); },
      smash() { drum(0.95, 58); noise(0.6, 0.7, 340); },
      win() { noise(1.4, 0.8, 420); drum(0.9, 50); [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'sawtooth', 0.1), 700 + i * 140)); },
      lose() { [196, 165, 131, 98].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'sawtooth', 0.12), i * 260)); },
    };
    const PAT = [1, 0, 0, 0.45, 0.8, 0, 0.45, 0, 1, 0, 0.45, 0.45, 0.8, 0, 0.6, 0.6];
    return { unlock: () => snd.unlock(), onEvent(e, th) { if (on[e.type]) on[e.type](e, th); }, click() { tone(520, 0.07, 'triangle', 0.18); },
      // 戰鼓：敵人越近打越急；每一下當場發聲，不預排
      drums(dt, danger) { beatT -= dt; if (beatT > 0) return; beatT = 0.25 - danger * 0.09; const v = PAT[beat++ % 16]; if (v) drum(v * (0.24 + danger * 0.2), v > 0.7 ? 74 : 104); },
      setMuted(v) { muted = v; snd.setMuted(v); } };
  };
})(window);
