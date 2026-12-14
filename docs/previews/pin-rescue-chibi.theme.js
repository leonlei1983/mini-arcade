// 小礦工拔拔樂：主題素材（換主題或換圖只改這個檔）
// 每個 sprite：{ w, h, svg }，w／h 是遊戲裡畫出來的大小（px），svg 是手寫 SVG 字串；
// 角色另有 anchor（貼地點在圖裡的比例位置 [x, y]）。遊戲先把 SVG 烘成點陣圖再 drawImage，
// 所以這裡只用平塗，不用 filter／漸層／動畫／<text>。
// 畫風同大廳其他遊戲：描邊 #3a2c33 粗線、平塗＋一個高光＋腮紅、呆萌大眼。
// 描邊寬度用「螢幕上約幾 px」換算（k = viewBox 寬 ÷ w）。
// 原創守則：小礦工＝薄荷綠安全帽＋頭燈、薰衣草紫吊帶褲、珊瑚色小領巾；怪物＝寬寬一坨會滴的綠果凍，不露牙。
(function (root) {
  'use strict';
  const P = root.Pin = root.Pin || {};

  // ---------- 共用零件 ----------
  const O = '#3a2c33';
  const st = (w) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${O}" opacity=".18"/>`;
  const shine = (d, w, op = 0.9, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  const eyes = (x1, x2, y, rx, ry) =>
    `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/>` +
    `<circle cx="${x1 + rx * 0.3}" cy="${y - ry * 0.35}" r="${rx * 0.42}" fill="#fff"/><circle cx="${x2 + rx * 0.3}" cy="${y - ry * 0.35}" r="${rx * 0.42}" fill="#fff"/>`;
  const cheeks = (x1, x2, y, rx, ry, c = '#ff8fa3', op = 0.7) =>
    `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${op}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${op}"/>`;
  const sparkle = (x, y, r, c, w) => `<path d="M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r}Z" fill="${c}"${w ? ' ' + st(w) : ''}/>`;
  // 一團煙（灰色小圓群，只有外框描邊）
  const puffs = (cs, fill, w) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${O}" stroke-width="${w}"/>`).join('') +
    cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  // 漩渦眼（暈頭）
  const swirl = (x, y, w) => `<path d="M${x} ${y} m-1 1 a2.5 2.5 0 1 1 4 -2 a5.5 5.5 0 1 1 -9 4 a8.5 8.5 0 1 1 15 -5" fill="none" ${st(w)}/>`;
  // 可無縫拼貼：碰到邊的形狀，在對邊再畫一次
  const wrap = (T, items) => items.map(([x, y, r, body]) => {
    let s = '';
    for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
      const X = x + dx, Y = y + dy;
      if (X + r < 0 || X - r > T || Y + r < 0 || Y - r > T) continue;
      s += body(X, Y);
    }
    return s;
  }).join('');

  // ---------- 色盤（自訂，暖色地底＋亮金） ----------
  const PAL = {
    ink: O,
    cave: '#4a322d',       // 挖空的洞（深、不搶戲，讓小球跳出來）
    caveDot: '#5a3f37',
    caveDeep: '#3b2723',
    earth: '#c08752',      // 實心土牆
    earthDark: '#9a6438',
    earthLight: '#d9a571',
    rock: '#a99a8c',
    gold: '#ffc928', goldDark: '#e39a10', goldLight: '#fff1a0',
    water: '#3d9ff0', waterDark: '#2378cf', waterLight: '#a6dcff',
    lava: '#ff5a24', lavaDark: '#c9361a', lavaHot: '#ffd23a',
    stone: '#9d958e', stoneDark: '#77706b', stoneLight: '#c4bdb5',
    goo: '#86d04a', gooDark: '#5fa835', gooLight: '#d2f59a',
    helm: '#4fc4a6', helmDark: '#35a088',
    suit: '#8b78e0', suitDark: '#6d5ac4',
    skin: '#ffdcbc', scarf: '#ff7f6e', boot: '#7a5040', hair: '#7a4a34',
    wood: '#9a5a3c', woodDark: '#7a4029',
    panel: '#fff4e2', panelEdge: '#f3dcbd',
    btn: '#ffc928', btnGreen: '#7bd35a', btnSoft: '#fff',
    dim: 'rgba(40,24,22,.62)',
  };

  // ---------- 小礦工：圓滾滾大頭、薄荷綠安全帽＋頭燈、紫色吊帶褲、珊瑚小領巾 ----------
  // viewBox 200×200 → 64×64（k≈3.1），外框約 2.6px（stroke 8）
  function miner(mood = 'idle') {
    const w = 8, lose = mood === 'lose';
    const arm = (x1, y1, x2, y2) =>
      `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${O}" stroke-width="30" stroke-linecap="round"/>` +
      `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${PAL.suit}" stroke-width="15" stroke-linecap="round"/>` +
      `<circle cx="${x2}" cy="${y2}" r="11.5" fill="${PAL.skin}" ${st(6.5)}/>`;
    // 手：待機垂下、開心高舉成 V、害怕摀臉頰、失敗垂下
    let armsBack = '', armsFront = '';
    if (mood === 'happy') armsBack = arm(82, 158, 28, 118) + arm(118, 158, 172, 118);
    else if (mood === 'scared') armsFront = arm(80, 166, 50, 146) + arm(120, 166, 150, 146);
    else armsBack = arm(80, 160, 60, 178) + arm(120, 160, 140, 178);

    let face;
    if (mood === 'happy') {
      face = `<path d="M70 126 q10 -13 20 0 M110 126 q10 -13 20 0" fill="none" ${st(6.5)}/>` +
        cheeks(64, 136, 138, 12, 7) +
        `<path d="M89 136 Q100 136 111 136 Q110 154 100 154 Q90 154 89 136Z" fill="#d9475f" ${st(5.5)}/>` +
        `<path d="M94 147 q6 -4 12 0" fill="none" stroke="#ff8fa3" stroke-width="4" stroke-linecap="round"/>`;
    } else if (mood === 'scared') {
      face = `<path d="M66 108 L88 101 M134 108 L112 101" fill="none" ${st(5.5)}/>` +
        `<ellipse cx="80" cy="124" rx="11" ry="14" fill="#fff" ${st(5)}/><ellipse cx="120" cy="124" rx="11" ry="14" fill="#fff" ${st(5)}/>` +
        `<circle cx="81" cy="126" r="5.5" fill="${O}"/><circle cx="119" cy="126" r="5.5" fill="${O}"/>` +
        cheeks(62, 138, 142, 9, 5, '#ff8fa3', 0.5) +
        `<path d="M90 146 q5 -6 10 0 q5 6 10 0" fill="none" ${st(5)}/>` +
        `<path d="M170 112 q-10 14 0 20 q10 -6 0 -20Z" fill="#9ad8ff" ${st(4.5)}/>`;
    } else if (lose) {
      face = swirl(80, 124, 5) + swirl(120, 124, 5) +
        `<ellipse cx="70" cy="140" rx="13" ry="8" fill="#6b5f63" opacity=".35"/><ellipse cx="132" cy="108" rx="10" ry="6" fill="#6b5f63" opacity=".3"/>` +
        cheeks(64, 136, 140, 10, 6, '#ff8fa3', 0.55) +
        `<path d="M91 146 q4.5 -5 9 0 q4.5 5 9 0" fill="none" ${st(5)}/>`;
    } else {
      face = eyes(80, 120, 124, 9.5, 12.5) + cheeks(64, 136, 140, 11, 6.5) +
        `<path d="M93 141 q7 7 14 0" fill="none" ${st(5)}/>`;
    }

    // 安全帽（失敗時歪一邊、燈熄掉、沾灰）
    const lampOn = !lose;
    const helmet = `<g ${lose ? 'transform="rotate(-13 100 96)"' : ''}>
      <path d="M42 100 C38 32 162 32 158 100 Z" fill="${PAL.helm}" ${st(w)}/>
      <path d="M100 42 V96" stroke="${PAL.helmDark}" stroke-width="10" stroke-linecap="round"/>
      ${shine('M58 88 Q60 62 78 52', 7)}
      <rect x="30" y="92" width="140" height="17" rx="8.5" fill="${PAL.helmDark}" ${st(w)}/>
      <circle cx="100" cy="62" r="19" fill="#e9e2d6" ${st(w)}/>
      <circle cx="100" cy="62" r="11" fill="${lampOn ? '#fff59a' : '#b9b0a4'}"/>
      ${lampOn ? `<circle cx="96" cy="58" r="3.5" fill="#fff"/>` : `<ellipse cx="104" cy="66" rx="5" ry="3.5" fill="#6b5f63" opacity=".45"/>`}
      ${lose ? `<ellipse cx="130" cy="72" rx="12" ry="7" fill="#6b5f63" opacity=".4"/>` : ''}
    </g>`;
    const rays = mood === 'idle' || mood === 'happy'
      ? `<path d="M100 20 V30 M76 28 L82 36 M124 28 L118 36" fill="none" stroke="#ffe25a" stroke-width="6" stroke-linecap="round"/>` : '';
    const hair = lose
      ? `<path d="M40 104 l-10 -6 l4 10 l-10 2 l12 6 M160 100 l10 -8 l-2 11 l10 0 l-12 7" fill="${PAL.hair}" ${st(4.5)}/>`
      : `<path d="M44 106 q-10 4 -6 14 q4 -6 10 -6Z M156 106 q10 4 6 14 q-4 -6 -10 -6Z" fill="${PAL.hair}" ${st(4.5)}/>`;
    const smoke = lose ? puffs([[62, 30, 11], [76, 22, 13], [90, 30, 9]], '#b8b0b4', 8) + puffs([[140, 40, 8], [150, 30, 10]], '#cfc8cb', 7) : '';
    const sparks = mood === 'happy' ? sparkle(20, 74, 12, '#fff27a', 4) + sparkle(182, 70, 10, '#fff27a', 4) + sparkle(176, 160, 7, '#fff27a', 3.5) : '';
    const bob = mood === 'happy' ? -6 : 0;

    const body = `
      <ellipse cx="80" cy="188" rx="17" ry="9" fill="${PAL.boot}" ${st(6.5)}/>
      <ellipse cx="120" cy="188" rx="17" ry="9" fill="${PAL.boot}" ${st(6.5)}/>
      ${armsBack}
      <ellipse cx="100" cy="166" rx="37" ry="25" fill="${PAL.suit}" ${st(w)}/>
      <rect x="82" y="156" width="36" height="22" rx="7" fill="${PAL.suitDark}"/>
      <circle cx="88" cy="162" r="4" fill="${PAL.gold}" stroke="${O}" stroke-width="2.5"/><circle cx="112" cy="162" r="4" fill="${PAL.gold}" stroke="${O}" stroke-width="2.5"/>
      ${lose ? `<ellipse cx="116" cy="176" rx="10" ry="5" fill="#6b5f63" opacity=".35"/>` : ''}
      <path d="M124 150 l14 12 l-14 4Z" fill="${PAL.scarf}" ${st(5)}/>
      <ellipse cx="100" cy="150" rx="30" ry="9" fill="${PAL.scarf}" ${st(6)}/>
      ${hair}
      <ellipse cx="100" cy="106" rx="60" ry="51" fill="${PAL.skin}" ${st(w)}/>
      ${face}
      ${helmet}
      ${armsFront}`;
    return svg(200, 200, `
      ${shadow(100, 194, 46, 5)}
      ${rays && `<g transform="translate(0 ${bob})">${rays}</g>`}
      ${smoke}${sparks}
      <g transform="translate(0 ${bob})">${body}</g>`);
  }

  // ---------- 綠果凍怪：寬寬一坨、頭頂三顆小果凍泡、底部會滴，生氣但呆萌（八字眉、鼓臉頰、嘟嘴，不露牙） ----------
  // viewBox 200×200 → 56×56（k≈3.6），外框 stroke 9
  const GOO = 'M30 172 C20 128 34 88 60 72 C58 52 80 44 90 58 C98 40 124 42 124 60 C134 46 156 54 146 74 C170 92 180 128 170 172 Q160 184 148 174 Q140 192 126 176 Q114 186 100 176 Q86 194 74 176 Q60 186 52 174 Q40 184 30 172Z';
  function monster(burn) {
    const w = 9;
    if (burn) {
      return svg(200, 200, `
        ${shadow(100, 188, 70, 7)}
        ${puffs([[70, 40, 15], [88, 28, 18], [108, 38, 13]], '#a49ca0', 9)}
        ${puffs([[132, 30, 11], [146, 20, 13]], '#c4bdc0', 8)}
        <g transform="translate(100 180) scale(1.06 .84) translate(-100 -180)">
          <path d="${GOO}" fill="#55524a" ${st(w)}/>
          <circle cx="62" cy="140" r="8" fill="#ff8a3a"/><circle cx="142" cy="102" r="6" fill="#ffb03a"/><circle cx="128" cy="160" r="5" fill="#ff8a3a"/>
          <ellipse cx="92" cy="100" rx="16" ry="8" fill="#6d6a60"/>
        </g>
        <g transform="translate(0 14)">
          ${swirl(84, 120, 5.5)}${swirl(118, 120, 5.5)}
          <path d="M92 144 q4 -5 8 0 q4 5 8 0" fill="none" ${st(5)}/>
        </g>
        <path d="M44 172 q-6 -14 4 -22 q0 10 6 12 q-2 -10 6 -14 q2 12 -2 24Z" fill="#ffb03a" ${st(4)}/>
        <path d="M150 170 q-4 -12 4 -18 q2 8 6 10 q4 -6 2 -12 q8 10 0 22Z" fill="#ffb03a" ${st(4)}/>`);
    }
    return svg(200, 200, `
      ${shadow(100, 188, 70, 7)}
      <path d="${GOO}" fill="${PAL.goo}" ${st(w)}/>
      <path d="M46 168 Q100 186 156 166 Q146 176 140 172 Q132 184 124 174 Q112 182 100 174 Q88 184 76 174 Q64 180 46 168Z" fill="${PAL.gooDark}"/>
      <circle cx="60" cy="110" r="7" fill="${PAL.gooDark}"/><circle cx="150" cy="134" r="9" fill="${PAL.gooDark}"/><circle cx="138" cy="94" r="5" fill="${PAL.gooDark}"/>
      ${shine('M46 140 Q44 108 62 88', 9, 0.85, PAL.gooLight)}
      <circle cx="74" cy="76" r="5" fill="#fff" opacity=".9"/>
      <ellipse cx="64" cy="138" rx="12" ry="8" fill="#ff7fa6" opacity=".6"/><ellipse cx="136" cy="138" rx="12" ry="8" fill="#ff7fa6" opacity=".6"/>
      ${eyes(84, 116, 122, 9, 11.5)}
      <path d="M64 100 L90 110 M136 100 L110 110" fill="none" ${st(7)}/>
      <path d="M93 146 q7 -7 14 0" fill="none" ${st(5.5)}/>
      <ellipse cx="178" cy="150" rx="7" ry="9" fill="${PAL.goo}" ${st(5)}/>
      <circle cx="176" cy="147" r="2" fill="#fff"/>`);
  }

  // ---------- 小球（24px 基準，viewBox 48，k=2，外框 stroke 3.6 ≈ 1.8px） ----------
  const BW = 3.6;
  const S = {};
  // 金幣：亮黃圓幣、內圈壓紋＋小鑽石印記（形狀也能分辨，不只靠顏色）
  S.gold = svg(48, 48, `
    <circle cx="24" cy="24" r="20.5" fill="${PAL.gold}" ${st(BW)}/>
    <circle cx="24" cy="24" r="13" fill="none" stroke="${PAL.goldDark}" stroke-width="3"/>
    <path d="M24 16 L30 24 L24 32 L18 24Z" fill="${PAL.goldDark}"/>
    ${shine('M11 22 Q12 13 21 10', 3.6, 1, PAL.goldLight)}`);
  // 水：藍色水珠球，白色月牙反光＋一個小亮點
  S.water = svg(48, 48, `
    <circle cx="24" cy="24" r="20.5" fill="${PAL.water}" ${st(BW)}/>
    <path d="M10 28 Q24 40 38 28 Q34 40 24 40 Q14 40 10 28Z" fill="${PAL.waterDark}" opacity=".7"/>
    ${shine('M12 22 Q14 13 23 11', 4.5, 1, '#fff')}
    <circle cx="31" cy="15" r="2.6" fill="#fff"/>`);
  // 岩漿：橘紅球，中間亮黃熔心、深紅硬殼小塊
  S.lava = svg(48, 48, `
    <circle cx="24" cy="24" r="20.5" fill="${PAL.lava}" ${st(BW)}/>
    <path d="M14 26 Q18 16 26 20 Q34 16 34 26 Q30 34 22 32 Q14 32 14 26Z" fill="${PAL.lavaHot}"/>
    <circle cx="33" cy="34" r="4" fill="${PAL.lavaDark}"/><circle cx="13" cy="15" r="3" fill="${PAL.lavaDark}"/>
    <circle cx="22" cy="25" r="3" fill="#fff6c8"/>`);
  // 石頭：灰色、有裂痕和斑點、高光很淡（看起來「死掉了、安全」）
  S.stone = svg(48, 48, `
    <path d="M24 3.5 C36 3 45 12 44.5 25 C44 37 35 45 23 44.5 C11 44 3.5 35 3.5 24 C3.5 12 12 4 24 3.5Z" fill="${PAL.stone}" ${st(BW)}/>
    <path d="M20 12 L24 20 L19 25 M24 20 L31 22" fill="none" stroke="${PAL.stoneDark}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="33" cy="33" r="3.2" fill="${PAL.stoneDark}"/><circle cx="14" cy="31" r="2.2" fill="${PAL.stoneDark}"/>
    ${shine('M11 20 Q13 13 18 10', 3.2, 0.8, PAL.stoneLight)}`);
  // 炸彈（32px）：深藍黑圓彈、灰色蓋、彎彎引信＋黃火花
  S.bomb = svg(64, 64, `
    <path d="M38 16 Q44 4 54 8" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round"/>
    <path d="M38 16 Q44 4 54 8" fill="none" stroke="#d9c7a8" stroke-width="3" stroke-linecap="round"/>
    ${sparkle(56, 8, 7, '#ffe14a', 2.5)}
    <circle cx="28" cy="38" r="22" fill="#3f4366" ${st(4.5)}/>
    <rect x="29" y="12" width="13" height="10" rx="3" transform="rotate(30 35 17)" fill="#a7a4b3" ${st(4)}/>
    ${shine('M13 36 Q14 24 25 20', 5, 0.85, '#8d93c7')}
    <circle cx="16" cy="44" r="2.5" fill="#8d93c7"/>`);

  // ---------- 插銷：橫放，圓環把手在左端，右邊是等粗的金棒（遊戲可以只拉長棒身、不變形把手） ----------
  // viewBox 320×56 → 160×28（k=2）；把手環中心在 (28,28)＝寬度的 8.75%；棒身從 x=48 到 x=314，高 16
  S.pin = svg(320, 56, `
    <rect x="40" y="20" width="276" height="16" rx="8" fill="${PAL.gold}" ${st(4)}/>
    <rect x="46" y="29" width="264" height="4" rx="2" fill="${PAL.goldDark}"/>
    ${shine('M54 24.5 H300', 3, 0.95, PAL.goldLight)}
    <path d="M28 4 A24 24 0 1 1 27.9 4 Z M28 16 A12 12 0 1 0 28.1 16 Z" fill="${PAL.gold}" fill-rule="evenodd" ${st(4)}/>
    <path d="M14 18 Q18 10 26 9" fill="none" stroke="${PAL.goldLight}" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="46" y="16" width="12" height="24" rx="4" fill="${PAL.goldDark}" ${st(4)}/>`);

  // ---------- 拼貼底紋（64×64，可無縫鋪滿；沒有外框，外框由遊戲畫牆的輪廓） ----------
  const T = 64;
  // 土牆：暖土色＋可循環的地層波紋＋大小土塊、灰色小石頭
  S.wall = svg(T, T, `
    <rect width="${T}" height="${T}" fill="${PAL.earth}"/>
    <path d="M0 22 q16 -6 32 0 t32 0 V30 q-16 6 -32 0 t-32 0Z" fill="${PAL.earthLight}" opacity=".55"/>
    <path d="M0 50 q16 5 32 0 t32 0" fill="none" stroke="${PAL.earthDark}" stroke-width="2.5" opacity=".6"/>
    ${wrap(T, [
      [6, 8, 6, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.5" fill="${PAL.earthDark}"/>`],
      [42, 12, 5, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.5" fill="${PAL.rock}" stroke="${PAL.earthDark}" stroke-width="1.5"/>`],
      [26, 40, 7, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="${PAL.rock}" stroke="${PAL.earthDark}" stroke-width="1.5"/><path d="M${x - 3} ${y - 2} q3 -2 6 0" stroke="#d6cbc0" stroke-width="1.5" fill="none" stroke-linecap="round"/>`],
      [60, 38, 4, (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="${PAL.earthDark}"/>`],
      [10, 58, 4, (x, y) => `<circle cx="${x}" cy="${y}" r="2.5" fill="${PAL.earthDark}"/>`],
      [52, 60, 5, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3" fill="${PAL.earthDark}"/>`],
      [34, 4, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="2" fill="${PAL.earthLight}"/>`],
      [16, 30, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${PAL.earthDark}"/>`],
    ])}`);
  // 洞裡背景：深棕、細碎小點，不搶小球的戲
  S.bg = svg(T, T, `
    <rect width="${T}" height="${T}" fill="${PAL.cave}"/>
    ${wrap(T, [
      [8, 10, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${PAL.caveDot}"/>`],
      [40, 6, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${PAL.caveDeep}"/>`],
      [26, 28, 5, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="3" fill="${PAL.caveDot}"/>`],
      [56, 26, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="2" fill="${PAL.caveDeep}"/>`],
      [12, 46, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${PAL.caveDeep}"/>`],
      [46, 50, 4, (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="${PAL.caveDot}"/>`],
      [62, 62, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${PAL.caveDot}"/>`],
      [30, 60, 3, (x, y) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${PAL.caveDeep}"/>`],
    ])}`);

  // ---------- 寶箱（終點／結算）：深木箱、金色箍、開蓋冒出一堆金幣 ----------
  // viewBox 128×104 → 64×52（k=2）
  function chest(open) {
    const coins = [[40, 46], [56, 40], [72, 38], [88, 44], [48, 32], [66, 26], [82, 30], [62, 46]];
    const lid = open
      ? `<path d="M20 46 L28 12 Q64 2 100 12 L108 46Z" fill="${PAL.woodDark}" ${st(5)}/><path d="M30 40 L36 16 Q64 9 92 16 L98 40Z" fill="#5e2f1e"/>`
      : `<path d="M14 56 Q14 22 64 20 Q114 22 114 56Z" fill="${PAL.wood}" ${st(5)}/><path d="M58 21 H70 V56 H58Z" fill="${PAL.gold}" ${st(4)}/>${shine('M26 44 Q28 30 46 26', 4, 0.5, '#e0a07a')}`;
    const pile = open ? coins.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${PAL.gold}" ${st(4)}/><circle cx="${x}" cy="${y}" r="5" fill="none" stroke="${PAL.goldDark}" stroke-width="2.5"/>`).join('') +
      sparkle(26, 22, 8, '#fff27a', 2.5) + sparkle(104, 28, 6, '#fff27a', 2.5) : '';
    return svg(128, 104, `
      ${shadow(64, 100, 52, 4)}
      ${lid}${pile}
      <rect x="12" y="52" width="104" height="46" rx="8" fill="${PAL.wood}" ${st(5)}/>
      <path d="M14 64 H114" stroke="${PAL.woodDark}" stroke-width="3"/>
      <rect x="24" y="52" width="12" height="46" fill="${PAL.gold}" ${st(4)}/><rect x="92" y="52" width="12" height="46" fill="${PAL.gold}" ${st(4)}/>
      <rect x="54" y="56" width="20" height="22" rx="4" fill="${PAL.gold}" ${st(4)}/>
      <circle cx="64" cy="65" r="3.5" fill="${O}"/><path d="M64 66 V72" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`);
  }

  // ---------- 星星（40px，viewBox 80） ----------
  const starPath = (cx, cy, R, r) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1) + ' ';
    }
    return d + 'Z';
  };
  S.starOn = svg(80, 80, `
    <path d="${starPath(40, 43, 34, 17)}" fill="${PAL.gold}" ${st(6)}/>
    <path d="${starPath(40, 46, 18, 9)}" fill="${PAL.goldDark}" opacity=".35"/>
    ${shine('M27 36 L35 30', 5, 1, PAL.goldLight)}`);
  S.starOff = svg(80, 80, `
    <path d="${starPath(40, 43, 34, 17)}" fill="#d9ccbd" ${st(6)}/>
    <path d="${starPath(40, 46, 18, 9)}" fill="#bfae9d" opacity=".6"/>`);

  // ---------- 圖示（40px，viewBox 80）：白色圖形＋墨色外框，放在任何顏色的按鈕上都看得清 ----------
  const line = (d, w = 9, c = '#fff') => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shape = (d, c = '#fff') => `<path d="${d}" fill="${c}" ${st(4.5)}/>`;
  const speaker = 'M12 32 H24 L40 18 V62 L24 48 H12Z';
  S.iconRetry = svg(80, 80, line('M40 20 A21 21 0 1 0 61 41') + shape('M50 38 L61 24 L72 38Z'));
  S.iconMenu = svg(80, 80, [[16, 16], [44, 16], [16, 44], [44, 44]].map(([x, y]) => `<rect x="${x}" y="${y}" width="20" height="20" rx="6" fill="#fff" ${st(4.5)}/>`).join(''));
  S.iconNext = svg(80, 80, shape('M24 14 Q22 12 26 14 L64 36 Q68 40 64 44 L26 66 Q22 68 22 64 V18 Q22 13 24 14Z'));
  S.iconSoundOn = svg(80, 80, shape(speaker) + line('M50 30 q8 10 0 20', 6) + line('M58 21 q15 19 0 38', 6));
  S.iconSoundOff = svg(80, 80, shape(speaker) + line('M52 30 L68 50 M68 30 L52 50', 6));
  S.iconLock = svg(80, 80, `
    <path d="M26 38 V28 a14 14 0 0 1 28 0 V38" fill="none" stroke="${O}" stroke-width="16" stroke-linecap="round"/>
    <path d="M26 38 V28 a14 14 0 0 1 28 0 V38" fill="none" stroke="#b3a79c" stroke-width="8" stroke-linecap="round"/>
    <rect x="14" y="36" width="52" height="34" rx="8" fill="#e8dccf" ${st(4.5)}/>
    <circle cx="40" cy="50" r="5" fill="${O}"/><path d="M40 52 V60" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
    ${shine('M21 44 V54', 3.5, 0.9)}`);

  // ---------- 特效 ----------
  // 水＋岩漿相遇冒的白煙（40×32）
  S.steam = svg(80, 64, puffs([[24, 40, 14], [40, 30, 17], [58, 40, 13], [42, 46, 12]], '#f4f1f3', 5) +
    `<path d="M30 36 q6 -6 12 -2" fill="none" stroke="#d9d2d6" stroke-width="3" stroke-linecap="round"/>`);
  // 收到金幣的小星光（24px）
  S.sparkle = svg(48, 48, sparkle(24, 24, 20, '#fff27a', 3.5) + sparkle(40, 8, 6, '#fff', 0));

  P.theme = {
    colors: PAL,
    sprites: {
      // 小礦工待機：大頭、睜大眼、小微笑，頭燈亮著（上方三條短光線）
      miner_idle: { w: 64, h: 64, anchor: [0.5, 0.97], svg: miner('idle') },
      // 收到金幣：雙手高舉成 V、眯眼大笑、身邊冒星光，整隻跳高一點
      miner_happy: { w: 64, h: 64, anchor: [0.5, 0.97], svg: miner('happy') },
      // 岩漿靠近：眼睛睜圓、眉毛皺成八字、雙手摀臉頰、冒冷汗
      miner_scared: { w: 64, h: 64, anchor: [0.5, 0.97], svg: miner('scared') },
      // 失敗：臉和衣服沾灰、漩渦眼、安全帽歪掉、頭燈熄了、頭頂冒煙、頭髮翹起（不血腥）
      miner_lose: { w: 64, h: 64, anchor: [0.5, 0.97], svg: miner('lose') },
      // 綠果凍怪：寬寬一坨、頭頂三顆小泡、底部滴滴的，八字眉鼓臉頰嘟嘴（不露牙）
      monster_idle: { w: 56, h: 56, anchor: [0.5, 0.94], svg: monster(false) },
      // 被燒掉：變成焦黑一灘、身上餘燼、漩渦眼、冒煙、小火苗
      monster_burn: { w: 56, h: 56, anchor: [0.5, 0.94], svg: monster(true) },
      ball_gold: { w: 24, h: 24, svg: S.gold },     // 金幣球：亮黃＋內圈＋菱形印記
      ball_water: { w: 24, h: 24, svg: S.water },   // 水球：藍＋白月牙反光
      ball_lava: { w: 24, h: 24, svg: S.lava },     // 岩漿球：橘紅＋黃熔心＋深紅硬殼
      ball_stone: { w: 24, h: 24, svg: S.stone },   // 石頭：灰、有裂痕、略不圓
      bomb: { w: 32, h: 32, svg: S.bomb },          // 炸彈：深藍黑圓彈＋引信火花
      // 插銷：把手（圓環）在左端，中心在 x=8.75%；棒身 x 15%～98% 等粗，可只拉長棒身
      pin: { w: 160, h: 28, svg: S.pin, handle: [0.0875, 0.5] },
      tile_wall: { w: 64, h: 64, svg: S.wall },     // 土牆拼貼（可無縫）
      tile_bg: { w: 64, h: 64, svg: S.bg },         // 洞裡背景拼貼（可無縫）
      chest: { w: 64, h: 52, anchor: [0.5, 0.96], svg: chest(true) },          // 開蓋寶箱＋金幣堆（終點／結算）
      chest_closed: { w: 64, h: 52, anchor: [0.5, 0.96], svg: chest(false) },  // 關著的寶箱
      star_on: { w: 40, h: 40, svg: S.starOn },
      star_off: { w: 40, h: 40, svg: S.starOff },
      icon_retry: { w: 40, h: 40, svg: S.iconRetry },
      icon_menu: { w: 40, h: 40, svg: S.iconMenu },
      icon_next: { w: 40, h: 40, svg: S.iconNext },
      icon_sound_on: { w: 40, h: 40, svg: S.iconSoundOn },
      icon_sound_off: { w: 40, h: 40, svg: S.iconSoundOff },
      icon_lock: { w: 40, h: 40, svg: S.iconLock },
      fx_steam: { w: 40, h: 32, svg: S.steam },     // 水遇岩漿的白煙
      fx_sparkle: { w: 24, h: 24, svg: S.sparkle }, // 收到金幣的星光
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
