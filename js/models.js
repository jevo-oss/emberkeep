import * as THREE from './three.module.min.js';
// Gouraud-style low-poly builder: merged vertex-coloured geometry, normals kept from source
// shapes (smooth on rounded parts, crisp on boxes), no random facet jitter.
const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
let seed = 1234; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
// separate material for InstancedMesh users: sharing one material between instanced and plain meshes forces three.js to re-derive program params every draw
export const MATI = MAT.clone();
export class Builder {
  constructor(uv = false) { this.p = []; this.c = []; this.n = []; this.uv = uv ? [] : null; }
  add(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, uvs = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); _n.getNormalMatrix(_m);
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv; _c.set(color); const su = Array.isArray(uvs) ? uvs[0] : uvs, sv = Array.isArray(uvs) ? uvs[1] : uvs;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(nor, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b);
      if (this.uv) { if (uv) this.uv.push(uv.getX(i) * su, uv.getY(i) * sv); else this.uv.push(0, 0); }
    }
    return this;
  }
  box(x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) { return this.add(G.box, col, x, y, z, sx, sy, sz, rx, ry, rz); }
  // textured box: uv scaled to world size so bricks tile evenly (texture = 1 unit per repeat * k)
  tbox(x, y, z, sx, sy, sz, col, ry = 0, k = 1) {
    const g = G.box.toNonIndexed(); const uv = g.attributes.uv, nor = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)); const [a, b] = nx > 0.5 ? [sz, sy] : ny > 0.5 ? [sx, sz] : [sx, sy]; uv.setXY(i, uv.getX(i) * a / k, uv.getY(i) * b / k); }
    return this.add(g, col, x, y, z, sx, sy, sz, 0, ry, 0);
  }
  cyl(x, y, z, r, h, col, seg = 8, ry = 0, rx = 0, rz = 0, rt = 1, sz = 1) { return this.add(cylG(seg, rt), col, x, y, z, r, h, r * sz, rx, ry, rz); }
  cone(x, y, z, r, h, col, seg = 8, ry = 0, rx = 0, rz = 0) { return this.add(coneG(seg), col, x, y, z, r, h, r, rx, ry, rz); }
  sph(x, y, z, r, col, sy = 1, sz = 1, ry = 0, rx = 0) { return this.add(G.sph, col, x, y, z, r, r * sy, r * sz, rx, ry, 0); }
  hemi(x, y, z, r, col, sy = 1) { return this.add(G.hemi, col, x, y, z, r, r * sy, r); }
  ico(x, y, z, r, col, sy = 1, ry = 0) { return this.sph(x, y, z, r, col, sy, 1, ry); }
  dodo(x, y, z, r, col, sy = 1, ry = 0) { return this.add(G.dodo, col, x, y, z, r, r * sy, r, 0, ry, 0); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  mesh(mat = MAT) { return new THREE.Mesh(this.geo(), mat); }
}
const dodoFlat = new THREE.DodecahedronGeometry(1, 0); dodoFlat.computeVertexNormals();
export const G = { box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 9, 7), hemi: new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), dodo: dodoFlat };
const cc = {}, kc = {};
function cylG(seg, rt) { const k = seg + '_' + rt; return cc[k] || (cc[k] = new THREE.CylinderGeometry(rt, 1, 1, seg)); }
function coneG(seg) { return kc[seg] || (kc[seg] = new THREE.ConeGeometry(1, 1, seg)); }
export function prism(b, x, y, z, w, h, d, col, ry = 0) {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals();
  b.add(g.toNonIndexed(), col, x, y, z, 1, 1, 1, 0, ry, 0);
}
// ---------- Characters: slim, rounded, muted ----------
function part(build, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); g.add(build.mesh()); return g; }
export function humanoid(o) {
  const skin = o.skin || '#b88a64', shirt = o.shirt || '#5a6068', pants = o.pants || '#3e3a34', hair = o.hair || '#3a2a1c', boots = o.boots || '#2e2620';
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const legB = () => new Builder().cyl(0, -0.3, 0, 0.085, 0.62, pants, 7, 0, 0, 0, 1.25).box(0, -0.63, 0.04, 0.15, 0.1, 0.24, boots);
  const legL = part(legB(), -0.1, 0.7, 0); const legR = part(legB(), 0.1, 0.7, 0);
  const tb = new Builder().cyl(0, 0.02, 0, 0.21, 0.58, o.plate || shirt, 8, 0, 0, 0, 1.25, 0.66).cyl(0, -0.27, 0, 0.215, 0.09, '#3a2a1c', 8, 0, 0, 0, 1, 0.68).box(0, -0.27, 0.14, 0.07, 0.07, 0.02, '#c9a74a')
    .cyl(0, 0.33, 0, 0.06, 0.1, skin, 6);
  if (o.cape) tb.box(0, -0.06, -0.17, 0.44, 0.76, 0.03, o.cape, 0, 0.08);
  if (o.plate) tb.sph(-0.25, 0.22, 0, 0.11, o.plate, 0.7).sph(0.25, 0.22, 0, 0.11, o.plate, 0.7);
  const torso = part(tb, 0, 1.03, 0);
  const armB = () => new Builder().cyl(0, -0.25, 0, 0.065, 0.52, o.sleeve || shirt, 7, 0, 0, 0, 1.15).sph(0, -0.55, 0, 0.065, o.glove || skin);
  const armL = part(armB(), -0.29, 1.29, 0); const armR = part(armB(), 0.29, 1.29, 0);
  const hb = new Builder().sph(0, 0, 0, 0.15, skin, 1.12, 1.0).box(-0.055, 0.02, 0.135, 0.035, 0.03, 0.02, '#1a1410').box(0.055, 0.02, 0.135, 0.035, 0.03, 0.02, '#1a1410');
  if (o.hood) hb.hemi(0, 0.02, -0.01, 0.185, o.hood, 1.2).box(0, -0.06, -0.12, 0.33, 0.24, 0.1, o.hood);
  else if (o.helm) hb.hemi(0, 0.0, 0, 0.175, o.helm, 1.25).box(0, -0.06, 0.15, 0.03, 0.12, 0.03, o.helm).box(0, 0.2, -0.02, 0.035, 0.1, 0.26, o.crest || o.helm);
  else hb.hemi(0, 0.03, -0.01, 0.16, hair, 1.0).box(0, -0.05, -0.1, 0.28, 0.2, 0.08, hair);
  if (o.hat) hb.cone(0, 0.32, -0.02, 0.17, 0.42, o.hat, 8, 0, -0.15).cyl(0, 0.12, 0, 0.26, 0.03, o.hat, 10);
  if (o.beard) hb.cone(0, -0.17, 0.08, 0.1, 0.22, o.beard, 6, 0, Math.PI);
  const head = part(hb, 0, 1.55, 0);
  body.add(legL, legR, torso, armL, armR, head);
  const hand = new THREE.Group(); hand.position.set(0, -0.55, 0.03); armR.add(hand);
  const offhand = new THREE.Group(); offhand.position.set(0, -0.48, 0.05); armL.add(offhand);
  root.userData = { body, legL, legR, armL, armR, head, torso, hand, offhand, t: 0 };
  return root;
}
export function weaponMesh(kind) {
  const b = new Builder();
  if (kind === 'cleaver') b.cyl(0, 0.05, 0, 0.03, 0.2, '#4a3220', 6).box(0, 0.16, 0, 0.18, 0.03, 0.05, '#9a7a3a').box(0, 0.48, 0.03, 0.035, 0.6, 0.11, '#b8bcc4').box(0, 0.76, 0.05, 0.03, 0.08, 0.07, '#d0d4da');
  else if (kind === 'bow') { b.cyl(0, 0.0, 0, 0.03, 0.22, '#4a3220', 6); for (let i = -3; i <= 3; i++) b.cyl(0, i * 0.12, Math.abs(i) * -0.045 + 0.1, 0.025, 0.14, '#7a5230', 5); b.box(0, 0, -0.04, 0.008, 0.8, 0.008, '#ddd8c8'); }
  else if (kind === 'staff') b.cyl(0, 0.25, 0, 0.03, 1.15, '#4a3220', 6).sph(0, 0.88, 0, 0.09, '#e8702a').cyl(0, 0.8, 0, 0.07, 0.05, '#9a7a3a', 8);
  else if (kind === 'mace') b.cyl(0, 0.2, 0, 0.03, 0.6, '#4a3220', 6).dodo(0, 0.55, 0, 0.11, '#c8b060');
  return b.mesh();
}
export function shieldMesh(col = '#34508a', trim = '#b8963a') {
  return new Builder().cyl(0, 0, 0.05, 0.24, 0.04, col, 10, 0, Math.PI / 2).cyl(0, 0, 0.075, 0.07, 0.03, trim, 8, 0, Math.PI / 2).mesh();
}
export function animHumanoid(root, dt, moving, speed = 1) {
  if (root.userData.human) { const u = root.userData; u.lock = u.swing ? LOCKR : null; return hooks.animRig(root, dt, moving ? speed : 0, 10); }
  if (root.userData.ai) return animAI(root, dt, moving, speed);
  const u = root.userData; u.t += dt * (moving ? 10 * speed : 2);
  const s = moving ? Math.sin(u.t) : 0;
  u.legL.rotation.x = s * 0.65; u.legR.rotation.x = -s * 0.65;
  if (!u.swing) { u.armL.rotation.x = -s * 0.55; u.armR.rotation.x = s * 0.55; }
  u.body.position.y = moving ? Math.abs(Math.cos(u.t)) * 0.04 : Math.sin(u.t) * 0.008;
  u.armL.rotation.z = 0.08; u.armR.rotation.z = -0.08;
}
// ---------- Instanced enemy prefabs ----------
export function enemyPrefab(kind) {
  if (A[kind]) { const fly = kind === 'bat' ? 0.85 : kind === 'wraith' ? 0.25 : 0; return { body: fit(kind, H[kind], fly), legs: null, legY: 0, h: H[kind] + fly }; }
  const b = new Builder(); let legs = null, legY = 0.3, h = 1;
  const legC = (col, r = 0.05, len = 0.3) => new Builder().cyl(0, -len / 2, 0, r, len, col, 6, 0, 0, 0, 1.2).geo();
  switch (kind) {
    case 'rat': b.sph(0, 0.2, -0.02, 0.2, '#6e645a', 0.75, 1.55).sph(0, 0.25, 0.3, 0.11, '#7a6e62', 0.9, 1.3).sph(0, 0.24, 0.44, 0.03, '#d89a9a')
      .sph(-0.07, 0.35, 0.25, 0.05, '#c8908a', 1, 0.4).sph(0.07, 0.35, 0.25, 0.05, '#c8908a', 1, 0.4).sph(-0.05, 0.3, 0.38, 0.018, '#111').sph(0.05, 0.3, 0.38, 0.018, '#111')
      .cyl(0, 0.16, -0.48, 0.02, 0.45, '#c8908a', 5, 0, Math.PI / 2 + 0.25); legs = legC('#5e544a', 0.035, 0.13); legY = 0.13; h = 0.5; break;
    case 'imp': b.sph(0, 0.55, 0, 0.17, '#a0402e', 1.25, 0.9).sph(0, 0.88, 0.02, 0.15, '#b04a34').cone(-0.1, 1.04, 0, 0.035, 0.13, '#2a1a12', 5, 0, 0, 0.3).cone(0.1, 1.04, 0, 0.035, 0.13, '#2a1a12', 5, 0, 0, -0.3)
      .sph(-0.05, 0.9, 0.13, 0.025, '#ffd23a').sph(0.05, 0.9, 0.13, 0.025, '#ffd23a').cyl(-0.2, 0.6, 0, 0.04, 0.32, '#a0402e', 5, 0, 0, 0.3).cyl(0.2, 0.6, 0, 0.04, 0.32, '#a0402e', 5, 0, 0, -0.3)
      .box(-0.22, 0.75, -0.14, 0.26, 0.16, 0.015, '#5a1e18', 0.6).box(0.22, 0.75, -0.14, 0.26, 0.16, 0.015, '#5a1e18', -0.6).cyl(0, 0.38, -0.2, 0.02, 0.3, '#8a2a20', 5, 0, -0.9);
      legs = legC('#7a2a20', 0.045, 0.34); legY = 0.34; h = 1.1; break;
    case 'goblin': b.cyl(0, 0.6, 0, 0.17, 0.42, '#5e5034', 8, 0, 0, 0, 1.15, 0.8).sph(0, 0.98, 0.02, 0.16, '#6a8a3e', 1, 1.05).cone(-0.2, 1.0, 0, 0.04, 0.16, '#6a8a3e', 5, 0, 0, 1.3).cone(0.2, 1.0, 0, 0.04, 0.16, '#6a8a3e', 5, 0, 0, -1.3)
      .sph(-0.055, 1.0, 0.14, 0.022, '#e83a2a').sph(0.055, 1.0, 0.14, 0.022, '#e83a2a').sph(0, 0.93, 0.16, 0.035, '#5a7a32')
      .cyl(-0.22, 0.65, 0.04, 0.045, 0.38, '#6a8a3e', 6, 0, 0, 0.25).cyl(0.22, 0.65, 0.04, 0.045, 0.38, '#6a8a3e', 6, 0, 0, -0.25).cyl(0.25, 0.58, 0.25, 0.03, 0.45, '#4a3220', 6, 0, 1.2).sph(0.25, 0.62, 0.46, 0.07, '#3e3226');
      legs = legC('#4e4228', 0.055, 0.4); legY = 0.4; h = 1.2; break;
    case 'walker': b.cyl(0, 0.98, 0, 0.19, 0.56, '#4a5246', 8, 0, 0.1, 0, 1.2, 0.7).sph(0, 1.4, 0.06, 0.14, '#869a74', 1.1).sph(-0.05, 1.42, 0.18, 0.025, '#e0f07a').sph(0.05, 1.42, 0.18, 0.025, '#e0f07a')
      .cyl(-0.25, 1.15, 0.22, 0.05, 0.5, '#869a74', 6, 0, Math.PI / 2 - 0.15).cyl(0.25, 1.15, 0.22, 0.05, 0.5, '#869a74', 6, 0, Math.PI / 2 - 0.1).box(0, 0.72, 0.13, 0.3, 0.16, 0.02, '#3a3a30');
      legs = legC('#3a3630', 0.065, 0.66); legY = 0.66; h = 1.65; break;
    case 'skeleton': b.cyl(0, 1.0, 0, 0.15, 0.48, '#d8d4c2', 6, 0, 0, 0, 1.2, 0.6).box(0, 1.0, 0.09, 0.04, 0.45, 0.02, '#a8a492').sph(0, 1.4, 0.02, 0.13, '#e6e2d2', 1.1).sph(-0.05, 1.41, 0.12, 0.03, '#1a1a1a').sph(0.05, 1.41, 0.12, 0.03, '#1a1a1a')
      .cyl(-0.22, 1.0, 0.06, 0.03, 0.5, '#d8d4c2', 5, 0, 0, 0.15).cyl(0.22, 1.0, 0.06, 0.03, 0.5, '#d8d4c2', 5, 0, 0, -0.15).box(0.25, 0.95, 0.36, 0.03, 0.03, 0.7, '#8a8f98', 0, 0.35).cyl(-0.27, 1.0, 0.14, 0.2, 0.03, '#5a422a', 10, 0, Math.PI / 2);
      legs = legC('#d0ccb8', 0.035, 0.66); legY = 0.66; h = 1.65; break;
    case 'hound': b.sph(0, 0.55, -0.05, 0.2, '#4a4038', 0.9, 1.9).sph(0, 0.68, 0.42, 0.14, '#544840', 1, 1.1).sph(0, 0.62, 0.6, 0.08, '#3a302a', 0.8, 1.3).cone(-0.08, 0.84, 0.38, 0.04, 0.13, '#3a302a', 4).cone(0.08, 0.84, 0.38, 0.04, 0.13, '#3a302a', 4)
      .sph(-0.06, 0.73, 0.54, 0.02, '#ff5a2a').sph(0.06, 0.73, 0.54, 0.02, '#ff5a2a').cyl(0, 0.62, -0.5, 0.03, 0.35, '#3a302a', 5, 0, -0.9);
      legs = legC('#3a302a', 0.045, 0.42); legY = 0.42; h = 0.95; break;
    case 'bat': b.sph(0, 1.2, 0, 0.13, '#3a2a36', 1.1).box(-0.28, 1.24, -0.02, 0.42, 0.015, 0.24, '#4a2e46', 0.2, 0, 0.25).box(0.28, 1.24, -0.02, 0.42, 0.015, 0.24, '#4a2e46', -0.2, 0, -0.25)
      .sph(-0.04, 1.24, 0.11, 0.02, '#ff3a3a').sph(0.04, 1.24, 0.11, 0.02, '#ff3a3a').cone(-0.06, 1.36, 0, 0.03, 0.09, '#3a2a36', 4).cone(0.06, 1.36, 0, 0.03, 0.09, '#3a2a36', 4); h = 1.35; break;
    case 'knight': b.cyl(0, 1.02, 0, 0.25, 0.64, '#727a88', 8, 0, 0, 0, 1.2, 0.72).box(0, 1.02, 0.17, 0.26, 0.4, 0.03, '#2a3a6a').sph(-0.3, 1.27, 0, 0.13, '#828a98', 0.7).sph(0.3, 1.27, 0, 0.13, '#828a98', 0.7)
      .sph(0, 1.55, 0.02, 0.17, '#828a98', 1.15).box(0, 1.55, 0.17, 0.2, 0.03, 0.02, '#111').box(0, 1.76, 0, 0.04, 0.12, 0.28, '#b8963a')
      .cyl(-0.36, 1.0, 0.16, 0.25, 0.04, '#2a3a6a', 10, 0, Math.PI / 2, 0.2).cyl(0.34, 1.0, 0.28, 0.03, 0.85, '#b8bcc4', 5, 0, 1.0);
      legs = legC('#626a78', 0.08, 0.68); legY = 0.68; h = 1.9; break;
    case 'toad': b.sph(0, 0.45, 0, 0.5, '#5a7232', 0.7, 1.0).sph(0, 0.38, 0.14, 0.4, '#b8b06a', 0.55, 0.9).sph(-0.2, 0.75, 0.25, 0.11, '#d8c84a').sph(0.2, 0.75, 0.25, 0.11, '#d8c84a')
      .sph(-0.2, 0.77, 0.34, 0.045, '#111').sph(0.2, 0.77, 0.34, 0.045, '#111').sph(-0.4, 0.18, 0.2, 0.18, '#4a6226', 0.6, 1.4).sph(0.4, 0.18, 0.2, 0.18, '#4a6226', 0.6, 1.4); h = 1.0; break;
    case 'wraith': b.cone(0, 0.8, 0, 0.36, 1.3, '#2a2236', 9, 0, Math.PI).sph(0, 1.52, 0.02, 0.16, '#1a1626', 1.15).sph(-0.055, 1.52, 0.15, 0.03, '#7af0ff').sph(0.055, 1.52, 0.15, 0.03, '#7af0ff')
      .cyl(-0.28, 1.1, 0.2, 0.05, 0.55, '#2a2236', 6, 0, 1.0).cyl(0.28, 1.1, 0.2, 0.05, 0.55, '#2a2236', 6, 0, 1.0); h = 1.8; break;
  }
  return { body: b.geo(), legs, legY, h };
}
export function wardenModel() {
  const r = humanoid({ shirt: '#3a3f48', plate: '#56606e', pants: '#2a2d33', helm: '#4a5262', crest: '#a02a24', cape: '#5a1616', sleeve: '#4a5262', glove: '#2a2d33', skin: '#8a9098' });
  const fl = new Builder().cyl(0, 0.3, 0, 0.035, 0.7, '#3a2a1a', 6).sph(0, 0.78, 0, 0.17, '#3a3d44'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; fl.cone(Math.cos(a) * 0.16, 0.78, Math.sin(a) * 0.16, 0.04, 0.14, '#8a8f98', 5, -a, 0, Math.PI / 2); }
  r.userData.hand.add(fl.mesh()); r.userData.offhand.add(shieldMesh('#5a1a1a', '#8a8f98'));
  r.scale.setScalar(2.1); return r;
}
export function drakeModel() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const b = new Builder();
  b.sph(0, 1.4, 0, 1.0, '#6e2a1a', 0.75, 1.3).sph(0, 1.25, 0.25, 0.8, '#b8703a', 0.55, 1.0).cyl(0, 1.8, 1.25, 0.32, 0.9, '#6e2a1a', 8, 0, 1.0).sph(0, 2.05, 1.75, 0.34, '#7a3220', 0.85, 1.4).sph(0, 1.92, 2.1, 0.2, '#5a1a10', 0.6, 1.2)
    .sph(-0.15, 2.18, 1.92, 0.05, '#ffe24a').sph(0.15, 2.18, 1.92, 0.05, '#ffe24a').cone(-0.18, 2.4, 1.55, 0.06, 0.45, '#ddd2a8', 6, 0, -0.7).cone(0.18, 2.4, 1.55, 0.06, 0.45, '#ddd2a8', 6, 0, -0.7);
  for (let i = 0; i < 6; i++) b.cone(0, 2.05 - i * 0.12, 0.6 - i * 0.45, 0.1, 0.3, '#3a1410', 5, 0, -0.4);
  for (let i = 0; i < 5; i++) b.sph(0, 1.2 - i * 0.12, -1.1 - i * 0.42, 0.28 - i * 0.04, '#6a2418', 0.8, 1.4);
  b.cone(0, 0.7, -3.2, 0.12, 0.45, '#3a1410', 5, 0, -1.4);
  const torso = new THREE.Group(); torso.add(b.mesh()); body.add(torso);
  const wingB = (s) => { const w = new Builder(); w.cyl(s * 1.0, 0, 0, 0.06, 2.0, '#4a1a12', 6, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) w.box(s * (0.4 + i * 0.5), 0, -0.6, 0.5, 0.02, 1.3 - i * 0.15, '#8a3420'); return w.mesh(); };
  const wl = new THREE.Group(); wl.position.set(-0.6, 2.0, 0.3); wl.add(wingB(-1)); const wr = new THREE.Group(); wr.position.set(0.6, 2.0, 0.3); wr.add(wingB(1)); body.add(wl, wr);
  const legs = [];[[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.6], [0.7, -0.6]].forEach(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 1.0, z); g.add(new Builder().cyl(0, -0.45, 0, 0.17, 0.9, '#6a2418', 7, 0, 0, 0, 1.2).sph(0, -0.9, 0.12, 0.2, '#3a1410', 0.5, 1.4).mesh()); body.add(g); legs.push(g); });
  root.userData = { body, wl, wr, legs, t: 0 }; return root;
}
export { rnd };
// ---------- AI-generated model wrappers ----------
import { A, fit } from './assets.js?v=13';
export const H = { sellsword: 1.8, huntress: 1.8, adept: 1.85, oath: 1.9, storm: 1.85, rat: 0.42, bat: 0.5, imp: 1.0, goblin: 1.15, hound: 0.95, walker: 1.75, skeleton: 1.75, toad: 1.0, wraith: 1.85, knight: 2.0, warden: 4.4, drake: 3.6 };
export function charModel(name, h = H[name] || 1.8) {
  const root = new THREE.Group(); const inner = new THREE.Group(); root.add(inner);
  const g = fit(name, h); if (g) inner.add(new THREE.Mesh(g, MAT));
  const armR = new THREE.Object3D(), armL = new THREE.Object3D(), hand = new THREE.Object3D(), offhand = new THREE.Object3D();
  root.userData = { ai: 1, inner, armR, armL, hand, offhand, t: 0, swing: 0, h };
  return root;
}
export function animAI(root, dt, moving, speed = 1) {
  const u = root.userData; u.t += dt * (moving ? 11 * speed : 2.2); const i = u.inner;
  if (moving) { i.position.y = Math.abs(Math.sin(u.t)) * 0.05 * u.h; i.rotation.z = Math.sin(u.t) * 0.07; i.rotation.x = 0.07 * speed; i.scale.set(1, 1 - Math.abs(Math.cos(u.t)) * 0.03, 1); }
  else { i.position.y = 0; i.rotation.z = 0; i.rotation.x = 0; i.scale.set(1, 1 + Math.sin(u.t) * 0.012, 1); }
  i.rotation.y = u.swing ? -(u.armR.rotation.x + 1.2) * 0.35 : 0;
}
export const hooks = {};
const LOCKR = { armR: 1 };
