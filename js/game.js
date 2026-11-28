import * as THREE from './three.module.min.js';
import { buildWorld, W, SPAWN, REGIONS } from './world.js';
import { MAT, Builder } from './models.js';
import { loadAssets, A, fit, KIT, ETYPE, PLAYER_FILES, makeChar, MATC } from './assets.js';
await loadAssets(p => { const el = document.getElementById('loadbar'); if (el) el.style.width = (p * 100) + '%'; });
import { WEAPONS, EVOS, PASSIVES, ITEMS, ENEMIES, BOSSES, WAVES, EVENTS, QUESTS, CLASSES, META, MAPS, XP_NEXT, icon } from './data.js';
const $ = s => document.querySelector(s);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const R = Math.random, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// ---------------- persistence ----------------
const SAVE_KEY = 'emberkeep_v1';
let meta = { coins: 0, upg: {}, runs: 0, wins: 0, best: 0, bestLvl: 0, kills: 0, quests: {}, cls: 'sellsword', sound: true, questTotal: 0 };
try { Object.assign(meta, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { }
const saveMeta = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(meta)); } catch (e) { } };
const U = id => meta.upg[id] || 0;
const classUnlocked = c => !c.unlock || (c.id === 'oath' ? meta.wins > 0 : meta.questTotal >= 3);
// ---------------- renderer ----------------
const canvas = $('#c'), fx = $('#fx'), fxc = fx.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const DPR_MAX = Math.min(devicePixelRatio || 1, 2); let DPR = DPR_MAX; renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#0e1606');
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 220);
scene.add(new THREE.HemisphereLight('#f4f2ff', '#4a4436', 1.75));
const sun = new THREE.DirectionalLight('#fff0d8', 1.7); sun.castShadow = false; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
const world = buildWorld(scene);
const blocked = world.blocked;
let camDist = 24;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fx.width = w * DPR; fx.height = h * DPR;
  const k = 0.95, V = zoomOut ? 25 : 16, Wm = zoomOut ? 17 : 11; camDist = clamp(Math.max(V / k, Wm / (camera.aspect * k)), 12, 40); }
let zoomOut = localStorage.getItem('ek_zoom') !== '0';
export function toggleZoom() { zoomOut = !zoomOut; localStorage.setItem('ek_zoom', zoomOut ? '1' : '0'); resize(); }
// dynamic resolution: drop quickly when frames run long, creep back up after sustained headroom
let pfA = 0, pfN = 0, pfGood = 0; function perf(dt) { pfA += dt; pfN++; if (pfA > 1.2) { const avg = pfA / pfN;
  if (avg > 1 / 54 && DPR > 1) { DPR = Math.max(1, DPR - 0.25); renderer.setPixelRatio(DPR); resize(); pfGood = 0; } else if (avg < 1 / 58.5) { if (++pfGood >= 6 && DPR < DPR_MAX) { DPR = Math.min(DPR_MAX, DPR + 0.25); renderer.setPixelRatio(DPR); resize(); pfGood = 0; } } else pfGood = 0;
  pfA = 0; pfN = 0; } }
addEventListener('resize', resize); resize();
// ---------------- textures for fx ----------------
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const TX = {
  glow: ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
  arc: ctex(64, 64, (g) => { for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) { const u = x / 63, v = y / 63; const band = Math.max(0, 1 - Math.abs(v - 0.9) / 0.09); const a = band * Math.pow(u, 0.7) * Math.min(1, (1 - u) * 8 + 0.2); g.fillStyle = `rgba(235,235,235,${a})`; g.fillRect(x, y, 1, 1); } }),
  ring: ctex(128, 128, (g) => { g.strokeStyle = 'rgba(160,255,120,.9)'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.stroke(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.save(); g.translate(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.rotate(a); g.fillStyle = 'rgba(120,220,80,.95)'; g.beginPath(); g.moveTo(0, -5); g.lineTo(-10, 0); g.lineTo(0, 5); g.fill(); g.restore(); }
    const r = g.createRadialGradient(64, 64, 20, 64, 64, 60); r.addColorStop(0, 'rgba(120,255,90,0)'); r.addColorStop(1, 'rgba(120,255,90,.25)'); g.fillStyle = r; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.fill(); }),
  flame: ctex(32, 64, (g) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const v = y / 63, u = (x - 15.5) / 15.5; const w = Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.95) * (0.35 + 0.65 * v) ; const d = Math.abs(u) / Math.max(0.01, w); if (d > 1) continue; const a = (1 - d * d) * Math.min(1, (1 - Math.max(0, 0.15 - v) * 6));
      const t = v * (1 - d * 0.6); const r = 255, gg = Math.round(60 + 190 * t * t), b = Math.round(20 + 120 * Math.max(0, t - 0.7) * 3); g.fillStyle = `rgba(${r},${gg},${b},${a})`; g.fillRect(x, 63 - y, 1, 1); } }),
  scorch: ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(40,14,4,0.7)'); r.addColorStop(0.6, 'rgba(70,24,6,0.5)'); r.addColorStop(0.85, 'rgba(200,80,10,0.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = 6 + Math.random() * 20; g.fillStyle = 'rgba(255,150,40,0.55)'; g.fillRect(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 2, 2); } }),
  fire: ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,140,1)'); r.addColorStop(0.4, 'rgba(255,120,20,.85)'); r.addColorStop(0.8, 'rgba(160,30,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
  bolt: ctex(32, 256, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = '#a8b8ff'; g.shadowBlur = 8; g.beginPath(); let x = 16; g.moveTo(x, 0); for (let y = 0; y < 256; y += 16) { x = 16 + (Math.random() - 0.5) * 18; g.lineTo(x, y); } g.stroke(); }),
  rays: ctex(256, 256, (g) => { g.translate(128, 128); for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,220,.9)'); gr.addColorStop(1, 'rgba(255,255,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-12, 128); g.lineTo(12, 128); g.lineTo(3, 0); g.fill(); } }),
  beam: ctex(8, 64, (g) => { const gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, 'rgba(255,255,200,.9)'); gr.addColorStop(1, 'rgba(255,255,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 64); }),
  tele: ctex(64, 64, (g) => { g.strokeStyle = 'rgba(255,60,30,.95)'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 29, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,40,20,.28)'; g.fill(); }),
};
const addMat = (map, color = '#fff', op = 1) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const flatPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
// ---------------- audio ----------------
let AC = null; const sfxT = {};
const SFX = { hit: [180, 90, 0.05, 'square', 0.04], swing: [420, 160, 0.09, 'sawtooth', 0.03], shoot: [700, 300, 0.06, 'triangle', 0.04], gem: [900, 1400, 0.05, 'sine', 0.04], boom: [120, 30, 0.35, 'sawtooth', 0.12], hurt: [220, 110, 0.12, 'square', 0.07], lvl: [520, 1040, 0.35, 'triangle', 0.09], zap: [1400, 200, 0.12, 'sawtooth', 0.04], coin: [1200, 1800, 0.08, 'square', 0.03], roar: [90, 40, 0.8, 'sawtooth', 0.12] };
function sfx(kind) { if (!meta.sound || !AC) return; const now = AC.currentTime; if (sfxT[kind] && now - sfxT[kind] < 0.05) return; sfxT[kind] = now;
  const P = SFX[kind]; if (!P) return; const o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
  o.type = P[3]; o.frequency.setValueAtTime(P[0], now); o.frequency.exponentialRampToValueAtTime(P[1], now + P[2]); g.gain.setValueAtTime(P[4], now); g.gain.exponentialRampToValueAtTime(0.0001, now + P[2] + 0.02); o.start(now); o.stop(now + P[2] + 0.03); }
function unlockAudio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); }
// ---------------- player ----------------
const player = { x: SPAWN.x + 0.5, z: SPAWN.z + 0.5, face: 0, vx: 0, vz: 0, model: null, inv: 0, swing: 0 };
function makePlayer(cls) {
  if (player.model) scene.remove(player.model);
  const m = makeChar(PLAYER_FILES[cls.id] || 'p_sellsword', { runRate: 1.1 }); m.rotation.y = player.face; scene.add(m); player.model = m;
}
function collide(o, r) {
  const x0 = Math.floor(o.x - r), x1 = Math.floor(o.x + r), z0 = Math.floor(o.z - r), z1 = Math.floor(o.z + r);
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (x < 0 || z < 0 || x >= W || z >= W || blocked[z * W + x]) { const nx = clamp(o.x, x, x + 1), nz = clamp(o.z, z, z + 1); let dx = o.x - nx, dz = o.z - nz; const d2 = dx * dx + dz * dz;
      if (d2 < r * r) { if (d2 < 1e-6) { dx = o.x - (x + 0.5); dz = o.z - (z + 0.5); const d = Math.hypot(dx, dz) || 1; o.x += dx / d * 0.1; o.z += dz / d * 0.1; } else { const d = Math.sqrt(d2); o.x += dx / d * (r - d); o.z += dz / d * (r - d); } } }
  }
}
// ---------------- flow field ----------------
const fdist = new Int16Array(W * W), fdx = new Float32Array(W * W), fdz = new Float32Array(W * W), fq = new Int32Array(W * W); let flowT = 0, flowCell = -1;
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function updateFlow() {
  const pc = (player.z | 0) * W + (player.x | 0); if (pc === flowCell) return; flowCell = pc; fdist.fill(-1); let h = 0, t = 0; fq[t++] = pc; fdist[pc] = 0;
  while (h < t) { const c = fq[h++], cx = c % W, cz = (c / W) | 0, d = fdist[c];
    for (let k = 0; k < 8; k++) { const nx = cx + N8[k][0], nz = cz + N8[k][1]; if (nx < 0 || nz < 0 || nx >= W || nz >= W) continue; const n = nz * W + nx; if (fdist[n] >= 0 || blocked[n]) continue;
      if (k >= 4 && (blocked[cz * W + nx] || blocked[nz * W + cx])) continue; fdist[n] = d + 1; fq[t++] = n; } }
  for (let c = 0; c < W * W; c++) { if (fdist[c] <= 0) { fdx[c] = fdz[c] = 0; continue; } const cx = c % W, cz = (c / W) | 0; let best = fdist[c], bx = 0, bz = 0;
    for (let k = 0; k < 8; k++) { const nx = cx + N8[k][0], nz = cz + N8[k][1]; if (nx < 0 || nz < 0 || nx >= W || nz >= W) continue; const n = nz * W + nx; if (fdist[n] >= 0 && fdist[n] < best) { if (k >= 4 && (blocked[cz * W + nx] || blocked[nz * W + cx])) continue; best = fdist[n]; bx = N8[k][0]; bz = N8[k][1]; } }
    const l = Math.hypot(bx, bz) || 1; fdx[c] = bx / l; fdz[c] = bz / l; }
}
// ---------------- enemy rendering ----------------
const ECAP = isTouch ? 230 : 320; const EI = {};
// one InstancedMesh per enemy type; its walk cycle is K baked morph frames, blended per instance (setMorphAt texture)
const MATE = new THREE.MeshLambertMaterial({ vertexColors: true });
for (const t in ENEMIES) { const g = KIT.E[t]; if (!g) { console.warn('missing enemy model', t); continue; } const cap = ECAP + 8; const K = g.morphAttributes.position.length; const im = new THREE.InstancedMesh(g, MATE, cap); im.frustumCulled = false;
  const c = new THREE.Color(1, 1, 1); const dm = { morphTargetInfluences: new Array(K).fill(0) }; for (let i = 0; i < cap; i++) { im.setColorAt(i, c); im.setMorphAt(i, dm); } im.count = 0; scene.add(im); EI[t] = { im, K, T: ETYPE[t] }; }
