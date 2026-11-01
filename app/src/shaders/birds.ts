import { LIGHTING, UNIFORMS } from './common'

/* Instanced flapping silhouettes — aWing: 0 = body, ±1 = wing tip weight. */
export const birdVertex = /* glsl */ `
${UNIFORMS}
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
`

export const birdFragment = /* glsl */ `
${UNIFORMS}
${LIGHTING}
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
`
