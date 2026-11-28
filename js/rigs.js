import * as THREE from './three.module.min.js';
import { Builder } from './models.js';
// Crisp, flat-shaded, part-based low-poly characters (OSRS-like). Each rig = list of parts with a pivot and an animation key.
const SPH = new THREE.SphereGeometry(1, 7, 5), BOX = new THREE.BoxGeometry(1, 1, 1);
const cylC = {}; const CYL = (seg, rt = 1) => cylC[seg + '_' + rt] || (cylC[seg + '_' + rt] = new THREE.CylinderGeometry(rt, 1, 1, seg));
const conC = {}; const CON = seg => conC[seg] || (conC[seg] = new THREE.ConeGeometry(1, 1, seg));
export class FB extends Builder {
  b(x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) { return this.add(BOX, c, x, y, z, sx, sy, sz, rx, ry, rz); }
  cy(x, y, z, r, h, c, seg = 6, rt = 1, rx = 0, ry = 0, rz = 0, sz = 1) { return this.add(CYL(seg, rt), c, x, y, z, r, h, r * sz, rx, ry, rz); }
  k(x, y, z, r, h, c, seg = 5, rx = 0, ry = 0, rz = 0) { return this.add(CON(seg), c, x, y, z, r, h, r, rx, ry, rz); }
  s(x, y, z, r, c, sy = 1, sz = 1, sx = 1) { return this.add(SPH, c, x, y, z, r * sx, r * sy, r * sz); }
  flat() { const g = this.geo(); g.computeVertexNormals(); return g; } // non-indexed -> faceted normals
  add(...a) { const n0 = this.p.length; super.add(...a); if (this.xf) { const v = new THREE.Vector3(); for (let i = n0; i < this.p.length; i += 3) { v.set(this.p[i], this.p[i + 1], this.p[i + 2]).applyMatrix4(this.xf); this.p[i] = v.x; this.p[i + 1] = v.y; this.p[i + 2] = v.z; } } return this; }
}
// ---------- weapons (built pointing +Y from the grip at origin) ----------
export function weapon(b, kind, x, y, z, rx = 1.35) {
  b.xf = new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z); const w = b;
  if (kind === 'sword' || kind === 'cleaver') w.cy(0, -0.02, 0, 0.022, 0.16, '#2a1c10', 4).b(0, 0.07, 0, 0.18, 0.03, 0.04, '#6a5a3a').b(0, 0.5, 0, kind === 'cleaver' ? 0.07 : 0.05, 0.82, 0.018, '#a8aeb6').k(0, 0.95, 0, 0.035, 0.09, '#a8aeb6', 4);
  else if (kind === 'halberd') w.cy(0, 0.35, 0, 0.022, 2.3, '#2a2420', 4).k(0, 1.62, 0, 0.045, 0.26, '#8a909a', 4).b(0.09, 1.3, 0, 0.16, 0.22, 0.025, '#5a5e68').b(-0.06, 1.34, 0, 0.08, 0.05, 0.03, '#5a5e68').b(0, -0.82, 0, 0.05, 0.08, 0.05, '#3a3c42');
  else if (kind === 'spear') w.cy(0, 0.45, 0, 0.02, 1.9, '#4a3420', 4).k(0, 1.48, 0, 0.05, 0.22, '#9aa0a8', 4).b(0, 1.32, 0, 0.14, 0.03, 0.02, '#9aa0a8');
  else if (kind === 'bow') { w.cy(0, 0, 0, 0.022, 0.14, '#3a2616', 4); for (let i = -4; i <= 4; i++) if (i) w.cy(0, i * 0.12, 0.1 - Math.abs(i) * 0.022, 0.017, 0.14, '#5a3a1c', 4, 1, -Math.sign(i) * 0.25); w.b(0, 0, -0.01, 0.006, 0.96, 0.006, '#d8d0b8'); }
  else if (kind === 'staff') w.cy(0, 0.45, 0, 0.022, 1.6, '#3a2814', 4).k(0, 1.27, 0, 0.07, 0.1, '#6a5a2a', 4, Math.PI).s(0, 1.33, 0, 0.065, '#e8702a');
  else if (kind === 'rod') w.cy(0, 0.4, 0, 0.02, 1.4, '#1e1e2a', 4).s(0, 1.12, 0, 0.06, '#7ad0ff').k(0, 1.22, 0, 0.035, 0.12, '#c8e8ff', 4);
  else if (kind === 'mace') w.cy(0, 0.25, 0, 0.022, 0.7, '#2a1c10', 4).s(0, 0.62, 0, 0.08, '#8a7a4a').k(0, 0.72, 0, 0.03, 0.08, '#a89a60', 4);
  else if (kind === 'club') w.cy(0, 0.22, 0, 0.03, 0.55, '#4a3018', 4, 1.8);
  else if (kind === 'dagger') w.cy(0, 0, 0, 0.018, 0.1, '#2a1c10', 4).b(0, 0.2, 0, 0.035, 0.32, 0.012, '#9aa0a8');
  else if (kind === 'flail') { w.cy(0, 0.35, 0, 0.025, 0.75, '#2a1c10', 4).s(0, 0.8, 0, 0.14, '#2a2c30'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; w.k(Math.cos(a) * 0.14, 0.8, Math.sin(a) * 0.14, 0.035, 0.12, '#7a8088', 4, 0, -a, Math.PI / 2); } }
  else if (kind === 'scythe') w.cy(0, 0.4, 0, 0.018, 1.5, '#1e1a16', 4).b(0.2, 1.12, 0, 0.46, 0.05, 0.015, '#9aa0a8', 0, 0, -0.3);
  b.xf = null; return b;
}
// segment helper: thin tapered cylinder between two points in the XY plane (z const)
function seg(b, p, q, r, col, rt = 0.8, z = 0) { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); return b.cy((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z, r, L, col, 4, rt, 0, 0, Math.atan2(-dx, dy)); }
// ---------- humanoid parts: slim OSRS-like proportions, height ~1.75 at scale 1 ----------
// o: skin, hair, shirt, sleeve, pants, boots, belt, plate, helm, crest, hood, hat, beard, cape, robe, bone, eyes, horns, glove, tabard
export function humanParts(o = {}) {
  const skin = o.skin || '#a87a58', shirt = o.shirt || '#4a463e', pants = o.pants || '#3a332c', boots = o.boots || '#3a2414', sleeve = o.sleeve || shirt, glove = o.glove || skin;
  const th = o.bone ? 0.5 : (o.thin || 1), P = {};
  const leg = () => { const b = new FB(); if (o.robe) return b.cy(0, -0.42, 0, 0.075 * th, 0.84, o.robe, 4, 0.75).b(0, -0.84, 0.03, 0.09, 0.06, 0.16, boots);
    b.cy(0, -0.22, 0, 0.058 * th, 0.44, pants, 4, 1.25).cy(0, -0.62, 0, 0.045 * th, 0.4, o.shin || pants, 4, 1.15).b(0, -0.84, 0.035, 0.085, 0.06, 0.17, boots); if (o.bone) b.s(0, -0.43, 0.01, 0.04, o.bone); return b; };
  P.legL = [leg(), [-0.085, 0.87, 0]]; P.legR = [leg(), [0.085, 0.87, 0]];
  const t = new FB();
  if (o.bone) { t.cy(0, 0.28, 0, 0.022, 0.62, o.bone, 4); for (let i = 0; i < 4; i++) t.cy(0, 0.24 + i * 0.075, 0.015, 0.12 - i * 0.008, 0.028, o.bone, 6, 1, 0, 0, 0, 0.55); t.b(0, 0.02, 0, 0.2, 0.06, 0.1, o.bone).b(0, 0.55, 0, 0.32, 0.04, 0.07, o.bone); }
  else { t.cy(0, 0.3, 0, 0.21 * (o.bulk || 1), 0.56, shirt, 4, 1.3, 0, Math.PI / 4, 0, 0.58).b(0, 0.02, 0, 0.27, 0.07, 0.16, o.belt || '#2a2016');
    if (o.plate) t.cy(0, 0.36, 0.01, 0.215 * (o.bulk || 1), 0.4, o.plate, 4, 1.3, 0, Math.PI / 4, 0, 0.6).b(-0.2, 0.57, 0, 0.11, 0.07, 0.17, o.plate).b(0.2, 0.57, 0, 0.11, 0.07, 0.17, o.plate);
    if (o.tabard) t.b(0, 0.12, 0.1, 0.13, 0.42, 0.012, o.tabard);
    if (o.robe) t.cy(0, -0.25, 0, 0.17, 0.6, o.robe, 5, 0.7);
    if (o.cape) t.b(0, 0.1, -0.11, 0.3, 0.86, 0.02, o.cape, 0.1);
    if (o.belt) t.b(0, 0.02, 0.085, 0.05, 0.05, 0.012, '#a89040'); }
  t.cy(0, 0.64, 0, 0.045, 0.1, o.bone || skin, 4);
  const h = new FB(), hy = 0.13;
  if (o.bone) h.s(0, hy, 0.01, 0.11, o.bone, 1.15, 1.05).b(-0.04, hy + 0.01, 0.095, 0.035, 0.035, 0.02, '#141010').b(0.04, hy + 0.01, 0.095, 0.035, 0.035, 0.02, '#141010').b(0, hy - 0.09, 0.05, 0.09, 0.04, 0.07, o.bone);
  else { h.b(0, hy, 0, 0.19, 0.23, 0.2, skin).b(-0.045, hy + 0.015, 0.101, 0.035, 0.03, 0.008, o.eyes || '#1a1008').b(0.045, hy + 0.015, 0.101, 0.035, 0.03, 0.008, o.eyes || '#1a1008').b(0, hy - 0.03, 0.108, 0.035, 0.05, 0.03, skin); }
  if (o.helm) { h.b(0, hy + 0.03, -0.005, 0.22, 0.25, 0.22, o.helm).b(0, hy + 0.15, -0.005, 0.18, 0.04, 0.18, o.helm).b(0, hy + 0.01, 0.106, 0.15, 0.03, 0.01, '#0c0c0c').b(0, hy - 0.05, 0.106, 0.03, 0.09, 0.01, '#0c0c0c');
    if (o.crest) h.b(0, hy + 0.2, -0.04, 0.035, 0.12, 0.2, o.crest, 0.3).b(0, hy + 0.12, -0.14, 0.03, 0.14, 0.05, o.crest, 0.5); if (o.horns) h.k(-0.13, hy + 0.15, 0, 0.03, 0.16, o.horns, 4, 0, 0, 0.6).k(0.13, hy + 0.15, 0, 0.03, 0.16, o.horns, 4, 0, 0, -0.6); }
  else if (o.hood) h.b(0, hy + 0.04, -0.015, 0.23, 0.26, 0.23, o.hood).k(0, hy + 0.2, -0.05, 0.1, 0.12, o.hood, 4, -0.4, Math.PI / 4).b(0, hy - 0.05, -0.1, 0.24, 0.2, 0.08, o.hood).b(0, hy - 0.01, 0.103, 0.14, 0.13, 0.012, o.face || skin).b(-0.035, hy + 0.005, 0.111, 0.03, 0.025, 0.006, o.eyes || '#1a1008').b(0.035, hy + 0.005, 0.111, 0.03, 0.025, 0.006, o.eyes || '#1a1008').b(0, hy + 0.07, 0.106, 0.17, 0.04, 0.02, o.hood);
  else if (!o.bone) { h.b(0, hy + 0.12, -0.015, 0.2, 0.05, 0.21, o.hair || '#2a1a10').b(0, hy + 0.02, -0.095, 0.2, 0.2, 0.04, o.hair || '#2a1a10'); }
  if (o.hat) h.cy(0, hy + 0.13, 0, 0.2, 0.025, o.hat, 8).k(0, hy + 0.33, -0.04, 0.1, 0.4, o.hat, 5, -0.22);
  if (o.beard) h.k(0, hy - 0.13, 0.08, 0.08, 0.24, o.beard, 4, Math.PI);
  if (o.horns && !o.helm) h.k(-0.08, hy + 0.15, 0, 0.03, 0.13, o.horns, 4, 0, 0, 0.4).k(0.08, hy + 0.15, 0, 0.03, 0.13, o.horns, 4, 0, 0, -0.4);
  if (o.ears) h.k(-0.12, hy + 0.03, 0, 0.03, 0.16, o.ears, 3, 0, 0, 1.3).k(0.12, hy + 0.03, 0, 0.03, 0.16, o.ears, 3, 0, 0, -1.3);
  P.torso = [t, [0, 0.85, 0]]; P.head = [h, [0, 1.47, 0]];
  const arm = () => { const b = new FB(); b.cy(0, -0.15, 0, 0.045 * th, 0.3, sleeve, 4, 1.15).cy(0, -0.43, 0, 0.038 * th, 0.28, o.forearm || sleeve, 4, 1.1).b(0, -0.6, 0, 0.065, 0.075, 0.065, glove); if (o.plate) b.b(0, -0.02, 0, 0.11, 0.07, 0.12, o.plate); return b; };
  P.armL = [arm(), [-0.215, 1.39, 0]]; P.armR = [arm(), [0.215, 1.39, 0]];
  return P;
}
// ---------- pose: returns local euler + dy for a part key ----------
const E = new THREE.Euler();
export function pose(key, ph, sp, t, out = E) {
  const s = Math.sin(ph) * sp, bob = Math.abs(Math.cos(ph)) * 0.05 * sp; let dy = key.startsWith('leg') || key[0] === 'q' || key[0] === 'l' ? 0 : bob;
  out.set(0, 0, 0);
  switch (key) {
    case 'legL': out.x = s * 0.75; break; case 'legR': out.x = -s * 0.75; break;
    case 'armL': out.x = -s * 0.6; out.z = -0.06; break; case 'armR': out.x = s * 0.6; out.z = 0.06; break;
    case 'zArmL': out.x = -1.35 + s * 0.15; break; case 'zArmR': out.x = -1.25 - s * 0.15; break;
    case 'head': out.y = Math.sin(t * 0.7) * 0.12; out.x = s * 0.04; break;
    case 'torso': out.y = s * 0.08; break;
    case 'qFL': case 'qBR': out.x = s * 0.7; break; case 'qFR': case 'qBL': out.x = -s * 0.7; break;
    case 'tail': out.y = Math.sin(t * 5) * 0.35; break;
    case 'wingL': out.z = Math.sin(t * 16) * 0.75; dy = 0; break; case 'wingR': out.z = -Math.sin(t * 16) * 0.75; dy = 0; break;
    case 'bwingL': out.z = Math.sin(t * 3) * 0.45 + 0.15; break; case 'bwingR': out.z = -Math.sin(t * 3) * 0.45 - 0.15; break;
    case 'body': out.x = sp * 0.06; break;
    case 'jaw': out.x = Math.max(0, Math.sin(t * 3)) * 0.35; break;
    default: if (key[0] === 'l') { const i = +key.slice(1), side = i < 4 ? 1 : -1, ph2 = ph * 1.6 + (i % 2) * Math.PI + (i < 4 ? 0 : Math.PI); out.y = Math.sin(ph2) * 0.4 * sp; out.z = side * Math.max(0, Math.cos(ph2)) * 0.3 * sp; }
  }
  return dy;
}
// ---------- rigs ----------
const shield = (b, c1, c2, r = 0.17) => b.cy(-0.055, -0.42, 0.02, r, 0.035, c1, 6, 1, 0, 0, Math.PI / 2).cy(-0.075, -0.42, 0.02, r * 0.3, 0.025, c2, 5, 1, 0, 0, Math.PI / 2);
const hum = (o, wpn, off, wrx = 1.1) => { const P = humanParts(o); if (wpn) weapon(P.armR[0], wpn, 0, -0.6, 0.02, wrx); if (off === 'shield') shield(P.armL[0], o.shield || '#4a3018', o.boss || '#8a7a4a');
  if (off === 'bow') weapon(P.armL[0], 'bow', 0, -0.6, 0.04, 0.15);
  const z = o.zombie; return [['legL', P.legL], ['legR', P.legR], ['torso', P.torso], ['head', P.head], [z ? 'zArmL' : 'armL', P.armL], [z ? 'zArmR' : 'armR', P.armR]]; };
