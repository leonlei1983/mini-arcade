// 白血球出動：主題素材（換主題或換圖只改這個檔）
// 每個 sprite：frames 是 SVG 字串陣列，size 是遊戲世界裡畫出來的大小（px，寬,高），
// anchor 是「貼地點」在圖裡的比例位置 [x, y]（0~1）；fps 是動畫每秒幾格（沒寫就由遊戲決定）。
// 遊戲會把每格 SVG 先烘成點陣圖再 drawImage，所以這裡只用平塗，不用 filter／漸層／動畫。
// 畫風同果凍點心舖：描邊 #3a2c33 粗線、平塗＋一個高光＋腮紅、呆萌大眼。
// 每張圖的 viewBox 跟 size 同比例；描邊寬度用「螢幕上約幾 px」換算（k = viewBox 寬 ÷ size 寬）。
// 原創守則：小白不擬人（沒有手、衣服、帽子）；醫療符號只用綠色加號或愛心，絕不出現紅十字。
(function (root) {
  'use strict';
  const C = root.Cell = root.Cell || {};

  // ---------- 共用零件 ----------
  const O = '#3a2c33';
  const st = (w) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${O}" opacity=".16"/>`;
  const shine = (d, w, op = 0.9, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  const eyes = (x1, x2, y, rx, ry) =>
    `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/>` +
    `<circle cx="${x1 + rx * 0.3}" cy="${y - ry * 0.35}" r="${rx * 0.42}" fill="#fff"/><circle cx="${x2 + rx * 0.3}" cy="${y - ry * 0.35}" r="${rx * 0.42}" fill="#fff"/>`;
  const cheeks = (x1, x2, y, rx, ry, c = '#ff8fb1', op = 0.7) =>
    `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${op}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${op}"/>`;
  // 多個圓合成一團（只有外框有描邊）：先全部描粗邊，再全部填色蓋掉內線；w 是外框寬的 2 倍
  const puffs = (cs, fill, w) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${O}" stroke-width="${w}"/>`).join('') +
    cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  // 綠色加號（醫療意象一律用這個，顏色寫死成綠色，避免出現紅十字）
  const PLUS = '#4cc96a';
  const plus = (x, y, s, w, rot = 0) => {
    const a = `<rect x="-5" y="-14" width="10" height="28" rx="3.5"/>`, b = `<rect x="-14" y="-5" width="28" height="10" rx="3.5"/>`;
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><g fill="${PLUS}" stroke="${O}" stroke-width="${w / s}" stroke-linejoin="round">${a}${b}</g><g fill="${PLUS}">${a}${b}</g>` +
      `<path d="M-2 -10 V-5" stroke="#d8ffd9" stroke-width="3" stroke-linecap="round"/></g>`;
  };
  const heart = (x, y, s, w, c = '#ff6b8f') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 7 C-15 -3 -9 -15 0 -7 C9 -15 15 -3 0 7Z" fill="${c}" stroke="${O}" stroke-width="${w / s}" stroke-linejoin="round"/>`;
  const sparkle = (x, y, r, c, w) => `<path d="M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r}Z" fill="${c}"${w ? ' ' + st(w) : ''}/>`;
  // 把一張 sprite 的 SVG 嵌進另一張（升級卡圖示用），rot 以嵌入框中心旋轉
  const nest = (s, x, y, w, h, rot = 0) => {
    const inner = s.replace(/^<svg xmlns="[^"]+" width="[^"]+" height="[^"]+"/, `<svg x="${x}" y="${y}" width="${w}" height="${h}"`);
    return rot ? `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})">${inner}</g>` : inner;
  };
  // 以 (cx, by) 為底部中心做壓扁拉長（底線不動，錨點不跳）
  const squash = (cx, by, sx, sy, body) => `<g transform="translate(${cx} ${by}) scale(${sx} ${sy}) translate(${-cx} ${-by})">${body}</g>`;

  // 細菌的臉：生氣但呆萌（八字眉打結、鼓臉頰、嘟嘴），不露牙。設計在 r≈60 的身體上，s 縮放；w 是外面座標的線寬
  const grumpy = (cx, cy, s, w, o = {}) => {
    const lw = w / s;
    return `<g transform="translate(${cx} ${cy}) scale(${s})">
      <ellipse cx="-27" cy="13" rx="10" ry="7" fill="#ff7fa6" opacity=".6"/><ellipse cx="27" cy="13" rx="10" ry="7" fill="#ff7fa6" opacity=".6"/>
      ${eyes(-14, 14, 0, 7.5, 9.5)}
      <path d="M-27 -19 L-7 -11 M27 -19 L7 -11" fill="none" stroke="${O}" stroke-width="${lw * (o.brow || 1.1)}" stroke-linecap="round"/>
      <path d="M-5 17 q5 -5 10 0" fill="none" stroke="${O}" stroke-width="${lw * 0.9}" stroke-linecap="round"/></g>`;
  };

  // ---------- 主角小白：一團軟綿綿的白色細胞（棉花糖／麻糬），邊緣有圓鼓鼓的突起，小短腳，頭頂別一個綠色加號髮夾 ----------
  // viewBox 200×200 → size 64×64（k≈3.1）；外框約 2.6px
  const HW = { body: '#fbf9ff', shade: '#e7e1f6', foot: '#efe6f2' };
  // 三階共用同一顆身體與髮夾（一眼看出是同一隻在長大）：
  //   stage 1 小白；stage 2 戰鬥小白＝邊緣長出 4 根小觸手、眉毛上揚眼神堅定；stage 3 超級小白＝再加外圈淡金光暈、頭頂光環、兩顆小星光
  // wig：觸手擺動方向（走路時左右交替）
  function tentacles(wig) {
    // 三根細細彎彎、末端圓球的偽足觸手，位置故意不對稱（左上、右側偏上、左下），避開「耳朵＋手臂」的擬人位置
    const t = [
      [`M62 60 q${-10 + 3 * wig} -8 -4 -14 q${6 + 3 * wig} -8 -6 -12`, 52, 34],
      [`M158 86 q12 ${-6 - 3 * wig} 14 4 q2 ${8 + 3 * wig} 6 4`, 178, 94],
      [`M50 152 q-12 ${4 + 3 * wig} -14 14 q-2 8 -12 8`, 24, 174],
    ];
    const d = t.map((x) => x[0]).join(' ');
    return `<path d="${d}" fill="none" stroke="${O}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>` +
      t.map(([, x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#efe9fb" ${st(7)}/>`).join('') +
      `<path d="${d}" fill="none" stroke="#efe9fb" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function hero(o = {}) {
    const p = Object.assign({ L: [0, 0], R: [0, 0], bob: 0, sx: 1, sy: 1, shut: false, hurt: false, stage: 1, wig: 1 }, o);
    if (p.stage === 3) {
      // 超級小白：畫布 216（多出光環與光暈的位置），小白本體平移 (8,16)
      const inner = hero(Object.assign({}, o, { stage: 2 })).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
      return svg(216, 216, `
        <ellipse cx="108" cy="124" rx="104" ry="88" fill="#ffe98a" opacity=".55"/>
        <ellipse cx="108" cy="124" rx="90" ry="76" fill="#fff6c2" opacity=".7"/>
        <g transform="translate(8 16)">${inner}</g>
        <g transform="translate(0 ${p.bob * 0.6})">
          <ellipse cx="104" cy="26" rx="34" ry="9" fill="none" stroke="${O}" stroke-width="13"/>
          <ellipse cx="104" cy="26" rx="34" ry="9" fill="none" stroke="#ffd23f" stroke-width="6"/>
          ${sparkle(24, 70, 11, '#fff27a', 4)}${sparkle(196, 160, 9, '#fff27a', 4)}</g>`);
    }
    const w = 8, body = p.hurt ? '#ffeef3' : HW.body;
    // 不對稱的突起：右上比較大、左下比較低，剪影不會像一顆正圓球
    const lumps = [[100, 112, 62], [50, 104, 24], [150, 98, 27], [70, 60, 25], [126, 56, 28], [152, 142, 21], [52, 146, 20], [98, 52, 18]];
    let face;
    if (p.hurt) {
      face = `<path d="M70 108 L86 117 L70 126 M130 108 L114 117 L130 126" fill="none" ${st(6)}/>` +
        cheeks(64, 136, 136, 11, 7) +
        `<path d="M90 139 q5 -6 10 0 q5 6 10 0" fill="none" ${st(5)}/>` +
        `<path d="M158 70 q-10 14 0 20 q10 -6 0 -20Z" fill="#9ad8ff" ${st(4)}/>`;
    } else {
      face = (p.shut ? `<path d="M72 118 q10 8 20 0 M110 118 q10 8 20 0" fill="none" ${st(6)}/>` : eyes(82, 120, 117, 10, 13)) +
        cheeks(64, 138, 135, 11, 7) +
        (p.stage >= 2
          ? `<path d="M72 98 L92 101 M130 98 L110 101" fill="none" ${st(6)}/><path d="M92 133 q9 9 18 0" fill="none" ${st(5.5)}/>`   // 堅定：眉尾上揚＋自信笑
          : `<path d="M95 135 q6 6 12 0" fill="none" ${st(5)}/>`);
    }
    const blob = (p.stage >= 2 ? tentacles(p.wig) : '') + puffs(lumps, body, w * 2) +
      `<path d="M58 150 Q100 182 146 150 Q120 170 100 170 Q76 170 58 150Z" fill="${HW.shade}"/>` +
      `<circle cx="150" cy="146" r="10" fill="${HW.shade}"/><circle cx="54" cy="150" r="9" fill="${HW.shade}"/>` +
      shine('M54 92 Q58 70 76 62', 7, 1, '#ffffff') + `<circle cx="88" cy="56" r="4" fill="#fff"/>` +
      face + plus(130, 46, 1, 5, 18);
    return svg(200, 200, `
      ${shadow(100, 186, 48, 8)}
      <ellipse cx="${78 + p.L[0]}" cy="${177 + p.L[1]}" rx="15" ry="10" fill="${HW.foot}" ${st(6)}/>
      <ellipse cx="${122 + p.R[0]}" cy="${177 + p.R[1]}" rx="15" ry="10" fill="${HW.foot}" ${st(6)}/>
      <g transform="translate(0 ${p.bob})">${squash(100, 176, p.sx, p.sy, blob)}</g>`);
  }
  const heroWalk = [
    { L: [-6, 0], R: [6, -8], bob: 0, sx: 1.05, sy: 0.94 },   // 落地壓扁
    { L: [-2, -4], R: [2, -4], bob: -9, sx: 0.98, sy: 1.04 },  // 彈起
    { L: [6, -8], R: [-6, 0], bob: 0, sx: 1.05, sy: 0.94 },   // 另一腳落地
    { L: [2, -4], R: [-2, -4], bob: -9, sx: 0.98, sy: 1.04 },
  ];

  // ---------- 細菌 ----------
  // 球菌：綠色小圓球，身上幾顆深綠斑點，蠕動時壓扁拉長（viewBox 200 → 34px，k≈5.9）
  function cocci(f) {
    const w = 10.5, rx = f ? 80 : 72, ry = f ? 66 : 74, cy = f ? 116 : 108;
    return svg(200, 200, `
      ${shadow(100, 186, 64, 9)}
      <ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="#7fd65a" ${st(w)}/>
      <circle cx="${100 - rx * 0.62}" cy="${cy + ry * 0.2}" r="9" fill="#5cb63f"/><circle cx="${100 + rx * 0.6}" cy="${cy - ry * 0.35}" r="11" fill="#5cb63f"/><circle cx="${100 + rx * 0.4}" cy="${cy + ry * 0.62}" r="7" fill="#5cb63f"/>
      ${shine(`M${100 - rx * 0.66} ${cy - ry * 0.18} Q${100 - rx * 0.55} ${cy - ry * 0.7} ${100 - rx * 0.12} ${cy - ry * 0.85}`, 11)}
      ${grumpy(100, cy + 6, 1.75, w)}`);
  }
  // 桿菌：紫色膠囊形，尾巴一條捲捲的鞭毛（兩格擺動），身上淡紫條紋（viewBox 240×150 → 48×30，k=5）
  function bacillus(f) {
    const w = 9;
    const tail = f ? 'M40 78 q-8 -14 -16 0 q-6 12 -14 0' : 'M40 78 q-8 12 -16 0 q-6 -14 -14 0';
    return svg(240, 150, `
      ${shadow(124, 136, 88, 8)}
      <path d="${tail}" fill="none" ${st(w)}/>
      <rect x="32" y="30" width="184" height="96" rx="48" fill="#b27cf2" ${st(w)}/>
      <ellipse cx="66" cy="78" rx="9" ry="26" fill="#9763dc"/><ellipse cx="192" cy="80" rx="8" ry="22" fill="#9763dc"/>
      ${shine('M58 52 Q80 40 112 40', 10)}
      ${grumpy(128, 82, 1.35, w)}`);
  }
  // 病毒（與病毒王共用）：橘色圓身＋一圈圓頭短刺（刺尖是圓球，不尖銳）
  function spiky(o) {
    const { cx, cy, r, len, knob, n, rot, body, spot, knobC, w, face, skip = [] } = o;
    let stems = '', knobs = '';
    for (let i = 0; i < n; i++) {
      if (skip.includes(i)) continue;
      const a = (rot + i * 360 / n) * Math.PI / 180, ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len;
      stems += `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${O}" stroke-width="${knob * 0.9 + w * 2}" stroke-linecap="round"/>` +
        `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${body}" stroke-width="${knob * 0.9}" stroke-linecap="round"/>`;
      knobs += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${knob}" fill="${knobC}" ${st(w)}/>`;
    }
    return stems + knobs + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${body}" ${st(w)}/>` +
      `<circle cx="${cx + r * 0.55}" cy="${cy + r * 0.5}" r="${r * 0.16}" fill="${spot}"/><circle cx="${cx - r * 0.62}" cy="${cy + r * 0.38}" r="${r * 0.11}" fill="${spot}"/>` +
      shine(`M${cx - r * 0.7} ${cy - r * 0.15} Q${cx - r * 0.6} ${cy - r * 0.65} ${cx - r * 0.12} ${cy - r * 0.78}`, r * 0.17) + face;
  }
  // 病毒：橘色尖刺球，刺頭是奶油黃小球（viewBox 200 → 40px，k=5）
  const virus = (f) => svg(200, 200, spiky({
    cx: 100, cy: 100, r: 56, len: 78, knob: 12, n: 8, rot: f ? 22.5 : 0, body: '#ff9433', spot: '#f07a1e', knobC: '#ffd66b', w: 9,
    face: grumpy(100, 104, 1.45, 9),
  }));
  // 黴菌團（菁英）：藍綠色一大團，頭上三根小孢子柄（兩格搖擺）（viewBox 225×200 → 72×64，k≈3.1）
  function mold(f) {
    const w = 6.5, sway = f ? 8 : -8;
    const stalk = (x, y, h, c) => `<path d="M${x} ${y} q${sway * 0.4} ${-h * 0.5} ${sway} ${-h}" fill="none" stroke="${O}" stroke-width="${w * 2 + 6}" stroke-linecap="round"/>` +
      `<path d="M${x} ${y} q${sway * 0.4} ${-h * 0.5} ${sway} ${-h}" fill="none" stroke="#3fae9c" stroke-width="6" stroke-linecap="round"/>` +
      `<circle cx="${x + sway}" cy="${y - h}" r="13" fill="${c}" ${st(w)}/><circle cx="${x + sway - 4}" cy="${y - h - 4}" r="4" fill="#fff" opacity=".9"/>`;
    return svg(225, 200, `
      ${shadow(114, 188, 92, 9)}
      ${stalk(78, 92, 54, '#9be8da')}${stalk(122, 74, 56, '#c6f2a4')}${stalk(168, 96, 50, '#9be8da')}
      ${puffs([[66, 134, 44], [118, 120, 56], [168, 136, 42], [96, 158, 30], [146, 160, 28]], '#4cc3b0', w * 2)}
      <circle cx="58" cy="148" r="9" fill="#38a898"/><circle cx="178" cy="122" r="11" fill="#38a898"/><circle cx="160" cy="164" r="7" fill="#38a898"/>
      ${shine('M48 116 Q56 92 82 86', 9)}
      ${grumpy(116, 134, 1.5, w)}`);
  }
  // 病毒王：大尖刺球（深一點的橘、刺頭桃紅），頭上戴金色小王冠，眉頭打得更緊（viewBox 200 → 160px，k=1.25）
  function boss(f) {
    const w = 4.4;
    const crown = `<g transform="translate(100 ${f ? 46 : 48}) rotate(-6)">
      <path d="M-30 6 L-34 -24 L-16 -8 L0 -30 L16 -8 L34 -24 L30 6 Z" fill="#ffd23f" ${st(w)}/>
      <rect x="-32" y="2" width="64" height="12" rx="5" fill="#ffc21a" ${st(w)}/>
      <circle cx="-34" cy="-25" r="5" fill="#ffd23f" ${st(w * 0.8)}/><circle cx="34" cy="-25" r="5" fill="#ffd23f" ${st(w * 0.8)}/>
      <circle cx="0" cy="-31" r="5.5" fill="#ff7fb0" ${st(w * 0.8)}/><circle cx="0" cy="8" r="4.5" fill="#5ad1ff" ${st(w * 0.8)}/>
      ${shine('M-24 -4 L-24 -14', 3.5)}</g>`;
    return svg(200, 200, spiky({
      cx: 100, cy: 110, r: 56, len: 76, knob: 11, n: 10, rot: f ? -72 : -90, body: '#ff8030', spot: '#e8641c', knobC: '#ff7fb0', w,
      skip: f ? [] : [0], face: grumpy(100, 114, 1.55, w, { brow: 1.6 }),
    }) + crown);
  }

  // ---------- 武器／投射物（朝右、置中錨點、不帶影子；遊戲會依方向旋轉） ----------
  // 抗體鏢：檸檬黃的 Y 字小鏢，分叉朝前（viewBox 260×180 → 26×18，k=10）
  // gold＝進化版「抗體風暴」：金色＋外圈淡黃光暈（整體縮 0.86 留光暈位置）
  const antibody = (gold) => {
    const d = 'M34 90 H128 L208 42 M128 90 L208 138';
    const body = (gold ? `<path d="${d}" fill="none" stroke="#fff6a8" stroke-width="96" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>` : '') +
      `<path d="${d}" fill="none" stroke="${O}" stroke-width="64" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${gold ? '#ffb81c' : '#ffe45c'}" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>` +
      shine('M38 84 H110', 10) + (gold ? sparkle(208, 42, 16, '#fff') : '');
    return svg(260, 180, gold ? `<g transform="translate(130 90) scale(.8) translate(-121 -90)">${body}</g>` : body);
  };
  // 酵素泡泡：粉紫色半透明圓泡，白色高光＋小星光（viewBox 150 → 30px，k=5）
  const bubble = () => svg(150, 150, `
    <circle cx="75" cy="75" r="62" fill="#ffb3e3" opacity=".9" ${st(8)}/>
    <circle cx="75" cy="75" r="44" fill="none" stroke="#ffd9f1" stroke-width="10"/>
    ${shine('M34 62 Q40 36 64 30', 11)}
    ${sparkle(102, 98, 13, '#fff')}`);
  // 疫苗針：白色針筒裝綠色疫苗，針頭朝右（viewBox 400×140 → 40×14，k=10）
  // glow＝進化版「疫苗連射」：疫苗變亮黃綠、外圈一圈淡黃光（整體縮 0.84 留光暈位置）
  const syringe = (glow) => {
    const body = `
    <path d="M300 70 H378" stroke="${O}" stroke-width="30" stroke-linecap="round"/><path d="M300 70 H378" stroke="#c9d0e0" stroke-width="12" stroke-linecap="round"/>
    <path d="M268 46 L306 58 V82 L268 94 Z" fill="#c9d0e0" ${st(14)}/>
    <rect x="18" y="38" width="22" height="64" rx="8" fill="#9fe6b0" ${st(14)}/>
    <rect x="38" y="58" width="60" height="24" fill="#e8ecf6" ${st(14)}/>
    <rect x="86" y="18" width="20" height="104" rx="8" fill="#e8ecf6" ${st(14)}/>
    <rect x="104" y="34" width="170" height="72" rx="16" fill="#f7fbff" ${st(14)}/>
    <rect x="160" y="44" width="106" height="52" rx="10" fill="${glow ? '#c8ff4a' : '#6fdc86'}"/>
    <path d="M180 34 V52 M210 34 V52 M240 34 V52" stroke="${O}" stroke-width="8" stroke-linecap="round"/>
    ${shine('M118 52 H150', 10)}`;
    if (!glow) return svg(400, 140, body);
    return svg(400, 140, `<rect x="6" y="6" width="388" height="128" rx="64" fill="#fff6a8" opacity=".75"/>` +
      `<g transform="translate(200 70) scale(.84) translate(-200 -70)">${body}</g>` + sparkle(370, 30, 18, '#fff', 5));
  };
  // 巨噬細胞小幫手：淡黃色、邊緣伸出幾隻圓圓偽足的軟團，臉上一張圓圓大嘴（不是缺角圓），沒有牙齒（viewBox 200 → 44px，k≈4.5）
  function macrophage(f) {
    const w = 9;
    const blob = puffs([[100, 110, 60], [40, 96, 22], [160, 88, 23], [54, 156, 21], [152, 156, 22], [102, 50, 20], [160, 128, 16]], '#ffe597', w * 2) +
      `<path d="M60 152 Q100 178 140 152 Q118 168 100 168 Q80 168 60 152Z" fill="#f6cf6c"/>` +
      shine('M50 98 Q54 74 76 64', 10);
    const face = f
      ? eyes(78, 122, 96, 9, 11) + cheeks(58, 142, 118, 11, 7) + `<ellipse cx="100" cy="134" rx="24" ry="20" fill="#8a3550" ${st(7)}/><ellipse cx="100" cy="144" rx="14" ry="8" fill="#ff8fa8"/>`
      : `<path d="M68 98 q10 -10 20 0 M112 98 q10 -10 20 0" fill="none" ${st(7)}/>` + cheeks(58, 142, 116, 12, 8) + `<path d="M84 124 q16 16 32 0" fill="none" ${st(7)}/>`;
    return svg(200, 200, shadow(100, 188, 56, 8) + (f ? blob : squash(100, 178, 1.05, 0.95, blob)) + face);
  }
  // 干擾素雷擊：黃色閃電，中間一道白芯；直的，錨點在下尖端（打中的位置）（viewBox 100×400 → 30×120）
  const zap = () => svg(100, 400, `
    <path d="M60 6 L20 154 L50 154 L24 274 L56 274 L38 394 L84 228 L54 228 L78 118 L48 118 L82 6 Z" fill="#fff27a" ${st(7)}/>
    <path d="M66 22 L40 140 L64 140 L42 252 L66 252 L50 340" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
  // 細菌被打倒的「啵」：小白圈 → 黃色星爆 → 散開的小星光（viewBox 200 → 48px）
  function pop(f) {
    const w = 8;
    if (f === 0) return svg(200, 200, `<circle cx="100" cy="100" r="40" fill="#fff8c4" ${st(w)}/>${sparkle(100, 100, 24, '#fff')}`);
    if (f === 1) {
      let pts = '';
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 40 : 78; pts += `${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)} `; }
      return svg(200, 200, `<polygon points="${pts}" fill="#fff27a" ${st(w)}/><circle cx="100" cy="100" r="28" fill="#fff"/>` +
        sparkle(36, 40, 12, '#9ad8ff', 5) + sparkle(166, 160, 10, '#ffb3e3', 5));
    }
    let s = '';
    const cs = ['#fff27a', '#9ad8ff', '#ffb3e3', '#fff27a', '#9ad8ff', '#c6f2a4'];
    for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * Math.PI / 180; s += sparkle(100 + Math.cos(a) * 74, 100 + Math.sin(a) * 74, i % 2 ? 13 : 17, cs[i], 5); }
    return svg(200, 200, `<g opacity=".85">${s}<circle cx="100" cy="100" r="8" fill="#fff" ${st(4)}/></g>`);
  }

  // ---------- 掉落物 ----------
  // 小能量：藍色圓角菱形結晶＋白色亮面（viewBox 70 → 14px）
  const gemSmall = () => svg(70, 70, `
    <path d="M35 6 L61 35 L35 64 L9 35 Z" fill="#5cc0ff" ${st(6)}/>
    <path d="M35 16 L49 35 L35 35 Z" fill="#d6f1ff"/>`);
  // 大能量：大一號的藍紫菱形，內層淺藍＋白星光（viewBox 110 → 22px）
  const gemBig = () => svg(110, 110, `
    <path d="M55 6 L101 55 L55 104 L9 55 Z" fill="#5b8dff" ${st(7.5)}/>
    <path d="M55 26 L82 55 L55 84 L28 55 Z" fill="#9fd0ff"/>
    <path d="M55 30 L72 55 L55 55 Z" fill="#fff" opacity=".9"/>`);
  // 金幣：金色圓幣、中間一顆粉紅愛心（viewBox 100 → 20px）
  const coin = () => svg(100, 100, `
    <circle cx="50" cy="50" r="42" fill="#ffd23f" ${st(7.5)}/>
    <circle cx="50" cy="50" r="29" fill="none" stroke="#f0ae1e" stroke-width="6"/>
    ${heart(50, 52, 1.35, 4.5)}
    ${shine('M22 40 Q26 24 40 18', 7)}`);
  // 回血膠囊：左半粉紅、右半奶白的兩色膠囊，白半邊印一個綠色加號；沒有臉（跟桿菌分開）（viewBox 240×160 → 24×16，k=10）
  const pill = () => svg(240, 160, `
    <path d="M120 30 H70 A50 50 0 0 0 70 130 H120 Z" fill="#ff7fa8" ${st(18)}/>
    <path d="M120 30 H170 A50 50 0 0 1 170 130 H120 Z" fill="#fffaf2" ${st(18)}/>
    ${shine('M44 70 Q50 48 76 46', 14)}
    ${plus(168, 80, 1.9, 12)}`);
  // 磁鐵：藍紫色 U 形磁鐵，兩端銀色，旁邊兩道吸力線（viewBox 120 → 24px）
  const magnet = () => svg(120, 120, `
    <path d="M34 32 V64 A26 26 0 0 0 86 64 V32" fill="none" stroke="${O}" stroke-width="40" stroke-linecap="butt"/>
    <path d="M34 32 V64 A26 26 0 0 0 86 64 V32" fill="none" stroke="#7a8cff" stroke-width="24" stroke-linecap="butt"/>
    <rect x="14" y="12" width="40" height="22" rx="5" fill="#eef0f8" ${st(8)}/><rect x="66" y="12" width="40" height="22" rx="5" fill="#eef0f8" ${st(8)}/>
    ${shine('M28 50 V68', 7)}`);

  // ---------- 背景裝飾（不用墨色描邊、顏色收斂，不搶細菌的戲） ----------
  // 紅血球：紅色甜甜圈、中間凹一圈深色，沒有臉（地上很多顆，有臉會跟細菌搶注意力）（viewBox 200 → 44px）
  const rbc = () => svg(200, 200, `
    <ellipse cx="100" cy="102" rx="86" ry="80" fill="#f2949b" stroke="#d9707e" stroke-width="7"/>
    <ellipse cx="100" cy="106" rx="44" ry="38" fill="#e0727f"/>
    <path d="M38 84 Q52 44 96 36" fill="none" stroke="#ffc2c5" stroke-width="12" stroke-linecap="round"/>`);
  // 血小板：兩片淡黃小碎片（viewBox 180×140 → 18×14）
  const platelet = () => svg(180, 140, `
    <path d="M20 70 Q16 30 58 28 Q96 24 100 58 Q104 96 64 102 Q24 106 20 70Z" fill="#f8d68e" stroke="#dca85c" stroke-width="10"/>
    <path d="M110 92 Q112 66 140 68 Q166 70 162 96 Q158 120 134 118 Q110 116 110 92Z" fill="#f8d68e" stroke="#dca85c" stroke-width="10"/>
    <circle cx="58" cy="62" r="9" fill="#e6b468"/><circle cx="138" cy="92" r="7" fill="#e6b468"/>`);
  // 小氣泡：白色透明小圈（viewBox 80 → 16px）
  const dbub = () => svg(80, 80, `
    <circle cx="40" cy="40" r="32" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="5" stroke-opacity=".95"/>
    <path d="M22 34 Q26 22 38 20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`);

  // ---------- 升級卡圖示（viewBox 200 → 64px）：武器用奶油黃底、被動用薄荷綠底 ----------
  const badge = (bg, body) => svg(200, 200, `<rect x="8" y="8" width="184" height="184" rx="44" fill="${bg}" ${st(7)}/>${body}`);
  const WBG = '#fff2cf', PBG = '#d9f4e6';
  const ring = (r, c, w) => `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${O}" stroke-width="${w + 12}"/><circle cx="100" cy="100" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const arrow = (rot) => `<g transform="rotate(${rot} 100 100)"><path d="M100 46 V20 M86 32 L100 18 L114 32" fill="none" stroke="${O}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M100 46 V20 M86 32 L100 18 L114 32" fill="none" stroke="#6fdc86" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const mini = `<circle cx="100" cy="100" r="22" fill="${HW.body}" ${st(6)}/><circle cx="93" cy="100" r="3.5" fill="${O}"/><circle cx="107" cy="100" r="3.5" fill="${O}"/>`;
  function icons(S) {
    let burst = '';
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 44 : 68; burst += `${(100 + Math.cos(a) * r).toFixed(1)},${(104 + Math.sin(a) * r).toFixed(1)} `; }
    return {
      // 抗體鏢：兩支 Y 字鏢斜斜飛出
      icon_antibody: badge(WBG, nest(S.antibody, 26, 40, 110, 76, -24) + nest(S.antibody, 66, 92, 110, 76, -24)),
      // 酵素泡泡：中間迷你小白，虛線軌道上兩顆泡泡
      icon_bubble: badge(WBG, `<circle cx="100" cy="100" r="58" fill="none" stroke="${O}" stroke-width="5" stroke-dasharray="10 10" opacity=".5"/>` + mini + nest(S.bubble, 128, 40, 50, 50) + nest(S.bubble, 22, 110, 50, 50)),
      // 發燒波：迷你小白外面兩圈橘色熱浪
      icon_fever: badge(WBG, ring(70, '#ffb36b', 12) + ring(46, '#ff8a4c', 12) + mini),
      // 疫苗針：斜放的針筒
      icon_syringe: badge(WBG, nest(S.syringe, 10, 72, 180, 63, -35)),
      // 巨噬細胞：小幫手大臉
      icon_macro: badge(WBG, nest(S.macro, 26, 26, 148, 148)),
      // 干擾素雷擊：斜斜一道閃電
      icon_zap: badge(WBG, nest(S.zap, 66, 24, 40, 160, 18) + sparkle(140, 150, 16, '#fff27a', 5)),
      // 移動速度：綠色雙箭頭＋風線
      icon_speed: badge(PBG, `<path d="M70 62 L108 100 L70 138 M110 62 L148 100 L110 138" fill="none" stroke="${O}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M70 62 L108 100 L70 138 M110 62 L148 100 L110 138" fill="none" stroke="#6fdc86" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M30 80 H50 M24 100 H48 M30 120 H50" stroke="${O}" stroke-width="8" stroke-linecap="round"/>`),
      // 最大血量：大愛心＋綠加號
      icon_hp: badge(PBG, heart(96, 104, 5, 7) + shine('M62 82 Q66 66 80 62', 9) + plus(146, 140, 1.5, 6)),
      // 吸取範圍：磁鐵吸著三顆能量
      icon_magnet: badge(PBG, nest(S.magnet, 30, 74, 96, 96, -30) + nest(S.gemS, 132, 36, 30, 30) + nest(S.gemS, 150, 82, 26, 26) + nest(S.gemB, 110, 18, 30, 30)),
      // 冷卻縮短：時鐘外繞一圈箭頭
      icon_cd: badge(PBG, `<path d="M100 32 A68 68 0 1 1 40 66" fill="none" stroke="${O}" stroke-width="18" stroke-linecap="round"/><path d="M100 32 A68 68 0 1 1 40 66" fill="none" stroke="#6fdc86" stroke-width="7" stroke-linecap="round"/>` +
        `<path d="M24 54 L42 70 L58 50" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="100" cy="100" r="46" fill="#fff" ${st(7)}/><path d="M100 72 V100 L120 112" fill="none" ${st(8)}/>`),
      // 傷害：橘色星爆＋往上的箭頭
      icon_dmg: badge(PBG, `<polygon points="${burst}" fill="#ffb347" ${st(7)}/><path d="M100 134 V82 M80 100 L100 78 L120 100" fill="none" stroke="${O}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M100 134 V82 M80 100 L100 78 L120 100" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`),
      // 範圍：虛線圓圈往四方撐開
      // 偽足橫掃：一道白青色新月斬擊弧＋三條速度線
      icon_sweep: badge(WBG, `<path d="M44 132 Q60 52 150 50 Q92 74 76 140 Z" fill="#bff1ff" ${st(7)}/><path d="M62 124 Q74 72 128 60" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>` +
        `<path d="M120 110 L160 102 M114 130 L150 128 M126 150 L156 152" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/>`),
      icon_area: badge(PBG, `<circle cx="100" cy="100" r="36" fill="#ffd2e6" ${st(7)} stroke-dasharray="14 10"/>` + arrow(0) + arrow(90) + arrow(180) + arrow(270) + `<circle cx="100" cy="100" r="9" fill="${O}"/>`),
    };
  }

  // ---------- 追加：敵人等級、寶箱、夥伴、進化投射物 ----------
  // 精英小角：兩根往外彎的金色小角＋中間一顆桃紅小寶石，程式疊在小兵頭頂（viewBox 200×140 → 20×14，k=10；錨點在底部中央）
  const eliteHorn = () => svg(200, 140, `
    <path d="M40 128 Q28 70 18 24 Q62 52 86 128 Z" fill="#ffd23f" ${st(16)}/>
    <path d="M160 128 Q172 70 182 24 Q138 52 114 128 Z" fill="#ffd23f" ${st(16)}/>
    <circle cx="100" cy="96" r="24" fill="#ff7fb0" ${st(14)}/>
    ${shine('M40 106 Q36 80 30 60', 10)}`);
  // 細菌隊長（中王）：深紫大膠囊（桿菌家族），頭戴鋼藍半圓小頭盔＋金星，兩條鞭毛尾巴；跟病毒王（橘色圓刺球＋王冠）剪影完全不同
  // viewBox 240×220 → 120×110（k=2），外框約 3px
  function captain(f) {
    const w = 6, b = f ? -4 : 0;
    const t1 = f ? 'M40 140 q-10 -16 -18 0 q-6 14 -12 0' : 'M40 140 q-10 14 -18 0 q-6 -16 -12 0';
    const t2 = f ? 'M42 168 q-10 14 -18 0 q-6 -14 -12 0' : 'M42 168 q-10 -14 -18 0 q-6 14 -12 0';
    return svg(240, 220, `
      ${shadow(124, 206, 96, 9)}
      <g transform="translate(0 ${b})">
      <path d="${t1} ${t2.replace('M', 'M')}" fill="none" stroke="${O}" stroke-width="${w * 1.6}" stroke-linecap="round"/>
      <rect x="26" y="78" width="200" height="118" rx="59" fill="#9a66e4" ${st(w)}/>
      <ellipse cx="60" cy="140" rx="10" ry="32" fill="#8152cc"/><ellipse cx="200" cy="142" rx="9" ry="28" fill="#8152cc"/>
      ${shine('M54 108 Q80 90 112 90', 10)}
      ${grumpy(128, 144, 1.55, w, { brow: 1.7 })}
      <path d="M78 92 A52 50 0 0 1 182 92 Z" fill="#7d93c4" ${st(w)}/>
      <rect x="68" y="86" width="124" height="16" rx="8" fill="#6a7fb0" ${st(w)}/>
      <path d="M130 46 l6 12 13 2 -9.5 9 2.5 13 -12 -6 -12 6 2.5 -13 -9.5 -9 13 -2 Z" fill="#ffd23f" ${st(w * 0.8)}/>
      ${shine('M94 70 Q104 54 118 50', 6)}</g>`);
  }
  // 寶箱：可愛醫藥箱，奶白箱身、薄荷綠蓋子、大綠加號、金色扣環，提把在上（viewBox 200×180 → 40×36，k=5）
  const chest = () => svg(200, 180, `
    ${shadow(100, 170, 80, 8)}
    <path d="M76 50 V34 Q76 22 88 22 H112 Q124 22 124 34 V50" fill="none" stroke="${O}" stroke-width="26" stroke-linecap="round"/>
    <path d="M76 50 V34 Q76 22 88 22 H112 Q124 22 124 34 V50" fill="none" stroke="#6fdc86" stroke-width="10" stroke-linecap="round"/>
    <rect x="20" y="60" width="160" height="104" rx="22" fill="#fffaf0" ${st(10)}/>
    <rect x="14" y="46" width="172" height="40" rx="18" fill="#6fdc86" ${st(10)}/>
    <circle cx="40" cy="66" r="7" fill="#ffd23f" ${st(5)}/><circle cx="160" cy="66" r="7" fill="#ffd23f" ${st(5)}/>
    ${plus(100, 124, 2.1, 10)}
    ${shine('M32 102 V140', 9, 0.9, '#ffe9c4')}${shine('M30 58 H80', 7)}`);
  // 夥伴共用：漂浮兩格（身體上下浮、影子不動）。viewBox 200 → 44px（k≈4.5），外框約 2px
  const happyFace = (cx, cy, s, w) => `<g transform="translate(${cx} ${cy}) scale(${s})">${eyes(-16, 16, 0, 8, 10)}${cheeks(-30, 30, 13, 9, 6)}<path d="M-6 13 q6 7 12 0" fill="none" stroke="${O}" stroke-width="${w / s}" stroke-linecap="round"/></g>`;
  const floaty = (f, body) => svg(200, 200, `${shadow(100, 188, f ? 40 : 46, 7)}<g transform="translate(0 ${f ? -8 : 0})">${body}</g>`);
  // 紅血球小紅：跟地上紅血球同造型（凹心甜甜圈）但有墨色描邊、臉畫在中間的凹槽、頭上一顆小愛心（氧氣）
  const palRbc = (f) => floaty(f, `
    <ellipse cx="100" cy="104" rx="80" ry="70" fill="#ff8090" ${st(9)}/>
    <ellipse cx="100" cy="110" rx="48" ry="40" fill="#ffb3bc"/>
    ${shine('M38 92 Q46 56 86 44', 11)}
    ${happyFace(100, 104, 1.25, 7)}
    ${heart(152, 40, 1.3, 5, '#ff5f7e')}`);
  // 血小板小板：淡黃色不規則小碎片，頭上貼一條 OK 繃（止血）
  const palPlatelet = (f) => floaty(f, `
    <path d="M40 118 Q28 64 74 52 Q104 30 138 52 Q178 66 166 116 Q162 162 112 166 Q50 172 40 118Z" fill="#d9c6ff" ${st(9)}/>
    <circle cx="62" cy="148" r="8" fill="#bda6f2"/><circle cx="150" cy="78" r="6" fill="#bda6f2"/>
    ${shine('M50 104 Q50 76 72 66', 10)}
    <g transform="rotate(-14 100 52)"><rect x="66" y="40" width="68" height="24" rx="10" fill="#f6d2b0" ${st(6)}/><rect x="88" y="42" width="24" height="20" fill="#fbe4cf"/>
      <circle cx="78" cy="52" r="2.2" fill="#c99a78"/><circle cx="122" cy="52" r="2.2" fill="#c99a78"/></g>
    ${happyFace(102, 116, 1.15, 7)}`);
  // B 細胞小貝：天藍偏藍紫的圓細胞（避開細菌紫），頭頂一根小 Y 抗體天線（檸檬黃，跟抗體鏢同色）
  const palBcell = (f) => floaty(f, `
    <path d="M100 56 V36 L86 22 M100 36 L114 22" fill="none" stroke="${O}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M100 56 V36 L86 22 M100 36 L114 22" fill="none" stroke="#ffe45c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="100" cy="110" r="66" fill="#8fb0ff" ${st(9)}/>
    <circle cx="140" cy="146" r="10" fill="#7596ee"/><circle cx="58" cy="140" r="7" fill="#7596ee"/>
    ${shine('M46 100 Q50 66 82 54', 11)}
    ${happyFace(100, 114, 1.3, 7)}`);
  // 殺手 T 細胞小 T：珊瑚紅圓細胞，額頭綁深藍頭帶（右邊兩條帶尾飄著），眉毛有勁＋自信笑；很能打但可愛
  const palTcell = (f) => floaty(f, `
    <path d="M160 74 q18 ${f ? -4 : 6} 30 ${f ? -10 : 4} M160 82 q16 ${f ? 8 : 16} 26 ${f ? 6 : 18}" fill="none" stroke="${O}" stroke-width="18" stroke-linecap="round"/>
    <path d="M160 74 q18 ${f ? -4 : 6} 30 ${f ? -10 : 4} M160 82 q16 ${f ? 8 : 16} 26 ${f ? 6 : 18}" fill="none" stroke="#3d5a9e" stroke-width="7" stroke-linecap="round"/>
    ${puffs([[100, 112, 64], [52, 82, 18], [148, 76, 16], [100, 50, 18], [70, 58, 15], [130, 54, 15]], '#ff6f66', 18)}
    <path d="M40 84 Q100 62 162 80 L160 98 Q100 82 42 102 Z" fill="#3d5a9e" ${st(7)}/>
    ${shine('M46 120 Q46 108 52 100', 10)}
    <g transform="translate(100 124) scale(1.3)">${eyes(-16, 16, 0, 8, 10)}${cheeks(-30, 30, 13, 9, 6, '#ffc2c8', 0.8)}
      <path d="M-26 -16 L-8 -10 M26 -16 L8 -10" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-7 12 q7 8 14 0" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/></g>`);
  // 酵素漩渦（進化版泡泡）：粉紫大泡泡，裡面一道白色漩渦＋一道深粉漩渦（viewBox 200 → 56px，k≈3.6）
  const bubble2 = () => svg(200, 200, `
    <circle cx="100" cy="100" r="88" fill="#ffb3e3" opacity=".9" ${st(7)}/>
    <path d="M100 100 m0 -8 a8 8 0 1 1 -8 8 a20 20 0 0 1 20 -20 a34 34 0 0 1 34 34 a50 50 0 0 1 -50 50 a66 66 0 0 1 -66 -66" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/>
    <path d="M100 100 m0 8 a8 8 0 1 1 8 -8 a20 20 0 0 1 -20 20 a34 34 0 0 1 -34 -34 a50 50 0 0 1 50 -50 a66 66 0 0 1 66 66" fill="none" stroke="#f07ac6" stroke-width="9" stroke-linecap="round"/>
    ${shine('M40 70 Q52 36 84 26', 10)}
    ${sparkle(152, 150, 13, '#fff')}`);

  // ---------- 匯出 ----------
  const S = { antibody: antibody(false), bubble: bubble(), syringe: syringe(false), macro: macrophage(1), zap: zap(), magnet: magnet(), gemS: gemSmall(), gemB: gemBig() };
  const ic = icons(S);
  const icon = (k) => ({ frames: [ic[k]], size: [64, 64], anchor: [0.5, 0.5] });

  C.theme = {
    name: '白血球出動',
    text: { hero: '小白', xp: '能量', coin: '金幣' },
    colors: {
      ground: '#fbe2dc',   // 地面：淡粉偏暖
      groundDot: '#f4cdc6', // 地面花紋
      ink: O,
      xp: '#5cc0ff',        // 能量條（跟能量結晶同色）
      hp: '#ff5f7e',        // 血條
      gold: '#ffc93c',
      accent: '#3fbf7f',    // UI 主色：綠（跟加號髮夾同色系）
    },
    sprites: {
      // 小白待機：一團軟白細胞，呼吸時輕輕壓扁，兩格都睜眼
      hero_idle: { frames: [hero(), hero({ sx: 1.03, sy: 0.96 })], size: [64, 64], anchor: [0.5, 0.92], fps: 2 },
      // 小白走路：一蹦一蹦，落地壓扁、彈起拉長，小短腳交替
      hero_walk: { frames: heroWalk.map((o) => hero(o)), size: [64, 64], anchor: [0.5, 0.92], fps: 8 },
      // 小白受傷：> < 眨眼痛、身體微微泛粉、冒一滴汗
      hero_hurt: { frames: [hero({ hurt: true, sx: 1.06, sy: 0.93 })], size: [64, 64], anchor: [0.5, 0.92] },
      // 球菌：綠色小圓球＋深綠斑點，八字眉鼓臉頰，蠕動壓扁
      germ_cocci: { frames: [cocci(0), cocci(1)], size: [34, 34], anchor: [0.5, 0.92], fps: 4 },
      // 桿菌：紫色膠囊身體，尾巴一條捲鞭毛左右甩
      germ_bacillus: { frames: [bacillus(0), bacillus(1)], size: [48, 30], anchor: [0.5, 0.9], fps: 4 },
      // 病毒：橘色圓身一圈圓頭短刺，轉動半格
      germ_virus: { frames: [virus(0), virus(1)], size: [40, 40], anchor: [0.5, 0.85], fps: 4 },
      // 黴菌團長（小王）：藍綠色一大團，頭上三根孢子柄搖擺；比小兵大很多（精英最多放大 1.5 倍仍比它小）
      germ_mold: { frames: [mold(0), mold(1)], size: [92, 82], anchor: [0.5, 0.94], fps: 3 },
      // 病毒王：深橘大尖刺球（刺頭桃紅），戴金色小王冠，眉頭打得更緊
      boss_virus: { frames: [boss(0), boss(1)], size: [160, 160], anchor: [0.5, 0.9], fps: 3 },
      // 抗體鏢：檸檬黃 Y 字小鏢，分叉朝右
      proj_antibody: { frames: [S.antibody], size: [26, 18], anchor: [0.5, 0.5] },
      // 酵素泡泡：粉紫半透明泡泡＋白高光
      proj_bubble: { frames: [S.bubble], size: [30, 30], anchor: [0.5, 0.5] },
      // 疫苗針：白針筒裝綠疫苗，針頭朝右
      proj_syringe: { frames: [S.syringe], size: [40, 14], anchor: [0.5, 0.5] },
      // 巨噬細胞小幫手：淡黃軟團伸出圓偽足，第 1 格瞇眼笑、第 2 格張圓嘴要吞
      buddy_macrophage: { frames: [macrophage(0), macrophage(1)], size: [44, 44], anchor: [0.5, 0.94], fps: 4 },
      // 干擾素雷擊：黃色閃電（直的），錨點在下尖端＝打中的位置
      fx_zap: { frames: [S.zap], size: [30, 120], anchor: [0.5, 0.985] },
      // 啵：白圈 → 黃星爆 → 散開彩色小星光
      fx_pop: { frames: [pop(0), pop(1), pop(2)], size: [48, 48], anchor: [0.5, 0.5], fps: 18 },
      // 小能量：藍色小菱形結晶
      gem_small: { frames: [S.gemS], size: [14, 14], anchor: [0.5, 0.5] },
      // 大能量：藍紫大菱形，內層淺藍
      gem_big: { frames: [S.gemB], size: [22, 22], anchor: [0.5, 0.5] },
      // 金幣：金色圓幣中間粉紅愛心
      coin: { frames: [coin()], size: [20, 20], anchor: [0.5, 0.5] },
      // 回血膠囊：粉紅＋奶白兩色膠囊，白半邊綠加號
      pill_heal: { frames: [pill()], size: [24, 16], anchor: [0.5, 0.5] },
      // 磁鐵：藍紫 U 形磁鐵、銀色兩端
      magnet: { frames: [S.magnet], size: [24, 24], anchor: [0.5, 0.5] },
      // 紅血球：紅色凹心甜甜圈，沒有臉、沒有墨色描邊
      deco_rbc: { frames: [rbc()], size: [44, 44], anchor: [0.5, 0.5] },
      // 血小板：兩片淡黃小碎片
      deco_platelet: { frames: [platelet()], size: [18, 14], anchor: [0.5, 0.5] },
      // 小氣泡：白色透明圈
      deco_bubble: { frames: [dbub()], size: [16, 16], anchor: [0.5, 0.5] },
      // 戰鬥小白（Lv10）：同一顆小白，邊緣長出 4 根小觸手、眉尾上揚眼神堅定
      hero2_idle: { frames: [hero({ stage: 2 }), hero({ stage: 2, sx: 1.03, sy: 0.96, wig: -1 })], size: [76, 76], anchor: [0.5, 0.92], fps: 2 },
      hero2_walk: { frames: heroWalk.map((o, i) => hero(Object.assign({ stage: 2, wig: i % 2 ? -1 : 1 }, o))), size: [76, 76], anchor: [0.5, 0.92], fps: 8 },
      // 超級小白（Lv20）：戰鬥小白＋外圈淡金光暈、頭頂金色光環、兩顆小星光
      hero3_idle: { frames: [hero({ stage: 3 }), hero({ stage: 3, sx: 1.03, sy: 0.96, wig: -1 })], size: [100, 100], anchor: [0.5, 0.935], fps: 2 },
      hero3_walk: { frames: heroWalk.map((o, i) => hero(Object.assign({ stage: 3, wig: i % 2 ? -1 : 1 }, o))), size: [100, 100], anchor: [0.5, 0.935], fps: 8 },
      // 精英小角：金色雙角＋桃紅寶石，疊在小兵頭頂（錨點底部中央）
      elite_horn: { frames: [eliteHorn()], size: [20, 14], anchor: [0.5, 0.95] },
      // 細菌隊長（中王）：深紫大膠囊戴鋼藍小頭盔＋金星，雙鞭毛尾巴
      boss_captain: { frames: [captain(0), captain(1)], size: [120, 110], anchor: [0.5, 0.94], fps: 3 },
      // 寶箱：奶白醫藥箱、薄荷綠蓋、大綠加號、金扣環
      chest: { frames: [chest()], size: [40, 36], anchor: [0.5, 0.94] },
      // 夥伴：紅血球小紅（有臉的凹心甜甜圈＋小愛心）
      pal_rbc: { frames: [palRbc(0), palRbc(1)], size: [44, 44], anchor: [0.5, 0.94], fps: 2 },
      // 夥伴：血小板小板（淡黃碎片＋頭上 OK 繃）
      pal_platelet: { frames: [palPlatelet(0), palPlatelet(1)], size: [44, 44], anchor: [0.5, 0.94], fps: 2 },
      // 夥伴：B 細胞小貝（天藍圓細胞＋頭頂小 Y 抗體天線）
      pal_bcell: { frames: [palBcell(0), palBcell(1)], size: [44, 44], anchor: [0.5, 0.94], fps: 2 },
      // 夥伴：殺手 T 細胞小 T（珊瑚紅、深藍頭帶飄帶尾）
      pal_tcell: { frames: [palTcell(0), palTcell(1)], size: [44, 44], anchor: [0.5, 0.94], fps: 2 },
      // 進化：抗體風暴的金色抗體鏢（外圈淡黃光）
      proj_antibody2: { frames: [antibody(true)], size: [26, 18], anchor: [0.5, 0.5] },
      // 進化：酵素漩渦大泡泡（內有白／深粉雙漩渦）
      proj_bubble2: { frames: [bubble2()], size: [56, 56], anchor: [0.5, 0.5] },
      // 進化：疫苗連射的發光疫苗針（亮黃綠疫苗＋淡黃光暈）
      proj_syringe2: { frames: [syringe(true)], size: [40, 14], anchor: [0.5, 0.5] },
      icon_antibody: icon('icon_antibody'), // 升級卡：抗體鏢
      icon_bubble: icon('icon_bubble'),     // 升級卡：酵素泡泡
      icon_fever: icon('icon_fever'),       // 升級卡：發燒波
      icon_syringe: icon('icon_syringe'),   // 升級卡：疫苗針
      icon_macro: icon('icon_macro'),       // 升級卡：巨噬細胞夥伴
      icon_zap: icon('icon_zap'),           // 升級卡：干擾素雷擊
      icon_speed: icon('icon_speed'),       // 升級卡：移動速度
      icon_hp: icon('icon_hp'),             // 升級卡：最大血量
      icon_magnet: icon('icon_magnet'),     // 升級卡：吸取範圍
      icon_cd: icon('icon_cd'),             // 升級卡：冷卻縮短
      icon_dmg: icon('icon_dmg'),           // 升級卡：傷害
      icon_area: icon('icon_area'),         // 升級卡：範圍
      icon_sweep: icon('icon_sweep'),       // 升級卡：偽足橫掃
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
