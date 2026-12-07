// ---------- Nesneler (2D: emoji ve elle çizilmiş sevimli şekiller) ----------
const KINDS = {
//@@KINDS@@
};
// Nesne resimleri: 3D modeller bir kez tam yukarıdan çekilip tek bir resimde (atlas) toplandı.
// Oyun sırasında 3D hesap yok; yalnızca bu hazır resimler çizilir.
const ATLAS = /*@@ATLAS_MAP@@*/null;
const ATLAS_PPU = /*@@ATLAS_PPU@@*/16;
const VARIANTS = { shop: 6, apartment: 4, car: 7, treeRound: 6, house: 10 };
const atlasImg = new Image();
let shadowAtlas = null;
atlasImg.onload = () => {
  // gölgeler için siyah siluet kopyası (bir kez)
  shadowAtlas = document.createElement('canvas'); shadowAtlas.width = atlasImg.width; shadowAtlas.height = atlasImg.height;
  const c = shadowAtlas.getContext('2d'); c.drawImage(atlasImg, 0, 0);
  c.globalCompositeOperation = 'source-in'; c.fillStyle = '#1e1a2e'; c.fillRect(0, 0, shadowAtlas.width, shadowAtlas.height);
};
atlasImg.src = /*@@ATLAS_SRC@@*/'';
const spriteKey = (kind, v) => VARIANTS[kind] ? kind + ':' + (v % VARIANTS[kind]) : kind;
let objects = [], totalValue = 0;
const placed = []; // çakışma kontrolü
function free(x, z, r) {
  for (const p of placed) if ((p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2) return false;
  return true;
}
function spawn(kind, x, z, ry = rnd() * Math.PI * 2, v = Math.floor(rnd() * 100), force = false) {
  const K = KINDS[kind];
  if (!force && !free(x, z, K.size)) return null;
  placed.push({ x, z, r: K.size });
  const o = { kind, K, x, z, hx: x, hz: z, ry, v, key: spriteKey(kind, v), state: 'idle', value: K.value, hp: K.hp || 0,
              heading: rnd() * 6.28, wt: rnd() * 3, shake: 0, bob: 0, blade: 0, flip: rnd() < 0.5 };
  totalValue += K.value;
  objects.push(o);
  return o;
}
function scatter(kind, n, x0, x1, z0, z1, tries = 30) {
  for (let i = 0; i < n; i++) for (let t = 0; t < tries; t++) {
    const x = R_(x0, x1), z = R_(z0, z1);
    const zn = zoneAt(x, z);
    if (zn === 'road' || zn === 'street' || isWater(zn)) continue;
    if (spawn(kind, x, z)) break;
  }
}
function buildWorld() {
  rnd = mulberry32(1913 + levelIdx * 77);
  objects = []; placed.length = 0; totalValue = 0; orbiters = []; particles = [];
  LV.build();
}
