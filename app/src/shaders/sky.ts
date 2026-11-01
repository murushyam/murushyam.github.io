import { NOISE, UNIFORMS } from './common'

export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  gl_Position = p.xyww; // pin to far plane
}
`

export const skyFragment = /* glsl */ `
${UNIFORMS}
${NOISE}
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
`
