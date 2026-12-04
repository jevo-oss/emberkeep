import * as THREE from './three.module.min.js';
import { buildWorld, W, SPAWN, REGIONS } from './world.js?v=13';
import { buildArena } from './arena.js?v=13';
import { makeVFX, VFXU } from './vfx.js?v=13';
import { makePost } from './post.js?v=13';
import { LOOK, enhance } from './look.js?v=13';
import { MAT, MATI, Builder } from './models.js';
import { loadAssets, A, fit, size, KIT, ETYPE, PLAYER_FILES, makeChar, MATC } from './assets.js?v=13';
await loadAssets(p => { const el = document.getElementById('loadbar'); if (el) el.style.width = (p * 100) + '%'; });
import { WEAPONS, EVOS, ITEMS, XP_NEXT, icon } from './data.js?v=13';
import { ENEMIES, BOSSES, MAPDATA, GEAR, SETS, MAPS, PASSIVES, RARITY, CLASSES, SKILLS, DAILY, WEEKLY, MAP_QUESTS, CA_TIERS, CAS, CA_REWARDS, INVOCATIONS, MEGAS, MEGA_MAX, OUTFITS, ACCS, CLOG, CLOG_OUTFIT, PACKS, LORE } from './content.js?v=13';
const $ = s => document.querySelector(s);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const R = Math.random, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// ---------------- persistence ----------------
const SAVE_KEY = 'emberkeep_v2';
const META0 = () => ({ coins: 0, runs: 0, wins: 0, best: 0, bestLvl: 0, kills: 0, cls: 'sellsword', map: 'emberkeep', sound: true, vol: 0.6,
  beaten: {}, beatenHard: {}, bossKills: {}, survived: {}, sk: { melee: {}, ranged: {}, magic: {} }, found: {}, armUp: {}, qprog: {}, qdone: {}, daily: {}, weekly: {},
  ca: {}, clog: {}, clogWins: {}, diary: {}, tokens: 0, cards: {}, foils: {}, freePack: 1, outfit: {}, acc: {}, owned: { own: 1 }, ownedAcc: { none: 1 }, body: {}, presets: [],
  set: { fps: 'auto', autoPause: true, autoAlch: false, autoEquip: false, puTimers: true }, inv: {}, fav: {}, megaLast: null });
let meta = META0();
try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (v) Object.assign(meta, v); else { const o = JSON.parse(localStorage.getItem('emberkeep_v1') || '{}'); for (const k of ['coins', 'runs', 'wins', 'best', 'bestLvl', 'kills', 'sound']) if (o[k] !== undefined) meta[k] = o[k]; } } catch (e) { }
for (const [k, v] of Object.entries(META0())) if (meta[k] === undefined) meta[k] = v;
let SANDBOX = false;
const saveMeta = () => { if (SANDBOX) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(meta)); } catch (e) { } };
const cond = u => !u || (u[0] === 'beat' ? !!meta.beaten[u[1]] : u[0] === 'kill' ? !!meta.bossKills[u[2]] : u[0] === 'survive' ? (meta.survived[u[1]] || 0) >= u[2] : false);
const condTxt = u => { if (!u) return ''; const mp = MAPS.find(m => m.id === u[1]); const mn = mp ? mp.name : u[1]; return u[0] === 'beat' ? 'Beat ' + mn : u[0] === 'kill' ? 'Kill ' + ((BOSSES[u[2]] || {}).name || u[2]) + ' (' + mn + ')' : 'Survive ' + Math.round(u[2] / 60) + ' min in ' + mn; };
const classUnlocked = c => !c.unlock || cond(c.unlock); // starters (no unlock) plus anyone who has earned theirs
const mapIdx = id => MAPS.findIndex(m => m.id === id);
const mapUnlocked = m => !m.soon && (m.act === 1 ? (mapIdx(m.id) === 0 || !!meta.beaten[MAPS[mapIdx(m.id) - 1].id]) : !!meta.beaten.jungle);
const weaponUnlocked = id => cond(WEAPONS[id].unlock) || CLASSES.some(c => c.weapon === id && classUnlocked(c));
const passiveUnlocked = id => cond(PASSIVES[id].unlock);
const curClass = () => CLASSES.find(c => c.id === meta.cls) || CLASSES[0];
// skills: per-style preset ranks (Melee / Ranged / Magic), costs mirror the reference formula
const skRank = (style, id) => (meta.sk[style] || {})[id] || 0;
function skBill(ranks) { let tot = 0, n = 0; for (const s of SKILLS) { const r = ranks[s.id] || 0; n += r; for (let i = 1; i <= r; i++) tot += s.cost * i; } return Math.round(tot * (1 + 0.05 * Math.max(0, n - 1))); }
const skNext = (style, id) => { const cur = meta.sk[style] || {}; const nx = { ...cur, [id]: (cur[id] || 0) + 1 }; return skBill(nx) - skBill(cur); };
const GEARBY = Object.fromEntries(GEAR.map(g => [g.id, g]));
// ---------------- renderer ----------------
const canvas = $('#c'), fx = $('#fx'), fxc = fx.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const post = makePost(renderer); let autoLow = false; const gfxHigh = () => post.enabled && !autoLow && meta.set.gfx !== 'low';
// mobile DPR cap 1.75 with post on (threejs-aaa-graphics-builder render budget), dynamic res below that
const DPR_MAX = Math.min(devicePixelRatio || 1, isTouch ? 1.75 : 2); let DPR = DPR_MAX; renderer.setPixelRatio(DPR);
renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#0b1208');
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 220);
// v13 light stack: neutral OSRS daylight (white sky fill + soft warm sun); look.js keeps only a faint rim and lantern pool
const hemi = new THREE.HemisphereLight('#fbf8f0', '#55503f', 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3dc', 1.75); sun.castShadow = false; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
let camDist = 24;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); post.setSize(w * DPR, h * DPR); camera.aspect = w / h; camera.updateProjectionMatrix(); fx.width = w * DPR; fx.height = h * DPR;
  const k = 0.95, V = zoomOut ? 25 : 16, Wm = zoomOut ? 17 : 11; camDist = clamp(Math.max(V / k, Wm / (camera.aspect * k)), 12, 40); }
