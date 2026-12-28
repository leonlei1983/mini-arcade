// 小小水族箱：把每一層依序畫出來、日夜的光、自動降畫質。只讀局面，不改規則
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  const DAY = { L: [-.40, 1, .10], sun: [2.15, 1.88, 1.36], amb: [.17, .36, .42], bnc: [.33, .27, .19], top: [.22, .66, .70], mid: [.007, .118, .192], deep: [.002, .030, .074], fill: [.24, .235, .21], bloom: .26, ray: .50, expo: 1.0, sat: 1.14, fog: 1 };
  const NIGHT = { L: [.30, 1, .02], sun: [.36, .52, .86], amb: [.050, .082, .185], bnc: [.022, .032, .070], top: [.105, .190, .400], mid: [.010, .030, .098], deep: [.0030, .0085, .034], fill: [.075, .098, .165], bloom: 1.0, ray: 1.15, expo: 1.30, sat: 1.06, fog: 1.05 };
  const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  // 畫質等級：畫素比上限、反鋸齒、光束步數、青苔層數、浮粒比例
  const LEVELS = [[2, 4, 11, 9, 1], [1.6, 4, 8, 7, .8], [1.3, 2, 6, 5, .6], [1, 2, 0, 3, .45]];

  T.createRenderer = function (canvas) {
    const G = T.createGL(canvas); if (!G) return null;
    const gl = G.gl, env = T.createEnv(G), plants = T.createPlants(G), fish = T.createFishDraw(G), bits = T.createBits(G), post = T.createPost(G), ubo = new Float32Array(16 + 10 * 4), VP = ubo.subarray(0, 16), rings = new Float32Array(32), fishS = new Float32Array(40);
    let tank = null, level = 0, scene = null, wave = null, flow = null, W = 0, H = 0, cw = 0, ch = 0, cam = null; const R = { level: 0 };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    function camera() {
      const t = tank, eye = cam ? cam.eye : [0, t.camY, t.D], at = cam ? cam.at : [0, t.camY, 0], tn = cam ? cam.tan : t.tan, z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x), n = .1 * t.k, f = 60 * t.k, a = 1 / (tn * t.aspect), b = 1 / tn, c = -(f + n) / (f - n), d = -2 * f * n / (f - n), v = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
      for (let i = 0; i < 4; i++) { VP[i * 4] = a * v[i * 4]; VP[i * 4 + 1] = b * v[i * 4 + 1]; VP[i * 4 + 2] = c * v[i * 4 + 2] + d * v[i * 4 + 3]; VP[i * 4 + 3] = -v[i * 4 + 2]; } return { eye, tn };
    }
    R.resize = function (w, h, tk, lay, field) {
      tank = tk; cw = w; ch = h; const dpr = Math.min(window.devicePixelRatio || 1, LEVELS[level][0]); W = Math.round(w * dpr); H = Math.round(h * dpr); canvas.width = W; canvas.height = H;
      if (scene) scene.free(); scene = G.scene(W, H, LEVELS[level][1]); post.size(W, H);
      if (lay) { env.build(tank, lay); plants.build(tank, lay); if (wave) { wave.free(); flow.free(); } wave = G.tex(field.WX, field.WY, 'r16f'); flow = G.tex(field.FX, field.FY, 'rg16f'); }
    };
    R.setLevel = function (n) { level = R.level = Math.max(0, Math.min(LEVELS.length - 1, n)); R.resize(cw, ch, tank); };
    R.levels = LEVELS.length;
    // 特寫鏡頭（截圖自審用）
    R.closeup = c => { cam = c; };
    R.info = () => ({ W, H, level, hdr: G.hdr, samples: scene.samples, leaves: plants.count, fishTris: fish.tris });
    R.project = (x, y, z) => { const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; return { x: ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * .5 + .5) * cw, y: (.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * .5) * ch }; };
    // 畫面座標 → 某個深度的世界座標
    R.unproject = (px, py, z) => { const d = tank.D - z; return { x: (px / cw * 2 - 1) * tank.tan * tank.aspect * d, y: tank.camY + (1 - py / ch * 2) * tank.tan * d, z }; };
    R.read = () => { const b = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return b[0]; };

    R.draw = function (S, field, time, calm) {
      const n = S.night, E = {}; for (const k in DAY) E[k] = mix(DAY[k], NIGHT[k], n); E.L = norm(E.L); const c = camera(), k = tank.k, Lv = LEVELS[level];
      ubo.set([...c.eye, time, ...E.L, n, ...E.sun, tank.H, ...E.amb, k, ...E.bnc, tank.aspect, ...E.top, E.fog, ...E.mid, 0, ...E.deep, 13.6 * k, S.finger.x, S.finger.y, S.finger.z, S.finger.on ? 1 : 0, 5.2 * k, calm ? 0.35 : 1, G.hdr ? 1 : 1 / 0.35, 0], 16); G.frame(ubo);
      const V = { fill: E.fill, night: n, shells: Lv[3], rays: Lv[2], bloom: E.bloom, rayAmt: E.ray, expo: E.expo, sat: E.sat, calm }, px = H / (2 * c.tn);
      gl.disable(gl.CULL_FACE); post.caustics(time * (calm ? .55 : 1)); wave.upload(field.wave); flow.upload(field.pos);
      for (let i = 0; i < 8; i++) { const r = S.rings[i]; rings.set(r ? [r.x, r.z, r.t, r.a] : [0, 0, -1, 0], i * 4); } fishS.fill(0); S.fish.forEach((f, i) => { if (i < 10) fishS.set([f.x, f.y, f.z, f.len * .42], i * 4); });
      scene.bind(); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); post.caus.tex.bind(0); flow.bind(1);
      gl.depthMask(false); gl.disable(gl.DEPTH_TEST); env.back(); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      for (const f of S.fish) fish.body(f, V); plants.draw(V); env.draw(V, fishS); env.surface(rings);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      for (const f of S.fish.slice().sort((a, b) => a.z - b.z)) fish.fins(f, V);
      bits.food(S.food, px); bits.bubbles(S.bubbles, px); bits.motes(tank, px, Lv[4]); gl.depthMask(true); scene.resolve(); post.finish(scene, wave, V, tank, W, H);
    };
    return R;
  };
})(window);
