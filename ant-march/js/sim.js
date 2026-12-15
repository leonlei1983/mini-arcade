// 螞蟻大遠征：純邏輯（node 可測）。螞蟻隊伍自動往前走，玩家左右拖；
// 成對的算數門（+ − × ÷）從中間的果醬罐分成左右兩邊，隊伍中心在哪邊就穿過哪邊的門；
// 紅螞蟻群：撞上就停下來打，雙方一隻換一隻；也可以繞開（隊伍越大越難繞）；
// 籬笆：一段路中間有籬笆，進去選了哪邊就只能走那邊；終點：紅螞蟻大軍守著蛋糕，打贏就搶回蛋糕。
// 沒有亂數：同樣的操作結果一定一樣。
(function (root) {
  'use strict';
  const A = root.Ant = root.Ant || {};
  A.W = 360; A.H = 640;
  A.TL = 30; A.TR = 330; A.MID = 180;   // 路的左右邊、中線
  A.SPEED = 150;        // 往前走（px/s）（使用者 12-15：230 太快，放慢）
  A.SIDE = 400;         // 左右移動最快（px/s）
  A.DT = 1 / 60;
  A.CLOSE = 0.4;        // 交戰前兩邊靠過來的時間（秒）
  A.GAP = 60;           // 隔多遠就停下來準備交戰（之後敵方往我方靠過來）
  A.MAXN = 9999;

  // 隊伍半徑：人越多越大（最多 74）
  A.radius = n => 10 + 3.2 * Math.sqrt(Math.min(Math.max(n, 0), 400));
  A.redRadius = n => 8 + 3 * Math.sqrt(Math.min(Math.max(n, 0), 400));
  // 一個門的算式
  A.apply = function (n, op) {
    const k = +op.slice(1);
    switch (op[0]) {
      case '+': return Math.min(A.MAXN, n + k);
      case '-': return n - k;
      case 'x': return Math.min(A.MAXN, n * k);
      case '/': return Math.max(1, Math.floor(n / k));
    }
    throw new Error('未知的門：' + op);
  };
  A.good = op => op[0] === '+' || op[0] === 'x';
  A.label = op => ({ '+': '+', '-': '−', x: '×', '/': '÷' }[op[0]]) + op.slice(1);

  // ---------- 建立關卡 ----------
  // def.items：{t:'g', y, L, R} 一對門；{t:'r', y, x, n} 紅螞蟻群；{t:'f', y0, y1} 中間的籬笆
  // def.start 起始隻數；def.boss 終點大軍；def.len 大軍在哪（蛋糕在 len + 160）
  A.createLevel = function (def) {
    // 擺在路中間（x＝中線）的紅螞蟻排成一整排擋住整條路，繞不過去，只能打
    const items = def.items.map((it, i) => ({ ...it, i, done: false, n0: it.n, wide: it.t === 'r' && it.x === A.MID }));
    return {
      def, items, y: 0, x: A.MID, tx: A.MID, n: def.start, peak: def.start,
      fight: null, boss: { y: def.len, n: def.boss, n0: def.boss }, cakeY: def.len + 170,
      lane: 0, phase: 'run', result: null, t: 0, events: [], gates: 0, fights: 0,
    };
  };
  A.setTarget = (s, x) => { s.tx = x; };

  function laneClamp(s, x) {
    const r = Math.min(A.radius(s.n), 60);
    let lo = A.TL + r * 0.6, hi = A.TR - r * 0.6;
    const f = s.items.find(it => it.t === 'f' && s.y >= it.y0 - 10 && s.y <= it.y1);
    if (f) {
      if (!s.lane) s.lane = s.x < A.MID ? -1 : 1;
      if (s.lane < 0) hi = Math.min(hi, A.MID - 14 - r * 0.45); else lo = Math.max(lo, A.MID + 14 + r * 0.45);
    } else s.lane = 0;
    return Math.max(lo, Math.min(hi, x));
  }

  A.step = function (s, dt) {
    if (s.result) return;
    s.t += dt;
    // 左右移動（有最快速度；籬笆裡只能在自己那邊）
    const want = laneClamp(s, s.tx), d = want - s.x, mv = A.SIDE * dt;
    s.x = laneClamp(s, Math.abs(d) <= mv ? want : s.x + Math.sign(d) * mv);
    // 打架中：雙方一隻換一隻，打完才繼續走
    if (s.fight) {
      const f = s.fight, foe = f.boss ? s.boss : f.red;
      // 交戰要看得到兩邊慢慢消磨：小群約 1 秒、大群最多 2.5 秒；終點大軍 2.5～5 秒（使用者 12-15）
      if (!f.rate) { const m = Math.min(s.n, foe.n0); f.rate = m / (f.boss ? Math.min(5, 2.5 + m / 400) : Math.min(2.5, Math.max(1, 0.8 + m / 60))); f.t = 0; }
      f.t += dt;
      if (f.t < A.CLOSE) return;   // 先花一點時間兩邊靠過來，碰到了才開始互相消磨
      const rate = f.rate;
      f.acc += rate * dt;
      const k = Math.min(Math.floor(f.acc), s.n, foe.n);
      if (k > 0) { f.acc -= k; s.n -= k; foe.n -= k; }
      if (foe.n <= 0) { s.fight = null; foe.done = true; s.events.push({ type: 'won', boss: !!f.boss, left: s.n }); if (f.boss) s.phase = 'cake'; }
      if (s.n <= 0) { s.n = 0; s.result = 'lose'; s.events.push({ type: 'lose', why: f.boss ? 'boss' : 'red' }); }
      return;
    }
    const y0 = s.y; s.y += A.SPEED * dt;
    const R = A.radius(s.n);
    for (const it of s.items) {
      if (it.done) continue;
      if (it.t === 'f') { if (s.y >= it.y0) { it.done = true; laneClamp(s, s.x); s.events.push({ type: 'lane', side: s.lane }); } continue; }
      if (it.t === 'g' && y0 < it.y && s.y >= it.y) {
        it.done = true;
        const side = s.x < A.MID ? 'L' : 'R', op = it[side], before = s.n;
        s.n = A.apply(s.n, op); s.gates++;
        s.peak = Math.max(s.peak, s.n);
        s.events.push({ type: 'gate', side, op, before, after: s.n, item: it.i });
        if (s.n <= 0) { s.n = 0; s.result = 'lose'; s.events.push({ type: 'lose', why: 'gate' }); return; }
      } else if (it.t === 'r') {
        const rr = A.redRadius(it.n);
        const ry = it.wide ? 16 : rr;
        if ((it.wide || Math.abs(s.x - it.x) < (R + rr) * 0.75) && s.y >= it.y - ry - R - A.GAP && s.y <= it.y + ry) {
          s.y = Math.min(s.y, it.y - ry - R - A.GAP + 1);
          s.fight = { red: it, acc: 0 }; s.fights++;
          s.events.push({ type: 'fight', n: it.n, item: it.i });
          return;
        }
        if (s.y > it.y + rr + R) it.done = true;   // 繞過去了
      }
    }
    // 終點大軍
    if (s.boss.n > 0 && s.y >= s.boss.y - A.radius(s.n) - A.GAP) {
      s.y = s.boss.y - A.radius(s.n) - A.GAP;
      s.fight = { boss: true, acc: 0 }; s.phase = 'boss';
      s.events.push({ type: 'fight', n: s.boss.n, boss: true });
      return;
    }
    if (s.phase === 'cake' && s.y >= s.cakeY) { s.result = 'win'; s.events.push({ type: 'win', left: s.n }); }
  };
  // 星數：剩下的隻數對照這關的標準（par＝最佳走法剩下的隻數）
  A.stars = s => s.result !== 'win' ? 0 : s.n >= s.def.par * 0.6 ? 3 : s.n >= s.def.par * 0.25 ? 2 : 1;

  // ---------- 機器人（測試、平衡、出 par 用） ----------
  // 決策點：每一對門（選左右）、每段籬笆（選左右）、每群紅螞蟻（打或從左右繞）
  const LX = 90, RX = 270;
  function decisions(def) { return def.items.map((it, i) => ({ it, i })).filter(d => d.it.t !== 'x'); }
  function opts(it) { return it.t === 'r' ? (it.x === A.MID ? [A.MID] : [it.x, A.TL, A.MID, A.TR]) : [LX, RX]; }
  // 照計畫走：plan[k] 是第 k 個決策點的目標 x（到了上一個決策點之後才換目標）
  function runPlan(def, plan, from) {
    const s = from ? clone(from) : A.createLevel(def);
    const ds = decisions(def);
    while (!s.result && s.t < 300) {
      const k = s.items.findIndex(it => !it.done);
      const di = k < 0 ? -1 : ds.findIndex(d => d.i === k);
      if (di >= 0 && di < plan.length) s.tx = plan[di];
      else if (di >= plan.length) break;
      A.step(s, A.DT); s.events.length = 0;
    }
    return s;
  }
  function clone(s) { const c = { ...s, items: s.items.map(it => ({ ...it })), boss: { ...s.boss }, events: [] }; if (s.fight) c.fight = { ...s.fight, red: s.fight.red && c.items[s.fight.red.i] }; return c; }
  // 最佳：逐個決策點展開、每層留最好的 beam 個（隻數多的優先），最後跑完
  A.best = function (def, beam) {
    const ds = decisions(def);
    let layer = [{ plan: [], s: A.createLevel(def) }];
    for (let k = 0; k < ds.length; k++) {
      const next = [];
      for (const st of layer) for (const x of opts(ds[k].it)) {
        const plan = st.plan.concat(x);
        const s = runPlan(def, plan, st.s);
        if (!s.result || s.result === 'win') next.push({ plan, s });
      }
      next.sort((a, b) => b.s.n - a.s.n);
      // 去掉一樣結果的（同樣隻數、同樣位置）
      const seen = new Set(); layer = [];
      for (const st of next) { const key = st.s.n + '|' + Math.round(st.s.x / 20) + '|' + st.s.lane; if (seen.has(key)) continue; seen.add(key); layer.push(st); if (layer.length >= (beam || 24)) break; }
      if (!layer.length) return { result: 'lose', n: 0, plan: [] };
    }
    const end = layer.map(st => ({ plan: st.plan, s: A.run(def, st.plan) })).sort((a, b) => (b.s.result === 'win') - (a.s.result === 'win') || b.s.n - a.s.n)[0];
    return { result: end.s.result, n: end.s.n, plan: end.plan, s: end.s };
  };
  A.run = function (def, plan) {
    const s = A.createLevel(def), ds = decisions(def);
    while (!s.result && s.t < 300) {
      const k = s.items.findIndex(it => !it.done), di = k < 0 ? -1 : ds.findIndex(d => d.i === k);
      if (di >= 0) s.tx = plan[di];
      A.step(s, A.DT); s.events.length = 0;
    }
    return s;
  };
  // 貪心：每對門選「現在」比較多的那邊；紅螞蟻能繞就繞；籬笆選第一個門比較好的那邊
  A.greedy = function (def) {
    const ds = decisions(def), plan = [];
    let n = def.start;
    for (const { it } of ds) {
      if (it.t === 'g') { const l = A.apply(n, it.L), r = A.apply(n, it.R); plan.push(l >= r ? LX : RX); n = Math.max(l, r); }
      else if (it.t === 'f') {
        const first = def.items.find(g => g.t === 'g' && g.y > it.y0 && g.y < it.y1);
        plan.push(!first || A.apply(n, first.L) >= A.apply(n, first.R) ? LX : RX);
      } else plan.push(it.x === A.MID ? A.MID : it.x < A.MID ? A.TR : A.TL);
    }
    return A.run(def, plan);
  };
  // 一直走中間（中線算右邊）
  A.straight = def => A.run(def, decisions(def).map(() => A.MID));

  if (typeof module !== 'undefined') module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
