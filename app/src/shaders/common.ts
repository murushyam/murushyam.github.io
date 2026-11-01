import { isMobile } from '../lib/env'

/** Shared uniform declarations — every scene material receives the same uniform objects. */
export const UNIFORMS = /* glsl */ `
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
`

export const NOISE = /* glsl */ `
#define FBM_OCT ${isMobile ? 3 : 5}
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
`

export const LIGHTING = /* glsl */ `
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
`
