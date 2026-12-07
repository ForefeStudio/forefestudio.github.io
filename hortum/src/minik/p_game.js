// ---------- Yutma / yıkma ----------
// Yutulan eşyalar hortumun etrafında dönmeye devam eder; yer dolunca en eskisi yukarı çekilip kaybolur.
let orbiters = [];
const orbitCap = () => 8 + Math.floor(S.power * 0.3);
const PROFILE = t => 0.35 + 0.85 * Math.pow(t, 1.3);          // huninin yüksekliğe göre genişliği
const bendOf = (ph, R, t) => Math.sin(perfT * 1.3 + ph + t * 2.6) * R * 0.32 * t;  // huninin kıvrımı
function startFly(o, ang, rad, quiet) {
  o.state = 'flying'; o.ang = ang; o.rad = Math.max(0.5, rad); o.h = 0;
  o.spin = R_(-5, 5); o.rot = 0; o.fade = 1;
  o.consumed = false; o.hf = R_(0.08, 0.78); o.orb = R_(0.8, 1.25); o.ph = R_(0, 6.28);
  orbiters.push(o);
  S.lastEat = S.time;
  if (o.value > 0) {
    S.eaten += o.value; S.count++;
    if (o.value >= 5 && !quiet) floatText('+' + o.K.name, o.x, 3, o.z);
    o.value = 0;
  }
}
function breakStruct(o) {
  floatText(o.K.name + ' yıkıldı! +' + o.value, o.x, 8, o.z, '#ffd166');
  burst(o.x, o.z, '💨', 6, 1, o.K.size * 0.6);
  startFly(o, Math.atan2(o.z - S.z, o.x - S.x), Math.hypot(o.x - S.x, o.z - S.z), true);
}
let frameN = 0;
function updateObjects(dt) {
  const R = radius(), pullR = R * 1.9 + 1.5, fH = funnelH(), P = S.power;
  let blocked = null, blockedD = 1e9, hpObj = null;
  for (const o of objects) {
    if (o.state === 'dead') continue;
    o.rot = (o.rot || 0) + (o.spin || 0) * dt;
    if (o.state === 'npc') {
      const n = o.npc;
      if (n.removed) { o.fade -= dt * 2; o.h += dt * 6; }
      else {
        o.ang -= n.dir * (1.8 + 6 / (o.rad + 1)) * dt;
        o.rad += (n.R * 0.8 - o.rad) * Math.min(1, dt * 1.5);
        o.h += (4 + o.h * 0.6) * dt;
        if (o.h > n.fH * 0.75) o.fade -= dt * 2;
        o.x = n.x + Math.cos(o.ang) * o.rad; o.z = n.z + Math.sin(o.ang) * o.rad;
      }
      if (o.fade <= 0) o.state = 'dead';
      continue;
    }
    if (o.state === 'flying') {
      if (!o.consumed) {
        o.h += (o.hf * fH - o.h) * Math.min(1, dt * 1.8) + Math.sin(perfT * 2 + o.ph) * dt * 0.8;
        o.rad += (PROFILE(o.hf) * R * 0.9 * o.orb - o.rad) * Math.min(1, dt * 1.6);
      } else {
        // en eskiler: yukarı çekilip kaybolur
        o.rad += (R * 0.75 - o.rad) * Math.min(1, dt * 1.6);
        o.h += (5 + o.h * 0.8 + P * 0.05) * dt;
      }
      o.ang -= (1.6 + 6 / (o.rad + 1)) * dt;
      if (o.consumed && o.h > fH * 0.8) { o.fade -= dt * 2.5; if (o.fade <= 0) o.state = 'dead'; }
      continue;
    }
    // idle
    let dx = o.x - S.x, dz = o.z - S.z, d = Math.hypot(dx, dz);
    const size = o.K.size || 1;
    if (o.K.animal) {
      // hayvanlar: yakınsa kaç, değilse gezin
      o.wt -= dt; let asp;
      if (d < 22) { o.heading = Math.atan2(dz, dx) + Math.sin(perfT * 2 + o.hx) * 0.4; asp = o.K.animal; }
      else { if (o.wt < 0) { o.wt = R_(1.5, 4); o.heading = rnd() < 0.3 ? Math.atan2(o.hz - o.z, o.hx - o.x) : rnd() * 6.28; } asp = 0.6; }
      o.x = clamp(o.x + Math.cos(o.heading) * asp * dt, -H + 2, H - 2);
      o.z = clamp(o.z + Math.sin(o.heading) * asp * dt, -H + 2, H - 2);
      o.ry = -o.heading + Math.PI / 2;
      o.bob = Math.abs(Math.sin(perfT * asp * 4 + o.hx)) * 0.25 * Math.min(1, asp);
      dx = o.x - S.x; dz = o.z - S.z; d = Math.hypot(dx, dz);
    }
    if (o.kind === 'windmill') o.blade += dt * (1.2 + P * 0.04);
    let shake = 0;
    if (d < pullR + size) {
      if (o.K.struct) {
        const th = o.K.resist * 0.4;
        if (P > th && d < R + size) {
          o.hp -= (P - th) * 1.1 * (1 + 0.6 * S.fireK) * dt; shake = 0.25 + (1 - o.hp / o.K.hp) * 0.25; hpObj = o;
          if (Math.random() < dt * 3) burst(o.x, o.z, '💨', 1, R_(1, 4), size * 0.5);
          if (o.hp <= 0) { breakStruct(o); continue; }
        } else if (P <= th && d < blockedD) { blocked = o; blockedD = d; shake = 0.05; }
      } else if (P >= o.K.resist) {
        if (d < R * 0.9 + size * 0.3) { startFly(o, Math.atan2(dz, dx), d); continue; }
        const sp = ((5 + P * 0.13) * (1 - d / (pullR + size)) + 2) * dt;
        o.x -= dx / d * sp; o.z -= dz / d * sp;
        shake = 0.08;
      } else if (d < blockedD) { blocked = o; blockedD = d; shake = 0.06; }
    }
    o.shake = Math.max(shake, (o.shake || 0) - dt);
  }
  orbiters = orbiters.filter(o => o.state === 'flying' && !o.consumed);
  const cap = orbitCap();
  while (orbiters.length > cap) orbiters.shift().consumed = true;
  // 2,5 sn boyunca yeni bir şey yutulmazsa dönen eşyalar sırayla yükselip yutulur
  if (S.lastEat - S.time > 2.5 && orbiters.length) {
    S.releaseT -= dt;
    if (S.releaseT <= 0) { orbiters.shift().consumed = true; S.releaseT = 0.45; }
  }
  if (blocked && S.toastT <= 0) toast(`${blocked.K.name} için en az EF${needEF(blocked)} olmalısın`, 1.8);
  if (hpObj) { S.hpTarget = hpObj; S.hpT = 0.4; }
  S.hpT -= dt;
}
function updateParticles(dt) {
  for (const p of particles) { p.t += dt; p.x += p.vx * dt; p.h += p.vh * dt; p.vh -= 6 * dt; }
  particles = particles.filter(p => p.t < p.life);
  for (const f of floats) f.t += dt;
  floats = floats.filter(f => f.t < 1.3);
}

