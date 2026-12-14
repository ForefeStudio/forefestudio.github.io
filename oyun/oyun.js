// Kamyon Arena: 10 araçlık yandan görünüşlü savaş. Oyuncu 1 araç, kalan 9 araç bot.
(function () {
'use strict';
const W = 2400, H = 720, SEA = 660;
const VIEW_H = 430 / (parseFloat(new URLSearchParams(location.search).get('zoom')) || 1);               // ekranda görünen dünya yüksekliği
const GRAV = 1150, SPEED = 180, ACCEL = 1300;
const SHELL_V = 700, SHELL_G = 260, BLAST = 38;      // roket
const AMMO = 3, RELOAD = 1.7, PUSH = 1000;            // şarjör, roket başına yükleme süresi, patlama itişi
const JUMP_VX = 280, JUMP_VY = 690;                   // roketle zıplama (botların tahmini)
const NAMES = ['SEN', 'KUZGUN', 'GECE', 'BORA', 'TİLKİ', 'DUMAN', 'KIVILCIM', 'POYRAZ', 'KARTAL', 'YILDIZ'];
const COLS = ['#FFC531', '#4FC3F7', '#FF6FA8', '#7CE07A', '#B48CF2', '#FF8A3D', '#5EEAD4', '#F87171', '#A3E635', '#E5E7EB'];
const LEVELS = {
  volkan: { name: 'BÖLÜM 1 · VOLKAN', hz: 'LAV YÜKSELİYOR', sky: ['#140B1A', '#4A1A24', '#B8431F'], death: 'lava düştü' },
  yesil: { name: 'BÖLÜM 2 · YEŞİL ADALAR', hz: 'SU YÜKSELİYOR', sky: ['#2B2D5C', '#C2587A', '#FFB45A'], death: 'suya düştü' },
  gok: { name: 'BÖLÜM 3 · GÖKYÜZÜ', hz: 'BULUTLAR YÜKSELİYOR', sky: ['#3A5BA8', '#E58FA6', '#FFD7A8'], death: 'boşluğa düştü' }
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
let trucks = [], shells = [], parts = [], feed = [];
let hazardY = SEA, time = 0, state = 'menu', kills = 0, camX = 0, camY = 0, endTimer = 0;
const rnd = Math.random;

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const P = (d) => new Path2D(d);

function drawBackground() {
  bgCv = mk(W, H); const b = bgCv.getContext('2d'); const L = LEVELS[LV];
  const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, L.sky[0]); g.addColorStop(0.55, L.sky[1]); g.addColorStop(1, L.sky[2]);
  b.fillStyle = g; b.fillRect(0, 0, W, H);
  const ridge = (base, amp, col, a) => { b.globalAlpha = a; b.fillStyle = col; b.beginPath(); b.moveTo(-10, H); for (let x = -10; x < W + 120; x += 80 + rnd() * 60) b.lineTo(x, base - rnd() * amp); b.lineTo(W + 10, H); b.fill(); b.globalAlpha = 1; };
  if (LV === 'volkan') {
    [700, 1750].forEach((vx) => {
      b.fillStyle = 'rgba(107,90,110,0.3)'; for (let k = 0; k < 7; k++) { b.beginPath(); b.arc(vx + 30 + k * 30, 330 - k * 34, 32 + k * 7, 0, 7); b.fill(); }
      b.fillStyle = '#2A1820'; b.beginPath(); b.moveTo(vx - 260, 660); b.lineTo(vx - 50, 420); b.lineTo(vx, 400); b.lineTo(vx + 50, 420); b.lineTo(vx + 260, 660); b.fill();
      b.fillStyle = 'rgba(255,122,31,0.8)'; b.beginPath(); b.moveTo(vx - 8, 404); b.lineTo(vx + 6, 456); b.lineTo(vx + 16, 414); b.lineTo(vx + 28, 466); b.lineTo(vx + 36, 414); b.fill();
    });
    ridge(620, 90, '#2A1820', 0.8);
    for (let i = 0; i < 140; i++) { b.fillStyle = 'rgba(255,154,74,' + (0.4 + rnd() * 0.5) + ')'; b.beginPath(); b.arc(rnd() * W, rnd() * 630, 1 + rnd(), 0, 7); b.fill(); }
  } else if (LV === 'yesil') {
    b.fillStyle = 'rgba(255,210,122,0.85)'; b.beginPath(); b.arc(1200, 640, 140, 0, 7); b.fill();
    b.fillStyle = 'rgba(122,64,112,0.5)';
    for (let i = 0; i < 10; i++) { const x = rnd() * W, y = 60 + rnd() * 360, w = 50 + rnd() * 40; b.beginPath(); b.moveTo(x, y); b.lineTo(x + w, y); b.lineTo(x + w - 10, y + 12); b.lineTo(x + w / 2, y + 20); b.lineTo(x + 10, y + 12); b.fill(); }
    ridge(630, 100, '#5A3060', 0.7);
  } else {
    b.fillStyle = 'rgba(255,241,194,0.9)'; b.beginPath(); b.arc(1900, 90, 46, 0, 7); b.fill();
    for (let i = 0; i < 22; i++) cloud(b, rnd() * W, 60 + rnd() * 520, 0.6 + rnd() * 0.8, 'rgba(255,255,255,0.35)');
  }
}
function cloud(b, x, y, sc, col) { b.fillStyle = col; b.beginPath(); b.arc(x, y, 22 * sc, 0, 7); b.arc(x + 22 * sc, y - 10 * sc, 26 * sc, 0, 7); b.arc(x + 50 * sc, y, 20 * sc, 0, 7); b.fill(); b.beginPath(); b.ellipse(x + 25 * sc, y + 6 * sc, 46 * sc, 16 * sc, 0, 0, 7); b.fill(); }

function drawTerrain() {
  terrCv = mk(W, H); tctx = terrCv.getContext('2d');
  const t = tctx;
  map.isl.forEach((I) => {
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
      t.fillStyle = '#5A3D30'; t.fill(body);
      t.save(); t.clip(body);
      t.fillStyle = '#7E5A44'; t.fill(P(I.band1)); t.fillStyle = '#8A6448'; t.fill(P(I.band2));
      t.globalAlpha = 0.6; t.fillStyle = '#3E2A22'; t.fill(P(I.dotd));
      t.globalAlpha = 0.3; t.fillStyle = '#1B1630'; t.fill(P(I.shade));
      t.globalAlpha = 0.35; t.strokeStyle = '#1B1630'; t.lineWidth = 18; t.stroke(P(I.holerim)); t.globalAlpha = 1;
      t.restore();
      t.lineCap = 'round'; t.lineJoin = 'round';
      t.strokeStyle = '#2A1C16'; t.lineWidth = 3; t.stroke(P(I.holerim));
      t.strokeStyle = '#3F7A34'; t.lineWidth = 7; t.stroke(P(I.holefloor));
      t.strokeStyle = '#3E6A30'; t.lineWidth = 2; t.stroke(P(I.rootd));
      t.strokeStyle = '#3F7A34'; t.lineWidth = 12; t.stroke(P(I.topd));
      t.strokeStyle = '#5E9A44'; t.lineWidth = 5; t.stroke(P(I.topd2));
      t.globalAlpha = 0.7; t.strokeStyle = '#FFF1C2'; t.lineWidth = 1.5; t.stroke(P(I.topd3)); t.globalAlpha = 1;
      t.fillStyle = '#5E9A44'; t.fill(P(I.tuftd));
    }
  });
  if (LV !== 'volkan') map.trees.forEach((tr) => {
    t.save(); t.translate(tr.x, tr.y); t.scale(tr.s, tr.s);
    t.fillStyle = '#3E2A22'; t.fillRect(-2, -24, 4, 24);
    t.fillStyle = '#3F7A34'; t.beginPath(); t.arc(0, -26, 11, 0, 7); t.fill();
    t.fillStyle = '#4E8A3A'; t.beginPath(); t.arc(-6, -21, 8, 0, 7); t.fill();
    t.fillStyle = '#5E9A44'; t.beginPath(); t.arc(3, -32, 6, 0, 7); t.fill();
    t.restore();
  });
  // katı ızgara: sadece ada gövdeleri (süsler katı değil)
  const m = mk(W, H), mc = m.getContext('2d'); mc.fillStyle = '#000';
  map.isl.forEach((I) => mc.fill(P(I.d)));
  const px = mc.getImageData(0, 0, W, H).data;
  solid = new Uint8Array(W * H);
  for (let i = 0, j = 3; i < solid.length; i++, j += 4) solid[i] = px[j] > 100 ? 1 : 0;
}
function S(x, y) { x |= 0; y |= 0; if (x < 0 || x >= W || y < 0 || y >= H) return 0; return solid[y * W + x]; }

function carve(cx, cy, R) {
  const r2 = R * R;
  for (let y = Math.max(0, (cy - R) | 0); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, (cx - R) | 0); x <= Math.min(W - 1, cx + R); x++) { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy <= r2) solid[y * W + x] = 0; }
  tctx.save(); tctx.globalCompositeOperation = 'destination-out'; tctx.beginPath(); tctx.arc(cx, cy, R, 0, 7); tctx.fill();
  tctx.globalCompositeOperation = 'source-atop'; tctx.strokeStyle = LV === 'volkan' ? 'rgba(255,110,40,0.55)' : 'rgba(30,18,12,0.55)'; tctx.lineWidth = 7; tctx.beginPath(); tctx.arc(cx, cy, R + 2, 0, 7); tctx.stroke(); tctx.restore();
}