function quad(o) { // rat / hound: slim body along +z, thin legs
  const L = o.len, bw = o.w, hgt = o.hip; const body = new FB().s(0, hgt + bw * 0.1, -L * 0.05, bw, o.c, 0.8, L / bw / 2 * 0.8).s(0, hgt + bw * 0.35, L * 0.3, bw * 0.8, o.c2 || o.c, 0.85, 1.1);
  const hd = new FB().s(0, 0, bw * 0.2, bw * 0.62, o.c, 0.8, 1.15).k(0, -0.03, bw * 0.95, bw * 0.34, bw * 0.95, o.snout || o.c, 4, Math.PI / 2).b(-bw * 0.28, bw * 0.2, bw * 0.62, bw * 0.13, bw * 0.13, 0.02, o.eye || '#0c0806').b(bw * 0.28, bw * 0.2, bw * 0.62, bw * 0.13, bw * 0.13, 0.02, o.eye || '#0c0806')
    .k(-bw * 0.32, bw * 0.55, bw * 0.05, bw * 0.16, bw * 0.42, o.ear || o.c, 3, -0.2, 0, 0.3).k(bw * 0.32, bw * 0.55, bw * 0.05, bw * 0.16, bw * 0.42, o.ear || o.c, 3, -0.2, 0, -0.3).s(0, -0.03, bw * 1.42, bw * 0.1, o.nose || '#1a1210');
  const tl = new FB().cy(0, 0, -o.tail / 2, o.tr, o.tail, o.tc || o.c, 4, 0.25, -Math.PI / 2 + 0.2);
  const leg = () => new FB().cy(0, -hgt / 2, 0, o.lr, hgt, o.lc || o.c, 4, 1.3).b(0, -hgt + 0.015, o.lr * 0.8, o.lr * 2, 0.03, o.lr * 3.2, o.pc || o.lc || o.c);
  const fx = bw * 0.45, fz = L * 0.3;
  return [['body', [body, [0, 0, 0]]], ['head', [hd, [0, hgt + bw * 0.5, L * 0.45]]], ['tail', [tl, [0, hgt + bw * 0.1, -L * 0.45]]],
    ['qFL', [leg(), [-fx, hgt, fz]]], ['qFR', [leg(), [fx, hgt, fz]]], ['qBL', [leg(), [-fx, hgt, -fz]]], ['qBR', [leg(), [fx, hgt, -fz]]]];
}
function spiderRig(c) { // spindly: small cephalothorax, long abdomen, 8 long two-segment legs
  const P = [['body', [new FB().s(0, 0.4, -0.42, 0.26, c.ab, 0.75, 1.7).s(0, 0.47, -0.5, 0.13, c.mark, 0.5, 1.1).s(0, 0.36, 0.02, 0.15, c.th, 0.7, 1.1).s(0, 0.37, 0.17, 0.09, c.th, 0.8, 0.9)
    .b(-0.04, 0.42, 0.25, 0.03, 0.03, 0.02, c.eye).b(0.04, 0.42, 0.25, 0.03, 0.03, 0.02, c.eye).k(-0.035, 0.29, 0.25, 0.018, 0.1, c.leg, 3, 2.0).k(0.035, 0.29, 0.25, 0.018, 0.1, c.leg, 3, 2.0), [0, 0, 0]]]];
  const ang = [0.95, 0.35, -0.25, -0.85], zs = [0.12, 0.05, -0.02, -0.08];
  for (let i = 0; i < 8; i++) { const side = i < 4 ? -1 : 1, j = i % 4; const l = new FB(), k = [side * 0.52, 0.34], f = [side * 1.18, -0.36];
    seg(l, [0, 0], k, 0.026, c.leg, 0.75); seg(l, k, f, 0.019, c.leg2, 0.55); l.s(k[0], k[1], 0, 0.03, c.joint);
    const g = l.flat(); g.rotateY(side * -ang[j]); P.push(['l' + i, [{ flat: () => g }, [side * 0.08, 0.36, zs[j]]]]); }
  return P;
}
export const RIGS = {
  rat: { h: 0.45, parts: quad({ len: 0.8, w: 0.17, hip: 0.13, c: '#5a4e44', c2: '#4e443a', snout: '#6a5c50', ear: '#a87a74', nose: '#c08080', tail: 0.7, tr: 0.022, tc: '#a87a74', lr: 0.025, lc: '#463c34', pc: '#a87a74' }), scale: 1.1 },
  hound: { h: 0.9, parts: quad({ len: 1.2, w: 0.2, hip: 0.5, c: '#2e2a28', c2: '#36302c', snout: '#24201e', ear: '#201c1a', eye: '#e84a1a', tail: 0.55, tr: 0.04, lr: 0.04, lc: '#26221e', pc: '#1a1614' }) },
  imp: { h: 1.0, parts: (() => { const p = hum({ skin: '#7a2418', shirt: '#6a1e14', pants: '#5a1a10', boots: '#2a0e08', belt: '#2a0e08', horns: '#1a0e08', eyes: '#ffd23a', hair: '#6a1e14', ears: '#7a2418' }, 'dagger');
    p.push(['wingL', [new FB().b(-0.22, 0.05, 0, 0.4, 0.24, 0.015, '#3a100a', 0, 0, 0.3), [-0.08, 1.25, -0.1]]], ['wingR', [new FB().b(0.22, 0.05, 0, 0.4, 0.24, 0.015, '#3a100a', 0, 0, -0.3), [0.08, 1.25, -0.1]]], ['tail', [new FB().cy(0, 0, -0.22, 0.018, 0.45, '#6a1e14', 4, 0.5, -Math.PI / 2 + 0.6).k(0, -0.13, -0.45, 0.045, 0.1, '#1a0e08', 3, Math.PI / 2), [0, 0.85, -0.08]]]); return p; })(), scale: 0.6 },
  goblin: { h: 1.15, parts: hum({ skin: '#4e6a22', shirt: '#4a3a22', pants: '#3a2e1a', boots: '#2a1e10', belt: '#2a1e10', ears: '#4e6a22', eyes: '#c8281a', hair: '#1e1408', thin: 0.9 }, 'club', 'shield'), scale: 0.66 },
  walker: { h: 1.7, parts: hum({ skin: '#5e6e48', shirt: '#38382e', pants: '#2a2822', forearm: '#5e6e48', boots: '#1e1c18', eyes: '#d8e05a', hair: '#1a1a14', zombie: 1, thin: 0.9 }), scale: 0.98 },
  skeleton: { h: 1.7, parts: hum({ bone: '#e4e0d4', skin: '#e4e0d4', sleeve: '#e4e0d4', pants: '#e4e0d4', boots: '#cac6b8', glove: '#e4e0d4', shield: '#5a3e22' }, 'sword', 'shield'), scale: 0.98 },
  knight: { h: 1.85, parts: hum({ skin: '#4a4e56', shirt: '#33363c', plate: '#4e535c', pants: '#2c2f34', shin: '#4a4e56', boots: '#1c1e22', sleeve: '#40444a', glove: '#26282c', helm: '#4e535c', crest: '#7a1a1a', tabard: '#6a1616', cape: '#4a1010', belt: '#1a1a1a', shield: '#4e535c', boss: '#7a1a1a', bulk: 1.1 }, 'sword', 'shield', 0.9), scale: 1.05 },
  wraith: { h: 1.8, fly: 0.3, parts: (() => { const P = humanParts({ hood: '#1e1a26', shirt: '#1e1a26', sleeve: '#1e1a26', glove: '#b8b0c4', face: '#060408', eyes: '#7af0ff', robe: '#1e1a26' }); P.head[0].b(-0.035, 0.14, 0.113, 0.03, 0.025, 0.01, '#7af0ff').b(0.035, 0.14, 0.113, 0.03, 0.025, 0.01, '#7af0ff');
    const robe = new FB().k(0, -0.45, 0, 0.3, 1.1, '#1a1622', 6, Math.PI); weapon(P.armR[0], 'scythe', 0, -0.6, 0.02); return [['torso', P.torso], ['body', [robe, [0, 0.95, 0]]], ['head', P.head], ['zArmL', P.armL], ['zArmR', P.armR]]; })() },
  bat: { h: 0.4, fly: 0.95, parts: [['body', [new FB().s(0, 0, 0, 0.09, '#2a1e26', 1.15, 1.25).k(-0.04, 0.11, 0, 0.03, 0.09, '#2a1e26', 3).k(0.04, 0.11, 0, 0.03, 0.09, '#2a1e26', 3).b(-0.03, 0.03, 0.085, 0.025, 0.02, 0.015, '#ff3a2a').b(0.03, 0.03, 0.085, 0.025, 0.02, 0.015, '#ff3a2a'), [0, 0, 0]]],
    ['wingL', [new FB().b(-0.2, 0, 0, 0.34, 0.012, 0.2, '#3a2632').b(-0.36, 0, -0.06, 0.14, 0.012, 0.16, '#2a1a24', 0, 0.4), [-0.05, 0, 0]]], ['wingR', [new FB().b(0.2, 0, 0, 0.34, 0.012, 0.2, '#3a2632').b(0.36, 0, -0.06, 0.14, 0.012, 0.16, '#2a1a24', 0, -0.4), [0.05, 0, 0]]]], scale: 1.4 },
  toad: { h: 0.8, parts: [['body', [new FB().s(0, 0.38, 0, 0.42, '#3e5a20', 0.62, 1.0).s(0, 0.3, 0.1, 0.35, '#9a9058', 0.48, 0.9).s(-0.25, 0.36, -0.05, 0.1, '#2e4a16').s(0.2, 0.5, -0.12, 0.08, '#2e4a16').s(-0.17, 0.64, 0.22, 0.09, '#b8a83a').s(0.17, 0.64, 0.22, 0.09, '#b8a83a').b(-0.17, 0.66, 0.31, 0.04, 0.07, 0.02, '#0c0c08').b(0.17, 0.66, 0.31, 0.04, 0.07, 0.02, '#0c0c08').b(0, 0.35, 0.39, 0.42, 0.025, 0.03, '#26360e'), [0, 0, 0]]],
    ['qBL', [new FB().s(0, -0.08, -0.04, 0.16, '#34501a', 0.7, 1.5).b(0, -0.21, 0.1, 0.15, 0.03, 0.2, '#34501a'), [-0.36, 0.25, -0.12]]], ['qBR', [new FB().s(0, -0.08, -0.04, 0.16, '#34501a', 0.7, 1.5).b(0, -0.21, 0.1, 0.15, 0.03, 0.2, '#34501a'), [0.36, 0.25, -0.12]]],
    ['qFL', [new FB().cy(0, -0.1, 0, 0.035, 0.22, '#34501a', 4).b(0, -0.21, 0.04, 0.1, 0.025, 0.12, '#34501a'), [-0.26, 0.23, 0.26]]], ['qFR', [new FB().cy(0, -0.1, 0, 0.035, 0.22, '#34501a', 4).b(0, -0.21, 0.04, 0.1, 0.025, 0.12, '#34501a'), [0.26, 0.23, 0.26]]]], scale: 1.1 },
  spider: { h: 0.6, parts: spiderRig({ ab: '#4a1a0e', mark: '#6a2a14', th: '#3a140a', leg: '#4a1a0c', leg2: '#5e2412', joint: '#7a3418', eye: '#e8301a' }), scale: 0.9 },
  bonespider: { h: 0.6, parts: spiderRig({ ab: '#cfcabc', mark: '#e6e2d6', th: '#bdb8aa', leg: '#d8d4c8', leg2: '#e8e4da', joint: '#f0ece2', eye: '#1a1410' }), scale: 0.72 },
};
// on-screen scale pass (v5): humanoids read at the same size relative to towers/bridge as the reference
for (const [k, m] of Object.entries({ goblin: 1.3, walker: 1.3, skeleton: 1.15, knight: 1.35, imp: 1.4, wraith: 1.35, rat: 1.15, hound: 1.2, toad: 1.1 })) { RIGS[k].scale = (RIGS[k].scale || 1) * m; RIGS[k].h *= m; }