// ---------- Çizim (tam üstten görünüm) ----------
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, 7); ctx.fillStyle = fill; ctx.fill(); }

// atlastan bir nesne: (x, y) ekranda nesnenin taban merkezi
function drawSprite(key, x, y, rot, scale, alpha, shadowH) {
  const m = ATLAS[key]; if (!m) return;
  const k = cam.s / ATLAS_PPU * scale;
  if (shadowH && shadowAtlas) {
    // ışık sol üstten: gölge sağ alta, boyu yüksekliğe göre
    const off = Math.min(6, shadowH * 0.28) * cam.s * scale;
    ctx.save(); ctx.globalAlpha = alpha * 0.28; ctx.translate(x + off, y + off); if (rot) ctx.rotate(rot);
    ctx.drawImage(shadowAtlas, m[0], m[1], m[2], m[3], -m[4] * k, -m[5] * k, m[2] * k, m[3] * k); ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.drawImage(atlasImg, m[0], m[1], m[2], m[3], -m[4] * k, -m[5] * k, m[2] * k, m[3] * k);
  ctx.restore();
}
const heightOf = o => (ATLAS[o.key] || [0, 0, 0, 0, 0, 0, 1])[6];

// Üstten görünen hortum tasarımları. Hepsi hafif: dokular bir kez üretilir, her karede döndürülerek çizilir.
const TINT = {
  me:   { base: [236, 238, 242], dark: [70, 74, 86],  acc: '#ffc93c' },
  blue: { base: [170, 210, 245], dark: [30, 70, 120], acc: '#5fb8ff' },
  red:  { base: [245, 180, 170], dark: [120, 35, 30], acc: '#ff6b5b' },
  fire: { base: [255, 178, 96],  dark: [140, 45, 10], acc: '#ff8a1e' },
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const _tex = new Map();
function texOnce(key, size, fn) {
  if (_tex.has(key)) return _tex.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size; fn(c.getContext('2d'), size); _tex.set(key, c); return c;
}
function rnd1(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function drawRot(c, tex, x, y, r, a, alpha = 1) {
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(a); c.drawImage(tex, -r, -r, r * 2, r * 2); c.restore();
}

// 1) Uydu görüntüsü: kasırga fotoğrafı gibi beyaz bulut sarmalı, ortada göz
function symSatellite(c, x, y, R, spin, dir, kind) {
  const T = TINT[kind];
  const tex = texOnce('sat' + kind + dir, 256, (g, S) => {
    const h = S / 2;
    g.filter = 'blur(3px)';
    for (let i = 0; i < 900; i++) {
      const t = rnd1(i), arm = i % 3, r = h * (0.12 + 0.86 * Math.pow(t, 0.8));
      const a = arm * 2.094 + dir * t * 4.2 + (rnd1(i + 7) - 0.5) * 0.5;
      const pr = h * (0.05 + 0.1 * (1 - t)) * (0.6 + rnd1(i + 3));
      const al = 0.18 * (1 - t * 0.7);
      g.fillStyle = rgba(T.base, al); g.beginPath(); g.arc(h + Math.cos(a) * r, h + Math.sin(a) * r, pr, 0, 7); g.fill();
    }
    g.filter = 'none';
    const eye = g.createRadialGradient(h, h, 0, h, h, h * 0.16);
    eye.addColorStop(0, rgba(T.dark, 0.55)); eye.addColorStop(1, rgba(T.dark, 0));
    g.fillStyle = eye; g.fillRect(0, 0, S, S);
  });
  drawRot(c, tex, x, y, R * 1.25, -dir * spin);
}

// üstten hortum: uydudan görülen kasırga gibi beyaz bulut sarmalı
function drawTornado(T) {
  const s = cam.s, x = sx(T.x), y = sy(T.z), Rp = T.R * s * 1.35;
  if (x < -Rp * 2 || x > W + Rp * 2 || y < -Rp * 2 || y > HH + Rp * 2) return;
  const kind = T.fireK > 0.5 ? 'fire' : T.kind;
  ctx.save(); ctx.globalAlpha = T.fade;
  // taşıdığı eşyalar bulutun altında dönüyor
  for (const o of T.items) {
    const k = 1 - clamp(o.h / T.fH, 0, 1) * 0.55;
    drawSprite(o.key, x + Math.cos(o.ang) * o.rad * s, y + Math.sin(o.ang) * o.rad * s, o.rot, Math.min(0.9, 2.2 / Math.max(1, o.K.size)) * k, T.fade * clamp(o.fade * 1.5, 0, 1) * 0.95, 0);
  }
  symSatellite(ctx, x, y, Rp, T.spin * 0.45, T.dir, kind);  // uydu görüntüsü gibi ağır döner
  // senin hortumunu ayırt etmek için ince sarı halka
  if (T.kind === 'me') {
    ctx.globalAlpha = T.fade * 0.75; ctx.beginPath(); ctx.arc(x, y, Rp * 1.3, 0, 7);
    ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = Math.max(1.5, Rp * 0.025); ctx.stroke(); ctx.globalAlpha = T.fade;
  }
  // ateş hortumu kıvılcımları
  if (T.fireK > 0.05) for (let i = 0; i < 10; i++) {
    const t = (perfT * 0.6 + i * 0.1) % 1, a = i * 2.4 + perfT * 2 * T.dir;
    circle(x + Math.cos(a) * Rp * (0.3 + t * 0.9), y + Math.sin(a) * Rp * (0.3 + t * 0.9), Math.max(1.5, s * 0.2), `rgba(255,${160 + (i % 3) * 35},60,${T.fireK * (1 - t)})`);
  }
  ctx.restore();
}
function drawFire(f) {
  const s = cam.s, x = sx(f.x), y = sy(f.z), r = f.r * s;
  if (f.fuel <= 0) { circle(x, y, r * 1.1, 'rgba(45,35,30,.45)'); return; }
  const fl = 0.45 + 0.55 * f.fuel;
  circle(x, y, r * 1.7 * (0.95 + 0.05 * Math.sin(perfT * 9)), 'rgba(255,120,30,.22)');
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + perfT * 0.8, rr = r * 0.55 * ((i * 37) % 10) / 10;
    const fr = r * fl * (0.38 + 0.12 * Math.sin(perfT * 11 + i * 1.7));
    circle(x + Math.cos(a) * rr, y + Math.sin(a) * rr, fr, i % 3 ? '#ff7a1a' : '#e0400f');
    circle(x + Math.cos(a) * rr, y + Math.sin(a) * rr, fr * 0.5, '#ffd66b');
  }
}
function drawColdAir() {
  const s = cam.s;
  for (const b of blobs) {
    const x = sx(b.x), y = sy(b.z), r = b.r * s;
    if (x < -r || x > W + r || y < -r || y > HH + r) continue;
    // soğuk hava kütlesi: yarı saydam, sınırı kesik çizgili
    ctx.globalAlpha = 0.16 * b.s; ctx.fillStyle = '#9fd2ff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.14 * b.s; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.6; ctx.setLineDash([s * 1.4, s * 1.1]); ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = Math.max(1.5, s * 0.14);
    ctx.beginPath(); ctx.arc(x, y, r * 0.85, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    // birkaç kar tanesi
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 12; i++) {
      const a = hash(i, 7) * 6.283 + perfT * 0.15, rr = Math.sqrt(hash(i, 3)) * r * 0.8, t = (perfT * 0.5 + hash(i, 11)) % 1;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, Math.max(1.2, s * 0.13), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
const PCOL = { '💖': '#ff8fb1', '💨': '#d9d4cc', '💥': '#ffb347' };
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#7fae5c'; ctx.fillRect(0, 0, W, HH);
  const s = cam.s;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ground, sx(-H), sy(-H), 2 * H * s, 2 * H * s);
  for (const f of fires) if (f.fuel <= 0) drawFire(f);
  // görünen nesneler: önce gölgeler, sonra kısadan uzuna
  if (shadowAtlas) {
    const x0 = cam.x - W / 2 / s - 12, x1 = cam.x + W / 2 / s + 12, z0 = cam.z - HH / 2 / s - 12, z1 = cam.z + HH / 2 / s + 12;
    const vis = [];
    for (const o of objects) if (o.state === 'idle' && o.x > x0 && o.x < x1 && o.z > z0 && o.z < z1) vis.push(o);
    vis.sort((a, b) => heightOf(a) - heightOf(b));
    for (const o of vis) {
      const sh = o.shake ? R_(-o.shake, o.shake) * s : 0;
      drawSprite(o.key, sx(o.x) + sh, sy(o.z), -o.ry, 1, 1, heightOf(o));
    }
    // ölen hortumların bıraktığı eşyalar
    for (const o of objects) if (o.state === 'npc' && o.npc.removed) drawSprite(o.key, sx(o.x), sy(o.z), o.rot, 0.7, clamp(o.fade, 0, 1), 0);
  }
  for (const f of fires) if (f.fuel > 0) drawFire(f);
  drawColdAir();
  // hortumlar
  const carried = new Map(), mine = [];
  for (const o of objects) {
    if (o.state === 'flying') mine.push(o);
    else if (o.state === 'npc' && !o.npc.removed) { if (!carried.has(o.npc)) carried.set(o.npc, []); carried.get(o.npc).push(o); }
  }
  for (const n of npcs) drawTornado({ x: n.x, z: n.z, R: n.R, fH: n.fH, dir: n.dir, kind: n.dir > 0 ? 'blue' : 'red', fireK: n.fireK, fade: n.fade, spin: n.spinA || 0, items: carried.get(n) || [] });
  drawTornado({ x: S.x, z: S.z, R: radius(), fH: funnelH(), dir: 1, kind: 'me', fireK: S.fireK, fade: S.ended && S.power <= 0 ? 0.4 : 1, spin: S.spinA || 0, items: mine });
  // efektler
  for (const p of particles) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = Math.max(0, a) * 0.8;
    circle(sx(p.x), sy(p.z) - p.h * s * 0.3, p.size * s * (0.4 + 0.6 * (1 - a)), PCOL[p.ch] || '#ddd');
  }
  ctx.globalAlpha = 1;
  // can çubuğu
  if (S.hpT > 0 && S.hpTarget && S.hpTarget.state === 'idle') {
    const o = S.hpTarget, x = sx(o.x), y = sy(o.z) - o.K.size * s - 14, w = 64;
    rrect(ctx, x - w / 2, y, w, 9, 5); ctx.fillStyle = 'rgba(30,25,45,.65)'; ctx.fill();
    rrect(ctx, x - w / 2 + 1.5, y + 1.5, (w - 3) * Math.max(0, o.hp / o.K.hp), 6, 3); ctx.fillStyle = '#ff6b6b'; ctx.fill();
  }
  // uçan yazılar
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const f of floats) {
    const x = sx(f.x), y = sy(f.z) - 14 - f.t * 30;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.3);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,20,30,.75)'; ctx.strokeText(f.txt, x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.txt, x, y);
  }
  ctx.globalAlpha = 1;
}