let zoomOut = localStorage.getItem('ek_zoom') !== '0';
export function toggleZoom() { zoomOut = !zoomOut; localStorage.setItem('ek_zoom', zoomOut ? '1' : '0'); resize(); }
// dynamic resolution: drop quickly when frames run long, creep back up after sustained headroom
let pfA = 0, pfN = 0, pfGood = 0, pfSlow = 0; function perf(dt) { pfA += dt; pfN++; if (pfA > 1.2) { const avg = pfA / pfN;
  // v12: if resolution is already at the floor and frames still run long, drop post-processing for this session
  if (avg > 1 / 45 && DPR <= 1 && gfxHigh() && meta.set.fps != 30 && !/[?&]hq/.test(location.search)) { if (++pfSlow >= 3) { autoLow = true; toast('Graphics switched to Low to keep the game smooth'); } } else pfSlow = 0;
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
// wardrobe: outfits are hue/saturation/value + metal-tint swaps on the cloth of any body (vertex-colour shader), plus head accessories
const PMAT = MATC.clone(); const OU = { uH: { value: 0 }, uS: { value: 1 }, uV: { value: 1 }, uM: { value: new THREE.Color(1, 1, 1) }, uMo: { value: 0 } };
PMAT.onBeforeCompile = sh => { Object.assign(sh.uniforms, OU);
  sh.fragmentShader = 'uniform float uH; uniform float uS; uniform float uV; uniform vec3 uM; uniform float uMo;\nvec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1.0e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x); }\nvec3 hsv2rgb(vec3 c){ vec4 K=vec4(1.,2./3.,1./3.,3.); vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www); return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y); }\n' +
    sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 hs = rgb2hsv(diffuseColor.rgb); bool skin = hs.x > 0.015 && hs.x < 0.11 && hs.y < 0.62 && hs.y > 0.18 && hs.z > 0.45;
        if (!skin && hs.y > 0.2) { hs.x = fract(hs.x + uH); hs.y = clamp(hs.y * uS, 0.0, 1.0); hs.z = clamp(hs.z * uV, 0.0, 1.0); diffuseColor.rgb = hsv2rgb(hs); }
        else if (!skin && uMo > 0.5 && hs.z > 0.3) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uM * 1.5, 0.65);
        else if (!skin) diffuseColor.rgb *= mix(1.0, uV, 0.5); }`); };
enhance(PMAT, 'char');
function applyOutfit(id) { const o = OUTFITS.find(x => x.id === id) || OUTFITS[0]; OU.uH.value = o.h; OU.uS.value = o.s; OU.uV.value = o.v; OU.uMo.value = o.metal ? 1 : 0; if (o.metal) OU.uM.value.set(o.metal); }
function accMesh(id) { const b = new Builder();
  if (id === 'crown') { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.cone(Math.cos(a) * 0.17, 0.08, Math.sin(a) * 0.17, 0.05, 0.16, '#ffd23a', 4); } b.cyl(0, 0, 0, 0.19, 0.07, '#e8b830', 12).sph(0, 0.02, 0.19, 0.035, '#e83a3a'); }
  else if (id === 'circlet') b.cyl(0, 0, 0, 0.2, 0.04, '#d8dce8', 14).sph(0, 0.01, 0.2, 0.03, '#5ab4ff');
  else if (id === 'plume') b.cyl(0, 0.05, 0, 0.03, 0.12, '#b8963a', 5).sph(0, 0.2, -0.06, 0.07, '#c8202a', 2.4, 1.2, 0, -0.6);
  else if (id === 'horns') { for (const s of [-1, 1]) b.cone(s * 0.2, 0.08, 0, 0.06, 0.3, '#e8e0cc', 6, 0, 0, -s * 0.7); }
  else if (id === 'halo') { const t = new THREE.TorusGeometry(0.2, 0.025, 6, 20).rotateX(Math.PI / 2); b.add(t, '#fff2a0', 0, 0.28, 0); }
  else return null; const m = b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: id === 'halo' ? '#8a7a20' : '#000' })); return m; }
function makePlayer(cls) {
  if (player.model) scene.remove(player.model);
  const body = meta.body[cls.id] || cls.body || 'sellsword';
  const m = makeChar(PLAYER_FILES[body] || 'p_sellsword', { runRate: 1.1 }); m.rotation.y = player.face; scene.add(m); player.model = m;
  m.traverse(o => { if (o.isMesh) o.material = PMAT; });
  applyOutfit(meta.outfit[cls.id] || cls.outfit || 'own');
  const acc = meta.acc[cls.id]; if (acc && acc !== 'none') { let head = null; m.traverse(o => { if (o.isBone && /^head$/i.test(o.name)) head = o; }); const am = accMesh(acc);
    if (head && am) { m.updateMatrixWorld(true); const ws = new THREE.Vector3(); head.getWorldScale(ws); const rs = new THREE.Vector3(); m.getWorldScale(rs); am.scale.setScalar(1 / ws.x); am.position.y = 0.62 / ws.y; head.add(am); } }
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
const MATE = enhance(new THREE.MeshLambertMaterial({ vertexColors: true }), 'enemy'); enhance(MATC, 'enemy'); enhance(MAT, 'world'); enhance(MATI, 'world');
const MODELS = [...new Set(Object.values(ENEMIES).map(e => e.m).concat(Object.values(BOSSES).map(b => b.m)))].filter(m => KIT.E[m]);
for (const t of MODELS) { const g = KIT.E[t]; const cap = ECAP + 12; const K = g.morphAttributes.position.length; const im = new THREE.InstancedMesh(g, MATE, cap); im.frustumCulled = false;
  const c = new THREE.Color(1, 1, 1); const dm = { morphTargetInfluences: new Array(K).fill(0) }; for (let i = 0; i < cap; i++) { im.setColorAt(i, c); im.setMorphAt(i, dm); } im.count = 0; scene.add(im); EI[t] = { im, K, T: ETYPE[t], cap }; }
const TINT = {}; const tintOf = h => TINT[h] || (TINT[h] = new THREE.Color(h));
const SHTX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: SHTX, transparent: true, depthWrite: false }), ECAP + 20); shadows.frustumCulled = false; shadows.renderOrder = 1; scene.add(shadows);
const _Q2 = new THREE.Quaternion(), _ONE = new THREE.Vector3(1, 1, 1);
const _M = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _V = new THREE.Vector3(), _S = new THREE.Vector3(), _E = new THREE.Euler(), _C = new THREE.Color(), _Y = new THREE.Vector3(0, 1, 0), ELITE_TINT = new THREE.Color(1.25, 1.05, 0.55);
// ---------------- pooled fx ----------------
function instPool(geo, mat, n) { const im = new THREE.InstancedMesh(geo, mat, n); im.count = 0; im.frustumCulled = false; scene.add(im); return im; }
const _ar = (L = 1, head = '#c8ccd4', shaft = '#8a6a44', fl = '#ece6da', r = 0.026) => { const b = new Builder(), H = Math.PI / 2;
  b.cyl(0, 0, -0.05 * L, r, 0.8 * L, shaft, 6, 0, H); b.cone(0, 0, 0.42 * L, r * 2.4, 0.18 * L, head, 6, 0, H); b.cyl(0, 0, 0.33 * L, r * 1.3, 0.03 * L, '#3a3028', 6, 0, H);
  b.box(0, 0, -0.38 * L, 0.012, 0.11 * L, 0.18 * L, fl); b.box(0, 0, -0.38 * L, 0.11 * L, 0.012, 0.18 * L, fl); return b.geo(); };
const _knife = () => { const b = new Builder(), H = Math.PI / 2; b.add(new THREE.ConeGeometry(0.5, 1, 4), '#e8ecf2', 0, 0, 0.12, 0.13, 0.42, 0.035, H, 0, 0); b.box(0, 0, -0.08, 0.16, 0.035, 0.035, '#c8a24a'); b.cyl(0, 0, -0.18, 0.026, 0.17, '#4a3020', 6, 0, H); b.sph(0, 0, -0.27, 0.035, '#c8a24a'); return b.geo(); };
const _chak = () => { const b = new Builder(); b.add(new THREE.TorusGeometry(0.3, 0.045, 5, 18), '#e8c45a', 0, 0, 0, 1, 1, 1, Math.PI / 2, 0, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(new THREE.ConeGeometry(0.06, 0.16, 4), '#f4f0e0', Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36, 1, 1, 0.4, Math.PI / 2, a, 0); } b.cyl(0, 0, 0, 0.08, 0.03, '#a8842a', 10); return b.geo(); };
const projMeshes = {
  arrow: instPool(_ar(), MAT, 400),
  fire: instPool(new THREE.IcosahedronGeometry(0.15, 2), new THREE.MeshBasicMaterial({ color: '#fff2c8' }), 200),
  shard: instPool(new THREE.OctahedronGeometry(0.2, 0).scale(0.55, 0.55, 2.2), new THREE.MeshLambertMaterial({ color: '#cfefff', emissive: '#4a8ab0' }), 400),
  eshot: instPool(new THREE.IcosahedronGeometry(0.17, 2), new THREE.MeshBasicMaterial({ color: '#ffd0b0' }), 200),
  flask: instPool(new Builder().sph(0, 0, 0, 0.15, '#7ad8ff').cyl(0, 0.16, 0, 0.05, 0.12, '#d8e0e8', 6).cyl(0, 0.25, 0, 0.055, 0.05, '#8a5a2e', 6).geo(), MAT, 60),
  blade: instPool(new Builder().add(new THREE.ConeGeometry(0.5, 1, 4), '#eef0f4', 0, 0.05, 0.15, 0.16, 0.85, 0.04, Math.PI / 2, 0, 0).box(0, 0.05, -0.32, 0.26, 0.05, 0.05, '#c9a74a').cyl(0, 0.05, -0.42, 0.03, 0.16, '#4a3020', 6, 0, Math.PI / 2).geo(), MAT, 40),
  meteor: instPool(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshLambertMaterial({ color: '#4a2a1a', emissive: '#ff5a10', emissiveIntensity: 0.8 }), 40),
};
Object.assign(projMeshes, {
  knife: instPool(_knife(), MAT, 300),
  cbolt: instPool(_ar(0.7, '#dfe4ec', '#3a2e24', '#c83a2a', 0.034), MAT, 200),
  chakram: instPool(_chak(), MAT, 80),
  big: instPool(_ar(2.4, '#ffd27a', '#5a2a1a', '#ff7a3a', 0.03), MAT, 30),
  orb: instPool(new THREE.IcosahedronGeometry(0.17, 2), new THREE.MeshBasicMaterial({ color: '#f4e8ff' }), 60),
});
const pupMesh = instPool(new THREE.OctahedronGeometry(0.34), new THREE.MeshBasicMaterial({ color: '#fff' }), 40); for (let i = 0; i < 40; i++) pupMesh.setColorAt(i, _C.set('#fff'));
const cannonMesh = instPool(new Builder().cyl(0, 0.2, 0, 0.35, 0.4, '#5a4a3a', 8).cyl(0, 0.6, 0.2, 0.14, 0.7, '#3a3a40', 8, 0, Math.PI / 2.4).geo(), MAT, 10);
const fireGlow = instPool(flatPlane, new THREE.MeshBasicMaterial({ map: TX.scorch, transparent: true, depthWrite: false }), 120);
const flameGeo = new THREE.PlaneGeometry(1, 1); flameGeo.translate(0, 0.5, 0);
const flames = instPool(flameGeo, new THREE.MeshBasicMaterial({ map: TX.flame, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 500);
const _FQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.1);
const coinMesh = instPool(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14), new THREE.MeshLambertMaterial({ color: '#f2c040', emissive: '#5a3a00' }), 400);
const heartMesh = instPool(new Builder().ico(-0.12, 0, 0, 0.17, '#e83a4a').ico(0.12, 0, 0, 0.17, '#e83a4a').cone(0, -0.16, 0, 0.26, 0.3, '#e83a4a', 6, 0, Math.PI).geo(), MAT, 60);
const teleMesh = instPool(flatPlane, new THREE.MeshBasicMaterial({ map: TX.tele, transparent: true, depthWrite: false }), 40);
// particles
const PCAP = 1600; const pgeo = new THREE.BufferGeometry(); const ppos = new Float32Array(PCAP * 3), pcol = new Float32Array(PCAP * 3); const pv = new Float32Array(PCAP * 3), plife = new Float32Array(PCAP);
for (let k = 0; k < PCAP; k++) ppos[k * 3 + 1] = -50;
pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
const points = new THREE.Points(pgeo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false })); points.frustumCulled = false; scene.add(points); let pi = 0;
function burst(x, y, z, col, n = 8, sp = 3, up = 3) { VFX.sparks(x, y, z, col, Math.min(14, n), sp * 1.4, 0, 0, 0.18, 0.4); return; _C.set(col); for (let i = 0; i < n; i++) { const k = pi = (pi + 1) % PCAP; ppos[k * 3] = x; ppos[k * 3 + 1] = y; ppos[k * 3 + 2] = z; const a = R() * TAU, s = R() * sp; pv[k * 3] = Math.cos(a) * s; pv[k * 3 + 1] = R() * up + 1; pv[k * 3 + 2] = Math.sin(a) * s; plife[k] = 0.4 + R() * 0.4; pcol[k * 3] = _C.r; pcol[k * 3 + 1] = _C.g; pcol[k * 3 + 2] = _C.b; } }
function updParticles(dt) { for (let k = 0; k < PCAP; k++) { if (plife[k] <= 0) { ppos[k * 3 + 1] = -50; continue; } plife[k] -= dt; pv[k * 3 + 1] -= 9 * dt; ppos[k * 3] += pv[k * 3] * dt; ppos[k * 3 + 1] = Math.max(0.05, ppos[k * 3 + 1] + pv[k * 3 + 1] * dt); ppos[k * 3 + 2] += pv[k * 3 + 2] * dt; }
  pgeo.attributes.position.needsUpdate = true; pgeo.attributes.color.needsUpdate = true; }
const fxList = [];
function sector(arc) { const g = new THREE.BufferGeometry(), p = [], uv = [], seg = 20, r0 = 0.25; for (let i = 0; i < seg; i++) { const a0 = -arc / 2 + arc * i / seg, a1 = -arc / 2 + arc * (i + 1) / seg; const u0 = i / seg, u1 = (i + 1) / seg;
    const P = (a, r) => [Math.sin(a) * r, 0, Math.cos(a) * r]; p.push(...P(a0, r0), ...P(a0, 1), ...P(a1, 1), ...P(a0, r0), ...P(a1, 1), ...P(a1, r0)); uv.push(u0, 0, u0, 1, u1, 1, u0, 0, u1, 1, u1, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
const arcGeos = {};
// fx object pool: meshes/sprites (and their materials) are recycled instead of created + disposed per hit
const FXP = {}; function fxObj(key, make) { const l = FXP[key]; const o = l && l.length ? l.pop() : make(); o.userData.pk = key; return o; }
function spawnArc(x, z, face, arc, range, col, dir = 1, edge = '#ffffff', big = false) { VFX.slash(x, z, 0.85, face, arc, range, col, edge, dir, arc > 6 ? 0.26 : 0.18, arc > 6 ? 0.6 : 0.45, big); }
function spawnBoom(x, z, rad, col = '#ff8a2a', kind = 'fire') { if (kind === 'magic') VFX.magicHit(x, 0.5, z, col, rad); else VFX.explode(x, z, rad, col, kind !== 'clean'); }
function spawnBolt(x, z) { VFX.bolt(x, z); const s = fxObj('bolt', () => new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.bolt, color: '#d8e0ff', blending: THREE.AdditiveBlending, depthWrite: false }))); s.material.opacity = 1; s.center.set(0.5, 0); s.position.set(x, 0, z); s.scale.set(1.4, 11, 1); scene.add(s); fxList.push({ m: s, t: 0, life: 0.18, kind: 'fade' }); spawnBoom(x, z, 1, '#b8c8ff'); }
function updFx(dt) { for (let i = fxList.length - 1; i >= 0; i--) { const f = fxList[i]; f.t += dt; const k = f.t / f.life; if (k >= 1) { scene.remove(f.m); const pk = f.m.userData.pk; if (pk) (FXP[pk] || (FXP[pk] = [])).push(f.m); else f.m.material.dispose(); fxList.splice(i, 1); continue; }
    if (f.kind === 'arc') { f.m.material.opacity = 0.9 * (1 - k * k); f.m.rotation.y = f.face + (k - 0.5) * 0.6 * f.dir; }
    else if (f.kind === 'boom') { const s = f.rad * 1.6 * (0.5 + k * 0.6); f.m.scale.set(s, 1, s); f.m.material.opacity = 0.5 * (1 - k); }
    else if (f.kind === 'glow') { const s = f.rad * 2.2 * (0.6 + k); f.m.scale.set(s, s, 1); f.m.material.opacity = 0.3 * (1 - k); }
    else if (f.kind === 'fade') f.m.material.opacity = 1 - k; } }
const VFX = makeVFX(scene); const auraMesh = new THREE.Mesh(flatPlane, VFX.auraMat); auraMesh.position.y = 0.06; auraMesh.renderOrder = 10; auraMesh.visible = false; scene.add(auraMesh);
// ---------------- run state ----------------
let mode = 'menu', run = null, enemies = [], projs = [], eshots = [], gems = [], pools = [], caskets = [], teles = [], hits = [], meteors = [];
const keys = {}; let joy = { on: false, id: null, x0: 0, y0: 0, dx: 0, dz: 0 };
const WORLDS = {}; let world = null, blocked = null, SP = SPAWN, REG = REGIONS, curMap = null, mmImg = null;
function useMap(id) { if (curMap === id && world) return; for (const k in WORLDS) WORLDS[k].root.visible = false;
  let w = WORLDS[id]; if (!w) { const root = new THREE.Group(); scene.add(root); const md = MAPS.find(m => m.id === id);
    if (id === 'emberkeep') { w = buildWorld(root); w.spawn = SPAWN; w.regions = REGIONS; w.theme = { bg: '#0e1606', hemi: 1.75 }; } else w = buildArena(root, md.theme);
    w.root = root; WORLDS[id] = w; }
  w.root.visible = true; world = w; blocked = w.blocked; SP = w.spawn; REG = w.regions; curMap = id; scene.background.set(w.theme.bg); hemi.intensity = w.theme.hemi || 1.75; mmImg = w.minimap; flowCell = -1; }
// stat model mirrors the reference: additive bonuses from adventurer perk, skills preset, passives (perLevel x rarity power), gear + sets, buffs and megas
const BASE_HP = 25, BASE_SPD = 4.0, BASE_MAG = 2.4;
function gearStats(B) { const k = 1 + 0.5 * Math.max(0, run.round); const sc = {};
  for (const sl in run.gear) { const id = run.gear[sl]; if (!id) continue; const g = GEARBY[id]; for (const s in g.st) B[s] = (B[s] || 0) + g.st[s] * k; if (g.set) sc[g.set] = (sc[g.set] || 0) + 1; }
  run.setsOn = []; for (const s in sc) { const need = GEAR.filter(g => g.set === s).length; if (sc[s] >= Math.min(need, 3)) { run.setsOn.push(s); for (const k2 in SETS[s].bonus) B[k2] = (B[k2] || 0) + SETS[s].bonus[k2]; } } }
function bonuses() { const B = {}; const add = o => { for (const k in o) B[k] = (B[k] || 0) + o[k]; };
  add(run.cls.bonus || {}); for (const s of SKILLS) { const r = run.skr[s.id] || 0; if (r) B[s.stat] = (B[s.stat] || 0) + s.per * r; }
  for (const k in run.pv) B[k] = (B[k] || 0) + run.pv[k]; gearStats(B);
  if (run.furyT > 0) B.might = (B.might || 0) + 0.6; if (run.sproutT > 0) B.moveSpeed = (B.moveSpeed || 0) + 0.3; if (run.sprintT > 0) B.moveSpeed = (B.moveSpeed || 0) + 0.4;
  const ae = run.mega.aegis || 0; if (ae) { B.maxHp = (B.maxHp || 0) + 0.6 * ae; B.regen = (B.regen || 0) + 6 * ae; }
  return B; }
function stats() { const B = bonuses(); run.B = B; const g = k => B[k] || 0; const pen = 1 + 0.5 * (run.mega.penance || 0);
  return { dmg: (1 + g('might')) * pen, cd: 1 / (1 + g('cooldown')), area: 1 + g('area'), dur: 1 + g('duration'), multi: Math.round(g('amount')), crit: 0.05 + g('luck') * 0.25, luck: g('luck'),
    speed: BASE_SPD * Math.max(0.3, 1 + g('moveSpeed')), magnet: BASE_MAG * (1 + g('magnet')), armor: g('armor'), maxHp: Math.max(1, Math.round(BASE_HP * (1 + g('maxHp')) * (run.inv.glass ? 0.5 : 1))),
    regen: g('regen') / 60, xp: 1 + g('growth'), greed: 1 + g('greed') + g('luck') * 0.5, thorns: g('thorns'), proj: 1 + g('speed'), kb: 1 + g('knockback'), boss: 1 + g('bossMight'), heal: g('healChance'),
    melee: (1 + g('meleeMight')) * (1 + (run.mega.reaper || 0)), ranged: (1 + g('rangedMight')) * (1 + (run.mega.greatbow || 0)), magic: (1 + g('magicMight')) * (1 + (run.mega.umbral || 0)),
    dr: Math.pow(0.7, run.mega.aegis || 0), powerup: g('powerup') }; }
let ST = null;
function wstat(id, w) { const L = w.lv, E = w.evo, s = ST; const b = (c) => c ? 1 : 0; let o;
  switch (id) {
    case 'cleaver': o = { dmg: 16 + 5 * b(L >= 3) + 6 * b(L >= 6) + 8 * b(L >= 8), area: 2.7 * (1 + 0.1 * b(L >= 4) + 0.15 * b(L >= 7)), cd: 1.35 * (L >= 6 ? 0.9 : 1) * (L >= 8 ? 0.9 : 1), back: L >= 2, arc: 2.6 }; if (E) { o.dmg *= 1.6; o.area *= 1.35; o.cd *= 0.75; o.full = 1; } o.area *= s.area; break;
    case 'bow': o = { n: 1 + b(L >= 2) + b(L >= 6) + b(L >= 8), dmg: 8 + 4 * b(L >= 3) + 5 * b(L >= 7), pierce: 1 + b(L >= 4) + b(L >= 8), cd: 0.9 * (L >= 5 ? 0.88 : 1), speed: 18 }; if (E) { o.n += 3; o.pierce += 4; o.dmg *= 1.4; o.cd *= 0.7; } o.n += s.multi; break;
    case 'staff': o = { dmg: 9 + 4 * b(L >= 2) + 5 * b(L >= 6) + 7 * b(L >= 8), rad: 1.4 * (1 + 0.2 * b(L >= 3) + 0.2 * b(L >= 7)), n: 1 + b(L >= 4) + b(L >= 8), cd: 1.1 * (L >= 5 ? 0.88 : 1), speed: 11 }; if (E) { o.n += 2; o.rad *= 1.6; o.dmg *= 1.8; o.meteor = 1; } o.rad *= s.area; o.n += s.multi; break;
    case 'aura': o = { rad: 2.2 * (1 + 0.15 * b(L >= 2) + 0.15 * b(L >= 4) + 0.15 * b(L >= 7)), dmg: 4 + 2 * b(L >= 3) + 2 * b(L >= 5) + 4 * b(L >= 8), cd: 0.5 * (L >= 6 ? 0.85 : 1) }; if (E) { o.rad *= 1.5; o.dmg *= 1.8; o.heal = 1; } o.rad *= s.area; break;
    case 'orbit': o = { n: 2 + b(L >= 2) + b(L >= 5) + b(L >= 8), dmg: 6 + 3 * b(L >= 3) + 4 * b(L >= 7), dur: 3 + 0.8 * b(L >= 4) + b(L >= 8), rad: 2.4 * (1 + 0.15 * b(L >= 6)), cd: 3.2 }; if (E) { o.n += 2; o.dmg *= 1.5; o.rad *= 1.2; o.always = 1; } o.rad *= s.area; o.n += s.multi; o.dur *= s.dur; break;
    case 'frost': o = { n: 3 + 2 * b(L >= 2) + 2 * b(L >= 6) + 3 * b(L >= 8), dmg: 6 + 3 * b(L >= 3) + 4 * b(L >= 7), pierce: 2 + b(L >= 4), cd: 1.3 * (L >= 5 ? 0.88 : 1), speed: 13 }; if (E) { o.n += 6; o.dmg *= 1.5; o.freeze = 1; } o.n += s.multi * 2; break;
    case 'bolt': o = { n: 2 + b(L >= 2) + b(L >= 5) + b(L >= 7) + b(L >= 8), dmg: 14 + 6 * b(L >= 3) + 8 * b(L >= 6) + 10 * b(L >= 8), cd: 2 * (L >= 4 ? 0.88 : 1), range: 9 }; if (E) { o.chain = 3; o.dmg *= 1.3; o.cd *= 0.8; } o.n += s.multi; break;
    case 'flask': o = { n: 1 + b(L >= 2) + b(L >= 6) + b(L >= 8), dmg: 6 + 3 * b(L >= 3) + 4 * b(L >= 7), rad: 1.5 * (1 + 0.2 * b(L >= 4) + 0.2 * b(L >= 8)), dur: 2.5 + b(L >= 5), cd: 2.8 }; if (E) { o.n += 2; o.rad *= 1.5; o.dur *= 1.5; o.dmg *= 1.4; } o.rad *= s.area; o.dur *= s.dur; o.n += s.multi; break;
    case 'knives': o = { n: 1 + b(L >= 2) + b(L >= 5) + b(L >= 8), dmg: 6 + 2 * b(L >= 3) + 3 * b(L >= 6) + 3 * b(L >= 8), cd: 0.65 * (L >= 4 ? 0.9 : 1), pierce: b(L >= 7), speed: 20 }; if (E) { o.n += 3; o.dmg *= 1.7; o.pierce += 2; } o.n += s.multi; break;
    case 'greatsword': o = { dmg: 26 + 8 * b(L >= 2) + 10 * b(L >= 5) + 14 * b(L >= 8), area: 3.2 * (1 + 0.12 * b(L >= 3) + 0.12 * b(L >= 6)), cd: 1.9 * (L >= 4 ? 0.9 : 1) * (L >= 7 ? 0.9 : 1), arc: 3.8 }; if (E) { o.dmg *= 1.7; o.full = 1; o.area *= 1.2; } o.area *= s.area; break;
    case 'dawn': o = { n: 1 + b(L >= 2) + b(L >= 6) + b(L >= 8), dmg: 15 + 5 * b(L >= 3) + 7 * b(L >= 7), rad: 1.3 * (1 + 0.2 * b(L >= 4) + 0.2 * b(L >= 8)), cd: 3.3 * (L >= 5 ? 0.88 : 1), range: 9 }; if (E) { o.n += 3; o.dmg *= 1.5; o.hold = 1; } o.rad *= s.area; o.n += s.multi; break;
    case 'nova': o = { n: 1 + b(L >= 4) + b(L >= 8), dmg: 5 + 2 * b(L >= 2) + 3 * b(L >= 6) + 3 * b(L >= 8), rad: 1.8 * (1 + 0.15 * b(L >= 3) + 0.15 * b(L >= 7)), cd: 2.3 * (L >= 5 ? 0.88 : 1), fr: 1.2 }; if (E) { o.n += 2; o.rad *= 1.6; o.dmg *= 2; o.fr = 2; } o.rad *= s.area; o.fr *= s.dur; o.n += s.multi; break;
    case 'crossbow': o = { n: 1 + b(L >= 5) + b(L >= 8), dmg: 15 + 6 * b(L >= 2) + 8 * b(L >= 6) + 10 * b(L >= 8), pierce: 2 + 2 * b(L >= 3) + 2 * b(L >= 7), cd: 1.15 * (L >= 4 ? 0.9 : 1), speed: 26 }; if (E) { o.n += 2; o.pierce += 10; o.dmg *= 1.4; } o.n += s.multi; break;
    case 'chakram': o = { n: 1 + b(L >= 2) + b(L >= 7), dmg: 9 + 4 * b(L >= 3) + 5 * b(L >= 6) + 6 * b(L >= 8), range: 7 * (1 + 0.15 * b(L >= 4)), cd: 1.6 * (L >= 5 ? 0.9 : 1), speed: 14 }; if (E) { o.n += 3; o.dmg *= 1.4; o.cd *= 0.6; } o.n += s.multi; break;
  }
  const st = WEAPONS[id].style; o.dmg *= s.dmg * (st === 'melee' ? s.melee : st === 'ranged' ? s.ranged : s.magic) * (1 + (w.bonus || 0)); o.cd *= s.cd; if (o.speed) o.speed *= s.proj; return o; }
const CS = 2, GW = Math.ceil(W / CS) + 2; const grid = []; for (let i = 0; i < GW * GW; i++) grid.push([]);
function rebuildGrid() { for (const c of grid) c.length = 0; for (const e of enemies) { if (e.dead) continue; const gx = clamp((e.x / CS) | 0, 0, GW - 1), gz = clamp((e.z / CS) | 0, 0, GW - 1); grid[gz * GW + gx].push(e); } }
function query(x, z, r, cb) { const x0 = clamp(((x - r - 2) / CS) | 0, 0, GW - 1), x1 = clamp(((x + r + 2) / CS) | 0, 0, GW - 1), z0 = clamp(((z - r - 2) / CS) | 0, 0, GW - 1), z1 = clamp(((z + r + 2) / CS) | 0, 0, GW - 1);
  for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) { const cell = grid[gz * GW + gx]; for (let i = 0; i < cell.length; i++) { const e = cell[i]; if (e.dead) continue; const dx = e.x - x, dz = e.z - z, rr = r + e.r; if (dx * dx + dz * dz < rr * rr) cb(e, dx, dz); } } }
function nearest(x, z, maxR, skip) { let best = null, bd = maxR * maxR; for (const e of enemies) { if (e.dead || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < bd) { bd = d; best = e; } } return best; }
function nearestN(x, z, maxR, n) { const arr = []; for (const e of enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < maxR * maxR) arr.push([d, e]); } arr.sort((a, b) => a[0] - b[0]); return arr.slice(0, n).map(a => a[1]); }
// ---------------- combat ----------------
const HITC = { cleaver: '#fff4dc', greatsword: '#ffe8b0', knives: '#e8f0ff', bow: '#ffe6b8', crossbow: '#ffe6b8', chakram: '#ffe08a', staff: '#ffb050', flask: '#ffb050', aura: '#b8ff9a', orbit: '#e8f0ff', frost: '#bfefff', nova: '#bfefff', bolt: '#cfe0ff', dawn: '#fff0a0', mega: '#ff9aff', power: '#ffe27a', keg: '#ffb050' };
function damage(e, amt, src, kx = 0, kz = 0) {
  if (e.dead) return; const crit = R() < ST.crit; if (crit) amt *= 2; if (e.boss) amt *= ST.boss; amt = Math.max(1, Math.round(amt * (0.9 + R() * 0.2)));
  e.hp -= amt; e.flash = 0.1; { const kl = Math.hypot(kx, kz) || 1; VFX.hit(e.x - kx / kl * (e.r || 0.4) * 0.6, Math.min(1.6, (e.h || 1) * 0.55), e.z - kz / kl * (e.r || 0.4) * 0.6, HITC[src] || '#ffffff', kx / kl * 0.5, kz / kl * 0.5, crit); } run.dmg[src] = (run.dmg[src] || 0) + amt;
  if (!e.boss) { const k = (e.elite ? 0.2 : 1) * ST.kb; e.kx += kx * k; e.kz += kz * k; if (!kx && !kz) { const dx = e.x - player.x, dz = e.z - player.z, dl = Math.hypot(dx, dz) || 1; e.kx += dx / dl * 0.8 * k; e.kz += dz / dl * 0.8 * k; } }
  if (ST.heal && R() < ST.heal) run.hp = Math.min(ST.maxHp, run.hp + 1);
  if (hits.length < 90) hits.push({ x: e.x, y: (e.h || 1) + 0.3, z: e.z, v: amt, t: 0, crit });
  sfx('hit');
  if (e.hp <= 0) kill(e);
}
const cnt = (k, n = 1) => { run.count[k] = (run.count[k] || 0) + n; };
const LORDS = ['torvald', 'kessa', 'gaunt', 'ashrim', 'vellan', 'durgoth'], KINGS = ['rhaxx', 'suvar', 'prael'], SUN3 = ['ifrat', 'dessh', 'damuun'];
function kill(e) {
  e.dead = true; run.kills++; cnt('kills'); const id = e.boss || e.type; cnt('k_' + id); run.diary[id] = (run.diary[id] || 0) + 1;
  const d = ENEMIES[e.type]; if (d) { if (d.m === 'rat') cnt('k_rats'); if (d.m === 'demon' || d.m === 'imp') cnt('k_demons'); if (/^rev_/.test(e.type)) cnt('k_revs'); if (/troll/.test(e.type)) cnt('k_trolls'); }
  if (e.elite) { cnt('elites'); }
  if (e.model) scene.remove(e.model);
  if (e.boss) { run.bossesKilled.push(e.boss); cnt('bosses'); if (run.boss === e) { $('#bossbar').classList.add('hide'); run.boss = null; } if (run.t - e.born < 45) caHit('ca_quick');
    if (e.boss === 'warden') caHit('ca_varric'); rollClog(e.boss);
    burst(e.x, 0.6, e.z, '#ff6a2a', 60, 6); for (let i = 0; i < 12; i++) dropCoin(e.x + (R() - 0.5) * 3, e.z + (R() - 0.5) * 3, 5);
    awardKillXp(e); if (e.final) { finalKilled(e); return; } dropCasket(e.x, e.z, 4); toast((BOSSES[e.boss] || {}).name + ' is defeated!'); pickBossBar(); return; }
  burst(e.x, 0.6, e.z, '#b02a1a', 6, 2.5);
  if (e.elite) { dropCasket(e.x, e.z, 2); dropCoin(e.x, e.z, 15); }
  awardKillXp(e);
  const lk = 1 + ST.luck;
  if (R() < 0.05 * lk) dropCoin(e.x + 0.3, e.z, 1);
  else if (!run.inv.stomach && R() < 0.005) gems.push({ x: e.x, z: e.z, v: 20, t: 0, pull: 0, coin: 2 });
  else if (R() < 0.0022 * lk) dropCasket(e.x, e.z, 0);
  else if (R() < 0.0016 * (1 + ST.powerup) * lk) dropPowerup(e.x, e.z);
}
function pickBossBar() { const b = enemies.find(x => x.boss && !x.dead); run.boss = b || null; if (b) { $('#bossname').textContent = BOSSES[b.boss].name; $('#bossbar').classList.remove('hide'); } }
function rollClog(boss) { const L = CLOG[run.map.id] || []; for (const [b, item, ch] of L) if (b === boss && !meta.clog[item] && !run.clogGot.includes(item) && R() < ch) { run.clogGot.push(item); toast('New collection log item: ' + item + '!'); sfx('lvl'); } }
// XP: every kill grants its XP instantly (popup). Bones/ashes/hides are a bonus pickup; chance and value rise with size and elites.
// Run Escape itself drops bones worth e.xp on every kill (that is its XP). Tiers 0/20/100/300/1000/3000, cap 400, piles, magnet: unchanged.
const DROP_T = [0, 20, 100, 300, 1000, 3000];
const dropTier = v => { let i = 0; while (i + 1 < DROP_T.length && v >= DROP_T[i + 1]) i++; return i; };
const FAM_OF = { imp: 'ash', demon: 'ash', wraith: 'ash', skull: 'ash', hound: 'hide', husky: 'hide', bat: 'hide' };
const _flat = (n, len, fb) => { if (!A[n]) return fb; const z = size(n); return fit(n, z.y * len / Math.max(z.x, z.z)); };
const DGEO = { bone: _flat('bone', 0.46, new THREE.CapsuleGeometry(0.05, 0.36, 2, 6).rotateZ(Math.PI / 2)), bone2: _flat('bone2', 0.62, new THREE.CapsuleGeometry(0.06, 0.5, 2, 6).rotateZ(Math.PI / 2)),
  skull: A.skull ? fit('skull', 0.3) : new THREE.SphereGeometry(0.15, 8, 6), ribcage: _flat('ribcage', 0.7, new THREE.BoxGeometry(0.6, 0.2, 0.4)),
  ash: new Builder().sph(0, 0.02, 0, 0.2, '#8a8580', 0.32).sph(0.09, 0.05, 0.05, 0.12, '#a39d96', 0.5).sph(-0.08, 0.04, -0.06, 0.11, '#6e6a66', 0.5).sph(0.02, 0.08, -0.01, 0.07, '#b8b2aa', 0.6).geo(),
  hide: new Builder().box(0, 0.025, 0, 0.5, 0.04, 0.34, '#8a5a34').box(0.04, 0.055, 0.01, 0.38, 0.03, 0.25, '#9e6a3e').box(-0.27, 0.025, 0.13, 0.1, 0.03, 0.09, '#7a4a2a').box(-0.27, 0.025, -0.13, 0.1, 0.03, 0.09, '#7a4a2a').box(0.27, 0.025, 0.13, 0.1, 0.03, 0.09, '#7a4a2a').box(0.27, 0.025, -0.13, 0.1, 0.03, 0.09, '#7a4a2a').geo() };
const DMAT = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#2a2418' });
const DIM = {}; for (const k in DGEO) { const im = instPool(DGEO[k], DMAT, 420); for (let i = 0; i < 420; i++) im.setColorAt(i, _C.set('#fff')); DIM[k] = im; }
// [geometry, scale, tint, glow]
const DTIER = { bone: [['bone', 1, '#fffaf0', '#f0e6c8'], ['bone2', 1.05, '#fff2dc', '#f4e2a8'], ['bone2', 1.4, '#e4f0c0', '#b4f070'], ['skull', 1.2, '#dde6ee', '#8ad8ff'], ['ribcage', 1.05, '#ffb898', '#ff7a3a'], ['ribcage', 1.3, '#ffe28a', '#ffd040']],
  ash: [['ash', 0.8, '#bdbdbd', '#d8d0c8'], ['ash', 1, '#8a8a94', '#c8c8e0'], ['ash', 1.2, '#c06a48', '#ff8a4a'], ['ash', 1.4, '#8a6ac8', '#c08aff'], ['ash', 1.6, '#f0d070', '#ffd040']],
  hide: [['hide', 0.85, '#ffffff', '#f0d8a8'], ['hide', 1, '#ece4d8', '#fff0d0'], ['hide', 1.15, '#7aa860', '#b4f070'], ['hide', 1.3, '#6a6a80', '#c8b8ff']] };
const dropDef = g => { const L = DTIER[g.fam] || DTIER.bone; return L[Math.min(L.length - 1, dropTier(g.v))]; };
function xpPop(x, z, v) { if (!v || hits.length >= 90) return; hits.push({ x, y: 1.45, z, v: '+' + v, t: 0, xp: 1 }); }
function awardKillXp(e) {
  const xp = e.boss ? ((BOSSES[e.boss] || {}).xp || 300) * run.endXp : (e.xp || 0);
  if (xp) { gainXp(xp); xpPop(e.x, e.z, Math.round(xp * ST.xp)); }
  const ch = e.boss ? 1 : e.elite ? 0.8 : xp >= 30 ? 0.5 : xp >= 16 ? 0.3 : 0.18;
  if (R() < ch) dropGem(e.x, e.z, xp, FAM_OF[e.m] || 'bone');
}
function dropGem(x, z, v, fam = 'bone') { let n = 0, far = null, fd = -1; for (const g of gems) { if (g.coin || g.fam !== fam) continue; n++; if (g.att || g.pile) continue; const d = Math.abs(g.x - player.x) + Math.abs(g.z - player.z); if (d > fd) { fd = d; far = g; } }
  if (n >= 400 && far) { far.x = x; far.z = z; far.v += v; return; } gems.push({ x, z, v, t: R() * 6, pull: 0, coin: 0, fam, att: false, spd: 0, pile: null, rot: R() * TAU }); }
function dropCoin(x, z, v) { gems.push({ x, z, v, t: R() * 6, pull: 0, coin: 1, att: false, spd: 0, pile: null, rot: R() * TAU }); }
let pileT = 0;
function gatherPiles() { const L = gems.filter(g => g.coin !== 2 && !g.att && !g.pile); L.sort((a, b) => b.v - a.v); const used = new Set();
  for (const o of L) { if (used.has(o)) continue; used.add(o); const od = Math.hypot(o.x - player.x, o.z - player.z);
    for (const r of L) { if (used.has(r) || r.coin !== o.coin || r.fam !== o.fam) continue; if (Math.abs(r.x - o.x) > 2 || Math.abs(r.z - o.z) > 2 || Math.hypot(r.x - o.x, r.z - o.z) > 2) continue; if (Math.hypot(r.x - player.x, r.z - player.z) < od) continue; r.pile = o; used.add(r); } } }
function collectDrop(g) { if (g.coin === 2) { if (!run.inv.stomach) run.hp = Math.min(ST.maxHp, run.hp + ST.maxHp * 0.2); VFX.pop(g.x, g.z, '#ff6a7a'); sfx('coin'); }
  else if (g.coin) { run.coins += g.v * ST.greed; VFX.pop(g.x, g.z, '#ffd040'); sfx('coin'); } else { gainXp(g.v); xpPop(g.x, g.z, Math.round(g.v * ST.xp)); VFX.pop(g.x, g.z, dropDef(g)[3]); sfx('gem'); } }
const CTIER = ['Beginner', 'Easy', 'Medium', 'Hard', 'Elite', 'Master'], CTCOL = ['#c8b89a', '#7aff6a', '#6ab4ff', '#ff6a6a', '#b46aff', '#ffd040'];
function dropCasket(x, z, tier) {
  tier = clamp(tier + (run.hard ? 1 : 0), 0, 5); toast(`A ${CTIER[tier].toLowerCase()} reward casket drops!`);
  if (meta.set.autoAlch && run && mode === 'run' && false) return;
  const g = new THREE.Group(); g.position.set(x, 0, z); const elite = tier >= 2;
  let CG = elite ? (dropCasket.ge || (dropCasket.ge = fit('casket_gold', 0.75))) : (dropCasket.g || (dropCasket.g = fit('casket', 0.7)));
  const box = CG ? new THREE.Mesh(CG, MAT) : new Builder().box(0, 0.25, 0, 0.8, 0.5, 0.55, '#7a4a24').mesh(); g.add(box);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 4, 10, 1, true), new THREE.MeshBasicMaterial({ map: TX.beam, color: CTCOL[tier], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 2; g.add(beam);
  const rays = new THREE.Mesh(flatPlane, addMat(TX.rays, CTCOL[tier], 0.35)); rays.scale.set(2.6, 1, 2.6); rays.position.y = 0.06; g.add(rays);
  scene.add(g); caskets.push({ x, z, g, rays, tier, t: 0 });
}
function hurtPlayer(d, src) { if (player.inv > 0 || mode !== 'run' || run.sprintT > 0 || run.winAt) return; d = Math.max(1, Math.round((d - ST.armor) * ST.dr)); run.hp -= d; player.inv = 0.6; sfx('hurt'); post.hurt = Math.min(1, post.hurt + 0.55 + Math.min(0.4, d / ST.maxHp * 2)); run.hitTaken = true; if (hits.length < 90) hits.push({ x: player.x, y: 2.2, z: player.z, v: d, t: 0, me: 1 });
  if (src && ST.thorns > 0 && !src.dead) damage(src, ST.thorns * ST.dmg, 'thorns');
  if (src && src.boss === 'gaunt') src.hp = Math.min(src.maxHp, src.hp + src.maxHp * 0.01);
  if (run.hp <= 0) { if (run.revives > 0) { run.revives--; run.hp = ST.maxHp * 0.5; player.inv = 2; toast('Ring of Life! You get back up.'); blast(player.x, player.z, 7, 999, 'keg'); } else { run.hp = 0; endRun(false); } } }
function blast(x, z, r, dmg, src, col = '#ff9a3a', fn) { spawnBoom(x, z, r, col, src === 'nova' || src === 'dawn' || src === 'mega' ? 'magic' : 'fire'); sfx('boom'); if (r >= 3) post.punch = Math.max(post.punch, Math.min(1, r / 7)); query(x, z, r, (e, dx, dz) => { const d = Math.hypot(dx, dz) || 1; damage(e, dmg, src, dx / d * 6, dz / d * 6); if (fn) fn(e); }); }
// ---------------- weapons ----------------
function fireWeapon(id, w, o) {
  if (run && (id === run.cls?.weapon || WEAPONS[id].style === 'melee')) player.atkReq = true;
  const px = player.x, pz = player.z;
  switch (id) {
    case 'cleaver': { const swing = (face, dir) => { const arc = o.full ? TAU : o.arc; spawnArc(player.x, player.z, face, arc, o.area, o.full ? '#e0402a' : '#9fb0c8', dir, o.full ? '#ffd0a8' : '#ffffff', !!o.full); let healed = 0;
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
    case 'knives': { const t = nearest(px, pz, 11); if (!t) { w.cd = 0.15; return; } const a0 = Math.atan2(t.x - px, t.z - pz); for (let i = 0; i < o.n; i++) { const a = a0 + (i - (o.n - 1) / 2) * 0.16 + (R() - 0.5) * 0.05; projs.push({ k: 'knife', x: px, z: pz, y: 1.0, vx: Math.sin(a) * o.speed, vz: Math.cos(a) * o.speed, dmg: o.dmg, pierce: o.pierce, life: 0.6, src: id, hit: new Set(), r: 0.3 }); } sfx('shoot'); break; }
    case 'greatsword': { const tg = nearest(px, pz, o.area + 0.5); const fa = tg ? Math.atan2(tg.x - px, tg.z - pz) : player.face; if (tg) player.face = fa; const arc = o.full ? TAU : o.arc; spawnArc(px, pz, fa, arc, o.area, o.full ? '#e8a82a' : '#c8b890', 1, o.full ? '#fff0b0' : '#fff8e8', !!o.full);
      query(px, pz, o.area, (e, dx, dz) => { let a = Math.atan2(dx, dz) - fa; a = Math.atan2(Math.sin(a), Math.cos(a)); if (o.full || Math.abs(a) < arc / 2 + 0.2) { const d = Math.hypot(dx, dz) || 1; damage(e, o.dmg, id, dx / d * 5, dz / d * 5); } }); player.swing = 0.3; sfx('swing'); break; }
    case 'dawn': { const pool = enemies.filter(e => !e.dead && (e.x - px) ** 2 + (e.z - pz) ** 2 < o.range * o.range); if (!pool.length) { w.cd = 0.3; return; }
      for (let i = 0; i < o.n; i++) { const t = pool[(R() * pool.length) | 0]; const tx = t.x, tz = t.z; teles.push({ x: tx, z: tz, r: o.rad, t: 0, life: 0.35, fn: () => { blast(tx, tz, o.rad, o.dmg, id, '#ffe89a', o.hold ? (e => { e.freeze = 1.2 * ST.dur; }) : null); spawnBolt(tx, tz); } }); } break; }
    case 'nova': { const ts = nearestN(px, pz, 9, o.n); if (!ts.length) { w.cd = 0.3; return; } for (const t of ts) blast(t.x, t.z, o.rad, o.dmg, id, '#bfefff', e => { if (!e.boss) e.freeze = o.fr; e.slow = o.fr + 1; }); break; }
    case 'crossbow': { const t = nearest(px, pz, 16); if (!t) { w.cd = 0.2; return; } const a0 = Math.atan2(t.x - px, t.z - pz); for (let i = 0; i < o.n; i++) { const a = a0 + (i - (o.n - 1) / 2) * 0.08; projs.push({ k: 'cbolt', x: px, z: pz, y: 1.1, vx: Math.sin(a) * o.speed, vz: Math.cos(a) * o.speed, dmg: o.dmg, pierce: o.pierce, life: 0.9, src: id, hit: new Set(), r: 0.35 }); } sfx('shoot'); break; }
    case 'chakram': { const t = nearest(px, pz, o.range + 3); const a0 = t ? Math.atan2(t.x - px, t.z - pz) : player.face; for (let i = 0; i < o.n; i++) { const a = a0 + (i - (o.n - 1) / 2) * 0.5; projs.push({ k: 'chakram', x: px, z: pz, y: 1.0, vx: Math.sin(a) * o.speed, vz: Math.cos(a) * o.speed, dmg: o.dmg, pierce: 999, life: 4, half: o.range / o.speed, t: 0, ret: 1, src: id, hit: new Set(), r: 0.5 }); } sfx('swing'); break; }
  }
}
function updWeapons(dt) {
  auraMesh.visible = false;
  for (const id of run.wOrder) { const w = run.w[id]; const o = wstat(id, w); w.o = o; w.cd -= dt;
    if (id === 'aura') { auraMesh.visible = true; auraMesh.position.set(player.x, 0.08, player.z); auraMesh.scale.set(o.rad * 2, 1, o.rad * 2); const U = VFX.auraMat.uniforms; U.uT.value += dt; U.uEvo.value = w.evo ? 1 : 0; U.uCol.value.set(w.evo ? '#ffd870' : '#a8e890'); }
    if (id === 'orbit' && w.on > 0) { w.on -= dt; w.ang = (w.ang || 0) + dt * 3.6; for (let i = 0; i < o.n; i++) { const a = w.ang + i / o.n * TAU; const bx = player.x + Math.sin(a) * o.rad, bz = player.z + Math.cos(a) * o.rad;
        query(bx, bz, 0.6, (e) => { if ((e.ohit || 0) > run.t) return; e.ohit = run.t + 0.4; damage(e, o.dmg, id, Math.sin(a) * 4, Math.cos(a) * 4); }); } }
    if (w.cd <= 0) { w.cd = o.cd; const n0 = projs.length; fireWeapon(id, w, o); if (w.evo) for (let i = n0; i < projs.length; i++) projs[i].evo = 1; }
  }
}
// mega rares (Part C): extra attacks per owned mega, stacking with level
function updMegas(dt) { const M = run.mega; if (!M) return; const px = player.x, pz = player.z; const T = run.megaT;
  const sc = (1 + run.t / 300);
  if (M.greatbow) { T.greatbow = (T.greatbow || 0) - dt; if (T.greatbow <= 0) { T.greatbow = 1.2; let best = null; for (const e of enemies) if (!e.dead && (e.x - px) ** 2 + (e.z - pz) ** 2 < 300 && (!best || e.maxHp > best.maxHp)) best = e;
    if (best) { const a = Math.atan2(best.x - px, best.z - pz); projs.push({ k: 'big', x: px, z: pz, y: 1.3, vx: Math.sin(a) * 22, vz: Math.cos(a) * 22, dmg: 60 * M.greatbow * sc * ST.dmg, pierce: 999, life: 1.2, src: 'mega', hit: new Set(), r: 0.9 }); sfx('shoot'); } } }
  if (M.umbral) { T.umbral = (T.umbral || 0) - dt; if (T.umbral <= 0) { T.umbral = 0.9; const ts = nearestN(px, pz, 13, 1 + (M.umbral >> 1)); for (const t of ts) { const a = Math.atan2(t.x - px, t.z - pz); projs.push({ k: 'orb', x: px, z: pz, y: 1.2, vx: Math.sin(a) * 12, vz: Math.cos(a) * 12, dmg: 40 * M.umbral * sc * ST.dmg, pierce: 0, life: 1.4, src: 'mega', hit: new Set(), r: 0.45, boom: 1.8, bcol: '#b46aff' }); } } }
  if (M.reaper) { T.reaper = (T.reaper || 0) - dt; if (T.reaper <= 0) { T.reaper = 1.4; spawnArc(px, pz, player.face, TAU, 4.5, '#a01a3a', 1, '#ffb0c8', true); query(px, pz, 4.5, (e, dx, dz) => { const d = Math.hypot(dx, dz) || 1; damage(e, 50 * M.reaper * sc * ST.dmg, 'mega', dx / d * 4, dz / d * 4); }); } }
  if (M.aegis) { T.aegis = (T.aegis || 0) - dt; if (T.aegis <= 0) { T.aegis = 3; blast(px, pz, 4, 20 * M.aegis * sc * ST.dmg, 'mega', '#ffe27a'); } }
  if (M.penance) { T.penance = (T.penance || 0) - dt; if (T.penance <= 0) { T.penance = 2; const t = nearest(px, pz, 10); if (t) { const tx = t.x, tz = t.z; query(tx, tz, 5, (e, dx, dz) => { if (!e.boss) { e.kx -= dx * 3; e.kz -= dz * 3; } }); teles.push({ x: tx, z: tz, r: 3, t: 0, life: 0.45, fn: () => blast(tx, tz, 3, 60 * M.penance * sc * ST.dmg, 'mega', '#7affd0') }); } } }
}
function updProjs(dt) {
  for (let i = projs.length - 1; i >= 0; i--) { const p = projs[i]; p.life -= dt;
    if (p.lob) { p.t += dt; const k = Math.min(1, p.t / 0.55); p.x = p.sx + (p.tx - p.sx) * k; p.z = p.sz + (p.tz - p.sz) * k; p.y = 1 + Math.sin(k * Math.PI) * 3;
      if (k >= 1) { pools.push({ x: p.tx, z: p.tz, r: p.o.rad, life: p.o.dur, dmg: p.o.dmg, tick: 0, src: p.src }); spawnBoom(p.tx, p.tz, p.o.rad * 0.7, '#ff7a2a'); projs.splice(i, 1); } continue; }
    if (p.ret) { p.t += dt; if (p.t > p.half && !p.back) { p.back = 1; p.hit.clear(); } if (p.back) { const dx = player.x - p.x, dz = player.z - p.z, d = Math.hypot(dx, dz) || 1, sp = Math.hypot(p.vx, p.vz); p.vx = dx / d * sp; p.vz = dz / d * sp; if (d < 0.7) p.life = 0; } }
    p.x += p.vx * dt; p.z += p.vz * dt; let done = p.life <= 0 || (p.k !== 'shard' && !p.ret && p.k !== 'big' && blocked[(p.z | 0) * W + (p.x | 0)] && p.y < 3.5);
    if (!done) query(p.x, p.z, p.r, (e) => { if (done || p.hit.has(e)) return; p.hit.add(e);
      if (p.boom) { blast(p.x, p.z, p.boom, p.dmg, p.src, p.bcol); done = true; p.boomed = 1; return; }
      const l = Math.hypot(p.vx, p.vz) || 1; damage(e, p.dmg, p.src, p.vx / l * 2.5, p.vz / l * 2.5); if (p.slow) e.slow = 1.5; if (p.freeze) e.freeze = 0.8; if (p.pierce-- <= 0) done = true; });
    if (done) { if (p.boom && !p.boomed) blast(p.x, p.z, p.boom, p.dmg, p.src, p.bcol); projs.splice(i, 1); } }
  for (let i = pools.length - 1; i >= 0; i--) { const p = pools[i]; p.life -= dt; p.tick -= dt; if (p.tick <= 0) { p.tick = 0.3; query(p.x, p.z, p.r, (e) => damage(e, p.dmg, p.src)); } if (p.life <= 0) pools.splice(i, 1); }
  for (let i = teles.length - 1; i >= 0; i--) { const t = teles[i]; t.t += dt; if (t.t >= t.life) { teles.splice(i, 1); t.fn(); } }
  for (let i = meteors.length - 1; i >= 0; i--) { const m = meteors[i]; m.t += dt; if (m.t >= m.life) meteors.splice(i, 1); }
  for (let i = eshots.length - 1; i >= 0; i--) { const s = eshots[i]; s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt; if ((s.x - player.x) ** 2 + (s.z - player.z) ** 2 < 0.5) { hurtPlayer(s.dmg); s.life = 0; } if (s.life <= 0) eshots.splice(i, 1); }
}
// ---------------- enemies ----------------
function spawnPos(rad) { for (let k = 0; k < 10; k++) { const a = R() * TAU, r = rad + R() * 3; const x = player.x + Math.sin(a) * r, z = player.z + Math.cos(a) * r; if (x < 5 || z < 5 || x > W - 5 || z > W - 5) continue; const c = (z | 0) * W + (x | 0); if (blocked[c] || fdist[c] < 0) continue; return [x, z]; } return null; }
const viewRad = () => Math.max(13, camDist * 0.42 * Math.max(1, camera.aspect));
const SPDK = 1.15; // reference tiles/s -> world units/s
// reference scaling: HP 1 + m*0.05 + m^2*0.004, damage 1 + max(0, m-5)*0.03, x map difficulty, x endless round
const hpScale = () => { const m = run.t / 60; return (1 + m * 0.05 + m * m * 0.004) * run.mhp * run.endHp * (run.inv.hardened ? 1.3 : 1); };
const dmgScale = () => { const m = run.t / 60; return (1 + Math.max(0, m - 5) * 0.03) * run.mdmg * run.endDmg; };
function spawnEnemy(type, pos, elite = false) { if (!pos) return null; const d = ENEMIES[type]; if (!d) return null; const T = ETYPE[d.m] || { h: 1 };
  const hp = d.hp * hpScale() * (elite ? 8 : 1); const sc = d.sc * (elite ? 1.6 : 1);
  const e = { type, m: d.m, tint: tintOf(d.tint), x: pos[0], z: pos[1], vx: 0, vz: 0, kx: 0, kz: 0, hp, maxHp: hp, spd: d.spd * SPDK * (0.92 + R() * 0.16) * (elite ? 0.85 : 1) * (run.inv.path ? 1.15 : 1), dmg: d.dmg * dmgScale() * (elite ? 1.25 * (run.inv.fuse ? 1.25 : 1) : 1),
    r: d.r * (elite ? 1.5 : 1), fly: d.fly, shoot: d.shoot, sht: 1 + R() * 2, ph: R() * 6, face: 0, flash: 0, slow: 0, freeze: 0, elite, scale: sc, h: (T.h * sc) + (T.fly || 0), px: pos[0], pz: pos[1], aph: R() * 6, _fl: false, dead: false, boss: null, xp: d.xp * (elite ? 5 : 1) * run.endXp };
  enemies.push(e); run.seen[type] = 1; return e; }
function spawnBoss(id, hpO, final) { const d = BOSSES[id]; const pos = spawnPos(viewRad() - 3) || [clamp(player.x + 8, 6, W - 6), player.z];
  const hp = (hpO || d.hp) * run.mhp * run.endHp * (run.hard ? 1.25 : 1) * (run.inv.hardened ? 1.3 : 1); const skinned = d.m === 'b_warden' || d.m === 'b_drake';
  const e = { type: id, boss: id, final: !!final, style: d.style, x: pos[0], z: pos[1], px: pos[0], pz: pos[1], aph: 0, _fl: false, dead: false, vx: 0, vz: 0, kx: 0, kz: 0, hp, maxHp: hp, spd: d.spd * SPDK * 0.95, dmg: 3 * dmgScale(), adm: 7 * dmgScale() * (final ? 1.35 : 1) * (run.inv.fuse ? 1.25 : 1), r: d.r, fly: d.m === 'wyvern' || d.m === 'b_drake' || d.m === 'wraith',
    ph: 0, face: 0, flash: 0, slow: 0, freeze: 0, atk: 3, charge: 0, born: run.t, scale: d.sc, tint: tintOf(d.tint), m: d.m, h: skinned ? (id === 'drake' ? 3.4 : 4.4) : ((ETYPE[d.m] || { h: 1 }).h * d.sc + ((ETYPE[d.m] || {}).fly || 0)) };
  if (skinned) { e.model = makeChar(d.m, { simple: true, loco: id === 'drake' ? 'fly' : 'walk' }); scene.add(e.model); e.type = id === 'warden' ? 'bone_sentry' : 'ember_imp'; }
  enemies.push(e); run.seen[id] = 1; run.boss = e; $('#bossname').textContent = d.name; $('#bossbar').classList.remove('hide'); toast(d.name + (final ? ' has come!' : ' has arrived!')); sfx('roar'); post.punch = 1; return e; }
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
    if (e.shoot) { e.sht -= dt; if (d < 4) spd *= 0.3; if (e.sht <= 0 && d < 10) { e.sht = 3; eshots.push({ x: e.x, z: e.z, vx: mx * 6, vz: mz * 6, dmg: e.dmg, life: 2 }); } }
    if (e.boss) { bossAI(e, dt, dx, dz, d); if (e.charge > 0) spd = 0; }
    e.vx += (mx * spd - e.vx) * Math.min(1, dt * 8); e.vz += (mz * spd - e.vz) * Math.min(1, dt * 8);
    e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; const dmp = Math.pow(0.0005, dt); e.kx *= dmp; e.kz *= dmp;
    if (Math.abs(e.vx) + Math.abs(e.vz) > 0.1) { const ta = Math.atan2(e.vx, e.vz); let da = ta - e.face; da = Math.atan2(Math.sin(da), Math.cos(da)); e.face += da * Math.min(1, dt * 10); }
    e.ph += dt * spd * 3.2;
    if (d < e.r + 0.45) hurtPlayer(e.dmg, e);
  }
  for (let ii = 0; ii < enemies.length; ii++) { const e = enemies[ii]; if (e.dead) continue; if (!e.boss) { sepE = e; query(e.x, e.z, e.r, sepCb); }
    if (!e.fly) collide(e, e.r * 0.8); else { e.x = clamp(e.x, 3, W - 3); e.z = clamp(e.z, 3, W - 3); } }
  { let j = 0; for (let i = 0; i < enemies.length; i++) if (!enemies[i].dead) enemies[j++] = enemies[i]; enemies.length = j; }
}
// boss patterns by style; enrage at 50% (75% with Feeling Special; sooner on Hard) makes them attack faster
function bossAI(e, dt, dx, dz, d) { const enr = e.hp < e.maxHp * (run.inv.special ? 0.75 : run.hard ? 0.6 : 0.5); const fast = (enr ? 0.7 : 1) * (run.hard ? 0.85 : 1);
  e.atk -= dt * (e.style === 'rage' ? 1 + 2 * (1 - e.hp / e.maxHp) : 1);
  if (e.charge > 0) { e.charge -= dt; return; }
  if (e.atk > 0) return; const A = e.adm * (e.style === 'rage' ? 1 + (1 - e.hp / e.maxHp) : 1);
  const slam = (r, life = 1.0) => { const tx = e.x + dx / d * Math.min(d, 2), tz = e.z + dz / d * Math.min(d, 2); e.charge = life; teles.push({ x: tx, z: tz, r, t: 0, life, fn: () => { spawnBoom(tx, tz, r, '#c8b8a0'); sfx('boom'); if ((player.x - tx) ** 2 + (player.z - tz) ** 2 < r * r) hurtPlayer(A, e); } }); };
  const spread = (n, sp = 9) => { const a0 = Math.atan2(dx, dz); for (let i = -n; i <= n; i++) { const a = a0 + i * 0.13; eshots.push({ x: e.x, z: e.z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, dmg: A * 0.7, life: 1.8 }); } e.charge = 0.5; sfx('boom'); };
  const rain = (n, r = 1.8) => { for (let i = 0; i < n; i++) { const tx = player.x + (R() - 0.5) * 9, tz = player.z + (R() - 0.5) * 9; teles.push({ x: tx, z: tz, r, t: 0, life: 1.1, fn: () => { spawnBoom(tx, tz, r, '#ff5a1a'); sfx('boom'); if ((player.x - tx) ** 2 + (player.z - tz) ** 2 < r * r) hurtPlayer(A * 0.9, e); } }); meteors.push({ x: tx, z: tz, t: 0, life: 1.1 }); } };
  const st = e.style;
  if (st === 'melee' || st === 'leech' || st === 'rage') { slam(enr ? 4.4 : 3.6); e.atk = 4.2 * fast;
    if (e.boss === 'warden' && !e.summoned && enr) { e.summoned = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spawnEnemy('bone_sentry', [clamp(e.x + Math.sin(a) * 4, 6, W - 6), clamp(e.z + Math.cos(a) * 4, 6, W - 6)]); } toast('The Warden calls his sentries!'); } }
  else if (st === 'ranged') { if (d > 3 || R() < 0.6) { spread(enr ? 5 : 3, 8); e.atk = 2.8 * fast; } else { slam(3); e.atk = 3.5 * fast; } }
  else if (st === 'drake') { if (R() < 0.55) { spread(4); e.atk = 3.2 * fast; } else { rain(enr ? 8 : 6); e.atk = 4 * fast; } }
  else if (st === 'summon') { if (!e.sumT || run.t > e.sumT) { e.sumT = run.t + 12; const ros = curWave()[4]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; spawnEnemy(ros[(R() * ros.length) | 0][0], [clamp(e.x + Math.sin(a) * 3, 6, W - 6), clamp(e.z + Math.cos(a) * 3, 6, W - 6)]); } toast((BOSSES[e.boss] || {}).name + ' calls for aid!'); e.atk = 2.5; }
    else { spread(3, 7); e.atk = 3 * fast; } }
  else if (st === 'jad') { if (R() < 0.5) { const tx = player.x, tz = player.z; e.charge = 1.6; teles.push({ x: tx, z: tz, r: 2.6, t: 0, life: 1.6, fn: () => { spawnBoom(tx, tz, 2.6, '#ff3a1a'); sfx('boom'); if ((player.x - tx) ** 2 + (player.z - tz) ** 2 < 6.8) hurtPlayer(A * 1.5, e); } }); meteors.push({ x: tx, z: tz, t: 0, life: 1.6 }); e.atk = 3 * fast; } else { slam(4.2, 1.3); e.atk = 3.6 * fast; } }
}
function curWave() { const W8 = run.md.waves; const tt = run.round > 0 ? 9999 : run.t; let w = W8[0]; for (const x of W8) if (x[0] <= tt) w = x; return w; }
function director(dt) {
  const t = run.t, vr = viewRad(); const w = curWave();
  const crowd = (run.hard ? 1.25 : 1) * (run.inv.throng ? 1.4 : 1) * (1 + 0.25 * run.round) * (isTouch ? 0.85 : 1) * (run.boss ? 0.8 : 1);
  let alive = 0; for (const e of enemies) if (!e.boss) alive++;
  const maxA = Math.min(Math.round(w[3] * crowd), ECAP - 6), minA = Math.min(Math.round(w[2] * crowd), maxA);
  let n = alive < minA ? Math.min(minA - alive, 8) : 0; run.spawnAcc += w[1] * crowd * dt; while (run.spawnAcc >= 1) { run.spawnAcc--; n++; }
  const ros = w[4], tot = ros.reduce((a, r) => a + r[1], 0);
  for (let i = 0; i < n && alive + i < maxA; i++) { let r = R() * tot, k = 0; for (; k < ros.length - 1; k++) { r -= ros[k][1]; if (r <= 0) break; } spawnEnemy(ros[k][0], spawnPos(vr)); }
  // timed events (elites, rings, bosses, final boss); Blood Moon brings bosses a minute early
  const base = run.round > 0 ? 900 + 300 * (run.round - 1) : 0;
  for (let i = 0; i < run.md.events.length; i++) { const ev = run.md.events[i]; const isB = ev.kind === 'boss' || ev.kind === 'finalBoss';
    let at = ev.at - (isB && run.inv.moon ? 60 : 0);
    if (run.round > 0) { if (ev.kind !== 'finalBoss' && ev.kind !== 'elite' && ev.kind !== 'ring') continue; at = ev.kind === 'finalBoss' ? 900 + 300 * run.round : base + (ev.at % 300); }
    const key = run.round + ':' + i; if (run.ev[key] || t < at) continue; run.ev[key] = 1;
    if (ev.kind === 'elite') { for (let k = 0; k < (run.hard || run.inv.eliteg ? 2 : 1); k++) { const e = spawnEnemy(ev.id, spawnPos(vr), true); if (e && k === 0) toast('An elite ' + ENEMIES[ev.id].name + ' appears!'); } }
    else if (ev.kind === 'ring') { const n2 = Math.round(ev.n * (run.hard ? 1.25 : 1)); for (let k = 0; k < n2; k++) { const a = k / n2 * TAU; const x = player.x + Math.sin(a) * (vr - 2), z = player.z + Math.cos(a) * (vr - 2); if (x > 5 && z > 5 && x < W - 5 && z < W - 5 && (ENEMIES[ev.id].fly || !blocked[(z | 0) * W + (x | 0)])) spawnEnemy(ev.id, [x, z]); } toast('They surround you!'); }
    else spawnBoss(ev.id, ev.hp, ev.kind === 'finalBoss'); }
  const fin = run.round > 0 ? 900 + 300 * run.round : 900; if (!run.warned[fin] && t >= fin - 15) { run.warned[fin] = 1; toast(run.map.warn || 'The final boss is coming...'); }
  // random visitors
  if (t >= run.nextVisit) { run.nextVisit = t + 100 + R() * 60; spawnVisitor(); }
}
function updPickups(dt) {
  const mr = ST.magnet; pileT -= dt; if (pileT <= 0) { pileT = 0.8; gatherPiles(); }
  for (let i = gems.length - 1; i >= 0; i--) { const g = gems[i]; g.t += dt; const dx = player.x - g.x, dz = player.z - g.z, d = Math.hypot(dx, dz);
    if (!g.att && (g.pull || d < mr)) { g.att = true; g.spd = 1.8; g.pile = null; }
    if (g.att) { g.spd = Math.min(g.spd + 42 * dt, 21); const s = Math.min(d, g.spd * dt); g.x += dx / (d || 1) * s; g.z += dz / (d || 1) * s; }
    else if (g.pile) { const o = g.pile; if (!gems.includes(o) || o.att) { g.pile = null; } else { const px = o.x - g.x, pz = o.z - g.z, pd = Math.hypot(px, pz); if (pd < 0.2) { o.v += g.v; gems.splice(i, 1); continue; } const s = Math.min(pd, 4.5 * dt); g.x += px / pd * s; g.z += pz / pd * s; } }
    if (d < 0.6) { collectDrop(g); gems.splice(i, 1); } }
  for (let i = caskets.length - 1; i >= 0; i--) { const c = caskets[i]; c.t += dt; c.rays.rotation.y += dt * 0.6; c.g.children[0].position.y = Math.abs(Math.sin(c.t * 3)) * 0.15;
    if ((player.x - c.x) ** 2 + (player.z - c.z) ** 2 < 1.2) { scene.remove(c.g); caskets.splice(i, 1); openCasket(c.tier); break; } }
  for (let i = pups.length - 1; i >= 0; i--) { const u = pups[i]; u.t += dt; if (u.t > 30) { pups.splice(i, 1); continue; } if ((player.x - u.x) ** 2 + (player.z - u.z) ** 2 < 1.1) { pups.splice(i, 1); usePowerup(u.k); } }
}
function gainXp(v) { run.xp += v * ST.xp; while (run.xp >= run.xpNext) { run.xp -= run.xpNext; run.lvl++; run.xpNext = XP_NEXT(run.lvl); run.pendingLv++; } }
// ---------------- power-ups (ground drops; Runecraft raises the rate) ----------------
const PU = { magnet: ['Lodestone', '#4ab0ff', 'Every shard flies to you.'], stopwatch: ['Stopped Clock', '#e8e8ff', 'Foes freeze for 8 seconds.'], purge: ['Purging Bell', '#ffe27a', 'Smites every foe in sight; bosses lose 10%.'],
  sprint: ['Wind Sprint', '#7aff9a', '8 seconds untouchable and quick.'], cannon: ['Dwarf Cannon', '#c8a070', 'A cannon fires at everything near for 20 seconds.'] };
let pups = [], cannons = [];
function dropPowerup(x, z) { const ks = Object.keys(PU); pups.push({ x, z, k: ks[(R() * ks.length) | 0], t: 0 }); }
function usePowerup(k) { const [name] = PU[k]; toast(name + '! ' + PU[k][2]); sfx('lvl'); cnt('powerups');
  if (k === 'magnet') for (const g of gems) { if (g.coin !== 2) g.pull = 1; }
  else if (k === 'stopwatch') { run.freezeT = 8; }
  else if (k === 'purge') { const vr = viewRad(); for (const e of enemies) { if (e.dead) continue; if ((e.x - player.x) ** 2 + (e.z - player.z) ** 2 > vr * vr) continue; if (e.boss) damage(e, e.maxHp * 0.1, 'power'); else damage(e, e.hp + 1, 'power'); } spawnBoom(player.x, player.z, 8, '#ffe27a'); }
  else if (k === 'sprint') run.sprintT = 8;
  else if (k === 'cannon') cannons.push({ x: player.x, z: player.z, t: 20, cd: 0 }); }
function updCannons(dt) { for (let i = cannons.length - 1; i >= 0; i--) { const c = cannons[i]; c.t -= dt; c.cd -= dt; if (c.t <= 0) { cannons.splice(i, 1); continue; }
  if (c.cd <= 0) { const t = nearest(c.x, c.z, 10); if (t) { c.cd = 0.3; const a = Math.atan2(t.x - c.x, t.z - c.z); projs.push({ k: 'fire', x: c.x, z: c.z, y: 1, vx: Math.sin(a) * 16, vz: Math.cos(a) * 16, dmg: 10 * hpScale() * 0.6, pierce: 0, life: 1, src: 'power', hit: new Set(), r: 0.35 }); } } } }
// ---------------- random visitors ----------------
const VISIT = { pie: ['The Pie Wife', 'Offers a warm pie: restores 40% HP.'], pedlar: ['A shady pedlar', 'Leaves a reward casket.'], sprout: ['An odd sprout', 'Eat it: +30% move speed for 20 s.'], footpad: ['Footpad ambush!', 'A footpad captain jumps out!'] };
let visitor = null;
function spawnVisitor() { const ks = ['pie', 'pedlar', 'sprout']; if (run.t > 240) ks.push('footpad'); const k = ks[(R() * ks.length) | 0];
  if (k === 'footpad') { const e = spawnEnemy('brigand', spawnPos(viewRad() - 2), true); if (e) { e.maxHp = e.hp = 450 * run.mhp * run.endHp * (1 + run.t / 600); e.scale *= 1.2; e.tint = tintOf('#ff9a6a'); } toast(VISIT.footpad[0] + ' ' + VISIT.footpad[1]); return; }
  if (visitor) removeVisitor(); const p = spawnPos(7) || [player.x + 5, player.z]; const m = makeChar(k === 'pie' ? 'p_oath' : k === 'pedlar' ? 'p_huntress' : 'p_adept', { simple: true, loco: 'idle' });
  if (m) { m.position.set(p[0], 0, p[1]); m.scale.setScalar(k === 'sprout' ? 0.6 : 0.9); scene.add(m); }
  visitor = { k, x: p[0], z: p[1], t: 25, m }; toast(VISIT[k][0] + ' appears nearby. ' + VISIT[k][1]); }
function removeVisitor() { if (visitor && visitor.m) scene.remove(visitor.m); visitor = null; }
function updVisitor(dt) { if (!visitor) return; const v = visitor; v.t -= dt; if (v.m && v.m.userData.upd) { v.m.rotation.y = Math.atan2(player.x - v.x, player.z - v.z); v.m.userData.upd(dt, false, false); }
  if ((player.x - v.x) ** 2 + (player.z - v.z) ** 2 < 2.6) { if (v.k === 'pie') { if (!run.inv.stomach) run.hp = Math.min(ST.maxHp, run.hp + ST.maxHp * 0.4); burst(player.x, 1, player.z, '#ff7a8a', 16); toast('Delicious pie!'); }
    else if (v.k === 'pedlar') dropCasket(v.x, v.z, 1); else { run.sproutT = 20; toast('You feel light on your feet!'); } sfx('coin'); removeVisitor(); return; }
  if (v.t <= 0) { if (v.k === 'pie') toast('The Pie Wife wanders off.'); removeVisitor(); } }
function updPlayer(dt) {
  let ix = 0, iz = 0; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
  if (joy.on) { ix = joy.dx; iz = joy.dz; }
  { const k = Math.min(1, dt * 22); player.ix = (player.ix || 0) + (ix - (player.ix || 0)) * k; player.iz = (player.iz || 0) + (iz - (player.iz || 0)) * k; if (Math.abs(player.ix) < 0.01 && !ix) player.ix = 0; if (Math.abs(player.iz) < 0.01 && !iz) player.iz = 0; ix = player.ix; iz = player.iz; }
  const l = Math.hypot(ix, iz); const moving = l > 0.12; if (l > 1) { ix /= l; iz /= l; }
  const sp = ST.speed; player.vx = ix * sp; player.vz = iz * sp; player.x += player.vx * dt; player.z += player.vz * dt; collide(player, 0.38);
  if (moving) { const ta = Math.atan2(ix, iz); let da = ta - player.face; da = Math.atan2(Math.sin(da), Math.cos(da)); player.face += da * Math.min(1, dt * 14); }
  player.inv -= dt; run.hp = Math.min(ST.maxHp, run.hp + ST.regen * dt); run.furyT -= dt; run.freezeT -= dt; run.sproutT -= dt; run.sprintT -= dt;
  const m = player.model; { let da = player.face - m.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); m.rotation.y += da * Math.min(1, dt * 16); } player.moving = moving;
  if (player.swing > 0) player.swing -= dt;
  m.visible = !(player.inv > 0 && ((player.inv * 20) | 0) % 2);
}
function update(dt) {
  run.t += dt * (run.inv.haste ? 1.25 : 1); ST = stats(); if (run.winAt && run.t >= run.winAt) { endRun(true); return; }
  flowT -= dt; if (flowT <= 0) { flowT = 0.2; updateFlow(); }
  updPlayer(dt); director(dt); rebuildGrid(); updWeapons(dt); updMegas(dt); updCannons(dt); updProjs(dt); updEnemies(dt); rebuildGrid(); updPickups(dt); updVisitor(dt); liveCA(dt);
  if (run.pendingLv > 0 && mode === 'run') openLevelUp();
}
// ---------------- render sync ----------------
const FLASH = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const counts = {};
function syncEnemies(dt) {
  for (const t in EI) counts[t] = 0; let si = 0; shadows.count = ECAP + 20;
  for (let ii = 0; ii < enemies.length; ii++) { const e = enemies[ii]; if (e.dead) continue;
    const ex = e.px === undefined ? e.x : e.px + (e.x - e.px) * alpha, ez = e.pz === undefined ? e.z : e.pz + (e.z - e.pz) * alpha;
    if (e.model) { const m = e.model; m.position.set(ex, 0, ez); m.rotation.y = e.face; const u = m.userData;
      if (e.boss === 'drake') m.position.y = 1.1 + 0.25 * Math.sin(time * 2);
      if (u.upd) u.upd(dt, true, e.charge > 0 || (e.atk !== undefined && e.atk < 0.3 && Math.hypot(player.x - e.x, player.z - e.z) < 4));
      const fl = e.flash > 0; if (fl !== e._fl) { e._fl = fl; m.traverse(o => { if (o.isMesh) o.material = fl ? FLASH : MATC; }); } continue; }
    const I = EI[e.m]; if (!I) continue; const T = I.T || {}; const i = counts[e.m]; if (i >= I.cap) continue; counts[e.m]++; const s = e.scale * (T.sc || 1); const sp = Math.sqrt(e.vx * e.vx + e.vz * e.vz);
    e.aph += dt / (T.dur || 1) * (e.fly || !T.ref ? 1 : Math.max(0.45, Math.min(1.8, sp / T.ref))) * (e.boss ? 0.8 : 1);
    const hov = e.fly ? (T.fly || 0) + 0.12 * Math.sin(e.ph * 2) : 0;
    _Q.setFromAxisAngle(_Y, e.face); _M.compose(_V.set(ex, hov, ez), _Q, _S.set(s, s, s));
    if (si < shadows.count) { _M2.compose(_V.set(ex, 0.03, ez), _Q.identity(), _S.set(e.r * 2.4, 1, e.r * 2.4)); shadows.setMatrixAt(si++, _M2); }
    if (e.flash > 0) _C.setRGB(4, 4, 4); else { _C.copy(e.tint || _ONEC); if (e.elite) _C.multiply(ELITE_TINT); } if (e.freeze > 0 || run.freezeT > 0) _C.setRGB(0.6, 0.9, 1.6);
    I.im.setMatrixAt(i, _M); I.im.setColorAt(i, _C);
    { const K = I.K, arr = I.im.morphTexture.source.data.data, row = (K + 1) * i, u = (e.aph - Math.floor(e.aph)) * K, f = u | 0, a = u - f; arr[row] = 1; for (let k = 1; k <= K; k++) arr[row + k] = 0; arr[row + 1 + f] = 1 - a; arr[row + 1 + (f + 1) % K] += a; }
  }
  for (const t in EI) { const im = EI[t].im; im.count = counts[t]; im.visible = counts[t] > 0; if (!im.visible) continue; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.morphTexture.needsUpdate = true; }
  { const add = (x, z, r) => { if (si < shadows.count) { _M2.compose(_V.set(x, 0.03, z), _Q.identity(), _S.set(r, 1, r)); shadows.setMatrixAt(si++, _M2); } }; add(player.rx ?? player.x, player.rz ?? player.z, 0.9); for (const e of enemies) if (e.model && !e.dead) add(e.x, e.z, e.r * 2.6); }
  shadows.count = si; shadows.instanceMatrix.needsUpdate = true;
}
const _ONEC = new THREE.Color(1, 1, 1);
const dx = g => player.x - g.x, dz = g => player.z - g.z;
function syncFx(time) {
  const P = {}; for (const k in projMeshes) P[k] = 0;
  for (const p of projs) { const im = projMeshes[p.k]; if (!im || P[p.k] >= im.instanceMatrix.count - 2) continue; const a = p.lob ? 0 : Math.atan2(p.vx, p.vz); const spin = p.k === 'chakram' || p.k === 'orb';
    _M.compose(_V.set(p.x, p.y, p.z), _Q.setFromEuler(_E.set(p.lob ? time * 10 : 0, spin ? time * 14 : a, 0)), _S.set(1, 1, 1)); im.setMatrixAt(P[p.k]++, _M); }
  for (const s of eshots) { if (P.eshot >= 199) break; _M.compose(_V.set(s.x, 1.2, s.z), _Q.identity(), _S.set(1, 1, 1)); projMeshes.eshot.setMatrixAt(P.eshot++, _M); }
  for (const m of meteors) { if (P.meteor >= 39) break; const k = m.t / m.life; _M.compose(_V.set(m.x - 3 * (1 - k), 12 * (1 - k), m.z - 2 * (1 - k)), _Q.identity(), _S.set(1, 1, 1)); projMeshes.meteor.setMatrixAt(P.meteor++, _M); }
  if (run) { const w = run.w.orbit; if (w && w.on > 0 && w.o) for (let i = 0; i < Math.min(39, w.o.n); i++) { const a = w.ang + i / w.o.n * TAU; _M.compose(_V.set(player.x + Math.sin(a) * w.o.rad, 0.9, player.z + Math.cos(a) * w.o.rad), _Q.setFromEuler(_E.set(0, a + Math.PI / 2, 0)), _S.set(1.2, 1.2, 1.2)); projMeshes.blade.setMatrixAt(P.blade++, _M); } }
  for (const p of projs) { if (p.lob) { VFX.quad(p.x, p.y, p.z, 0.5, '#9ae0ff', 0.35); continue; } const ev = p.evo, v = Math.hypot(p.vx, p.vz) || 1;
    switch (p.k) {
      case 'arrow': VFX.quad(p.x, p.y, p.z, ev ? 0.2 : 0.15, ev ? '#ffc860' : '#fff0d8', ev ? 0.75 : 0.32, 1, 0, p.vx, 0, p.vz, 0.05); if (ev) VFX.quad(p.x, p.y, p.z, 0.6, '#ff9a3a', 0.25); break;
      case 'cbolt': VFX.quad(p.x, p.y, p.z, ev ? 0.24 : 0.17, ev ? '#ff8a4a' : '#ffe4c8', ev ? 0.8 : 0.35, 1, 0, p.vx, 0, p.vz, 0.04); if (ev) VFX.quad(p.x, p.y, p.z, 0.7, '#ff5a2a', 0.3); break;
      case 'knife': VFX.quad(p.x, p.y, p.z, ev ? 0.15 : 0.11, ev ? '#8ad8ff' : '#e4ecff', ev ? 0.7 : 0.3, 1, 0, p.vx, 0, p.vz, 0.035); break;
      case 'big': VFX.quad(p.x, p.y, p.z, 0.5, '#ffb050', 0.85, 1, 0, p.vx, 0, p.vz, 0.07); VFX.quad(p.x, p.y, p.z, 1.6, '#ff6a2a', 0.45); break;
      case 'shard': VFX.quad(p.x, p.y, p.z, 0.22, ev ? '#e0fbff' : '#bff0ff', 0.6, 1, 0, p.vx, 0, p.vz, 0.05); VFX.quad(p.x, p.y, p.z, ev ? 0.9 : 0.6, '#6ac8ff', ev ? 0.45 : 0.3); break;
      case 'fire': VFX.quad(p.x, p.y, p.z, ev ? 1.8 : 1.4, '#ff7a1a', 0.6); VFX.quad(p.x, p.y, p.z, 0.55, '#fff0c0', 0.85); VFX.quad(p.x, p.y, p.z, 0.4, '#ffb050', 0.5, 1, 0, p.vx, 0, p.vz, 0.06);
        if (R() < 0.6) VFX.emit({ x: p.x + (R() - 0.5) * 0.15, y: p.y, z: p.z + (R() - 0.5) * 0.15, vx: -p.vx / v * 0.6, vy: 0.9, vz: -p.vz / v * 0.6, life: 0.3, s0: 0.45, s1: 0.08, col: R() < 0.5 ? '#ff9a2a' : '#ff5a10', a: 0.8 }); break;
      case 'orb': VFX.quad(p.x, p.y, p.z, 1.3, p.bcol || '#b46aff', 0.55); VFX.quad(p.x, p.y, p.z, 0.5, '#ffffff', 0.8); if (R() < 0.5) VFX.emit({ x: p.x, y: p.y, z: p.z, vx: (R() - 0.5), vy: 0.6, vz: (R() - 0.5), life: 0.4, s0: 0.2, s1: 0.04, col: p.bcol || '#d0a0ff' }); break;
      case 'chakram': VFX.quad(p.x, p.y, p.z, ev ? 1.1 : 0.8, '#ffd04a', ev ? 0.4 : 0.22, 3, 1); break;
    } }
  for (const s of eshots) { VFX.quad(s.x, 1.2, s.z, 1.0, '#ff4a1a', 0.55); VFX.quad(s.x, 1.2, s.z, 0.4, '#fff0d0', 0.7); }
  for (const m of meteors) { const k = m.t / m.life, mx = m.x - 3 * (1 - k), my = 12 * (1 - k), mz = m.z - 2 * (1 - k); VFX.quad(mx, my, mz, 2.2, '#ff6a1a', 0.6); VFX.emit({ x: mx, y: my, z: mz, vy: 1, life: 0.45, s0: 0.9, s1: 0.2, col: R() < 0.5 ? '#ff9a2a' : '#7a5a4a', a: 0.7 }); }
  if (run) { const w = run.w.orbit; if (w && w.on > 0 && w.o) for (let i = 0; i < Math.min(39, w.o.n); i++) { const a = w.ang + i / w.o.n * TAU, bx = player.x + Math.sin(a) * w.o.rad, bz = player.z + Math.cos(a) * w.o.rad; VFX.quad(bx, 0.9, bz, 0.3, w.evo ? '#ffe27a' : '#dfe8ff', 0.4, 1, 0, Math.cos(a) * 9, 0, -Math.sin(a) * 9, 0.09); } }
  for (const k in P) { projMeshes[k].count = P[k]; projMeshes[k].instanceMatrix.needsUpdate = true; }
  let ui = 0; for (const u of pups) { if (ui >= 40) break; _M.compose(_V.set(u.x, 0.6 + Math.sin(time * 3 + u.x) * 0.12, u.z), _Q.setFromAxisAngle(_Y, time * 2), _S.set(1, 1, 1)); pupMesh.setMatrixAt(ui, _M); pupMesh.setColorAt(ui, _C.set(PU[u.k][1])); ui++; }
  pupMesh.count = ui; pupMesh.instanceMatrix.needsUpdate = true; if (pupMesh.instanceColor) pupMesh.instanceColor.needsUpdate = true;
  let cn = 0; for (const c of cannons) { if (cn >= 10) break; _M.compose(_V.set(c.x, 0, c.z), _Q.setFromAxisAngle(_Y, time), _S.set(1, 1, 1)); cannonMesh.setMatrixAt(cn++, _M); } cannonMesh.count = cn; cannonMesh.instanceMatrix.needsUpdate = true;
  let fi = 0, fl = 0; for (const p of pools) { if (fi < 120) { _M.compose(_V.set(p.x, 0.07, p.z), _Q.identity(), _S.set(p.r * 2.1, 1, p.r * 2.1)); fireGlow.setMatrixAt(fi++, _M); }
    if (!p.seed) p.seed = 1 + Math.random() * 1000; const n = Math.min(12, Math.max(4, Math.round(p.r * p.r * 1.4)));
    for (let j = 0; j < n && fl < 500; j++) { const h1 = Math.sin(p.seed * (j + 1) * 12.9898) * 43758.5453, h2 = Math.sin(p.seed * (j + 1) * 78.233) * 12543.123; const a = (h1 - Math.floor(h1)) * TAU, d = Math.sqrt(h2 - Math.floor(h2)) * p.r * 0.85;
      const fk = 0.7 + 0.3 * Math.sin(time * 13 + j * 2.1) + 0.15 * Math.sin(time * 23 + j); const fade = Math.min(1, p.life * 2); const hh = (0.55 + 0.35 * ((j * 7) % 3) / 2) * fk * fade * (1 - d / p.r * 0.35);
      _M.compose(_V.set(p.x + Math.cos(a) * d, 0.05, p.z + Math.sin(a) * d), _FQ, _S.set(hh * 0.9, hh * 1.5, 1)); flames.setMatrixAt(fl++, _M); } }
  flames.count = fl; flames.instanceMatrix.needsUpdate = true;
  fireGlow.count = fi; fireGlow.instanceMatrix.needsUpdate = true;
  { let ci = 0, hi = 0; const DC = {}; for (const k in DIM) DC[k] = 0; const TT = time;
    for (const g of gems) { const bob = Math.sin(g.t * 2.6) * 0.035;
      if (g.coin === 2) { if (hi < 60) { _M.compose(_V.set(g.x, 0.5 + bob * 2, g.z), _Q.setFromAxisAngle(_Y, g.t * 2), _S.set(1.2, 1.2, 1.2)); heartMesh.setMatrixAt(hi++, _M); VFX.quad(g.x, 0.06, g.z, 1.0, '#ff4a5a', 0.35, 0, 1); } continue; }
      if (g.coin) { const tr = g.v >= 150 ? 4 : g.v >= 60 ? 3 : g.v >= 25 ? 2 : g.v >= 10 ? 1 : 0; const sc = [0.85, 0.95, 1.05, 1.2, 1.4][tr];
        for (let j = 0; j <= tr && ci < 400; j++) { _M.compose(_V.set(g.x + (j % 2) * 0.06, 0.06 + j * 0.06 + (g.att ? 0.3 : 0), g.z + ((j >> 1) % 2) * 0.05), _Q.setFromEuler(_E.set(Math.PI / 2, 0, g.rot + j)), _S.set(sc, sc, sc)); coinMesh.setMatrixAt(ci++, _M); }
        VFX.quad(g.x, 0.05, g.z, 0.8 * sc, '#ffcf40', 0.3 + 0.08 * Math.sin(TT * 3 + g.rot), 0, 1); continue; }
      const D = dropDef(g), im = DIM[D[0]]; const i = DC[D[0]]; if (i >= 420) continue; DC[D[0]]++; const lift = g.att ? 0.35 : 0.06 + bob + 0.04; const sc = D[1] * (g.att ? 0.9 : 1);
      _M.compose(_V.set(g.x, lift, g.z), _Q.setFromAxisAngle(_Y, g.rot + g.t * 0.5), _S.set(sc, sc, sc)); im.setMatrixAt(i, _M); im.setColorAt(i, _C.set(D[2]));
      const tr = dropTier(g.v), pl = 0.5 + 0.15 * Math.sin(TT * 3 + g.rot); VFX.quad(g.x, 0.045, g.z, (0.95 + tr * 0.2) * D[1], D[3], pl, 0, 1); VFX.quad(g.x, lift + 0.05, g.z, 0.55 * D[1], D[3], 0.18 + 0.06 * Math.sin(TT * 4 + g.rot));
      if (tr >= 2) VFX.quad(g.x, lift + 0.25, g.z, 0.5 + tr * 0.12, D[3], 0.22 + 0.12 * Math.sin(TT * 5 + g.rot), 0, 0);
      if (g.att) VFX.quad(g.x, lift, g.z, 0.28, D[3], 0.5, 1, 0, dx(g), 0, dz(g), 0.05); }
    for (const k in DIM) { const im = DIM[k]; im.count = DC[k]; im.visible = DC[k] > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    coinMesh.count = ci; coinMesh.instanceMatrix.needsUpdate = true; heartMesh.count = hi; heartMesh.instanceMatrix.needsUpdate = true; }
  let ti = 0; for (const t of teles) { if (ti >= 39) break; const s = t.r * 2 * Math.min(1, t.t / t.life * 1.5); _M.compose(_V.set(t.x, 0.07, t.z), _Q.identity(), _S.set(s, 1, s)); teleMesh.setMatrixAt(ti++, _M); } teleMesh.count = ti; teleMesh.instanceMatrix.needsUpdate = true;
}
const UIF = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, sans-serif';
function drawHits(dt) { fxc.setTransform(DPR, 0, 0, DPR, 0, 0); fxc.clearRect(0, 0, innerWidth, innerHeight); if (!run || mode === 'menu') return; fxc.textAlign = 'center'; fxc.lineJoin = 'round';
  for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; h.t += dt; if (h.t > 0.7) { hits.splice(i, 1); continue; } _V.set(h.x, h.y * 0.6 + h.t * 0.4, h.z).project(camera); const x = (_V.x + 1) / 2 * innerWidth, y = (1 - _V.y) / 2 * innerHeight;
    const a = Math.min(1, (0.7 - h.t) * 4); fxc.globalAlpha = a;
    // v13 old-school hitsplats: round red splat (6 soft lobes) with a white pixel-font number; XP gains stay plain gold text
    fxc.textBaseline = 'middle';
    if (h.xp) { fxc.font = '13px Pix, monospace'; fxc.fillStyle = '#000'; fxc.fillText(h.v, x + 1, y + 1.5); fxc.fillStyle = '#ffe27a'; fxc.fillText(h.v, x, y + 0.5); continue; }
    const pop = 1 + Math.max(0, 0.12 - h.t) * 2.5, r = (h.crit ? 10.5 : h.me ? 9.5 : 8.5) * pop, wd = Math.max(0, String(h.v).length - 2) * 2.6;
    fxc.fillStyle = h.crit ? '#8e0a00' : '#b51208'; fxc.strokeStyle = '#1e0200'; fxc.lineWidth = 1.5; fxc.beginPath();
    for (let k = 0; k <= 24; k++) { const an = k / 24 * TAU, rr = r * (1 + 0.1 * Math.cos(an * 6)); fxc.lineTo(x + Math.cos(an) * (rr + wd), y + Math.sin(an) * rr * 0.92); }
    fxc.closePath(); fxc.fill(); fxc.stroke(); fxc.fillStyle = 'rgba(255,120,90,.35)'; fxc.beginPath(); fxc.ellipse(x - r * 0.25, y - r * 0.35, r * 0.45 + wd * 0.5, r * 0.22, 0, 0, TAU); fxc.fill();
    fxc.font = (h.crit ? '13px' : '11px') + ' Pix, monospace'; fxc.fillStyle = '#000'; fxc.fillText(h.v, x + 1, y + 1.5); fxc.fillStyle = '#fff'; fxc.fillText(h.v, x, y + 0.5); }
  fxc.globalAlpha = 1;
  for (const e of enemies) { if (!e.elite || e.dead) continue; _V.set(e.x, e.h + 0.5, e.z).project(camera); const x = (_V.x + 1) / 2 * innerWidth, y = (1 - _V.y) / 2 * innerHeight; fxc.fillStyle = '#000'; fxc.fillRect(x - 21, y - 1, 42, 6); fxc.fillStyle = '#e00000'; fxc.fillRect(x - 20, y, 40, 4); fxc.fillStyle = '#00d000'; fxc.fillRect(x - 20, y, 40 * Math.max(0, e.hp / e.maxHp), 4); }
  _V.set(player.rx ?? player.x, 2.7, player.rz ?? player.z).project(camera); const x = (_V.x + 1) / 2 * innerWidth, y = (1 - _V.y) / 2 * innerHeight; fxc.fillStyle = '#000'; fxc.fillRect(x - 13, y - 1, 26, 5); fxc.fillStyle = '#e00000'; fxc.fillRect(x - 12, y, 24, 3); fxc.fillStyle = '#00d000'; fxc.fillRect(x - 12, y, 24 * Math.max(0, run.hp / ST.maxHp), 3);
}
let camT = 0; const camF = { x: 0, z: 0, d: 24 };
function updCamera(dt) {
  const wantOff = (mode === 'menu' || !run) && camera.aspect > 1.3; if (wantOff !== !!camera.view?.enabled) { if (wantOff) camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.2, 0, innerWidth, innerHeight); else camera.clearViewOffset(); }
  if (mode === 'menu' || !run) { camT += dt * 0.25; const cx = SP.x + 0.5, cz = SP.z + 0.5, r = camera.aspect > 1.3 ? 5.6 : 6.4, a = 0.35 + Math.sin(camT) * 0.25; camera.position.set(cx + Math.sin(a) * r, 2.6, cz + Math.cos(a) * r); camera.lookAt(cx, camera.aspect > 1.3 ? 1.25 : 0.55, cz); if (player.model) player.face = a * 0.6;
    sun.position.set(cx + 12, 30, cz + 8); sun.target.position.set(cx, 0, cz); return; }
  const tx = player.rx ?? player.x, tz = player.rz ?? player.z; if (Math.abs(camF.x - tx) + Math.abs(camF.z - tz) > 12) { camF.x = tx; camF.z = tz; } const k = 1 - Math.exp(-dt * 11); camF.x += (tx - camF.x) * k; camF.z += (tz - camF.z) * k; camF.d += (camDist - camF.d) * (1 - Math.exp(-dt * 6));
  const d = camF.d; camera.position.set(camF.x, d * 0.87, camF.z + d * 0.5); camera.lookAt(camF.x, 0, camF.z);
  sun.position.set(camF.x - 12, 26, camF.z - 9); sun.target.position.set(camF.x, 0, camF.z);
}
const mmc = $('#mm').getContext('2d');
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
  if (hudT > 0) return; hudT = 0.25; hText('lvl', 'Level ' + run.lvl); hText('kills', '' + run.kills); hText('coins', '' + Math.floor(run.coins));
  hHTML('qlist', qOpen ? mapQuests(run.map.id).filter(q => !meta.qdone[q.id]).slice(0, 4).map(q => { const v = Math.min(q.goal, qVal(q, run.count)); return `<div class="q ${v >= q.goal ? 'done' : v > 0 ? 'prog' : ''}">${q.name} ${v} / ${q.goal}</div>`; }).join('') : '');
  let tot = 0; for (const k in run.dmg) tot += run.dmg[k]; const dps = run.wOrder.reduce((a, id) => a + (run.dmg[id] || 0) / Math.max(1, run.t - run.w[id].got), 0); hText('dpsv', '' + Math.round(dps));
  if (dOpen) hHTML('dpanel', '<div class="r" style="color:var(--gold)"><span></span><span></span><span>Share</span><span>DPS</span><span>Total</span></div>' + run.wOrder.map(id => { const w = run.w[id]; const d = w.evo ? EVOS[WEAPONS[id].evo] : WEAPONS[id]; const v = run.dmg[id] || 0; const sh = tot ? v / tot : 0;
    return `<div class="r">${icon(d.icon, d.color)}<div>${d.name}<div class="b"><div style="width:${sh * 100}%"></div></div></div><span>${Math.round(sh * 100)}%</span><span>${Math.round(v / Math.max(1, run.t - w.got))}</span><span>${v > 9999 ? (v / 1000).toFixed(1) + 'k' : v}</span></div>`; }).join(''));
  regionCheck(); }
let curRegion = '';
function regionCheck() { let n = ''; for (const r of REG) if (Math.hypot(player.x - r.x, player.z - r.z) < r.r) { n = r.name; break; } if (n && n !== curRegion) { const el = $('#region'); el.textContent = n; el.style.opacity = 1; clearTimeout(el._t); el._t = setTimeout(() => el.style.opacity = 0, 1800); } if (n) curRegion = n; }
function toast(msg) { const d = document.createElement('div'); d.className = 'toast panel'; d.textContent = msg; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 3000); }
$('#qhead').onclick = () => { qOpen = !qOpen; hudT = 0; }; $('#dhead').onclick = () => { dOpen = !dOpen; $('#dpanel').classList.toggle('hide', !dOpen); $('#dpanel').classList.add('panel'); hudT = 0; };
$('#pausebtn').onclick = () => { if (mode === 'run') openPause(); };
$('#zoombtn').onclick = e => { e.stopPropagation(); toggleZoom(); $('#zoombtn').classList.toggle('in', !zoomOut); };
$('#items').addEventListener('pointerdown', e => { const s = e.target.closest('.slot'); if (s) { e.stopPropagation(); useItem(+s.dataset.i); } });
// ---------------- quests / combat achievements (progress persists across runs; paid when the run ends) ----------------
const dayKey = () => new Date().toISOString().slice(0, 10), weekKey = () => { const d = new Date(); const j = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + '-w' + Math.ceil(((d - j) / 864e5 + j.getDay() + 1) / 7); };
function rotQuests() { const dk = dayKey(), wk = weekKey(); if (meta.daily.day !== dk) { const s = [...DAILY].sort(() => R() - 0.5).slice(0, 3); meta.daily = { day: dk, ids: s.map(q => q.id), prog: {}, done: {} }; }
  if (meta.weekly.week !== wk) meta.weekly = { week: wk, ids: WEEKLY.map(q => q.id), prog: {}, done: {} }; }
const qVal = (q, extra = {}) => { const k = q.key; if (k === 'lords' || k === 'kings' || k === 'sun3') { const L = k === 'lords' ? LORDS : k === 'kings' ? KINGS : SUN3; return L.filter(b => meta.bossKills[b] || (run && run.bossesKilled.includes(b))).length; }
  return (meta.qprog[k] || 0) + (extra[k] || 0); };
const periodicVal = (box, q, extra = {}) => (box.prog[q.key] || 0) + (extra[q.key] || 0);
function caHit(id) { if (!run || run.caDone[id] || meta.ca[id] || run.coop) return; run.caDone[id] = 1; const c = CAS.find(x => x.id === id); if (c) { toast(`Combat achievement (${CA_TIERS[c.tier][2]}): ${c.name}!`); sfx('lvl'); } }
let caT = 0; function liveCA(dt) { caT -= dt; if (caT > 0) return; caT = 0.5; if (run.kills >= 100) caHit('ca_first'); if (run.kills >= 1000) caHit('ca_k1000'); if (run.kills >= 5000) caHit('ca_k5000'); if (run.lvl >= 10) caHit('ca_l10'); if (run.lvl >= 50) caHit('ca_l50');
  if (run.t >= 180 && !run.hitTaken) caHit('ca_nohit'); if (run.round >= 2) caHit('ca_end2'); if (run.round >= 4) caHit('ca_end4'); if (run.lvl >= 30) run.count.lvl30 = 1; }
const caPoints = () => CAS.reduce((a, c) => a + (meta.ca[c.id] ? CA_TIERS[c.tier][0] : 0), 0);
// ---------------- items ----------------
function useItem(i) { if (mode !== 'run') return; const it = run.items[i]; if (!it) return; run.items[i] = null; run.usedItem = true; applyItem(it); renderSlots(); }
function applyItem(it) { if (it === 'keg') blast(player.x, player.z, 6.5, 120 * hpScale(), 'keg'); else if (it === 'draught') { if (!run.inv.stomach) run.hp = Math.min(ST.maxHp, run.hp + ST.maxHp / 2); burst(player.x, 1, player.z, '#ff4a5a', 20); }
  else if (it === 'rime') { run.freezeT = 5; toast('Everything freezes!'); } else if (it === 'lode') { for (const g of gems) if (g.coin !== 2) g.pull = 1; } else if (it === 'fury') { run.furyT = 12; toast('Fury!'); } }
// ---------------- modals ----------------
const scr = $('#screen'); const setScreen = (html, dim = true, cls = '') => { scr.innerHTML = html; scr.classList.toggle('dim', dim); scr.classList.toggle('selscr', cls === 'sel'); };
let modalKeys = null;
const RKEYS = ['common', 'uncommon', 'rare', 'veryRare'];
function rollRarity(boost = 0) { const lk = 1 + 2 * Math.max(0, ST ? ST.luck : 0); const w = RKEYS.map((k, i) => RARITY[k].c * (i ? lk * (1 + boost * i) : 1)); let r = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 4; i++) { r -= w[i]; if (r <= 0) return RKEYS[i]; } return 'common'; }
const wSlots = () => 4 + Math.round(run.B.wslot || 0), pSlots = () => 4 + Math.round(run.B.pslot || 0);
const OFFER = { common: 1, uncommon: 0.7, rare: 0.45, veryRare: 0.25 };
function evoCandidate() { for (const id of run.wOrder) { const w = run.w[id]; if (!w.evo && w.lv >= 8 && run.pas[WEAPONS[id].with]) return id; } return null; }
function buildCards() { const opts = []; const ban = run.banished;
  const ev = evoCandidate(); const out = []; if (ev) out.push({ k: 'evo', id: ev, rar: 'veryRare' });
  for (const id of run.wOrder) { const w = run.w[id]; if (!w.evo && w.lv < 8 && !ban.includes(id)) opts.push({ k: 'wup', id, wgt: 3 }); }
  if (run.wOrder.length < wSlots()) for (const id in WEAPONS) if (!run.w[id] && weaponUnlocked(id) && !ban.includes(id)) opts.push({ k: 'wnew', id, wgt: 1.5 * OFFER[WEAPONS[id].rar || 'common'] });
  for (const id of run.pOrder) if (run.pas[id] < PASSIVES[id].max && !ban.includes(id)) opts.push({ k: 'pup', id, wgt: 2 });
  if (run.pOrder.length < pSlots()) for (const id in PASSIVES) if (!run.pas[id] && passiveUnlocked(id) && !ban.includes(id)) opts.push({ k: 'pnew', id, wgt: 1.2 * OFFER[PASSIVES[id].rar] });
  while (out.length < 3 && opts.length) { const tot = opts.reduce((a, o) => a + o.wgt, 0); let r = R() * tot, j = 0; for (; j < opts.length; j++) { r -= opts[j].wgt; if (r <= 0) break; } j = Math.min(j, opts.length - 1); out.push({ ...opts[j], rar: rollRarity() }); opts.splice(j, 1); }
  if (out.length < 3) out.push({ k: 'heal', rar: 'common' }); if (out.length < 3) out.push({ k: 'gold', rar: 'common' }); return out; }
const fmtStat = (p, v) => p.pct ? `+${Math.round(v * 1000) / 10}%` : p.unit ? `+${Math.round(v * 10) / 10}${p.unit}` : `+${Math.round(v * 10) / 10}`;
function cardHTML(c, i) { let ic, col, name, tag = '', desc, extra = ''; const RR = RARITY[c.rar];
  if (c.k === 'evo') { const d = WEAPONS[c.id], e = EVOS[d.evo]; ic = e.icon; col = e.color; name = e.name; tag = 'Evolution!'; desc = `Your ${d.name} and ${PASSIVES[d.with].name} combine. ${e.desc}`; }
  else if (c.k === 'wnew' || c.k === 'wup') { const d = WEAPONS[c.id]; ic = d.icon; col = d.color; name = d.name; const lv = c.k === 'wnew' ? 0 : run.w[c.id].lv; tag = c.k === 'wnew' ? 'New!' : 'Lv ' + (lv + 1);
    desc = (c.k === 'wnew' ? d.desc : d.lv[lv - 1]) + (RR.wb ? ` <span style="color:${RR.col}">+${Math.round(RR.wb * 100)}% damage</span>` : ''); extra = `Evolves with ${PASSIVES[d.with].name} into ${EVOS[d.evo].name}`; }
  else if (c.k === 'pnew' || c.k === 'pup') { const d = PASSIVES[c.id]; ic = d.icon; name = d.name; tag = c.k === 'pnew' ? 'New!' : 'Lv ' + (run.pas[c.id] + 1); desc = `${d.desc} <span style="color:${RR.col}">${fmtStat(d, d.per * RR.p)}</span>`; const ev = Object.values(WEAPONS).find(w => w.with === c.id); if (ev) extra = 'Evolves the ' + ev.name; }
  else if (c.k === 'heal') { ic = 'potion'; name = 'Hearty Stew'; desc = 'Restore 40% hitpoints.'; } else { ic = 'coin'; name = 'Coin Pouch'; desc = '+25 coins.'; }
  return `<div class="card r-${c.rar}" data-i="${i}" style="border-color:${RR.col}"><div class="n">${i + 1}</div>${icon(ic, col)}<div><span class="r" style="color:${RR.col}">${RR.n}</span><div class="t">${name} <i>${tag}</i></div><div class="d">${desc}</div>${extra ? `<div class="e">${extra}</div>` : ''}</div></div>`; }
let curCards = null, banishMode = false;
function openLevelUp() { mode = 'level'; sfx('lvl'); curCards = buildCards(); banishMode = false; drawLevelUp(); }
function drawLevelUp() { const canSkip = run.coins >= 25;
  setScreen(`<div class="modal panel"><h2>Congratulations, you've grown stronger!</h2><div class="sub">You are now level ${run.lvl - run.pendingLv + 1}. ${banishMode ? '<b style="color:#ff7a5a">Pick a card to banish it for this run.</b>' : 'Choose a reward:'}</div>${curCards.map(cardHTML).join('')}
  <div class="btnrow"><button class="btn" id="rr" ${run.rerolls ? '' : 'disabled'}>R Reroll (${run.rerolls} left)</button><button class="btn" id="bn" ${run.banishes ? '' : 'disabled'}>B Banish (${run.banishes} left)</button><button class="btn" id="sk" ${canSkip ? '' : 'disabled'}>X Skip (-25 coins)${canSkip ? '' : ' · ' + Math.ceil(25 - run.coins) + ' short'}</button></div></div>`);
  scr.querySelectorAll('.card').forEach(el => el.onclick = () => pickCard(+el.dataset.i)); $('#rr').onclick = reroll; $('#sk').onclick = skip; $('#bn').onclick = () => { if (run.banishes) { banishMode = !banishMode; drawLevelUp(); } };
  modalKeys = k => { if (k >= '1' && k <= '4') pickCard(+k - 1); if (k === 'r' || k === 'R') reroll(); if (k === 'x' || k === 'X') skip(); if (k === 'b' || k === 'B') $('#bn').click(); }; }
function skip() { if (run.coins < 25) return; run.coins -= 25; closeLevel(); }
function reroll() { if (!run.rerolls) return; run.rerolls--; curCards = buildCards(); drawLevelUp(); }
function pickCard(i) { const c = curCards[i]; if (!c) return; const RR = RARITY[c.rar];
  if (banishMode && c.id && c.k !== 'evo') { run.banished.push(c.id); run.banishes--; banishMode = false; curCards.splice(i, 1, ...buildCards().filter(n => !curCards.some(o => o.id === n.id)).slice(0, 1)); if (curCards.length < 3) curCards = buildCards(); drawLevelUp(); return; }
  if (c.k === 'evo') { run.w[c.id].evo = true; toast(EVOS[WEAPONS[c.id].evo].name + ' awakened!'); caHit('ca_evo'); }
  else if (c.k === 'wnew') { addWeapon(c.id); run.w[c.id].bonus += RR.wb; } else if (c.k === 'wup') { const w = run.w[c.id]; w.lv = Math.min(8, w.lv + 1); w.bonus += RR.wb; }
  else if (c.k === 'pnew' || c.k === 'pup') { const d = PASSIVES[c.id]; if (c.k === 'pnew') { run.pas[c.id] = 0; run.pOrder.push(c.id); } run.pas[c.id]++; run.pv[d.stat] = (run.pv[d.stat] || 0) + (d.flat ? d.per : d.per * RR.p); }
  else if (c.k === 'heal') { if (!run.inv.stomach) run.hp = Math.min(ST.maxHp, run.hp + ST.maxHp * 0.4); } else run.coins += 25;
  closeLevel(); }
function closeLevel() { run.pendingLv--; ST = stats(); renderSlots(); modalKeys = null; setScreen('', false); mode = 'run'; if (run.pendingLv > 0) openLevelUp(); }
function addWeapon(id, lv = 1) { run.w[id] = { lv, cd: 0.3, evo: false, got: run.t, bonus: 0 }; run.wOrder.push(id); }
// ---------------- caskets: tiered; gear (Equip / High alch / Banish) or items (Keep / Use now / High alch); Reroll ----------------
const ALCH = { common: 20, uncommon: 40, rare: 90, veryRare: 200 };
function gearRoll(tier) { const rar = rollRarity(tier * 0.6); const pool = GEAR.filter(g => g.rar === rar && !run.banished.includes(g.id)); let g = pool[(R() * pool.length) | 0] || GEAR[0]; let k = 0; while (meta.armUp[g.id] && k++ < 4) g = GEARBY[meta.armUp[g.id]]; return g; }
function casketRoll(tier) { const r = R(); if (r < 0.55) return { kind: 'gear', g: gearRoll(tier) }; if (r < 0.9) { const pool = ['keg', 'keg', 'draught', 'draught', 'lode', 'rime', 'fury']; return { kind: 'item', it: pool[(R() * pool.length) | 0] }; } return { kind: 'coins', v: Math.round((20 + 30 * tier) * (1 + ST.luck)) }; }
const statLine = st => Object.entries(st).map(([k, v]) => { const pc = !['armor', 'regen', 'thorns', 'amount'].includes(k); const nm = { might: 'damage', armor: 'armour', maxHp: 'max HP', regen: 'HP/min', cooldown: 'weapon speed', area: 'area', duration: 'duration', speed: 'projectile speed', moveSpeed: 'move speed', magnet: 'pickup range', luck: 'luck', growth: 'XP', greed: 'coins', thorns: 'recoil', meleeMight: 'melee damage', rangedMight: 'ranged damage', magicMight: 'magic damage', healChance: 'heal chance', bossMight: 'boss damage' }[k] || k;
  return `+${pc ? Math.round(v * 100) + '%' : Math.round(v * 10) / 10} ${nm}`; }).join(', ');
let curCasket = null;
function openCasket(tier) { cnt('caskets'); caHit('ca_cask'); curCasket = { tier, c: casketRoll(tier) };
  const c = curCasket.c; if (c.kind === 'gear' && meta.set.autoEquip && !run.gear[c.g.slot]) { equipGear(c.g); toast('Equipped ' + c.g.name); return; }
  if (meta.set.autoAlch && c.kind !== 'coins') { const v = c.kind === 'gear' ? ALCH[c.g.rar] : ITEMS[c.it].sell; run.coins += v; toast('Auto alch: +' + v + ' coins'); return; }
  mode = 'casket'; sfx('lvl'); drawCasket(); }
function equipGear(g) { run.gear[g.slot] = g.id; run.foundRun[g.id] = 1; ST = stats(); renderSlots(); }
function drawCasket() { const { tier, c } = curCasket; let html = '', keys = {};
  const head = (ic, col, name, rar, sub) => `<div class="modal panel"><div class="sub" style="color:${CTCOL[tier]}">${CTIER[tier]} reward casket</div><div class="rays" style="--rc:${RARITY[rar] ? RARITY[rar].col : '#ffd040'}">${icon(ic, col)}</div><div class="big-name" style="color:${RARITY[rar] ? RARITY[rar].col : '#ffd040'}">${name}</div><div class="sub" style="color:${RARITY[rar] ? RARITY[rar].col : '#ffd040'}">${(RARITY[rar] || { n: '' }).n.toUpperCase()}</div><div class="det">${sub}</div>`;
  const rr = run.rerolls ? `<button class="btn" id="crr">R Reroll (${run.rerolls})</button>` : '';
  if (c.kind === 'gear') { const g = c.g, cur = run.gear[g.slot] ? GEARBY[run.gear[g.slot]] : null; const slotIc = { head: 'tome', cape: 'scroll', neck: 'ring', body: 'plate', shield: 'plate', legs: 'plate', hands: 'gauntlet', feet: 'boots', ring: 'ring' }[g.slot];
    html = head(slotIc, RARITY[g.rar].col, g.name, g.rar, `<b>${g.slot[0].toUpperCase() + g.slot.slice(1)}</b>: ${statLine(g.st)}${g.set ? `<br><span style="color:#ffd040">Part of the ${SETS[g.set].name} set: ${SETS[g.set].txt}</span>` : ''}<br><span style="opacity:.75">${cur ? 'Worn: ' + cur.name + ' (' + statLine(cur.st) + ')' : 'Nothing worn in this slot.'}</span>`) +
      `<div class="btnrow"><button class="btn green" id="c1">1 Equip</button><button class="btn" id="c3">3 High alch (${ALCH[g.rar]} coins)</button>${run.banishes ? `<button class="btn" id="cb">B Banish</button>` : ''}${rr}</div></div>`;
    keys = { '1': () => { equipGear(g); meta.found[g.id] = meta.found[g.id]; closeCasket(); }, '3': () => { run.coins += ALCH[g.rar]; run.foundRun[g.id] = 1; closeCasket(); }, b: () => { if (!run.banishes) return; run.banishes--; run.banished.push(g.id); run.coins += ALCH[g.rar]; closeCasket(); } }; }
  else if (c.kind === 'item') { const d = ITEMS[c.it]; const free = run.items.indexOf(null);
    html = head(d.icon, null, d.name, d.rarity === 'Rare' ? 'rare' : 'uncommon', `${d.desc}<br><span style="opacity:.7">Kept items are used with 1-4 or by tapping their slot.</span>`) + `<div class="btnrow"><button class="btn green" id="c1" ${free < 0 ? 'disabled' : ''}>1 Keep</button><button class="btn" id="c2">2 Use now</button><button class="btn" id="c3">3 High alch (${d.sell} coins)</button>${rr}</div></div>`;
    keys = { '1': () => { if (free < 0) return; run.items[free] = c.it; closeCasket(); }, '2': () => { closeCasket(); run.usedItem = true; applyItem(c.it); }, '3': () => { run.coins += d.sell; closeCasket(); } }; }
  else { html = head('coin', null, c.v + ' coins', 'common', 'A heavy purse.') + `<div class="btnrow"><button class="btn green" id="c1">1 Take</button></div></div>`; keys = { '1': () => { run.coins += c.v; closeCasket(); } }; }
  setScreen(html); const bind = (id, k) => { const el = $('#' + id); if (el && keys[k]) el.onclick = keys[k]; }; bind('c1', '1'); bind('c2', '2'); bind('c3', '3'); bind('cb', 'b');
  const doRR = () => { if (!run.rerolls) return; run.rerolls--; curCasket.c = casketRoll(tier); drawCasket(); }; if ($('#crr')) $('#crr').onclick = doRR;
  modalKeys = k => { const f = keys[k.toLowerCase()]; if (f) f(); if (k === 'r' || k === 'R') doRR(); }; }
function closeCasket() { modalKeys = null; setScreen('', false); mode = 'run'; ST = stats(); renderSlots(); }
function finalKilled(e) { cnt('finals'); if (!run.won) { run.won = true; meta.beaten[run.map.id] = meta.beaten[run.map.id] || 0; run.beatNow = true; }
  if (run.mode === 'endless') { run.round++; run.endHp = Math.pow(3.3, run.round); run.endDmg = Math.pow(1.7, run.round); run.endXp = Math.pow(4, run.round); dropCasket(e.x, e.z, 5); toast(`${run.map.win} Endless round ${run.round + 1} begins: enemies are far tougher.`); $('#bossbar').classList.add('hide'); run.boss = null; pickBossBar(); return; }
  toast(run.map.win); run.winAt = run.t + 1.5; banner(run.map.win); sfx('lvl'); }
// ---------------- pause (Loadout / Combat / Quests) ----------------
function resume() { setScreen('', false); mode = 'run'; modalKeys = null; }
function statSheet() { const s = ST, B = run.B || {}; const P = v => Math.round(v * 100) + '%';
  const rows = [['Offence', [['Damage', P(s.dmg)], ['Weapon speed', P(1 / s.cd)], ['Area', P(s.area)], ['Extra projectiles', s.multi], ['Melee / Ranged / Magic', `${P(s.melee)} / ${P(s.ranged)} / ${P(s.magic)}`], ['Crit chance', P(s.crit)]]],
    ['Defence', [['Max HP', s.maxHp], ['Armour', Math.round(s.armor * 10) / 10], ['HP / min', Math.round(s.regen * 600) / 10], ['Recoil', s.thorns]]], ['Utility', [['Move speed', P(s.speed / BASE_SPD)], ['Pickup range', P(s.magnet / BASE_MAG)], ['XP', P(s.xp)], ['Coins', P(s.greed)], ['Luck', P(s.luck)]]]];
  return rows.map(([h, L]) => `<div class="sh"><b>${h}</b>${L.map(([a, b]) => `<div class="r"><span>${a}</span><span>${b}</span></div>`).join('')}</div>`).join(''); }
function openPause(tab = 'load') { mode = 'pause'; joy.on = false; $('#joy').classList.add('hide'); ST = stats();
  const tabs = `<div class="tabs">${[['load', 'Loadout'], ['combat', 'Combat'], ['quests', 'Quests']].map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'load') { body = `<div class="det"><b>Weapons</b><br>${run.wOrder.map(id => { const w = run.w[id]; const d = w.evo ? EVOS[WEAPONS[id].evo] : WEAPONS[id]; return `${d.name} ${w.evo ? '★' : 'Lv ' + w.lv + '/8'}`; }).join(' · ') || '-'}<br><b>Passives</b><br>${run.pOrder.map(id => `${PASSIVES[id].name} ${run.pas[id]}/${PASSIVES[id].max}`).join(' · ') || '-'}
    <br><b>Equipment</b><br>${['head', 'cape', 'neck', 'body', 'shield', 'legs', 'hands', 'feet', 'ring'].map(sl => `${sl}: ${run.gear[sl] ? GEARBY[run.gear[sl]].name : '-'}`).join(' · ')}${run.setsOn.length ? '<br><span style="color:#ffd040">Set bonus: ' + run.setsOn.map(s => SETS[s].name + ' (' + SETS[s].txt + ')').join(', ') + '</span>' : ''}
    ${Object.keys(run.mega).length ? '<br><b style="color:#ff7aff">Mega rares</b><br>' + Object.entries(run.mega).map(([k, v]) => MEGAS[k].name + ' Lv ' + v).join(' · ') : ''}
    <br><b>Revives</b>: ${run.revives > 0 ? run.revives + ' left' : 'Last stand: no revive left, next fall is the end'}${run.inv && Object.keys(run.inv).length ? '<br><b>Invocations</b>: ' + Object.keys(run.inv).map(k => INVOCATIONS.find(i => i.id === k).name).join(', ') : ''}</div>`; }
  else if (tab === 'combat') body = `<div class="sheet">${statSheet()}</div>`;
  else body = `<div class="det">${mapQuests(run.map.id).map(q => { const v = Math.min(q.goal, qVal(q, run.count)); return `<div class="q ${meta.qdone[q.id] || v >= q.goal ? 'done' : ''}">${q.name}: ${q.desc} ${v}/${q.goal} - ${q.reward}c</div>`; }).join('')}</div>`;
  setScreen(`<div class="modal panel"><h2>Paused</h2><div class="sub">${run.map.name}${run.hard ? ' (Hard)' : ''}${run.mode === 'endless' ? ' (Endless round ' + (run.round + 1) + ')' : ''} - ${fmt(run.t)} - Level ${run.lvl} - ${run.kills} foes slain</div>${tabs}${body}
    <div class="btnrow"><button class="btn big green" id="res">Resume</button><button class="btn" id="set">Settings</button><button class="btn" id="quit">Give up</button></div></div>`);
  scr.querySelectorAll('[data-t]').forEach(b => b.onclick = () => openPause(b.dataset.t));
  $('#res').onclick = resume; $('#set').onclick = () => openSettings(() => openPause(tab)); $('#quit').onclick = () => endRun(false, true);
  modalKeys = k => { if (k === 'Escape' || k === 'p') resume(); }; }
