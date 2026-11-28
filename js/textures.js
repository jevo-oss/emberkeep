import * as THREE from './three.module.min.js';
// Procedural, seamless, HD tiling textures (generated at load, mipmapped + anisotropic).
let seed = 777; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function cv(n) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; }
// draw f at (x,y) and its wrapped copies so the tile is seamless
const wrap = (n, x, y, r, f) => { for (const dx of [0, -n, n]) for (const dy of [0, -n, n]) { const X = x + dx, Y = y + dy; if (X + r < 0 || Y + r < 0 || X - r > n || Y - r > n) continue; f(X, Y); } };
function noiseLayer(g, n, cells, amp) { // seamless value noise blotches
  const v = []; for (let i = 0; i < cells * cells; i++) v.push(R());
  const img = g.getImageData(0, 0, n, n), d = img.data, s = n / cells;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / s, fy = y / s, xi = Math.floor(fx), yi = Math.floor(fy), tx = fx - xi, ty = fy - yi; const u = tx * tx * (3 - 2 * tx), w = ty * ty * (3 - 2 * ty);
    const a = v[(yi % cells) * cells + xi % cells], b = v[(yi % cells) * cells + (xi + 1) % cells], c = v[((yi + 1) % cells) * cells + xi % cells], e = v[((yi + 1) % cells) * cells + (xi + 1) % cells];
    const k = ((a + (b - a) * u) * (1 - w) + (c + (e - c) * u) * w - 0.5) * amp; const i = (y * n + x) * 4; d[i] += k; d[i + 1] += k; d[i + 2] += k; }
  g.putImageData(img, 0, 0); }
function tex(c, srgb = false, rep = true) { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
// neutral (mean ~0.5) detail maps: multiplied x2 over the macro colour map
export function grassDetail(n = 512) {
  const [c, g] = cv(n); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, n, n); noiseLayer(g, n, 8, 34); noiseLayer(g, n, 32, 22);
  for (let i = 0; i < 9000; i++) { const x = R() * n, y = R() * n, l = 3 + R() * 7, a = -0.5 + R() * 1.0, v = R() < 0.55 ? 92 + R() * 22 : 150 + R() * 30, gg = v + 6;
    wrap(n, x, y, 10, (X, Y) => { g.strokeStyle = `rgba(${v - 6},${gg},${v - 30},0.75)`; g.lineWidth = 1 + R() * 0.8; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.sin(a) * l, Y - Math.cos(a) * l); g.stroke(); }); }
  for (let i = 0; i < 140; i++) { const x = R() * n, y = R() * n; wrap(n, x, y, 3, (X, Y) => { g.fillStyle = R() < 0.5 ? 'rgba(170,150,90,0.7)' : 'rgba(70,80,40,0.7)'; g.fillRect(X, Y, 2, 2); }); }
  return tex(c);
}
export function stoneDetail(n = 512) { // gravel / packed dirt path
  const [c, g] = cv(n); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, n, n); noiseLayer(g, n, 6, 30); noiseLayer(g, n, 24, 26); noiseLayer(g, n, 96, 18);
  for (let i = 0; i < 1400; i++) { const x = R() * n, y = R() * n, r = 1.5 + R() * R() * 7, v = 120 + R() * 50;
    wrap(n, x, y, r + 2, (X, Y) => { g.fillStyle = 'rgba(40,40,40,0.45)'; g.beginPath(); g.ellipse(X + 0.8, Y + 1.2, r, r * 0.75, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v},${v - 4})`; g.beginPath(); g.ellipse(X, Y, r, r * 0.75, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(X - r * 0.25, Y - r * 0.25, r * 0.45, r * 0.3, 0, 0, 7); g.fill(); }); }
  for (let i = 0; i < 40; i++) { let x = R() * n, y = R() * n; g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 18; y += (R() - 0.5) * 18; g.lineTo(x, y); } g.stroke(); }
  return tex(c);
}
// dark grey stone blocks (castle / tower walls), sRGB colour map
export function stoneBricks(n = 512) {
  const [c, g] = cv(n); g.fillStyle = '#2e2d2c'; g.fillRect(0, 0, n, n); const rows = 6, bh = n / rows;
  for (let r = 0; r < rows; r++) { let x = -R() * 60; while (x < n) { const bw = 60 + R() * 70, v = 92 + R() * 46, w = Math.min(bw, n - x + (x < 0 ? 0 : 0));
      const draw = X => { const y = r * bh; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(X + 3, y + 3, bw - 6, bh - 6); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(X + 3, y + 3, bw - 6, 4); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(X + 3, y + bh - 9, bw - 6, 6); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(X + bw - 9, y + 3, 6, bh - 6); };
      draw(x); if (x + bw > n) draw(x - n); if (x < 0) draw(x + n); x += bw; } }
  noiseLayer(g, n, 32, 26); noiseLayer(g, n, 128, 16);
  return tex(c, true);
}
export function woodPlanks(n = 256) {
  const [c, g] = cv(n); g.fillStyle = '#5a3e24'; g.fillRect(0, 0, n, n); const pw = n / 4;
  for (let i = 0; i < 4; i++) { const v = 0.8 + R() * 0.35; g.fillStyle = `rgb(${110 * v | 0},${76 * v | 0},${44 * v | 0})`; g.fillRect(i * pw + 2, 0, pw - 4, n); for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(40,24,10,0.25)'; g.lineWidth = 1; const x = i * pw + 4 + R() * (pw - 8); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (R() - 0.5) * 6, n); g.stroke(); } }
  noiseLayer(g, n, 16, 18); return tex(c, true);
}
