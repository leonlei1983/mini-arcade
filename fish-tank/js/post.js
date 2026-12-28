// 小小水族箱：光紋貼圖（水面把光折射到缸底）、光束、柔光、水紋扭曲與最後調色
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  const QUAD = `out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  // 光紋：把一張格子網依照水面斜度推開，擠在一起的地方就亮
  const CAUS_VS = T.GLSL_WAVE + `uniform float uTime; in vec2 aP; out vec2 vO,vP; void main(){ vec3 w=waves(aP,uTime), w2=waves(aP*2.+.31,uTime*1.4+2.); vec2 p=aP-w.yz*.040-w2.yz*.0075; vO=aP; vP=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const CAUS_FS = `in vec2 vO,vP; out vec4 o; void main(){ vec2 a=dFdx(vO),b=dFdy(vO),c=dFdx(vP),d=dFdy(vP); float r=abs(a.x*b.y-a.y*b.x)/max(abs(c.x*d.y-c.y*d.x),1e-9); o=vec4(min(r,6.)*uGain); }`.replace('void main', 'uniform float uGain; void main');
  const RAY_FS = T.GLSL + `in vec2 vUv; out vec4 o; uniform sampler2D uTexA; uniform vec4 uRay; uniform float uSteps;
void main(){ float dz=texture(uTexA,vUv).a*40.*KK; vec3 d=vec3((vUv*2.-1.)*uRay.xy,-1.); float n0=uRay.z-1.5*KK, n1=min(dz,uRay.z+11.*KK); vec2 px=floor(gl_FragCoord.xy); ivec2 ip=ivec2(px)&3; int bx=ip.x^ip.y; float j=(float(((bx&1)<<3)|((ip.y&1)<<2)|((bx&2))|((ip.y&2)>>1))+.5)/16.; float s=0.,w=0.; 
 for(float i=0.;i<uSteps;i++){ float t=mix(n0,uRay.z+11.*KK,(i+j)/uSteps); vec3 p=uCam.xyz+d*t; if(p.y>SURF) continue; if(t>n1) break; vec2 q=(p.xz+uL.xz/uL.y*(SURF-p.y))/TILE; float c=textureLod(uCaus,q*.8,2.6).r*uMisc.z; float dep=(SURF-p.y)/SURF; s+=pow(max(c-.70,0.),1.6)*exp(-dep*1.9)*exp(-(t-n0)/KK*.05); }
 o=vec4(vec3(s/uSteps),1.); }`;
  const DOWN_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uTexA; uniform vec4 uPix; void main(){ vec4 c=vec4(0.); for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2) c+=min(texture(uTexA,vUv+vec2(x,y)*uPix.xy),vec4(6.)); o=c*.25; }`;
  // 光束的 4×4 固定抖動，用 4×4 平均剛好抹平
  const BOX_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uTexA; uniform vec4 uPix; void main(){ vec2 e=uPix.xy; o=.25*(texture(uTexA,vUv+e*vec2(-.5,-.5))+texture(uTexA,vUv+e*vec2(1.5,-.5))+texture(uTexA,vUv+e*vec2(-.5,1.5))+texture(uTexA,vUv+e*vec2(1.5,1.5))); }`;
  // 遠景柔焦只收遠的畫素，前面的魚才不會漏光暈出去
  const FAR_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uTexA; uniform vec4 uPix; void main(){ vec4 c=vec4(0.); for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2){ vec4 s=texture(uTexA,vUv+vec2(x,y)*uPix.xy); float w=smoothstep(.41,.50,s.a); c+=vec4(min(s.rgb,4.)*w,w); } o=c*.25; }`;
  const BLUR_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uTexA; uniform vec4 uPix; void main(){ vec2 d=uPix.xy; vec4 a=texture(uTexA,vUv)*.227; if(uPix.z>0.) a=vec4(max(a.rgb/.227-uPix.z,0.)*.227,a.a);
 for(int i=1;i<5;i++){ float f=float(i), w=i==1?.1945:i==2?.1216:i==3?.0541:.0162; vec4 s=texture(uTexA,vUv+d*f*1.35), t=texture(uTexA,vUv-d*f*1.35); if(uPix.z>0.){ s.rgb=max(s.rgb-uPix.z,0.); t.rgb=max(t.rgb-uPix.z,0.);} a+=(s+t)*w; } o=a; }`;
  const FINAL_FS = T.GLSL_FRAME + `in vec2 vUv; out vec4 o; uniform sampler2D uTexA,uTexB,uTexC,uTexD,uFlow; uniform vec4 uPix; uniform vec4 uGrade;   // A 主畫面 B 柔光 C 光束 D 模糊的主畫面；uFlow 借來放水紋
float hh(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec2 e=uPix.zw; float a=texture(uFlow,vUv-vec2(e.x,0.)).r,b=texture(uFlow,vUv+vec2(e.x,0.)).r,c=texture(uFlow,vUv-vec2(0.,e.y)).r,d=texture(uFlow,vUv+vec2(0.,e.y)).r; vec2 g=vec2(b-a,d-c); float gl=length(g); g*=1./(1.+gl*2.6);
 // 緩緩的整體折光，像隔著一缸水看
 vec2 br=vec2(sin(vUv.y*17.+TT*.8)+sin(vUv.y*9.-TT*.55),cos(vUv.x*11.+TT*.6))*.00045*SWAY; vec2 asp=vec2(uPix.y/uPix.x,1.)*0.+vec2(1.,uPix.x/uPix.y); vec2 of=-g*.075*asp+br; vec2 uv=clamp(vUv+of,0.001,.999);
 vec4 s=texture(uTexA,uv); vec4 bl=texture(uTexD,uv); vec3 col=s.rgb; if(gl>.01){ col.r=texture(uTexA,clamp(vUv+of*1.10,0.001,.999)).r; col.b=texture(uTexA,clamp(vUv+of*.90,0.001,.999)).b; }
 float far=smoothstep(.42,.60,s.a)*.85*smoothstep(.02,.2,bl.a); col=mix(col,bl.rgb/max(bl.a,.02),far);
 col+=texture(uTexB,uv).rgb*uGrade.x; col+=(uTop.rgb*.75+uSun.rgb*.16)*texture(uTexC,uv).r*uGrade.y;
 vec2 gn=g; col+=uTop.rgb*(pow(max(dot(gn,normalize(vec2(-.5,.85))),0.),1.6)*2.6)-col*max(-dot(gn,normalize(vec2(-.5,.85))),0.)*.35;
 col*=uGrade.z; 
 // 保留顏色的亮部壓縮
 col=max(col,0.); vec3 x=col*.92; col=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); 
 float lum=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(lum),col,uGrade.w); vec2 vg=(vUv-vec2(.5,.56))*vec2(1.,1.05); col*=1.-dot(vg,vg)*.62;
 col=pow(clamp(col,0.,1.),vec3(1./2.2)); col+=(hh(gl_FragCoord.xy)-.5)/255.; o=vec4(col,1.); }`;
  T.createPost = function (G) {
    const gl = G.gl, CN = 512, GN = 150, pc = G.program(CAUS_VS, CAUS_FS, 'caustic'), pr = G.program(QUAD, RAY_FS, 'rays'), pd = G.program(QUAD, DOWN_FS, 'down'), pb = G.program(QUAD, BLUR_FS, 'blur'), pf = G.program(QUAD, FINAL_FS, 'final'), px4 = G.program(QUAD, BOX_FS, 'box'), pfar = G.program(QUAD, FAR_FS, 'far');
    const P = []; for (let i = 0; i <= GN; i++) for (let j = 0; j <= GN; j++) P.push(i / GN * 1.44 - .22, j / GN * 1.44 - .22); const grid = G.mesh({ aP: [2, P] }, T.gridIndex(GN, GN)), caus = G.target(CN, CN, 'rgba16f', 'mip', true);
    let w = 0, h = 0, d4, b4a, b4b, b8a, b8b, ra, rb; const free = () => [d4, b4a, b4b, b8a, b8b, ra, rb].forEach(t => t && t.free());
    const pass = (t, p, src, pix) => { t.bind(); src.bind(2); p.use().set('uPix', pix); G.full(); };
    return {
      caus,
      size(W, H) { free(); w = W; h = H; const q = d => [Math.max(2, Math.round(W / d)), Math.max(2, Math.round(H / d))]; d4 = G.target(...q(4), 'rgba16f'); b4a = G.target(...q(4), 'rgba16f'); b4b = G.target(...q(4), 'rgba16f'); b8a = G.target(...q(10), 'rgba16f'); b8b = G.target(...q(10), 'rgba16f'); ra = G.target(...q(4), 'rgba16f'); rb = G.target(...q(4), 'rgba16f'); },
      caustics(time) { caus.bind(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); pc.use().set('uTime', time).set('uGain', G.hdr ? 1 : 0.35); grid.draw(); gl.disable(gl.BLEND); caus.tex.bind(0); gl.generateMipmap(gl.TEXTURE_2D); },
      finish(scene, wave, env, tank, CW, CH) {
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); pass(d4, pd, scene.tex, [1 / w, 1 / h, 0, 0]);
        pass(b4a, pb, d4.tex, [1 / d4.w, 0, 1.2, 0]); pass(b4b, pb, b4a.tex, [0, 1 / d4.h, 0, 0]); pass(b8a, pb, b4b.tex, [1.2 / b8a.w, 0, 0, 0]); pass(b8b, pb, b8a.tex, [0, 1.2 / b8a.h, 0, 0]);
        if (env.rays) { ra.bind(); scene.tex.bind(2); pr.use().set('uRay', [tank.tan * tank.aspect, tank.tan, tank.D, 0]).set('uSteps', env.rays); G.full(); pass(rb, px4, ra.tex, [1 / ra.w, 1 / ra.h, 0, 0]); pass(ra, pb, rb.tex, [.7 / ra.w, 0, 0, 0]); pass(rb, pb, ra.tex, [0, .7 / ra.h, 0, 0]); }
        // 遠景柔焦
        pass(b4a, pfar, scene.tex, [1 / w, 1 / h, 0, 0]); pass(b4b, pb, b4a.tex, [1 / d4.w, 0, 0, 0]); pass(b4a, pb, b4b.tex, [0, 1 / d4.h, 0, 0]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, CW, CH); scene.tex.bind(2); b8b.tex.bind(3); rb.tex.bind(4); b4a.tex.bind(5); wave.bind(1); pf.use().set('uPix', [CW, CH, 1 / wave.w, 1 / wave.h]).set('uGrade', [env.bloom, env.rays ? env.rayAmt : 0, env.expo, env.sat]); G.full();
      },
    };
  };
})(window);