const mapQuests = id => MAP_QUESTS.filter(q => q.map === id || q.map === '*');
// ---------------- end of run: coins, quests, combat achievements, unlocks, tokens ----------------
function endRun(win, quit) { if (!run || mode === 'over') return; win = win || (run.won && run.mode !== 'endless'); mode = 'over'; modalKeys = null; joy.on = false; $('#joy').classList.add('hide'); removeVisitor();
  const mid = run.map.id, notes = []; const lockedC = CLASSES.filter(c => !classUnlocked(c)).map(c => c.id), lockedM = MAPS.filter(m => !mapUnlocked(m)).map(m => m.id);
  let coins = Math.floor(run.coins); const invB = Math.min(3, invLevels() * 0.015); const mult = (run.hard ? 1.25 : 1) * (1 + invB); const bonus = Math.round(coins * (mult - 1));
  if (!SANDBOX) {
    meta.runs++; if (win) meta.wins++; meta.kills += run.kills; meta.best = Math.max(meta.best, run.t | 0); meta.bestLvl = Math.max(meta.bestLvl, run.lvl);
    meta.survived[mid] = Math.max(meta.survived[mid] || 0, run.t | 0); for (const b of run.bossesKilled) meta.bossKills[b] = (meta.bossKills[b] || 0) + 1;
    if (run.won) { meta.beaten[mid] = (meta.beaten[mid] || 0) + 1; if (run.hard) meta.beatenHard[mid] = 1; }
    for (const id in run.foundRun) meta.found[id] = 1; for (const id in run.diary) meta.diary[id] = (meta.diary[id] || 0) + run.diary[id]; for (const id in run.seen) if (!meta.diary[id]) meta.diary[id] = meta.diary[id] || 0.5;
    for (const it of run.clogGot) { meta.clog[it] = 1; const o = CLOG_OUTFIT[it]; if (o) { if (o.startsWith('acc:')) meta.ownedAcc[o.slice(4)] = 1; else meta.owned[o] = 1; notes.push('Wardrobe: ' + it + ' unlocked'); } }
    if (run.won) meta.clogWins[mid] = (meta.clogWins[mid] || 0) + 1;
    // quests: progress spans runs, pays when the finishing run ends
    const ex = { ...run.count, runs: 1, survive15: run.t >= 900 ? 1 : 0 }; let qc = 0;
    for (const k in ex) meta.qprog[k] = (meta.qprog[k] || 0) + ex[k];
    for (const q of MAP_QUESTS) if (!meta.qdone[q.id] && qVal(q) >= q.goal) { meta.qdone[q.id] = 1; qc += q.reward; notes.push(`Quest complete: ${q.name} (+${q.reward})`); }
    rotQuests(); for (const [box, L] of [[meta.daily, DAILY], [meta.weekly, WEEKLY]]) for (const q of L) { if (!box.ids.includes(q.id) || box.done[q.id]) continue; box.prog[q.key] = (box.prog[q.key] || 0) + (ex[q.key] || 0); if (box.prog[q.key] >= q.goal) { box.done[q.id] = 1; qc += q.reward; notes.push(`${L === DAILY ? 'Daily' : 'Weekly'} quest: ${q.name} (+${q.reward})`); } }
    // combat achievements
    if (win) { const beatCA = { emberkeep: 'ca_ember', crypt: 'ca_crypt', wilds: 'ca_wilds', desert: 'ca_desert', frost: 'ca_frost', jungle: 'ca_jungle' }[mid]; caHit(beatCA); if (run.wOrder.length === 1) caHit('ca_onew'); if (!run.usedItem) caHit('ca_noitem'); if (invLevels() >= 50) caHit('ca_inv'); if (run.hard && mid === 'emberkeep') caHit('ca_hardem'); if (run.hard && mid === 'jungle') caHit('ca_hardj'); }
    let cac = 0; const p0 = caPoints(); for (const id in run.caDone) { if (meta.ca[id]) continue; meta.ca[id] = 1; const c = CAS.find(x => x.id === id); cac += CA_TIERS[c.tier][1]; notes.push(`Combat achievement: ${c.name} (+${CA_TIERS[c.tier][1]})`); }
    const p1 = caPoints(); for (const [pts, kind, id, nm] of CA_REWARDS) if (p0 < pts && p1 >= pts) { if (kind === 'outfit') meta.owned[id] = 1; else meta.ownedAcc[id] = 1; notes.push('Combat achievement reward: ' + nm); }
    const tokens = Math.floor(run.t / 60) + run.bossesKilled.length * 2 + (win ? 10 : 0); meta.tokens += tokens;
    meta.coins += coins + bonus + qc + cac;
    for (const c of CLASSES) if (lockedC.includes(c.id) && classUnlocked(c)) notes.push('New adventurer: ' + c.name + '!'); for (const m of MAPS) if (lockedM.includes(m.id) && mapUnlocked(m)) notes.push('New map: ' + m.name + '!');
    if (run.won && (meta.beaten[mid] || 0) === 1) notes.push(`Endless, Hard and Invocations unlocked on ${run.map.name}!`);
    saveMeta(); var sum = { coins, bonus, qc, cac, tokens };
  }
  if (SANDBOX) { meta = run.metaSnap; SANDBOX = false; }
  const rows = run.wOrder.map(id => { const w = run.w[id]; const d = w.evo ? EVOS[WEAPONS[id].evo] : WEAPONS[id]; return `<tr><td>${d.name} ${w.evo ? '★' : 'Lv ' + w.lv}</td><td>${run.dmg[id] || 0} dmg</td></tr>`; }).join('');
  setScreen(`<div class="modal panel"><h2>${win ? 'Victory! ' + run.map.win : quit ? 'You gave up.' : 'Oh dear, you are dead!'}</h2><div class="sub">${run.sandbox ? '<b style="color:#ff7a5a">SANDBOX · no rewards (no coins, quests or progress saved)</b>' : win ? run.map.name + ' is saved... for now.' : 'Your coins are kept. Spend them on Skills.'}</div>
    <table class="res" style="margin:0 auto"><tr><td>Time survived</td><td>${fmt(run.t)}</td></tr><tr><td>Level</td><td>${run.lvl}</td></tr><tr><td>Foes slain</td><td>${run.kills}</td></tr>
    ${sum ? `<tr><td>Coins</td><td>${sum.coins}${sum.bonus ? ' + ' + sum.bonus + ' bonus' : ''}</td></tr><tr><td>Quest coins</td><td>${sum.qc}</td></tr><tr><td>Achievement coins</td><td>${sum.cac}</td></tr><tr><td>Platinum tokens</td><td>${sum.tokens}</td></tr>` : ''}${rows}</table>
    ${notes.length ? `<div class="det" style="color:#5aff5a">${notes.join('<br>')}</div>` : ''}
    <div class="btnrow"><button class="btn big green" id="again">Fight again</button><button class="btn big" id="chg">Change adventurer</button><button class="btn big" id="menu">Main menu</button></div></div>`);
  $('#again').onclick = () => startRun(); $('#chg').onclick = () => { toMenu(); openSelect(); }; $('#menu').onclick = () => toMenu(); }