const SHTX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: SHTX, transparent: true, depthWrite: false }), ECAP + 20); shadows.frustumCulled = false; shadows.renderOrder = 1; scene.add(shadows);
const _Q2 = new THREE.Quaternion(), _ONE = new THREE.Vector3(1, 1, 1);
const _M = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _V = new THREE.Vector3(), _S = new THREE.Vector3(), _E = new THREE.Euler(), _C = new THREE.Color(), _Y = new THREE.Vector3(0, 1, 0), ELITE_TINT = new THREE.Color(1.25, 1.05, 0.55);
// ---------------- pooled fx ----------------
function instPool(geo, mat, n) { const im = new THREE.InstancedMesh(geo, mat, n); im.count = 0; im.frustumCulled = false; scene.add(im); return im; }
const projMeshes = {
  arrow: instPool(new Builder().box(0, 0, 0, 0.06, 0.06, 0.9, '#8a5a2e').box(0, 0, 0.45, 0.1, 0.1, 0.14, '#d8dce4').box(0, 0, -0.42, 0.16, 0.03, 0.14, '#e8e8e8').geo(), MAT, 400),
  fire: instPool(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff9a2a' }), 200),
  shard: instPool(new THREE.OctahedronGeometry(0.22).scale(0.6, 0.6, 1.8), new THREE.MeshBasicMaterial({ color: '#c8f0ff' }), 400),
  eshot: instPool(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a2a' }), 200),
  flask: instPool(new Builder().cyl(0, 0, 0, 0.16, 0.32, '#d8e0e8', 6).cyl(0, 0.2, 0, 0.06, 0.12, '#8a5a2e', 5).geo(), MAT, 60),
  blade: instPool(new Builder().box(0, 0.05, 0, 0.12, 0.08, 0.9, '#e8eaee').box(0, 0.05, -0.45, 0.2, 0.1, 0.12, '#c9a74a').geo(), MAT, 40),
  meteor: instPool(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: '#ff7a1a' }), 40),
};
const fireGlow = instPool(flatPlane, new THREE.MeshBasicMaterial({ map: TX.scorch, transparent: true, depthWrite: false }), 120);
const flameGeo = new THREE.PlaneGeometry(1, 1); flameGeo.translate(0, 0.5, 0);
const flames = instPool(flameGeo, new THREE.MeshBasicMaterial({ map: TX.flame, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 500);
const _FQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.1);
const gemMesh = instPool(new THREE.OctahedronGeometry(0.22).scale(1, 1.4, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), 700);
for (let i = 0; i < 700; i++) gemMesh.setColorAt(i, _C.set('#4ab0ff'));
const coinMesh = instPool(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 10).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f0c040', emissive: '#4a3000' }), 200);
const heartMesh = instPool(new Builder().ico(-0.12, 0, 0, 0.17, '#e83a4a').ico(0.12, 0, 0, 0.17, '#e83a4a').cone(0, -0.16, 0, 0.26, 0.3, '#e83a4a', 6, 0, Math.PI).geo(), MAT, 60);
const teleMesh = instPool(flatPlane, new THREE.MeshBasicMaterial({ map: TX.tele, transparent: true, depthWrite: false }), 40);
// particles
const PCAP = 1600; const pgeo = new THREE.BufferGeometry(); const ppos = new Float32Array(PCAP * 3), pcol = new Float32Array(PCAP * 3); const pv = new Float32Array(PCAP * 3), plife = new Float32Array(PCAP);
for (let k = 0; k < PCAP; k++) ppos[k * 3 + 1] = -50;
pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
const points = new THREE.Points(pgeo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false })); points.frustumCulled = false; scene.add(points); let pi = 0;
function burst(x, y, z, col, n = 8, sp = 3, up = 3) { _C.set(col); for (let i = 0; i < n; i++) { const k = pi = (pi + 1) % PCAP; ppos[k * 3] = x; ppos[k * 3 + 1] = y; ppos[k * 3 + 2] = z; const a = R() * TAU, s = R() * sp; pv[k * 3] = Math.cos(a) * s; pv[k * 3 + 1] = R() * up + 1; pv[k * 3 + 2] = Math.sin(a) * s; plife[k] = 0.4 + R() * 0.4; pcol[k * 3] = _C.r; pcol[k * 3 + 1] = _C.g; pcol[k * 3 + 2] = _C.b; } }
function updParticles(dt) { for (let k = 0; k < PCAP; k++) { if (plife[k] <= 0) { ppos[k * 3 + 1] = -50; continue; } plife[k] -= dt; pv[k * 3 + 1] -= 9 * dt; ppos[k * 3] += pv[k * 3] * dt; ppos[k * 3 + 1] = Math.max(0.05, ppos[k * 3 + 1] + pv[k * 3 + 1] * dt); ppos[k * 3 + 2] += pv[k * 3 + 2] * dt; }
  pgeo.attributes.position.needsUpdate = true; pgeo.attributes.color.needsUpdate = true; }
const fxList = [];
function sector(arc) { const g = new THREE.BufferGeometry(), p = [], uv = [], seg = 20, r0 = 0.25; for (let i = 0; i < seg; i++) { const a0 = -arc / 2 + arc * i / seg, a1 = -arc / 2 + arc * (i + 1) / seg; const u0 = i / seg, u1 = (i + 1) / seg;
    const P = (a, r) => [Math.sin(a) * r, 0, Math.cos(a) * r]; p.push(...P(a0, r0), ...P(a0, 1), ...P(a1, 1), ...P(a0, r0), ...P(a1, 1), ...P(a1, r0)); uv.push(u0, 0, u0, 1, u1, 1, u0, 0, u1, 1, u1, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
const arcGeos = {};
// fx object pool: meshes/sprites (and their materials) are recycled instead of created + disposed per hit
const FXP = {}; function fxObj(key, make) { const l = FXP[key]; const o = l && l.length ? l.pop() : make(); o.userData.pk = key; return o; }
function spawnArc(x, z, face, arc, range, col, dir = 1) { const k = arc.toFixed(2); const g = arcGeos[k] || (arcGeos[k] = sector(arc)); const m = fxObj('arc', () => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: TX.arc, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }))); m.geometry = g; m.material.color.set(col); m.material.opacity = 0.9; m.position.set(x, 0.7, z); m.rotation.y = face; m.scale.set(range * dir, 1, range); scene.add(m); fxList.push({ m, t: 0, life: 0.22, kind: 'arc', face, dir }); }
function spawnBoom(x, z, rad, col = '#ff8a2a') { const m = fxObj('boom', () => new THREE.Mesh(flatPlane, addMat(TX.fire, '#fff', 1))); m.material.color.set(col); m.material.opacity = 0.5; m.position.set(x, 0.15, z); scene.add(m); fxList.push({ m, t: 0, life: 0.35, kind: 'boom', rad });
  const s = fxObj('glow', () => new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, blending: THREE.AdditiveBlending, depthWrite: false }))); s.material.color.set(col); s.scale.set(0.01, 0.01, 1); s.position.set(x, 1, z); scene.add(s); s.material.opacity = 0.22; fxList.push({ m: s, t: 0, life: 0.3, kind: 'glow', rad }); burst(x, 0.5, z, col, 12, rad * 2.5, 4); }
function spawnBolt(x, z) { const s = fxObj('bolt', () => new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.bolt, color: '#d8e0ff', blending: THREE.AdditiveBlending, depthWrite: false }))); s.material.opacity = 1; s.center.set(0.5, 0); s.position.set(x, 0, z); s.scale.set(1.4, 11, 1); scene.add(s); fxList.push({ m: s, t: 0, life: 0.18, kind: 'fade' }); spawnBoom(x, z, 1, '#b8c8ff'); }
function updFx(dt) { for (let i = fxList.length - 1; i >= 0; i--) { const f = fxList[i]; f.t += dt; const k = f.t / f.life; if (k >= 1) { scene.remove(f.m); const pk = f.m.userData.pk; if (pk) (FXP[pk] || (FXP[pk] = [])).push(f.m); else f.m.material.dispose(); fxList.splice(i, 1); continue; }
    if (f.kind === 'arc') { f.m.material.opacity = 0.9 * (1 - k * k); f.m.rotation.y = f.face + (k - 0.5) * 0.6 * f.dir; }
    else if (f.kind === 'boom') { const s = f.rad * 1.6 * (0.5 + k * 0.6); f.m.scale.set(s, 1, s); f.m.material.opacity = 0.5 * (1 - k); }
    else if (f.kind === 'glow') { const s = f.rad * 2.2 * (0.6 + k); f.m.scale.set(s, s, 1); f.m.material.opacity = 0.3 * (1 - k); }
    else if (f.kind === 'fade') f.m.material.opacity = 1 - k; } }
const auraMesh = new THREE.Mesh(flatPlane, new THREE.MeshBasicMaterial({ map: TX.ring, transparent: true, depthWrite: false, opacity: 0.32 })); auraMesh.position.y = 0.08; auraMesh.visible = false; scene.add(auraMesh);
// ---------------- run state ----------------
let mode = 'menu', run = null, enemies = [], projs = [], eshots = [], gems = [], pools = [], caskets = [], teles = [], hits = [], meteors = [];
const keys = {}; let joy = { on: false, id: null, x0: 0, y0: 0, dx: 0, dz: 0 };
function stats() { const p = run.pas; const cls = run.cls;
  return { dmg: (1 + 0.1 * (p.might || 0) + 0.05 * U('might')) * (run.furyT > 0 ? 1.6 : 1), cd: Math.pow(0.93, p.haste || 0), area: (1 + 0.1 * (p.area || 0)) * (cls.id === 'adept' ? 1.1 : 1), dur: 1 + 0.12 * (p.duration || 0),
    multi: (p.multi >= 1 ? 1 : 0) + (p.multi >= 3 ? 1 : 0) + (p.multi >= 5 ? 1 : 0), crit: 0.05 + 0.05 * (p.luck || 0) + (cls.id === 'storm' ? 0.1 : 0), luck: 1 + 0.15 * (p.luck || 0),
    speed: 4.6 * (1 + 0.08 * (p.swift || 0) + 0.05 * U('speed')) * (cls.id === 'huntress' ? 1.1 : 1), magnet: 2.6 * (1 + 0.3 * (p.magnet || 0) + 0.2 * U('magnet')),
    armor: (p.armor || 0) + U('armor') + (cls.id === 'sellsword' ? 1 : 0), maxHp: 100 + 20 * (p.vigor || 0) + 10 * U('hp') + (cls.id === 'sellsword' ? 10 : 0) + (cls.id === 'oath' ? 25 : 0),
    regen: 0.3 * (p.vigor || 0) + 0.2 * U('regen') + (cls.id === 'oath' ? 0.3 : 0), xp: 1 + 0.08 * U('growth'), greed: 1 + 0.1 * U('greed') }; }
let ST = null;
function wstat(id, w) { const L = w.lv, E = w.evo, s = ST; const b = (c) => c ? 1 : 0; let o;
  switch (id) {
    case 'cleaver': o = { dmg: 13 + 5 * b(L >= 2) + 6 * b(L >= 6) + 8 * b(L >= 8), area: 2.7 * (1 + 0.15 * b(L >= 3) + 0.15 * b(L >= 7)), cd: 1.15 * (L >= 4 ? 0.9 : 1) * (L >= 8 ? 0.9 : 1), back: L >= 5, arc: 2.6 }; if (E) { o.dmg *= 1.6; o.area *= 1.35; o.cd *= 0.85; o.full = 1; } o.area *= s.area; break;
    case 'bow': o = { n: 1 + b(L >= 2) + b(L >= 6) + b(L >= 8), dmg: 11 + 4 * b(L >= 3) + 5 * b(L >= 7), pierce: 1 + b(L >= 4) + b(L >= 8), cd: 0.8 * (L >= 5 ? 0.88 : 1), speed: 18 }; if (E) { o.n += 3; o.pierce += 4; o.dmg *= 1.4; o.cd *= 0.7; } o.n += s.multi; break;
    case 'staff': o = { dmg: 18 + 6 * b(L >= 2) + 8 * b(L >= 6) + 10 * b(L >= 8), rad: 1.6 * (1 + 0.2 * b(L >= 3) + 0.2 * b(L >= 7)), n: 1 + b(L >= 4) + b(L >= 8), cd: 1.3 * (L >= 5 ? 0.88 : 1), speed: 11 }; if (E) { o.n += 2; o.rad *= 1.6; o.dmg *= 1.6; o.meteor = 1; } o.rad *= s.area; o.n += s.multi; break;
    case 'aura': o = { rad: 2.2 * (1 + 0.15 * b(L >= 2) + 0.15 * b(L >= 4) + 0.15 * b(L >= 7)), dmg: 4 + 2 * b(L >= 3) + 2 * b(L >= 5) + 4 * b(L >= 8), cd: 0.5 * (L >= 6 ? 0.85 : 1) }; if (E) { o.rad *= 1.5; o.dmg *= 1.8; o.heal = 1; } o.rad *= s.area; break;
    case 'orbit': o = { n: 2 + b(L >= 2) + b(L >= 5) + b(L >= 8), dmg: 9 + 4 * b(L >= 3) + 5 * b(L >= 7), dur: 3 + 0.8 * b(L >= 4) + b(L >= 8), rad: 2.4 * (1 + 0.15 * b(L >= 6)), cd: 3.2 }; if (E) { o.n += 2; o.dmg *= 1.5; o.rad *= 1.2; o.always = 1; } o.rad *= s.area; o.n += s.multi; o.dur *= s.dur; break;
    case 'frost': o = { n: 3 + 2 * b(L >= 2) + 2 * b(L >= 6) + 3 * b(L >= 8), dmg: 7 + 3 * b(L >= 3) + 4 * b(L >= 7), pierce: 2 + b(L >= 4), cd: 1.3 * (L >= 5 ? 0.88 : 1), speed: 13 }; if (E) { o.n += 6; o.dmg *= 1.5; o.freeze = 1; } o.n += s.multi * 2; break;
    case 'bolt': o = { n: 2 + b(L >= 2) + b(L >= 5) + b(L >= 7) + b(L >= 8), dmg: 20 + 8 * b(L >= 3) + 10 * b(L >= 6) + 12 * b(L >= 8), cd: 2 * (L >= 4 ? 0.88 : 1), range: 9 }; if (E) { o.chain = 3; o.dmg *= 1.3; o.cd *= 0.8; } o.n += s.multi; break;
    case 'flask': o = { n: 1 + b(L >= 2) + b(L >= 6) + b(L >= 8), dmg: 10 + 4 * b(L >= 3) + 5 * b(L >= 7), rad: 1.5 * (1 + 0.2 * b(L >= 4) + 0.2 * b(L >= 8)), dur: 2.5 + b(L >= 5), cd: 2.8 }; if (E) { o.n += 2; o.rad *= 1.5; o.dur *= 1.5; o.dmg *= 1.4; } o.rad *= s.area; o.dur *= s.dur; o.n += s.multi; break;
  }
  o.dmg *= s.dmg; o.cd *= s.cd; return o; }
