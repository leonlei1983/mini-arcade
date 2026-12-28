// 小小水族箱：三種魚的外形（身體剖面曲線、嘴、鰭的輪廓），產生網格。單位＝身長；s 從嘴 0 到尾柄 1，up 向上，side 向側面
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  const N_SP = T.SPINE_N = 22, PI = Math.PI;
  // prof：[s, 背高, 腹深, 半寬]；eye：[s, up, 半徑, 埋進去多少]；lip：[半寬, 開口往下, 往上]
  const SHAPE = {
    veil: {
      prof: [[0, .024, .024, .030], [.022, .056, .046, .052], [.07, .101, .082, .078], [.14, .146, .120, .100], [.24, .182, .160, .115], [.35, .198, .186, .121], [.47, .204, .196, .117], [.6, .180, .170, .098], [.73, .137, .124, .070], [.86, .096, .084, .042], [.95, .078, .070, .027], [1.03, .070, .064, .014]],
      eye: [.128, .030, .050, .34], lip: [.030, .050, .012], pec: [.305, -.055],
    },
    puff: {
      prof: [[0, .022, .022, .040], [.025, .066, .052, .085], [.07, .130, .112, .150], [.14, .205, .190, .220], [.24, .278, .272, .283], [.36, .322, .335, .318], [.49, .318, .345, .312], [.62, .268, .290, .255], [.75, .186, .192, .165], [.86, .115, .112, .085], [.95, .080, .076, .042], [1.02, .070, .066, .022]],
      eye: [.150, .085, .072, .30], lip: [.040, .052, .014], pec: [.37, -.03],
    },
    dart: {
      prof: [[0, .012, .014, .018], [.03, .030, .032, .032], [.08, .054, .060, .048], [.16, .084, .098, .062], [.27, .108, .128, .070], [.4, .116, .138, .070], [.54, .106, .122, .060], [.68, .084, .090, .045], [.82, .060, .060, .029], [.94, .047, .046, .016], [1.02, .043, .042, .009]],
      eye: [.128, .016, .040, .34], lip: [.018, .036, .008], pec: [.29, -.045],
    },
  };
  T.SHAPE = SHAPE;
  // 通過所有控制點的平滑曲線
  function curve(p, c, s) { let i = 0; while (i < p.length - 2 && s > p[i + 1][0]) i++; const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)], h = d[0] - b[0], t = Math.max(0, Math.min(1, (s - b[0]) / h)), m0 = (d[c] - a[c]) / (d[0] - a[0] || 1) * h, m1 = (e[c] - b[c]) / (e[0] - b[0] || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[c] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * d[c] + (t3 - t2) * m1; }
  const top = (k, s) => curve(SHAPE[k].prof, 1, s), bot = (k, s) => curve(SHAPE[k].prof, 2, s), wid = (k, s) => curve(SHAPE[k].prof, 3, s);
  T.eyeSide = k => { const e = SHAPE[k].eye; return wid(k, e[0]) * Math.sqrt(Math.max(0, 1 - (e[1] / top(k, e[0])) ** 2)) - e[2] * e[3]; };

  T.bodyMesh = function (kind) {
    const S = SHAPE[kind], NV = 36, rings = [];
    // 嘴巴裡面往內縮的幾圈，張嘴才看得到
    rings.push([.085, .10, 1], [.075, .6, 1], [.035, .86, 1], [.004, .9, .6]);
    for (let i = 0; i <= 46; i++) rings.push([1.03 * Math.pow(i / 46, 1.35), 1, 0]);
    const P = [], A = [];
    for (const [s, sc, cav] of rings) for (let j = 0; j <= NV; j++) {
      const a = j / NV * 2 * PI, c = Math.cos(a), q = Math.sin(a), ss = cav ? 0 : s, up = c > 0 ? c * top(kind, ss) : c * bot(kind, ss);
      let side = q * wid(kind, ss); if (kind !== 'puff') side *= 1 - .10 * Math.abs(c) ** 3;   // 背腹收成稜
      P.push(s, up * sc, side * sc); A.push(c, a / (2 * PI), cav, Math.max(0, 1 - s / .17) ** 1.5 * (cav && sc < .5 ? .2 : 1));
    }
    const nr = rings.length, w = NV + 1, N = new Float32Array(P.length), g = (i, j) => { const o = (i * w + (j + NV) % NV) * 3; return [P[o], P[o + 1], P[o + 2]]; };
    for (let i = 0; i < nr; i++) for (let j = 0; j <= NV; j++) { const a = g(Math.max(0, i - 1), j), b = g(Math.min(nr - 1, i + 1), j), c = g(i, j - 1), d = g(i, j + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = -Math.hypot(...n) || 1, o = (i * w + j) * 3; N[o] = n[0] / l; N[o + 1] = n[1] / l; N[o + 2] = n[2] / l; }
    // 法線統一朝外
    for (let i = 4; i < nr; i++) for (let j = 0; j <= NV; j++) { const o = (i * w + j) * 3; if (N[o + 1] * P[o + 1] + N[o + 2] * P[o + 2] < 0) { N[o] *= -1; N[o + 1] *= -1; N[o + 2] *= -1; } }
    return { attrs: { aP: [3, P], aN: [3, N], aA: [4, A] }, index: T.gridIndex(nr - 1, NV) };
  };

  // 鰭：fn(r, q) 回傳形狀上的點；r 從根部 0 到邊緣 1，q 沿著根部。kind 0 尾 1 背 2 臀 3 胸（成對）4 腹（成對）
  const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function fins(kind) {
    const S = SHAPE[kind], pec = S.pec, ps = wid(kind, pec[0]) * .93, L = [];
    const both = (k, piv, fn, nr, nq) => { for (const g of [1, -1]) L.push({ k, piv: [piv[0], piv[1], piv[2] * g], g, fn, nr, nq }); };
    if (kind === 'veil') {
      L.push({ k: 0, nr: 34, nq: 40, fn(r, q) { const c = 1 - 2 * q, len = .60 + .68 * bump(q, .12, .20) + .58 * bump(q, .88, .19) - .10 * bump(q, .5, .1), rr = r * len * (1 + .018 * Math.sin(q * 2 * PI * 13)), sp = .062 + .50 * (1 - Math.exp(-2.1 * rr)) * (1 - .22 * rr); return [.955 + rr * (1 - .10 * c * c), c * sp + (c > 0 ? .05 : -.02) * rr, 0]; } });
      L.push({ k: 1, nr: 16, nq: 30, fn(r, q) { const s = .27 + .53 * q, h = (.31 * sm(-.12, .22, q) * (1 - .42 * q) + .05) * (1 + .03 * Math.sin(q * 2 * PI * 12)); return [s + r * (.10 + .42 * q * q + .06 * r), top(kind, s) - .012 + r * h * (1 - .18 * r * q), 0]; } });
      L.push({ k: 2, nr: 18, nq: 22, fn(r, q) { const s = .60 + .29 * q, h = (.20 + .24 * bump(q, .35, .35)) * (1 + .03 * Math.sin(q * 2 * PI * 9)); return [s + r * (.20 + .34 * q), -bot(kind, s) + .012 - r * h * (1 - .2 * r * q), 0]; } });
      both(3, [pec[0], pec[1], ps], (r, q) => { const a = (q - .42) * 1.5, l = .23 * (1 - .35 * Math.abs(q - .35)) * r; return [Math.cos(a) * l, -Math.sin(a) * l * 1.05 + .02 * (.5 - q), 0]; }, 12, 14);
      both(4, [.36, -bot(kind, .36) * .93, .035], (r, q) => { const l = r * (.62 - .26 * q); return [l * (.80 + .1 * q) + .05 * q, -l * (.62 - .25 * r) - .012, (q - .5) * .0]; }, 20, 6);
    } else if (kind === 'puff') {
      L.push({ k: 0, nr: 14, nq: 20, fn(r, q) { const c = 1 - 2 * q, rr = r * (.27 - .05 * c * c) * (1 + .03 * Math.sin(q * 2 * PI * 9)); return [.985 + rr, c * (.062 + rr * .62), 0]; } });
      L.push({ k: 1, nr: 12, nq: 14, fn(r, q) { const s = .66 + .15 * q, h = .19 * (1 - .5 * (q - .35) ** 2 * 4 * .5); return [s + r * (.10 + .08 * q), top(kind, s) - .02 + r * h, 0]; } });
      L.push({ k: 2, nr: 12, nq: 14, fn(r, q) { const s = .69 + .13 * q, h = .16 * (1 - .5 * (q - .35) ** 2 * 2); return [s + r * (.10 + .08 * q), -bot(kind, s) + .02 - r * h, 0]; } });
      both(3, [pec[0], pec[1], ps], (r, q) => { const a = (q - .5) * 2.1, l = .205 * (1 + .03 * Math.sin(q * 2 * PI * 9)) * r; return [Math.cos(a) * l * .95, -Math.sin(a) * l + .05 * (.5 - q), 0]; }, 12, 18);
    } else {
      L.push({ k: 0, nr: 16, nq: 24, fn(r, q) { const c = 1 - 2 * q, e = Math.abs(c), rr = r * (.13 + .21 * Math.pow(e, 1.3)); return [.985 + rr, c * (.043 + rr * .74), 0]; } });
      L.push({ k: 1, nr: 12, nq: 12, fn(r, q) { const s = .42 + .16 * q, h = .20 * (1 - .68 * q); return [s + r * (.13 + .04 * q), top(kind, s) - .008 + r * h, 0]; } });
      L.push({ k: 2, nr: 10, nq: 16, fn(r, q) { const s = .55 + .30 * q, h = .15 * (1 - .72 * q); return [s + r * .10, -bot(kind, s) + .008 - r * h, 0]; } });
      both(3, [pec[0], pec[1], ps], (r, q) => { const a = (q - .4) * 1.1, l = .16 * (1 - .4 * q) * r; return [Math.cos(a) * l, -Math.sin(a) * l, 0]; }, 8, 8);
      both(4, [.42, -bot(kind, .42) * .95, .02], (r, q) => { const l = r * (.12 - .05 * q); return [l * .75 + .03 * q, -l * .8, 0]; }, 6, 5);
    }
    return L;
  }
  T.finMesh = function (kind) {
    const P = [], Tr = [], Tq = [], A = [], B = [], I = []; let base = 0;
    for (const f of fins(kind)) {
      const e = 1e-3, sub = (a, b) => [(a[0] - b[0]) / e, (a[1] - b[1]) / e, (a[2] - b[2]) / e];
      for (let i = 0; i <= f.nr; i++) for (let j = 0; j <= f.nq; j++) { const r = i / f.nr, q = j / f.nq, p = f.fn(r, q); P.push(...p); Tr.push(...sub(f.fn(r + e, q), p)); Tq.push(...sub(f.fn(r, q + e), p)); A.push(r, q, f.k, f.g || 0); B.push(...(f.piv || [0, 0, 0])); }
      for (const x of T.gridIndex(f.nr, f.nq, base)) I.push(x); base += (f.nr + 1) * (f.nq + 1);
    }
    return { attrs: { aP: [3, P], aN: [3, Tr], iA: [3, Tq], aA: [4, A], aB: [3, B] }, index: I };
  };
  T.sphereMesh = function (nu, nv) { const P = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i / nu * PI, b = j / nv * 2 * PI; P.push(Math.cos(a), Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)); } return { attrs: { aP: [3, P] }, index: T.gridIndex(nu, nv) }; };
})(typeof window !== 'undefined' ? window : globalThis);
