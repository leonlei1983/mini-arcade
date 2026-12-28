// 一夫當關：場景（峽谷、地面、火把、囚車、大門、重兵器、旗子）與打光
(function (root) {
  'use strict';
  const P = root.Pass = root.Pass || {}, T = root.THREE, C = P.C;
  let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = v => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t, h = (i, j, k) => hash(X + i, Y + j, Z + k); return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w); }

  function groundTex(th) {
    const c = document.createElement('canvas'), S = c.width = c.height = 512, x = c.getContext('2d'); x.fillStyle = th.ground; x.fillRect(0, 0, S, S);
    const a = new T.Color(th.ground), b = new T.Color(th.ground2), im = x.getImageData(0, 0, S, S), q = new T.Color(), per = (u, v, k) => { const n = (i, j) => noise(((u * k + i * k)), ((v * k + j * k)), k); const fu = u, fv = v; return (n(0, 0) * (1 - fu) + n(-1, 0) * fu) * (1 - fv) + (n(0, -1) * (1 - fu) + n(-1, -1) * fu) * fv; };
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S, v = j / S, n = per(u, v, 5) * 0.55 + per(u, v, 17) * 0.3 + per(u, v, 61) * 0.3; q.copy(a).lerp(b, Math.max(0, Math.min(1, (n - 0.35) * 1.7))).convertLinearToSRGB(); const o = (j * S + i) * 4, g = (hash(i, j, 3) - 0.5) * 14; im.data[o] = q.r * 255 + g; im.data[o + 1] = q.g * 255 + g; im.data[o + 2] = q.b * 255 + g; }
    x.putImageData(im, 0, 0);
    for (let i = 0; i < 240; i++) { const X = rnd() * S, Y = rnd() * S, r = 1 + rnd() * 3.2; x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(X + 1.5, Y + 1.5, r * 1.2, r, 0, 0, 7); x.fill(); x.fillStyle = th.rock[i % 3]; x.beginPath(); x.ellipse(X, Y, r * 1.2, r, 0, 0, 7); x.fill(); }
    if (th.lava) for (let i = 0; i < 9; i++) { let X = rnd() * S, Y = rnd() * S, A = rnd() * 6.28; const pts = [[X, Y]]; for (let k = 0; k < 9; k++) { A += (rnd() - 0.5) * 1.3; X += Math.cos(A) * 17; Y += Math.sin(A) * 17; pts.push([X, Y]); } for (const [w, s] of [[9, '#1a0d10'], [4.5, '#c23a10'], [1.8, '#ffb347']]) { x.strokeStyle = s; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 9); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  // 岩壁：方塊切細再用雜訊推出稜角，水平一層一層的顏色
  function rock(th, x0, x1, d0, d1, h, seed) {
    const w = x1 - x0, L = d1 - d0, g0 = new T.BoxGeometry(w, h, L, Math.max(4, Math.round(w / 0.85)), Math.round(h / 0.8), Math.max(4, Math.round(L / 1.05))), p = g0.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) + h / 2, z = p.getZ(i); const n = noise(x * 0.42 + seed, y * 0.42, z * 0.42) - 0.5, m = noise(x * 1.1 + seed, y * 0.95, z * 1.1) - 0.5, s = 0.96 - (y / h) * 0.2, ledge = Math.sin(y * 1.9 + seed) * 0.16; x = x * s + Math.sign(x) * (n * 2.0 + m * 0.8 + ledge) * (Math.abs(x) > w * 0.4 ? 1 : 0.3); z = z + Math.sign(z) * (n * 1.6 + m * 0.7) * (Math.abs(z) > L * 0.45 ? 1 : 0); if (y > h * 0.8) y += n * 2.6; p.setXYZ(i, x + (x0 + x1) / 2, y - 0.1, z - (d0 + d1) / 2); }
    const g = g0.toNonIndexed(); g.computeVertexNormals(); const q = g.attributes.position, nn = g.attributes.normal, cs = [], A = th.rock.map(c => new T.Color(c)), k = new T.Color();
    for (let i = 0; i < q.count; i += 3) { const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, z = q.getZ(i), up = nn.getY(i); k.copy(A[0]).lerp(A[1], Math.max(0, Math.min(1, noise(3, y * 0.9 + seed, z * 0.12) * 1.5 - 0.2))); if (up > 0.45) k.lerp(A[2], th.snow ? 0.95 : 0.7); k.multiplyScalar(0.86 + hash(i, seed, 1) * 0.24); k.multiplyScalar(0.55 + 0.45 * Math.min(1, y / 2.5)); for (let j = 0; j < 3; j++) cs.push(k.r, k.g, k.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); return g;
  }
  P.buildScene = function (scene, th) {
    sd = 7; const out = { torches: [], th }, add = (g, mat, sh) => { const m = new T.Mesh(g, mat); m.castShadow = sh !== false; m.receiveShadow = true; scene.add(m); return m; };
    scene.background = new T.Color(th.sky); scene.fog = new T.Fog(th.fog, 30, th.far);
    scene.add(new T.HemisphereLight(th.amb, th.ambG, th.ambI));
    const sun = out.sun = new T.DirectionalLight(th.sun, th.sunI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -15; c.right = 15; c.top = 24; c.bottom = -14; c.near = 1; c.far = 80; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
    const G = new T.PlaneGeometry(90, 160); G.rotateX(-Math.PI / 2); const gm = add(G, new T.MeshLambertMaterial({ map: groundTex(th) }), false); gm.position.z = -55;
    const rm = new T.MeshLambertMaterial({ vertexColors: true });
    for (const [a, b, h, s] of [[-8.0, -4.95, 10, 1.7], [4.95, 8.0, 10, 5.2]]) add(rock(th, a, b, 24, 84, h, s), rm);
    add(rock(th, -26, -15.2, -14, 84, 13, 9.1), rm); add(rock(th, 15.2, 26, -14, 84, 13, 12.4), rm); add(rock(th, -30, 30, 84, 92, 17, 3.3), rm, false);
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * (13.6 + rnd() * 1.4), d = -8 + rnd() * 34, r = 0.25 + rnd() * 0.7, g = new T.DodecahedronGeometry(r, 0); g.rotateY(rnd() * 6); g.scale(1.2, 0.75, 1); g.translate(x, r * 0.3, -d); const n = g.attributes.position.count, cc = new T.Color(th.rock[i % 3]).multiplyScalar(0.9), a = []; for (let k = 0; k < n; k++) a.push(cc.r, cc.g, cc.b); g.setAttribute('color', new T.Float32BufferAttribute(a, 3)); add(g, rm); }
    // 火把／探照燈：兩個岩柱前
    const bm = P.partMaterial(th, {}); for (const x of [-6.45, 6.45]) { const b = P.Build(); b.cyl(th.post, 0.12, 0.16, 3.2, 0, 1.6, 0).cyl('#2b2624', 0.34, 0.2, 0.36, 0, 3.3, 0, 0, 0, 0, 8); if (!th.snow) { b.glow = 1; b.cone(th.torch, 0.24, 0.7, 0, 3.75, 0).cone('#ffe08a', 0.13, 0.42, 0, 3.66, 0.05); } else { b.box('#2b2f34', 0.7, 0.5, 0.4, 0, 3.6, 0); b.glow = 1; b.box('#fff3d0', 0.56, 0.36, 0.05, 0, 3.6, 0.22); } const m = add(b.geo(), bm); m.position.set(x, 0, -22.1); const l = new T.PointLight(th.torch, 60, 17, 1.7); l.position.set(x, 3.6, -20.9); scene.add(l); out.torches.push({ l, x }); }
    // 中路盡頭的亮光（門後面有東西）
    const hl = new T.PointLight(th.glow, 420, 46, 1.6); hl.position.set(0, 6, -70); scene.add(hl);
    return out;
  };
  // 囚車：一格一格往前補
  P.cageGeo = function (th) {
    const b = P.Build(), w = th.wood, e = th.snow ? '#c9a227' : '#8b6a3a', X = 2.05, Z = 1.05, H = 2.25;
    b.box(w, X * 2 + 0.2, 0.16, Z * 2 + 0.2, 0, 0.42, 0).box(w, X * 2 + 0.3, 0.14, 0.18, 0, H + 0.35, Z).box(w, X * 2 + 0.3, 0.14, 0.18, 0, H + 0.35, -Z).box(w, 0.18, 0.14, Z * 2, X, H + 0.35, 0).box(w, 0.18, 0.14, Z * 2, -X, H + 0.35, 0);
    for (let i = 0; i <= 8; i++) for (const z of [-Z, Z]) b.cyl(i % 4 ? w : e, 0.055, 0.055, H, -X + i * X / 4, 0.4 + H / 2, z, 0, 0, 0, 5); for (const x of [-X, X]) for (let i = 1; i < 4; i++) b.cyl(w, 0.055, 0.055, H, x, 0.4 + H / 2, -Z + i * Z / 2, 0, 0, 0, 5);
    b.box(e, 0.9, 0.55, 0.12, 0, 1.45, Z + 0.06).box('#2a2320', 0.2, 0.26, 0.08, 0, 1.4, Z + 0.15);
    for (const x of [-X - 0.05, X + 0.05]) for (const z of [-0.6, 0.6]) b.cyl('#3b2c22', 0.42, 0.42, 0.14, x, 0.42, z, 0, 0, 1.57, 10).cyl(e, 0.12, 0.12, 0.18, x, 0.42, z, 0, 0, 1.57, 6);
    return b.geo();
  };
  P.gateGeo = function (th) {
    const b = P.Build(), W = 3.15, H = 4.3; for (const s of [-1, 1]) { b.box(th.door, W, H, 0.34, s * (W / 2 + 0.03), H / 2, 0); for (let i = 0; i < 4; i++) b.box(i % 3 ? th.door2 : th.post, W, 0.16, 0.42, s * (W / 2 + 0.03), 0.5 + i * 1.12, 0); if (!th.snow) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) b.ball(th.door2, 0.1, s * (0.45 + k * 0.75), 0.98 + r * 0.95, 0.19, 1, 1, 0.7, 6); else for (let k = 0; k < 7; k++) b.box(k % 2 ? '#22262b' : '#c9a227', 0.34, 0.5, 0.05, s * (0.3 + k * 0.42), 2.2, 0.2, 0, 0, 0.5); }
    for (const s of [-1, 1]) b.add(new T.TorusGeometry(0.24, 0.055, 6, 12), th.door2, s * 0.5, 2.1, 0.28); return b.geo();
  };
  P.gateFrameGeo = function (th) { const b = P.Build(), t = th.post; for (const s of [-1, 1]) b.box(t, 0.9, 5.2, 1.3, s * 3.75, 2.6, 0).box(t, 1.15, 0.35, 1.5, s * 3.75, 5.3, 0); b.box(t, 8.4, 0.7, 1.1, 0, 4.85, 0).box(th.door2, 8.5, 0.12, 1.16, 0, 5.2, 0); for (let i = -4; i < 5; i++) if (i % 2 === 0) b.box(t, 0.7, 0.55, 1.1, i * 0.95, 5.5, 0); return b.geo(); };
  P.machineGeo = function (kind, th) {
    const b = P.Build(), w = '#6d4526', i = '#4b5058'; b.part = 0;
    if (kind === 'turret') { b.box('#4d5640', 1.9, 0.7, 2.6, 0, 0.75, 0).box('#3b4330', 2.1, 0.3, 2.8, 0, 0.45, 0); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.cyl('#1d1f1e', 0.42, 0.42, 0.3, s * 1.05, 0.42, -0.9 + k * 0.9, 0, 0, 1.57, 10); b.box('#5b6549', 1.2, 0.55, 1.3, 0, 1.35, 0.1); b.part = 3; for (const o of [-0.3, 0.3]) b.cyl('#1c1f20', 0.075, 0.09, 1.9, o, 1.45, -1.3, 1.57, 0, 0, 8).cyl('#1c1f20', 0.12, 0.12, 0.3, o, 1.45, -2.2, 1.57, 0, 0, 8); return b.geo(); }
    b.box(w, 0.4, 0.3, 2.9, 0, 0.95, 0).box(w, 1.6, 0.22, 0.3, 0, 0.7, 0.4).box(i, 0.5, 0.34, 0.5, 0, 1.0, -1.1); for (const s of [-1, 1]) b.cyl('#4a3220', 0.55, 0.55, 0.14, s * 0.9, 0.55, 0.4, 0, 0, 1.57, 12).cyl(i, 0.14, 0.14, 0.2, s * 0.9, 0.55, 0.4, 0, 0, 1.57, 6).limb(w, 0.12, 0.05, [0, 1.15, -1.1], [s * 1.75, 1.15, -0.45], 6).limb('#e8dfc8', 0.02, 0.02, [s * 1.75, 1.15, -0.45], [0, 1.15, 0.5], 4);
    b.part = 3; b.limb('#caa36a', 0.05, 0.05, [0, 1.2, 0.5], [0, 1.2, -1.7], 6).cone(i, 0.12, 0.36, 0, 1.2, -1.85, -1.57, 0, 0, 5); return b.geo();
  };
  P.makeFlag = function (th) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 192; const x = c.getContext('2d'); x.fillStyle = th.flagBg; x.fillRect(0, 0, 128, 192); x.strokeStyle = th.flagFg; x.lineWidth = 7; x.strokeRect(9, 9, 110, 174); x.fillStyle = th.flagFg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${th.flag.length > 2 ? 54 : th.flag.length > 1 ? 72 : 92}px "Noto Serif TC","Songti TC",serif`; x.fillText(th.flag, 64, 98);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const g = new T.PlaneGeometry(1.15, 1.7, 8, 6); g.translate(0.62, 0, 0); const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: t, side: T.DoubleSide })); m.castShadow = true; const base = g.attributes.position.array.slice();
    const G = new T.Group(), b = P.Build(); b.cyl('#4a3626', 0.035, 0.045, 4.4, 0, 2.2, 0).cone(th.flagFg, 0.09, 0.34, 0, 4.55, 0); const pole = new T.Mesh(b.geo(), new T.MeshLambertMaterial({ vertexColors: true })); pole.castShadow = true; m.position.y = 3.45; G.add(pole, m);
    G.wave = (t, lean) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = base[i * 3]; p.setZ(i, Math.sin(t * 6 - X * 3.6 + base[i * 3 + 1]) * 0.13 * X + X * 0.25); p.setX(i, X - lean * X * 0.05); } p.needsUpdate = true; g.computeVertexNormals(); }; return G;
  };
})(window);
