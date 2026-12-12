// 果凍點心舖：載入 theme.js 的素材（SVG 字串或 PNG 檔），烘成點陣圖
// 換圖：在 theme.js 把某個 sprite 改成 { src: 'assets/hero.png', size, anchor } 或 { srcs: ['a.png','b.png'], ... }
(function (root) {
  'use strict';
  const S = root.Shop = root.Shop || {};

  function loadImg(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('圖片載入失敗：' + url.slice(0, 60)));
      img.src = url;
    });
  }
  const svgUrl = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);

  // 烘成 canvas：畫出來大小 size × 解析度倍數
  function bake(img, w, h, res) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * res)); c.height = Math.max(1, Math.round(h * res));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  // 少了某個素材時的替代圖（圓點＋名字的第一個字），遊戲照樣能玩
  function placeholder(key, w, h, res) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * res); c.height = Math.round(h * res);
    const x = c.getContext('2d'); x.scale(res, res);
    x.fillStyle = '#ff9ec0'; x.strokeStyle = '#3a2c33'; x.lineWidth = 3;
    x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#3a2c33'; x.font = `bold ${Math.min(w, h) * 0.4}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(key[0].toUpperCase(), w / 2, h / 2);
    return c;
  }

  async function loadAll(theme, res) {
    const out = {};
    const jobs = Object.entries(theme.sprites || {}).map(async ([key, sp]) => {
      const [w, h] = sp.size;
      const urls = sp.frames ? sp.frames.map(svgUrl) : sp.srcs ? sp.srcs : sp.src ? [sp.src] : [];
      let frames;
      try { frames = (await Promise.all(urls.map(loadImg))).map(img => bake(img, w, h, res)); }
      catch (e) { console.warn(key, e.message); frames = []; }
      if (!frames.length) frames = [placeholder(key, w, h, res)];
      out[key] = { frames, w, h, ax: sp.anchor ? sp.anchor[0] : 0.5, ay: sp.anchor ? sp.anchor[1] : 0.9 };
    });
    await Promise.all(jobs);
    return out;
  }

  S.art = { loadAll };
})(window);
