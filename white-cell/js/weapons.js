// 白血球出動：武器與夥伴的行為（數值在 data.js）
// 投射物 g.shots：{ kind, x, y, vx, vy, dmg, pierce, life, r, hit: Set(敵人 id), sprite }
(function (root) {
  'use strict';
  const C = root.Cell = root.Cell || {};

  function stat(g, id) {
    const w = g.weapons[id], W = C.DATA.WEAPONS[id];
    return w.evo ? W.evo : W.lv[w.lv - 1];
  }
  function shoot(g, kind, x, y, ang, speed, dmg, pierce, life, r, sprite) {
    g.shots.push({ kind, x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, ang, dmg, pierce, life, r, hit: new Set(), sprite });
  }

  const FIRE = {
    // 偽足橫掃：朝前進方向扇形斬擊（升級後前後各一刀；進化成 360 度轉圈連掃）
    sweep(g, s, w) {
      const H = C._h, h = g.hero, r = s.r * H.areaMul(g);
      let base = Math.atan2(h.dirY, h.dirX);
      if (s.spin) { w.spinA = (w.spinA || 0) + 0.9; base = w.spinA; }
      const dirs = s.back ? [base, base + Math.PI] : [base];
      for (const a0 of dirs) {
        H.near(g, h.x, h.y - 12, r, e => {
          let da = Math.atan2(e.y - (h.y - 12), e.x - h.x) - a0;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > s.arc / 2 && Math.hypot(e.x - h.x, e.y - h.y) > e.r + 24) return;
          const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
          H.damage(g, e, s.dmg, (e.x - h.x) / d * 420, (e.y - h.y) / d * 420);
        });
        g.events.push({ type: 'sweep', x: h.x, y: h.y - 12, a: a0, arc: s.arc, r, spin: !!s.spin });
      }
      return true;
    },
    // 抗體鏢：射最近的 n 隻（進化：一圈 12 發）
    antibody(g, s, w) {
      const H = C._h, h = g.hero;
      if (w.evo) {
        for (let i = 0; i < s.ring; i++) { const a = i / s.ring * Math.PI * 2 + g.t; shoot(g, 'antibody', h.x, h.y - 18, a, 560, s.dmg, s.pierce, 0.9, 12 * H.areaMul(g), 'proj_antibody2'); }
        g.events.push({ type: 'shoot', kind: 'antibody' }); return true;
      }
      const picked = new Set(); let any = false;
      for (let i = 0; i < s.n; i++) {
        // 第一發優先打畫面裡的王（不然王永遠被小兵擋著吃不到傷害）
        const b = i === 0 && g.boss && g.boss.hp > 0 && Math.hypot(g.boss.x - h.x, g.boss.y - h.y) < 480 ? g.boss : null;
        const e = b || H.nearest(g, h.x, h.y, 430, e => picked.has(e.id));
        if (!e && !any) return false;
        const a = e ? Math.atan2(e.y - (h.y - 18), e.x - h.x) : g.rand() * 7;
        if (e) picked.add(e.id);
        shoot(g, 'antibody', h.x, h.y - 18, a + (i && !e ? 0.3 * i : 0), 560, s.dmg, s.pierce, 0.9, 11 * H.areaMul(g), 'proj_antibody'); any = true;
        if (b) g.shots[g.shots.length - 1].only = b.id;   // 打王的這發穿過小兵
      }
      g.events.push({ type: 'shoot', kind: 'antibody' });
      return true;
    },
    // 發燒波：以小白為中心一圈
    fever(g, s) {
      const H = C._h, h = g.hero, r = s.r * H.areaMul(g);
      H.near(g, h.x, h.y - 10, r, e => { const d = Math.hypot(e.x - h.x, e.y - h.y) || 1; H.damage(g, e, s.dmg, (e.x - h.x) / d * 260, (e.y - h.y) / d * 260); });
      g.events.push({ type: 'fever', x: h.x, y: h.y - 10, r });
      return true;
    },
    // 疫苗針：朝前進方向扇形
    syringe(g, s, w) {
      const H = C._h, h = g.hero, base = Math.atan2(h.dirY, h.dirX);
      for (let i = 0; i < s.n; i++) {
        const a = base + (i - (s.n - 1) / 2) * 0.16;
        shoot(g, 'syringe', h.x, h.y - 18, a, 680, s.dmg, s.pierce, 1.0, 12 * H.areaMul(g), w.evo ? 'proj_syringe2' : 'proj_syringe');
      }
      g.events.push({ type: 'shoot', kind: 'syringe' });
      return true;
    },
    // 干擾素雷擊：隨機劈附近的細菌，再連鎖跳
    zap(g, s) {
      const H = C._h, h = g.hero, cand = [];
      H.near(g, h.x, h.y, 400, e => { cand.push(e); if (cand.length > 60) return true; });
      if (!cand.length) return false;
      for (let i = 0; i < s.n && cand.length; i++) {
        const bi = i === 0 && g.boss ? cand.indexOf(g.boss) : -1;   // 第一下優先劈王
        let e = cand.splice(bi >= 0 ? bi : Math.floor(g.rand() * cand.length), 1)[0];
        const pts = [[e.x, e.y - 120], [e.x, e.y]], hit = new Set([e.id]);
        H.damage(g, e, s.dmg);
        for (let c = 0; c < s.chain; c++) {
          const nx = H.nearest(g, e.x, e.y, 150, o => hit.has(o.id));
          if (!nx) break;
          hit.add(nx.id); pts.push([nx.x, nx.y]); H.damage(g, nx, s.dmg * 0.8); e = nx;
        }
        g.events.push({ type: 'zap', pts });
      }
      return true;
    },
  };

  function stepWeapons(g, dt) {
    const H = C._h, h = g.hero, cdm = H.cdMul(g);
    for (const [id, w] of Object.entries(g.weapons)) {
      const s = stat(g, id);
      if (id === 'bubble') { stepBubbles(g, dt, s, w); continue; }
      if (id === 'macro') { stepBuddies(g, dt, s, w); continue; }
      w.cd -= dt;
      if (w.cd <= 0 && FIRE[id](g, s, w)) w.cd = s.cd * cdm;
      else if (w.cd <= 0) w.cd = 0.1;
    }
    // 投射物移動與命中
    for (const p of g.shots) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) continue;
      H.near(g, p.x, p.y, p.r, e => {
        if (p.hit.has(e.id) || (p.only && e.id !== p.only)) return false;
        p.hit.add(e.id);
        H.damage(g, e, p.dmg, p.vx * 0.25, p.vy * 0.25);
        if (--p.pierce <= 0) { p.life = 0; return true; }
        return false;
      });
    }
    g.shots = g.shots.filter(p => p.life > 0 && Math.abs(p.x - h.x) < 900 && Math.abs(p.y - h.y) < 900);
  }

  // 酵素泡泡：繞著小白轉，同一隻細菌 0.35 秒內只吃一次
  function stepBubbles(g, dt, s, w) {
    const H = C._h, h = g.hero, R = s.r * H.areaMul(g), br = (s.big ? 26 : 15) * H.areaMul(g);
    w.ang = (w.ang || 0) + dt * (s.big ? 2.4 : 3.2);
    w.pos = [];
    for (let i = 0; i < s.n; i++) {
      const a = w.ang + i / s.n * Math.PI * 2, x = h.x + Math.cos(a) * R, y = h.y - 16 + Math.sin(a) * R;
      w.pos.push([x, y]);
      H.near(g, x, y, br, e => {
        if (e.bubT > g.t) return;
        e.bubT = g.t + 0.35;
        const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
        H.damage(g, e, s.dmg, (e.x - h.x) / d * 180, (e.y - h.y) / d * 180);
      });
    }
    w.big = !!s.big; w.br = br;
  }

  // 巨噬細胞：小幫手找附近細菌衝過去咬，離太遠就回來
  function stepBuddies(g, dt, s, w) {
    const H = C._h, h = g.hero;
    while (g.buddies.length < s.n) g.buddies.push({ x: h.x + (g.rand() - 0.5) * 60, y: h.y + (g.rand() - 0.5) * 60, tgt: null, biteT: 0, face: 1 });
    for (const b of g.buddies) {
      b.biteT -= dt;
      if (b.tgt && (b.tgt.hp <= 0 || Math.hypot(b.tgt.x - h.x, b.tgt.y - h.y) > 360)) b.tgt = null;
      if (!b.tgt) b.tgt = H.nearest(g, b.x, b.y, 260);
      const back = Math.hypot(b.x - h.x, b.y - h.y) > 300;
      const tx = b.tgt && !back ? b.tgt.x : h.x + 40, ty = b.tgt && !back ? b.tgt.y : h.y;
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, sp = 330;
      if (d > 14) { b.x += dx / d * Math.min(sp * dt, d); b.y += dy / d * Math.min(sp * dt, d); b.face = dx > 0 ? 1 : -1; }
      if (b.tgt && d < b.tgt.r + 16 && b.biteT <= 0) { b.biteT = 0.4; b.tgt.byBuddy = true; H.damage(g, b.tgt, s.dmg); g.events.push({ type: 'bite' }); }
    }
  }

  // 夥伴（常駐）
  function stepPals(g, dt) {
    const H = C._h, h = g.hero;
    g.pals.forEach((p, i) => {
      const side = i ? 1 : -1, tx = h.x + side * 46, ty = h.y + 10;
      p.x += (tx - p.x) * Math.min(1, dt * 6); p.y += (ty - p.y) * Math.min(1, dt * 6); p.bob = (p.bob || 0) + dt;
      p.cd -= dt;
      if (p.id === 'rbc' && p.cd <= 0) { p.cd = 8; h.buffT = 3; H.heal(g, 6); g.events.push({ type: 'pal', id: 'rbc', x: p.x, y: p.y }); }
      if (p.id === 'platelet' && p.cd <= 0 && h.hp < h.maxHp * 0.35 && !h.shield) { p.cd = 30; h.shield = 3; g.events.push({ type: 'pal', id: 'platelet', x: p.x, y: p.y }); }
      if (p.id === 'bcell' && p.cd <= 0) {
        const e = H.nearest(g, p.x, p.y, 380); p.cd = 0.7;
        if (e) shoot(g, 'antibody', p.x, p.y - 14, Math.atan2(e.y - p.y, e.x - p.x), 520, 8 + g.level, 1, 0.9, 10, 'proj_antibody');
      }
      if (p.id === 'tcell' && p.cd <= 0) {
        let best = null; H.near(g, p.x, p.y, 420, e => { if ((e.elite || e.tier !== 'minion') && (!best || e.hp > best.hp)) best = e; });
        if (!best) best = H.nearest(g, p.x, p.y, 300);
        p.cd = 1.1;
        if (best) { H.damage(g, best, best.tier === 'minion' && !best.elite ? 30 : 120); g.events.push({ type: 'zap', pts: [[p.x, p.y - 20], [best.x, best.y]], red: true }); }
      }
    });
  }

  C.stepWeapons = stepWeapons; C.stepPals = stepPals; C.weaponStat = stat;
})(typeof window !== 'undefined' ? window : globalThis);
