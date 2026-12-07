"""Minik Hortumlar (hortum/minik.html) derleyicisi.

Kullanım: python3 hortum/src/minik/assemble.py
Oyun kuralları, harita, hava fiziği ve rakip hortumlar ../birlesim.html içinden alınır;
2D çizim kodu bu klasördeki p_*.js dosyalarındadır. Nesne resimleri atlas.png/atlas.json'dadır
(3D modellerden üstten çekilmiş; yeniden üretmek için sprites.html + spritegen.js, aynı klasöre
three.module.min.js ve models.js kopyalanarak çalıştırılır).
"""
import re, os
SP = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(SP, '..', 'birlesim.html'), encoding='utf-8').read()
L = src.split('\n')
def between(start, end):
    i = src.index(start); j = src.index(end, i)
    return src[i:j]
part = lambda n: open(os.path.join(SP, n), encoding='utf-8').read()
def rep(s, a, b, cnt=1):
    assert s.count(a) == cnt, (s.count(a), a[:80])
    return s.replace(a, b)

head = src[:src.index('<!--THREE-->')]
head = rep(head, '<title>Hortum: Birleşim</title>', '<title>Minik Hortumlar</title>')
head = rep(head, '<h1>🌪️ Hortum: Birleşim</h1>', '<h1>🌪️ Minik Hortumlar</h1>')
head = rep(head, '(yerdeki mavi gölgeler, yağan buz taneleri)', '(haritadaki kesik çizgili mavi alanlar)')
head = rep(head, 'Hortumların altındaki oklu halkalar dönüş yönünü gösterir. Seninki sarı.', 'Girdap kollarının kıvrımı dönüş yönünü gösterir. Seninki beyaz, mini haritada siyah halkalı beyaz nokta.')
head = rep(head, '<meta name="theme-color" content="#1d2b3a">', '<meta name="theme-color" content="#6c5b9e">')
head = rep(head, 'font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;',
           'font-family: ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;')
head = rep(head, 'opacity: 0; transition: opacity .25s; pointer-events: none; white-space: nowrap;', 'opacity: 0; transition: opacity .25s; pointer-events: none; max-width: 92vw; text-align: center;')
head = rep(head, '--panel: rgba(16, 26, 38, 0.80);', 'rgba(16, 26, 38, 0.80);'.join(['--panel: ', '']) if False else '--panel: rgba(22, 30, 42, 0.82);')
head = rep(head, 'background: #1d2b3a; color: #fff;', 'background: #9fd884; color: #fff;')

zones = between('// ---------- Bölgeler ve sıcaklık ----------', '// ---------- Three.js temel kurulum ----------')
build = between('function buildFarm() {', '// ---------- Hortum görseli ----------')
npc = between('// ---------- Diğer hortumlar ----------', '// ---------- Yangınlar ----------')
state = between('// ---------- Oyun durumu ----------', '// ---------- Girdi ----------')
inp = between('// ---------- Girdi ----------', '// ---------- Arayüz ----------')
ui = between('let uiT = 0;', '// ---------- Yutma / yıkma ----------')
screens = src[src.index('// ---------- İlerleme kaydı ----------'):]

# mini harita: ateş = küçük alev şekli, sen = koyu halkalı beyaz daire (ikisi karışmasın)
ui = rep(ui, """    mctx.beginPath(); mctx.arc(w2m(f.x), w2m(f.z), 3.5, 0, 7);
    mctx.fillStyle = '#ff8a1e'; mctx.fill(); mctx.lineWidth = 1.5; mctx.strokeStyle = '#ffe08a'; mctx.stroke();""",
"""    const fx = w2m(f.x), fz = w2m(f.z);
    mctx.beginPath(); mctx.moveTo(fx, fz - 6); mctx.quadraticCurveTo(fx + 5, fz, fx + 3, fz + 3); mctx.quadraticCurveTo(fx, fz + 5, fx - 3, fz + 3); mctx.quadraticCurveTo(fx - 5, fz, fx, fz - 6);
    mctx.fillStyle = '#ffd23f'; mctx.fill(); mctx.lineWidth = 1.5; mctx.strokeStyle = '#5a1200'; mctx.stroke();""")
ui = rep(ui, """  mctx.beginPath(); mctx.arc(w2m(S.x), w2m(S.z), 4.5, 0, 7);
  mctx.fillStyle = '#ffb703'; mctx.fill(); mctx.lineWidth = 2; mctx.strokeStyle = '#1d2b3a'; mctx.stroke();""",
"""  mctx.beginPath(); mctx.arc(w2m(S.x), w2m(S.z), 7, 0, 7); mctx.lineWidth = 2.5; mctx.strokeStyle = '#111'; mctx.stroke();
  mctx.beginPath(); mctx.arc(w2m(S.x), w2m(S.z), 4.5, 0, 7); mctx.fillStyle = '#fff'; mctx.fill(); mctx.lineWidth = 1.5; mctx.stroke();""")

# nesne türleri: 3D parçaları at, sayıları koru
kinds = []
for m in re.finditer(r"^  (\w+): \{ name: '([^']*)', (.*?), parts:", src, re.M):
    props = re.sub(r',?\s*blades: \d+', '', m.group(3))
    kinds.append(f"  {m.group(1)}: {{ name: '{m.group(2)}', {props} }},")
