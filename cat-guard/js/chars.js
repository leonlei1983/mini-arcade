// 黑貓保衛戰：角色 SVG（照 lei-tools:svg-characters 的可愛規則：粗描邊、平塗＋高光＋腮紅、圓滾、眼睛偏低、嘴小）
// 原創：黑貓「煤球」脖子上的粉紅蝴蝶結＋鈴鐺（唯一配件）；蜜蜂圓滾滾、皺眉鼓臉頰；蜂窩是圓頂層疊。
// （使用者 12-12 先選小雞，因為跟黃色蜜蜂太接近，改成黑貓）
(function (root) {
  'use strict';
  const G = root.Guard = root.Guard || {};

  const O = '#3a2c33';
  const S = (w = 5) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const wrap = (b, vb = '0 0 200 200', w = 200, h = 200) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${b}</svg>`;

  // 黑貓色盤（毛色用深灰紫，不用純黑，描邊和五官才看得清楚）
  const PAL = { fur: '#3d3748', furLt: '#6a6385', paw: '#57506b', ear: '#ff9ec0', eye: '#d8f26a', pupil: '#2a2433', face: '#f3eef7', bow: '#ff6b9a', bell: '#ffd94a' };
  const L = (w = 4.5, col = PAL.face) => `stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

  // ---------- 黑貓「煤球」 ----------
  // mood: 'idle' | 'scared' | 'happy' | 'hurt'；shut：閉眼（眨眼）；t：0..1 動作相位（發抖、跳、尾巴）
  function cat(mood = 'idle', shut = false, t = 0) {
    const c = PAL, ph = t * Math.PI * 2;
    const shake = mood === 'scared' ? Math.sin(ph * 4) * 3 : 0;
    const hop = mood === 'happy' ? Math.abs(Math.sin(ph)) * 14 : 0;
    const earRot = mood === 'scared' || mood === 'hurt' ? 22 : 0;        // 害怕時耳朵往兩邊壓
    const tailUp = mood === 'happy' ? -18 : mood === 'scared' ? 6 : Math.sin(ph) * 8;
    const tailW = mood === 'scared' ? 26 : 16;                            // 害怕時尾巴炸毛變粗
    let face;
    if (mood === 'happy') face = `<path d="M70 112 q9 -12 18 0 M112 112 q9 -12 18 0" fill="none" ${L(5)}/>` + `<path d="M90 128 q5 6 10 0 q5 6 10 0" fill="none" ${L(3.5)}/>`;
    else if (mood === 'scared') face = `<path d="M70 102 l14 7 -14 7 M130 102 l-14 7 14 7" fill="none" ${L(5)}/>` + `<ellipse cx="100" cy="132" rx="6" ry="7.5" fill="${c.pupil}" ${L(3)}/><path d="M150 70 q8 12 0 18 q-8 -6 0 -18z" fill="#8fd3ff" ${S(3)}/>`;
    else if (mood === 'hurt') face = `<path d="M70 110 q9 7 18 0 M112 110 q9 7 18 0" fill="none" ${L(5)}/><path d="M74 118 q-4 14 2 22 M126 118 q4 14 -2 22" stroke="#8fd3ff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M92 134 q8 -7 16 0" fill="none" ${L(3.5)}/>` +
        `<g transform="translate(128 62)"><ellipse rx="14" ry="11" fill="#ff8f8f" ${S(3.5)}/><path d="M-5 -3 l10 6 M5 -3 l-10 6" ${S(3)}/></g>`;
    else face = (shut
        ? `<path d="M70 110 q9 7 18 0 M112 110 q9 7 18 0" fill="none" ${L(5)}/>`
        : `<ellipse cx="80" cy="108" rx="12" ry="14" fill="${c.eye}" ${S(3.5)}/><ellipse cx="120" cy="108" rx="12" ry="14" fill="${c.eye}" ${S(3.5)}/>` +
          `<ellipse cx="81" cy="110" rx="5" ry="9" fill="${c.pupil}"/><ellipse cx="121" cy="110" rx="5" ry="9" fill="${c.pupil}"/>` +
          `<circle cx="84" cy="102" r="3.4" fill="#fff"/><circle cx="124" cy="102" r="3.4" fill="#fff"/>`) +
        `<path d="M96 124 l4 4 4 -4z" fill="${c.ear}"/><path d="M90 131 q5 5 10 0 q5 5 10 0" fill="none" ${L(3.5)}/>`;
    return wrap(`
      <ellipse cx="100" cy="190" rx="${50 - hop * 0.8}" ry="8" fill="rgba(40,20,30,.2)"/>
      <g transform="translate(${shake} ${-hop})">
        <g id="g-tail" data-pivot="140,170">
          <g transform="rotate(${tailUp} 140 170)">
            <path d="M136 172 C176 172 184 132 166 112" fill="none" stroke="${O}" stroke-width="${tailW + 9}" stroke-linecap="round"/>
            <path d="M136 172 C176 172 184 132 166 112" fill="none" stroke="${c.fur}" stroke-width="${tailW}" stroke-linecap="round"/>
          </g>
        </g>
        <g id="g-body" data-pivot="100,184">
          <path d="M62 150 C58 178 76 184 100 184 C124 184 142 178 138 150 Z" fill="${c.fur}" ${S()}/>
          <ellipse cx="80" cy="182" rx="13" ry="8" fill="${c.paw}" ${S(4)}/><ellipse cx="120" cy="182" rx="13" ry="8" fill="${c.paw}" ${S(4)}/>
        </g>
        <g id="g-ears" data-pivot="100,70">
          <g transform="rotate(${-earRot} 62 70)"><path d="M44 78 L50 28 L88 52 Z" fill="${c.fur}" ${S()}/><path d="M54 66 L57 40 L76 54 Z" fill="${c.ear}"/></g>
          <g transform="rotate(${earRot} 138 70)"><path d="M156 78 L150 28 L112 52 Z" fill="${c.fur}" ${S()}/><path d="M146 66 L143 40 L124 54 Z" fill="${c.ear}"/></g>
        </g>
        <g id="g-head" data-pivot="100,100">
          <ellipse cx="100" cy="100" rx="64" ry="54" fill="${c.fur}" ${S()}/>
          <path d="M60 78 C66 64 78 56 92 54" fill="none" stroke="${c.furLt}" stroke-width="7" stroke-linecap="round"/>
        </g>
        ${face}
        ${mood === 'hurt' ? '' : `<ellipse cx="62" cy="126" rx="11" ry="6" fill="#ff8fb1" opacity=".75"/><ellipse cx="138" cy="126" rx="11" ry="6" fill="#ff8fb1" opacity=".75"/>`}
        <!-- 唯一的配件：粉紅蝴蝶結＋小鈴鐺 -->
        <g id="g-neck">
          <path d="M100 152 L80 142 L80 162 Z M100 152 L120 142 L120 162 Z" fill="${c.bow}" ${S(4)}/>
          <circle cx="100" cy="160" r="8" fill="${c.bell}" ${S(3.5)}/><path d="M96 160 h8" ${S(2.5)}/>
        </g>
      </g>`);
  }

  // ---------- 蜜蜂（側面，朝右飛；畫面裡依方向左右翻） ----------
  // flap：0/1 翅膀上下；angry：皺眉
  function bee(flap = 0, angry = true) {
    const up = flap ? -1 : 1;
    return wrap(`
      <g id="g-wings">
        <ellipse cx="88" cy="${62 + up * 6}" rx="22" ry="${flap ? 30 : 18}" transform="rotate(${-25 * up} 88 80)" fill="#e4f6ff" opacity=".9" ${S(4)}/>
        <ellipse cx="112" cy="${64 + up * 6}" rx="18" ry="${flap ? 26 : 15}" transform="rotate(${-10 * up} 112 82)" fill="#e4f6ff" opacity=".9" ${S(4)}/>
      </g>
      <path d="M38 112 L22 118 L38 124 Z" fill="${O}"/>
      <g id="g-body" data-pivot="100,118">
        <ellipse cx="96" cy="118" rx="60" ry="46" fill="#ffd23f" ${S()}/>
        <path d="M70 76 C62 96 62 140 70 160 L86 162 C78 140 78 96 86 74 Z" fill="${O}"/>
        <path d="M100 72 C92 96 92 140 100 164 L114 162 C106 140 106 96 114 74 Z" fill="${O}"/>
        <path d="M60 96 C64 86 72 80 80 78" fill="none" stroke="#fff6c4" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="96" cy="118" rx="60" ry="46" fill="none" ${S()}/>
      </g>
      <g id="g-head" data-pivot="150,112">
        <circle cx="150" cy="112" r="34" fill="#ffd23f" ${S()}/>
        <path d="M140 80 C134 62 124 56 118 58 M158 80 C160 62 168 54 176 56" fill="none" ${S(4)}/>
        <circle cx="118" cy="58" r="6" fill="${O}"/><circle cx="176" cy="56" r="6" fill="${O}"/>
        ${angry ? `<path d="M140 104 L152 110 M172 102 L162 110" ${S(5)}/>` : ''}
        <ellipse cx="152" cy="118" rx="5" ry="6.5" fill="${O}"/><ellipse cx="168" cy="117" rx="5" ry="6.5" fill="${O}"/>
        <circle cx="154" cy="115.5" r="2" fill="#fff"/><circle cx="170" cy="114.5" r="2" fill="#fff"/>
        <ellipse cx="146" cy="130" rx="8" ry="5" fill="#ff8fb1" opacity=".65"/>
        <path d="M160 132 q5 -4 10 0" fill="none" ${S(3.5)}/>
      </g>`, '10 40 190 140', 190, 140);
  }

  // ---------- 蜂窩（掛在樹枝或天花板上） ----------
  function hive(t = 0) {
    const sw = Math.sin(t * Math.PI * 2) * 3;
    return wrap(`
      <g transform="rotate(${sw} 100 10)">
        <path d="M100 0 V20" ${S(6)}/>
        <path d="M100 20 C70 20 54 38 56 56 C40 64 34 86 44 104 C32 118 36 142 56 152 C60 172 82 186 100 186 C118 186 140 172 144 152 C164 142 168 118 156 104 C166 86 160 64 144 56 C146 38 130 20 100 20 Z" fill="#f7c948" ${S()}/>
        <path d="M58 58 C84 66 116 66 142 58 M46 104 C80 114 120 114 154 104 M58 150 C84 158 116 158 142 150" fill="none" ${S(4.5)}/>
        <path d="M72 36 C80 30 88 27 96 27" fill="none" stroke="#fff1b8" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="100" cy="128" rx="20" ry="16" fill="#5a3a1e" ${S(4.5)}/>
        <ellipse cx="100" cy="132" rx="12" ry="8" fill="#2e1d10"/>
        <path d="M128 162 q4 12 0 18 q-4 -6 0 -18z" fill="#ffb31a" ${S(3)}/>
      </g>`);
  }

  G.chars = { O, PAL, cat, bee, hive };
})(typeof window !== 'undefined' ? window : globalThis);