const CS = 2, GW = Math.ceil(W / CS) + 2; const grid = []; for (let i = 0; i < GW * GW; i++) grid.push([]);
function rebuildGrid() { for (const c of grid) c.length = 0; for (const e of enemies) { if (e.dead) continue; const gx = clamp((e.x / CS) | 0, 0, GW - 1), gz = clamp((e.z / CS) | 0, 0, GW - 1); grid[gz * GW + gx].push(e); } }
function query(x, z, r, cb) { const x0 = clamp(((x - r - 2) / CS) | 0, 0, GW - 1), x1 = clamp(((x + r + 2) / CS) | 0, 0, GW - 1), z0 = clamp(((z - r - 2) / CS) | 0, 0, GW - 1), z1 = clamp(((z + r + 2) / CS) | 0, 0, GW - 1);
  for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) { const cell = grid[gz * GW + gx]; for (let i = 0; i < cell.length; i++) { const e = cell[i]; if (e.dead) continue; const dx = e.x - x, dz = e.z - z, rr = r + e.r; if (dx * dx + dz * dz < rr * rr) cb(e, dx, dz); } } }
function nearest(x, z, maxR, skip) { let best = null, bd = maxR * maxR; for (const e of enemies) { if (e.dead || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < bd) { bd = d; best = e; } } return best; }
function nearestN(x, z, maxR, n) { const arr = []; for (const e of enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < maxR * maxR) arr.push([d, e]); } arr.sort((a, b) => a[0] - b[0]); return arr.slice(0, n).map(a => a[1]); }
// ---------------- combat ----------------
function damage(e, amt, src, kx = 0, kz = 0) {
  if (e.dead) return; const crit = R() < ST.crit; if (crit) amt *= 2; amt = Math.max(1, Math.round(amt * (0.9 + R() * 0.2)));
  e.hp -= amt; e.flash = 0.12; run.dmg[src] = (run.dmg[src] || 0) + amt;
  if (!e.boss) { const k = e.elite ? 0.2 : 1; e.kx += kx * k; e.kz += kz * k; }
  if (hits.length < 90) hits.push({ x: e.x, y: (e.h || 1) + 0.3, z: e.z, v: amt, t: 0, crit });
  sfx('hit');
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.dead = true; run.kills++; meta.kills++;
  const c = run.count; c['k_' + e.type] = (c['k_' + e.type] || 0) + 1; if (e.type === 'walker' || e.type === 'skeleton' || e.type === 'wraith') c.k_undead = (c.k_undead || 0) + 1;
  if (e.boss) { c['k_' + e.boss] = 1; scene.remove(e.model); $('#bossbar').classList.add('hide'); run.boss = null; }
  burst(e.x, 0.6, e.z, e.boss ? '#ff6a2a' : '#b02a1a', e.boss ? 60 : 6, e.boss ? 6 : 2.5);
  if (e.boss === 'drake') { run.won = true; setTimeout(() => endRun(true), 1200); return; }
  if (e.boss === 'warden') { dropCasket(e.x, e.z, true); for (let i = 0; i < 10; i++) dropCoin(e.x + (R() - 0.5) * 3, e.z + (R() - 0.5) * 3, 5); toast('The Hollow Warden falls!'); return; }
  if (e.elite) { dropCasket(e.x, e.z, true); dropCoin(e.x, e.z, 15); }
  dropGem(e.x, e.z, ENEMIES[e.type].xp * (e.elite ? 10 : 1));
  if (R() < 0.05 * ST.luck) dropCoin(e.x + 0.3, e.z, 1);
  else if (R() < 0.006) gems.push({ x: e.x, z: e.z, v: 20, t: 0, pull: 0, coin: 2 });
  else if (R() < 0.0035 * ST.luck) dropCasket(e.x, e.z, false);
}
function dropGem(x, z, v) { if (gems.length > 600) { const g = gems[(R() * gems.length) | 0]; if (!g.coin) { g.v += v; return; } } gems.push({ x, z, v, t: R() * 6, pull: 0, coin: 0 }); }
function dropCoin(x, z, v) { gems.push({ x, z, v, t: R() * 6, pull: 0, coin: 1 }); }
function dropCasket(x, z, elite) {
  toast(elite ? 'A reward casket (elite) drops!' : 'A reward casket drops!');
  const g = new THREE.Group(); g.position.set(x, 0, z);
  let CG = elite ? (dropCasket.ge || (dropCasket.ge = fit('casket_gold', 0.75))) : (dropCasket.g || (dropCasket.g = fit('casket', 0.7)));
  const box = CG ? new THREE.Mesh(CG, MAT) : new Builder().box(0, 0.25, 0, 0.8, 0.5, 0.55, '#7a4a24').box(0, 0.58, 0, 0.84, 0.22, 0.58, '#9a6030').box(0, 0.4, 0, 0.86, 0.08, 0.6, '#d8b040').box(0, 0.4, 0.29, 0.16, 0.2, 0.04, '#e8c850').mesh(); box.castShadow = true; g.add(box);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 4, 10, 1, true), new THREE.MeshBasicMaterial({ map: TX.beam, color: elite ? '#b46aff' : '#7aff6a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 2; g.add(beam);
  const rays = new THREE.Mesh(flatPlane, addMat(TX.rays, elite ? '#ffd040' : '#60ff60', 0.35)); rays.scale.set(2.6, 1, 2.6); rays.position.y = 0.06; g.add(rays);
  scene.add(g); caskets.push({ x, z, g, rays, elite, t: 0 });
}
function hurtPlayer(d) { if (player.inv > 0 || mode !== 'run') return; d = Math.max(1, Math.round(d - ST.armor)); run.hp -= d; player.inv = 0.6; sfx('hurt'); if (hits.length < 90) hits.push({ x: player.x, y: 2.2, z: player.z, v: d, t: 0, me: 1 });
  if (run.hp <= 0) { if (U('revive') && !run.revived) { run.revived = true; run.hp = ST.maxHp * 0.5; toast('Second Wind!'); blast(player.x, player.z, 7, 999, 'keg'); } else { run.hp = 0; endRun(false); } } }
function blast(x, z, r, dmg, src) { spawnBoom(x, z, r, '#ff9a3a'); sfx('boom'); query(x, z, r, (e, dx, dz) => { const d = Math.hypot(dx, dz) || 1; damage(e, dmg, src, dx / d * 6, dz / d * 6); }); }
// ---------------- weapons ----------------
function fireWeapon(id, w, o) {
  if (run && id === run.cls?.weapon) player.atkReq = true;
  const px = player.x, pz = player.z;
  switch (id) {
    case 'cleaver': { const swing = (face, dir) => { const arc = o.full ? TAU : o.arc; spawnArc(player.x, player.z, face, arc, o.area, o.full ? '#ff9a8a' : '#d8d8d8', dir); let healed = 0;
        query(player.x, player.z, o.area, (e, dx, dz) => { let a = Math.atan2(dx, dz) - face; a = Math.atan2(Math.sin(a), Math.cos(a)); if (o.full || Math.abs(a) < arc / 2 + 0.2) { const d = Math.hypot(dx, dz) || 1; damage(e, o.dmg, id, dx / d * 3, dz / d * 3); if (o.full && healed < 3) { healed++; run.hp = Math.min(ST.maxHp, run.hp + 0.5); } } }); };
      const tg = nearest(px, pz, o.area + 0.5); const fa = tg ? Math.atan2(tg.x - px, tg.z - pz) : player.face; if (tg) player.face = fa; swing(fa, 1); if (o.back && !o.full) setTimeout(() => { if (run && mode === 'run') swing(fa + Math.PI, -1); }, 140); player.swing = 0.25; sfx('swing'); break; }
    case 'bow': { const t = nearest(px, pz, 15); if (!t) { w.cd = 0.2; return; } const a0 = Math.atan2(t.x - px, t.z - pz); for (let i = 0; i < o.n; i++) { const a = a0 + (i - (o.n - 1) / 2) * 0.1; projs.push({ k: 'arrow', x: px, z: pz, y: 1.1, vx: Math.sin(a) * o.speed, vz: Math.cos(a) * o.speed, dmg: o.dmg, pierce: o.pierce, life: 1.1, src: id, hit: new Set(), r: 0.35 }); } sfx('shoot'); break; }
    case 'staff': { if (o.meteor) { const ts = nearestN(px, pz, 11, o.n); if (!ts.length) { w.cd = 0.3; return; } for (const t of ts) { const tx = t.x + (R() - 0.5), tz = t.z + (R() - 0.5); teles.push({ x: tx, z: tz, r: o.rad, t: 0, life: 0.6, fn: () => blast(tx, tz, o.rad, o.dmg, id) }); meteors.push({ x: tx, z: tz, t: 0, life: 0.6 }); } break; }
      const ts = nearestN(px, pz, 13, o.n); if (!ts.length) { w.cd = 0.3; return; } ts.forEach(t => { const a = Math.atan2(t.x - px, t.z - pz); projs.push({ k: 'fire', x: px, z: pz, y: 1.2, vx: Math.sin(a) * o.speed, vz: Math.cos(a) * o.speed, dmg: o.dmg, pierce: 0, life: 1.4, src: id, hit: new Set(), r: 0.4, boom: o.rad }); }); sfx('shoot'); break; }
    case 'aura': { let any = false; query(px, pz, o.rad, (e) => { damage(e, o.dmg, id); any = true; if (o.heal) e.slow = 0.6; }); if (any && o.heal) run.hp = Math.min(ST.maxHp, run.hp + 0.4); break; }
    case 'orbit': { w.on = o.always ? 1e9 : o.dur; w.cd = o.always ? 1e9 : o.cd + o.dur; break; }
    case 'frost': { const off = R() * TAU; for (let i = 0; i < o.n; i++) { const a = off + i / o.n * TAU + (o.freeze ? 0 : (R() - 0.5) * 0.5); projs.push({ k: 'shard', x: px, z: pz, y: 1.0, vx: Math.sin(a) * o.speed, vz: Math.cos(a) * o.speed, dmg: o.dmg, pierce: o.pierce, life: 0.8, src: id, hit: new Set(), r: 0.35, slow: 1, freeze: o.freeze }); } sfx('shoot'); break; }
    case 'bolt': { const pool = enemies.filter(e => !e.dead && (e.x - px) ** 2 + (e.z - pz) ** 2 < o.range * o.range); if (!pool.length) { w.cd = 0.3; return; }
      for (let i = 0; i < o.n; i++) { let t = pool[(R() * pool.length) | 0]; spawnBolt(t.x, t.z); damage(t, o.dmg, id); if (o.chain) { const seen = new Set([t]); for (let c = 0; c < o.chain; c++) { const nt = nearest(t.x, t.z, 4, seen); if (!nt) break; seen.add(nt); spawnBolt(nt.x, nt.z); damage(nt, o.dmg * 0.7, id); t = nt; } } } sfx('zap'); break; }
    case 'flask': { for (let i = 0; i < o.n; i++) { const t = enemies.length ? enemies[(R() * enemies.length) | 0] : null; let tx, tz; if (t && !t.dead && Math.hypot(t.x - px, t.z - pz) < 9) { tx = t.x; tz = t.z; } else { const a = R() * TAU; tx = px + Math.sin(a) * 4; tz = pz + Math.cos(a) * 4; }
        projs.push({ k: 'flask', x: px, z: pz, sx: px, sz: pz, tx, tz, y: 1, t: 0, life: 0.55, lob: 1, src: id, o }); } break; }
  }
}
function updWeapons(dt) {
  auraMesh.visible = false;
  for (const id of run.wOrder) { const w = run.w[id]; const o = wstat(id, w); w.o = o; w.cd -= dt;
    if (id === 'aura') { auraMesh.visible = true; auraMesh.position.set(player.x, 0.08, player.z); auraMesh.scale.set(o.rad * 2, 1, o.rad * 2); auraMesh.rotation.y += dt * 0.6; auraMesh.material.color.set(w.evo ? '#e8ff9a' : '#ffffff'); }
    if (id === 'orbit' && w.on > 0) { w.on -= dt; w.ang = (w.ang || 0) + dt * 3.6; for (let i = 0; i < o.n; i++) { const a = w.ang + i / o.n * TAU; const bx = player.x + Math.sin(a) * o.rad, bz = player.z + Math.cos(a) * o.rad;
        query(bx, bz, 0.6, (e) => { if ((e.ohit || 0) > run.t) return; e.ohit = run.t + 0.4; damage(e, o.dmg, id, Math.sin(a) * 4, Math.cos(a) * 4); }); } }
    if (w.cd <= 0) { w.cd = o.cd; fireWeapon(id, w, o); }
  }
}
function updProjs(dt) {
  for (let i = projs.length - 1; i >= 0; i--) { const p = projs[i]; p.life -= dt;
    if (p.lob) { p.t += dt; const k = Math.min(1, p.t / 0.55); p.x = p.sx + (p.tx - p.sx) * k; p.z = p.sz + (p.tz - p.sz) * k; p.y = 1 + Math.sin(k * Math.PI) * 3;
      if (k >= 1) { pools.push({ x: p.tx, z: p.tz, r: p.o.rad, life: p.o.dur, dmg: p.o.dmg, tick: 0, src: p.src }); spawnBoom(p.tx, p.tz, p.o.rad * 0.7, '#ff7a2a'); projs.splice(i, 1); } continue; }
    p.x += p.vx * dt; p.z += p.vz * dt; let done = p.life <= 0 || (p.k !== 'shard' && blocked[(p.z | 0) * W + (p.x | 0)] && p.y < 3.5);
    if (!done) query(p.x, p.z, p.r, (e) => { if (done || p.hit.has(e)) return; p.hit.add(e);
      if (p.boom) { blast(p.x, p.z, p.boom, p.dmg, p.src); done = true; p.boomed = 1; return; }
      const l = Math.hypot(p.vx, p.vz) || 1; damage(e, p.dmg, p.src, p.vx / l * 2.5, p.vz / l * 2.5); if (p.slow) e.slow = 1.5; if (p.freeze) e.freeze = 0.8; if (p.pierce-- <= 0) done = true; });
    if (done) { if (p.boom && !p.boomed) blast(p.x, p.z, p.boom, p.dmg, p.src); projs.splice(i, 1); } }
  for (let i = pools.length - 1; i >= 0; i--) { const p = pools[i]; p.life -= dt; p.tick -= dt; if (p.tick <= 0) { p.tick = 0.3; query(p.x, p.z, p.r, (e) => damage(e, p.dmg, p.src)); } if (p.life <= 0) pools.splice(i, 1); }
  for (let i = teles.length - 1; i >= 0; i--) { const t = teles[i]; t.t += dt; if (t.t >= t.life) { teles.splice(i, 1); t.fn(); } }
  for (let i = meteors.length - 1; i >= 0; i--) { const m = meteors[i]; m.t += dt; if (m.t >= m.life) meteors.splice(i, 1); }
  for (let i = eshots.length - 1; i >= 0; i--) { const s = eshots[i]; s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt; if ((s.x - player.x) ** 2 + (s.z - player.z) ** 2 < 0.5) { hurtPlayer(s.dmg); s.life = 0; } if (s.life <= 0) eshots.splice(i, 1); }
}
// ---------------- enemies ----------------
function spawnPos(rad) { for (let k = 0; k < 10; k++) { const a = R() * TAU, r = rad + R() * 3; const x = player.x + Math.sin(a) * r, z = player.z + Math.cos(a) * r; if (x < 5 || z < 5 || x > W - 5 || z > W - 5) continue; const c = (z | 0) * W + (x | 0); if (blocked[c] || fdist[c] < 0) continue; return [x, z]; } return null; }
const viewRad = () => Math.max(13, camDist * 0.42 * Math.max(1, camera.aspect));
function hpMul() { const t = run.t; return 1 + t / 300 + (t / 600) ** 2; }
function spawnEnemy(type, pos, elite = false) { if (!pos) return null; const d = ENEMIES[type]; const hp = d.hp * hpMul() * (elite ? 14 : 1);
  const e = { type, x: pos[0], z: pos[1], vx: 0, vz: 0, kx: 0, kz: 0, hp, maxHp: hp, spd: d.spd * (0.9 + R() * 0.2) * (elite ? 0.9 : 1), dmg: d.dmg * (1 + run.t / 900) * (elite ? 1.6 : 1), r: d.r * (elite ? 1.7 : 1), fly: d.fly, ph: R() * 6, face: 0, flash: 0, slow: 0, freeze: 0, elite, scale: elite ? 1.8 : 1, h: (ETYPE[type].h + (ETYPE[type].fly || 0)) * (elite ? 1.8 : 1), px: pos[0], pz: pos[1], aph: R() * 6, _fl: false, dead: false, boss: null };
  enemies.push(e); return e; }
function spawnBoss(id) { const d = BOSSES[id]; const pos = spawnPos(viewRad() - 3) || [clamp(player.x + 8, 6, W - 6), player.z]; const model = makeChar(id === 'warden' ? 'b_warden' : 'b_drake', { simple: true, loco: id === 'warden' ? 'walk' : 'fly' }); scene.add(model);
  const hp = d.hp * (1 + run.t / 900); const e = { type: id === 'warden' ? 'knight' : 'imp', boss: id, x: pos[0], z: pos[1], px: pos[0], pz: pos[1], aph: 0, _fl: false, dead: false, vx: 0, vz: 0, kx: 0, kz: 0, hp, maxHp: hp, spd: d.spd, dmg: d.dmg, r: d.r, fly: id === 'drake', ph: 0, face: 0, flash: 0, slow: 0, freeze: 0, model, atk: 3, charge: 0, h: id === 'drake' ? 3.4 : 4.4 };
  enemies.push(e); run.boss = e; $('#bossname').textContent = d.name; $('#bossbar').classList.remove('hide'); toast(d.name + ' has arrived!'); sfx('roar'); }
let sepE = null; const sepCb = (o, dx, dz) => { const e = sepE; if (o === e || o.boss) return; const d = Math.sqrt(dx * dx + dz * dz) || 0.01, ov = (e.r + o.r - d) * 0.5; if (ov > 0) { e.x -= dx / d * ov * 0.5; e.z -= dz / d * ov * 0.5; } };
function updEnemies(dt) {
  const vr = viewRad(); const far = vr * 2.1; const frozenAll = run.freezeT > 0;
  for (let ii = 0; ii < enemies.length; ii++) { const e = enemies[ii]; if (e.dead) continue; e.flash -= dt;
    if (frozenAll && !e.boss) { e.kx *= 0.8; e.kz *= 0.8; continue; }
    if (e.freeze > 0) { e.freeze -= dt; continue; }
    const dx = player.x - e.x, dz = player.z - e.z; const d = Math.sqrt(dx * dx + dz * dz) || 1;
    if (d > far && !e.boss) { const p = spawnPos(vr); if (p) { e.x = p[0]; e.z = p[1]; } continue; }
    let mx = dx / d, mz = dz / d;
    if (!e.fly && d > 2.5) { const c = (e.z | 0) * W + (e.x | 0); if (fdist[c] > 0) { mx = fdx[c] * 0.8 + mx * 0.2; mz = fdz[c] * 0.8 + mz * 0.2; } }
    let spd = e.spd * (e.slow > 0 ? 0.5 : 1); e.slow -= dt;
    if (e.boss) { bossAI(e, dt, dx, dz, d); if (e.charge > 0) spd = 0; }
    e.vx += (mx * spd - e.vx) * Math.min(1, dt * 8); e.vz += (mz * spd - e.vz) * Math.min(1, dt * 8);
    e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; const dmp = Math.pow(0.0005, dt); e.kx *= dmp; e.kz *= dmp;
    if (Math.abs(e.vx) + Math.abs(e.vz) > 0.1) { const ta = Math.atan2(e.vx, e.vz); let da = ta - e.face; da = Math.atan2(Math.sin(da), Math.cos(da)); e.face += da * Math.min(1, dt * 10); }
    e.ph += dt * spd * 3.2;
    if (d < e.r + 0.45) { if (player.inv <= 0) run.hb[e.type] = (run.hb[e.type] || 0) + 1; hurtPlayer(e.dmg); }
  }
  for (let ii = 0; ii < enemies.length; ii++) { const e = enemies[ii]; if (e.dead) continue; if (!e.boss) { sepE = e; query(e.x, e.z, e.r, sepCb); }
    if (!e.fly) collide(e, e.r * 0.8); else { e.x = clamp(e.x, 3, W - 3); e.z = clamp(e.z, 3, W - 3); } }
  { let j = 0; for (let i = 0; i < enemies.length; i++) if (!enemies[i].dead) enemies[j++] = enemies[i]; enemies.length = j; }
}
function bossAI(e, dt, dx, dz, d) { e.atk -= dt; const id = e.boss;
  if (e.charge > 0) { e.charge -= dt; return; }
  if (e.atk > 0) return;
  if (id === 'warden') { const r = e.hp < e.maxHp / 2 ? 4.6 : 3.6; e.charge = 1.0; const tx = e.x + dx / d * Math.min(d, 2), tz = e.z + dz / d * Math.min(d, 2);
    teles.push({ x: tx, z: tz, r, t: 0, life: 1.0, fn: () => { spawnBoom(tx, tz, r, '#c8b8a0'); sfx('boom'); if ((player.x - tx) ** 2 + (player.z - tz) ** 2 < r * r) hurtPlayer(28); } }); e.atk = 4.5;
    if (!e.summoned && e.hp < e.maxHp / 2) { e.summoned = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spawnEnemy('skeleton', [clamp(e.x + Math.sin(a) * 4, 6, W - 6), clamp(e.z + Math.cos(a) * 4, 6, W - 6)]); } toast('The Warden calls his sentries!'); } }
  else if (R() < 0.6) { const a0 = Math.atan2(dx, dz); for (let i = -4; i <= 4; i++) { const a = a0 + i * 0.13; eshots.push({ x: e.x, z: e.z, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, dmg: 18, life: 1.6 }); } e.charge = 0.6; e.atk = 3.2; sfx('boom'); }
  else { for (let i = 0; i < 6; i++) { const tx = player.x + (R() - 0.5) * 9, tz = player.z + (R() - 0.5) * 9; teles.push({ x: tx, z: tz, r: 1.8, t: 0, life: 1.1, fn: () => { spawnBoom(tx, tz, 1.8, '#ff5a1a'); sfx('boom'); if ((player.x - tx) ** 2 + (player.z - tz) ** 2 < 3.3) hurtPlayer(24); } }); meteors.push({ x: tx, z: tz, t: 0, life: 1.1 }); } e.atk = 4; } }
