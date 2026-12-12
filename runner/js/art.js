// 公路小隊：道具與場景美術＋烘焙（角色本身在 chars.js，要換角色只換那個檔）
(function (root) {
  'use strict';
  const R = root.Runner = root.Runner || {};

  const svg = (w, h, body, vb) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb || `0 0 ${w} ${h}`}">${body}</svg>`;

  // ---------- 道具 ----------
  function crateFace() {
    return svg(120, 90, `
      <rect x="2" y="2" width="116" height="86" rx="8" fill="#c98a4b" stroke="#7c4a20" stroke-width="4"/>
      <rect x="8" y="8" width="104" height="22" rx="3" fill="#d89a58"/>
      <rect x="8" y="34" width="104" height="22" rx="3" fill="#cf9150"/>
      <rect x="8" y="60" width="104" height="22" rx="3" fill="#d89a58"/>
      <path d="M10 82 L110 8" stroke="#8f5a2a" stroke-width="7" stroke-linecap="round"/>
      <g fill="#9aa3ad"><rect x="4" y="4" width="14" height="14" rx="3"/><rect x="102" y="4" width="14" height="14" rx="3"/><rect x="4" y="72" width="14" height="14" rx="3"/><rect x="102" y="72" width="14" height="14" rx="3"/></g>
      <g fill="#6a737d"><circle cx="11" cy="11" r="2"/><circle cx="109" cy="11" r="2"/><circle cx="11" cy="79" r="2"/><circle cx="109" cy="79" r="2"/></g>`);
  }

  function weaponIcon(level) {
    const col = ['#ff9f43', '#ffcf3f', '#4fc3ff', '#ff6bd6'][level] || '#ff9f43';
    const barrels = [1, 2, 3, 2][level] || 1;
    let b = '';
    for (let i = 0; i < barrels; i++) b += `<rect x="62" y="${30 + i * 12 - (barrels - 1) * 6}" width="30" height="8" rx="4" fill="${col}" stroke="#2b2118" stroke-width="3"/>`;
    return svg(100, 100, `
      <circle cx="50" cy="50" r="44" fill="rgba(255,255,255,.85)" stroke="${col}" stroke-width="6"/>
      ${b}
      <rect x="18" y="38" width="50" height="24" rx="10" fill="${col}" stroke="#2b2118" stroke-width="3"/>
      <rect x="30" y="56" width="12" height="20" rx="5" fill="${col}" stroke="#2b2118" stroke-width="3"/>
      ${level === 3 ? '<path d="M50 14 L54 26 L66 26 L56 33 L60 45 L50 38 L40 45 L44 33 L34 26 L46 26 Z" fill="#fff36b" stroke="#2b2118" stroke-width="2"/>' : ''}`);
  }

  // ---------- 遠景（峽谷剪影，三層視差） ----------
  function mesas(layer) {
    const cols = ['#c9708f', '#a65480', '#7d3f73'];
    const rand = R.rng(layer * 31 + 5);
    const h = [120, 150, 170][layer];
    let x = 0, d = `M0 ${h}`;
    while (x < 1200) {
      const w = 60 + rand() * 160, top = h - (30 + rand() * (50 + layer * 30));
      const slope = 8 + rand() * 16;
      d += ` L${x + slope} ${top} L${x + w - slope} ${top + rand() * 6} L${x + w} ${h - rand() * 20}`;
      x += w + rand() * 40;
    }
    d += ` L1200 ${h} Z`;
    return svg(1200, h, `<path d="${d}" fill="${cols[layer]}"/>${layer === 0 ? `<path d="${d}" fill="none" stroke="#e79aa9" stroke-width="2" opacity=".5"/>` : ''}`);
  }

  function rockPillar(variant) {
    const rand = R.rng(variant * 17 + 3);
    const w = 70 + rand() * 40;
    return svg(160, 260, `
      <path d="M${80 - w / 2} 260 L${80 - w / 2 + 10} 60 Q80 ${30 + rand() * 20} ${80 + w / 2 - 10} 60 L${80 + w / 2} 260 Z" fill="#b8607a"/>
      <path d="M${80 - w / 2 + 10} 60 Q80 ${30 + rand() * 20} ${80 + w / 2 - 10} 60 L${80 + w / 2 - 14} 90 Q80 70 ${80 - w / 2 + 14} 90 Z" fill="#7fbf6a"/>
      <path d="M${80 - w / 2 + 16} 110 L${80 - w / 2 + 12} 250" stroke="#97486a" stroke-width="6" opacity=".6"/>
      <path d="M${80 + 6} 130 L${80 + 10} 240" stroke="#97486a" stroke-width="5" opacity=".5"/>`);
  }

  // ---------- 烘焙 ----------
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

  // 中彈閃白：用同一張圖做白色剪影（不用 getImageData）
  function whiteOf(src) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  async function bakeAll(dpr) {
    const k = Math.min(2, dpr || 1);
    const ch = R.chars, P = ch.poses;
    const set = (fn, poses, scale, white) => framesOf(poses.map(fn), scale, white);
    const [allyRun, allyShoot, allyFront, enemy, bossIdle, bossSlam, crate, w0, w1, w2, w3, m0, m1, m2, p0, p1] = await Promise.all([
      set(ch.allyBack, P.allyRun, 0.42 * k, true),
      set(ch.allyBack, P.allyShoot, 0.42 * k, true),
      set(ch.allyFront, P.allyIdle, 0.9 * k, false),
      set(ch.enemyFront, P.enemyRun, 0.42 * k, true),
      set(ch.bossFront, P.bossIdle, 0.85 * k, true),
      set(ch.bossFront, P.bossSlam, 0.85 * k, true),
      bake(crateFace(), 1.2 * k),
      bake(weaponIcon(0), 0.8 * k), bake(weaponIcon(1), 0.8 * k), bake(weaponIcon(2), 0.8 * k), bake(weaponIcon(3), 0.8 * k),
      bake(mesas(0), 1), bake(mesas(1), 1), bake(mesas(2), 1),
      bake(rockPillar(1), 0.9 * k), bake(rockPillar(2), 0.9 * k),
    ]);
    return { allyRun, allyShoot, allyFront, enemy, bossIdle, bossSlam, crate, weapons: [w0, w1, w2, w3], mesas: [m0, m1, m2], pillars: [p0, p1] };
  }

  async function framesOf(svgs, scale, withWhite) {
    const out = await Promise.all(svgs.map(s => bake(s, scale)));
    return withWhite ? { frames: out, white: out.map(whiteOf) } : { frames: out };
  }

  R.art = { crateFace, weaponIcon, mesas, rockPillar, bakeAll, loadSVG };
})(window);
