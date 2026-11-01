import { LIGHTING, NOISE, UNIFORMS } from './common'

/* =============================================================================
 *  GRASS + POST-FIRE SPROUTS (instanced blades)
 *  aParams = (height, yaw, seed, kind) — kind 0: understorey grass,
 *  kind 1: pioneer sprout that only appears during succession.
 * ============================================================================= */

export const grassVertex = /* glsl */ `
${UNIFORMS}
${NOISE}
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
`

export const grassFragment = /* glsl */ `
${UNIFORMS}
${NOISE}
${LIGHTING}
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
`
