const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const srv = http.createServer((q, r) => {
  const f = path.join(__dirname, path.basename(decodeURIComponent(q.url.split('?')[0])));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); });
}).listen(8766, '127.0.0.1');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:8766/sprites.html');
  await p.waitForFunction(() => window.result, null, { timeout: 150000 }).catch(() => errs.push('timeout'));
  const r = await p.evaluate(() => window.result);
  if (r) {
    fs.writeFileSync(path.join(__dirname, 'atlas.png'), Buffer.from(r.png.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(__dirname, 'atlas.json'), JSON.stringify({ map: r.map, size: r.size, ppu: r.ppu }));
    fs.writeFileSync(path.join(__dirname, 'atlas.webp.txt'), r.webp);
    console.log('atlas', r.size, 'png KB', Math.round(r.png.length * 0.75 / 1024), 'webp KB', Math.round(r.webp.length * 0.75 / 1024), 'sprites', Object.keys(r.map).length);
  }
  console.log(errs.join('\n') || 'ok'); await b.close(); srv.close();
})();
