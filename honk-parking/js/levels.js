// 叭叭停車場：關卡資料。w×h 格子、n 台車、long 長車（公車）比例、rocks 三角錐、sleepy 睡車數、waves 目標波數（挑種子用）、seed 種子
// 種子由 node tools/parking-levels.js --pick 挑出來（車數到齊、波數接近目標）
(function (root) {
  'use strict';
  const P = root.Park = root.Park || {};
  const L = (title, w, h, n, waves, seed, o) => ({ title, w, h, n, waves, seed, long: 0, rocks: 0, sleepy: 0, ...(o || {}) });
  P.LEVELS = [
    L('點車子開出去', 4, 4, 3, 2, 1),
    L('先開前面那台', 4, 5, 5, 3, 10),
    L('越來越擠', 5, 5, 7, 3, 6),
    L('大公車', 5, 6, 8, 4, 6, { long: 0.3 }),
    L('塞滿了', 5, 7, 11, 4, 21, { long: 0.2 }),
    L('小心三角錐', 6, 7, 12, 4, 45, { rocks: 2, long: 0.2 }),
    L('早上的停車場', 6, 8, 15, 5, 369, { rocks: 2, long: 0.25 }),
    L('睡過頭的車', 6, 8, 16, 5, 157, { rocks: 1, long: 0.2, sleepy: 2 }),
    L('一圈一圈', 6, 9, 18, 6, 38, { rocks: 2, long: 0.25 }),
    L('大塞車', 7, 9, 21, 6, 293, { rocks: 2, long: 0.25, sleepy: 2 }),
    L('公車很多', 7, 9, 20, 6, 372, { rocks: 1, long: 0.5 }),
    L('卡在角落', 7, 10, 24, 7, 270, { rocks: 3, long: 0.25, sleepy: 3 }),
    L('週末大賣場', 7, 10, 26, 7, 339, { rocks: 2, long: 0.3 }),
    L('演唱會散場', 8, 10, 29, 7, 90, { rocks: 3, long: 0.3, sleepy: 3 }),
    L('最難的停車場', 8, 11, 33, 8, 230, { rocks: 3, long: 0.3, sleepy: 4 }),
  ];
})(typeof window !== 'undefined' ? window : globalThis);
