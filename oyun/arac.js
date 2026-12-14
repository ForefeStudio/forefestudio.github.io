// Uzay gezgini tasarımları: oyun, mağaza ve galeri bu dosyayı kullanır.
// Koordinatlar: aracın yere değdiği nokta (0,0), sağa bakar; tekerlek merkezleri ±23,-15.
(function () {
'use strict';
const INK = '#1B1630';
const COLS = ['#FFC531', '#4FC3F7', '#FF6FA8', '#7CE07A', '#B48CF2', '#FF8A3D', '#5EEAD4', '#F87171', '#A3E635', '#E5E7EB'];
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (h, t, f) => { const a = hexRGB(h), b = hexRGB(t); return 'rgb(' + a.map((c, i) => Math.round(c + (b[i] - c) * f)).join(',') + ')'; };
const rr = (p, x, y, w, h, r) => { p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); };
const path = (f) => { const p = new Path2D(); f(p); return p; };

// gövdeler: tekerlek merkezleri ±23,-15 (oyunla aynı); tx,ty = taret yeri; top = gövdenin üstü
const HULL = {
  mekik: { tx: -22, ty: -44, p: path((p) => { p.moveTo(-46, -26); p.lineTo(-46, -40); p.lineTo(-30, -45); p.lineTo(18, -45); p.quadraticCurveTo(42, -43, 54, -32); p.quadraticCurveTo(42, -25, 30, -24); p.lineTo(-42, -24); p.closePath(); }) },
  kapsul: { tx: -18, ty: -47, p: path((p) => rr(p, -45, -47, 92, 23, 11.5)) },
  disk: { tx: -24, ty: -40, p: path((p) => { p.ellipse(0, -33, 52, 10, 0, 0, 7); }) },
  kama: { tx: -26, ty: -48, p: path((p) => { p.moveTo(-46, -24); p.lineTo(-46, -48); p.lineTo(-28, -50); p.lineTo(52, -28); p.lineTo(48, -24); p.closePath(); }) },
  bocek: { tx: -22, ty: -52, p: path((p) => { p.moveTo(-44, -26); p.quadraticCurveTo(-40, -60, 4, -60); p.quadraticCurveTo(46, -58, 49, -28); p.lineTo(46, -24); p.lineTo(-42, -24); p.closePath(); }) },
  kutu: { tx: -24, ty: -50, p: path((p) => { p.moveTo(-45, -24); p.lineTo(-45, -46); p.lineTo(-35, -51); p.lineTo(28, -51); p.lineTo(47, -40); p.lineTo(47, -24); p.closePath(); }) },
  jet: { tx: -24, ty: -42, p: path((p) => { p.moveTo(-47, -30); p.lineTo(-40, -42); p.lineTo(8, -42); p.quadraticCurveTo(38, -42, 56, -30); p.lineTo(44, -24); p.lineTo(-42, -24); p.closePath(); }) },
  kristal: { tx: -26, ty: -48, p: path((p) => { p.moveTo(-44, -24); p.lineTo(-49, -37); p.lineTo(-31, -52); p.lineTo(-2, -46); p.lineTo(22, -58); p.lineTo(50, -32); p.lineTo(44, -24); p.closePath(); }) },
  levha: { tx: -22, ty: -38, p: path((p) => { p.moveTo(-46, -24); p.lineTo(-46, -38); p.lineTo(44, -38); p.lineTo(52, -30); p.lineTo(46, -24); p.closePath(); }) },
  kubbe: { tx: -28, ty: -42, p: path((p) => { p.moveTo(-44, -24); p.ellipse(1, -24, 45, 34, 0, Math.PI, 0); p.closePath(); }) },
  ok: { tx: -24, ty: -40, p: path((p) => { p.moveTo(-47, -24); p.lineTo(-41, -40); p.lineTo(34, -40); p.lineTo(58, -30); p.lineTo(36, -24); p.closePath(); }) },
  damla: { tx: -22, ty: -46, p: path((p) => { p.moveTo(-44, -26); p.quadraticCurveTo(-47, -45, -20, -47); p.lineTo(10, -47); p.quadraticCurveTo(52, -45, 51, -31); p.quadraticCurveTo(49, -24, 40, -24); p.lineTo(-40, -24); p.closePath(); }) },
  zirh: { tx: -26, ty: -48, p: path((p) => { p.moveTo(-46, -24); p.lineTo(-46, -40); p.lineTo(-38, -40); p.lineTo(-38, -48); p.lineTo(12, -48); p.lineTo(20, -40); p.lineTo(40, -40); p.lineTo(48, -32); p.lineTo(48, -24); p.closePath(); }) },
  iskelet: { tx: -24, ty: -36, p: path((p) => { rr(p, -46, -36, 30, 12, 5); rr(p, -4, -50, 40, 26, 12); }) }
};

// kokpitler
function cockpit(c, k, hullKey, col) {
  c.lineWidth = 2.2; c.strokeStyle = INK;
  const glass = '#BFE6FF', shine = 'rgba(255,255,255,0.85)';
  const T = HULL[hullKey];
  if (k === 'kubbe' || k === 'balon') {
    const big = k === 'balon', x = hullKey === 'disk' ? 2 : hullKey === 'iskelet' ? 16 : 12, y = hullKey === 'disk' ? -40 : hullKey === 'kubbe' ? -54 : hullKey === 'iskelet' ? -48 : topAt(hullKey), r = big ? 20 : 14;
    const d = path((p) => { p.moveTo(x - r, y); p.arc(x, y, r, Math.PI, 0); p.closePath(); });
    c.fillStyle = glass; c.fill(d); c.stroke(d);
    c.fillStyle = shine; c.beginPath(); c.arc(x, y, r * 0.72, Math.PI * 1.15, Math.PI * 1.45); c.lineTo(x, y); c.fill();
  } else if (k === 'vizor') {
    const y = topAt(hullKey);
    const d = path((p) => { p.moveTo(6, y + 3); p.lineTo(34, y + 3); p.lineTo(44, y + 11); p.lineTo(8, y + 11); p.closePath(); });
    c.fillStyle = '#1E2A55'; c.fill(d); c.stroke(d);
    c.fillStyle = '#7FE8FF'; c.fillRect(12, y + 5.5, 20, 2.2);
  } else if (k === 'on') {
    const y = topAt(hullKey);
    const d = path((p) => { p.moveTo(14, y + 1); p.quadraticCurveTo(30, y - 14, 46, y + 8); p.lineTo(14, y + 8); p.closePath(); });
    c.fillStyle = glass; c.fill(d); c.stroke(d);
    c.fillStyle = shine; c.beginPath(); c.moveTo(20, y + 1); c.quadraticCurveTo(26, y - 7, 33, y - 6); c.lineTo(30, y - 2); c.quadraticCurveTo(25, y - 2, 22, y + 3); c.fill();
  } else if (k === 'pencere') {
    const y = topAt(hullKey) + 10;
    [4, 18, 32].forEach((x) => { c.fillStyle = glass; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke(); c.fillStyle = shine; c.beginPath(); c.arc(x - 1.5, y - 1.5, 1.6, 0, 7); c.fill(); });
  }
}
function topAt(h) { return { mekik: -45, kapsul: -47, disk: -40, kama: -42, bocek: -56, kutu: -51, jet: -42, kristal: -50, levha: -38, kubbe: -50, ok: -40, damla: -47, zirh: -48, iskelet: -50 }[h]; }

// kanatlar (gövdenin arkasında çizilir)
function fins(c, k, col, hullKey) {
  if (!k) return;
  const dark = mix(col, '#000', 0.25), top = topAt(hullKey);
  c.lineWidth = 2.2; c.strokeStyle = INK; c.lineJoin = 'round';
  const shape = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.stroke(); };
  if (k === 'kuyruk') shape([[-44, top + 4], [-52, top - 16], [-40, top - 16], [-28, top + 4]], col);
  if (k === 'cift') { shape([[-46, top + 4], [-58, top - 12], [-48, top - 12], [-34, top + 4]], dark); shape([[-40, top + 4], [-50, top - 18], [-40, top - 18], [-26, top + 4]], col); }
  if (k === 'kanat') shape([[-10, -34], [-40, -14], [-28, -14], [12, -32]], dark);
  if (k === 'ust') shape([[-14, top + 2], [-4, top - 14], [2, top - 14], [12, top + 2]], col);
  if (k === 'yay') { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(-36, top + 2, 14, Math.PI * 1.1, Math.PI * 1.75); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); }
}

