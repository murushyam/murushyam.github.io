import{j as u,r as S,u as E,a as we,E as Se,B as be,b as Me,d as ze,e as Ae,T as ke,f as Fe,V as Re,C as Te,P as Ce}from"./r3f-CtumjsoB.js";import{z as We,a2 as L,y as me,h as Q,c as y,f as pe,a3 as Z,a4 as ee,a5 as he,R as Ne,a6 as _e,d as te,u as B,a7 as je,a8 as Be,a9 as De,aa as Pe,ab as Ve,ac as ge,J as Ge,ad as $e,ae as xe,a1 as Ie,af as Ee,x as Ue,N as Le}from"./three-Bq6k1UA-.js";import{i as C,U as p,s as d,a as H,h as V,e as f,r as oe,c as He}from"./index-CMvFDm3u.js";import"./motion-woSDs_-7.js";const W=`
uniform float uTime;
uniform vec3  uSunDir;
uniform vec3  uSunColor;
uniform vec3  uAmbient;
uniform vec3  uFogColor;
uniform float uFogDensity;
uniform vec3  uSkyTop;
uniform vec3  uHorizon;
uniform float uDry, uBurn, uFire, uSmoke, uSmolder, uWet, uRain, uRegrow, uStorm, uFlash;
uniform vec2  uWind;
uniform float uGust;
uniform vec2  uMouseNdc;
uniform vec3  uMouseGround;
uniform float uMouseForce;
uniform float uAspect;
`,D=`
#define FBM_OCT ${C?3:5}
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
vec2  hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1,0)), u.x), mix(hash12(i + vec2(0,1)), hash12(i + vec2(1,1)), u.x), u.y);
}
float vnoise3(vec3 p){
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3. - 2. * f);
  float a = mix(mix(hash13(i), hash13(i + vec3(1,0,0)), u.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), u.x), u.y);
  float b = mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), u.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), u.x), u.y);
  return mix(a, b, u.z);
}
float fbm(vec2 p){
  float a = .5, s = 0.;
  for (int i = 0; i < FBM_OCT; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; }
  return s;
}
/* The wildfire front: per-location ignition threshold in burn-progress space.
   Sweeps west → east with noisy fingering so the front looks organic. */
float burnThreshold(vec2 xz){
  return 0.05 + 0.62 * clamp((xz.x + 70.) / 140., 0., 1.) + 0.24 * vnoise(xz * 0.045) + 0.05 * sin(xz.y * 0.06);
}
`,U=`
vec3 shade(vec3 albedo, vec3 N, float wrap){
  float ndl = max(0., (dot(N, uSunDir) + wrap) / (1. + wrap));
  vec3 amb = uAmbient + uFlash * vec3(.55, .62, .85);
  return albedo * (uSunColor * ndl + amb);
}
vec3 applyFog(vec3 col, float dist){
  float f = 1. - exp(-pow(uFogDensity * dist, 2.));
  return mix(col, uFogColor + uFlash * vec3(.25, .28, .35), clamp(f, 0., 1.));
}
vec3 fireColor(float k){ // black-body-ish ramp, HDR so bloom picks it up
  return mix(vec3(1.9, .42, .06), vec3(3.4, 1.55, .45), k);
}
`,qe=`
${W}
attribute float aWing;
attribute float aSeed;
uniform float uFlapSpeed;
uniform float uFlapAmp;
varying float vWing;
varying vec3 vWorld;
void main(){
  vec3 p = position;
  float flap = sin(uTime * uFlapSpeed * (.85 + aSeed * .3) + aSeed * 40.);
  p.y += flap * abs(aWing) * uFlapAmp;
  p.x *= 1. - abs(aWing) * abs(flap) * .15;
  vec4 w = instanceMatrix * vec4(p, 1.);
  vWing = aWing;
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`,Oe=`
${W}
${U}
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vWing;
varying vec3 vWorld;
void main(){
  vec3 col = mix(uColorA, uColorB, abs(vWing));
  col = col * (uAmbient * 1.5 + uSunColor * .35);
  col = applyFog(col, length(vWorld - cameraPosition));
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function $(e,r,l={},o={}){return new We({vertexShader:e,fragmentShader:r,uniforms:{...p,...l},...o})}function Ye(e){const r=new pe;let l,o;return e==="bird"?(l=[0,0,.5,-.06,0,-.4,.06,0,-.4,0,0,.18,-.9,.05,-.15,0,0,-.18,0,0,.18,0,0,-.18,.9,.05,-.15],o=[0,0,0,0,-1,0,0,0,1]):(l=[0,0,.25,-.03,0,-.25,.03,0,-.25,0,0,.2,-.55,0,.35,-.4,0,-.3,0,0,.2,.4,0,-.3,.55,0,.35],o=[0,0,0,0,-1,-1,0,1,1]),r.setAttribute("position",new Z(l,3)),r.setAttribute("aWing",new Z(o,1)),r}const t={v:new y,a:new y,c:new y,s:new y,ndc:new y,right:new y,up:new y,fwd:new y,center:new y,m:new ee,q:new he,sc:new y,zero:new y,look:new ee};function ie({kind:e,count:r,scale:l,speed:o,colorA:s,colorB:n,flapSpeed:m,flapAmp:c}){const a=Math.max(6,Math.round(r*(d.quality<1?.35:1))),b=S.useRef(null),{geometry:v,material:w,pos:h,vel:z}=S.useMemo(()=>{const M=Ye(e),A=H(e==="bird"?5:11),F=new Float32Array(a);for(let k=0;k<a;k++)F[k]=A();M.setAttribute("aSeed",new L(F,1));const g=$(qe,Oe,{uFlapSpeed:{value:m},uFlapAmp:{value:c},uColorA:{value:new Q(s)},uColorB:{value:new Q(n)}},{side:me}),i=Array.from({length:a},()=>new y((A()-.5)*40,8+A()*10,-20-A()*30)),T=Array.from({length:a},()=>new y(A()-.5,(A()-.5)*.2,A()-.5).setLength(o));return{geometry:M,material:g,pos:i,vel:T}},[a,e]);return E(({camera:M},A)=>{A=Math.min(A,1/20);const F=e==="bird"?Math.min(1,f.birds):Math.min(1,f.butterflies),g=e==="bird"?f.flee:f.flee*2;M.getWorldDirection(t.fwd),t.right.crossVectors(t.fwd,M.up).normalize(),t.up.crossVectors(t.right,t.fwd).normalize(),t.center.copy(M.position).addScaledVector(t.fwd,e==="bird"?32:13),t.center.y=e==="bird"?Math.max(t.center.y+9,12):V(t.center.x,t.center.z)+2.2;const i=o*(1+g*2.6),T=e==="bird"?26:9;for(let k=0;k<a;k++){const x=h[k],R=z[k];t.a.set(0,0,0),t.c.set(0,0,0),t.s.set(0,0,0);let _=0;for(let N=0;N<a;N++){if(k===N)continue;const G=x.distanceToSquared(h[N]);G<36&&(_++,t.a.add(z[N]),t.c.add(h[N]),G<2.5&&t.s.add(t.v.subVectors(x,h[N]).divideScalar(G+.01)))}_>0&&(t.a.divideScalar(_).sub(R).multiplyScalar(.9),t.c.divideScalar(_).sub(x).multiplyScalar(.35));const j=t.v.copy(t.a).add(t.c).addScaledVector(t.s,2.2),ae=t.zero.subVectors(t.center,x),K=ae.length();if(K>T*.5&&j.addScaledVector(ae,.06*(K-T*.5)/K*(1-g)),e==="butterfly"&&j.add(t.ndc.set(Math.sin(k*12.9+performance.now()*.003),Math.cos(k*7.1+performance.now()*.004)*.6,Math.sin(k*3.3+performance.now()*.002)).multiplyScalar(3)),g>.01&&(j.addScaledVector(t.right,9*g).addScaledVector(t.up,2.5*g),j.x+=Math.sin(k*1.7+performance.now()*.006)*6*g),d.mouseActive){t.ndc.copy(x).project(M);const N=(t.ndc.x-d.mouse.x)*(window.innerWidth/window.innerHeight),G=t.ndc.y-d.mouse.y,re=N*N+G*G;if(re<.09&&t.ndc.z<1){const ne=(.09-re)*160;j.addScaledVector(t.right,N*ne).addScaledVector(t.up,G*ne)}}R.addScaledVector(j,A);const q=R.length();q>i&&R.multiplyScalar(i/q),q<o*.4&&R.multiplyScalar(o*.4/(q+1e-4)),x.addScaledVector(R,A),g>.3&&(t.ndc.copy(x).project(M),(t.ndc.x>1.4||x.distanceTo(t.center)>T*2.5)&&(x.copy(t.center).addScaledVector(t.right,-T*1.2).addScaledVector(t.up,(Math.random()-.4)*10),x.addScaledVector(t.fwd,(Math.random()-.5)*20))),e==="butterfly"&&(x.y=Math.max(x.y,V(x.x,x.z)+.6));const ye=k/a<F?l:0;t.look.lookAt(t.zero.set(0,0,0),t.ndc.copy(R).negate(),M.up),t.q.setFromRotationMatrix(t.look),t.m.compose(x,t.q,t.sc.setScalar(ye)),b.current.setMatrixAt(k,t.m)}b.current.instanceMatrix.needsUpdate=!0}),u.jsx("instancedMesh",{ref:b,args:[v,w,a],frustumCulled:!1})}function Ke(){return u.jsxs(u.Fragment,{children:[u.jsx(ie,{kind:"bird",count:64,scale:.55,speed:6,colorA:"#14161a",colorB:"#2a2f36",flapSpeed:11,flapAmp:.45}),u.jsx(ie,{kind:"butterfly",count:26,scale:.32,speed:2.2,colorA:"#f2a541",colorB:"#3fa7d6",flapSpeed:24,flapAmp:.5})]})}const se=new URLSearchParams(window.location.search),le=se.has("t")?Math.min(5,Math.max(0,Number(se.get("t")))):null,ce=new Ne,ue=new _e(new y(0,1,0),0),P=new y,fe=new y,I=new y,X=new y;function Xe(){const{camera:e,size:r}=we(),l=S.useRef(0),o=S.useRef(0),s=S.useRef(new y(0,6,-20));return S.useEffect(()=>{p.uAspect.value=r.width/r.height},[r]),E(({clock:n},m)=>{const c=Math.min(m,.06666666666666667),a=n.elapsedTime;le!==null&&(d.progress=d.smooth=le/5),d.smooth+=(d.progress-d.smooth)*(1-Math.exp(-c*(oe?20:3.2))),He(d.smooth);const b=Math.min(Math.abs(d.velocity)/2500,1.5);d.mouseVel.multiplyScalar(Math.exp(-c*2.5)),p.uWind.value.lerp(new te(d.mouseVel.x*.35,-d.mouseVel.y*.25),1-Math.exp(-c*3)),p.uGust.value+=(b*(.4+f.heat)-p.uGust.value)*(1-Math.exp(-c*4)),p.uTime.value=a,p.uSunDir.value.copy(f.sunDir),p.uSunColor.value.copy(f.sun).multiplyScalar(f.sunI),p.uAmbient.value.copy(f.ambient),p.uFogColor.value.copy(f.fog),p.uFogDensity.value=f.fogD,p.uSkyTop.value.copy(f.skyTop),p.uHorizon.value.copy(f.horizon),p.uDry.value=f.dry,p.uBurn.value=f.burn,p.uFire.value=f.fire*(.85+.15*Math.sin(a*13)*Math.sin(a*7.3)),p.uSmoke.value=f.smoke,p.uSmolder.value=f.smolder,p.uWet.value=f.wet,p.uRain.value=f.rain,p.uRegrow.value=f.regrow,p.uStorm.value=f.storm,p.uFlash.value=d.flash,p.uMouseNdc.value.copy(d.mouseActive?d.mouse:new te(9,9));const v=d.mouseVel.length();if(p.uMouseForce.value+=((d.mouseActive?.35+Math.min(v*.6,1.2):0)-p.uMouseForce.value)*(1-Math.exp(-c*5)),d.mouseActive){ce.setFromCamera(d.mouse,e);let M=0,A=!1;for(let F=0;F<3&&(ue.constant=-M,!!ce.ray.intersectPlane(ue,P));F++)M=V(P.x,P.z),A=!0;A&&P.distanceTo(e.position)<140?(d.mouseGround.copy(P),p.uMouseGround.value.copy(P),f.wet>.15&&v>.15&&a-o.current>.12&&(o.current=a,p.uRipples.value[l.current++%8].set(P.x,P.z,a,Math.min(1,v)))):p.uMouseGround.value.set(0,-999,0)}else p.uMouseGround.value.set(0,-999,0);const w=oe?0:1;I.copy(f.camPos),I.x+=d.mouse.x*1.1*w,I.y+=d.mouse.y*.5*w;const h=(f.fire*.05+d.flash*.08)*w;I.x+=Math.sin(a*23)*h,I.y+=Math.sin(a*31+1)*h,e.position.lerp(I,1-Math.exp(-c*2.5));const z=V(e.position.x,e.position.z)+1.4;e.position.y<z&&(e.position.y=z),X.copy(f.camLook),X.x+=d.mouse.x*2*w,s.current.lerp(X,1-Math.exp(-c*2.5)),fe.copy(s.current),e.lookAt(fe)}),null}const Je=`
uniform float uT;
uniform float uHaze;
uniform float uRainAmt;
uniform float uFlashAmt;
uniform float uRaysAmt;
uniform vec2  uSunUv;
uniform float uAsp;
uniform float uChroma;
uniform float uGrain;

