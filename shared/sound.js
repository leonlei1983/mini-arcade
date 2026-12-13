// 共用聲音核心（三款遊戲都用）：AudioContext、音量、壓縮器、背景音樂、防爆音
// 用法（在各遊戲 audio.js 裡）：
//   const snd = ArcadeSound.create({ bgm: 'audio/bgm.mp3', sfxVol: 0.5, bgmVol: 0.28 });
//   snd.unlock()           使用者點畫面時呼叫（本檔也會自己掛全域觸控監聽）
//   snd.context()/sfxNode()  音效接到 sfxNode()
//   snd.live()             聲音系統真的在跑才回 true；false 時不要排音效
//   snd.voice()            同一瞬間發聲數量上限，超過回 false（略過這聲）
//   snd.setMuted(v)        靜音（音效＋音樂）
//
// 為什麼要這樣（使用者 12-13：「常常玩一玩沒有聲音，然後又突然爆音才有聲音」）：
// 手機鎖屏、切 App、來電時瀏覽器會把 AudioContext 暫停（iOS 還有 'interrupted' 狀態），currentTime 停住；
// 暫停期間照排的音效全部擠在同一刻，恢復時一起響＝爆音。所以：沒在跑就不排、切回前景立刻恢復、加壓縮器。
(function (root) {
  'use strict';
  let shared = null;   // 一頁只開一個 AudioContext

  function create(opts) {
    opts = opts || {};
    if (shared) return shared;
    let ctx = null, sfx = null, bgmGain = null, muted = false, bgmStarted = false;
    const recent = [];

    function build() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();   // 很多聲音疊在一起時壓住，不會破音
      comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
      const out = ctx.createGain(); out.gain.value = 0.9;
      comp.connect(out); out.connect(ctx.destination);
      sfx = ctx.createGain(); sfx.gain.value = opts.sfxVol == null ? 0.5 : opts.sfxVol; sfx.connect(comp);
      bgmGain = ctx.createGain(); bgmGain.gain.value = 0; bgmGain.connect(comp);
      return true;
    }

    function unlock() {
      if (!ctx && !build()) return;
      if (ctx.state !== 'running' && document.visibilityState === 'visible') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      if (!bgmStarted) startBgm();
    }

    // 背景音樂：整首解碼後用 AudioBufferSource 無縫循環；檔案不存在或本機 file:// 開啟就安靜跳過
    function startBgm() {
      if (!opts.bgm || location.protocol === 'file:') return;
      bgmStarted = true;
      const tag = document.querySelector('script[data-slug][data-v]');
      const url = opts.bgm + (tag ? '?v=' + tag.dataset.v : '');
      fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
        .then(ab => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no)))
        .then(buf => {
          const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
          src.connect(bgmGain); src.start();
          applyBgmVol(2.5);
        })
        .catch(() => {});
    }
    function applyBgmVol(fade) {
      if (!ctx) return;
      const v = muted ? 0 : (opts.bgmVol == null ? 0.28 : opts.bgmVol);
      bgmGain.gain.cancelScheduledValues(ctx.currentTime);
      bgmGain.gain.setTargetAtTime(v, ctx.currentTime, fade || 0.15);
    }

    function live() { return !!ctx && !muted && ctx.state === 'running' && document.visibilityState === 'visible'; }
    function voice() {   // 60ms 內最多 8 個聲音
      const now = performance.now();
      while (recent.length && now - recent[0] > 60) recent.shift();
      if (recent.length >= 8) return false;
      recent.push(now); return true;
    }

    // 切到背景就暫停（省電、也不會排一堆聲音）；切回來立刻恢復
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.visibilityState === 'hidden') { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); }
      else unlock();
    });
    // 任何觸控、按鍵都順便試著恢復（iOS 被來電打斷後要使用者動作才能恢復）
    for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { capture: true, passive: true });

    shared = {
      unlock, live, voice,
      context: () => ctx, sfxNode: () => sfx,
      setMuted(v) { muted = !!v; applyBgmVol(); },
      get state() { return ctx ? ctx.state : 'none'; },
    };
    return shared;
  }

  root.ArcadeSound = { create };
})(window);