// motorlar + alev
function engine(c, k, col, t, hullKey, noFlame) {
  if (!k) return;
  const fl = (len, y, w) => {
    if (noFlame) return;
    const L = len * (0.8 + 0.25 * Math.sin(t * 22 + y));
    c.fillStyle = '#FF8A3D'; c.beginPath(); c.moveTo(-50, y - w); c.lineTo(-50 - L, y); c.lineTo(-50, y + w); c.fill();
    c.fillStyle = '#FFE9A8'; c.beginPath(); c.moveTo(-50, y - w * 0.5); c.lineTo(-50 - L * 0.55, y); c.lineTo(-50, y + w * 0.5); c.fill();
  };
  c.lineWidth = 2.2; c.strokeStyle = INK;
  if (k === 'tek') { fl(18, -33, 4.5); c.fillStyle = '#5A5470'; c.fillRect(-52, -38, 8, 10); c.strokeRect(-52, -38, 8, 10); }
  if (k === 'uzun') { fl(32, -33, 5); c.fillStyle = '#5A5470'; c.fillRect(-52, -39, 8, 12); c.strokeRect(-52, -39, 8, 12); }
  if (k === 'ikiz') { [-38, -29].forEach((y) => { fl(14, y, 3.4); c.fillStyle = '#5A5470'; c.fillRect(-52, y - 4, 8, 8); c.strokeRect(-52, y - 4, 8, 8); }); }
  if (k === 'halka') {
    c.save(); c.shadowColor = col; c.shadowBlur = 10; c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.ellipse(-50, -34, 4, 9, 0, 0, 7); c.stroke(); c.restore();
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.ellipse(-50, -34, 6, 11, 0, 0, 7); c.stroke();
    if (noFlame) return; c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 18); c.fillStyle = col; c.beginPath(); c.ellipse(-56, -34, 7, 5, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  }
  if (k === 'yan') { c.fillStyle = '#5A5470'; c.beginPath(); c.ellipse(-6, -24, 16, 5, 0, 0, 7); c.fill(); c.stroke(); if (noFlame) return; const L = 12 * (0.8 + 0.25 * Math.sin(t * 25)); c.fillStyle = '#FF8A3D'; c.beginPath(); c.moveTo(-22, -27); c.lineTo(-22 - L, -24); c.lineTo(-22, -21); c.fill(); }
}

