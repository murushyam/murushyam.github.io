import { LIGHTING, NOISE, UNIFORMS } from './common'

/* =============================================================================
 *  GPU PARTICLES — billboarded instanced quads, animated entirely on the GPU
 *  (no CPU buffers updated per frame).  One shader, four behaviours:
 *    KIND 0 pollen / spores   — lazy brownian drift, sun-lit
 *    KIND 1 embers / sparks   — buoyant rise, curl-ish swirl, HDR additive
 *    KIND 2 smoke             — billowing fBm puffs lit by the fire below
 *    KIND 3 ash flakes        — tumbling fall, flutter
 *  Pointer interaction is done in screen space so it works at every depth:
 *    uSwirl  tangential vortex strength (updraft vortex for sparks/smoke)
 *    uPull   radial attraction (>0) / repulsion (<0)
 * ============================================================================= */

export const particleVertex = (kind: number) => /* glsl */ `
#define KIND ${kind}
${UNIFORMS}
${NOISE}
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
`

export const particleFragment = (kind: number) => /* glsl */ `
#define KIND ${kind}
${UNIFORMS}
${NOISE}
${LIGHTING}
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
`
