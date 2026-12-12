// 公路小隊：音效（WebAudio 即時合成，不用音檔，沒有授權問題；iOS 要使用者點一下才會出聲）
(function (root) {
  'use strict';
  const R = root.Runner = root.Runner || {};

  function createAudio() {
    let ctx = null, master = null, muted = false;
    const last = {};

    function unlock() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    }

    // 同一種音效每秒最多 n 次，避免一百個兵同時開槍爆音
    function limit(key, perSec) {
      const now = performance.now();
      if (last[key] && now - last[key] < 1000 / perSec) return false;
      last[key] = now; return true;
    }

    function tone(freq, dur, type, vol, slide, delay) {
      if (!ctx || muted) return;
      const t0 = ctx.currentTime + (delay || 0);
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
      gn.gain.setValueAtTime(vol || 0.2, t0);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(gn); gn.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }

    function noise(dur, vol, hp) {
      if (!ctx || muted) return;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 800;
      const gn = ctx.createGain(); gn.gain.value = vol || 0.2;
      src.connect(f); f.connect(gn); gn.connect(master);
      src.start();
    }

    const play = {
      shoot: () => limit('shoot', 12) && tone(880 + Math.random() * 200, 0.05, 'square', 0.035, 0.5),
      hit: () => limit('hit', 14) && tone(320, 0.04, 'triangle', 0.06, 0.7),
      crateBreak: () => { noise(0.25, 0.25, 400); tone(160, 0.2, 'triangle', 0.18, 0.5); },
      crash: () => { noise(0.35, 0.3, 200); tone(110, 0.3, 'sawtooth', 0.15, 0.5); },
      enemyDown: () => limit('pop', 16) && tone(520 + Math.random() * 160, 0.08, 'sine', 0.12, 1.8),
      soldierDown: () => limit('down', 10) && tone(300, 0.12, 'sine', 0.1, 0.5),
      gateGood: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.16, 1, i * 0.06)),
      gateBad: () => [392, 330, 262].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, 1, i * 0.07)),
      gateUp: () => limit('gup', 8) && tone(700, 0.06, 'sine', 0.1, 1.3),
      pickup: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.12, 'sine', 0.15, 1, i * 0.05)),
      slam: () => { noise(0.4, 0.35, 120); tone(70, 0.45, 'sine', 0.35, 0.6); },
      finale: () => [262, 262, 392].forEach((f, i) => tone(f, 0.18, 'square', 0.1, 1, i * 0.16)),
      win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, 1, i * 0.12)),
      lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, 0.26, 'triangle', 0.16, 1, i * 0.16)),
      click: () => tone(600, 0.05, 'sine', 0.12, 1.2),
      coin: () => [988, 1319].forEach((f, i) => tone(f, 0.1, 'square', 0.08, 1, i * 0.07)),
    };

    function onEvent(e) {
      switch (e.type) {
        case 'hitCrate': case 'hitEnemy': case 'hitBoss': play.hit(); break;
        case 'crateBreak': play.crateBreak(); break;
        case 'crash': play.crash(); break;
        case 'enemyDown': play.enemyDown(); break;
        case 'soldierDown': play.soldierDown(); break;
        case 'gate': (e.good ? play.gateGood : play.gateBad)(); break;
        case 'gateUp': play.gateUp(); break;
        case 'weapon': case 'troops': play.pickup(); break;
        case 'slam': play.slam(); break;
        case 'finale': play.finale(); break;
        case 'bossDown': play.crateBreak(); play.win(); break;
      }
    }

    return {
      unlock, play, onEvent,
      get muted() { return muted; },
      setMuted(v) { muted = !!v; },
    };
  }

  R.createAudio = createAudio;
})(window);
