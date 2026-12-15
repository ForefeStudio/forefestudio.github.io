// Uzay gezgini tasarımları: oyun, mağaza ve galeri bu dosyayı kullanır.
// Bütün araçlar çift taraflıdır (sağa ve sola aynı görünür): araç yön değiştirince çevrilmez, sadece namlu döner.
// Koordinatlar: aracın yere değdiği nokta (0,0); tekerlek merkezleri ±23,-15; taret tam ortada (0, ty).
(function () {
'use strict';
const INK = '#1B1630';
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (h, t, f) => { const a = hexRGB(h), b = hexRGB(t); return 'rgb(' + a.map((c, i) => Math.round(c + (b[i] - c) * f)).join(',') + ')'; };
const rr = (p, x, y, w, h, r) => { p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); };
const path = (f) => { const p = new Path2D(); f(p); return p; };
const poly = (p, pts) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); };
const mirror = (pts) => pts.concat(pts.slice().reverse().map(([x, y]) => [-x, y]));   // sol yarıdan simetrik çokgen
// iki yanda aynı çizim
function sym(c, f) { f(); c.save(); c.scale(-1, 1); f(); c.restore(); }

// gövdeler (hepsi x=0'a göre simetrik); top = gövdenin orta üstü (taret buraya oturur)
const HULL = {
  kapsul: { top: -48, p: path((p) => rr(p, -46, -48, 92, 24, 12)) },
  disk: { top: -43, p: path((p) => p.ellipse(0, -33, 54, 10, 0, 0, 7)) },
  kubbe: { top: -54, p: path((p) => { p.moveTo(-46, -24); p.ellipse(0, -24, 46, 30, 0, Math.PI, 0); p.closePath(); }) },
  kabuk: { top: -46, p: path((p) => { p.moveTo(-47, -26); p.bezierCurveTo(-44, -54, 44, -54, 47, -26); p.lineTo(44, -24); p.lineTo(-44, -24); p.closePath(); }) },
  kutu: { top: -50, p: path((p) => poly(p, mirror([[-47, -24], [-47, -40], [-36, -50]]))) },
  kristal: { top: -44, p: path((p) => poly(p, [[-46, -24], [-51, -36], [-30, -51], [0, -44], [30, -51], [51, -36], [46, -24]])) },
  zirh: { top: -48, p: path((p) => poly(p, mirror([[-48, -24], [-48, -38], [-38, -38], [-38, -48]]))) },
  levha: { top: -38, p: path((p) => poly(p, mirror([[-46, -24], [-51, -29], [-44, -38]]))) },
  mercek: { top: -43, p: path((p) => { p.moveTo(-57, -31); p.quadraticCurveTo(0, -56, 57, -31); p.quadraticCurveTo(0, -17, -57, -31); p.closePath(); }) },
  altigen: { top: -46, p: path((p) => poly(p, mirror([[-36, -24], [-49, -32], [-36, -46]]))) },
  torpido: { top: -47, p: path((p) => { p.moveTo(-48, -30); p.quadraticCurveTo(-48, -40, -36, -40); p.lineTo(-15, -40); p.quadraticCurveTo(0, -55, 15, -40); p.lineTo(36, -40); p.quadraticCurveTo(48, -40, 48, -30); p.quadraticCurveTo(48, -24, 40, -24); p.lineTo(-40, -24); p.quadraticCurveTo(-48, -24, -48, -30); p.closePath(); }) },
  iskelet: { top: -54, p: path((p) => { rr(p, -52, -38, 26, 14, 6); rr(p, 26, -38, 26, 14, 6); p.moveTo(14, -40); p.arc(0, -40, 14, 0, 7); }) }
};
const tyOf = (d) => HULL[d.hull].top - 5;   // taret gövdenin üstündeki kaidede
// gövdenin x noktasındaki üst yüzeyi (yoksa null)
const _pc = document.createElement('canvas').getContext('2d');
function yuzey(h, x) { const p = HULL[h].p; for (let y = -70; y < -20; y += 0.5) if (_pc.isPointInPath(p, x, y)) return y; return null; }