// ---------------- run lifecycle ----------------
function clearRun() { VFX.clear(); for (const e of enemies) if (e.model) scene.remove(e.model); for (const c of caskets) scene.remove(c.g); for (const f of fxList) scene.remove(f.m); fxList.length = 0; removeVisitor(); enemies = []; projs = []; eshots = []; gems = []; pools = []; caskets = []; teles = []; hits = []; meteors = []; pups = []; cannons = []; auraMesh.visible = false; $('#bossbar').classList.add('hide'); syncEnemies(0); }
const invLevels = () => INVOCATIONS.reduce((a, i) => a + (meta.inv[i.id] ? i.lv : 0), 0);
let runMode = 'normal', bustedOn = false;
function startRun() { unlockAudio(); clearRun(); rotQuests(); const cls = curClass(); const mp = MAPS.find(m => m.id === meta.map && mapUnlocked(m)) || MAPS[0]; useMap(mp.id); makePlayer(cls);
  const beaten = !!meta.beaten[mp.id]; const md = MAPDATA[mp.id]; const hard = runMode === 'hard' && beaten; const inv = runMode === 'inv' && beaten ? Object.fromEntries(Object.keys(meta.inv).filter(k => meta.inv[k]).map(k => [k, 1])) : {};
  player.x = SP.x + 0.5; player.z = SP.z + 0.5; player.face = 0; player.inv = 0; flowCell = -1;
  const skr = { ...(meta.sk[cls.style] || {}) };
  run = { cls, map: mp, md, mode: runMode === 'endless' && beaten ? 'endless' : 'normal', hard, inv, mhp: hard ? mp.hard.hp : mp.diff.hp, mdmg: hard ? mp.hard.dmg : mp.diff.dmg, endHp: 1, endDmg: 1, endXp: 1, round: 0, skr,
    t: 0, kills: 0, coins: 0, lvl: 1, xp: 0, xpNext: XP_NEXT(1), pendingLv: 0, w: {}, wOrder: [], pas: {}, pOrder: [], pv: {}, items: [null, null, null, null], gear: {}, setsOn: [], foundRun: {}, banished: [], mega: {}, megaT: {},
    dmg: {}, count: {}, ev: {}, warned: {}, spawnAcc: 0, furyT: 0, freezeT: 0, sproutT: 0, sprintT: 0, hp: 1, boss: null, bossesKilled: [], caDone: {}, clogGot: [], diary: {}, seen: {}, nextVisit: 70 + R() * 50, hitTaken: false, usedItem: false, B: {} };
  ST = stats(); run.rerolls = inv.drain ? 0 : 1 + Math.round(run.B.reroll || 0); run.banishes = inv.drain ? 0 : Math.round(run.B.banish || 0); run.revives = inv.hardcore ? 0 : Math.round(run.B.revive || 0);
  addWeapon(cls.weapon); ST = stats(); run.hp = ST.maxHp;
  if (bustedOn && meta.prem && meta.prem.bust) bustedBuild(); else if (meta.prem && meta.prem.u && meta.prem.on) { const k = pickMega(); grantMega(k); banner('★ Premium start: ' + MEGAS[k].name); }
  ST = stats(); run.hp = ST.maxHp; updateFlow(); renderSlots(); setScreen('', false); $('#hud').classList.remove('hide'); $('#sandtag').classList.toggle('hide', !SANDBOX); mode = 'run'; curRegion = ''; hudT = 0; updSpdBtn(); }
