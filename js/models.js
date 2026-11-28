import * as THREE from './three.module.min.js';
// Vertex-colored, flat-shaded low-poly builder. Everything static merges into few draw calls.
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
let seed = 1234; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export class Builder {
  constructor() { this.p = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, jit = 0.06) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    const pos = g.attributes.position; _c.set(color);
    const base = _c.clone();
    for (let i = 0; i < pos.count; i++) {
      if (i % 3 === 0) { const k = 1 + (rnd() - 0.5) * jit; _c.setRGB(base.r * k, base.g * k, base.b * k); }
      _v.fromBufferAttribute(pos, i).applyMatrix4(_m);
      this.p.push(_v.x, _v.y, _v.z); this.c.push(_c.r, _c.g, _c.b);
    }
    return this;
  }
  box(x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) { return this.add(G.box, col, x, y, z, sx, sy, sz, rx, ry, rz); }
  cyl(x, y, z, r, h, col, seg = 6, ry = 0, rx = 0, rz = 0, rt = 1) { return this.add(cylG(seg, rt), col, x, y, z, r, h, r, rx, ry, rz); }
  cone(x, y, z, r, h, col, seg = 6, ry = 0, rx = 0, rz = 0) { return this.add(coneG(seg), col, x, y, z, r, h, r, rx, ry, rz); }
  ico(x, y, z, r, col, sy = 1, ry = 0) { return this.add(G.ico, col, x, y, z, r, r * sy, r, 0, ry, 0, 0.12); }
  dodo(x, y, z, r, col, sy = 1, ry = 0) { return this.add(G.dodo, col, x, y, z, r, r * sy, r, 0, ry, 0, 0.1); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  mesh(shadow = true) { const m = new THREE.Mesh(this.geo(), MAT); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dodo: new THREE.DodecahedronGeometry(1, 0),
};
const cc = {}, kc = {};
function cylG(seg, rt) { const k = seg + '_' + rt; return cc[k] || (cc[k] = new THREE.CylinderGeometry(rt, 1, 1, seg)); }
function coneG(seg) { return kc[seg] || (kc[seg] = new THREE.ConeGeometry(1, 1, seg)); }
export function prism(b, x, y, z, w, h, d, col, ry = 0) { // roof prism along x
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  b.add(g, col, x, y, z, 1, 1, 1, 0, ry, 0);
}
// ---------- Characters (articulated, for player/bosses/menu) ----------
function part(build, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); const m = build.mesh(); g.add(m); return g; }
export function humanoid(o) {
  const skin = o.skin || '#d9a77c', shirt = o.shirt || '#5a6470', pants = o.pants || '#3b3530', hair = o.hair || '#3a2618', boots = o.boots || '#2a221c';
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const legB = () => new Builder().box(0, -0.3, 0, 0.17, 0.6, 0.2, pants).box(0, -0.62, 0.03, 0.19, 0.14, 0.26, boots);
  const legL = part(legB(), -0.12, 0.7, 0); const legR = part(legB(), 0.12, 0.7, 0);
  const tb = new Builder().box(0, 0, 0, 0.52, 0.62, 0.3, shirt).box(0, -0.27, 0, 0.54, 0.09, 0.32, '#4a3524').box(0, -0.27, 0.165, 0.09, 0.08, 0.02, '#c9a74a');
  if (o.cape) tb.box(0, -0.05, -0.18, 0.5, 0.8, 0.04, o.cape);
  if (o.plate) tb.box(0, 0.08, 0.16, 0.4, 0.34, 0.03, o.plate).box(-0.24, 0.26, 0, 0.18, 0.12, 0.34, o.plate).box(0.24, 0.26, 0, 0.18, 0.12, 0.34, o.plate);
  const torso = part(tb, 0, 1.0, 0);
  const armB = (l) => new Builder().box(0, -0.25, 0, 0.15, 0.55, 0.17, o.sleeve || shirt).box(0, -0.57, 0, 0.14, 0.12, 0.15, o.glove || skin);
  const armL = part(armB(), -0.34, 1.27, 0); const armR = part(armB(), 0.34, 1.27, 0);
  const hb = new Builder().box(0, 0, 0, 0.34, 0.34, 0.32, skin).box(-0.08, 0.02, 0.165, 0.05, 0.05, 0.02, '#1a1410').box(0.08, 0.02, 0.165, 0.05, 0.05, 0.02, '#1a1410');
  if (o.hood) hb.box(0, 0.06, -0.02, 0.4, 0.42, 0.38, o.hood).box(0, 0.24, 0.0, 0.3, 0.08, 0.3, o.hood);
  else if (o.helm) hb.box(0, 0.08, -0.01, 0.38, 0.3, 0.36, o.helm).box(0, -0.05, 0.17, 0.05, 0.16, 0.03, o.helm).box(0, 0.26, 0, 0.06, 0.12, 0.3, o.crest || o.helm);
  else hb.box(0, 0.15, -0.03, 0.36, 0.1, 0.36, hair).box(0, 0.02, -0.15, 0.36, 0.26, 0.06, hair);
  if (o.hat) { hb.cone(0, 0.42, 0, 0.26, 0.5, o.hat, 6).cyl(0, 0.18, 0, 0.32, 0.04, o.hat, 8); }
  if (o.beard) hb.box(0, -0.13, 0.15, 0.3, 0.14, 0.06, o.beard);
  const head = part(hb, 0, 1.52, 0);
  body.add(legL, legR, torso, armL, armR, head);
  const hand = new THREE.Group(); hand.position.set(0, -0.58, 0.04); armR.add(hand);
  const offhand = new THREE.Group(); offhand.position.set(0, -0.5, 0.06); armL.add(offhand);
  root.userData = { body, legL, legR, armL, armR, head, torso, hand, offhand, t: 0 };
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return root;
}
export function weaponMesh(kind) {
  const b = new Builder();
  if (kind === 'cleaver') b.box(0, 0.05, 0, 0.05, 0.2, 0.05, '#5a3a22').box(0, 0.17, 0, 0.22, 0.04, 0.06, '#b08a3a').box(0, 0.5, 0.04, 0.05, 0.6, 0.16, '#c9ccd2').box(0, 0.78, 0.04, 0.04, 0.1, 0.1, '#e4e6ea');
  else if (kind === 'bow') { b.box(0, 0.0, 0, 0.05, 0.25, 0.05, '#5a3a22'); for (let i = -3; i <= 3; i++) b.box(0, i * 0.13, Math.abs(i) * -0.05 + 0.12, 0.05, 0.15, 0.05, '#8a5a2e'); b.box(0, 0, -0.05, 0.01, 0.85, 0.01, '#e8e2d0'); }
  else if (kind === 'staff') b.box(0, 0.25, 0, 0.06, 1.2, 0.06, '#5a3a22').ico(0, 0.92, 0, 0.12, '#ff7a2a').box(0, 0.82, 0, 0.16, 0.05, 0.05, '#c9a74a');
  else if (kind === 'mace') b.box(0, 0.2, 0, 0.06, 0.6, 0.06, '#5a3a22').dodo(0, 0.55, 0, 0.14, '#e2c766');
  return b.mesh();
}
export function shieldMesh(col = '#3b5a9a', trim = '#c9a74a') {
  return new Builder().box(0, 0, 0.06, 0.42, 0.5, 0.05, col).box(0, 0, 0.09, 0.08, 0.4, 0.02, trim).box(0, 0.05, 0.09, 0.3, 0.08, 0.02, trim).mesh();
}
export function animHumanoid(root, dt, moving, speed = 1) {
  const u = root.userData; u.t += dt * (moving ? 9 * speed : 2);
  const s = moving ? Math.sin(u.t) : 0;
  u.legL.rotation.x = s * 0.7; u.legR.rotation.x = -s * 0.7;
  if (!u.swing) { u.armL.rotation.x = -s * 0.6; u.armR.rotation.x = s * 0.6; }
  u.body.position.y = moving ? Math.abs(Math.cos(u.t)) * 0.06 : Math.sin(u.t) * 0.01;
  u.armL.rotation.z = 0.06; u.armR.rotation.z = -0.06;
}
// ---------- Instanced enemy prefabs: { body, legs:[l,r], legPivotY, scale, height } ----------
export function enemyPrefab(kind) {
  const b = new Builder(); let legs = null, legY = 0.3, h = 1;
  const legBox = (col, w = 0.12, len = 0.3) => new Builder().box(0, -len / 2, 0, w, len, w * 1.2, col).geo();
  switch (kind) {
    case 'rat': b.ico(0, 0.25, 0, 0.3, '#7a6a5e', 0.75).box(0, 0.28, 0.32, 0.16, 0.14, 0.2, '#8a7a6e').box(0, 0.3, 0.44, 0.06, 0.05, 0.05, '#e8a0a0')
      .box(-0.09, 0.42, 0.26, 0.09, 0.1, 0.03, '#d49a9a').box(0.09, 0.42, 0.26, 0.09, 0.1, 0.03, '#d49a9a').box(-0.06, 0.33, 0.42, 0.03, 0.03, 0.02, '#111').box(0.06, 0.33, 0.42, 0.03, 0.03, 0.02, '#111')
      .box(0, 0.2, -0.42, 0.04, 0.04, 0.4, '#d49a9a', 0, 0.4); legs = legBox('#6a5a50', 0.07, 0.14); legY = 0.14; h = 0.6; break;
    case 'imp': b.box(0, 0.55, 0, 0.36, 0.4, 0.26, '#b0402e').box(0, 0.92, 0, 0.34, 0.32, 0.3, '#c44a34').cone(-0.13, 1.14, 0, 0.05, 0.16, '#2a1a12', 4).cone(0.13, 1.14, 0, 0.05, 0.16, '#2a1a12', 4)
      .box(-0.08, 0.95, 0.155, 0.06, 0.05, 0.02, '#ffd23a').box(0.08, 0.95, 0.155, 0.06, 0.05, 0.02, '#ffd23a').box(-0.24, 0.6, 0, 0.1, 0.34, 0.1, '#b0402e').box(0.24, 0.6, 0, 0.1, 0.34, 0.1, '#b0402e')
      .box(-0.3, 0.75, -0.18, 0.3, 0.2, 0.02, '#6a1e18', 0.6).box(0.3, 0.75, -0.18, 0.3, 0.2, 0.02, '#6a1e18', -0.6).box(0, 0.4, -0.2, 0.04, 0.04, 0.3, '#8a2a20', 0, 0.8);
      legs = legBox('#8a2a20', 0.12, 0.36); legY = 0.36; h = 1.2; break;
    case 'goblin': b.box(0, 0.62, 0, 0.42, 0.44, 0.28, '#6a5a3a').box(0, 0.62, 0.15, 0.3, 0.3, 0.02, '#8a6a3a').box(0, 1.02, 0.02, 0.38, 0.34, 0.34, '#7a9a4a').box(-0.27, 1.06, 0, 0.18, 0.08, 0.04, '#7a9a4a', 0.3).box(0.27, 1.06, 0, 0.18, 0.08, 0.04, '#7a9a4a', -0.3)
      .box(-0.08, 1.04, 0.18, 0.06, 0.05, 0.02, '#ff3a2a').box(0.08, 1.04, 0.18, 0.06, 0.05, 0.02, '#ff3a2a').box(0, 0.94, 0.2, 0.08, 0.06, 0.04, '#5a7a3a')
      .box(-0.27, 0.65, 0.05, 0.11, 0.4, 0.11, '#7a9a4a').box(0.27, 0.65, 0.05, 0.11, 0.4, 0.11, '#7a9a4a').box(0.3, 0.55, 0.3, 0.08, 0.08, 0.5, '#5a3a22', 0, 0.4).dodo(0.3, 0.6, 0.55, 0.1, '#4a3a2a');
      legs = legBox('#5a4a2a', 0.13, 0.4); legY = 0.4; h = 1.3; break;
    case 'walker': b.box(0, 0.95, 0, 0.48, 0.58, 0.3, '#4a5a4a').box(0, 0.75, 0.155, 0.3, 0.2, 0.02, '#3a3a30').box(0, 1.42, 0.04, 0.34, 0.34, 0.32, '#8aa07a').box(-0.08, 1.44, 0.205, 0.07, 0.07, 0.02, '#e8ff7a').box(0.08, 1.44, 0.205, 0.07, 0.07, 0.02, '#e8ff7a')
      .box(-0.33, 1.15, 0.25, 0.14, 0.14, 0.55, '#8aa07a').box(0.33, 1.15, 0.25, 0.14, 0.14, 0.55, '#8aa07a').box(0, 1.6, -0.05, 0.3, 0.06, 0.25, '#3a3a2a');
      legs = legBox('#3a3530', 0.17, 0.66); legY = 0.66; h = 1.8; break;
    case 'skeleton': b.box(0, 0.98, 0, 0.36, 0.5, 0.2, '#e0dccb').box(0, 0.98, 0.11, 0.06, 0.48, 0.02, '#b0ab98').box(0, 1.42, 0.02, 0.32, 0.32, 0.3, '#eeeadb').box(-0.08, 1.42, 0.17, 0.08, 0.08, 0.02, '#111').box(0.08, 1.42, 0.17, 0.08, 0.08, 0.02, '#111')
      .box(-0.27, 1.0, 0.08, 0.08, 0.5, 0.08, '#e0dccb').box(0.27, 1.0, 0.08, 0.08, 0.5, 0.08, '#e0dccb').box(0.3, 1.05, 0.4, 0.05, 0.05, 0.8, '#8a8f98', 0, 0.3).box(-0.32, 1.0, 0.18, 0.38, 0.46, 0.05, '#6a4a2a');
      legs = legBox('#d8d4c2', 0.09, 0.66); legY = 0.66; h = 1.75; break;
    case 'hound': b.box(0, 0.55, 0, 0.36, 0.34, 0.8, '#4a4038').box(0, 0.72, 0.5, 0.3, 0.28, 0.3, '#544840').box(0, 0.65, 0.7, 0.16, 0.14, 0.18, '#3a302a').cone(-0.1, 0.92, 0.45, 0.06, 0.16, '#3a302a', 4).cone(0.1, 0.92, 0.45, 0.06, 0.16, '#3a302a', 4)
      .box(-0.08, 0.78, 0.66, 0.05, 0.04, 0.02, '#ff5a2a').box(0.08, 0.78, 0.66, 0.05, 0.04, 0.02, '#ff5a2a').box(0, 0.68, -0.5, 0.07, 0.07, 0.35, '#3a302a', 0, -0.6);
      legs = legBox('#3a302a', 0.1, 0.42); legY = 0.42; h = 1; break;
    case 'bat': b.ico(0, 1.2, 0, 0.2, '#3a2a3a').box(-0.35, 1.25, 0, 0.5, 0.03, 0.3, '#4a2a4a', 0.2, 0, 0.3).box(0.35, 1.25, 0, 0.5, 0.03, 0.3, '#4a2a4a', -0.2, 0, -0.3)
      .box(-0.06, 1.24, 0.17, 0.04, 0.04, 0.02, '#ff3a3a').box(0.06, 1.24, 0.17, 0.04, 0.04, 0.02, '#ff3a3a').cone(-0.08, 1.4, 0, 0.04, 0.12, '#3a2a3a', 3).cone(0.08, 1.4, 0, 0.04, 0.12, '#3a2a3a', 3); h = 1.4; break;
    case 'knight': b.box(0, 1.0, 0, 0.6, 0.66, 0.38, '#7a8290').box(0, 1.0, 0.2, 0.36, 0.4, 0.03, '#2a3a6a').box(-0.38, 1.25, 0, 0.24, 0.16, 0.42, '#8a92a0').box(0.38, 1.25, 0, 0.24, 0.16, 0.42, '#8a92a0')
      .box(0, 1.55, 0.02, 0.4, 0.4, 0.4, '#8a92a0').box(0, 1.55, 0.21, 0.3, 0.05, 0.02, '#111').box(0, 1.8, 0, 0.06, 0.16, 0.36, '#c9a74a')
      .box(-0.44, 1.0, 0.2, 0.5, 0.6, 0.06, '#2a3a6a', 0.2).box(-0.44, 1.0, 0.24, 0.1, 0.4, 0.02, '#c9a74a', 0.2).box(0.42, 1.0, 0.3, 0.06, 0.06, 0.9, '#c9ccd2', 0, 0.7);
      legs = legBox('#6a7280', 0.2, 0.68); legY = 0.68; h = 2; break;
    case 'toad': b.ico(0, 0.5, 0, 0.6, '#5a7a3a', 0.7).ico(0, 0.5, 0.15, 0.5, '#c8c07a', 0.5).ico(-0.25, 0.85, 0.3, 0.14, '#e8d84a').ico(0.25, 0.85, 0.3, 0.14, '#e8d84a')
      .box(-0.25, 0.86, 0.43, 0.06, 0.08, 0.02, '#111').box(0.25, 0.86, 0.43, 0.06, 0.08, 0.02, '#111').box(-0.45, 0.2, 0.2, 0.25, 0.15, 0.35, '#4a6a2a').box(0.45, 0.2, 0.2, 0.25, 0.15, 0.35, '#4a6a2a'); h = 1.1; break;
    case 'wraith': b.cone(0, 0.8, 0, 0.45, 1.4, '#2a2238', 7, 0, Math.PI).box(0, 1.55, 0.02, 0.36, 0.36, 0.34, '#1a1628').box(-0.08, 1.55, 0.2, 0.07, 0.04, 0.02, '#7af0ff').box(0.08, 1.55, 0.2, 0.07, 0.04, 0.02, '#7af0ff')
      .box(-0.35, 1.1, 0.25, 0.1, 0.1, 0.6, '#2a2238', 0, 0.5).box(0.35, 1.1, 0.25, 0.1, 0.1, 0.6, '#2a2238', 0, 0.5); h = 1.9; break;
  }
  return { body: b.geo(), legs, legY, h };
}
// boss: big articulated knight
export function wardenModel() {
  const r = humanoid({ shirt: '#3a3f48', plate: '#5a6070', pants: '#2a2d33', helm: '#4a5060', crest: '#b0302a', cape: '#6a1a1a', sleeve: '#4a5060', glove: '#2a2d33', skin: '#9aa0a8' });
  const fl = new Builder().box(0, 0.3, 0, 0.08, 0.7, 0.08, '#3a2a1a').dodo(0, 0.8, 0, 0.22, '#3a3d44'); for (let i = 0; i < 6; i++) fl.cone(Math.cos(i) * 0.2, 0.8 + Math.sin(i * 2) * 0.1, Math.sin(i) * 0.2, 0.05, 0.16, '#8a8f98', 4, 0, 0, i);
  r.userData.hand.add(fl.mesh()); r.userData.offhand.add(shieldMesh('#5a1a1a', '#8a8f98'));
  r.scale.setScalar(2.2); return r;
}
export function drakeModel() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const b = new Builder();
  b.ico(0, 1.4, 0, 1.1, '#7a2a1a', 0.8).ico(0, 1.3, 0.2, 0.9, '#c8783a', 0.6).box(0, 1.9, 1.2, 0.6, 0.6, 0.9, '#7a2a1a', 0, -0.3).box(0, 1.95, 1.75, 0.5, 0.4, 0.6, '#8a3a22').box(0, 1.8, 2.05, 0.4, 0.2, 0.3, '#5a1a10')
    .box(-0.18, 2.12, 1.95, 0.1, 0.06, 0.04, '#ffe24a').box(0.18, 2.12, 1.95, 0.1, 0.06, 0.04, '#ffe24a').cone(-0.2, 2.35, 1.6, 0.08, 0.45, '#e8dcb0', 5, 0, -0.6).cone(0.2, 2.35, 1.6, 0.08, 0.45, '#e8dcb0', 5, 0, -0.6);
  for (let i = 0; i < 6; i++) b.cone(0, 2.1 - i * 0.12, 0.6 - i * 0.45, 0.12, 0.35, '#3a1410', 4, 0, -0.4);
  for (let i = 0; i < 5; i++) b.box(0, 1.2 - i * 0.12, -1.0 - i * 0.45, 0.5 - i * 0.08, 0.4 - i * 0.06, 0.5, '#6a2418');
  b.cone(0, 0.7, -3.3, 0.15, 0.5, '#3a1410', 4, 0, -1.4);
  const torso = new THREE.Group(); torso.add(b.mesh()); body.add(torso);
  const wingB = (s) => { const w = new Builder(); w.box(s * 1.0, 0, 0, 2.0, 0.08, 0.12, '#4a1a12'); for (let i = 0; i < 4; i++) w.box(s * (0.4 + i * 0.5), 0, -0.6, 0.5, 0.03, 1.3 - i * 0.15, '#9a3a22'); return w.mesh(); };
  const wl = new THREE.Group(); wl.position.set(-0.6, 2.0, 0.3); wl.add(wingB(-1)); const wr = new THREE.Group(); wr.position.set(0.6, 2.0, 0.3); wr.add(wingB(1)); body.add(wl, wr);
  const legs = [];[[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.6], [0.7, -0.6]].forEach(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 1.0, z); g.add(new Builder().box(0, -0.45, 0, 0.35, 0.9, 0.4, '#6a2418').box(0, -0.9, 0.15, 0.4, 0.15, 0.5, '#3a1410').mesh()); body.add(g); legs.push(g); });
  root.userData = { body, wl, wr, legs, t: 0 }; root.traverse(m => { if (m.isMesh) m.castShadow = true; }); return root;
}
export { rnd };