function director(dt) {
  const t = run.t, m = Math.min(WAVES.length - 1, (t / 60) | 0); const [types, rate] = WAVES[m];
  run.spawnAcc += dt * rate * (isTouch ? 0.9 : 1) * (run.boss ? 0.6 : 1);
  const vr = viewRad();
  while (run.spawnAcc >= 1) { run.spawnAcc -= 1; if (enemies.length >= ECAP) break; spawnEnemy(types[(R() * types.length) | 0], spawnPos(vr)); }
  for (const ev of EVENTS) if (!run.ev[ev.at] && t >= ev.at) { run.ev[ev.at] = 1;
    if (ev.kind === 'ring') { for (let i = 0; i < ev.n; i++) { const a = i / ev.n * TAU; const x = player.x + Math.sin(a) * (vr - 2), z = player.z + Math.cos(a) * (vr - 2); if (x > 5 && z > 5 && x < W - 5 && z < W - 5 && (ENEMIES[ev.type].fly || !blocked[(z | 0) * W + (x | 0)])) spawnEnemy(ev.type, [x, z]); } toast('They surround you!'); }
    else { for (let i = 0; i < ev.n; i++) spawnEnemy(ev.type, spawnPos(vr)); toast('Rats pour from the cellars!'); } }
  if (t >= run.nextElite) { run.nextElite += 100; if (Math.abs(t - BOSSES.warden.at) > 30 && t < BOSSES.drake.at) { const e = spawnEnemy(types[types.length - 1], spawnPos(vr), true); if (e) toast('An elite ' + ENEMIES[e.type].name + ' appears!'); } }
  for (const id in BOSSES) if (!run.bossDone[id] && t >= BOSSES[id].at) { run.bossDone[id] = 1; spawnBoss(id); }
}
function updPickups(dt) {
  const mr = ST.magnet; for (let i = gems.length - 1; i >= 0; i--) { const g = gems[i]; g.t += dt; const dx = player.x - g.x, dz = player.z - g.z, d = Math.hypot(dx, dz);
    if (g.pull || d < mr) { g.pull = (g.pull || 0) + dt * 30; const s = Math.min(d, (6 + g.pull) * dt); g.x += dx / (d || 1) * s; g.z += dz / (d || 1) * s; }
    if (d < 0.5) { if (g.coin === 2) { run.hp = Math.min(ST.maxHp, run.hp + 20); burst(player.x, 1, player.z, '#ff5a6a', 10); sfx('coin'); } else if (g.coin) { run.coins += Math.round(g.v * ST.greed); run.count.coins = run.coins; sfx('coin'); } else { gainXp(g.v); sfx('gem'); } gems.splice(i, 1); } }
  for (let i = caskets.length - 1; i >= 0; i--) { const c = caskets[i]; c.t += dt; c.rays.rotation.y += dt * 0.6; c.g.children[0].position.y = Math.abs(Math.sin(c.t * 3)) * 0.15;
    if ((player.x - c.x) ** 2 + (player.z - c.z) ** 2 < 1.2) { scene.remove(c.g); caskets.splice(i, 1); openCasket(c.elite); break; } }
}
function gainXp(v) { run.xp += v * ST.xp; while (run.xp >= run.xpNext) { run.xp -= run.xpNext; run.lvl++; run.xpNext = XP_NEXT(run.lvl); run.pendingLv++; } }
function updPlayer(dt) {
  let ix = 0, iz = 0; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
  if (joy.on) { ix = joy.dx; iz = joy.dz; }
  { const k = Math.min(1, dt * 22); player.ix = (player.ix || 0) + (ix - (player.ix || 0)) * k; player.iz = (player.iz || 0) + (iz - (player.iz || 0)) * k; if (Math.abs(player.ix) < 0.01 && !ix) player.ix = 0; if (Math.abs(player.iz) < 0.01 && !iz) player.iz = 0; ix = player.ix; iz = player.iz; }
  const l = Math.hypot(ix, iz); const moving = l > 0.12; if (l > 1) { ix /= l; iz /= l; }
  const sp = ST.speed; player.vx = ix * sp; player.vz = iz * sp; player.x += player.vx * dt; player.z += player.vz * dt; collide(player, 0.38);
  if (moving) { const ta = Math.atan2(ix, iz); let da = ta - player.face; da = Math.atan2(Math.sin(da), Math.cos(da)); player.face += da * Math.min(1, dt * 14); }
  player.inv -= dt; run.hp = Math.min(ST.maxHp, run.hp + ST.regen * dt); run.furyT -= dt; run.freezeT -= dt;
  const m = player.model; { let da = player.face - m.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); m.rotation.y += da * Math.min(1, dt * 16); } player.moving = moving;
  if (player.swing > 0) player.swing -= dt;
  m.visible = !(player.inv > 0 && ((player.inv * 20) | 0) % 2);
}
function update(dt) {
  run.t += dt; ST = stats();
  flowT -= dt; if (flowT <= 0) { flowT = 0.2; updateFlow(); }
  updPlayer(dt); director(dt); rebuildGrid(); updWeapons(dt); updProjs(dt); updEnemies(dt); rebuildGrid(); updPickups(dt); checkQuests();
  if (run.pendingLv > 0 && mode === 'run') openLevelUp();
}
// ---------------- render sync ----------------
const FLASH = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const counts = {};
function syncEnemies(dt) {
  for (const t in EI) counts[t] = 0; let si = 0; shadows.count = ECAP + 20;
  for (let ii = 0; ii < enemies.length; ii++) { const e = enemies[ii]; if (e.dead) continue;
    const ex = e.px === undefined ? e.x : e.px + (e.x - e.px) * alpha, ez = e.pz === undefined ? e.z : e.pz + (e.z - e.pz) * alpha;
    if (e.boss) { const m = e.model; m.position.set(ex, 0, ez); m.rotation.y = e.face; const u = m.userData;
      if (e.boss === 'drake') m.position.y = 1.1 + 0.25 * Math.sin(time * 2);
      if (u.upd) u.upd(dt, true, e.charge > 0 || (e.atk !== undefined && e.atk < 0.3 && Math.hypot(player.x - e.x, player.z - e.z) < 4));
      const fl = e.flash > 0; if (fl !== e._fl) { e._fl = fl; m.traverse(o => { if (o.isMesh) o.material = fl ? FLASH : MATC; }); } continue; }
    const I = EI[e.type]; if (!I) continue; const T = I.T; const i = counts[e.type]++; const s = e.scale * (T.sc || 1); const sp = Math.sqrt(e.vx * e.vx + e.vz * e.vz);
    e.aph += dt / T.dur * (e.fly || !T.ref ? 1 : Math.max(0.45, Math.min(1.8, sp / T.ref)));
    const hov = e.fly ? (T.fly || 0) + 0.12 * Math.sin(e.ph * 2) : 0;
    _Q.setFromAxisAngle(_Y, e.face); _M.compose(_V.set(ex, hov, ez), _Q, _S.set(s, s, s));
    if (si < shadows.count) { _M2.compose(_V.set(ex, 0.03, ez), _Q.identity(), _S.set(e.r * 2.4, 1, e.r * 2.4)); shadows.setMatrixAt(si++, _M2); }
    const f = e.flash > 0 ? 3 : 0; _C.setRGB(1 + f, 1 + f, 1 + f); if (e.elite) _C.multiply(ELITE_TINT); if (e.freeze > 0 || run.freezeT > 0) _C.setRGB(0.6, 0.9, 1.6);
    I.im.setMatrixAt(i, _M); I.im.setColorAt(i, _C);
    { const K = I.K, arr = I.im.morphTexture.source.data.data, row = (K + 1) * i, u = (e.aph - Math.floor(e.aph)) * K, f = u | 0, a = u - f; arr[row] = 1; for (let k = 1; k <= K; k++) arr[row + k] = 0; arr[row + 1 + f] = 1 - a; arr[row + 1 + (f + 1) % K] += a; }
  }
  for (const t in EI) { const im = EI[t].im; im.count = counts[t]; im.visible = counts[t] > 0; if (!im.visible) continue; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.morphTexture.needsUpdate = true; }
  { const add = (x, z, r) => { if (si < shadows.count) { _M2.compose(_V.set(x, 0.03, z), _Q.identity(), _S.set(r, 1, r)); shadows.setMatrixAt(si++, _M2); } }; add(player.rx ?? player.x, player.rz ?? player.z, 0.9); for (const e of enemies) if (e.boss && !e.dead) add(e.x, e.z, e.r * 2.6); }
  shadows.count = si; shadows.instanceMatrix.needsUpdate = true;
}
function syncFx(time) {
  const P = { arrow: 0, fire: 0, shard: 0, eshot: 0, flask: 0, blade: 0, meteor: 0 };
  for (const p of projs) { const im = projMeshes[p.k]; if (!im || P[p.k] >= 390) continue; const a = p.lob ? 0 : Math.atan2(p.vx, p.vz); _M.compose(_V.set(p.x, p.y, p.z), _Q.setFromEuler(_E.set(p.lob ? time * 10 : 0, a, 0)), _S.set(1, 1, 1)); im.setMatrixAt(P[p.k]++, _M); }
  for (const s of eshots) { if (P.eshot >= 199) break; _M.compose(_V.set(s.x, 1.2, s.z), _Q.identity(), _S.set(1, 1, 1)); projMeshes.eshot.setMatrixAt(P.eshot++, _M); }
  for (const m of meteors) { if (P.meteor >= 39) break; const k = m.t / m.life; _M.compose(_V.set(m.x - 3 * (1 - k), 12 * (1 - k), m.z - 2 * (1 - k)), _Q.identity(), _S.set(1, 1, 1)); projMeshes.meteor.setMatrixAt(P.meteor++, _M); }
  if (run) { const w = run.w.orbit; if (w && w.on > 0 && w.o) for (let i = 0; i < Math.min(39, w.o.n); i++) { const a = w.ang + i / w.o.n * TAU; _M.compose(_V.set(player.x + Math.sin(a) * w.o.rad, 0.9, player.z + Math.cos(a) * w.o.rad), _Q.setFromEuler(_E.set(0, a + Math.PI / 2, 0)), _S.set(1.2, 1.2, 1.2)); projMeshes.blade.setMatrixAt(P.blade++, _M); } }
  for (const k in P) { projMeshes[k].count = P[k]; projMeshes[k].instanceMatrix.needsUpdate = true; }
  let fi = 0, fl = 0; for (const p of pools) { if (fi < 120) { _M.compose(_V.set(p.x, 0.07, p.z), _Q.identity(), _S.set(p.r * 2.1, 1, p.r * 2.1)); fireGlow.setMatrixAt(fi++, _M); }
    if (!p.seed) p.seed = 1 + Math.random() * 1000; const n = Math.min(12, Math.max(4, Math.round(p.r * p.r * 1.4)));
    for (let j = 0; j < n && fl < 500; j++) { const h1 = Math.sin(p.seed * (j + 1) * 12.9898) * 43758.5453, h2 = Math.sin(p.seed * (j + 1) * 78.233) * 12543.123; const a = (h1 - Math.floor(h1)) * TAU, d = Math.sqrt(h2 - Math.floor(h2)) * p.r * 0.85;
      const fk = 0.7 + 0.3 * Math.sin(time * 13 + j * 2.1) + 0.15 * Math.sin(time * 23 + j); const fade = Math.min(1, p.life * 2); const hh = (0.55 + 0.35 * ((j * 7) % 3) / 2) * fk * fade * (1 - d / p.r * 0.35);
      _M.compose(_V.set(p.x + Math.cos(a) * d, 0.05, p.z + Math.sin(a) * d), _FQ, _S.set(hh * 0.9, hh * 1.5, 1)); flames.setMatrixAt(fl++, _M); } }
  for (const p of projs) if (p.k === 'fire' && fl < 500) { _M.compose(_V.set(p.x, p.y - 0.2, p.z), _FQ, _S.set(0.45, 0.7, 1)); flames.setMatrixAt(fl++, _M); }
  flames.count = fl; flames.instanceMatrix.needsUpdate = true;
  fireGlow.count = fi; fireGlow.instanceMatrix.needsUpdate = true;
  let gi = 0, ci = 0, hi = 0; for (const g of gems) { if (g.coin === 2) { if (hi < 60) { _M.compose(_V.set(g.x, 0.5 + Math.sin(g.t * 3) * 0.1, g.z), _Q.setFromAxisAngle(_Y, g.t * 2), _S.set(1.3, 1.3, 1.3)); heartMesh.setMatrixAt(hi++, _M); } } else if (g.coin) { if (ci < 200) { _M.compose(_V.set(g.x, 0.35 + Math.sin(g.t * 3) * 0.08, g.z), _Q.setFromAxisAngle(_Y, g.t * 3), _S.set(1, 1, 1)); coinMesh.setMatrixAt(ci++, _M); } }
    else if (gi < 700) { const sc = g.v >= 20 ? 1.7 : g.v >= 5 ? 1.3 : 1; _M.compose(_V.set(g.x, 0.4 + Math.sin(g.t * 3) * 0.1, g.z), _Q.setFromAxisAngle(_Y, g.t * 2), _S.set(sc, sc, sc)); gemMesh.setMatrixAt(gi, _M); gemMesh.setColorAt(gi, _C.set(g.v >= 20 ? '#ff4a4a' : g.v >= 5 ? '#4aff7a' : '#4ab0ff')); gi++; } }
  gemMesh.count = gi; gemMesh.instanceMatrix.needsUpdate = true; if (gemMesh.instanceColor) gemMesh.instanceColor.needsUpdate = true; coinMesh.count = ci; coinMesh.instanceMatrix.needsUpdate = true; heartMesh.count = hi; heartMesh.instanceMatrix.needsUpdate = true;
  let ti = 0; for (const t of teles) { if (ti >= 39) break; const s = t.r * 2 * Math.min(1, t.t / t.life * 1.5); _M.compose(_V.set(t.x, 0.07, t.z), _Q.identity(), _S.set(s, 1, s)); teleMesh.setMatrixAt(ti++, _M); } teleMesh.count = ti; teleMesh.instanceMatrix.needsUpdate = true;
}
function drawHits(dt) { fxc.setTransform(DPR, 0, 0, DPR, 0, 0); fxc.clearRect(0, 0, innerWidth, innerHeight); if (!run || mode === 'menu') return; fxc.textAlign = 'center'; fxc.lineJoin = 'round';
  for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; h.t += dt; if (h.t > 0.7) { hits.splice(i, 1); continue; } _V.set(h.x, h.y * 0.6 + h.t * 0.4, h.z).project(camera); const x = (_V.x + 1) / 2 * innerWidth, y = (1 - _V.y) / 2 * innerHeight;
    const a = Math.min(1, (0.7 - h.t) * 4); fxc.globalAlpha = a; const r = h.crit ? 10 : 8.5; fxc.fillStyle = h.crit ? '#7a0000' : '#b00a0a'; fxc.strokeStyle = '#2a0000'; fxc.lineWidth = 1.5;
    fxc.beginPath(); for (let k = 0; k < 10; k++) { const an = k / 10 * TAU, rr = r * (k % 2 ? 0.86 : 1); fxc.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } fxc.closePath(); fxc.fill(); fxc.stroke();
    fxc.font = h.crit ? '12px Pix, monospace' : '11px Pix, monospace'; fxc.textBaseline = 'middle'; fxc.fillStyle = '#000'; fxc.fillText(h.v, x + 1, y + 1.5); fxc.fillStyle = '#fff'; fxc.fillText(h.v, x, y + 0.5); }
  fxc.globalAlpha = 1;
  for (const e of enemies) { if (!e.elite || e.dead) continue; _V.set(e.x, e.h + 0.5, e.z).project(camera); const x = (_V.x + 1) / 2 * innerWidth, y = (1 - _V.y) / 2 * innerHeight; fxc.fillStyle = '#000'; fxc.fillRect(x - 21, y - 1, 42, 6); fxc.fillStyle = '#c01a10'; fxc.fillRect(x - 20, y, 40, 4); fxc.fillStyle = '#2ae02a'; fxc.fillRect(x - 20, y, 40 * Math.max(0, e.hp / e.maxHp), 4); }
  _V.set(player.rx ?? player.x, 2.7, player.rz ?? player.z).project(camera); const x = (_V.x + 1) / 2 * innerWidth, y = (1 - _V.y) / 2 * innerHeight; fxc.fillStyle = '#000'; fxc.fillRect(x - 12, y - 1, 24, 5); fxc.fillStyle = '#c01a10'; fxc.fillRect(x - 11, y, 22, 3); fxc.fillStyle = '#2ae02a'; fxc.fillRect(x - 11, y, 22 * Math.max(0, run.hp / ST.maxHp), 3);
}
let camT = 0; const camF = { x: 0, z: 0, d: 24 };
function updCamera(dt) {
  const wantOff = (mode === 'menu' || !run) && camera.aspect > 1.3; if (wantOff !== !!camera.view?.enabled) { if (wantOff) camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.2, 0, innerWidth, innerHeight); else camera.clearViewOffset(); }
  if (mode === 'menu' || !run) { camT += dt * 0.25; const cx = SPAWN.x + 0.5, cz = SPAWN.z + 0.5, r = camera.aspect > 1.3 ? 5.6 : 6.4, a = 0.35 + Math.sin(camT) * 0.25; camera.position.set(cx + Math.sin(a) * r, 2.6, cz + Math.cos(a) * r); camera.lookAt(cx, camera.aspect > 1.3 ? 1.25 : 0.55, cz); if (player.model) player.face = a * 0.6;
    sun.position.set(cx + 12, 30, cz + 8); sun.target.position.set(cx, 0, cz); return; }
  const tx = player.rx ?? player.x, tz = player.rz ?? player.z; if (Math.abs(camF.x - tx) + Math.abs(camF.z - tz) > 12) { camF.x = tx; camF.z = tz; } const k = 1 - Math.exp(-dt * 11); camF.x += (tx - camF.x) * k; camF.z += (tz - camF.z) * k; camF.d += (camDist - camF.d) * (1 - Math.exp(-dt * 6));
  const d = camF.d; camera.position.set(camF.x, d * 0.87, camF.z + d * 0.5); camera.lookAt(camF.x, 0, camF.z);
  sun.position.set(camF.x - 12, 26, camF.z - 9); sun.target.position.set(camF.x, 0, camF.z);
}
const mmc = $('#mm').getContext('2d'); const mmImg = world.minimap;
function drawMinimap() { const s = 240, k = 448 / W, view = 34; mmc.save(); mmc.clearRect(0, 0, s, s); mmc.beginPath(); mmc.arc(s / 2, s / 2, s / 2, 0, TAU); mmc.clip(); mmc.fillStyle = '#0c1406'; mmc.fillRect(0, 0, s, s);
  const sc = s / view; mmc.drawImage(mmImg, (player.x - view / 2) * k, (player.z - view / 2) * k, view * k, view * k, 0, 0, s, s);
  const P = (x, z) => [(x - player.x) * sc + s / 2, (z - player.z) * sc + s / 2];
  let n = 0; for (const e of enemies) { if (n++ > 220) break; const [x, y] = P(e.x, e.z); if (x < 0 || y < 0 || x > s || y > s) continue; const r = e.boss ? 9 : e.elite ? 6 : 3; mmc.fillStyle = e.boss || e.elite ? '#ffb21a' : '#ff2a1a'; mmc.fillRect(x - r / 2, y - r / 2, r, r); }
  for (const c of caskets) { const [x, y] = P(c.x, c.z); mmc.fillStyle = '#ffe14a'; mmc.beginPath(); mmc.arc(x, y, 6, 0, TAU); mmc.fill(); }
  mmc.translate(s / 2, s / 2); mmc.rotate(-player.face + Math.PI); mmc.fillStyle = '#fff'; mmc.strokeStyle = '#000'; mmc.lineWidth = 2; mmc.beginPath(); mmc.moveTo(0, -10); mmc.lineTo(7, 8); mmc.lineTo(-7, 8); mmc.closePath(); mmc.stroke(); mmc.fill(); mmc.restore(); }
