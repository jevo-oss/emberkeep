import * as THREE from './three.module.min.js';
import { Builder, MAT, prism, rnd } from './models.js';
export const W = 112;
export const SPAWN = { x: 56, z: 66 };
const riverX = z => 15 + 2.2 * Math.sin(z / 8) + 1.2 * Math.sin(z / 19);
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.1;
export const REGIONS = [
  { name: 'Emberkeep Castle', x: 56, z: 23, r: 20 }, { name: 'Lantern Square', x: 56, z: 60, r: 10 }, { name: 'Saint Odra\'s Chapel', x: 94, z: 68, r: 14 },
  { name: 'Hollowfield Farm', x: 60, z: 97, r: 16 }, { name: 'Millbrook Crossing', x: 18, z: 60, r: 10 }, { name: 'Wardtowers', x: 76, z: 60, r: 8 },
];
export function buildWorld(scene) {
  const blocked = new Uint8Array(W * W);
  const B = (x, z) => { if (x >= 0 && z >= 0 && x < W && z < W) blocked[(z | 0) * W + (x | 0)] = 1; };
  const rect = (x0, z0, x1, z1) => { for (let z = Math.floor(z0); z < Math.ceil(z1); z++) for (let x = Math.floor(x0); x < Math.ceil(x1); x++) B(x, z); };
  const circ = (cx, cz, r) => { for (let z = Math.floor(cz - r); z <= cz + r; z++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (z + 0.5 - cz) ** 2 < r * r) B(x, z); };
  const free = (x, z) => x > 0 && z > 0 && x < W && z < W && !blocked[(z | 0) * W + (x | 0)];
  const mapObjs = []; // for minimap
  // ---------- Ground texture ----------
  const PX = 18, cv = document.createElement('canvas'); cv.width = cv.height = 2048; const S = 2048 / W; const g = cv.getContext('2d');
  for (let z = 0; z < W; z += 0.5) for (let x = 0; x < W; x += 0.5) { const n = fbm(x / 6, z / 6); const k = 0.82 + n * 0.32; g.fillStyle = `rgb(${86 * k | 0},${110 * k | 0},${44 * k | 0})`; g.fillRect(x * S, z * S, S / 2 + 1, S / 2 + 1); }
  for (let i = 0; i < 9000; i++) { const x = rnd() * W, z = rnd() * W; g.fillStyle = rnd() < 0.5 ? 'rgba(120,140,60,0.5)' : 'rgba(50,70,25,0.45)'; g.fillRect(x * S, z * S, 2, 5); }
  // mask helper: draw shape to offscreen, then pattern-fill
  const mask = document.createElement('canvas'); mask.width = mask.height = 2048; const mg = mask.getContext('2d');
  const paintMasked = (drawShape, fill) => { mg.clearRect(0, 0, 2048, 2048); mg.globalCompositeOperation = 'source-over'; drawShape(mg); mg.globalCompositeOperation = 'source-in'; fill(mg); mg.globalCompositeOperation = 'source-over'; g.drawImage(mask, 0, 0); };
  const cobCache = {}; const cobbleFill = (c, base = 64, sz = 0.6) => { const key = base + '_' + sz; if (!cobCache[key]) { const cc = document.createElement('canvas'); cc.width = cc.height = 2048; cobCache[key] = cc; cobbleRaw(cc.getContext('2d'), base, sz); } c.drawImage(cobCache[key], 0, 0); };
  const cobbleRaw = (c, base, sz) => { c.fillStyle = '#2e2b28'; c.fillRect(0, 0, 2048, 2048); for (let z = 0; z < W; z += sz) for (let x = (Math.floor(z / sz) % 2) * sz / 2; x < W; x += sz) { const v = base + (rnd() - 0.5) * 22; c.fillStyle = `rgb(${v + 4 | 0},${v + 2 | 0},${v | 0})`; c.beginPath(); c.roundRect(x * S + 1.2, z * S + 1.2, sz * S - 2.4, sz * S - 2.4, 3); c.fill(); } };
  const strokePath = (pts, w) => c => { c.beginPath(); c.lineWidth = w * S; c.lineCap = c.lineJoin = 'round'; c.moveTo(pts[0][0] * S, pts[0][1] * S); for (const p of pts) c.lineTo(p[0] * S, p[1] * S); c.strokeStyle = '#000'; c.stroke(); };
  // dirt edges under roads
  const roads = [[[56, 34], [56, 52]], [[56, 68], [56, 90], [60, 104]], [[64, 60], [86, 60], [92, 62]], [[48, 60], [26, 60], [6, 58]], [[56, 60], [40, 76], [34, 86]], [[64, 64], [78, 80], [84, 86]], [[86, 60], [96, 44], [100, 36]]];
  for (const r of roads) paintMasked(strokePath(r, 6.2), c => { c.fillStyle = '#5e5236'; c.fillRect(0, 0, 2048, 2048); });
  for (const r of roads) paintMasked(strokePath(r, 4.6), c => cobbleFill(c, 70));
  paintMasked(c => { c.beginPath(); c.arc(56 * S, 60 * S, 10 * S, 0, 7); c.fill(); }, c => cobbleFill(c, 74, 0.7));
  // castle courtyard checker + flagstones
  paintMasked(c => c.fillRect(38 * S, 14 * S, 36 * S, 19 * S), c => { for (let z = 14; z < 33; z += 1) for (let x = 38; x < 74; x += 1) { const v = 66 + (rnd() - 0.5) * 14; c.fillStyle = `rgb(${v | 0},${v - 2 | 0},${v - 6 | 0})`; c.fillRect(x * S + 1, z * S + 1, S - 2, S - 2); } });
  paintMasked(c => c.fillRect(48 * S, 25 * S, 16 * S, 7 * S), c => { for (let z = 25; z < 32; z++) for (let x = 48; x < 64; x++) { c.fillStyle = (x + z) % 2 ? '#c8c4b8' : '#2a2a2e'; c.fillRect(x * S, z * S, S, S); } });
  paintMasked(c => c.fillRect(54 * S, 24 * S, 4 * S, 10 * S), c => { c.fillStyle = '#2a3a7a'; c.fillRect(0, 0, 2048, 2048); for (let z = 25; z < 34; z += 2) { c.fillStyle = '#e0c060'; c.beginPath(); c.arc(56 * S, z * S, 0.5 * S, 0, 7); c.fill(); } });
  // farm fields
  paintMasked(c => c.fillRect(42 * S, 90 * S, 12 * S, 14 * S), c => { c.fillStyle = '#4e3a24'; c.fillRect(0, 0, 2048, 2048); for (let x = 42; x < 54; x += 1) { c.fillStyle = '#6a8a2a'; c.fillRect((x + 0.3) * S, 90 * S, 0.4 * S, 14 * S); } });
  paintMasked(c => c.fillRect(64 * S, 90 * S, 10 * S, 12 * S), c => { c.fillStyle = '#5a4428'; c.fillRect(0, 0, 2048, 2048); for (let x = 64; x < 74; x += 1) { c.fillStyle = '#c8a840'; c.fillRect((x + 0.25) * S, 90 * S, 0.5 * S, 12 * S); } });
  // graveyard darker grass
  paintMasked(c => c.fillRect(86 * S, 72 * S, 18 * S, 13 * S), c => { c.fillStyle = 'rgba(40,52,30,0.55)'; c.fillRect(0, 0, 2048, 2048); });
  // river bed + sand banks
  paintMasked(c => { c.beginPath(); for (let z = -1; z <= W + 1; z += 1) c.lineTo((riverX(z) + 3) * S, z * S); for (let z = W + 1; z >= -1; z -= 1) c.lineTo((riverX(z) - 3) * S, z * S); c.fill(); }, c => { c.fillStyle = '#8a7a52'; c.fillRect(0, 0, 2048, 2048); });
  paintMasked(c => { c.beginPath(); for (let z = -1; z <= W + 1; z += 1) c.lineTo((riverX(z) + 2) * S, z * S); for (let z = W + 1; z >= -1; z -= 1) c.lineTo((riverX(z) - 2) * S, z * S); c.fill(); }, c => { c.fillStyle = '#2a4a5a'; c.fillRect(0, 0, 2048, 2048); });
  // soft dark edges near forest border
  const grd = g.createRadialGradient(1024, 1024, 700, 1024, 1024, 1500); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(10,20,5,0.55)'); g.fillStyle = grd; g.fillRect(0, 0, 2048, 2048);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshLambertMaterial({ map: tex }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0, W / 2); ground.receiveShadow = true; scene.add(ground);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(W * 4, W * 4), new THREE.MeshLambertMaterial({ color: '#2c3a18' })); outer.rotation.x = -Math.PI / 2; outer.position.set(W / 2, -0.05, W / 2); scene.add(outer);
  // river water
  for (let z = 0; z < W; z++) { const cx = riverX(z + 0.5); for (let x = Math.floor(cx - 2); x <= cx + 2; x++) B(x, z); }
  const wg = new THREE.BufferGeometry(), wp = []; for (let z = -2; z < W + 2; z += 1) { const a = riverX(z), b = riverX(z + 1); wp.push(a - 2.2, 0.12, z, a + 2.2, 0.12, z, b - 2.2, 0.12, z + 1, a + 2.2, 0.12, z, b + 2.2, 0.12, z + 1, b - 2.2, 0.12, z + 1); }
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.computeVertexNormals();
  const wcv = document.createElement('canvas'); wcv.width = wcv.height = 128; const wc = wcv.getContext('2d'); wc.fillStyle = '#3a7a9a'; wc.fillRect(0, 0, 128, 128); for (let i = 0; i < 70; i++) { wc.strokeStyle = `rgba(200,235,255,${0.1 + rnd() * 0.25})`; wc.lineWidth = 1.5; wc.beginPath(); const x = rnd() * 128, y = rnd() * 128; wc.moveTo(x, y); wc.quadraticCurveTo(x + 6, y - 3, x + 12, y); wc.stroke(); }
  const wt = new THREE.CanvasTexture(wcv); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.colorSpace = THREE.SRGBColorSpace;
  const uv = []; for (let i = 0; i < wp.length; i += 3) uv.push(wp[i] / 4, wp[i + 2] / 4); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const water = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: wt, transparent: true, opacity: 0.88 })); water.receiveShadow = true; scene.add(water);
  // ---------- Static props (merged) ----------
  const st = new Builder();
  const STONE = '#77746c', STONE2 = '#5f5c56', WOOD = '#6a4a2a', WOOD2 = '#8a6236', SLATE = '#3d4a66', THATCH = '#a08a4a', PLASTER = '#d8ccb0';
  const wallSeg = (x0, z0, x1, z1, h = 3.4, t = 1.4) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    st.box((x0 + x1) / 2, h / 2, (z0 + z1) / 2, t, h, L, STONE, a);
    for (let i = 0.5; i < L; i += 1.4) { const px = x0 + dx * i / L, pz = z0 + dz * i / L; st.box(px, h + 0.3, pz, t + 0.1, 0.6, 0.7, STONE2, a); }
    for (let i = 0; i < L; i += 1) { const px = x0 + dx * i / L, pz = z0 + dz * i / L; circ(px, pz, t / 2 + 0.2); B(px, pz); } };
  const tower = (x, z, r, h, roof = SLATE) => { st.cyl(x, h / 2, z, r, h, STONE, 8); st.cyl(x, h + 0.25, z, r + 0.25, 0.5, STONE2, 8);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; st.box(x + Math.cos(a) * (r + 0.1), h + 0.8, z + Math.sin(a) * (r + 0.1), 0.6, 0.6, 0.5, STONE2, -a); }
    if (roof) st.cone(x, h + 2.2, z, r * 0.95, 3, roof, 8); st.box(x, 1.0, z + r - 0.02, 1.0, 2.0, 0.2, WOOD, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; st.box(x + Math.cos(a) * r, h * 0.6, z + Math.sin(a) * r, 0.25, 0.6, 0.1, '#1a1612', Math.PI / 2 - a); }
    circ(x, z, r + 0.3); mapObjs.push({ t: 'tower', x, z, r }); };
  const banner = (x, z, ry, h = 3) => { st.box(x, h - 0.9, z, 0.9, 1.8, 0.06, '#2c4a9a', ry).box(x, h - 0.9, z, 0.15, 1.6, 0.08, '#d8b040', ry).box(x, h - 0.05, z, 1.1, 0.1, 0.1, WOOD, ry).cone(x, h - 1.95, z, 0.45, 0.3, '#2c4a9a', 3, ry, Math.PI); };
  const house = (x, z, w, d, roof = THATCH, rot = 0) => { st.box(x, 1.2, z, w, 2.4, d, PLASTER); for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.box(x + sx * w / 2, 1.2, z + sz * d / 2, 0.25, 2.45, 0.25, WOOD);
    st.box(x, 2.35, z, w + 0.1, 0.2, d + 0.1, WOOD); prism(st, x, 2.4, z, w + 0.6, 1.8, d + 0.8, roof); st.box(x + w / 4, 3.6, z - d / 4, 0.5, 1.4, 0.5, STONE2);
    st.box(x, 0.85, z + d / 2 + 0.02, 0.9, 1.7, 0.08, WOOD2).box(x - w / 3, 1.5, z + d / 2 + 0.02, 0.6, 0.6, 0.06, '#e8d080').box(x + w / 3, 1.5, z + d / 2 + 0.02, 0.6, 0.6, 0.06, '#e8d080');
    rect(x - w / 2 - 0.3, z - d / 2 - 0.3, x + w / 2 + 0.3, z + d / 2 + 0.3); mapObjs.push({ t: 'house', x, z, w, d }); };
  const tree = []; const pine = [];
  const barrel = (x, z) => { st.cyl(x, 0.45, z, 0.32, 0.9, WOOD2, 8).cyl(x, 0.2, z, 0.34, 0.06, '#3a3a3a', 8).cyl(x, 0.7, z, 0.34, 0.06, '#3a3a3a', 8); B(x, z); };
  const crate = (x, z, s = 0.8) => { st.box(x, s / 2, z, s, s, s, '#9a7040', rnd()).box(x, s / 2, z, s + 0.02, 0.1, s + 0.02, WOOD); B(x, z); };
  const hedge = (x, z) => { st.ico(x, 0.5, z, 0.7, '#3e6a2a', 0.8); B(x, z); };
  const lamp = (x, z) => { st.box(x, 1.2, z, 0.14, 2.4, 0.14, '#2a2a2a').box(x, 2.5, z, 0.36, 0.4, 0.36, '#ffd27a').box(x, 2.75, z, 0.44, 0.1, 0.44, '#2a2a2a'); B(x, z); };
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i <= L; i += 1.5) { const px = x0 + (x1 - x0) * i / L, pz = z0 + (z1 - z0) * i / L; st.box(px, 0.5, pz, 0.14, 1, 0.14, WOOD); B(px, pz); }
    st.box((x0 + x1) / 2, 0.7, (z0 + z1) / 2, 0.08, 0.1, L, WOOD2, a).box((x0 + x1) / 2, 0.35, (z0 + z1) / 2, 0.08, 0.1, L, WOOD2, a); for (let i = 0; i <= L; i += 0.7) B(x0 + (x1 - x0) * i / L, z0 + (z1 - z0) * i / L); };
  // Castle walls (gate gap 52..60 on south)
  const cx0 = 36, cx1 = 76, cz0 = 12, cz1 = 34;
  wallSeg(cx0, cz0, cx1, cz0); wallSeg(cx0, cz0, cx0, cz1); wallSeg(cx1, cz0, cx1, cz1); wallSeg(cx0, cz1, 52, cz1); wallSeg(60, cz1, cx1, cz1);
  tower(cx0, cz0, 3, 6); tower(cx1, cz0, 3, 6); tower(cx0, cz1, 3, 6); tower(cx1, cz1, 3, 6); tower(51, cz1 + 0.3, 2, 5.2, '#2c4a9a'); tower(61, cz1 + 0.3, 2, 5.2, '#2c4a9a');
  st.box(56, 4.6, cz1, 8, 1.2, 1.4, STONE).box(56, 5.4, cz1, 8.4, 0.4, 1.6, STONE2); // gate arch
  for (let x = 39; x < 74; x += 5) if (x < 50 || x > 62) banner(x, cz1 + 0.75, 0, 3.2);
  // Keep (great hall) inside
  st.box(56, 3, 18, 20, 6, 7, STONE).box(56, 6.2, 18, 20.4, 0.4, 7.4, STONE2); prism(st, 56, 6.3, 18, 20, 2.6, 7.4, SLATE); st.box(56, 1.4, 21.55, 2.4, 2.8, 0.1, WOOD2);
  for (let x = 48; x <= 64; x += 4) st.box(x, 3.8, 21.55, 0.5, 1.3, 0.06, '#2a2a3a'); banner(52, 21.6, 0, 3.6); banner(60, 21.6, 0, 3.6);
  rect(45.5, 14.3, 66.5, 21.8); tower(45, 15, 2.2, 8.5); tower(67, 15, 2.2, 8.5); mapObjs.push({ t: 'house', x: 56, z: 18, w: 20, d: 7 });
  // courtyard stuff
  for (let x = 40; x < 50; x += 2) crate(x, 30.5); for (let x = 64; x < 72; x += 1.6) barrel(x, 30.4); st.box(41, 0.8, 24, 2.6, 1.6, 1.4, '#7a5030'); rect(39.6, 23.2, 42.4, 24.8); // weapon rack
  for (let i = 0; i < 3; i++) st.box(41 - 0.8 + i * 0.8, 1.9, 24, 0.06, 1.4, 0.06, '#c9ccd2');
  [[44, 28], [68, 26]].forEach(([x, z]) => { st.box(x, 0.8, z, 0.3, 1.6, 0.3, WOOD).ico(x, 1.7, z, 0.35, '#c8a860'); B(x, z); }); // training dummies
  // Plaza: fountain, stalls, lamps
  st.cyl(56, 0.35, 60, 2.8, 0.7, STONE, 10).cyl(56, 0.66, 60, 2.4, 0.05, '#4a8ab0', 10).cyl(56, 1.3, 60, 0.4, 1.6, STONE2, 8).cyl(56, 2.1, 60, 1.0, 0.25, STONE, 8).ico(56, 2.5, 60, 0.3, '#7ab8e0'); circ(56, 60, 3.0); mapObjs.push({ t: 'fount', x: 56, z: 60 });
  const stall = (x, z, col, ry) => { st.box(x, 0.5, z, 2.6, 1, 1.2, WOOD2, ry); for (const s of [-1, 1]) st.box(x + Math.cos(ry) * s * 1.2, 1.2, z - Math.sin(ry) * s * 1.2, 0.12, 2.4, 0.12, WOOD, ry);
    st.box(x, 2.4, z, 2.9, 0.1, 1.7, col, ry, 0.15); for (let i = 0; i < 4; i++) st.ico(x + Math.cos(ry) * (i - 1.5) * 0.55, 1.1, z - Math.sin(ry) * (i - 1.5) * 0.55, 0.17, ['#c83a2a', '#e8b030', '#6aa83a', '#d87a2a'][i]);
    rect(x - 1.4, z - 1, x + 1.4, z + 1); };
  stall(46, 53, '#b03a2a', 0); stall(66, 53, '#2c4a9a', 0); stall(45, 68, '#e0c060', 0); stall(67, 68, '#3a7a3a', 0);
  [[48, 50], [64, 50], [48, 70], [64, 70], [56, 48], [56, 72]].forEach(([x, z]) => lamp(x, z));
  // ward towers flanking east road (octagonal, hollow look)
  tower(76, 52, 4, 4.2, null); tower(76, 68, 4, 4.2, null); banner(76, 56.3, 0, 3.6); banner(76, 64.3 - 0.6, Math.PI, 3.6);
  // houses
  house(36, 70, 6, 5, THATCH); house(28, 82, 5, 5, '#7a3a2a'); house(42, 84, 6, 4, THATCH); house(70, 82, 6, 5, '#7a3a2a'); house(84, 76, 5, 4, SLATE); house(90, 42, 6, 5, THATCH); house(100, 50, 5, 6, '#7a3a2a'); house(28, 44, 6, 5, SLATE);
  // chapel + graveyard
  st.box(94, 2.2, 60, 8, 4.4, 12, '#cfc6b0'); prism(st, 94, 4.4, 60, 12.4, 3, 8.6, SLATE); st.box(94, 4, 66.6, 3, 8, 3, '#cfc6b0').cone(94, 10, 66.6, 2.2, 4, SLATE, 4, Math.PI / 4).box(94, 12.4, 66.6, 0.15, 1, 0.15, '#d8b040').box(94, 12.6, 66.6, 0.6, 0.15, 0.15, '#d8b040');
  st.box(94, 1.4, 68.15, 1.6, 2.8, 0.1, WOOD2); for (let z = 56; z < 65; z += 3) { st.box(89.95, 2.5, z, 0.06, 1.8, 0.8, '#4a6ab0').box(98.05, 2.5, z, 0.06, 1.8, 0.8, '#b04a4a'); }
  rect(89.6, 53.6, 98.4, 68.4); mapObjs.push({ t: 'house', x: 94, z: 61, w: 8, d: 15 });
  fence(86, 72, 104, 72); fence(86, 72, 86, 85); fence(104, 72, 104, 85); fence(86, 85, 92, 85); fence(96, 85, 104, 85);
  for (let z = 74.5; z < 84; z += 3) for (let x = 88.5; x < 103; x += 2.5) if (rnd() < 0.8) { const r = (rnd() - 0.5) * 0.4; st.box(x, 0.5, z, 0.7, 1.0, 0.18, '#8a8a84', r, 0, (rnd() - 0.5) * 0.2).box(x, 1.0, z, 0.5, 0.18, 0.2, '#8a8a84', r); B(x, z); }
  // farm
  fence(41, 89, 75, 89); fence(41, 89, 41, 105); fence(75, 89, 75, 105);
  [[58, 94], [60, 100], [56, 102]].forEach(([x, z]) => { st.cyl(x, 0.6, z, 1.1, 1.2, '#d0b050', 8).cone(x, 1.5, z, 1.1, 0.7, '#c8a848', 8); circ(x, z, 1.2); });
  st.cyl(84, 3, 98, 2, 6, '#cfc6b0', 8, 0, 0, 0, 0.7).cone(84, 7, 98, 1.8, 2, '#7a3a2a', 8); circ(84, 98, 2.2); mapObjs.push({ t: 'tower', x: 84, z: 98, r: 2 });
  const mill = new Builder(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; mill.box(Math.sin(a) * 2.2, Math.cos(a) * 2.2, 0, 0.6, 4.2, 0.06, '#e8dcc0', 0, 0, -a).box(Math.sin(a) * 2.2, Math.cos(a) * 2.2, 0.04, 0.12, 4.4, 0.12, WOOD, 0, 0, -a); }
  const sails = mill.mesh(); sails.position.set(84, 5.6, 100.2); scene.add(sails);
  for (let i = 0; i < 6; i++) crate(76 + rnd() * 3, 92 + i * 1.2);
  // bridge
  const bz = 60, bx0 = riverX(bz) - 3.5, bx1 = riverX(bz) + 3.5; for (let x = bx0; x < bx1; x += 0.5) st.box(x, 0.3, bz, 0.45, 0.14, 4.2, WOOD2, 0, 0, (rnd() - 0.5) * 0.05);
  for (const s of [-1, 1]) { st.box((bx0 + bx1) / 2, 0.9, bz + s * 2.1, bx1 - bx0, 0.12, 0.12, WOOD); for (let x = bx0; x <= bx1; x += 1.75) st.box(x, 0.6, bz + s * 2.1, 0.16, 1, 0.16, WOOD); }
  for (let z = bz - 2; z <= bz + 2; z++) for (let x = Math.floor(bx0); x <= bx1; x++) blocked[z * W + x] = 0;
  // hedges along main road + scattered props
  for (let z = 40; z < 50; z += 2.2) { hedge(51.5, z); hedge(60.5, z); }
  for (let x = 80; x < 88; x += 2.2) { hedge(x, 56.5); hedge(x, 63.5); }
  barrel(40, 66); barrel(40.8, 66.9); crate(31, 78); crate(73, 78.8); barrel(87, 72.8); crate(88, 46); barrel(25, 42);
  // trees: scattered + dense forest border
  for (let i = 0; i < 900; i++) { const x = rnd() * W, z = rnd() * W; const e = Math.min(x, z, W - x, W - z);
    const inForest = e < 6 + vnoise(x / 5, z / 5) * 3; const cxr = riverX(z); if (Math.abs(x - cxr) < 3.5 && !inForest) continue;
    if (!inForest) { if (rnd() > 0.22) continue; if (!free(x, z) || !free(x + 1, z) || !free(x - 1, z) || !free(x, z + 1) || !free(x, z - 1)) continue;
      if (Math.hypot(x - 56, z - 60) < 13 || (x > 34 && x < 78 && z > 10 && z < 36) || (x > 40 && x < 76 && z > 88 && z < 106) || (x > 85 && x < 105 && z > 52 && z < 86)) continue;
      let onRoad = false; for (const r of roads) for (let k = 0; k < r.length - 1; k++) { const [ax, az] = r[k], [bx, bz2] = r[k + 1]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz2 - az)) / ((bx - ax) ** 2 + (bz2 - az) ** 2))); if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz2 - az)) < 4) onRoad = true; } if (onRoad) continue; }
    (rnd() < 0.5 ? pine : tree).push([x, z, 0.8 + rnd() * 0.5, rnd() * 6]); circ(x, z, 0.7); }
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const e = Math.min(x, z, W - 1 - x, W - 1 - z); if (e < 4) blocked[z * W + x] = 1; }
  // flowers & tufts (tiny)
  for (let i = 0; i < 700; i++) { const x = 6 + rnd() * (W - 12), z = 6 + rnd() * (W - 12); if (!free(x, z) || Math.hypot(x - 56, z - 60) < 11) continue; const c = ['#e8e0f0', '#e8c040', '#c84a8a', '#6a8ae0'][(rnd() * 4) | 0]; if (rnd() < 0.5) st.box(x, 0.08, z, 0.12, 0.16, 0.12, c, rnd()); else st.cone(x, 0.15, z, 0.12, 0.3, '#5a7a2a', 3, rnd()); }
  for (let i = 0; i < 40; i++) { const x = 6 + rnd() * (W - 12), z = 6 + rnd() * (W - 12); if (!free(x, z)) continue; st.dodo(x, 0.15, z, 0.3 + rnd() * 0.3, '#7a7870', 0.6, rnd()); }
  const statics = st.mesh(); scene.add(statics);
  // instanced trees
  const tb = new Builder().cyl(0, 0.7, 0, 0.18, 1.4, '#5a3e24', 6, 0, 0, 0, 0.7).ico(0, 1.9, 0, 1.0, '#4a7a2e', 0.85).ico(0.4, 2.4, 0.2, 0.7, '#5a8a36', 0.85).ico(-0.4, 2.3, -0.2, 0.65, '#3e6a28', 0.9);
  const pb = new Builder().cyl(0, 0.5, 0, 0.16, 1, '#4a3420', 5).cone(0, 1.6, 0, 1.1, 1.6, '#2e5a2a', 7).cone(0, 2.5, 0, 0.85, 1.4, '#356a30', 7).cone(0, 3.3, 0, 0.55, 1.2, '#3e7836', 7);
  const mk = (bld, list) => { const im = new THREE.InstancedMesh(bld.geo(), MAT, list.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach(([x, z, s, r], i) => { m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(s, s * (0.9 + rnd() * 0.25), s)); im.setMatrixAt(i, m); const k = 0.85 + rnd() * 0.3; im.setColorAt(i, c.setRGB(k, k, k * 0.95)); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im); };
  mk(tb, tree); mk(pb, pine);
  // minimap bake
  const mm = document.createElement('canvas'); mm.width = mm.height = 448; const mc = mm.getContext('2d'); mc.drawImage(cv, 0, 0, 448, 448); const k = 448 / W;
  mc.fillStyle = 'rgba(20,40,10,0.6)'; for (const t of tree.concat(pine)) { mc.beginPath(); mc.arc(t[0] * k, t[1] * k, 1.8, 0, 7); mc.fill(); }
  mc.fillStyle = '#9a968c'; mc.strokeStyle = '#3a3830'; mc.lineWidth = 1;
  for (const o of mapObjs) { if (o.t === 'house') { mc.fillRect((o.x - o.w / 2) * k, (o.z - o.d / 2) * k, o.w * k, o.d * k); mc.strokeRect((o.x - o.w / 2) * k, (o.z - o.d / 2) * k, o.w * k, o.d * k); } else { mc.beginPath(); mc.arc(o.x * k, o.z * k, (o.r || 2.5) * k, 0, 7); mc.fill(); mc.stroke(); } }
  mc.fillStyle = '#8a8680'; for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) if (blocked[z * W + x] && x > 30 && x < 80 && z > 8 && z < 38 && !(x > 44 && x < 68 && z > 13 && z < 23)) mc.fillRect(x * k, z * k, k, k);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) if (Math.min(x, z, W - 1 - x, W - 1 - z) < 4) { mc.fillStyle = 'rgba(12,24,8,0.85)'; mc.fillRect(x * k, z * k, k, k); }
  return { blocked, free, water, wt, sails, minimap: mm };
}
