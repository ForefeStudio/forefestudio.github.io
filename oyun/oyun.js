// Uzay Arena: 40 uzay gezginiyle yandan görünüşlü savaş. Oyuncu 1 araç, kalan 39 araç bot.
(function () {
'use strict';
const SEG_W = 2400, SEG_H = 720, SEG_C = 2, SEG_R = 2;      // harita 2x2 parçadan oluşur
const W = SEG_W * SEG_C, H = SEG_H * SEG_R, SEA = H - 60;
const PLAYERS = 40, HZ_START = 25;
const VIEW_H = 430 / (parseFloat(new URLSearchParams(location.search).get('zoom')) || 1);               // ekranda görünen dünya yüksekliği
const GRAV = 1150, SPEED = 180, ACCEL = 1300;
const FALL_G = 0.45, FALL_MAX = 380;                  // inişte süzülme: düşerken yerçekimi azalır, düşüş hızı sınırlı
const SHELL_V = 700, SHELL_G = 260, BLAST = 38;      // roket
const AMMO = 3, RELOAD = 1.7, PUSH = 1000, RECOIL = 440;            // şarjör, roket başına yükleme süresi, patlama itişi
const JUMP_VX = 280, JUMP_VY = 690;                   // roketle zıplama (botların tahmini)
const NAMES = ['SEN', 'KUZGUN', 'GECE', 'BORA', 'TİLKİ', 'DUMAN', 'KIVILCIM', 'POYRAZ', 'KARTAL', 'YILDIZ', 'ŞİMŞEK', 'KAYA', 'FIRTINA', 'BULUT', 'DEMİR', 'ÇAKAL', 'PARS', 'ASLAN', 'KURT', 'ŞAHİN',
  'DOĞAN', 'TOLGA', 'ALP', 'KORAY', 'ECE', 'DENİZ', 'ARDA', 'MERT', 'EMRE', 'CAN', 'ZEYNEP', 'ELİF', 'SELİN', 'BURAK', 'OZAN', 'KEREM', 'ATLAS', 'TURBO', 'ROKET', 'PİSTON'];
const COLS = ['#FFC531', '#4FC3F7', '#FF6FA8', '#7CE07A', '#B48CF2', '#FF8A3D', '#5EEAD4', '#F87171', '#A3E635', '#E5E7EB'];
const LEVELS = {   // iç adlar harita üreticisinin ada biçimleri: volkan = lav gezegeni, yesil = asit gezegeni, gok = göktaşı kuşağı
  volkan: { name: 'BÖLÜM 1 · LAV GEZEGENİ', hz: 'LAV YÜKSELİYOR', sky: ['#07051A', '#230B26', '#5A1A1A'], neb: ['255,90,60', '200,60,160'], death: 'lava düştü' },
  yesil: { name: 'BÖLÜM 2 · ASİT GEZEGENİ', hz: 'ASİT YÜKSELİYOR', sky: ['#04081A', '#0F1E36', '#123A30'], neb: ['80,255,140', '60,160,255'], death: 'asite düştü' },
  gok: { name: 'BÖLÜM 3 · GÖKTAŞI KUŞAĞI', hz: 'KARA SİS YÜKSELİYOR', sky: ['#02020A', '#0B0824', '#22104A'], neb: ['160,100,255', '60,120,255'], death: 'uzay boşluğunda kayboldu' }
};

// ---- tuval ----
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let DPR = 1, SW = 0, SH = 0, scale = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  SW = window.innerWidth; SH = window.innerHeight;
  cv.width = Math.round(SW * DPR); cv.height = Math.round(SH * DPR);
  scale = SH / VIEW_H;
}
window.addEventListener('resize', resize); resize();

// ---- dünya ----
let LV = 'volkan', seed = 1, map = null;
let bgCv, terrCv, tctx, solid;      // arka plan, adalar (çizim), katı ızgara
const deathStats = {};
let trucks = [], shells = [], parts = [], feed = [];
let hazardY = SEA, time = 0, state = 'menu', kills = 0, camX = 0, camY = 0, endTimer = 0;
const rnd = Math.random;

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const P = (d) => new Path2D(d);

function drawBackground() {
  bgCv = mk(SEG_W * SEG_C, SEG_H * SEG_R); const b = bgCv.getContext('2d'); const L = LEVELS[LV];
  b.scale(SEG_C, SEG_R);   // tek parça ölçüsünde çizilip büyütülür
  const W = SEG_W, H = SEG_H;
  const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, L.sky[0]); g.addColorStop(0.6, L.sky[1]); g.addColorStop(1, L.sky[2]);
  b.fillStyle = g; b.fillRect(0, 0, W, H);
  // bulutsular
  for (let i = 0; i < 9; i++) {
    const x = rnd() * W, y = rnd() * H * 0.8, r = 140 + rnd() * 220, c = L.neb[i % 2];
    const ng = b.createRadialGradient(x, y, 0, x, y, r); ng.addColorStop(0, 'rgba(' + c + ',0.16)'); ng.addColorStop(1, 'rgba(' + c + ',0)');
    b.fillStyle = ng; b.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // yıldızlar
  for (let i = 0; i < 520; i++) { b.globalAlpha = 0.35 + rnd() * 0.65; b.fillStyle = rnd() < 0.15 ? '#BFD4FF' : '#FFFFFF'; b.fillRect(rnd() * W, rnd() * H, rnd() < 0.08 ? 1.4 : 0.7, rnd() < 0.08 ? 1.4 : 0.7); }
  b.globalAlpha = 1;
  const planet = (x, y, r, c1, c2, ring) => {
    const pg = b.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r); pg.addColorStop(0, c1); pg.addColorStop(1, c2);
    if (ring) { b.strokeStyle = ring; b.lineWidth = 6; b.beginPath(); b.ellipse(x, y, r * 1.9, r * 0.38, -0.25, Math.PI, Math.PI * 2); b.stroke(); }
    b.fillStyle = pg; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill();
    if (ring) { b.beginPath(); b.ellipse(x, y, r * 1.9, r * 0.38, -0.25, 0, Math.PI); b.stroke(); }
  };
  if (LV === 'volkan') {
    planet(1750, 190, 120, '#FF9A5A', '#5A1430', 'rgba(255,180,120,0.55)');
    planet(480, 120, 26, '#C9B6D8', '#3A2850');
    b.fillStyle = '#16081A'; b.beginPath(); b.moveTo(-10, H);
    for (let x = -10; x < W + 120; x += 70 + rnd() * 70) b.lineTo(x, 600 - rnd() * 90); b.lineTo(W + 10, H); b.fill();
  } else if (LV === 'yesil') {
    planet(600, 170, 105, '#9CFFD0', '#0E3A4A');
    planet(1900, 110, 34, '#FFD27A', '#7A3A1A', 'rgba(255,220,160,0.5)');
    b.fillStyle = '#061A1C';
    for (let i = 0; i < 26; i++) { const x = rnd() * W, h = 60 + rnd() * 160, w = 14 + rnd() * 20; b.beginPath(); b.moveTo(x - w, H); b.lineTo(x, H - 60 - h); b.lineTo(x + w, H); b.fill(); }
  } else {
    planet(1500, 150, 90, '#8FB6FF', '#1A1F5A', 'rgba(180,200,255,0.45)');
    planet(300, 520, 40, '#B48CF2', '#2A1250');
    b.fillStyle = 'rgba(30,26,60,0.85)';
    for (let i = 0; i < 40; i++) { const x = rnd() * W, y = rnd() * H, r = 4 + rnd() * 16; b.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, rr2 = r * (0.7 + rnd() * 0.5); b.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } b.fill(); }
  }
}
function cloud(b, x, y, sc, col) { b.fillStyle = col; b.beginPath(); b.arc(x, y, 22 * sc, 0, 7); b.arc(x + 22 * sc, y - 10 * sc, 26 * sc, 0, 7); b.arc(x + 50 * sc, y, 20 * sc, 0, 7); b.fill(); b.beginPath(); b.ellipse(x + 25 * sc, y + 6 * sc, 46 * sc, 16 * sc, 0, 0, 7); b.fill(); }

