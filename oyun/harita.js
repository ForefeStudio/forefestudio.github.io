// Harita üretici: tasarım tuvalindeki bölüm haritalarıyla aynı kurallar.
// Her tohum (seed) farklı, dev, tepeli, rampalı mağaralı adalar üretir.
(function () {
function build(seed, LV) {
const W = 2400, H = 720;
let s = (seed * 9301 + 49297) >>> 0;
const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const f = (n) => Math.round(n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const rows = [
{ base: 500, hill: 70, dmin: 110, dmax: 150, wmin: 520, wmax: 760, gmin: 120, gmax: 220, start: 20 + r() * 40 },
{ base: 185, hill: 45, dmin: 135, dmax: 160, wmin: 420, wmax: 640, gmin: 160, gmax: 320, start: 420 + r() * 150 }
];
const isl = [];
rows.forEach((R, ri) => {
let x = R.start;
while (x < W - 250) {
const w = R.wmin + r() * (R.wmax - R.wmin); const x1 = Math.min(x + w, W - 20);
if (x1 - x < 300) break;
const bumps = []; const nb = 2 + Math.floor(r() * 3);
for (let b = 0; b < nb; b++) bumps.push({ c: x + (x1 - x) * (0.1 + r() * 0.8), h: R.hill * (0.35 + r() * 0.65) * (r() < 0.25 ? -0.5 : 1), w: 60 + r() * 90 });
isl.push({ x0: x, x1: x1, top: R.base + (r() - 0.5) * 20, depth: R.dmin + r() * (R.dmax - R.dmin), row: ri, bumps: bumps });
x = x1 + R.gmin + r() * (R.gmax - R.gmin);
}
});
const surf = (I, xx) => { let y = I.top; I.bumps.forEach((b) => { y -= b.h * Math.exp(-Math.pow((xx - b.c) / b.w, 2)); }); const e = Math.min(xx - I.x0, I.x1 - xx); if (e < 30) y += (30 - e) * 0.6; return y; };
const ub = (I, xx) => { const t = (I.x1 - xx) / (I.x1 - I.x0); return I.top + Math.max(14, I.depth * (1 - Math.pow(Math.abs(2 * t - 1), 2.2))); };
const slope = (fn, xx) => Math.atan2(fn(xx + 15) - fn(xx - 15), 30) * 180 / Math.PI;
const trees = [];
isl.forEach((I, k) => {
I.bite = r() < 0.4 ? { s: r() < 0.5 ? 'l' : 'r', w: 24 + r() * 16, d: 18 + r() * 12 } : null;
I.sx = I.bite && I.bite.s === 'l' ? I.x0 + I.bite.w : I.x0; I.ex = I.bite && I.bite.s === 'r' ? I.x1 - I.bite.w : I.x1;
I.holes = [];
const nh = 1 + (r() < 0.45 ? 1 : 0);
for (let h = 0; h < nh; h++) {
for (let tries = 0; tries < 50; tries++) {
const rw = 70 + r() * 45, rh = 40 + r() * 6, hx = I.x0 + (I.x1 - I.x0) * (0.18 + r() * 0.64), side = r() < 0.5 ? -1 : 1;
let ms = -1e9, mu = 1e9;
for (let xx = hx - rw; xx <= hx + rw; xx += 8) ms = Math.max(ms, surf(I, xx));
for (let xx = hx - rw * 0.7; xx <= hx + rw * 0.7; xx += 8) mu = Math.min(mu, ub(I, xx));
const cy = ms + 30 + rh;
if (cy + 0.85 * rh > mu - 20) continue;
const fy = (xx) => cy + 0.85 * rh * Math.sqrt(Math.max(0, 1 - Math.pow((xx - hx) / rw, 2)));
const bx = hx + side * rw * 0.75, B = [bx, fy(bx)];
const u = side < 0 ? [0.87, 0.5] : [-0.87, 0.5], nv = side < 0 ? [0.5, -0.87] : [-0.5, -0.87];
let A = null; for (let t = 0; t < 500; t += 2) { const P = [B[0] - u[0] * t, B[1] - u[1] * t]; if (P[1] <= surf(I, P[0])) { A = P; break; } }
const D = [B[0] + nv[0] * 74, B[1] + nv[1] * 74];
let C = null; for (let t = 0; t < 500; t += 2) { const P = [D[0] - u[0] * t, D[1] - u[1] * t]; if (P[1] <= surf(I, P[0])) { C = P; break; } }
if (!A || !C) continue;
const lo = Math.min(A[0], C[0]), hi = Math.max(A[0], C[0]);
if (lo < I.sx + 25 || hi > I.ex - 25) continue;
if (I.holes.some((o) => !(hi + 40 < Math.min(o.lo, o.hx - o.rw) || Math.min(lo, hx - rw) - 40 > Math.max(o.hi, o.hx + o.rw)))) continue;
const ang = (xx, up) => { const c = Math.max(-1, Math.min(1, (xx - hx) / rw)); const q = Math.acos(c); return up ? -q : q; };
const tB = ang(B[0], false), tE = ang(D[0], true);
const t0 = side < 0 ? tB : tE, t1 = side < 0 ? tE : tB - 2 * Math.PI;
const pts = [];
for (let k = 0; k <= 30; k++) { const th = t0 + (t1 - t0) * k / 30; const sn = Math.sin(th); pts.push([hx + rw * Math.cos(th), cy + rh * sn * (sn > 0 ? 0.85 : 1)]); }
const loP = side < 0 ? A : C, hiP = side < 0 ? C : A;
I.holes.push({ hx: hx, cy: cy, rw: rw, rh: rh, fy: fy, lo: lo, hi: hi, A: A, B: B, contour: [loP].concat(pts, [hiP]), floorPts: pts.filter((q) => q[1] > cy + 2) });
break;
}
}
I.holes.sort((m, o) => m.lo - o.lo);
const inGap = (xx, pad) => I.holes.some((o) => xx > o.lo - pad && xx < o.hi + pad);
const p = [];
if (I.bite && I.bite.s === 'l') p.push([I.x0, I.top + I.bite.d], [I.x0 + I.bite.w * 0.45, I.top + I.bite.d * 0.4]);
let hi2 = 0;
for (let xx = I.sx; xx < I.ex; xx += 10) {
const o = I.holes[hi2];
if (o && xx >= o.lo) { o.contour.forEach((q) => p.push(q)); xx = o.hi; hi2++; continue; }
p.push([xx, surf(I, xx)]);
}
p.push([I.ex, surf(I, I.ex)]);
if (I.bite && I.bite.s === 'r') p.push([I.x1 - I.bite.w * 0.45, I.top + I.bite.d * 0.4], [I.x1, I.top + I.bite.d]);
const w = I.x1 - I.x0, n = Math.max(8, Math.round(w / 24));
for (let i = 0; i <= n; i++) { const t = i / n; const mid = t > 0.28 && t < 0.72; const nz = mid ? 0 : 1; const env = I.depth * (1 - Math.pow(Math.abs(2 * t - 1), 2.2)); const yy = (i > 0 && i < n) ? I.top + Math.max(14, env * (mid || i % 2 === 0 ? 1 : 0.7)) : I.top + 14; p.push([I.x1 - t * w + (r() - 0.5) * 8 * nz, yy + (r() - 0.5) * 8 * nz]); }
const pd = (arr) => 'M' + arr.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L');
I.d = pd(p) + ' Z';
I.holerim = I.holes.map((o) => pd(o.contour)).join(' ') || 'M0 0';
I.holefloor = I.holes.map((o) => pd([o.A, o.B]) + ' ' + pd(o.floorPts)).join(' ') || 'M0 0';
I.cid = 'c' + k; I.clip = 'url(#c' + k + ')';
I.inGap = inGap;
const tl = (dy) => { let d = '', pen = false; for (let xx = I.sx; xx <= I.ex; xx += 10) { if (inGap(xx, 2)) { pen = false; continue; } d += (pen ? ' L' : ' M') + f(xx) + ' ' + f(surf(I, xx) + dy); pen = true; } return d || 'M0 0'; };
I.topd = tl(0); I.topd2 = tl(-4); I.topd3 = tl(-6);
let minS = 1e9; for (let xx = I.x0; xx < I.x1; xx += 10) minS = Math.min(minS, surf(I, xx));
if (LV === 'volkan') {
let fa = '', cr = '';
for (let xx = I.x0 + 10; xx < I.x1 - 30; xx += 46) { const y0 = surf(I, xx + 11); fa += 'M' + f(xx) + ' ' + f(y0 + 4) + ' L' + f(xx + 24) + ' ' + f(y0 + 4) + ' L' + f(xx + 14) + ' ' + f(y0 + 40 + r() * 30) + ' Z '; }
const nc = Math.max(2, Math.floor(w / 90));
for (let c = 0; c < nc; c++) { let cx = I.x0 + 30 + r() * (w - 60), cy = surf(I, cx) + 6; cr += 'M' + f(cx) + ' ' + f(cy); for (let j = 0; j < 5; j++) { cx += (r() - 0.5) * 18; cy += I.depth / 5; cr += ' L' + f(cx) + ' ' + f(cy); } cr += ' '; }
I.facetd = fa || 'M0 0'; I.crackd = cr;
} else {
let b1 = '', b2 = '', dots = '', roots = '', tufts = '';
let yy = minS + 10, j = 0;
while (yy < I.top + I.depth + 10) { const h = 9 + r() * 9; const seg = 'M' + f(I.x0 - 5) + ' ' + f(yy) + ' L' + f(I.x1 + 5) + ' ' + f(yy + (r() - 0.5) * 10) + ' L' + f(I.x1 + 5) + ' ' + f(yy + h) + ' L' + f(I.x0 - 5) + ' ' + f(yy + h) + ' Z '; if (j % 3 === 0) b1 += seg; else if (j % 3 === 1) b2 += seg; yy += h; j++; }
for (let xx = I.x0 + 20; xx < I.x1 - 15; xx += 34) { const ex = xx + (r() - 0.5) * 14, ey = surf(I, ex) + 20 + r() * (ub(I, ex) - surf(I, ex) - 30) * 0.8; dots += 'M' + f(ex - 7) + ' ' + f(ey) + ' a7 3 0 1 0 14 0 a7 3 0 1 0 -14 0 Z '; }
for (let xx = I.x0 + 30; xx < I.x1 - 25; xx += 46) { const ry = ub(I, xx) - 4; roots += 'M' + f(xx) + ' ' + f(ry) + ' q' + f((r() - 0.5) * 14) + ' 12 ' + f((r() - 0.5) * 10) + ' ' + f(16 + r() * 18) + ' '; }
for (let xx = I.sx + 5; xx < I.ex - 4; xx += 9) { const gx = xx + (r() - 0.5) * 4, gy = surf(I, gx); if (inGap(gx, 6)) continue; tufts += 'M' + f(gx - 3) + ' ' + f(gy - 4) + ' L' + f(gx) + ' ' + f(gy - 10 - r() * 4) + ' L' + f(gx + 3) + ' ' + f(gy - 4) + ' Z '; }
I.band1 = b1 || 'M0 0'; I.band2 = b2 || 'M0 0'; I.dotd = dots || 'M0 0'; I.rootd = roots || 'M0 0'; I.tuftd = tufts || 'M0 0';
I.shade = 'M' + f(I.x0) + ' ' + f(I.top + I.depth + 20) + ' L' + f(I.x1) + ' ' + f(I.top + I.depth + 20) + ' L' + f(I.x1) + ' ' + f(I.top + I.depth * 0.5) + ' L' + f(I.x0) + ' ' + f(I.top + I.depth * 0.7) + ' Z';
}
});
const tops = [], holes = [], hangs = [];
isl.forEach((I) => {
for (let xx = I.sx + 70; xx < I.ex - 70; xx += 170) { const tx = xx + (r() - 0.5) * 40; if (!I.inGap(tx, 55)) tops.push({ k: 'top', x: tx, I: I }); }
I.holes.forEach((h) => holes.push({ k: 'hole', x: h.hx - (h.A[0] < h.hx ? -1 : 1) * h.rw * 0.15, h: h }));
if (I.row === 1) hangs.push({ k: 'hang', x: I.x0 + (I.x1 - I.x0) * (0.4 + r() * 0.2), I: I });
});
shuffle(tops); shuffle(holes); shuffle(hangs);
const pick = [];
const t0 = tops.pop(); if (t0) pick.push(t0);

holes.slice(0, 2).forEach((q) => pick.push(q));
while (pick.length < 10 && tops.length) { const q = tops.pop(); if (q.I.row === 0 && pick.some((o) => o.k === 'hang' && Math.abs(o.x - q.x) < 130)) continue; pick.push(q); }
const used = pick.filter((q) => q.k === 'top').map((q) => q.x);
if (LV !== 'volkan') isl.forEach((I) => { const nt = Math.floor((I.ex - I.sx) / 170); for (let t = 0; t < nt; t++) { const tx = I.sx + 30 + r() * (I.ex - I.sx - 60); if (!I.inGap(tx, 30) && used.every((u) => Math.abs(u - tx) > 70) && Math.abs(slope((xx) => surf(I, xx), tx)) < 25) { const sc = 0.8 + r() * 0.7; trees.push({ tr: 'translate(' + f(tx) + ' ' + f(surf(I, tx) - 2) + ') scale(' + sc.toFixed(2) + ')' }); } } });
const spots = pick.map((q) => { const fn = q.k === 'hole' ? q.h.fy : (xx) => surf(q.I, xx); return { x: q.x, y: fn(q.x) }; });
const treeList = trees.map((t) => { const m = t.tr.match(/translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/); return { x: +m[1], y: +m[2], s: +m[3] }; });
return { isl: isl, spots: spots, trees: treeList };
}
window.haritaUret = function (seed, LV) {
let sd = seed;
for (let k = 0; k < 30; k++) { const m = build(sd, LV); if (m.spots.length >= 10) return m; sd = (sd + 7919) % 1000000; }
return build(seed, LV);
};
})();
