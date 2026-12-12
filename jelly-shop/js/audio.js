// 果凍點心舖：音效（WebAudio 即時合成，沒有音檔；iOS 要點一下才會出聲）
(function (root) {
  'use strict';
  const S = root.Shop = root.Shop || {};

  function createAudio() {
    let ctx = null, master = null, muted = false;
    const last = {};
    function unlock() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.45; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    }
    function limit(key, perSec) { const n = performance.now(); if (last[key] && n - last[key] < 1000 / perSec) return false; last[key] = n; return true; }
    function tone(f, dur, type, vol, slide, delay) {
      if (!ctx || muted) return;
      const t0 = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
      g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      hit() { if (limit('hit', 10)) tone(240, 0.08, 'square', 0.1, 0.6); },
      pop() { tone(520, 0.12, 'sine', 0.22, 2.2); tone(900, 0.08, 'triangle', 0.1, 1.5, 0.05); },
      pick() { if (limit('pick', 18)) tone(880 + Math.random() * 200, 0.05, 'triangle', 0.08); },
      coin() { if (limit('coin', 14)) tone(1320, 0.06, 'square', 0.06, 1.3); },
      pay() { if (limit('pay', 16)) tone(1040, 0.04, 'square', 0.05); },
      sell() { if (limit('sell', 6)) { tone(988, 0.07, 'triangle', 0.1); tone(1319, 0.09, 'triangle', 0.1, 1, 0.06); } },
      shoot() { if (limit('shoot', 6)) tone(700, 0.08, 'triangle', 0.06, 0.5); },
      cook() { if (limit('cook', 3)) tone(420, 0.1, 'sine', 0.06, 1.6); },
      unlock() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, 1, i * 0.08)); },
    };
    return { unlock, play, onEvent(e) { if (play[e.type]) play[e.type](); }, setMuted(v) { muted = v; } };
  }
  S.createAudio = createAudio;
})(window);
