// 窗邊一盆：後製：光束、柔光暈（bloom）、調色、暗角、細顆粒
(function (root) {
  'use strict';
  const G = root.Garden, S = G.S;
  const shaftF = S.light + `
in vec2 vUV;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uTan;
void main(){vec2 p=vUV*2.-1.;vec3 d=normalize(uF+uR*p.x*uTan.x+uU*p.y*uTan.y);float t0=(-1.1-uCam.z)/d.z,t1=(1.5-uCam.z)/d.z;float j=ign(gl_FragCoord.xy),s=0.;const int K=12;
  for(int i=0;i<K;i++){float t=mix(t1,t0,(float(i)+j)/float(K));vec3 q=uCam+d*t;if(q.y<0.)break;vec4 c=uSVP*vec4(q,1.);vec3 h=c.xyz*.5+.5;float v=(h.x>.01&&h.y>.01&&h.x<.99&&h.y<.99)?texture(uSh,vec3(h.xy,h.z-.002)):1.;float g=gobo(q);float du=.6+.8*texture(uNoise,q.xy*.22+vec2(uT*.008,uT*.004)).r;s+=v*g*du;}
  s/=float(K);float ph=.35+1.5*pow(max(0.,dot(d,uSun)),2.);o=vec4(uSunC*s*ph,1.);}`;
  const downF = 'in vec2 vUV;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=texture(uA,vUV+vec2(x,y)*uPx).rgb;s=min(s,vec3(12.));if(uTh>0.){float l=max(s.r,max(s.g,s.b));s*=smoothstep(uTh*.55,uTh*1.7,l);}c+=s*(x==0?2.:1.)*(y==0?2.:1.);}o=vec4(c/16.,1.);}';
  const upF = 'in vec2 vUV;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uPx;uniform float uK;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uB,vUV+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.);o=vec4(texture(uA,vUV).rgb+c/16.*uK,1.);}';
  const outF = S.noise + `
in vec2 vUV;out vec4 o;uniform sampler2D uA,uB,uC;uniform float uE,uSh,uBl,uT,uFade;uniform vec2 uAsp;
vec3 tone(vec3 x){vec3 a=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);float l=dot(x,vec3(.2126,.7152,.0722)),t=(l*(2.51*l+.03))/(l*(2.43*l+.59)+.14);vec3 b=x*(t/max(l,1e-4));return clamp(mix(a,b/(1.+max(vec3(0.),b-1.)),.35),0.,1.);}
void main(){vec3 c=texture(uA,vUV).rgb+texture(uB,vUV).rgb*uBl+texture(uC,vUV).rgb*uSh;vec2 q=(vUV-.5)*uAsp;c*=uE*(1.-.42*smoothstep(.25,.95,length(q)));c=tone(c*.72);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.18);
  c=pow(max(c,0.),vec3(1./2.2));c+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)*.014;c*=uFade;o=vec4(c,1.);}`;
  G.createPost = function (K) {
    const { gl, prog, target, tri } = K, P = { shaft: prog('shaft', S.quad, shaftF), down: prog('down', S.quad, downF), up: prog('up', S.quad, upF), out: prog('out', S.quad, outF) }; let T = null;
    return {
      resize(w, h) { if (T) { T.sh.free(); T.d.forEach(t => t.free()); T.u.forEach(t => t.free()); } const d = [], u = []; let a = Math.max(8, w >> 1), b = Math.max(8, h >> 1); for (let i = 0; i < 6; i++) { d.push(target(a, b, 'hdr')); if (i < 5) u.push(target(a, b, 'hdr')); a = Math.max(4, a >> 1); b = Math.max(4, b >> 1); } T = { d, u, sh: target(Math.max(8, w >> 2), Math.max(8, h >> 2), 'hdr') }; },
      run(src, common, cam, o, out) {
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
        T.sh.bind(); if (o.shafts) { P.shaft.use(common, { uR: cam.r, uU: cam.u, uF: cam.f, uTan: cam.tan }); tri.draw(); } else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
        let s = src; T.d.forEach((t, i) => { t.bind(); P.down.use({ uA: s.tex, uPx: [1 / s.w, 1 / s.h], uTh: i ? 0 : 0.95 }); tri.draw(); s = t; });
        let b = T.d[5]; for (let i = 4; i >= 0; i--) { T.u[i].bind(); P.up.use({ uA: T.d[i].tex, uB: b.tex, uPx: [1 / b.w, 1 / b.h], uK: 0.95 }); tri.draw(); b = T.u[i]; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, out.w, out.h); P.out.use({ uA: src.tex, uB: b.tex, uC: T.sh.tex, uE: o.expo, uSh: o.shafts ? o.shaft : 0, uBl: 0.055 + (o.bloom || 0), uT: o.t, uFade: o.fade == null ? 1 : o.fade, uAsp: src.w > src.h ? [1, src.h / src.w] : [src.w / src.h, 1] }); tri.draw();
      },
    };
  };
})(window);
