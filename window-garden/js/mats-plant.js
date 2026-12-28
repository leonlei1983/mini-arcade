// 窗邊一盆：植物的材質 shader：葉與花瓣（逆光透光、葉脈、邊緣）、莖、顆粒（土粒、花藥、種子）、水珠
(function (root) {
  'use strict';
  const S = root.Garden.S;
  S.bladeV = S.blade + `
uniform mat4 uVP;out vec3 vP,vN,vT,vS;out vec2 vUV;flat out vec4 v4,v5;
void main(){float u=aUV.x,v=aUV.y;vec3 p=blade(u,v);float uu=clamp(u,.03,.955);vec3 q=u==uu?p:blade(uu,v);vec3 dv=blade(uu,v+.04)-blade(uu,v-.04),du=blade(uu+.012,v)-q;
  vP=p;vT=normalize(du);vS=normalize(dv+vec3(1e-7));vN=normalize(cross(dv,du));vUV=vec2(v*.5+.5,u);v4=i4;v5=i5;gl_Position=uVP*vec4(p,1.);}`;
  S.bladeShadowV = S.blade + 'uniform mat4 uSVP;void main(){gl_Position=uSVP*vec4(blade(aUV.x,aUV.y),1.);}';
  S.none = 'void main(){}';
  S.bladeF = S.light + `
in vec3 vP,vN,vT,vS;in vec2 vUV;flat in vec4 v4,v5;out vec4 o;uniform sampler2D uLeaf,uPetal;uniform vec3 uPa,uPb,uPc,uPv;uniform vec3 uDna;uniform float uGlow;uniform vec3 uFl;
void main(){
  vec3 V=normalize(uCam-vP),N=normalize(vN);float face=dot(N,V)>0.?1.:-1.;int kind=int(v4.w+.5);float s=vUV.x*2.-1.,av=abs(s),u=vUV.y,seed=v4.z,age=v5.x;
  vec4 lf=texture(uLeaf,vUV*vec2(1.,1.)),pt=texture(uPetal,vUV);vec4 tx=kind==1?pt:lf;float vein=tx.b,blot=tx.a;
  float k=kind==1?.45:kind==0?.95:.5;vec3 nn=normalize(N-((tx.r*2.-1.)*normalize(vS)+(tx.g*2.-1.)*normalize(vT))*k);vec3 nf=nn*face;
  float edge=smoothstep(.80,1.,av+.10*(blot-.5));vec3 alb,tr;float ro=.5,sp=1.,ao=v5.w,th=1.;
  if(kind==1){
    float g=clamp(u+.16*(blot-.5)+.05*(seed-.5),0.,1.);vec3 c=mix(uPa,uPb,smoothstep(.10,.66,g));c=mix(c,uPc,.86*smoothstep(.52,1.14,g+.16*av*av));c=mix(c,uPv,vein*.55*(1.-.45*u));c*=.92+.16*blot;
    c=mix(c,uPb*vec3(.72,.86,.50)+vec3(.02,.05,.0),(1.-age)*.55*(1.-.4*u));alb=c;
    tr=c*mix(vec3(1.),c,.85)*1.02;tr*=1.-.28*vein;float layer=v5.w;ao=mix(.30,1.,smoothstep(.0,.70,u))*mix(1.,.80,layer);ro=.62;sp=.35;
  }else if(kind==4){alb=mix(uPa,vec3(.85,.72,.34),.55+.4*u);tr=alb*.6;ro=.5;ao=.75;sp=.3;}
  else{
    vec3 young=vec3(.235,.40,.085),old=mix(vec3(.050,.155,.060),vec3(.075,.180,.045),seed);float a2=smoothstep(.1,1.,age);if(kind!=0)a2*=.35;
    alb=mix(young,old,a2*(.82+.36*(blot-.5)));alb*=.78+.5*blot;alb=mix(alb,vec3(.30,.44,.17),vein*(.55-.1*a2));
    // 斑葉：邊緣奶油色，邊界順著側脈咬進來
    if(kind==0&&uDna.x>.01){float e=av+.34*(blot-.5)+.20*(tx.r-.5)+.05*sin(u*46.+seed*30.);float m=smoothstep(1.02-.34*uDna.x,1.09-.34*uDna.x,e+.10*smoothstep(.6,1.,u));alb=mix(alb,vec3(.68,.68,.40),m*.86);th=mix(1.,1.25,m);}
    alb=mix(alb,vec3(.26,.10,.075),edge*.42*(.35+uDna.y));
    tr=mix(vec3(.30,.58,.045),vec3(.44,.68,.10),1.-a2)*(.72+.55*blot);tr=mix(tr,vec3(.62,.80,.26),vein*.55);tr*=1.-.35*smoothstep(.10,.0,av)*(1.-u);tr*=th;
    if(face<0.){vec3 back=mix(alb*1.25+vec3(.03,.045,.02),vec3(.20,.07,.10),uDna.y*.62*a2);alb=back;ro=.72;sp=.45;}else ro=.40-.06*blot;
    ao*=mix(.62,1.,smoothstep(0.,.45,u));
  }
  float vis=shadowW(vP+uSun*.012,vec3(0.),.0038)*gobo(vP);float nl=dot(nf,uSun);vec3 sun=uSunC*vis;
  float dif=max(0.,(nl+.12)/1.12),back=max(0.,(-nl+.18)/1.18);
  vec3 c=alb*.95*sun*dif*.62+tr*sun*back*(kind==1?.40:.46);
  // 透光時正對太陽更亮
  c+=tr*sun*pow(max(0.,dot(-V,uSun)),5.)*.22*back;
  c+=alb*amb(nf)*ao*(kind==1?1.25:.95)+tr*amb(-nf)*ao*(kind==1?.95:.40);if(kind==1)c+=uPb*uPb*(.10*uSunC*vis+.10*uSkyC)*(1.-ao)*1.2;
  vec3 R=reflect(-V,nf);float F=fres(nf,V,.035);c+=sp*(env(R,ro)*F*mix(.35,.9,ao)+sun*ggx(nf,V,uSun,ro)*.055);
  // 邊緣絨毛的逆光亮邊
  c+=(kind==1?uPc:vec3(.5,.62,.25))*sun*pow(1.-abs(dot(N,V)),3.)*.10*smoothstep(-.4,.6,dot(-V,uSun)+.3);
  if(kind==1||kind==4)c+=(kind==1?uPb*uPc:vec3(1.,.8,.4))*uGlow*(.10+.5*exp(-distance(vP,uFl)*7.));
  o=vec4(c,1.);
}`;
  // 莖、葉柄：位置與法線由 JS 算好
  S.tubeV = 'layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aE;uniform mat4 uVP;out vec3 vP,vN,vE;void main(){vP=aP;vN=aN;vE=aE;gl_Position=uVP*vec4(aP,1.);}';
  S.tubeShadowV = 'layout(location=0) in vec3 aP;uniform mat4 uSVP;void main(){gl_Position=uSVP*vec4(aP,1.);}';
  S.tubeF = S.light + `
in vec3 vP,vN,vE;out vec4 o;uniform vec3 uDna;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);float n=texture(uNoise,vec2(vP.x+vP.z,vP.y*.35)*2.).r,st=texture(uNoise,vec2(vE.z*2.,vE.x*.7)).b;
  vec3 a=mix(vec3(.30,.46,.13),vec3(.115,.21,.065),vE.y*(.6+.5*n));a=mix(a,vec3(.30,.10,.075),(vE.y*.18+.18*uDna.y)*smoothstep(.6,.05,vE.x)*(.5+n));a*=.8+.4*st;
  float vis=shadow(vP,N)*gobo(vP),nl=dot(N,uSun);vec3 s=uSunC*vis;float ao=mix(.5,1.,smoothstep(.76,1.05,vP.y));
  vec3 c=a*s*max(0.,(nl+.25)/1.25)*.6+vec3(.42,.62,.12)*s*pow(max(0.,1.-abs(dot(N,V))),2.)*.32*max(0.,.6-nl*.4)+a*amb(N)*ao;
  c+=env(reflect(-V,N),.5)*fres(N,V,.035)*.5*ao+s*ggx(N,V,uSun,.42)*.05;o=vec4(c,1.);}`;
  // 顆粒：土粒 0、珍珠石 1、花托 2、花心 3、花藥 4、種子 5
  S.lumpV = `layout(location=0) in vec3 aP;layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;uniform mat4 uVP;out vec3 vP,vN;flat out vec2 vK;
float d(vec3 p,float s,float k){float a=k<1.5?.42:.05;return 1.+a*(sin(p.x*3.1+s*40.)*sin(p.y*2.7+s*71.)*sin(p.z*3.4+s*23.)+.35*sin(p.x*7.+s*9.)*sin(p.z*6.+s*17.));}
vec3 f(vec3 p){vec3 q=p*d(p,i1.x,i1.y);if(i1.y<1.5)q.y*=.72;if(i1.y>4.5)q*=vec3(1.,.62,.72);return q;}
void main(){vec3 n=normalize(aP),t=normalize(cross(n,vec3(.3,.9,.2))),b=cross(n,t);vec3 p=f(n);vN=normalize(cross(f(normalize(n+t*.05))-p,f(normalize(n+b*.05))-p));vP=i0.xyz+p*i0.w;vK=i1.xy;gl_Position=uVP*vec4(vP,1.);}`;
  S.lumpF = S.light + `
in vec3 vP,vN;flat in vec2 vK;out vec4 o;uniform float uWet;uniform vec3 uPa;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);float k=vK.y,s=vK.x,g=texture(uNoise,vP.xz*3.+vP.y).b;vec3 a;float ro=.8,sp=.3,ao=1.;
  if(k<.5){a=mix(vec3(.105,.062,.036),vec3(.21,.125,.07),s*.7+g*.4);a*=mix(1.,.38,uWet);ro=mix(.9,.35,uWet);sp=mix(.25,1.3,uWet);ao=.72;}
  else if(k<1.5){a=vec3(.62,.58,.50)*mix(1.,.72,uWet);ao=.85;}else if(k<2.5)a=vec3(.14,.24,.07);else if(k<3.5){a=mix(vec3(.40,.50,.10),vec3(.8,.62,.15),g);ao=.6;}
  else if(k<4.5){a=mix(vec3(.95,.60,.10),vec3(1.,.80,.30),s);ro=.7;}else{a=mix(vec3(.30,.16,.07),vec3(.62,.42,.20),smoothstep(.45,.6,fract(atan(N.z,N.y)*1.6)));ro=.35;sp=1.2;}
  float vis=shadow(vP,N)*gobo(vP);vec3 su=uSunC*vis;float nl=dot(N,uSun);vec3 c=a*su*max(0.,(nl+.15)/1.15)*.6+a*amb(N)*ao+sp*(env(reflect(-V,N),ro)*fres(N,V,.04)*.7*ao+su*ggx(N,V,uSun,ro)*.06);if(k>3.5&&k<4.5)c+=a*su*.10;o=vec4(c,1.);}`;
  // 水珠：半透明球，裡面是上下顛倒的窗外
  S.dropV = `layout(location=0) in vec3 aP;layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;uniform mat4 uVP;out vec3 vP,vN;flat out vec2 vK;
void main(){vec3 n=i1.xyz,t=normalize(cross(n,abs(n.y)>.8?vec3(1,0,0):vec3(0,1,0))),b=cross(n,t);float sq=i1.w<0.?.62:1.+i1.w;vec3 q=vec3(aP.x,aP.y*sq,aP.z);vec3 m=vec3(aP.x,aP.y/sq,aP.z);vN=normalize(t*m.x+n*m.y+b*m.z);vP=i0.xyz+(t*q.x+n*q.y+b*q.z)*i0.w;vK=vec2(i1.w<0.?1.:0.,i0.w);gl_Position=uVP*vec4(vP,1.);}`;
  S.dropF = S.light + `
in vec3 vP,vN;flat in vec2 vK;out vec4 o;uniform sampler2D uBg;uniform vec2 uRes;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);vec2 uv=gl_FragCoord.xy/uRes;vec3 bg=texture(uBg,clamp(uv-N.xy*vec2(.16,.22),.01,.99)).rgb;float vis=mix(.35,1.,shadow(vP+uSun*.03,N))*gobo(vP);
  float nv=max(dot(N,V),0.),F=fres(N,V,.03);vec3 leaf=vec3(.10,.22,.05);
  vec3 c=mix(bg*.85,leaf*(amb(vec3(0,1,0))*1.1+uSunC*vis*.16),vK.x*.62);
  c*=mix(.50+.62*nv,.16+1.02*smoothstep(.15,.95,nv),vK.x);float in1=pow(max(0.,dot(N,normalize(-uSun+V*1.1))),3.);c+=uSunC*vis*in1*mix(.20,.34,vK.x)*mix(vec3(1.),vec3(.8,1.,.45),vK.x);
  c+=env(reflect(-V,N),.05)*F*1.2;c+=uSunC*vis*min(1.6,ggx(N,V,uSun,.16)*.30);vec3 H=normalize(normalize(vec3(-.66,.5,.62))+V);c+=(uSkyC*2.+uRoomC*2.)*smoothstep(.975,.992,dot(N,H));
  o=vec4(c,mix(.93,.80,nv));}`;
})(window);