// ---------------- Part C: mega rares, Premium and Busted build (demo unlocks, no real payment) ----------------
function pickMega() { const ks = Object.keys(MEGAS); let pool = ks.filter(k => !run.mega[k]); if (!pool.length) pool = ks; if (pool.length > 1 && meta.megaLast) pool = pool.filter(k => k !== meta.megaLast) || pool; const k = pool[(R() * pool.length) | 0]; meta.megaLast = k; return k; }
function grantMega(k, lv = 1) { run.mega[k] = Math.min(MEGA_MAX, (run.mega[k] || 0) + lv); ST = stats(); toast(`MEGA RARE! ${MEGAS[k].name} Lv ${run.mega[k]}`); }
function banner(t) { const d = document.createElement('div'); d.className = 'banner'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }
function bustedBuild() { run.metaSnap = JSON.parse(JSON.stringify(meta)); SANDBOX = true; run.sandbox = true;
  const evol = Object.keys(WEAPONS).filter(id => id !== run.cls.weapon).sort(() => R() - 0.5); while (run.wOrder.length < wSlots() && evol.length) addWeapon(evol.pop());
  for (const id of run.wOrder) { const w = run.w[id]; w.lv = 8; w.evo = true; const p = WEAPONS[id].with; if (!run.pas[p] && run.pOrder.length < pSlots() + 4) { run.pas[p] = 0; run.pOrder.push(p); } }
  const rest = Object.keys(PASSIVES).filter(p => !run.pas[p]).sort(() => R() - 0.5); while (run.pOrder.length < pSlots() && rest.length) { const p = rest.pop(); run.pas[p] = 0; run.pOrder.push(p); }
  for (const p of run.pOrder) { const d = PASSIVES[p]; run.pas[p] = d.max; run.pv[d.stat] = (run.pv[d.stat] || 0) + (d.flat ? d.per : d.per * 2.25) * d.max; }
  grantMega(pickMega(), MEGA_MAX); ST = stats(); run.hp = ST.maxHp; banner('BUSTED BUILD · sandbox, no rewards'); }
