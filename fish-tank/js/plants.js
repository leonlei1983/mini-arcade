// 小小水族箱：水草（長帶草、紅銅寬葉、羽葉、前景短草）。一片葉子一個實例，隨水流擺、被手指推開，逆光會透亮
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {}, c = T.v3, NU = 18, NV = 4;
  const VS = T.GLSL + `uniform sampler2D uFlow;
in vec2 aP; in vec4 iA,iB,iC,iD; out vec3 vW,vN; out vec4 vA; flat out vec4 vI;
// iA 根部＋種類；iB 朝向、長、寬、相位；iC 彎曲、扭轉、離根高度、色差；iD 莖的彎向 xz、莖高、葉子仰角
vec3 sway(vec3 p, vec3 rt, float ph){ float h=max(p.y-rt.y,0.)/KK, a=pow(h,1.25)*.030; vec3 o=vec3(sin(TT*.62+ph*.35+rt.x*.6-h*.42)+.45*sin(TT*1.13+ph+h*.8),0.,.55*cos(TT*.51+ph*.6-h*.35))*a*KK*(.35+.65*SWAY);
 vec4 cl=uVP*vec4(p,1.); vec2 uv=cl.xy/cl.w*.5+.5; vec2 f=textureLod(uFlow,uv,0.).xy; float w=smoothstep(.05,1.6,h); o.xy+=f*w*vec2(1.,.45)*smoothstep(-7.5*KK,-1.*KK,p.z); o.y-=dot(o.xz,o.xz)/max(h*KK,.3)*.5; return p+o; }
vec3 leaf(float u, float v, out vec3 nrm){ float kind=iA.w, L=iB.y, e0=iD.w, cv=iC.x; float a=e0-cv*u; float cc=abs(cv)<.02?.02:cv; float x=(sin(e0)-sin(e0-cc*u))/cc, y=(cos(e0-cc*u)-cos(e0))/cc; vec3 dir=vec3(cos(iB.x),0.,sin(iB.x)), up=vec3(0,1,0), sd=vec3(-dir.z,0.,dir.x);
 float w; if(kind<.5) w=mix(.55,1.,smoothstep(0.,.12,u))*pow(1.-pow(u,5.),.7); else if(kind<1.5) w=pow(sin(3.14159*pow(u*.985+.008,.72)),.85); else if(kind<2.5) w=.35+.65*sin(3.14159*u); else if(kind<3.5) w=(1.-u*.92); else w=1.-.4*u;
 vec3 tg=normalize(dir*cos(a)+up*sin(a)), nn=cross(sd,tg); float tw=iC.y*u; vec3 s2=sd*cos(tw)+nn*sin(tw); nn=cross(s2,tg);
 float cup=kind<.5?.10:kind<1.5?.30:0.; float und=kind<1.5&&kind>.5?sin(u*16.+iB.w*3.)*.13*v*v*sign(v):kind<.5?sin(u*22.+iB.w)*.05*v:0.;
 float hs=iC.z, st=max(iD.z,.01); vec3 base=iA.xyz+up*hs+vec3(iD.x,0.,iD.y)*pow(hs/st,1.6);
 nrm=normalize(nn-s2*(cup*2.*v)+tg*0.); return base+(dir*x+up*y)*L+s2*v*w*iB.z+nn*(cup*v*v+und)*iB.z*w; }
void main(){ vec3 n; vec3 p=leaf(aP.x,aP.y,n); 
 // 長到水面就貼著水面漂
 float rm=1.3*KK, ov=max(p.y-(SURF-.08*KK-rm),0.); if(ov>0.){ float go=rm*(1.-exp(-ov/rm)), ex=ov-go; p.y=SURF-.08*KK-rm+go-ex*.05; p.x+=ex*.9*sign(iC.x*cos(iB.x)+.001); p.z+=ex*.25; n=normalize(mix(n,vec3(0,1,0),min(ex*.8,.8))); }
 vec3 q=sway(p,iA.xyz,iB.w); vW=q; vN=n; vA=vec4(aP,clamp((p.y-iA.y)/(1.1*KK),0.,1.),iC.z/max(iD.z,.01)); vI=vec4(iA.w,iC.w,iB.w,iB.y/iB.z); gl_Position=uVP*vec4(q,1.); }`;
  const FS = T.GLSL + `in vec3 vW,vN; in vec4 vA; flat in vec4 vI; out vec4 o; uniform vec3 uFill;
void main(){ float u=vA.x,v=vA.y,k=vI.x,hu=vI.y; vec3 N=normalize(vN),V=normalize(uCam.xyz-vW); if(dot(N,V)<0.)N=-N; vec3 a,tr; float vein=0.,gl=.35;
 if(k<.5){ a=mix(${c(0x2f6b2a)},${c(0x7fae3a)},u*.75+hu*.35-.1); tr=mix(${c(0x6fbf2e)},${c(0xd8e85a)},u*.6+hu*.3); float x=v*4.5+.5; vein=smoothstep(.16,.02,abs(fract(x)-.5))*.6*smoothstep(.9,.3,fwidth(x)); vein=max(vein,smoothstep(.10,.03,abs(v))*.8); float cell=n2(vec2(v*6.,u*vI.w*.55)); a*=.86+.28*cell; a=mix(a,${c(0x7a4a22)},smoothstep(.62,.8,n2(vec2(u*9.+vI.z*3.,v+vI.z)))*.40*smoothstep(.3,.9,u)); }
 else if(k<1.5){ float yng=vA.w; a=mix(${c(0x4f6f34)},${c(0x7d2a3c)},smoothstep(.12,.72,yng+hu*.25)); a=mix(a,${c(0xb4486a)},smoothstep(.80,1.,yng)*.7); tr=mix(${c(0x9cbc45)},${c(0xe03a5e)},smoothstep(.1,.7,yng+hu*.2)); float mid=smoothstep(.075,.02,abs(v)); float q=u*8.5-abs(v)*1.6; vein=max(mid,smoothstep(.13,.03,abs(fract(q)-.5))*.75*smoothstep(.98,.7,abs(v))*smoothstep(.8,.3,fwidth(q))); a*=.85+.3*n2(vec2(u*14.,v*5.+vI.z*7.)); a=mix(a,a*1.35,vein*.35); gl=.55; }
 else if(k<2.5){ a=mix(${c(0x3f7d35)},${c(0xa3d25a)},vA.w*.7+hu*.35); tr=${c(0xb6ee5a)}; }
 else if(k<3.5){ a=mix(${c(0x2c5f22)},${c(0x9ccb48)},u*.8+hu*.35-.12); tr=${c(0xb0dd45)}; }
 else { a=mix(${c(0x5d5a2c)},${c(0x9a5a35)},hu); tr=a; }
 float nl=dot(N,uL.xyz), ao=mix(.30,1.,vA.z); vec3 sun=sunAt(vW,1.3)*mix(.45,1.,vA.z);
 vec3 H=normalize(uL.xyz+V); vec3 col=a*(ambAt(N)*ao+sun*max(nl,0.)*.85+uFill*.38*ao); col+=tr*sun*(max(-nl,0.)*.80+.20*pow(1.-abs(nl),2.))*(1.-vein*.42)*.72; 
 col+=(sun*pow(max(dot(N,H),0.),30.)*.45+uFill*.35*pow(max(dot(N,normalize(V+normalize(vec3(-.35,.55,1.)))),0.),24.))*gl; col+=uAmb.rgb*pow(1.-abs(dot(N,V)),4.)*.18*ao;
 o=vec4(haze(col,vW),distA(vW)); }`;

  T.createPlants = function (G) {
    const pr = G.program(VS, FS, 'plants'); let m = null, count = 0;
    return {
      get count() { return count; },
      build(tank, lay) {
        const k = tank.k, A = [], B = [], C = [], D = [], add = (x, y, z, kind, yaw, len, wid, ph, cur, tw, hs, hue, sx, sz, sh, elev) => { A.push(x, y, z, kind); B.push(yaw, len, wid, ph); C.push(cur, tw, hs, hue); D.push(sx, sz, sh, elev); };
        for (const p of lay.plants) {
          const R = T.rng(p.seed), TAU = Math.PI * 2, tuft = [0, 1, 2, 3].map(() => [(R() - 0.5) * 1.15 * k, (R() - 0.5) * 0.55 * k]);   // 短草一叢一叢長，不排成一線
          for (let i = 0; i < p.n; i++) {
            const a = R() * TAU, r = Math.sqrt(R());
            if (p.kind === 0) { const x = p.x + Math.cos(a) * r * 0.46 * k, z = p.z + Math.sin(a) * r * 0.42 * k, len = p.h * (0.55 + 0.62 * R()); add(x, tank.ground(x, z) - 0.05 * k, z, 0, R() * TAU, len, (0.095 + 0.05 * R()) * k, R() * 6, (R() - 0.5) * 0.75, (R() - 0.5) * 3.4, 0, R(), 0, 0, 1, 1.42 + R() * 0.16); }
            else if (p.kind === 1) {
              const x = p.x + Math.cos(a) * r * 0.5 * k, z = p.z + Math.sin(a) * r * 0.4 * k, y = tank.ground(x, z) - 0.05 * k, h = p.h * (0.68 + 0.36 * R()), lean = R() * TAU, sx = Math.cos(lean) * 0.28 * h, sz = Math.sin(lean) * 0.2 * h, n = Math.round(h / k * 3.9), ph = R() * 6;
              add(x, y, z, 4, 0.3, h, 0.030 * k, ph, 0.001, 0, 0, R(), 0, 0, 1, Math.PI / 2); add(x, y, z, 4, 1.8, h, 0.030 * k, ph, 0.001, 0, 0, R(), 0, 0, 1, Math.PI / 2);
              for (let j = 1; j <= n; j++) { const t = j / n, sz2 = (0.80 - 0.42 * t * t) * (t < 0.2 ? 0.72 : 1); for (let q = 0; q < 2; q++) { const yaw = j * 1.57 + q * Math.PI + (R() - 0.5) * 0.6; add(x, y, z, 1, yaw, sz2 * (0.85 + 0.3 * R()) * k, sz2 * 0.235 * k, ph, 0.75 + R() * 0.55 - t * 0.7, (R() - 0.5) * 0.7, h * (0.10 + 0.90 * t), R(), 0, 0, h, 0.35 + t * 0.75 + R() * 0.25); } }
            }
            else if (p.kind === 2) { const x = p.x + Math.cos(a) * r * 0.6 * k, z = p.z + Math.sin(a) * r * 0.45 * k, y = tank.ground(x, z) - 0.05 * k, h = p.h * (0.6 + 0.45 * R()), n = Math.round(h / k * 6.5), ph = R() * 6; add(x, y, z, 4, 0.3, h, 0.022 * k, ph, 0.001, 0, 0, 0.1, 0, 0, 1, Math.PI / 2); for (let j = 1; j <= n; j++) { const t = j / n, w = (0.40 - 0.24 * t * t) * k; for (let q = 0; q < 9; q++) add(x, y, z, 2, q / 9 * TAU + j * 0.4, w * (0.85 + 0.3 * R()), 0.017 * k, ph, -0.55 - R() * 0.5, 0, h * t, R(), 0, 0, h, 0.12 + t * 0.6); } }
            else { const c0 = tuft[i % 4], q0 = R() * R(), x = p.x + c0[0] + Math.cos(a) * q0 * 0.40 * k, z = p.z + c0[1] + Math.sin(a) * q0 * 0.28 * k; for (let q = 0; q < 3; q++) add(x + (R() - .5) * .05 * k, tank.ground(x, z) - 0.03 * k, z + (R() - .5) * .05 * k, 3, R() * TAU, p.h * (0.5 + 0.7 * R()), 0.017 * k, R() * 6, (R() - 0.3) * 1.1, 0, 0, R(), 0, 0, 1, 1.25 + R() * 0.3); }
          }
        }
        count = A.length / 4; if (m) m.free(); const P = []; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) P.push(i / NU, j / NV * 2 - 1);
        m = G.mesh({ aP: [2, P] }, T.gridIndex(NU, NV), { iA: [4, A], iB: [4, B], iC: [4, C], iD: [4, D] }, count);
      },
      draw(env) { pr.use().set('uFill', env.fill); m.draw(); },
    };
  };
})(window);
