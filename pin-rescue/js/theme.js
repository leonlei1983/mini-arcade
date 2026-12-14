// 小礦工拔拔樂：主題素材——A. 冒險漫畫風（使用者 12-14 選定：「選A」）
// 換主題或換圖只改這個檔。舊的 Q 版主題留在 docs/previews/pin-rescue-chibi.theme.js。
//
// 每個 sprite：{ w, h, svg, anchor?, frames? }
//   w／h：遊戲世界（360×640）裡的大小；角色是「參考半徑」ref.heroR／ref.monsterR 時的大小，球是半徑 ref.ballR 時的大小
//   svg：手寫 SVG 字串（frames 有的話是多格動畫，svg＝第 1 格）
//   anchor：貼地點在圖裡的比例位置 [x, y]（沒寫＝正中央）
// 遊戲先把 SVG 烘成點陣圖再 drawImage（art.js），所以 SVG 裡可以用漸層／pattern（只在載入時算一次）；
// 不用 filter、<text>（文字由 art.js 用 canvas 字型補上，iPad 比較穩）。
//
// 畫風：粗黑墨線 #170d0b、兩階賽璐璐明暗、網點、岩漿把洞照橘、漫畫集中線與爆炸對話框。
// 原創守則：主角＝正常比例尋寶冒險家（紅頭巾＋小頭燈、深青色外套、斜背皮包、紅圍巾）；
// 怪物＝駝背紫灰「洞穴潛伏者」（骨刺、發光黃眼）。不參考任何現有角色。
(function (root) {
  'use strict';
  const P = root.Pin = root.Pin || {};

  // ---------- 色票 ----------
  const K = '#170d0b';
  const PAL = {
    ink: K,
    cave: '#1e1019', caveTop: '#140c19', caveBot: '#34160e',
    rock: '#4a3450', rockDark: '#2b1b2f', rockLight: '#6c5272', rockEdge: '#8a6c92',
    letterbox: '#0d0710',
    gold: '#ffd23a', goldDark: '#c77800',
    water: '#2f86ee', waterInk: K,
    lava: '#ff5a14', lavaInk: '#3a0800', lavaCore: '#ffd23a',
    stone: '#857a91',
    danger: '#d8231a', vignette: '#ff2a00',
    banner: '#c8442a', text: '#fff', textGold: '#ffd23a',
    glowLava: '#ff7a1a', glowGold: '#ffc23a',
  };

  // ---------- 共用零件 ----------
  const svg = (x, y, w, h, body, defs = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
  const DEF = {
    gold: `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".42" stop-color="#ffd23a"/><stop offset=".42" stop-color="#e99a12"/><stop offset="1" stop-color="#c77800"/></linearGradient>`,
    stone: `<linearGradient id="stone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9d93a8"/><stop offset=".5" stop-color="#857a91"/><stop offset=".5" stop-color="#5e546b"/><stop offset="1" stop-color="#4c4358"/></linearGradient>`,
    pin: `<linearGradient id="pin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".38" stop-color="#ffd23a"/><stop offset=".38" stop-color="#e3970e"/><stop offset="1" stop-color="#b06e00"/></linearGradient>`,
    eye: `<radialGradient id="eye"><stop offset="0" stop-color="#ffe14a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient>`,
    dots: (c = '#000', op = 0.38, s = 5, r = 1) => `<pattern id="dots" width="${s}" height="${s}" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="${c}" opacity="${op}"/></pattern>`,
    glow: (id, c0, c1, a0) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c0}" stop-opacity="${a0}"/><stop offset=".45" stop-color="${c1}" stop-opacity="${a0 * 0.45}"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient>`,
  };
  const limb = (d, wo, wi, c) =>
    `<path d="${d}" fill="none" stroke="${K}" stroke-width="${wo}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${wi}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function star(cx, cy, Ro, ri, n = 5, rot = -90) {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = (rot + i * 180 / n) * Math.PI / 180, rr = i % 2 ? ri : Ro;
      d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
    }
    return d + 'Z';
  }
  // 粗糙爆炸星（漫畫對話框）：尖角長短交錯
  function burst(cx, cy, rx, ry, n, seed) {
    let d = '', s = seed;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const k = i % 2 ? 0.64 + rnd() * 0.08 : 0.92 + rnd() * 0.16;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1);
    }
    return d + 'Z';
  }
  // 可無縫拼貼：碰到邊的形狀，在對邊再畫一次
  const wrap = (T, items, fn) => items.map(([x, y, r, ...rest]) => {
    let o = '';
    for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
      const X = x + dx, Y = y + dy;
      if (X + r < 0 || X - r > T || Y + r < 0 || Y - r > T) continue;
      o += fn(X, Y, r, ...rest);
    }
    return o;
  }).join('');
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // =====================================================================
  // 主角：尋寶冒險家（腳底在 (0,0)，往上約 212）
  // viewBox x -64..64、y -234..10 → 128×244；世界大小 48×91.5（參考半徑 16）
  // =====================================================================
  const HV = [-64, -234, 128, 244];
  const HS = { skin: '#dc9c6a', skinS: '#a6623a', jak: '#23707a', jakS: '#144a52', pants: '#5e4a30', scarf: '#c8442a', scarfS: '#8e2a18' };
  const boot = (bx, dir, by = 0, rot = 0) =>
    `<g transform="translate(${bx} ${by}) rotate(${rot}) scale(${dir} 1)"><path d="M8 0 L8 -17 L-5 -17 Q-8 -9 -15 -6 Q-18 -4 -17 0 Z" fill="#3b2618" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 -12 L-6 -12" stroke="#6a4630" stroke-width="2"/></g>`;
  const handOf = a => a.match(/-?[\d.]+/g).slice(-2).map(Number);
  const soot = (cs) => cs.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#2a2228" opacity=".6"/>`).join('');

  // 上半身（外套、皮包、圍巾、手臂、頭）；pose 決定手與臉
  function heroUpper(pose, arms, o2 = {}) {
    const { skin, skinS, jak, jakS, scarf, scarfS } = HS;
    let o = '';
    o += `<path d="M-20 -98 L-23 -88 L23 -88 L20 -98Z" fill="${jak}" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>`;
    o += `<path d="M-21 -158 Q-27 -130 -20 -98 L20 -98 Q27 -130 21 -158 Q0 -165 -21 -158Z" fill="${jak}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`;
    o += `<path d="M6 -161 Q23 -152 21 -128 Q23 -110 20 -98 L9 -98 Q14 -130 6 -161Z" fill="${jakS}"/>`;
    o += `<path d="M-7 -161 L0 -139 L7 -161 Z" fill="#eadcbf" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/>`;
    o += `<path d="M-17 -157 L17 -104" stroke="${K}" stroke-width="7.5" stroke-linecap="round"/><path d="M-17 -157 L17 -104" stroke="#8a5428" stroke-width="4.5" stroke-linecap="round"/>`;
    o += `<rect x="-21" y="-107" width="42" height="8" fill="#4a2e1a" stroke="${K}" stroke-width="2"/><rect x="-4" y="-108.5" width="8" height="11" rx="1" fill="#f0bd3a" stroke="${K}" stroke-width="1.6"/>`;
    o += `<path d="M13 -104 h17 v14 q0 3 -3 3 h-11 q-3 0 -3 -3Z" fill="#7a4a22" stroke="${K}" stroke-width="2.4"/><path d="M13 -104 h17 v6 h-17Z" fill="#5a3416" stroke="${K}" stroke-width="2"/>`;
    o += `<path d="M-15 -128 L-6 -128" stroke="${jakS}" stroke-width="2"/>`;
    if (o2.soot) o += soot([[-12, -140, 7, 5], [10, -120, 6, 4], [-4, -108, 9, 3]]);
    // 圍巾
    o += `<path d="M-14 -161 Q0 -153 14 -161 Q16 -170 0 -168 Q-16 -170 -14 -161Z" fill="${scarf}" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/><path d="M3 -160 Q10 -161 13 -165" stroke="${scarfS}" stroke-width="2" fill="none"/>`;
    // 手臂
    o += limb(arms[0], 13, 9, jak) + limb(arms[1], 13, 9, jak);
    o += `<path d="${arms[1]}" fill="none" stroke="${jakS}" stroke-width="3" stroke-linecap="round" transform="translate(2 1)"/>`;
    for (const a of arms) {
      const [hx, hy] = handOf(a);
      o += `<circle cx="${hx}" cy="${hy}" r="5" fill="${skin}" stroke="${K}" stroke-width="2.2"/>`;
      if (pose === 'scared') o += `<path d="M${hx - 3} ${hy - 4} l-1 -3 M${hx} ${hy - 5} l0 -3.5 M${hx + 3} ${hy - 4} l1 -3" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/><path d="M${hx - 3} ${hy - 4} l-1 -3 M${hx} ${hy - 5} l0 -3.5 M${hx + 3} ${hy - 4} l1 -3" stroke="${skin}" stroke-width="1.2" stroke-linecap="round"/>`;
    }
    if (pose === 'happy') {
      const [hx, hy] = handOf(arms[1]);
      o += `<circle cx="${hx + 1}" cy="${hy - 8}" r="7" fill="url(#gold)" stroke="${K}" stroke-width="2"/><circle cx="${hx + 1}" cy="${hy - 8}" r="4" fill="none" stroke="#a86400" stroke-width="1"/>`;
      o += `<path d="${star(hx + 12, hy - 18, 5, 2, 4, 0)}" fill="#fff3b8" stroke="${K}" stroke-width="1.2"/>`;
    }
    // 頭
    o += `<rect x="-4.5" y="-170" width="9" height="11" fill="${skinS}" stroke="${K}" stroke-width="1.6"/>`;
    o += `<path d="M-12 -190 Q-13.5 -176 -9 -169 Q-4 -164 0 -164 Q4 -164 9 -169 Q13.5 -176 12 -190 Q0 -201 -12 -190Z" fill="${skin}" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>`;
    o += `<path d="M5 -199 Q13 -192 12.6 -184 Q12 -174 8 -169 Q4 -165 1 -164.5 Q9 -174 8 -186 Q7 -194 5 -199Z" fill="${skinS}"/>`;
    o += `<path d="M12.5 -182 q3.5 0 3 4 q-.5 3 -3.5 2.5" fill="${skinS}" stroke="${K}" stroke-width="1.6"/>`;
    // 短刺頭髮（失敗時被燒得更翹）
    const hair = o2.soot
      ? 'M-13.5 -185 Q-19 -197 -13 -204 L-17 -214 L-6 -207 L-2 -218 L4 -207 L14 -215 L11 -203 Q19 -197 13.5 -185 Q12 -192 6 -193 Q0 -190 -6 -193 Q-12 -192 -13.5 -185Z'
      : 'M-13.5 -185 Q-17 -197 -10 -203 L-12 -210 L-4 -205 L0 -212 L4 -205 L12 -209 L9 -202 Q17 -197 13.5 -185 Q12 -192 6 -193 Q0 -190 -6 -193 Q-12 -192 -13.5 -185Z';
    o += `<path d="${hair}" fill="#2a1812" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`;
    // 紅頭巾＋小頭燈（失敗時頭燈熄掉、頭巾歪）
    if (o2.soot) {
      o += `<path d="M-13 -188 Q0 -196 13 -193 L12.8 -189.5 Q0 -192.5 -12.8 -184.5Z" fill="${scarf}" stroke="${K}" stroke-width="1.5"/>`;
      o += `<circle cx="1" cy="-192.5" r="2.7" fill="#6b6258" stroke="${K}" stroke-width="1.1"/>`;
    } else {
      o += `<path d="M-13 -190 Q0 -195.5 13 -190 L12.8 -186.5 Q0 -191.5 -12.8 -186.5Z" fill="${scarf}" stroke="${K}" stroke-width="1.5"/>`;
      o += `<circle cx="0" cy="-191.3" r="2.7" fill="#fff4b8" stroke="${K}" stroke-width="1.1"/>`;
    }
    // 臉
    if (pose === 'idle') {
      o += `<path d="M-8.5 -185 L-3 -185.5 M3 -185.5 L8.5 -185" stroke="${K}" stroke-width="1.7" stroke-linecap="round"/><ellipse cx="-5" cy="-180.5" rx="1.5" ry="2" fill="${K}"/><ellipse cx="5" cy="-180.5" rx="1.5" ry="2" fill="${K}"/>`;
      o += `<path d="M.5 -179 L2 -175 L-.5 -174.5" stroke="#7a4426" stroke-width="1" fill="none"/><path d="M-3.5 -170.5 Q0 -171.8 3.5 -170.2" stroke="${K}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    } else if (pose === 'scared') {
      o += `<path d="M-9 -185.5 L-3 -189 M3 -189 L9 -185.5" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/>`;
      o += `<ellipse cx="-5" cy="-180.5" rx="3.2" ry="3.5" fill="#fff" stroke="${K}" stroke-width="1.1"/><ellipse cx="5" cy="-180.5" rx="3.2" ry="3.5" fill="#fff" stroke="${K}" stroke-width="1.1"/><circle cx="-5" cy="-180" r="1.1" fill="${K}"/><circle cx="5" cy="-180" r="1.1" fill="${K}"/>`;
      o += `<path d="M-4.2 -172.5 Q0 -175.5 4.2 -172.5 Q4.5 -166 0 -165.6 Q-4.5 -166 -4.2 -172.5Z" fill="#3b0c0c" stroke="${K}" stroke-width="1.2"/><path d="M-3.4 -172.9 Q0 -175 3.4 -172.9 L3.2 -171.6 Q0 -173.4 -3.2 -171.6Z" fill="#fff"/>`;
      o += `<path d="M17 -203 Q20.5 -197 17 -195 Q13.5 -197 17 -203Z" fill="#a9e4ff" stroke="${K}" stroke-width="1.1"/><path d="M-18 -196 Q-15.5 -191.5 -18 -190 Q-20.5 -191.5 -18 -196Z" fill="#a9e4ff" stroke="${K}" stroke-width="1"/>`;
      // 驚嚇線
      o += `<path d="M-24 -206 l-6 -6 M-26 -196 l-8 -2 M24 -208 l5 -7 M27 -198 l8 -3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
    } else if (pose === 'happy') {
      o += `<path d="M-9 -187 L-3 -188 M3 -188 L9 -187" stroke="${K}" stroke-width="1.7" stroke-linecap="round"/><path d="M-7.5 -180 Q-5 -183.5 -2.5 -180 M2.5 -180 Q5 -183.5 7.5 -180" stroke="${K}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
      o += `<path d="M-5.5 -173.5 Q0 -172.5 5.5 -173.5 Q4.5 -166 0 -165.8 Q-4.5 -166 -5.5 -173.5Z" fill="#3b0c0c" stroke="${K}" stroke-width="1.2"/><path d="M-4.8 -173.3 Q0 -172.4 4.8 -173.3 L4.4 -171.5 Q0 -170.8 -4.4 -171.5Z" fill="#fff"/>`;
    } else if (pose === 'lose') {
      // 漩渦眼＋波浪嘴＋臉上黑灰
      o += soot([[-7, -176, 4, 2.6], [8, -184, 3, 2]]);
      const sw = (x, y) => `<path d="M${x} ${y} m-.6 .6 a1.4 1.4 0 1 1 2.2 -1.1 a3 3 0 1 1 -5 2.2" fill="none" stroke="${K}" stroke-width="1.3" stroke-linecap="round"/>`;
      o += sw(-5, -181) + sw(5, -181);
      o += `<path d="M-4.5 -170.5 q1.5 -2 3 0 t3 0 t3 0" stroke="${K}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    }
    return o;
  }

  function hero(pose, frame = 0) {
    const { pants, scarf } = HS;
    const legs = {
      idle: ['M-9 -100 L-12 -56 L-14 -14', 'M9 -100 L12 -56 L14 -14'],
      scared: ['M-9 -100 L-19 -57 L-25 -14', 'M9 -100 L21 -60 L28 -14'],
      happy: ['M-9 -100 L-15 -56 L-20 -14', 'M9 -100 L16 -56 L21 -14'],
    }[pose];
    const feet = { idle: [-14, 14], scared: [-25, 28], happy: [-20, 21] }[pose];
    const arms = {
      idle: frame ? ['M-20 -150.5 L-27.5 -124.5 L-26.5 -100.5', 'M20 -150.5 L27.5 -124.5 L26.5 -100.5'] : ['M-20 -152 L-27 -126 L-26 -102', 'M20 -152 L27 -126 L26 -102'],
      scared: ['M-20 -152 L-39 -134 L-29 -171', 'M20 -152 L41 -136 L34 -174'],
      happy: ['M-20 -152 L-36 -175 L-31 -207', 'M20 -152 L37 -177 L35 -209'],
    }[pose];
    const tail = pose === 'scared' ? 'M7 -160 Q26 -166 40 -178 L42 -170 Q28 -154 6 -153 Z' : pose === 'happy' ? 'M7 -160 Q28 -160 44 -150 L40 -143 Q24 -150 6 -153 Z' : 'M7 -160 Q20 -150 26 -132 L20 -130 Q16 -146 5 -153 Z';
    let o = `<ellipse cx="0" cy="0" rx="34" ry="4.5" fill="#000" opacity=".45"/>`;
    const up = frame ? -1.5 : 0; // 呼吸：上半身微微抬起
    o += `<g transform="translate(0 ${up})"><path d="${tail}" fill="${scarf}" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/></g>`;
    o += limb(legs[0], 17, 12.5, pants) + limb(legs[1], 17, 12.5, pants);
    o += `<path d="${legs[1]}" fill="none" stroke="#3d2f1c" stroke-width="4" stroke-linecap="round" transform="translate(3 0)" opacity=".9"/>`;
    o += boot(feet[0], 1) + boot(feet[1], -1);
    o += `<g transform="translate(0 ${up})">${heroUpper(pose, arms)}</g>`;
    return svg(...HV, o, DEF.gold);
  }

  // 失敗：被燒得灰頭土臉、一屁股坐在地上（漫畫式，不血腥）
  function heroLose() {
    const { pants } = HS;
    let o = `<ellipse cx="0" cy="0" rx="44" ry="5" fill="#000" opacity=".45"/>`;
    // 坐姿的腿：膝蓋往外、靴底朝前
    o += limb('M-9 -32 L-28 -22 L-42 -6', 17, 12.5, pants) + limb('M9 -32 L28 -22 L42 -6', 17, 12.5, pants);
    o += soot([[-30, -20, 6, 4], [26, -16, 5, 3]]);
    o += boot(-44, 1, 0, -20) + boot(44, -1, 0, 20);
    // 上半身整個往下坐、歪一邊
    const arms = ['M-20 -152 L-36 -126 L-44 -104', 'M20 -152 L36 -128 L46 -108'];
    o += `<g transform="translate(0 66) rotate(-9 0 -98)">${heroUpper('lose', arms, { soot: true })}</g>`;
    // 頭頂冒煙（三團灰煙＋墨線）
    const sm = [[-10, -150, 7], [-2, -162, 9], [8, -176, 7], [16, -188, 5]];
    o += sm.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 2}" fill="${K}"/>`).join('') +
      sm.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9a8f96"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.5}" fill="#c9bfc4"/>`).join('');
    // 頭上轉圈的小星星
    o += `<path d="${star(-26, -150, 6, 2.6)}" fill="#ffd23a" stroke="${K}" stroke-width="1.4"/><path d="${star(24, -146, 5, 2.2)}" fill="#ffd23a" stroke="${K}" stroke-width="1.4"/>`;
    return svg(...HV, o, DEF.gold);
  }

  // =====================================================================
  // 怪物：駝背的洞穴潛伏者（腳底在 (0,0)，高約 128）
  // viewBox x -62..62、y -136..8 → 124×144；世界大小 46×53.4（參考半徑 16）
  // =====================================================================
  const MV = [-62, -136, 124, 144];
  function monster(mode, frame = 0) {
    const burnt = mode === 'burnt';
    const b = burnt ? '#2c2430' : '#4e3f6e', bS = burnt ? '#18121b' : '#33284b', belly = burnt ? '#3f3540' : '#7a6a94', bellyL = burnt ? '#2c2430' : '#5a4b74';
    const bone = burnt ? '#5d544c' : '#dccfb0', boneS = burnt ? '#3e3732' : '#a8997a';
    const walk = mode === 'walk';
    const bob = walk ? (frame ? -3 : 0) : (frame ? -1.2 : 0);
    let o = `<ellipse cx="0" cy="0" rx="40" ry="4.5" fill="#000" opacity=".45"/>`;
    let legs = ['M-28 -66 L-48 -38 L-44 -7', 'M30 -66 L49 -36 L46 -7'];
    if (walk) legs = frame ? ['M-28 -66 L-40 -38 L-30 -6', 'M30 -66 L54 -40 L54 -9'] : ['M-28 -66 L-52 -40 L-52 -9', 'M30 -66 L42 -38 L32 -6'];
    const sq = burnt ? 'translate(0 0) scale(1.08 .82)' : `translate(0 ${bob})`;
    let body = '';
    body += limb(legs[0], 14, 9.5, b) + limb(legs[1], 14, 9.5, bS);
    body += `<path d="M-36 0 Q-46 -46 -28 -80 Q-10 -106 14 -102 Q40 -96 42 -60 Q46 -26 36 0 Z" fill="${b}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`;
    body += `<path d="M18 -100 Q40 -92 41 -60 Q45 -26 36 0 L23 0 Q33 -44 18 -100Z" fill="${bS}"/>`;
    body += `<path d="M-36 0 Q-46 -46 -28 -80 Q-10 -106 14 -102 Q40 -96 42 -60 Q46 -26 36 0 Z" fill="url(#dots)"/>`;
    body += `<path d="M-20 -3 Q-25 -26 -13 -36 Q4 -42 15 -32 Q22 -20 18 -3 Z" fill="${belly}" stroke="${K}" stroke-width="2"/><path d="M-14 -24 Q0 -28 12 -22 M-17 -13 Q0 -17 16 -12" stroke="${bellyL}" stroke-width="1.8" fill="none"/>`;
    for (const d of ['M-26 -84 L-36 -110 L-13 -95Z', 'M-8 -100 L-8 -128 L8 -102Z', 'M14 -100 L27 -122 L29 -92Z'])
      body += `<path d="${d}" fill="${bone}" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>`;
    body += `<path d="M-8 -118 L-2 -103 L8 -102Z M22 -110 L27 -104 L29 -92Z" fill="${boneS}"/>`;
    if (burnt) {
      // 焦黑：叉叉眼、張嘴吐煙、身上餘燼
      body += `<path d="M-16 -74 l8 8 M-8 -74 l-8 8 M8 -74 l8 8 M16 -74 l-8 8" stroke="#ffcf6a" stroke-width="2.6" stroke-linecap="round"/>`;
      body += `<ellipse cx="0" cy="-46" rx="10" ry="7" fill="#120a0c" stroke="${K}" stroke-width="2"/>`;
      for (const [x, y] of [[-24, -30], [20, -58], [-6, -88], [28, -20]]) body += `<circle cx="${x}" cy="${y}" r="2.6" fill="#ff7a1a"/><circle cx="${x}" cy="${y}" r="1.2" fill="#ffe14a"/>`;
    } else {
      body += `<circle cx="-11" cy="-69" r="12" fill="url(#eye)"/><circle cx="11" cy="-69" r="12" fill="url(#eye)"/>`;
      body += `<path d="M-19 -73 L-4 -68 L-6 -63.5 L-18 -67Z" fill="#ffe14a" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/><path d="M19 -73 L4 -68 L6 -63.5 L18 -67Z" fill="#ffe14a" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/>`;
      body += `<path d="M-11 -70.5 L-10.5 -65 M11 -70.5 L10.5 -65" stroke="${K}" stroke-width="1.6"/>`;
      body += `<path d="M-24 -76 Q-12 -84 0 -73 Q12 -84 24 -76" stroke="${K}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
      const jaw = walk && frame ? 4 : 0;
      body += `<path d="M-22 -54 Q0 -42 22 -54 Q15 ${-32 + jaw} 0 ${-32 + jaw} Q-15 ${-32 + jaw} -22 -54Z" fill="#250810" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>`;
      body += `<path d="M-19 -52 L-15 -45 L-12 -49 L-8 -42.5 L-4 -47.5 L0 -41.5 L4 -47.5 L8 -42.5 L12 -49 L15 -45 L19 -52 Q0 -42 -19 -52Z" fill="#f2ead2" stroke="${K}" stroke-width="1"/>`;
      body += `<path d="M-10 ${-33.5 + jaw} L-7 ${-39 + jaw} L-4 ${-33.2 + jaw} M4 ${-33.2 + jaw} L7 ${-39 + jaw} L10 ${-33.5 + jaw}" fill="#f2ead2" stroke="${K}" stroke-width="1"/>`;
    }
    const lf = handOf(legs[0])[0], rf = handOf(legs[1])[0];
    for (const hx of [lf, rf]) body += `<path d="M${hx - 6} -4 l-2 6 l4 -3 l2 5 l2 -5 l4 3 l-2 -6Z" fill="${burnt ? '#5d544c' : '#f2ead2'}" stroke="${K}" stroke-width="1.3" stroke-linejoin="round"/>`;
    o += `<g transform="${sq}">${body}</g>`;
    if (burnt) {
      const sm = [[-6, -104, 8], [4, -116, 10], [-4, -128, 6]];
      o += sm.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 2}" fill="${K}"/>`).join('') + sm.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8f858b"/>`).join('');
    }
    return svg(...MV, o, DEF.eye + DEF.dots('#000', 0.3, 5, 1));
  }

  // =====================================================================
  // 球：參考半徑 10（世界單位）。viewBox 40×40，球心 (20,20)，半徑 10 ↔ 15 單位 → 世界大小 26.67
  // 水／岩漿分兩層：先畫 *_ink（黑色大圓），再畫彩色圓 → 相鄰的球自動融成一團、只有外圍有墨線
  // =====================================================================
  const BR = 15, BW = 40 / BR * 10;
  const ball = (body, defs = '') => svg(0, 0, 40, 40, body, defs);
  const S = {};
  S.gold = ball(`<circle cx="20" cy="20" r="${BR}" fill="url(#gold)" stroke="${K}" stroke-width="3"/><circle cx="20" cy="20" r="7.6" fill="none" stroke="#a86400" stroke-width="2.2"/><path d="M12 14 Q15 10 19 9.5" stroke="#fff8d0" stroke-width="2.6" fill="none" stroke-linecap="round"/>`, DEF.gold);
  S.stone = ball(`<circle cx="20" cy="20" r="${BR}" fill="url(#stone)" stroke="${K}" stroke-width="3"/><path d="M14 13 l5 5 l-2 6 M24 25 l4 3" stroke="#3a3244" stroke-width="2" fill="none" stroke-linecap="round"/>`, DEF.stone);
  S.waterInk = ball(`<circle cx="20" cy="20" r="${BR * 1.32}" fill="${K}"/>`);
  S.water = ball(`<circle cx="20" cy="20" r="${BR * 1.06}" fill="#2f86ee"/><path d="M8 26 A13 13 0 0 0 30 31" stroke="#1f62c4" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  S.waterHi = ball(`<circle cx="20" cy="20" r="${BR * 1.06}" fill="#2f86ee"/><circle cx="14.6" cy="14.6" r="5.2" fill="#c8ecff"/>`);
  S.lavaInk = ball(`<circle cx="20" cy="20" r="${BR * 1.32}" fill="#3a0800"/>`);
  S.lava = ball(`<circle cx="20" cy="20" r="${BR * 1.06}" fill="#ff5a14"/><path d="M8 26 A13 13 0 0 0 30 31" stroke="#d8340a" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  S.lavaCore = ball(`<circle cx="20" cy="20" r="${BR * 1.06}" fill="#ff5a14"/><circle cx="20" cy="20" r="7.8" fill="#ffd23a"/><circle cx="18" cy="18" r="3" fill="#fff6c0"/>`);

  // 光暈（用 'lighter' 疊在岩漿／金幣附近，把洞壁照亮）
  S.glowLava = svg(0, 0, 100, 100, `<circle cx="50" cy="50" r="50" fill="url(#g)"/>`, DEF.glow('g', '#ff8a1e', '#ff4a00', 0.55));
  S.glowGold = svg(0, 0, 100, 100, `<circle cx="50" cy="50" r="50" fill="url(#g)"/>`, DEF.glow('g', '#ffd84a', '#ffb000', 0.35));
  S.glowRed = svg(0, 0, 100, 100, `<circle cx="50" cy="50" r="50" fill="url(#g)"/>`, DEF.glow('g', '#ff5a2a', '#ff2a00', 0.7));

  // =====================================================================
  // 插銷：金色長棒＋圓環把手。棒身用 pin_rod 沿長度拉長（橫向條紋，拉長不變形），尾端蓋 pin_tip，把手畫 pin_handle
  // 棒粗 ref.pinW（世界單位）；pin_rod 64×16 單位 ↔ 世界 40×10
  // =====================================================================
  S.pinRod = svg(0, 0, 64, 16, `<rect x="-4" y="1.6" width="72" height="12.8" fill="url(#pin)"/><path d="M-4 1.8 H68 M-4 14.2 H68" stroke="${K}" stroke-width="3.6"/><path d="M-4 5.2 H68" stroke="#fff8d0" stroke-width="1.4" opacity=".8"/>`, DEF.pin);
  // 棒尖：左端圓頭（16×16 單位 ↔ 世界 10×10），右半邊與棒身接起來
  S.pinTip = svg(0, 0, 16, 16, `<path d="M16 1.8 H8 A6.2 6.2 0 0 0 8 14.2 H16Z" fill="url(#pin)" stroke="${K}" stroke-width="3.2" stroke-linejoin="round"/><path d="M16 5.2 H8" stroke="#fff8d0" stroke-width="1.4" opacity=".8"/>`, DEF.pin);
  // 把手：圓環，中心在圖中心；接棒的那側在左邊（x=0）。48×48 單位 ↔ 世界 24×24
  S.pinHandle = svg(0, 0, 48, 48, `<rect x="0" y="17.6" width="12" height="12.8" fill="url(#pin)" stroke="${K}" stroke-width="3.2"/>` +
    `<circle cx="27" cy="24" r="13" fill="none" stroke="${K}" stroke-width="11"/><circle cx="27" cy="24" r="13" fill="none" stroke="url(#pin)" stroke-width="5.6"/>` +
    `<path d="M18 15 A12 12 0 0 1 30 11.5" stroke="#fff8d0" stroke-width="2" fill="none" stroke-linecap="round"/>`, DEF.pin.replace('x2="0" y2="1"', 'x2="1" y2="1"'));

  // =====================================================================
  // 拼貼（64×64 世界單位，可無縫）
  // =====================================================================
  {
    const R = rng(7);
    const facets = Array.from({ length: 9 }, () => [R() * 64, R() * 64, 7 + R() * 7, R()]);
    const chips = Array.from({ length: 7 }, () => [R() * 64, R() * 64, 2 + R() * 2.5]);
    S.wall = svg(0, 0, 64, 64,
      `<rect width="64" height="64" fill="#4a3450"/>` +
      wrap(64, facets, (x, y, r, t) => `<path d="M${x - r} ${y} L${x - r * 0.3} ${y - r * 0.8} L${x + r * 0.7} ${y - r * 0.5} L${x + r} ${y + r * 0.3} L${x + r * 0.2} ${y + r * 0.8} L${x - r * 0.7} ${y + r * 0.5}Z" fill="${t > 0.5 ? '#3d2a44' : '#55405e'}"/>` +
        `<path d="M${x - r} ${y} L${x - r * 0.3} ${y - r * 0.8} L${x + r * 0.7} ${y - r * 0.5}" stroke="#6c5272" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
        `<path d="M${x + r} ${y + r * 0.3} L${x + r * 0.2} ${y + r * 0.8} L${x - r * 0.7} ${y + r * 0.5}" stroke="#1a0f1e" stroke-width="1.3" fill="none" stroke-linecap="round"/>`) +
      wrap(64, chips, (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2e1f36"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.45}" fill="#7a5c84"/>`) +
      `<rect width="64" height="64" fill="url(#dots)"/>`,
      DEF.dots('#000', 0.3, 4, 0.8));
    const R2 = rng(19);
    const blobs = Array.from({ length: 6 }, () => [R2() * 64, R2() * 64, 6 + R2() * 9]);
    const specks = Array.from({ length: 10 }, () => [R2() * 64, R2() * 64, 0.8 + R2() * 1.2]);
    S.bg = svg(0, 0, 64, 64,
      `<rect width="64" height="64" fill="#1e1019"/>` +
      wrap(64, blobs, (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="#170c14"/><path d="M${x - r * 0.8} ${y - r * 0.3} Q${x} ${y - r * 0.85} ${x + r * 0.8} ${y - r * 0.3}" stroke="#2c1a28" stroke-width="1.2" fill="none"/>`) +
      wrap(64, specks, (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3a2433"/>`) +
      `<rect width="64" height="64" fill="url(#dots)"/>`,
      DEF.dots('#000', 0.25, 5, 0.9));
  }

  // =====================================================================
  // 寶箱／寶藏
  // =====================================================================
  function chest(open) {
    let o = `<ellipse cx="50" cy="76" rx="44" ry="5" fill="#000" opacity=".45"/>`;
    if (open) {
      o += `<path d="M16 40 L20 12 Q50 2 80 12 L84 40Z" fill="#6a3a1c" stroke="${K}" stroke-width="3.2" stroke-linejoin="round"/><path d="M22 36 L25 16 Q50 8 75 16 L78 36Z" fill="#2a140a"/>`;
      // 金幣堆
      const cs = [[30, 46], [42, 40], [54, 38], [66, 44], [36, 34], [50, 30], [62, 34], [46, 22]];
      o += cs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="url(#gold)" stroke="${K}" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="4" fill="none" stroke="#a86400" stroke-width="1.2"/>`).join('');
      o += `<path d="${star(72, 20, 7, 2.6, 4, 0)}" fill="#fff3b8" stroke="${K}" stroke-width="1.4"/><path d="${star(24, 24, 5, 2, 4, 0)}" fill="#fff3b8" stroke="${K}" stroke-width="1.2"/>`;
    }
    o += `<path d="M12 44 H88 L84 76 H16Z" fill="#8a4e24" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/>`;
    o += `<path d="M60 44 H88 L84 76 H58Z" fill="#6a3a1c"/>`;
    o += `<path d="M12 44 H88 L84 76 H16Z" fill="none" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/>`;
    o += `<path d="M14 54 H86 M30 44 V76 M70 44 V76" stroke="#f0bd3a" stroke-width="5"/><path d="M14 54 H86 M30 44 V76 M70 44 V76" stroke="${K}" stroke-width="1.2" opacity=".5"/>`;
    if (!open) o += `<path d="M10 46 Q50 24 90 46 L88 50 H12Z" fill="#8a4e24" stroke="${K}" stroke-width="3.2" stroke-linejoin="round"/>`;
    o += `<rect x="44" y="50" width="12" height="14" rx="2" fill="#ffd23a" stroke="${K}" stroke-width="2.4"/><circle cx="50" cy="56" r="2" fill="${K}"/>`;
    return svg(0, 0, 100, 84, o, DEF.gold);
  }

  // =====================================================================
  // UI 圖示（80×80 單位；粗墨線、平塗兩階）
  // =====================================================================
  const icon = (body, defs = '') => svg(0, 0, 80, 80, body, defs);
  const disc = (fill, shade) => `<circle cx="40" cy="43" r="34" fill="${K}"/><circle cx="40" cy="40" r="34" fill="${fill}" stroke="${K}" stroke-width="5"/><path d="M14 54 A30 30 0 0 0 66 54 A34 34 0 0 1 14 54Z" fill="${shade}"/>`;
  const white = (d, w = 7) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const whiteFill = (d) => `<path d="${d}" fill="#fff" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/>`;
  S.iconRetry = icon(disc('#e2452a', '#a82a16') + white('M30 27 A16 16 0 1 1 26 50') + whiteFill('M21 20 L33 30 L20 35Z'));
  S.iconMenu = icon(disc('#3a2a44', '#241a2c') + [[24, 24], [42, 24], [24, 42], [42, 42]].map(([x, y]) => `<rect x="${x}" y="${y}" width="14" height="14" rx="3" fill="#fff" stroke="${K}" stroke-width="3"/>`).join(''));
  S.iconNext = icon(disc('#ffd23a', '#e3970e') + `<path d="M30 22 L58 40 L30 58Z" fill="${K}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>`);
  const speaker = 'M18 32 H28 L42 20 V60 L28 48 H18Z';
  S.iconSoundOn = icon(disc('#23707a', '#144a52') + whiteFill(speaker) + white('M49 31 q7 9 0 18', 4.5) + white('M56 24 q13 16 0 32', 4.5));
  S.iconSoundOff = icon(disc('#5e546b', '#433b4e') + whiteFill(speaker) + white('M50 31 L64 49 M64 31 L50 49', 4.5));
  S.iconLock = icon(`<path d="M26 38 V28 a14 14 0 0 1 28 0 V38" fill="none" stroke="${K}" stroke-width="15" stroke-linecap="round"/><path d="M26 38 V28 a14 14 0 0 1 28 0 V38" fill="none" stroke="#9d93a8" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M14 36 L66 34 L64 70 L16 72Z" fill="#857a91" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/><path d="M44 35 L66 34 L64 70 L42 71Z" fill="#5e546b"/><path d="M14 36 L66 34 L64 70 L16 72Z" fill="none" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<circle cx="40" cy="50" r="5" fill="${K}"/><path d="M40 52 V61" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`);
  S.starOn = icon(`<path d="${star(40, 43, 34, 16)}" fill="${K}"/><path d="${star(40, 40, 34, 16)}" fill="#ffd23a" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<path d="M40 6 L40 40 L72 30 L52 28Z" fill="#fff3b8" opacity=".55"/><path d="M40 40 L60 68 L58 48 L72 30Z" fill="#e3970e" opacity=".9"/><path d="${star(40, 40, 34, 16)}" fill="none" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/>`);
  S.starOff = icon(`<path d="${star(40, 40, 34, 16)}" fill="#3a2a44" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/><path d="${star(40, 40, 24, 11)}" fill="none" stroke="#5e4a6a" stroke-width="2.5" stroke-linejoin="round"/>`);

  // =====================================================================
  // 漫畫特效
  // =====================================================================
  // 爆炸對話框（白底、粗墨線；字由 art.js 補上）。中心在圖中心，120×90 單位 ↔ 世界 84×63
  S.bubble = svg(0, 0, 120, 90, `<path d="${burst(62, 48, 56, 41, 11, 3)}" fill="${K}"/><path d="${burst(60, 45, 56, 41, 11, 3)}" fill="#fff" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>`);
  // 過關橫幅：後面一顆黃色 16 角爆炸星（網點）＋斜斜的紅色橫幅（字由 art.js 補上）。300×200 單位 ↔ 世界 300×200
  S.banner = svg(0, 0, 300, 200,
    `<path d="${star(150, 96, 112, 70, 16, -90)}" fill="#ffd23a" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="${star(150, 96, 112, 70, 16, -90)}" fill="url(#dots)"/>` +
    `<path d="M48 62 L254 50 L246 140 L56 148Z" fill="${K}" transform="translate(4 5)"/><path d="M48 62 L254 50 L246 140 L56 148Z" fill="#c8442a" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<path d="M54 68 L248 57 L247 66 L54 77Z" fill="#e8674a"/>`,
    DEF.dots('#ffcf6a', 0.55, 4, 0.9).replace('fill="#ffcf6a"', 'fill="#c77800"'));
  // 集中線（中心透明、外端收在圓內），兩格交替；360×360 單位；renderer 放大到約 900 畫，外圈落在畫面外
  function speed(seed) {
    const R = rng(seed); let d = '';
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + R() * 0.12, r1 = 28 + R() * 16, r2 = 178, wv = 0.5 + R() * 1.1;
      const c = Math.cos(a), s = Math.sin(a), px = -s * wv, py = c * wv;
      d += `M${(180 + c * r1).toFixed(1)} ${(180 + s * r1).toFixed(1)}L${(180 + c * r2 + px).toFixed(1)} ${(180 + s * r2 + py).toFixed(1)}L${(180 + c * r2 - px).toFixed(1)} ${(180 + s * r2 - py).toFixed(1)}Z`;
    }
    return svg(0, 0, 360, 360, `<path d="${d}" fill="#fff" opacity=".7"/>`);
  }
  // 白煙（水遇岩漿）：一團小圓＋墨線
  const puff = (cs, fill, shade) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 2.4}" fill="${K}"/>`).join('') +
    cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('') +
    cs.map(([x, y, r]) => `<circle cx="${x + r * 0.3}" cy="${y + r * 0.3}" r="${r * 0.55}" fill="${shade}"/>`).join('');
  S.steam = svg(0, 0, 60, 48, puff([[20, 28, 11], [32, 20, 13], [42, 30, 10], [30, 32, 9]], '#f4efe6', '#cbbfb4'));
  S.smoke = svg(0, 0, 60, 48, puff([[20, 28, 11], [32, 20, 13], [42, 30, 10], [30, 32, 9]], '#8f858b', '#6c6368'));
  S.spark = svg(0, 0, 24, 24, `<path d="${star(12, 12, 11, 3.6, 4, 0)}" fill="#ffd23a" stroke="${K}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.4" fill="#fff6c0"/>`);
  S.ember = svg(0, 0, 16, 16, `<circle cx="8" cy="8" r="6" fill="#3a0800"/><circle cx="8" cy="8" r="4.4" fill="#ff7a1a"/><circle cx="7" cy="7" r="2" fill="#ffe14a"/>`);
  S.sparkle = svg(0, 0, 40, 40, `<path d="${star(20, 20, 18, 5, 4, 0)}" fill="#fff6c0" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/><path d="${star(33, 8, 6, 2, 4, 0)}" fill="#ffd23a" stroke="${K}" stroke-width="1.4"/>`);
  S.pop = svg(0, 0, 80, 80, `<path d="${burst(40, 40, 38, 38, 9, 11)}" fill="#ffd23a" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/><path d="${burst(40, 40, 22, 22, 9, 12)}" fill="#fff6c0"/>`);
  S.dust = svg(0, 0, 40, 40, `<path d="M6 20 h10 M24 20 h10 M20 6 v8 M20 26 v8 M9 9 l6 6 M25 25 l6 6 M31 9 l-6 6 M15 25 l-6 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);

  P.theme = {
    name: 'A. 冒險漫畫風',
    colors: PAL,
    // 參考半徑：角色／球的 w,h 是這個半徑時的大小；renderer 依 state 裡實際 r 等比縮放
    ref: { heroR: 16, monsterR: 16, ballR: 10, pinW: 10, wallInk: 2.6 },
    // 烘圖時用 canvas 字型補上的字（iPad 上 SVG-as-image 的 <text> 字型不穩）
    labels: {
      bubble_oops: { base: 'fx_bubble', text: '糟了！', size: 19, color: '#d8231a', x: 0.5, y: 0.53, rot: -6, italic: true },
      banner_clear: { base: 'banner_win', text: '過關！', size: 50, color: '#ffd23a', stroke: K, strokeW: 9, x: 0.5, y: 0.55, rot: -3, italic: true },
      banner_fail: { base: 'banner_win', text: '失敗…', size: 46, color: '#fff', stroke: K, strokeW: 9, x: 0.5, y: 0.55, rot: -3, italic: true },
    },
    sprites: {
      // 主角（腳底錨點；同一個框，換狀態不會跳）
      hero_idle: { w: 48, h: 91.5, anchor: [0.5, 234 / 244], svg: hero('idle', 0), frames: [hero('idle', 0), hero('idle', 1)], fps: 1.6 }, // 待機：雙手垂放、微微呼吸
      hero_scared: { w: 48, h: 91.5, anchor: [0.5, 234 / 244], svg: hero('scared') },  // 驚嚇：雙手舉起張開、眼睛瞪圓、冷汗、圍巾飛起
      hero_happy: { w: 48, h: 91.5, anchor: [0.5, 234 / 244], svg: hero('happy') },    // 歡呼：雙手高舉、右手抓金幣
      hero_lose: { w: 48, h: 91.5, anchor: [0.5, 234 / 244], svg: heroLose() },        // 失敗：灰頭土臉坐地、漩渦眼、頭頂冒煙
      // 怪物（腳底錨點）
      monster_idle: { w: 46, h: 53.4, anchor: [0.5, 136 / 144], svg: monster('idle', 0), frames: [monster('idle', 0), monster('idle', 1)], fps: 2 },
      monster_walk: { w: 46, h: 53.4, anchor: [0.5, 136 / 144], svg: monster('walk', 0), frames: [monster('walk', 0), monster('walk', 1)], fps: 6 },
      monster_burnt: { w: 46, h: 53.4, anchor: [0.5, 136 / 144], svg: monster('burnt') },
      // 球（參考半徑 10，中心錨點）
      ball_gold: { w: BW, h: BW, svg: S.gold },
      ball_stone: { w: BW, h: BW, svg: S.stone },
      ball_water_ink: { w: BW, h: BW, svg: S.waterInk },
      ball_water: { w: BW, h: BW, svg: S.water },
      ball_water_hi: { w: BW, h: BW, svg: S.waterHi },
      ball_lava_ink: { w: BW, h: BW, svg: S.lavaInk },
      ball_lava: { w: BW, h: BW, svg: S.lava },
      ball_lava_core: { w: BW, h: BW, svg: S.lavaCore },
      glow_lava: { w: 100, h: 100, svg: S.glowLava },
      glow_gold: { w: 100, h: 100, svg: S.glowGold },
      glow_red: { w: 100, h: 100, svg: S.glowRed },
      // 插銷零件（粗 10 時的大小）
      pin_rod: { w: 40, h: 10, svg: S.pinRod },
      pin_tip: { w: 10, h: 10, svg: S.pinTip },
      pin_handle: { w: 24, h: 24, anchor: [0, 0.5], svg: S.pinHandle },
      // 拼貼
      tile_wall: { w: 64, h: 64, svg: S.wall },
      tile_bg: { w: 64, h: 64, svg: S.bg },
      // 寶箱
      chest: { w: 60, h: 50.4, anchor: [0.5, 76 / 84], svg: chest(true) },
      chest_closed: { w: 60, h: 50.4, anchor: [0.5, 76 / 84], svg: chest(false) },
      // UI
      icon_retry: { w: 40, h: 40, svg: S.iconRetry },
      icon_menu: { w: 40, h: 40, svg: S.iconMenu },
      icon_next: { w: 40, h: 40, svg: S.iconNext },
      icon_sound_on: { w: 40, h: 40, svg: S.iconSoundOn },
      icon_sound_off: { w: 40, h: 40, svg: S.iconSoundOff },
      icon_lock: { w: 40, h: 40, svg: S.iconLock },
      star_on: { w: 40, h: 40, svg: S.starOn },
      star_off: { w: 40, h: 40, svg: S.starOff },
      // 漫畫特效
      fx_bubble: { w: 84, h: 63, svg: S.bubble },
      banner_win: { w: 300, h: 200, svg: S.banner },
      fx_speed: { w: 360, h: 360, svg: speed(5), frames: [speed(5), speed(9)], fps: 12 },
      fx_steam: { w: 30, h: 24, svg: S.steam },
      fx_smoke: { w: 30, h: 24, svg: S.smoke },
      fx_spark: { w: 12, h: 12, svg: S.spark },
      fx_ember: { w: 8, h: 8, svg: S.ember },
      fx_sparkle: { w: 20, h: 20, svg: S.sparkle },
      fx_pop: { w: 40, h: 40, svg: S.pop },
      fx_dust: { w: 20, h: 20, svg: S.dust },
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
