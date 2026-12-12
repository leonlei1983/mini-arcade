// 果凍點心舖：主題素材（換主題或換圖只改這個檔）
// 每個 sprite：frames 是 SVG 字串陣列（或改成 src: 'assets/xxx.png' 單張圖、srcs: [...] 多格），
// size 是遊戲裡畫出來的大小（世界座標 px，寬,高），anchor 是「腳底／貼地點」在圖裡的比例位置 [x, y]（0~1）。
(function (root) {
  'use strict';
  const S = root.Shop = root.Shop || {};

  // ---------- 共用零件（同 cat-guard：描邊 #3a2c33、粗線、平塗＋一個高光＋腮紅） ----------
  const O = '#3a2c33';
  const st = (w = 5) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  // 寬高＝viewBox，比例跟 size 一樣；遊戲整張縮放成 size
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const shadow = (cx, cy, rx, ry = 7) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${O}" opacity=".16"/>`;
  const shine = (d, w = 7, op = 0.85) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  const eyes = (x1, x2, y, rx = 8, ry = 10.5) =>
    `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/>` +
    `<circle cx="${x1 + rx * 0.3}" cy="${y - ry * 0.35}" r="${rx * 0.42}" fill="#fff"/><circle cx="${x2 + rx * 0.3}" cy="${y - ry * 0.35}" r="${rx * 0.42}" fill="#fff"/>`;
  const eyesShut = (x1, x2, y, r = 8, w = 4.5) => `<path d="M${x1 - r} ${y} q${r} ${r * 0.8} ${r * 2} 0 M${x2 - r} ${y} q${r} ${r * 0.8} ${r * 2} 0" fill="none" ${st(w)}/>`;
  const eyesHappy = (x1, x2, y, r = 8, w = 4.5) => `<path d="M${x1 - r} ${y + 2} q${r} ${-r * 1.4} ${r * 2} 0 M${x2 - r} ${y + 2} q${r} ${-r * 1.4} ${r * 2} 0" fill="none" ${st(w)}/>`;
  const cheeks = (x1, x2, y, rx = 10, ry = 6, c = '#ff8fb1', op = 0.7) =>
    `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${op}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${op}"/>`;
  // 多個圓合成一團（只有外框有描邊）：先全部描粗邊，再全部填色蓋掉內線
  const puffs = (cs, fill, w = 10) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${O}" stroke-width="${w}"/>`).join('') +
    cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  const heart = (x, y, s = 1, c = '#ff6b8f') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-14 -4 -8 -14 0 -7 C8 -14 14 -4 0 6Z" fill="${c}" ${st(3 / s)}/>`;
  const sparkle = (x, y, r = 8, c = '#fff3a6') => `<path d="M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r}Z" fill="${c}" ${st(3)}/>`;

  // ---------- 小廚師（主角）：白色蓬蓬廚師帽、巧克力色頭髮、金黃廚師服、紅領巾、大湯匙 ----------
  const HC = { skin: '#ffe1c4', hair: '#8a553a', hat: '#ffffff', hatSh: '#ece6f5', coat: '#ffc53a', apron: '#fffaf0', scarf: '#ff5f6d', shoe: '#6b4a3a', spoon: '#dcdff5', bowl: '#b7bce3' };
  const spoon = (x, y, ang) => `<g transform="translate(${x} ${y}) rotate(${ang})">
      <rect x="-5.5" y="-48" width="11" height="54" rx="5.5" fill="${HC.spoon}" ${st(4.5)}/>
      <ellipse cx="0" cy="-62" rx="17" ry="20" fill="${HC.spoon}" ${st(5)}/>
      <ellipse cx="0" cy="-59" rx="10" ry="12.5" fill="${HC.bowl}"/>
      <path d="M-9 -68 q2 -8 9 -9" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></g>`;
  // o: shut 閉眼, L/R 腳的位移 [dx,dy], bob 身體上下, hand 握湯匙的手 [x,y], ang 湯匙角度, behind 湯匙在頭後, lean 前傾角度, dx 整體平移, W 畫布寬, fx 特效（最終座標）
  function hero(o = {}) {
    const p = Object.assign({ shut: false, L: [0, 0], R: [0, 0], bob: 0, hand: [140, 172], ang: 28, behind: false, lean: 0, dx: 0, W: 200, fx: '', mouth: 'smile', brow: false }, o);
    const [hx, hy] = p.hand;
    const sp = spoon(hx, hy, p.ang) + `<circle cx="${hx}" cy="${hy}" r="11" fill="${HC.skin}" ${st(4.5)}/>`;
    const face = (p.shut ? eyesShut(84, 120, 124) : eyes(84, 120, 124)) +
      (p.brow ? `<path d="M74 106 L90 110 M130 106 L114 110" fill="none" ${st(4.5)}/>` : '') +
      cheeks(68, 138, 141) +
      (p.mouth === 'open' ? `<path d="M96 139 q6 9 12 0 Z" fill="#c94a5a" ${st(3.5)}/>` : `<path d="M97 140 q5 5.5 10 0" fill="none" ${st(4)}/>`);
    return svg(p.W, 225, `
      <g transform="translate(${p.dx} 0)">
      ${shadow(100, 211, 42, 6)}
      <ellipse cx="${84 + p.L[0]}" cy="${204 + p.L[1]}" rx="14" ry="8" fill="${HC.shoe}" ${st(4.5)}/>
      <ellipse cx="${116 + p.R[0]}" cy="${204 + p.R[1]}" rx="14" ry="8" fill="${HC.shoe}" ${st(4.5)}/>
      <g transform="translate(0 ${p.bob}) rotate(${p.lean} 100 205)">
        ${p.behind ? sp : ''}
        <path d="M68 156 C62 190 72 203 100 203 C128 203 138 190 132 156 Z" fill="${HC.coat}" ${st()}/>
        <path d="M84 168 L116 168 L120 198 Q100 203 80 198 Z" fill="${HC.apron}" ${st(4)}/>
        <circle cx="64" cy="182" r="10" fill="${HC.skin}" ${st(4.5)}/>
        <circle cx="44" cy="124" r="9" fill="${HC.skin}" ${st(4.5)}/><circle cx="156" cy="124" r="9" fill="${HC.skin}" ${st(4.5)}/>
        <circle cx="100" cy="114" r="56" fill="${HC.skin}" ${st()}/>
        <path d="M45 114 C40 78 64 58 100 58 C136 58 160 78 155 114 C148 102 140 97 133 93 C125 103 112 102 106 93 C98 103 84 103 78 93 C70 101 56 105 45 114 Z" fill="${HC.hair}" ${st(4.5)}/>
        ${puffs([[74, 44, 19], [100, 35, 24], [126, 44, 19]], HC.hat, 10)}
        <rect x="58" y="52" width="84" height="22" rx="9" fill="${HC.hat}" ${st(4.5)}/>
        <path d="M66 62 H134" stroke="${HC.hatSh}" stroke-width="5" stroke-linecap="round"/>
        ${shine('M84 26 q8 -6 16 -6', 5.5, 0.9).replace('#fff', '#ece6f5')}
        ${face}
        <path d="M82 166 Q100 175 118 166 L108 186 L100 179 L92 186 Z" fill="${HC.scarf}" ${st(4)}/>
        ${p.behind ? '' : sp}
      </g></g>${p.fx}`);
  }

  // ---------- 果凍史萊姆（生氣也可愛：眉毛＋鼓臉頰，不露牙） ----------
  // kind 1：草莓（粉紅＋綠色蒂頭＋籽）；kind 2：汽水（藍＋檸檬片＋氣泡）
  function slime(kind, f) {
    const c = kind === 1
      ? { body: '#ff7aa6', light: '#ffb3cc', dark: '#e2577f' }
      : { body: '#58b9ff', light: '#a9dcff', dark: '#3a93db' };
    const cx = 100, base = 163;
    const w = f ? 140 : 172, h = f ? 132 : 102;
    const L = cx - w / 2, R = cx + w / 2, T = base - h;
    const body = `M${L} ${base - 14} C${L} ${T + h * 0.18} ${cx - w * 0.32} ${T} ${cx} ${T} C${cx + w * 0.32} ${T} ${R} ${T + h * 0.18} ${R} ${base - 14} C${R} ${base - 2} ${R - 10} ${base + 1} ${R - 22} ${base + 1} L${L + 22} ${base + 1} C${L + 10} ${base + 1} ${L} ${base - 2} ${L} ${base - 14} Z`;
    const ey = base - h * 0.4, ex1 = cx - 20, ex2 = cx + 26;
    let deco = '';
    if (kind === 1) {
      deco = `<g transform="translate(${cx + 4} ${T + 4})"><path d="M0 0 L-22 -6 L-10 -10 L-12 -22 L0 -12 L12 -22 L10 -10 L22 -6 Z" fill="#6fd16a" ${st(4.5)}/><path d="M0 -12 q2 -10 8 -14" fill="none" ${st(5)}/></g>` +
        [[L + 26, base - 30], [R - 24, base - 40], [cx - 4, base - 14], [L + 34, T + h * 0.45], [R - 34, base - 14]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="5" fill="#fff4b8"/>`).join('');
    } else {
      deco = `<g transform="translate(${cx + 14} ${T + 6}) rotate(-18)"><path d="M-26 0 A26 26 0 0 1 26 0 Z" fill="#fff27a" ${st(4.5)}/><path d="M-18 -2 A18 18 0 0 1 18 -2 Z" fill="#ffe14a"/><path d="M0 -2 V-17 M0 -2 L-12 -12 M0 -2 L12 -12" stroke="#fff9d0" stroke-width="3.5" stroke-linecap="round"/></g>` +
        [[L + 26, base - 34, 7], [R - 26, base - 44, 5], [L + 40, base - 16, 4.5], [R - 36, base - 18, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e6f6ff" stroke="#ffffff" stroke-width="2.5" opacity=".9"/>`).join('');
    }
    return svg(200, 177, `
      ${shadow(cx, base + 2, w / 2 - 4, 8)}
      <path d="${body}" fill="${c.body}" ${st(6)}/>
      <path d="M${L + 18} ${base - 6} Q${cx} ${base + 4} ${R - 18} ${base - 6}" fill="none" stroke="${c.dark}" stroke-width="7" stroke-linecap="round" opacity=".5"/>
      ${deco}
      ${shine(`M${L + 20} ${T + h * 0.42} Q${L + 26} ${T + h * 0.14} ${cx - w * 0.12} ${T + 9}`, 9, 0.85)}
      <circle cx="${cx - w * 0.04}" cy="${T + 14}" r="4" fill="#fff" opacity=".9"/>
      <ellipse cx="${ex1 - 17}" cy="${ey + 17}" rx="15" ry="10" fill="#ff5f8f" opacity=".55"/><ellipse cx="${ex2 + 17}" cy="${ey + 17}" rx="15" ry="10" fill="#ff5f8f" opacity=".55"/>
      <path d="M${ex1 - 30} ${ey + 8} q-6 9 0 18 M${ex2 + 30} ${ey + 8} q6 9 0 18" fill="none" ${st(4)} opacity=".55"/>
      ${eyes(ex1, ex2, ey, 9.5, 12)}
      <path d="M${ex1 - 14} ${ey - 26} L${ex1 + 8} ${ey - 17} M${ex2 + 14} ${ey - 26} L${ex2 - 8} ${ey - 17}" fill="none" ${st(6)}/>
      <path d="M${cx - 4} ${ey + 22} q7 -7 14 0" fill="none" ${st(5)}/>`);
  }

  // ---------- 道具 ----------
  const jelly = () => svg(130, 90, `
    <path d="M14 36 C14 22 24 16 40 16 L90 16 C106 16 116 22 116 36 L116 68 C116 77 110 82 101 82 L29 82 C20 82 14 77 14 68 Z" fill="#ff5f95" ${st(6)}/>
    <path d="M14 36 C14 22 24 16 40 16 L90 16 C106 16 116 22 116 36 C116 45 106 50 90 50 L40 50 C24 50 14 45 14 36 Z" fill="#ff9ec0" ${st(5)}/>
    <path d="M30 70 Q40 76 52 72" fill="none" stroke="#d63d72" stroke-width="5" stroke-linecap="round"/>
    ${shine('M30 32 Q34 24 50 24', 6.5, 0.95)}<circle cx="100" cy="62" r="5" fill="#fff" opacity=".85"/>`);

  const pudding = () => svg(130, 100, `
    <ellipse cx="65" cy="82" rx="58" ry="12" fill="#ffffff" ${st(5)}/>
    <ellipse cx="65" cy="80" rx="42" ry="6" fill="#d9ecff"/>
    <path d="M28 80 L38 36 Q65 26 92 36 L102 80 Q65 90 28 80 Z" fill="#ffe38f" ${st(5.5)}/>
    <path d="M38 36 Q65 24 92 36 L94 46 Q87 54 80 46 Q72 56 64 46 Q56 55 48 46 Q41 52 36 45 Z" fill="#b8632a" ${st(4.5)}/>
    <path d="M48 34 Q60 30 72 31" fill="none" stroke="#e39a5e" stroke-width="4.5" stroke-linecap="round"/>
    ${shine('M42 58 L37 74', 6, 0.9)}
    <path d="M65 22 q4 -12 14 -16" fill="none" ${st(4.5)}/>
    <circle cx="64" cy="24" r="10" fill="#ff3f62" ${st(4.5)}/><circle cx="61" cy="21" r="3" fill="#fff"/>`);

  const coin = () => svg(110, 60, `
    <path d="M9 24 V36 A46 18 0 0 0 101 36 V24 Z" fill="#e3a11a" ${st(5)}/>
    <ellipse cx="55" cy="24" rx="46" ry="18" fill="#ffd23f" ${st(5)}/>
    <ellipse cx="55" cy="24" rx="31" ry="11" fill="none" stroke="#f0b323" stroke-width="4.5"/>
    <path d="M55 15 L58 21 L65 22 L60 26 L61.5 32 L55 29 L48.5 32 L50 26 L45 22 L52 21 Z" fill="#fff3a6" stroke="#e3a11a" stroke-width="2"/>
    ${shine('M20 20 Q24 12 36 9', 4.5, 0.9)}`);

  const candy = () => svg(100, 100, `
    <path d="M30 50 L8 34 Q4 50 8 66 Z M70 50 L92 34 Q96 50 92 66 Z" fill="#c9a8ff" ${st(5)}/>
    <circle cx="50" cy="50" r="25" fill="#ff8a3d" ${st(5.5)}/>
    <path d="M50 50 a5 5 0 0 1 10 0 a10 10 0 0 1 -20 0 a15 15 0 0 1 30 0" fill="none" stroke="#fff3d9" stroke-width="5" stroke-linecap="round"/>
    ${shine('M34 40 q4 -8 12 -10', 4.5, 0.9)}`);

  // ---------- 顧客：3 種原創小動物（小熊、圓耳鼠、薰衣草貓頭鷹） ----------
  // happy：跳起來、^^ 眼、手舉高、冒愛心
  function animal(kind, happy) {
    const P = {
      bear: { fur: '#c98a5a', lt: '#f3d6b5', ear: '#f5b49a', foot: '#9a6440' },
      mouse: { fur: '#a9b0cf', lt: '#eef0fb', ear: '#ffb3c8', foot: '#7f87ab' },
      owl: { fur: '#b39cf0', lt: '#fff2d6', ear: '#8e74d6', foot: '#ff9f43' },
    }[kind];
    const hop = happy ? -10 : 0;
    const feet = happy
      ? `<ellipse cx="84" cy="202" rx="13" ry="7.5" fill="${P.foot}" ${st(4.5)}/><ellipse cx="116" cy="202" rx="13" ry="7.5" fill="${P.foot}" ${st(4.5)}/>`
      : `<ellipse cx="78" cy="203" rx="13" ry="7.5" fill="${P.foot}" ${st(4.5)}/><ellipse cx="122" cy="196" rx="13" ry="7.5" fill="${P.foot}" ${st(4.5)}/>`;
    const arms = happy
      ? `<ellipse cx="56" cy="150" rx="9" ry="14" transform="rotate(35 56 150)" fill="${P.fur}" ${st(4.5)}/><ellipse cx="144" cy="150" rx="9" ry="14" transform="rotate(-35 144 150)" fill="${P.fur}" ${st(4.5)}/>`
      : `<ellipse cx="68" cy="${178}" rx="9" ry="12" fill="${P.fur}" ${st(4.5)}/><ellipse cx="134" cy="${176}" rx="9" ry="12" fill="${P.fur}" ${st(4.5)}/>`;
    const ey = 124, ex1 = 82, ex2 = 120;
    const eyesK = happy ? eyesHappy(ex1, ex2, ey) : eyes(ex1, ex2, ey);
    let ears = '', head = '', face = '', back = '';
    if (kind === 'bear') {
      ears = `<circle cx="56" cy="74" r="18" fill="${P.fur}" ${st()}/><circle cx="56" cy="74" r="9" fill="${P.ear}"/><circle cx="144" cy="74" r="18" fill="${P.fur}" ${st()}/><circle cx="144" cy="74" r="9" fill="${P.ear}"/>`;
      head = `<ellipse cx="100" cy="118" rx="60" ry="53" fill="${P.fur}" ${st()}/>`;
      face = `<ellipse cx="103" cy="145" rx="22" ry="15" fill="${P.lt}" ${st(4)}/>` + eyesK + `<ellipse cx="103" cy="139" rx="6.5" ry="4.5" fill="${O}"/>` +
        (happy ? `<path d="M96 148 q7 8 14 0 Z" fill="#c94a5a" ${st(3.5)}/>` : `<path d="M97 148 q6 5 12 0" fill="none" ${st(3.5)}/>`) + cheeks(64, 142, 142);
    } else if (kind === 'mouse') {
      back = `<path d="M70 192 C40 200 30 176 44 166" fill="none" stroke="${O}" stroke-width="10" stroke-linecap="round"/><path d="M70 192 C40 200 30 176 44 166" fill="none" stroke="${P.ear}" stroke-width="4" stroke-linecap="round"/>`;
      ears = `<circle cx="46" cy="84" r="30" fill="${P.fur}" ${st()}/><circle cx="46" cy="86" r="18" fill="${P.ear}"/><circle cx="154" cy="84" r="30" fill="${P.fur}" ${st()}/><circle cx="154" cy="86" r="18" fill="${P.ear}"/>`;
      head = `<ellipse cx="100" cy="122" rx="56" ry="49" fill="${P.fur}" ${st()}/><path d="M64 112 C66 98 76 90 88 86" fill="none" stroke="${P.lt}" stroke-width="7" stroke-linecap="round" opacity=".9"/>`;
      face = eyesK + `<ellipse cx="104" cy="140" rx="6" ry="4.5" fill="#ff6f92" ${st(3)}/>` +
        `<path d="M138 138 L156 134 M138 145 L156 147 M68 138 L50 134 M68 145 L50 147" stroke="${O}" stroke-width="3" stroke-linecap="round" opacity=".7"/>` +
        (happy ? `<path d="M97 148 q7 8 14 0 Z" fill="#c94a5a" ${st(3.5)}/>` : `<path d="M98 149 q6 5 12 0" fill="none" ${st(3.5)}/>`) + cheeks(66, 140, 140);
    } else {
      ears = `<path d="M50 86 L52 50 L80 72 Z M150 86 L148 50 L120 72 Z" fill="${P.fur}" ${st()}/><path d="M57 76 L58 60 L70 70 Z M143 76 L142 60 L130 70 Z" fill="${P.ear}"/>`;
      head = `<ellipse cx="100" cy="120" rx="60" ry="54" fill="${P.fur}" ${st()}/>` +
        `<ellipse cx="80" cy="${ey}" rx="21" ry="21" fill="${P.lt}" ${st(4)}/><ellipse cx="122" cy="${ey}" rx="21" ry="21" fill="${P.lt}" ${st(4)}/>`;
      face = eyesK + `<path d="M95 138 L109 138 L102 149 Z" fill="${P.foot}" ${st(3.5)}/>` + (happy ? `<path d="M98 154 q5 4 10 0" fill="none" ${st(3)}/>` : '') + cheeks(60, 146, 146, 9, 5.5);
    }
    // 身體（貓頭鷹是蛋形＋小翅膀，其他是小圓身）
    const bodyCol = P.fur;
    const body = kind === 'owl'
      ? `<path d="M66 156 C58 196 76 204 100 204 C124 204 142 196 134 156 Z" fill="${bodyCol}" ${st()}/><path d="M84 170 C80 192 90 198 100 198 C110 198 120 192 116 170 Z" fill="${P.lt}" ${st(3.5)}/><path d="M92 180 l4 4 4 -4 M100 188 l4 4 4 -4" fill="none" stroke="${P.ear}" stroke-width="3" stroke-linecap="round"/>`
      : `<path d="M70 158 C64 194 76 204 100 204 C124 204 136 194 130 158 Z" fill="${bodyCol}" ${st()}/><ellipse cx="100" cy="186" rx="17" ry="13" fill="${P.lt}"/>`;
    const fx = happy ? heart(166, 40, 1.6) + sparkle(30, 46, 10) : '';
    const tilt = happy ? 0 : 3;
    return svg(200, 224, `
      ${shadow(100, 210, 38, 6)}
      <g transform="translate(0 ${hop})">${feet}</g>
      <g transform="translate(0 ${hop}) rotate(${tilt} 100 205)">
        ${back}${body}${ears}${head}${face}${arms}
      </g>${fx}`);
  }

  // ---------- 幫手兔：白兔、薄荷綠圍裙＋愛心口袋，長耳朵（不戴帽，免得跟耳朵打架） ----------
  function bunny(f) {
    const B = { fur: '#fffaf4', ear: '#ffb7cb', apron: '#6fd6bf', apronDk: '#47b49c', foot: '#f1dfe6' };
    const steps = [{ L: [-10, 0], R: [10, -7], bob: 0, er: -6 }, { L: [0, 0], R: [0, 0], bob: -5, er: 0 }, { L: [10, -7], R: [-10, 0], bob: 0, er: 6 }, { L: [0, 0], R: [0, 0], bob: -5, er: 2 }][f];
    return svg(200, 232, `
      ${shadow(100, 218, 38, 6)}
      <ellipse cx="${84 + steps.L[0]}" cy="${211 + steps.L[1]}" rx="14" ry="8" fill="${B.foot}" ${st(4.5)}/>
      <ellipse cx="${116 + steps.R[0]}" cy="${211 + steps.R[1]}" rx="14" ry="8" fill="${B.foot}" ${st(4.5)}/>
      <g transform="translate(0 ${steps.bob})">
        <g transform="rotate(${-8 + steps.er} 82 96)"><ellipse cx="78" cy="56" rx="16" ry="42" fill="${B.fur}" ${st()}/><ellipse cx="78" cy="60" rx="7" ry="28" fill="${B.ear}"/></g>
        <g transform="rotate(${14 + steps.er} 118 96)"><ellipse cx="122" cy="56" rx="16" ry="42" fill="${B.fur}" ${st()}/><ellipse cx="122" cy="60" rx="7" ry="28" fill="${B.ear}"/></g>
        <circle cx="62" cy="194" r="11" fill="${B.fur}" ${st(4.5)}/>
        <path d="M70 164 C64 198 76 210 100 210 C124 210 136 198 130 164 Z" fill="${B.fur}" ${st()}/>
        <path d="M80 170 L120 170 L124 204 Q100 210 76 204 Z" fill="${B.apron}" ${st(4)}/>
        ${heart(100, 188, 0.9, '#ff8fb1')}
        <ellipse cx="100" cy="134" rx="57" ry="49" fill="${B.fur}" ${st()}/>
        <path d="M64 122 C66 108 76 98 90 94" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>
        ${eyes(84, 120, 138, 7.5, 10)}
        <path d="M98 150 l4 4 4 -4 z" fill="#ff7f9f" ${st(2.5)}/>
        <path d="M95 158 q4 4 7 0 q4 4 7 0" fill="none" ${st(3.5)}/>
        ${cheeks(66, 140, 154)}
        <path d="M74 166 Q100 178 126 166" fill="none" stroke="${B.apronDk}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="140" cy="190" r="11" fill="${B.fur}" ${st(4.5)}/>
      </g>`);
  }

  // ---------- 果凍廚房：奶油色小屋、粉紅果凍圓頂屋頂＋鮮奶油滴邊、鍋子煙囪 ----------
  function kitchen(working) {
    // 蒸氣：兩道彎彎的白煙（不要排成三顆圓，避免像某知名老鼠剪影）
    const wisp = d => `<path d="${d}" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>`;
    const steam = working ? wisp('M222 38 C212 30 232 22 222 12') + wisp('M236 38 C246 28 228 22 240 10') +
      `<circle cx="78" cy="214" r="7" fill="#ffc2d8" ${st(3.5)}/><circle cx="66" cy="200" r="5" fill="#ffc2d8" ${st(3)}/><circle cx="234" cy="206" r="6" fill="#ffc2d8" ${st(3)}/>` : '';
    const glass = working ? '#fff1a8' : '#cfeaff';
    return svg(300, 260, `
      ${shadow(150, 234, 132, 12)}
      <path d="M212 70 L212 42 Q226 36 240 42 L240 78 Z" fill="#9aa3c7" ${st()}/>
      <path d="M206 42 Q226 32 246 42" fill="none" ${st(8)}/>
      <rect x="44" y="114" width="212" height="120" rx="12" fill="#fff0d6" ${st()}/>
      <rect x="44" y="210" width="212" height="24" rx="8" fill="#ecc89c" ${st(4.5)}/>
      <path d="M24 128 C22 60 80 30 150 30 C220 30 278 60 276 128 Z" fill="#ff7aa6" ${st(6)}/>
      <path d="M24 124 Q36 142 48 126 Q58 146 72 126 Q84 140 96 126 Q108 148 122 126 Q134 140 146 126 Q158 146 172 126 Q184 140 196 126 Q208 148 222 126 Q234 140 246 126 Q258 142 276 124 L276 114 L24 114 Z" fill="#fff8f0" ${st(5)}/>
      ${shine('M52 96 Q62 58 110 44', 9, 0.8)}
      <circle cx="148" cy="80" r="20" fill="#fff8f0" ${st(4.5)}/>
      <path d="M138 84 L140 72 Q148 66 156 72 L158 84 Z" fill="#ffe38f" ${st(3)}/><path d="M140 74 Q148 66 156 74 L156 77 Q148 72 140 77Z" fill="#b8632a"/>
      <circle cx="96" cy="168" r="25" fill="${glass}" ${st(5)}/><path d="M96 143 V193 M71 168 H121" ${st(4.5)}/>
      ${shine('M82 158 q4 -8 10 -10', 4.5, 0.9)}
      <path d="M166 234 V178 Q166 154 190 154 Q214 154 214 178 V234 Z" fill="#c9844f" ${st(5)}/>
      <path d="M190 160 V230" stroke="#a96a3c" stroke-width="4"/>
      <circle cx="204" cy="198" r="4.5" fill="#ffd23f" ${st(3)}/>
      <ellipse cx="60" cy="226" rx="22" ry="10" fill="#7fd3c0" ${st(4.5)}/>
      ${puffs([[56, 222, 8], [66, 218, 7]], '#ff9ec0', 6)}
      ${steam}`);
  }

  // ---------- 甜點櫃台：粉白條紋遮陽篷、薄荷綠櫃台、奶油色檯面（放布丁用） ----------
  function counter() {
    const stripes = [];
    for (let i = 0; i < 8; i++) {
      const x = 22 + i * 32;
      stripes.push(`<path d="M${x} 20 L${x + 32} 20 L${x + 32} 52 Q${x + 16} 66 ${x} 52 Z" fill="${i % 2 ? '#ffffff' : '#ff8fb5'}" ${st(4.5)}/>`);
    }
    return svg(300, 192, `
      ${shadow(150, 174, 134, 10)}
      <rect x="40" y="40" width="10" height="80" fill="#e3c39a" ${st(4)}/><rect x="250" y="40" width="10" height="80" fill="#e3c39a" ${st(4)}/>
      ${stripes.join('')}
      <rect x="18" y="12" width="264" height="14" rx="7" fill="#ff8fb5" ${st(4.5)}/>
      <path d="M30 104 H270 V164 Q270 172 262 172 H38 Q30 172 30 164 Z" fill="#7fd3c0" ${st(5)}/>
      <path d="M22 86 Q22 78 30 78 H270 Q278 78 278 86 V100 Q278 108 270 108 H30 Q22 108 22 100 Z" fill="#fff3e0" ${st(5)}/>
      <path d="M36 88 H264" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
      ${[60, 100, 200, 240].map(x => `<circle cx="${x}" cy="140" r="7" fill="#c6f1e6"/>`).join('')}
      <circle cx="150" cy="140" r="22" fill="#fff8f0" ${st(4.5)}/>
      <path d="M138 150 L142 132 Q150 126 158 132 L162 150 Z" fill="#ffe38f" ${st(3)}/><path d="M142 134 Q150 126 158 134 L158 138 Q150 132 142 138Z" fill="#b8632a"/>
      <path d="M38 166 H262" stroke="#5bb8a4" stroke-width="5" stroke-linecap="round"/>`);
  }

  // ---------- 糖果砲塔：扭蛋機造型（玻璃球裡裝糖果）、莓果紅底座有小臉、金色砲管 ----------
  function turret(fire) {
    const kick = fire ? -6 : 0;
    const candies = [[78, 112, '#ffd23f'], [100, 118, '#7fd3c0'], [122, 110, '#ff8fb5'], [88, 94, '#c9a8ff'], [112, 92, '#ff8a3d'], [70, 92, '#ff8fb5'], [130, 90, '#ffd23f'], [100, 74, '#7fd3c0']];
    const puff = fire ? sparkle(184, 136, 13, '#fff3a6') + `<path d="M170 112 L176 120 M194 116 L188 122 M196 158 L188 152" stroke="${O}" stroke-width="4.5" stroke-linecap="round"/>` : '';
    return svg(200, 223, `
      ${shadow(100, 205, 58, 8)}
      <g transform="translate(${kick} 0)">
        <g transform="rotate(-12 132 162)"><rect x="124" y="150" width="50" height="24" rx="8" fill="#ffd23f" ${st(5)}/><rect x="164" y="146" width="12" height="32" rx="5" fill="#f0b323" ${st(4.5)}/></g>
      </g>
      <path d="M58 142 L142 142 L154 196 Q154 204 146 204 L54 204 Q46 204 46 196 Z" fill="#ff5d7a" ${st(5.5)}/>
      <rect x="52" y="134" width="96" height="16" rx="7" fill="#ffd23f" ${st(4.5)}/>
      <circle cx="100" cy="92" r="52" fill="#e3f4ff" ${st(5.5)}/>
      ${candies.map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" ${st(3.5)}/>`).join('')}
      ${shine('M64 76 Q70 54 92 46', 8, 0.95)}
      <path d="M78 44 Q100 30 122 44 Z" fill="#ff5d7a" ${st(5)}/><circle cx="100" cy="32" r="8" fill="#ffd23f" ${st(4)}/>
      ${fire ? `<path d="M80 166 l9 6 -9 6 M122 166 l-9 6 9 6" fill="none" ${st(4)}/>` : eyes(86, 116, 172, 6.5, 8.5)}
      ${cheeks(70, 132, 182, 8, 5, '#ffc2d0', 0.9)}
      <path d="M96 186 q5 4 10 0" fill="none" ${st(3.5)}/>
      ${puff}`);
  }

  // ---------- 裝飾：棒棒糖樹、棉花糖叢 ----------
  const tree = () => {
    const stripes = [128, 146, 164, 182, 200].map(y => `<path d="M80 ${y + 6} L94 ${y - 4}" stroke="#ff7aa6" stroke-width="6" stroke-linecap="round"/>`).join('');
    return svg(175, 240, `
      ${shadow(87, 228, 34, 7)}
      <rect x="79" y="116" width="16" height="112" rx="7" fill="#ffffff" ${st(5)}/>
      ${stripes}
      <rect x="79" y="116" width="16" height="112" rx="7" fill="none" ${st(5)}/>
      <circle cx="87" cy="82" r="66" fill="#ff8fc0" ${st(6)}/>
      <path d="M87 82 a8 8 0 0 1 16 0 a16 16 0 0 1 -32 0 a24 24 0 0 1 48 0 a32 32 0 0 1 -64 0 a40 40 0 0 1 80 0 a48 48 0 0 1 -96 0 a56 56 0 0 1 108 -10" fill="none" stroke="#fff6fa" stroke-width="10" stroke-linecap="round"/>
      <path d="M87 82 a8 8 0 0 1 16 0 a16 16 0 0 1 -32 0 a24 24 0 0 1 48 0 a32 32 0 0 1 -64 0 a40 40 0 0 1 80 0" fill="none" stroke="#7fd3c0" stroke-width="3.5" stroke-linecap="round" opacity=".9" transform="rotate(8 87 82)"/>
      ${shine('M36 60 Q46 30 76 22', 8, 0.95)}
      <path d="M118 136 q10 -12 22 -6 q-6 10 -22 6 Z" fill="#7fd36a" ${st(4)}/>
      <path d="M66 224 l-6 -12 M72 226 l2 -14 M104 226 l6 -12" stroke="#5cae55" stroke-width="5" stroke-linecap="round"/>`);
  };

  const bush = () => svg(184, 136, `
    ${shadow(92, 122, 78, 8)}
    ${puffs([[46, 90, 32], [90, 62, 40], [136, 86, 34], [92, 98, 28], [64, 66, 24]], '#c8b5ff', 11)}
    ${shine('M62 58 Q70 40 90 36', 8, 0.95)}
    <circle cx="122" cy="62" r="6" fill="#fff" opacity=".8"/>
    ${[[70, 92, '#ff8fb5'], [112, 100, '#ffd23f'], [140, 74, '#7fd3c0'], [96, 76, '#ff8fb5'], [40, 76, '#ffd23f']].map(([x, y, c]) => `<rect x="${x - 6}" y="${y - 2.5}" width="12" height="5" rx="2.5" fill="${c}" transform="rotate(${(x * 7) % 60 - 30} ${x} ${y})"/>`).join('')}`);

  // ---------- 匯出 ----------
  const heroWalk = [
    { L: [-10, 0], R: [10, -8], bob: 0, ang: 22 },
    { L: [0, 0], R: [0, 0], bob: -5, ang: 28 },
    { L: [10, -8], R: [-10, 0], bob: 0, ang: 34 },
    { L: [0, 0], R: [0, 0], bob: -5, ang: 28 },
  ];
  // 攻擊格畫布寬 250，主角中心平移到 125（跟 anchor 0.5 對齊）
  const impact = `<g>${sparkle(220, 150, 11, '#fff3a6')}<path d="M190 158 L184 146 M236 170 L242 162 M208 140 L208 128" stroke="${O}" stroke-width="4.5" stroke-linecap="round"/></g>`;
  const atk = { dx: 25, W: 250 };

  S.theme = {
    name: '果凍點心舖',
    text: { resource: '果凍', product: '布丁', coin: '金幣', enemy: '果凍史萊姆', hero: '小廚師', helper: '幫手兔', turret: '糖果砲塔', kitchen: '果凍廚房', counter: '甜點櫃台' },
    colors: { ground: '#f6e4c6', grass: '#b9e4a0', field: '#93c97e', path: '#fff6e6', fence: '#e39a5a', ink: O },
    sprites: {
      hero_idle: { frames: [hero(), hero({ shut: true, bob: 2 })], size: [64, 72], anchor: [0.5, 0.94] },
      hero_walk: { frames: heroWalk.map(w => hero(w)), size: [64, 72], anchor: [0.5, 0.94] },
      hero_attack: {
        frames: [
          hero(Object.assign({ hand: [150, 122], ang: 8, lean: -5, brow: true }, atk)),
          hero(Object.assign({ hand: [136, 184], ang: 92, lean: 5, brow: true, mouth: 'open', fx: impact }, atk)),
          hero(Object.assign({ hand: [142, 170], ang: 52, lean: 2 }, atk)),
        ], size: [80, 72], anchor: [0.5, 0.94],
      },
      slime1: { frames: [slime(1, 0), slime(1, 1)], size: [52, 46], anchor: [0.5, 0.92] },
      slime2: { frames: [slime(2, 0), slime(2, 1)], size: [70, 62], anchor: [0.5, 0.92] },
      jelly: { frames: [jelly()], size: [26, 18], anchor: [0.5, 0.9] },
      pudding: { frames: [pudding()], size: [26, 20], anchor: [0.5, 0.9] },
      coin: { frames: [coin()], size: [22, 12], anchor: [0.5, 0.9] },
      customer1: { frames: [animal('bear', false), animal('bear', true)], size: [50, 56], anchor: [0.5, 0.94] },
      customer2: { frames: [animal('mouse', false), animal('mouse', true)], size: [50, 56], anchor: [0.5, 0.94] },
      customer3: { frames: [animal('owl', false), animal('owl', true)], size: [50, 56], anchor: [0.5, 0.94] },
      helper: { frames: [0, 1, 2, 3].map(bunny), size: [50, 58], anchor: [0.5, 0.94] },
      kitchen: { frames: [kitchen(false), kitchen(true)], size: [150, 130], anchor: [0.5, 0.9] },
      counter: { frames: [counter()], size: [150, 96], anchor: [0.5, 0.9] },
      turret: { frames: [turret(false), turret(true)], size: [70, 78], anchor: [0.5, 0.92] },
      candy: { frames: [candy()], size: [16, 16], anchor: [0.5, 0.5] },
      tree: { frames: [tree()], size: [70, 96], anchor: [0.5, 0.95] },
      bush: { frames: [bush()], size: [46, 34], anchor: [0.5, 0.9] },
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