function eachIsl(c, fn) { map.segs.forEach((sg) => { c.save(); c.translate(sg.ox, sg.oy); sg.m.isl.forEach(fn); c.restore(); }); }
function buildMap(seed) {
  const segs = [], spots = [], trees = [];
  for (let r = 0; r < SEG_R; r++) for (let c = 0; c < SEG_C; c++) {
    const m = window.haritaUret(seed + (r * SEG_C + c) * 7919, LV), ox = c * SEG_W, oy = r * SEG_H;
    segs.push({ ox: ox, oy: oy, m: m });
    m.spots.forEach((p) => spots.push({ x: p.x + ox, y: p.y + oy }));
    m.trees.forEach((t) => trees.push({ x: t.x + ox, y: t.y + oy, s: t.s }));
  }
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = spots[i]; spots[i] = spots[j]; spots[j] = t; }
  return { segs: segs, spots: spots, trees: trees };
}
const ISL = {
  yesil: { body: '#3B2F5C', b1: '#46386C', b2: '#51427A', dot: '#2A2045', rim: '#1E1636', top: '#3FCF6A', top2: '#9CFF7A', top3: '#E6FFD8', root: 'rgba(124,255,79,0.55)', glow: '#7CFF4F' },
  gok: { body: '#3E4260', b1: '#4A4E70', b2: '#555A7E', dot: '#2C2F48', rim: '#22243A', top: '#7C84AA', top2: '#B5BCDC', top3: '#FFFFFF', root: null, glow: null }
};
function drawTerrain() {
  terrCv = mk(W, H); tctx = terrCv.getContext('2d');
  const t = tctx;
  eachIsl(t, (I) => {
    const body = P(I.d);
    if (LV === 'volkan') {
      const g = t.createLinearGradient(0, I.top - 60, 0, I.top + I.depth); g.addColorStop(0, '#3D3346'); g.addColorStop(0.55, '#241C2C'); g.addColorStop(1, '#7A2E1A');
      t.fillStyle = g; t.fill(body); t.strokeStyle = '#120C18'; t.lineWidth = 2; t.stroke(body);
      t.save(); t.clip(body);
      t.globalAlpha = 0.6; t.fillStyle = '#4B4056'; t.fill(P(I.facetd)); t.globalAlpha = 1;
      t.strokeStyle = 'rgba(255,90,31,0.55)'; t.lineWidth = 5; t.shadowColor = '#FF5A1F'; t.shadowBlur = 8; t.stroke(P(I.crackd)); t.shadowBlur = 0;
      t.strokeStyle = '#FFB347'; t.lineWidth = 1.8; t.stroke(P(I.crackd));
      t.globalAlpha = 0.4; t.strokeStyle = '#0C0810'; t.lineWidth = 18; t.stroke(P(I.holerim)); t.globalAlpha = 1;
      t.restore();
      t.strokeStyle = '#6E6078'; t.lineWidth = 4; t.lineCap = 'round'; t.stroke(P(I.holefloor));
      t.lineWidth = 3; t.stroke(P(I.topd));
    } else {
      const C = ISL[LV];
      t.fillStyle = C.body; t.fill(body);
      t.save(); t.clip(body);
      t.fillStyle = C.b1; t.fill(P(I.band1)); t.fillStyle = C.b2; t.fill(P(I.band2));
      t.globalAlpha = 0.6; t.fillStyle = C.dot; t.fill(P(I.dotd));
      t.globalAlpha = 0.3; t.fillStyle = '#1B1630'; t.fill(P(I.shade));
      t.globalAlpha = 0.35; t.strokeStyle = '#1B1630'; t.lineWidth = 18; t.stroke(P(I.holerim)); t.globalAlpha = 1;
      t.restore();
      t.lineCap = 'round'; t.lineJoin = 'round';
      t.strokeStyle = C.rim; t.lineWidth = 3; t.stroke(P(I.holerim));
      if (C.glow) { t.shadowColor = C.glow; t.shadowBlur = 10; }
      t.strokeStyle = C.top; t.lineWidth = 7; t.stroke(P(I.holefloor));
      if (C.root) { t.strokeStyle = C.root; t.lineWidth = 2; t.stroke(P(I.rootd)); }
      t.strokeStyle = C.top; t.lineWidth = 10; t.stroke(P(I.topd));
      t.shadowBlur = 0;
      t.strokeStyle = C.top2; t.lineWidth = 4; t.stroke(P(I.topd2));
      t.globalAlpha = 0.7; t.strokeStyle = C.top3; t.lineWidth = 1.5; t.stroke(P(I.topd3)); t.globalAlpha = 1;
      t.fillStyle = C.top2; t.fill(P(I.tuftd));
    }
  });
  if (LV !== 'volkan') map.trees.forEach((tr) => {
    t.save(); t.translate(tr.x, tr.y); t.scale(tr.s, tr.s); t.lineJoin = 'round';
    if (LV === 'yesil') {   // parlayan asit kristalleri
      t.shadowColor = '#7CFF4F'; t.shadowBlur = 10;
      [[-7, 16, -0.3, '#5EEAD4'], [0, 28, 0, '#9CFF7A'], [7, 18, 0.35, '#5EEAD4']].forEach(([x, h, a, c]) => {
        t.save(); t.translate(x, 0); t.rotate(a); t.fillStyle = c; t.beginPath(); t.moveTo(-4, 0); t.lineTo(-4, -h + 6); t.lineTo(0, -h); t.lineTo(4, -h + 6); t.lineTo(4, 0); t.closePath(); t.fill();
        t.fillStyle = 'rgba(255,255,255,0.5)'; t.fillRect(-2.5, -h + 6, 1.5, h - 8); t.restore(); });
      t.shadowBlur = 0;
    } else {   // göktaşında sinyal direği
      t.strokeStyle = '#2A2845'; t.lineWidth = 2.5; t.beginPath(); t.moveTo(0, 0); t.lineTo(0, -30); t.moveTo(-7, 0); t.lineTo(0, -12); t.lineTo(7, 0); t.stroke();
      t.shadowColor = '#FF6FA8'; t.shadowBlur = 8; t.fillStyle = '#FF6FA8'; t.beginPath(); t.arc(0, -32, 3.5, 0, 7); t.fill(); t.shadowBlur = 0;
    }
    t.restore();
  });
  // katı ızgara: sadece ada gövdeleri (süsler katı değil)
  const m = mk(W, H), mc = m.getContext('2d'); mc.fillStyle = '#000';
  eachIsl(mc, (I) => mc.fill(P(I.d)));
  const px = mc.getImageData(0, 0, W, H).data;
  solid = new Uint8Array(W * H);
  for (let i = 0, j = 3; i < solid.length; i++, j += 4) solid[i] = px[j] > 100 ? 1 : 0;
}
function S(x, y) { x |= 0; y |= 0; if (x < 0 || x >= W || y < 0 || y >= H) return 0; return solid[y * W + x]; }

