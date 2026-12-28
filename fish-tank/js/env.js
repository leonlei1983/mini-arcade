// 小小水族箱：不會動的景（沙地、青苔圓石、金繕陶罐）、水面底面、遠處水色
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {}, c = T.v3;
  const VS = T.GLSL_FRAME + `in vec3 aP,aN; in vec4 aA; out vec3 vW,vN; out vec4 vA; void main(){ vW=aP; vN=aN; vA=aA; gl_Position=uVP*vec4(aP,1.); }`;
  // 沙地上的接觸陰影：石頭、罐子固定；魚的影子沿著光的方向落下來
  const SHADE = `
uniform vec4 uBlob[14]; uniform vec4 uFishS[10]; uniform vec4 uFoot[12];
float contact(vec3 p){ float a=1.; for(int i=0;i<14;i++){ vec4 b=uBlob[i]; if(b.w<=0.)continue; float d=length((p.xz-b.xz)*vec2(1.,1.15))/b.w; a*=1.-.62*smoothstep(1.55,.55,d); } for(int i=0;i<12;i++){ vec4 b=uFoot[i]; if(b.w<=0.)continue; float d=length((p.xz-b.xz)*vec2(1.,1.35))/b.w; a*=1.-.60*smoothstep(1.2,.1,d); } return a; }
float shadow(vec3 p){ float a=1.; for(int i=0;i<14;i++){ vec4 b=uBlob[i]; if(b.w<=0.)continue; vec3 q=p-b.xyz; float t=max(-dot(q,uL.xyz),0.); float d=length(q+uL.xyz*t)/b.w; a*=1.-.70*smoothstep(1.12,.55,d)*step(.001,t); }
 for(int i=0;i<10;i++){ vec4 b=uFishS[i]; if(b.w<=0.)continue; float h=max(b.y-p.y,0.); vec2 q=p.xz+uL.xz/uL.y*h-b.xz; float soft=1.+h*.16/KK; float d=length(q*vec2(.62,1.25))/(b.w*soft); a*=1.-.50*smoothstep(1.2,.1,d)/soft; } return a; }`;
  const SAND_FS = T.GLSL + SHADE + `
in vec3 vW,vN; in vec4 vA; out vec4 o; uniform vec3 uFill;
void main(){ vec3 V=normalize(uCam.xyz-vW); vec2 p=vW.xz/KK; float fw=length(fwidth(p));
 // 沙紋、沙粒：遠了就淡掉，不會閃
 float rp=n2(p*1.1)*2.2; float rph=p.y*5.2+sin(p.x*1.3+rp)*1.3+rp; float rk=smoothstep(.35,.03,fw*5.)*.9; vec3 N=normalize(vN+vec3(sin(p.x*2.+rp)*.03,0.,cos(rph)*.15*rk*smoothstep(.25,.7,n2(p*.55+4.))));
 float g1=h21(floor(p*62.)), g2=n2(p*34.), g3=n2(p*88.); float gk=smoothstep(.055,.008,fw);
 vec3 a=mix(${c(0xd9bd92)},${c(0xf1dfc0)},fbm(p*1.7)); a=mix(a,${c(0xb58f66)},smoothstep(.55,.85,fbm(p*.8+9.))*.45);
 a*=1.+gk*((g2-.5)*.34+(g3-.5)*.40+(g1-.5)*.16); 
 // 零星小石粒
 vec2 g=p*9., id=floor(g); float pb=h21(id+2.1); vec2 pc=vec2(h21(id+5.),h21(id+8.))*.5+.25; float pr=.10+.17*h21(id+3.3); float pd=length((g-id-pc)*vec2(1.,1.5))/pr; float pm=step(.80,pb)*smoothstep(1.,.8,pd)*gk;
 vec3 pcol=mix(${c(0x8a7663)},${c(0xf6ead6)},h21(id+11.)); a=mix(a,pcol,pm); a*=1.-step(.80,pb)*smoothstep(1.7,1.,pd)*(1.-pm)*.35*gk; N=normalize(N+pm*vec3((g-id-pc).x,0.,(g-id-pc).y)/pr*.6);
 float ao=contact(vW), sh=shadow(vW)*mix(.45,1.,ao); vec3 sun=sunAt(vW,0.); float nl=clamp(dot(N,uL.xyz),0.,1.);
 vec3 col=a*(ambAt(N)*.72*ao+sun*nl*sh*1.05+uFill*.25*ao); 
 float gl=smoothstep(.985,1.,g1)*gk*pow(max(dot(N,normalize(uL.xyz+V)),0.),4.); col+=sun*gl*.8*sh;
 o=vec4(haze(col,vW),distA(vW)); }`;
  // 石頭＋青苔。uShell>0 時是苔的絨毛層
  const ROCK_VS = T.GLSL_FRAME + `in vec3 aP,aN; in vec4 aA; out vec3 vW,vN,vB; out vec4 vA; out float vH; uniform float uShells; uniform vec4 uRock;
void main(){ float h=uShells>0.?(float(gl_InstanceID)+1.)/uShells:0.; float m=aA.x; vec3 p=aP+aN*h*.085*KK*m+vec3(sin(TT*.9+aP.x*3.),0.,cos(TT*.7+aP.z*3.))*h*h*.012*KK*SWAY; vW=p; vN=aN; vB=aP; vA=aA; vH=h; gl_Position=uVP*vec4(p,1.); }`;
  const ROCK_FS = T.GLSL + SHADE + `in vec3 vW,vN,vB; in vec4 vA; in float vH; out vec4 o; uniform vec4 uRock; uniform vec3 uFill;
void main(){ vec3 N=normalize(vN),V=normalize(uCam.xyz-vW), b=vB/KK; float m=vA.x, n=fbm3(b*2.3+uRock.x), f=n3(b*17.), nl=dot(N,uL.xyz); vec3 sun=sunAt(vW,.4), col; float ao=mix(.34,1.,smoothstep(0.,.55,vA.y));
 float mn=n3(b*5.5+uRock.x);
 if(vH>0.){ float r=n3(b*62.)*.62+n3(b*31.+4.)*.38; if(m<.04||smoothstep(.22,.74,r)*smoothstep(.0,.45,m)*1.12<vH) discard;
  vec3 a=mix(${c(0x173a1c)},${c(0x86a83e)},clamp(vH*.72+mn*.35-.16,0.,1.)); a=mix(a,${c(0xb3aa4c)},smoothstep(.55,.8,n)*.55*vH); float back=pow(1.-max(dot(N,V),0.),2.);
  col=a*(ambAt(N)*(.30+.7*vH)*ao+sun*clamp((nl+.35)/1.35,0.,1.)*(.35+.75*vH)+uFill*.35)+a*sun*back*.35*vH; }
 else { vec3 a=mix(${c(0x4d5560)},${c(0xa9a39a)},uRock.y); a=mix(a,a*vec3(1.25,1.08,.86),smoothstep(.35,.7,n)); a*=.72+.55*n; a*=1.+(f-.5)*.30; float sp=n3(b*46.); a=mix(a,vec3(.72,.70,.66),smoothstep(.76,.86,sp)*.55); a=mix(a,a*.35,smoothstep(.24,.14,sp)*.6);
  float vein=abs(n3(b*vec3(1.4,3.6,1.4)+uRock.x*2.)-.5); a=mix(a,vec3(.75,.74,.70),smoothstep(.030,.008,vein)*.35*uRock.y);
  a=mix(a,${c(0x2c4a1e)},smoothstep(.0,.35,m+ (mn-.5)*.25)*.92); N=normalize(N+(vec3(n3(b*9.),n3(b*9.+5.),n3(b*9.+11.))-.5)*.35);
  nl=dot(N,uL.xyz); vec3 H=normalize(uL.xyz+V); col=a*(ambAt(N)*ao+sun*clamp((nl+.12)/1.12,0.,1.)+uFill*.42*max(dot(N,V),0.)*ao); col+=(sun*pow(max(dot(N,H),0.),22.)*.16+uFill*.10*pow(max(dot(N,normalize(V+vec3(-.4,.5,.6))),0.),14.))*(1.-m); }
 col+=uAmb.rgb*pow(1.-max(dot(N,V),0.),4.)*.25*ao; o=vec4(haze(col,vW),distA(vW)); }`;
  // 陶罐：青瓷釉、細開片、金繕裂紋、露胎的罐口
  const JAR_FS = T.GLSL + SHADE + `in vec3 vW,vN; in vec4 vA; out vec4 o; uniform vec3 uFill;
vec2 crack(vec2 g){ vec2 id=floor(g); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=id+vec2(x,y); vec2 w=vec2(mod(q.x,7.),q.y); vec2 o=vec2(h21(w+1.3),h21(w+9.1))*.86+.07; float d=length(g-q-o); if(d<a){b=a;a=d;} else if(d<b) b=d; } return vec2(b-a,a); }
void main(){ vec3 N=normalize(vN),V=normalize(uCam.xyz-vW); float in_=vA.w, u=vA.x, th=vA.y; if(dot(N,V)<0.&&in_>.5) N=-N;
 float n=fbm(vec2(th*9.,u*5.)); vec2 g=vec2(th*7.,u*2.7)+(vec2(n2(vec2(th*21.,u*9.)),n2(vec2(th*21.+5.,u*9.)))-.5)*.34; vec2 k=crack(g); float fw=fwidth(k.x); float zone=smoothstep(.30,.42,n2(vec2(th*4.+1.7,u*2.2+.4))+.10); float gold=smoothstep(.066+fw,.040,k.x)*zone*(1.-in_);
 vec3 a=mix(${c(0x9cc7b2)},${c(0xc4decb)},smoothstep(.25,.70,n)); a=mix(a,${c(0x4e9486)},smoothstep(.035,.0,abs(u-.735))*.85+smoothstep(.010,.004,abs(u-.60))*.7+smoothstep(.008,.003,abs(u-.575))*.55);
 vec2 k2=crack(vec2(th*28.,u*11.)); a*=1.-.16*smoothstep(.05,.0,k2.x)*(1.-in_);
 float rim=smoothstep(.955,.975,u); a=mix(a,${c(0xa9774d)},rim); a=mix(a,mix(vec3(.02,.035,.04),vec3(.36,.36,.29),smoothstep(.45,1.,u)),in_*.92);
 float moss=smoothstep(.62,.74,fbm3(vW/KK*2.6)*.75+(n3(vW/KK*11.)-.5)*.22+smoothstep(.45,-.1,vA.z)*.30-in_*.6-gold*.5); moss*=(1.-rim*.5); a=mix(a,${c(0x4b6b2c)}*(.55+.9*n3(vW/KK*34.)),moss*.80);
 a=mix(a,${c(0xe8a93c)},gold*(1.-moss));
 float gm=gold*(1.-moss), gloss=(1.-moss)*(1.-rim*.85)*(1.-in_*.8); N=normalize(N+gm*(vec3(n3(vW/KK*24.),n3(vW/KK*24.+3.),n3(vW/KK*24.+8.))-.5)*.5);
 float nl=dot(N,uL.xyz), ao=mix(.35,1.,smoothstep(-.1,.8,vA.z))*(1.-in_*.55); vec3 sun=sunAt(vW,.5)*(in_>.5?.18:1.);
 vec3 col=a*(ambAt(N)*ao+sun*clamp((nl+.15)/1.15,0.,1.)+uFill*.55*max(dot(N,V),0.)*ao);
 vec3 R=reflect(-V,N); float fr=.045+.55*pow(1.-max(dot(N,V),0.),4.); vec3 env=water(R)+uTop.rgb*smoothstep(.55,.9,R.y)*1.2; col+=env*mix(fr,1.,gm*.55)*gloss*mix(vec3(1.),vec3(1.,.72,.30),gm)*ao;
 vec3 H=normalize(uL.xyz+V),H2=normalize(normalize(vec3(-.45,.6,1.))+V); col+=(sun*pow(max(dot(N,H),0.),90.)*1.1+uFill*pow(max(dot(N,H2),0.),120.)*2.4)*gloss*mix(vec3(1.),vec3(1.,.8,.45),gm);
 o=vec4(haze(col,vW),distA(vW)); }`;
  // 水面：從下往上看。斜看是整片反射（暗），波的斜度夠大時才看得到上面的亮光
  const SURF_FS = T.GLSL + T.GLSL_WAVE + `in vec3 vW,vN; in vec4 vA; out vec4 o; uniform vec4 uRing[8];
void main(){ vec3 d=normalize(vW-uCam.xyz); vec2 q=vW.xz/TILE; vec3 w=waves(q,TT*SWAY_T), w2=waves(q*2.7+vec2(.37,.11),TT*SWAY_T*1.5+3.); vec2 s=w.yz*.105+w2.yz*.060;
 for(int i=0;i<8;i++){ vec4 r=uRing[i]; if(r.z<0.)continue; vec2 v=vW.xz-r.xy; float l=length(v)/KK, ph=l-r.z*1.15; s+=v/max(l*KK,.05)*sin(ph*13.)*exp(-ph*ph*7.)*r.w*exp(-r.z*.9)*.55; }
 vec3 n=normalize(vec3(-s.x,-1.,-s.y)); float dist=length(vW-uCam.xyz)/KK; 
 vec3 rf=refract(d,n,1.33); vec3 rl=reflect(d,n); 
 // 反射：看到的是缸裡的水色與亮沙；折射：天光，越靠近光源越亮
 vec3 below=water(vec3(rl.x,rl.y*.9-.02,rl.z)); below=mix(below,uMid.rgb*1.1,.45); float sl=dot(s,normalize(vec2(-uL.x,.55)));
 vec3 col=below*.92+uTop.rgb*smoothstep(-.02,.34,sl)*.42; 
 float open=smoothstep(.0,.12,dot(rf,rf))*smoothstep(-.02,.14,rf.y); vec3 sky=uTop.rgb*1.15+uSun.rgb*.42*pow(max(dot(normalize(rf+1e-4),normalize(vec3(uL.x*1.1,uL.y*.9,-.75))),0.),5.); col=mix(col,sky,open*.85);
 float spark=pow(max(sl+.18,0.)*1.7,7.); col+=uSun.rgb*min(spark,1.6)*.55*exp(-pow((vW.x/KK-uL.x*2.2)/3.4,2.)); col+=uTop.rgb*w.x*.05;
 o=vec4(haze(col,vW),distA(vW)); }`.replace(/SWAY_T/g, '(.55+.45*SWAY)');
  const BACK_VS = T.GLSL_FRAME + `out vec3 vD; uniform vec4 uRay; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; vD=vec3(p*uRay.xy,-1.); gl_Position=vec4(p,1.,1.); }`;
  const BACK_FS = T.GLSL + `in vec3 vD; out vec4 o; void main(){ vec3 d=normalize(vD); vec3 col=water(d); 
 // 遠處模糊的山形剪影，讓水看起來有深度
 float x=vD.x*3.1, h1=-.150+.055*fbm(vec2(x*1.1+3.,1.))+.10*n2(vec2(x*.7+8.,3.)), y=vD.y; float m=smoothstep(.055,-.05,y-h1); col=mix(col,col*vec3(.52,.68,.74),m*.55); o=vec4(col,1.); }`;

  function icosphere(n) { const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(a => a / l); }), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; for (let k = 0; k < n; k++) { const m = new Map(), G = [], mid = (a, b) => { const key = a < b ? a * 65536 + b : b * 65536 + a; if (m.has(key)) return m.get(key); const v = [0, 1, 2].map(i => V[a][i] + V[b][i]), l = Math.hypot(...v); V.push(v.map(x => x / l)); m.set(key, V.length - 1); return V.length - 1; }; for (const [a, b, d] of F) { const x = mid(a, b), y = mid(b, d), z = mid(d, a); G.push([a, x, z], [b, y, x], [d, z, y], [x, y, z]); } F = G; } return { V, F }; }
  // 平滑雜訊（JS 版，捏石頭外形用）
  function noise3(x, y, z) { const h = (a, b, d) => { const s = Math.sin(a * 127.1 + b * 311.7 + d * 74.7) * 43758.5453; return s - Math.floor(s); }, ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), f = v => v * v * (3 - 2 * v), u = f(x - ix), v = f(y - iy), w = f(z - iz), l = (a, b, t) => a + (b - a) * t; return l(l(l(h(ix, iy, iz), h(ix + 1, iy, iz), u), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), u), v), l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), u), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), u), v), w); }
  function normals(P, I) { const N = new Float32Array(P.length); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[d] - P[a], P[d + 1] - P[a + 1], P[d + 2] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const o of [a, b, d]) { N[o] += n[0]; N[o + 1] += n[1]; N[o + 2] += n[2]; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }

  T.createEnv = function (G) {
    const pSand = G.program(VS, SAND_FS, 'sand'), pRock = G.program(ROCK_VS, ROCK_FS, 'rock'), pJar = G.program(VS, JAR_FS, 'jar'), pSurf = G.program(VS, SURF_FS, 'surface'), pBack = G.program(BACK_VS, BACK_FS, 'back');
    const ico = icosphere(4); let sand, rocks = [], jar, surf, blobs, foot, tk;
    return {
      build(tank, lay) {
        tk = tank; for (const m of [sand, jar, surf, ...rocks.map(r => r.m)]) if (m) m.free();
        const { k, hw, ground, H } = tank;
        { // 沙地
          const nz = 70, nx = 60, P = [], z0 = 3.2 * k, z1 = -13 * k; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const z = z0 + (z1 - z0) * Math.pow(i / nz, 1.15), w = hw(z) * 1.25 + 0.5, x = (j / nx * 2 - 1) * w; let y = ground(x, z); for (const r of lay.rocks) { const d = Math.hypot(x - r.x, z - r.z) / (r.r * 1.5); y += 0.13 * r.r * Math.exp(-d * d * 1.6); } { const d = Math.hypot(x - lay.jar.x, z - lay.jar.z) / (lay.jar.r * 1.5); y += 0.2 * k * Math.exp(-d * d * 1.5); } P.push(x, y, z); }
          const I = T.gridIndex(nz, nx), N = normals(P, I); if (N[1] < 0) for (let i = 0; i < N.length; i++) N[i] *= -1; sand = G.mesh({ aP: [3, P], aN: [3, N], aA: [4, new Float32Array(P.length / 3 * 4)] }, I);
        }
        rocks = lay.rocks.map(r => {
          const P = [], A = [], s = r.seed * 7.31; for (const v of ico.V) { const a = noise3(v[0] * 1.3 + s, v[1] * 1.3, v[2] * 1.3), b = noise3(v[0] * 3 + s, v[1] * 3 + 4, v[2] * 3), e = 0.74 + 0.42 * a + 0.12 * b; P.push(r.x + v[0] * e * r.r * r.sx, r.y + r.r * r.sy * 0.22 + v[1] * e * r.r * r.sy, r.z + v[2] * e * r.r * r.sz); }
          const I = [].concat(...ico.F), N = normals(P, I); for (let i = 0; i < ico.V.length; i++) { const o = i * 3, up = N[o + 1], n = noise3(P[o] / k * 1.6 + s, P[o + 1] / k * 1.6, P[o + 2] / k * 1.6), n2 = noise3(P[o] / k * 5 + s, P[o + 1] / k * 5, P[o + 2] / k * 5), m = Math.max(0, Math.min(1, (up * 0.95 + (n - 0.5) * 1.7 + (n2 - 0.5) * 0.7 - 0.62 + r.moss * 0.42) * 2.4)) * (r.moss > 0.05 ? 1 : 0); A.push(m, (P[o + 1] - r.y) / (r.r * 0.9), 0, 0); }
          return { r, m: G.mesh({ aP: [3, P], aN: [3, N], aA: [4, A] }, I) };
        });
        { // 陶罐：轉出來的剖面＋手作的不圓，斜躺半埋在沙裡
          const J = lay.jar, out = [[0, .02], [.05, .30], [.12, .47], [.22, .66], [.34, .79], [.46, .83], [.58, .76], [.67, .63], [.735, .53], [.79, .485], [.86, .49], [.93, .55], [.985, .61], [1.0, .62]], prof = []; const M = 72, smp = (a, t) => { let i = 0; while (i < a.length - 2 && t > a[i + 1][0]) i++; const p = a[Math.max(0, i - 1)], b = a[i], d = a[i + 1], e = a[Math.min(a.length - 1, i + 2)], x = Math.min(1, (t - b[0]) / (d[0] - b[0])); return 0.5 * (2 * b[1] + (d[1] - p[1]) * x + (2 * p[1] - 5 * b[1] + 4 * d[1] - e[1]) * x * x + (3 * b[1] - p[1] - 3 * d[1] + e[1]) * x * x * x); };
          for (let i = 0; i <= 60; i++) prof.push([i / 60, smp(out, i / 60), i / 60, 0]); prof.push([1.012, .595, .99, 0], [1.005, .565, .98, 0]); for (let i = 60; i >= 6; i--) prof.push([i / 60 - .01, Math.max(.02, smp(out, i / 60) - .07), i / 60, 1]);
          const P = [], A = [], nm = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ax = nm([-0.80, 0.42, 0.46]), e1 = nm(cr([0, 1, 0], ax)), e2 = cr(ax, e1);   // ax＝罐口朝的方向
          for (const [h, r, u, inn] of prof) for (let j = 0; j <= M; j++) { const a = j / M * 2 * Math.PI, w = 1 + .025 * Math.sin(a * 2 + 1 + h * 3) + .012 * Math.sin(a * 5 + h * 7), x = Math.cos(a) * r * w, z = Math.sin(a) * r * w, y = (h - .45) * 1.50, X = e1[0] * x + e2[0] * z + ax[0] * y, y1 = e1[1] * x + e2[1] * z + ax[1] * y, Z = e1[2] * x + e2[2] * z + ax[2] * y; P.push(J.x + X * J.r, J.y + y1 * J.r, J.z + Z * J.r); A.push(u, j / M, (J.y + y1 * J.r - (J.y - 0.5 * k)) / (0.8 * k), inn); }
          const I = T.gridIndex(prof.length - 1, M), N = normals(P, I); { const o = (20 * (M + 1)) * 3, cx = P[o] - J.x, cyy = P[o + 1] - J.y, cz = P[o + 2] - J.z; let mx = 0, my = 0, mz = 0; for (let j = 0; j < M; j++) { const q = (20 * (M + 1) + j) * 3; mx += P[q] / M; my += P[q + 1] / M; mz += P[q + 2] / M; } if (N[o] * (P[o] - mx) + N[o + 1] * (P[o + 1] - my) + N[o + 2] * (P[o + 2] - mz) < 0) for (let i = 0; i < N.length; i++) N[i] *= -1; }
          for (let i = 0; i < prof.length; i++) for (let q = 0; q < 3; q++) { const a = (i * (M + 1)) * 3 + q, b = a + M * 3, s = N[a] + N[b]; N[a] = N[b] = s / 2; }
          jar = G.mesh({ aP: [3, P], aN: [3, N], aA: [4, A] }, I);
        }
        { const P = [], w = hw(-16 * k) * 1.4; for (const z of [D(tank) * 0.9, -4 * k, -16 * k]) for (const x of [-w, w]) P.push(x, H, z); surf = G.mesh({ aP: [3, P] }, T.gridIndex(2, 1)); }
        foot = new Float32Array(48); lay.plants.filter(p => p.kind < 3).slice(0, 12).forEach((p, i) => foot.set([p.x, p.y, p.z, 0.85 * k], i * 4)); blobs = new Float32Array(56); lay.rocks.slice(0, 13).forEach((r, i) => blobs.set([r.x, r.y + r.r * 0.2, r.z, r.r * (r.sx + r.sz) / 2], i * 4)); blobs.set([lay.jar.x, lay.jar.y, lay.jar.z, lay.jar.r * 1.02], 52);
      },
      back() { pBack.use().set('uRay', [tk.tan * tk.aspect, tk.tan, 0, 0]); G.full(); },
      draw(env, fishS) {
        pSand.use().set('uBlob', blobs).set('uFishS', fishS).set('uFoot', foot).set('uFill', env.fill); sand.draw();
        pRock.use().set('uFill', env.fill); for (const { r, m } of rocks) { pRock.set('uRock', [r.seed, r.tone, 0, 0]).set('uShells', 0); m.draw(); if (r.moss > 0.05) { pRock.set('uShells', env.shells); m.draw(env.shells); } }
        pJar.use().set('uFill', env.fill); jar.draw();
      },
      surface(rings) { pSurf.use().set('uRing', rings); surf.draw(); },
    };
  };
  const D = t => t.D;
})(window);