// ---------------- game speed (same as Old School Survivors: 1x / 1.5x / 2x / 3x) ----------------
const SPEEDS = [1, 1.5, 2, 3]; let SPEED = +localStorage.getItem('ek_speed') || 1; if (!SPEEDS.includes(SPEED)) SPEED = 1;
function updSpdBtn() { const b = $('#spdBtn'); if (b) { b.textContent = SPEED + 'x'; b.classList.toggle('hide', mode !== 'run' && mode !== 'pause' && mode !== 'level' && mode !== 'casket'); } }
$('#spdBtn').onclick = e => { e.stopPropagation(); SPEED = SPEEDS[(SPEEDS.indexOf(SPEED) + 1) % SPEEDS.length]; try { localStorage.setItem('ek_speed', SPEED); } catch (er) { } updSpdBtn(); toast('Game speed ' + SPEED + 'x'); };
// ---------------- menus (title tiles mirror the reference meta layout) ----------------
const back = f => { $('#back').onclick = f || toMenu; modalKeys = k => { if (k === 'Escape') (f || toMenu)(); }; };
const coinsTag = () => `<span style="color:var(--yel)">${meta.coins} coins</span>`;
function menuPose() { const cls = curClass(); useMap(meta.map && MAPS.find(m => m.id === meta.map && mapUnlocked(m)) ? meta.map : 'emberkeep'); makePlayer(cls); player.x = SP.x + 0.5; player.z = SP.z + 0.5; player.model.position.set(player.x, 0, player.z); player.model.rotation.y = 0.4; }
function toMenu() { clearRun(); run = null; SANDBOX = false; mode = 'menu'; $('#hud').classList.add('hide'); updSpdBtn(); rotQuests(); menuPose();
  const T = (id, ic, n, col) => `<button class="tile" id="${id}">${icon(ic, col)}${n}</button>`;
  setScreen(`<div class="title"><h1>Emberkeep</h1><p>Survive fifteen minutes, slay the final boss, unlock the next land.</p></div>
  <div class="mainmenu panel"><div class="row"><button class="btn big" id="play">Play</button><button class="btn big" id="hw">How to play</button></div>
  <div class="grid5">${T('sk', 'gauntlet', 'Skills')}${T('arm', 'plate', 'Armoury')}${T('wd', 'ring', 'Wardrobe', '#d07aff')}${T('qs', 'scroll', 'Quests')}${T('ca', 'bolt', 'Combat', '#ffe14a')}${T('cl', 'tome', 'Collection log')}${T('dy', 'skull', 'Monster diary')}${T('cd', 'coin', 'Cards')}${T('pr', 'tonic', 'Premium ★', '#ff7aff')}${T('st', 'magnet', 'Settings')}</div>
  <div class="metaline">${coinsTag()}<span>${meta.tokens} tokens</span><span>Runs ${meta.runs}</span><span>Wins ${meta.wins}</span><span>CA ${caPoints()} pts</span><span>Best ${fmt(meta.best)}</span></div></div>
  <div class="hint">${isTouch ? 'Drag anywhere to move. Weapons fire on their own.' : 'WASD to move - weapons fire on their own - Esc to pause'}</div>`, false);
  const B = { play: openSelect, sk: () => openSkills(), arm: () => openArmoury(), wd: () => openWardrobe(), qs: openQuestLog, ca: openCAs, cl: openClog, dy: openDiary, cd: () => openCards(), pr: openPremium, st: () => openSettings(toMenu), hw: openHelp };
  for (const k in B) $('#' + k).onclick = B[k]; modalKeys = k => { if (k === 'Enter') openSelect(); }; }
