import { LIGHTING, NOISE, UNIFORMS } from './common'

/* =============================================================================
 *  FOLIAGE — instanced canopy (broadleaf blobs + conifer cones)
 *
 *  Transition states driven by shared uniforms:
 *    uDry    green → brittle ochre / copper
 *    uBurn   per-tree ignition (burnThreshold) → glowing burn band → char,
 *            leaves are consumed (instance shrinks)
 *    uRegrow fresh emerald flush re-grows on survivors
 *  Wind: global breeze + cursor velocity (uWind) + local cursor push.
 * ============================================================================= */

export const foliageVertex = /* glsl */ `
${UNIFORMS}
${NOISE}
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
`

export const foliageFragment = /* glsl */ `
${UNIFORMS}
${NOISE}
${LIGHTING}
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
`

/* ------------------------------ trunks ---------------------------------- */

export const trunkVertex = /* glsl */ `
${UNIFORMS}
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
`

export const trunkFragment = /* glsl */ `
${UNIFORMS}
${NOISE}
${LIGHTING}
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
`
