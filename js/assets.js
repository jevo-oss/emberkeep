// Loads the AI-generated GLB models (Hunyuan3D-2 shape + concept-image vertex colours).
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt_decoder.module.js';
export const A = {};
const V = 4;
// per-model yaw fix so every model faces +Z
const ROT = { rat: Math.PI / 2, hound: Math.PI / 2, drake: 0 };
export const NAMES = ['sellsword', 'huntress', 'adept', 'oath', 'storm', 'rat', 'bat', 'imp', 'goblin', 'hound', 'walker', 'skeleton', 'toad', 'wraith', 'knight', 'warden', 'drake',
  'oak', 'yew', 'casket', 'wall', 'tower', 'fountain', 'cottage', 'rock', 'lamp', 'stall', 'barrel', 'chapel', 'grave'];
function toFloat(geo) {
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = geo.attributes[k]; if (!a) continue; const n = a.count, s = a.itemSize, f = new Float32Array(n * s);
    for (let i = 0; i < n; i++) { f[i * s] = a.getX(i); if (s > 1) f[i * s + 1] = a.getY(i); if (s > 2) f[i * s + 2] = a.getZ(i); if (s > 3) f[i * s + 3] = a.getW(i); }
    g.setAttribute(k, new THREE.BufferAttribute(f, k === 'color' ? 3 : s)); if (k === 'color' && s === 4) { const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = f[i * 4]; c[i * 3 + 1] = f[i * 4 + 1]; c[i * 3 + 2] = f[i * 4 + 2]; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); } }
  if (geo.index) g.setIndex(Array.from(geo.index.array));
  return g;
}
export function loadAssets(onp) {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); let done = 0;
  return Promise.all(NAMES.map(n => new Promise(res => L.load(`models/${n}.glb?v=${V}`, gl => {
    gl.scene.updateMatrixWorld(true); let geo = null;
    gl.scene.traverse(o => { if (o.isMesh && !geo) { geo = toFloat(o.geometry); geo.applyMatrix4(o.matrixWorld); } });
    if (geo) { if (ROT[n]) geo.rotateY(ROT[n]); if (!geo.attributes.normal) geo.computeVertexNormals(); geo.computeBoundingBox(); }
    A[n] = geo; onp && onp(++done / NAMES.length); res();
  }, undefined, () => { A[n] = null; onp && onp(++done / NAMES.length); res(); }))));
}
// clone of a model scaled uniformly to height h, feet on y=0, centred on x/z
export function fit(n, h, y0 = 0) { const g0 = A[n]; if (!g0) return null; const g = g0.clone(); const b = g0.boundingBox; const s = h / (b.max.y - b.min.y);
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(s, s, s); if (y0) g.translate(0, y0, 0); g.computeBoundingBox(); return g; }
// clone scaled to an exact box (w along x, h, d along z)
export function fitBox(n, w, h, d) { const g0 = A[n]; if (!g0) return null; const g = g0.clone(); const b = g0.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(w / (b.max.x - b.min.x), h / (b.max.y - b.min.y), d / (b.max.z - b.min.z)); g.computeBoundingBox(); return g; }
export function size(n) { const b = A[n] && A[n].boundingBox; return b ? new THREE.Vector3().subVectors(b.max, b.min) : new THREE.Vector3(1, 1, 1); }
