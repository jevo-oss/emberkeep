// v12 render pipeline (after threejs-aaa-graphics-builder + threejs-aaa-vfx-builder guidance, vendored in /skills):
// HalfFloat MSAA scene target -> soft-knee bright pass -> two-level blurred bloom (1/4 and 1/8 res) ->
// one composite pass doing exposure, ACES filmic tone map, split-tone grade, vignette, light grain,
// event-driven hurt edge pulse and brief impact chromatic punch, then sRGB encode. Falls back to direct render.
import * as THREE from './three.module.min.js';
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BRIGHT = `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThr, uKnee; varying vec2 vUv;
void main(){ vec3 c = 0.25 * (texture2D(tSrc, vUv + uTexel * vec2(-1.,-1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.,-1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1.,1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.,1.)).rgb);
  c = min(c, vec3(24.0)); float br = max(c.r, max(c.g, c.b)); float s = clamp(br - uThr + uKnee, 0.0, 2.0 * uKnee); s = s * s / (4.0 * uKnee + 1e-4);
  float w = max(s, br - uThr) / max(br, 1e-4); gl_FragColor = vec4(c * w, 1.0); }`;
const DOWN = `uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main(){ vec3 c = 0.25 * (texture2D(tSrc, vUv + uTexel * vec2(-1.,-1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.,-1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1.,1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.,1.)).rgb); gl_FragColor = vec4(c, 1.0); }`;
// 9-tap gaussian folded into 5 bilinear fetches
const BLUR = `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
  vec2 o1 = uDir * 1.3846153846, o2 = uDir * 3.2307692308;
  c += (texture2D(tSrc, vUv + o1).rgb + texture2D(tSrc, vUv - o1).rgb) * 0.3162162162;
  c += (texture2D(tSrc, vUv + o2).rgb + texture2D(tSrc, vUv - o2).rgb) * 0.0702702703; gl_FragColor = vec4(c, 1.0); }`;
const COMP = `uniform sampler2D tScene, tB1, tB2; uniform float uBloom, uExp, uT, uHurt, uPunch, uVig, uGrain, uSat; uniform vec2 uRes; varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 d = vUv - 0.5; float r2 = dot(d, d);
  vec3 c;
  if (uPunch > 0.01) { vec2 off = d * uPunch * 0.012; c = vec3(texture2D(tScene, vUv + off).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv - off).b); }
  else c = texture2D(tScene, vUv).rgb;
  vec3 b = texture2D(tB1, vUv).rgb * 0.7 + texture2D(tB2, vUv).rgb * 0.9;
  c += b * uBloom;
  c *= uExp;
  // v13 OSRS daylight grade: neutral, slightly punchy colour, soft shoulder only on hot VFX, light corner falloff
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c = (c - 0.5) * 1.06 + 0.5;
  c = mix(c, 1.0 - exp(-c * 1.35) * 0.98, smoothstep(0.75, 1.6, max(c.r, max(c.g, c.b))));
  c = clamp(c, 0.0, 1.0);
  float vig = smoothstep(0.75, 0.18, r2 * uVig);
  c *= mix(0.78, 1.0, vig);
  c = mix(c, vec3(0.85, 0.06, 0.03), uHurt * smoothstep(0.08, 0.32, r2) * 0.55);
  c = srgb(c);
  c += (hash(vUv * uRes + fract(uT) * 91.7) - 0.5) * uGrain;
  gl_FragColor = vec4(c, 1.0); }`;
export function makePost(renderer) {
  const gl2 = renderer.capabilities.isWebGL2;
  const mk = (samples, depth) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples, depthBuffer: depth, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const main = mk(gl2 ? 4 : 0, true), half = mk(0, false), q1 = mk(0, false), q2 = mk(0, false), e1 = mk(0, false), e2 = mk(0, false);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad);
  const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  const mBright = M(BRIGHT, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: 1.25 }, uKnee: { value: 0.35 } });
  const mDown = M(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
  const mBlur = M(BLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  const U = { tScene: { value: main.texture }, tB1: { value: q1.texture }, tB2: { value: e1.texture }, uBloom: { value: 0.3 }, uExp: { value: 1.0 }, uT: { value: 0 }, uHurt: { value: 0 }, uPunch: { value: 0 }, uVig: { value: 0.9 }, uGrain: { value: 0.0 }, uSat: { value: 1.12 }, uRes: { value: new THREE.Vector2() } };
  const mComp = M(COMP, U);
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(sc, cam); };
  let W = 1, H = 1;
  const P = { enabled: gl2, hurt: 0, punch: 0, U,
    setSize(w, h) { W = Math.max(2, w | 0); H = Math.max(2, h | 0); main.setSize(W, H); half.setSize(W >> 1, H >> 1); q1.setSize(W >> 2, H >> 2); q2.setSize(W >> 2, H >> 2); e1.setSize(W >> 3, H >> 3); e2.setSize(W >> 3, H >> 3); U.uRes.value.set(W, H); },
    render(scene, camera, dt, t) {
      if (!P.enabled) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      mBright.uniforms.tSrc.value = main.texture; mBright.uniforms.uTexel.value.set(0.5 / W, 0.5 / H); pass(mBright, half);
      mDown.uniforms.tSrc.value = half.texture; mDown.uniforms.uTexel.value.set(1 / (W >> 1), 1 / (H >> 1)); pass(mDown, q1);
      mBlur.uniforms.tSrc.value = q1.texture; mBlur.uniforms.uDir.value.set(1 / (W >> 2), 0); pass(mBlur, q2);
      mBlur.uniforms.tSrc.value = q2.texture; mBlur.uniforms.uDir.value.set(0, 1 / (H >> 2)); pass(mBlur, q1);
      mDown.uniforms.tSrc.value = q1.texture; mDown.uniforms.uTexel.value.set(1 / (W >> 2), 1 / (H >> 2)); pass(mDown, e1);
      mBlur.uniforms.tSrc.value = e1.texture; mBlur.uniforms.uDir.value.set(1 / (W >> 3), 0); pass(mBlur, e2);
      mBlur.uniforms.tSrc.value = e2.texture; mBlur.uniforms.uDir.value.set(0, 1 / (H >> 3)); pass(mBlur, e1);
      P.hurt = Math.max(0, P.hurt - dt * 2.4); P.punch = Math.max(0, P.punch - dt * 5);
      U.uHurt.value = P.hurt; U.uPunch.value = P.punch; U.uT.value = t;
      pass(mComp, null);
    } };
  return P;
}
