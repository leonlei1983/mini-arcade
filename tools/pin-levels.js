// 除錯用：看拔插銷救援的關卡（純 node、不開伺服器）
//   node tools/pin-levels.js                      列出全部關卡（標題、插銷、球數、par）
//   node tools/pin-levels.js 7 out.png            把第 7 關初始畫面畫成 PNG
//   node tools/pin-levels.js 7 out.png a,c 3      先拔 a、c（每根拔完等到穩定），再跑到第 3 秒 後存圖
const fs = require('fs'), zlib = require('zlib');
global.window = globalThis;
require('../pin-rescue/js/sim.js'); require('../pin-rescue/js/levels.js');
const Pin = globalThis.Pin;

function png(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const COL = { gold: [255, 205, 40], water: [60, 150, 255], lava: [255, 80, 20], stone: [140, 140, 140] };
function draw(s, file) {
  const S = 2, w = 360 * S, h = 640 * S, buf = Buffer.alloc(w * h * 3, 24);
  const px = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; };
  const caps = (ax, ay, bx, by, t, c) => {
    const x0 = Math.min(ax, bx) - t, x1 = Math.max(ax, bx) + t, y0 = Math.min(ay, by) - t, y1 = Math.max(ay, by) + t;
    for (let y = Math.floor(y0 * S); y <= y1 * S; y++) for (let x = Math.floor(x0 * S); x <= x1 * S; x++) {
      const X = x / S, Y = y / S, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let u = l2 ? ((X - ax) * dx + (Y - ay) * dy) / l2 : 0; u = Math.max(0, Math.min(1, u));
      if (Math.hypot(X - ax - dx * u, Y - ay - dy * u) <= t) px(x, y, c);
    }
  };
  const disc = (cx, cy, r, c) => { for (let y = Math.floor((cy - r) * S); y <= (cy + r) * S; y++) for (let x = Math.floor((cx - r) * S); x <= (cx + r) * S; x++) if (Math.hypot(x / S - cx, y / S - cy) <= r) px(x, y, c); };
  for (let y = 0; y < 70 * S; y++) for (let x = 0; x < w; x++) px(x, y, [50, 40, 60]);
  for (const q of s.walls) caps(q.ax, q.ay, q.bx, q.by, q.w / 2, [110, 80, 60]);
  for (const p of s.pins) if (p.out < 1) caps(p.ax + p.ox, p.ay + p.oy, p.bx + p.ox, p.by + p.oy, p.w / 2, [235, 200, 90]);
  for (const b of s.balls) disc(b.x, b.y, b.r, COL[b.kind]);
  for (const m of s.monsters) disc(m.x, m.y, m.r, m.alive ? [60, 200, 90] : [40, 80, 50]);
  disc(s.hero.x, s.hero.y, s.hero.r, s.result === 'lose' ? [200, 0, 0] : [230, 230, 250]);
  png(file, w, h, buf);
}
const arg = process.argv.slice(2);
if (!arg.length) {
  Pin.LEVELS.forEach((d, i) => {
    const s = Pin.createLevel(d), c = {}; for (const b of s.balls) c[b.kind] = (c[b.kind] || 0) + 1;
    console.log(`${String(i + 1).padStart(2)} ${d.title}  插銷 ${d.pins.map(p => p.id).join('')}  par ${d.par}  need ${d.need}/${d.goldTotal}  球 ${JSON.stringify(c)}  怪物 ${(d.monsters || []).length}`);
  });
} else {
  const s = Pin.createLevel(Pin.LEVELS[+arg[0] - 1]);
  const seq = arg[2] ? arg[2].split(',') : [], tEnd = +arg[3] || 0;
  for (const id of seq) { Pin.pull(s, id); for (let i = 0; i < 240; i++) { Pin.step(s, Pin.DT); if (i > 20 && Pin.settled(s)) break; } }
  const t0 = s.t; while (s.t - t0 < tEnd) Pin.step(s, Pin.DT);
  draw(s, arg[1] || 'level.png');
  console.log(`t=${s.t.toFixed(1)} result=${s.result} ${s.reason} gold=${s.hero.gold}/${s.goal.need} pulls=${s.pulls} stars=${s.stars}`);
}
