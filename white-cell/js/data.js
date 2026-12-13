// 白血球出動：遊戲資料（武器、被動、進化、敵人、出怪時間表、夥伴）。調數值只改這個檔。
// 設計見 docs/white-cell.md
(function (root) {
  'use strict';
  const C = root.Cell = root.Cell || {};

  // 武器：每級一組數值（索引 0＝Lv1 … 4＝Lv5），evo＝進化後
  const WEAPONS = {
    // 近身大範圍橫掃（使用者：「像玩PS三國無雙的爽度」）
    sweep: { name: '偽足橫掃', icon: 'icon_sweep', desc: '朝前方揮出大弧形斬擊，掃飛一整片',
      lv: [
        { cd: 1.1, r: 120, arc: 2.0, dmg: 16, back: false }, { cd: 1.0, r: 135, arc: 2.2, dmg: 20, back: false }, { cd: 0.95, r: 145, arc: 2.4, dmg: 24, back: true },
        { cd: 0.85, r: 160, arc: 2.6, dmg: 28, back: true }, { cd: 0.75, r: 175, arc: 2.8, dmg: 34, back: true }],
      evo: { name: '旋風掃', cd: 0.12, r: 190, arc: 1.4, dmg: 26, spin: true }, pair: 'area' },
    antibody: { name: '抗體鏢', icon: 'icon_antibody', desc: '自動射向最近的細菌',
      lv: [
        { cd: 0.50, n: 2, pierce: 1, dmg: 10 }, { cd: 0.45, n: 2, pierce: 2, dmg: 12 }, { cd: 0.42, n: 3, pierce: 2, dmg: 14 },
        { cd: 0.38, n: 3, pierce: 3, dmg: 16 }, { cd: 0.34, n: 4, pierce: 3, dmg: 18 }],
      evo: { name: '抗體風暴', cd: 0.4, ring: 14, pierce: 5, dmg: 26 }, pair: 'dmg' },
    bubble: { name: '酵素泡泡', icon: 'icon_bubble', desc: '泡泡繞著身體轉，碰到就傷害',
      lv: [
        { n: 2, r: 70, dmg: 7 }, { n: 2, r: 80, dmg: 9 }, { n: 3, r: 85, dmg: 10 }, { n: 4, r: 95, dmg: 12 }, { n: 5, r: 105, dmg: 14 }],
      evo: { name: '酵素漩渦', n: 4, r: 125, dmg: 18, big: true }, pair: 'cd' },
    fever: { name: '發燒波', icon: 'icon_fever', desc: '定時往四周擴散一圈熱浪',
      lv: [
        { cd: 2.6, r: 110, dmg: 12 }, { cd: 2.3, r: 130, dmg: 15 }, { cd: 2.0, r: 150, dmg: 18 }, { cd: 1.8, r: 170, dmg: 22 }, { cd: 1.5, r: 190, dmg: 26 }],
      evo: { name: '高燒爆發', cd: 0.9, r: 230, dmg: 30 }, pair: 'hp' },
    syringe: { name: '疫苗針', icon: 'icon_syringe', desc: '朝前進方向扇形射出，穿透整排',
      lv: [
        { cd: 1.5, n: 2, pierce: 4, dmg: 16 }, { cd: 1.4, n: 3, pierce: 5, dmg: 18 }, { cd: 1.3, n: 3, pierce: 6, dmg: 20 },
        { cd: 1.2, n: 4, pierce: 7, dmg: 22 }, { cd: 1.0, n: 5, pierce: 8, dmg: 26 }],
      evo: { name: '疫苗連射', cd: 0.2, n: 3, pierce: 999, dmg: 26 }, pair: 'speed' },
    macro: { name: '巨噬細胞', icon: 'icon_macro', desc: '小幫手衝去吞細菌',
      lv: [{ n: 1, dmg: 14 }, { n: 2, dmg: 16 }, { n: 2, dmg: 20 }, { n: 3, dmg: 22 }, { n: 4, dmg: 26 }],
      evo: { name: '巨噬兵團', n: 8, dmg: 28, heal: 1 }, pair: 'magnet' },
    zap: { name: '干擾素雷擊', icon: 'icon_zap', desc: '閃電劈周圍細菌，會連鎖跳',
      lv: [
        { cd: 1.7, n: 1, chain: 0, dmg: 24 }, { cd: 1.5, n: 1, chain: 1, dmg: 28 }, { cd: 1.3, n: 2, chain: 1, dmg: 30 },
        { cd: 1.1, n: 2, chain: 2, dmg: 34 }, { cd: 0.9, n: 3, chain: 3, dmg: 40 }],
      evo: { name: '雷暴', cd: 0.45, n: 3, chain: 6, dmg: 40 }, pair: 'cd' },
  };

  // 被動：每級加成
  const PASSIVES = {
    dmg: { name: '攻擊力', icon: 'icon_dmg', desc: '所有傷害 +10%' },
    area: { name: '範圍', icon: 'icon_area', desc: '攻擊範圍 +10%' },
    cd: { name: '冷卻', icon: 'icon_cd', desc: '攻擊間隔 -6%' },
    speed: { name: '移動速度', icon: 'icon_speed', desc: '移動速度 +8%' },
    hp: { name: '最大血量', icon: 'icon_hp', desc: '最大血量 +20，並回血' },
    magnet: { name: '吸取範圍', icon: 'icon_magnet', desc: '吸能量的範圍 +25%' },
  };

  // 小白的三個階段（看等級）
  const STAGES = [
    { lv: 1, name: '小白', sprite: 'hero', r: 20 },
    { lv: 10, name: '戰鬥小白', sprite: 'hero2', r: 23, bonus: '血量＋30、移動速度＋10%' },
    { lv: 20, name: '超級小白', sprite: 'hero3', r: 26, bonus: '全部傷害＋20%、吸取範圍＋30%' },
  ];

  // 敵人。tier：minion 小兵／elite 精英／mini 小王／mid 中王／boss 大王
  const ENEMIES = {
    cocci: { name: '球菌', sprite: 'germ_cocci', hp: 8, spd: 72, r: 13, dmg: 6, xp: 1, tier: 'minion' },
    bacillus: { name: '桿菌', sprite: 'germ_bacillus', hp: 22, spd: 62, r: 16, dmg: 8, xp: 2, tier: 'minion' },
    virus: { name: '病毒', sprite: 'germ_virus', hp: 34, spd: 56, r: 16, dmg: 10, xp: 3, tier: 'minion', dash: true },
    moldling: { name: '小黴菌', sprite: 'germ_mold', hp: 60, spd: 64, r: 20, dmg: 8, xp: 4, tier: 'minion', scale: 0.45 },
    mold: { name: '黴菌團長', sprite: 'germ_mold', hp: 450, spd: 42, r: 40, dmg: 15, xp: 30, coins: 10, tier: 'mini', chest: true, split: 3 },
    captain: { name: '細菌隊長', sprite: 'boss_captain', hp: 1600, spd: 52, r: 52, dmg: 20, xp: 60, coins: 30, tier: 'mid', chest: true, dash: true, summon: 6 },
    king: { name: '病毒王', sprite: 'boss_virus', hp: 4000, spd: 46, r: 68, dmg: 24, xp: 0, coins: 50, tier: 'boss', spikes: 3, summon: 5 },
  };
  const ELITE = { hp: 10, scale: 1.5, xp: 12, coins: 3 };   // 精英＝小兵 ×

  // 出怪：在場目標數量隨時間增加；各種小兵出現的時間；王的時間表
  const WAVES = {
    alive: t => Math.min(420, 22 + t * 1.25),
    hpMul: t => 1 + t / 280,
    mix: t => t < 35 ? { cocci: 1 } : t < 90 ? { cocci: 0.7, bacillus: 0.3 } : t < 200 ? { cocci: 0.5, bacillus: 0.3, virus: 0.2 } : { cocci: 0.4, bacillus: 0.3, virus: 0.3 },
    eliteEvery: 14, eliteFrom: 55,
    bosses: [
      { t: 90, id: 'mold', warn: '⚠ 小王來了：黴菌團長' },
      { t: 180, id: 'captain', warn: '⚠ 中王來了：細菌隊長' },
      { t: 240, id: 'mold', warn: '⚠ 小王來了：黴菌團長' },
      { t: 300, id: 'king', warn: '⚠ 大王來了：病毒王！' },
    ],
  };

  // 夥伴（常駐，開局前選）
  const PALS = {
    rbc: { name: '紅血球小紅', sprite: 'pal_rbc', desc: '每 8 秒送氧氣：加速 3 秒＋回 6 點血', unlock: null },
    platelet: { name: '血小板小板', sprite: 'pal_platelet', desc: '快沒血時築一道護盾（每 30 秒一次）', unlock: 'mini' },
    bcell: { name: 'B 細胞小貝', sprite: 'pal_bcell', desc: '自動射抗體，跟著小白一起變強', unlock: 'mid' },
    tcell: { name: '殺手 T 細胞小 T', sprite: 'pal_tcell', desc: '專打精英和王，傷害很高', unlock: 'boss' },
  };

  C.DATA = { WEAPONS, PASSIVES, STAGES, ENEMIES, ELITE, WAVES, PALS, MAX_WEAPONS: 6, MAX_PASSIVES: 6 };
})(typeof window !== 'undefined' ? window : globalThis);