function carve(cx, cy, R) {
  const r2 = R * R;
  for (let y = Math.max(0, (cy - R) | 0); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, (cx - R) | 0); x <= Math.min(W - 1, cx + R); x++) { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy <= r2) solid[y * W + x] = 0; }
  tctx.save(); tctx.globalCompositeOperation = 'destination-out'; tctx.beginPath(); tctx.arc(cx, cy, R, 0, 7); tctx.fill();
  tctx.globalCompositeOperation = 'source-atop'; tctx.strokeStyle = LV === 'volkan' ? 'rgba(255,110,40,0.55)' : LV === 'yesil' ? 'rgba(124,255,79,0.45)' : 'rgba(150,170,255,0.35)'; tctx.lineWidth = 7; tctx.beginPath(); tctx.arc(cx, cy, R + 2, 0, 7); tctx.stroke(); tctx.restore();
}

// ---- kayıt: altın, sahip olunan görünümler (şimdilik bu cihazda; online olunca sunucuya taşınacak) ----
const KAYIT_KEY = 'uzayArena.kayit.v1';
let kayit = { altin: 500, sahip: [0], secili: 0, renk: 0 };
try { const k = JSON.parse(localStorage.getItem(KAYIT_KEY)); if (k && Array.isArray(k.sahip)) kayit = Object.assign(kayit, k); } catch (e) { }
function kaydet() { try { localStorage.setItem(KAYIT_KEY, JSON.stringify(kayit)); } catch (e) { } }

// ---- araçlar ----
function newTruck(i, sp) {
  const v = { i: i, name: NAMES[i] || 'BOT' + i, col: i ? COLS[(i + kayit.renk) % COLS.length] : COLS[kayit.renk], skin: i ? Math.floor(rnd() * ARAC.D.length) : kayit.secili, bot: i > 0, x: sp.x, y: sp.y - 2, vx: 0, vy: 0, grav: 1, onG: false, hp: 100, en: 1, alive: true,
    face: sp.x > W / 2 ? -1 : 1, aim: sp.x > W / 2 ? Math.PI + 0.5 : -0.5, ang: 0, wheel: 0, move: 0, cool: i ? 1 + rnd() * 2 : 0.3, blocked: 0, think: 0, kills: 0,
    want: 0, jumpT: 0, flash: 0, sus: 0, susV: 0, ammo: AMMO, rl: 0, atk: 1 + rnd() * 2 };
  const k = ARAC.katman(v.skin, v.col); v.tx = k.tx; v.ty = k.ty;   // taret yeri araç modeline göre
  return v;
}
function footHit(x, y, g) { return S(x - 14, y) || S(x, y) || S(x + 14, y); }
function headHit(x, y, g) { const hy = y - g * 44; return S(x - 14, hy) || S(x, hy) || S(x + 14, hy); }
function bodyHit(x, y, g) {
  if (footHit(x, y, g)) return true;
  for (let k = 8; k <= 36; k += 7) { const yy = y - g * k; if (S(x - 20, yy) || S(x + 20, yy)) return true; }
  return false;
}
function groundAt(x, y, g) { for (let s = -12; s <= 18; s++) { if (S(x, y + g * s)) return y + g * s; } return null; }

function updTruck(v, dt) {
  const g = v.grav;
  if (bodyHit(v.x, v.y - g, g)) { let k = 0; while (bodyHit(v.x, v.y - g, g) && k++ < 40) v.y -= g; }
  if (v.ammo < AMMO) { v.rl += dt; if (v.rl >= RELOAD) { v.rl = 0; v.ammo++; } } else v.rl = 0;
  v.onG = !!footHit(v.x, v.y + g, g);
  // yatay
  const target = v.move * SPEED;
  const acc = v.onG ? (target * v.vx < 0 || Math.abs(target) < Math.abs(v.vx) ? 1000 : 700) : 260;   // kademeli hızlanma, daha güçlü fren
  if (v.vx < target) v.vx = Math.min(target, v.vx + acc * dt); else if (v.vx > target) v.vx = Math.max(target, v.vx - acc * dt);
  if (Math.abs(v.vx) > 1) {
    const nx = Math.max(10, Math.min(W - 10, v.x + v.vx * dt));
    const maxStep = v.onG ? Math.abs(nx - v.x) * 1.3 + 1 : 0;   // en fazla ~52° yokuş
    let ok = false;
    for (let s = 0; s <= maxStep + 0.01; s += 0.5) { const ty = v.y - g * s; if (!bodyHit(nx, ty, g)) { v.x = nx; v.y = ty; ok = true; break; } }
    if (!ok) { v.vx = 0; v.blocked += dt; } else v.blocked = 0;
    v.wheel += v.vx * dt / 12;
  }
  // tavanda: enerji azalır; yerde dolar
  if (g < 0) { v.en -= dt / 6; if (v.en <= 0) { v.en = 0; v.grav = 1; v.vy = 60; v.y += 2; } }
  else if (v.onG) v.en = Math.min(1, v.en + dt / 4);
  // dikey
  if (v.onG && v.vy * g >= 0) { v.vy = 0; }
  else {
    v.vy += GRAV * g * dt * (v.vy * g > 0 ? FALL_G : 1);
    if (v.vy * g > FALL_MAX) v.vy += (FALL_MAX * g - v.vy) * Math.min(1, dt * 6);   // yumuşakça sınıra yaklaşır
    if (v.vy * g < -800) v.vy = -800 * g;
    const ny = v.y + v.vy * dt;
    if (v.vy * g > 0) {
      const steps = Math.ceil(Math.abs(ny - v.y)) + 1; let y = v.y, landed = false;
      for (let k = 0; k < steps; k++) { if (footHit(v.x, y + g, g)) { landed = true; break; } y += g * Math.min(1, Math.abs(ny - y)); }
      v.y = y; if (landed) { land(v, Math.abs(v.vy)); v.vy = 0; v.onG = true; v.jumping = false; }
    } else {
      if (headHit(v.x, ny, g)) {
        if (g > 0 && v.en > 0.25 && v.jumping) {  // yapışkan tekerlek: tavana yapış
          let y = ny - 44; let k = 0; while (S(v.x, y) && k++ < 30) y++;
          v.y = y; v.grav = -1; v.vy = 0; v.ang = 0; addFeedOnce(v);
        } else v.vy = 0;
      } else v.y = ny;
    }
  }
  // inişte zemine yapış (yokuş aşağı)
  if (!v.onG && Math.abs(v.vy) < 120) { for (let s = 1; s <= 8; s++) { if (footHit(v.x, v.y + g * s, g)) { v.y += g * (s - 1); if (Math.abs(v.vy) > 60) land(v, Math.abs(v.vy)); v.onG = true; v.vy = 0; break; } } }
  // eğim
  const yl = groundAt(v.x - 22, v.y, g), yr = groundAt(v.x + 22, v.y, g);
  let ta = 0; if (yl != null && yr != null) ta = Math.atan2(yr - yl, 44) * g;
  let rate = 8;
  if (!v.onG) {   // havada: burun gidiş yönüne göre kalkar/iner
    const dir = Math.abs(v.vx) > 20 ? Math.sign(v.vx) : v.face;
    const air = g > 0 ? Math.atan2(v.vy, Math.abs(v.vx) + 260) * 0.55 * dir : 0;
    const near = yl != null && yr != null;   // yere yaklaşınca zemine hizalan
    ta = near ? ta : air; rate = near ? 10 : 3.5;
  }
  v.ang += (Math.max(-0.9, Math.min(0.9, ta)) - v.ang) * Math.min(1, dt * rate);
  // süspansiyon yayı
  v.susV += (-260 * v.sus - 16 * v.susV) * dt; v.sus += v.susV * dt;
  if (v.sus > 7) { v.sus = 7; v.susV = Math.min(0, v.susV); } else if (v.sus < -4) { v.sus = -4; v.susV = Math.max(0, v.susV); }
  if (v.y < 60 && v.vy < 0) v.vy *= 0.85;   // dünyanın tavanı
  // tehlike
  if (v.y - g * 20 > hazardY + 6 || v.y > H + 60) kill(v, null, 'hz');
  v.cool -= dt; v.flash = Math.max(0, v.flash - dt);
}
function addFeedOnce() {}
function land(v, sp) { // iniş: yaylar sıkışır, toz kalkar
  v.susV += Math.min(sp, 800) * 0.09;
  if (sp > 280) { const n = Math.min(14, Math.round(sp / 60)), dc = LV === 'yesil' ? 'rgba(140,120,190,0.6)' : LV === 'gok' ? 'rgba(160,170,210,0.6)' : 'rgba(150,140,160,0.6)';
    for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1; parts.push({ x: v.x + sd * (20 + rnd() * 10), y: v.y - v.grav * 2, vx: sd * (40 + rnd() * 90), vy: -v.grav * (10 + rnd() * 40), l: 0.35 + rnd() * 0.3, c: dc, r: 2.5 + rnd() * 2.5, smoke: 1 }); } }
}