float atm_h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float atm_n(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(atm_h(i), atm_h(i + vec2(1,0)), u.x), mix(atm_h(i + vec2(0,1)), atm_h(i + vec2(1,1)), u.x), u.y);
}

/* ---- 1. HEAT SHIMMER -------------------------------------------------------
   Two octaves of value noise scrolled upward (convective plumes), masked to the
   lower 2/3 of the frame where the hot surface layer is. */
vec2 atm_heat(vec2 uv){
  float mask = smoothstep(.95, .15, uv.y);
  vec2 q = vec2(uv.x * uAsp * 9., uv.y * 16. - uT * 2.4);
  float a = atm_n(q) - .5;
  float b = atm_n(q * 2.1 + 7.3) - .5;
  return vec2(a + b * .5, (b - a) * .6) * .011 * uHaze * mask;
}

/* ---- 2. LENS RAIN ----------------------------------------------------------
   A jittered grid of droplets with stick–slip sliding.  Returns a pseudo
   normal (xy) used to refract the frame, and a highlight mask (z). */
vec3 atm_drops(vec2 uv, float t, float scale){
  vec2 st = uv * vec2(uAsp, 1.) * scale;
  st.y += t * .05;
  vec2 id = floor(st);
  vec2 gv = fract(st) - .5;
  float n = atm_h(id);
  if (n < .38) return vec3(0.);
  float slide = fract(t * (.04 + .09 * n) + n * 13.);
  float stick = smoothstep(0., 1., slide);
  float y = .38 - stick * .76 + sin(slide * 31.) * .015;
  float x = (atm_h(id + 3.1) - .5) * .6 + sin(slide * 17. + n * 6.) * .025;
  vec2 p = gv - vec2(x, y);
  float r = .07 + .09 * atm_h(id + 7.7);
  float d = length(p * vec2(1., .8));
  float m = smoothstep(r, r * .55, d);
  // trail of tiny beads above the drop
  vec2 tp = gv - vec2(x, 0.);
  float trail = smoothstep(.04, .015, length(vec2(tp.x, fract(tp.y * 7. ) - .5) * vec2(1., .14)))
              * smoothstep(y, y + .5, gv.y) * smoothstep(.5, y, gv.y) * .7;
  return vec3(p / r * m + vec2(0., trail * .2), max(m, trail));
}

