// CC0 model kit: KayKit (Kay Lousberg) characters/props + Quaternius monsters/nature, pre-baked offline
// (tools: bake.html) to vertex-coloured, meshopt-compressed GLBs in /models. Enemies are morph-target walk
// cycles drawn with one InstancedMesh per type; the player and bosses are real skinned rigs (CC0 KayKit / Quaternius, see CREDITS.md).
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt_decoder.module.js';
import { clone as skClone } from './lib/SkeletonUtils.js';
export const A = {}; export const KIT = { E: {}, chars: {}, clips: {} };
const V = 9;
// enemy look/anim table: h = baked model height, dur = walk-cycle seconds, ref = move speed the cycle matches, fly = hover height
export const ETYPE = {
  rat: { h: 0.5, dur: 1.333, ref: 2.0 }, bat: { h: 0.55, fly: 0.95, dur: 0.8 }, imp: { h: 1.35, dur: 1, ref: 2.2 },
  spider: { h: 0.62, dur: 0.833, ref: 2.4 }, bonespider: { h: 0.5, dur: 0.833, ref: 2.2 }, goblin: { h: 1.9, dur: 1.333, ref: 1.7 },
  hound: { h: 1.05, dur: 0.542, ref: 4.0 }, walker: { h: 2.0, dur: 1.333, ref: 1.4 }, skeleton: { h: 2.0, dur: 1.0, ref: 2.4 },
  toad: { h: 0.62, sc: 0.68, dur: 0.875, ref: 1.6 }, wraith: { h: 1.9, fly: 0.3, dur: 0.9 }, knight: { h: 2.2, dur: 1.333, ref: 1.6 },
  slime: { h: 0.8, dur: 0.542, ref: 1.6 }, gob: { h: 1.2, dur: 2, ref: 2.0 }, brute: { h: 2.4, dur: 0.417, ref: 2.6 }, skull: { h: 1.2, fly: 0.7, dur: 0.833 },
  demon: { h: 2.0, dur: 1, ref: 2.0 }, wyvern: { h: 1.3, fly: 1.0, dur: 1.667 }, skelmage: { h: 2.0, dur: 1.667, ref: 1.4 }, husky: { h: 1.0, dur: 0.542, ref: 4.0 },
};
export const PLAYER_FILES = { sellsword: 'p_sellsword', huntress: 'p_huntress', adept: 'p_adept', oath: 'p_oath', storm: 'p_storm' };
const cv = (a, s) => { const n = a.count, f = new Float32Array(n * s); for (let i = 0; i < n; i++) { f[i * s] = a.getX(i); if (s > 1) f[i * s + 1] = a.getY(i); if (s > 2) f[i * s + 2] = a.getZ(i); } return new THREE.BufferAttribute(f, s); };
// de-quantise a mesh into a float geometry in world space (incl. morph targets)
function floatGeo(o) { const g0 = o.geometry, g = new THREE.BufferGeometry(), m = o.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(m), lin = new THREE.Matrix3().setFromMatrix4(m);
  g.setAttribute('position', cv(g0.attributes.position, 3).applyMatrix4(m)); if (g0.attributes.normal) g.setAttribute('normal', cv(g0.attributes.normal, 3).applyNormalMatrix(nm)); else g.computeVertexNormals();
  if (g0.attributes.color) g.setAttribute('color', cv(g0.attributes.color, 3)); if (g0.index) g.setIndex(new THREE.BufferAttribute(new Uint32Array(g0.index.array), 1));
  const mp = g0.morphAttributes.position; if (mp) { g.morphAttributes.position = mp.map(a => cv(a, 3).applyMatrix3(lin)); if (g0.morphAttributes.normal) g.morphAttributes.normal = g0.morphAttributes.normal.map(a => cv(a, 3).applyMatrix3(nm)); g.morphTargetsRelative = g0.morphTargetsRelative; }
  g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
export function loadAssets(onp) {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const files = ['enemies', 'props', ...Object.values(PLAYER_FILES), 'b_warden', 'b_drake']; let done = 0;
  return Promise.all(files.map(f => L.loadAsync(`models/${f}.glb?v=${V}`).then(gl => {
    gl.scene.updateMatrixWorld(true);
    if (f === 'enemies') gl.scene.traverse(o => { if (o.isMesh) KIT.E[o.name] = floatGeo(o); });
    else if (f === 'props') gl.scene.traverse(o => { if (o.isMesh) { let g = floatGeo(o); if (/^(oak|yew|rock)/.test(o.name)) { g = g.toNonIndexed(); g.computeVertexNormals(); const c = g.attributes.color; if (/^(oak|yew)/.test(o.name) && c) for (let i = 0; i < c.count; i++) { const gg = c.getY(i); if (gg > c.getX(i) * 1.1) c.setXYZ(i, c.getX(i) * .8, gg * .82, c.getZ(i) * .7); } g.computeBoundingBox(); } A[o.name] = g; } });
    else { KIT.chars[f] = gl; if (f === 'p_sellsword') for (const c of gl.animations) KIT.clips[c.name] = c; }
  }).catch(e => console.error('asset', f, e)).finally(() => onp && onp(++done / files.length))));
}
// clone of a model scaled uniformly to height h, feet on y=0, centred on x/z
export function fit(n, h, y0 = 0) { const g0 = A[n]; if (!g0) return null; const g = g0.clone(); const b = g0.boundingBox; const s = h / (b.max.y - b.min.y);
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(s, s, s); if (y0) g.translate(0, y0, 0); g.computeBoundingBox(); return g; }
export function fitBox(n, w, h, d) { const g0 = A[n]; if (!g0) return null; const g = g0.clone(); const b = g0.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(w / (b.max.x - b.min.x), h / (b.max.y - b.min.y), d / (b.max.z - b.min.z)); g.computeBoundingBox(); return g; }
export function size(n) { const b = A[n] && A[n].boundingBox; return b ? new THREE.Vector3().subVectors(b.max, b.min) : new THREE.Vector3(1, 1, 1); }
// ---------- skinned characters with layered animation (legs keep running while the upper body attacks) ----------
export const MATC = new THREE.MeshLambertMaterial({ vertexColors: true });
const UPPER = /spine|chest|neck|head|arm|hand|wrist|shoulder|clav|finger|thumb|slot|elbow|index|middle|ring|pinky|torso/i;
const sub = (clip, upper) => { const c = clip.clone(); c.tracks = c.tracks.filter(t => UPPER.test(t.name.split('.')[0]) === upper); return c; };
export function makeChar(file, opt = {}) {
  const gl = KIT.chars[file]; if (!gl) return null; const root = skClone(gl.scene);
  root.traverse(o => { if (o.isMesh) { o.material = MATC; o.frustumCulled = false; } });
  const g = new THREE.Group(); g.add(root); if (opt.scale) root.scale.multiplyScalar(opt.scale);
  const mixer = new THREE.AnimationMixer(root); const own = {}; for (const c of gl.animations) own[c.name] = c; const clip = n => own[n] || KIT.clips[n];
  const u = g.userData; u.char = true; u.mixer = mixer; u.mat = MATC;
  if (opt.simple) { // bosses/monsters: plain cross-fades between whole-body clips
    const acts = {}; for (const n of ['idle', 'walk', 'run', 'fly', 'atk', 'death']) { const c = clip(n); if (c) { acts[n] = mixer.clipAction(c); } }
    if (acts.atk) { acts.atk.setLoop(THREE.LoopOnce); acts.atk.clampWhenFinished = false; }
    const base = acts[opt.loco || 'walk'] || acts.idle; base.play(); let cur = base, atkT = 0;
    u.upd = (dt, moving, atk) => { if (atk && acts.atk && atkT <= 0) { acts.atk.reset().play(); acts.atk.crossFadeFrom(cur, 0.15, false); atkT = acts.atk.getClip().duration; }
      atkT -= dt; if (atkT <= 0 && !cur.isRunning()) { cur.reset().play(); if (acts.atk) cur.crossFadeFrom(acts.atk, 0.2, false); } mixer.update(dt); };
    return g; }
  const mk = (c, up) => { const a = mixer.clipAction(sub(c, up)); a.play(); return a; };
  const iL = mk(clip('idle'), false), iU = mk(clip('idle'), true), rL = mk(clip('run'), false), rU = mk(clip('run'), true);
  const aU = mixer.clipAction(sub(clip('atk'), true)); aU.setLoop(THREE.LoopOnce); aU.clampWhenFinished = true; const aDur = clip('atk').duration;
  let w = 0, aw = 0, atkT = 0; const spd = opt.runRate || 1;
  u.upd = (dt, moving, atk) => { w += ((moving ? 1 : 0) - w) * Math.min(1, dt * 10); if (atk && atkT < aDur * 0.35) { aU.reset().play(); atkT = aDur; } atkT -= dt;
    aw += ((atkT > 0.05 ? 1 : 0) - aw) * Math.min(1, dt * 16); rL.timeScale = rU.timeScale = spd;
    iL.setEffectiveWeight(1 - w); rL.setEffectiveWeight(w); iU.setEffectiveWeight((1 - w) * (1 - aw)); rU.setEffectiveWeight(w * (1 - aw)); aU.setEffectiveWeight(aw); mixer.update(dt); };
  return g;
}
