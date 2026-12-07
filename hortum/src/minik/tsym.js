// Üstten görünen hortum tasarımları. Hepsi hafif: dokular bir kez üretilir, her karede döndürülerek çizilir.
const TINT = {
  me:   { base: [236, 238, 242], dark: [70, 74, 86],  acc: '#ffc93c' },
  blue: { base: [170, 210, 245], dark: [30, 70, 120], acc: '#5fb8ff' },
  red:  { base: [245, 180, 170], dark: [120, 35, 30], acc: '#ff6b5b' },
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
// 2) Duman girdabı: gri, yumuşak duman topakları spiral halinde
function symSmoke(c, x, y, R, spin, dir, kind) {
  const T = TINT[kind];
  const puff = texOnce('puff' + kind, 64, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, rgba(T.base, 0.55)); gr.addColorStop(0.6, rgba(T.base.map(v => v * 0.85), 0.3)); gr.addColorStop(1, rgba(T.base, 0));
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
  const shade = texOnce('puffd' + kind, 64, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, rgba(T.dark, 0.35)); gr.addColorStop(1, rgba(T.dark, 0));
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
  for (let i = 0; i < 26; i++) {
    const t = i / 26, r = R * (0.15 + 0.95 * t), a = -dir * spin * (1.6 - t * 0.6) + i * 2.4 * dir * 0.5 + t * 5 * dir, s = R * (0.25 + 0.35 * t);
    c.drawImage(shade, x + Math.cos(a) * r - s + R * 0.08, y + Math.sin(a) * r - s + R * 0.08, s * 2, s * 2);
  }
  for (let i = 0; i < 26; i++) {
    const t = i / 26, r = R * (0.15 + 0.95 * t), a = -dir * spin * (1.6 - t * 0.6) + i * 2.4 * dir * 0.5 + t * 5 * dir, s = R * (0.25 + 0.35 * t);
    c.drawImage(puff, x + Math.cos(a) * r - s, y + Math.sin(a) * r - s, s * 2, s * 2);
  }
  c.fillStyle = rgba(T.dark, 0.5); c.beginPath(); c.arc(x, y, R * 0.12, 0, 7); c.fill();
}
// 3) Toz ve enkaz halkası: gerçek hortumun yerdeki izi
function symDust(c, x, y, R, spin, dir, kind) {
  const T = TINT[kind];
  const tex = texOnce('dust' + kind + dir, 256, (g, S) => {
    const h = S / 2; g.filter = 'blur(2px)';
    for (let i = 0; i < 700; i++) {
      const t = rnd1(i), r = h * (0.35 + 0.6 * t), a = rnd1(i + 1) * 6.283;
      const len = 0.2 + rnd1(i + 2) * 0.5;
      g.strokeStyle = `rgba(${150 - t * 40},${125 - t * 35},${95 - t * 30},${0.16 * (1 - t * 0.5)})`; g.lineWidth = h * (0.02 + 0.04 * rnd1(i + 4));
      g.beginPath(); g.arc(h, h, r, a, a + len * dir, dir < 0); g.stroke();
    }
    g.filter = 'none';
    for (let i = 0; i < 70; i++) { const r = h * (0.4 + 0.55 * rnd1(i + 9)), a = rnd1(i + 5) * 6.283;
      g.fillStyle = ['#5a4636', '#7a6a58', '#3e3a36', '#8c7a60'][i % 4]; g.fillRect(h + Math.cos(a) * r, h + Math.sin(a) * r, 2 + rnd1(i) * 3, 2 + rnd1(i + 1) * 2); }
    const core = g.createRadialGradient(h, h, 0, h, h, h * 0.4);
    core.addColorStop(0, rgba(T.base, 0.85)); core.addColorStop(0.7, rgba(T.base.map(v => v * 0.8), 0.5)); core.addColorStop(1, rgba(T.base, 0));
    g.fillStyle = core; g.fillRect(0, 0, S, S);
  });
  drawRot(c, tex, x, y, R * 1.3, -dir * spin * 1.5);
  c.strokeStyle = T.acc; c.globalAlpha = 0.9; c.lineWidth = Math.max(2, R * 0.05);
  c.beginPath(); c.arc(x, y, R * 1.3, 0, 7); c.stroke(); c.globalAlpha = 1;
}
// 4) İnce meteoroloji sembolü: zarif iki kollu kasırga işareti
function symMeteo(c, x, y, R, spin, dir, kind) {
  const T = TINT[kind], a0 = -dir * spin;
  c.save(); c.translate(x, y); c.rotate(a0);
  c.fillStyle = rgba(T.base, 0.12); c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
  for (const pass of [0, 1]) {
    c.strokeStyle = pass ? rgba(T.base, 0.95) : rgba(T.dark, 0.5); c.lineWidth = pass ? Math.max(1.5, R * 0.045) : Math.max(3, R * 0.09); c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, R * 0.28, 0, 7); c.stroke();
    for (const k of [0, Math.PI]) {
      c.beginPath();
      for (let i = 0; i <= 20; i++) { const t = i / 20, r = R * (0.28 + 0.7 * t), a = k - dir * t * 1.9; const px = Math.cos(a) * r, py = Math.sin(a) * r; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    }
  }
  c.restore();
}
// 5) Ana bulut: yukarıdan görülen koyu, dönen fırtına bulutu ve yere düşen gölgesi
function symCloud(c, x, y, R, spin, dir, kind) {
  const T = TINT[kind];
  const tex = texOnce('cloud' + kind + dir, 256, (g, S) => {
    const h = S / 2;
    for (let i = 0; i < 160; i++) {
      const t = rnd1(i), r = h * 0.75 * Math.sqrt(t), a = rnd1(i + 3) * 6.283 + dir * t * 2.5, pr = h * (0.12 + 0.12 * rnd1(i + 5));
      const lum = 0.75 + 0.25 * rnd1(i + 8);
      const gr = g.createRadialGradient(h + Math.cos(a) * r - pr * 0.3, h + Math.sin(a) * r - pr * 0.3, 0, h + Math.cos(a) * r, h + Math.sin(a) * r, pr);
      gr.addColorStop(0, rgba(T.base.map(v => v * lum), 0.5)); gr.addColorStop(1, rgba(T.base.map(v => v * lum * 0.7), 0));
      g.fillStyle = gr; g.beginPath(); g.arc(h + Math.cos(a) * r, h + Math.sin(a) * r, pr, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-atop';
    const v = g.createLinearGradient(0, 0, S, S); v.addColorStop(0, 'rgba(255,255,255,.25)'); v.addColorStop(1, 'rgba(20,20,40,.3)');
    g.fillStyle = v; g.fillRect(0, 0, S, S);
  });
  const sh = texOnce('cloudsh', 128, (g, S) => { const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); gr.addColorStop(0, 'rgba(20,20,35,.4)'); gr.addColorStop(1, 'rgba(20,20,35,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); });
  c.drawImage(sh, x - R * 1.1 + R * 0.35, y - R * 1.1 + R * 0.35, R * 2.2, R * 2.2);
  drawRot(c, tex, x, y, R * 1.15, -dir * spin * 0.7);
  c.fillStyle = rgba(T.dark, 0.35); c.beginPath(); c.arc(x, y, R * 0.14, 0, 7); c.fill();
}
// 6) Rüzgâr çizgileri: merkez etrafında dönen, kuyruğu silinen ince çizgiler
function symWind(c, x, y, R, spin, dir, kind) {
  const T = TINT[kind];
  c.fillStyle = rgba(T.base, 0.1); c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  c.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const r = R * (0.2 + 0.8 * rnd1(i)), a = -dir * spin * (2.4 - r / R) + rnd1(i + 4) * 6.283, len = 0.9 + rnd1(i + 2) * 0.9;
    for (let k = 0; k < 6; k++) {
      const a1 = a + dir * len * k / 6, a2 = a + dir * len * (k + 1) / 6;
      c.strokeStyle = rgba(T.base, 0.9 * (1 - k / 6)); c.lineWidth = Math.max(1.5, R * 0.05 * (1 - k / 8));
      c.beginPath(); c.arc(x, y, r, Math.min(a1, a2), Math.max(a1, a2)); c.stroke();
    }
  }
  c.fillStyle = rgba(T.dark, 0.6); c.beginPath(); c.arc(x, y, R * 0.08, 0, 7); c.fill();
}
const SYMBOLS = { satellite: symSatellite, smoke: symSmoke, dust: symDust, meteo: symMeteo, cloud: symCloud, wind: symWind };
