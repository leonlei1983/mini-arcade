// 小小水族箱：小東西（飄著的浮粒、氣泡、飼料），全部用點畫
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {}, c = T.v3;
  const MOTE_VS = T.GLSL + `uniform sampler2D uFlow; uniform vec4 uBox; uniform float uPx; layout(location=0) in vec4 aP; out vec4 vC; 
void main(){ vec3 b=vec3(uBox.xyz); vec3 p; float z=mix(3.*KK,-9.*KK,aP.z); float w=(uBox.w-z)*uBox.x; p.z=z; p.x=(fract(aP.x+TT*.004*(.5+aP.w)*(aP.y>.5?1.:-1.))*2.-1.)*w*1.05; p.y=SURF*fract(aP.y-TT*.0035*(.3+aP.w)); p+=vec3(sin(TT*.23+aP.w*40.),sin(TT*.31+aP.x*50.)*.7,0.)*.22*KK; 
 vec4 cl=uVP*vec4(p,1.); vec2 uv=cl.xy/cl.w*.5+.5; p.xy+=textureLod(uFlow,uv,0.).xy*1.3; cl=uVP*vec4(p,1.); float foc=abs(z+1.5*KK)/KK; float r=(.010+.020*aP.w*aP.w)*KK, blur=1.+foc*.34; float s=uPx*r*blur/cl.w; float glow=step(.72,fract(aP.w*7.3))*NIGHT; float pul=.5+.5*sin(TT*(.5+aP.x)+aP.y*30.);
 float ca=caus(p,3.); vec3 col=(uSun.rgb*(.10+.5*ca*ca)+uAmb.rgb*.12); float a=.62/(blur*blur); vec3 g=mix(vec3(.18,.85,1.),vec3(.45,1.,.62),fract(aP.w*13.7)); col=mix(col*(1.-NIGHT*.4),g*(.4+2.0*pul*pul),glow); s*=1.+glow*1.0; a=mix(a,.95/blur,glow); float px=max(s,1.6); a*=min(1.,s*s/(px*px)+glow*.3); vC=vec4(col*exp(-max(uCam.z-z-9.*KK,0.)/KK*.10),a); gl_PointSize=min(px*2.,60.); gl_Position=cl; }`;
  const MOTE_FS = `in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,d)*vC.a; o=vec4(vC.rgb*a,0.); }`;
  const BUB_VS = T.GLSL + `uniform float uPx; layout(location=0) in vec4 aP; out vec3 vW; out float vR; void main(){ vW=aP.xyz; vR=aP.w; vec4 cl=uVP*vec4(aP.xyz,1.); gl_PointSize=max(uPx*aP.w*2.2/cl.w,3.); gl_Position=cl; }`;
  const BUB_FS = T.GLSL + `in vec3 vW; in float vR; out vec4 o; void main(){ vec2 q=(gl_PointCoord-.5)*2.2; q.y=-q.y; float r=length(q); float aa=fwidth(r); if(r>1.+aa) discard; float z=sqrt(max(1.-r*r,0.)); vec3 n=vec3(q,z); float rim=pow(r,5.); vec3 up=water(reflect(vec3(0,0,-1),n)); vec3 col=up*.5*rim+uTop.rgb*(smoothstep(.2,.95,n.y)*rim*1.1+.06); float hl=smoothstep(.26,.12,length(q-vec2(-.38,.44))); col+=(uTop.rgb+uSun.rgb*.5)*(hl*1.1+smoothstep(.16,.05,length(q-vec2(.36,-.46)))*.35); col*=1.35; float a=clamp(rim*.55+hl*.8+.05,0.,1.)*smoothstep(1.+aa,1.-aa,r); o=vec4(col*smoothstep(1.+aa,1.-aa,r),a*.6); }`;
  const FOOD_VS = T.GLSL + `uniform float uPx; layout(location=0) in vec4 aP; layout(location=2) in vec4 aA; out vec3 vW; out vec4 vA; void main(){ vW=aP.xyz; vA=aA; vec4 cl=uVP*vec4(aP.xyz,1.); gl_PointSize=uPx*aP.w*3./cl.w; gl_Position=cl; }`;
  const FOOD_FS = T.GLSL + `in vec3 vW; in vec4 vA; out vec4 o; void main(){ vec2 q=(gl_PointCoord-.5)*3.; q.y=-q.y; float a=vA.x, ca=cos(a),sa=sin(a); q=vec2(ca*q.x-sa*q.y,sa*q.x+ca*q.y); q.y/=.45+.5*abs(cos(a*1.7)); float an=atan(q.y,q.x); float ed=.90+.09*sin(an*2.+vA.y*20.)+.05*sin(an*5.+vA.y*50.); float r=length(q)/ed, aa=fwidth(r); float m=smoothstep(1.+aa,1.-aa,r)*vA.z; if(m<.01)discard; vec3 col=mix(${c(0xe8963a)},mix(${c(0xc94a2c)},${c(0x8fae3c)},step(.6,vA.y)),smoothstep(.25,.75,vA.y)); col*=.75+.5*n2(q*4.+vA.y*30.); vec3 l=uAmb.rgb*.9+sunAt(vW,1.)*(.5+.4*sin(a*1.7))+vec3(.16); col=haze(col*l,vW); o=vec4(col*m,m); }`;
  T.createBits = function (G) {
    const gl = G.gl, pm = G.program(MOTE_VS, MOTE_FS, 'mote'), pb = G.program(BUB_VS, BUB_FS, 'bubble'), pf = G.program(FOOD_VS, FOOD_FS, 'food'), N = 210, mote = G.points(4, N), bub = G.points(4, 100), food = G.points(8, 40), R = T.rng(99);
    for (let i = 0; i < N * 4; i++) mote.data[i] = R(); let first = true;
    return {
      food(list, px) { let n = 0; for (const o of list) { if (o.t < 0 || n >= 40) continue; food.data.set([o.x, o.y, o.z, o.r, o.a, o.hue, Math.min(1, (14 - o.land) / 3), 0], n++ * 8); } pf.use().set('uPx', px); food.draw(n); },
      bubbles(list, px) { let n = 0; for (const b of list) { if (n >= 100) break; bub.data.set([b.x, b.y, b.z, b.r * Math.min(1, 0.4 + b.t * 3)], n++ * 4); } pb.use().set('uPx', px); bub.draw(n); },
      motes(tank, px, share) { pm.use().set('uPx', px).set('uBox', [tank.tan * tank.aspect, 0, 0, tank.D]); mote.draw(Math.round(N * share), first); first = false; },
    };
  };
})(window);