// tekerlekler
function wheel(c, k, col, x, y, R, spin) {
  c.save(); c.translate(x, y); c.rotate(spin);
  c.fillStyle = INK;
  if (k !== 'kapali' && k !== 'neon') for (let i = 0; i < 10; i++) { c.save(); c.rotate(i * Math.PI / 5); c.fillRect(-2.2, -R - 1.2, 4.4, 3.5); c.restore(); }
  c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
  if (k === 'neon') { c.save(); c.shadowColor = col; c.shadowBlur = 8; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, R - 3.5, 0, 7); c.stroke(); c.restore(); c.fillStyle = '#3A3450'; c.beginPath(); c.arc(0, 0, R - 6, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
  else if (k === 'jant') { c.fillStyle = '#D5DAE3'; c.beginPath(); c.arc(0, 0, R - 4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(0, 0); c.lineTo(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4)); } c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
  else if (k === 'kapali') { c.fillStyle = mix(col, '#fff', 0.35); c.beginPath(); c.arc(0, 0, R - 3, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R - 7, 0, 7); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 2.5, 0, 7); c.fill(); }
  else { c.fillStyle = '#3A3450'; c.beginPath(); c.arc(0, 0, R - 4, 0, 7); c.fill(); c.fillStyle = '#D5DAE3'; c.beginPath(); c.arc(0, 0, 7.5, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); c.lineTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5); } c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
  c.restore();
}