function fmt(t) { t = Math.max(0, t | 0); return ((t / 60) | 0) + ':' + String(t % 60).padStart(2, '0'); }
function slotHTML(ic, col, lv, evo) { const rc = !ic ? '' : evo ? ' r4' : lv >= 7 ? ' r3' : lv >= 5 ? ' r2' : lv >= 3 ? ' r1' : ' r0'; return `<div class="slot${rc}${evo ? ' evo' : ''}">${ic ? icon(ic, col) : ''}${lv ? `<span class="lv">${lv}</span>` : ''}</div>`; }
function renderSlots() { let h = ''; for (let i = 0; i < 8; i++) { const id = run.wOrder[i]; if (id) { const w = run.w[id]; const d = w.evo ? EVOS[WEAPONS[id].evo] : WEAPONS[id]; h += slotHTML(d.icon, d.color, w.evo ? '★' : w.lv, w.evo); } else h += slotHTML(); } $('#wslots').innerHTML = h;
  h = ''; for (let i = 0; i < 8; i++) { const id = run.pOrder[i]; h += id ? slotHTML(PASSIVES[id].icon, null, run.pas[id]) : slotHTML(); } $('#pslots').innerHTML = h;
  h = ''; for (let i = 0; i < 4; i++) { const it = run.items[i]; h += `<div class="slot" data-i="${i}"><span class="k">${i + 1}</span>${it ? icon(ITEMS[it].icon) : ''}</div>`; } $('#items').innerHTML = h; }