function fire(v) {
  if (v.cool > 0 || v.ammo <= 0 || !v.alive) return false;
  v.ammo--; v.cool = 0.3;
  const pv = pivot(v);
  const c = Math.cos(v.aim), s = Math.sin(v.aim);
  shells.push({ x: pv.x + c * 26, y: pv.y + s * 26, vx: c * SHELL_V, vy: s * SHELL_V, o: v, t: 0 });
  if (!v.onG && v.grav > 0) {   // havada geri tepme: aşağı atınca yukarı taşır
    v.vx = Math.max(-420, Math.min(420, v.vx - c * RECOIL * 0.5));
    if (s > 0.15) { v.vy = Math.max(-700, Math.min(v.vy, 0) * 0.4 - RECOIL * s); v.jumping = true; v.susV -= 40; }
    else v.vy -= s * RECOIL * 0.35;
  }
  for (let i = 0; i < 8; i++) parts.push({ x: pv.x + c * 28, y: pv.y + s * 28, vx: c * 140 + (rnd() - 0.5) * 120, vy: s * 140 + (rnd() - 0.5) * 120, l: 0.3, c: i % 2 ? '#FFE9A8' : '#C9C3D8', r: 3 + rnd() * 2 });
  return true;
}
function pivot(v) { // taret noktası (dünya)
  const g = v.grav; const lx = (v.tx || -21) * v.face, ly = (v.ty || -48) + (v.sus || 0);
  const c = Math.cos(v.ang), s = Math.sin(v.ang);
  const yy = ly * g;
  return { x: v.x + lx * c - yy * s, y: v.y + lx * s + yy * c };
}

function explode(x, y, owner) {
  carve(x, y, BLAST);
  for (let i = 0; i < 22; i++) { const a = rnd() * 7, sp = 80 + rnd() * 260; parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, l: 0.5 + rnd() * 0.5, c: i % 3 ? (LV === 'volkan' ? '#3D3346' : ISL[LV].b2) : '#FFB347', r: 2 + rnd() * 3, g: 1 }); }
  parts.push({ x: x, y: y, vx: 0, vy: 0, l: 0.25, c: '#FFE9A8', r: BLAST, boom: 1 });
  trucks.forEach((v) => {
    if (!v.alive) return;
    const cx = v.x, cy = v.y - v.grav * 22; const d = Math.hypot(cx - x, cy - y);
    const R = BLAST + 50;
    if (d < R) {
      const f = 1 - d / R;
      if (d < BLAST + 26) { v.hp -= v === owner ? 2 : Math.round(8 + 14 * (1 - d / (BLAST + 26))); v.flash = 0.2; }
      let nx = (cx - x) / (d || 1), ny = (cy - y) / (d || 1);
      if (ny * v.grav < 0.2) { ny -= v.grav * 0.6; const l = Math.hypot(nx, ny); nx /= l; ny /= l; }   // alttan gelen patlama yukarı fırlatır
      if (owner && owner !== v) { v.lastBy = owner; v.lastT = time; } else if (owner === v) v.selfT = time;
      const imp = PUSH * Math.sqrt(f) * (v === owner ? 1 : 0.55);   // rakibin roketi daha az iter
      v.vx = Math.max(-420, Math.min(420, v.vx + nx * imp));
      v.vy = Math.max(-700, Math.min(700, v.vy + ny * imp));
      v.susV -= 60 * Math.sqrt(f);   // kalkışta yaylar açılır
      v.onG = false;
      if (ny * v.grav < 0) v.jumping = true;                          // havaya kalktı: tavana çarparsa yapışır
      if (v.grav < 0 && ny > 0.3) { v.grav = 1; v.jumping = false; }  // tavandayken aşağı itildi: kopar
      if (v.hp <= 0) kill(v, owner, 'shot');
    }
  });
}
function kill(v, by, how) {
  if (!v.alive) return;  v.alive = false; v.hp = 0;
  for (let i = 0; i < 30; i++) { const a = rnd() * 7, sp = 60 + rnd() * 220; parts.push({ x: v.x, y: v.y - 20 * v.grav, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 100, l: 0.8 + rnd() * 0.6, c: i % 2 ? v.col : '#1B1630', r: 2 + rnd() * 3, g: 1 }); }
  let msg;
  const self = (how === 'hz' && time - (v.selfT || -9) < 4) || by === v;
  if (how === 'hz' && v.lastBy && time - v.lastT < 4 && v.lastBy.alive) { by = v.lastBy; how = 'push'; }
  if (by && by !== v && (how === 'shot' || how === 'push')) { by.kills++; if (!by.bot) kills++; msg = how === 'push' ? by.name + ' → ' + v.name + ' (itildi)' : by.name + ' → ' + v.name; }
  else if (by === v) msg = v.name + ' kendini vurdu'; else msg = v.name + ' ' + LEVELS[LV].death;
  deathStats[how + (self ? '-kendi' : '')] = (deathStats[how + (self ? '-kendi' : '')] || 0) + 1;
  feed.unshift({ t: 4, m: msg }); if (feed.length > 4) feed.pop();
}