let selAct = 1, selStyle;
function openSelect() { unlockAudio(); const cur = curClass(); let mp = MAPS.find(m => m.id === meta.map) || MAPS[0]; if (!mapUnlocked(mp)) { mp = MAPS[0]; meta.map = mp.id; }
  const beaten = !!meta.beaten[mp.id]; if (!beaten && runMode !== 'normal') runMode = 'normal';
  if (!selStyle) selStyle = cur.style || 'melee';
  const tiles = CLASSES.filter(c => c.style === selStyle).map(c => { const u = classUnlocked(c); return `<button class="tile ${c.id === cur.id ? 'on' : ''} ${u ? '' : 'lock'}" data-c="${c.id}">${icon(WEAPONS[c.weapon].icon, WEAPONS[c.weapon].color)}${c.name}${u ? '' : `<span class="need">${condTxt(c.unlock)}</span>`}</button>`; }).join('');
  const bosses = MAPDATA[mp.id].events.filter(e => e.boss).map(e => (BOSSES[e.boss] || {}).name).filter(Boolean);
  const invL = invLevels(); const prem = meta.prem || {};
  const nU = CLASSES.filter(classUnlocked).length, nB = MAPS.filter(m => meta.beaten[m.id]).length, cw = WEAPONS[cur.weapon];
  const modeBtn = (k, n) => `<button class="tab ${runMode === k ? 'on' : ''} ${k !== 'normal' && !beaten ? 'lock' : ''}" data-r="${k}" ${k !== 'normal' && !beaten ? 'disabled' : ''}>${n}<small>${k !== 'normal' && !beaten ? 'Beat the map' : k === 'normal' ? '15 minutes' : k === 'inv' ? invL + ' levels' : 'Unlocked'}</small></button>`;
  setScreen(`<div class="sel"><div class="panel left"><div class="ph"><h2>Adventurer</h2><span class="cnt">${nU} / ${CLASSES.length}</span></div><div class="tabs">${[['melee', 'Melee'], ['ranged', 'Ranged'], ['magic', 'Magic']].map(([k, n]) => `<button class="tab ${k === selStyle ? 'on' : ''}" data-st="${k}">${n}</button>`).join('')}</div>
    <div class="cls">${tiles}</div>
    <div class="det seldet">${icon(cw.icon, cw.color)}<div><div class="nm">${cur.name}</div><div class="st">${cur.style[0].toUpperCase() + cur.style.slice(1)}</div>${cur.desc}<br><span class="pk">${cur.perk}</span>${classUnlocked(cur) ? '' : `<br><span class="lk">${condTxt(cur.unlock)} to unlock</span>`}</div></div></div>
    <div class="panel right"><div class="ph"><h2>Map</h2><span class="cnt">${nB} / ${MAPS.filter(m => !m.soon).length} beaten</span></div><div class="tabs">${[1, 2].map(a => `<button class="tab ${selAct === a ? 'on' : ''}" data-a="${a}">Act ${a === 1 ? 'I' : 'II'}</button>`).join('')}</div>
    <div class="maps">${MAPS.filter(m => m.act === selAct).map(m => { const u = mapUnlocked(m); return `<button class="tile ${m.id === mp.id ? 'on' : ''} ${u ? '' : 'lock'}" data-m="${m.id}" ${u ? '' : 'disabled'}>${icon(m.icon || 'scroll', u ? null : '#6a5e4e')}<span>${m.name}${meta.beaten[m.id] ? ' ✔' : ''}<span class="ms">${m.soon ? 'Coming soon' : u ? (meta.beaten[m.id] ? 'Beaten ' + meta.beaten[m.id] + 'x' : 'Not beaten yet') : 'Beat the previous map'}</span></span></button>`; }).join('')}</div>
    <div class="det seldet">${icon(mp.icon || 'scroll')}<div><div class="nm">${mp.name}</div><div class="st">${meta.beaten[mp.id] ? 'Beaten ' + meta.beaten[mp.id] + 'x' : 'Not beaten yet'} · best ${fmt(meta.survived[mp.id] || 0)}</div>${mp.desc}<br><span class="lk">Bosses: ${bosses.join(', ')}</span><br><span style="opacity:.8">${runMode === 'hard' ? 'Hard: tougher foes, twice the elites, +25% coins.' : runMode === 'endless' ? 'Endless: after the final boss, 5-minute rounds that get much harder.' : runMode === 'inv' ? `Invocations: +${(invL * 1.5).toFixed(1)}% coins.` : beaten ? 'Normal run.' : 'Beat this map to unlock Endless, Hard and Invocations.'}</span>${beaten ? '<br><button class="tab" id="invb" style="margin-top:4px">Set invocations</button>' : ''}</div></div>
    ${prem.bust ? `<label class="chk"><input type="checkbox" id="bust" ${bustedOn ? 'checked' : ''}> Busted build (sandbox, no rewards)</label>` : ''}</div>
    <div class="selbar panel"><button class="btn" id="back">Back</button><span class="coins">${icon('coin', '#ffd040')}${meta.coins}</span><div class="modes">${modeBtn('normal', 'Normal')}${modeBtn('endless', 'Endless')}${modeBtn('hard', 'Hard')}${modeBtn('inv', 'Invocations')}</div><button class="btn big green" id="go" ${classUnlocked(cur) ? '' : 'disabled'}>Enter ${mp.name}</button></div></div>`, false, 'sel');
  scr.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = CLASSES.find(x => x.id === b.dataset.c); meta.cls = c.id; selStyle = c.style; saveMeta(); menuPose(); openSelect(); });
  scr.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { meta.map = b.dataset.m; saveMeta(); menuPose(); openSelect(); });
  scr.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { selStyle = b.dataset.st; openSelect(); }); scr.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { selAct = +b.dataset.a; openSelect(); }); scr.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { runMode = b.dataset.r; openSelect(); });
  if ($('#invb')) $('#invb').onclick = openInvocations; if ($('#bust')) $('#bust').onchange = e => { bustedOn = e.target.checked; try { localStorage.setItem('ek_busted', bustedOn ? '1' : ''); } catch (er) { } };
  $('#back').onclick = toMenu; $('#go').onclick = () => { if (classUnlocked(cur)) startRun(); }; modalKeys = k => { if (k === 'Enter' && classUnlocked(cur)) startRun(); if (k === 'Escape') toMenu(); }; }
function openInvocations() { setScreen(`<div class="modal panel"><h2>Invocations</h2><div class="sub">Make runs harder for more coins (+1.5% per level). Active: ${invLevels()} levels.</div><div class="up">${INVOCATIONS.map(i => `<button class="tile ${meta.inv[i.id] ? 'on' : ''}" data-i="${i.id}"><b>${i.name}</b> <span style="color:var(--yel)">Lv ${i.lv}</span><br>${i.desc}</button>`).join('')}</div><div class="btnrow"><button class="btn" id="back">Done</button></div></div>`);
  scr.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { meta.inv[b.dataset.i] = !meta.inv[b.dataset.i]; saveMeta(); openInvocations(); }); back(() => { runMode = 'inv'; openSelect(); }); }
let skStyle = 'melee';
function openSkills(st = skStyle) { skStyle = st; const cur = meta.sk[st] || (meta.sk[st] = {}); const spent = skBill(cur);
  setScreen(`<div class="modal panel wide"><h2>Skills</h2><div class="sub">Permanent bonuses per combat style. Each rank costs more, and every rank you own makes all ranks 5% pricier. ${coinsTag()}</div>
    <div class="tabs">${['melee', 'ranged', 'magic'].map(s => `<button class="tab ${s === st ? 'on' : ''}" data-s="${s}">${s[0].toUpperCase() + s.slice(1)} preset</button>`).join('')}</div>
    <div class="up">${SKILLS.map(s => { const r = cur[s.id] || 0, c = skNext(st, s.id); const mx = r >= s.max; return `<button class="tile" data-k="${s.id}" ${mx || meta.coins < c ? 'disabled' : ''}><b>${s.name}</b> <span class="pips">${'■'.repeat(r)}${'□'.repeat(s.max - r)}</span><br>${s.desc}<br><span style="color:var(--yel)">${mx ? 'Maxed' : c + ' coins'}</span></button>`; }).join('')}</div>
    <div class="btnrow"><button class="btn" id="back">Back</button><button class="btn" id="ref">Refund preset (${spent})</button></div></div>`);
  scr.querySelectorAll('[data-s]').forEach(b => b.onclick = () => openSkills(b.dataset.s));
  scr.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const s = SKILLS.find(x => x.id === b.dataset.k); const c = skNext(st, s.id); if ((cur[s.id] || 0) < s.max && meta.coins >= c) { meta.coins -= c; cur[s.id] = (cur[s.id] || 0) + 1; saveMeta(); sfx('coin'); openSkills(st); } });
  $('#ref').onclick = () => { meta.coins += skBill(cur); meta.sk[st] = {}; saveMeta(); openSkills(st); }; back(); }
// armoury: gear found in caskets can be upgraded to its next tier permanently; weapons/passives catalogue with unlock conditions
const UPC = { common: 150, uncommon: 400, rare: 1000, veryRare: 2500 };
function openArmoury(tab = 'arm') { let body = '';
  if (tab === 'arm') { const found = GEAR.filter(g => meta.found[g.id]); body = `<div class="sub">Gear you have found in caskets. Upgrading makes caskets drop the better version from now on.</div><div class="up">${found.length ? found.map(g => { const nx = g.up && GEARBY[g.up]; const done = meta.armUp[g.id]; return `<button class="tile" data-g="${g.id}" ${!nx || done || meta.coins < UPC[g.rar] ? 'disabled' : ''}><b style="color:${RARITY[g.rar].col}">${g.name}</b> <span style="opacity:.6">${g.slot}</span><br>${statLine(g.st)}${nx ? `<br>${done ? '✔ upgraded to ' + nx.name : 'Upgrade to ' + nx.name + ': <span style="color:var(--yel)">' + UPC[g.rar] + 'c</span>'}` : '<br>Top tier'}</button>`; }).join('') : '<div class="det">Open reward caskets during runs to find armour.</div>'}</div>`; }
  else if (tab === 'wpn') body = `<div class="up">${Object.entries(WEAPONS).map(([id, w]) => `<div class="tile ${weaponUnlocked(id) ? '' : 'lock'}">${icon(w.icon, w.color)}<b>${w.name}</b> <span style="opacity:.6">${w.style}</span><br>${w.desc}<br><span style="opacity:.75">Evolves with ${PASSIVES[w.with].name} → ${EVOS[w.evo].name}</span>${weaponUnlocked(id) ? '' : `<br><span style="color:#ff7a5a">${condTxt(w.unlock)}</span>`}</div>`).join('')}</div>`;
  else body = `<div class="up">${Object.entries(PASSIVES).map(([id, p]) => `<div class="tile ${passiveUnlocked(id) ? '' : 'lock'}">${icon(p.icon)}<b style="color:${RARITY[p.rar].col}">${p.name}</b><br>${p.desc} ${fmtStat(p, p.per)} per level, max ${p.max}${passiveUnlocked(id) ? '' : `<br><span style="color:#ff7a5a">${condTxt(p.unlock)}</span>`}</div>`).join('')}</div>`;
  setScreen(`<div class="modal panel wide"><h2>Armoury</h2><div class="sub">${coinsTag()}</div><div class="tabs">${[['arm', 'Armour'], ['wpn', 'Weapons'], ['pas', 'Passives']].map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>${body}<div class="btnrow"><button class="btn" id="back">Back</button></div></div>`);
  scr.querySelectorAll('[data-t]').forEach(b => b.onclick = () => openArmoury(b.dataset.t));
  scr.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = GEARBY[b.dataset.g]; if (meta.coins >= UPC[g.rar] && g.up) { meta.coins -= UPC[g.rar]; meta.armUp[g.id] = g.up; meta.found[g.up] = 1; saveMeta(); sfx('coin'); openArmoury('arm'); } }); back(); }