let hudT = 0, qOpen = innerWidth > 700 && innerHeight > 520, dOpen = false;
const HC = {}; const hel = id => HC[id] || (HC[id] = document.getElementById(id));
function hText(id, v) { const e = hel(id); if (e._v !== v) { e._v = v; e.textContent = v; } }
function hW(id, f) { const v = Math.round(Math.max(0, Math.min(1, f)) * 400); const e = hel(id); if (e._w !== v) { e._w = v; e.style.transform = 'scaleX(' + (v / 400) + ')'; } }
function hHTML(id, v) { const e = hel(id); if (e._h !== v) { e._h = v; e.innerHTML = v; } }
let hudFast = 0, mmT = 0;
function updHud(dt) { hudT -= dt; hudFast -= dt; mmT -= dt; if (mmT <= 0) { mmT = 0.1; drawMinimap(); }
  if (hudFast <= 0) { hudFast = 1 / 15; hW('hpfill', Math.max(0, run.hp) / ST.maxHp); hText('hptxt', Math.ceil(Math.max(0, run.hp)) + ' / ' + ST.maxHp); hW('xpfill', run.xp / run.xpNext); hText('timer', fmt(run.t)); if (run.boss && !run.boss.dead) hW('bossfill', Math.max(0, run.boss.hp) / run.boss.maxHp); }
  if (hudT > 0) return; hudT = 0.25; hText('lvl', 'Level ' + run.lvl); hText('kills', '' + run.kills); hText('coins', '' + run.coins);
  hHTML('qlist', qOpen ? QUESTS.map(q => { const v = Math.min(q.goal, run.count[q.key] || 0); return `<div class="q ${v >= q.goal ? 'done' : v > 0 ? 'prog' : ''}">${q.name} ${v} / ${q.goal}</div>`; }).join('') : '');
  let tot = 0; for (const k in run.dmg) tot += run.dmg[k]; const dps = run.wOrder.reduce((a, id) => a + (run.dmg[id] || 0) / Math.max(1, run.t - run.w[id].got), 0); hText('dpsv', '' + Math.round(dps));
  if (dOpen) hHTML('dpanel', '<div class="r" style="color:var(--gold)"><span></span><span></span><span>Share</span><span>DPS</span><span>Total</span></div>' + run.wOrder.map(id => { const w = run.w[id]; const d = w.evo ? EVOS[WEAPONS[id].evo] : WEAPONS[id]; const v = run.dmg[id] || 0; const sh = tot ? v / tot : 0;
    return `<div class="r">${icon(d.icon, d.color)}<div>${d.name}<div class="b"><div style="width:${sh * 100}%"></div></div></div><span>${Math.round(sh * 100)}%</span><span>${Math.round(v / Math.max(1, run.t - w.got))}</span><span>${v > 9999 ? (v / 1000).toFixed(1) + 'k' : v}</span></div>`; }).join(''));
  regionCheck(); }
let curRegion = '';
function regionCheck() { let n = ''; for (const r of REGIONS) if (Math.hypot(player.x - r.x, player.z - r.z) < r.r) { n = r.name; break; } if (n && n !== curRegion) { const el = $('#region'); el.textContent = n; el.style.opacity = 1; clearTimeout(el._t); el._t = setTimeout(() => el.style.opacity = 0, 1800); } if (n) curRegion = n; }
function toast(msg) { const d = document.createElement('div'); d.className = 'toast panel'; d.textContent = msg; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 3000); }
$('#qhead').onclick = () => { qOpen = !qOpen; hudT = 0; }; $('#dhead').onclick = () => { dOpen = !dOpen; $('#dpanel').classList.toggle('hide', !dOpen); $('#dpanel').classList.add('panel'); hudT = 0; };
$('#pausebtn').onclick = () => { if (mode === 'run') openPause(); };
$('#zoombtn').onclick = e => { e.stopPropagation(); toggleZoom(); $('#zoombtn').classList.toggle('in', !zoomOut); };
$('#items').addEventListener('pointerdown', e => { const s = e.target.closest('.slot'); if (s) { e.stopPropagation(); useItem(+s.dataset.i); } });
function checkQuests() { for (const q of QUESTS) { if (run.qdone[q.id]) continue; if ((run.count[q.key] || 0) >= q.goal) { run.qdone[q.id] = 1; run.coins += q.reward; meta.quests[q.id] = (meta.quests[q.id] || 0) + 1; meta.questTotal = (meta.questTotal || 0) + 1; toast(`Quest complete: ${q.name}! +${q.reward} coins`); sfx('lvl'); } } }
function useItem(i) { if (mode !== 'run') return; const it = run.items[i]; if (!it) return; run.items[i] = null; applyItem(it); renderSlots(); }
function applyItem(it) { if (it === 'keg') blast(player.x, player.z, 6.5, 250 * (1 + run.t / 300), 'keg'); else if (it === 'draught') { run.hp = Math.min(ST.maxHp, run.hp + ST.maxHp / 2); burst(player.x, 1, player.z, '#ff4a5a', 20); }
  else if (it === 'rime') { run.freezeT = 5; for (const e of enemies) if (!e.boss) e.freeze = 5; toast('Everything freezes!'); } else if (it === 'lode') { for (const g of gems) if (g.coin !== 2) g.pull = 1; } else if (it === 'fury') { run.furyT = 12; toast('Fury!'); } }