// ---- botlar ----
function clearLine(x0, y0, x1, y1) { // arada ada var mı? (botlar duvarın arkasındakine ateş etmesin)
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 10);
  for (let k = 2; k < n - 1; k++) { const t = k / n; if (S(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false; }
  return true;
}
function groundBelow(x, y) { for (let yy = y + 4; yy < hazardY - 20; yy += 6) if (S(x, yy)) return true; return false; }
function rocketJump(v, dir) { // altına, biraz arkasına roket at
  if (v.ammo <= 0 || v.cool > 0) return false;
  if (dir) v.face = dir;
  const pv = pivot(v), tx = v.x - dir * 16, ty = v.y + 4 * v.grav;   // aracın hemen arkasındaki zemin
  v.aim = Math.atan2(ty - pv.y, tx - pv.x);
  return fire(v);
}
function safeJump(v, dir) { // zıplamayı önceden dene: güvenle iniyor mu?
  if (v.ammo <= 0 || v.cool > 0) return false;
  let x = v.x, y = v.y, vx = dir * JUMP_VX, vy = -JUMP_VY; const dt = 1 / 30, tv = dir * SPEED;
  for (let k = 0; k < 75; k++) {
    vy += GRAV * dt * (vy > 0 ? FALL_G : 1); if (vy > FALL_MAX) vy = FALL_MAX; vx += Math.max(-260 * dt, Math.min(260 * dt, tv - vx)); x += vx * dt; y += vy * dt;
    if (x < 10 || x > W - 10 || y > hazardY - 15) return false;
    if (vy < 0 && headHit(x, y, 1)) return v.en > 0.5;
    if (vy > 0 && footHit(x, y, 1)) return true;
    if (bodyHit(x, y - 6, 1)) vx = 0;
  }
  return false;
}
function botThink(v, dt) {
  v.think -= dt;
  const alive = trucks.filter((o) => o.alive && o !== v);
  if (!alive.length) { v.move = 0; return; }
  let tgt = null, bd = 1e9; alive.forEach((o) => { const d = Math.hypot(o.x - v.x, o.y - v.y) * (o.bot ? 1 : 1.1); if (d < bd) { bd = d; tgt = o; } });
  const dx = tgt.x - v.x, adx = Math.abs(dx);
  if (v.think <= 0) {
    v.think = 0.4 + rnd() * 0.5;
    if (adx > 520) v.want = Math.sign(dx); else if (adx < 180) v.want = -Math.sign(dx); else v.want = rnd() < 0.35 ? (rnd() < 0.5 ? -1 : 1) : 0;
    if (hazardY - v.y < 90 && v.grav > 0) v.want = v.want || (rnd() < 0.5 ? -1 : 1);
  }
  if (v.x < 160) v.want = 1; else if (v.x > W - 160) v.want = -1;
  let mv = v.want;
  if (v.grav > 0 && v.onG) {
    // uçurum kontrolü: önünde zemin yoksa ya güvenli atla ya da dur
    if (mv !== 0) {
      const fx = v.x + mv * 34; let ground = false;
      for (let s = -20; s < 60; s += 4) if (S(fx, v.y + s)) { ground = true; break; }
      if (!ground) {
        if (v.jumpT <= 0 && (Math.sign(dx) === mv || hazardY - v.y < 120) && safeJump(v, mv) && rocketJump(v, mv)) { v.jumpT = 1.2; v.aimHold = 0.25; }
        else { mv = 0; v.want = 0; }
      }
    }
    if (v.blocked > 0.3 && v.jumpT <= 0) { v.blocked = 0; if (safeJump(v, mv) && rocketJump(v, mv)) { v.jumpT = 1; v.aimHold = 0.25; } else v.want = -v.want; }
    if (v.jumpT <= 0 && v.ammo >= 2 && rnd() < 0.003 && safeJump(v, mv) && rocketJump(v, mv)) { v.jumpT = 1.5; v.aimHold = 0.25; }
  } else if (v.grav > 0 && !v.onG) {
    // havada: altında zemin yoksa yön değiştir
    if (!groundBelow(v.x + mv * 30, v.y)) {
      const alt = [mv, -mv, 1, -1].find((d) => { for (let ax = 60; ax <= 360; ax += 60) if (groundBelow(v.x + d * ax, v.y - 120)) return true; return false; });
      mv = alt === undefined ? 0 : alt;
      if (v.vy > 120 && v.ammo > 0 && v.cool <= 0 && !groundBelow(v.x + v.vx * 0.5, v.y)) { v.aim = Math.PI / 2 + mv * 0.45; fire(v); v.aimHold = 0.25; }
    }
  } else if (v.grav < 0) {
    // tavanda: aşağısı güvenli olan yere git, sonra bırak
    const safe = groundBelow(v.x, v.y);
    if ((v.en < 0.4 || rnd() < 0.004) && safe) { v.grav = 1; v.vy = 60; }
    else if (v.en < 0.4 && !safe) { const d = [1, -1].find((k) => { for (let ax = 40; ax < 400; ax += 40) if (groundBelow(v.x + k * ax, v.y)) return true; return false; }); mv = d || mv; }
    if (v.blocked > 0.3) { v.want = -v.want; v.blocked = 0; }
  }
  v.jumpT -= dt;
  v.move = mv;
  if (Math.abs(v.vx) > 30) v.face = Math.sign(v.vx);
  v.aimHold = Math.max(0, (v.aimHold || 0) - dt); v.atk -= dt;
  if (v.aimHold > 0) return;
  if (Math.abs(v.vx) <= 30) v.face = Math.cos(v.aim) >= 0 ? 1 : -1;
  // nişan: balistik açı + hata payı
  const pv = pivot(v); const tx = tgt.x + tgt.vx * 0.35, ty = tgt.y - tgt.grav * 22;
  const X = tx - pv.x, Y = -(ty - pv.y), vv = SHELL_V, gg = SHELL_G;
  const disc = vv ** 4 - gg * (gg * X * X + 2 * Y * vv * vv);
  let a;
  if (disc >= 0) { const th = Math.atan((vv * vv - Math.sqrt(disc)) / (gg * Math.abs(X || 1))); a = X >= 0 ? -th : Math.PI + th; }
  else a = X >= 0 ? -Math.PI / 4 : -3 * Math.PI / 4;
  if (v.think > 0.85 || !v.err) v.err = (rnd() - 0.5) * 0.5; a += v.err;
  let da = Math.atan2(Math.sin(a - v.aim), Math.cos(a - v.aim)); v.aim += da * Math.min(1, dt * 6);
  // bir roketi zıplamak için sakla
  if (v.atk <= 0 && adx < 650 && clearLine(pv.x, pv.y, tgt.x, tgt.y - tgt.grav * 22) && bd > 110 && Math.abs(da) < 0.2 && (v.ammo >= 2 || rnd() < 0.3)) { if (fire(v)) v.atk = 3.2 + rnd() * 3; }
}

// ---- girdi ----
const keys = {}; let mouse = null, aimTouch = null, touchUI = false;
window.addEventListener('keydown', (e) => { keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (state === 'play' && (e.code === 'KeyF' || e.code === 'Space') && !e.repeat) fire(trucks[0]); if (state === 'play' && (e.code === 'KeyS' || e.code === 'ArrowDown')) drop(); });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
cv.addEventListener('mousemove', (e) => { mouse = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('mousedown', (e) => { if (state === 'play' && e.button === 0) { mouse = { x: e.clientX, y: e.clientY }; fire(trucks[0]); } });
function drop() { const v = trucks[0]; if (v && v.alive && v.grav < 0) { v.grav = 1; v.vy = 60; v.jumping = false; } }
// sol: sürüş joystiği (yatay sür, tavandayken aşağı çek = bırak)
const mstick = document.getElementById('mstick'), mknob = document.getElementById('mknob');
let moveTouch = null;
function moveM(e) {
  const r = mstick.getBoundingClientRect(); let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(x, y), m = 42; if (d > m) { x *= m / d; y *= m / d; }
  moveTouch = { x: x / m, y: y / m }; mknob.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  if (moveTouch.y > 0.75 && Math.abs(moveTouch.x) < 0.5) drop();
}
mstick.addEventListener('pointerdown', (e) => { e.preventDefault(); touchUI = true; mstick.setPointerCapture(e.pointerId); moveM(e); });
mstick.addEventListener('pointermove', (e) => { if (moveTouch) moveM(e); });
const relM = () => { moveTouch = null; mknob.style.transform = ''; };
mstick.addEventListener('pointerup', relM); mstick.addEventListener('pointercancel', relM);
const stick = document.getElementById('stick'), knob = document.getElementById('knob');
stick.addEventListener('pointerdown', (e) => { e.preventDefault(); touchUI = true; stick.setPointerCapture(e.pointerId); aimTouch = { x: 0, y: 0 }; moveStick(e); });
stick.addEventListener('pointermove', (e) => { if (aimTouch) moveStick(e); });
const relStick = () => { if (aimTouch && Math.hypot(aimTouch.x, aimTouch.y) > 12) fire(trucks[0]); aimTouch = null; knob.style.transform = ''; };
stick.addEventListener('pointerup', relStick); stick.addEventListener('pointercancel', () => { aimTouch = null; knob.style.transform = ''; });
function moveStick(e) {
  const r = stick.getBoundingClientRect(); let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(x, y), m = 40; if (d > m) { x *= m / d; y *= m / d; }
  aimTouch = { x: x, y: y }; knob.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  if (d > 8 && trucks[0]) trucks[0].aim = Math.atan2(y, x);
}

function playerInput() {
  const v = trucks[0]; if (!v.alive) return;
  let m = 0;
  if (keys.KeyA || keys.ArrowLeft) m -= 1;
  if (keys.KeyD || keys.ArrowRight) m += 1;
  if (moveTouch) { const mx = moveTouch.x; m = Math.abs(mx) < 0.2 ? 0 : Math.sign(mx) * Math.min(1, (Math.abs(mx) - 0.2) / 0.6); }
  v.move = m;
  if (mouse && !touchUI) { const wx = mouse.x / scale + camX, wy = mouse.y / scale + camY; const pv = pivot(v); v.aim = Math.atan2(wy - pv.y, wx - pv.x); }
  if (m !== 0) v.face = m > 0 ? 1 : -1; else if (Math.abs(v.vx) > 30) v.face = Math.sign(v.vx);
}

// ---- oyun akışı ----
const $ = (id) => document.getElementById(id);
const UI = ['hud', 'feed', 'bars', 'ammo', 'ctlL', 'ctlR'];
function start(lv) {
  LV = lv; seed = Math.floor(Math.random() * 999999);
  map = buildMap(seed);
  drawBackground(); drawTerrain();
  trucks = map.spots.slice(0, PLAYERS).map((sp, i) => newTruck(i, sp));
  shells = []; parts = []; feed = []; hazardY = SEA; time = 0; kills = 0; endTimer = 0;
  state = 'play';
  $('menu').classList.add('hide'); $('end').classList.add('hide');
  UI.forEach((id) => $(id).classList.remove('hide'));
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  $('ctlL').classList.toggle('hide', !coarse); $('ctlR').classList.toggle('hide', !coarse);
  const v = trucks[0]; camX = v.x - SW / scale / 2; camY = v.y - VIEW_H * 0.6;
}
document.querySelectorAll('.lvl').forEach((b) => b.addEventListener('click', () => start(b.dataset.lv)));
$('again').addEventListener('click', () => start(LV));
// ---- mağaza ----
function altinYaz() { document.querySelectorAll('.coinv').forEach((e) => (e.textContent = kayit.altin)); }
const shopGrid = $('shopGrid'), shopCv = [];
function shopBuild() {
  shopGrid.innerHTML = ARAC.D.map(([n, s], i) => '<section class="sc"><canvas width="360" height="200" aria-label="' + n + '"></canvas><b><i>' + String(i + 1).padStart(2, '0') + '</i>' + n + '</b><small>' + s + '</small><button type="button" class="buy" data-i="' + i + '"></button></section>').join('');
  shopGrid.querySelectorAll('canvas').forEach((c) => shopCv.push(c));
  $('swatches').innerHTML = COLS.map((c, i) => '<button type="button" class="sw" data-r="' + i + '" aria-label="Renk ' + (i + 1) + '" style="background:' + c + '"></button>').join('');
}
function shopDraw() {
  const col = COLS[kayit.renk];
  shopCv.forEach((cv, i) => {
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 360, 200);
    c.fillStyle = '#3B2F5C'; c.fillRect(0, 168, 360, 32); c.fillStyle = '#7C84AA'; c.fillRect(0, 166, 360, 3);
    c.translate(188, 166); c.scale(2.1, 2.1); ARAC.drawRover(c, ARAC.D[i][2], col, 0.3, -0.35);
  });
  shopGrid.querySelectorAll('.buy').forEach((b) => {
    const i = +b.dataset.i, own = kayit.sahip.includes(i), price = ARAC.PRICES[i];
    b.className = 'buy' + (kayit.secili === i ? ' on' : own ? ' own' : kayit.altin < price ? ' no' : '');
    b.textContent = kayit.secili === i ? 'KULLANILIYOR' : own ? 'KULLAN' : price + ' ALTIN';
  });
  $('swatches').querySelectorAll('.sw').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.r === kayit.renk));
  altinYaz();
}
let shopFrom = 'menu';
function openShop(from) { shopFrom = from; $(from).classList.add('hide'); $('shop').classList.remove('hide'); if (!shopCv.length) shopBuild(); shopDraw(); }
shopGrid.addEventListener('click', (e) => {
  const b = e.target.closest('.buy'); if (!b) return;
  const i = +b.dataset.i, price = ARAC.PRICES[i];
  if (kayit.sahip.includes(i)) kayit.secili = i;
  else if (kayit.altin >= price) { kayit.altin -= price; kayit.sahip.push(i); kayit.secili = i; }
  else { $('shopMsg').textContent = 'Yeterli altının yok. Maç oynayarak altın kazan.'; return; }
  $('shopMsg').textContent = ''; kaydet(); shopDraw();
});
$('swatches').addEventListener('click', (e) => { const b = e.target.closest('.sw'); if (!b) return; kayit.renk = +b.dataset.r; kaydet(); shopDraw(); });
$('openShop').addEventListener('click', () => openShop('menu'));
$('endShop').addEventListener('click', () => openShop('end'));
$('shopBack').addEventListener('click', () => { $('shop').classList.add('hide'); $(shopFrom).classList.remove('hide'); });
altinYaz();

