// 塗鴉守衛隊：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const D = root.Dg = root.Dg || {};

  D.createAudio = function () {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 63.872, sfxVol: 0.45 });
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
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      no() { tone(220, 0.16, 'square', 0.06, 0.8); },
      build() { noise(0.08, 0.2, 2500, 'bandpass'); tone(520, 0.08, 'triangle', 0.14); tone(780, 0.1, 'triangle', 0.12, 1, 0.06); },
      upgrade() { [660, 880, 1175].forEach((f, i) => tone(f, 0.1, 'triangle', 0.13, 1, i * 0.06)); },
      sell() { tone(988, 0.07, 'square', 0.06); tone(1318, 0.1, 'square', 0.05, 1, 0.06); },
      pencil() { if (gate('p', 90)) noise(0.035, 0.08, 4200, 'highpass'); },          // 咻（筆芯飛出去）
      ink() { if (gate('i', 120)) tone(300, 0.12, 'sine', 0.12, 1.8); },              // 啵
      glue() { if (gate('g', 140)) tone(180, 0.1, 'sine', 0.1, 0.6); },               // 噗嘰
      splash() { if (gate('s', 90)) noise(0.18, 0.14, 900, 'lowpass'); },
      kill() { if (gate('k', 50)) { tone(880 + Math.random() * 300, 0.07, 'triangle', 0.1, 0.5); } },
      coin() { if (gate('c', 70)) tone(1568, 0.06, 'square', 0.04); },
      bite() { noise(0.12, 0.3, 700, 'lowpass'); noise(0.1, 0.25, 600, 'lowpass', 0.12); tone(440, 0.3, 'triangle', 0.12, 0.6, 0.1); },
      wave() { [0, 0.12, 0.24].forEach(d => noise(0.08, 0.25, 260, 'lowpass', d)); tone(523, 0.12, 'triangle', 0.12, 1, 0.3); },
      boss() { tone(110, 0.6, 'sawtooth', 0.12, 0.9); tone(98, 0.7, 'sawtooth', 0.1, 0.9, 0.35); },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, 0.1 + i * 0.09)); },
      lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, 0.95, i * 0.18)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    function onEvent(e, s) {
      if (e.type === 'fire') (play[e.tower] || play.pencil)();
      else if (e.type === 'splash') play.splash();
      else if (e.type === 'kill') { play.kill(); play.coin(); }
      else if (e.type === 'bite') play.bite();
      else if (e.type === 'wave') (s && /B/.test(s.def.waves[e.n - 1]) ? play.boss : play.wave)();
      else if (e.type === 'build') play.build();
      else if (e.type === 'upgrade') play.upgrade();
      else if (e.type === 'sell') play.sell();
    }
    return { unlock, play, onEvent, setMuted(v) { snd.setMuted(v); muted = v; } };
  };
})(window);