// ---- araçlar ----
function newTruck(i, sp) {
  return { i: i, name: NAMES[i], col: COLS[i], bot: i > 0, x: sp.x, y: sp.y - 2, vx: 0, vy: 0, grav: 1, onG: false, hp: 100, en: 1, alive: true,
    face: sp.x > W / 2 ? -1 : 1, aim: sp.x > W / 2 ? Math.PI + 0.5 : -0.5, ang: 0, wheel: 0, move: 0, cool: i ? 1 + rnd() * 2 : 0.3, blocked: 0, think: 0, kills: 0,
    want: 0, jumpT: 0, flash: 0, sus: 0, susV: 0, ammo: AMMO, rl: 0, atk: 1 + rnd() * 2 };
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
    v.vy += GRAV * g * dt;
    if (v.vy * g > 800) v.vy = 800 * g;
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
  // tehlike
  if (v.y - g * 20 > hazardY + 6 || v.y > H + 60) kill(v, null, 'hz');
  v.cool -= dt; v.flash = Math.max(0, v.flash - dt);
}
function addFeedOnce() {}
function land(v, sp) { // iniş: yaylar sıkışır, toz kalkar
  v.susV += Math.min(sp, 800) * 0.09;
  if (sp > 280) { const n = Math.min(14, Math.round(sp / 60)), dc = LV === 'gok' || LV === 'yesil' ? 'rgba(160,130,100,0.6)' : 'rgba(150,140,160,0.6)';
    for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1; parts.push({ x: v.x + sd * (20 + rnd() * 10), y: v.y - v.grav * 2, vx: sd * (40 + rnd() * 90), vy: -v.grav * (10 + rnd() * 40), l: 0.35 + rnd() * 0.3, c: dc, r: 2.5 + rnd() * 2.5, smoke: 1 }); } }
}

