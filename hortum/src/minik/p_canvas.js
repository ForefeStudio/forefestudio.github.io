// ---------- Tuval ve kamera ----------
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
let W = 0, HH = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; HH = innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(HH * DPR);
}
addEventListener('resize', resize); resize();
const TILT = 1;      // tam üstten görünüm
const cam = { x: 50, z: -50, s: 14 };
const sx = x => (x - cam.x) * cam.s + W / 2;
const sy = z => (z - cam.z) * cam.s + HH / 2;

// ---------- Zemin (her bölüm için bir kez çizilir) ----------
const PPU = 5, GN = 2 * H * PPU;
const ground = document.createElement('canvas'); ground.width = ground.height = GN;
const GCOL = Object.fromEntries(Object.entries(ZONE).map(([k, z]) => [k, z.col]));
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const GRGB = Object.fromEntries(Object.entries(GCOL).map(([k, v]) => [k, rgb(v)]));
function hash(i, j) { let n = (i * 374761393 + j * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function buildGround() {
  const g = ground.getContext('2d'), img = g.createImageData(GN, GN), zs = new Array(GN * GN);
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) zs[j * GN + i] = zoneAt(-H + (i + 0.5) / PPU, -H + (j + 0.5) / PPU);
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
    const k = j * GN + i, zn = zs[k], c = GRGB[zn] || GRGB.grass;
    const wx = -H + (i + 0.5) / PPU, wz = -H + (j + 0.5) / PPU;
    let m = 1 + (hash(i, j) - 0.5) * 0.05;
    if (zn === 'wheat') m *= Math.sin(wz * 1.7 + Math.sin(wx * 0.15) * 2) > 0.55 ? 0.93 : 1;
    else if (zn === 'dirt') m *= Math.sin(wz * 1.4) > 0.3 ? 0.9 : 1.02;
    else if (ZONE[zn].water) m *= 1 + 0.07 * Math.sin(wx * 0.8 + Math.sin(wz * 0.6) * 2.5);
    const edge = (i > 0 && zs[k - 1] !== zn) || (j > 0 && zs[k - GN] !== zn) || (i < GN - 1 && zs[k + 1] !== zn) || (j < GN - 1 && zs[k + GN] !== zn);
    if (edge) m *= 0.84;
    img.data[k * 4] = Math.min(255, c[0] * m); img.data[k * 4 + 1] = Math.min(255, c[1] * m); img.data[k * 4 + 2] = Math.min(255, c[2] * m); img.data[k * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // yol çizgileri
  g.fillStyle = 'rgba(255,255,255,.9)';
  LV.lines((x, z, rot) => {
    g.save(); g.translate((x + H) * PPU, (z + H) * PPU); g.rotate(-rot);
    g.beginPath(); g.roundRect ? g.roundRect(-1.1 * PPU, -0.2 * PPU, 2.2 * PPU, 0.4 * PPU, 1) : g.rect(-1.1 * PPU, -0.2 * PPU, 2.2 * PPU, 0.4 * PPU); g.fill();
    g.restore();
  });
}
