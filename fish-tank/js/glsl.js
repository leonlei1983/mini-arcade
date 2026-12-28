// 小小水族箱：所有 shader 共用的片段（每格參數、水色與霧、光紋、雜訊、水面波形）
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  // 水面波：整數波向量，光紋貼圖才能無縫重複。[kx, kz, 振幅, 相位]
  const W = [[1, 2, 1.0, 0.3], [-2, 1, 0.9, 1.9], [3, 1, 0.62, 4.1], [1, -3, 0.6, 2.2], [-3, -2, 0.46, 5.0], [4, -1, 0.36, 0.9], [2, 4, 0.33, 3.3], [-4, 3, 0.26, 1.2], [5, 2, 0.2, 2.8], [-1, 6, 0.17, 5.7], [6, -4, 0.11, 0.1]];
  const f = v => v.toFixed(4);
  T.GLSL_FRAME = `
layout(std140) uniform Frame { mat4 uVP; vec4 uCam; vec4 uL; vec4 uSun; vec4 uAmb; vec4 uBnc; vec4 uTop; vec4 uMid; vec4 uDeep; vec4 uFing; vec4 uMisc; };
#define TT uCam.w
#define NIGHT uL.w
#define SURF uSun.w
#define KK uAmb.w
#define TILE uMisc.x
#define SWAY uMisc.y
`;
  T.GLSL_WAVE = `
// 回傳 (高度, d/dx, d/dz)；q 是「幾個貼圖格」
vec3 waves(vec2 q, float t){ vec3 r = vec3(0.); float a; vec2 k;
${W.map(w => `k=vec2(${f(w[0])},${f(w[1])}); a=6.2831853*dot(k,q)+${f(w[3])}+t*${f(0.62 * Math.sqrt(Math.hypot(w[0], w[1])))}; r+=vec3(sin(a),k*cos(a))*vec3(${f(w[2] / 3)},vec2(${f(w[2] / Math.hypot(w[0], w[1]))}));`).join('\n')}
return r; }
`;
  T.GLSL = T.GLSL_FRAME + `
uniform sampler2D uCaus;
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec2 p){ return n2(p)*.5+n2(p*2.03+7.1)*.27+n2(p*4.1+3.3)*.15+n2(p*8.2+1.7)*.08; }
float fbm3(vec3 p){ return n3(p)*.53+n3(p*2.03+7.1)*.29+n3(p*4.1+3.3)*.18; }
// 往某個方向看過去，水本身的顏色：上亮下深，光源那側有一團亮
vec3 water(vec3 d){
  vec3 c = mix(uDeep.rgb, uMid.rgb, smoothstep(-.42,.10,d.y));
  c = mix(c, uTop.rgb, smoothstep(.02,.46,d.y)*.85);
  vec3 g = normalize(vec3(uL.x*.62,.46,-1.)); float a = max(dot(normalize(d),g),0.);
  return c + uTop.rgb*(pow(a,8.)*.50+pow(a,34.)*.55);
}
// 水會吃掉紅光，遠處慢慢變成水色
vec3 haze(vec3 c, vec3 p){ vec3 v=p-uCam.xyz; float l=length(v), d=max(l-uDeep.w,0.)/KK; vec3 tr=exp(-d*vec3(.150,.082,.074)*uTop.w); return c*tr + water(v/l)*(1.-exp(-d*.082*uTop.w)); }
float distA(vec3 p){ return clamp((uCam.z-p.z)/(40.*KK),0.,1.); }
// 光紋：沿著光的方向投影回水面，越靠近水面越糊
float caus(vec3 p, float lod){ vec2 q=(p.xz+uL.xz/uL.y*(SURF-p.y))/TILE; float up=clamp(p.y/SURF,0.,1.), l=lod+up*up*3.2; float a=textureLod(uCaus,q,l+.9).r, b=textureLod(uCaus,mat2(.8,.6,-.6,.8)*q*1.63+.37,l+1.6).r; a*=uMisc.z; b*=uMisc.z; return min(a,3.)*.62+a*b*.38; }
vec3 sunAt(vec3 p, float lod){ float c=caus(p,lod); return uSun.rgb*(.34+.80*c)*mix(.78,1.12,clamp(p.y/SURF,0.,1.)); }
vec3 ambAt(vec3 n){ return mix(uBnc.rgb,uAmb.rgb,smoothstep(-1.,.9,n.y)); }
`;
  T.lin = h => [16, 8, 0].map(s => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  T.v3 = h => 'vec3(' + T.lin(h).map(v => v.toFixed(4)).join(',') + ')';
})(window);
