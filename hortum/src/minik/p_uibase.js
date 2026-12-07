// ---------- Arayüz ----------
const $ = id => document.getElementById(id);
const mergeEl = $('mergeBar'), mergeFill = mergeEl.querySelector('i');
const toastEl = $('toast'), hpEl = $('hp');
function toast(msg, t = 2) { toastEl.textContent = msg; toastEl.classList.add('show'); S.toastT = t; }
// uçan yazılar tuvale çizilir
let floats = [];
function floatText(txt, x, y, z, color = '#fff') { floats.push({ txt, x, y, z, color, t: 0 }); }
// küçük efektler: kalpler, duman, kıvılcım
let particles = [];
function burst(x, z, ch, n, h = 3, spread = 2) {
  for (let i = 0; i < n; i++) particles.push({ ch, x: x + R_(-spread, spread), z: z + R_(-spread, spread) * 0.5, h: h + R_(0, 2),
    vx: R_(-3, 3), vh: R_(4, 9), t: 0, life: R_(0.9, 1.5), size: R_(1.6, 2.6) });
}
