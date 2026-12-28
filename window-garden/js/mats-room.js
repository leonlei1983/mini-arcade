// 窗邊一盆：場景的材質 shader：窗外散景、窗簾、木窗台、陶盆與底盤的釉、土、澆水壺、光塵、水流
(function (root) {
  'use strict';
  const S = root.Garden.S;
  // 窗外：樹影、光斑、太陽、窗框，全部本來就是失焦的，畫在小畫布上
  S.bgF = S.noise + `
in vec2 vUV;out vec4 o;uniform float uAsp,uT,uTw,uCity;uniform vec2 uSunP;uniform sampler2D uNoise;uniform vec3 uB0,uB1,uB2,uFol,uLit,uBokA,uBokB,uGlowC,uFrame;
float nz(vec2 p){return textureLod(uNoise,p,3.).r;}
void main(){
  vec2 p=vUV,q=vec2((p.x-.5)*uAsp,p.y-.5);float sway=.004*sin(uT*.35)*uTw;
  vec3 c=mix(uB0,uB1,smoothstep(.12,.58,p.y));c=mix(c,uB2,smoothstep(.45,1.02,p.y)*mix(1.,.80,smoothstep(1.4,.5,uAsp)));
  float f1=nz(q*.42+vec2(.13+sway,.31)),f2=nz(q*.95+vec2(.61-sway,.07)),f3=nz(q*1.9+vec2(.2,.77));
  float hill=smoothstep(.60,.38,p.y+(f1-.5)*.9);c=mix(c,mix(uB1,uFol,.45),hill*.75);
  float tree=smoothstep(.44,.62,f1*.62+f2*.42+.10*abs(q.x)-.10*p.y+.03);c=mix(c,uFol*1.6+uB1*.22,tree*.86);
  float lit=smoothstep(.50,.72,f2*.6+f3*.45);vec2 sd=vec2(uSunP.x*.5*uAsp,uSunP.y*.5)-q;float nar=smoothstep(1.4,.5,uAsp),sl=exp(-dot(sd,sd)*mix(3.2,11.,nar));c+=uLit*lit*(.20+.95*sl)*smoothstep(.02,.4,p.y)*(1.-.45*tree);
  // 光斑三層：大而淡、中、小而亮
  for(int L=0;L<3;L++){float sc=L==0?5.2:L==1?8.5:14.;vec2 g=q*sc+float(L)*7.3;vec2 id=floor(g),fr=fract(g);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 w=vec2(x,y),h=h22(id+w+float(L)*31.);float r1=h21(id+w+11.+float(L)*5.),r2=h21(id+w+47.);float R=mix(.26,.62,r2)*(L==2?.72:1.);vec2 cc=w+.15+.7*h;cc.x+=sway*sc*.8;float d=length(fr-cc)/R;
      float disc=smoothstep(1.,.90,d)*(.62+.38*smoothstep(.35,.97,d));vec2 wp=(id+cc-float(L)*7.3)/sc;float hy=wp.y+.5;float t2=nz(wp*.95+vec2(.61,.07));
      float gate=step(mix(.62,.74,uCity),r1)*mix(smoothstep(.16,.45,hy)*(.35+1.2*smoothstep(.44,.62,t2)),smoothstep(.10,.26,hy)*smoothstep(.78,.42,hy)*1.7,uCity);
      vec2 s2=vec2(uSunP.x*.5*uAsp,uSunP.y*.5)-wp;float near=mix(.30,.38,nar)+1.25*exp(-dot(s2,s2)*mix(5.,14.,nar));near=mix(near,.9,uCity);
      c+=mix(uBokA,uBokB,h.x)*disc*gate*near*(L==0?.13:L==1?.24:.34)*(1.+.10*sin(uT*(.4+h.y)+r1*40.)*uTw);}}
  // 太陽（月亮）：看得到、可以抓的一團光
  float d=length(sd);c+=uGlowC*(.95*smoothstep(mix(.056,.040,uCity),mix(.040,.032,uCity),d)+.40*exp(-d*mix(9.,13.,nar))+.085*exp(-d*mix(3.,5.,nar)));
  // 失焦的窗框
  float mx=smoothstep(.040,.018,abs(q.x+.105))+.0,my=smoothstep(.034,.014,abs(q.y-.265));float fr=max(mx,my);float side=clamp((q.x+.105)/.03*sign(uSunP.x*.5*uAsp+.105)*.5+.5,0.,1.);
  vec3 fc=uFrame*(.42+.35*p.y)+uGlowC*.11*exp(-d*3.4)*mix(side,1.,my*(1.-mx));c=mix(c,fc,fr*.90);
  o=vec4(c,1.);
}`;
  S.copyF = 'in vec2 vUV;out vec4 o;uniform sampler2D uA;void main(){o=vec4(texture(uA,vUV).rgb,1.);}';
  S.stdV = 'layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aUV;uniform mat4 uVP,uM;out vec3 vP,vN,vL;out vec2 vUV;void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vL=aP;vN=mat3(uM)*aN;vUV=aUV;gl_Position=uVP*p;}';
  S.stdShadowV = 'layout(location=0) in vec3 aP;uniform mat4 uSVP,uM;void main(){gl_Position=uSVP*uM*vec4(aP,1.);}';
  // ── 窗台：刷白又磨舊的木板 ──
  S.sillF = S.light + `
in vec3 vP,vN,vL;in vec2 vUV;out vec4 o;uniform sampler2D uWood;uniform vec4 uSpots[8];
void main(){
  vec3 V=normalize(uCam-vP);float far=smoothstep(-.1,-1.4,vP.z)*3.2;float pl=(vP.z+.42)/.92,id=floor(pl),fz=fract(pl);vec2 uv=vec2(vP.x*.23+id*.37,fz*.42+id*.31);vec4 w=texture(uWood,uv,far);
  float gap=smoothstep(.020,.006,min(fz,1.-fz)),bev=smoothstep(.05,.0,min(fz,1.-fz))*(fz<.5?-1.:1.);vec3 N=normalize(vec3((w.r*2.-1.)*.16,1.,(w.g*2.-1.)*.30+bev*.35));
  float wear=clamp(w.a+smoothstep(.07,.01,min(fz,1.-fz))*.65,0.,1.)*.9,n=texture(uNoise,vP.xz*.21).r;vec3 oak=mix(vec3(.20,.105,.05),vec3(.44,.27,.14),w.b),paint=mix(vec3(.46,.41,.34),vec3(.62,.57,.48),w.b*.7+n*.4)*(.86+.2*n);
  vec3 a=mix(paint,oak,wear*.72);a*=1.-.72*gap;float wet=0.;for(int i=0;i<8;i++){float d=length(vP.xz-uSpots[i].xy);wet=max(wet,smoothstep(uSpots[i].z,uSpots[i].z*.8,d+.012*(n-.5))*uSpots[i].w);}a*=1.-.45*wet;
  float d=length(vP.xz),ao=1.-.62*exp(-max(0.,d-.475)*11.)-.26*exp(-max(0.,d-.475)*2.8);ao*=1.-.35*gap;
  float vis=shadow(vP,N)*gobo(vP);vec3 s=uSunC*vis;float nl=max(0.,dot(N,uSun));vec3 c=a*s*nl*.55+a*(amb(N)+uSkyC*.18)*ao;
  float ro=mix(.52,.12,wet);c+=(env(reflect(-V,N),ro)*fres(N,V,.03)*.55*ao+s*ggx(N,V,uSun,ro)*.05);
  c=mix(c,c*vec3(1.05,1.02,.96),.5);float al=smoothstep(-1.5,-1.12,vP.z);o=vec4(c*al,al);
}`;
  // ── 陶盆：下半裸陶，上半流釉；手拉坯的指痕 ──
  S.potF = S.light + `
in vec3 vP,vN,vL;in vec2 vUV;out vec4 o;uniform float uKind;
void main(){
  vec3 V=normalize(uCam-vP),N=normalize(vN);float a=vUV.x,y=vL.y,r=length(vL.xz);vec3 up=vec3(0,1,0);
  bool sc=uKind>.5;vec2 wq=vec2(a*3.+y*.35,y*.62+a);wq+=(texture(uNoise,vec2(a*3.-y*.5,y*.6+a)).rb-.5)*.07;vec4 n1=texture(uNoise,sc?vL.xz*.9:wq),n2=texture(uNoise,sc?vL.xz*2.3:vec2(a*6.+y*.8,y*2.4-a*2.)),n3=texture(uNoise,vec2(a*3.+.37,.21)),n4=texture(uNoise,vec2(a*9.+.11,.63));
  float line=uKind>.5?.012:.235+(n3.r-.5)*.34-.13*pow(smoothstep(.52,.78,n4.r),1.5)+.05*sin(a*6.2832*2.+1.);float gz=smoothstep(line-.004,line+.010,y);float bead=smoothstep(.055,.0,y-line)*gz;
  float ring=sin(y*96.+n1.r*7.+a*6.2832)*.5+.5;N=normalize(N+up*(cos(y*96.+n1.r*7.+a*6.2832)*.045*(1.-.88*gz)+bead*-.38*(1.-smoothstep(.0,.02,y-line)))+(vec3(n2.b,n2.r,n1.b)-.5)*mix(.30,.010,gz));
  vec3 clay=mix(vec3(.34,.165,.095),vec3(.50,.275,.17),n2.b*.6+n1.r*.5);clay=mix(clay,vec3(.13,.07,.045),n2.a*.55);
  float thick=clamp(.45+.75*(n1.r-.5)*2.+.55*bead+.22*(1.-ring)-smoothstep(.55,.80,y)*.15,0.,1.);
  vec3 g=mix(vec3(.40,.56,.48),vec3(.060,.225,.245),thick);g=mix(g,vec3(.60,.62,.50),smoothstep(.42,.12,thick)*.35);
  float lip=uKind>.5?smoothstep(.052,.075,y):smoothstep(.775,.812,y);float brk=clamp(lip+.5*smoothstep(.75,.95,ring)*smoothstep(.4,.7,n2.r)*.5,0.,1.);g=mix(g,vec3(.33,.17,.075),brk*.78);
  g=mix(g,vec3(.07,.045,.03),texture(uNoise,sc?vL.xz*1.1:vec2(a*5.,y*1.6)).a*.65);g*=.9+.2*n2.r;
  if(sc)g=mix(vec3(.40,.37,.29),vec3(.52,.49,.40),n1.r)*(.92+.16*n2.r);vec3 al=mix(clay,g,gz);float ro=mix(.85,.15+.10*n1.r,gz);
  float ao=uKind>.5?.72:mix(.30,1.,smoothstep(.0,.30,y))*mix(1.,.72,smoothstep(.70,.77,y)*smoothstep(.83,.79,y));if(uKind<.5&&dot(N.xz,vL.xz)<0.&&y<.80)ao*=smoothstep(.70,.80,y)*.8;
  float vis=shadow(vP,N)*gobo(vP);vec3 s=uSunC*vis;float nl=dot(N,uSun);
  vec3 c=al*s*max(0.,(nl+.06)/1.06)*.58+al*(amb(N))*ao*1.05;vec3 R=reflect(-V,N);float F=fres(N,V,mix(.03,.055,gz));
  c+=env(R,ro)*F*mix(.35,1.5,gz)*mix(.5,1.,ao)+s*ggx(N,V,uSun,mix(.7,.22,gz))*mix(.03,.16,gz);
  o=vec4(c,1.);
}`;
  S.soilF = S.light + `
in vec3 vP,vN,vL;in vec2 vUV;out vec4 o;uniform float uWet;uniform vec4 uPour;
void main(){vec3 V=normalize(uCam-vP);vec4 a=texture(uNoise,vP.xz*1.7),b=texture(uNoise,vP.xz*3.9+.3);vec2 e=vec2(.004,0.);float h=b.g*.6+b.b*.4,hx=texture(uNoise,(vP.xz+e.xy)*3.9+.3).g*.6,hz=texture(uNoise,(vP.xz+e.yx)*3.9+.3).g*.6;
  vec3 N=normalize(normalize(vN)+vec3(b.g*.6-hx,0.,b.g*.6-hz)*7.);float w=clamp(uWet*1.25-.25+(a.r-.5)*.8*(1.-uWet)*step(.02,uWet),0.,1.);w=max(w,uPour.z*smoothstep(uPour.w,uPour.w*.6,length(vP.xz-uPour.xy)+.08*(a.r-.5)));
  vec3 al=mix(vec3(.085,.050,.030),vec3(.215,.135,.080),h*.8+a.r*.3);al=mix(al,vec3(.46,.42,.36),b.a*.55);al*=mix(1.,.36,w);float r=length(vP.xz),ao=mix(1.,.42,smoothstep(.30,.42,r))*(.55+.6*h);
  float vis=shadow(vP,N)*gobo(vP);vec3 s=uSunC*vis;vec3 c=al*s*max(0.,dot(N,uSun))*.6+al*amb(N)*ao;float ro=mix(.9,.28,w);c+=(env(reflect(-V,N),ro)*fres(N,V,.04)*ao+s*ggx(N,V,uSun,ro)*.09)*mix(.25,1.2,w);o=vec4(c,1.);}`;
  // ── 澆水壺：奶油色琺瑯、深藍邊 ──
  S.canF = S.light + `
in vec3 vP,vN,vL;in vec2 vUV;out vec4 o;uniform float uKind,uA;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float n=texture(uNoise,vUV*vec2(2.,1.3)).r,ch=texture(uNoise,vUV*vec2(1.,2.)+.3).a;vec3 al=mix(vec3(.74,.69,.58),vec3(.80,.77,.68),n);float rim=vUV.y>.5&&uKind<.5?0.:0.;
  if(uKind<.5){rim=max(smoothstep(.690,.700,vUV.y),smoothstep(.215,.205,vUV.y)*smoothstep(.12,.13,vUV.y));}else if(uKind<1.5)rim=1.;else if(uKind<2.5)rim=smoothstep(.93,.95,vUV.y);al=mix(al,vec3(.045,.085,.16),rim);al=mix(al,vec3(.10,.07,.055),ch*rim*.7);
  float vis=shadow(vP,N)*gobo(vP);vec3 s=uSunC*vis;float nl=dot(N,uSun);vec3 c=al*s*max(0.,(nl+.08)/1.08)*.5+al*amb(N);c+=env(reflect(-V,N),.14)*fres(N,V,.05)*1.1+s*ggx(N,V,uSun,.2)*.12;o=vec4(c*uA,uA);}`;
  // ── 窗簾：薄紗，皺褶疊起來的地方比較不透 ──
  S.curtV = `layout(location=0) in vec2 aP;uniform mat4 uVP;uniform vec4 uC;uniform float uT,uTw;out vec3 vP,vN;out vec2 vUV;
vec3 f(vec2 q){float w=uC.y-uC.x,x=uC.x+w*q.x;float gather=1.-clamp(w/uC.z,0.,1.);float hem=mix(.6,1.,1.-q.y);float ph=q.x*(38.+3.*sin(q.x*9.));
  float z=(.030+.075*gather)*hem*(sin(ph+.5*sin(q.y*2.3+q.x*6.))+.35*sin(ph*2.13+1.7+q.y*1.1));float br=uTw*.05*(1.-q.y)*sin(uT*.55+q.x*3.5+q.y*1.5);return vec3(x+br*.5+.012*sin(ph*.5+q.y*3.),mix(-.02,4.6,q.y),-1.02+z+br);}
void main(){vec3 p=f(aP),a=f(aP+vec2(.002,0.))-p,b=f(aP+vec2(0.,.004))-p;vP=p;vN=normalize(cross(a,b));vUV=aP;gl_Position=uVP*vec4(p,1.);}`;
  S.curtF = `
in vec3 vP,vN;in vec2 vUV;out vec4 o;uniform vec3 uCam,uSun,uSunC,uSkyC,uRoomC,uGlowC;uniform sampler2D uNoise;uniform vec2 uSunP,uRes;uniform vec4 uC;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);float nv=abs(dot(N,V));float th=1./max(nv,.16);float w=uC.y-uC.x;vec2 t=vec2(vUV.x*w*1.0/max(.3,w)*3.,vP.y*.8);float slub=texture(uNoise,vec2(t.x*.6,t.y*7.)).b*.5+texture(uNoise,vec2(t.x*9.,t.y*.35)).b*.5;
  float hem=smoothstep(.978,.984,vUV.x);float den=.52+.20*(slub-.5)+hem*.25;float al=1.-pow(1.-den,th*.85);vec2 sp=gl_FragCoord.xy/uRes*2.-1.;float asp=uRes.x/uRes.y;float d=length((sp-uSunP)*vec2(asp,1.));
  vec3 tr=uSkyC*1.25+uSunC*(.13+.42*exp(-d*1.5));vec3 lin=vec3(.93,.885,.80);float fold=dot(N,normalize(vec3(uSun.x,.1,-.5)));
  vec3 c=lin*(tr*(.62+.38*fold*sign(dot(N,V))*-1.)*mix(1.,.62,clamp(th*.18-.1,0.,1.))+uRoomC*.30);c*=.90+.22*slub;c*=mix(.72,1.,smoothstep(0.,.9,vP.y));o=vec4(c*al,al);}`;
  // ── 光塵：靠近焦點小而亮，前景大而淡 ──
  S.dustV = `layout(location=0) in vec2 aP;layout(location=4) in vec4 i0;uniform mat4 uVP;uniform vec3 uCam;uniform vec2 uRes;uniform float uT;uniform vec4 uBurst;out vec2 vQ;out vec3 vP;out float vA;
void main(){vec3 p=i0.xyz;float s=i0.w,a=1.;if(uBurst.w>.5){a=0.;}
  p+=vec3(sin(uT*.13+s*50.)*.16+uT*.012*(s-.5),sin(uT*.17+s*83.)*.12+uT*.010*(s-.3),cos(uT*.11+s*29.)*.14);p.x=mod(p.x+2.,4.)-2.;p.y=mod(p.y,3.4)+.05;vec4 c=uVP*vec4(p,1.);
  float blur=abs(p.z-.15)*.0075+.0030;c.xy+=aP*blur*(.7+s*.6)*vec2(uRes.y/uRes.x,1.)*c.w*.9;vQ=aP;vP=p;vA=min(1.,.000032/(blur*blur))*(.35+.65*sin(uT*.6+s*90.)*sin(uT*.6+s*90.));gl_Position=c;}`;
  S.dustF = S.light + 'in vec2 vQ;in vec3 vP;in float vA;out vec4 o;void main(){float d=length(vQ);float m=smoothstep(1.,.55,d);vec3 V=normalize(uCam-vP);float ph=.30+1.1*pow(max(0.,dot(-V,uSun)),3.);o=vec4(uSunC*gobo(vP)*ph*m*vA*.42,0.);}';
  // 開花時往上飄的花粉光點
  S.moteV = 'layout(location=0) in vec2 aP;layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;uniform mat4 uVP;uniform vec2 uRes;out vec2 vQ;out vec4 vC;void main(){vec4 c=uVP*vec4(i0.xyz,1.);c.xy+=aP*i0.w*vec2(uRes.y/uRes.x,1.)*c.w;vQ=aP;vC=i1;gl_Position=c;}';
  S.moteF = 'in vec2 vQ;in vec4 vC;out vec4 o;void main(){float d=length(vQ);o=vec4(vC.rgb*vC.a*(exp(-d*d*7.)*.5+smoothstep(.34,.12,d))*smoothstep(1.,.8,d),0.);}';
  // ── 水流：一串往下跑的水珠拉長成線 ──
  S.jetV = 'layout(location=0) in vec4 aP;layout(location=1) in vec4 aQ;uniform mat4 uVP;out vec3 vP;out vec4 vQ;out vec3 vS;void main(){vP=aP.xyz;vQ=vec4(aP.w,aQ.w,0.,0.);vS=aQ.xyz;gl_Position=uVP*vec4(aP.xyz,1.);}';
  S.jetF = S.light + `
in vec3 vP,vS;in vec4 vQ;out vec4 o;uniform sampler2D uBg;uniform vec2 uRes;uniform float uA;
void main(){float x=vQ.x,l=fract(vQ.y)*0.+vQ.y;float id=floor(l/8.);l-=id*8.;float n=texture(uNoise,vec2(l*.9-uT*1.9,id*.137+.05)).b,n2=texture(uNoise,vec2(l*2.3-uT*4.6,id*.21+.4)).r;float br=smoothstep(.12,.9,l);float w=mix(.8,.12+1.25*smoothstep(.3,.65,n2),br);float m=smoothstep(w,w-.35,abs(x))*mix(1.,smoothstep(.44,.54,n*.6+n2*.42),br);if(m<.02)discard;
  vec3 V=normalize(uCam-vP);float s=clamp(x/w,-1.,1.);vec3 N=normalize(vS*s+V*sqrt(max(0.,1.-s*s)));vec2 uv=gl_FragCoord.xy/uRes;vec3 c=texture(uBg,clamp(uv-N.xy*.10,.01,.99)).rgb*.8;float vis=gobo(vP);c+=env(reflect(-V,N),.05)*fres(N,V,.04)+uSunC*vis*(.05+.30*pow(abs(s),4.)+.25*smoothstep(.62,.75,n2));o=vec4(c,1.)*m*.72*uA;}`;
})(window);
