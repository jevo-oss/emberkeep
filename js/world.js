import * as THREE from './three.module.min.js';
import { Builder, MAT, MATI, prism, rnd } from './models.js';
import { A, fit, size } from './assets.js';
import { grassDetail, stoneDetail, stoneBricks, woodPlanks } from './textures.js';
export const W = 112;
export const SPAWN = { x: 56, z: 64 };
const riverX = z => 10.5 + 2 * Math.sin(z / 9) + 1 * Math.sin(z / 21);
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.03, z * 2.03) * 0.3 + vnoise(x * 4.1, z * 4.1) * 0.15;
export const REGIONS = [
  { name: 'Emberkeep Castle', x: 33, z: 64, r: 14 }, { name: 'Lantern Fountain', x: 56, z: 40, r: 8 }, { name: 'The Wardtowers', x: 74, z: 64, r: 18 },
  { name: "Saint Odra's Chapel", x: 92, z: 32, r: 14 }, { name: 'Hollowfield Farm', x: 90, z: 98, r: 14 }, { name: 'Millbrook Crossing', x: 12, z: 30, r: 7 }, { name: 'Weaver\'s Row', x: 38, z: 100, r: 12 },
];
function brickTexture() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#4a4846'; g.fillRect(0, 0, 128, 128);
  const rows = 8, bh = 128 / rows; for (let r = 0; r < rows; r++) { const bw = 32, off = (r % 2) * 16; for (let x = -off; x < 128; x += bw) { const v = 118 + (Math.random() - 0.5) * 34; g.fillStyle = `rgb(${v},${v - 1},${v - 4})`; g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, 2); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 1.5, r * bh + bh - 4, bw - 3, 2.5); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function buildWorld(scene) {
  const blocked = new Uint8Array(W * W);
  const B = (x, z) => { if (x >= 0 && z >= 0 && x < W && z < W) blocked[(z | 0) * W + (x | 0)] = 1; };
  const rect = (x0, z0, x1, z1) => { for (let z = Math.floor(z0); z < Math.ceil(z1); z++) for (let x = Math.floor(x0); x < Math.ceil(x1); x++) B(x, z); };
  const circ = (cx, cz, r) => { for (let z = Math.floor(cz - r); z <= cz + r; z++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (z + 0.5 - cz) ** 2 < r * r) B(x, z); };
  const free = (x, z) => x > 0 && z > 0 && x < W && z < W && !blocked[(z | 0) * W + (x | 0)];
  const mm = []; // minimap shapes
  // ---------- ground: painted macro colour map x HD tiling detail maps (shader) ----------
  const RW = 3.6;
  const N = 2048, S = N / W, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  const GN = 512, gc = document.createElement('canvas'); gc.width = gc.height = GN; const gx = gc.getContext('2d'); const img = gx.createImageData(GN, GN), d = img.data, GS = GN / W;
  for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) { const wx = x / GS, wz = y / GS; const n = fbm(wx / 7, wz / 7), m = vnoise(wx / 1.7, wz / 1.7), dk = fbm(wx / 15 + 3.1, wz / 15 + 7.7);
    let k = 0.62 + n * 0.55 + (m - 0.5) * 0.12; k *= 0.62 + Math.min(1, Math.max(0, (dk - 0.3) * 2.2)) * 0.5; const yl = Math.max(0, n - 0.55) * 0.6;
    const i = (y * GN + x) * 4; d[i] = (66 + yl * 60) * k + 4; d[i + 1] = 80 * k + 6; d[i + 2] = 14 * k + 2; d[i + 3] = 255; }
  gx.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(gc, 0, 0, N, N);
  const P = v => v * S;
  const fillPoly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(P(x), P(z)) : g.moveTo(P(x), P(z))); g.closePath(); g.fill(); };
  const stroke = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = P(w); g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(P(x), P(z)) : g.moveTo(P(x), P(z))); g.stroke(); };
  const PATH = '#45403f', PATHA = a => `rgba(69,64,63,${a})`;
  const road = (pts, w) => { stroke(pts, w + 3.4, 'rgba(18,24,6,0.22)'); stroke(pts, w + 2.2, PATHA(0.16)); stroke(pts, w + 1.4, PATHA(0.3)); stroke(pts, w + 0.7, PATHA(0.55)); stroke(pts, w, PATH); };
  const disc = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(P(x), P(z), P(r), 0, 7); g.fill(); };
  const sdisc = (x, z, r) => { disc(x, z, r + 1.6, 'rgba(18,24,6,0.2)'); disc(x, z, r + 1.0, PATHA(0.25)); disc(x, z, r + 0.5, PATHA(0.5)); disc(x, z, r, PATH); };
  const shade = (x, z, r, a = 0.45) => { const gr = g.createRadialGradient(P(x), P(z), 0, P(x), P(z), P(r)); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(P(x - r), P(z - r), P(2 * r), P(2 * r)); };
  const roads = [[[56, 10], [56, 110]], [[46, 64], [70, 64], [86, 62], [104, 66]], [[56, 40], [38, 32], [22, 30], [2, 30]], [[56, 90], [72, 96], [84, 98]], [[56, 84], [44, 96], [34, 104]], [[60, 30], [78, 28], [86, 32]], [[66, 64], [74, 57]], [[66, 64], [74, 71]]];
  for (const r of roads) road(r, 4.2);
  sdisc(56, 40, 7.5); sdisc(56, 64, 5.5);
  // inner towers floors (dark flagstones)
  const towers = [[76, 50], [76, 78]];
  for (const [x, z] of towers) { fillPoly([...Array(8)].map((_, i) => [x + Math.cos((i + 0.5) * Math.PI / 4) * 6.9, z + Math.sin((i + 0.5) * Math.PI / 4) * 6.9]), '#3e3c3a'); }
  // castle courtyard
  fillPoly([[20, 40], [46, 40], [46, 88], [20, 88]], '#4c4a46');
  for (let z = 52; z < 86; z += 2) for (let x = 24; x < 36; x += 2) { g.fillStyle = ((x + z) / 2) % 2 ? '#262624' : '#8c8a86'; g.fillRect(P(x), P(z), P(2), P(2)); }
  fillPoly([[37.5, 48], [41.5, 48], [41.5, 82], [37.5, 82]], '#c8a030'); fillPoly([[38, 48.5], [41, 48.5], [41, 81.5], [38, 81.5]], '#1e3a8c');
  for (let z = 52; z < 80; z += 5) { g.fillStyle = '#d8dce8'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.35 : 0.9; g.lineTo(P(39.5 + Math.cos(a) * r), P(z + Math.sin(a) * r)); } g.fill(); }
  for (let x = 46; x < 51.5; x += 0.55) { g.fillStyle = (Math.round(x / 0.55) % 2) ? '#5a5854' : '#3a3836'; g.fillRect(P(x), P(60), P(0.55), P(8)); }
  // chapel yard, graveyard dirt, farm fields
  fillPoly([[84, 18], [100, 18], [100, 30], [84, 30]], '#4c4a46');
  fillPoly([[86, 34], [104, 34], [104, 46], [86, 46]], 'rgba(40,34,20,0.5)');
  fillPoly([[78, 90], [94, 90], [94, 106], [78, 106]], '#4a3a24'); for (let x = 78.4; x < 94; x += 1) { g.fillStyle = 'rgba(30,22,10,0.5)'; g.fillRect(P(x + 0.5), P(90.5), P(0.3), P(15)); g.fillStyle = '#6a8a2a'; g.fillRect(P(x), P(90.5), P(0.35), P(15)); }
  // river banks: muddy edge, darker grass
  const band = (w, col) => { g.fillStyle = col; g.beginPath(); for (let z = -1; z <= W + 1; z++) g.lineTo(P(riverX(z) + w), P(z)); for (let z = W + 1; z >= -1; z--) g.lineTo(P(riverX(z) - w), P(z)); g.fill(); };
  band(RW + 2.6, 'rgba(14,20,4,0.25)'); band(RW + 1.4, 'rgba(70,64,50,0.55)'); band(RW + 0.7, '#4a463a');
  for (let z = 0; z < W; z++) { const cx = riverX(z + 0.5); for (let x = Math.floor(cx - RW - 0.2); x <= cx + RW + 0.2; x++) B(x, z); }
  // water: animated shader strip with bank falloff
  const wg = new THREE.BufferGeometry(), wp = [], we = [];
  for (let z = -2; z < W + 2; z += 0.5) { const a = riverX(z), b = riverX(z + 0.5), xs = [-RW - 0.3, 0, RW + 0.3], es = [1, 0, 1];
    for (let k = 0; k < 2; k++) { const x0 = xs[k], x1 = xs[k + 1], e0 = es[k], e1 = es[k + 1];
      wp.push(a + x0, 0.05, z, b + x0, 0.05, z + 0.5, a + x1, 0.05, z, a + x1, 0.05, z, b + x0, 0.05, z + 0.5, b + x1, 0.05, z + 0.5); we.push(e0, e0, e1, e1, e0, e1); } }
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('edge', new THREE.Float32BufferAttribute(we, 1));
  const wt = { value: 0 };
  const wmat = new THREE.ShaderMaterial({ uniforms: { t: wt }, vertexShader: 'attribute float edge; varying float vE; varying vec2 vP; void main(){ vE = edge; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying float vE; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = vP; float flow = t*0.55;
        float a = n(p*vec2(0.9,0.45)+vec2(0.0,-flow)) * 0.6 + n(p*vec2(2.1,1.1)+vec2(1.7,-flow*1.6))*0.4;
        float r = sin(p.y*2.2 - t*1.6 + a*6.0) * 0.5 + 0.5; float rip = smoothstep(0.9, 0.985, r) * (0.4 + a*0.6);
        float r2 = sin(p.y*4.7 + p.x*1.3 - t*2.3 + a*4.0)*0.5+0.5; rip += smoothstep(0.94, 0.995, r2)*0.25;
        vec3 deep = vec3(0.165,0.205,0.26), shal = vec3(0.235,0.28,0.34); vec3 c = mix(deep, shal, smoothstep(0.35, 1.0, vE) * 0.8 + a*0.18);
        c += vec3(0.7,0.76,0.84) * rip * 0.16 * (1.0 - vE*0.5) + (a - 0.5) * 0.05; c = mix(c, vec3(0.22,0.21,0.18), smoothstep(0.9, 1.0, vE));
        gl_FragColor = vec4(c, 1.0);
      }` });
  const water = new THREE.Mesh(wg, wmat); water.frustumCulled = false; scene.add(water);
  // ---------- props ----------
  const st = new Builder(), wb = new Builder(true);
  const PL = {}; const putB = (n, x, z, w, h, d, ry = 0, tint = 1, y = 0) => { (PL[n] || (PL[n] = [])).push([x, z, w, h, d, ry, tint, y]); };
  const putH = (n, x, z, h, ry = 0, tint = 1) => { const sz = size(n), k = h / sz.y; putB(n, x, z, sz.x * k, h, sz.z * k, ry, tint); };
  const foam = []; const BRICK = '#ffffff', STONE = '#8a8884', WOOD = '#5e4026', WOOD2 = '#8a6236', SLATE = '#3a4258', GOLD = '#c8a030', BLUE = '#24448e';
  const WH = 3.2, WT = 0.85;
  const wallSeg = (x0, z0, x1, z1, h = WH, t = WT, cren = true) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    if (A.wall) { const n = Math.max(1, Math.round(L / 2.6)), sl = L / n, th = Math.atan2(-dz, dx); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; putB('wall', x0 + dx * f, z0 + dz * f, sl + 0.12, h + 0.5, t * 1.3, th); } }
    else wb.tbox((x0 + x1) / 2, h / 2, (z0 + z1) / 2, t, h, L + t * 0.5, BRICK, a, 1.3);
    if (cren && !A.wall) for (let i = 0.35; i < L; i += 0.9) { const px = x0 + dx * i / L, pz = z0 + dz * i / L; wb.tbox(px, h + 0.22, pz, t, 0.44, 0.45, BRICK, a, 1.3); }
    for (let i = 0; i <= L; i += 0.5) { const px = x0 + dx * i / L, pz = z0 + dz * i / L; circ(px, pz, t / 2 + 0.25); }
    for (let i = 0; i <= L; i += 1.2) { const px = x0 + dx * i / L, pz = z0 + dz * i / L; shade(px + 0.5, pz + 0.7, 1.7, 0.32); } };
  const banner = (x, z, ry, h = 2.6) => { st.box(x, h - 0.65, z, 0.7, 1.3, 0.04, BLUE, ry).box(x, h - 0.6, z, 0.12, 1.1, 0.05, GOLD, ry).cyl(x, h, z, 0.03, 0.9, WOOD, 5, ry, 0, Math.PI / 2).cone(x, h - 1.42, z, 0.35, 0.22, BLUE, 3, ry + Math.PI / 6, Math.PI); };
  const octTower = (cx, cz, r, doorDir) => { for (let i = 0; i < 8; i++) { const a0 = (i - 0.5) * Math.PI / 4, a1 = (i + 0.5) * Math.PI / 4; const ca = i * Math.PI / 4;
      if (Math.abs(Math.atan2(Math.sin(ca - doorDir), Math.cos(ca - doorDir))) < 0.2) { // doorway: two short pieces
        const ax = cx + Math.cos(a0) * r, az = cz + Math.sin(a0) * r, bx = cx + Math.cos(a1) * r, bz = cz + Math.sin(a1) * r; wallSeg(ax, az, ax + (bx - ax) * 0.25, az + (bz - az) * 0.25); wallSeg(ax + (bx - ax) * 0.75, az + (bz - az) * 0.75, bx, bz);
        const mx = (ax + bx) / 2, mz = (az + bz) / 2; st.box(mx, WH - 0.2, mz, 0.62, 0.4, Math.hypot(bx - ax, bz - az) * 0.55, STONE, Math.atan2(bx - ax, bz - az)); continue; }
      wallSeg(cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, cz + Math.sin(a1) * r);
      const bx = cx + Math.cos(ca) * (r * 0.924 + 0.34), bz = cz + Math.sin(ca) * (r * 0.924 + 0.34); if (i % 2 === 0) banner(bx, bz, Math.PI / 2 - ca); }
    mm.push({ t: 'oct', x: cx, z: cz, r }); };
  // Castle (west)
  const X0 = 20, X1 = 46, Z0 = 40, Z1 = 88;
  wallSeg(X0, Z0, X1, Z0); wallSeg(X0, Z0, X0, Z1); wallSeg(X0, Z1, X1, Z1); wallSeg(X1, Z0, X1, 59.5); wallSeg(X1, 68.5, X1, Z1);
  for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) { if (A.tower) { putB('tower', x, z, 4.4, 5.6, 4.4); circ(x, z, 2.2); mm.push({ t: 'disc', x, z, r: 1.9 }); continue; } wb.add(new THREE.CylinderGeometry(1, 1, 1, 10), BRICK, x, 1.9, z, 1.9, 3.8, 1.9, 0, 0, 0, [9, 3]); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; wb.tbox(x + Math.cos(a) * 1.75, 4.0, z + Math.sin(a) * 1.75, 0.5, 0.45, 0.5, BRICK, -a, 1.3); } circ(x, z, 2.2); mm.push({ t: 'disc', x, z, r: 1.9 }); }
  mm.push({ t: 'rect', x0: X0, z0: Z0, x1: X1, z1: Z1, hollow: 1 });
  for (let z = 44; z < 86; z += 6) if (z < 58 || z > 70) banner(X1 + 0.34, z, Math.PI / 2);
  // castle interior: hall wall dividing, tables, paintings, chairs
  wallSeg(36.5, 48, 36.5, 58, WH, 0.5, false); wallSeg(36.5, 72, 36.5, 84, WH, 0.5, false);
  for (let z = 50; z < 84; z += 6) st.box(36.1, 1.7, z, 0.05, 0.9, 1.2, GOLD).box(36.07, 1.7, z, 0.06, 0.7, 1.0, '#6a5a8a');
  for (let z = 55; z < 84; z += 7) { st.box(30, 0.7, z, 3, 0.1, 1.2, WOOD2).box(28.8, 0.35, z, 0.1, 0.7, 0.1, WOOD).box(31.2, 0.35, z, 0.1, 0.7, 0.1, WOOD); for (const dx of [-1, 0, 1]) { st.box(30 + dx, 0.45, z - 1.0, 0.4, 0.08, 0.4, '#8a2a24').box(30 + dx, 0.8, z - 1.2, 0.4, 0.6, 0.06, '#8a2a24'); } rect(28.4, z - 1.3, 31.6, z + 0.7); }
  st.box(22, 0.9, 46, 1.2, 1.8, 3, WOOD).box(22.65, 1.0, 46, 0.05, 1.3, 2.4, '#9a7a40'); rect(21, 44, 23, 48); // bookcase
  for (let x = 24; x < 34; x += 2.5) { if (A.barrel) { putH('barrel', x, 42.2, 0.95, rnd() * 6); B(x, 42.2); continue; } st.cyl(x, 0.45, 42.2, 0.32, 0.9, WOOD2, 10).cyl(x, 0.2, 42.2, 0.33, 0.05, '#2a2a2a', 10).cyl(x, 0.7, 42.2, 0.33, 0.05, '#2a2a2a', 10); B(x, 42.2); }
  // gate frame
  wb.tbox(X1, WH + 0.6, 64, 0.8, 1.2, 9.4, BRICK, 0, 1.3);
  // Ward towers (east), hollow octagons with props
  octTower(towers[0][0], towers[0][1], 6.5, Math.PI * 0.82); octTower(towers[1][0], towers[1][1], 6.5, -Math.PI * 0.82);
  for (const [cx, cz] of towers) { for (let i = 0; i < 6; i++) st.box(cx + 2.5, 0.2 + i * 0.4, cz - 2 + i * 0.35, 1.4, 0.08, 0.3, WOOD2).box(cx + 1.8, 1.2, cz - 1, 0.08, 2.4, 0.08, WOOD).box(cx + 3.2, 1.2, cz - 1, 0.08, 2.4, 0.08, WOOD);
    if (A.barrel) { putH('barrel', cx - 2, cz + 2.4, 0.9, 1); putH('barrel', cx - 1.3, cz + 2.8, 0.9, 2); } else st.cyl(cx - 2, 0.4, cz + 2.4, 0.3, 0.8, WOOD2, 10).cyl(cx - 1.3, 0.4, cz + 2.8, 0.3, 0.8, WOOD2, 10); st.box(cx + 0.5, 0.5, cz + 3, 1.8, 0.1, 0.9, WOOD2).box(cx - 3, 0.35, cz - 2, 0.8, 0.7, 0.8, '#7a5a30');
    rect(cx + 1.7, cz - 2.2, cx + 3.3, cz + 0.2); circ(cx - 1.7, cz + 2.6, 0.8); rect(cx - 3.4, cz - 2.4, cx - 2.6, cz - 1.6);
    // statue outside the door
    const sx = cx - 8.2, sz = cz + (cz < 64 ? 4.5 : -4.5); st.box(sx, 0.4, sz, 1.1, 0.8, 1.1, '#6e6c68'); if (A.knight) { const ks = size('knight'), kk = 2.2 / ks.y; putB('knight', sx, sz, ks.x * kk, 2.2, ks.z * kk, Math.PI / 2, 0.85, 0.8); } else st.cyl(sx, 1.25, sz, 0.22, 0.9, '#8a8884', 8, 0, 0, 0, 1.2).sph(sx, 1.85, sz, 0.17, '#8a8884').cyl(sx + 0.25, 1.4, sz + 0.1, 0.04, 1.4, '#8a8884', 5, 0, 0.3); rect(sx - 0.6, sz - 0.6, sx + 0.6, sz + 0.6); }
  // Fountain
  if (A.fountain) { const fs = size('fountain'); putB('fountain', 56, 40, 7.2, 7.2 * fs.y / fs.x, 7.2 * fs.z / fs.x); } else st.cyl(56, 0.3, 40, 3.2, 0.6, STONE, 16).cyl(56, 0.55, 40, 2.8, 0.06, '#3a78b8', 16).cyl(56, 1.0, 40, 0.5, 1.0, STONE, 10).cyl(56, 1.55, 40, 1.4, 0.2, STONE, 14).cyl(56, 1.67, 40, 1.2, 0.05, '#4a8ac8', 14).cyl(56, 2.2, 40, 0.25, 1.0, STONE, 8).sph(56, 2.8, 40, 0.3, '#5a9ad0');
  circ(56, 40, 3.3); mm.push({ t: 'fount', x: 56, z: 40 });
  if (A.stall) { for (const [x, z, r] of [[46.8, 37, Math.PI / 2], [46.8, 43, Math.PI / 2], [65.2, 37, -Math.PI / 2], [65.2, 43, -Math.PI / 2]]) { putB('stall', x, z, 3.2, 3, 2.2, r); rect(x - 1.3, z - 1.4, x + 1.3, z + 1.4); } }
  // hedges like a formal garden along the road
  const bush = (x, z, s = 0.75) => { if (A.bush) { putB('bush', x, z, 2.0 * s, 1.35 * s, 2.0 * s, rnd() * 6, 0.9 + rnd() * 0.15, 0); circ(x, z, 0.75 * s); return; } st.sph(x, 0.55 * s, z, 0.8 * s, '#2e4a16', 0.85).sph(x - 0.25 * s, 0.75 * s, z + 0.2 * s, 0.5 * s, '#38561c', 0.9).sph(x + 0.3 * s, 0.7 * s, z - 0.15 * s, 0.45 * s, '#26400f', 0.9); circ(x, z, 0.75 * s); };
  for (const z of [47, 49.5, 52, 54.5]) { bush(51.2, z); bush(60.8, z); } for (const z of [73, 75.5, 78]) { bush(51.2, z); bush(60.8, z); }
  bush(62, 59.5, 0.9); bush(62, 69, 0.9); bush(50, 69, 0.9); bush(52.5, 58.2, 0.9);
  // houses (cottages)
  const house = (x, z, w, dd, roof) => { if (A.cottage) { putB('cottage', x, z, w + 0.8, 4.8, dd + 0.8); rect(x - w / 2 - 0.3, z - dd / 2 - 0.3, x + w / 2 + 0.3, z + dd / 2 + 0.3); mm.push({ t: 'house', x, z, w, d: dd }); return; } wb.tbox(x, 1.25, z, w, 2.5, dd, BRICK, 0, 1.3); prism(st, x, 2.5, z, w + 0.5, 1.6, dd + 0.6, roof); st.box(x, 0.85, z + dd / 2 + 0.03, 0.9, 1.7, 0.06, WOOD2).box(x - w / 3, 1.5, z + dd / 2 + 0.03, 0.6, 0.6, 0.04, '#d8c070').box(x + w / 3, 1.5, z + dd / 2 + 0.03, 0.6, 0.6, 0.04, '#d8c070');
    rect(x - w / 2 - 0.3, z - dd / 2 - 0.3, x + w / 2 + 0.3, z + dd / 2 + 0.3); mm.push({ t: 'house', x, z, w, d: dd }); };
  house(36, 98, 6, 5, '#6a3a24'); house(46, 106, 5, 4, SLATE); house(28, 108, 5, 4, '#6a3a24'); house(70, 104, 6, 4, SLATE); house(96, 60, 6, 5, '#6a3a24'); house(100, 74, 5, 6, SLATE); house(70, 22, 6, 5, '#6a3a24');
  // chapel + graveyard
  if (A.chapel) { const cs = size('chapel'); putB('chapel', 92, 25, cs.x > cs.z ? 14 : 9, 7.5, cs.x > cs.z ? 9 : 14, cs.x > cs.z ? Math.PI / 2 : 0); } else { wb.tbox(92, 2.2, 24, 8, 4.4, 12, BRICK, 0, 1.3); prism(st, 92, 4.4, 24, 12.4, 3, 8.6, SLATE); wb.tbox(92, 4, 30.6, 3, 8, 3, BRICK, 0, 1.3); st.cone(92, 10, 30.6, 2.2, 4, SLATE, 4, Math.PI / 4).box(92, 12.4, 30.6, 0.12, 1, 0.12, GOLD).box(92, 12.6, 30.6, 0.6, 0.12, 0.12, GOLD);
  st.box(92, 1.4, 32.15, 1.6, 2.8, 0.08, WOOD2); } rect(87.6, 17.6, 96.4, 32.4); mm.push({ t: 'house', x: 92, z: 25, w: 8, d: 15 });
  const fence = (x0, z0, x1, z1, kind = 'fence') => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
    if (A[kind]) { const fs = size(kind), n = Math.max(1, Math.round(L / (kind === 'fence' ? 2.2 : 2.0))), seg = L / n, hh = kind === 'fence' ? 1.0 : 1.25; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; putB(kind, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, seg * 1.02, hh, hh * fs.z / fs.y, a - Math.PI / 2, 0.9 + rnd() * 0.15); } for (let i = 0; i <= L; i += 0.5) B(x0 + (x1 - x0) * i / L, z0 + (z1 - z0) * i / L); return; } for (let i = 0; i <= L; i += 1.5) { const px = x0 + (x1 - x0) * i / L, pz = z0 + (z1 - z0) * i / L; st.box(px, 0.45, pz, 0.12, 0.9, 0.12, WOOD); }
    st.box((x0 + x1) / 2, 0.65, (z0 + z1) / 2, 0.06, 0.08, L, WOOD2, a).box((x0 + x1) / 2, 0.35, (z0 + z1) / 2, 0.06, 0.08, L, WOOD2, a); for (let i = 0; i <= L; i += 0.5) B(x0 + (x1 - x0) * i / L, z0 + (z1 - z0) * i / L); };
  fence(86, 34, 104, 34, 'ifence'); fence(86, 34, 86, 46, 'ifence'); fence(104, 34, 104, 46, 'ifence'); fence(86, 46, 93, 46, 'ifence'); fence(97, 46, 104, 46, 'ifence');
  for (let z = 36.5; z < 45; z += 2.6) for (let x = 88.5; x < 103; x += 2.4) if (rnd() < 0.8) { const r = (rnd() - 0.5) * 0.3; if (A.grave) { if (rnd() < 0.6) putH('grave', x, z, 1.1 + rnd() * 0.25, r); else putH('gravemk', x, z, 1.2 + rnd() * 0.2, r); } else st.box(x, 0.45, z, 0.6, 0.9, 0.16, '#7e7e78', r).cyl(x, 0.9, z, 0.3, 0.16, '#7e7e78', 10, r, Math.PI / 2); B(x, z); }
  // farm + windmill
  fence(77, 89, 95, 89); fence(77, 89, 77, 107);
  [[88, 92], [90, 100]].forEach(([x, z]) => { st.cyl(x, 0.6, z, 1.0, 1.2, '#c8a848', 10).cone(x, 1.5, z, 1.0, 0.7, '#c0a040', 10); circ(x, z, 1.1); });
  wb.add(new THREE.CylinderGeometry(0.7, 1, 1, 10), BRICK, 101, 3, 98, 2, 6, 2, 0, 0, 0, [9, 4.5]); st.cone(101, 7, 98, 1.8, 2, '#6a3a24', 10); circ(101, 98, 2.2); mm.push({ t: 'disc', x: 101, z: 98, r: 2 });
  const mill = new Builder(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; mill.box(Math.sin(a) * 2.2, Math.cos(a) * 2.2, 0, 0.6, 4.2, 0.04, '#ddd2b8', 0, 0, -a).box(Math.sin(a) * 2.2, Math.cos(a) * 2.2, 0.03, 0.1, 4.4, 0.1, WOOD, 0, 0, -a); }
  const sails = mill.mesh(); sails.position.set(101, 5.6, 100.2); scene.add(sails);
  // bridge
  const bz = 30, bx0 = riverX(bz) - RW - 1.6, bx1 = riverX(bz) + RW + 1.6, bL = bx1 - bx0, bc = (bx0 + bx1) / 2;
  wb.tbox(bc, 0.09, bz, bL, 0.18, 4.6, '#b8b4ac', 0, 1.6);
  for (const s2 of [-1, 1]) { wb.tbox(bc, 0.5, bz + s2 * 2.45, bL, 0.9, 0.45, BRICK, 0, 1.3); wb.tbox(bc, 1.0, bz + s2 * 2.45, bL + 0.1, 0.12, 0.6, '#c8c4bc', 0, 1.3);
    for (const x of [bx0, bx1]) wb.tbox(x, 0.6, bz + s2 * 2.45, 0.7, 1.2, 0.7, BRICK, 0, 1.3);
    for (const x of [riverX(bz) - 1.3, riverX(bz) + 1.3]) { st.box(x, -0.1, bz + s2 * 2.75, 0.9, 0.4, 0.3, '#5a5650'); } shade(bc + 0.4, bz + s2 * 2.9, 2.2, 0.35); }
  for (let x = bx0 + 0.6; x < bx1; x += 1.0) st.box(x, 0.185, bz, 0.04, 0.012, 4.5, '#6a6660');
  for (let z = bz - 2; z <= bz + 1; z++) for (let x = Math.floor(bx0); x <= bx1; x++) blocked[z * W + x] = 0;
  for (const x of [bx0, bx1]) for (const s2 of [-1, 1]) { B(x, bz + s2 * 2.45); }
  // lamps & barrels
  const lamp = (x, z) => { if (A.lamp) { putH('lamp', x, z, 2.9); B(x, z); return; } st.cyl(x, 1.2, z, 0.06, 2.4, '#2a2a2a', 6).box(x, 2.5, z, 0.3, 0.36, 0.3, '#e8c870').cone(x, 2.8, z, 0.26, 0.25, '#2a2a2a', 4, Math.PI / 4); B(x, z); };
  [[50.5, 36], [61.5, 36], [50.5, 44], [61.5, 44], [52, 68], [60, 60]].forEach(([x, z]) => lamp(x, z));
  // trees
  const trees = [];
  for (let i = 0; i < 1000; i++) { const x = rnd() * W, z = rnd() * W; const e = Math.min(x, z, W - x, W - z); const forest = e < 5.5 + vnoise(x / 5, z / 5) * 3;
    if (Math.abs(x - riverX(z)) < RW + 1.6) continue;
    if (!forest) { if (rnd() > 0.18) continue; if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].every(([a, b]) => free(x + a, z + b))) continue;
      if ((x > 18 && x < 48 && z > 38 && z < 90) || Math.hypot(x - 56, z - 40) < 9 || towers.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 8.5) || (x > 76 && x < 106 && z > 16 && z < 48) || (x > 76 && x < 96 && z > 88)) continue;
      let onRoad = false; for (const r of roads) for (let k = 0; k < r.length - 1; k++) { const [ax, az] = r[k], [bx, bz2] = r[k + 1]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz2 - az)) / ((bx - ax) ** 2 + (bz2 - az) ** 2))); if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz2 - az)) < 4.6) onRoad = true; } if (onRoad) continue; }
    trees.push([x, z, 0.85 + rnd() * 0.45, rnd() * 6, rnd() < 0.3 ? 1 : 0]); circ(x, z, 0.6); }
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) if (Math.min(x, z, W - 1 - x, W - 1 - z) < 4) blocked[z * W + x] = 1;
  // river rocks + foam
  for (let z = 4; z < W - 4; z += 2.2 + rnd() * 5) { if (Math.abs(z - bz) < 4) continue; const x = riverX(z) + (rnd() - 0.5) * RW * 1.4, r = 0.35 + rnd() * 0.5; st.dodo(x, 0.05, z, r, '#5e5c58', 0.6, rnd() * 6).dodo(x + r * 0.3, 0.12, z - r * 0.2, r * 0.55, '#77746e', 0.6, rnd() * 6); foam.push([x, z, r]); }
  for (let z = 2; z < W - 2; z += 1.4) for (const sd of [-1, 1]) if (rnd() < 0.55) { const x = riverX(z) + sd * (RW + 0.2 + rnd() * 0.5); if (Math.abs(z - bz) > 3.5) st.dodo(x, 0, z, 0.22 + rnd() * 0.3, rnd() < 0.5 ? '#5a5852' : '#6e6a62', 0.55, rnd() * 6); }
  // riverside fences (east bank) like a towpath
  for (const [z0, z1] of [[8, bz - 3.5], [bz + 3.5, 60], [66, 104]]) { const pts = []; for (let z = z0; z <= z1; z += 2) pts.push([riverX(z) + RW + 1.5, z]); for (let i = 0; i < pts.length - 1; i++) fence(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); }
  // field rocks
  for (let i = 0; i < 70; i++) { const x = 6 + rnd() * (W - 12), z = 6 + rnd() * (W - 12); if (!free(x, z)) continue; const r = 0.3 + rnd() * 0.45; if (A.rock) { putH(rnd() < 0.6 ? 'rock' : 'rockL', x, z, r * 1.5, rnd() * 6, 0.85 + rnd() * 0.25); if (r > 0.5) B(x, z); shade(x + 0.2, z + 0.25, r * 2.2, 0.3); continue; } st.dodo(x, 0.05, z, r, rnd() < 0.5 ? '#6e6c66' : '#7c7a72', 0.62, rnd() * 6); if (r > 0.5) B(x, z); shade(x + 0.2, z + 0.25, r * 2.2, 0.3); }
  scene.add(st.mesh());
  const wallMat = new THREE.MeshLambertMaterial({ map: stoneBricks(), vertexColors: true }); scene.add(wb.mesh(wallMat));
  // instanced trees: leafy oak (clustered spheres) and darker yew
  const ICO = new THREE.IcosahedronGeometry(1, 0);
  const tA = new Builder().cyl(0, 0.8, 0, 0.17, 1.6, '#4a3420', 6, 0, 0, 0, 0.65).cyl(0.25, 1.5, 0, 0.06, 0.7, '#4a3420', 5, 0, 0, -0.8)
    .add(ICO, '#3a5418', 0, 2.15, 0, 1.15, 0.85, 1.1).add(ICO, '#46641e', 0.55, 2.5, 0.35, 0.78, 0.62, 0.78, 0.3, 0.5).add(ICO, '#304a14', -0.6, 2.35, -0.3, 0.8, 0.62, 0.8, 0.2, 1.1).add(ICO, '#527024', 0.05, 2.85, -0.1, 0.62, 0.5, 0.62, 0.5, 0.2);
  const tB = new Builder().cyl(0, 0.6, 0, 0.14, 1.2, '#3e2c1a', 6).cone(0, 1.8, 0, 1.05, 1.7, '#1e3a1a', 7).cone(0, 2.6, 0, 0.8, 1.5, '#26461f', 7, 0.4).cone(0, 3.35, 0, 0.52, 1.2, '#2e5226', 7, 0.8);
  for (const t of trees) shade(t[0] + 0.5, t[1] + 0.7, 2.6 * t[2], 0.5);
  const mk = (bld, list) => { const im = new THREE.InstancedMesh(bld.geo(), MATI, Math.max(1, list.length)); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach(([x, z, s, r], i) => { m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(s, s * (0.9 + rnd() * 0.2), s)); im.setMatrixAt(i, m); const k = 0.85 + rnd() * 0.3; im.setColorAt(i, c.setRGB(k, k, k)); }); scene.add(im); };
  if (A.oak) { for (const t of trees) putH(t[4] ? 'yew' : 'oak', t[0], t[1], (t[4] ? 4.4 : 4.6) * t[2], t[3], 0.8 + rnd() * 0.3); }
  else { mk(tA, trees.filter(t => !t[4])); mk(tB, trees.filter(t => t[4])); }
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
    for (const n in PL) { const g = fit(n, 1); if (!g) continue; const sz = size(n), k = 1 / sz.y; const CH = {};
      for (const it of PL[n]) { const key = ((it[0] / 28) | 0) + ',' + ((it[1] / 28) | 0); (CH[key] || (CH[key] = [])).push(it); }
      for (const key in CH) { const L = CH[key]; const im = new THREE.InstancedMesh(g, MATI, L.length);
        L.forEach(([x, z, w, h, d, ry, tint, y], i) => { m4.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, ry), new THREE.Vector3(w / (sz.x * k), h, d / (sz.z * k))); im.setMatrixAt(i, m4); im.setColorAt(i, c.setRGB(tint, tint, tint)); });
        im.computeBoundingSphere(); scene.add(im); } } }
  // ---------- scatter decoration (instanced): bones, skulls, tufts, flowers, mushrooms ----------
  // all scatter is merged into static, chunked, opaque meshes (one draw call per visible chunk, frustum culled)
  const SCB = {}; const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _se = new THREE.Euler(), _sv = new THREE.Vector3(), _ss = new THREE.Vector3(), _snm = new THREE.Matrix3();
  const SC = (bld, n, place, sMin = 0.8, sMax = 1.2, tilt = 0) => { let geo = bld.geo(); if (geo.index) geo = geo.toNonIndexed(); const GP = geo.attributes.position, GN = geo.attributes.normal, GC = geo.attributes.color; let got = 0;
    for (let i = 0; i < n * 6 && got < n; i++) { const pl = place(); if (!pl) continue; got++; const [x, z] = pl, s2 = sMin + rnd() * (sMax - sMin), k = 0.85 + rnd() * 0.3;
      _sm.compose(_sv.set(x, 0, z), _sq.setFromEuler(_se.set((rnd() - 0.5) * tilt, rnd() * 6.3, (rnd() - 0.5) * tilt)), _ss.set(s2, s2, s2)); _snm.getNormalMatrix(_sm);
      const key = ((x / 28) | 0) + ',' + ((z / 28) | 0); const B2 = SCB[key] || (SCB[key] = { p: [], n: [], c: [] });
      for (let v = 0; v < GP.count; v++) { _sv.fromBufferAttribute(GP, v).applyMatrix4(_sm); B2.p.push(_sv.x, _sv.y, _sv.z); _sv.fromBufferAttribute(GN, v).applyMatrix3(_snm).normalize(); B2.n.push(_sv.x, _sv.y, _sv.z); B2.c.push(GC.getX(v) * k, GC.getY(v) * k, GC.getZ(v) * k); } } };
  const flushSC = () => { for (const key in SCB) { const B2 = SCB[key], g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(B2.p, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(B2.n, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(B2.c, 3)); g2.computeBoundingSphere(); scene.add(new THREE.Mesh(g2, MAT)); } };
  const anyFree = (pad = 0) => () => { const x = 5 + rnd() * (W - 10), z = 5 + rnd() * (W - 10); return free(x, z) && Math.abs(x - riverX(z)) > RW + 0.8 && Math.hypot(x - SPAWN.x, z - SPAWN.z) > 7 ? [x, z] : null; };
  const nearGrave = () => { const x = 80 + rnd() * 28, z = 30 + rnd() * 22; return free(x, z) ? [x, z] : null; };
  const ICO0 = new THREE.IcosahedronGeometry(1, 0);
  class LB extends Builder { sph(x, y, z, r, col, sy = 1, sz = 1) { return this.add(ICO0, col, x, y, z, r, r * sy, r * sz); } hemi(x, y, z, r, col, sy = 1) { return this.add(ICO0, col, x, y, z, r, r * sy * 0.8, r); } }
  const BONE = '#e8e4d6';
  const bone = new LB().cyl(0, 0.07, 0, 0.06, 0.6, BONE, 5, 0, Math.PI / 2).sph(0.07, 0.07, -0.32, 0.09, BONE).sph(-0.07, 0.07, -0.32, 0.09, BONE).sph(0.07, 0.07, 0.32, 0.09, BONE).sph(-0.07, 0.07, 0.32, 0.09, BONE);
  const boneX = new LB(); for (const a of [0.75, -0.75]) { const dx = -Math.sin(a), dz = Math.cos(a); boneX.cyl(0, 0.08 + (a > 0 ? 0.04 : 0), 0, 0.055, 0.56, BONE, 5, 0, Math.PI / 2, a); for (const sg of [-1, 1]) for (const o of [-1, 1]) boneX.sph(dx * 0.3 * sg + dz * 0.06 * o, 0.09, dz * 0.3 * sg - dx * 0.06 * o, 0.085, BONE); }
  const skull = new LB().sph(0, 0.14, 0, 0.15, BONE, 0.9, 1.1).box(0, 0.06, 0.12, 0.16, 0.08, 0.1, BONE).box(-0.05, 0.15, 0.14, 0.05, 0.05, 0.03, '#2a2622').box(0.05, 0.15, 0.14, 0.05, 0.05, 0.03, '#2a2622');
  const tuft = new LB(); for (let i = 0; i < 5; i++) { const a = i * 1.3; tuft.cone(Math.cos(a) * 0.1, 0.16, Math.sin(a) * 0.1, 0.05, 0.34 + (i % 2) * 0.12, i % 2 ? '#5a7628' : '#4a6620', 3, a, Math.cos(a) * 0.35, Math.sin(a) * 0.35); }
  const flower = new LB(); for (const [dx, dz, col] of [[0, 0, '#e8e8e0'], [0.18, 0.1, '#e8c840'], [-0.12, 0.16, '#e8e8e0'], [0.05, -0.18, '#c85a8a']]) flower.cyl(dx, 0.08, dz, 0.012, 0.16, '#4a6a20', 3).sph(dx, 0.17, dz, 0.045, col, 0.6);
  const mush = new LB().cyl(0, 0.07, 0, 0.03, 0.14, '#e8e0d0', 5).hemi(0, 0.13, 0, 0.09, '#b8302a', 0.7).cyl(0.12, 0.05, 0.05, 0.02, 0.1, '#e8e0d0', 5).hemi(0.12, 0.09, 0.05, 0.06, '#b8302a', 0.7);
  if (A.bone) { const fl = (n, len) => { const z = size(n); const g = fit(n, z.y * len / Math.max(z.x, z.z)); return { geo: () => g }; };
    const b1 = fl('bone', 0.75), b2 = fl('bone2', 0.8), sk = fl('skull', 0.34), rib = fl('ribcage', 0.9);
    SC(b1, 150, anyFree(), 0.8, 1.2); SC(b2, 90, anyFree(), 0.8, 1.2); SC(b1, 60, nearGrave, 0.8, 1.15); SC(sk, 45, anyFree(), 0.9, 1.2); SC(sk, 25, nearGrave, 0.9, 1.2); SC(rib, 18, nearGrave, 0.9, 1.2); SC(rib, 14, anyFree(), 0.9, 1.2); }
  else { SC(bone, 150, anyFree(), 0.95, 1.35); SC(bone, 70, nearGrave, 0.95, 1.3); SC(boneX, 110, anyFree(), 1.0, 1.35); SC(skull, 40, anyFree(), 1.0, 1.3); SC(skull, 25, nearGrave, 0.95, 1.25); }
  SC(tuft, 1100, anyFree(), 1.0, 1.9); SC(flower, 260, anyFree(), 1.1, 1.6); SC(mush, 70, anyFree(), 1.2, 1.8); flushSC();
  // foam rings round river rocks
  { const fg = new THREE.RingGeometry(0.85, 1.0, 14).rotateX(-Math.PI / 2); const im = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#c8d4e0', transparent: true, opacity: 0.35, depthWrite: false }), Math.max(1, foam.length)); const m = new THREE.Matrix4();
    foam.forEach(([x, z, r], i) => { m.makeScale(r * 1.5, 1, r * 1.5).setPosition(x, 0.07, z); im.setMatrixAt(i, m); }); scene.add(im); }
  // ---------- ground mesh (macro map x detail maps) ----------
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const tG = grassDetail(), tS = stoneDetail();
  const gmat = new THREE.MeshLambertMaterial({ map: tex });
  gmat.onBeforeCompile = sh => { sh.uniforms.tG = { value: tG }; sh.uniforms.tS = { value: tS };
    sh.fragmentShader = 'uniform sampler2D tG; uniform sampler2D tS;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 mc = texture2D(map, vMapUv); vec2 du = vMapUv * ${(W / 3.5).toFixed(1)};
      vec3 gd = (texture2D(tG, du).rgb + texture2D(tG, du * 0.37 + 0.31).rgb) * 0.5; vec3 sd = (texture2D(tS, du * 1.25).rgb + texture2D(tS, du * 0.41 + 0.6).rgb) * 0.5;
      float gw = clamp((mc.g - max(mc.r, mc.b)) * 30.0 - 0.1, 0.0, 1.0);
      diffuseColor.rgb *= mc.rgb * mix(sd, gd, gw) * 2.0;`); };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, W), gmat); ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0, W / 2); scene.add(ground);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(W * 5, W * 5), new THREE.MeshBasicMaterial({ color: '#0e1606' })); outer.rotation.x = -Math.PI / 2; outer.position.set(W / 2, -0.05, W / 2); scene.add(outer);
  // ---------- minimap (OSRS-style flat colours) ----------
  const M = 448, k = M / W, mc0 = document.createElement('canvas'); mc0.width = mc0.height = M; const mc = mc0.getContext('2d'); mc.drawImage(cv, 0, 0, M, M);
  mc.fillStyle = 'rgba(20,50,10,0.85)'; for (const t of trees) { mc.beginPath(); mc.arc(t[0] * k, t[1] * k, 2.2, 0, 7); mc.fill(); }
  mc.strokeStyle = '#e8e8e8'; mc.lineWidth = 1.6; mc.fillStyle = '#8a1a1a';
  for (const o of mm) { if (o.t === 'house') { mc.fillStyle = '#7a6a5a'; mc.fillRect((o.x - o.w / 2) * k, (o.z - o.d / 2) * k, o.w * k, o.d * k); mc.strokeRect((o.x - o.w / 2) * k, (o.z - o.d / 2) * k, o.w * k, o.d * k); }
    else if (o.t === 'rect') mc.strokeRect(o.x0 * k, o.z0 * k, (o.x1 - o.x0) * k, (o.z1 - o.z0) * k);
    else if (o.t === 'oct') { mc.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i + 0.5) * Math.PI / 4; mc.lineTo((o.x + Math.cos(a) * o.r) * k, (o.z + Math.sin(a) * o.r) * k); } mc.stroke(); }
    else { mc.beginPath(); mc.arc(o.x * k, o.z * k, (o.r || 3) * k, 0, 7); mc.fillStyle = o.t === 'fount' ? '#4a8ac8' : '#8a8884'; mc.fill(); mc.stroke(); } }
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) if (Math.min(x, z, W - 1 - x, W - 1 - z) < 4) { mc.fillStyle = 'rgba(8,18,4,0.9)'; mc.fillRect(x * k, z * k, k, k); }
  return { blocked, free, sails, minimap: mc0, tick: dt => { wt.value += dt; sails.rotation.z += dt * 0.5; } };
}
