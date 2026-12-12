// 公路小隊：畫面（canvas 2D 透視公路 + 烘焙好的角色圖）
(function (root) {
  'use strict';
  const R = root.Runner = root.Runner || {};
  const ROAD = () => R.ROAD_HALF;

  const BULLET_COLORS = ['#fff3a0', '#ffe066', '#8fe3ff', '#ff9cf0'];

  function createRenderer(canvas, art) {
    const g = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, F = 300, horizon = 200;
    // 鏡頭在小隊後上方，拉高拉遠：遠處的敵人和大王才不會太小
    const BASE_BACK = 15, BASE_H = 14;
    const cam = { x: 0, z: -BASE_BACK, h: BASE_H, back: BASE_BACK };
    let kY = 1;
    const particles = [];
    const texts = [];
    const dying = [];   // 倒下的角色：程式旋轉＋淡出
    let shake = 0;
    let time = 0;

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      horizon = H * 0.29;
      // 小隊位置的路寬約佔畫面 86%（橫向螢幕用高度限制，不讓路太寬）
      const roadPx = Math.min(W * 0.86, H * 0.62);
      F = roadPx / (ROAD() * 2) * BASE_BACK;
      // 讓小隊站在畫面約 66% 高的位置（下方留給手指拖曳）
      kY = (H * 0.66 - horizon) * BASE_BACK / (BASE_H * F);
    }

    function proj(x, y, z) {
      const dz = z - cam.z;
      if (dz < 0.6) return null;
      const sc = F / dz;
      // 地面用 kY 壓扁成想要的角度；物件高度 y 跟左右同比例，角色才不會變形
      return { x: W / 2 + (x - cam.x) * sc, y: horizon + (cam.h * kY - y) * sc, s: sc };
    }

    // ---------- 背景 ----------
    function drawSky() {
      const sky = g.createLinearGradient(0, 0, 0, horizon + 10);
      sky.addColorStop(0, '#6f5fd8'); sky.addColorStop(0.45, '#e9789a'); sky.addColorStop(1, '#ffc27a');
      g.fillStyle = sky; g.fillRect(0, 0, W, horizon + 2);
      // 太陽
      const sx = W * 0.68 - cam.x * 2, sy = horizon - H * 0.035;
      const glow = g.createRadialGradient(sx, sy, 4, sx, sy, H * 0.16);
      glow.addColorStop(0, 'rgba(255,240,180,.95)'); glow.addColorStop(0.25, 'rgba(255,210,140,.55)'); glow.addColorStop(1, 'rgba(255,190,140,0)');
      g.fillStyle = glow; g.fillRect(0, 0, W, horizon + 4);
      g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(sx, sy, H * 0.035, 0, Math.PI * 2); g.fill();
      // 雲
      g.fillStyle = 'rgba(255,240,245,.55)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 230 + time * (6 + i * 2)) % (W + 300)) - 150;
        const cy = horizon * (0.22 + i * 0.13);
        cloud(cx, cy, 26 + i * 6);
      }
      // 峽谷剪影三層
      for (let l = 0; l < 3; l++) {
        const img = art.mesas[l];
        const scale = (W / 900) * (0.9 + l * 0.15);
        const w = img.width * scale, h = img.height * scale;
        const off = (-(cam.x * (3 + l * 4)) - cam.z * (0.4 + l * 0.6)) % w;
        const y = horizon + 2 - h * (0.55 + l * 0.12) + l * H * 0.012;
        for (let x = off - w; x < W; x += w) g.drawImage(img, x, y, w, h);
      }
      // 峽谷底部的霧
      const haze = g.createLinearGradient(0, horizon - 10, 0, H);
      haze.addColorStop(0, '#d9799b'); haze.addColorStop(0.35, '#8a4c9a'); haze.addColorStop(1, '#3c2a6b');
      g.fillStyle = haze; g.fillRect(0, horizon, W, H - horizon);
      // 河流反光
      g.fillStyle = 'rgba(255,220,200,.10)';
      for (let i = 0; i < 6; i++) { const y = horizon + (H - horizon) * (0.3 + i * 0.12); g.fillRect(0, y, W, 2 + i); }
    }

    function cloud(x, y, r) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2); g.arc(x + r * 0.9, y + r * 0.15, r * 0.75, 0, Math.PI * 2); g.arc(x - r * 0.9, y + r * 0.2, r * 0.65, 0, Math.PI * 2);
      g.fill();
    }

    function drawPillars() {
      const start = Math.floor((cam.z + 4) / 22), end = start + 8;
      const items = [];
      for (let i = end; i >= start; i--) {
        const rnd = R.rng(i * 7919 + 13);
        for (const side of [-1, 1]) {
          if (rnd() < 0.35) continue;
          const x = side * (7.5 + rnd() * 9), z = i * 22 + rnd() * 10;
          items.push({ x, z, v: rnd() < 0.5 ? 0 : 1, h: 9 + rnd() * 8 });
        }
      }
      items.sort((a, b) => b.z - a.z);
      for (const it of items) {
        const top = proj(it.x, it.h - 14, it.z);
        if (!top) continue;
        const img = art.pillars[it.v];
        const hpx = it.h * 1.4 * top.s, wpx = hpx * img.width / img.height;
        g.drawImage(img, top.x - wpx / 2, top.y - hpx * 0.2, wpx, hpx * 1.4);
      }
    }

    function drawRoad(state) {
      const near = cam.z + 0.8, far = cam.z + 170;
      const half = ROAD();
      // 木板
      const plank = 1.1;
      let z0 = Math.floor(far / plank) * plank;
      for (let z = z0; z > near; z -= plank) {
        const a = proj(-half, 0, z), b = proj(half, 0, z), c = proj(half, 0, Math.max(near, z - plank)), d = proj(-half, 0, Math.max(near, z - plank));
        if (!a || !c) continue;
        const idx = Math.round(z / plank);
        const fog = Math.min(1, (z - cam.z) / 170);
        g.fillStyle = mix(idx % 2 ? '#e9c48f' : '#e2b97f', '#f3b7a4', fog * 0.75);
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); g.fill();
        if (c.s > 4) { g.strokeStyle = 'rgba(150,95,50,.35)'; g.lineWidth = Math.max(1, c.s * 0.03); g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(c.x, c.y); g.stroke(); }
      }
      // 中線（釘子）
      // 側樑
      for (const side of [-1, 1]) {
        const a = proj(side * half, 0, far), b = proj(side * (half + 0.45), 0, far), c = proj(side * (half + 0.45), 0, near), d = proj(side * half, 0, near);
        if (!a || !d) continue;
        g.fillStyle = '#9c6236';
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); g.fill();
        // 棧橋下方的厚度
        const e = proj(side * (half + 0.45), -0.7, near), f = proj(side * (half + 0.45), -0.7, far);
        if (e && f) { g.fillStyle = '#6e3f22'; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(e.x, e.y); g.lineTo(f.x, f.y); g.closePath(); g.fill(); }
      }
      // 終點線
      const fin = state.length;
      const f1 = proj(-half, 0, fin), f2 = proj(half, 0, fin + 1.2);
      if (f1 && f2) {
        const n = 10;
        for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
          const xa = -half + (i / n) * half * 2, xb = xa + half * 2 / n;
          const za = fin + j * 0.6, zb = za + 0.6;
          const p1 = proj(xa, 0, za), p2 = proj(xb, 0, za), p3 = proj(xb, 0, zb), p4 = proj(xa, 0, zb);
          if (!p1 || !p3) continue;
          g.fillStyle = (i + j) % 2 ? '#fff' : '#2b2118';
          g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.lineTo(p3.x, p3.y); g.lineTo(p4.x, p4.y); g.closePath(); g.fill();
        }
      }
    }

    function drawRails(far) {
      const half = ROAD() + 0.25, step = 3.3;
      for (const side of [-1, 1]) {
        let prev = null;
        const z0 = Math.ceil((cam.z + 1) / step) * step;
        const pts = [];
        for (let z = Math.min(far, cam.z + 120); z >= z0; z -= step) pts.push(z);
        for (const z of pts) {
          const b = proj(side * half, 0, z), t = proj(side * half, 1.0, z);
          if (!b || !t) continue;
          g.strokeStyle = '#7a4524'; g.lineWidth = Math.max(1.5, b.s * 0.16); g.lineCap = 'round';
          g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(t.x, t.y); g.stroke();
          if (prev) {
            g.strokeStyle = '#f6dfb8'; g.lineWidth = Math.max(1, b.s * 0.07);
            g.beginPath(); g.moveTo(prev.x, prev.y); g.quadraticCurveTo((prev.x + t.x) / 2, (prev.y + t.y) / 2 + b.s * 0.12, t.x, t.y); g.stroke();
          }
          prev = t;
        }
      }
    }

    function mix(a, b, k) {
      const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
      const r = ((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k;
      const gg = ((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k;
      const bb = (pa & 255) * (1 - k) + (pb & 255) * k;
      return `rgb(${r | 0},${gg | 0},${bb | 0})`;
    }

    // ---------- 物件 ----------
    function sprite(img, x, z, hM, footRatio, alpha) {
      const p = proj(x, 0, z);
      if (!p) return null;
      const hpx = hM * p.s, wpx = hpx * img.width / img.height;
      if (alpha !== undefined) g.globalAlpha = alpha;
      g.drawImage(img, p.x - wpx / 2, p.y - hpx * footRatio, wpx, hpx);
      if (alpha !== undefined) g.globalAlpha = 1;
      return { p, hpx, wpx };
    }

    function label(text, x, y, size, fill, stroke) {
      g.font = `900 ${size}px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.strokeStyle = stroke || 'rgba(43,33,24,.85)'; g.lineWidth = Math.max(2, size * 0.18);
      g.strokeText(text, x, y);
      g.fillStyle = fill || '#fff'; g.fillText(text, x, y);
    }

    function drawCrate(c) {
      const w = c.w, h = 1.25, d = 1.1;
      const shakeX = c.shake ? (Math.random() - 0.5) * 0.12 : 0;
      const x0 = c.x - w / 2 + shakeX, x1 = c.x + w / 2 + shakeX;
      const a = proj(x0, h, c.z), b = proj(x1, h, c.z), bb = proj(x1, h, c.z + d), ab = proj(x0, h, c.z + d), fl = proj(x0, 0, c.z);
      if (!a || !fl) return;
      // 頂面
      g.fillStyle = '#e3aa6a';
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(bb.x, bb.y); g.lineTo(ab.x, ab.y); g.closePath(); g.fill();
      g.strokeStyle = '#7c4a20'; g.lineWidth = Math.max(1, a.s * 0.04); g.stroke();
      // 側面（看得到的那一側）
      const side = c.x > cam.x ? -1 : 1;
      const sx = side < 0 ? x0 : x1;
      const s1 = proj(sx, h, c.z), s2 = proj(sx, h, c.z + d), s3 = proj(sx, 0, c.z + d), s4 = proj(sx, 0, c.z);
      if (s1 && s3) { g.fillStyle = '#a86e36'; g.beginPath(); g.moveTo(s1.x, s1.y); g.lineTo(s2.x, s2.y); g.lineTo(s3.x, s3.y); g.lineTo(s4.x, s4.y); g.closePath(); g.fill(); }
      // 正面
      g.drawImage(art.crate, a.x, a.y, b.x - a.x, fl.y - a.y);
      if (c.hitT > 0) { g.fillStyle = `rgba(255,255,255,${c.hitT * 4})`; g.fillRect(a.x, a.y, b.x - a.x, fl.y - a.y); }
      if (b.x - a.x > 22) label(String(Math.max(1, Math.ceil(c.hp))), (a.x + b.x) / 2, (a.y + fl.y) / 2, Math.max(10, (b.x - a.x) * 0.36));
      // 獎勵預告（木箱上方的小圖）
      const top = proj(c.x, h + 0.75, c.z + d / 2);
      if (top && top.s > 9) {
        const size = top.s * 0.85;
        if (c.reward.type === 'weapon') g.drawImage(art.weapons[Math.min(3, (c.nextWeapon || 1))], top.x - size / 2, top.y - size / 2, size, size);
        else {
          const img = art.allyFront.frames[0];
          g.drawImage(img, top.x - size * 0.45, top.y - size * 0.6, size * 0.75, size * 0.88);
          label('+' + c.reward.amount, top.x + size * 0.45, top.y, Math.max(9, size * 0.42), '#b6ffe1');
        }
      }
    }

    function drawGate(gt, state) {
      const h = 2.5;
      const pa = proj(gt.x0 + 0.08, h, gt.z), pb = proj(gt.x1 - 0.08, 0, gt.z);
      if (!pa || !pb) return;
      const good = gt.kind === 'mul' || (gt.kind === 'add' && gt.val >= 0);
      const used = gt.used;
      const x = pa.x, y = pa.y, w = pb.x - pa.x, hh = pb.y - pa.y;
      const pulse = gt.pulse || 0;
      g.globalAlpha = used ? 0.25 : 1;
      const grad = g.createLinearGradient(0, y, 0, y + hh);
      if (good) { grad.addColorStop(0, 'rgba(70,170,255,.75)'); grad.addColorStop(1, 'rgba(40,120,255,.35)'); }
      else { grad.addColorStop(0, 'rgba(255,90,110,.75)'); grad.addColorStop(1, 'rgba(255,60,90,.35)'); }
      g.fillStyle = grad;
      roundRect(x, y, w, hh, Math.min(14, w * 0.08)); g.fill();
      g.strokeStyle = pulse > 0 ? '#fff' : 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1.5, pa.s * (0.08 + pulse * 0.2));
      g.stroke();
      // 柱子
      g.fillStyle = good ? '#1d64c8' : '#c52b45';
      const pw = Math.max(2, pa.s * 0.16);
      g.fillRect(x - pw / 2, y, pw, hh); g.fillRect(x + w - pw / 2, y, pw, hh);
      const txt = R.gateLabel(gt);
      label(txt, x + w / 2, y + hh * 0.48, Math.max(11, Math.min(w * 0.38, hh * 0.5)) * (1 + pulse * 0.4));
      // 可以射擊加值的門，下方畫進度
      if (gt.kind === 'add' && !used && pa.s > 6) {
        const st = 4 + state.level * 0.9;
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + w * 0.2, y + hh * 0.82, w * 0.6, Math.max(2, hh * 0.04));
        g.fillStyle = '#fff'; g.fillRect(x + w * 0.2, y + hh * 0.82, w * 0.6 * Math.min(1, gt.prog / st), Math.max(2, hh * 0.04));
      }
      g.globalAlpha = 1;
    }

    function roundRect(x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
    }

    function drawPickup(p, state) {
      const bob = Math.sin(time * 5 + p.x) * 0.15;
      const c = proj(p.x, 0.9 + bob, p.z);
      if (!c) return;
      const size = c.s * 1.1;
      // 光圈
      const gl = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, size * 0.9);
      gl.addColorStop(0, 'rgba(255,250,200,.85)'); gl.addColorStop(1, 'rgba(255,250,200,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(c.x, c.y, size * 0.9, 0, Math.PI * 2); g.fill();
      if (p.type === 'weapon') {
        const lvl = Math.min(3, state.squad.weapon + 1);
        g.drawImage(art.weapons[lvl], c.x - size / 2, c.y - size / 2, size, size);
      } else {
        const img = art.allyFront.frames[Math.floor(time * 4) % 4];
        g.drawImage(img, c.x - size * 0.42, c.y - size * 0.55, size * 0.84, size * 0.98);
        label('+' + p.amount, c.x, c.y - size * 0.75, Math.max(11, size * 0.4), '#b6ffe1');
      }
    }

    // 角色圖：viewBox 200 高，人物約佔 170，腳底在 186 → 圖高 = 身高 × 200/170
    const CHAR_H = 1.15 * 200 / 170, CHAR_FOOT = 186 / 200;

    function drawEnemy(e) {
      const set = art.enemy;
      const fi = Math.floor(((e.hop / (Math.PI * 2)) % 1) * set.frames.length) % set.frames.length;
      sprite(set.frames[fi], e.x, e.z, CHAR_H, CHAR_FOOT);
      if (e.flash > 0) sprite(set.white[fi], e.x, e.z, CHAR_H, CHAR_FOOT, 0.55);
    }

    function drawBoss(b, state) {
      if (!b.alive && !(b.deadT < 1.2)) return;
      let set = art.bossIdle, fi = Math.floor((b.anim * 1.5 % 1) * set.frames.length);
      if (b.mode === 'slam' && b.alive) { set = art.bossSlam; fi = Math.min(set.frames.length - 1, Math.floor((b.slamT / 1.9) * set.frames.length)); }
      const alpha = b.alive ? 1 : Math.max(0, 1 - b.deadT / 1.2);
      const h = 5.2 * (b.alive ? 1 : 1 + b.deadT * 0.3);
      sprite(set.frames[fi], b.x, b.z, h, R.chars.BOSS_FOOT, alpha);
      if (b.flash > 0 && b.alive) sprite(set.white[fi], b.x, b.z, h, R.chars.BOSS_FOOT, 0.35);
    }

    function drawSoldier(so, q) {
      const set = so.recoil > 0.5 ? art.allyShoot : art.allyRun;
      const fi = Math.floor((so.phase % 1) * 4) % 4;
      const img = so.hitT > 0 && set.white ? set.white[fi] : set.frames[fi];
      const r = sprite(img, so.x, so.z, CHAR_H, CHAR_FOOT);
      // 槍口火光（槍在角色右側上方）
      if (r && so.recoil > 0.75) {
        const m = proj(so.x + 0.4, 1.05, so.z + 0.3);
        if (m) {
          g.fillStyle = BULLET_COLORS[q.weapon];
          g.beginPath(); g.arc(m.x, m.y, Math.max(1.5, m.s * 0.13), 0, Math.PI * 2); g.fill();
        }
      }
    }

    function drawBullets(state) {
      g.lineCap = 'round';
      const col = BULLET_COLORS[state.squad.weapon];
      for (const b of state.bullets) {
        const a = proj(b.x, 0.95, b.z), c = proj(b.x - b.vx * 0.02, 0.95, b.z - 1.3);
        if (!a || !c) continue;
        g.strokeStyle = BULLET_COLORS[b.w] || col;
        g.lineWidth = Math.max(1.2, a.s * (b.w === 3 ? 0.2 : 0.12));
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); g.stroke();
      }
    }

    // ---------- 特效 ----------
    function burst(x, y, z, n, colors, speed, size, grav) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = speed * (0.4 + Math.random());
        particles.push({ x, y, z, vx: Math.cos(a) * sp, vy: speed * (0.6 + Math.random()), vz: Math.sin(a) * sp, life: 0.6 + Math.random() * 0.5, t: 0, c: colors[i % colors.length], s: size * (0.6 + Math.random() * 0.8), g: grav === undefined ? 14 : grav });
      }
    }

    function popText(text, x, z, color, big) {
      texts.push({ text, x, z, y: 2.4, t: 0, life: 1.1, color: color || '#fff', big: !!big });
    }

    function handleEvents(state, sfx) {
      for (const e of state.events) {
        switch (e.type) {
          case 'hitCrate': { const c = state.crates.find(c => c.z === e.z && Math.abs(c.x - e.x) < 1); if (c) c.hitT = 0.06; break; }
          case 'crateBreak': burst(e.x, 0.7, e.z, 18, ['#c98a4b', '#e3aa6a', '#7c4a20'], 5, 0.22); shake = Math.max(shake, 0.12); break;
          case 'crash': burst(e.x, 0.6, e.z, 14, ['#c98a4b', '#7c4a20'], 4, 0.2); popText('−' + e.lose, e.x, e.z, '#ff8a9a', true); shake = 0.3; break;
          case 'enemyDown': burst(e.x, 0.5, e.z, 6, ['#a77be0', '#d6bbff', '#ffd2bd'], 3.5, 0.14); dying.push({ img: art.enemy.frames[0], x: e.x, z: e.z, t: 0, dir: Math.random() < 0.5 ? -1 : 1, vz: 4 }); break;
          case 'clash': burst(e.x, 0.5, e.z, 8, ['#a77be0', '#4cc38a', '#fff'], 3, 0.16); dying.push({ img: art.enemy.frames[1], x: e.x, z: e.z, t: 0, dir: 1, vz: 2 }); break;
          case 'soldierDown': burst(e.x, 0.6, e.z, 5, ['#4cc38a', '#9cf0c4', '#fff'], 2.5, 0.14); dying.push({ img: art.allyRun.frames[0], x: e.x, z: e.z, t: 0, dir: Math.random() < 0.5 ? -1 : 1, vz: -3 }); break;
          case 'gate': popText(e.label, e.x, e.z + 2, e.good ? '#9fe0ff' : '#ff8a9a', true); break;
          case 'gateUp': { const gt = state.gates.find(g => g.z === e.z && e.x > g.x0 && e.x < g.x1); if (gt) gt.pulse = 1; break; }
          case 'weapon': popText(e.name + '！', e.x, e.z, '#ffe37a', true); burst(e.x, 1, e.z, 16, ['#fff36b', '#ffffff', '#ff9cf0'], 4, 0.14, 4); break;
          case 'troops': popText('+' + e.amount, e.x, e.z, '#b6ffe1', true); break;
          case 'slam': shake = 0.5; burst(e.x, 0.2, e.z - 2, 24, ['#f3d6b0', '#d8b48a'], 6, 0.3, 10); popText('−' + e.lose, e.x, e.z - 3, '#ff8a9a', true); break;
          case 'bossDown': state.boss.deadT = 0; shake = 0.6; burst(e.x, 2.5, e.z, 60, ['#a46cf5', '#ffd34d', '#ff6b8b', '#fff'], 9, 0.3, 8); break;
          case 'hitBoss': break;
        }
        if (sfx) sfx(e);
      }
    }

    function updateFx(dt, state) {
      time += dt;
      shake = Math.max(0, shake - dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.g * dt;
        if (p.y < 0) { p.y = 0; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
        if (p.t > p.life) particles.splice(i, 1);
      }
      for (let i = dying.length - 1; i >= 0; i--) { const d = dying[i]; d.t += dt; d.z += d.vz * dt; if (d.t > 0.5) dying.splice(i, 1); }
      for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.t += dt; t.y += dt * 1.4; if (t.t > t.life) texts.splice(i, 1); }
      for (const c of state.crates) if (c.hitT > 0) c.hitT -= dt;
      for (const gt of state.gates) if (gt.pulse > 0) gt.pulse = Math.max(0, gt.pulse - dt * 3);
      if (state.boss.deadT !== undefined) state.boss.deadT += dt;
      // 下一把武器是哪一把（木箱上的預告圖）
      for (const c of state.crates) c.nextWeapon = Math.min(3, state.squad.weapon + 1);
    }

    function drawDying(d) {
      const p = proj(d.x, 0, d.z);
      if (!p) return;
      const k = d.t / 0.5;
      const hpx = CHAR_H * p.s * (1 - k * 0.3), wpx = hpx * d.img.width / d.img.height;
      g.save();
      g.globalAlpha = 1 - k;
      g.translate(p.x, p.y - hpx * 0.4 - Math.sin(k * Math.PI) * hpx * 0.4);
      g.rotate(d.dir * k * 1.6);
      g.drawImage(d.img, -wpx / 2, -hpx / 2, wpx, hpx);
      g.restore();
    }

    function drawParticles() {
      for (const p of particles) {
        const c = proj(p.x, p.y, p.z);
        if (!c) continue;
        g.globalAlpha = Math.max(0, 1 - p.t / p.life);
        g.fillStyle = p.c;
        const s = Math.max(1, p.s * c.s);
        g.fillRect(c.x - s / 2, c.y - s / 2, s, s);
      }
      g.globalAlpha = 1;
    }

    function drawTexts() {
      for (const t of texts) {
        const c = proj(t.x, t.y, t.z);
        if (!c) continue;
        const k = t.t / t.life;
        g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, (k - 0.15));
        label(t.text, c.x, c.y, Math.max(14, (t.big ? 0.95 : 0.6) * c.s * pop + 8), t.color);
        g.globalAlpha = 1;
      }
    }

    function drawSquadCount(state) {
      const q = state.squad;
      if (q.n <= 0) return;
      const c = proj(q.x, 2.1 + q.r * 0.3, q.z + q.r * 0.2);
      if (!c) return;
      const txt = String(q.n);
      g.font = `900 ${Math.max(14, c.s * 0.55)}px -apple-system, "PingFang TC", sans-serif`;
      const w = g.measureText(txt).width + c.s * 0.7, h = Math.max(20, c.s * 0.75);
      g.fillStyle = 'rgba(31,156,117,.92)';
      roundRect(c.x - w / 2, c.y - h / 2, w, h, h / 2); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      label(txt, c.x, c.y + 1, Math.max(14, c.s * 0.55), '#fff', 'rgba(0,0,0,.25)');
    }

    function render(state, dt) {
      updateFx(dt, state);
      const q = state.squad;
      // 鏡頭：終點時拉遠一點看得到大王
      const finale = state.phase !== 'run' ? 1 : 0;
      const wantBack = BASE_BACK + finale * 4, wantH = BASE_H + finale * 3;
      cam.back += (wantBack - cam.back) * Math.min(1, dt * 2);
      cam.h += (wantH - cam.h) * Math.min(1, dt * 2);
      cam.x += (q.x * 0.45 - cam.x) * Math.min(1, dt * 5);
      cam.z = q.z - cam.back;
      const sk = shake > 0 ? shake * 14 : 0;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.save();
      if (sk) g.translate((Math.random() - 0.5) * sk, (Math.random() - 0.5) * sk);
      drawSky();
      drawPillars();
      drawRoad(state);
      drawRails(state.length + 60);

      // 由遠到近畫
      const list = [];
      for (const c of state.crates) if (c.alive) list.push({ z: c.z + 1.1, f: () => drawCrate(c) });
      for (const gt of state.gates) if (!gt.used || gt.z > q.z - 2) list.push({ z: gt.z, f: () => drawGate(gt, state) });
      for (const p of state.pickups) if (p.alive) list.push({ z: p.z, f: () => drawPickup(p, state) });
      for (const e of state.enemies) if (e.alive && e.z - cam.z < 140) list.push({ z: e.z, f: () => drawEnemy(e) });
      list.push({ z: state.boss.z, f: () => drawBoss(state.boss, state) });
      for (const so of state.soldiers) list.push({ z: so.z, f: () => drawSoldier(so, q) });
      for (const d of dying) list.push({ z: d.z, f: () => drawDying(d) });
      list.sort((a, b) => b.z - a.z);
      for (const it of list) it.f();
      drawBullets(state);
      drawParticles();
      drawSquadCount(state);
      drawTexts();
      g.restore();
    }

    // 拖曳換算：螢幕上一個像素等於小隊那一排的幾公尺
    function pxToMeters(px) { return px / (F / cam.back); }   // F/back = 小隊那一排每公尺幾個像素

    resize();
    return { resize, render, handleEvents, pxToMeters, get size() { return { W, H }; } };
  }

  R.createRenderer = createRenderer;
})(window);