// ---------- Soğuk havanın tükenmesi ----------
// Büyüyen hortum (aslında onu besleyen fırtına) kararsızlığı harcar: yükselen sıcak hava üstteki
// soğuk havayı ısıtır, alt-üst sıcaklık farkı azalır. Bu yüzden beslendiği soğuk hava küçülür ve sonunda biter.
const COLD_USE = 0.018;
function useCold(x, z, gain, dt) {
  let best = null, bc = 0;
  for (const b of blobs) {
    const d2 = ((x - b.x) ** 2 + (z - b.z) ** 2) / (b.r * b.r);
    if (d2 < 1 && (1 - d2) * b.s > bc) { bc = (1 - d2) * b.s; best = b; }
  }
  if (!best) return false;
  if (best.s0 === undefined) { best.s0 = best.s; best.r0 = best.r; }
  best.s -= gain * dt * COLD_USE;
  best.r = best.r0 * (0.45 + 0.55 * clamp(best.s / best.s0, 0, 1));
  if (best.s < 0.15) { best.x = 1e4; return true; }   // bitti: rüzgâr kenardan yenisini getirir
  return false;
}

// ---------- Döngü ----------
function update(dt) {
  perfT += dt;
  updateBlobs(dt * (S.running ? 1 : 0.3));
  S.spinA = (S.spinA || 0) + dt * (2 + S.power * 0.04);
  for (const n of npcs) n.spinA = (n.spinA || 0) + dt * (2 + n.p * 0.04);

  if (S.running) {
    // hareket
    let ix = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    let iz = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    if (joy.on) { ix = joy.dx; iz = joy.dy; }
    if (S.bot) { ix = S.bot.x; iz = S.bot.z; }
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    const spd = 14 + S.power * 0.05;
    S.vx += (ix * spd - S.vx) * Math.min(1, dt * 4);
    S.vz += (iz * spd - S.vz) * Math.min(1, dt * 4);
    S.x = clamp(S.x + S.vx * dt, -H + 3, H - 3);
    S.z = clamp(S.z + S.vz * dt, -H + 3, H - 3);

    // atmosfer: altta sıcak + üstte soğuk = kararsızlık
    S.heat = heatAt(S.x, S.z, radius() * 0.6);
    S.cold = coldAt(S.x, S.z);
    const heatEff = S.heat + (S.inFire ? FIRE_HEAT : 0);
    S.inst = clamp((heatEff - 0.35) / 0.55, 0, 3) * S.cold;
    // ateş hortumu görüntüsü: yangına girince başlar, su söndürür
    if (S.inFire) {
      if (S.fireT < 1) {
        S.fireCount++; S.flash = 0.5;
        toast(S.cold > 0.15 ? '🔥❄️ Yangın + soğuk hava: hızla büyüyorsun!' : '🔥 Ateş hortumu! Büyümek için üstte soğuk hava lazım', 3);
      }
      S.fireT = Math.max(S.fireT, 12);
    } else S.fireT = Math.max(0, S.fireT - dt * (isWater(zoneAt(S.x, S.z)) ? 8 : 1));
    S.fireK += (clamp(S.fireT / 3, 0, 1) - S.fireK) * Math.min(1, dt * 3);
    S.dP = GROW * S.inst - (0.8 + S.power * 0.014);
    if (S.inst > 0 && useCold(S.x, S.z, GROW * S.inst, dt)) toast('❄️ Bu soğuk hava tükendi! Rüzgâr yenisini getirecek', 2.5);
    S.power = clamp(S.power + S.dP * dt, 0, 100);
    if (S.inst > 0.55 && Math.random() < dt * 0.5) S.flash = 1;

    updateObjects(dt);
    S.time -= dt;
    if (S.power <= 0) endGame('dissipated');
    else if (S.time <= 0) endGame('time');
    else if ((S.eaten + S.npcEaten) / totalValue >= LV.dmgLimit) endGame('ruined');
    else if (S.mSame + S.mOpp >= LV.merges) endGame('win');
    if (frameN++ % 60 === 0) objects = objects.filter(o => o.state !== 'dead');
  }
  updateNpcs(dt);
  S.inFire = updateFires(dt);
  updateParticles(dt);

  // şimşek
  S.flash = Math.max(0, S.flash - dt * 4);
  $('flash').style.opacity = String(S.flash * 0.25);

  // kamera: büyüdükçe uzaklaşır
  const view = (innerWidth < innerHeight ? 44 : 56) + S.power * 0.3;
  cam.s += (Math.min(W, HH) / view - cam.s) * Math.min(1, dt * 2);
  cam.x += (S.x - cam.x) * Math.min(1, dt * 3); cam.z += (S.z - cam.z) * Math.min(1, dt * 3);

  if (S.toastT > 0) { S.toastT -= dt; if (S.toastT <= 0) toastEl.classList.remove('show'); }
  updateUI(dt);
}
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(((now || performance.now()) - lastT) / 1000, 0.05); lastT = now || performance.now();
  update(Math.max(0, dt));
  render();
  requestAnimationFrame(loop);
}
