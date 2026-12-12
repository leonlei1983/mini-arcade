// 黑貓保衛戰：把角色 SVG 烘成點陣圖（每幀畫 canvas 比每幀解析 SVG 快）
(function (root) {
  'use strict';
  const G = root.Guard = root.Guard || {};

  function loadSVG(str) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('SVG 載入失敗'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str);
    });
  }

  async function bake(str, scale) {
    const img = await loadSVG(str);
    const c = document.createElement('canvas');
    c.width = Math.ceil(img.width * scale); c.height = Math.ceil(img.height * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  // 貓 200x200 → 遊戲裡約 90 px，dpr 2 時烘 0.9 倍就夠清楚
  async function bakeAll(dpr) {
    const C = G.chars;
    const s = Math.min(1.2, 0.5 * Math.max(1, dpr));
    const all = (arr) => Promise.all(arr.map(a => bake(a, s)));
    const [idle, scared, happy, hurt, bee, beeCalm, hive] = await Promise.all([
      all([C.cat('idle', false, 0), C.cat('idle', false, 0.25), C.cat('idle', false, 0.5), C.cat('idle', false, 0.75), C.cat('idle', true, 0)]),
      all([0, 0.03, 0.06, 0.09].map(t => C.cat('scared', false, t))),
      all([0, 0.125, 0.25, 0.375].map(t => C.cat('happy', false, t))),
      all([C.cat('hurt')]),
      all([C.bee(0), C.bee(1)]),
      all([C.bee(0, false), C.bee(1, false)]),
      all([C.hive(0)]),
    ]);
    const big = await Promise.all([C.cat('idle'), C.cat('idle', true), C.cat('happy', false, 0.25)].map(a => bake(a, Math.max(1, dpr))));
    return { cat: { idle, scared, happy, hurt }, bee, beeCalm, hive: hive[0], hero: big };
  }

  G.art = { bakeAll };
})(window);