// kokpit (simetrik)
function cockpit(c, k, h) {
  const top = HULL[h].top, glass = '#BFE6FF', shine = 'rgba(255,255,255,0.85)';
  c.lineWidth = 2.2; c.strokeStyle = INK;
  if (k === 'cam') {   // iki yanda kabarcık kabin, ortası taretin
    const x = yuzey(h, 26) !== null ? 26 : 39, y = yuzey(h, x) + 2, r = 8.5;
    sym(c, () => { c.fillStyle = glass; c.beginPath(); c.moveTo(x - r, y); c.arc(x, y, r, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = shine; c.beginPath(); c.arc(x, y, r * 0.7, Math.PI * 1.15, Math.PI * 1.45); c.lineTo(x, y); c.fill(); });
  } else if (k === 'pencere' || k === 'dort') {
    const xs = k === 'dort' ? [20, 33] : [24];
    sym(c, () => xs.forEach((x) => { const y = Math.max(yuzey(h, x) + 8, -33); c.fillStyle = glass; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke(); c.fillStyle = shine; c.beginPath(); c.arc(x - 1.5, y - 1.5, 1.6, 0, 7); c.fill(); }));
  } else if (k === 'bant') {
    const y = Math.max(yuzey(h, 28) + 5, -36);
    sym(c, () => { c.fillStyle = '#1E2A55'; c.beginPath(); rr(c, 17, y, 23, 7, 3.5); c.fill(); c.stroke(); c.fillStyle = '#7FE8FF'; c.fillRect(21, y + 2.5, 15, 2); });
  } else if (k === 'yan') {
    const y = Math.max(yuzey(h, 30) + 4, -35);
    sym(c, () => { c.fillStyle = glass; c.beginPath(); poly(c, [[17, y], [32, y], [38, y + 8], [17, y + 8]]); c.fill(); c.stroke(); c.fillStyle = shine; c.fillRect(18, y + 2, 3, 5); });
  }
}

// kanatlar (gövdenin arkasında, iki uçta)
function fins(c, k, col, h) {
  if (!k) return;
  const dark = mix(col, '#000', 0.25), top = HULL[h].top;
  c.lineWidth = 2.2; c.strokeStyle = INK; c.lineJoin = 'round';
  const shape = (pts, fill) => { c.fillStyle = fill; c.beginPath(); poly(c, pts); c.fill(); c.stroke(); };
  sym(c, () => {
    if (k === 'uc') shape([[-30, -38], [-50, -56], [-42, -56], [-22, -40]], col);
    if (k === 'cift') { shape([[-36, -38], [-58, -52], [-50, -54], [-28, -40]], dark); shape([[-28, -40], [-44, -60], [-36, -60], [-20, -42]], col); }
    if (k === 'kanat') shape([[-36, -30], [-60, -16], [-52, -14], [-30, -26]], dark);
    if (k === 'sirt') shape([[-26, top + 6], [-30, top - 8], [-24, top - 8], [-16, top + 4]], col);
  });
}

// motorlar: alevsiz parça gövdeye çizilir, alev oyunda canlı çizilir
function engine(c, k, col, t, h, flame) {
  if (!k) return;
  c.lineWidth = 2.2; c.strokeStyle = INK;
  const down = (x, y, len) => {   // aşağı bakan alev
    if (!flame) return; const L = len * (0.8 + 0.25 * Math.sin(t * 22 + x));
    c.fillStyle = '#FF8A3D'; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x, y + L); c.lineTo(x + 4, y); c.fill();
    c.fillStyle = '#FFE9A8'; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x, y + L * 0.55); c.lineTo(x + 2, y); c.fill();
  };
  if (k === 'alt') {
    if (flame) { down(-9, -20, 16); down(9, -20, 16); return; }
    c.fillStyle = '#5A5470'; c.beginPath(); rr(c, -16, -27, 32, 7, 3); c.fill(); c.stroke();
  }
  if (k === 'yan') {
    if (flame) { down(-36, -18, 14); down(36, -18, 14); return; }
    sym(c, () => { c.fillStyle = '#5A5470'; c.beginPath(); rr(c, 30, -27, 12, 9, 3); c.fill(); c.stroke(); });
  }
  if (k === 'uc') {
    if (flame) { sym(c, () => { const L = 14 * (0.8 + 0.25 * Math.sin(t * 22)); c.fillStyle = '#FF8A3D'; c.beginPath(); c.moveTo(-52, -37); c.lineTo(-52 - L, -33); c.lineTo(-52, -29); c.fill(); }); return; }
    sym(c, () => { c.fillStyle = '#5A5470'; c.fillRect(-53, -38, 7, 10); c.strokeRect(-53, -38, 7, 10); });
  }
  if (k === 'halka') {
    if (flame) { c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 18); c.fillStyle = col; sym(c, () => { c.beginPath(); c.ellipse(-57, -33, 6, 5, 0, 0, 7); c.fill(); }); c.globalAlpha = 1; return; }
    sym(c, () => { c.save(); c.shadowColor = col; c.shadowBlur = 8; c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.ellipse(-51, -33, 4, 9, 0, 0, 7); c.stroke(); c.restore(); c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.ellipse(-51, -33, 6, 11, 0, 0, 7); c.stroke(); });
  }
}

