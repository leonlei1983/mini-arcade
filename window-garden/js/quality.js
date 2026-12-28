// 窗邊一盆：掉幀自動降畫質的判斷（純邏輯，node 可測）。餵每格毫秒，回傳要不要換級數
// 手機的格子時間是一階一階的（16.7／33.3／50），降一級常常看不出變快，所以一路降到有變快或到底為止；
// 到底了還是一樣慢、又剛好在 30 格附近，表示是省電模式鎖住的，不是畫不動 → 還原最好的畫質並停止判斷。
(function (root) {
  'use strict';
  const G = root.Garden = root.Garden || {}, SLOW = 22.5, WARM = 45, SPAN = 60;
  G.createQuality = function (last) {
    let lv = 0, n = 0, sum = 0, warm = WARM, base = 0, lock = false;
    return {
      get level() { return lv; }, get locked() { return lock; },
      feed(ms) {   // → 新的級數，或 -1 表示不變
        if (lock || ms > 250) return -1; if (warm > 0) { warm--; return -1; } n++; sum += ms; if (n < SPAN) return -1;
        const avg = sum / n; n = sum = 0; if (avg <= SLOW) return -1;
        if (!base) base = avg; if (lv < last) { warm = 15; return ++lv; }
        lock = true; if (avg > base * 0.93 && avg < 40) { lv = 0; return 0; } return -1;
      },
    };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
