// Themed arenas for the Act I maps beyond Emberkeep. Same 112x112 grid + interface as world.js (blocked, free, minimap, tick).
import * as THREE from './three.module.min.js';
import { Builder, MAT, MATI, rnd } from './models.js';
import { A, fit, size } from './assets.js';
import { grassDetail, stoneDetail } from './textures.js';
import { W } from './world.js';
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v; }
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.03, z * 2.03) * 0.3 + vnoise(x * 4.1, z * 4.1) * 0.15;
const hex = h => { const c = new THREE.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; };
export const THEMES = {
  crypt: { a: '#6c705a', b: '#84846a', c: '#50523f', grass: 0.55, bg: '#0c0e08', tree: 'yew', treeTint: [0.55, 0.55, 0.5], tuft: '#6a7848', hemi: 1.7, sun: '#e8e0ff' },
  wilds: { a: '#6e5640', b: '#84684c', c: '#4a3828', grass: 0.25, bg: '#0e0806', tree: 'yew', treeTint: [0.55, 0.45, 0.38], tuft: '#7a6a3a', hemi: 1.7, sun: '#ffd8b8' },
  desert: { a: '#c8a468', b: '#dcbc80', c: '#a8844c', grass: 0.0, bg: '#3a2a14', tree: null, tuft: '#8a8a40', hemi: 1.6, sun: '#fff0c8' },
  frost: { a: '#d8e2ea', b: '#eef4f8', c: '#a8b8c8', grass: 0.0, bg: '#1a2430', tree: 'yew', treeTint: [0.75, 0.9, 0.85], tuft: '#c8d8e0', hemi: 1.55, sun: '#e8f0ff' },
  jungle: { a: '#4c7a22', b: '#609228', c: '#355a16', grass: 1.0, bg: '#081004', tree: 'oak', treeTint: [0.6, 1.0, 0.55], tuft: '#3a6a18', hemi: 1.7, sun: '#fff4d0' },
};
export function buildArena(scene, theme) {
  const T = THEMES[theme]; const R = rnd; const blocked = new Uint8Array(W * W); const C = 56;
  const B = (x, z) => { if (x >= 0 && z >= 0 && x < W && z < W) blocked[(z | 0) * W + (x | 0)] = 1; };
  const circ = (cx, cz, r) => { for (let z = Math.floor(cz - r); z <= cz + r; z++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (z + 0.5 - cz) ** 2 < r * r) B(x, z); };
  const free = (x, z) => x > 0 && z > 0 && x < W && z < W && !blocked[(z | 0) * W + (x | 0)];
  const nearC = (x, z, r) => Math.hypot(x - C, z - C) < r;
  // ---------- ground colour map ----------
  const N = 1024, S = N / W, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  const GN = 256, gc = document.createElement('canvas'); gc.width = gc.height = GN; const gx = gc.getContext('2d'); const img = gx.createImageData(GN, GN), d = img.data; const ca = hex(T.a), cb = hex(T.b), cc = hex(T.c);
  for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) { const wx = x / GN * W, wz = y / GN * W; const n = fbm(wx / 8, wz / 8), m = fbm(wx / 3 + 9, wz / 3 + 4); const k = Math.min(1, Math.max(0, (n - 0.35) * 2.2)), k2 = Math.max(0, (m - 0.62) * 2.5);
    const i = (y * GN + x) * 4; for (let ch = 0; ch < 3; ch++) d[i + ch] = (ca[ch] * (1 - k) + cb[ch] * k) * (1 - k2) + cc[ch] * k2; d[i + 3] = 255; }
  gx.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(gc, 0, 0, N, N);
  const P = v => v * S;
  const disc = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(P(x), P(z), P(r), 0, 7); g.fill(); };
  const soft = (x, z, r, col0, col1) => { const gr = g.createRadialGradient(P(x), P(z), 0, P(x), P(z), P(r)); gr.addColorStop(0, col0); gr.addColorStop(1, col1); g.fillStyle = gr; g.fillRect(P(x - r), P(z - r), P(2 * r), P(2 * r)); };
  const path = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = P(w); g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(P(x), P(z)) : g.moveTo(P(x), P(z))); g.stroke(); };
  const PL = {}; const put = (n, x, z, h, ry = R() * 6.3, tint = [1, 1, 1], y = 0) => { if (!A[n]) return; (PL[n] || (PL[n] = [])).push([x, z, h, ry, tint, y]); };
  const st = new Builder(); const glow = []; const mm = []; const regions = [];
  const lavaPools = [], waterPools = [];
  // ---------- theme layouts ----------
  if (theme === 'crypt') {
    regions.push({ name: 'The Cairn Ring', x: C, z: C, r: 12 });
    path([[C, 6], [C, 106]], 3.5, 'rgba(70,66,56,0.8)'); path([[6, C], [106, C]], 3.5, 'rgba(70,66,56,0.8)');
    disc(C, C, 9, 'rgba(74,70,60,0.95)');
    const names = ['Torvald', 'Kessa', 'Gaunt', 'Ashrim', 'Vellan', 'Durgoth'];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5, x = C + Math.cos(a) * 31, z = C + Math.sin(a) * 31; soft(x, z, 9, 'rgba(30,26,18,0.7)', 'rgba(30,26,18,0)');
      st.sph(x, -0.6, z, 4.6, '#4a5032', 0.55).sph(x + 1, -0.2, z - 0.6, 3.2, '#566038', 0.5); st.box(x - Math.cos(a) * 3.8, 0.9, z - Math.sin(a) * 3.8, 2.2, 1.8, 1.2, '#6a6a62', -a + Math.PI / 2).box(x - Math.cos(a) * 3.9, 0.7, z - Math.sin(a) * 3.9, 1.2, 1.4, 1.3, '#141410', -a + Math.PI / 2);
      circ(x, z, 4.2); regions.push({ name: names[i] + "'s Mound", x, z, r: 7 }); mm.push({ t: 'disc', x, z, r: 4, c: '#3a4028' }); }
    put('casket_gold', C, C, 1.3, 0.3, [1, 1, 1]); st.box(C, 0.25, C, 2.6, 0.5, 1.8, '#5a5a54'); circ(C, C, 1.6);
    for (let i = 0; i < 90; i++) { const x = 8 + R() * 96, z = 8 + R() * 96; if (nearC(x, z, 12) || !free(x, z)) continue; put(R() < 0.5 ? 'grave' : 'grave2', x, z, 1.0 + R() * 0.3, R() * 0.6 - 0.3, [0.8, 0.8, 0.78]); B(x, z); }
    for (let i = 0; i < 26; i++) { const x = 8 + R() * 96, z = 8 + R() * 96; if (nearC(x, z, 14) || !free(x, z)) continue; put('lamp', x, z, 2.2, 0, [0.7, 0.7, 0.7]); glow.push([x, 2.0, z, '#9aff7a']); B(x, z); }
  } else if (theme === 'wilds') {
    regions.push({ name: 'Ditch Crossing', x: C, z: C, r: 10 }, { name: 'The Lava Fields', x: 84, z: 26, r: 18 }, { name: 'Graveyard of Ash', x: 26, z: 84, r: 14 }, { name: 'Ruined Chapel', x: 28, z: 28, r: 12 });
    path([[6, 62], [40, 58], [C, C], [80, 52], [106, 50]], 3.2, 'rgba(30,24,16,0.8)');
    for (const [x, z, r] of [[84, 22, 5], [94, 34, 3.5], [74, 30, 3], [90, 14, 3.2], [70, 18, 2.5], [100, 24, 2.6]]) { soft(x, z, r + 3, 'rgba(60,20,4,0.8)', 'rgba(60,20,4,0)'); lavaPools.push([x, z, r]); circ(x, z, r - 0.3); }
    for (let i = 0; i < 14; i++) { const x = 18 + R() * 20, z = 18 + R() * 20; st.box(x, 0.8, z, 0.7 + R() * 2.5, 0.6 + R() * 1.6, 0.6, '#5a524a', R() * 3); B(x, z); }
    for (let i = 0; i < 60; i++) { const x = 16 + R() * 22, z = 74 + R() * 22; if (!free(x, z)) continue; put(R() < 0.5 ? 'grave' : 'gravemk', x, z, 1.0, R() * 0.6, [0.6, 0.55, 0.5]); B(x, z); }
  } else if (theme === 'desert') {
    regions.push({ name: 'The Oasis', x: C, z: C, r: 10 }, { name: 'Tomb of the Sun', x: 84, z: 28, r: 16 }, { name: 'Hive Mound', x: 26, z: 86, r: 14 }, { name: 'Raider Camp', x: 24, z: 28, r: 12 });
    waterPools.push([C + 6, C - 5, 4]); circ(C + 6, C - 5, 3.6); soft(C + 6, C - 5, 8, 'rgba(110,140,60,0.55)', 'rgba(110,140,60,0)');
    for (let i = 0; i < 8; i++) { const a = R() * 6.3, x = C + 6 + Math.cos(a) * 5.5, z = C - 5 + Math.sin(a) * 5.5; st.cyl(x, 1.6, z, 0.18, 3.2, '#7a5a34', 6, 0, 0, (R() - 0.5) * 0.3); for (let k = 0; k < 5; k++) st.cone(x + Math.cos(k * 1.26) * 0.9, 3.2, z + Math.sin(k * 1.26) * 0.9, 0.35, 1.8, '#4a7a24', 4, k * 1.26, 0, 1.3); B(x, z); }
    for (const [x, z, s] of [[84, 26, 9], [98, 40, 5], [70, 14, 4.5]]) { st.cone(x, s * 0.75, z, s, s * 1.5, '#d8b070', 4, Math.PI / 4); circ(x, z, s * 0.72); mm.push({ t: 'disc', x, z, r: s * 0.7, c: '#b08a50' }); }
    for (let i = 0; i < 12; i++) { const x = 72 + R() * 26, z = 36 + R() * 14; st.cyl(x, 1.4, z, 0.45, 2.8 * (0.5 + R() * 0.6), '#c8a060', 8); B(x, z); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.3, x = 26 + Math.cos(a) * 7, z = 86 + Math.sin(a) * 7; st.sph(x, 0, z, 2.2 + R(), '#a8844c', 0.8); circ(x, z, 1.8); }
    for (let i = 0; i < 5; i++) { const x = 18 + R() * 14, z = 22 + R() * 14; st.cone(x, 1.1, z, 1.6, 2.2, '#c8b090', 5); B(x, z); }
    for (let i = 0; i < 70; i++) { const x = 8 + R() * 96, z = 8 + R() * 96; if (nearC(x, z, 8) || !free(x, z)) continue; const h = 0.8 + R() * 1.4; st.cyl(x, h / 2, z, 0.22, h, '#5a8a34', 7).cyl(x + 0.3, h * 0.6, z, 0.12, h * 0.4, '#5a8a34', 6, 0, 0, 0.8); B(x, z); }
  } else if (theme === 'frost') {
    regions.push({ name: 'Frozen Mere', x: 74, z: 70, r: 14 }, { name: 'Longhall', x: 30, z: 30, r: 12 }, { name: 'Ungard Shore', x: 26, z: 88, r: 14 });
    disc(74, 70, 13, 'rgba(160,200,230,0.9)'); disc(74, 70, 11, 'rgba(180,215,240,0.95)'); for (let i = 0; i < 30; i++) { const a = R() * 6.3, r = R() * 10; path([[74 + Math.cos(a) * r, 70 + Math.sin(a) * r], [74 + Math.cos(a + 0.3) * (r + 2), 70 + Math.sin(a + 0.3) * (r + 2)]], 0.08, 'rgba(255,255,255,0.7)'); }
    for (const [x, z, w, dd] of [[28, 28, 10, 5], [40, 24, 6, 4], [22, 40, 6, 4]]) { st.box(x, 1.2, z, w, 2.4, dd, '#6a4a2e').add(new THREE.CylinderGeometry(0, 1, 1, 4, 1).rotateY(Math.PI / 4), '#4a3220', x, 3.3, z, w * 0.75, 1.8, dd * 0.75).box(x, 3.0, z, w * 1.05, 0.12, dd * 1.05, '#e8f0f8');
      for (let zz = z - dd / 2; zz < z + dd / 2; zz++) for (let xx = x - w / 2; xx < x + w / 2; xx++) B(xx, zz); mm.push({ t: 'rect', x0: x - w / 2, z0: z - dd / 2, x1: x + w / 2, z1: z + dd / 2 }); }
    for (let i = 0; i < 40; i++) { const x = 8 + R() * 96, z = 8 + R() * 96; if (!free(x, z) || Math.hypot(x - 74, z - 70) < 14 || nearC(x, z, 6)) continue; const s = 0.8 + R() * 1.6; put(R() < 0.5 ? 'rock' : 'rockL', x, z, s, R() * 6, [0.75, 0.88, 1.05]); circ(x, z, s * 0.5); }
  } else if (theme === 'jungle') {
    regions.push({ name: 'Mount Cinder', x: 82, z: 26, r: 18 }, { name: 'Tribal Village', x: 28, z: 80, r: 12 }, { name: 'Shipwreck Cove', x: 22, z: 24, r: 10 });
    soft(82, 26, 22, 'rgba(30,20,14,0.9)', 'rgba(30,20,14,0)'); st.add(new THREE.CylinderGeometry(4, 15, 12, 18, 1, true), '#3a2a22', 82, 6, 26).add(new THREE.CylinderGeometry(4, 4, 0.3, 18), '#ff5a1a', 82, 11.6, 26); circ(82, 26, 14.5); glow.push([82, 12, 26, '#ff6a1a', 9]); mm.push({ t: 'disc', x: 82, z: 26, r: 14, c: '#3a2a22' });
    path([[82, 38], [76, 50], [80, 62], [74, 76]], 2.2, 'rgba(60,20,6,0.8)'); lavaPools.push([76, 50, 2.2], [80, 62, 2.4], [74, 76, 2]); for (const [x, z, r] of [[76, 50, 2.2], [80, 62, 2.4], [74, 76, 2]]) circ(x, z, r - 0.2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.3, x = 28 + Math.cos(a) * 8, z = 80 + Math.sin(a) * 8; st.cyl(x, 0.9, z, 1.6, 1.8, '#8a6a3a', 10).cone(x, 2.6, z, 2.2, 1.8, '#c8a050', 10); circ(x, z, 1.7); }
    st.box(22, 0.8, 24, 3, 1.6, 9, '#5a3a20', 0.5).cyl(22, 4, 24, 0.2, 7, '#4a3018', 6); circ(22, 24, 3);
  }
  // ---------- trees and border ----------
  const trees = [];
  const addTree = (x, z, s) => { if (!free(x, z)) return; trees.push([x, z, s]); circ(x, z, 0.55 * s); };
  for (let i = 0; i < 520; i++) { const x = 1 + R() * (W - 2), z = 1 + R() * (W - 2); const e = Math.min(x, z, W - x, W - z); if (e > 5.5) continue; addTree(x, z, 0.9 + R() * 0.7); }
  const nTrees = { crypt: 50, wilds: 30, desert: 0, frost: 70, jungle: 200 }[theme];
  for (let i = 0; i < nTrees * 3 && trees.length < nTrees + 400; i++) { const x = 8 + R() * 96, z = 8 + R() * 96; if (nearC(x, z, 9)) continue; addTree(x, z, 0.8 + R() * 0.6); }
  for (const [x, z, s] of trees) { if (T.tree) put(T.tree, x, z, (T.tree === 'oak' ? 4.6 : 4.4) * s, R() * 6.3, T.treeTint.map(v => v * (0.85 + R() * 0.3)));
    else { put(R() < 0.6 ? 'rockL' : 'rock', x, z, 1.4 * s + 0.6, R() * 6, [1.05, 0.88, 0.62]); } }
  for (let i = 0; i < 70; i++) { const x = 8 + R() * 96, z = 8 + R() * 96; if (!free(x, z) || nearC(x, z, 7)) continue; const s = 0.5 + R() * 0.9; put('rock', x, z, s, R() * 6, theme === 'frost' ? [0.8, 0.9, 1.05] : theme === 'desert' ? [1.05, 0.9, 0.65] : [0.8, 0.78, 0.72]); if (s > 0.9) circ(x, z, s * 0.45); }
  if (A.bush && theme !== 'desert') for (let i = 0; i < (theme === 'jungle' ? 160 : 40); i++) { const x = 6 + R() * 100, z = 6 + R() * 100; if (!free(x, z) || nearC(x, z, 6)) continue; put('bush', x, z, 0.9 + R() * 0.8, R() * 6, theme === 'frost' ? [0.7, 0.85, 0.8] : theme === 'wilds' ? [0.55, 0.45, 0.35] : [0.8, 1, 0.7]); }
  if (A.bone && (theme === 'crypt' || theme === 'wilds' || theme === 'desert')) for (let i = 0; i < 90; i++) { const x = 6 + R() * 100, z = 6 + R() * 100; if (!free(x, z)) continue; put(['bone', 'bone2', 'skull', 'ribcage'][(R() * 4) | 0], x, z, 0.3 + R() * 0.3, R() * 6, [0.95, 0.92, 0.85]); }
  // ---------- build meshes ----------
  const root = new THREE.Group(); scene.add(root);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
  for (const n in PL) { const geo = fit(n, 1); if (!geo) continue; const L = PL[n]; const im = new THREE.InstancedMesh(geo, MATI, L.length);
    L.forEach(([x, z, h, ry, t, y], i) => { m4.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, ry), new THREE.Vector3(h, h, h)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setRGB(t[0], t[1], t[2])); }); im.computeBoundingSphere(); root.add(im); }
  if (st.p.length) root.add(st.mesh(MAT));
  // tufts (merged)
  if (T.grass > 0 || theme === 'frost' || theme === 'desert') { const tb = new Builder(); const tc = T.tuft; for (let i = 0; i < 900; i++) { const x = 4 + R() * 104, z = 4 + R() * 104; if (!free(x, z)) continue; const s = 0.7 + R() * 0.9;
      for (let k = 0; k < 4; k++) { const a = k * 1.6 + R(); tb.cone(x + Math.cos(a) * 0.08 * s, 0.15 * s, z + Math.sin(a) * 0.08 * s, 0.05 * s, (0.32 + (k % 2) * 0.12) * s, tc, 3, a, Math.cos(a) * 0.35, Math.sin(a) * 0.35); } } root.add(tb.mesh(MAT)); }
  // lava / water
  const lt = { value: 0 };
  const lavaMat = new THREE.ShaderMaterial({ uniforms: { t: lt }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz + (modelMatrix * vec4(0.,0.,0.,1.)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float t; varying vec2 vP; void main(){ float a = sin(vP.x*1.7 + t*1.3) * sin(vP.y*1.9 - t) * 0.5 + 0.5; float b = sin((vP.x+vP.y)*3.1 + t*2.0)*0.5+0.5; vec3 c = mix(vec3(0.55,0.08,0.0), vec3(1.0,0.55,0.08), a*0.7 + b*0.3); gl_FragColor = vec4(c,1.0); }' });
  for (const [x, z, r] of lavaPools) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), lavaMat); m.position.set(x, 0.04, z); root.add(m); glow.push([x, 0.5, z, '#ff6a1a', r * 1.6]); mm.push({ t: 'disc', x, z, r, c: '#ff5a1a' }); }
  const waterMat = new THREE.MeshLambertMaterial({ color: '#3a6a8a', emissive: '#0a1a2a' });
  for (const [x, z, r] of waterPools) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), waterMat); m.position.set(x, 0.04, z); root.add(m); mm.push({ t: 'disc', x, z, r, c: '#3a6a9a' }); }
  if (glow.length) { const gt = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    for (const [x, y, z, c, s = 1.6] of glow) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); root.add(sp); } }
  // ground (colour map x detail)
  for (const [x, z, s] of trees) soft(x + 0.4, z + 0.6, 2.2 * s, 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0)');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const tG = grassDetail(), tS = stoneDetail(); const gmat = new THREE.MeshLambertMaterial({ map: tex });
  gmat.onBeforeCompile = sh => { sh.uniforms.tG = { value: tG }; sh.uniforms.tS = { value: tS };
    sh.fragmentShader = 'uniform sampler2D tG; uniform sampler2D tS;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 mc = texture2D(map, vMapUv); vec2 du = vMapUv * ${(W / 3.5).toFixed(1)};
      vec3 gd = (texture2D(tG, du).rgb + texture2D(tG, du * 0.37 + 0.31).rgb) * 0.5; vec3 sd = (texture2D(tS, du * 1.25).rgb + texture2D(tS, du * 0.41 + 0.6).rgb) * 0.5;
      diffuseColor.rgb *= mc.rgb * mix(mix(vec3(1.0), sd, ${theme === 'frost' ? '0.35' : '0.8'}), gd, ${T.grass.toFixed(2)}) * ${theme === 'frost' ? '1.25' : '1.7'};`); };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, W), gmat); ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0, W / 2); root.add(ground);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(W * 5, W * 5), new THREE.MeshBasicMaterial({ color: T.bg })); outer.rotation.x = -Math.PI / 2; outer.position.set(W / 2, -0.05, W / 2); root.add(outer);
  // minimap
  const M = 448, k = M / W, mc0 = document.createElement('canvas'); mc0.width = mc0.height = M; const mc = mc0.getContext('2d'); mc.drawImage(cv, 0, 0, M, M);
  mc.fillStyle = theme === 'desert' ? 'rgba(120,90,50,0.8)' : 'rgba(20,40,10,0.85)'; for (const t of trees) { mc.beginPath(); mc.arc(t[0] * k, t[1] * k, 2.2, 0, 7); mc.fill(); }
  for (const o of mm) { if (o.t === 'rect') { mc.fillStyle = '#7a5a3a'; mc.fillRect(o.x0 * k, o.z0 * k, (o.x1 - o.x0) * k, (o.z1 - o.z0) * k); } else { mc.fillStyle = o.c; mc.beginPath(); mc.arc(o.x * k, o.z * k, o.r * k, 0, 7); mc.fill(); } }
  return { root, blocked, free, minimap: mc0, regions, spawn: { x: C, z: C + (theme === 'crypt' ? 12 : 0) }, theme: T, tick: dt => { lt.value += dt; } };
}