// tekerlekler
function wheel(c, k, col, x, y, R) {
  c.save(); c.translate(x, y);
  c.fillStyle = INK;
  if (k !== 'kapali' && k !== 'neon') for (let i = 0; i < 10; i++) { c.save(); c.rotate(i * Math.PI / 5); c.fillRect(-2.2, -R - 1.2, 4.4, 3.5); c.restore(); }
  c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
  if (k === 'neon') { c.save(); c.shadowColor = col; c.shadowBlur = 8; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, R - 3.5, 0, 7); c.stroke(); c.restore(); c.fillStyle = '#3A3450'; c.beginPath(); c.arc(0, 0, R - 6, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
  else if (k === 'jant') { c.fillStyle = '#D5DAE3'; c.beginPath(); c.arc(0, 0, R - 4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(0, 0); c.lineTo(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4)); } c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
  else if (k === 'kapali') { c.fillStyle = mix(col, '#fff', 0.35); c.beginPath(); c.arc(0, 0, R - 3, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R - 7, 0, 7); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 2.5, 0, 7); c.fill(); }
  else { c.fillStyle = '#3A3450'; c.beginPath(); c.arc(0, 0, R - 4, 0, 7); c.fill(); c.fillStyle = '#D5DAE3'; c.beginPath(); c.arc(0, 0, 7.5, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); c.lineTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5); } c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
  c.restore();
}

// süsler (simetrik)
function extra(c, k, col, h) {
  if (!k) return;
  const top = HULL[h].top;
  c.lineWidth = 2; c.strokeStyle = INK;
  sym(c, () => {
    if (k === 'anten') { c.beginPath(); c.moveTo(30, top + 6); c.lineTo(38, top - 14); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(38, top - 15, 3, 0, 7); c.fill(); c.stroke(); }
    if (k === 'isik') { c.fillStyle = INK; c.fillRect(30, top - 1, 9, 5); }
    if (k === 'panel') { c.fillStyle = '#2E4A9A'; c.beginPath(); poly(c, [[16, top + 2], [44, top - 8], [46, top - 2], [18, top + 7]]); c.fill(); c.stroke(); }
    if (k === 'diken') { c.fillStyle = '#D5DAE3'; c.beginPath(); poly(c, [[44, -29], [58, -26], [44, -24]]); c.fill(); c.stroke(); }
    if (k === 'roket') { c.fillStyle = '#5A5470'; c.beginPath(); rr(c, 22, top - 7, 18, 8, 3); c.fill(); c.stroke(); c.fillStyle = '#E5484D'; c.beginPath(); c.arc(36, top - 3, 2.4, 0, 7); c.fill(); }
    if (k === 'canak') { c.beginPath(); c.moveTo(32, top + 4); c.lineTo(34, top - 4); c.stroke(); c.fillStyle = '#D5DAE3'; c.beginPath(); c.ellipse(34, top - 8, 8, 3.5, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); }
    if (k === 'iskelet') { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, -31); c.lineTo(-12, -36); c.moveTo(-26, -26); c.lineTo(0, -26); c.stroke(); }
  });
  if (k === 'isik') { c.fillStyle = '#FF4D4D'; c.fillRect(31, top, 7, 3); c.fillStyle = '#4FC3F7'; c.fillRect(-38, top, 7, 3); }
}

