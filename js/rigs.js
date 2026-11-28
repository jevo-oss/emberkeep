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
  const w = b; b.xf = new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z);
  if (kind === 'sword' || kind === 'cleaver') w.cy(0, 0, 0, 0.028, 0.18, '#3a2616', 5).b(0, 0.1, 0, 0.2, 0.04, 0.06, '#a8882c').b(0, 0.44, 0, kind === 'cleaver' ? 0.11 : 0.06, 0.62, 0.025, '#c8ccd4').k(0, 0.79, 0, 0.045, 0.1, '#c8ccd4', 4);
  else if (kind === 'bow') { w.cy(0, 0, 0, 0.03, 0.16, '#3a2616', 5); for (let i = -3; i <= 3; i++) if (i) w.cy(0, i * 0.12, 0.12 - Math.abs(i) * 0.035, 0.024, 0.15, '#7a5228', 4, 1, -Math.sign(i) * 0.35); w.b(0, 0, -0.02, 0.01, 0.74, 0.01, '#e8e0c8'); }
  else if (kind === 'staff') w.cy(0, 0.3, 0, 0.03, 1.3, '#4a3018', 5).k(0, 1.0, 0, 0.1, 0.12, '#8a6a2a', 5, Math.PI).s(0, 1.06, 0, 0.09, '#ff8a2a');
  else if (kind === 'rod') w.cy(0, 0.25, 0, 0.03, 1.1, '#2a2a3a', 5).s(0, 0.86, 0, 0.09, '#7ad0ff').k(0, 0.98, 0, 0.05, 0.14, '#c8e8ff', 4);
  else if (kind === 'mace') w.cy(0, 0.2, 0, 0.03, 0.6, '#3a2616', 5).s(0, 0.55, 0, 0.11, '#c8b060').k(0, 0.68, 0, 0.04, 0.1, '#e0d080', 4);
  else if (kind === 'club') w.cy(0, 0.22, 0, 0.04, 0.55, '#5a3a1e', 5, 1.9);
  else if (kind === 'flail') { w.cy(0, 0.35, 0, 0.035, 0.75, '#3a2616', 5).s(0, 0.8, 0, 0.17, '#3a3d44'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; w.k(Math.cos(a) * 0.17, 0.8, Math.sin(a) * 0.17, 0.045, 0.14, '#9aa0a8', 4, 0, -a, Math.PI / 2); } }
  else if (kind === 'scythe') w.cy(0, 0.3, 0, 0.025, 1.3, '#2a2420', 5).b(0.18, 0.95, 0, 0.42, 0.06, 0.02, '#b8c0c8', 0, 0, -0.3);
  b.xf = null; return b;
}
// ---------- humanoid parts (height ~1.8 at scale 1) ----------
// o: skin, hair, shirt, sleeve, pants, boots, belt, plate, helm, crest, hood, hat, beard, cape, robe, bone, eyes, horns, glove
export function humanParts(o = {}) {
  const skin = o.skin || '#c89a70', shirt = o.shirt || '#6a6458', pants = o.pants || '#4a4038', boots = o.boots || '#2e241a', sleeve = o.sleeve || shirt, glove = o.glove || skin;
  const thin = o.bone ? 0.55 : 1, P = {};
  const leg = () => { const b = new FB(); if (o.robe) return b.cy(0, -0.36, 0, 0.09 * thin, 0.72, o.robe, 5, 1.1).b(0, -0.76, 0.04, 0.14, 0.08, 0.22, boots);
    b.cy(0, -0.2, 0, 0.085 * thin, 0.42, pants, 5, 1.1).cy(0, -0.56, 0, 0.07 * thin, 0.36, o.shin || pants, 5, 1.1).b(0, -0.75, 0.04, 0.15, 0.09, 0.24, boots); if (o.bone) b.s(0, -0.4, 0.02, 0.06, o.bone); return b; };
  P.legL = [leg(), [-0.12, 0.8, 0]]; P.legR = [leg(), [0.12, 0.8, 0]];
  const t = new FB();
  if (o.bone) { t.cy(0, 0.25, 0, 0.035, 0.6, o.bone, 4); for (let i = 0; i < 4; i++) t.cy(0, 0.18 + i * 0.1, 0.02, 0.17 - i * 0.012, 0.035, o.bone, 6, 1, 0, 0, 0, 0.55); t.b(0, 0.0, 0, 0.3, 0.08, 0.14, o.bone).b(0, 0.55, 0, 0.44, 0.06, 0.1, o.bone); }
  else { t.b(0, 0.29, 0, 0.44, 0.56, 0.26, shirt).b(0, 0.6, 0, 0.5, 0.08, 0.28, o.plate || shirt).b(0, 0.04, 0, 0.42, 0.08, 0.28, o.belt || '#3a2a1a');
    if (o.plate) t.b(0, 0.34, 0.135, 0.34, 0.4, 0.02, o.plate).b(-0.29, 0.58, 0, 0.18, 0.12, 0.3, o.plate).b(0.29, 0.58, 0, 0.18, 0.12, 0.3, o.plate);
    if (o.tabard) t.b(0, 0.12, 0.15, 0.2, 0.5, 0.02, o.tabard);
    if (o.robe) t.cy(0, -0.2, 0, 0.27, 0.55, o.robe, 6, 0.8);
    if (o.cape) t.b(0, 0.12, -0.16, 0.46, 0.92, 0.03, o.cape, 0.12);
    if (o.belt) t.b(0, 0.04, 0.15, 0.07, 0.07, 0.02, '#d8b040'); }
  t.cy(0, 0.68, 0, 0.07, 0.1, o.bone || skin, 5);
  const h = new FB(), hy = 0.18;
  if (o.bone) h.s(0, hy, 0.01, 0.15, o.bone, 1.1, 1.05).b(-0.055, hy + 0.01, 0.13, 0.05, 0.05, 0.03, '#141010').b(0.055, hy + 0.01, 0.13, 0.05, 0.05, 0.03, '#141010').b(0, hy - 0.11, 0.08, 0.13, 0.05, 0.08, o.bone);
  else { h.b(0, hy, 0, 0.27, 0.3, 0.28, skin).b(-0.065, hy + 0.02, 0.141, 0.05, 0.045, 0.01, o.eyes || '#1a1410').b(0.065, hy + 0.02, 0.141, 0.05, 0.045, 0.01, o.eyes || '#1a1410').b(0, hy - 0.04, 0.15, 0.05, 0.07, 0.04, skin); }
  if (o.helm) { h.b(0, hy + 0.04, 0, 0.31, 0.32, 0.32, o.helm).b(0, hy + 0.02, 0.161, 0.22, 0.04, 0.01, '#101010').b(0, hy - 0.06, 0.161, 0.04, 0.12, 0.01, '#101010'); if (o.crest) h.b(0, hy + 0.27, -0.02, 0.05, 0.14, 0.3, o.crest); if (o.horns) h.k(-0.18, hy + 0.2, 0, 0.04, 0.2, o.horns, 4, 0, 0, 0.6).k(0.18, hy + 0.2, 0, 0.04, 0.2, o.horns, 4, 0, 0, -0.6); }
  else if (o.hood) h.b(0, hy + 0.06, -0.02, 0.32, 0.32, 0.32, o.hood).k(0, hy + 0.27, -0.06, 0.15, 0.16, o.hood, 4, -0.3, Math.PI / 4).b(0, hy - 0.05, -0.12, 0.34, 0.28, 0.12, o.hood).b(0, hy + 0.01, 0.141, 0.2, 0.18, 0.02, o.face || '#141018');
  else if (!o.bone) { h.b(0, hy + 0.15, -0.02, 0.29, 0.07, 0.3, o.hair || '#3a2618').b(0, hy + 0.03, -0.13, 0.29, 0.26, 0.05, o.hair || '#3a2618'); }
  if (o.hat) h.cy(0, hy + 0.18, 0, 0.27, 0.03, o.hat, 8).k(0, hy + 0.42, -0.04, 0.15, 0.46, o.hat, 6, -0.18);
  if (o.beard) h.k(0, hy - 0.16, 0.12, 0.12, 0.28, o.beard, 5, Math.PI);
  if (o.horns && !o.helm) h.k(-0.11, hy + 0.2, 0, 0.04, 0.16, o.horns, 4, 0, 0, 0.4).k(0.11, hy + 0.2, 0, 0.04, 0.16, o.horns, 4, 0, 0, -0.4);
  if (o.ears) h.k(-0.17, hy + 0.04, 0, 0.04, 0.18, o.ears, 4, 0, 0, 1.4).k(0.17, hy + 0.04, 0, 0.04, 0.18, o.ears, 4, 0, 0, -1.4);
  P.torso = [t, [0, 0.78, 0]]; P.head = [h, [0, 1.48, 0]];
  const arm = () => { const b = new FB(); b.cy(0, -0.15, 0, 0.07 * thin, 0.3, sleeve, 5, 1.05).cy(0, -0.43, 0, 0.06 * thin, 0.28, o.forearm || sleeve, 5, 1.1).b(0, -0.6, 0, 0.1, 0.1, 0.1, glove); return b; };
  P.armL = [arm(), [-0.29, 1.32, 0]]; P.armR = [arm(), [0.29, 1.32, 0]];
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
const hum = (o, wpn, off) => { const P = humanParts(o); if (wpn) weapon(P.armR[0], wpn, 0, -0.6, 0.02); if (off === 'shield') P.armL[0].cy(-0.06, -0.42, 0.02, 0.22, 0.04, o.shield || '#5a3a20', 8, 1, 0, 0, Math.PI / 2).cy(-0.085, -0.42, 0.02, 0.07, 0.03, o.boss || '#c0a040', 6, 1, 0, 0, Math.PI / 2);
  if (off === 'bow') weapon(P.armL[0], 'bow', 0, -0.6, 0.05, 0.15);
  const z = o.zombie; return [['legL', P.legL], ['legR', P.legR], ['torso', P.torso], ['head', P.head], [z ? 'zArmL' : 'armL', P.armL], [z ? 'zArmR' : 'armR', P.armR]]; };
function quad(o) { // rat / hound: body along +z
  const L = o.len, bw = o.w, hgt = o.hip; const body = new FB().s(0, hgt + bw * 0.1, 0, bw, o.c, 0.85, L / bw / 2 * 0.85).s(0, hgt + bw * 0.55, L * 0.42, bw * 0.75, o.c2 || o.c, 0.85, 1.15);
  const hd = new FB().s(0, 0, bw * 0.3, bw * 0.75, o.c, 0.8, 1.2).k(0, -0.02, bw * 1.05, bw * 0.4, bw * 0.9, o.snout || o.c, 5, Math.PI / 2).b(-bw * 0.3, bw * 0.25, bw * 0.75, bw * 0.16, bw * 0.16, 0.02, o.eye || '#141010').b(bw * 0.3, bw * 0.25, bw * 0.75, bw * 0.16, bw * 0.16, 0.02, o.eye || '#141010')
    .k(-bw * 0.4, bw * 0.62, bw * 0.1, bw * 0.2, bw * 0.5, o.ear || o.c, 4, -0.2, 0, 0.3).k(bw * 0.4, bw * 0.62, bw * 0.1, bw * 0.2, bw * 0.5, o.ear || o.c, 4, -0.2, 0, -0.3).s(0, -0.02, bw * 1.5, bw * 0.12, o.nose || '#1a1210');
  const tl = new FB().cy(0, 0, -o.tail / 2, o.tr, o.tail, o.tc || o.c, 4, 0.3, -Math.PI / 2 + 0.25);
  const leg = () => new FB().cy(0, -hgt / 2, 0, o.lr, hgt, o.lc || o.c, 5, 1.2).b(0, -hgt + 0.02, o.lr * 0.6, o.lr * 2.2, 0.04, o.lr * 3, o.pc || o.lc || o.c);
  const fx = bw * 0.55, fz = L * 0.33;
  return [['body', [body, [0, 0, 0]]], ['head', [hd, [0, hgt + bw * 0.6, L * 0.5]]], ['tail', [tl, [0, hgt + bw * 0.2, -L * 0.48]]],
    ['qFL', [leg(), [-fx, hgt, fz]]], ['qFR', [leg(), [fx, hgt, fz]]], ['qBL', [leg(), [-fx, hgt, -fz]]], ['qBR', [leg(), [fx, hgt, -fz]]]];
}
export const RIGS = {
  rat: { h: 0.5, parts: quad({ len: 0.85, w: 0.2, hip: 0.14, c: '#7a6e62', c2: '#6a5e54', snout: '#8a7e70', ear: '#d89a94', nose: '#e8a0a0', tail: 0.6, tr: 0.03, tc: '#d0a098', lr: 0.035, lc: '#5e5248', pc: '#d0a098' }) },
  hound: { h: 1.0, parts: quad({ len: 1.25, w: 0.25, hip: 0.5, c: '#3e3a36', c2: '#4a4440', snout: '#2e2a26', ear: '#2a2622', eye: '#ff5a2a', tail: 0.55, tr: 0.05, lr: 0.06, lc: '#34302c', pc: '#26221e' }) },
  imp: { h: 1.1, parts: (() => { const p = hum({ skin: '#b0402c', shirt: '#9a3626', pants: '#8a2e20', boots: '#3a1a12', belt: '#3a1a12', horns: '#2a1a12', eyes: '#ffd23a', hair: '#9a3626', ears: '#b0402c' }, 'staff');
    p.push(['wingL', [new FB().b(-0.28, 0.05, 0, 0.5, 0.3, 0.02, '#5a1a14', 0, 0, 0.3), [-0.12, 1.2, -0.15]]], ['wingR', [new FB().b(0.28, 0.05, 0, 0.5, 0.3, 0.02, '#5a1a14', 0, 0, -0.3), [0.12, 1.2, -0.15]]], ['tail', [new FB().cy(0, 0, -0.25, 0.025, 0.5, '#9a3626', 4, 0.5, -Math.PI / 2 + 0.6).k(0, -0.15, -0.5, 0.06, 0.12, '#2a1a12', 3, Math.PI / 2), [0, 0.8, -0.12]]]); return p; })(), scale: 0.62 },
  goblin: { h: 1.2, parts: hum({ skin: '#6a9a3a', shirt: '#6a5434', pants: '#4a3c26', boots: '#2a2014', belt: '#2a2014', ears: '#6a9a3a', eyes: '#e83a2a', hair: '#3a2a14' }, 'club', 'shield'), scale: 0.68 },
  walker: { h: 1.75, parts: hum({ skin: '#8aa074', shirt: '#4e5248', pants: '#3a3a32', forearm: '#8aa074', boots: '#2a2a24', eyes: '#e8f07a', hair: '#2a2a22', zombie: 1 }), scale: 0.97 },
  skeleton: { h: 1.75, parts: hum({ bone: '#e0dccb', skin: '#e0dccb', sleeve: '#e0dccb', pants: '#e0dccb', boots: '#c8c4b2', glove: '#e0dccb', shield: '#6a4a2a' }, 'sword', 'shield'), scale: 0.97 },
  knight: { h: 2.0, parts: hum({ skin: '#8a8f98', shirt: '#6a727e', plate: '#8a929e', pants: '#5a626e', shin: '#7a828e', boots: '#3a3e46', sleeve: '#7a828e', glove: '#4a4e56', helm: '#8a929e', crest: '#2a3a8a', tabard: '#2a3a8a', cape: '#1e2a66', belt: '#2a2a2a', shield: '#2a3a8a' }, 'sword', 'shield'), scale: 1.1 },
  wraith: { h: 1.85, fly: 0.3, parts: (() => { const P = humanParts({ hood: '#2a2236', shirt: '#2a2236', sleeve: '#2a2236', glove: '#d8d0e0', face: '#08060c', eyes: '#7af0ff', robe: '#2a2236' }); P.head[0].b(-0.06, 0.2, 0.155, 0.05, 0.04, 0.02, '#7af0ff').b(0.06, 0.2, 0.155, 0.05, 0.04, 0.02, '#7af0ff');
    const robe = new FB().k(0, -0.42, 0, 0.42, 1.1, '#241e30', 7, Math.PI); weapon(P.armR[0], 'scythe', 0, -0.6, 0.02); return [['torso', P.torso], ['body', [robe, [0, 0.95, 0]]], ['head', P.head], ['zArmL', P.armL], ['zArmR', P.armR]]; })() },
  bat: { h: 0.5, fly: 0.95, parts: [['body', [new FB().s(0, 0, 0, 0.13, '#3a2a36', 1.1, 1.2).k(-0.06, 0.15, 0, 0.04, 0.12, '#3a2a36', 4).k(0.06, 0.15, 0, 0.04, 0.12, '#3a2a36', 4).b(-0.045, 0.04, 0.12, 0.04, 0.03, 0.02, '#ff3a3a').b(0.045, 0.04, 0.12, 0.04, 0.03, 0.02, '#ff3a3a'), [0, 0, 0]]],
    ['wingL', [new FB().b(-0.25, 0, 0, 0.42, 0.02, 0.26, '#4a2e46').b(-0.42, 0, -0.08, 0.16, 0.02, 0.2, '#3a2236', 0, 0.4), [-0.08, 0, 0]]], ['wingR', [new FB().b(0.25, 0, 0, 0.42, 0.02, 0.26, '#4a2e46').b(0.42, 0, -0.08, 0.16, 0.02, 0.2, '#3a2236', 0, -0.4), [0.08, 0, 0]]]], scale: 1.4 },
  toad: { h: 1.0, parts: [['body', [new FB().s(0, 0.45, 0, 0.5, '#5a7a32', 0.68, 1.0).s(0, 0.35, 0.12, 0.42, '#c8b878', 0.5, 0.9).s(-0.3, 0.42, -0.05, 0.12, '#4a6226').s(0.25, 0.6, -0.15, 0.1, '#4a6226').s(-0.2, 0.78, 0.26, 0.12, '#d8c84a').s(0.2, 0.78, 0.26, 0.12, '#d8c84a').b(-0.2, 0.8, 0.37, 0.05, 0.09, 0.02, '#111').b(0.2, 0.8, 0.37, 0.05, 0.09, 0.02, '#111').b(0, 0.42, 0.46, 0.5, 0.03, 0.04, '#3a4a1e'), [0, 0, 0]]],
    ['qBL', [new FB().s(0, -0.1, -0.05, 0.2, '#4a6a28', 0.7, 1.5).b(0, -0.25, 0.12, 0.18, 0.04, 0.22, '#4a6a28'), [-0.42, 0.3, -0.15]]], ['qBR', [new FB().s(0, -0.1, -0.05, 0.2, '#4a6a28', 0.7, 1.5).b(0, -0.25, 0.12, 0.18, 0.04, 0.22, '#4a6a28'), [0.42, 0.3, -0.15]]],
    ['qFL', [new FB().cy(0, -0.12, 0, 0.05, 0.25, '#4a6a28', 5).b(0, -0.25, 0.05, 0.12, 0.03, 0.14, '#4a6a28'), [-0.3, 0.27, 0.3]]], ['qFR', [new FB().cy(0, -0.12, 0, 0.05, 0.25, '#4a6a28', 5).b(0, -0.25, 0.05, 0.12, 0.03, 0.14, '#4a6a28'), [0.3, 0.27, 0.3]]]], scale: 1.1 },
  spider: { h: 0.6, parts: (() => { const P = [['body', [new FB().s(0, 0.42, -0.38, 0.36, '#5a1410', 0.8, 1.05).s(0, 0.5, -0.38, 0.2, '#8a2418', 0.6, 0.7).s(0, 0.36, 0.08, 0.2, '#2a0e0c', 0.8, 1.0).b(-0.06, 0.42, 0.26, 0.04, 0.04, 0.02, '#ff2a1a').b(0.06, 0.42, 0.26, 0.04, 0.04, 0.02, '#ff2a1a').k(-0.05, 0.3, 0.28, 0.025, 0.12, '#1a0806', 3, 1.9).k(0.05, 0.3, 0.28, 0.025, 0.12, '#1a0806', 3, 1.9), [0, 0, 0]]]];
    for (let i = 0; i < 8; i++) { const side = i < 4 ? -1 : 1, j = i % 4, a = (j - 1.5) * 0.55; const l = new FB(); const L1 = 0.42, L2 = 0.52;
      l.cy(side * 0.19, 0.1, 0, 0.032, 0.44, '#3a0e0a', 4, 0.9, 0, 0, -side * (Math.PI / 2 - 0.5)).cy(side * 0.465, -0.08, 0, 0.026, 0.6, '#7a2214', 4, 0.5, 0, 0, side * 0.3);
      const g = l.flat(); g.rotateY(-side * a); P.push(['l' + i, [{ flat: () => g }, [side * 0.12, 0.36, 0.06]]]); } return P; })(), scale: 1.25 },
};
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
  sellsword: { o: { skin: '#c89a70', shirt: '#5a6470', plate: '#9aa2ae', helm: '#8a929e', crest: '#b0302a', cape: '#2c4a9a', pants: '#4a4a50', shin: '#8a929e', sleeve: '#6a7280', glove: '#3a3028', belt: '#3a2a1a', boots: '#2a2a2e' }, w: 'cleaver', off: 'shield', shield: ['#2c4a9a', '#d8b040'] },
  huntress: { o: { skin: '#d8a880', shirt: '#4a6a3a', pants: '#5a4630', hood: '#3a5a2a', cape: '#3a5a2a', sleeve: '#6a5236', glove: '#4a3424', boots: '#3a2a1a', belt: '#3a2a1a' }, w: null, off: 'bow', quiver: 1 },
  adept: { o: { skin: '#c89a70', shirt: '#6a2a3a', robe: '#6a2a3a', pants: '#4a1e2a', hat: '#4a1a2a', sleeve: '#6a2a3a', beard: '#d8d0c0', hair: '#d8d0c0', belt: '#c8a040', boots: '#2a1a14' }, w: 'staff' },
  oath: { o: { skin: '#c89a70', shirt: '#d8d0b8', plate: '#e0c060', helm: '#e0c060', crest: '#f0f0f0', cape: '#b03a2a', pants: '#8a7a50', shin: '#e0c060', sleeve: '#c8b060', glove: '#8a6a30', boots: '#6a5020', tabard: '#f0ece0' }, w: 'mace', off: 'shield', shield: ['#f0ece0', '#b03a2a'] },
  storm: { o: { skin: '#c89a70', shirt: '#2a3a6a', robe: '#2a3a6a', pants: '#1a2040', hood: '#2a3a6a', sleeve: '#2a3a6a', glove: '#c8c8d8', belt: '#7ad0ff', boots: '#1a1a2a' }, w: 'rod' },
};
export function playerModel(id, mat) {
  const L = LOOK[id] || LOOK.sellsword, P = humanParts(L.o);
  if (L.quiver) P.torso[0].cy(0.1, 0.35, -0.17, 0.07, 0.42, '#5a3a1e', 6, 1, 0.35).b(0.12, 0.6, -0.24, 0.1, 0.1, 0.08, '#e8e0c8');
  const parts = [['legL', P.legL], ['legR', P.legR], ['torso', P.torso], ['head', P.head], ['armL', P.armL], ['armR', P.armR]].map(([key, [b, p]]) => ({ key, g: b.flat(), p }));
  const r = rigGroup(parts, mat), u = r.userData;
  u.hand = new THREE.Group(); u.hand.position.set(0, -0.6, 0.02); u.armR.add(u.hand); u.offhand = new THREE.Group(); u.offhand.position.set(0, -0.55, 0.04); u.armL.add(u.offhand);
  if (L.w) { const g = weapon(new FB(), L.w, 0, 0, 0).flat(); u.hand.add(new THREE.Mesh(g, mat)); }
  if (L.off === 'bow') u.offhand.add(new THREE.Mesh(weapon(new FB(), 'bow', 0, 0, 0, 0.15).flat(), mat));
  if (L.off === 'shield') { const [c1, c2] = L.shield; u.offhand.add(new THREE.Mesh(new FB().cy(-0.08, 0.1, 0, 0.24, 0.05, c1, 8, 1, 0, 0, Math.PI / 2).cy(-0.11, 0.1, 0, 0.08, 0.03, c2, 6, 1, 0, 0, Math.PI / 2).flat(), mat)); }
  u.human = 1; return r;
}
export function wardenRig(mat) {
  const P = humanParts({ skin: '#5a6068', shirt: '#3a3f48', plate: '#56606e', pants: '#2a2d33', shin: '#56606e', helm: '#4a5262', crest: '#a02a24', horns: '#c8c0a8', cape: '#5a1616', sleeve: '#4a5262', glove: '#2a2d33', boots: '#1e2024', tabard: '#5a1616', eyes: '#ff3a2a' });
  const parts = [['legL', P.legL], ['legR', P.legR], ['torso', P.torso], ['head', P.head], ['armL', P.armL], ['armR', P.armR]].map(([key, [b, p]]) => ({ key, g: b.flat(), p }));
  const r = rigGroup(parts, mat), u = r.userData; u.hand = new THREE.Group(); u.hand.position.set(0, -0.6, 0.02); u.armR.add(u.hand); u.offhand = new THREE.Group(); u.offhand.position.set(0, -0.55, 0.04); u.armL.add(u.offhand);
  u.hand.add(new THREE.Mesh(weapon(new FB(), 'flail', 0, 0, 0).flat(), mat)); u.offhand.add(new THREE.Mesh(new FB().cy(-0.08, 0.1, 0, 0.26, 0.05, '#5a1a1a', 8, 1, 0, 0, Math.PI / 2).cy(-0.11, 0.1, 0, 0.08, 0.03, '#9aa0a8', 6, 1, 0, 0, Math.PI / 2).flat(), mat));
  u.human = 1; r.scale.setScalar(2.3); return r;
}
export function drakeRig(mat) {
  const R = '#8a2a1a', D = '#5a1810', B = '#d88a3a', H = '#e8dcc0';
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
