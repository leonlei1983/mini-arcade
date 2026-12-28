// 一夫當關：畫面。人海用 InstancedMesh（一種兵一次畫完），走路在顯示卡上算；屍體、碎片、火花、鏡頭震動也在這裡。只讀局面，不改規則
(function (root) {
  'use strict';
  const P = root.Pass = root.Pass || {}, T = root.THREE, C = P.C;

  // 人物材質：part 決定手腳怎麼擺，aI＝(步伐相位, 受擊閃白, 走路幅度, 後座力)
  P.partMaterial = function (th, o) {
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: o.double ? T.DoubleSide : T.FrontSide }), u = m.userData.u = { uT: { value: 0 }, uSpd: { value: o.spd || 9 }, uHip: { value: o.hip || 0.9 }, uSh: { value: o.sh || 1.38 }, uArm: { value: 0 }, uRim: { value: new T.Color(th.rim) }, uRimI: { value: o.rim == null ? 0.55 : o.rim }, uFl: { value: 0 }, uWalk: { value: o.walk || 0 }, uDim: { value: 1 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float part; attribute float glow; varying float vGlow; varying float vFl; uniform float uT,uSpd,uHip,uSh,uArm,uFl,uWalk;
        #ifdef USE_INSTANCING
        attribute vec4 aI;
        #endif
        vec3 pvt(vec3 p, float y, float a){ float c=cos(a), s=sin(a); p.y-=y; return vec3(p.x, p.y*c-p.z*s+y, p.y*s+p.z*c); }`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
        vec4 q=aI;
        #else
        vec4 q=vec4(0.,uFl,uWalk,0.);
        #endif
        float sw=sin(uT*uSpd+q.x)*q.z, an=0.; float pv=uHip; if(part>.5&&part<1.5) an=sw*.62; else if(part>1.5&&part<2.5) an=-sw*.62; else if(part>2.5&&part<3.5){ an=uArm+sw*.08+q.w*.1; pv=uSh; } else if(part>3.5){ an=0.; }
        if(an!=0.) objectNormal=pvt(objectNormal,0.,an); vGlow=glow; vFl=q.y;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        if(an!=0.) transformed=pvt(transformed,pv,an); if(part>3.5) transformed.y+=sin(uT*2.2)*.12*abs(transformed.x)*step(.6,abs(transformed.x));
        transformed.y+=abs(cos(uT*uSpd+q.x))*q.z*.055*uHip; if(part<.5||part>2.5) transformed.z+=q.w*.09;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vFl; uniform vec3 uRim; uniform float uRimI,uDim;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb*vGlow*2.6*uDim; { float rm=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6); totalEmissiveRadiance += uRim*rm*uRimI*uDim; } totalEmissiveRadiance += vec3(1.,.9,.7)*vFl*.6;');
    };
    m.customProgramCacheKey = () => 'part' + (o.double ? 'd' : ''); return m;
  };

  function Crowd(scene, geo, mat, max, shadow) {
    const g = geo.clone(), a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aI', a);
    const m = new T.InstancedMesh(g, mat, max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m); const M = m.instanceMatrix.array; let n = 0;
    return { mesh: m, begin() { n = 0; }, get n() { return n; },
      put(x, y, z, yaw, s, ph, fl, walk, kick) { if (n >= max) return; const o = n * 16, c = Math.cos(yaw) * s, q = Math.sin(yaw) * s; M[o] = c; M[o + 1] = 0; M[o + 2] = -q; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = q; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; const i = n * 4; a.array[i] = ph; a.array[i + 1] = fl; a.array[i + 2] = walk; a.array[i + 3] = kick; n++; },
      mat4(mx, ph, fl) { if (n >= max) return; mx.toArray(M, n * 16); const i = n * 4; a.array[i] = ph; a.array[i + 1] = fl; a.array[i + 2] = 0; a.array[i + 3] = 0; n++; },
      end() { m.count = n; m.instanceMatrix.needsUpdate = true; a.needsUpdate = true; } };
  }
  function Puffs(scene, max, add) {
    const g = new T.BufferGeometry(), pos = new Float32Array(max * 3), dat = new Float32Array(max * 4), sz = new Float32Array(max), A = (n, a, k) => { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }, pA = A('position', pos, 3), dA = A('dat', dat, 4), sA = A('sz', sz, 1), L = [];
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { uH: { value: 800 } }, vertexShader: 'attribute vec4 dat; attribute float sz; varying vec4 v; uniform float uH; void main(){ v=dat; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(sz*uH/-p.z,260.); }', fragmentShader: 'varying vec4 v; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,' + (add ? '.0' : '.25') + ',d)*v.a; if(a<.01) discard; gl_FragColor=vec4(v.rgb,a);\n#include <colorspace_fragment>\n}' });
    const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = add ? 6 : 5; scene.add(o); const c = new T.Color();
    return { m, add(x, y, z, vx, vy, vz, size, grow, life, color, al, gr) { if (L.length >= max) L.shift(); c.set(color); L.push({ x, y, z, vx, vy, vz, size, grow, life, t: 0, r: c.r, g: c.g, b: c.b, al: al == null ? 1 : al, gr: gr || 0 }); },
      step(dt) { let n = 0; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); } } for (const p of L) { p.vy -= p.gr * dt; p.x += p.vx * dt; p.y = Math.max(0.03, p.y + p.vy * dt); p.z += p.vz * dt; const k = p.t / p.life; pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z; dat[n * 4] = p.r; dat[n * 4 + 1] = p.g; dat[n * 4 + 2] = p.b; dat[n * 4 + 3] = p.al * (1 - k) * Math.min(1, k * 12 + 0.35); sz[n] = p.size * (1 + p.grow * k); n++; } g.setDrawRange(0, n); pA.needsUpdate = dA.needsUpdate = sA.needsUpdate = true; } };
  }

  P.createRenderer = function (canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const cam = new T.PerspectiveCamera(52, 1, 0.5, 130), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S3 = new T.Vector3(), V2 = new T.Vector3();
    let W = 1, H = 1, sc = null, th = null, o = {}, time = 0, shake = 0, camX = 0, bodies = [], bits = [], intro = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; r.setPixelRatio(dpr); r.setSize(W, H, false); cam.aspect = W / H; cam.fov = W / H < 0.7 ? 56 : 44; cam.updateProjectionMatrix(); if (o.fire) o.fire.m.uniforms.uH.value = o.smoke.m.uniforms.uH.value = H * dpr * 0.95; }
    function dispose(s) { s.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } if (x.isInstancedMesh) x.dispose(); if (x.shadow && x.shadow.map) x.shadow.map.dispose(); }); }
    function load(key) {
      if (sc) dispose(sc); th = P.THEMES[key]; sc = new T.Scene(); bodies = []; bits = []; o = { env: P.buildScene(sc, th) };
      const mU = P.partMaterial(th, { spd: 13, rim: 0.42 }), mF = P.partMaterial(th, { spd: 8, rim: 0.5 }), mD = P.partMaterial(th, { rim: 0.25 }), mP = P.partMaterial(th, { rim: 0.12 }); mD.userData.u.uDim.value = 0.35;
      const gu = P.models[th.unit](), gf = P.models[th.foe](false), gb = P.models[th.foe](true); o.mats = [mU, mF, mD, mP];
      o.units = Crowd(sc, gu, mU, 330, true); o.foes = Crowd(sc, gf, mF, 340, true); o.bigs = Crowd(sc, gb, mF, 200, true); o.far = Crowd(sc, P.models.low(...th.low), mF, C.MAXFOE + 20, false); o.deadF = Crowd(sc, gf, mD, 170, true); o.deadU = Crowd(sc, gu, mU, 50, true);
      o.cages = Crowd(sc, P.cageGeo(th), mP, 8, true);
      o.gate = new T.Mesh(P.gateGeo(th), P.partMaterial(th, { rim: 0.12 })); o.gate.castShadow = o.gate.receiveShadow = true; const fr = new T.Mesh(P.gateFrameGeo(th), mPx(th)); fr.castShadow = fr.receiveShadow = true; fr.position.set(C.RX + 0.2, 0, -C.GATE_D); sc.add(o.gate, fr);
      const bm = P.partMaterial(th, { spd: 3.4, hip: 2.7, sh: 4.7, walk: 0.5, rim: 0.7, double: true }); o.boss = new T.Mesh(P.models[th.boss](), bm); o.boss.castShadow = true; o.boss.receiveShadow = true; sc.add(o.boss);
      o.mach = new T.Mesh(P.machineGeo(th.machine, th), P.partMaterial(th, { rim: 0.2, sh: 1.2 })); o.mach.castShadow = true; o.mach.visible = false; sc.add(o.mach);
      o.flag = P.makeFlag(th); sc.add(o.flag);
      const sg = new T.OctahedronGeometry(0.5, 0); sg.translate(0, 0, 0); sg.scale(0.06, 0.06, 1); o.shots = new T.InstancedMesh(sg, new T.MeshBasicMaterial({ color: new T.Color(th.shot).multiplyScalar(0.95), transparent: true, opacity: 0.62, depthWrite: false }), 420); o.shots.frustumCulled = false; o.shots.renderOrder = 4; sc.add(o.shots);
      const core = new T.MeshBasicMaterial({ color: new T.Color(th.shot).lerp(new T.Color('#ffffff'), 0.45).multiplyScalar(1.15) }); o.cores = new T.InstancedMesh(sg, core, 420); o.cores.frustumCulled = false; sc.add(o.cores);
      o.bits = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial(), 420); o.bits.castShadow = true; o.bits.frustumCulled = false; for (let i = 0; i < 420; i++) o.bits.setColorAt(i, new T.Color(1, 1, 1)); sc.add(o.bits);
      o.fire = Puffs(sc, 900, true); o.smoke = Puffs(sc, 500, false); intro = 0; camX = 0; shake = 0; resize();
    }
    const mPx = th => P.partMaterial(th, { rim: 0.1 });
    const R = Math.random;
    function bit(x, y, z, vx, vy, vz, s, color, sx) { if (bits.length >= 420) bits.shift(); bits.push({ x, y, z, vx, vy, vz, s, sx: sx || 1, rx: R() * 6, ry: R() * 6, w: (R() - 0.5) * 16, t: 0, life: 1.1 + R() * 0.8, c: new T.Color(color) }); }
    function spark(x, y, z, n, color, p) { for (let i = 0; i < n; i++) o.fire.add(x, y, z, (R() - 0.5) * 7 * p, R() * 6 * p, (R() - 0.2) * 6 * p, 0.16 + R() * 0.14, -0.6, 0.18 + R() * 0.25, color, 1, 12); }
    let shotN = 0, killN = 0;
    function onEvent(e) {
      const z = -e.d;
      if (e.type === 'shot') { if (shotN++ % 2 === 0) o.fire.add(e.x + 0.03, 1.5, z - 0.9, 0, 0, -3, th.snd === 'gun' ? 0.75 : 0.42, 0.4, 0.07, th.shot, 0.8); }
      else if (e.type === 'heavy') { o.fire.add(e.x, 1.4, z - 2, 0, 0, -4, 2.2, 0.6, 0.12, th.shot, 1); for (let i = 0; i < 6; i++) o.smoke.add(e.x + (R() - 0.5), 1.2, z - 1.6, (R() - 0.5) * 2, 1, -2 * R(), 0.8, 1.6, 0.6, '#b8aca0', 0.3); shake = Math.max(shake, 0.12); }
      else if (e.type === 'kill') {
        killN++; const pow = Math.max(-1, Math.min(1, e.dir * 0.15)); bodies.push({ x: e.x, y: 0, z, vx: pow * 3 + (R() - 0.5) * 3, vy: 3.4 + R() * 3.2, vz: -4 - R() * 5, rx: 0, w: -(5 + R() * 7), ry: Math.PI + (R() - 0.5), rz: (R() - 0.5) * 1.5, t: 0, s: e.big ? 1.5 : 1.12 }); if (bodies.length > 165) bodies.shift();
        const y = 1.2; o.fire.add(e.x, y, z + 0.2, 0, 0.5, 0, 1.5, 0.5, 0.1, th.shot, 0.75); for (let i = 0; i < (e.big ? 9 : 3); i++) bit(e.x, y + R() * 0.5, z, (R() - 0.5) * 6, 2 + R() * 4.5, -R() * 5, 0.09 + R() * 0.13, th.debris[i % 3]);
        if (killN % 2 === 0) o.smoke.add(e.x, 0.6, z, (R() - 0.5), 0.8, -0.6, 1.1, 1.4, 0.6 + R() * 0.4, th.snow ? '#e6edf4' : th.ground, 0.38);
      }
      else if (e.type === 'hit') { spark(e.x, e.y, z + 0.15, e.heavy ? 12 : 3, th.shot, e.heavy ? 1.6 : 1); if (e.wood && R() < 0.5) bit(e.x, e.y, z + 0.2, (R() - 0.5) * 5, 2 + R() * 3, 2 + R() * 3, 0.1 + R() * 0.1, th.wood, 2.4); }
      else if (e.type === 'spark') spark(e.x, 1.2, z + 0.2, 2, th.shot, 0.7);
      else if (e.type === 'cage') { for (let i = 0; i < 26; i++) bit(e.x + (R() - 0.5) * 4, 0.4 + R() * 2, z, (R() - 0.5) * 9, 3 + R() * 6, (R() - 0.3) * 8, 0.12 + R() * 0.1, i % 4 ? th.wood : '#8b6a3a', 5); dust(e.x, z, 10, 3); shake = Math.max(shake, 0.22); }
      else if (e.type === 'gate') { for (let i = 0; i < 90; i++) bit(e.x + (R() - 0.5) * 6, R() * 4.2, z, (R() - 0.5) * 11, 3 + R() * 8, (R() - 0.25) * 13, 0.16 + R() * 0.32, i % 4 ? th.door : th.door2, 1 + R() * 3); dust(e.x, z, 34, 6); spark(e.x, 2, z, 40, th.torch, 2); shake = 0.75; }
      else if (e.type === 'fall') { bodies.push({ u: 1, x: e.x, y: 0, z, vx: (R() - 0.5) * 5, vy: 3 + R() * 3, vz: 3 + R() * 4, rx: 0, w: 5 + R() * 5, ry: (R() - 0.5), rz: (R() - 0.5) * 1.4, t: 0, s: 1.12 }); }
      else if (e.type === 'smash') { dust(e.x, z, 26, 4.5); spark(e.x, 0.6, z, 26, th.glow, 2); for (let i = 0; i < 22; i++) { const a = R() * 6.28; bit(e.x + Math.cos(a), 0.2, z + Math.sin(a), Math.cos(a) * 6, 4 + R() * 5, Math.sin(a) * 6, 0.12 + R() * 0.2, th.ground2); } shake = 0.9; }
      else if (e.type === 'win') { o.bossDead = { t: 0, x: e.x, d: e.d }; shake = 1.3; spark(e.x, 4, z, 90, th.glow, 3); dust(e.x, z, 40, 7); }
    }
    function dust(x, z, n, w) { for (let i = 0; i < n; i++) o.smoke.add(x + (R() - 0.5) * w, 0.3 + R() * 1.6, z + (R() - 0.5) * 2, (R() - 0.5) * 4, 0.8 + R() * 1.6, (R() - 0.3) * 3, 1.3 + R() * 1.4, 1.5, 0.8 + R() * 0.7, th.snow ? '#eef3f8' : th.ground, 0.5); }

    function draw(g, dt, demo) {
      time += dt; intro += dt; for (const m of o.mats) m.userData.u.uT.value = time;
      const n = g.units.length; o.units.begin();
      for (const u of g.units) { const mv = Math.min(1, Math.abs(g.lead) * 0.16 + (u.run ? 1 : 0)); o.units.put(u.x, 0, -u.d, u.run ? Math.atan2(u.x - g.x, -u.d) * 0.8 : -g.lead * 0.022, 1.12, u.id * 1.7, 0, mv, u.kick); }
      // 囚車裡的人、大門後等著的援軍
      const cg = g.cage; o.cages.begin();
      for (let k = 0; k < 6; k++) { const d = cg.d + k * 4.2, i = cg.i + k, q = C.CAGES[Math.min(i, C.CAGES.length - 1)][1]; o.cages.put(C.LX + (k ? 0 : Math.sin(time * 60) * 0.06 * cg.flash), 0, -d, 0, 1, 0, k ? 0 : cg.flash * 0.16, 0, 0); for (let j = 0; j < q; j++) o.units.put(C.LX + (j - (q - 1) / 2) * (3.4 / Math.max(3, q)), 0.5, -d + (j % 2 ? 0.35 : -0.25), Math.PI + Math.sin(time + j + i) * 0.4, 1.0, j * 2 + i, 0, 0.12, 0); }
      const gt = g.gate; o.gate.visible = !!gt;
      if (gt) { const up = Math.max(0, gt.wait) / 1.6; o.gate.position.set(C.RX + 0.2 + Math.sin(time * 70) * 0.05 * gt.flash, up * up * 5, -gt.d); const u = o.gate.material.userData.u; u.uFl.value = gt.flash * 0.05; const q = C.GATES[gt.i]; if (q.men) for (let j = 0; j < q.men; j++) o.units.put(C.RX + ((j % 7) - 3) * 0.82 + 0.2, 0, -(gt.d + 2.2 + Math.floor(j / 7) * 1.0), Math.PI, 1.12, j, 0, 0.1, 0); }
      const mc = g.machine || (gt && C.GATES[gt.i].machine ? { x: C.RX, d: gt.d + 3.2, kick: 0 } : null); o.mach.visible = !!mc; if (mc) { o.mach.position.set(mc.x, 0, -mc.d + mc.kick * 0.25); o.mach.scale.setScalar(1.25); }
      o.units.end(); o.cages.end();
      o.foes.begin(); o.bigs.begin(); o.far.begin(); const near = Math.min(27, Math.max(17, P.front(g) + 7)); for (const e of g.foes) (e.d > near || (e.big ? o.bigs.n > 195 : o.foes.n > 335) ? o.far : e.big ? o.bigs : o.foes).put(e.x, 0, -e.d, Math.PI + (e.d < 24 ? Math.atan2(-(g.x - e.x), e.d + 4) * -0.8 : 0), e.big ? 1.5 : 1.12, e.ph, e.flash, g.result === 'win' ? 0 : 1, 0); o.foes.end(); o.bigs.end(); o.far.end();
      // 屍體：被打飛、落地、沉下去
      o.deadF.begin(); o.deadU.begin();
      for (let i = bodies.length - 1; i >= 0; i--) { const b = bodies[i]; b.t += dt; if (b.t > 2.1) { bodies.splice(i, 1); continue; } b.vy -= 17 * dt; b.y += b.vy * dt; if (b.y <= 0.12) { b.y = 0.12; b.vy = 0; b.vx *= 0.86; b.vz *= 0.86; b.w *= 0.8; const to = Math.round(b.rx / Math.PI - 0.5) * Math.PI + Math.PI / 2; b.rx += (to - b.rx) * Math.min(1, dt * 12); } b.x += b.vx * dt; b.z += b.vz * dt; b.rx += b.w * dt; E.set(b.rx, b.ry, b.rz, 'YXZ'); Q.setFromEuler(E); const sink = Math.max(0, b.t - 1.3) * 0.8; V.set(0, -0.8 * b.s, 0).applyQuaternion(Q); M4.compose(V.set(V.x + b.x, V.y + b.y + 0.8 * b.s * Math.abs(Math.cos(b.rx)) + 0.1 - sink, V.z + b.z), Q, S3.setScalar(b.s)); (b.u ? o.deadU : o.deadF).mat4(M4, 0, Math.max(0, 1 - b.t * 9)); }
      o.deadF.end(); o.deadU.end();
      let k = 0; for (const s of g.shots) { if (k >= 420) break; const L = th.shotLen * (s.heavy ? 1.7 : 1), w = s.heavy ? 3.2 : 1; Q.setFromEuler(E.set(0.02, -s.vx / C.BSPD, 0)); M4.compose(V.set(s.x, 1.35, -s.d + L / 2), Q, S3.set(w * 2.6, w * 2.6, L * 1.9)); o.shots.setMatrixAt(k, M4); M4.compose(V.set(s.x, 1.35, -s.d + L * 0.3), Q, S3.set(w * 0.95, w * 0.95, L * 1.35)); o.cores.setMatrixAt(k, M4); k++; } o.shots.count = o.cores.count = k; o.shots.instanceMatrix.needsUpdate = o.cores.instanceMatrix.needsUpdate = true;
      k = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vy -= 18 * dt; b.y += b.vy * dt; if (b.y < b.s * 0.4) { b.y = b.s * 0.4; b.vy *= -0.32; b.vx *= 0.7; b.vz *= 0.7; b.w *= 0.6; } b.x += b.vx * dt; b.z += b.vz * dt; b.rx += b.w * dt; const q = b.s * Math.min(1, (b.life - b.t) * 4); M4.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.rx, b.ry, b.rx * 0.6)), S3.set(q * b.sx, q, q)); o.bits.setMatrixAt(k, M4); o.bits.setColorAt(k, b.c); k++; } o.bits.count = k; o.bits.instanceMatrix.needsUpdate = true; o.bits.instanceColor.needsUpdate = true;
      const B = g.boss, bu = o.boss.material.userData.u; bu.uT.value = time; bu.uFl.value = B.flash * 0.09; const stand = B.swing > 0; bu.uWalk.value = stand || g.result ? 0.05 : 0.5; bu.uArm.value = stand ? -Math.sin(Math.min(1, (1 - B.swing) * 1.25) * Math.PI) * 0.9 - (B.swing > 0.8 ? 0.3 : 0) : B.cd < 0.55 && B.d < 14 ? -2.1 * (1 - B.cd / 0.55) : -0.08; // 舉手→砸下
      o.boss.position.set(B.x, 0, -B.d); o.boss.rotation.set(0, (g.x - B.x) * 0.03, 0); if (o.bossDead) { const q = o.bossDead; q.t += dt; const f = Math.min(1, q.t / 1.1); o.boss.rotation.x = -f * f * 1.5; o.boss.position.y = -Math.max(0, q.t - 1.4) * 1.1; if (q.t < 1.4 && R() < 0.5) spark(B.x + (R() - 0.5) * 3, 1 + R() * 4 * (1 - f), -B.d - f * 3, 5, th.glow, 1.5); }
      const fr = P.radius(g); o.flag.position.set(g.x + fr * 0.8 + 0.5, 0, demo ? -3.5 : fr * 0.55 + 0.3); o.flag.scale.setScalar(demo ? 0.9 : 0.82); o.flag.wave(time, g.lead); o.flag.rotation.z = -g.lead * 0.012; o.flag.visible = n > 0;
      // 環境：火把、雪、火星
      for (const t of o.env.torches) { t.l.intensity = 60 * (0.8 + 0.2 * Math.sin(time * 13 + t.x) * Math.sin(time * 7.3)); if (!th.snow && R() < dt * 14) o.fire.add(t.x + (R() - 0.5) * 0.3, 3.7, -22, (R() - 0.5) * 0.6, 1.6 + R(), 0, 0.5, -0.5, 0.6, th.torch, 0.7, -1); }
      if (R() < dt * (th.snow ? 60 : 22)) { const x = camX + (R() - 0.5) * 24, z = 5 - R() * 34; if (th.snow) o.smoke.add(x, 9, z, -1, -3.2, 0.5, 0.09, 0, 2.7, '#ffffff', 0.9); else o.fire.add(x, 0.2, z, 0.5, 1 + R() * 1.4, 0.3, 0.1, -0.3, 2.4, th.lava ? '#ff7a2a' : '#ffc27a', 0.75, -0.2); }
      o.fire.step(dt); o.smoke.step(dt);
      // 鏡頭：跟著隊伍左右；人多就退後一點
      camX += (g.x - camX) * Math.min(1, dt * 7); shake = Math.max(0, shake - dt * 1.8); const zf = 1 + Math.min(0.28, Math.sqrt(n) * 0.022), sk = shake * shake * 0.5, wide = W / H > 0.7 ? 0.93 : 1;
      if (demo) { const a = time * 0.13; cam.position.set(Math.sin(a) * 3, 4.6, 8.4); cam.lookAt(Math.sin(a) * 1.4, 1.9, -9); }
      else { V.set(camX * 0.9 + (R() - 0.5) * sk, 11.2 * zf * wide + (R() - 0.5) * sk, 11.4 * zf * wide + (R() - 0.5) * sk); const q = Math.max(0, 1 - intro / 1.1); V2.set(camX * 0.95, 0.4, -10.5); cam.position.set(V.x, V.y - q * q * 6, V.z - q * q * 2); cam.lookAt(V2); }
      const sx = camX * 0.8; o.env.sun.position.set(sx + 7, 26, 9); o.env.sun.target.position.set(sx, 0, -8);
      r.render(sc, cam);
    }
    const p = (x, y, d) => { V.set(x, y, -d).project(cam); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, on: V.z < 1 && Math.abs(V.x) < 1.15 }; };
    window.addEventListener('resize', resize);
    return { load, draw, onEvent, resize, project: p, unitsPerPx: () => 2 * Math.tan(cam.fov / 2 * Math.PI / 180) * 16 * cam.aspect / W, setQuality(q) { dpr = Math.min(q, window.devicePixelRatio || 1); resize(); }, info: () => ({ ...r.info.render, dpr }) };
  };
})(window);
