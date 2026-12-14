// 小礦工拔拔樂：把 theme.js 的 SVG 烘成點陣圖（canvas），遊戲每幀只做 drawImage。
//   Pin.art.loadAll(theme, scale) → Promise<art>
//     scale：一個世界單位＝幾個裝置像素（renderer 用 dpr × 縮放比；不知道就給 devicePixelRatio）
//   art.sprites[key] = { frames:[canvas], w, h, ax, ay, fps }
//   art.get(key)                       → 上面那個物件（沒有就 null）
//   art.sized(key, worldW, worldH, f)  → 剛好是「世界大小 × scale」像素的 canvas（球用，畫的時候 1:1 不縮放），有快取
//   art.rebake(scale)                  → Promise；畫面縮放變很多時重烘（舊的圖在重烘完成前照樣能用）
//   art.label(key)                     → theme.labels 裡「底圖＋字」合成好的 sprite（例如 bubble_oops、banner_clear）
//   art.makeLabel(baseKey, text, opt)  → 臨時合成一張（例如對話框寫別的字）
(function (root) {
  'use strict';
  const P = root.Pin = root.Pin || {};
  const FONT = '-apple-system, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

  function loadImg(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('圖片載入失敗：' + url.slice(0, 80)));
      img.src = url;
    });
  }
  const svgUrl = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  function bake(img, pw, ph) {
    const c = canvas(pw, ph);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function placeholder(key, pw, ph) {
    const c = canvas(pw, ph), x = c.getContext('2d');
    x.fillStyle = '#ff2fd0'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#000'; x.font = `bold ${Math.max(8, Math.min(c.width, c.height) * 0.4)}px sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(key[0].toUpperCase(), c.width / 2, c.height / 2);
    return c;
  }

  async function loadAll(theme, scale) {
    const sprites = {}, imgs = {}, sizedCache = new Map();
    const art = { theme, scale: scale || 1, sprites, imgs };
    // 角色在遊戲裡可能被放大（實際半徑 > 參考半徑），大圖多烘一點解析度
    const resFor = (key, sp) => art.scale * (/^(hero|monster|chest|banner)/.test(key) ? 1.6 : /^fx_bubble/.test(key) ? 1.5 : 1);

    function bakeSprite(key) {
      const sp = theme.sprites[key], list = imgs[key];
      const r = resFor(key, sp), pw = sp.w * r, ph = sp.h * r;
      const frames = list && list.length ? list.map(img => bake(img, pw, ph)) : [placeholder(key, pw, ph)];
      sprites[key] = { frames, w: sp.w, h: sp.h, ax: sp.anchor ? sp.anchor[0] : 0.5, ay: sp.anchor ? sp.anchor[1] : 0.5, fps: sp.fps || 0, res: r };
    }

    await Promise.all(Object.entries(theme.sprites || {}).map(async ([key, sp]) => {
      const srcs = sp.frames ? sp.frames : sp.svg ? [sp.svg] : [];
      try { imgs[key] = await Promise.all(srcs.map(s => loadImg(sp.src ? s : svgUrl(s)))); }
      catch (e) { console.warn('[pin art]', key, e.message); imgs[key] = []; }
    }));
    for (const key of Object.keys(theme.sprites || {})) bakeSprite(key);

    art.get = key => sprites[key] || null;
    // 剛好像素大小的版本（球、小特效：畫的時候不再縮放，最省也最清楚）
    art.sized = (key, ww, wh, f = 0) => {
      const pw = Math.max(1, Math.round(ww * art.scale)), ph = Math.max(1, Math.round((wh || ww) * art.scale));
      const ck = key + '|' + pw + '|' + ph + '|' + f;
      let c = sizedCache.get(ck);
      if (!c) {
        const list = imgs[key];
        c = list && list.length ? bake(list[f % list.length], pw, ph) : placeholder(key, pw, ph);
        sizedCache.set(ck, c);
      }
      return c;
    };
    // 底圖＋字（canvas 字型，iPad 也穩）
    art.makeLabel = (baseKey, text, o = {}) => {
      const base = sprites[baseKey]; if (!base) return null;
      const src = base.frames[0], c = canvas(src.width, src.height), x = c.getContext('2d');
      x.drawImage(src, 0, 0);
      const k = src.width / base.w; // 每世界單位幾像素
      x.translate(c.width * (o.x ?? 0.5), c.height * (o.y ?? 0.5));
      if (o.rot) x.rotate(o.rot * Math.PI / 180);
      if (o.italic) x.transform(1, 0, -0.18, 1, 0, 0);
      x.font = `900 ${(o.size || 18) * k}px ${FONT}`;
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      if (o.stroke) { x.lineWidth = (o.strokeW || 6) * k; x.strokeStyle = o.stroke; x.strokeText(text, 0, 0); }
      x.fillStyle = o.color || '#000'; x.fillText(text, 0, 0);
      return { frames: [c], w: base.w, h: base.h, ax: base.ax, ay: base.ay, fps: 0, res: base.res };
    };
    const labels = {};
    function bakeLabels() { for (const [k, o] of Object.entries(theme.labels || {})) labels[k] = art.makeLabel(o.base, o.text, o); }
    bakeLabels();
    art.label = key => labels[key] || null;

    art.rebake = async (newScale) => {
      if (!newScale || Math.abs(newScale / art.scale - 1) < 0.01) return art;
      art.scale = newScale; sizedCache.clear();
      for (const key of Object.keys(theme.sprites || {})) bakeSprite(key);
      bakeLabels();
      art.version = (art.version || 0) + 1;
      return art;
    };
    art.version = 0;
    return art;
  }
  P.art = { loadAll };
})(window);