float atm_streaks(vec2 uv, float t, float cols, float speed){
  uv.x += uv.y * .14;                     // wind slant
  float cx = uv.x * cols;
  float id = floor(cx);
  float n = atm_h(vec2(id, 4.2));
  if (n < .4) return 0.;
  float fx = abs(fract(cx) - .5);
  float v = fract(uv.y * (1.2 + n) + t * speed * (1. + n) + n * 9.);
  float seg = smoothstep(0., .04, v) * smoothstep(.22, .04, v);
  return seg * smoothstep(.12, 0., fx);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  vec2 o = atm_heat(uv);

  vec3 dropsA = vec3(0.), dropsB = vec3(0.);
  if (uRainAmt > .01){
    dropsA = atm_drops(uv, uT, 4.5);
    dropsB = atm_drops(uv + .37, uT * 1.3, 8.);
    o += (dropsA.xy + dropsB.xy * .6) * .028 * uRainAmt;
  }

  vec2 suv = uv + o;
  vec2 ca = (uv - .5) * uChroma;
  vec3 col;
  col.r = texture2D(inputBuffer, suv + ca).r;
  col.g = texture2D(inputBuffer, suv).g;
  col.b = texture2D(inputBuffer, suv - ca).b;

  // ---- 3. CREPUSCULAR RAYS (radial march toward the sun, bright pixels only)
  if (uRaysAmt > .01){
    vec2 dir = (uSunUv - uv) / float(RAY_STEPS) * .85;
    vec2 tc = uv + dir * atm_h(uv * 1731. + fract(uT)); // dithered start kills step banding
    float decay = 1.;
    vec3 acc = vec3(0.);
    for (int i = 0; i < RAY_STEPS; i++){
      tc += dir;
      vec3 s = texture2D(inputBuffer, clamp(tc, 0., 1.)).rgb;
      float l = max(dot(s, vec3(.299, .587, .114)) - .9, 0.);
      acc += s * l * decay;
      decay *= .955;
    }
    col += acc / float(RAY_STEPS) * uRaysAmt * 2.4;
  }

  // ---- 2b. rain streaks + droplet highlights
  if (uRainAmt > .01){
    float s = atm_streaks(uv, uT, 160., 2.6) * .55 + atm_streaks(uv * 1.7 + .3, uT, 260., 3.4) * .35;
    col += vec3(.62, .7, .8) * s * uRainAmt * 1.1;
    col += vec3(.8, .85, .95) * (dropsA.z + dropsB.z * .5) * uRainAmt * .06;
    col *= 1. - .12 * uRainAmt;
  }

  // ---- 4. lightning + grain
  col += vec3(.75, .8, 1.) * uFlashAmt * .35;
  col += (atm_h(uv * 913. + fract(uT) * 71.) - .5) * uGrain;
  outputColor = vec4(col, inputColor.a);
}
`;class Qe extends Se{constructor({raySteps:r=28}={}){super("AtmosEffect",Je,{attributes:Me.CONVOLUTION,blendFunction:be.NORMAL,defines:new Map([["RAY_STEPS",String(Math.max(1,r))]]),uniforms:new Map([["uT",new B(0)],["uHaze",new B(0)],["uRainAmt",new B(0)],["uFlashAmt",new B(0)],["uRaysAmt",new B(0)],["uSunUv",new B(new te(.5,.7))],["uAsp",new B(1)],["uChroma",new B(.002)],["uGrain",new B(.035)]])})}set(r,l){this.uniforms.get(r).value=l}get sunUv(){return this.uniforms.get("uSunUv").value}}const J=new y,ve=new y;let O=0;function Ze(){const e=S.useMemo(()=>new Qe({raySteps:C?1:28}),[]);return E(({camera:r,clock:l,size:o})=>{O+=(Math.min(Math.abs(d.velocity)/2500,1)-O)*.08,e.set("uT",l.elapsedTime),e.set("uHaze",f.heat*(1+O*.8)),e.set("uRainAmt",f.rain),e.set("uFlashAmt",d.flash),e.set("uAsp",o.width/o.height),e.set("uChroma",Math.min(.0035,8e-4+f.heat*.0012+f.fire*.0012+O*.001)),r.getWorldDirection(ve);const s=ve.dot(f.sunDir);J.copy(r.position).addScaledVector(f.sunDir,400).project(r),e.sunUv.set(J.x*.5+.5,J.y*.5+.5);const n=s>0?je.smoothstep(s,.2,.75):0;e.set("uRaysAmt",C?0:f.rays*n*(1-f.storm))}),u.jsxs(ze,{multisampling:0,children:[u.jsx("primitive",{object:e}),C?u.jsx(u.Fragment,{}):u.jsx(Ae,{intensity:.9,luminanceThreshold:.95,luminanceSmoothing:.2,mipmapBlur:!0,radius:.7}),u.jsx(ke,{mode:Fe.ACES_FILMIC}),u.jsx(Re,{offset:.25,darkness:.62})]})}const et=`
${W}
${D}
attribute float aSeed;
varying vec3  vWorld;
varying vec3  vNormal;
varying float vSeed;
varying float vTh;
varying float vLocalY;
varying float vRegrow;

