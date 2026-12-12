// 黑貓保衛戰：關卡資料（邏輯畫面 400 x 700）
// 每關附一條「解法」線（solution），tests/cat-guard.test.js 用它證明這關打得過；什麼都不做要會輸。
// statics.kind：ground 地面、platform 平台、wall 牆、lava 岩漿（碰到就輸、線會燒掉）、spike 尖刺（貓碰到就輸）
(function (root) {
  'use strict';
  const G = root.Guard = root.Guard || {};
  const D = (...a) => G.dome(...a);

  const ground = (top = 560, x0 = 0, x1 = 400) => ({ kind: 'ground', x: (x0 + x1) / 2, y: top + (700 - top) / 2 + 20, w: x1 - x0, h: 700 - top + 40 });
  const pillar = (x, top, w) => ({ kind: 'ground', x, y: top + (700 - top) / 2 + 20, w, h: 700 - top + 40 });
  const ledge = (x, top, w, h = 22) => ({ kind: 'platform', x, y: top + h / 2, w, h });
  const wall = (x, top, w, h) => ({ kind: 'wall', x, y: top + h / 2, w, h });
  const lava = (top = 630) => ({ kind: 'lava', x: 200, y: top + (700 - top) / 2 + 20, w: 400, h: 700 - top + 40 });
  const spikes = (x0, x1, top) => ({ kind: 'spike', x: (x0 + x1) / 2, y: top + 9, w: x1 - x0, h: 18 });
  const cat = (x, standTop) => ({ x, y: standTop - 28 });
  const ring = (cx, cy, r, n = 28) => Array.from({ length: n + 1 }, (_, i) => [Math.round(cx + Math.cos(-Math.PI / 2 + i / n * Math.PI * 2) * r), Math.round(cy + Math.sin(-Math.PI / 2 + i / n * Math.PI * 2) * r)]);
  // 倒 U：兩條腳垂在平台兩側，頂部靠在貓頭上（窄平台用）
  const cap = (cx, top, half, legDown, topY) => [[cx - half, top + legDown], [cx - half, topY + 30], [cx - half + 10, topY + 6], [cx, topY - 4], [cx + half - 10, topY + 6], [cx + half, topY + 30], [cx + half, top + legDown]];

  const LEVELS = [
    { name: '第一次畫線', hint: '在黑貓上面畫一個拱門', hive: { x: 320, y: 120 }, cats: [cat(200, 560)], statics: [ground()], bees: 12, timer: 8, ink: 700,
      solution: D(200, 560, 62) },
    { name: '蜂窩在左邊', hive: { x: 70, y: 130 }, cats: [cat(280, 560)], statics: [ground()], bees: 14, timer: 8, ink: 650,
      solution: D(280, 560, 62) },
    { name: '高台', hint: '拱門的腳要踩在高台上', hive: { x: 330, y: 110 }, cats: [cat(200, 500)], statics: [lava(620), pillar(200, 500, 180)], bees: 14, timer: 9, ink: 600,
      solution: D(200, 500, 64) },
    { name: '靠牆', hint: '線的一頭可以搭在矮牆上', hive: { x: 80, y: 110 }, cats: [cat(320, 560)], statics: [ground(), wall(385, 470, 30, 90)], bees: 16, timer: 9, ink: 600,
      solution: [[250, 552], [250, 520], [254, 495], [266, 478], [290, 466], [330, 462], [372, 462], [392, 462]] },
    // 使用者 12-12 分享的參考 GIF：狗在窄洞底，畫一團線塞住洞口（原創版：黑貓、自己的版面）
    { name: '地洞', hint: '把洞口堵起來，蜜蜂就進不去', hive: { x: 330, y: 110 }, cats: [cat(200, 600)], statics: [ground(480, 0, 162), ground(480, 238, 400), ground(600, 162, 238)], bees: 16, timer: 9, ink: 600,
      solution: [[166, 510], [234, 510]] },
    { name: '兩隻一起', hint: '一個大拱門罩住兩隻', hive: { x: 200, y: 100 }, cats: [cat(160, 560), cat(240, 560)], statics: [ground()], bees: 16, timer: 9, ink: 900,
      solution: D(200, 560, 112) },
    { name: '窄窄的柱子', hint: '線的兩腳可以垂在柱子兩邊', hive: { x: 320, y: 110 }, cats: [cat(200, 480)], statics: [lava(630), pillar(200, 480, 84)], bees: 16, timer: 9, ink: 700,
      solution: cap(200, 480, 62, 70, 400) },
    { name: '蜂窩就在頭上', hive: { x: 200, y: 260 }, cats: [cat(200, 560)], statics: [ground()], bees: 16, timer: 9, ink: 600,
      solution: D(200, 560, 60) },
    { name: '堵住出口', hint: '把蜂窩整個圈起來也可以', hive: { x: 200, y: 160 }, cats: [cat(60, 500), cat(340, 500)], statics: [lava(630), pillar(60, 500, 110), pillar(340, 500, 110)], bees: 16, timer: 9, ink: 520,
      solution: ring(200, 150, 54) },
    { name: '岩漿池', hive: { x: 70, y: 120 }, cats: [cat(300, 520)], statics: [lava(600), pillar(300, 520, 150), pillar(40, 560, 80)], bees: 18, timer: 10, ink: 600,
      solution: D(300, 520, 62) },
    { name: '尖刺地板', hint: '貓碰到尖刺會受傷，線不要壓到貓', hive: { x: 330, y: 110 }, cats: [cat(200, 560)], statics: [ground(), spikes(0, 120, 542), spikes(280, 400, 542)], bees: 18, timer: 10, ink: 600,
      solution: D(200, 560, 62) },
    { name: '兩層平台', hive: { x: 340, y: 100 }, cats: [cat(120, 400), cat(280, 560)], statics: [ground(), ledge(110, 400, 180)], bees: 18, timer: 10, ink: 520,
      solution: ring(340, 92, 52) },
    { name: '箱子', hint: '箱子會倒，小心別讓它推走拱門', hive: { x: 80, y: 110 }, cats: [cat(240, 560)], statics: [ground()], boxes: [{ x: 120, y: 520, w: 60, h: 60 }, { x: 120, y: 460, w: 50, h: 50 }], bees: 18, timer: 10, ink: 650,
      solution: D(240, 560, 64) },
    { name: '三隻貓', hint: '可以把蜂窩圈起來', hive: { x: 200, y: 140 }, cats: [cat(70, 560), cat(200, 560), cat(330, 560)], statics: [ground()], bees: 18, timer: 10, ink: 520,
      solution: ring(200, 130, 54) },
    { name: '兩個洞', hint: '一條線可以同時蓋住兩個洞', hive: { x: 200, y: 120 }, cats: [cat(70, 600), cat(330, 600)], statics: [ground(480, 0, 32), ground(480, 108, 292), ground(480, 368, 400), ground(600, 32, 108), ground(600, 292, 368)], bees: 18, timer: 10, ink: 520,
      solution: [[14, 468], [386, 468]] },
    { name: '小島', hive: { x: 320, y: 110 }, cats: [cat(130, 470)], statics: [lava(600), pillar(130, 470, 150), pillar(330, 560, 100)], bees: 20, timer: 10, ink: 600,
      solution: D(130, 470, 60) },
    { name: '天花板蜂窩', hive: { x: 200, y: 70 }, cats: [cat(120, 560), cat(280, 560)], statics: [ground(), wall(200, 300, 24, 260)], bees: 20, timer: 11, ink: 900,
      solution: ring(200, 62, 52) },
    { name: '最後一關', hint: '墨水不多，想想最省的畫法', hive: { x: 200, y: 200 }, cats: [cat(60, 480), cat(340, 480)], statics: [lava(620), pillar(60, 480, 100), pillar(340, 480, 100), pillar(200, 600, 60)], bees: 22, timer: 12, ink: 480,
      solution: ring(200, 190, 54) },
  ];

  G.LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