function drawBody(c, d, col) {   // tekerleksiz gövde, namlu hariç (sabit katman)
  const H = HULL[d.hull], dark = mix(col, '#000', 0.3);
  engine(c, d.engine, col, 0, d.hull, false);
  fins(c, d.fin, col, d.hull);
  c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-23, -15); c.lineTo(-17, -28); c.moveTo(23, -15); c.lineTo(17, -28); c.stroke();
  if (d.hull === 'iskelet') extra(c, 'iskelet', col, d.hull);
  c.fillStyle = col; c.fill(H.p);
  c.save(); c.clip(H.p);
  c.fillStyle = dark; c.fillRect(-60, -31, 120, 10);
  c.fillStyle = 'rgba(255,255,255,0.32)'; c.fillRect(-60, H.top - 2, 120, 5);
  if (d.stripe) { c.fillStyle = d.stripe; c.fillRect(-60, -37, 120, 3); }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(H.p);
  extra(c, d.extra, col, d.hull);
  cockpit(c, d.cockpit, d.hull);
  kaide(c, d, col);
  c.fillStyle = '#9CF6FF'; sym(c, () => { c.beginPath(); c.arc(d.hull === 'disk' || d.hull === 'mercek' ? 50 : 44, -30, 2.2, 0, 7); c.fill(); });
}
function kaide(c, d, col) {   // gövdeye oturan taret kaidesi (sabit)
  const top = HULL[d.hull].top, ty = tyOf(d), dark = mix(col, '#000', 0.35);
  c.lineWidth = 2.2; c.strokeStyle = INK; c.lineJoin = 'round';
  c.fillStyle = dark; c.beginPath(); poly(c, [[-15, top + 4], [-11, ty + 1], [11, ty + 1], [15, top + 4]]); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-10, ty + 2.5, 20, 1.8);
}
function namlu(c, col, aim) {   // dönen taret + namlu, (0,0) merkezde
  c.save(); c.rotate(aim);
  c.lineWidth = 2; c.strokeStyle = INK; c.lineJoin = 'round';
  // konik namlu
  c.fillStyle = '#AEB6C8'; c.beginPath(); poly(c, [[4, -4.2], [30, -3], [30, 3], [4, 4.2]]); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(6, -2.4, 22, 1.5);
  // renk bileziği
  c.fillStyle = col; c.beginPath(); rr(c, 14, -4.2, 4.5, 8.4, 1.5); c.fill(); c.stroke();
  // ağız freni
  c.fillStyle = '#5A6278'; c.beginPath(); rr(c, 29, -5.2, 8, 10.4, 2); c.fill(); c.stroke();
  c.fillStyle = INK; c.fillRect(32, -5.2, 1.6, 10.4);
  // kule
  c.fillStyle = col; c.beginPath(); rr(c, -9, -8, 19, 16, 7); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); rr(c, -6, -6, 11, 3, 1.5); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(0, 1, 2.2, 0, 7); c.fill();
  c.restore();
}
function drawTurret(c, d, col, aim) { c.save(); c.translate(0, tyOf(d)); namlu(c, col, aim); c.restore(); }
function drawFair(c, d, col) {   // tekerlek çamurluğu (tekerleğin üstüne)
  if (!d.fairing) return;
  const R = d.wr || 15;
  [-23, 23].forEach((x) => { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.arc(x, -15, R + 4, Math.PI * 1.05, Math.PI * 1.95); c.arc(x, -15, R + 0.5, Math.PI * 1.95, Math.PI * 1.05, true); c.closePath(); c.fill(); c.stroke(); });
}
function drawRover(c, d, col, t, aim) {   // mağaza ve galeri için tam araç
  drawBody(c, d, col);
  drawTurret(c, d, col, aim === undefined ? -0.6 : aim);
  const R = d.wr || 15;
  wheel(c, d.wheel, col, -23, -15, R); wheel(c, d.wheel, col, 23, -15, R);
  drawFair(c, d, col);
}