world = part('p_world.js').replace('//@@KINDS@@', '\n'.join(kinds))

# NPC: 3D görselleri çıkar
npc = rep(npc, npc[npc.index('  const [c1, c2, c3] = NPC_COL[dir];'):npc.index('  const p = R_(14, 36);')], '')
npc = rep(npc, ' c1: new THREE.Color(c1), c2: new THREE.Color(c2),', '')
npc = rep(npc, 'g, outer, inner, t1, t2, ring: makeArrowRing(c3, dir < 0), ', 'spinA: 0, ')
npc = re.sub(r"const NPC_FIRE_COL = .*\n", '', npc)
npc = rep(npc, 'o.h = o.root.position.y; o.fade = 1; o.spin = new THREE.Vector3(R_(-3, 3), R_(-4, 4), R_(-3, 3));', 'o.h = 0.5; o.fade = 1; o.spin = R_(-5, 5);')
npc = rep(npc, 'o.root.position.x = o.x + R_(-0.2, 0.2);', 'o.shake = 0.2;')
i = npc.index('function removeNpc(n) {'); j = npc.index('function resetNpcs()')
npc = npc[:i] + """function removeNpc(n) {
  n.removed = true;
  npcs = npcs.filter(o => o !== n);
  npcRespawn.push({ dir: n.dir, t: S.running ? R_(LV.respawn[0], LV.respawn[1]) : R_(3, 8) });
}
""" + npc[j:]
i = npc.index('    // görsel\n'); j = npc.index('    // birleşme\n')
npc = npc[:i] + npc[j:]
npc = rep(npc, "        S.flash = 0.7;\n", "        S.flash = 0.7; burst(S.x, S.z, '💖', 8, funnelH() * 0.4, radius());\n")
npc = rep(npc, "        if (S.power <= 0) S.killedBy = 'opposite';\n", "        burst(S.x, S.z, '💨', 8, funnelH() * 0.3, radius());\n        if (S.power <= 0) S.killedBy = 'opposite';\n")
npc = rep(npc, "if (n.p <= 2) { n.dying = true; ", "if (n.p <= 2) { n.dying = true; burst(n.x, n.z, '💨', 5, 2, n.R); ")

npc = rep(npc, "n.p = clamp(n.p + (NPC_GROW * n.inst - (0.8 + n.p * 0.014)) * dt, 0, NPC_MAX_P);",
          "n.p = clamp(n.p + (NPC_GROW * n.inst - (0.8 + n.p * 0.014)) * dt, 0, NPC_MAX_P);\n      if (n.inst > 0) useCold(n.x, n.z, NPC_GROW * n.inst, dt);")
zones = rep(zones, "b.r = R_(28, 38); b.s = R_(0.85, 1);", "b.r = R_(28, 38); b.s = R_(0.85, 1); b.r0 = b.r; b.s0 = b.s;")
head = rep(head, "Gücün biterse dağılırsın!<br>", "Gücün biterse dağılırsın!<br>\n      ❄️ Büyürken soğuk havayı <b>tüketirsin</b>: soğuk hava küçülür ve sonunda biter, rüzgâr yenisini getirir. Diğer hortumlar da tüketir!<br>")
screens = rep(screens, "if (builtLevel !== i) { buildGround(); buildMinimapBase(); builtLevel = i; }", "if (builtLevel !== i) { buildGround(); buildMinimapBase(); builtLevel = i; }\n  cam.x = LV.start.x; cam.z = LV.start.z;")
screens = rep(screens, "camPos.set(S.x, 30, S.z + 25);", "cam.x = S.x; cam.z = S.z;")
screens = rep(screens, "'hortum_birlesim'", "'minik_hortumlar'", 2)

js = '\n'.join([
  '<script>', '(function () {', '"use strict";',
  'const H = 110, EF_STEP = 17, GROW = 7, FIRE_HEAT = 2.2;',
  'function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }',
  'let rnd = mulberry32(1913);', 'const R_ = (a, b) => a + (b - a) * rnd();', 'const clamp = (v, a, b) => Math.max(a, Math.min(b, v));',
  'let perfT = 0;',
  zones, world, build, part('p_canvas.js'), npc, part('p_fires.js'), state, inp, part('p_uibase.js'), ui, part('p_game.js'), screens])
import json as _j, base64 as _b
_a = _j.load(open(os.path.join(SP, 'atlas.json')))
js = js.replace('/*@@ATLAS_MAP@@*/null', _j.dumps(_a['map'], separators=(',', ':'))).replace('/*@@ATLAS_PPU@@*/16', str(_a['ppu']))
js = js.replace("/*@@ATLAS_SRC@@*/''", "'data:image/png;base64," + _b.b64encode(open(os.path.join(SP, 'atlas.png'), 'rb').read()).decode() + "'")
out = head + js
for bad in ['THREE', 'scene.', '.root', 'camPos']:
    for k, line in enumerate(out.split('\n')):
        if bad in line: print('WARN', bad, k + 1, line.strip()[:120])
open(os.path.join(SP, '..', '..', 'minik.html'), 'w', encoding='utf-8').write(out)
print('yazıldı', len(out) // 1024, 'KB')
