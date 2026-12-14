// 古宅三扇門：關卡資料。字母＝門後的東西：f 火、w 淹水鯊魚、m 醒著的怪物、p 大洞、g 寶藏、z 打呼的怪物（安全）、e 空走廊（安全）
// 門牌關（dark）：燈滅了看不到線索，只能看門牌推理；truth：one 只有一塊說真話、none 全都說謊、all 全都說真話
(function (root) {
  'use strict';
  const D = root.Doors = root.Doors || {};
  const K = { f: 'fire', w: 'water', m: 'monster', p: 'pit', g: 'gold', z: 'sleep', e: 'empty' };
  const clue = s => ({ doors: s.split('').map(c => ({ k: K[c] })) });
  // sign('one', 'f:is0', 'g:not0', ...)：門後＋門牌
  const sign = (truth, ...ds) => ({ dark: true, truth, doors: ds.map(x => { const [c, sg] = x.split(':'); const m = sg.match(/^(is|not|left|right)(\d)$/); return { k: K[c], sign: [m[1], +m[2]] }; }) });
  const L = (title, stages, extra) => ({ title, stages, ...(extra || {}) });

  D.LEVELS = [
    L('跟著金光走', [clue('fgf')]),
    L('滴水的門後面是什麼？', [clue('wwg')]),
    L('冒煙、滴水、金光', [clue('fgw')]),
    L('門後有東西在吼', [clue('mfg')]),
    L('沒有線索也是線索', [clue('few')]),
    L('牠在打呼', [clue('mzf')]),
    L('連過兩道門', [clue('wgf'), clue('mef')]),
    L('門縫吹出冷風', [clue('pgm'), clue('wpz')]),
    L('燈滅了：只有一塊門牌說真話', [sign('one', 'f:is0', 'g:not0', 'm:not1')]),
    L('限時 5 秒', [clue('wfg'), clue('zmp')], { time: 5 }),
    L('三道門', [clue('fzm'), clue('gwp'), clue('efw')]),
    L('燈滅了：門牌全都說謊', [sign('none', 'p:is0', 'w:is1', 'g:not2')]),
    L('四扇門', [clue('fmzw'), clue('pfgm')]),
    L('限時 4 秒', [clue('mgf'), clue('wpe'), clue('zmw')], { time: 4 }),
    L('左邊還是右邊？', [sign('one', 'g:left2', 'f:is2', 'w:not0')]),
    L('四扇門連三道', [clue('pzmf'), clue('wefp'), clue('gmwf')]),
    L('燈滅了：門牌全都說真話', [sign('all', 'f:right0', 'g:not3', 'm:left3', 'w:not2')]),
    L('限時 3 秒', [clue('fwg'), clue('zmp'), clue('efm'), clue('wgp')], { time: 3 }),
    L('四塊門牌只有一句真話', [sign('one', 'm:is1', 'f:not0', 'g:is3', 'p:right2')]),
    L('最後的古宅', [clue('mzfw'), sign('one', 'w:is0', 'e:not2', 'f:left1'), clue('pfe'), clue('gmpw')], { time: 9 }),
  ];
})(typeof window !== 'undefined' ? window : globalThis);
