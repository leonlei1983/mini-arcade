// 公路小隊：角色 SVG（照 spell-xmas 的可愛規則：粗描邊、平塗＋一筆高光＋腮紅、頭大身小、眼睛偏低、嘴小）
// 每個角色是 (pose) => SVG 字串，viewBox 0 0 200 200，腳底在 y≈186。
// 動作靠 pose 參數轉動零件（腿、手、身體），載入時烘成少數幾格。
(function (root) {
  'use strict';
  const R = root.Runner = root.Runner || {};

  const O = '#3a2c33';
  const S = (w = 5) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const wrap = (b, w = 200, h = 200, vb = '0 0 200 200') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${b}</svg>`;
  // 大魔王畫布比較大（槌子揮到右邊不會被切掉）；腳底在 (186+16)/218 的高度
  const BOSS_VB = '-60 -16 320 218';
  const eyes = (x1, x2, y, shut, rx = 7, ry = 9) => shut
    ? `<path d="M${x1 - 7} ${y} q7 6 14 0 M${x2 - 7} ${y} q7 6 14 0" fill="none" ${S(4)}/>`
    : `<ellipse cx="${x1}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/><ellipse cx="${x2}" cy="${y}" rx="${rx}" ry="${ry}" fill="${O}"/><circle cx="${x1 + 2}" cy="${y - 3}" r="2.6" fill="#fff"/><circle cx="${x2 + 2}" cy="${y - 3}" r="2.6" fill="#fff"/>`;
  const cheeks = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="10" ry="5.5" fill="#ff8fb1" opacity=".55"/><ellipse cx="${x2}" cy="${y}" rx="10" ry="5.5" fill="#ff8fb1" opacity=".55"/>`;
  const shadow = (rx = 46) => `<ellipse cx="100" cy="188" rx="${rx}" ry="9" fill="rgba(40,20,30,.22)"/>`;

  // 色盤（我方薄荷綠頭盔＋沙色制服；敵方梅子紫頭盔＋灰紫制服）
  const TEAM = {
    ally: { helm: '#4cc38a', helmHi: '#9cf0c4', helmDk: '#2f9a68', badge: '#ffd94a', cloth: '#f1cf8e', clothDk: '#d6a85e', skin: '#ffdcc0', boot: '#6b4a3a', gun: '#ff9b3d', gunDk: '#d9701c', pack: '#c98b5e' },
    enemy: { helm: '#a77be0', helmHi: '#d6bbff', helmDk: '#7650b8', badge: '#ff6b8b', cloth: '#8c84a8', clothDk: '#6c6488', skin: '#ffd2bd', boot: '#3f3550', gun: '#7d7395', gunDk: '#5d5475', pack: '#6c6488' },
  };

  // 腿：繞髖關節轉
  function legs(c, swing, spread = 0) {
    const leg = (hx, ang) => `<g transform="rotate(${ang} ${hx} 150)">
      <rect x="${hx - 11}" y="146" width="22" height="30" rx="10" fill="${c.clothDk}" ${S(4.5)}/>
      <ellipse cx="${hx + (hx < 100 ? -2 : 2)}" cy="178" rx="15" ry="9" fill="${c.boot}" ${S(4.5)}/></g>`;
    return leg(84 - spread, swing) + leg(116 + spread, -swing);
  }

  // ---------- 我方小兵：背面（遊戲中，鏡頭在小隊後上方） ----------
  // swing 腿擺角度、bob 身體上下、recoil 後座力 0..1
  function allyBack(p) {
    const c = TEAM.ally, sw = p.swing || 0, bob = p.bob || 0, rc = (p.recoil || 0) * 6, tilt = p.tilt || 0;
    return wrap(`${shadow()}
      <g transform="translate(0 ${-bob})">
        ${legs(c, sw)}
        <g transform="rotate(${tilt} 100 150)">
          <!-- 身體 -->
          <path d="M60 128 C60 112 76 104 100 104 C124 104 140 112 140 128 L140 150 C140 162 126 166 100 166 C74 166 60 162 60 150 Z" fill="${c.cloth}" ${S()}/>
          <!-- 手 -->
          <ellipse cx="56" cy="128" rx="12" ry="15" fill="${c.cloth}" ${S(4.5)}/>
          <!-- 背包 -->
          <rect x="72" y="114" width="56" height="44" rx="14" fill="${c.pack}" ${S(4.5)}/>
          <path d="M74 130 H126" ${S(4)}/>
          <rect x="92" y="136" width="16" height="12" rx="4" fill="${c.badge}" ${S(3.5)}/>
          <!-- 頭（背面只看到頭盔和一點後頸） -->
          <ellipse cx="100" cy="98" rx="40" ry="14" fill="${c.skin}" ${S(4.5)}/>
          <path d="M46 84 C46 40 70 22 100 22 C130 22 154 40 154 84 C154 96 140 102 100 102 C60 102 46 96 46 84 Z" fill="${c.helm}" ${S()}/>
          <path d="M66 52 C74 38 88 32 102 31" fill="none" stroke="${c.helmHi}" stroke-width="8" stroke-linecap="round"/>
          <path d="M48 86 C60 94 140 94 152 86" fill="none" stroke="${c.helmDk}" stroke-width="7" stroke-linecap="round"/>
          <!-- 槍：右手往前伸（畫面上往上），露在頭盔右側 -->
          <g transform="translate(0 ${rc})">
            <rect x="150" y="56" width="20" height="70" rx="8" fill="${c.gun}" ${S(4.5)}/>
            <rect x="147" y="48" width="26" height="18" rx="6" fill="${c.gunDk}" ${S(4.5)}/>
            <ellipse cx="160" cy="122" rx="13" ry="14" fill="${c.skin}" ${S(4.5)}/>
          </g>
        </g>
      </g>`);
  }

  // ---------- 我方小兵：正面（標題、撿到隊員、結算） ----------
  function allyFront(p) {
    const c = TEAM.ally, shut = p.shut, bob = p.bob || 0, sw = p.swing || 0;
    return wrap(`${shadow()}
      <g transform="translate(0 ${-bob})">
        ${legs(c, sw)}
        <path d="M62 130 C62 114 78 106 100 106 C122 106 138 114 138 130 L138 150 C138 162 124 166 100 166 C76 166 62 162 62 150 Z" fill="${c.cloth}" ${S()}/>
        <path d="M64 150 H136" stroke="${c.pack}" stroke-width="9"/><path d="M64 150 H136" fill="none" ${S(3)} opacity=".0"/>
        <rect x="92" y="144" width="16" height="12" rx="3" fill="${c.badge}" ${S(3.5)}/>
        <!-- 抱在胸前的槍 -->
        <g transform="rotate(-14 100 132)">
          <rect x="58" y="122" width="82" height="20" rx="9" fill="${c.gun}" ${S(4.5)}/>
          <rect x="132" y="118" width="20" height="28" rx="7" fill="${c.gunDk}" ${S(4.5)}/>
        </g>
        <ellipse cx="60" cy="132" rx="12" ry="14" fill="${c.skin}" ${S(4.5)}/>
        <ellipse cx="140" cy="126" rx="12" ry="14" fill="${c.skin}" ${S(4.5)}/>
        <!-- 頭 -->
        <circle cx="100" cy="76" r="50" fill="${c.skin}" ${S()}/>
        <path d="M46 72 C46 30 70 16 100 16 C130 16 154 30 154 72 C140 62 122 58 100 58 C78 58 60 62 46 72 Z" fill="${c.helm}" ${S()}/>
        <path d="M66 40 C74 28 88 24 100 23" fill="none" stroke="${c.helmHi}" stroke-width="8" stroke-linecap="round"/>
        <path d="M94 30 l6 -12 6 12 13 1 -10 8 4 12 -13 -7 -13 7 4 -12 -10 -8z" fill="${c.badge}" ${S(3.5)} transform="translate(0 10) scale(1) "/>
        ${eyes(80, 120, 88, shut)}
        ${cheeks(66, 134, 104)}
        <path d="M93 104 q7 7 14 0" fill="none" ${S(4)}/>
      </g>`);
  }

  // ---------- 敵方小兵：正面（朝玩家衝過來） ----------
  function enemyFront(p) {
    const c = TEAM.enemy, bob = p.bob || 0, sw = p.swing || 0, arm = p.arm || 0;
    return wrap(`${shadow()}
      <g transform="translate(0 ${-bob})">
        ${legs(c, sw)}
        <path d="M62 130 C62 114 78 106 100 106 C122 106 138 114 138 130 L138 150 C138 162 124 166 100 166 C76 166 62 162 62 150 Z" fill="${c.cloth}" ${S()}/>
        <path d="M66 150 H134" stroke="${c.clothDk}" stroke-width="8"/>
        <circle cx="100" cy="132" r="6" fill="${c.badge}" ${S(3.5)}/>
        <!-- 揮手衝刺 -->
        <g transform="rotate(${-20 - arm} 64 124)"><ellipse cx="54" cy="112" rx="12" ry="16" fill="${c.skin}" ${S(4.5)}/></g>
        <g transform="rotate(${20 + arm} 136 124)"><ellipse cx="146" cy="112" rx="12" ry="16" fill="${c.skin}" ${S(4.5)}/></g>
        <!-- 頭 -->
        <circle cx="100" cy="78" r="48" fill="${c.skin}" ${S()}/>
        <path d="M48 74 C48 32 72 20 100 20 C128 20 152 32 152 74 C138 64 120 60 100 60 C80 60 62 64 48 74 Z" fill="${c.helm}" ${S()}/>
        <circle cx="100" cy="16" r="9" fill="${c.helmDk}" ${S(4.5)}/>
        <path d="M68 42 C76 32 88 28 98 27" fill="none" stroke="${c.helmHi}" stroke-width="8" stroke-linecap="round"/>
        <!-- 兇：皺眉＋鼓臉頰，不畫牙齒 -->
        <path d="M72 76 L90 84 M128 76 L110 84" ${S(6)}/>
        ${eyes(82, 118, 94, false, 6.5, 7.5)}
        <ellipse cx="64" cy="106" rx="11" ry="8" fill="#ff8fb1" opacity=".6"/><ellipse cx="136" cy="106" rx="11" ry="8" fill="#ff8fb1" opacity=".6"/>
        <path d="M92 112 q8 -7 16 0" fill="none" ${S(4)}/>
      </g>`);
  }

  // ---------- 大魔王：紫色將軍（棒棒糖大槌） ----------
  // p.t 0..1；p.mode 'idle' | 'slam'
  function bossFront(p) {
    const c = TEAM.enemy;
    const t = p.t || 0, ph = t * Math.PI * 2;
    let sx = 1 + Math.sin(ph) * 0.025, sy = 1 - Math.sin(ph) * 0.025, arm = 18 + Math.sin(ph) * 5, shout = false;
    if (p.mode === 'slam') {
      if (t < 0.6) { const k = t / 0.6; arm = 18 - k * 14; sy = 1 + k * 0.06; sx = 1 - k * 0.04; }
      else { const k = (t - 0.6) / 0.4; arm = 4 + Math.min(1, k * 2.4) * 108; sy = 1 - Math.sin(k * Math.PI) * 0.12; sx = 1 + Math.sin(k * Math.PI) * 0.1; shout = true; }
    }
    return wrap(`${shadow(70)}
      <g transform="translate(100 186) scale(${sx} ${sy}) translate(-100 -186)">
        ${legs({ clothDk: '#4f4670', boot: c.boot }, 0, 8)}
        <!-- 身體＋披風 -->
        <path d="M34 186 C30 150 44 118 64 112 L136 112 C156 118 170 150 166 186 Z" fill="#e2445f" ${S()}/>
        <path d="M54 132 C54 114 74 104 100 104 C126 104 146 114 146 132 L146 156 C146 170 128 174 100 174 C72 174 54 170 54 156 Z" fill="${c.cloth}" ${S()}/>
        <path d="M100 108 V172" ${S(3.5)}/>
        <circle cx="86" cy="140" r="7" fill="${c.badge}" ${S(3.5)}/><path d="M80 126 h12 l-6 8z" fill="#5ad1ff" ${S(3)}/>
        <!-- 肩章 -->
        <ellipse cx="56" cy="114" rx="18" ry="9" fill="#ffd94a" ${S(4)}/><ellipse cx="144" cy="114" rx="18" ry="9" fill="#ffd94a" ${S(4)}/>
        <ellipse cx="42" cy="136" rx="13" ry="16" fill="${c.skin}" ${S(4.5)}/>
        <!-- 頭 -->
        <circle cx="100" cy="70" r="46" fill="${c.skin}" ${S()}/>
        <!-- 將軍帽 -->
        <path d="M50 54 C46 22 70 6 100 6 C130 6 154 22 150 54 Z" fill="${c.helm}" ${S()}/>
        <path d="M44 56 C64 46 136 46 156 56 C150 66 50 66 44 56 Z" fill="${O}"/>
        <path d="M84 16 l16 -6 16 6 -4 16 h-24z" fill="#ffd94a" ${S(3.5)}/><circle cx="100" cy="22" r="4" fill="#ff6b8b"/>
        <path d="M66 30 C72 22 82 18 92 17" fill="none" stroke="${c.helmHi}" stroke-width="7" stroke-linecap="round"/>
        <!-- 臉 -->
        <path d="M70 66 L90 74 M130 66 L110 74" ${S(6)}/>
        ${eyes(82, 118, 84, false, 6.5, 7.5)}
        <ellipse cx="64" cy="96" rx="11" ry="7" fill="#ff8fb1" opacity=".6"/><ellipse cx="136" cy="96" rx="11" ry="7" fill="#ff8fb1" opacity=".6"/>
        <!-- 捲捲鬍子 -->
        <path d="M100 100 C92 94 78 96 76 104 C82 102 88 104 92 106 C96 106 98 104 100 102 C102 104 104 106 108 106 C112 104 118 102 124 104 C122 96 108 94 100 100 Z" fill="#6b4a3a" ${S(3.5)}/>
        ${shout ? `<ellipse cx="100" cy="114" rx="7" ry="6" fill="${O}"/>` : `<path d="M94 114 q6 -4 12 0" fill="none" ${S(3.5)}/>`}
      </g>
      <!-- 棒棒糖大槌（右手，往右邊砸，不會擋到臉） -->
      <g transform="rotate(${arm} 164 140)">
        <rect x="158" y="84" width="12" height="62" rx="5" fill="#f3e3c3" ${S(4)}/>
        <circle cx="164" cy="70" r="26" fill="#ff6b8b" ${S()}/>
        <path d="M164 70 m-16 0 a16 16 0 1 1 32 0 a11 11 0 1 1 -22 0 a6 6 0 1 1 12 0" stroke="#fff3f6" stroke-width="5" fill="none" stroke-linecap="round"/>
        <ellipse cx="164" cy="140" rx="13" ry="15" fill="${c.skin}" ${S(4.5)}/>
      </g>`, 320, 218, BOSS_VB);
  }

  // 動作表：每種角色要烘哪幾格
  const run = (n) => Array.from({ length: n }, (_, i) => {
    const ph = i / n * Math.PI * 2;
    return { swing: Math.sin(ph) * 22, bob: Math.abs(Math.cos(ph)) * 6, tilt: Math.sin(ph) * 3, arm: Math.sin(ph) * 18 };
  });

  R.chars = {
    O, TEAM, BOSS_FOOT: (186 + 16) / 218, allyBack, allyFront, enemyFront, bossFront,
    poses: {
      allyRun: run(4),                                             // 跑步 4 格
      allyShoot: run(4).map(p => Object.assign({}, p, { recoil: 1 })),  // 開槍（後座力）4 格
      allyIdle: [{ bob: 0 }, { bob: 2 }, { bob: 3 }, { bob: 2 }, { bob: 0, shut: true }],
      enemyRun: run(4),
      bossIdle: Array.from({ length: 6 }, (_, i) => ({ t: i / 6, mode: 'idle' })),
      bossSlam: Array.from({ length: 10 }, (_, i) => ({ t: i / 10, mode: 'slam' })),
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
