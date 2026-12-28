// 窗邊一盆：共用 shader 片段（雜訊、陽光與窗簾、軟陰影、環境光、彎曲薄片公式）與開場一次烘好的貼圖（葉脈、花瓣、木紋、雜訊）
(function (root) {
  'use strict';
  const G = root.Garden = root.Garden || {}, S = G.S = {};
  S.quad = 'layout(location=0) in vec2 aP;out vec2 vUV;void main(){vUV=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}';
  S.noise = `
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y);}
float fbm(vec2 p,vec2 per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
vec2 wor(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(mod(i+g,per))-f+g;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
`;
  // ── 光 ──（uSun：往太陽的方向；uCur：x 窗簾邊緣的影子位置、y 邊緣軟度、z 透過窗簾剩多少光）
  S.light = `
uniform vec3 uCam,uSun,uSunC,uSkyC,uRoomC,uSillC;uniform vec3 uCur;uniform mat4 uSVP;uniform float uT;uniform int uTaps;uniform sampler2DShadow uSh;uniform sampler2D uShD,uNoise;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float gobo(vec3 p){
  vec3 L=uSun;float t=(p.z+1.5)/max(-L.z,.22);vec2 h=p.xy+L.xy*t;float so=.05+.035*t;
  float bx=abs(fract(h.x/1.9+.23)-.5)*1.9,by=abs(fract(h.y/2.3+.12)-.5)*2.3;
  float bars=smoothstep(.035-so*.5,.035+so,bx)*smoothstep(.03-so*.5,.03+so,by);
  float c=smoothstep(uCur.x-uCur.y,uCur.x+uCur.y,p.x+L.x*.25*p.y+.05*sin(p.y*5.+uT*.6));
  return mix(.42,1.,bars)*mix(uCur.z,1.,c);
}
float shadowW(vec3 p,vec3 n,float cap){
  vec4 q=uSVP*vec4(p+uSun*.014+n*.007,1.);vec3 c=q.xyz*.5+.5;if(c.x<.01||c.y<.01||c.x>.99||c.y>.99)return 1.;
  float a=ign(gl_FragCoord.xy)*6.2832,b=0.,m=0.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<8;i++){float f=(float(i)+.5)/8.;float an=float(i)*2.39996;vec2 o=r*vec2(cos(an),sin(an))*sqrt(f)*min(.016,cap*1.6);float d=texture(uShD,c.xy+o).r;if(d<c.z-.0008){b+=c.z-d;m+=1.;}}
  if(m<.5)return 1.;
  float w=clamp(b/m*9.*.0062,.0010,cap),s=0.;
  for(int i=0;i<uTaps;i++){float f=(float(i)+.5)/float(uTaps);float an=float(i)*2.39996;vec2 o=r*vec2(cos(an),sin(an))*sqrt(f)*w;s+=texture(uSh,vec3(c.xy+o,c.z-.0006));}
  return s/float(uTaps);
}
float shadow(vec3 p,vec3 n){return shadowW(p,n,.010);}
vec3 amb(vec3 n){return uSkyC*pow(.5+.5*dot(n,normalize(vec3(0.,.35,-1.))),1.6)+uRoomC*(.5+.5*dot(n,normalize(vec3(-.5,.5,.75))))+uSillC*max(0.,.25-.75*n.y);}
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float a=r*r,nh=max(dot(N,H),0.),d=nh*nh*(a*a-1.)+1.;float nl=max(dot(N,L),0.);return min(a*a/(3.1416*d*d)*.25/max(.12,mix(max(dot(N,V),.05)*nl,1.,.25))*nl,40.);}
float fres(vec3 N,vec3 V,float f0){return f0+(1.-f0)*pow(1.-clamp(dot(N,V),0.,1.),5.);}
// 假環境反射：背後是窗、房裡左前方還有一扇小窗
vec3 env(vec3 r,float ro){
  vec3 c=uRoomC*(.3+.6*smoothstep(-.6,1.,r.y));vec3 d=normalize(vec3(-.66,.5,.62)),X=normalize(cross(vec3(0,1,0),d)),Y=cross(d,X);float z=dot(r,d);
  if(z>.05){vec2 q=vec2(dot(r,X),dot(r,Y))/z;float k=.03+ro*.5;float w=smoothstep(.30+k,.30-k,abs(q.x))*smoothstep(.44+k,.44-k,abs(q.y));w*=mix(1.,smoothstep(.0,.03+k*.5,abs(q.x+.02)),.7*(1.-min(1.,ro*2.)))*mix(1.,smoothstep(.0,.03+k*.5,abs(q.y-.06)),.7*(1.-min(1.,ro*2.)));c+=(uSkyC*5.+uRoomC*6.)*w;}
  c+=uSkyC*2.2*smoothstep(-.1-ro*.6,.5+ro*.4,-r.z)*smoothstep(-.2,.15,r.y);
  return mix(c,uSillC*1.1,smoothstep(.05,-.4,r.y));
}
`;
  // ── 彎曲薄片（跟 plant.js 的 bladePos 同公式） ──
  S.blade = `
layout(location=0) in vec2 aUV;layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;layout(location=6) in vec4 i2;layout(location=7) in vec4 i3;layout(location=8) in vec4 i4;layout(location=9) in vec4 i5;
vec3 blade(float u,float v){
  u=clamp(u,.0005,.9995);float L=i0.w,W=i1.w;vec3 T=i1.xyz,N=i2.xyz,S=cross(T,N);float g=max(.02,i2.w),m=i4.x/(i4.x+i4.y),w=W*pow(u/m,i4.x)*pow((1.-u)/(1.-m),i4.y);
  float x=0.,y=0.;for(int k=0;k<8;k++){float t=(float(k)+.5)/8.*u,p=i3.x*t+i3.y*t*t;x+=cos(p);y-=sin(p);}x*=L*u/8.;y*=L*u/8.;
  float p=i3.x*u+i3.y*u*u;vec3 n=sin(p)*T+cos(p)*N;float tw=i3.z*u,c=cos(tw),s=sin(tw);
  float lat=w*sin(g*v)/g,h=w*(1.-cos(g*v))/g+i3.w*W*v*v*(sin(u*15.+i4.z*40.+(v>0.?1.7:0.))+.45*sin(u*34.+i4.z*90.+(v>0.?2.6:0.)))*sin(3.14159*u);
  return i0.xyz+T*x+N*y+(S*c+n*s)*lat+(n*c-S*s)*h;
}
`;
  // ── 烘貼圖：RG＝法線擾動、B＝脈、A＝斑駁 ──
  const bake = body => S.noise + 'in vec2 vUV;out vec4 o;' + body + 'void main(){float e=1./1024.;vec2 a=H(vUV),b=H(vUV+vec2(e,0.)),c=H(vUV+vec2(0.,e));vec2 n=clamp(vec2(b.x-a.x,c.x-a.x)*K,-1.,1.);o=vec4(n*.5+.5,a.y,M(vUV));}';
  S.bakes = {
    leaf: bake(`const float K=26.;
vec2 H(vec2 q){float s=q.x*2.-1.,v=abs(s),u=q.y;float wob=(fbm(q*vec2(5.,7.),vec2(64.))-.5)*.05;
  float mw=.05*(1.-.8*u)+.006,mid=smoothstep(mw,mw*.15,v);
  float t=(u+wob*.6-.42*v+.16*v*v+.02*sign(s))*8.5;float f=fract(t),d=min(f,1.-f)/8.5;float lw=.0095*(1.-v*.8)*(1.-.45*u)+.0014;float fade=smoothstep(1.,.86,v)*smoothstep(-.05,.35,t);
  float lat=smoothstep(lw,lw*.1,d)*fade;
  vec2 w=wor(vec2(s*9.+u*3.,u*30.-v*9.),vec2(999.));float net=smoothstep(.09,.0,w.y-w.x);
  vec2 w2=wor(vec2(s*26.,u*70.),vec2(999.));float net2=smoothstep(.12,.0,w2.y-w2.x);
  float puff=pow(sin(3.14159*f),.7)*smoothstep(.02,.4,v)*smoothstep(1.02,.7,v);
  float vein=clamp(max(mid,lat*.75)+net*.24+net2*.07,0.,1.);
  return vec2(puff*.30-lat*.14-mid*.22-net*.035-net2*.01+fbm(q*vec2(14.,22.),vec2(99.))*.05,vein);}
float M(vec2 q){return fbm(q*vec2(3.,5.)+7.,vec2(99.));}`),
    petal: bake(`const float K=20.;
vec2 H(vec2 q){float s=q.x*2.-1.,v=abs(s),u=q.y;float w=(fbm(q*vec2(6.,5.),vec2(64.))-.5);
  float x=s*(1.+.35*u)+w*.10*u;float k=9.;float a=abs(fract(x*k)-.5)*2.,b=abs(fract(x*k*2.+.5)-.5)*2.;
  float v1=smoothstep(.22,.0,1.-a)*smoothstep(1.,.55,u),v2=smoothstep(.26,.0,1.-b)*smoothstep(.2,.5,u)*smoothstep(1.02,.7,u);
  float mid=smoothstep(.05*(1.-u)+.005,.0,v);
  float ridge=sin(x*k*6.2832)*.5+.5;float fine=fbm(vec2(x*60.,u*6.),vec2(999.));
  return vec2(ridge*.10+fine*.10-mid*.12+w*.25*u,clamp(max(max(v1*.8,v2*.5),mid*.9),0.,1.));}
float M(vec2 q){return fbm(q*vec2(4.,4.)+3.,vec2(99.));}`),
    // 木頭窗台：x 沿木紋；B＝木紋深淺、A＝漆磨掉的地方
    wood: bake(`const float K=9.;
float gr(vec2 q){float w=fbm(q*vec2(2.,6.),vec2(2.,6.));float a=fbm(vec2(q.x*4.,q.y*70.+w*7.),vec2(4.,70.));float b=vn(vec2(q.x*7.,q.y*230.),vec2(7.,230.));return a*.65+b*.35;}
vec2 H(vec2 q){float g=gr(q);float brush=vn(vec2(q.x*5.,q.y*150.),vec2(5.,150.));return vec2(g*.32+brush*.12+fbm(q*24.,vec2(24.))*.12,g);}
float M(vec2 q){float n=fbm(q*vec2(3.,9.),vec2(3.,9.)),g=gr(q);return smoothstep(.55,.72,n*.72+g*.42);}`),
    // 雜訊包：R＝大塊、G＝細胞、B＝細顆粒、A＝斑點
    noise: S.noise + `in vec2 vUV;out vec4 o;void main(){vec2 q=vUV;vec2 w=wor(q*24.,vec2(24.));float sp=0.;vec2 g=q*40.,i=floor(g),f=fract(g);vec2 c=h22(mod(i,40.)+3.);float r=h21(mod(i,40.)+9.);sp=smoothstep(.28*r*r+.03,.12*r*r,length(f-.2-.6*c));o=vec4(fbm(q*8.,vec2(8.)),w.x,vn(q*180.,vec2(180.))*.5+fbm(q*60.,vec2(60.))*.5,sp);}`,
  };
})(window);
