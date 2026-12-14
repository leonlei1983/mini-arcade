// 紙塔大胃王：規則核心（純邏輯，瀏覽器與 node 測試共用）：戰力、吃房間、輸贏、星數、解題器
(function (root) {
  'use strict';
  const T = root.Tower = root.Tower || {};

  // 房間種類：e 敵人、b 魔王（吃掉才算贏的大敵人，規則同敵人）、add 加戰力、mul 乘戰力、sub 陷阱扣戰力、home 主角起點（空房）
  const FOE = { e: 1, b: 1 };
  T.isFoe = r => !!(r && !r.gone && FOE[r.k]);

  // def: { title, hero, towers: [[room, room...] 由下往上, ...] }；第 0 座是主角的塔
  T.createLevel = function (def) {
    const rooms = [];
    def.towers.forEach((fl, ti) => fl.forEach((r, fi) => rooms.push({ id: rooms.length, tower: ti, floor: fi, k: r.k, n: r.n || 0, gone: r.k === 'home' })));
    const home = rooms.find(r => r.k === 'home');
    return { def, rooms, power: def.hero, at: home ? home.id : -1, moves: 0, result: null, reason: '', stars: 0, events: [] };
  };

  T.clone = s => ({ ...s, rooms: s.rooms.map(r => ({ ...r })), events: [] });

  // 這一步會發生什麼（不改狀態）：給畫面判斷綠框／紅框
  T.preview = function (s, id) {
    const r = s.rooms[id];
    if (!r || r.gone || id === s.at) return null;
    if (FOE[r.k]) return r.n < s.power ? 'eat' : 'lose';
    if (r.k === 'sub') return s.power - r.n > 0 ? 'item' : 'lose';
    return 'item';
  };

  function apply(p, r) {
    if (FOE[r.k] || r.k === 'add') return p + r.n;
    if (r.k === 'mul') return p * r.n;
    if (r.k === 'sub') return p - r.n;
    return p;
  }
  T.apply = apply;

  // 把主角放進房間 id。回傳 false 表示不能放。
  T.move = function (s, id) {
    if (s.result) return false;
    const r = s.rooms[id], pv = T.preview(s, id);
    if (!pv) return false;
    const before = s.power;
    s.moves++;
    s.at = id;
    if (pv === 'lose') {
      s.result = 'lose';
      s.reason = FOE[r.k] ? `${r.n} 比你的 ${before} 大，被反吃了！` : `陷阱扣光了戰力！`;
      s.events.push({ type: 'lose', room: id, before });
      return true;
    }
    s.power = apply(before, r);
    r.gone = true;
    s.events.push({ type: FOE[r.k] ? 'eat' : r.k, room: id, before, after: s.power, n: r.n, boss: r.k === 'b' });
    if (!s.rooms.some(T.isFoe)) {
      s.result = 'win';
      const best = s.def.best || T.solve(s.def).best;   // 關卡資料先算好（tests 會核對），大關不用在手機上現算
      s.stars = s.power >= best ? 3 : (s.power >= best * 0.7 ? 2 : 1);
      s.best = best;
      s.events.push({ type: 'win' });
    } else if (T.stuck(s)) {
      s.result = 'lose'; s.reason = '沒有吃得下的敵人了…'; s.events.push({ type: 'stuck' });
    }
    return true;
  };

  // 卡死：還有敵人，但沒有任何一步不會輸，而且沒有加成可拿
  T.stuck = function (s) {
    return !s.rooms.some((r, i) => !r.gone && T.preview(s, i) !== 'lose' && T.preview(s, i) !== null);
  };

  // 解題器：試遍所有順序（只走不會輸的步），回傳能不能贏、最高最終戰力、最佳順序、會輸的開局步
  // 同一組（已吃掉的房間, 戰力）只算一次。
  T.solve = function (def) {
    const s0 = T.createLevel(def);
    const rs = s0.rooms, live = rs.filter(r => !r.gone).map(r => r.id);
    const memo = new Map();
    let nodes = 0;
    function dfs(mask, p) {
      const key = mask + ',' + p;
      if (memo.has(key)) return memo.get(key);
      nodes++;
      let foes = 0, best = -1, path = null;
      for (const id of live) {
        if (mask & (1 << id)) continue;
        const r = rs[id];
        if (FOE[r.k]) foes++;
      }
      if (!foes) { const v = { best: p, path: [] }; memo.set(key, v); return v; }
      for (const id of live) {
        if (mask & (1 << id)) continue;
        const r = rs[id];
        if (FOE[r.k] && r.n >= p) continue;
        const np = apply(p, r);
        if (np <= 0) continue;
        const sub = dfs(mask | (1 << id), np);
        if (sub.best > best) { best = sub.best; path = [id].concat(sub.path); }
      }
      const v = { best, path };
      memo.set(key, v);
      return v;
    }
    const res = dfs(0, def.hero);
    return { win: res.best > 0, best: res.best, path: res.path || [], nodes };
  };

  // 單純貪心（每步吃能吃的最小敵人、看到加成就拿）會怎樣：測試用來確認關卡需要想
  T.greedy = function (def) {
    const s = T.createLevel(def);
    let guard = 50;
    while (!s.result && guard--) {
      const opts = s.rooms.filter((r, i) => !r.gone && T.preview(s, i) && T.preview(s, i) !== 'lose');
      if (!opts.length) break;
      const item = opts.find(r => !FOE[r.k]);
      const pick = item || opts.sort((a, b) => a.n - b.n)[0];
      T.move(s, pick.id);
    }
    return s;
  };

  if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
