// ---------- Yangınlar ----------
// Yangın zemini çok ısıtır; üstünde soğuk hava varsa hortum hızla büyür.
const FIRE_MAX = 4;
let fires = [];
function resetFires() { fires = LV.fires.slice(0, FIRE_MAX).map(f => ({ x: f.x, z: f.z, r: f.r, fuel: 1, relight: 0 })); }
function relightFire(f) {
  // sıcak bir yerde, oyuncudan uzakta yeniden alevlen
  for (let t = 0; t < 60; t++) {
    const x = R_(-H + 10, H - 10), z = R_(-H + 10, H - 10);
    if (ZONE[zoneAt(x, z)].heat < 0.75 || Math.hypot(x - S.x, z - S.z) < 35) continue;
    f.x = x; f.z = z; break;
  }
  f.fuel = 1;
}
// oyuncu ateşin içindeyse true döner
function updateFires(dt) {
  let inside = false;
  const R = radius();
  for (const f of fires) {
    if (f.fuel <= 0 && S.running) { f.relight -= dt; if (f.relight <= 0) relightFire(f); }
    if (f.fuel > 0 && S.running && Math.hypot(S.x - f.x, S.z - f.z) < f.r + R * 0.5) {
      inside = true;
      f.fuel -= dt * 0.09;
      if (f.fuel <= 0) { f.fuel = 0; f.relight = R_(12, 20); }
    }
  }
  return inside;
}
