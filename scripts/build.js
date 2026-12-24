#!/usr/bin/env node
// Assembles the game from src/ into a single self-contained HTML file.
//
//   node scripts/build.js                 -> dist/index.html
//   node scripts/build.js --check         -> build in memory, verify, don't write
//   node scripts/build.js --out some.html -> custom output path
//
// Layout (files within a folder are concatenated in filename order; the numeric prefix is the order,
// numbers are spaced by 10 so a new file can be slotted in between without renaming anything):
//   src/shell/head.html   doctype, <head>, meta, <title>
//   src/css/*.css         -> one <style> block
//   src/html/*.html       -> <body> markup (one file per overlay/panel)
//   src/js/*.js           -> one <script> block, all inside a single closure (see 010-prelude.js
//                            and 990-end.js), so files share scope exactly like the old monolith
//   src/pure/*.js         -> pure, DOM-free logic, unit-tested in Node. A js file pulls one in with
//                            a line `  //@include pure/<name>.js`; it is indented 2 spaces.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const outArg = args.indexOf('--out');
const OUT = outArg >= 0 ? path.resolve(args[outArg + 1]) : path.join(ROOT, 'dist', 'index.html');

const read = rel => fs.readFileSync(path.join(SRC, rel), 'utf8').replace(/\r\n/g, '\n');
const listDir = (dir, ext) => fs.readdirSync(path.join(SRC, dir)).filter(f => f.endsWith(ext)).sort();
const concat = (dir, ext) => listDir(dir, ext).map(f => read(`${dir}/${f}`)).join('');

const INDENT = '  ';
function includePure(jsText, file) {
  return jsText.replace(/^[ \t]*\/\/@include (pure\/[\w.-]+\.js)[ \t]*\n/gm, (_, rel) => {
    if (!fs.existsSync(path.join(SRC, rel))) throw new Error(`${file}: @include ${rel} not found`);
    const body = read(rel).replace(/\n+$/, '').split('\n').map(l => (l ? INDENT + l : l)).join('\n');
    return `${INDENT}// === BEGIN ${rel} (generated into this file by scripts/build.js — edit src/${rel}, not this copy) ===\n${body}\n${INDENT}// === END ${rel} ===\n`;
  });
}

const santaCheer = fs.readFileSync(path.join(SRC, 'audio', 'santa-cheer.mp3')).toString('base64');
const js = listDir('js', '.js').map(f => includePure(read(`js/${f}`), f)).join('')
  .replace('__SANTA_CHEER_MP3__', santaCheer)
  .replace(/__ICE_(CAST|FREEZE|FALL)__/g, (_, key) =>
    fs.readFileSync(path.join(SRC, 'audio', 'ice-' + key.toLowerCase() + '.mp3')).toString('base64'));
// Inline the original orbital illustration so file:// builds remain self-contained.
const orbitalArt = read('art/orbital-drydock.svg');
if (!orbitalArt.includes('<svg')) throw new Error('Invalid orbital illustration');
const css = concat('css', '.css').replaceAll('__ORBITAL_ART__', encodeURIComponent(orbitalArt));
const html = read('shell/head.html') + '<style>\n' + css + '</style>\n</head>\n<body>\n' +
  concat('html', '.html') + '<script>\n' + js + '</script>\n</body>\n</html>\n';

// Cheap sanity checks so a bad edit fails the build, not the player.
try { new Function(js); } catch (e) { console.error('JS syntax error in assembled script:', e.message); process.exit(1); }
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
const dupes = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]).filter((id, i, a) => a.indexOf(id) !== i);
if (dupes.length) { console.error('Duplicate element ids:', [...new Set(dupes)].join(', ')); process.exit(1); }
const missing = [...new Set([...js.matchAll(/getElementById\('([^']+)'\)/g)].map(m => m[1]))].filter(id => !ids.has(id));
if (missing.length) console.warn('warning: getElementById for ids not in static HTML (ok if created dynamically):', missing.join(', '));

if (checkOnly) { console.log(`build ok (${html.length} bytes, ${ids.size} ids)`); process.exit(0); }
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
console.log(`wrote ${path.relative(ROOT, OUT)} (${html.length} bytes)`);