// ---------------- modals ----------------
const scr = $('#screen'); const setScreen = (html, dim = true) => { scr.innerHTML = html; scr.classList.toggle('dim', dim); };
let modalKeys = null;
function rollRarity() { const r = R() * (0.9 + 0.1 * ST.luck); return r > 0.96 ? 'epic' : r > 0.8 ? 'rare' : 'common'; }
function buildCards() { const opts = []; const wc = run.wOrder.length, pc = run.pOrder.length;
  for (const id of run.wOrder) { const w = run.w[id]; if (!w.evo && w.lv < 8) opts.push({ k: 'wup', id, wgt: 3 }); }
  if (wc < 8) for (const id in WEAPONS) if (!run.w[id]) opts.push({ k: 'wnew', id, wgt: 1.6 });
  for (const id of run.pOrder) if (run.pas[id] < 5) opts.push({ k: 'pup', id, wgt: 2 });
  if (pc < 8) for (const id in PASSIVES) if (!run.pas[id]) opts.push({ k: 'pnew', id, wgt: 1.2 });
  const out = []; while (out.length < 3 && opts.length) { const tot = opts.reduce((a, o) => a + o.wgt, 0); let r = R() * tot, j = 0; for (; j < opts.length; j++) { r -= opts[j].wgt; if (r <= 0) break; } j = Math.min(j, opts.length - 1); out.push({ ...opts[j], rar: rollRarity() }); opts.splice(j, 1); }
  if (out.length < 3) out.push({ k: 'heal', rar: 'common' }); if (out.length < 3) out.push({ k: 'gold', rar: 'common' }); return out; }
function cardHTML(c, i) { let ic, col, name, tag = '', desc, extra = '';
  const bonus = c.rar === 'epic' ? 2 : c.rar === 'rare' ? 1 : 0;
  if (c.k === 'wnew' || c.k === 'wup') { const d = WEAPONS[c.id]; ic = d.icon; col = d.color; name = d.name; const lv = c.k === 'wnew' ? 0 : run.w[c.id].lv; const to = Math.min(8, lv + 1 + bonus); tag = c.k === 'wnew' ? 'New!' + (bonus ? ' Lv ' + to : '') : 'Lv ' + to;
    desc = c.k === 'wnew' ? d.desc : d.lv.slice(lv - 1, to - 1).join(', '); extra = `Evolves with ${PASSIVES[d.with].name} into ${EVOS[d.evo].name}`; }
  else if (c.k === 'pnew' || c.k === 'pup') { const d = PASSIVES[c.id]; ic = d.icon; name = d.name; tag = c.k === 'pnew' ? 'New!' : 'Lv ' + Math.min(5, run.pas[c.id] + 1 + bonus); desc = d.desc + (bonus ? ` (x${1 + bonus})` : ''); const ev = Object.values(WEAPONS).find(w => w.with === c.id); if (ev) extra = 'Evolves the ' + ev.name; }
  else if (c.k === 'heal') { ic = 'potion'; name = 'Hearty Stew'; desc = 'Restore 40% hitpoints.'; } else { ic = 'coin'; name = 'Coin Pouch'; desc = '+30 coins.'; }
  return `<div class="card ${c.rar}" data-i="${i}"><div class="n">${i + 1}</div>${icon(ic, col)}<div><span class="r">${c.rar[0].toUpperCase() + c.rar.slice(1)}</span><div class="t">${name} <i>${tag}</i></div><div class="d">${desc}</div>${extra ? `<div class="e">${extra}</div>` : ''}</div></div>`; }
let curCards = null;
function openLevelUp() { mode = 'level'; sfx('lvl'); curCards = buildCards(); drawLevelUp(); }
function drawLevelUp() { setScreen(`<div class="modal panel"><h2>Congratulations, you've grown stronger!</h2><div class="sub">You are now level ${run.lvl - run.pendingLv + 1}. Choose a reward:</div>${curCards.map(cardHTML).join('')}
  <div class="btnrow"><button class="btn" id="rr" ${run.rerolls ? '' : 'disabled'}>R Reroll (${run.rerolls} left)</button><button class="btn" id="sk">X Skip (+8 coins)</button></div></div>`);
  scr.querySelectorAll('.card').forEach(el => el.onclick = () => pickCard(+el.dataset.i)); $('#rr').onclick = reroll; $('#sk').onclick = skip;
  modalKeys = k => { if (k >= '1' && k <= '3') pickCard(+k - 1); if (k === 'r' || k === 'R') reroll(); if (k === 'x' || k === 'X') skip(); }; }
function skip() { run.coins += 8; closeLevel(); }
function reroll() { if (!run.rerolls) return; run.rerolls--; curCards = buildCards(); drawLevelUp(); }
function pickCard(i) { const c = curCards[i]; if (!c) return; const bonus = c.rar === 'epic' ? 2 : c.rar === 'rare' ? 1 : 0;
  if (c.k === 'wnew') addWeapon(c.id, 1 + bonus); else if (c.k === 'wup') run.w[c.id].lv = Math.min(8, run.w[c.id].lv + 1 + bonus);
  else if (c.k === 'pnew') { run.pas[c.id] = Math.min(5, 1 + bonus); run.pOrder.push(c.id); } else if (c.k === 'pup') run.pas[c.id] = Math.min(5, run.pas[c.id] + 1 + bonus);
  else if (c.k === 'heal') run.hp = Math.min(ST.maxHp, run.hp + ST.maxHp * 0.4); else run.coins += 30;
  closeLevel(); }
function closeLevel() { run.pendingLv--; ST = stats(); renderSlots(); modalKeys = null; setScreen('', false); mode = 'run'; if (run.pendingLv > 0) openLevelUp(); }
function addWeapon(id, lv = 1) { run.w[id] = { lv, cd: 0.3, evo: false, got: run.t }; run.wOrder.push(id); }
function evoCandidate() { for (const id of run.wOrder) { const w = run.w[id]; if (!w.evo && w.lv >= 8 && run.pas[WEAPONS[id].with]) return id; } return null; }
function claimModal(ic, col, title, sub, go) { setScreen(`<div class="modal panel"><div class="rays gold">${icon(ic, col)}</div><div class="big-name gold">${title}</div><div class="sub">${sub}</div><div class="btnrow"><button class="btn green big" id="ok">1 Claim</button></div></div>`);
  const f = () => { go(); closeCasket(); }; $('#ok').onclick = f; modalKeys = k => { if (k === '1' || k === ' ' || k === 'Enter') f(); }; }
function openCasket(elite) { mode = 'casket'; sfx('lvl'); const evo = elite && evoCandidate();
  if (evo) { const e = EVOS[WEAPONS[evo].evo]; return claimModal(e.icon, e.color, e.name, `EVOLUTION! Your ${WEAPONS[evo].name} transforms.<br>${e.desc}`, () => { run.w[evo].evo = true; toast(e.name + ' awakened!'); }); }
  if (elite) { const up = run.wOrder.filter(id => !run.w[id].evo && run.w[id].lv < 8); if (up.length && R() < 0.65) { const id = up[(R() * up.length) | 0]; const d = WEAPONS[id]; const n = Math.min(8 - run.w[id].lv, 1 + (R() < 0.4 ? 1 : 0));
      return claimModal(d.icon, d.color, `${d.name} +${n}`, `Treasure! Your ${d.name} grows to level ${run.w[id].lv + n}.`, () => { run.w[id].lv += n; }); } }
  const pool = ['keg', 'keg', 'draught', 'draught', 'lode', 'rime', 'fury']; const it = pool[(R() * pool.length) | 0]; const d = ITEMS[it]; const free = run.items.indexOf(null);
  setScreen(`<div class="modal panel"><div class="rays">${icon(d.icon)}</div><div class="big-name">${d.name}</div><div class="sub" style="color:#5aff5a">${d.rarity.toUpperCase()}!</div><div class="det"><b>${d.name}</b> - ${d.desc}<br><span style="opacity:.7">Kept items are used with 1-4 or by tapping their slot.</span></div>
    <div class="btnrow"><button class="btn green" id="keep" ${free < 0 ? 'disabled' : ''}>1 Keep</button><button class="btn" id="use">2 Use now</button><button class="btn" id="sell">3 Sell (${d.sell} coins)</button></div></div>`);
  const keep = () => { if (free < 0) return; run.items[free] = it; closeCasket(); }, use = () => { closeCasket(); applyItem(it); }, sell = () => { run.coins += d.sell; closeCasket(); };
  $('#keep').onclick = keep; $('#use').onclick = use; $('#sell').onclick = sell; modalKeys = k => { if (k === '1') keep(); if (k === '2') use(); if (k === '3') sell(); }; }
function closeCasket() { modalKeys = null; setScreen('', false); mode = 'run'; ST = stats(); renderSlots(); }
function resume() { setScreen('', false); mode = 'run'; modalKeys = null; }
function openPause() { mode = 'pause'; joy.on = false; $('#joy').classList.add('hide'); setScreen(`<div class="modal panel"><h2>Paused</h2><div class="sub">${fmt(run.t)} survived - Level ${run.lvl} - ${run.kills} foes slain</div><div class="btnrow"><button class="btn big green" id="res">Resume</button><button class="btn big" id="snd">Sound: ${meta.sound ? 'On' : 'Off'}</button><button class="btn big" id="quit">Retreat</button></div></div>`);
  $('#res').onclick = resume; $('#snd').onclick = () => { meta.sound = !meta.sound; saveMeta(); openPause(); }; $('#quit').onclick = () => endRun(false, true);
  modalKeys = k => { if (k === 'Escape' || k === 'p') resume(); }; }
function endRun(win, quit) { if (!run || mode === 'over') return; mode = 'over'; modalKeys = null; joy.on = false; $('#joy').classList.add('hide');
  meta.runs++; meta.coins += run.coins; if (win) meta.wins++; meta.best = Math.max(meta.best, run.t | 0); meta.bestLvl = Math.max(meta.bestLvl, run.lvl); saveMeta();
  const rows = run.wOrder.map(id => { const w = run.w[id]; const d = w.evo ? EVOS[WEAPONS[id].evo] : WEAPONS[id]; return `<tr><td>${d.name} ${w.evo ? '★' : 'Lv ' + w.lv}</td><td>${run.dmg[id] || 0} dmg</td></tr>`; }).join('');
  setScreen(`<div class="modal panel"><h2>${win ? 'Victory! Cindermaw is slain.' : quit ? 'You retreated.' : 'Oh dear, you have fallen!'}</h2><div class="sub">${win ? 'Emberkeep is saved... for now.' : 'Your coins are kept. Spend them in the Armoury.'}</div>
    <table class="res" style="margin:0 auto"><tr><td>Time survived</td><td>${fmt(run.t)}</td></tr><tr><td>Level</td><td>${run.lvl}</td></tr><tr><td>Foes slain</td><td>${run.kills}</td></tr><tr><td>Coins earned</td><td>${run.coins}</td></tr><tr><td>Quests completed</td><td>${Object.keys(run.qdone).length}</td></tr>${rows}</table>
    <div class="btnrow"><button class="btn big green" id="again">Fight again</button><button class="btn big" id="menu">Main menu</button></div></div>`);
  $('#again').onclick = () => startRun(); $('#menu').onclick = () => toMenu(); }
