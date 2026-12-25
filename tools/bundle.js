#!/usr/bin/env node
/* Każda tablica w jednym pliku: dist/<Nazwa>.html – działa offline z dysku. Użycie: node tools/bundle.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const APPS = { 'index.html': 'CappyBoard' }; for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) { const f = path.join(ROOT, d.name, 'index.html'); if (d.isDirectory() && !/^(dist|docs|node_modules|\.)/.test(d.name) && fs.existsSync(f)) APPS[d.name + '/index.html'] = 'CappyBoard-' + d.name[0].toUpperCase() + d.name.slice(1); }
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
for (const [page, name] of Object.entries(APPS)) {
  const dir = path.join(ROOT, path.dirname(page)), read = f => fs.readFileSync(path.join(dir, f), 'utf8'); let html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  html = html.replace(/\s*<link rel="manifest"[^>]*>/, '').replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + read(f) + '\n</style>').replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>').replace(/<link rel="icon" href="([^"]+)"/, (_, f) => '<link rel="icon" href="data:image/svg+xml;base64,' + Buffer.from(read(f)).toString('base64') + '"');
  fs.writeFileSync(path.join(ROOT, 'dist', name + '.html'), html); console.log(`dist/${name}.html`, Math.round(html.length / 1024) + ' KB');
}
