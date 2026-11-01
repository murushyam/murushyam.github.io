import { LIGHTING, NOISE, UNIFORMS } from './common'

/* =============================================================================
 *  TERRAIN — forest floor through the five phases
 *    healthy litter/grass → desiccated soil with voronoi crack network
 *    → burn front + char + smouldering speckle → wet soil, puddles w/ rain &
 *    cursor ripples reflecting the storm sky → moss / emerald regrowth patches
 * ============================================================================= */

export const terrainVertex = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const terrainFragment = /* glsl */ `
${UNIFORMS}
uniform vec4 uRipples[8];
${NOISE}
${LIGHTING}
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
`
