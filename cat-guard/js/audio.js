// 黑貓保衛戰：音效（WebAudio 即時合成，不用音檔，沒有授權問題；iOS 要使用者點一下才會出聲）
(function (root) {
  'use strict';
  const G = root.Guard = root.Guard || {};

  function createAudio() {
    let ctx = null, master = null, muted = false;
    let buzz = null;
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
    function limit(key, perSec) {
      const now = performance.now();
      if (last[key] && now - last[key] < 1000 / perSec) return false;
      last[key] = now; return true;
    }
    function tone(freq, dur, type, vol, slide, delay) {
      if (!ctx || muted) return;
      const t0 = ctx.currentTime + (delay || 0);
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = type || 'sine';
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

    // 蜂群嗡嗡聲：兩個鋸齒波加低通，音量跟蜜蜂數量走
    function setBuzz(level) {
      if (!ctx) return;
      if (!buzz && level > 0 && !muted) {
        const g = ctx.createGain(); g.gain.value = 0;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
        o1.type = o2.type = 'sawtooth'; o1.frequency.value = 180; o2.frequency.value = 187;
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(master);
        o1.start(); o2.start();
        buzz = { g, o1, o2 };
      }
      if (buzz) {
        const v = muted ? 0 : Math.min(0.08, level * 0.005);
        buzz.g.gain.setTargetAtTime(v, ctx.currentTime, 0.08);
        const wob = Math.sin(performance.now() / 90) * 6;
        buzz.o1.frequency.setTargetAtTime(180 + wob, ctx.currentTime, 0.05);
      }
    }

    const play = {
      click() { tone(660, 0.06, 'triangle', 0.15); },
      pen() { if (limit('pen', 14)) tone(900 + Math.random() * 300, 0.03, 'triangle', 0.04); },
      start() { tone(330, 0.12, 'triangle', 0.22, 1.8); },
      blocked() { if (limit('blk', 3)) tone(160, 0.12, 'square', 0.12); },
      noInk() { if (limit('ink', 2)) { tone(300, 0.1, 'square', 0.1); tone(220, 0.14, 'square', 0.1, 1, 0.1); } },
      bump() { if (limit('bump', 10)) tone(520 + Math.random() * 200, 0.04, 'triangle', 0.06, 0.7); },
      sting() { tone(880, 0.2, 'sawtooth', 0.2, 0.4); noise(0.15, 0.15, 2000); },
      burn() { noise(0.4, 0.18, 400); },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.22, 1, i * 0.11)); },
      lose() { [440, 370, 311].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 1, i * 0.16)); },
      tick() { tone(1200, 0.05, 'square', 0.08); },
    };

    function onEvent(e) {
      if (e.type === 'sting') play.sting();
      else if (e.type === 'lava' || e.type === 'burn') play.burn();
      else if (e.type === 'spike' || e.type === 'fall') play.sting();
      else if (play[e.type]) play[e.type]();
    }

    return {
      unlock, play, onEvent, setBuzz,
      setMuted(v) { muted = v; if (v && buzz && ctx) buzz.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); },
    };
  }

  G.createAudio = createAudio;
})(window);
