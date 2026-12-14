// 玩具砲台大進擊：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const T = root.Toy = root.Toy || {};

  T.createAudio = function () {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 63.9253, sfxVol: 0.4 });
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
    function noise(dur, vol, freq, type) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
      s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start();
    }
    let gateN = 0, gateT = 0;
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      shot() { if (limit('shot', 10)) { tone(220, 0.06, 'square', 0.04, 0.5); noise(0.04, 0.08, 1800, 'bandpass'); } },
      gate() { if (!limit('gate', 18)) return; const n = performance.now(); if (n - gateT > 600) gateN = 0; gateT = n; gateN = Math.min(gateN + 1, 14); tone(600 + gateN * 45, 0.05, 'triangle', 0.06, 1.2); },
      bad() { if (limit('bad', 10)) tone(160, 0.07, 'square', 0.05, 0.7); },
      pop() { if (limit('pop', 14)) noise(0.05, 0.1, 900); },
      hit() { if (limit('hit', 12)) tone(140, 0.07, 'triangle', 0.1, 0.6); },
      hurt() { tone(300, 0.3, 'sawtooth', 0.12, 0.4); noise(0.2, 0.2, 500); },
      crumble() { noise(1.0, 0.5, 600); tone(90, 0.8, 'sawtooth', 0.12, 0.5); },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, 0.5 + i * 0.09)); },
      lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, 1, i * 0.15)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    function onEvent(e) {
      if (e.type === 'shot') play.shot();
      else if (e.type === 'gate') (e.op === '-' ? play.bad : play.gate)();
      else if (e.type === 'pop') play.pop();
      else if (e.type === 'hit') play.hit();
      else if (e.type === 'hurt') play.hurt();
      else if (e.type === 'win') play.crumble();
    }
    return { unlock, play, onEvent, setMuted(v) { snd.setMuted(v); muted = v; } };
  };
})(window);
