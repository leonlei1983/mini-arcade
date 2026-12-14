// 古宅三扇門：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const D = root.Doors = root.Doors || {};

  D.createAudio = function () {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 57.6, sfxVol: 0.45 });   // BGM：ACE-Music 生成，照節拍切好的循環段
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
    const DOOR = 0.5;   // 開門聲之後才是門後的聲音
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      step() { tone(140, 0.05, 'triangle', 0.1); tone(120, 0.05, 'triangle', 0.08, 1, 0.12); },
      creak() { tone(300, 0.35, 'sawtooth', 0.05, 1.8, 0.28); },
      fire() { noise(0.9, 0.5, 900, 'lowpass', DOOR); tone(90, 0.5, 'sawtooth', 0.1, 0.6, DOOR); },
      water() { noise(1.2, 0.45, 1600, 'bandpass', DOOR); tone(300, 0.25, 'sine', 0.1, 0.5, DOOR + 0.3); },
      monster() { tone(80, 0.7, 'sawtooth', 0.22, 0.7, DOOR); tone(120, 0.6, 'square', 0.08, 0.6, DOOR); noise(0.5, 0.3, 400, 'lowpass', DOOR); },
      pit() { tone(700, 1.1, 'sine', 0.16, 0.15, DOOR + 0.2); },
      timeout() { noise(0.6, 0.5, 300, 'lowpass'); tone(500, 0.9, 'sine', 0.14, 0.2, 0.3); },
      gold() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, 1, DOOR + i * 0.06)); },
      sleep() { tone(160, 0.6, 'sine', 0.1, 0.8, DOOR); tone(190, 0.6, 'sine', 0.08, 0.8, DOOR + 0.8); },
      empty() { [523, 659].forEach((f, i) => tone(f, 0.18, 'sine', 0.12, 1, DOOR + i * 0.1)); },
      tick() { tone(1200, 0.03, 'square', 0.05); },
      next() { noise(0.3, 0.12, 2400, 'highpass'); },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, i * 0.09)); },
      lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, 1, i * 0.15)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    function onEvent(e) {
      if (e.type === 'safe' || e.type === 'hazard') { if (e.k !== 'timeout') { play.step(); play.creak(); } if (play[e.k]) play[e.k](); }
      else if (e.type === 'next') play.next();
    }
    return { unlock, play, onEvent, setMuted(v) { snd.setMuted(v); muted = v; } };
  };
})(window);
