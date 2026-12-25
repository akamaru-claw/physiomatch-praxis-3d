// Bündelt den Browser-Teil: node tools/bau.mjs [--dev] → <site>/praxis3d/welt.js
import esbuild from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { HIER, SITE } from './orte.mjs';
const dev = process.argv.includes('--dev'), out = path.join(SITE, 'praxis3d/welt.js'); fs.mkdirSync(path.dirname(out), { recursive: true });
const LIZENZ = '/*! Enthält PlayCanvas Engine v2.25.0 (c) PlayCanvas Ltd. und meshoptimizer (c) Arseny Kapoulkine, beide MIT-Lizenz, Texte in LIZENZEN.md */';
const r = await esbuild.build({ entryPoints: [path.join(HIER, 'src/main.js')], bundle: true, format: 'iife', target: 'es2022', minify: !dev, sourcemap: false, write: false, legalComments: 'none', banner: { js: LIZENZ }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning' }), b = r.outputFiles[0].contents;
fs.writeFileSync(out, b); console.log('welt.js', (b.length / 1024).toFixed(0), 'KB, gepackt', (zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1024).toFixed(0), 'KB →', path.relative(process.cwd(), out));