const D = [
  ['ŞAHİN', 'Kapsül, çift cam kabin', { hull: 'kapsul', cockpit: 'cam', fin: 'uc', engine: 'alt', wheel: 'klasik' }],
  ['KUZGUN', 'Köşeli kutu, vizör', { hull: 'kutu', cockpit: 'bant', fin: 'cift', engine: 'uc', wheel: 'neon' }],
  ['YÖRÜNGE', 'Uçan daire', { hull: 'disk', cockpit: 'cam', engine: 'halka', wheel: 'kapali', extra: 'isik' }],
  ['NEBULA', 'Kapsül, dört lomboz', { hull: 'kapsul', cockpit: 'dort', fin: 'sirt', engine: 'alt', wheel: 'jant', extra: 'canak' }],
  ['METEOR', 'Mercek gövde, kanatlı', { hull: 'mercek', cockpit: 'bant', fin: 'kanat', engine: 'uc', wheel: 'neon' }],
  ['KAPLUMBAĞA', 'Kubbe kabuk, güneş panelleri', { hull: 'kubbe', cockpit: 'pencere', engine: 'yan', wheel: 'klasik', extra: 'panel' }],
  ['KRİSTAL', 'Köşeli kristal', { hull: 'kristal', cockpit: 'cam', engine: 'halka', wheel: 'neon', extra: 'diken' }],
  ['BÖCEK', 'Kabuk, çift anten', { hull: 'kabuk', cockpit: 'pencere', engine: 'alt', wheel: 'klasik', extra: 'anten', fairing: true }],
  ['KALKAN', 'Zırhlı kutu, roket kapsülleri', { hull: 'kutu', cockpit: 'yan', fin: 'uc', engine: 'alt', wheel: 'kapali', extra: 'roket' }],
  ['MEKİK', 'Torpido gövde', { hull: 'torpido', cockpit: 'yan', fin: 'uc', engine: 'uc', wheel: 'jant', stripe: '#1B1630' }],
  ['GEZEGEN', 'Daire, lombozlar', { hull: 'disk', cockpit: 'dort', engine: 'alt', wheel: 'neon', extra: 'anten' }],
  ['YILDIZ TOZU', 'Alçak levha, kanatlar', { hull: 'levha', cockpit: 'cam', fin: 'kanat', engine: 'alt', wheel: 'neon', extra: 'isik' }],
  ['KUYRUKLU', 'Mercek, uç motorlar', { hull: 'mercek', cockpit: 'cam', fin: 'sirt', engine: 'uc', wheel: 'klasik' }],
  ['DAMLA', 'Kabuk, halka motor', { hull: 'kabuk', cockpit: 'cam', engine: 'halka', wheel: 'kapali', fairing: true }],
  ['TİTAN', 'Basamaklı zırh', { hull: 'zirh', cockpit: 'bant', engine: 'yan', wheel: 'klasik', extra: 'roket', stripe: '#FFE9A8' }],
  ['İSKELET', 'Açık çatı, ortada kapsül', { hull: 'iskelet', cockpit: 'cam', engine: 'alt', wheel: 'jant', extra: 'anten' }],
  ['SONDA', 'Kapsül, uydu çanakları', { hull: 'kapsul', cockpit: 'bant', fin: 'uc', engine: 'halka', wheel: 'neon', extra: 'canak' }],
  ['ATMACA', 'Altıgen, çift kanat', { hull: 'altigen', cockpit: 'yan', fin: 'cift', engine: 'uc', wheel: 'jant', fairing: true }],
  ['KARINCA', 'Kabuk, yan motorlar', { hull: 'kabuk', cockpit: 'dort', engine: 'yan', wheel: 'neon', extra: 'diken' }],
  ['PULSAR', 'Kristal, halka motor', { hull: 'kristal', cockpit: 'bant', fin: 'sirt', engine: 'halka', wheel: 'kapali' }],
  ['KUTUP', 'Kutu, ışık barı', { hull: 'kutu', cockpit: 'pencere', engine: 'alt', wheel: 'klasik', extra: 'isik', fairing: true }],
  ['VEGA', 'Torpido, uç motorlar', { hull: 'torpido', cockpit: 'pencere', fin: 'kanat', engine: 'uc', wheel: 'neon', stripe: '#FFFFFF' }],
  ['ZIPKIN', 'Altıgen, dikenli', { hull: 'altigen', cockpit: 'cam', fin: 'kanat', engine: 'alt', wheel: 'jant', extra: 'diken' }],
  ['AY TOZU', 'Levha, güneş panelleri', { hull: 'levha', cockpit: 'pencere', engine: 'yan', wheel: 'kapali', extra: 'panel', fairing: true }],
  ['KOZMOS', 'Kubbe kabuk, çanaklar', { hull: 'kubbe', cockpit: 'bant', engine: 'halka', wheel: 'neon', extra: 'canak' }],
  ['ORION', 'Zırh, roket kapsülleri', { hull: 'zirh', cockpit: 'cam', fin: 'uc', engine: 'alt', wheel: 'klasik', extra: 'roket' }],
  ['NOVA', 'Daire, çift anten', { hull: 'disk', cockpit: 'bant', fin: 'sirt', engine: 'yan', wheel: 'jant', extra: 'anten' }],
  ['GÖKTAŞI', 'Kristal, güneş panelleri', { hull: 'kristal', cockpit: 'yan', fin: 'cift', engine: 'alt', wheel: 'neon', extra: 'panel' }],
  ['KUASAR', 'Mercek, halka motor', { hull: 'mercek', cockpit: 'dort', engine: 'halka', wheel: 'kapali', extra: 'isik', fairing: true }],
  ['ANDROMEDA', 'Torpido, çift kanat', { hull: 'torpido', cockpit: 'cam', fin: 'cift', engine: 'yan', wheel: 'klasik', stripe: '#1B1630' }]
];

