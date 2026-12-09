#!/usr/bin/env python3
"""hortum/src/*.html + Three.js -> tek dosyalık oyunlar

src/game.html -> index.html (yutma modu), src/birlesim.html -> birlesim.html (birleşme modu)

Kullanım: python3 hortum/build.py
Three.js ES modülü, global window.THREE tanımlayan sıradan bir betiğe çevrilip
sayfanın içine gömülür; böylece dosya çift tıklanınca da (file://) çalışır.
"""
import os

here = os.path.dirname(os.path.abspath(__file__))
three = open(os.path.join(here, 'src', 'three.module.min.js'), encoding='utf-8').read()
i = three.rindex('export{')
body, exports = three[:i], three[i + 7:three.rindex('}')]
pairs = []
for item in exports.split(','):
    item = item.strip()
    a, b = item.split(' as ') if ' as ' in item else (item, item)
    pairs.append(f'{b.strip()}:{a.strip()}')
lib = '(function(){' + body + '\nwindow.THREE={' + ','.join(pairs) + '};})();'
assert '</script' not in lib

for src, dst in [('game.html', 'index.html'), ('birlesim.html', 'birlesim.html'), ('firtina.html', 'firtina.html')]:
    page = open(os.path.join(here, 'src', src), encoding='utf-8').read()
    assert page.count('<!--THREE-->') == 1
    out = page.replace('<!--THREE-->', '<script>\n' + lib + '\n</script>')
    open(os.path.join(here, dst), 'w', encoding='utf-8').write(out)
    print('hortum/' + dst, 'yazıldı:', len(out) // 1024, 'KB')