// süsler
function extra(c, k, col, t, hullKey) {
  if (!k) return;
  const top = topAt(hullKey);
  c.lineWidth = 2; c.strokeStyle = INK;
  if (k === 'anten') { c.beginPath(); c.moveTo(-36, top + 2); c.lineTo(-40, top - 18); c.stroke(); c.fillStyle = Math.sin(t * 6) > 0 ? '#FF6FA8' : '#FFFFFF'; c.beginPath(); c.arc(-40, top - 19, 3, 0, 7); c.fill(); c.stroke(); }
  if (k === 'ikianten') { [[-38, -44], [-32, -36]].forEach(([x, x2], i) => { c.beginPath(); c.moveTo(x + 4, top + 2); c.lineTo(x2 - 8, top - 16 + i * 4); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(x2 - 8, top - 17 + i * 4, 2.6, 0, 7); c.fill(); c.stroke(); }); }
  if (k === 'canak') { c.fillStyle = '#D5DAE3'; c.beginPath(); c.moveTo(-40, top - 2); c.lineTo(-36, top + 2); c.stroke(); c.beginPath(); c.ellipse(-42, top - 8, 9, 4, -0.5, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-42, top - 8); c.lineTo(-48, top - 14); c.stroke(); }
  if (k === 'isik') { c.fillStyle = INK; c.fillRect(-6, top - 5, 22, 5); [0, 8].forEach((x, i) => { c.fillStyle = (Math.sin(t * 8) > 0) === !!i ? '#FF4D4D' : '#4FC3F7'; c.fillRect(-4 + x * 1.1, top - 4, 7, 3); }); }
  if (k === 'panel') { c.fillStyle = '#2E4A9A'; c.beginPath(); c.moveTo(-42, top - 4); c.lineTo(-14, top - 10); c.lineTo(-12, top - 4); c.lineTo(-40, top + 2); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(160,200,255,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-33, top - 6); c.lineTo(-31, top); c.moveTo(-24, top - 8); c.lineTo(-22, top - 2); c.stroke(); }
  if (k === 'boynuz') { c.fillStyle = '#D5DAE3'; [[30, 1], [40, 0.6]].forEach(([x]) => { c.beginPath(); c.moveTo(x, -26); c.lineTo(x + 14, -20); c.lineTo(x + 2, -21); c.closePath(); c.fill(); c.stroke(); }); }
  if (k === 'roketler') { c.fillStyle = '#5A5470'; c.beginPath(); rr(c, -2, top - 9, 22, 9, 3); c.fill(); c.stroke(); [2, 9].forEach((x) => { c.fillStyle = '#E5484D'; c.beginPath(); c.arc(x + 9, top - 4.5, 2.4, 0, 7); c.fill(); }); }
  if (k === 'iskelet') { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, -30); c.lineTo(-2, -40); c.moveTo(-18, -26); c.lineTo(36, -26); c.moveTo(-10, -26); c.lineTo(-2, -36); c.stroke(); }
}

