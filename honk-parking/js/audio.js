// 叭叭停車場：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const P = root.Park = root.Park || {};

  P.createAudio = function () {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 60.0747, sfxVol: 0.45 });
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
    let combo = 0, comboT = 0;
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      // 開走：引擎往上拉＋一個越來越高的叮（連續開走會一路往上）
      go() {
        const n = performance.now(); combo = n - comboT < 1500 ? Math.min(combo + 1, 10) : 0; comboT = n;
        tone(90, 0.35, 'sawtooth', 0.06, 2.6); noise(0.25, 0.08, 700);
        tone(660 * Math.pow(2, combo / 12 * 2), 0.12, 'triangle', 0.14, 1, 0.05);
      },
      // 撞到：咚＋兩聲喇叭「叭叭」
      bump() { noise(0.12, 0.3, 400); tone(80, 0.15, 'triangle', 0.2, 0.6); for (let i = 0; i < 2; i++) { tone(415, 0.12, 'square', 0.07, 1, 0.12 + i * 0.16); tone(523, 0.12, 'square', 0.05, 1, 0.12 + i * 0.16); } },
      wake() { tone(300, 0.25, 'triangle', 0.12, 2.2); tone(900, 0.1, 'sine', 0.1, 1, 0.22); },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, 0.1 + i * 0.09)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    return { unlock, play, setMuted(v) { snd.setMuted(v); muted = v; } };
  };
})(window);
