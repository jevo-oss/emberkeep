// v12 shared surface look (threejs-aaa-graphics-builder: key/fill/rim/practical stack, material roles).
// enhance(mat, role) patches a Lambert material with: fresnel rim light (separates characters from the ground),
// a warm "ember lantern" light pool that follows the player (practical light, no extra GPU lights),
// and for the ground a macro tonal variation + gentle desaturation so tiles stop reading flat.
import * as THREE from './three.module.min.js';
export const LOOK = { uPP: { value: new THREE.Vector3(0, 0, 0) }, uPoolCol: { value: new THREE.Color('#ff9a4a') }, uPoolK: { value: 0.75 }, uPoolR: { value: 9 },
  uRimCol: { value: new THREE.Color('#ffd7a0') }, uTime: { value: 0 } };
const ROLE = { char: [0.55, 2.4], enemy: [0.42, 2.6], world: [0.08, 3.0], ground: [0, 3.0] };
export function enhance(mat, role = 'world') {
  const prev = mat.onBeforeCompile; const [rimK, rimP] = ROLE[role] || ROLE.world;
  mat.onBeforeCompile = (sh, r) => { if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, r);
    Object.assign(sh.uniforms, LOOK);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
        vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
      #endif`);
    let pre = 'varying vec3 vWP; uniform vec3 uPP; uniform vec3 uPoolCol; uniform float uPoolK; uniform float uPoolR; uniform vec3 uRimCol;\n';
    if (role === 'ground') pre += 'float ekH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat ekN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ekH(i), ekH(i + vec2(1, 0)), f.x), mix(ekH(i + vec2(0, 1)), ekH(i + vec2(1, 1)), f.x), f.y); }\n';
    sh.fragmentShader = pre + sh.fragmentShader;
    if (role === 'ground') sh.fragmentShader = sh.fragmentShader.replace('#include <lights_lambert_fragment>', `
      { float n = ekN(vWP.xz * 0.11) * 0.65 + ekN(vWP.xz * 0.43) * 0.35; float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, 0.8) * (0.84 + 0.3 * n); }
      #include <lights_lambert_fragment>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec2 dp = vWP.xz - uPP.xz; float pool = exp(-dot(dp, dp) / (uPoolR * uPoolR)) * uPoolK; outgoingLight += diffuseColor.rgb * uPoolCol * pool;
        ${rimK > 0 ? `float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), ${rimP.toFixed(1)}); outgoingLight += uRimCol * fr * ${rimK.toFixed(2)} * (0.6 + 0.4 * diffuseColor.g);` : ''} }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'ek12-' + role + (prev ? prev.toString().length : 0);
  mat.needsUpdate = true; return mat;
}