function drawBody(c, d, col, t, noFlame) {   // tekerleksiz gövde (taret namlusu hariç)
  const H = HULL[d.hull], dark = mix(col, '#000', 0.3);
  engine(c, d.engine, col, t, d.hull, noFlame);
  fins(c, d.fin, col, d.hull);
  c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-23, -15); c.lineTo(-17, -28); c.moveTo(23, -15); c.lineTo(17, -28); c.stroke();
  if (d.hull === 'iskelet') extra(c, 'iskelet', col, t, d.hull);
  c.fillStyle = col; c.fill(H.p);
  c.save(); c.clip(H.p);
  c.fillStyle = dark; c.fillRect(-60, -31, 130, 10);
  c.fillStyle = 'rgba(255,255,255,0.32)'; c.fillRect(-60, topAt(d.hull) - 2, 130, 5);
  if (d.stripe) { c.fillStyle = d.stripe; c.fillRect(-60, -37, 130, 3); }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(H.p);
  cockpit(c, d.cockpit, d.hull, col);
  extra(c, d.extra, col, t, d.hull);
  c.fillStyle = '#9CF6FF'; c.beginPath(); c.arc(d.hull === 'disk' ? 48 : 44, -30, 2.4, 0, 7); c.fill();
}
function drawTurret(c, d, col, aim) {   // taret; aim gövdeye göre açı
  const H = HULL[d.hull], tx = H.tx, ty = H.ty;
  c.fillStyle = INK; c.beginPath(); c.arc(tx, ty, 7.5, 0, 7); c.fill();
  c.save(); c.translate(tx, ty); c.rotate(aim);
  c.beginPath(); rr(c, -1, -4, 30, 8, 2.5); c.fill(); c.fillStyle = '#C9CFDB'; c.beginPath(); rr(c, 1, -2, 22, 4, 1.5); c.fill(); c.restore();
  c.fillStyle = col; c.beginPath(); c.arc(tx, ty, 5, 0, 7); c.fill();
}
function drawFair(c, d, col) {   // tekerlek çamurluğu (tekerleğin üstüne çizilir)
  if (!d.fairing) return;
  const R = d.wr || 15;
  [-23, 23].forEach((x) => { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.arc(x, -15, R + 4, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(x + R * 0.9, -15 - R * 0.35); c.arc(x, -15, R + 0.5, Math.PI * 1.9, Math.PI * 1.1, true); c.closePath(); c.fill(); c.stroke(); });
}
function drawRover(c, d, col, t, aim) {   // galeri ve mağaza için tam araç
  drawBody(c, d, col, t, false);
  drawTurret(c, d, col, aim === undefined ? -0.35 + Math.sin(t * 1.2) * 0.08 : aim);
  const R = d.wr || 15;
  wheel(c, d.wheel, col, -23, -15, R, 0); wheel(c, d.wheel, col, 23, -15, R, 0);
  drawFair(c, d, col);
}
const D = [
  ['ŞAHİN', 'Jet gövde, ön kokpit', { hull: 'jet', cockpit: 'on', fin: 'kuyruk', engine: 'tek', wheel: 'klasik', extra: 'anten' }],
  ['KUZGUN', 'Kama gövde, vizör', { hull: 'kama', cockpit: 'vizor', fin: 'cift', engine: 'ikiz', wheel: 'neon' }],
  ['YÖRÜNGE', 'Uçan daire', { hull: 'disk', cockpit: 'balon', engine: 'halka', wheel: 'kapali', extra: 'isik' }],
  ['NEBULA', 'Kapsül, lombozlar', { hull: 'kapsul', cockpit: 'pencere', fin: 'ust', engine: 'tek', wheel: 'jant', extra: 'canak' }],
  ['METEOR', 'Ok gövde, kanatlı', { hull: 'ok', cockpit: 'on', fin: 'kanat', engine: 'ikiz', wheel: 'neon' }],
  ['KAPLUMBAĞA', 'Kubbe kabuk, güneş paneli', { hull: 'kubbe', cockpit: 'pencere', engine: 'yan', wheel: 'klasik', extra: 'panel' }],
  ['KRİSTAL', 'Köşeli kristal gövde', { hull: 'kristal', cockpit: 'vizor', engine: 'halka', wheel: 'neon', extra: 'boynuz' }],
  ['BÖCEK', 'Kabuklu gövde, çift anten', { hull: 'bocek', cockpit: 'kubbe', engine: 'tek', wheel: 'klasik', extra: 'ikianten', fairing: true }],
  ['KALKAN', 'Zırhlı kutu, roket kapsülü', { hull: 'kutu', cockpit: 'vizor', fin: 'kuyruk', engine: 'ikiz', wheel: 'kapali', extra: 'roketler' }],
  ['MEKİK', 'Uzay mekiği', { hull: 'mekik', cockpit: 'on', fin: 'kuyruk', engine: 'ikiz', wheel: 'jant', stripe: '#1B1630' }],
  ['GEZEGEN', 'Daire, cam kubbe', { hull: 'disk', cockpit: 'kubbe', engine: 'yan', wheel: 'neon', extra: 'anten' }],
  ['YILDIZ TOZU', 'Alçak levha, büyük kanat', { hull: 'levha', cockpit: 'balon', fin: 'kanat', engine: 'tek', wheel: 'neon', extra: 'isik' }],
  ['KUYRUKLU', 'Uzun alevli ok', { hull: 'ok', cockpit: 'vizor', fin: 'ust', engine: 'uzun', wheel: 'klasik' }],
  ['DAMLA', 'Su damlası gövde', { hull: 'damla', cockpit: 'kubbe', fin: 'yay', engine: 'halka', wheel: 'kapali', fairing: true }],
  ['TİTAN', 'Basamaklı zırh', { hull: 'zirh', cockpit: 'vizor', engine: 'ikiz', wheel: 'klasik', extra: 'roketler', stripe: '#FFE9A8' }],
  ['İSKELET', 'Açık çatı, kokpit kapsülü', { hull: 'iskelet', cockpit: 'balon', engine: 'tek', wheel: 'jant', extra: 'anten' }],
  ['SONDA', 'Kapsül, uydu çanağı', { hull: 'kapsul', cockpit: 'kubbe', fin: 'kuyruk', engine: 'halka', wheel: 'neon', extra: 'canak' }],
  ['ATMACA', 'Jet, çift kuyruk', { hull: 'jet', cockpit: 'vizor', fin: 'cift', engine: 'uzun', wheel: 'jant', fairing: true }],
  ['KARINCA', 'Kabuk, yan motor', { hull: 'bocek', cockpit: 'pencere', engine: 'yan', wheel: 'neon', extra: 'boynuz' }],
  ['PULSAR', 'Kristal, halka motor', { hull: 'kristal', cockpit: 'balon', fin: 'ust', engine: 'halka', wheel: 'kapali' }],
  ['KUTUP', 'Kutu gövde, ışık barı', { hull: 'kutu', cockpit: 'pencere', engine: 'tek', wheel: 'klasik', extra: 'isik', fairing: true }],
  ['VEGA', 'Damla, uzun alev', { hull: 'damla', cockpit: 'on', fin: 'kuyruk', engine: 'uzun', wheel: 'neon', stripe: '#FFFFFF' }],
  ['ZIPKIN', 'Kama, kanat ve diken', { hull: 'kama', cockpit: 'on', fin: 'kanat', engine: 'tek', wheel: 'jant', extra: 'boynuz' }],
  ['AY TOZU', 'Alçak levha, güneş paneli', { hull: 'levha', cockpit: 'kubbe', engine: 'yan', wheel: 'kapali', extra: 'panel', fairing: true }],
  ['KOZMOS', 'Kubbe kabuk, çanak', { hull: 'kubbe', cockpit: 'vizor', fin: 'yay', engine: 'halka', wheel: 'neon', extra: 'canak' }],
  ['ORION', 'Mekik, roket kapsülü', { hull: 'mekik', cockpit: 'vizor', fin: 'ust', engine: 'tek', wheel: 'klasik', extra: 'roketler' }],
  ['NOVA', 'Daire, ikiz anten', { hull: 'disk', cockpit: 'pencere', fin: 'kuyruk', engine: 'ikiz', wheel: 'jant', extra: 'ikianten' }],
  ['GÖKTAŞI', 'Zırh, güneş paneli', { hull: 'zirh', cockpit: 'kubbe', fin: 'cift', engine: 'yan', wheel: 'neon', extra: 'panel' }],
  ['KUASAR', 'Ok, halka motor', { hull: 'ok', cockpit: 'balon', engine: 'halka', wheel: 'kapali', extra: 'isik', fairing: true }],
  ['ANDROMEDA', 'Kapsül, çift kuyruk', { hull: 'kapsul', cockpit: 'on', fin: 'cift', engine: 'uzun', wheel: 'klasik', stripe: '#1B1630' }]
];


// fiyatlar (altın): ilk araç bedava, sonra kademeli; parlayan/özel olanlar daha pahalı
const OZEL = [2, 6, 13, 19, 28];
const PRICES = D.map((_, i) => (i === 0 ? 0 : OZEL.includes(i) ? 1500 : i < 10 ? 300 : i < 20 ? 600 : 1000));
// oyunda kullanılan önceden çizilmiş katmanlar
const SPR = 4, BX = -72, BY = -86, BW = 142, BH = 74;
const cache = {};
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function katman(i, col) {
  const key = i + col; if (cache[key]) return cache[key];
  const d = D[i][2], R = d.wr || 15;
  const body = canvas(BW * SPR, BH * SPR), b = body.getContext('2d'); b.scale(SPR, SPR); b.translate(-BX, -BY); drawBody(b, d, col, 0, true);
  let fair = null; if (d.fairing) { fair = canvas(BW * SPR, BH * SPR); const f = fair.getContext('2d'); f.scale(SPR, SPR); f.translate(-BX, -BY); drawFair(f, d, col); }
  const S2 = SPR * 2, sz = (R + 3) * 2, wh = canvas(sz * S2, sz * S2), w = wh.getContext('2d'); w.scale(S2, S2); wheel(w, d.wheel, col, R + 3, R + 3, R, 0);
  return (cache[key] = { body: body, fair: fair, wheel: wh, wr: R, tx: HULL[d.hull].tx, ty: HULL[d.hull].ty, d: d, BX: BX, BY: BY, BW: BW, BH: BH });
}
function alev(c, d, t) {   // canlı motor alevi (oyunda)
  engine(c, d.engine, '#FF8A3D', t, d.hull, false);
}
window.ARAC = { D: D, PRICES: PRICES, INK: INK, drawRover: drawRover, drawTurret: drawTurret, katman: katman, alev: alev, mix: mix };
})();
