// 拔插銷救援：20 關手做關卡（純資料；球數用腔體區域自動鋪）
// 座標：世界 360×640，上面 ~70 留給 HUD。牆是粗線段（w=12）、插銷是膠囊（w=12）往 dir 滑出。
// 工具：col() 把「一疊架子」展開成牆＋插銷＋腔體；右側一疊（x0..348）插銷往右抽，左側一疊（12..x1）往左抽。
(function (root) {
  'use strict';
  const P = root.Pin = root.Pin || {};
  const FRAME = [[6, 72, 6, 636], [354, 72, 354, 636], [0, 630, 360, 630]];
  const SLOPE = [[354, 556, 70, 624]];                     // 斜坡地板：金幣滾向左下角的冒險家
  const BOWL = [[6, 548, 112, 624]], POCKET = [[354, 552, 224, 620]];   // 碗形地板＋右邊怪物的斜坡口袋
  const DOORWALL = [[204, 300, 204, 556], [210, 74, 210, 296]];          // 口袋左牆（下面接門 D）
  const pin = (id, ax, ay, bx, by, dir) => ({ id, ax, ay, bx, by, dir });
  const ch = (kind, count, x0, y0, x1, y1) => ({ kind, count, x0, y0, x1, y1 });

  // items: [id, kind, count, opts?]，由上往下疊；每格高度依球數算出剛好放得下
  function col(side, edge, topY, items, gap) {
    const out = { walls: [], pins: [], chambers: [] };
    const right = side === 'R';
    let y = topY, last = topY;
    for (const it of items) {
      const [id, kind, count, o] = it, op = o || {};
      if (op.gapBefore !== undefined) y += op.gapBefore;
      const x0 = right ? edge : 12, x1 = right ? 348 : edge;
      let h = 16; while (P.slots({ x0, y0: 0, x1, y1: h }).length < count) h += 2;
      const y0 = y, y1 = y + h;
      out.chambers.push(ch(kind, count, x0, y0, x1, y1));
      if (id) out.pins.push(right ? pin(id, edge - 6, y1 + 6, 362, y1 + 6, [1, 0]) : pin(id, -2, y1 + 6, edge + 6, y1 + 6, [-1, 0]));
      last = y1 + 6; y = y1 + (gap || 28);
    }
    out.walls.push(right ? [edge - 6, topY - 6, edge - 6, last] : [edge + 6, topY - 6, edge + 6, last]);
    return out;
  }
  const merge = (...parts) => ({ walls: [].concat(...parts.map(p => p.walls)), pins: [].concat(...parts.map(p => p.pins)), chambers: [].concat(...parts.map(p => p.chambers)) });
  // 斜坡款：右邊一疊、（可選）左邊一疊
  const slope = (title, need, par, R, L, extra) => {
    const parts = [col('R', 100, 80, R)]; if (L) parts.push(col('L', 88, L.top || 80, L.items));
    const m = merge(...parts);
    return { title, walls: [...FRAME, ...SLOPE, ...m.walls, ...((extra && extra.walls) || [])], pins: m.pins, chambers: m.chambers, hero: { x: 42, y: 610 }, monsters: [], need, par };
  };
  // 怪物款：右邊口袋有怪物、門 D；右疊在口袋上方，左疊（可選）在碗上方
  const monster = (title, need, par, R, L, opt) => {
    opt = opt || {};
    const parts = [col('R', 216, 80, R)]; if (L) parts.push(col('L', L.edge || 120, L.top || 80, L.items));
    const m = merge(...parts);
    return { title, walls: [...FRAME, ...BOWL, ...POCKET, ...DOORWALL, ...m.walls], pins: [...m.pins, pin('D', 204, 560, 204, 624, [0, 1])], chambers: m.chambers,
      hero: { x: 150, y: 610 }, monsters: [{ x: 236, y: 598 }], need, par };
  };

  // need 小於 1 代表「金幣總數的比例」
  const G = (id, n) => [id, 'gold', n || 40], W = (id, n) => [id, 'water', n || 36], L = (id, n) => [id, 'lava', n || 16], S = (id, n) => [id, 'stone', n || 16];
  const Z = { items: [G('Z', 36)] }, Zm = { items: [G('Z', 24)] };
  P.LEVELS = [
    slope('第一桶金', 40, 1, [['A', 'gold', 60]]),
    slope('怕火的金幣', 44, 1, [L('B', 24), ['A', 'gold', 60, { gapBefore: 30 }]]),
    slope('岩漿與水', 40, 3, [['A', 'gold', 56], W('W', 40), L('B')]),
    monster('怪物怕火', 20, 4, [['G', 'gold', 32], ['W', 'water', 24], ['L', 'lava', 9]]),
    slope('雙層寶藏', 0.6, 2, [L('A'), G('B'), G('C')]),
    slope('左右開弓', 0.6, 2, [L('A'), G('B')], Z),
    slope('水在最下面', 0.6, 2, [L('A'), G('B'), W('C')]),
    slope('兩團岩漿', 0.6, 2, [L('A'), L('B'), G('C')], Z),
    slope('夾心金幣', 0.6, 2, [G('A'), L('B'), G('C')], Z),
    slope('石頭擋路', 0.6, 2, [S('A'), L('B'), G('C')], Z),
    slope('先倒水', 0.6, 2, [W('A'), L('B'), G('C')], Z),
    slope('岩漿夾水', 0.6, 4, [G('A'), W('B'), L('C'), W('D')]),
    slope('層層加碼', 0.6, 4, [G('A'), G('B'), W('C'), L('D')]),
    slope('水量加倍', 0.6, 4, [G('A'), W('B'), W('C'), L('D')]),
    slope('上下都是寶', 0.6, 4, [G('A'), W('B'), L('C'), G('D')]),
    monster('守門的怪', 0.6, 5, [G('A', 24), W('B', 24), L('C', 9)], Zm),
    monster('兩處岩漿', 0.6, 4, [G('A', 32), W('B', 24), L('C', 9)], { items: [G('Z', 20), L('Y', 9)], edge: 120 }),
    slope('三層關卡', 0.6, 5, [G('A'), W('B'), G('C'), L('D')], Z),
    slope('岩漿雙響炮', 0.6, 5, [G('A'), W('B'), L('C'), W('D')], Z),
    slope('最後的考驗', 0.6, 5, [G('A'), W('B'), W('C'), L('D')], Z),
  ];
  for (const d of P.LEVELS) {
    d.goldTotal = d.chambers.filter(c => c.kind === 'gold').reduce((a, c) => a + c.count, 0);
    if (d.need < 1) d.need = Math.floor(d.goldTotal * d.need);
  }
  P.col = col; P.slope = slope; P.monster = monster;
})(typeof window !== 'undefined' ? window : globalThis);
