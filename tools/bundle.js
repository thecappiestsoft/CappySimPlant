#!/usr/bin/env node
/* CappySimPlant w jednym pliku: dist/CappySimPlant.html – działa offline z dysku. Najpierw odświeża js/core z CappySimCore, jeśli leży obok. Użycie: node tools/bundle.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), NAME = 'CappySimPlant';
const core = path.join(ROOT, '..', 'CappySimCore', 'js'); fs.mkdirSync(path.join(ROOT, 'js', 'core'), { recursive: true }); if (fs.existsSync(core)) for (const f of ['engine.js', 'kit.js', 'klasa.js']) fs.copyFileSync(path.join(core, f), path.join(ROOT, 'js', 'core', f));
let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + read(f) + '\n</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>');
html = html.replace('href="icon.svg"', () => 'href="data:image/svg+xml;base64,' + Buffer.from(read('icon.svg')).toString('base64') + '"');
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'dist', NAME + '.html'), html); console.log(`dist/${NAME}.html`, Math.round(html.length / 1024) + ' KB');