$('toMenu').addEventListener('click', () => { state = 'menu'; $('end').classList.add('hide'); $('menu').classList.remove('hide'); UI.forEach((id) => $(id).classList.add('hide')); });

function endGame(win) {
  state = 'end';
  const left = trucks.filter((t) => t.alive).length;
  $('endTitle').textContent = win ? 'ZAFER!' : 'ELENDİN';
  const place = win ? 1 : left + 1;
  const kazanc = 20 + kills * 15 + (place <= 10 ? 40 : 0) + (place <= 3 ? 60 : 0) + (win ? 200 : 0);
  kayit.altin += kazanc; kaydet(); altinYaz();
  $('endText').textContent = win ? trucks.length + ' araç arasında son ayakta kalan sensin. Leş: ' + kills + '.' : 'Sıralaman: ' + place + '. / ' + trucks.length + ' · Leş: ' + kills + '.';
  $('endGain').textContent = '+' + kazanc + ' ALTIN';
  $('end').classList.remove('hide');
}

function update(dt) {
  time += dt;
  if (time > HZ_START) hazardY = Math.max(H * 0.3, hazardY - dt * 7);
  if (state === 'play' || state === 'end') {
    if (state === 'play') playerInput();
    trucks.forEach((v) => { if (v.alive && v.bot) botThink(v, dt); });
    const n = Math.ceil(dt / (1 / 120)), h = dt / n;
    for (let k = 0; k < n; k++) trucks.forEach((v) => { if (v.alive) updTruck(v, h); });
    // ekrandaki yükseklik: piksel basamaklarını yumuşat (fizik değişmez)
    const ks = 1 - Math.exp(-dt * 22);
    trucks.forEach((v) => { if (v.ry === undefined || Math.abs(v.y - v.ry) > 30 || !v.onG) v.ry = v.ry === undefined || Math.abs(v.y - v.ry) > 30 ? v.y : v.ry + (v.y - v.ry) * Math.min(1, ks * 2); else v.ry += (v.y - v.ry) * ks; });
  }
  // mermiler
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i]; s.t += dt; let hit = false;
    if (rnd() < 0.9) parts.push({ x: s.x - s.vx * 0.02, y: s.y - s.vy * 0.02, vx: (rnd() - 0.5) * 20, vy: -10 - rnd() * 15, l: 0.5 + rnd() * 0.3, c: 'rgba(210,204,224,0.55)', r: 2.5 + rnd() * 2, smoke: 1 });
    const n = Math.ceil(Math.hypot(s.vx, s.vy) * dt / 4);
    for (let k = 0; k < n && !hit; k++) {
      s.vy += SHELL_G * dt / n; s.x += s.vx * dt / n; s.y += s.vy * dt / n;
      if (S(s.x, s.y)) { hit = true; break; }
      for (const v of trucks) { if (!v.alive || (v === s.o && s.t < 0.12)) continue; if (Math.hypot(v.x - s.x, v.y - v.grav * 22 - s.y) < 24) { hit = true; break; } }
    }
    if (hit) { explode(s.x, s.y, s.o); shells.splice(i, 1); continue; }
    if (s.x < -100 || s.x > W + 100 || s.y > H + 100 || s.y > hazardY + 10) shells.splice(i, 1);
  }
  if (parts.length > 450) parts.splice(0, parts.length - 450);
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l -= dt; if (p.l <= 0) { parts.splice(i, 1); continue; } if (p.g) p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  feed.forEach((f) => (f.t -= dt)); feed = feed.filter((f) => f.t > 0);
  if (state === 'play') {
    const left = trucks.filter((t) => t.alive).length;
    if (!trucks[0].alive) { endTimer += dt; if (endTimer > 1.2) endGame(false); }
    else if (left === 1) { endTimer += dt; if (endTimer > 1) endGame(true); }
  }
  // kamera
  const vw = SW / scale;
  let focus = trucks[0].alive ? trucks[0] : trucks.find((t) => t.alive) || trucks[0];
  const fy = focus.ry === undefined ? focus.y : focus.ry;
  const tx = focus.x + Math.max(-60, Math.min(60, focus.vx * 0.25)) - vw / 2, ty = fy - VIEW_H * 0.58;
  camX += (tx - camX) * (1 - Math.exp(-dt * 5)); camY += (ty - camY) * (1 - Math.exp(-dt * 3));
  camY = Math.max(fy - VIEW_H * 0.78, Math.min(fy - VIEW_H * 0.32, camY));   // araç hep ekranın ortasında kalsın
  if (vw >= W) camX = (W - vw) / 2; else camX = Math.max(0, Math.min(W - vw, camX));
  camY = Math.max(0, Math.min(H - VIEW_H, camY));
}

