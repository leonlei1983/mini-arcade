// 小小水族箱：魚的畫法（脊椎彎曲、鱗片反光、花紋、半透明鰭、會看人的眼睛）
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {}, c = T.v3;
  const VS = () => T.GLSL_FRAME + `
#define NS ${T.SPINE_N}
uniform vec3 uSp[NS]; uniform vec3 uSf[NS]; uniform vec4 uF0; uniform vec4 uF1;   // uF0：身長、脊椎長、肚子、張嘴；uF1：擺尾相位、胸鰭相位、側傾、用力程度
void spine(float s, out vec3 p, out vec3 f){ float ds=uF0.y/float(NS-1), x=clamp(s/ds,0.,float(NS-1)-.001); int i=int(x); float t=x-float(i), h=ds*uF0.x; vec3 a=uSp[i],b=uSp[i+1],m=-uSf[i]*h,n=-uSf[i+1]*h; float t2=t*t,t3=t2*t; p=(2.*t3-3.*t2+1.)*a+(t3-2.*t2+t)*m+(3.*t2-2.*t3)*b+(t3-t2)*n; f=normalize(mix(uSf[i],uSf[i+1],t)); }
void frame(vec3 f, out vec3 u, out vec3 sd){ sd=normalize(cross(f,vec3(0,1,0))); u=cross(sd,f); float a=uF1.z; vec3 u2=u*cos(a)+sd*sin(a); sd=sd*cos(a)-u*sin(a); u=u2; }
vec3 place(vec3 l){ vec3 p,f,u,sd; spine(l.x,p,f); frame(f,u,sd); return p+(u*l.y+sd*l.z)*uF0.x; }
vec3 belly(vec3 l){ float b=uF0.z*smoothstep(.10,.40,l.x)*smoothstep(.98,.58,l.x); l.y*=1.+(l.y<0.?.17:.03)*b; l.z*=1.+.24*b; return l; }
`;
  const BODY_VS = () => VS() + `
in vec3 aP,aN; in vec4 aA; out vec3 vW,vN,vL; out vec4 vA; out vec3 vF,vU;
void main(){ vec3 l=belly(aP); float j=aA.w*uF0.w; l.y-=j*max(0.,-aA.x)*uJaw.y; l.y+=j*max(0.,aA.x)*uJaw.z; l.x+=j*max(0.,-aA.x)*uJaw.y*.35;
 vec3 p,f,u,sd; spine(l.x,p,f); frame(f,u,sd); vW=p+(u*l.y+sd*l.z)*uF0.x; vN=normalize(-f*aN.x+u*aN.y+sd*aN.z); vL=aP; vA=aA; vF=f; vU=u; gl_Position=uVP*vec4(vW,1.); }`.replace('void main', 'uniform vec3 uJaw;\nvoid main');
  // 鱗片：像屋瓦一樣後面壓在前面底下；回傳 (離鱗片中心, 橫向位置, 亂數)
  const SCALE = `
vec3 scale(vec2 p, out vec2 o){ float col=floor(p.x/.5); vec3 r=vec3(1.,0.,0.); o=vec2(0.); for(int k=-1;k<=1;k++){ float c=col+float(k)-1.; float y=floor(p.y-.5*mod(c,2.)+.5)+.5*mod(c,2.); vec2 d=p-vec2(c*.5+.22,y); float l=length(d*vec2(.92,1.05))/.72; if(l<1.&&d.x>-.1){ o=d; r=vec3(l,d.y,h21(vec2(c,y)+3.7)); break; } } return r; }`;
  const ALB = [
    // 霞尾：象牙白底，珊瑚色像水彩一樣從背上暈開
    `vec3 albedo(vec3 l, float v, out float sc, out float irid, out float glow){ sc=1.; irid=.55; glow=0.;
 float n=fbm(vec2(l.x*3.4+uSeed*9.,v*1.7+sign(l.z)*2.+uSeed*5.)), n2_=fbm(vec2(l.x*8.+4.,v*4.+uSeed*3.));
 float m=smoothstep(.34,.62,n*.85+v*.34+.10+(n2_-.5)*.22-smoothstep(.55,1.,l.x)*.05);
 vec3 a=mix(${c(0xfff0dc)},${c(0xf5733c)},m); a=mix(a,${c(0xd23a22)},smoothstep(.62,.98,v*.55+n*.62)*.85);
 a=mix(a,${c(0xffe9d8)},smoothstep(-.35,-.95,v)*.75);
 float head=smoothstep(.25,.17,l.x); a=mix(a,mix(${c(0xffd9bd)},${c(0xf0683a)},smoothstep(-.1,.75,v+n*.5-.2)),head*.75);
 a=mix(a,${c(0xff9d86)},exp(-pow((l.x-.205)/.034,2.)-pow((v+.28)/.22,2.))*.55); a=mix(a,${c(0xf47a48)},smoothstep(.80,.97,l.x+n*.06)*.92); return a; }`,
    // 麻糬：奶油黃，背上一塊可可色帶圓點，白肚子，粉腮
    `vec3 albedo(vec3 l, float v, out float sc, out float irid, out float glow){ sc=0.; irid=.08; glow=0.;
 float n=fbm(vec2(l.x*4.+uSeed*7.,atan(l.y,abs(l.z))*2.+uSeed*3.));
 vec3 a=mix(${c(0xfffaf0)},${c(0xf9cf62)},smoothstep(-.48,.12,v+(n-.5)*.35)); float back=smoothstep(.18,.62,v+(n-.5)*.55-smoothstep(.2,.02,l.x)*.45);
 a=mix(a,${c(0xb9772f)},back*.85);
 vec2 g=vec2(l.x*8.2,atan(l.y,l.z)*2.5+uSeed*4.); vec2 id=floor(g); float d=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=id+vec2(x,y); vec2 o=vec2(h21(q),h21(q+7.3))*.62+.19; float rr=.26+.20*h21(q+1.9); d=min(d,length(g-q-o)-rr); }
 float spot=smoothstep(.05,-.05,d); a=mix(a,mix(${c(0x9a5f26)},${c(0xffe9b4)},smoothstep(.25,.65,back)),spot*smoothstep(.12,.42,v)*.82*smoothstep(.10,.24,l.x));
 a=mix(a,${c(0xff8d7c)},exp(-pow((l.x-.20)/.055,2.)-pow((v+.22)/.20,2.))*.62); a=mix(a,${c(0xf3b64a)},smoothstep(.80,.96,l.x)*.9); return a; }`,
    // 螢梭：玻璃一樣的身體，一道薄荷金的光帶
    `vec3 albedo(vec3 l, float v, out float sc, out float irid, out float glow){ sc=.8; irid=1.25;
 vec3 a=mix(${c(0xd3e4e6)},${c(0x2f6f8c)},smoothstep(-.25,.55,v)); a=mix(a,${c(0x1d3566)},smoothstep(.45,.85,v));
 float line=exp(-pow((v-.16-.10*sin(l.x*3.))/.17,2.))*smoothstep(.13,.24,l.x)*smoothstep(1.03,.86,l.x);
 a=mix(a,mix(${c(0x3df5c4)},${c(0xffd24a)},smoothstep(.45,1.,l.x)),line); glow=line;
 a=mix(a,${c(0xf08a3c)},smoothstep(.80,1.,l.x)*.65); a=mix(a,vec3(.95,.97,1.),exp(-pow((l.x-.34)/.13,2.)-pow((v+.45)/.35,2.))*.8); return a; }`,
  ];
  const BODY_FS = k => T.GLSL + SCALE + `
in vec3 vW,vN,vL,vF,vU; in vec4 vA; out vec4 o; uniform float uSeed; uniform vec4 uLook; uniform vec3 uShape;   // uShape：鰓蓋位置、嘴角長度、鱗片密度
#define SP ${k}
${ALB[k]}
void main(){
 vec3 N=normalize(vN), V=normalize(uCam.xyz-vW), F=normalize(vF); float v=vA.x, s=vL.x; vec3 vv=vL;
 float sc,irid,glow; vec3 a=albedo(vv,v,sc,irid,glow);
 // 鱗片（頭部沒有）
 float body=smoothstep(uShape.x-.02,uShape.x+.05,s), fade=1.; vec3 S=vec3(1.,0.,0.); vec2 of; float hs=0.;
 if(sc>0.){ float ang=(vA.y<.5?vA.y:1.-vA.y); vec2 q=vec2(s*uShape.z,ang*uShape.z*1.05); float px=length(fwidth(q)); fade=smoothstep(.75,.22,px); S=scale(q,of); hs=body*sc*fade;
  N=normalize(N+(-F*(of.x)*.55+cross(N,F)*of.y*.42*(vA.y<.5?1.:-1.))*hs*.55); a*=1.-hs*.20*smoothstep(.72,1.,S.x); a*=1.+hs*(S.z-.5)*.13; a+=a*hs*.16*(1.-S.x); }
 // 鰓蓋：一道弧形的溝，旁邊一條亮邊
 float gx=s-uShape.x-.030*(1.-v*v*1.4), gm=smoothstep(.80,.45,abs(v+.08)); float gr=exp(-pow(gx/.0085,2.))*gm; a*=1.-gr*.48; N=normalize(N+F*gm*.55*(exp(-pow((gx+.012)/.012,2.))-exp(-pow((gx-.010)/.010,2.))));
 // 嘴角：往上彎一點，像在微笑
 float mx=s/uShape.y, my=vL.y+.004-.022*mx*mx*(uShape.y/.06); float ml=exp(-pow(my/.0052,2.))*smoothstep(1.,.7,mx)*smoothstep(.05,.2,mx)*(1.-vA.z)*(1.-smoothstep(.3,.8,uOpen)); a=mix(a,a*vec3(.40,.22,.20),ml*.75);
 a=mix(a,vec3(.16,.028,.03),clamp(vA.z*1.3,0.,1.));
 float nl=dot(N,uL.xyz), nv=max(dot(N,V),0.), dif=clamp((nl+.38)/1.38,0.,1.); vec3 sun=sunAt(vW,1.2);
 float ao=mix(.80,1.,smoothstep(-1.,.35,v))*(1.-vA.z*.8);
 vec3 col=a*(ambAt(N)*ao+sun*dif*dif);
 col+=a*uFill*pow(max(dot(N,normalize(vec3(-.25,.25,1.))),0.),1.4);
 // 邊緣透光：薄的地方（背腹、尾柄）光會穿過來
 float thin=smoothstep(.55,1.,abs(v))*.5+smoothstep(.62,1.,s)*.55; col+=a*a*sun*thin*clamp(.55-nl*.45,0.,1.)*.75;
 vec3 H=normalize(uL.xyz+V), H2=normalize(normalize(vec3(-.35,.55,1.))+V); float nh=max(dot(N,H),0.), nh2=max(dot(N,H2),0.);
 vec3 ir=.55+.45*cos(6.2832*(vec3(0.,.33,.62)+dot(N,V)*.9+S.z*.22+s*.5)); vec3 sp=mix(vec3(1.),ir*1.25,clamp(irid,0.,1.)*body);
 col+=sun*sp*(pow(nh,42.)*.50+pow(nh,9.)*.10*irid*body)*(1.+hs*.9*(1.-S.x)); col+=uFill*sp*(pow(nh2,34.)*.85*(SP==1?.45:1.)+pow(nh2,7.)*.35*irid*body*(.6+.8*S.z));
 #if SP==2
 col+=ir*a*uFill*body*.5*smoothstep(.35,-.1,abs(v+.15)); col+=mix(vec3(.25,1.,.72),vec3(1.,.75,.25),smoothstep(.35,.95,s))*glow*(.10+NIGHT*.95)*(.75+.25*S.z);
 #endif
 float fr=pow(1.-nv,3.2); col+=mix(uAmb.rgb,uTop.rgb,.5)*fr*.55*smoothstep(-.7,.6,N.y)*(1.-vA.z);
 o=vec4(haze(col,vW),distA(vW)); }`.replace('void main', 'uniform vec3 uFill; uniform float uOpen;\nvoid main');

  const FIN_VS = k => VS() + `
in vec3 aP,aN,iA,aB; in vec4 aA; out vec3 vW,vN,vU; out vec4 vA; out float vS;
vec3 D(vec3 l, float r, float q){ float k=aA.z, ph=uF1.x, ef=.45+.55*uF1.w;
 if(k>2.5){ float g=aA.w, a = k<3.5 ? ${k === 1 ? '.95+.62*sin(uF1.y-r*1.5+q*.9)' : k === 2 ? '.55+.45*sin(uF1.y-r*1.2)' : '.62+.40*sin(uF1.y-r*1.5+q*.6)+.10*sin(uF1.y*.5+q*3.)*r'} : .16+.10*sin(uF1.y*.6-r*2.4+g)*(.4+r); vec3 b=aB; if(k<3.5) b=belly(b); else b.y*=1.+uF0.z*.22;
  return place(vec3(b.x+l.x*cos(a), b.y+l.y${k === 0 ? '+(k>3.5?.06*r*r*sin(uF1.y*.7-r*3.):0.)' : ''}, b.z+g*(l.x*sin(a)+(k>3.5?-l.y*.18:0.)))); }
 float w = ${k === 0 ? `k<.5 ? .115*pow(r,1.35)*(sin(q*8.5+r*4.2-ph*.92)+.55*sin(q*17.-r*5.+ph*.61+2.)) : .055*pow(r,1.3)*(sin(q*7.+r*2.6-ph*.9)+.5*sin(q*13.-ph*.7))` : k === 1 ? `k<.5 ? .030*r*sin(q*6.+r*2.-ph*1.2) : .055*r*sin(uF1.y*.8+q*2.4)` : `k<.5 ? .012*r*sin(q*5.-ph) : .018*r*sin(q*4.-ph+r)`};
 l.z+=w*ef; ${k === 0 ? 'if(k>.5&&k<1.5) l.y*=1.-.10*r*sin(ph*.45);' : ''} if(k>1.5) l.y*=1.+uF0.z*.10; return place(l); }
void main(){ float e=.02; float r=aA.x,q=aA.y; vec3 p=D(aP,r,q), a=D(aP+aN*e,r+e,q)-p, b=D(aP+iA*e,r,q+e)-p; vN=cross(a,b); float l=length(vN); vN=l>1e-9?vN/l:vec3(0,0,1); vW=p; vA=aA; vS=aP.x; vec3 pp,f,sd; spine(clamp(aP.x,0.,1.),pp,f); frame(f,vU,sd); gl_Position=uVP*vec4(p,1.); }`;
  const FIN_COL = [
    // 霞尾：根部珊瑚色，往外褪成透明的粉白，最外緣一圈莓紅
    `rays=k<.5?26.:k<1.5?20.:k<2.5?14.:k<3.5?11.:3.; col=mix(${c(0xee5526)},${c(0xff9560)},smoothstep(0.,.50,r+w*.2)); col=mix(col,${c(0xffd2c0)},smoothstep(.45,.92,r+w*.25)); col=mix(col,${c(0xd93a5c)},smoothstep(.80,.985,r)*.85); al=mix(.96,.44,smoothstep(0.,.65,r)); al+=smoothstep(.86,.98,r)*.22; if(k>3.5){col=mix(${c(0xffd7c4)},${c(0xf0607a)},r); al=.75;} if(k>2.5&&k<3.5){al*=.62; col=mix(col,${c(0xffd9c6)},.45);}`,
    `rays=k<.5?13.:k<2.5?9.:12.; col=mix(${c(0xf3b64a)},${c(0xffe9b0)},smoothstep(0.,.8,r)); al=mix(.86,.40,smoothstep(0.,.75,r)); col=mix(col,${c(0xc97a32)},(1.-smoothstep(.03,.10,abs(fract(r*3.-w*.4)-.5)))*.45*step(k,.5));`,
    `rays=k<.5?16.:9.; col=mix(${c(0xc9efe6)},${c(0xffffff)},r*.6); al=mix(.55,.20,smoothstep(0.,.6,r)); if(k<.5){ float b=smoothstep(.10,.28,abs(q-.5))*smoothstep(1.,.72,r); col=mix(col,${c(0xff8a34)},b*.95); al=mix(al,.80,b);} else if(k<1.5){ float b=smoothstep(.45,.95,r)*smoothstep(.5,.1,q); col=mix(col,${c(0xffb24a)},b); al=mix(al,.7,b);} `,
  ];
  const FIN_FS = k => T.GLSL + `
in vec3 vW,vN,vU; in vec4 vA; in float vS; out vec4 o; uniform float uSeed; uniform vec3 uFill;
void main(){ float r=vA.x,q=vA.y,k=vA.z; vec3 N=normalize(vN),V=normalize(uCam.xyz-vW); if(dot(N,V)<0.)N=-N;
 float w=n2(vec2(q*9.+uSeed*20.,r*2.5+k*3.)), rays,al; vec3 col; ${FIN_COL[k]}
 // 鰭條：外段一分為二，邊緣順著鰭條有一點缺刻
 float x=q*rays, fx=fwidth(x), one=abs(fract(x)-.5), two=abs(fract(x*2.)-.5)*.5, br=smoothstep(.42,.62,r), d=mix(one,two,br), wd=mix(.13,.05,r), ray=smoothstep(wd+fx,wd-fx*.5,d)*smoothstep(1.1,.35,fx);
 float bump=(fract(mix(x,x*2.,br))-.5)*smoothstep(.9,.3,fx); 
 vec3 side=normalize(cross(N,vU)+1e-4); N=normalize(N+side*bump*.55);
 float edge=1.-smoothstep(.965-.07*w*w,1.-.03*w,r+.018*cos(x*6.2832));
 al=clamp(al*(1.+ray*.75)*(.82+.36*w),0.,.97); float lead=k<2.5&&k>.5?smoothstep(.05,.0,q):0.; al=mix(al,.9,lead*.7);
 float nl=dot(N,uL.xyz); vec3 sun=sunAt(vW,1.8);
 // 正面受光＋背面透過來的光
 vec3 lit=ambAt(N)*.70+sun*(max(nl,0.)*.40+max(-nl,0.)*.46+.16); vec3 c=col*lit*(1.-ray*.22)+col*col*sun*.24+col*uFill*.55;
 vec3 H=normalize(uL.xyz+V),H2=normalize(normalize(vec3(-.35,.55,1.))+V); float nh=pow(max(abs(dot(N,H)),0.),26.),nh2=pow(max(dot(N,H2),0.),18.); vec3 ir=.6+.4*cos(6.2832*(vec3(0.,.3,.6)+dot(N,V)*1.2+r*.6)); vec3 sp=(sun*nh*.30+uFill*nh2*.55)*ir;
 ${k === 2 ? 'c+=vec3(1.,.6,.2)*NIGHT*.10*step(k,.5);' : ''}
 float graz=1.-abs(dot(N,V)); al=clamp(al+graz*graz*.25,0.,.97)*edge; vec3 h=haze(c+sp,vW); o=vec4(h*al,al); }`;

  const EYE_VS = () => VS() + `
in vec3 aP; uniform vec4 uEye; uniform vec4 uLook; out vec3 vW,vN; flat out vec3 vAx,vGz,vUp; 
void main(){ vec3 l=vec3(uEye.xy,uEye.z), p,f,u,sd; spine(l.x,p,f); frame(f,u,sd); float g=sign(uEye.z); vec3 ctr=p+(u*l.y+sd*l.z)*uF0.x; vec3 ax=normalize(sd*g+f*.30+u*.06);
 vec3 t=uLook.xyz-ctr; vec3 gz=ax; if(uLook.w>0.){ t=normalize(t); float d=dot(t,ax); vec3 tan_=t-ax*d; float m=length(tan_); float a=min(atan(m,d),.72)*uLook.w; gz=normalize(ax*cos(a)+tan_/max(m,1e-4)*sin(a)); }
 vec3 e1=normalize(cross(u,ax)), e2=cross(ax,e1); vec3 n=ax*aP.x+e1*aP.y+e2*aP.z; vW=ctr+n*uEye.w*uF0.x; vN=n; vAx=ax; vGz=gz; vUp=e2; gl_Position=uVP*vec4(vW,1.); }`;
  const EYE_FS = () => T.GLSL + `
in vec3 vW,vN; flat in vec3 vAx,vGz,vUp; out vec4 o; uniform vec3 uIris,uIris2,uSkin,uFill; uniform vec4 uLid;  // uLid：上眼皮、下眼皮（笑）、瞳孔大小、虹膜大小
void main(){ vec3 N=normalize(vN),V=normalize(uCam.xyz-vW); float g=acos(clamp(dot(N,vGz),-1.,1.)), aa=fwidth(g)+.01, y=dot(N,vUp), ax=dot(N,vAx);
 float ang=atan(dot(cross(vGz,vUp),N),dot(vUp,N)); float st=.75+.25*n2(vec2(ang*7.,g*9.));
 vec3 iris=mix(uIris2,uIris,smoothstep(uLid.z,uLid.w,g))*st; iris*=1.+.9*smoothstep(.2,-.9,dot(normalize(N-vGz*dot(N,vGz)+1e-4),vUp))*smoothstep(uLid.w,uLid.z,g);
 vec3 c=mix(iris,vec3(.93,.92,.88),smoothstep(uLid.w-aa,uLid.w+aa,g)*.0); c=mix(c,uIris*.16,smoothstep(uLid.w-.12,uLid.w+.04,g)); c=mix(vec3(.006,.008,.014),c,smoothstep(uLid.z-aa,uLid.z+aa,g));
 vec3 sun=sunAt(vW,2.); float nl=clamp(dot(N,uL.xyz)*.6+.4,0.,1.); vec3 col=c*(uAmb.rgb*.9+sun*nl*.6+uFill*.8);
 // 高光：固定在光來的方向，大小各一點
 vec3 h1=normalize(vAx*.95+vUp*.52+vec3(-.42,.0,.12)), h2=normalize(vAx*.95-vUp*.42+vec3(.40,0.,.1)); float a1=acos(clamp(dot(N,h1),-1.,1.)),a2=acos(clamp(dot(N,h2),-1.,1.)); vec3 hl=(uTop.rgb*.5+uSun.rgb*.7+.25)*(1.-NIGHT*.35);
 col+=hl*(smoothstep(.27+aa,.27-aa,a1)*1.35+smoothstep(.13+aa,.13-aa,a2)*.55); col+=uTop.rgb*pow(1.-max(dot(N,V),0.),3.)*.35;
 // 眼皮與眼眶
 float lt=mix(1.25,-1.05,uLid.x), lb=mix(-1.25,-.22,uLid.y); float x=dot(N,cross(vUp,vAx)); float lid=max(smoothstep(lt-.03,lt+.03,y-.10*x*x),smoothstep(lb+.03,lb-.03,y+.55*x*x*uLid.y)); lid=max(lid,smoothstep(.34,.22,ax));
 vec3 sk=uSkin*(ambAt(N)+sun*nl*.8+uFill*.6); col=mix(col,sk,lid); float rim=smoothstep(.36,.20,ax); col=mix(col,sk*.55,rim*.7);
 o=vec4(haze(col,vW),distA(vW)); }`;

  const LOOK = {
    veil: { shape: [.228, .060, 32], iris: 0xd98a2b, iris2: 0xffd27a, skin: 0xf2936a, pupil: .72, irisR: 1.04 },
    puff: { shape: [.285, .075, 0], iris: 0x2f8f8a, iris2: 0x9af0d8, skin: 0xe2a94c, pupil: .74, irisR: 1.08 },
    dart: { shape: [.215, .045, 30], iris: 0x8fb8c4, iris2: 0xe8fff8, skin: 0x7fa6b2, pupil: .62, irisR: 1.05 },
  };
  T.createFishDraw = function (G) {
    const kinds = Object.keys(T.SPECIES), P = {}, eye = G.program(EYE_VS(), EYE_FS(), 'eye'), ball = T.sphereMesh(18, 24), ballM = G.mesh(ball.attrs, ball.index);
    kinds.forEach((k, i) => { const b = T.bodyMesh(k), f = T.finMesh(k); P[k] = { body: G.program(BODY_VS(), BODY_FS(i), k + ' body'), fin: G.program(FIN_VS(i), FIN_FS(i), k + ' fin'), bm: G.mesh(b.attrs, b.index), fm: G.mesh(f.attrs, f.index) }; });
    const sp = new Float32Array(T.SPINE_N * 3), sf = new Float32Array(T.SPINE_N * 3);
    function setup(pr, f, env) {
      T.spine(f, T.SPINE_N, sp, sf, env.calm); const roll = Math.max(-0.5, Math.min(0.5, -f.yawV * f.sp.bank * 0.5));
      pr.use().set('uSp', sp).set('uSf', sf).set('uF0', [f.len, f.sp.tail, f.belly, f.mouth]).set('uF1', [f.phase, f.fin, roll, Math.min(1.3, f.act)]).set('uSeed', f.seed).set('uFill', env.fill).set('uLook', [f.lookX, f.lookY, f.lookZ, f.look]);
    }
    return {
      tris: kinds.reduce((a, k) => a + (P[k].bm.tris + P[k].fm.tris + ballM.tris * 2) * T.SPECIES[k].n, 0),
      body(f, env) {
        const L = LOOK[f.kind], S = T.SHAPE[f.kind], p = P[f.kind]; setup(p.body, f, env); p.body.set('uJaw', S.lip).set('uShape', L.shape).set('uOpen', f.mouth); p.bm.draw();
        setup(eye, f, env); eye.set('uIris', T.lin(L.iris)).set('uIris2', T.lin(L.iris2)).set('uSkin', T.lin(L.skin)); const happy = Math.min(1, f.happy) * 0.75, wide = f.mode === 'curious' || f.mode === 'food' ? 1.1 : 1; eye.set('uLid', [f.lid, happy, L.pupil * wide * (1 + env.night * 0.12), L.irisR]);
        const side = T.eyeSide(f.kind); for (const g of [1, -1]) { eye.set('uEye', [S.eye[0], S.eye[1], side * g, S.eye[2]]); ballM.draw(); }
      },
      fins(f, env) { const p = P[f.kind]; setup(p.fin, f, env); p.fm.draw(); },
    };
  };
})(window);
