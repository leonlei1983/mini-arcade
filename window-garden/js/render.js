// 窗邊一盆：畫面總管：鏡頭、陰影、各層順序、自動降畫質。只讀局面，不改規則
(function (root) {
  'use strict';
  const G = root.Garden, S = G.S, M = G.mat, V = G.V, SH = G.shapes;
  const MAXB = 230, SIDES = 10, SLOTS = 20, RINGB = 10, MAXL = 420, MAXD = 170, MAXJ = 9 * 22;
  // 四種花色：深處、中段、花瓣尖、脈
  const PAL = [
    { a: [0.62, 0.085, 0.035], b: [0.98, 0.34, 0.13], c: [1.0, 0.76, 0.50], v: [0.70, 0.10, 0.05] },     // 杏橘
    { a: [0.085, 0.045, 0.40], b: [0.36, 0.27, 0.86], c: [0.80, 0.76, 1.0], v: [0.16, 0.07, 0.50] },     // 藍紫
    { a: [0.50, 0.02, 0.15], b: [0.93, 0.26, 0.42], c: [1.0, 0.82, 0.80], v: [0.62, 0.04, 0.20] },       // 玫瑰白
    { a: [0.62, 0.30, 0.02], b: [1.0, 0.66, 0.12], c: [1.0, 0.93, 0.66], v: [0.72, 0.32, 0.04] },        // 蜜黃
  ];
  const LEVELS = [{ dpr: 2, taps: 16, ms: 4, sh: 1 }, { dpr: 1.6, taps: 9, ms: 4, sh: 1 }, { dpr: 1.35, taps: 8, ms: 4, sh: 0 }, { dpr: 1.1, taps: 7, ms: 4, sh: 0 }];
  G.PAL = PAL;
  G.createRenderer = function (canvas) {
    const K = G.createGL(canvas); if (!K) throw new Error('no-webgl'); const { gl, prog, mesh, tri, target } = K;
    const P = { bg: prog('bg', S.quad, S.bgF), copy: prog('copy', S.quad, S.copyF), blade: prog('blade', S.bladeV, S.bladeF), bladeS: prog('bladeS', S.bladeShadowV, S.none), tube: prog('tube', S.tubeV, S.tubeF), tubeS: prog('tubeS', S.tubeShadowV, S.none), lump: prog('lump', S.lumpV, S.lumpF), drop: prog('drop', S.dropV, S.dropF), sill: prog('sill', S.stdV, S.sillF), pot: prog('pot', S.stdV, S.potF), soil: prog('soil', S.stdV, S.soilF), can: prog('can', S.stdV, S.canF), stdS: prog('stdS', S.stdShadowV, S.none), curt: prog('curt', S.curtV, S.curtF), dust: prog('dust', S.dustV, S.dustF), mote: prog('mote', S.moteV, S.moteF), jet: prog('jet', S.jetV, S.jetF) };
    // 貼圖：開場用顯示卡烘一次
    const T = {}; for (const [k, s] of [['noise', 512], ['leaf', 1024], ['petal', 1024], ['wood', 1024]]) { const t = T[k] = target(s, s, 'ldr', { mip: true, repeat: k === 'noise' || k === 'wood' }); t.bind(); prog(k, S.quad, S.bakes[k]).use({}); tri.draw(); t.mips(); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    const sm = K.shadowMap(1536), post = G.createPost(K), m = o => mesh(o.attrs, o.index), I = M.mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const pot = m(SH.pot()), saucer = m(SH.saucer()), soil = m(SH.soil()), sill = m(SH.sill()), can = SH.can().map(([k, o]) => [k, m(o)]);
    const inst = (n, vecs, key) => { const d = new Float32Array(n * vecs * 4); return Array.from({ length: vecs }, (_, i) => [4 + i, 4, d, vecs * 4, i * 4, key]); };
    const bg0 = SH.bladeGrid(26, 11), blades = mesh([[0, 2, bg0.uv]], bg0.index, inst(MAXB, 6, 'i')), bs = SH.bladeGrid(12, 5), bladesS = mesh([[0, 2, bs.uv]], bs.index, inst(MAXB, 6, 'i'));
    const ball = SH.ball(9, 12), ball2 = SH.ball(13, 18), grains = mesh([[0, 3, ball.pos]], ball.index, inst(MAXL, 2, 'i')), lumps = mesh([[0, 3, ball.pos]], ball.index, inst(MAXL, 2, 'i')), drops = mesh([[0, 3, ball2.pos]], ball2.index, inst(MAXD, 2, 'i'));
    const quadP = new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), quadI = new Uint16Array([0, 1, 2, 0, 2, 3]), dustN = 90, dust = mesh([[0, 2, quadP]], quadI, inst(dustN, 1, 'i')), motes = mesh([[0, 2, quadP]], quadI, inst(80, 2, 'i'));
    { const r = G.rng(77), d = new Float32Array(dustN * 4); for (let i = 0; i < dustN; i++) d.set([r() * 4 - 2, r() * 3.4, r() * 3.6 - 0.9, r()], i * 4); dust.update('i', d); }
    // 土粒：真的有高低，盆沿看得到顆粒的輪廓
    { const r = G.rng(5), d = new Float32Array(MAXL * 8); for (let i = 0; i < MAXL; i++) { const q = Math.sqrt(r()) * 0.435, a = r() * 6.283, x = Math.cos(a) * q, z = Math.sin(a) * q, big = r(), s = 0.006 + 0.017 * big * big * big + 0.005 * r(); d.set([x, SH.soilH(x, z) + s * 0.25, z, s, r(), r() < 0.075 ? 1 : 0, 0, 0], i * 8); } grains.update('i', d); }
    const tubeRings = G.RINGS + SLOTS * RINGB, tubeD = new Float32Array(tubeRings * (SIDES + 1) * 9), tix = []; { let base = 0; for (const n of [G.RINGS, ...Array(SLOTS).fill(RINGB)]) { for (const i of SH.grid(n, SIDES + 1)) tix.push(i + base); base += n * (SIDES + 1); } }
    const tubes = mesh([[0, 3, tubeD, 9, 0, 't'], [1, 3, tubeD, 9, 3, 't'], [2, 3, tubeD, 9, 6, 't']], new Uint16Array(tix));
    const cg = []; for (let i = 0; i <= 170; i++) for (let j = 0; j <= 14; j++) cg.push(i / 170, j / 14); const curtain = mesh([[0, 2, new Float32Array(cg)]], new Uint16Array(SH.grid(171, 15)));
    const jetD = new Float32Array(MAXJ * 2 * 8), jix = []; for (let s = 0; s < 9; s++) for (let i = 0; i < 21; i++) { const a = (s * 22 + i) * 2; jix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const jets = mesh([[0, 4, jetD, 8, 0, 'j'], [1, 4, jetD, 8, 4, 'j']], new Uint16Array(jix));
    const bBlade = new Float32Array(MAXB * 24), bLump = new Float32Array(MAXL * 8), bDrop = new Float32Array(MAXD * 8), bMote = new Float32Array(80 * 8);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let lv = 0, main = null, bg = null, W = 1, H = 1, dpr = 1, cam = null, last = null;
    function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, L = LEVELS[lv]; dpr = Math.min(L.dpr, Math.max(1, root.devicePixelRatio || 1)); const a = Math.max(2, Math.round(w * dpr)), b = Math.max(2, Math.round(h * dpr)); if (main && a === W && b === H) return; W = a; H = b; canvas.width = W; canvas.height = H; if (main) { main.free(); bg.free(); } main = target(W, H, 'hdr', { depth: true, msaa: L.ms }); const k = Math.min(1, 640 / Math.max(W, H)); bg = target(Math.max(8, Math.round(W * k)), Math.max(8, Math.round(H * k)), 'hdr'); post.resize(W, H); }
    function setQuality(n) { lv = Math.min(LEVELS.length - 1, n); if (main) { main.free(); bg.free(); main = null; } resize(); return lv; }

    function camera(st) {
      const asp = W / H, z = st.zoom, fy = 0.52, dist = V.mix(5.3, 7.7, z) * (asp < 0.42 ? 0.42 / asp : 1) - (st.push || 0), cy = V.mix(0.86, 1.36, z) + (st.lift || 0), pitch = 0.245, e = [0 + (st.camX || 0), cy + Math.sin(pitch) * dist, Math.cos(pitch) * dist], c = [st.camX || 0, cy, 0], f = V.norm(V.add(c, e, -1)), r = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(r, f), ty = Math.tan(fy / 2);
      return { e, f, r, u, tan: [ty * asp, ty], vp: M.mul(M.persp(fy, asp, 0.5, 30), M.look(e, c, [0, 1, 0])), asp };
    }
    function ray(px, py) { const w = canvas.clientWidth, h = canvas.clientHeight, x = px / w * 2 - 1, y = 1 - py / h * 2; return V.norm([0, 1, 2].map(i => cam.f[i] + cam.r[i] * x * cam.tan[0] + cam.u[i] * y * cam.tan[1])); }

    // st：{ pose, dna, sky, sun:{x,y}, cover, wet, pour, drops, jets, can, motes, seed, t, wind, zoom, push, glow, bloom }
    function draw(st) {
      resize(); last = st; cam = camera(st); const sky = st.sky, az = st.sun.x * 1.35, el = V.cl(sky.el + st.sun.y * 0.28, 0.22, 1.2), sun = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], sp = [st.sun.x * 0.8, V.cl(sky.sunY + st.sun.y * 0.22, -0.1, 0.92)];
      const boost = 1 + (st.bloom || 0) * 0.12, sc = sky.sunC.map(x => x * boost), dim = 1 - st.cover * 0.35, k3 = (a, k) => a.map(x => x * k), hw = cam.tan[0] * (cam.e[2] + 1.02) * 1.02, rest = Math.min(0.30, hw * 0.24);
      const edge = V.mix(-hw + rest, hw * 0.94, st.cover), shE = V.mix(-1.5, 1.5, V.cl((edge + hw) / (2 * hw))) - 0.12, sill3 = [0, 1, 2].map(i => sc[i] * Math.sin(el) * 0.075 * [1, 0.9, 0.72][i] * (1 - st.cover * 0.7) + 0.02 * sky.roomC[i]);
      const c0 = [0, 1.30, 0], svp = M.mul(M.ortho(2.3, 0.5, 9.5), M.look(V.add(c0, sun, 5), c0, Math.abs(sun[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]));
      const C = { uVP: cam.vp, uSVP: svp, uCam: cam.e, uSun: sun, uSunC: sc, uSkyC: k3(sky.skyC, dim), uRoomC: sky.roomC, uSillC: sill3, uCur: [shE, 0.20, 0.24], uT: st.t, uTaps: LEVELS[lv].taps, uSh: sm.cmp, uShD: sm.raw, uNoise: T.noise.tex, uSunP: sp, uRes: [W, H], uTw: st.wind };
      // 上傳這一格的植物、水珠
      const p = st.pose, nb = Math.min(MAXB, p.count); bBlade.set(nb === p.count ? p.blades : p.blades.slice(0, nb * 24)); if (nb) { blades.update('i', bBlade, nb * 24); bladesS.update('i', bBlade, nb * 24); }
      tubeD.fill(0); let o = 0; const row = (SIDES + 1) * 9; if (p.tubes[0] && p.tubes[0].kind === 0) { const t = p.tubes[0]; SH.tubeInto(tubeD, 0, t.pts, t.r, SIDES, G.RINGS, t.age, 0); } o = G.RINGS * row; for (const t of p.tubes) { if (t.kind === 0 || o >= tubeD.length) continue; SH.tubeInto(tubeD, o, t.pts, t.r, SIDES, RINGB, t.age, 1); o += RINGB * row; } tubes.update('t', tubeD);
      let nl = 0; const lump = l => { if (nl < MAXL) bLump.set([l[0], l[1], l[2], l[3], l[4], l[5], 0, 0], nl++ * 8); }; p.lumps.forEach(lump); if (st.seed) lump([...st.seed, 0.034, 0.4, 5]); if (nl) lumps.update('i', bLump, nl * 8);
      let nd = 0; for (const d of st.drops || []) if (nd < MAXD) bDrop.set(d, nd++ * 8); if (nd) drops.update('i', bDrop, nd * 8);
      let nm = 0; for (const d of st.motes || []) if (nm < 80) bMote.set(d, nm++ * 8); if (nm) motes.update('i', bMote, nm * 8);
      const pal = PAL[st.dna.pal], canM = st.can && st.can.a > 0.01 ? (() => { const { x, y, z, tilt } = st.can, c = Math.cos(tilt), s = Math.sin(tilt); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1]; })() : null;
      // 1 陰影
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); sm.bind(); gl.clear(gl.DEPTH_BUFFER_BIT); P.stdS.use({ uSVP: svp, uM: I }); pot.draw(); saucer.draw(); if (canM) { P.stdS.set('uM', canM); for (const [, x] of can) x.draw(); } P.tubeS.use({ uSVP: svp }); tubes.draw(); P.bladeS.use({ uSVP: svp }); bladesS.draw(nb);
      // 2 窗外（小畫布）
      gl.disable(gl.DEPTH_TEST); bg.bind(); P.bg.use(C, { uAsp: cam.asp, uCity: sky.lamp, uB0: sky.b0, uB1: sky.b1, uB2: sky.b2, uFol: sky.fol, uLit: sky.lit, uBokA: sky.bokA, uBokB: sky.bokB, uGlowC: sky.glow, uFrame: sky.frame }); tri.draw();
      // 3 主畫面
      main.bind(); gl.clear(gl.DEPTH_BUFFER_BIT); P.copy.use({ uA: bg.tex }); tri.draw(); gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND); P.sill.use(C, { uM: I, uWood: T.wood.tex, uSpots: st.spots || new Float32Array(32) }); sill.draw();
      gl.depthMask(false); P.curt.use(C, { uC: [-hw - 0.15, edge, hw * 2, 0], uGlowC: sky.glow }); curtain.draw(); gl.depthMask(true); gl.disable(gl.BLEND);
      P.pot.use(C, { uM: I, uKind: 1 }); saucer.draw(); P.pot.set('uKind', 0); pot.draw(); P.soil.use(C, { uM: I, uWet: st.wet, uPour: st.pour || [0, 0, 0, 1] }); soil.draw();
      P.lump.use(C, { uWet: st.wet, uPa: pal.a }); grains.draw(MAXL); lumps.draw(nl); const dv = [st.dna.varieg, st.dna.wine, 0]; P.tube.use(C, { uDna: dv }); tubes.draw();
      P.blade.use(C, { uLeaf: T.leaf.tex, uPetal: T.petal.tex, uPa: pal.a, uPb: pal.b, uPc: pal.c, uPv: pal.v, uDna: dv, uGlow: st.glow || 0, uFl: p.flowers[0] ? p.flowers[0].p : [0, 9, 0] }); blades.draw(nb);
      gl.enable(gl.BLEND); if (canM) { P.can.use(C, { uM: canM, uA: st.can.a }); for (const [k, x] of can) { P.can.set('uKind', k); x.draw(); } }
      gl.depthMask(false); if (nd) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); P.drop.use(C, { uBg: bg.tex }); drops.draw(nd); gl.disable(gl.CULL_FACE); }
      if (st.jets && st.jets.n) { jetD.set(st.jets.data); jets.update('j', jetD); P.jet.use(C, { uBg: bg.tex, uA: st.jets.a }); jets.draw(); }
      P.dust.use(C, { uBurst: [0, 0, 0, 0] }); dust.draw(dustN); if (nm) { P.mote.use(C); motes.draw(nm); } gl.depthMask(true); main.resolve();
      // 4 後製
      post.run(main, C, cam, { shafts: LEVELS[lv].sh, shaft: sky.shaft * (1 - st.cover * 0.6), expo: sky.expo, t: st.t, bloom: (st.bloom || 0) * 0.04 + sky.lamp * 0.05 }, { w: W, h: H });
    }
    return {
      draw, resize, setQuality, ray, get level() { return lv; }, get cam() { return cam; }, get dpr() { return dpr; }, gl,
      project(p) { const q = M.app(cam.vp, p); return { x: (q[0] * 0.5 + 0.5) * canvas.clientWidth, y: (0.5 - q[1] * 0.5) * canvas.clientHeight, w: q[3] }; },
      // 指尖在 z 平面上的位置
      onZ(px, py, z) { const d = ray(px, py), t = (z - cam.e[2]) / d[2]; return [cam.e[0] + d[0] * t, cam.e[1] + d[1] * t, z]; },
      sunXY() { const s = last; return { x: (s.sun.x * 0.4 + 0.5) * canvas.clientWidth, y: (0.5 - V.cl(s.sky.sunY + s.sun.y * 0.22, -0.1, 0.92) * 0.5) * canvas.clientHeight }; },
      curtainX() { const hw = cam.tan[0] * (cam.e[2] + 1.02) * 1.02, rest = Math.min(0.30, hw * 0.24), e = V.mix(-hw + rest, hw * 0.94, last.cover); return this.project([e, 1.5, -1.02]).x; },
      coverAt(px) { const hw = cam.tan[0] * (cam.e[2] + 1.02) * 1.02, rest = Math.min(0.30, hw * 0.24); return V.cl((this.onZ(px, canvas.clientHeight * 0.4, -1.02)[0] + hw - rest) / (hw * 1.94 - rest)); },
      info() { const e = gl.getExtension('WEBGL_debug_renderer_info'); return { gpu: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '', W, H, dpr, lv, hdr: K.hdr }; },
    };
  };
})(window);
