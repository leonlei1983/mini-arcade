// 小雞保衛戰：角色 SVG（照 lei-tools:svg-characters 的可愛規則：粗描邊、平塗＋高光＋腮紅、圓滾、眼睛偏低、嘴小）
// 原創：小雞「啾啾」頭上頂著半個蛋殼（唯一誇張的特徵）；蜜蜂圓滾滾、皺眉鼓臉頰；蜂窩是圓頂層疊。
(function (root) {
  'use strict';
  const G = root.Guard = root.Guard || {};

  const O = '#3a2c33';
  const S = (w = 5) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const wrap = (b, vb = '0 0 200 200', w = 200, h = 200) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${b}</svg>`;
  const eyesOpen = (x1, x2, y, rx = 7.5, ry = 9.5) => `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/><circle cx="${x1 + 2.5}" cy="${y - 3.5}" r="2.8" fill="#fff"/><circle cx="${x2 + 2.5}" cy="${y - 3.5}" r="2.8" fill="#fff"/>`;
  const eyesShut = (x1, x2, y) => `<path d="M${x1 - 8} ${y} q8 7 16 0 M${x2 - 8} ${y} q8 7 16 0" fill="none" ${S(4.5)}/>`;
  const eyesHappy = (x1, x2, y) => `<path d="M${x1 - 8} ${y + 3} q8 -10 16 0 M${x2 - 8} ${y + 3} q8 -10 16 0" fill="none" ${S(4.5)}/>`;
  const eyesScared = (x1, x2, y) => `<path d="M${x1 - 8} ${y - 5} l12 5 -12 5 M${x2 + 8} ${y - 5} l-12 5 12 5" fill="none" ${S(4.5)}/>`;
  const cheeks = (x1, x2, y, k = 1) => `<ellipse cx="${x1}" cy="${y}" rx="${11 * k}" ry="${6 * k}" fill="#ff8fb1" opacity=".6"/><ellipse cx="${x2}" cy="${y}" rx="${11 * k}" ry="${6 * k}" fill="#ff8fb1" opacity=".6"/>`;

  // 小雞色盤：跟黃色的蜜蜂、蜂窩拉開距離（使用者 12-12：小雞不要也是黃色）
  const BASE = { beak: '#ff9a3c', shell: '#fffaf0', shellDk: '#e8dcc4', feet: '#ff9a3c' };
  const PALS = {
    yellow: Object.assign({ name: '黃（原本）', body: '#ffd84d', bodyDk: '#f2b930', bodyLt: '#fff3b0' }, BASE),
    pink:   Object.assign({ name: '草莓粉', body: '#ffb3c7', bodyDk: '#f28aa6', bodyLt: '#ffe3ec' }, BASE),
    sky:    Object.assign({ name: '天空藍', body: '#9fd8ff', bodyDk: '#6bb8ee', bodyLt: '#dff3ff' }, BASE),
    mint:   Object.assign({ name: '薄荷綠', body: '#9fe8c4', bodyDk: '#6cc99c', bodyLt: '#e0fbef' }, BASE),
    lilac:  Object.assign({ name: '薰衣草紫', body: '#cdb8ff', bodyDk: '#a68ced', bodyLt: '#efe8ff' }, BASE),
  };
  let PAL = PALS.pink;

  // ---------- 小雞 ----------
  // mood: 'idle' | 'scared' | 'happy' | 'hurt'；shut：閉眼（眨眼）；t：0..1 動作相位（發抖、跳）
  function chick(mood = 'idle', shut = false, t = 0, pal) {
    const c = pal || PAL;
    const shake = mood === 'scared' ? Math.sin(t * Math.PI * 8) * 3 : 0;
    const hop = mood === 'happy' ? Math.abs(Math.sin(t * Math.PI * 2)) * 14 : 0;
    const wing = mood === 'happy' ? -25 - Math.abs(Math.sin(t * Math.PI * 2)) * 25 : mood === 'scared' ? 18 : 0;
    let face;
    if (mood === 'happy') face = eyesHappy(80, 120, 112) + `<path d="M92 128 q8 10 16 0" fill="${c.beak}" ${S(4)}/>`;
    else if (mood === 'scared') face = eyesScared(80, 120, 112) + `<ellipse cx="100" cy="132" rx="7" ry="9" fill="${O}"/><path d="M146 80 q8 12 0 18 q-8 -6 0 -18z" fill="#8fd3ff" ${S(3)}/>`;
    else if (mood === 'hurt') face = eyesShut(80, 120, 112) + `<path d="M71 120 q-4 14 2 22 M129 120 q4 14 -2 22" stroke="#8fd3ff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M92 132 q8 -7 16 0" fill="none" ${S(4)}/>
        <g transform="translate(140 72)"><ellipse rx="14" ry="11" fill="#ff8f8f" ${S(3.5)}/><path d="M-5 -3 l10 6 M5 -3 l-10 6" ${S(3)}/></g>`;
    else face = (shut ? eyesShut(80, 120, 112) : eyesOpen(80, 120, 110)) + `<path d="M91 124 L109 124 L100 134 Z" fill="${c.beak}" ${S(4)}/>`;
    return wrap(`
      <ellipse cx="100" cy="190" rx="${48 - hop * 0.8}" ry="8" fill="rgba(40,20,30,.2)"/>
      <g transform="translate(${shake} ${-hop})">
        <g id="g-feet"><path d="M80 172 v12 m-8 0 h16 M120 172 v12 m-8 0 h16" fill="none" stroke="${c.feet}" stroke-width="7" stroke-linecap="round"/></g>
        <g id="g-body" data-pivot="100,180">
          <path d="M100 52 C150 52 168 96 166 128 C164 164 138 180 100 180 C62 180 36 164 34 128 C32 96 50 52 100 52 Z" fill="${c.body}" ${S()}/>
          <path d="M60 92 C66 74 80 64 96 62" fill="none" stroke="${c.bodyLt}" stroke-width="8" stroke-linecap="round"/>
          <path d="M70 168 C84 176 116 176 130 168" fill="none" stroke="${c.bodyDk}" stroke-width="6" stroke-linecap="round" opacity=".6"/>
        </g>
        <g id="g-arms" data-pivot="100,130">
          <g transform="rotate(${wing} 44 132)"><path d="M44 120 C24 124 22 146 38 152 C46 146 48 134 44 120 Z" fill="${c.bodyDk}" ${S(4.5)}/></g>
          <g transform="rotate(${-wing} 156 132)"><path d="M156 120 C176 124 178 146 162 152 C154 146 152 134 156 120 Z" fill="${c.bodyDk}" ${S(4.5)}/></g>
        </g>
        <!-- 頭頂半個蛋殼（唯一誇張的特徵） -->
        <g id="g-head" data-pivot="100,60">
          <path d="M58 66 C58 30 78 14 100 14 C122 14 142 30 142 66 L130 56 L118 68 L106 54 L94 68 L82 56 L70 68 Z" fill="${c.shell}" ${S()}/>
          <path d="M74 40 C80 30 88 25 96 24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
          <ellipse cx="122" cy="36" rx="6" ry="4" fill="${c.shellDk}"/>
        </g>
        ${face}
        ${mood === 'hurt' ? '' : cheeks(64, 136, 126, mood === 'scared' ? 0.8 : 1)}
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

  G.chars = { O, PALS, get PAL() { return PAL; }, setPal(k) { PAL = PALS[k] || PAL; }, chick, bee, hive };
})(typeof window !== 'undefined' ? window : globalThis);