// wardrobe: Appearance (body per adventurer) / Outfit (colourway + accessory, presets) / Store
const BODIES = ['sellsword', 'huntress', 'adept', 'oath', 'storm'];
function openWardrobe(tab = 'out') { const c = curClass(); const oid = meta.outfit[c.id] || 'own', aid = meta.acc[c.id] || 'none'; let body = '';
  if (tab === 'app') body = `<div class="sub">Body model for ${c.name}.</div><div class="up">${BODIES.map(b => `<button class="tile ${(meta.body[c.id] || c.body) === b ? 'on' : ''}" data-b="${b}">${b[0].toUpperCase() + b.slice(1)}</button>`).join('')}</div>`;
  else if (tab === 'out') body = `<div class="sub">Outfit for ${c.name}. Unlock more from the store, combat achievements and the collection log.</div><div class="up">${OUTFITS.map(o => { const own = o.src === 'own' || meta.owned[o.id]; return `<button class="tile ${o.id === oid ? 'on' : ''} ${own ? '' : 'lock'}" data-o="${o.id}" ${own ? '' : 'disabled'}><span class="sw" style="background:hsl(${(o.h * 360 + 20) % 360},${Math.min(100, 45 * o.s)}%,${Math.min(80, 38 * o.v)}%)"></span>${o.name}${own ? '' : `<br><span style="font-size:10px;opacity:.7">${o.src === 'store' ? 'Store' : o.src === 'ca' ? 'Combat achievements' : 'Collection log'}</span>`}</button>`; }).join('')}</div>
    <div class="sub">Head</div><div class="up">${ACCS.map(a => { const own = meta.ownedAcc[a.id]; return `<button class="tile ${a.id === aid ? 'on' : ''} ${own ? '' : 'lock'}" data-x="${a.id}" ${own ? '' : 'disabled'}>${a.name}</button>`; }).join('')}</div>
    <div class="btnrow"><button class="btn" id="psave">Save preset</button>${meta.presets.map((p, i) => `<button class="btn" data-p="${i}">Preset ${i + 1}</button>`).join('')}</div>`;
  else body = `<div class="up">${[...OUTFITS.filter(o => o.src === 'store').map(o => ['o', o]), ...ACCS.filter(a => a.cost).map(a => ['a', a])].map(([k, o]) => { const own = k === 'o' ? meta.owned[o.id] : meta.ownedAcc[o.id]; return `<button class="tile" data-buy="${k}:${o.id}" ${own || meta.coins < o.cost ? 'disabled' : ''}><b>${o.name}</b><br>${own ? '✔ owned' : '<span style="color:var(--yel)">' + o.cost + ' coins</span>'}</button>`; }).join('')}</div>`;
  setScreen(`<div class="modal panel wide wardrobe"><h2>Wardrobe</h2><div class="sub">${coinsTag()}</div><div class="tabs">${[['app', 'Appearance'], ['out', 'Outfit'], ['store', 'Store']].map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>${body}<div class="btnrow"><button class="btn" id="back">Back</button></div></div>`, false);
  const re = () => { saveMeta(); menuPose(); openWardrobe(tab); };
  scr.querySelectorAll('[data-t]').forEach(b => b.onclick = () => openWardrobe(b.dataset.t)); scr.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { meta.body[c.id] = b.dataset.b; re(); });
  scr.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { meta.outfit[c.id] = b.dataset.o; re(); }); scr.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { meta.acc[c.id] = b.dataset.x; re(); });
  scr.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = meta.presets[+b.dataset.p]; meta.outfit[c.id] = p.o; meta.acc[c.id] = p.a; re(); });
  if ($('#psave')) $('#psave').onclick = () => { meta.presets = [...meta.presets, { o: oid, a: aid }].slice(-4); re(); };
  scr.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const [k, id] = b.dataset.buy.split(':'); const o = (k === 'o' ? OUTFITS : ACCS).find(x => x.id === id); if (meta.coins < o.cost) return; meta.coins -= o.cost; (k === 'o' ? meta.owned : meta.ownedAcc)[id] = 1; sfx('coin'); re(); }); back(); }
function openQuestLog(tab = 'daily') { rotQuests(); let rows = '';
  if (tab === 'daily' || tab === 'weekly') { const box = tab === 'daily' ? meta.daily : meta.weekly, L = tab === 'daily' ? DAILY : WEEKLY; rows = L.filter(q => box.ids.includes(q.id)).map(q => { const v = Math.min(q.goal, periodicVal(box, q)); return `<tr class="${box.done[q.id] ? 'done' : ''}"><td>${q.name}</td><td>${box.done[q.id] ? '✔' : v + '/' + q.goal}</td><td style="color:var(--yel)">${q.reward}c</td></tr>`; }).join(''); }
  else rows = MAPS.filter(m => !m.soon).map(m => `<tr><td colspan=3 style="color:var(--gold)">${m.name}</td></tr>` + MAP_QUESTS.filter(q => q.map === m.id).map(q => { const v = Math.min(q.goal, qVal(q)); return `<tr class="${meta.qdone[q.id] ? 'done' : ''}"><td>${q.name}<br><span style="opacity:.7;font-size:11px">${q.desc}</span></td><td>${meta.qdone[q.id] ? '✔' : v + '/' + q.goal}</td><td style="color:var(--yel)">${q.reward}c</td></tr>`; }).join('')).join('') + `<tr><td colspan=3 style="color:var(--gold)">Any map</td></tr>` + MAP_QUESTS.filter(q => q.map === '*').map(q => { const v = Math.min(q.goal, qVal(q)); return `<tr class="${meta.qdone[q.id] ? 'done' : ''}"><td>${q.name}<br><span style="opacity:.7;font-size:11px">${q.desc}</span></td><td>${meta.qdone[q.id] ? '✔' : v + '/' + q.goal}</td><td style="color:var(--yel)">${q.reward}c</td></tr>`; }).join('');
  setScreen(`<div class="modal panel wide"><h2>Quests</h2><div class="sub">Progress carries across runs. Rewards are paid when a run ends.</div><div class="tabs">${[['daily', 'Daily'], ['weekly', 'Weekly'], ['map', 'Map quests']].map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div><table class="res ql" style="margin:0 auto">${rows}</table><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`);
  scr.querySelectorAll('[data-t]').forEach(b => b.onclick = () => openQuestLog(b.dataset.t)); back(); }
function openCAs() { const pts = caPoints(); const nx = CA_REWARDS.find(r => r[0] > pts);
  setScreen(`<div class="modal panel wide"><h2>Combat achievements</h2><div class="sub">${pts} points${nx ? ` · next reward at ${nx[0]}: ${nx[3]}` : ' · all rewards unlocked'}</div><table class="res ql" style="margin:0 auto">${Object.keys(CA_TIERS).map(t => `<tr><td colspan=3 style="color:var(--gold)">${CA_TIERS[t][2]} (${CA_TIERS[t][0]} pt, ${CA_TIERS[t][1]}c)</td></tr>` + CAS.filter(c => c.tier === t).map(c => `<tr class="${meta.ca[c.id] ? 'done' : ''}"><td>${c.name}</td><td style="font-size:11px">${c.desc}</td><td>${meta.ca[c.id] ? '✔' : ''}</td></tr>`).join('')).join('')}</table>
  <div class="sub">Rewards: ${CA_REWARDS.map(r => `${r[0]} pts ${r[3]}${pts >= r[0] ? ' ✔' : ''}`).join(' · ')}</div><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`); back(); }
function openClog() { setScreen(`<div class="modal panel wide"><h2>Collection log</h2><div class="sub">${Object.keys(meta.clog).length} / ${Object.values(CLOG).flat().length} items. Rare drops from bosses; some unlock wardrobe pieces.</div><table class="res ql" style="margin:0 auto">${MAPS.filter(m => CLOG[m.id]).map(m => `<tr><td colspan=3 style="color:var(--gold)">${m.name} · ${meta.clogWins[m.id] || 0} wins</td></tr>` + CLOG[m.id].map(([b, it, ch]) => `<tr class="${meta.clog[it] ? 'done' : ''}"><td>${meta.clog[it] ? it : '???'}</td><td style="font-size:11px">${(BOSSES[b] || {}).name || b} · ${Math.round(ch * 100)}%</td><td>${CLOG_OUTFIT[it] ? 'wardrobe' : ''}</td></tr>`).join('')).join('')}</table><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`); back(); }
function openDiary() { const all = [...Object.entries(ENEMIES).map(([id, e]) => [id, e, 0]), ...Object.entries(BOSSES).map(([id, e]) => [id, e, 1])]; const seen = all.filter(([id]) => meta.diary[id]).length;
  setScreen(`<div class="modal panel wide"><h2>Monster diary</h2><div class="sub">${seen} / ${all.length} creatures recorded.</div><div class="up">${all.map(([id, e, b]) => { const k = meta.diary[id] || 0; return k ? `<div class="tile"><b style="color:${b ? 'var(--gold)' : '#fff'}">${e.name}</b>${b ? ' (boss)' : ''}<br><span style="font-size:11px;opacity:.8">${LORE[e.m] || ''}</span><br>Slain: ${Math.floor(k)}${e.hp ? ' · HP ' + e.hp : ''}</div>` : `<div class="tile lock">???</div>`; }).join('')}</div><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`); back(); }
// cards: collectible album bought with coins; a free pack each day
function cardPool(p) { const W = Object.keys(WEAPONS).map(k => 'w:' + k), P = Object.keys(PASSIVES).map(k => 'p:' + k), G = GEAR.filter((g, i) => i % 3 === 0).map(g => 'g:' + g.id), T = Object.keys(BOSSES).map(k => 't:' + k); return p === 'weapon' ? W : p === 'passive' ? P : p === 'gear' ? G : p === 'trophy' ? T : [...W, ...P, ...G, ...T]; }
const cardName = k => { const [t, id] = k.split(':'); return t === 'w' ? WEAPONS[id].name : t === 'p' ? PASSIVES[id].name : t === 'g' ? GEARBY[id].name : BOSSES[id].name; };
function openCards(opened) { if (meta.freeDay !== dayKey()) { meta.freeDay = dayKey(); meta.freePack = 1; saveMeta(); } const total = cardPool('all').length, got = Object.keys(meta.cards).length;
  setScreen(`<div class="modal panel wide"><h2>Cards</h2><div class="sub">${got} / ${total} collected · ${coinsTag()}</div>${opened ? `<div class="det" style="color:#5aff5a">New cards: ${opened.map(k => cardName(k) + (opened.foil === k ? ' (foil!)' : '')).join(', ')}</div>` : ''}
    <div class="up">${PACKS.map(p => `<button class="tile" data-pk="${p.id}" ${meta.coins < p.cost && !(meta.freePack && p.id === 'adv') ? 'disabled' : ''}><b>${p.name}</b><br>5 cards${p.last ? ', last one ' + RARITY[p.last].n.toLowerCase() + ' or better' : ''}<br><span style="color:var(--yel)">${meta.freePack && p.id === 'adv' ? 'FREE today' : p.cost + ' coins'}</span></button>`).join('')}</div>
    <div class="sub">Album</div><div class="album">${cardPool('all').map(k => `<span class="ac ${meta.cards[k] ? 'got' : ''} ${meta.foils[k] ? 'foil' : ''}" title="${meta.cards[k] ? cardName(k) : '???'}"></span>`).join('')}</div><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`);
  scr.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { const p = PACKS.find(x => x.id === b.dataset.pk); if (meta.freePack && p.id === 'adv') meta.freePack = 0; else { if (meta.coins < p.cost) return; meta.coins -= p.cost; }
    const pool = cardPool(p.pool); const out = []; for (let i = 0; i < 5; i++) { const k = pool[(R() * pool.length) | 0]; out.push(k); meta.cards[k] = (meta.cards[k] || 0) + 1; } if (R() < 0.08) { out.foil = out[4]; meta.foils[out[4]] = 1; } saveMeta(); sfx('lvl'); openCards(out); }); back(); }
function openSettings(ret) { const S = meta.set; const row = (k, n, v) => `<button class="tile ${v ? 'on' : ''}" data-s="${k}"><b>${n}</b><br>${v === true ? 'On' : v === false ? 'Off' : v}</button>`;
  setScreen(`<div class="modal panel"><h2>Settings</h2><div class="up">${row('sound', 'Sound', !!meta.sound)}${row('vol', 'Volume', Math.round(meta.vol * 100) + '%')}${row('fps', 'Frame rate', { auto: 'Auto', 30: '30', 60: '60', unl: 'Unlimited' }[S.fps])}${row('autoPause', 'Auto-pause when hidden', !!S.autoPause)}${row('autoAlch', 'Auto alch caskets', !!S.autoAlch)}${row('autoEquip', 'Auto equip into empty slots', !!S.autoEquip)}${row('puTimers', 'Power-up timers', !!S.puTimers)}${row('spd', 'Game speed', SPEED + 'x')}${post.enabled ? row('gfx', 'Graphics', S.gfx === 'low' || autoLow ? 'Low (faster)' : 'High (glow + grade)') : ''}</div>
    <div class="btnrow"><button class="btn" id="back">Back</button><button class="btn" id="wipe">Reset progress</button></div></div>`);
  scr.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const k = b.dataset.s; if (k === 'sound') meta.sound = !meta.sound; else if (k === 'vol') meta.vol = Math.round(((meta.vol + 0.2) % 1.2) * 10) / 10; else if (k === 'fps') { const L = ['auto', 30, 60, 'unl']; S.fps = L[(L.indexOf(S.fps) + 1) % 4]; } else if (k === 'spd') { $('#spdBtn').onclick(new Event('x')); } else if (k === 'gfx') { S.gfx = S.gfx === 'low' || autoLow ? 'high' : 'low'; autoLow = false; } else S[k] = !S[k]; saveMeta(); openSettings(ret); });
  $('#wipe').onclick = () => { if (!confirm('Reset all progress? This cannot be undone.')) return; const keep = meta.prem; meta = META0(); meta.prem = keep; saveMeta(); toMenu(); }; back(ret); }
// Premium store (demo: unlocks locally, no real payment), mirrors the two premium features of Old School Survivors
function openPremium() { const P = meta.prem || (meta.prem = {});
  setScreen(`<div class="modal panel"><h2>Premium ★</h2><div class="sub">Demo store: buttons unlock instantly, no real charge.</div>
    <div class="up"><div class="tile ${P.u ? 'on' : ''}"><b style="color:#ff7aff">Premium</b><br>Every run starts with a random <b>mega rare</b> (${Object.values(MEGAS).map(m => m.name).join(', ')}).<br>${P.u ? `<button class="btn" id="ptog">${P.on ? 'ON' : 'OFF'}</button>` : '<button class="btn green" id="pbuy">Unlock $9.99 (demo)</button>'}</div>
    <div class="tile ${P.bust ? 'on' : ''}"><b style="color:#ffd040">Busted build</b><br>Sandbox runs: every weapon maxed and evolved, every passive maxed, a mega rare at Lv 8. No coins, quests or progress.<br>${P.bust ? 'Owned · tick “Busted build” on the map screen' : '<button class="btn green" id="bbuy">Unlock $9.99 (demo)</button>'}</div></div>
    <div class="btnrow"><button class="btn" id="back">Back</button></div></div>`);
  const buy = k => { if (!confirm('Unlock for $9.99? (demo, no real charge)')) return; if (k === 'u') { P.u = 1; P.on = 1; } else P.bust = 1; try { localStorage.setItem('ek_premium', JSON.stringify(P)); } catch (e) { } saveMeta(); banner('★ Unlocked!'); openPremium(); };
  if ($('#pbuy')) $('#pbuy').onclick = () => buy('u'); if ($('#bbuy')) $('#bbuy').onclick = () => buy('b'); if ($('#ptog')) $('#ptog').onclick = () => { P.on = !P.on; try { localStorage.setItem('ek_premium', JSON.stringify(P)); } catch (e) { } saveMeta(); openPremium(); }; back(); }
try { const p = JSON.parse(localStorage.getItem('ek_premium') || 'null'); if (p) meta.prem = Object.assign(meta.prem || {}, p); bustedOn = !!localStorage.getItem('ek_busted'); } catch (e) { }
function openHelp() { setScreen(`<div class="modal panel"><h2>How to play</h2><div class="det">Move with ${isTouch ? 'a drag anywhere (a joystick appears under your thumb)' : 'WASD or the arrow keys'}. Weapons attack on their own.<br><br>Collect <b>experience shards</b> to level up and pick a card. Cards roll a rarity: <span style="color:#5aff5a">uncommon</span>, <span style="color:#5ab4ff">rare</span> and <span style="color:#d07aff">very rare</span> cards give stronger upgrades. Reroll, Banish, or Skip for 25 coins.<br><br>Max a weapon to level 8 while owning its partner passive and the next level-up offers its <b>evolution</b>.<br><br><b>Reward caskets</b> drop from elites and bosses: equip armour, keep or use items, or high alch them for coins. Watch for visitors and power-ups.<br><br>Every map runs 15 minutes with bosses along the way and a final boss at 15:00. Beat a map to unlock the next, plus Endless, Hard and Invocations for it. Spend coins on Skills; finish quests and combat achievements for more.</div><div class="btnrow"><button class="btn" id="back">Back</button></div></div>`); back(); }
// ---------------- input ----------------
addEventListener('keydown', e => { keys[e.code] = true; if (modalKeys) { modalKeys(e.key); return; } if (mode === 'run') { if (e.key >= '1' && e.key <= '4') useItem(+e.key - 1); if (e.key === 'Escape' || e.key === 'p') openPause(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
const joyEl = $('#joy'), knob = $('#knob');
canvas.addEventListener('pointerdown', e => { unlockAudio(); if (mode !== 'run' || joy.on) return; joy = { on: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dz: 0 }; joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px'; joyEl.classList.remove('hide'); knob.style.transform = ''; });
addEventListener('pointermove', e => { if (!joy.on || e.pointerId !== joy.id) return; let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } joy.dx = dx / m; joy.dz = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
const endJoy = e => { if (e.pointerId !== joy.id) return; joy.on = false; joy.dx = joy.dz = 0; joyEl.classList.add('hide'); };
addEventListener('pointerup', endJoy); addEventListener('pointercancel', endJoy);
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'run' && meta.set.autoPause) openPause(); });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
$('#hud').querySelectorAll('[data-ic]').forEach(el => el.innerHTML = icon(el.dataset.ic));
// ---------------- loop ----------------
let last = performance.now(), time = 0;
const STEP = 1 / 60; let acc = 0, alpha = 1, simSteps = 0;
function snap() { player.px = player.x; player.pz = player.z; for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; e.px = e.x; e.pz = e.z; } }
function frame(now) { requestAnimationFrame(frame); const raw = (now - last) / 1000; const capF = meta.set.fps == 30 ? 1 / 30 : meta.set.fps == 60 ? 1 / 60 : 0; if (capF && raw < capF * 0.9) return;
  const dt = Math.min(0.1, raw); last = now; time += dt; const t0 = performance.now();
  if (mode === 'run') { acc += dt * SPEED; let n = 0; const maxN = Math.ceil(5 * SPEED); while (acc >= STEP && n < maxN && mode === 'run') { snap(); update(STEP); acc -= STEP; n++; simSteps++; } if (acc > STEP) acc = 0; alpha = acc / STEP; } else alpha = 1;
  if (player.model) { const a = mode === 'run' ? alpha : 1, px = player.px ?? player.x, pz = player.pz ?? player.z; player.rx = px + (player.x - px) * a; player.rz = pz + (player.z - pz) * a; player.model.position.set(player.rx, 0, player.rz); }
  if (player.model && player.model.userData.upd && (mode === 'run' || mode === 'menu')) { player.model.userData.upd(dt * (mode === 'run' ? SPEED : 1), mode === 'run' && player.moving, player.atkReq); player.atkReq = false; }
  if (run) syncEnemies(mode === 'run' ? dt * SPEED : 0);
  world.tick(dt);
  { const fdt = mode === 'run' ? dt * SPEED : 0; if (mode === 'run') { updParticles(fdt); updFx(fdt); } VFX.update(fdt); VFX.updSlashes(fdt, run && player.model ? { x: player.rx ?? player.x, z: player.rz ?? player.z } : null); }
  syncFx(time); VFX.flush(); updCamera(dt); if (player.model) LOOK.uPP.value.set(player.model.position.x, 0, player.model.position.z); LOOK.uTime.value = time;
  VFXU.uBoost.value = gfxHigh() ? 2.2 : 1; if (mode === 'run' && player.model && R() < dt * SPEED * 9) VFX.embers(player.model.position.x, player.model.position.z, run.map && run.map.id === 'frost' ? '#bfe4ff' : '#ffae5a');
  if (gfxHigh()) post.render(scene, camera, dt, time); else { renderer.setRenderTarget(null); renderer.render(scene, camera); } if (mode === 'run') perf(dt); drawHits(mode === 'run' ? dt : 0); if (run && mode !== 'over') updHud(dt); PF.push(performance.now() - t0); }
const PF = { a: new Float32Array(600), i: 0, push(v) { this.a[this.i++ % 600] = v; } };
window.__game = { scene, post, LOOK, hemi, sun, VFX, boss(id) { spawnBoss(id); }, mkp(id) { makePlayer(CLASSES.find(c => c.id === id)); }, P: player, steps: () => simSteps, spawn(t, x, z, el) { return !!spawnEnemy(t, [x, z], !!el); }, dropCasket(x, z, t = 2) { dropCasket(x, z, t); }, info() { return { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, geos: renderer.info.memory.geometries }; },
  sim(n, dt) { for (let i = 0; i < n; i++) { if (mode === 'level') { const pr = c => ({ evo: -1, wup: 0, wnew: run.wOrder.length < 4 ? 1 : 3, pup: 2, pnew: 2, heal: 4, gold: 5 })[c.k]; let bi = 0; curCards.forEach((c, i) => { if (pr(c) < pr(curCards[bi])) bi = i; }); pickCard(bi); }
      if (mode === 'casket') { const b = document.querySelector('#c1:not([disabled])') || document.querySelector('#c2') || document.querySelector('#c3'); b && b.click(); } if (mode !== 'run') break;
      let ax = 0, az = 0; for (const e of enemies) { const dx = player.x - e.x, dz = player.z - e.z, d2 = dx * dx + dz * dz; if (d2 < 36) { ax += dx / d2; az += dz / d2; } } let gb = null, gd = 64; for (const g of gems) { const d = (g.x - player.x) ** 2 + (g.z - player.z) ** 2; if (d < gd) { gd = d; gb = g; } } if (gb) { const d = Math.sqrt(gd) || 1; ax += (gb.x - player.x) / d * 0.15; az += (gb.z - player.z) / d * 0.15; }
      for (const c of caskets) { const d = Math.hypot(c.x - player.x, c.z - player.z) || 1; ax += (c.x - player.x) / d * 0.3; az += (c.z - player.z) / d * 0.3; }
      ax += (SP.x - player.x) * 0.002; az += (SP.z - player.z) * 0.002; const l = Math.hypot(ax, az) || 1; joy.on = true; joy.dx = ax / l; joy.dz = az / l; update(dt); }
    joy.on = false; return { t: run.t | 0, mode, map: run.map.id, lvl: run.lvl, hp: run.hp | 0, en: enemies.length, kills: run.kills, coins: run.coins | 0, w: run.wOrder.map(id => id + run.w[id].lv + (run.w[id].evo ? '*' : '')).join(','), p: run.pOrder.map(id => id + run.pas[id]).join(','), gear: Object.keys(run.gear).length, boss: run.boss ? run.boss.boss + ':' + (run.boss.hp | 0) : '-', bk: run.bossesKilled.join(','), won: !!run.won, round: run.round }; },
  get run() { return run; }, get mode() { return mode; }, startRun, toMenu, openSelect, gainXp: v => gainXp(v), get enemies() { return enemies; }, get meta() { return meta; }, setT: t => { run.t = t; }, openCasket, addWeapon, get player() { return player; }, renderSlots, useMap,
  setup(o = {}) { if (o.map) meta.map = o.map; if (o.cls) meta.cls = o.cls; if (o.mode) runMode = o.mode; if (o.busted !== undefined) bustedOn = o.busted; if (o.prem) meta.prem = o.prem; if (o.beatAll) for (const m of MAPS) meta.beaten[m.id] = meta.beaten[m.id] || 1; if (o.coins) meta.coins = o.coins; }, get SPEED() { return SPEED; }, endRun, openPause, openPremium, openWardrobe, openSkills, openArmoury, openQuestLog, openCAs, openCards, openSettings, openDiary, openClog };
toMenu(); $('#loading').remove(); requestAnimationFrame(frame);