// ---------------- run lifecycle ----------------
function clearRun() { for (const e of enemies) if (e.model) scene.remove(e.model); for (const c of caskets) scene.remove(c.g); for (const f of fxList) scene.remove(f.m); fxList.length = 0; enemies = []; projs = []; eshots = []; gems = []; pools = []; caskets = []; teles = []; hits = []; meteors = []; auraMesh.visible = false; $('#bossbar').classList.add('hide'); syncEnemies(0); }
function startRun() { unlockAudio(); clearRun(); const cls = CLASSES.find(c => c.id === meta.cls) || CLASSES[0]; makePlayer(cls);
  player.x = SPAWN.x + 0.5; player.z = SPAWN.z + 0.5; player.face = 0; player.inv = 0; flowCell = -1;
  run = { cls, t: 0, kills: 0, coins: 0, lvl: 1, xp: 0, xpNext: XP_NEXT(1), pendingLv: 0, w: {}, wOrder: [], pas: {}, pOrder: [], items: [null, null, null, null], rerolls: 1 + U('reroll'), dmg: {}, count: {}, qdone: {}, ev: {}, bossDone: {}, nextElite: 100, spawnAcc: 0, furyT: 0, freezeT: 0, hp: 1, boss: null, hb: {} };
  addWeapon(cls.weapon); ST = stats(); run.hp = ST.maxHp; updateFlow(); renderSlots(); setScreen('', false); $('#hud').classList.remove('hide'); mode = 'run'; curRegion = ''; hudT = 0; }
// ---------------- menus ----------------
function toMenu() { clearRun(); run = null; mode = 'menu'; $('#hud').classList.add('hide'); const cls = CLASSES.find(c => c.id === meta.cls) || CLASSES[0]; makePlayer(cls); player.x = SPAWN.x + 0.5; player.z = SPAWN.z + 0.5; player.model.position.set(player.x, 0, player.z); player.model.rotation.y = 0.4;
  setScreen(`<div class="title"><h1>Emberkeep</h1><p>Survive fifteen minutes and slay the Ember Drake. Quests and victories unlock new adventurers.</p></div>
  <div class="mainmenu panel"><div class="row"><button class="btn big" id="play">Play</button></div>
  <div class="grid5"><button class="tile" id="arm">${icon('plate')}Armoury</button><button class="tile" id="qs">${icon('scroll')}Quests</button><button class="tile" id="hw">${icon('tome')}How to play</button><button class="tile" id="snd">${icon('bolt', '#ffe14a')}Sound ${meta.sound ? 'on' : 'off'}</button></div>
  <div class="metaline"><span style="color:var(--yel)">${meta.coins} coins</span><span>Runs ${meta.runs}</span><span>Wins ${meta.wins}</span><span>Best ${fmt(meta.best)}</span></div></div>
  <div class="hint">${isTouch ? 'Drag anywhere to move. Weapons fire on their own.' : 'WASD to move - weapons fire on their own - Esc to pause'}</div>`, false);
  $('#play').onclick = openSelect; $('#arm').onclick = openArmoury; $('#qs').onclick = openQuestLog; $('#hw').onclick = openHelp; $('#snd').onclick = () => { meta.sound = !meta.sound; saveMeta(); toMenu(); }; modalKeys = k => { if (k === 'Enter') openSelect(); }; }
function openSelect() { unlockAudio(); const cur = CLASSES.find(c => c.id === meta.cls) || CLASSES[0];
  setScreen(`<div class="sel"><div class="panel left"><h2>Adventurer</h2><div class="cls">${CLASSES.map(c => `<button class="tile ${c.id === cur.id ? 'on' : ''} ${classUnlocked(c) ? '' : 'lock'}" data-c="${c.id}">${icon(WEAPONS[c.weapon].icon, WEAPONS[c.weapon].color)}${c.name}</button>`).join('')}</div>
    <div class="det"><b>${cur.name}</b> <span style="opacity:.7">${cur.type}</span><br>${cur.desc}<br><span style="color:#5aff5a">${cur.perk}</span>${CLASSES.filter(c => !classUnlocked(c)).map(c => `<br><span style="opacity:.6">Locked: ${c.name} - ${c.unlock}</span>`).join('')}</div></div>
    <div class="panel right"><h2>Map</h2><div class="maps">${MAPS.map(m => `<button class="tile ${m.id === 'emberkeep' ? 'on' : ''} ${m.soon ? 'lock' : ''}" ${m.soon ? 'disabled' : ''}>${m.name}<br><span style="font-size:10px;opacity:.7">${m.act}${m.soon ? ' - coming soon' : ''}</span></button>`).join('')}</div>
    <div class="det"><b>${MAPS[0].name}</b><br>${MAPS[0].desc}<br><span style="color:var(--yel)">Elite: Sir Varric, the Hollow Warden<br>Boss: Cindermaw the Ember Drake</span></div>
    <div class="selbar"><button class="btn" id="back">Back</button><button class="btn big green" id="go">Enter Emberkeep</button></div></div></div>`, true);
  scr.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = CLASSES.find(x => x.id === b.dataset.c); if (!classUnlocked(c)) return; meta.cls = c.id; saveMeta(); makePlayer(c); player.model.position.set(player.x, 0, player.z); player.model.rotation.y = 0.4; openSelect(); });
  $('#back').onclick = toMenu; $('#go').onclick = startRun; modalKeys = k => { if (k === 'Enter') startRun(); if (k === 'Escape') toMenu(); }; }
const upCost = (u, r) => Math.round(u.cost * Math.pow(1.6, r));
function openArmoury() { setScreen(`<div class="modal panel"><h2>Armoury</h2><div class="sub">Permanent upgrades. You have <span style="color:var(--yel)">${meta.coins}</span> coins.</div><div class="up">${META.map(u => { const r = U(u.id), cost = upCost(u, r); return `<button class="tile" data-u="${u.id}" ${r >= u.max || meta.coins < cost ? 'disabled' : ''}><b>${u.name}</b> <span class="pips">${'■'.repeat(r)}${'□'.repeat(u.max - r)}</span><br>${u.desc}<br><span style="color:var(--yel)">${r >= u.max ? 'Maxed' : cost + ' coins'}</span></button>`; }).join('')}</div><div class="btnrow"><button class="btn" id="back">Back</button><button class="btn" id="ref">Refund all</button></div></div>`);
  scr.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const u = META.find(x => x.id === b.dataset.u); const r = U(u.id), cost = upCost(u, r); if (r < u.max && meta.coins >= cost) { meta.coins -= cost; meta.upg[u.id] = r + 1; saveMeta(); sfx('coin'); openArmoury(); } });
  $('#back').onclick = toMenu; $('#ref').onclick = () => { for (const u of META) { const r = U(u.id); for (let i = 0; i < r; i++) meta.coins += upCost(u, i); } meta.upg = {}; saveMeta(); openArmoury(); }; }
function openQuestLog() { setScreen(`<div class="modal panel"><h2>Quests</h2><div class="sub">Complete these during a run for coins. ${meta.questTotal || 0} completed so far.</div><table class="res" style="margin:0 auto">${QUESTS.map(q => `<tr><td>${q.name}</td><td>${q.goal} - ${q.reward}c ${meta.quests[q.id] ? '✔ x' + meta.quests[q.id] : ''}</td></tr>`).join('')}</table><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`); $('#back').onclick = toMenu; }
function openHelp() { setScreen(`<div class="modal panel"><h2>How to play</h2><div class="det">Move with ${isTouch ? 'a drag anywhere on screen (a joystick appears under your thumb)' : 'WASD or the arrow keys'}. Your weapons attack on their own.<br><br>Collect <b>experience shards</b> to level up, then pick one of three cards: new weapons, upgrades or passive relics. Max a weapon to level 8 and own its partner relic, then open an <b>elite casket</b> to evolve it.<br><br>Caskets can also hold consumables: keep up to four and use them with 1-4 or by tapping their slot.<br><br>The Hollow Warden arrives at 7:30. Cindermaw the Ember Drake descends at 14:00. Slay the drake to win.</div><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`); $('#back').onclick = toMenu; }
// ---------------- input ----------------
addEventListener('keydown', e => { keys[e.code] = true; if (modalKeys) { modalKeys(e.key); return; } if (mode === 'run') { if (e.key >= '1' && e.key <= '4') useItem(+e.key - 1); if (e.key === 'Escape' || e.key === 'p') openPause(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
const joyEl = $('#joy'), knob = $('#knob');
canvas.addEventListener('pointerdown', e => { unlockAudio(); if (mode !== 'run' || joy.on) return; joy = { on: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dz: 0 }; joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px'; joyEl.classList.remove('hide'); knob.style.transform = ''; });
addEventListener('pointermove', e => { if (!joy.on || e.pointerId !== joy.id) return; let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } joy.dx = dx / m; joy.dz = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
const endJoy = e => { if (e.pointerId !== joy.id) return; joy.on = false; joy.dx = joy.dz = 0; joyEl.classList.add('hide'); };
addEventListener('pointerup', endJoy); addEventListener('pointercancel', endJoy);
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'run') openPause(); });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
$('#hud').querySelectorAll('[data-ic]').forEach(el => el.innerHTML = icon(el.dataset.ic));
// ---------------- loop ----------------
let last = performance.now(), time = 0;
const STEP = 1 / 60; let acc = 0, alpha = 1, simSteps = 0;
function snap() { player.px = player.x; player.pz = player.z; for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; e.px = e.x; e.pz = e.z; } }
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt; const t0 = performance.now();
  if (mode === 'run') { acc += dt; let n = 0; while (acc >= STEP && n < 5 && mode === 'run') { snap(); update(STEP); acc -= STEP; n++; simSteps++; } if (acc > STEP) acc = 0; alpha = acc / STEP; } else alpha = 1;
  if (player.model) { const a = mode === 'run' ? alpha : 1, px = player.px ?? player.x, pz = player.pz ?? player.z; player.rx = px + (player.x - px) * a; player.rz = pz + (player.z - pz) * a; player.model.position.set(player.rx, 0, player.rz); }
  if (player.model && player.model.userData.upd && (mode === 'run' || mode === 'menu')) { player.model.userData.upd(dt, mode === 'run' && player.moving, player.atkReq); player.atkReq = false; }
  if (run) syncEnemies(mode === 'run' ? dt : 0);
  world.tick(dt);
  if (mode === 'run') { updParticles(dt); updFx(dt); }
  syncFx(time); updCamera(dt); renderer.render(scene, camera); if (mode === 'run') perf(dt); drawHits(mode === 'run' ? dt : 0); if (run && mode !== 'over') updHud(dt); PF.push(performance.now() - t0); }
const PF = { a: new Float32Array(600), i: 0, push(v) { this.a[this.i++ % 600] = v; } };
window.__game = { scene, boss(id) { spawnBoss(id); }, mkp(id) { makePlayer(CLASSES.find(c => c.id === id)); }, P: player, steps: () => simSteps, spawn(t, x, z, el) { return !!spawnEnemy(t, [x, z], !!el); }, dropCasket(x, z) { dropCasket(x, z, true); }, info() { return { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, geos: renderer.info.memory.geometries }; }, sim(n, dt) { for (let i = 0; i < n; i++) { if (mode === 'level') { const pr = c => ({ wup: 0, wnew: run.wOrder.length < 4 ? 1 : 3, pup: 2, pnew: 2, heal: 4, gold: 5 })[c.k]; let bi = 0; curCards.forEach((c, i) => { if (pr(c) < pr(curCards[bi])) bi = i; }); pickCard(bi); } if (mode === 'casket') { const b = document.querySelector('#ok') || document.querySelector('#use'); b && b.click(); } if (mode !== 'run') break; let ax = 0, az = 0; for (const e of enemies) { const dx = player.x - e.x, dz = player.z - e.z, d2 = dx * dx + dz * dz; if (d2 < 36) { ax += dx / d2; az += dz / d2; } } let gb = null, gd = 64; for (const g of gems) { const d = (g.x - player.x) ** 2 + (g.z - player.z) ** 2; if (d < gd) { gd = d; gb = g; } } if (gb) { const d = Math.sqrt(gd) || 1; ax += (gb.x - player.x) / d * 0.15; az += (gb.z - player.z) / d * 0.15; } ax += (56 - player.x) * 0.002; az += (64 - player.z) * 0.002; const l = Math.hypot(ax, az) || 1; joy.on = true; joy.dx = ax / l; joy.dz = az / l; update(dt); } joy.on = false; return { t: run.t | 0, mode, lvl: run.lvl, hp: run.hp | 0, en: enemies.length, kills: run.kills, w: run.wOrder.map(id => id + run.w[id].lv + (run.w[id].evo ? '*' : '')).join(','), p: run.pOrder.map(id => id + run.pas[id]).join(','), boss: run.boss ? run.boss.hp | 0 : -1, hb: JSON.stringify(run.hb), px: player.x | 0, pz: player.z | 0 }; }, get run() { return run; }, get mode() { return mode; }, startRun, toMenu, gainXp: v => gainXp(v), get enemies() { return enemies; }, meta, setT: t => { run.t = t; }, openCasket, addWeapon, get player() { return player; }, renderSlots };
toMenu(); $('#loading').remove(); requestAnimationFrame(frame);
