// 螞蟻大遠征：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const D = root.Ant = root.Ant || {};

  D.createAudio = function () {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 58.2827, sfxVol: 0.45 });
    const last = {};
    function unlock() { snd.unlock(); ctx = snd.context(); master = snd.sfxNode(); }
    // 同一種聲音限速（塔一秒開很多次火，不限速會吵）
    const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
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
    let streak = 0;
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      go() { [523, 659, 784].forEach((f, i) => tone(f, 0.1, 'triangle', 0.14, 1, i * 0.06)); },
      // 好門：音越來越高（連續穿過好門像在爬音階）；壞門：往下滑
      good() { const f = 660 * Math.pow(2, Math.min(streak++, 10) * 2 / 12); tone(f, 0.12, 'triangle', 0.16); tone(f * 1.5, 0.12, 'sine', 0.1, 1, 0.06); },
      bad() { streak = 0; tone(440, 0.35, 'sawtooth', 0.08, 0.4); },
      fight() { tone(180, 0.15, 'square', 0.08, 0.7); noise(0.15, 0.2, 800); },
      clash() { if (gate('c', 90)) noise(0.05, 0.12, 1500 + Math.random() * 1500, 'bandpass'); },
      won() { tone(784, 0.1, 'triangle', 0.14); tone(1047, 0.14, 'triangle', 0.14, 1, 0.08); },
      boss() { tone(110, 0.5, 'sawtooth', 0.1, 0.9); [0, 0.15, 0.3].forEach(d => noise(0.1, 0.25, 260, 'lowpass', d)); },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, 0.1 + i * 0.09)); },
      lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, 0.95, i * 0.18)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    function onEvent(e) {
      if (e.type === 'gate') (e.after >= e.before ? play.good : play.bad)();
      else if (e.type === 'fight') (e.boss ? play.boss : play.fight)();
      else if (e.type === 'won') play.won();
    }
    return { unlock, play, onEvent, clash: () => play.clash(), setMuted(v) { snd.setMuted(v); muted = v; } };
  };
})(window);
