// 紙塔大胃王：音效（WebAudio 即時合成；聲音核心、背景音樂、防爆音在 shared/sound.js）
(function (root) {
  'use strict';
  const T = root.Tower = root.Tower || {};

  T.createAudio = function () {
    let ctx = null, master = null, muted = false;
    const snd = root.ArcadeSound.create({ bgm: 'audio/bgm.mp3', bgmDur: 57.024, sfxVol: 0.45 });   // BGM：ACE-Music 生成，照節拍切好的循環段
    function unlock() { snd.unlock(); ctx = snd.context(); master = snd.sfxNode(); }
    function tone(f, dur, type, vol, slide, delay) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const t0 = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
      g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    // 紙張沙沙聲
    function rustle(dur, vol, delay) {
      if (!ctx || muted || !snd.live() || !snd.voice()) return;
      const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.8; g.gain.value = vol;
      s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(ctx.currentTime + (delay || 0));
    }
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      pick() { rustle(0.12, 0.25); tone(520, 0.1, 'sine', 0.12, 1.5); },
      hoverOk() { tone(880, 0.05, 'sine', 0.08); },
      hoverBad() { tone(220, 0.08, 'square', 0.04); },
      jump() { tone(400, 0.14, 'sine', 0.14, 2); },
      eat(n) { rustle(0.18, 0.3, 0.18); tone(180, 0.12, 'square', 0.08, 0.5, 0.18); [0, 1, 2].forEach(i => tone(660 + i * 180 + Math.min(400, n * 3), 0.08, 'triangle', 0.12, 1, 0.3 + i * 0.05)); },
      boss() { tone(110, 0.4, 'sawtooth', 0.12, 0.5, 0.18); rustle(0.4, 0.4, 0.2); },
      mul() { [523, 784, 1047].forEach((f, i) => tone(f, 0.16, 'sine', 0.14, 1.02, 0.2 + i * 0.07)); },
      add() { tone(1200, 0.12, 'triangle', 0.12, 1.3, 0.2); tone(1600, 0.1, 'triangle', 0.08, 1, 0.3); },
      sub() { tone(500, 0.25, 'square', 0.08, 0.5, 0.2); },
      laugh() { [0, 1, 2, 3].forEach(i => tone(300 - i * 20, 0.08, 'square', 0.07, 1.3, 0.25 + i * 0.11)); },
      win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, i * 0.09)); },
      lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, 1, i * 0.15)); },
      star(i) { tone(988 + i * 200, 0.18, 'triangle', 0.18, 1.2); },
    };
    function onEvent(e) {
      if (e.type === 'win' || e.type === 'stuck') return;
      play.jump();
      if (e.type === 'eat') { if (e.boss) play.boss(); play.eat(e.n); }
      else if (e.type === 'mul') play.mul();
      else if (e.type === 'add') play.add();
      else if (e.type === 'sub') play.sub();
      else if (e.type === 'lose') play.laugh();
    }
    return { unlock, play, onEvent, setMuted(v) { snd.setMuted(v); muted = v; } };
  };
})(window);