// fiyatlar (altın): ilk araç bedava, sonra kademeli; özel olanlar daha pahalı
const OZEL = [2, 6, 13, 19, 28];
const PRICES = D.map((_, i) => (i === 0 ? 0 : OZEL.includes(i) ? 1500 : i < 10 ? 300 : i < 20 ? 600 : 1000));

// oyunda kullanılan önceden çizilmiş katmanlar
const SPR = 4, BX = -66, BY = -70, BW = 132, BH = 58;
const cache = {};
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function katman(i, col) {
  const key = i + col; if (cache[key]) return cache[key];
  const d = D[i][2], R = d.wr || 15;
  const body = canvas(BW * SPR, BH * SPR), b = body.getContext('2d'); b.scale(SPR, SPR); b.translate(-BX, -BY); drawBody(b, d, col);
  let fair = null; if (d.fairing) { fair = canvas(BW * SPR, BH * SPR); const f = fair.getContext('2d'); f.scale(SPR, SPR); f.translate(-BX, -BY); drawFair(f, d, col); }
  const S2 = SPR * 2, sz = (R + 3) * 2, wh = canvas(sz * S2, sz * S2), w = wh.getContext('2d'); w.scale(S2, S2); wheel(w, d.wheel, col, R + 3, R + 3, R);
  return (cache[key] = { body: body, fair: fair, wheel: wh, wr: R, ty: tyOf(d), d: d, BX: BX, BY: BY, BW: BW, BH: BH });
}
function alev(c, d, col, t) { engine(c, d.engine, col, t, d.hull, true); }   // canlı motor alevi (oyunda)

window.ARAC = { D: D, PRICES: PRICES, INK: INK, drawRover: drawRover, drawTurret: drawTurret, namlu: namlu, katman: katman, alev: alev };
})();