// ---- çizim ----
// ---- araç çizimi: tasarımlar arac.js içinde (ARAC), burada önceden çizilmiş katmanlar kullanılır ----
const WX = 23, WY = -15;                                 // tekerlek merkezleri (çarpışma ile aynı)
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(h, t, f) { const a = hexRGB(h), b = hexRGB(t); return 'rgb(' + a.map((c, i) => Math.round(c + (b[i] - c) * f)).join(',') + ')'; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const INK = '#1B1630';

function drawTruck(v) { // fizik konumunu bozmadan yumuşatılmış yükseklikte çiz
  const y0 = v.y; if (v.ry !== undefined) v.y = v.ry; drawTruck0(v); v.y = y0;
}
function drawTruck0(v) {
  const g = v.grav, k = ARAC.katman(v.skin, v.col), WR = k.wr;
  if (v.onG && g > 0) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(v.x, v.y + 1, 40, 4, v.ang, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.ang); ctx.scale(v.face, g);
  if (Math.abs(v.vx) > 40 || !v.onG) { ctx.save(); ctx.translate(0, v.sus); ARAC.alev(ctx, k.d, time * 1.3 + v.i); ctx.restore(); }
  ctx.drawImage(k.body, k.BX, k.BY + v.sus, k.BW, k.BH);
  if (v.flash > 0) { ctx.globalAlpha = v.flash * 3; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(k.body, k.BX, k.BY + v.sus, k.BW, k.BH); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  [-WX, WX].forEach((wx) => {
    if (g < 0) { ctx.save(); ctx.shadowColor = '#5EEAD4'; ctx.shadowBlur = 10; ctx.strokeStyle = 'rgba(94,234,212,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(wx, WY, WR + 2.5, 0, 7); ctx.stroke(); ctx.restore(); }
    ctx.save(); ctx.translate(wx, WY); ctx.rotate(v.wheel * v.face); ctx.drawImage(k.wheel, -WR - 3, -WR - 3, (WR + 3) * 2, (WR + 3) * 2); ctx.restore();
  });
  if (k.fair) ctx.drawImage(k.fair, k.BX, k.BY + v.sus * 0.5, k.BW, k.BH);
  ctx.restore();
  // taret + namlu
  const pv = pivot(v), ca = Math.cos(v.aim), sa = Math.sin(v.aim);
  ctx.save(); ctx.translate(pv.x, pv.y); ctx.rotate(v.aim);
  ctx.fillStyle = INK; rr(ctx, -1, -4, 31, 8, 2.5); ctx.fill();
  ctx.fillStyle = '#C9CFDB'; rr(ctx, 1, -2, 23, 4, 1.5); ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(pv.x, pv.y, 8, 0, 7); ctx.fill();
  ctx.fillStyle = v.col; ctx.beginPath(); ctx.arc(pv.x, pv.y, 5.5, 0, 7); ctx.fill();
  // isim + can
  const ly = g > 0 ? v.y - 80 : v.y + 76;
  ctx.font = '800 11px "Exo 2", sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,9,22,0.75)'; ctx.strokeText(v.name, v.x, ly);
  ctx.fillStyle = v.bot ? '#FFFFFF' : '#FFC531'; ctx.fillText(v.name, v.x, ly);
  ctx.fillStyle = 'rgba(12,9,22,0.7)'; rr(ctx, v.x - 25, ly + 4, 50, 6, 3); ctx.fill();
  ctx.fillStyle = v.hp < 35 ? '#FF5A1F' : '#7CE07A'; rr(ctx, v.x - 24, ly + 5, Math.max(2, 48 * Math.max(0, v.hp) / 100), 4, 2); ctx.fill();
  if (g < 0) { ctx.fillStyle = 'rgba(12,9,22,0.7)'; rr(ctx, v.x - 25, ly + 12, 50, 6, 3); ctx.fill(); ctx.fillStyle = '#5EEAD4'; rr(ctx, v.x - 24, ly + 13, Math.max(2, 48 * v.en), 4, 2); ctx.fill(); }
}
function drawRocket(s) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx));
  ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.moveTo(-6, -2.5); ctx.lineTo(-13 - rnd() * 5, 0); ctx.lineTo(-6, 2.5); ctx.fill();
  ctx.fillStyle = INK; rr(ctx, -8, -3.6, 17, 7.2, 3); ctx.fill();
  ctx.fillStyle = '#F2F4F8'; rr(ctx, -6.5, -2.2, 11, 4.4, 2); ctx.fill();
  ctx.fillStyle = s.o.col; ctx.fillRect(-1.5, -2.2, 2.5, 4.4);
  ctx.fillStyle = '#E5484D'; ctx.beginPath(); ctx.arc(5, 0, 2.2, 0, 7); ctx.fill();
  ctx.restore();
}
function drawHazard() {
  const y = hazardY, t = time;
  const x0 = Math.max(0, Math.floor(camX / 20) * 20 - 20), x1 = Math.min(W, camX + SW / scale + 40);
  const wave = (x) => y + Math.sin(x * 0.02 + t * 2) * 5 + Math.sin(x * 0.007 - t) * 4;
  ctx.beginPath(); ctx.moveTo(x0, H + 200);
  for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, wave(x));
  ctx.lineTo(x1, H + 200); ctx.closePath();
  const g = ctx.createLinearGradient(0, y - 10, 0, y + 90);
  if (LV === 'volkan') { g.addColorStop(0, '#FFD27A'); g.addColorStop(0.25, '#FF5A1F'); g.addColorStop(1, '#9E1B0C'); }
  else if (LV === 'yesil') { g.addColorStop(0, '#D8FF8A'); g.addColorStop(0.25, '#58E04A'); g.addColorStop(1, '#0E4A2A'); }
  else { g.addColorStop(0, 'rgba(120,70,220,0.55)'); g.addColorStop(0.3, 'rgba(40,16,90,0.92)'); g.addColorStop(1, '#07031A'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = LV === 'volkan' ? '#FFF1C2' : LV === 'yesil' ? '#F0FFD0' : '#C9A8FF'; ctx.lineWidth = 2.5;
  ctx.beginPath(); for (let x = x0; x <= x1; x += 20) { x > x0 ? ctx.lineTo(x, wave(x)) : ctx.moveTo(x, wave(x)); } ctx.stroke();
  // kabarcıklar / kıvılcımlar
  ctx.fillStyle = LV === 'volkan' ? 'rgba(255,220,140,0.8)' : LV === 'yesil' ? 'rgba(220,255,170,0.8)' : 'rgba(210,190,255,0.8)';
  for (let x = Math.floor(x0 / 37) * 37; x < x1; x += 37) {
    const ph = (t * 0.7 + (x * 0.618) % 1) % 1, by = wave(x) + 30 - ph * 34, r = 1.5 + ((x * 7) % 3);
    ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + x) * 3, by, r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawAimPreview(v) {
  const pv = pivot(v); let x = pv.x + Math.cos(v.aim) * 30, y = pv.y + Math.sin(v.aim) * 30, vx = Math.cos(v.aim) * SHELL_V, vy = Math.sin(v.aim) * SHELL_V;
  ctx.fillStyle = 'rgba(255,233,168,0.8)';
  for (let i = 0; i < 26; i++) { for (let k = 0; k < 3; k++) { vy += SHELL_G * 0.012; x += vx * 0.012; y += vy * 0.012; } if (S(x, y)) break; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); }
}
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1B1630'; ctx.fillRect(0, 0, SW, SH);
  if (!map) return;
  ctx.setTransform(DPR * scale, 0, 0, DPR * scale, -camX * DPR * scale, -camY * DPR * scale);
  { // sadece görünen bölgeyi çiz
    const sx = Math.max(0, Math.floor(camX) - 2), sy = Math.max(0, Math.floor(camY) - 2);
    const sw = Math.min(W - sx, Math.ceil(SW / scale) + 6), sh = Math.min(H - sy, Math.ceil(VIEW_H) + 6);
    if (sw > 0 && sh > 0) { ctx.drawImage(bgCv, sx, sy, sw, sh, sx, sy, sw, sh); ctx.drawImage(terrCv, sx, sy, sw, sh, sx, sy, sw, sh); }
  }
  const me = trucks[0];
  if (state === 'play' && me.alive && (aimTouch || (mouse && !touchUI))) drawAimPreview(me);
  trucks.forEach((v) => v.alive && drawTruck(v));
  ctx.fillStyle = '#1B1630';
  shells.forEach(drawRocket);
  parts.forEach((p) => { ctx.globalAlpha = Math.min(1, p.l * 3); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.boom ? p.r * (1.4 - p.l * 2) : p.smoke ? p.r * (1.8 - p.l) : p.r, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;
  drawHazard();
}
let lastHud = '';
const pips = [0, 1, 2].map((k) => document.getElementById('am' + k));
function hud() {
  if (state === 'menu' || !trucks.length) return;
  const left = trucks.filter((t) => t.alive).length, me = trucks[0];
  const rem = Math.max(0, Math.ceil(HZ_START - time));
  const hzText = rem > 0 ? LEVELS[LV].hz + ' <b>0:' + String(rem).padStart(2, '0') + '</b>' : LEVELS[LV].hz + ' <b>!</b>';
  const key = left + '|' + hzText + '|' + kills + '|' + feed.map((f) => f.m).join(',');
  if (key !== lastHud) {
    lastHud = key;
    $('left').textContent = left + ' KALDI'; $('hz').innerHTML = hzText; $('kills').textContent = 'LEŞ ' + kills;
    const fd = $('feed'); fd.textContent = ''; feed.forEach((f) => { const d = document.createElement('div'); d.textContent = f.m; fd.appendChild(d); });
  }
  $('hpBar').style.width = Math.max(0, me.hp) + '%'; $('hpBar').style.background = me.hp < 35 ? '#FF5A1F' : '#7CE07A';
  $('enBar').style.width = Math.round(me.en * 100) + '%';
  for (let k = 0; k < AMMO; k++) pips[k].style.height = (k < me.ammo ? 100 : k === me.ammo ? Math.round(me.rl / RELOAD * 100) : 0) + '%';
  const at = me.ammo > 0 ? String(me.ammo) : '…'; if (knob.textContent !== at) knob.textContent = at;
  knob.classList.toggle('empty', me.ammo === 0);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
  if (state !== 'menu' && map) update(dt);
  render(); hud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__oyun = { get trucks() { return trucks; }, get state() { return state; }, rocketJump: rocketJump, deathStats: deathStats };
// menünün arkasında örnek bir harita göster
start('volkan'); state = 'menu'; UI.forEach((id) => $(id).classList.add('hide')); $('menu').classList.remove('hide');
trucks.forEach((t) => (t.bot = true));
const demo = () => { if (state === 'menu' && map) { trucks.forEach((v) => { if (v.alive) { botThink(v, 1 / 60); updTruck(v, 1 / 60); } }); shells.length = 0; } };
setInterval(demo, 1000 / 60);
})();