void main(){
  vec3 ipos = vec3(instanceMatrix[3]);
  float th  = burnThreshold(ipos.xz) + (aSeed - .5) * .06;
  float burnt = smoothstep(th - .01, th + .12, uBurn);
  float regrow = smoothstep(aSeed * .45, aSeed * .45 + .55, uRegrow) * burnt;

  // organic lumpy silhouette
  vec3 p = position;
  float n = vnoise3(p * 1.6 + aSeed * 13.7);
  p += normal * (n - .5) * .55;

  // leaves are consumed by the fire, then a flush of new growth returns
  float k = mix(1., .0, burnt);
  k = mix(k, .78, regrow);
  p *= k;

  vec4 world = instanceMatrix * vec4(p, 1.);

  // wind: heavier sway higher in the crown, desiccated canopies flutter harder
  float lift = clamp(position.y * .5 + .5, 0., 1.);
  vec2 breeze = vec2(.35, .12) + uWind * 2.2;
  float w = sin(uTime * (1.1 + uGust * 2.) + aSeed * 6.2831 + world.x * .08)
          + .45 * sin(uTime * 2.7 + world.z * .21 + aSeed * 3.);
  world.xz += breeze * (.18 + .12 * w) * (1. + uDry * .6 + uGust * 1.5) * lift * (1. - burnt * .7);

  // cursor wind vortex on the ground plane
  vec2 dm = world.xz - uMouseGround.xz;
  float fm = exp(-dot(dm, dm) * .012) * uMouseForce;
  world.xz += normalize(dm + 1e-4) * fm * 1.4 * lift;

  vWorld = world.xyz;
  vNormal = normalize(mat3(instanceMatrix) * normal);
  vSeed = aSeed;
  vTh = th;
  vLocalY = position.y;
  vRegrow = regrow;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,tt=`
${W}
${D}
${U}
varying vec3  vWorld;
varying vec3  vNormal;
varying float vSeed;
varying float vTh;
varying float vLocalY;
varying float vRegrow;

void main(){
  vec3 N = normalize(vNormal);
  float grain = vnoise3(vWorld * 1.3 + vSeed * 7.);

  // --- healthy canopy
  vec3 deep  = vec3(.035, .11, .03);
  vec3 lush  = vec3(.12, .30, .06);
  vec3 col = mix(deep, lush, clamp(grain * .9 + vSeed * .35 + vLocalY * .2, 0., 1.));

  // --- desiccation: patchy ochre/copper browning
  vec3 ochre  = vec3(.55, .33, .07);
  vec3 copper = vec3(.42, .14, .04);
  float dryMask = smoothstep(.2, .8, uDry + (grain - .5) * .6 + (vSeed - .5) * .3);
  col = mix(col, mix(ochre, copper, grain), dryMask);

  // --- burn front (noisy, climbs the crown from below)
  float local = uBurn - vTh + (fbm(vWorld.xz * .9 + vWorld.y) - .5) * .14 - vLocalY * .035;
  float charred = smoothstep(0., .07, local);
  float band = exp(-pow(local / .03, 2.));
  vec3 charC = vec3(.018, .015, .013);
  col = mix(col, charC, charred);

  // --- regrowth flush
  vec3 fresh = vec3(.16, .52, .14);
  col = mix(col, fresh * (.8 + grain * .5), vRegrow);

  vec3 lit = shade(col, N, .6);
  // translucency when back-lit by the sun (sun-shafts through leaves)
  float back = pow(max(0., dot(normalize(vWorld - cameraPosition), uSunDir)), 6.);
  lit += col * uSunColor * back * .9 * (1. - charred);

  // emissive fire
  float flick = .65 + .35 * vnoise(vec2(uTime * 9. + vSeed * 30., vWorld.y * 3.));
  lit += fireColor(flick) * band * (uFire + .1) * .9;
  // smouldering cracks
  float crack = smoothstep(.72, .9, vnoise3(vWorld * 5. + vec3(0., uTime * .35, 0.)));
  lit += fireColor(.1) * crack * charred * (uSmolder * .8 + uFire * .4) * (1. - vRegrow);

  lit = applyFog(lit, length(vWorld - cameraPosition));
  gl_FragColor = vec4(lit, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,ot=`
${W}
attribute float aSeed;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vSeed;
varying float vY;
void main(){
  vec4 world = instanceMatrix * vec4(position, 1.);
  float lift = clamp(position.y, 0., 1.);
  vec2 breeze = vec2(.35, .12) + uWind * 2.2;
  world.xz += breeze * lift * lift * (.18 + .08 * sin(uTime * 1.1 + aSeed * 6.28));
  vWorld = world.xyz;
  vNormal = normalize(mat3(instanceMatrix) * normal);
  vSeed = aSeed;
  vY = position.y;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,at=`
${W}
${D}
${U}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vSeed;
varying float vY;
void main(){
  vec3 N = normalize(vNormal);
  float bark = vnoise(vec2(atan(N.z, N.x) * 3., vWorld.y * 4.));
  vec3 col = mix(vec3(.06, .04, .025), vec3(.16, .10, .06), bark);
  float th = burnThreshold(vWorld.xz);
  float local = uBurn - th - vY * .05 + (bark - .5) * .1;
  float charred = smoothstep(-.02, .08, local);
  col = mix(col, vec3(.015, .012, .01) + bark * .015, charred);
  vec3 lit = shade(col, N, .3);
  float band = exp(-pow(local / .04, 2.));
  lit += fireColor(bark) * band * uFire * 1.8;
  float crack = smoothstep(.84, .97, vnoise(vec2(vWorld.y * 2.5 + uTime * .15, atan(N.z, N.x) * 2. + vSeed * 9.)));
  lit += fireColor(.15) * crack * charred * (uSmolder * .7 + uFire * .4) * (1. - uWet * .8);
  lit = applyFog(lit, length(vWorld - cameraPosition));
  gl_FragColor = vec4(lit, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function rt(e){const r=H(1337),l=[];let o=0;for(;l.length<e&&o++<e*40;){const s=(r()-.5)*150,n=14-r()*135;if(Math.abs(s)<7+Math.max(0,n+10)*.25&&n>-26||n>10&&Math.abs(s)<20)continue;const m=n>-40?3.2:4.4;if(l.some(a=>(a.x-s)**2+(a.z-n)**2<m*m))continue;const c=r()<.32;l.push({x:s,z:n,y:V(s,n),h:5+r()*6.5,r:.22+r()*.22,conifer:c,seed:r()})}return l}function nt(){const e=S.useMemo(()=>rt(C?170:460),[]),r=S.useRef(null),l=S.useRef(null),o=S.useRef(null),s=S.useMemo(()=>{const c=e.filter(b=>!b.conifer).length,a=e.length-c;return{blobs:c*3,cones:a*3,trunks:e.length}},[e]),n=S.useMemo(()=>{const c=new Be(1,C?1:2),a=new De(1,1,C?7:10,3),b=new Pe(.62,1,1,7,3);b.translate(0,.5,0);const v=w=>new L(new Float32Array(w),1);return c.setAttribute("aSeed",v(s.blobs)),a.setAttribute("aSeed",v(s.cones)),b.setAttribute("aSeed",v(s.trunks)),{blob:c,cone:a,trunk:b}},[s]),m=S.useMemo(()=>({foliage:$(et,tt),trunk:$(ot,at)}),[]);return S.useLayoutEffect(()=>{const c=new ee,a=new he,b=new y,v=new y,w=new Ve,h=H(7);let z=0,M=0;const A=n.blob.getAttribute("aSeed"),F=n.cone.getAttribute("aSeed"),g=n.trunk.getAttribute("aSeed");e.forEach((i,T)=>{const k=i.conifer?i.h*.55:i.h*.72;if(c.compose(v.set(i.x,i.y-.3,i.z),a.identity(),b.set(i.r,k,i.r)),o.current.setMatrixAt(T,c),g.setX(T,i.seed),i.conifer)for(let x=0;x<3;x++){const R=(1.9-x*.5)*(.8+i.seed*.4),_=3.2-x*.6;c.compose(v.set(i.x,i.y+i.h*.38+x*1.75+_*.5,i.z),a.setFromEuler(w.set(0,h()*6.28,0)),b.set(R,_,R)),l.current.setMatrixAt(M,c),F.setX(M++,i.seed)}else for(let x=0;x<3;x++){const R=h()*Math.PI*2,_=x===0?0:1.1+h()*.8,j=(x===0?2.6:1.8+h()*.7)*(.75+i.seed*.5);c.compose(v.set(i.x+Math.cos(R)*_,i.y+i.h*.72+(x===0?1.2:h()*1.2),i.z+Math.sin(R)*_),a.setFromEuler(w.set(h(),h()*6.28,h())),b.set(j*1.1,j*(.75+h()*.2),j)),r.current.setMatrixAt(z,c),A.setX(z++,Math.min(.999,i.seed+(h()-.5)*.1))}});for(const i of[r.current,l.current,o.current])i.instanceMatrix.needsUpdate=!0,i.computeBoundingSphere();A.needsUpdate=F.needsUpdate=g.needsUpdate=!0},[e,n]),u.jsxs("group",{children:[u.jsx("instancedMesh",{ref:o,args:[n.trunk,m.trunk,s.trunks],frustumCulled:!1}),u.jsx("instancedMesh",{ref:r,args:[n.blob,m.foliage,s.blobs],frustumCulled:!1}),u.jsx("instancedMesh",{ref:l,args:[n.cone,m.foliage,s.cones],frustumCulled:!1})]})}const it=`
${W}
${D}
attribute vec3 aOffset;
attribute vec4 aParams;
varying vec3  vWorld;
varying float vT;
varying float vSeed;
varying float vKind;
varying float vBurnt;
varying float vRegrow;

void main(){
  float h = aParams.x, yaw = aParams.y, seed = aParams.z, kind = aParams.w;
  float th = burnThreshold(aOffset.xz);
  float burnt = smoothstep(th - .01, th + .05, uBurn);
  float regrow = smoothstep(seed * .5, seed * .5 + .5, uRegrow);

  float height = kind < .5
    ? h * mix(1., .14, burnt) * mix(1., .78, uDry * (1. - burnt))
    : 0.;
  // pioneer sprouts burst upward with slight overshoot
  float pop = regrow * (1. + .18 * sin(regrow * 3.1416));
  height = mix(height, h * (kind < .5 ? 1.05 : 1.35), pop * burnt);

  vec3 p = position;
  p.y *= height;
  p.x *= (kind > .5 ? 2.2 : 1.) * (1. + pop * .3);

  float c = cos(yaw), s = sin(yaw);
  p.xz = mat2(c, -s, s, c) * p.xz;

  float t = position.y; // 0..1 along blade
  vec2 wind = vec2(.35, .12) + uWind * 3.;
  float wav = sin(uTime * (1.7 + uGust * 3.) + aOffset.x * .35 + aOffset.z * .21 + seed * 6.28);
  vec2 bend = wind * (.35 + .25 * wav) * (1. + uGust * 2.);

  vec3 world = aOffset + p;
  vec2 dm = world.xz - uMouseGround.xz;
  float fm = exp(-dot(dm, dm) * .08) * (uMouseForce + .25 * step(-900., uMouseGround.y));
  bend += normalize(dm + 1e-4) * fm * 1.4;
  world.xz += bend * t * t * height;
  world.y  -= length(bend) * t * t * height * .25;

  vWorld = world;
  vT = t;
  vSeed = seed;
  vKind = kind;
  vBurnt = burnt;
  vRegrow = pop;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
}
`,st=`
${W}
${D}
${U}
varying vec3  vWorld;
varying float vT;
varying float vSeed;
varying float vKind;
varying float vBurnt;
varying float vRegrow;

void main(){
  vec3 base = mix(vec3(.04, .12, .02), vec3(.20, .42, .08), vT);
  base *= .8 + vSeed * .4;
  vec3 straw = mix(vec3(.30, .19, .06), vec3(.70, .52, .22), vT);
  vec3 col = mix(base, straw, smoothstep(.15, .9, uDry + (vSeed - .5) * .4));
  col = mix(col, vec3(.02, .017, .015), vBurnt);
  vec3 fresh = vKind > .5 ? mix(vec3(.06, .3, .06), vec3(.45, .9, .3), vT) : mix(vec3(.05, .22, .04), vec3(.3, .68, .16), vT);
  col = mix(col, fresh, vRegrow * vBurnt);

  vec3 N = normalize(vec3(0., 1., 0.) + vec3(sin(vSeed * 40.), 0., cos(vSeed * 40.)) * .4);
  vec3 lit = shade(col, N, .8);
  float back = pow(max(0., dot(normalize(vWorld - cameraPosition), uSunDir)), 4.);
  lit += col * uSunColor * back * vT * 1.2;
  float th = burnThreshold(vWorld.xz);
  float band = exp(-pow((uBurn - th) / .02, 2.));
  lit += fireColor(vT) * band * uFire * 2. * vT;
  lit = applyFog(lit, length(vWorld - cameraPosition));
  gl_FragColor = vec4(lit, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function lt(){const r=[],l=[];for(let s=0;s<=4;s++){const n=s/4,m=.06*(1-n*.9);r.push(-m,n,0,m,n,0)}for(let s=0;s<4;s++){const n=s*2;l.push(n,n+1,n+2,n+1,n+3,n+2)}const o=new ge;return o.setAttribute("position",new Z(r,3)),o.setIndex(l),o}function ct(){const{geometry:e,material:r}=S.useMemo(()=>{const l=C?2600:14e3,s=l+(C?700:3200),n=lt(),m=new Float32Array(s*3),c=new Float32Array(s*4),a=H(99);for(let v=0;v<s;v++){const w=v>=l,h=22-Math.pow(a(),1.4)*70,z=(a()-.5)*(40+(22-h)*.9);m[v*3]=z,m[v*3+1]=V(z,h)-.05,m[v*3+2]=h,c[v*4]=w?.35+a()*.5:.45+a()*1,c[v*4+1]=a()*Math.PI*2,c[v*4+2]=a(),c[v*4+3]=w?1:0}n.setAttribute("aOffset",new L(m,3)),n.setAttribute("aParams",new L(c,4)),n.instanceCount=s;const b=$(it,st,{},{side:me});return{geometry:n,material:b}},[]);return u.jsx("mesh",{geometry:e,material:r,frustumCulled:!1})}const de=64;function ut(){const e=S.useRef(null),r=S.useRef(3),l=S.useRef(0),{geometry:o,material:s}=S.useMemo(()=>{const m=new pe;m.setAttribute("position",new Ge(new Float32Array(de*2*3),3)),m.setDrawRange(0,0);const c=new $e({color:new Q(9,9.5,12),transparent:!0,toneMapped:!1});return{geometry:m,material:c}},[]),n=m=>{const c=o.getAttribute("position").array,a=new y;m.getWorldDirection(a);const b=m.position.x+a.x*70+(Math.random()-.5)*90,v=m.position.z+a.z*70-20-Math.random()*40;let w=[new y(b+(Math.random()-.5)*30,95,v),new y(b,V(b,v),v)],h=14;for(let g=0;g<5;g++){const i=[];for(let T=0;T<w.length-1;T++){const k=w[T],x=w[T+1],R=k.clone().lerp(x,.5);R.x+=(Math.random()-.5)*h,R.z+=(Math.random()-.5)*h*.5,i.push(k,R)}i.push(w[w.length-1]),w=i,h*=.55}let z=0;const M=(g,i)=>{z>=de*2||(c.set([g.x,g.y,g.z,i.x,i.y,i.z],z*3),z+=2)};for(let g=0;g<w.length-1;g++)M(w[g],w[g+1]);const A=Math.floor(w.length*.35);let F=w[A];for(let g=0;g<6;g++){const i=F.clone().add(new y((Math.random()-.3)*6,-5-Math.random()*4,(Math.random()-.5)*3));M(F,i),F=i}o.setDrawRange(0,z),o.getAttribute("position").needsUpdate=!0,o.computeBoundingSphere(),l.current=1};return E(({camera:m},c)=>{f.storm>.45&&!oe&&(r.current-=c,r.current<=0&&(n(m),r.current=1.6+Math.random()*4)),l.current=Math.max(0,l.current-c*3.2);const a=l.current,b=a>0?a*(.6+.4*Math.sin(a*40)):0;d.flash=Math.max(d.flash*Math.exp(-c*6),b),s.opacity=Math.min(1,a*2),e.current.visible=a>.02}),u.jsx("lineSegments",{ref:e,geometry:o,material:s,frustumCulled:!1})}const ft=e=>`
#define KIND ${e}
${W}
${D}
attribute vec4 aSeed;
uniform vec3  uBoxMin;
uniform vec3  uBoxSize;
uniform float uAmount;
uniform float uSize;
uniform float uSwirl;
uniform float uPull;
varying vec2  vUv;
varying float vAlpha;
varying float vHeat;
varying float vSeed;
varying float vDepth;

void main(){
  vUv = uv;
  vSeed = aSeed.w;
  vec3 p = uBoxMin + aSeed.xyz * uBoxSize;
  float t = uTime;
  float size = uSize;
  float rot = 0.;
  vAlpha = 1.;
  vHeat = 0.;

#if KIND == 0
  p.x += sin(t * .21 + aSeed.y * 40.) * 2.2 + uWind.x * 4.;
  p.y += sin(t * .33 + aSeed.x * 30.) * 1.2;
  p.z += cos(t * .17 + aSeed.z * 50.) * 2.2;
  size *= .5 + aSeed.w;
  vAlpha = .55 + .45 * sin(t * 2. + aSeed.w * 60.);
#elif KIND == 1
  float life = fract(aSeed.w * 7.31 + t * (.16 + aSeed.x * .22));
  p.y = uBoxMin.y + life * uBoxSize.y;
  p.x += sin(t * 1.7 + aSeed.y * 20. + life * 6.) * 1.6 * life + (uWind.x * 6. + 2.) * life * life * 4.;
  p.z += cos(t * 1.3 + aSeed.z * 20. + life * 5.) * 1.4 * life;
  vAlpha = smoothstep(0., .06, life) * (1. - life);
  vHeat = 1. - life;
  size *= (.5 + aSeed.w) * (1. - life * .55);
#elif KIND == 2
  float life = fract(aSeed.w * 3.7 + t * (.025 + aSeed.x * .02));
  p.y = uBoxMin.y + life * uBoxSize.y;
  p.x += life * life * 30. + sin(t * .2 + aSeed.y * 9.) * 3.;
  vAlpha = smoothstep(0., .15, life) * (1. - smoothstep(.6, 1., life));
  size *= (.6 + aSeed.w * .8) * (1. + life * 2.2);
  rot = t * .05 * (aSeed.y - .5) + aSeed.z * 6.28;
#else
  float life = fract(aSeed.w * 5.1 + t * (.035 + aSeed.x * .03));
  p.y = uBoxMin.y + (1. - life) * uBoxSize.y;
  p.x += sin(t * .9 + aSeed.y * 20.) * 1.5 + uWind.x * 6. * life;
  p.z += cos(t * .7 + aSeed.z * 20.) * 1.5;
  vAlpha = smoothstep(0., .1, life) * smoothstep(1., .9, life);
  size *= .45 + aSeed.w * .7;
  rot = t * (1. + aSeed.y * 2.) + aSeed.z * 6.28;
#endif

  // instances beyond the current amount collapse (smooth density ramps)
  float on = smoothstep(aSeed.w - .03, aSeed.w + .03, uAmount);
  size *= on;

  vec4 mv = modelViewMatrix * vec4(p, 1.);

  // ---- screen-space pointer vortex / attractor
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / clip.w;
  vec2 d = ndc - uMouseNdc;
  d.x *= uAspect;
  float r2 = dot(d, d);
  float f = exp(-r2 * 9.) * uMouseForce;
  vec2 tang = vec2(-d.y, d.x);
  vec2 push = (tang * uSwirl - d * uPull) * f;
  push.x /= uAspect;
  mv.xy += push * (-mv.z) * .6;
  vHeat += f * .4;

  float c = cos(rot), s = sin(rot);
  vec2 corner = (uv - .5) * size;
  corner = mat2(c, -s, s, c) * corner;
#if KIND == 3
  corner.y *= .55 + .45 * sin(t * 3. + aSeed.x * 40.); // flake tumbling
#endif
  mv.xy += corner;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`,vt=e=>`
#define KIND ${e}
${W}
${D}
${U}
varying vec2  vUv;
varying float vAlpha;
varying float vHeat;
varying float vSeed;
varying float vDepth;

void main(){
  vec2 q = vUv - .5;
  float r = length(q);
  vec3 col;
  float a;
#if KIND == 0
  a = smoothstep(.5, .0, r);
  a *= a;
  col = mix(vec3(1., .95, .7), uSunColor, .5) * 1.4;
  a *= vAlpha * .8;
#elif KIND == 1
  float core = smoothstep(.5, .0, r);
  a = core * core * vAlpha;
  col = fireColor(clamp(vHeat * 1.2, 0., 1.)) * (1.2 + core * 2.);
#elif KIND == 2
  float n = fbm(q * 3.2 + vSeed * 17. + uTime * .03);
  a = smoothstep(.5, .1, r) * (n * 1.25 - .15);
  a = clamp(a, 0., 1.) * vAlpha * .55;
  vec3 smoke = mix(vec3(.05, .045, .045), vec3(.22, .2, .19), n);
  // under-lit by the fire
  smoke += vec3(.9, .28, .06) * uFire * (1. - vUv.y) * .7;
  col = smoke + uFlash * .4;
  col = applyFog(col, vDepth * .6);
#else
  float edge = vnoise(q * 8. + vSeed * 20.);
  a = smoothstep(.45, .25, r + edge * .15) * vAlpha;
  col = mix(vec3(.25, .24, .23), vec3(.75, .73, .7), vSeed) * (uSunColor + uAmbient * 2.);
  col += fireColor(.1) * step(.92, vSeed) * uSmolder;
#endif
  if (a < .003) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function Y({kind:e,count:r,boxMin:l,boxSize:o,size:s,amount:n,swirl:m=0,pull:c=0,additive:a,seed:b=1}){const v=Math.max(8,Math.round(r*d.quality)),{geometry:w,material:h}=S.useMemo(()=>{const z=new xe(1,1),M=new ge;M.index=z.index,M.setAttribute("position",z.getAttribute("position")),M.setAttribute("uv",z.getAttribute("uv"));const A=H(b*7919+e),F=new Float32Array(v*4);for(let i=0;i<F.length;i++)F[i]=A();M.setAttribute("aSeed",new L(F,4)),M.instanceCount=v;const g=$(ft(e),vt(e),{uBoxMin:{value:new y(...l)},uBoxSize:{value:new y(...o)},uAmount:{value:0},uSize:{value:s},uSwirl:{value:m},uPull:{value:c}},{transparent:!0,depthWrite:!1,blending:a?Ie:Ee});return{geometry:M,material:g}},[v,e]);return E(()=>{const z=Math.min(1,Math.max(0,n(f)));h.uniforms.uAmount.value=z}),u.jsx("mesh",{geometry:w,material:h,frustumCulled:!1,renderOrder:e===2?2:3})}function dt(){return u.jsxs(u.Fragment,{children:[u.jsx(Y,{kind:0,count:1400,boxMin:[-30,.5,-40],boxSize:[60,14,62],size:.11,amount:e=>e.pollen*.95,pull:-.25,swirl:.6}),u.jsx(Y,{kind:1,count:2600,boxMin:[-45,0,-70],boxSize:[90,32,80],size:.16,amount:e=>e.fire+e.smolder*.25,swirl:2.4,pull:.9,additive:!0,seed:2}),u.jsx(Y,{kind:2,count:340,boxMin:[-60,-2,-95],boxSize:[110,45,100],size:11,amount:e=>e.smoke*.95,swirl:1.6,pull:.5,seed:3}),u.jsx(Y,{kind:3,count:1800,boxMin:[-30,0,-45],boxSize:[60,22,66],size:.16,amount:e=>e.ash,swirl:.4,pull:-1.2,seed:4})]})}const mt=`
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  gl_Position = p.xyww; // pin to far plane
}
`,pt=`
${W}
${D}
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uSkyTop, pow(smoothstep(-.02, .65, h), .75));
  col = mix(uFogColor, col, smoothstep(-.12, .04, h));

  // sun disc + mie glow
  float sd = max(dot(d, uSunDir), 0.);
  float veil = 1. - uStorm * .92 - uSmoke * .5;
  col += uSunColor * (pow(sd, 1400.) * 40. + pow(sd, 18.) * .45 + pow(sd, 3.) * .12) * max(veil, 0.);

  // procedural clouds — fair-weather cumulus → cumulonimbus deck
  vec2 cp = d.xz / max(h + .08, .06);
  cp = cp * .55 + vec2(uTime * (.008 + uStorm * .03), uTime * .004);
  float c = fbm(cp) * .7 + fbm(cp * 2.3 + 4.) * .3;
  float cover = mix(.66, .2, uStorm);
  float cm = smoothstep(cover, cover + .28, c) * smoothstep(-.02, .2, h);
  vec3 lit = uSunColor * .55 + uAmbient * 1.2;
  vec3 cloud = mix(lit, vec3(.02, .025, .032), uStorm * .9 * smoothstep(.2, .9, c));
  // pyro-convective smoke deck tinted by the fire glow
  cloud = mix(cloud, vec3(.12, .04, .02) + vec3(1.2, .35, .06) * uFire * (1. - h), uSmoke * .85);
  col = mix(col, cloud, cm * (.55 + .45 * uStorm + .3 * uSmoke));

  // lightning illuminates the cloud base
  col += uFlash * vec3(.7, .75, 1.) * (.4 + cm * 2.5);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function ht(){const e=S.useRef(null),r=S.useMemo(()=>$(mt,pt,{},{side:Ue,depthWrite:!1}),[]);return E(({camera:l})=>e.current.position.copy(l.position)),u.jsx("mesh",{ref:e,material:r,renderOrder:-10,frustumCulled:!1,children:u.jsx("sphereGeometry",{args:[500,48,24]})})}const gt=`
varying vec3 vWorld;
varying vec3 vNormal;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`,xt=`
${W}
uniform vec4 uRipples[8];
${D}
${U}
varying vec3 vWorld;
varying vec3 vNormal;

// Voronoi edge distance (F2 - F1) for desiccation cracks
float cracks(vec2 p){
  vec2 n = floor(p), f = fract(p);
  float f1 = 8., f2 = 8.;
  for (int j = -1; j <= 1; j++)
  for (int i = -1; i <= 1; i++){
    vec2 g = vec2(float(i), float(j));
    vec2 o = hash22(n + g);
    float d = length(g + o - f);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return f2 - f1;
}

// Procedural raindrop ripple rings in a jittered grid
float rainRipples(vec2 p, float t){
  vec2 id = floor(p), gv = fract(p) - .5;
  float h = hash12(id);
  float life = fract(t * (.9 + h * .6) + h * 7.);
  vec2 c = (hash22(id) - .5) * .6;
  float d = length(gv - c);
  float r = life * .45;
  return sin(clamp((d - r) * 40., -3.1416, 3.1416)) * smoothstep(.06, 0., abs(d - r)) * (1. - life);
}

void main(){
  vec3 N = normalize(vNormal);
  vec2 xz = vWorld.xz;
  float dist = length(vWorld - cameraPosition);
  float n1 = fbm(xz * .18);
  float n2 = vnoise(xz * 1.7);

  // --- healthy forest floor
  vec3 moss   = vec3(.06, .14, .035);
  vec3 litter = vec3(.12, .085, .04);
  vec3 col = mix(moss, litter, smoothstep(.35, .75, n1 + n2 * .2));

  // --- desiccation + crack network
  vec3 dryC = vec3(.38, .27, .13);
  col = mix(col, dryC * (.8 + n2 * .35), smoothstep(.1, .9, uDry + (n1 - .5) * .5));
  float cr = cracks(xz * .55 + n1);
  float crackLine = (1. - smoothstep(.02, .085, cr)) * smoothstep(.3, 1., uDry) * (1. - uWet);
  col *= 1. - crackLine * .75;
  // fake normal bump from cracks
  N = normalize(N + vec3(n2 - .5, 0., n1 - .5) * crackLine * .6);

  // --- fire front, char and embers
  float th = burnThreshold(xz);
  float local = uBurn - th + (n2 - .5) * .06;
  float charred = smoothstep(-.01, .06, local);
  col = mix(col, vec3(.02, .018, .016) + n2 * .02, charred);
  float band = exp(-pow(local / .025, 2.));

  // --- wet soil + puddles
  float puddle = smoothstep(.56, .66, fbm(xz * .07 + 3.1)) * uWet * smoothstep(55., 8., dist);
  col *= 1. - uWet * .45;

  // --- regrowth
  float g = fbm(xz * .35 + 11.);
  float sprout = smoothstep(1. - uRegrow, 1. - uRegrow + .25, g + .1);
  col = mix(col, vec3(.10, .34, .07) * (.75 + n2 * .5), sprout * uRegrow);

  vec3 lit = shade(col, N, .2);

  // puddle reflection with rain + cursor ripples
  if (puddle > .001){
    vec2 rp = vec2(0.);
    float e = .06;
    float r0 = rainRipples(xz * 1.6, uTime) * uRain;
    float rx = rainRipples((xz + vec2(e, 0.)) * 1.6, uTime) * uRain;
    float rz = rainRipples((xz + vec2(0., e)) * 1.6, uTime) * uRain;
    rp += vec2(rx - r0, rz - r0) * 3.;
    for (int i = 0; i < 8; i++){
      vec4 R = uRipples[i];
      float age = uTime - R.z;
      if (age < 0. || age > 3.) continue;
      vec2 d = xz - R.xy;
      float l = length(d);
      float wave = sin(l * 7. - age * 9.) * exp(-age * 1.4) * smoothstep(age * 3.2 + .4, age * 3.2 - .6, l) * R.w;
      rp += normalize(d + 1e-4) * wave * .35;
    }
    vec3 Np = normalize(vec3(rp.x, 1., rp.y));
    vec3 V = normalize(vWorld - cameraPosition);
    vec3 Rf = reflect(V, Np);
    vec3 sky = mix(uHorizon, uSkyTop, clamp(Rf.y * 1.6, 0., 1.)) + uFlash * vec3(.8, .85, 1.);
    float fres = .25 + .75 * pow(1. - max(dot(-V, Np), 0.), 4.);
    float spec = pow(max(dot(Rf, uSunDir), 0.), 120.) * 3.;
    lit = mix(lit, sky * .85 + uSunColor * spec, puddle * fres);
  }

  // emissive fire front & smouldering speckle
  float flick = .6 + .4 * vnoise(xz * 2. + uTime * 4.);
  lit += fireColor(flick) * band * (uFire * 1.4 + .05);
  float ember = smoothstep(.9, .98, vnoise(xz * 2.2 + vec2(uTime * .2, 0.)) * vnoise(xz * 7.)  * 1.6) * charred;
  lit += fireColor(.05) * ember * (uSmolder * .5 + uFire * .4) * (1. - uWet * .9) * (1. - uRegrow);

  lit = applyFog(lit, dist);
  gl_FragColor = vec4(lit, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function yt(){const e=S.useMemo(()=>{const l=C?140:260,o=new xe(420,420,l,l);o.rotateX(-Math.PI/2),o.translate(0,0,-110);const s=o.attributes.position;for(let n=0;n<s.count;n++)s.setY(n,V(s.getX(n),s.getZ(n)));return o.computeVertexNormals(),o},[]),r=S.useMemo(()=>$(gt,xt),[]);return u.jsx("mesh",{geometry:e,material:r,frustumCulled:!1})}function zt({onReady:e}){const[r,l]=S.useState(C?1.25:1.5);return u.jsx(Te,{className:"!fixed inset-0",dpr:r,camera:{fov:52,near:.1,far:1200,position:[0,6,26]},gl:{antialias:!1,powerPreference:"high-performance",stencil:!1,depth:!0},onCreated:({gl:o})=>{o.toneMapping=Le,o.setClearColor("#0b1110"),requestAnimationFrame(()=>e?.())},"aria-hidden":!0,children:u.jsx(Ce,{onDecline:()=>l(o=>Math.max(.75,o-.25)),onIncline:()=>l(o=>Math.min(C?1.5:2,o+.25)),onChange:({fps:o})=>d.fps=o,children:u.jsxs(S.Suspense,{fallback:null,children:[u.jsx(Xe,{}),u.jsx(ht,{}),u.jsx(yt,{}),u.jsx(nt,{}),u.jsx(ct,{}),u.jsx(Ke,{}),u.jsx(dt,{}),u.jsx(ut,{}),u.jsx(Ze,{})]})})})}export{zt as default};
