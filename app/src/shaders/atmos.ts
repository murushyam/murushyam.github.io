import { Effect, EffectAttribute, BlendFunction } from 'postprocessing'
import { Uniform, Vector2 } from 'three'

/* =============================================================================
 *  ATMOSPHERIC POST-PROCESS (single convolution pass)
 *   1. Heat shimmer  — rising, scroll-velocity-amplified refraction near ground
 *   2. Lens rain     — sliding droplets refract the scene + slanted streaks
 *   3. Crepuscular rays — 1-D radial march toward the projected sun
 *   4. Lightning flash, chromatic fringe, film grain
 * ============================================================================= */

const fragment = /* glsl */ `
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
`

export class AtmosEffect extends Effect {
  constructor({ raySteps = 28 }: { raySteps?: number } = {}) {
    super('AtmosEffect', fragment, {
      attributes: EffectAttribute.CONVOLUTION,
      blendFunction: BlendFunction.NORMAL,
      defines: new Map([['RAY_STEPS', String(Math.max(1, raySteps))]]),
      uniforms: new Map<string, Uniform>([
        ['uT', new Uniform(0)],
        ['uHaze', new Uniform(0)],
        ['uRainAmt', new Uniform(0)],
        ['uFlashAmt', new Uniform(0)],
        ['uRaysAmt', new Uniform(0)],
        ['uSunUv', new Uniform(new Vector2(0.5, 0.7))],
        ['uAsp', new Uniform(1)],
        ['uChroma', new Uniform(0.002)],
        ['uGrain', new Uniform(0.035)],
      ]),
    })
  }
  set(name: string, value: number) {
    ;(this.uniforms.get(name) as Uniform<number>).value = value
  }
  get sunUv() {
    return (this.uniforms.get('uSunUv') as Uniform<Vector2>).value
  }
}
