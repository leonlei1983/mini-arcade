// 一夫當關：三個陣營的設定表（模型名、配色、打光、文字）。加一個陣營＝加一列，不改規則與畫面程式
(function (root) {
  'use strict';
  const P = root.Pass = root.Pass || {};
  P.THEMES = {
    han: {
      name: '漢軍弩兵', foeName: '復活的陶俑軍', bossName: '陶土大將', intro: '地宮塌了，陶俑全醒了。\n隘口只剩你一個弩兵。',
      unit: 'han', foe: 'clay', low: [['#a07353', '#86603f', '#a87a58', '#5a6b5c', '#4fe3d2'], 'spear'], boss: 'bossClay', machine: 'ballista', flag: '守', flagBg: '#a11d18', flagFg: '#f1d28a', win: '隘口守住了！', lose: '隘口失守', cage: '囚車', gate: '關門',
      sky: '#c98a58', fog: '#a8745a', far: 86, sun: '#ffd2a0', sunI: 2.7, amb: '#8a93b8', ambG: '#5a3b2a', ambI: 1.25, rim: '#ff9a55', ground: '#8f7257', ground2: '#5f4836', rock: ['#8a5e44', '#6b4735', '#a97a58'], glow: '#4fe3d2',
      shot: '#ff7a1c', shotLen: 1.5, debris: ['#a87a58', '#86603f', '#c39a75'], door: '#8c2a20', door2: '#c79a45', post: '#5a4636', wood: '#6d4526', torch: '#ff8a2e', snd: 'bow',
    },
    rome: {
      name: '羅馬軍團', foeName: '魔界大軍', bossName: '熔岩魔王', intro: '地面裂開，魔界的門開了。\n最後一個軍團兵舉起標槍。',
      unit: 'rome', foe: 'demon', low: [['#5b5568', '#35303e', '#5b5568', '#cbbd9c', '#ff8a2e'], 'horn'], boss: 'bossDemon', machine: 'ballista', flag: 'VII', flagBg: '#8d1713', flagFg: '#f0cf7a', win: '魔門封住了！', lose: '防線潰散', cage: '囚籠', gate: '城門',
      sky: '#7a4038', fog: '#6e3a36', far: 84, sun: '#ffe2c4', sunI: 3.1, amb: '#a9a4cc', ambG: '#7a3a22', ambI: 1.75, rim: '#ff7a34', ground: '#75676a', ground2: '#42373d', rock: ['#5a4c56', '#3e343e', '#7d6a70'], glow: '#ff6a24',
      shot: '#ff9420', shotLen: 2.1, debris: ['#625c70', '#ff6a24', '#2a2632'], door: '#5b3c26', door2: '#8c8f96', post: '#6d6468', wood: '#4e3524', torch: '#ff6a20', lava: true, snd: 'spear',
    },
    army: {
      name: '現代步兵', foeName: '失控機兵', bossName: '重裝機甲', intro: '工廠的機兵全部失控。\n無線電裡只剩你的聲音。',
      unit: 'army', foe: 'robot', low: [['#747d8b', '#5c6572', '#7b8492', '#323842', '#ff3a2c'], 'gun'], boss: 'bossMech', machine: 'turret', flag: '07', flagBg: '#3f4a33', flagFg: '#d8d2b0', win: '陣地守住了！', lose: '陣地失守', cage: '囚籠', gate: '防爆門',
      sky: '#8fa6bd', fog: '#8ea3b8', far: 84, sun: '#fff0d8', sunI: 2.5, amb: '#a9bfda', ambG: '#55606c', ambI: 1.4, rim: '#bfe0ff', ground: '#c3ccd6', ground2: '#8793a1', rock: ['#7f8b99', '#626d7b', '#d9e2ec'], glow: '#ff3a2c',
      shot: '#ffb010', shotLen: 1.7, debris: ['#7b8492', '#323842', '#c8a22c'], door: '#59636f', door2: '#c9a227', post: '#6a737f', wood: '#4d565f', torch: '#ffd9a0', snow: true, snd: 'gun',
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