function fire(v) {
  if (v.cool > 0 || v.ammo <= 0 || !v.alive) return false;
  v.ammo--; v.cool = 0.3;
  const pv = pivot(v);
  const c = Math.cos(v.aim), s = Math.sin(v.aim);
  shells.push({ x: pv.x + c * 26, y: pv.y + s * 26, vx: c * SHELL_V, vy: s * SHELL_V, o: v, t: 0 });
  for (let i = 0; i < 8; i++) parts.push({ x: pv.x + c * 28, y: pv.y + s * 28, vx: c * 140 + (rnd() - 0.5) * 120, vy: s * 140 + (rnd() - 0.5) * 120, l: 0.3, c: i % 2 ? '#FFE9A8' : '#C9C3D8', r: 3 + rnd() * 2 });
  return true;
}
function pivot(v) { // taret noktası (dünya)
  const g = v.grav; const lx = -21 * v.face, ly = -48 + (v.sus || 0);
  const c = Math.cos(v.ang), s = Math.sin(v.ang);
  const yy = ly * g;
  return { x: v.x + lx * c - yy * s, y: v.y + lx * s + yy * c };
}

function explode(x, y, owner) {
  carve(x, y, BLAST);
  for (let i = 0; i < 22; i++) { const a = rnd() * 7, sp = 80 + rnd() * 260; parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, l: 0.5 + rnd() * 0.5, c: i % 3 ? (LV === 'volkan' ? '#3D3346' : '#7E5A44') : '#FFB347', r: 2 + rnd() * 3, g: 1 }); }
  parts.push({ x: x, y: y, vx: 0, vy: 0, l: 0.25, c: '#FFE9A8', r: BLAST, boom: 1 });
  trucks.forEach((v) => {
    if (!v.alive) return;
    const cx = v.x, cy = v.y - v.grav * 22; const d = Math.hypot(cx - x, cy - y);
    const R = BLAST + 50;
    if (d < R) {
      const f = 1 - d / R;
      if (d < BLAST + 26) { v.hp -= v === owner ? 4 : Math.round(12 + 30 * (1 - d / (BLAST + 26))); v.flash = 0.2; }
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
  if (how === 'hz' && v.lastBy && time - v.lastT < 4 && v.lastBy.alive) { by = v.lastBy; how = 'push'; }
  if (by && by !== v && (how === 'shot' || how === 'push')) { by.kills++; if (!by.bot) kills++; msg = how === 'push' ? by.name + ' → ' + v.name + ' (itildi)' : by.name + ' → ' + v.name; }
  else if (by === v) msg = v.name + ' kendini vurdu'; else msg = v.name + ' ' + LEVELS[LV].death;
  feed.unshift({ t: 4, m: msg }); if (feed.length > 4) feed.pop();
}

// ---- botlar ----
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
    vy += GRAV * dt; vx += Math.max(-260 * dt, Math.min(260 * dt, tv - vx)); x += vx * dt; y += vy * dt;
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
    if (!groundBelow(v.x + mv * 30, v.y)) { const alt = [-mv, 0, mv].find((d) => groundBelow(v.x + d * 60, v.y)); mv = alt === undefined ? 0 : alt; }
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
  if (v.think > 0.85 || !v.err) v.err = (rnd() - 0.5) * 0.34; a += v.err;
  let da = Math.atan2(Math.sin(a - v.aim), Math.cos(a - v.aim)); v.aim += da * Math.min(1, dt * 6);
  // bir roketi zıplamak için sakla
  if (v.atk <= 0 && adx < 900 && bd > 110 && Math.abs(da) < 0.2 && (v.ammo >= 2 || rnd() < 0.3)) { if (fire(v)) v.atk = 1.2 + rnd() * 1.6; }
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
const UI = ['hud', 'feed', 'bars', 'ctlL', 'ctlR'];
function start(lv) {
  LV = lv; seed = Math.floor(Math.random() * 999999);
  map = window.haritaUret(seed, LV);
  drawBackground(); drawTerrain();
  trucks = map.spots.slice(0, 10).map((sp, i) => newTruck(i, sp));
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
$('toMenu').addEventListener('click', () => { state = 'menu'; $('end').classList.add('hide'); $('menu').classList.remove('hide'); UI.forEach((id) => $(id).classList.add('hide')); });

function endGame(win) {
  state = 'end';
  const left = trucks.filter((t) => t.alive).length;
  $('endTitle').textContent = win ? 'ZAFER!' : 'ELENDİN';
  $('endText').textContent = win ? '10 araç arasında son ayakta kalan sensin. Leş: ' + kills + '.' : 'Sıralaman: ' + (left + 1) + '. / 10 · Leş: ' + kills + '.';
  $('end').classList.remove('hide');
}

function update(dt) {
  time += dt;
  if (time > 20) hazardY = Math.max(260, hazardY - dt * 5);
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
// ---- kamyon çizimi (önceden hazırlanmış katmanlar, yüksek çözünürlük) ----
const SPR = 4, BX = -50, BY = -64, BW = 100, BH = 56;   // gövde katmanı sınırları (dünya birimi)
const WR = 15, WX = 23, WY = -15;                       // tekerlek yarıçapı ve merkezleri
const sprites = {};
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(h, t, f) { const a = hexRGB(h), b = hexRGB(t); return 'rgb(' + a.map((c, i) => Math.round(c + (b[i] - c) * f)).join(',') + ')'; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function bodyPath() {
  const p = new Path2D();
  p.moveTo(-43, -27); p.lineTo(-43, -40); p.quadraticCurveTo(-43, -42, -41, -42); p.lineTo(-7, -42);
  p.lineTo(-3, -55); p.quadraticCurveTo(-2, -58, 1, -58); p.lineTo(15, -58); p.quadraticCurveTo(18, -58, 20, -55);
  p.lineTo(27, -44); p.lineTo(42, -41); p.quadraticCurveTo(47, -40, 47, -35); p.lineTo(47, -28);
  p.quadraticCurveTo(47, -24, 43, -24); p.lineTo(-40, -24); p.quadraticCurveTo(-43, -24, -43, -27); p.closePath();
  return p;
}
function makeBody(col) {
  const c = mk(BW * SPR, BH * SPR).getContext('2d');
  c.scale(SPR, SPR); c.translate(-BX, -BY); c.lineJoin = 'round'; c.lineCap = 'round';
  // şasi ve amortisörler
  c.fillStyle = '#1E1A2B'; rr(c, -34, -26, 68, 6, 2); c.fill();
  [-WX, WX].forEach((wx) => {
    c.save(); c.translate(wx, WY); c.rotate(wx < 0 ? 0.35 : -0.35);
    c.fillStyle = '#2B2638'; rr(c, -3, -16, 6, 16, 2); c.fill();
    c.strokeStyle = mix(col, '#FFFFFF', 0.15); c.lineWidth = 1.6; c.beginPath();
    for (let k = 0; k < 5; k++) { c.moveTo(-4.5, -15 + k * 3); c.lineTo(4.5, -13.5 + k * 3); } c.stroke();
    c.fillStyle = '#9AA3B5'; c.fillRect(-1.2, -18, 2.4, 6);
    c.restore();
  });
  // gövde
  const body = bodyPath();
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
  const g = c.createLinearGradient(0, -58, 0, -24);
  g.addColorStop(0, mix(col, '#FFFFFF', 0.45)); g.addColorStop(0.35, col); g.addColorStop(0.75, mix(col, '#000000', 0.3)); g.addColorStop(1, mix(col, '#000000', 0.55));
  c.fillStyle = g; c.fill(body); c.restore();
  c.save(); c.clip(body);
  // alt koyu bant (marşpiyel)
  c.fillStyle = 'rgba(20,16,32,0.55)'; c.fillRect(-45, -29, 95, 6);
  // yarış şeritleri
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(-45, -36, 95, 2.2);
  c.fillStyle = 'rgba(20,16,32,0.7)'; c.fillRect(-45, -33.2, 95, 1.2);
  // kasa içi (arka)
  c.fillStyle = mix(col, '#000000', 0.6); rr(c, -40, -42, 32, 3, 1); c.fill();
  // parlak üst yansıma
  const hl = c.createLinearGradient(0, -58, 0, -46); hl.addColorStop(0, 'rgba(255,255,255,0.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = hl; c.fillRect(-45, -60, 95, 14);
  // kapı çizgileri ve kol
  c.strokeStyle = 'rgba(10,8,20,0.45)'; c.lineWidth = 0.9; c.beginPath();
  c.moveTo(-3, -42); c.lineTo(-3, -27); c.moveTo(24, -44); c.lineTo(25, -28); c.moveTo(-3, -27); c.lineTo(25, -28); c.stroke();
  c.fillStyle = 'rgba(10,8,20,0.6)'; rr(c, 14, -40, 6, 1.6, 0.8); c.fill();
  c.restore();
  // camurluk kemerleri
  [-WX, WX].forEach((wx) => {
    c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(wx, WY, WR + 2.5, 0, 7); c.fill(); c.restore();
    c.strokeStyle = '#14111E'; c.lineWidth = 4; c.beginPath(); c.arc(wx, WY, WR + 3.5, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1; c.beginPath(); c.arc(wx, WY, WR + 5.2, Math.PI * 1.15, Math.PI * 1.6); c.stroke();
  });
  // kabin camı
  const win = new Path2D('M0 -55 L14.5 -55 L22 -44 L0 -44 Z');
  const wg = c.createLinearGradient(0, -55, 10, -44); wg.addColorStop(0, '#9CC7F0'); wg.addColorStop(0.45, '#2E4A78'); wg.addColorStop(1, '#141B33');
  c.fillStyle = wg; c.fill(win);
  c.save(); c.clip(win); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(4, -56); c.lineTo(8, -56); c.lineTo(2, -43); c.lineTo(-2, -43); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(10, -56); c.lineTo(11.5, -56); c.lineTo(5.5, -43); c.lineTo(4, -43); c.fill(); c.restore();
  c.strokeStyle = '#14111E'; c.lineWidth = 1.2; c.stroke(win);
  c.strokeStyle = mix(col, '#000000', 0.35); c.lineWidth = 1.6; c.beginPath(); c.moveTo(10.5, -55); c.lineTo(10.5, -44); c.stroke();
  // tavan lambaları
  [3, 7, 11].forEach((x) => { c.fillStyle = '#FFE9A8'; rr(c, x - 1.4, -60.5, 2.8, 2.2, 0.8); c.fill(); });
  c.fillStyle = '#14111E'; rr(c, 1, -59, 13, 1.4, 0.6); c.fill();
  // ön tampon, ızgara, far
  c.fillStyle = '#1E1A2B'; rr(c, 41, -29, 9, 6, 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(42, -28.5, 7, 1);
  c.fillStyle = '#14111E'; rr(c, 43.5, -38, 3, 7, 1); c.fill();
  c.save(); c.shadowColor = '#FFE9A8'; c.shadowBlur = 6; c.fillStyle = '#FFF6D6'; rr(c, 44.5, -39.5, 2.8, 4, 1); c.fill(); c.restore();
  // arka tampon ve stop lambası
  c.fillStyle = '#1E1A2B'; rr(c, -46, -29, 6, 6, 2); c.fill();
  c.save(); c.shadowColor = '#FF3B3B'; c.shadowBlur = 5; c.fillStyle = '#FF4D4D'; rr(c, -44.5, -40, 2.2, 5, 1); c.fill(); c.restore();
  // dış çizgi
  c.strokeStyle = 'rgba(12,9,22,0.9)'; c.lineWidth = 1.4; c.stroke(body);
  c.save(); c.clip(body); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1; c.translate(0, 1.1); c.beginPath();
  c.moveTo(-42, -41); c.lineTo(-7, -41); c.moveTo(-2.5, -56.5); c.lineTo(15, -56.5); c.moveTo(28, -43); c.lineTo(42, -40); c.stroke(); c.restore();
  // taret kaidesi
  const tg = c.createLinearGradient(0, -50, 0, -40); tg.addColorStop(0, '#5A5470'); tg.addColorStop(1, '#1A1626');
  c.fillStyle = tg; c.beginPath(); c.moveTo(-31, -41); c.lineTo(-29, -46); c.lineTo(-13, -46); c.lineTo(-11, -41); c.closePath(); c.fill();
  c.strokeStyle = '#0E0B16'; c.lineWidth = 1; c.stroke();
  return c.canvas;
}
function makeWheel(col) {
  const R = WR, S2 = SPR * 2, size = (R + 2) * 2;
  const c = mk(size * S2, size * S2).getContext('2d'); c.scale(S2, S2); c.translate(R + 2, R + 2);
  // tırtıllar
  c.fillStyle = '#100E18';
  for (let k = 0; k < 14; k++) { c.save(); c.rotate(k * Math.PI * 2 / 14); rr(c, -2.2, -R - 1.4, 4.4, 4, 1.2); c.fill(); c.restore(); }
  const tg = c.createRadialGradient(-3, -4, 2, 0, 0, R);
  tg.addColorStop(0, '#3B3550'); tg.addColorStop(0.7, '#1E1A2B'); tg.addColorStop(1, '#0C0A12');
  c.fillStyle = tg; c.beginPath(); c.arc(0, 0, R - 0.5, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, R - 3.5, 0, 7); c.stroke();
  // jant
  const rg = c.createRadialGradient(-2, -2, 1, 0, 0, 8.5);
  rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.5, '#C9CFDB'); rg.addColorStop(1, '#6B7385');
  c.fillStyle = rg; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.fill();
  c.fillStyle = '#2A2536';
  for (let k = 0; k < 5; k++) { c.save(); c.rotate(k * Math.PI * 2 / 5 + 0.6); c.beginPath(); c.moveTo(2.6, -1.6); c.lineTo(7, -3.2); c.lineTo(7, 3.2); c.lineTo(2.6, 1.6); c.closePath(); c.fill(); c.restore(); }
  c.strokeStyle = '#4A5163'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.stroke();
  c.fillStyle = col; c.beginPath(); c.arc(0, 0, 2.8, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(-0.8, -0.8, 0.9, 0, 7); c.fill();
  return c.canvas;
}
function truckSprites(col) { return sprites[col] || (sprites[col] = { body: makeBody(col), wheel: makeWheel(col) }); }

function drawTruck(v) { // fizik konumunu bozmadan yumuşatılmış yükseklikte çiz
  const y0 = v.y; if (v.ry !== undefined) v.y = v.ry; drawTruck0(v); v.y = y0;
}
function drawTruck0(v) {
  const g = v.grav, sp = truckSprites(v.col);
  if (v.onG && g > 0) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(v.x, v.y + 1, 40, 4, v.ang, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.ang); ctx.scale(v.face, g);
  // far ışığı
  const cone = ctx.createLinearGradient(46, 0, 140, 0); cone.addColorStop(0, 'rgba(255,233,168,0.28)'); cone.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(46, -38); ctx.lineTo(140, -62); ctx.lineTo(140, -14); ctx.closePath(); ctx.fill();
  ctx.drawImage(sp.body, BX, BY + v.sus, BW, BH);
  if (v.flash > 0) { ctx.globalAlpha = v.flash * 3; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sp.body, BX, BY + v.sus, BW, BH); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  [-WX, WX].forEach((wx) => {
    if (g < 0) { ctx.save(); ctx.shadowColor = '#5EEAD4'; ctx.shadowBlur = 10; ctx.strokeStyle = 'rgba(94,234,212,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(wx, WY, WR + 2.5, 0, 7); ctx.stroke(); ctx.restore(); }
    ctx.save(); ctx.translate(wx, WY); ctx.rotate(v.wheel * v.face); ctx.drawImage(sp.wheel, -WR - 2, -WR - 2, (WR + 2) * 2, (WR + 2) * 2); ctx.restore();
  });
  ctx.restore();
  // taret + namlu
  const pv = pivot(v), ca = Math.cos(v.aim), sa = Math.sin(v.aim);
  ctx.save(); ctx.translate(pv.x, pv.y); ctx.rotate(v.aim);
  const bg = ctx.createLinearGradient(0, -3, 0, 3); bg.addColorStop(0, '#B8BFCC'); bg.addColorStop(0.45, '#5B6273'); bg.addColorStop(1, '#22202E');
  ctx.fillStyle = bg; rr(ctx, 0, -2.6, 27, 5.2, 1.5); ctx.fill();
  ctx.fillStyle = '#1A1626'; rr(ctx, 23, -3.6, 6, 7.2, 1.5); ctx.fill();
  ctx.fillStyle = v.col; ctx.fillRect(12, -2.6, 2.5, 5.2);
  ctx.restore();
  const dg = ctx.createRadialGradient(pv.x - 2, pv.y - 3, 1, pv.x, pv.y, 8);
  dg.addColorStop(0, '#8A84A3'); dg.addColorStop(0.6, '#2E2940'); dg.addColorStop(1, '#14111E');
  ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(pv.x, pv.y, 7.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#0E0B16'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = v.col; ctx.beginPath(); ctx.arc(pv.x, pv.y, 2, 0, 7); ctx.fill();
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
  const fl = 7 + rnd() * 6;
  const fg = ctx.createLinearGradient(-8 - fl, 0, -6, 0); fg.addColorStop(0, 'rgba(255,90,31,0)'); fg.addColorStop(0.5, '#FF8A3D'); fg.addColorStop(1, '#FFF1C2');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-6, -2.6); ctx.lineTo(-8 - fl, 0); ctx.lineTo(-6, 2.6); ctx.fill();
  ctx.fillStyle = '#3A3450'; ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-10, -5.5); ctx.lineTo(-3, -2); ctx.moveTo(-7, 2); ctx.lineTo(-10, 5.5); ctx.lineTo(-3, 2); ctx.fill();
  const bg = ctx.createLinearGradient(0, -2.6, 0, 2.6); bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(0.5, '#C9CFDB'); bg.addColorStop(1, '#6B7385');
  ctx.fillStyle = bg; rr(ctx, -7, -2.6, 13, 5.2, 2); ctx.fill();
  ctx.fillStyle = s.o.col; ctx.fillRect(-2, -2.6, 2.2, 5.2);
  ctx.fillStyle = '#E5484D'; ctx.beginPath(); ctx.moveTo(5, -2.6); ctx.quadraticCurveTo(10, -1.5, 11, 0); ctx.quadraticCurveTo(10, 1.5, 5, 2.6); ctx.fill();
  ctx.restore();
}
function drawHazard() {
  const y = hazardY, t = time;
  if (LV === 'gok') {
    for (let x = -40 + ((t * 10) % 70); x < W + 60; x += 70) cloud(ctx, x - 70, y + 8 + Math.sin(x * 0.05) * 6, 1.6, 'rgba(255,255,255,0.95)');
    for (let x = -20 - ((t * 6) % 90); x < W + 60; x += 90) cloud(ctx, x, y - 8 + Math.cos(x * 0.04) * 5, 1.3, 'rgba(246,198,208,0.9)');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, y + 30, W, H + 200 - y);
    return;
  }
  ctx.beginPath(); ctx.moveTo(0, H + 200);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 2) * 5 + Math.sin(x * 0.007 - t) * 4);
  ctx.lineTo(W, H + 200); ctx.closePath();
  const g = ctx.createLinearGradient(0, y - 10, 0, y + 80);
  if (LV === 'volkan') { g.addColorStop(0, '#FFD27A'); g.addColorStop(0.25, '#FF5A1F'); g.addColorStop(1, '#9E1B0C'); ctx.shadowColor = '#FF5A1F'; ctx.shadowBlur = 30; }
  else { g.addColorStop(0, '#6FC0EE'); g.addColorStop(1, '#1E3F7A'); }
  ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = LV === 'volkan' ? '#FFF1C2' : '#D8F3FF'; ctx.lineWidth = 2.5;
  ctx.beginPath(); for (let x = 0; x <= W; x += 20) { const yy = y + Math.sin(x * 0.02 + t * 2) * 5 + Math.sin(x * 0.007 - t) * 4; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke();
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
  const rem = Math.max(0, Math.ceil(20 - time));
  const hzText = rem > 0 ? LEVELS[LV].hz + ' <b>0:' + String(rem).padStart(2, '0') + '</b>' : LEVELS[LV].hz + ' <b>!</b>';
  const key = left + '|' + hzText + '|' + kills + '|' + feed.map((f) => f.m).join(',');
  if (key !== lastHud) {
    lastHud = key;
    $('left').textContent = left + ' KALDI'; $('hz').innerHTML = hzText; $('kills').textContent = 'LEŞ ' + kills;
    const fd = $('feed'); fd.textContent = ''; feed.forEach((f) => { const d = document.createElement('div'); d.textContent = f.m; fd.appendChild(d); });
  }
  $('hpBar').style.width = Math.max(0, me.hp) + '%'; $('hpBar').style.background = me.hp < 35 ? '#FF5A1F' : '#7CE07A';
  $('enBar').style.width = Math.round(me.en * 100) + '%';
  for (let k = 0; k < AMMO; k++) pips[k].style.width = (k < me.ammo ? 100 : k === me.ammo ? Math.round(me.rl / RELOAD * 100) : 0) + '%';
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
window.__oyun = { get trucks() { return trucks; }, get state() { return state; }, rocketJump: rocketJump };
// menünün arkasında örnek bir harita göster
start('volkan'); state = 'menu'; UI.forEach((id) => $(id).classList.add('hide')); $('menu').classList.remove('hide');
trucks.forEach((t) => (t.bot = true));
const demo = () => { if (state === 'menu' && map) { trucks.forEach((v) => { if (v.alive) { botThink(v, 1 / 60); updTruck(v, 1 / 60); } }); shells.length = 0; } };
setInterval(demo, 1000 / 60);
})();
