// Pooled GPU-instanced effects: one draw call per blend layer for every spark, glow, smoke puff, ring and projectile trail,
// plus shader-driven melee slash trails and a soft aura ring. CPU only writes small typed arrays each frame.
import * as THREE from './three.module.min.js';
const TAU = Math.PI * 2, R = Math.random;
// 2x2 atlas: 0 soft glow, 1 spark streak (long along v), 2 smoke puff, 3 thin ring
function atlas() { const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d');
  let r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.45, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S);
  g.save(); g.translate(S + 64, 64); g.scale(0.22, 1); r = g.createRadialGradient(0, 0, 0, 0, 0, 62); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fill(); g.restore();
  for (let i = 0; i < 9; i++) { const x = 64 + (R() - 0.5) * 40, y = S + 64 + (R() - 0.5) * 40, rr = 22 + R() * 18; r = g.createRadialGradient(x, y, 0, x, y, rr); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, S, S, S); }
  r = g.createRadialGradient(S + 64, S + 64, 38, S + 64, S + 64, 62); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.55, 'rgba(255,255,255,1)'); r.addColorStop(0.75, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(S, S, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const VS = `attribute vec3 iPos; attribute vec3 iVel; attribute vec4 iCol; attribute vec4 iMisc; attribute float iSize;
varying vec2 vUv; varying vec4 vCol;
void main(){ vec2 c = position.xy; float cell = iMisc.x; vUv = (uv + vec2(mod(cell, 2.0), 1.0 - floor(cell / 2.0))) * 0.5; vCol = iCol;
  float r = iMisc.z; float cr = cos(r), sr = sin(r);
  if (iMisc.y > 0.5) { vec2 q = vec2(c.x * cr - c.y * sr, c.x * sr + c.y * cr) * iSize; gl_Position = projectionMatrix * viewMatrix * vec4(iPos + vec3(q.x, 0.0, q.y), 1.0); return; }
  vec4 mv = viewMatrix * vec4(iPos, 1.0); vec2 q = c * iSize;
  if (iMisc.w > 0.0) { vec3 v = (viewMatrix * vec4(iVel, 0.0)).xyz; vec2 d = v.xy; float l = length(d);
    if (l > 1e-4) { d /= l; vec2 n = vec2(-d.y, d.x); q = d * c.y * iSize * (1.0 + iMisc.w * l) - d * iMisc.w * l * iSize * 0.5 + n * c.x * iSize; } }
  else q = vec2(q.x * cr - q.y * sr, q.x * sr + q.y * cr);
  mv.xy += q; mv.z += iSize * 0.7; gl_Position = projectionMatrix * mv; }`; // pull billboards toward the camera so big puffs don't slice into the ground
// v12: uBoost pushes additive cores above 1.0 into the HDR target so only hot centres bloom (threejs-aaa-vfx-builder law 1)
export const VFXU = { uBoost: { value: 1 } };
const FS = `uniform sampler2D map; uniform float uBoost; varying vec2 vUv; varying vec4 vCol; void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vCol.a; if (a < 0.004) discard; float hot = smoothstep(0.55, 1.0, t.a * vCol.a); gl_FragColor = vec4(vCol.rgb * t.rgb * mix(1.0, uBoost, hot), a); }`;
function layer(scene, tex, cap, additive) { const base = new THREE.PlaneGeometry(1, 1); const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const L = { pos: A('iPos', 3), vel: A('iVel', 3), col: A('iCol', 4), misc: A('iMisc', 4), size: A('iSize', 1), n: 0, cap };
  g.instanceCount = 0; const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: tex }, uBoost: additive ? VFXU.uBoost : { value: 1 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = additive ? 12 : 11; scene.add(mesh); L.g = g;
  L.put = (x, y, z, vx, vy, vz, size, stretch, r, gg, b, a, cell, flat, rot) => { if (L.n >= cap) return; const i = L.n++; let o = i * 3; L.pos.array[o] = x; L.pos.array[o + 1] = y; L.pos.array[o + 2] = z; L.vel.array[o] = vx; L.vel.array[o + 1] = vy; L.vel.array[o + 2] = vz;
    o = i * 4; L.col.array[o] = r; L.col.array[o + 1] = gg; L.col.array[o + 2] = b; L.col.array[o + 3] = a; L.misc.array[o] = cell; L.misc.array[o + 1] = flat; L.misc.array[o + 2] = rot; L.misc.array[o + 3] = stretch; L.size.array[i] = size; };
  L.flush = () => { g.instanceCount = L.n; for (const a of [L.pos, L.vel, L.col, L.misc, L.size]) { a.needsUpdate = true; a.addUpdateRange ? (a.clearUpdateRanges(), a.addUpdateRange(0, L.n * a.itemSize)) : 0; } };
  return L; }
// --- slash trail shader: a crescent ribbon whose head sweeps along the arc, bright outer edge, alpha falloff behind the head ---
const SLASH_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SLASH_FS = `uniform float uHead, uLen, uAlpha, uDir, uBoost; uniform vec3 uCol, uEdge; varying vec2 vUv;
void main(){ float u = uDir > 0.0 ? vUv.x : 1.0 - vUv.x; float d = uHead - u; if (d < 0.0) discard; float tail = 1.0 - smoothstep(0.0, uLen, d);
  float v = vUv.y; float body = smoothstep(0.0, 0.6, v) * (1.0 - smoothstep(0.9, 1.0, v)); float edge = smoothstep(0.62, 0.9, v) * (1.0 - smoothstep(0.94, 1.0, v));
  float head = 1.0 - smoothstep(0.0, 0.08, d); float a = (body * 0.75 + edge * 1.25 + head * (0.4 + edge * 0.8)) * tail * uAlpha;
  vec3 col = mix(uCol, uEdge, edge) * mix(1.0, uBoost, edge * 0.8 + head * 0.5); gl_FragColor = vec4(col * a, a); }`;
function crescent(arc, r0 = 0.3, seg = 40) { const g = new THREE.BufferGeometry(), p = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) { const u = i / seg, a = -arc / 2 + arc * u; const s = Math.sin(a), c = Math.cos(a); const bulge = 1 - 0.18 * Math.pow(Math.abs(u - 0.5) * 2, 2) * (arc < 6 ? 1 : 0);
    p.push(s * r0, 0, c * r0, s * bulge, 0, c * bulge); uv.push(u, 0, u, 1); if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
// --- soft aura ring ---
const AURA_FS = `uniform float uT, uEvo; uniform vec3 uCol; varying vec2 vUv;
void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard; float a0 = atan(p.y, p.x);
  float rim = smoothstep(0.86, 0.975, r) * (1.0 - smoothstep(0.975, 1.0, r)); float fill = smoothstep(0.0, 1.0, r) * 0.16;
  float pulse = 0.5 + 0.5 * sin(uT * 3.0 - r * 9.0); float wisps = (0.5 + 0.5 * sin(a0 * 6.0 + uT * 1.6)) * smoothstep(0.55, 0.95, r) * 0.25;
  float runes = uEvo * smoothstep(0.80, 0.86, r) * (1.0 - smoothstep(0.86, 0.92, r)) * (0.5 + 0.5 * sin(a0 * 12.0 + uT * 2.0)) * 0.35;
  float a = (rim * 0.42 + fill * (0.5 + 0.5 * pulse) * 0.7 + wisps * 0.6 + runes) * 0.8; gl_FragColor = vec4(uCol * a, a); }`;
export function makeVFX(scene) { const tex = atlas(); const ADD = layer(scene, tex, 4000, true), ALP = layer(scene, tex, 900, false);
  // persistent particles (struct of arrays)
  const N = 3000; const P = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N), vz: new Float32Array(N), t: new Float32Array(N), life: new Float32Array(N),
    s0: new Float32Array(N), s1: new Float32Array(N), r: new Float32Array(N), g: new Float32Array(N), b: new Float32Array(N), a: new Float32Array(N), cell: new Uint8Array(N), flat: new Uint8Array(N), rot: new Float32Array(N), vr: new Float32Array(N),
    st: new Float32Array(N), grav: new Float32Array(N), drag: new Float32Array(N), add: new Uint8Array(N), fade: new Uint8Array(N) }; let n = 0;
  const C = new THREE.Color();
  function emit(o) { if (n >= N) return; const i = n++; P.x[i] = o.x; P.y[i] = o.y; P.z[i] = o.z; P.vx[i] = o.vx || 0; P.vy[i] = o.vy || 0; P.vz[i] = o.vz || 0; P.t[i] = 0; P.life[i] = o.life;
    P.s0[i] = o.s0; P.s1[i] = o.s1 ?? o.s0; C.set(o.col || '#fff'); P.r[i] = C.r; P.g[i] = C.g; P.b[i] = C.b; P.a[i] = o.a ?? 1; P.cell[i] = o.cell || 0; P.flat[i] = o.flat ? 1 : 0; P.rot[i] = o.rot ?? R() * TAU; P.vr[i] = o.vr || 0;
    P.st[i] = o.st || 0; P.grav[i] = o.grav || 0; P.drag[i] = o.drag || 0; P.add[i] = o.add === false ? 0 : 1; P.fade[i] = o.fade || 0; }
  let budget = 0; // hit-effect budget per frame (keeps big crowds cheap)
  function update(dt) { budget = 70; ADD.n = 0; ALP.n = 0;
    for (let i = 0; i < n; i++) { P.t[i] += dt; if (P.t[i] >= P.life[i]) { n--; for (const k in P) P[k][i] = P[k][n]; i--; continue; }
      const k = P.t[i] / P.life[i]; const dr = Math.max(0, 1 - P.drag[i] * dt); P.vx[i] *= dr; P.vz[i] *= dr; P.vy[i] = P.vy[i] * dr - P.grav[i] * dt;
      P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt; if (P.y[i] < 0.03 && P.grav[i] > 0) { P.y[i] = 0.03; P.vy[i] *= -0.35; P.vx[i] *= 0.6; P.vz[i] *= 0.6; } P.rot[i] += P.vr[i] * dt;
      const e = 1 - (1 - k) * (1 - k) * (1 - k); const s = P.s0[i] + (P.s1[i] - P.s0[i]) * e;
      const al = P.a[i] * (P.fade[i] === 1 ? (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85) : P.fade[i] === 2 ? 1 - k * k : (1 - k) * (1 - k));
      (P.add[i] ? ADD : ALP).put(P.x[i], P.y[i], P.z[i], P.vx[i], P.vy[i], P.vz[i], s, P.st[i], P.r[i], P.g[i], P.b[i], al, P.cell[i], P.flat[i], P.rot[i]); } }
  // transient (this-frame-only) quads, used for projectile trails and drop glows
  function quad(x, y, z, size, col, a, cell = 0, flat = 0, vx = 0, vy = 0, vz = 0, st = 0, add = true) { C.set(col); (add ? ADD : ALP).put(x, y, z, vx, vy, vz, size, st, C.r, C.g, C.b, a, cell, flat, 0); }
  function quadRGB(x, y, z, size, r, g, b, a, cell, flat, vx, vy, vz, st) { ADD.put(x, y, z, vx, vy, vz, size, st, r, g, b, a, cell, flat, 0); }
  function flush() { ADD.flush(); ALP.flush(); }
  // ---------------- effect recipes ----------------
  function sparks(x, y, z, col, k = 5, sp = 6, dx = 0, dz = 0, size = 0.16, life = 0.22) { for (let i = 0; i < k; i++) { const a = R() * TAU, s = sp * (0.4 + R() * 0.8); emit({ x, y, z, vx: Math.sin(a) * s + dx * sp * 0.6, vy: (R() * 0.8 + 0.2) * sp * 0.5, vz: Math.cos(a) * s + dz * sp * 0.6, life: life * (0.6 + R() * 0.7), s0: size, s1: size * 0.4, col, cell: 1, st: 0.06, drag: 4, grav: 9 }); } }
  function hit(x, y, z, col, dx = 0, dz = 0, big = false) { if (budget-- <= 0) return; emit({ x, y, z, life: 0.11, s0: big ? 1.1 : 0.7, s1: big ? 1.6 : 1.0, col, a: 0.95 }); emit({ x, y, z, life: 0.08, s0: 0.45, s1: 0.6, col: '#fff8e8', a: 1 });
    { const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; for (const sd of [1, -1]) emit({ x, y, z, vx: (ux * 0.9 - uz * 0.45 * sd) * 9, vy: 0.4, vz: (uz * 0.9 + ux * 0.45 * sd) * 9, life: 0.1, s0: big ? 0.34 : 0.24, s1: 0.06, col: '#fff2c8', cell: 1, st: 0.12, drag: 10 }); }
    if (big) ring(x, z, 0.2, 1.1, col, 0.22, 0.7); sparks(x, y, z, col, big ? 7 : 4, big ? 8 : 6.5, dx, dz, 0.22, 0.26); }
  function flash(x, y, z, size, col, life = 0.12, a = 1) { emit({ x, y, z, life, s0: size * 0.6, s1: size, col, a }); }
  function ring(x, z, r0, r1, col, life = 0.32, a = 0.8, y = 0.08) { emit({ x, y, z, life, s0: r0 * 2, s1: r1 * 2, col, a, cell: 3, flat: 1, fade: 2 }); }
  function explode(x, z, r, col = '#ff9a3a', smoke = true) { flash(x, 0.6, z, r * 2.6, '#fff6e0', 0.1, 1); emit({ x, y: 0.5, z, life: 0.32, s0: r * 1.4, s1: r * 2.4, col, a: 0.9, fade: 2 }); ring(x, z, r * 0.3, r * 1.15, col, 0.3, 0.9);
    sparks(x, 0.5, z, col, Math.min(14, 6 + r * 3 | 0), 7 + r * 2, 0, 0, 0.2, 0.35);
    if (smoke) for (let i = 0; i < Math.min(5, 2 + r | 0); i++) { const a = R() * TAU, d = R() * r * 0.6; emit({ x: x + Math.sin(a) * d, y: 0.4, z: z + Math.cos(a) * d, vx: Math.sin(a) * 1.2, vy: 1.4 + R(), vz: Math.cos(a) * 1.2, life: 0.55 + R() * 0.35, s0: Math.min(1.2, r * 0.3), s1: Math.min(2.4, r * 0.7), col: '#8a827a', a: 0.26, cell: 2, add: false, fade: 1, drag: 2, vr: (R() - 0.5) * 2 }); }
    if (smoke) for (let i = 0; i < 6; i++) { const a = R() * TAU, s = 3 + R() * 4; emit({ x, y: 0.4, z, vx: Math.sin(a) * s, vy: 3 + R() * 4, vz: Math.cos(a) * s, life: 0.7, s0: 0.12, col: '#2a2420', a: 1, cell: 0, add: false, grav: 16, fade: 2 }); } }
  function magicHit(x, y, z, col, r = 0.8) { flash(x, y, z, r * 2, col, 0.14, 0.9); ring(x, z, r * 0.2, r, col, 0.25, 0.8); sparks(x, y, z, col, 5, 5, 0, 0, 0.14, 0.3); }
  function pop(x, z, col) { if (budget-- <= 0) return; emit({ x, y: 0.5, z, life: 0.16, s0: 0.5, s1: 1.1, col, a: 0.9 }); for (let i = 0; i < 3; i++) emit({ x: x + (R() - 0.5) * 0.4, y: 0.6, z: z + (R() - 0.5) * 0.4, vy: 2 + R() * 1.5, life: 0.4, s0: 0.12, s1: 0.04, col, cell: 0 }); }
  function bolt(x, z, col = '#cfe0ff') { flash(x, 0.4, z, 2.2, col, 0.16); ring(x, z, 0.2, 1.3, col, 0.25, 0.9); sparks(x, 0.3, z, '#e8f0ff', 6, 7, 0, 0, 0.15, 0.25); }
  // ---------------- slash trails ----------------
  const slashGeo = {}, slashPool = [], slashes = [];
  function slash(x, z, y, face, arc, range, col, edge, dir = 1, dur = 0.16, width = 0.32, big = false) { const k = arc.toFixed(2) + '|' + width; const g = slashGeo[k] || (slashGeo[k] = crescent(arc, width));
    let m = slashPool.pop(); if (!m) { m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: SLASH_VS, fragmentShader: SLASH_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uBoost: VFXU.uBoost, uHead: { value: 0 }, uLen: { value: 0.6 }, uAlpha: { value: 1 }, uDir: { value: 1 }, uCol: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() } } })); m.renderOrder = 13; m.frustumCulled = false; }
    m.geometry = g; const U = m.material.uniforms; U.uCol.value.set(col); U.uEdge.value.set(edge); U.uDir.value = dir; U.uLen.value = arc > 6 ? 0.55 : 0.75; U.uHead.value = 0; U.uAlpha.value = 1;
    m.position.set(x, y, z); m.rotation.set(0, face, 0); m.scale.setScalar(range); scene.add(m); slashes.push({ m, t: 0, dur, life: dur + 0.2, len: U.uLen.value, x, z, face, arc, range, dir, edge, big }); }
  function updSlashes(dt, follow) { for (let i = slashes.length - 1; i >= 0; i--) { const s = slashes[i]; s.t += dt; const U = s.m.material.uniforms;
      const k = Math.min(1, s.t / s.dur); const e = 1 - Math.pow(1 - k, 3); U.uHead.value = e * (1 + s.len * 0.4); U.uAlpha.value = s.t < s.dur ? 1 : Math.max(0, 1 - (s.t - s.dur) / (s.life - s.dur));
      if (follow) s.m.position.set(follow.x, s.m.position.y, follow.z);
      if (s.big && s.t < s.dur && budget > 0) { const u = e, a = s.face + (s.dir > 0 ? -s.arc / 2 + s.arc * u : s.arc / 2 - s.arc * u); const px = s.m.position.x + Math.sin(a) * s.range * 0.92, pz = s.m.position.z + Math.cos(a) * s.range * 0.92;
        emit({ x: px, y: s.m.position.y, z: pz, vx: Math.cos(a) * 2 * s.dir, vz: -Math.sin(a) * 2 * s.dir, vy: 0.5, life: 0.25, s0: 0.14, s1: 0.03, col: s.edge, cell: 1, st: 0.08, drag: 3 }); }
      if (s.t >= s.life) { scene.remove(s.m); slashPool.push(s.m); slashes.splice(i, 1); } } }
  // drifting embers / motes for atmosphere (1-2 per call, cheap)
  function embers(x, z, col = '#ffae5a') { const a = R() * TAU, d = 2 + R() * 9; emit({ x: x + Math.sin(a) * d, y: 0.2 + R() * 1.5, z: z + Math.cos(a) * d, vx: (R() - 0.5) * 0.6, vy: 0.35 + R() * 0.5, vz: (R() - 0.5) * 0.6, life: 2.2 + R() * 1.8, s0: 0.07 + R() * 0.06, s1: 0.02, col, a: 0.85, fade: 1 }); }
  function clear() { n = 0; for (const s of slashes) { scene.remove(s.m); slashPool.push(s.m); } slashes.length = 0; }
  const auraMat = new THREE.ShaderMaterial({ vertexShader: SLASH_VS, fragmentShader: AURA_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uEvo: { value: 0 }, uCol: { value: new THREE.Color('#9ae87a') } } });
  return { embers, emit, update, quad, quadRGB, flush, sparks, hit, flash, ring, explode, magicHit, pop, bolt, slash, updSlashes, clear, auraMat, count: () => n };
}
