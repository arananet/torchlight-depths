// npm run build: bundles src/ and three.js into public/index.html, one file with no outside requests.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'inline' });
const font = readFileSync('node_modules/@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff2').toString('base64');
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
mkdirSync('public', { recursive: true }); const html = readFileSync('src/page.html', 'utf8').replace('%FONT%', () => font).replace('%SCRIPT%', () => js); writeFileSync('public/index.html', html); console.log('public/index.html', html.length, 'bytes');