// cache flat geometries
for (const k in RIGS) RIGS[k].parts = RIGS[k].parts.map(([key, [b, p]]) => ({ key, g: b.flat(), p }));
// ---------- grouped (non-instanced) rig for player / bosses ----------
export function rigGroup(parts, mat) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const u = { body, t: 0, ph: 0, parts: [] };
  for (const pt of parts) { const g = new THREE.Group(); g.position.set(...pt.p); g.add(new THREE.Mesh(pt.g, mat)); body.add(g); pt.obj = g; u.parts.push({ key: pt.key, obj: g, p: pt.p }); u[pt.key] = g; }
  root.userData = u; return root;
}
export function animRig(root, dt, sp, rate = 9) {
  const u = root.userData; u.t += dt; u.ph += dt * rate * Math.max(0.15, sp); for (const pt of u.parts) { if (u.lock && u.lock[pt.key]) continue; const dy = pose(pt.key, u.ph, sp, u.t, pt.obj.rotation); pt.obj.position.y = pt.p[1] + dy; }
}

// ---------- player classes ----------
const LOOK = {
  sellsword: { o: { skin: '#a87a58', shirt: '#2c2d31', plate: '#3a3c42', helm: '#3c3e44', crest: '#4a2a9a', pants: '#26272b', shin: '#383a40', sleeve: '#303236', glove: '#24252a', belt: '#1e1a14', boots: '#4a2e18', cape: '#1e1e24' }, w: 'halberd', off: 'shield', shield: ['#2e3036', '#5a5c64'], wrx: 0.95 },
  huntress: { o: { skin: '#b08460', shirt: '#2a3a20', pants: '#3a2e1c', hood: '#24361c', cape: '#24361c', sleeve: '#3e3020', glove: '#2e2216', boots: '#2e2012', belt: '#2a1e12' }, w: null, off: 'bow', quiver: 1 },
  adept: { o: { skin: '#a87a58', shirt: '#3a1620', robe: '#3a1620', pants: '#2a1018', hat: '#2e1018', sleeve: '#3a1620', beard: '#b8b0a0', hair: '#b8b0a0', belt: '#8a7030', boots: '#1e120c' }, w: 'staff', wrx: 0.25 },
  oath: { o: { skin: '#a87a58', shirt: '#5a4a26', plate: '#8a7034', helm: '#8a7034', crest: '#d8d0c0', cape: '#6a1a14', pants: '#3e3420', shin: '#7a6430', sleeve: '#6a5a2c', glove: '#3a2e18', boots: '#2e2414', tabard: '#c8c0ae' }, w: 'mace', off: 'shield', shield: ['#c8c0ae', '#6a1a14'], wrx: 0.75 },
  storm: { o: { skin: '#a87a58', shirt: '#1a2240', robe: '#1a2240', pants: '#12182e', hood: '#1a2240', sleeve: '#1a2240', glove: '#9a9aa8', belt: '#4a8ab8', boots: '#10101a' }, w: 'rod', wrx: 0.25 },
};
export function playerModel(id, mat) {
  const L = LOOK[id] || LOOK.sellsword, P = humanParts(L.o);
  if (L.quiver) P.torso[0].cy(0.07, 0.35, -0.12, 0.05, 0.42, '#3e2814', 5, 1, 0.35).b(0.09, 0.58, -0.18, 0.07, 0.08, 0.06, '#c8c0a8');
  const parts = [['legL', P.legL], ['legR', P.legR], ['torso', P.torso], ['head', P.head], ['armL', P.armL], ['armR', P.armR]].map(([key, [b, p]]) => ({ key, g: b.flat(), p }));
  const r = rigGroup(parts, mat), u = r.userData;
  u.hand = new THREE.Group(); u.hand.position.set(0, -0.6, 0.02); u.armR.add(u.hand); u.offhand = new THREE.Group(); u.offhand.position.set(0, -0.55, 0.04); u.armL.add(u.offhand);
  if (L.w) { const g = weapon(new FB(), L.w, 0, 0, 0, L.wrx ?? 1.1).flat(); u.hand.add(new THREE.Mesh(g, mat)); }
  if (L.off === 'bow') u.offhand.add(new THREE.Mesh(weapon(new FB(), 'bow', 0, 0, 0, 0.15).flat(), mat));
  if (L.off === 'shield') { const [c1, c2] = L.shield; u.offhand.add(new THREE.Mesh(new FB().cy(-0.05, 0.1, 0, 0.17, 0.035, c1, 6, 1, 0, 0, Math.PI / 2).cy(-0.07, 0.1, 0, 0.05, 0.025, c2, 5, 1, 0, 0, Math.PI / 2).flat(), mat)); }
  u.human = 1; r.scale.setScalar(1.5); return r;
}
export function wardenRig(mat) {
  const P = humanParts({ skin: '#3a3e44', shirt: '#26292e', plate: '#3a3e46', pants: '#1e2024', shin: '#3a3e46', helm: '#34383e', crest: '#7a1a14', horns: '#b8b098', cape: '#3e0e0c', sleeve: '#30343a', glove: '#1e2024', boots: '#141518', tabard: '#4a1210', eyes: '#ff3a2a', bulk: 1.15 });
  const parts = [['legL', P.legL], ['legR', P.legR], ['torso', P.torso], ['head', P.head], ['armL', P.armL], ['armR', P.armR]].map(([key, [b, p]]) => ({ key, g: b.flat(), p }));
  const r = rigGroup(parts, mat), u = r.userData; u.hand = new THREE.Group(); u.hand.position.set(0, -0.6, 0.02); u.armR.add(u.hand); u.offhand = new THREE.Group(); u.offhand.position.set(0, -0.55, 0.04); u.armL.add(u.offhand);
  u.hand.add(new THREE.Mesh(weapon(new FB(), 'flail', 0, 0, 0, 0.9).flat(), mat)); u.offhand.add(new THREE.Mesh(new FB().cy(-0.06, 0.1, 0, 0.2, 0.04, '#3e0e0c', 6, 1, 0, 0, Math.PI / 2).cy(-0.08, 0.1, 0, 0.06, 0.03, '#6a6e76', 5, 1, 0, 0, Math.PI / 2).flat(), mat));
  u.human = 1; r.scale.setScalar(3.0); return r;
}
export function drakeRig(mat) {
  const R = '#6a1e12', D = '#3e100a', B = '#a8662a', H = '#d8ccb0';
  const body = new FB().s(0, 1.25, 0, 0.75, R, 0.7, 1.35).s(0, 1.05, 0.2, 0.6, B, 0.5, 1.05); for (let i = 0; i < 5; i++) body.k(0, 1.78 - i * 0.03, 0.6 - i * 0.38, 0.08, 0.26, D, 4);
  const neck = new FB().cy(0, 0.35, 0.25, 0.24, 0.8, R, 6, 0.8, 0.7).s(0, 0.05, 0.05, 0.3, R); for (let i = 0; i < 3; i++) neck.k(0, 0.42 + i * 0.22, 0.12 + i * 0.12, 0.06, 0.2, D, 4, -0.3);
  neck.xf = new THREE.Matrix4().makeTranslation(0, 0.72, 0.5); const head = neck.b(0, 0, 0.1, 0.42, 0.34, 0.5, R).b(0, -0.06, 0.48, 0.32, 0.2, 0.36, R).b(0, -0.2, 0.36, 0.3, 0.07, 0.5, D).b(-0.13, 0.12, 0.25, 0.07, 0.05, 0.03, '#ffe24a').b(0.13, 0.12, 0.25, 0.07, 0.05, 0.03, '#ffe24a')
    .k(-0.14, 0.32, -0.12, 0.06, 0.4, H, 4, -0.9).k(0.14, 0.32, -0.12, 0.06, 0.4, H, 4, -0.9).k(-0.1, -0.12, 0.62, 0.025, 0.08, H, 3, Math.PI).k(0.1, -0.12, 0.62, 0.025, 0.08, H, 3, Math.PI); neck.xf = null;
  const tail = new FB(); for (let i = 0; i < 6; i++) tail.s(0, -i * 0.06, -0.3 - i * 0.36, 0.3 - i * 0.04, i % 2 ? D : R, 0.8, 1.3); tail.k(0, -0.4, -2.55, 0.16, 0.4, D, 4, -Math.PI / 2);
  const wing = s => { const w = new FB().cy(s * 0.9, 0, 0, 0.06, 1.8, D, 5, 0.6, 0, 0, Math.PI / 2 * -s); for (let i = 0; i < 4; i++) w.b(s * (0.35 + i * 0.45), -0.02, -0.55 - i * 0.05, 0.46, 0.03, 1.15 - i * 0.18, i % 2 ? '#a03a22' : '#8a3020', 0, s * 0.12 * i); return w; };
  const leg = () => new FB().cy(0, -0.28, 0, 0.16, 0.6, R, 6, 1.2).cy(0, -0.68, 0.05, 0.11, 0.4, D, 5).b(0, -0.88, 0.14, 0.26, 0.08, 0.36, D).k(-0.08, -0.88, 0.36, 0.03, 0.1, H, 3, Math.PI / 2).k(0.08, -0.88, 0.36, 0.03, 0.1, H, 3, Math.PI / 2);
  const parts = [['body', [body, [0, 0, 0]]], ['head', [neck, [0, 1.5, 0.9]]], ['tail', [tail, [0, 1.3, -0.8]]], ['bwingL', [wing(-1), [-0.45, 1.75, 0.1]]], ['bwingR', [wing(1), [0.45, 1.75, 0.1]]],
    ['qFL', [leg(), [-0.5, 0.95, 0.55]]], ['qFR', [leg(), [0.5, 0.95, 0.55]]], ['qBL', [leg(), [-0.55, 0.95, -0.5]]], ['qBR', [leg(), [0.55, 0.95, -0.5]]]].map(([key, [b, p]]) => ({ key, g: b.flat(), p }));
  const r = rigGroup(parts, mat); r.scale.setScalar(1.7); return r;
}
